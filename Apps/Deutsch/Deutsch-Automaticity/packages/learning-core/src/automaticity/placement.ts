import { isRecord, type Language } from "./contracts";
import type { CoachTask } from "./coach-bank";
import type { CoachAttempt } from "./coach-policy";
import {
  placementBank,
  placementLevels,
  type PlacementItem,
} from "./placement-bank";
import type { LocalStore } from "./storage";
import { replayExtended, extendedResult } from "./placement-extended";
import type { ExtendedMethod } from "./placement-extended-bank";

type Choice = number | null;
export interface PlacementRound {
  variant: 0 | 1;
  method?: ExtendedMethod;
  answers: readonly Choice[];
}
export interface PlacementState {
  version: 1;
  language: Language;
  completed?: PlacementRound;
  pending?: PlacementRound;
  later?: true;
}
export const placementKey = (language: Language) =>
  `automaticity:v2:${language}:placement`;
type Trial = { item: PlacementItem; pick: Choice; hit: boolean; rank: number };

function nextItem(language: Language, variant: 0 | 1, rows: Trial[]) {
  const last = rows.at(-1);
  const count = rows.length;
  // Start in the middle. Stop after the fundamentals if the first two
  // challenges were too hard. At most one extra probe resolves a mixed result.
  if (
    count >= 5 ||
    (count === 3 && last?.rank === 0) ||
    (count === 4 && (last?.rank === 5 || rows.filter((r) => r.hit).length >= 3))
  )
    return null;
  const rank = last
    ? Math.max(0, Math.min(5, last.rank + (last.hit ? 1 : -1)))
    : 2;
  const order = placementLevels
    .map((_, i) => i)
    .sort((a, b) => Math.abs(a - rank) - Math.abs(b - rank));
  for (const index of order) {
    const bank = placementBank[language];
    for (const offset of [variant, 1 - variant]) {
      const item = bank[index * 2 + offset]!;
      if (!rows.some((r) => r.item === item)) return item;
    }
  }
  return null;
}

// Reconstruct the path from the chosen option numbers. No score, skill, text
// or externally supplied question ID is trusted when restoring a round.
function replay(language: Language, round: PlacementRound) {
  if (
    (round.variant !== 0 && round.variant !== 1) ||
    !Array.isArray(round.answers) ||
    round.answers.length > 5
  )
    throw Error("Invalid placement round");
  const rows: Trial[] = [];
  for (const pick of round.answers) {
    const item = nextItem(language, round.variant, rows);
    if (!item || !(pick === null || pick === 0 || pick === 1 || pick === 2))
      throw Error("Invalid placement response");
    rows.push({
      item,
      pick,
      hit: pick === item.correct,
      rank: placementLevels.indexOf(item.level),
    });
  }
  return { rows, step: nextItem(language, round.variant, rows) };
}
export function placementStep(language: Language, round: PlacementRound) {
  return round.method !== undefined
    ? replayExtended(language, round).step
    : replay(language, round).step;
}
export function placementResult(language: Language, round: PlacementRound) {
  if (round.method !== undefined) return extendedResult(language, round);
  const { rows, step } = replay(language, round);
  if (step) return null;
  const hits = rows.filter((r) => r.hit);
  const errors = rows
    .filter((r) => !r.hit && r.pick !== null)
    .sort((a, b) => a.rank - b.rank);
  const unknown = rows
    .filter((r) => r.pick === null)
    .sort((a, b) => a.rank - b.rank);
  const graded = hits.length + errors.length;
  const focus = (errors[0] ?? unknown[0] ?? rows.at(-1))!.item;
  // Recognition of a single hard item must not mask a gap on an easier
  // construction. Suggest practice material, never award a CEFR level.
  const anchor = hits
    .filter((r) => r.rank <= (errors[0]?.rank ?? 5))
    .sort((a, b) => b.rank - a.rank)[0];
  const band =
    graded < 2 || !anchor
      ? null
      : anchor.rank < 2
        ? "A1–A2"
        : anchor.rank < 4
          ? "B1–B2"
          : "C1–C2";
  return {
    correct: hits.length,
    graded,
    errors,
    unknown,
    focus,
    band,
    rows,
    estimatedLevel: null,
    mixed: false,
    levels: undefined,
    domains: undefined,
  };
}
export function placementLink(item: PlacementItem) {
  return (
    "/practice?" +
    new URLSearchParams({ level: item.level, topic: item.topic }).toString()
  );
}

