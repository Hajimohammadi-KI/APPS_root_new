import {
  addDays,
  coachDay,
  type CoachState,
  type CoachTraining,
} from "./daily-coach";
import {
  assessCoach,
  selectCoachTask,
  coachMemory,
  independentCoachAttemptIds,
  type CoachAttempt,
} from "./coach-policy";
import type { CoachTask } from "./coach-bank";

export type CoachResponse =
  | {
      mode: "text";
      text: string;
      pasted?: boolean;
      transcribedMs?: number;
      latencyMs: number | null;
    }
  | { mode: "speech"; durationMs: number };
function diary(s: CoachState): CoachTraining {
  return s.training ?? { attempts: [], timer: false, minutes: {} };
}
const changed = (
  s: CoachState,
  fields: Partial<CoachTraining>,
): CoachState => ({ ...s, training: { ...diary(s), ...fields } });
export const timed = (s: CoachState, timer: boolean) => changed(s, { timer });
export function hint(s: CoachState, day: string, task: CoachTask) {
  if (task.language !== s.language) throw Error("Invalid task");
  return changed(s, { help: { day, taskId: task.id } });
}
export function savePracticeMinutes(s: CoachState, day: string, value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 1440)
    throw Error("Invalid time");
  return changed(s, { minutes: { ...diary(s).minutes, [day]: value } });
}
export function currentQuestion(
  s: CoachState,
  day: string,
  bank: readonly CoachTask[],
) {
  const { attempts } = diary(s);
  const tasks = bank.filter((t) => t.language === s.language);
  const first = attempts.find((a) => a.day === day);
  const focus =
    first && coachDay(s, day).plan === "regular10"
      ? tasks.find((t) => t.id === first.taskId)?.skill
      : null;
  return selectCoachTask(
    focus ? tasks.filter((t) => t.skill === focus) : tasks,
    attempts,
    day,
  );
}
export function train(
  s: CoachState,
  day: string,
  tasks: readonly CoachTask[],
  taskId: string,
  response: CoachResponse,
): CoachState {
  const { task, phase } = currentQuestion(s, day, tasks);
  const { attempts, timer, help, minutes } = diary(s);
  if (
    taskId !== task.id ||
    day < s.started ||
    (attempts.at(-1)?.day ?? "") > day
  )
    throw Error("Expired question");
  if (
    response.mode === "text" &&
    (!response.text.trim() || response.text.length > 2000)
  )
    throw Error("Empty or long response");
  const durationMs =
    response.mode === "speech" ? response.durationMs : response.transcribedMs;
  if (
    (response.mode === "speech" || durationMs !== undefined) &&
    (typeof durationMs !== "number" ||
      !Number.isSafeInteger(durationMs) ||
      durationMs < 1 ||
      durationMs > 3600000)
  )
    throw Error("Invalid recording duration");
  const assisted =
    (response.mode === "text" &&
      (response.pasted === true || durationMs !== undefined)) ||
    (help?.day === day && help.taskId === task.id);
  const event: CoachAttempt = {
    id: `${day}-${attempts.length + 1}`,
    day,
    phase,
    taskId,
    assisted,
    mode: response.mode,
    outcome:
      response.mode === "text" ? assessCoach(task, response.text) : "unrated",
    latencyMs:
      response.mode === "text" &&
      timer &&
      !assisted &&
      response.latencyMs !== null &&
      Number.isFinite(response.latencyMs) &&
      response.latencyMs >= 0 &&
      response.latencyMs <= 3600000
        ? Math.round(response.latencyMs)
        : null,
    durationMs: durationMs ?? null,
  };
  return { ...s, training: { attempts: [...attempts, event], timer, minutes } };
}
export function coachReport(
  s: CoachState,
  day: string,
  tasks: readonly CoachTask[],
) {
  const book = diary(s);
  const library = tasks.filter((t) => t.language === s.language);
  const byId = new Map(library.map((t) => [t.id, t]));
  const records = book.attempts.filter(
    (a) => a.day <= day && byId.has(a.taskId),
  );
  const independent = independentCoachAttemptIds(library, records, day);
  const skills = coachMemory(library, records, day);
  const today = records.filter((a) => a.day === day);
  const scored = records.filter((a) => independent.has(a.id));
  const current = scored.filter((a) => a.day === day);
  const known = new Set<string>();
  const timings: number[] = [];
  for (const a of records) {
    if (
      a.day >= addDays(day, -6) &&
      a.latencyMs !== null &&
      known.has(a.taskId) &&
      independent.has(a.id)
    )
      timings.push(a.latencyMs);
    known.add(a.taskId);
  }
  const ratio = (rows: CoachAttempt[], category: CoachTask["category"]) => {
    const tries = rows.filter((a) => byId.get(a.taskId)?.category === category);
    return {
      matches: tries.filter((a) => a.outcome === "match").length,
      count: tries.length,
    };
  };
  const week = scored.filter((a) => a.day >= addDays(day, -6));
  const previous = scored.filter(
    (a) => a.day < addDays(day, -6) && a.day >= addDays(day, -13),
  );
  const repeats = (window: CoachAttempt[]) => {
    const wrong = new Set<string>();
    let count = 0;
    const ids = new Set(window.map((a) => a.id));
    for (const a of scored)
      if (a.outcome === "error") {
        const key = byId.get(a.taskId)!.skill;
        if (ids.has(a.id) && wrong.has(key)) count++;
        wrong.add(key);
      }
    return { matches: count, count: window.length };
  };
  const speech = today.filter((a) => a.durationMs !== null);
  const newWords = Array.from(
    new Set(
      today
        .filter(
          (a) => !records.some((e) => e.day < day && e.taskId === a.taskId),
        )
        .map(
          (a) =>
            byId.get(a.taskId)!.vocabulary.de +
            " · " +
            byId.get(a.taskId)!.vocabulary.en +
            " · " +
            byId.get(a.taskId)!.vocabulary.fa,
        ),
    ),
  );
  const errorCounts = new Map<CoachTask, number>();
  for (const a of today)
    if (a.outcome === "error") {
      const t = byId.get(a.taskId)!;
      errorCounts.set(t, (errorCounts.get(t) ?? 0) + 1);
    }
  const errors = [...errorCounts]
    .sort(([a, x], [b, y]) => y - x || b.impact - a.impact)
    .slice(0, 3)
    .map(([task, count]) => ({ task, count }));
  const first = scored[0]?.day;
  const baseline = scored.filter((a) => a.day === first);
  return {
    day,
    goal: s.prefs.goal,
    minutes: book.minutes[day] ?? null,
    skills,
    exhausted: skills
      .filter(
        (s) =>
          s.stage < 3 &&
          library
            .filter((t) => t.skill === s.skill)
            .every((t) => known.has(t.id)),
      )
      .map((s) => s.skill),
    errors,
    topics: Array.from(new Set(today.map((a) => byId.get(a.taskId)!.title))),
    phrases: Array.from(
      new Set(today.map((a) => byId.get(a.taskId)!.chunk)),
    ).slice(0, 5),
    newWords,
    independent: current.length,
    correct: current.filter((a) => a.outcome === "match").length,
    assisted: today.filter((a) => a.assisted).length,
    retries: today.filter((a) => a.phase === "retry").length,
    unrated: today.filter(
      (a) => a.outcome === "unrated" || a.outcome === "style",
    ).length,
    recordingMs: speech.length
      ? speech.reduce((n, a) => n + (a.durationMs ?? 0), 0)
      : null,
    latencyMs: timings.length
      ? Math.round(timings.reduce((a, b) => a + b, 0) / timings.length)
      : null,
    latencyCount: timings.length,
    week: {
      verb: ratio(week, "verb"),
      inflection: ratio(week, "inflection"),
      repeated: repeats(week),
      previous: repeats(previous),
    },
    baseline: {
      day: first ?? null,
      verb: ratio(baseline, "verb"),
      inflection: ratio(baseline, "inflection"),
    },
    next: selectCoachTask(library, records, addDays(day, 1)).task.title,
  };
}
