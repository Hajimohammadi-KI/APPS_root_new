import type { CoachState } from "./daily-coach";
import { coachBank } from "./coach-bank";
import { currentQuestion, guidedSession } from "./coach-diary";
import { practiceDay } from "./daily-plan";
import {
  personalItems,
  personalDayMs,
  personalPhases,
  type PersonalCycle,
  type PersonalPhase,
  type PersonalMark,
  type PersonalItem,
} from "./personal-items";

// A personal measurement is not a teaching attempt. It never advances a
// lesson, grants XP or changes the existing placement or mastery evidence.
export function personalPreference(
  state: CoachState,
  enabled: boolean,
): CoachState {
  if (state.personal?.enabled === enabled) return state;
  return {
    ...state,
    personal: { enabled, cycles: state.personal?.cycles ?? {} },
  };
}
export function postponePersonal(state: CoachState, day: string): CoachState {
  if (!state.personal?.enabled) throw Error("Checks disabled");
  return { ...state, personal: { ...state.personal, deferred: day } };
}
export function resumePersonal(state: CoachState): CoachState {
  if (!state.personal?.enabled) return state;
  const { deferred: _, ...personal } = state.personal;
  return { ...state, personal };
}
export function personalTitle(state: CoachState, skill: string) {
  return (
    coachBank.find(
      (task) => task.language === state.language && task.skill === skill,
    )?.title ?? skill
  );
}
export function personalProgress(
  state: CoachState,
  origin: string,
  now: number,
) {
  const cycle = state.personal?.cycles[origin];
  if (!cycle) throw Error("Missing check");
  const end = cycle.endedAt;
  const today = practiceDay(new Date(now).toISOString());
  const due = (delay: number) =>
    end === undefined ? null : end + delay * personalDayMs;
  const count = (marks: PersonalMark[], result: PersonalMark["result"]) =>
    marks.filter((m) => m.result === result).length;
  function phase(name: PersonalPhase) {
    // Clock skew after restore can put a saved response in the future.
    // Exclude it from this snapshot without changing the learner's history.
    const marks = (cycle![name] ?? []).filter((mark) => mark.at <= now);
    const matches = count(marks, "match"),
      other = count(marks, "other");
    const complete = marks.length === 2;
    const comparable = (rows: PersonalMark[]) =>
      rows.length === 2 &&
      rows.every((m) => m.result === "match" || m.result === "other");
    // Count verified target matches. A novel completion is not proof of an error.
    // A skipped or assisted response must not be used to calculate improvement.
    const change =
      name !== "pre" &&
      comparable(marks) &&
      comparable(cycle!.pre.filter((mark) => mark.at <= now))
        ? matches - count(cycle!.pre, "match")
        : null;
    const at =
      name === "pre"
        ? null
        : due(name === "day7" ? 7 : name === "day30" ? 30 : 0);
    const missed =
      !complete &&
      (name === "pre" || name === "post"
        ? origin < today && (name === "pre" || end !== undefined)
        : name === "day7" &&
          end !== undefined &&
          now >= end + 30 * personalDayMs);
    // Scheduled labels describe a target. A pair may arrive days late or straddle two days.
    const elapsedDays =
      end !== undefined && (name === "day7" || name === "day30") && marks.length
        ? {
            first: Math.floor((marks[0]!.at - end) / personalDayMs),
            last: Math.floor((marks.at(-1)!.at - end) / personalDayMs),
          }
        : null;
    return {
      elapsedDays,
      name,
      matches,
      // Skipping a prompt or using help does not provide an independent answer.
      independent: matches + other,
      other,
      assisted: count(marks, "assisted"),
      skipped: count(marks, "skip"),
      answered: marks.length,
      complete,
      at,
      missed,
      change,
      recordedAt: marks.at(-1)?.at ?? null,
    };
  }
  const pre = phase("pre"),
    post = phase("post"),
    day7 = phase("day7"),
    day30 = phase("day30");
  return {
    origin,
    skill: cycle.skill,
    pre,
    post,
    day7,
    day30,
    nextAt:
      !day7.complete && !day7.missed
        ? day7.at
        : !day30.complete
          ? day30.at
          : null,
  };
}
// Compare the same sessions on both sides of each interval. A learner may
// return on day 7 for a different set of topics than on day 30.
export function personalEvidence(state: CoachState, now: number) {
  const cycles = state.personal?.cycles ?? {};
  const reports = Object.keys(cycles)
    .filter((origin) => cycles[origin]!.pre.some((mark) => mark.at <= now))
    .sort()
    .reverse()
    .map((origin) => personalProgress(state, origin, now));
  const rows = reports.flatMap((report) =>
    personalPhases.map((phase) => report[phase]),
  );
  const count = (
    field: "matches" | "other" | "assisted" | "skipped" | "independent",
  ) => rows.reduce((total, row) => total + row[field], 0);
  function compare(phase: Exclude<PersonalPhase, "pre">) {
    let pairs = 0,
      baseline = 0,
      matches = 0,
      latePairs = 0;
    for (const report of reports) {
      const current = report[phase];
      if (current.change === null) continue;
      // A late pair still belongs in the dated history. Keep it out of the
      // target-day count, including when only the second answer arrived late.
      if (
        current.elapsedDays &&
        current.elapsedDays.last > (phase === "day7" ? 7 : 30)
      ) {
        latePairs++;
        continue;
      }
      pairs++;
      baseline += report.pre.matches;
      matches += current.matches;
    }
    return { pairs, baseline, matches, attemptsPerStage: pairs * 2, latePairs };
  }
  // Only this aggregate is suitable for the optional counts-only download.
  // No new learner state, timestamps, skill identifiers or prompts are stored.
  const counts = {
    sessions: reports.length,
    independentBaselines: reports.filter(
      (report) => report.pre.independent === 2,
    ).length,
    matches: count("matches"),
    independent: count("independent"),
    unverified: count("other"),
    skipped: count("skipped"),
    assisted: count("assisted"),
    incomplete: rows.filter(
      (row) =>
        !row.complete &&
        (row.missed || row.answered > 0 || (row.at !== null && row.at <= now)),
    ).length,
    post: compare("post"),
    day7: compare("day7"),
    day30: compare("day30"),
  };
  return { counts, reports };
}
export type PersonalPrompt = {
  origin: string;
  phase: PersonalPhase;
  skill: string;
  item: PersonalItem;
  index: number;
  key: string;
  dueAt: number | null;
};
function prompt(
  state: CoachState,
  origin: string,
  c: PersonalCycle,
  phase: PersonalPhase,
  dueAt: number | null,
): PersonalPrompt {
  const index = c[phase]?.length ?? 0;
  const item = personalItems(state.language, c.skill)[
    personalPhases.indexOf(phase) * 2 + index
  ];
  if (index > 1 || !item) throw Error("Completed check");
  return {
    origin,
    phase,
    skill: c.skill,
    item,
    index,
    key: [state.language, origin, c.skill, phase, index].join("/"),
    dueAt,
  };
}
export function personalPrompt(
  state: CoachState,
  day: string,
  now: number,
  issuedKey?: string,
): PersonalPrompt | null {
  const log = state.personal;
  if (
    !log?.enabled ||
    log.deferred === day ||
    !Number.isFinite(now) ||
    practiceDay(new Date(now).toISOString()) !== day
  )
    return null;
  const cycle = log.cycles[day];
  const training = guidedSession(state, day);
  const guided = training.plan.plan === "guided45";
  // Only today's actual practice can trigger a post-test. No retroactive baseline
  // after coaching has started, even if the learner first enables checks mid-session.
  if (
    cycle?.endedAt !== undefined &&
    now >= cycle.endedAt &&
    now - cycle.endedAt < personalDayMs &&
    (cycle.post?.length ?? 0) < 2 &&
    training.report
  )
    return prompt(state, day, cycle, "post", cycle.endedAt);
  const fresh =
    !state.training?.attempts.some((a) => a.day === day) &&
    !training.plan.done.length &&
    state.training?.help?.day !== day;
  if (guided && fresh && cycle && cycle.pre.length < 2)
    return prompt(state, day, cycle, "pre", null);
  // Surface delayed checks even on a shorter comeback day. Once day 30 opens,
  // a missed weekly observation cannot be backfilled by testing twice at once.
  // One delayed pair per day is enough. Never turn a return from a break
  // into a long queue of tests or immediately start another baseline.
  if (completedFollowUp(state, day)) return null;
  const pending: PersonalPrompt[] = [];
  for (const [origin, c] of Object.entries(log.cycles)) {
    if (c.endedAt === undefined || origin > day) continue;
    const elapsed = now - c.endedAt;
    const phase =
      elapsed >= 30 * personalDayMs
        ? "day30"
        : elapsed >= 7 * personalDayMs
          ? "day7"
          : null;
    if (phase && (c[phase]?.length ?? 0) < 2)
      pending.push(
        prompt(
          state,
          origin,
          c,
          phase,
          c.endedAt + (phase === "day7" ? 7 : 30) * personalDayMs,
        ),
      );
  }
  const due = pending.sort(
    (a, b) => b.index - a.index || a.dueAt! - b.dueAt!,
  )[0];
  // A newly due follow-up cannot replace the still-eligible baseline being
  // typed. Recompute the exact skill and phase instead of trusting a saved key.
  if (!guided || !fresh || cycle) return due ?? null;
  const skill = currentQuestion(state, day, coachBank).task.skill;
  // A follow-up should not be contaminated by another baseline using its own questions.
  if (
    Object.values(log.cycles).some(
      (c) =>
        c.skill === skill && c.endedAt !== undefined && c.day30?.length !== 2,
    )
  )
    return due ?? null;
  const baseline = prompt(state, day, { skill, pre: [] }, "pre", null);
  return due && baseline.key !== issuedKey ? due : baseline;
}
// Normalize typographic variants only. Case, clause order, endings, negation and
// accents can all change the target. No fuzzy match or substring earns credit.
const normalized = (text: string) =>
  text.normalize("NFC").trim().replace(/\s+/gu, " ").replaceAll("’", "'");