// Placement may guide the next unseen construction, never override real
// evidence. Leave every attempted skill in its original slots so ties among
// reviews, repairs and transfer contexts keep their existing priority.
export function prioritizePlacementBand(
  tasks: readonly CoachTask[],
  placementSkill: string | undefined,
  attempts: readonly CoachAttempt[],
  practiceBand?: "A" | "B" | "C" | null,
): readonly CoachTask[] {
  const seed = tasks.find((t) => t.id === placementSkill);
  if (!seed) return tasks; // Legacy profiles stored broad skills with no level.
  const items = placementBank[seed.language];
  const focus = items.find((item) => item.taskId === seed.id);
  // A single missed higher-level item must not move all subsequent tasks above the recommended range.
  if (!focus || practiceBand === null) return tasks;
  const attempted = new Set(
    attempts.filter((a) => !a.conversation).map((a) => a.taskId),
  );
  const seen = new Set(
    tasks.filter((t) => attempted.has(t.id)).map((t) => t.skill),
  );
  const band = items.filter(
    (item) =>
      item.level[0] === (practiceBand ?? focus.level[0]) &&
      !seen.has(item.skill),
  );
  if (!band.length) return tasks;

  // Prefer the exact subskill and level, then other prompts in the same band.
  // Stable sorting preserves curriculum order among unrelated tasks.
  const priority = new Map(
    band.map((item) => [
      item.taskId,
      item === focus ? 0 : item.level === focus.level ? 1 : 2,
    ]),
  );
  const unseen = tasks
    .filter((t) => !seen.has(t.skill))
    .sort((a, b) => (priority.get(a.id) ?? 3) - (priority.get(b.id) ?? 3));
  let index = 0;
  return tasks.map((t) => (seen.has(t.skill) ? t : unseen[index++]!));
}

function checkPlacement(value: unknown, language: Language): PlacementState {
  // This check also guards device sync. Keep only the recognised schema,
  // so an unexpected field cannot carry text into a progress snapshot.
  if (
    !isRecord(value) ||
    Object.keys(value).some(
      (key) =>
        !["version", "language", "pending", "completed", "later"].includes(key),
    ) ||
    value.version !== 1 ||
    value.language !== language ||
    (value.later !== undefined && value.later !== true)
  )
    throw Error("Invalid placement state");
  for (const key of ["pending", "completed"] as const) {
    const round = value[key];
    if (round === undefined) continue;
    if (
      !isRecord(round) ||
      Object.keys(round).some(
        (field) =>
          field !== "answers" && field !== "variant" && field !== "method",
      ) ||
      !Array.isArray(round.answers) ||
      (round.method !== undefined &&
        round.method !== "extended-v1" &&
        round.method !== "extended-v2") ||
      (round.variant !== 0 && round.variant !== 1)
    )
      throw Error("Invalid placement data");
    const done =
      placementStep(language, {
        variant: round.variant,
        answers: round.answers,
        ...(round.method !== undefined ? { method: round.method } : {}),
      }) === null;
    if (done !== (key === "completed")) throw Error("Invalid placement status");
  }
  return value as unknown as PlacementState;
}
export function readPlacement(
  store: Pick<LocalStore, "getItem">,
  language: Language,
): PlacementState {
  const bytes = store.getItem(placementKey(language));
  return bytes === null
    ? { version: 1, language }
    : checkPlacement(JSON.parse(bytes), language);
}
export function savePlacement(
  store: Pick<LocalStore, "getItem" | "setItem">,
  previous: PlacementState,
  next: PlacementState,
) {
  const { language } = previous;
  checkPlacement(next, language);
  if (
    JSON.stringify(previous) !== JSON.stringify(readPlacement(store, language))
  )
    throw Error("Placement changed");
  const bytes = JSON.stringify(next),
    key = placementKey(language);
  store.setItem(key, bytes);
  if (store.getItem(key) !== bytes) throw Error("Placement not saved");
}
export function initialPlacement(
  store: Pick<LocalStore, "getItem">,
  language: Language,
) {
  try {
    const completed = readPlacement(store, language).completed;
    if (!completed) return undefined;
    const result = placementResult(language, completed);
    // Even a perfect recognition round needs a level-appropriate production baseline.
    // Preserve the concrete task and the suggested practice range independently.
    if (!result || (completed.method !== undefined && !result.estimatedLevel))
      return undefined;
    const letter = result.band?.[0];
    const band: "A" | "B" | "C" | null =
      letter === "A" || letter === "B" || letter === "C" ? letter : null;
    return { skill: result.focus.taskId, band };
  } catch {
    return undefined;
  }
}

// Retain the original single-value API for older clients and backup checks.
export function initialPlacementSkill(
  store: Pick<LocalStore, "getItem">,
  language: Language,
) {
  return initialPlacement(store, language)?.skill;
}
