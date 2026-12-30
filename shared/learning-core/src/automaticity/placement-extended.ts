import type { Language } from "./contracts";
import {
  placementBank,
  placementLevels,
  type PlacementItem,
} from "./placement-bank";
import {
  extendedBank,
  type PlacementDomain,
  type ExtendedMethod,
} from "./placement-extended-bank";

type Choice = number | null;
export interface ExtendedRound {
  method?: ExtendedMethod;
  variant: 0 | 1;
  answers: readonly Choice[];
}
type Trial = { item: PlacementItem; pick: Choice; hit: boolean; rank: number };
const domains = ["grammar", "vocabulary", "reading"] as const;
const domainOf = (item: PlacementItem): PlacementDomain =>
  item.domain ?? "grammar";
const rankOf = (item: PlacementItem) => placementLevels.indexOf(item.level);
const forRank = (rows: readonly Trial[], rank: number) =>
  rows.filter((r) => r.rank === rank);
const hits = (rows: readonly Trial[]) => rows.filter((r) => r.hit).length;
const orderedRank = (values: number[], wanted: number) =>
  values.sort(
    (a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || a - b,
  )[0]!;
const notAsked = (item: PlacementItem, rows: readonly Trial[]) =>
  !rows.some((r) => r.item.prompt === item.prompt);

function next(
  bank: readonly PlacementItem[],
  variant: 0 | 1,
  rows: readonly Trial[],
): PlacementItem | null {
  if (rows.length >= 36) return null;
  if (rows.length < 24) {
    const last = rows.at(-1);
    const completed = placementLevels.map(
      (_, rank) => forRank(rows, rank).length,
    );
    const available = completed
      .map((count, i) => (count < 4 ? i : -1))
      .filter((i) => i >= 0);
    const target =
      last && completed[last.rank]! < 4
        ? last.rank
        : orderedRank(
            available,
            last
              ? Math.max(
                  0,
                  Math.min(
                    5,
                    last.rank + (hits(forRank(rows, last.rank)) >= 3 ? 1 : -1),
                  ),
                )
              : 2,
          );
    const items = bank.slice(target * 8, target * 8 + 8);
    return items[
      [variant, 2 + variant, 4 + variant, 6 + variant][completed[target]!]!
    ]!;
  }
  const base = rows.slice(0, 24);
  const scores = placementLevels.map((_, rank) => hits(forRank(base, rank)));
  const top = scores.reduce((a, v, i) => (v >= 3 ? i : a), -1);
  // Probe borderline levels, the highest apparent level, gaps below it, and
  // the level just beyond it if there was any success. No single lucky answer
  // can establish an upper-level estimate.
  const needs = scores
    .map((value, rank) => ({ value, rank }))
    .filter(
      ({ rank, value }) =>
        (value >= 2 && value <= 3) ||
        rank === top ||
        (rank < top && value < 3) ||
        (rank === top + 1 && value === 1),
    )
    .map((x) => x.rank);
  const pending = needs.filter((rank) => forRank(rows, rank).length < 6);
  if (!pending.length) return null;
  const rank = orderedRank(pending, Math.max(0, top));
  const trial = forRank(rows, rank);
  const correctDomains = new Set(
    trial.filter((t) => t.hit).map((t) => domainOf(t.item)),
  );
  const latest = trial.length === 5 ? domainOf(trial.at(-1)!.item) : null;
  const choices = bank
    .slice(rank * 8, rank * 8 + 8)
    .filter((q) => notAsked(q, rows));
  choices.sort(
    (a, b) =>
      Number(correctDomains.has(domainOf(a))) -
        Number(correctDomains.has(domainOf(b))) ||
      Number(domainOf(a) === latest) - Number(domainOf(b) === latest),
  );
  return choices[0] ?? null;
}
export function replayExtended(language: Language, round: ExtendedRound) {
  if (
    (round.variant !== 0 && round.variant !== 1) ||
    !Array.isArray(round.answers) ||
    round.answers.length > 36
  )
    throw Error("Invalid extended placement round");
  const bank = extendedBank(language, round.method);
  const rows: Trial[] = [];
  for (const pick of round.answers) {
    const item = next(bank, round.variant, rows);
    if (!item || !(pick === null || pick === 0 || pick === 1 || pick === 2))
      throw Error("Invalid extended placement response");
    rows.push({ item, pick, hit: pick === item.correct, rank: rankOf(item) });
  }
  return { rows, step: next(bank, round.variant, rows) };
}
/** Deliberately conservative rules. This is a practice-level estimate of sampled
 *  grammar, vocabulary and reading, not a standardized CEFR proficiency score. */
export function extendedResult(language: Language, round: ExtendedRound) {
  const { rows, step } = replayExtended(language, round);
  if (step) return null;
  const levels = placementLevels.map((level, rank) => {
    const at = forRank(rows, rank),
      correct = hits(at);
    const known = at.filter((r) => r.pick !== null).length;
    const measured = domains.every((domain) =>
      at.some((r) => domainOf(r.item) === domain && r.hit),
    );
    return {
      level,
      asked: at.length,
      correct,
      known,
      supported:
        measured &&
        (at.length === 4 ? correct === 4 : at.length === 6 && correct >= 5),
    };
  });
  let highest = -1;
  for (const [rank, row] of levels.entries()) {
    if (!row.supported) break;
    highest = rank;
  }
  const mixed = levels.slice(highest + 2).some((row) => row.supported);
  // A skipped boundary is not evidence that the next level is too hard.
  const boundary = levels[highest + 1];
  const incomplete = boundary !== undefined && boundary.known < 3;
  const estimatedLevel =
    highest < 0 || mixed || incomplete ? null : placementLevels[highest]!;
  const band =
    estimatedLevel === null
      ? null
      : highest < 2
        ? "A1-A2"
        : highest < 4
          ? "B1-B2"
          : "C1-C2";
  const errors = rows
    .filter((r) => !r.hit && r.pick !== null)
    .sort((a, b) => a.rank - b.rank);
  const unknown = rows
    .filter((r) => r.pick === null)
    .sort((a, b) => a.rank - b.rank);
  const original = placementBank[language];
  // A vocabulary/reading miss is not evidence of an unrelated grammatical error.
  // Offer a real curriculum anchor at the boundary, prioritizing an actual legacy
  // grammar miss if there is one, and explain separately what was not measured.
  const target = estimatedLevel
    ? highest
    : Math.max(0, Math.min(5, highest + 1));
  const realMiss = errors.find(
    (r) => r.rank <= target && original.some((i) => i.prompt === r.item.prompt),
  );
  const focus = realMiss
    ? original.find((i) => i.prompt === realMiss.item.prompt)!
    : original[target * 2 + round.variant]!;
  return {
    correct: hits(rows),
    graded: rows.filter((r) => r.pick !== null).length,
    errors,
    unknown,
    focus,
    band,
    rows,
    estimatedLevel,
    mixed,
    levels,
    domains: domains.map((domain) => {
      const at = rows.filter((r) => domainOf(r.item) === domain);
      return {
        domain,
        asked: at.length,
        correct: hits(at),
        known: at.filter((r) => r.pick !== null).length,
      };
    }),
  };
}