export function answerPersonal(
  state: CoachState,
  day: string,
  now: number,
  key: string,
  text: string | null,
  assisted: boolean,
): CoachState {
  const next = personalPrompt(state, day, now, key);
  if (
    !next ||
    next.key !== key ||
    !state.personal ||
    !Number.isSafeInteger(now)
  )
    throw Error("This check is no longer current");
  if (text !== null && (!normalized(text) || text.length > 180))
    throw Error("Enter a completion");
  const { origin, phase, skill, item } = next;
  const mark: PersonalMark = {
    at: now,
    result:
      text === null
        ? "skip"
        : assisted
          ? "assisted"
          : item.answers.some((a) => normalized(a) === normalized(text))
            ? "match"
            : "other",
  };
  const cycle: PersonalCycle = state.personal.cycles[origin] ?? {
    skill,
    pre: [],
  };
  const rows = cycle[phase] ?? [];
  if ((rows.at(-1)?.at ?? 0) > now) throw Error("Device clock has changed");
  // Save each ordinal immediately without retaining typed text or solution keys.
  return {
    ...state,
    personal: {
      ...state.personal,
      cycles: {
        ...state.personal.cycles,
        [origin]: { ...cycle, [phase]: [...rows, mark] },
      },
    },
  };
}

export function completedFollowUp(state: CoachState, day: string) {
  return Object.values(state.personal?.cycles ?? {}).some((c) =>
    [c.day7, c.day30].some(
      (marks) =>
        marks?.length === 2 &&
        practiceDay(new Date(marks[1]!.at).toISOString()) === day,
    ),
  );
}
// Never include the next answer in the feedback for a partially answered pair.
export function personalExamples(
  state: CoachState,
  origin: string,
  phase: PersonalPhase,
) {
  const c = state.personal?.cycles[origin];
  if (!c || c[phase]?.length !== 2) return [];
  const offset = personalPhases.indexOf(phase) * 2;
  return personalItems(state.language, c.skill)
    .slice(offset, offset + 2)
    .map((item) => item.frame.replace("___", item.answers[0]!));
}
