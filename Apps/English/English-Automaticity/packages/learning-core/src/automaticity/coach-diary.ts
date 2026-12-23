import {
  addDays,
  coachDay,
  sessionProgress,
  needsCoachRetry,
  type CoachState,
  type CoachTraining,
} from "./daily-coach";
import {
  assessCoach,
  coachExampleIndex,
  reviewedExample,
  selectCoachTask,
  coachEvidence,
  type CoachAttempt,
  type CoachDecision,
} from "./coach-policy";
import { prioritizePlacementBand } from "./placement";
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
export function guidedSession(s: CoachState, day: string) {
  const plan = coachDay(s, day);
  const progress = sessionProgress(s, day);
  const guided =
    plan.plan === "guided45" ||
    (plan.plan === "regular10" && (!plan.done.length || progress.tracked));
  const activity = guided ? plan.blocks[progress.index]?.[0] : undefined;
  const attempts = (s.training?.attempts ?? [])
    .slice(progress.stageStart)
    .filter((a) => a.day === day);
  return {
    plan,
    progress,
    guided,
    activity,
    attempts,
    report: guided && (plan.complete || activity === "dailyReport"),
  };
}
export function currentQuestion(
  s: CoachState,
  day: string,
  bank: readonly CoachTask[],
): CoachDecision {
  const { attempts } = diary(s);
  const tasks = bank.filter((t) => t.language === s.language);
  const session = guidedSession(s, day);
  const today = attempts.filter((a) => a.day === day && !a.conversation);
  const first = today[0];
  const last = today.at(-1);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  // A sync can change the ranking after the first baseline answer. Honour
  // that skill for the opening exercise, then let live attempts guide practice.
  const baseline = s.personal?.enabled ? s.personal.cycles[day] : undefined;
  const focus =
    first && session.plan.plan === "regular10"
      ? byId.get(first.taskId)?.skill
      : !first && session.plan.plan === "guided45" && baseline?.pre.length
        ? baseline.skill
        : null;
  const focused = focus ? tasks.filter((t) => t.skill === focus) : tasks;
  const pool = focused.length ? focused : tasks;
  // Only the very first prompt can be seeded by the brief recognition check.
  // Real production, retries and due reviews take precedence thereafter.
  if (!attempts.length && s.placementSkill) {
    // Prefer a precise diagnostic exercise, keeping earlier skill-only profiles usable.
    const task =
      pool.find((t) => t.id === s.placementSkill) ??
      pool.find((t) => t.skill === s.placementSkill);
    if (task) return { task, phase: "first", reason: "baseline" };
  }
  // Keep the first unseen prompts near the diagnostic result after a successful transfer.
  const usual = selectCoachTask(
    prioritizePlacementBand(pool, s.placementSkill, attempts, s.practiceBand),
    attempts,
    day,
    // The short-day decision applies only today and does not change level or preferences.
    session.plan.plan === "regular10",
  );
  if (!session.guided || session.report) return usual;
  if (session.activity === "spontaneous") {
    const spoken = session.attempts.find((a) => a.conversation);
    const target = spoken
      ? byId.get(spoken.taskId)
      : last
        ? byId.get(last.taskId)
        : null;
    return { task: target ?? usual.task, reason: "transfer", phase: "first" };
  }
  if (
    session.activity === "revisePattern" &&
    needsCoachRetry(session.attempts)
  ) {
    const failed = last && byId.get(last.taskId);
    if (failed) return { task: failed, phase: "retry", reason: "repair" };
  }
  if (session.activity === "revisePattern" && !session.attempts.length) {
    // Recall the learner's own confirmed error, even if they repaired it earlier today.
    const errors = new Map<CoachTask, number>();
    for (const a of today) {
      const t = byId.get(a.taskId);
      if (t && a.outcome === "error") errors.set(t, (errors.get(t) ?? 0) + 1);
    }
    const priority = [...errors.entries()].sort(
      ([a, x], [b, y]) => y - x || b.impact - a.impact,
    )[0]?.[0];
    if (priority) return { task: priority, phase: "retry", reason: "repair" };
    const source = last && byId.get(last.taskId);
    if (source) {
      const seen = new Set(
        attempts
          .filter((a) => !a.conversation && a.day <= day)
          .map((a) => a.taskId),
      );
      const other = pool.find(
        (t) =>
          t.skill === source.skill &&
          t.domain !== source.domain &&
          !seen.has(t.id),
      );
      if (other) return { task: other, phase: "transfer", reason: "transfer" };
      return { task: source, phase: "retry", reason: "repair" };
    }
  }
  return usual;
}
// Reject obvious placeholders before they unlock the next stage. This is
// an input check only: unfamiliar sentences remain ungraded and retryable.
export function coachSentence(text: string) {
  const words =
    text
      .normalize("NFC")
      .toLowerCase()
      .match(/\p{L}+/gu) ?? [];
  return (
    text.length <= 2000 &&
    words.length >= 2 &&
    new Set(words).size >= 2 &&
    words.some((w) => w.length >= 2)
  );
}
// Route a single follow-up by discourse cues, without inferring proficiency or storing transcripts.
function conversationCue(
  language: CoachState["language"],
  text: string,
): CoachAttempt["cue"] {
  const de = language === "de";
  // Avoid ambiguous standalone German words such as temporal als and the question particle denn.
  const value = text.toLowerCase().replaceAll("\u2019", "'");
  if (
    (de
      ? /\b(?:unsicher|nicht sicher|wei\u00DF nicht|weiss nicht|vielleicht)\b/u
      : /\b(?:unsure|not sure|don't know|do not know|maybe)\b/u
    ).test(value)
  )
    return "uncertain";
  if (
    (de
      ? /\b(?:falls|wenn|sofern)\b/u
      : /\b(?:if|unless|provided that)\b/u
    ).test(value)
  )
    return "condition";
  if (
    (de
      ? /\b(?:vergleich|besser als|schlechter als|wichtiger als|hingegen|dagegen)\b/u
      : /\b(?:than|whereas|compared|unlike)\b/u
    ).test(value)
  )
    return "compare";
  if (
    (de
      ? /\b(?:weil|deshalb|deswegen)\b/u
      : /\b(?:because|therefore|that's why)\b/u
    ).test(value)
  )
    return "reason";
  return undefined;
}
export function train(
  s: CoachState,
  day: string,
  tasks: readonly CoachTask[],
  taskId: string,
  response: CoachResponse,
): CoachState {
  const { activity, report, plan, guided } = guidedSession(s, day);
  if (report) throw Error("Session is in review");
  const conversation = activity === "spontaneous";
  const { task, phase } = currentQuestion(s, day, tasks);
  const { attempts, timer, help, minutes } = diary(s);
  if (
    taskId !== task.id ||
    day < s.started ||
    (attempts.at(-1)?.day ?? "") > day
  )
    throw Error("Expired question");
  if (response.mode === "text" && !coachSentence(response.text))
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
  const cue =
    conversation && response.mode === "text"
      ? conversationCue(s.language, response.text)
      : undefined;
  // Sequence numbers collide when two offline devices answer the same prompt.
  const instance =
    globalThis.crypto.randomUUID?.() ??
    globalThis.crypto.getRandomValues(new Uint32Array(4)).join("-");
  const example =
    response.mode === "text" && !conversation
      ? coachExampleIndex(task, response.text)
      : undefined;
  const event: CoachAttempt = {
    ...(example !== undefined ? { example } : {}),
    ...(cue ? { cue } : {}),
    id: `${day}-${attempts.length + 1}-${instance}`,
    day,
    phase,
    taskId,
    ...(conversation ? { conversation: true as const } : {}),
    assisted,
    mode: response.mode,
    outcome:
      response.mode === "text" && !conversation
        ? assessCoach(task, response.text)
        : "unrated",
    latencyMs:
      response.mode === "text" &&
      !conversation &&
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
  const days =
    guided && !s.days[day]
      ? { ...s.days, [day]: { plan: plan.plan, done: [] } }
      : s.days;
  return {
    ...s,
    days,
    training: { attempts: [...attempts, event], timer, minutes },
  };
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
  const { independent, skills, transfers } = coachEvidence(
    library,
    records,
    day,
  );
  const today = records.filter((a) => a.day === day);
  const scored = records.filter((a) => independent.has(a.id));
  const current = scored.filter((a) => a.day === day);
  const known = new Set<string>();
  const timings: number[] = [];
  for (const a of records) {
    if (a.conversation) continue;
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
  // Unrated work counts as activity only, never as evidence of acquiring a phrase.
  const exposed = (a: CoachAttempt) =>
    !a.conversation && a.mode === "text" && a.outcome !== "unrated";
  const written = today.filter(exposed);
  // Calendar windows report actual independent attempts, not minutes or assumed proficiency.
  const windowCounts = (rows: CoachAttempt[]) => ({
    days: new Set(rows.map((a) => a.day)).size,
    count: rows.length,
    matches: rows.filter((a) => a.outcome === "match").length,
    transfers: rows.filter((a) => transfers.has(a.id)).length,
  });
  const month = scored.filter((a) => a.day >= addDays(day, -29));
  const newWords = Array.from(
    new Set(
      written
        .filter(
          (a) =>
            !records.some(
              (e) => exposed(e) && e.day < day && e.taskId === a.taskId,
            ),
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
  // Count each reviewed error form separately so the report reproduces the same correction.
  const errorCounts = new Map<string, { task: CoachTask; count: number }>();
  for (const a of today)
    if (a.outcome === "error") {
      const t = byId.get(a.taskId)!;
      const key = t.id + "#" + (a.example ?? "");
      errorCounts.set(key, {
        task: reviewedExample(t, a.example),
        count: (errorCounts.get(key)?.count ?? 0) + 1,
      });
    }
  const errors = [...errorCounts.values()]
    .sort((a, b) => b.count - a.count || b.task.impact - a.task.impact)
    .slice(0, 3);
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
      new Set(written.map((a) => byId.get(a.taskId)!.chunk)),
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
    windows: { week: windowCounts(week), month: windowCounts(month) },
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
    next: selectCoachTask(
      prioritizePlacementBand(
        library,
        s.placementSkill,
        records,
        s.practiceBand,
      ),
      records,
      addDays(day, 1),
    ).task.title,
  };
}
