import { isRecord, type Language } from "./contracts";
import { personalDE } from "./personal-items-de";
import { personalEN } from "./personal-items-en";

// The four pairs are kept outside the teaching bank so practice cannot show the probe itself.
export type PersonalItem = {
  frame: string;
  answers: readonly string[];
  cue?: string;
};
export const personalPhases = ["pre", "post", "day7", "day30"] as const;
export type PersonalPhase = (typeof personalPhases)[number];
export type PersonalMark = {
  at: number;
  result: "match" | "other" | "assisted" | "skip";
};
export type PersonalCycle = {
  skill: string;
  pre: PersonalMark[];
  endedAt?: number;
  post?: PersonalMark[];
  day7?: PersonalMark[];
  day30?: PersonalMark[];
};
export type PersonalLog = {
  enabled: boolean;
  deferred?: string;
  cycles: Record<string, PersonalCycle>;
};
export const personalDayMs = 86400000;
export function personalItems(language: Language, skill: string) {
  const bank = language === "de" ? personalDE : personalEN;
  const items = Object.hasOwn(bank, skill) ? bank[skill] : undefined;
  if (items?.length !== 8) throw Error("Unknown personal exercise");
  return items;
}
const timestamp = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= 0 &&
  value <= 253402300799999;
const calendarDay = (v: unknown): v is string =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/u.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const only = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).every((k) => keys.includes(k));
// Imports and sync must reject invented totals, early tests and embedded response text.
// Validate elapsed time independently of the current device time zone.
export function validPersonal(
  v: unknown,
  language: Language,
  started: string,
): v is PersonalLog {
  if (
    !isRecord(v) ||
    typeof v.enabled !== "boolean" ||
    !only(v, ["enabled", "cycles", "deferred"]) ||
    (v.deferred !== undefined &&
      (!v.enabled || !calendarDay(v.deferred) || v.deferred < started)) ||
    !isRecord(v.cycles)
  )
    return false;
  return Object.entries(v.cycles).every(([day, c]) => {
    if (
      !calendarDay(day) ||
      day < started ||
      !isRecord(c) ||
      !only(c, ["skill", "endedAt", ...personalPhases]) ||
      typeof c.skill !== "string" ||
      !Object.hasOwn(language === "en" ? personalEN : personalDE, c.skill) ||
      !Array.isArray(c.pre)
    )
      return false;
    // Accept the training date across real UTC offsets, but never a timestamp
    // from an unrelated day imported from a corrupt or wrongly dated backup.
    const utc = Date.parse(day);
    const onDate = (at: number) =>
      at >= utc - 14 * 3600000 && at < utc + 36 * 3600000;
    const end = c.endedAt;
    if (
      end !== undefined &&
      (!timestamp(end) || !onDate(end) || c.pre.length !== 2)
    )
      return false;
    let latest = 0;
    for (const phase of personalPhases) {
      const events = c[phase];
      if (events === undefined) continue;
      if (
        !Array.isArray(events) ||
        events.length > 2 ||
        (phase !== "pre" && (!events.length || !timestamp(end)))
      )
        return false;
      const delay = phase === "day7" ? 7 : phase === "day30" ? 30 : 0;
      for (const row of events) {
        if (
          !isRecord(row) ||
          !only(row, ["at", "result"]) ||
          !timestamp(row.at) ||
          row.at < latest ||
          typeof row.result !== "string" ||
          !["match", "other", "assisted", "skip"].includes(row.result)
        )
          return false;
        if ((phase === "pre" || phase === "post") && !onDate(row.at))
          return false;
        if (timestamp(end)) {
          if (phase === "pre" && row.at > end) return false;
          if (phase !== "pre" && row.at < end + delay * personalDayMs)
            return false;
          if (phase === "day7" && row.at >= end + 30 * personalDayMs)
            return false;
          if (phase === "post" && row.at >= end + personalDayMs) return false;
        }
        latest = row.at;
      }
    }
    return true;
  });
}
