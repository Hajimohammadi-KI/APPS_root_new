import type { InstallPlatform } from "./device-platform";

// Only fixed choices belong to this optional, local check. Do not copy learner
// answers, account information or device identifiers into a pilot report.
export const devices = ["iPad", "iPhone", "Mac", "Windows", "Android"] as const;
export const pairIds = ["send", "return", "offline", "conflict"];
export const observationIds = [
  "launch",
  // An installed window, a cold offline launch, and a Windows upgrade are
  // separate observations. None can be inferred from navigator state.
  "offlineLaunch",
  "upgrade",
  "start",
  "focus",
  "keyboard",
  "reader",
  "zoom",
  "tomorrow",
  ...pairIds,
  "recovery",
];
export type Result = "not-tested" | "observed" | "problem";
type Choices = { peer: string; answers: Record<string, Result> };
// Keep old single-day observations readable. Only day numbers live locally,
// never a learner identifier, the draft, a user agent, or a location.
type ReturnTiming = "next-day" | "later" | "unverified";
export type SavedCheck = Choices & {
  savedAt: number;
  startDay?: number;
  returnTiming?: ReturnTiming;
};
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function deviceKey(language: "de" | "en", device: InstallPlatform) {
  return "device-check:v1:" + language + ":" + device;
}
function validate(row: SavedCheck) {
  // A later save may keep a genuine earlier result. Require at least
  // the reported interval, rather than recalculating it on every edit.
  const elapsed =
    row?.startDay === undefined ? 0 : day(row.savedAt) - row.startDay;
  if (
    !row ||
    Object.keys(row).some(
      (key) =>
        !["answers", "peer", "savedAt", "startDay", "returnTiming"].includes(
          key,
        ),
    ) ||
    typeof row.peer !== "string" ||
    (row.startDay !== undefined &&
      (!Number.isSafeInteger(row.startDay) ||
        row.startDay < 1 ||
        row.startDay > 100000000 ||
        !Number.isFinite(elapsed) ||
        elapsed < 0 ||
        row.answers?.start !== "observed")) ||
    (row.returnTiming !== undefined &&
      (!["next-day", "later", "unverified"].includes(row.returnTiming) ||
        !row.answers?.tomorrow ||
        row.answers.tomorrow === "not-tested" ||
        (row.returnTiming === "next-day" && elapsed < 1) ||
        (row.returnTiming === "later" && elapsed < 2) ||
        (row.returnTiming !== "unverified" && row.startDay === undefined))) ||
    !Number.isSafeInteger(row.savedAt) ||
    row.savedAt <= 0 ||
    !["", ...devices].includes(row.peer) ||
    !row.answers ||
    typeof row.answers !== "object" ||
    Array.isArray(row.answers) ||
    !Object.entries(row.answers).every(
      ([id, result]) =>
        observationIds.includes(id) &&
        (row.peer !== "" || !pairIds.includes(id)) &&
        ["not-tested", "observed", "problem"].includes(result),
    )
  )
    throw Error("Invalid observation");
}
// Compare local calendar days, including 23- and 25-hour DST days. Saving
// another observation does not reset a recorded first visit or advance it.
function day(time: number) {
  const date = new Date(time);
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}
export function canRecordReturn(previous: SavedCheck | null, now = Date.now()) {
  return (
    previous?.answers.start === "observed" &&
    previous.startDay !== undefined &&
    now >= previous.savedAt &&
    now - previous.savedAt < 7 * 86400000 &&
    day(now) > previous.startDay
  );
}
function observation(
  previous: SavedCheck | null,
  choices: Choices,
  now: number,
): SavedCheck {
  if (Object.keys(choices).sort().join() !== "answers,peer")
    throw Error("Invalid observation fields");
  const next: SavedCheck = { ...choices, savedAt: now };
  validate(next);
  if (previous) validate(previous);
  // A legacy answer with no date remains exactly as the user left it.
  // Re-exporting it or changing another field cannot certify a return.
  if (choices.answers.start === "observed")
    next.startDay = previous?.startDay ?? day(now);
  const result = choices.answers.tomorrow;
  if (result && result !== "not-tested") {
    if (previous?.answers.tomorrow === result) {
      next.returnTiming =
        next.startDay === undefined
          ? "unverified"
          : (previous.returnTiming ?? "unverified");
    } else {
      if (!canRecordReturn(previous, now) || next.startDay === undefined)
        throw Error("Record a start on a prior day first");
      next.returnTiming = day(now) - next.startDay === 1 ? "next-day" : "later";
    }
  }
  validate(next);
  return next;
}
// The storage key and the exported device must impose the same constraint.
// A signed Windows upgrade is unrelated to opening the app on another OS.
function checkUpgrade(row: SavedCheck, windows: boolean) {
  if (!windows && row.answers.upgrade && row.answers.upgrade !== "not-tested")
    throw Error("Windows upgrade requires Windows");
}
// Export only fixed answers and a coarse interval. Transfer observations
// need a named platform. An old report cannot confirm an offline restart.
export function checkReport(
  language: "en" | "de",
  device: InstallPlatform,
  standaloneNow: boolean,
  previous: SavedCheck | null,
  choices: Choices,
  now = Date.now(),
) {
  const row = observation(previous, choices, now);
  checkUpgrade(row, device === "windows");
  return {
    version: 2,
    language,
    exportedAt: new Date(now).toISOString(),
    device,
    standaloneNow,
    peer: row.peer || null,
    source: "self-report",
    returnTiming: row.returnTiming ?? "not-tested",
    observations: observationIds.map((id) => ({
      id,
      result: row.answers[id] ?? "not-tested",
    })),
  };
}
// Expose only an explicit recovery action, never the malformed content.
export class InvalidCheck extends Error {
  readonly clear: () => void;
  constructor(clear: () => void) {
    super("Unreadable local check");
    this.clear = clear;
  }
}
export function readCheck(
  db: Store,
  key: string,
  now = Date.now(),
): SavedCheck | null {
  const raw = db.getItem(key);
  if (raw === null) return null;
  let row: SavedCheck;
  try {
    row = JSON.parse(raw) as SavedCheck;
    validate(row);
    // Preserve malformed records until the user explicitly clears them.
    checkUpgrade(row, key.endsWith(":windows"));
    if (JSON.stringify(row) !== raw) throw Error("Noncanonical observation");
  } catch {
    throw new InvalidCheck(() => {
      if (db.getItem(key) !== raw) throw Error("Observation changed");
      db.removeItem(key);
    });
  }
  // Expire on access. An absent observation never implies a failed or successful visit.
  if (now - row.savedAt >= 7 * 86400000) {
    clearCheck(db, key, row);
    return null;
  }
  return row;
}
function checkRevision(db: Store, key: string, previous: SavedCheck | null) {
  // A second tab may have saved a different device pair or erased the check.
  if (db.getItem(key) !== (previous ? JSON.stringify(previous) : null))
    throw Error("Observation changed");
}
export function storeCheck(
  db: Store,
  key: string,
  previous: SavedCheck | null,
  choices: Choices,
  now = Date.now(),
): SavedCheck {
  // Use exactly the same observation checks for persistence and export.
  const next = observation(previous, choices, now);
  checkUpgrade(next, key.endsWith(":windows"));
  checkRevision(db, key, previous);
  db.setItem(key, JSON.stringify(next));
  return next;
}
export function clearCheck(db: Store, key: string, previous: SavedCheck) {
  checkRevision(db, key, previous);
  db.removeItem(key);
}
