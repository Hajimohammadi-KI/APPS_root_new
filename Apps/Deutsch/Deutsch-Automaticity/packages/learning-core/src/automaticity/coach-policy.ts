import type { CoachTask } from "./coach-bank";
import { addDays } from "./daily-coach";

export interface CoachAttempt {
  conversation?: true;
  // An append-only reviewed pair index keeps feedback consistent without persisting user text.
  example?: number;
  // A coarse cue allows resuming a relevant next question without saving the learner's words.
  cue?: "uncertain" | "reason" | "compare" | "condition";
  id: string;
  day: string;
  taskId: string;
  phase: "first" | "retry" | "transfer" | "review" | "diagnostic";
  assisted: boolean;
  outcome: "match" | "error" | "unrated" | "style";
  mode: "text" | "speech";
  latencyMs: number | null;
  durationMs: number | null;
}

export interface CoachSkill {
  skill: string;
  title: string;
  due: string | null;
  stage: 0 | 1 | 2 | 3 | 4;
  /** Denominator and numerator of unassisted, assessable text responses. */
  independent: number;
  matches: number;
  /** All confirmed errors including unsuccessful repairs. */
  errors: number;
  domains: number;
  /** A tentative explanation to probe with a different example. */
  cause:
    | "unknown"
    | "knowledge"
    | "retrieval"
    | "fluency"
    | "lexical"
    | "transfer"
    | "slip";
}
export interface CoachDecision {
  task: CoachTask;
  phase: CoachAttempt["phase"];
  reason:
    | "baseline"
    | "due"
    | "weakness"
    | "repair"
    | "transfer"
    | "slow"
    | "diagnostic"
    | "next";
}

function clean(text: string) {
  return text
    .normalize("NFC")
    .replace(/(\p{L})’(?=\p{L})/gu, "$1\u0027")
    .trim()
    .replace(/\s+/gu, " ");
}
function matches(text: string, example: string) {
  const expected = clean(example);
  return (
    text === expected ||
    (expected.endsWith(".") && text === expected.slice(0, -1))
  );
}

// Review complete sentence pairs per task. Removing modifiers globally would
// accept misplaced words and lose the learner's intended meaning in feedback.
const reviewedForms: Record<
  string,
  readonly (readonly [string, string, string])[]
> = {
  "de-order-study": [
    [
      "Dann können wir jetzt den Fehler finden.",
      "Dann wir können jetzt den Fehler finden.",
      "بعد می‌توانیم همین حالا خطا را پیدا کنیم.",
    ],
    [
      "Dann können wir den Fehler jetzt finden.",
      "Dann wir können den Fehler jetzt finden.",
      "بعد می‌توانیم همین حالا خطا را پیدا کنیم.",
    ],
    [
      "Dann können wir den Fehler leichter finden.",
      "Dann wir können den Fehler leichter finden.",
      "بعد می‌توانیم خطا را آسان‌تر پیدا کنیم.",
    ],
  ],
  "en-order-study": [
    [
      "Then we can now find the error.",
      "Then we the error can find now.",
      "بعد می‌توانیم همین حالا خطا را پیدا کنیم.",
    ],
    [
      "Then we can find the error now.",
      "Then we the error now can find.",
      "بعد می‌توانیم همین حالا خطا را پیدا کنیم.",
    ],
    [
      "Then we can find the error more easily.",
      "Then we the error can find more easily.",
      "بعد می‌توانیم خطا را آسان‌تر پیدا کنیم.",
    ],
  ],
  "de-order-thesis": [
    [
      "Heute vergleiche ich die beiden Ergebnisse.",
      "Heute ich vergleiche die beiden Ergebnisse.",
      "امروز دو نتیجه را مقایسه می‌کنم.",
    ],
  ],
  "en-order-thesis": [
    [
      "Today I am comparing both results.",
      "Today I both results am comparing.",
      "امروز هر دو نتیجه را مقایسه می‌کنم.",
    ],
  ],
  "de-order-work": [
    [
      "Morgen schicke ich euch den Bericht.",
      "Morgen ich schicke euch den Bericht.",
      "فردا گزارش را برایتان می‌فرستم.",
    ],
  ],
  "en-order-work": [
    [
      "Tomorrow I will send you the report.",
      "Tomorrow I the report will send you.",
      "فردا گزارش را برایتان می‌فرستم.",
    ],
  ],
};
export function reviewedExample(task: CoachTask, index?: number): CoachTask {
  const pair =
    index === undefined ? undefined : reviewedForms[task.id]?.[index];
  if (!pair) return task;
  const [answer, wrong, answerFa] = pair;
  return {
    ...task,
    answer,
    wrong,
    answerFa,
    wrongFa: "منظور احتمالی · " + answerFa,
  };
}
export function coachExampleIndex(task: CoachTask, text: string) {
  const value = clean(text);
  const index = reviewedForms[task.id]?.findIndex(
    ([right, wrong]) => matches(value, right) || matches(value, wrong),
  );
  if (
    index === undefined ||
    index < 0 ||
    matches(value, task.wrong) ||
    [task.answer, ...(task.variants ?? [])].some((a) => matches(value, a))
  )
    return undefined;
  return index;
}

/** The bank can confirm the model or its explicit variants. Other
 * phrasings stay open. A recording alone cannot verify the spoken words. */
export function assessCoach(
  task: CoachTask,
  text: string,
  mode: CoachAttempt["mode"] = "text",
): CoachAttempt["outcome"] {
  if (mode !== "text" || typeof text !== "string") return "unrated";
  const value = clean(text);
  if (!value) return "unrated";
  task = reviewedExample(task, coachExampleIndex(task, value));
  const known = [task.answer, ...(task.variants ?? [])].some((a) =>
    matches(value, a),
  );
  const wrong = matches(value, task.wrong);
  if (known && wrong) return "unrated";
  if (known) return "match";
  if (wrong) return task.errorType === "style" ? "style" : "error";
  return "unrated";
}

// The first repair happens in the same session. Once it succeeds the dates
// are day 1, 3, 7, 14 and 30. A late review never causes a catch-up pile.
const gaps = [1, 2, 4, 7, 16, 30] as const;
type Review = { due: string; step: number };
function recordReview(
  reviews: Map<string, Review>,
  a: CoachAttempt,
  independent: boolean,
) {
  const item = reviews.get(a.taskId);
  if (a.outcome === "error") {
    reviews.set(a.taskId, { due: a.day, step: 0 });
    return;
  }
  // One routine recall per skill, plus an individual repair for each mistake.
  if (!item && reviews.size) return;
  if (item && (a.day < item.due || (item.step > 0 && !independent))) return;
  // Hint-only successes get an initial probe tomorrow but cannot close a
  // pending repair or move an existing review forward.
  if (item && a.assisted) return;
  const step = item?.step ?? 0;
  reviews.set(a.taskId, {
    due: addDays(a.day, gaps[step]!),
    step: Math.min(step + 1, gaps.length - 1),
  });
}

interface Trial {
  task: CoachTask;
  event: CoachAttempt;
  independent: boolean;
  familiar: boolean;
  slow: boolean;
}

function trials(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const ids = new Set<string>(),
    seen = new Map<string, string>();
  const history: Trial[] = [];
  for (const a of attempts
    .filter((a) => a.day <= today && !a.conversation)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))) {
    const task = byId.get(a.taskId);
    if (!task || ids.has(a.id) || !a.id) continue;
    ids.add(a.id);
    const last = seen.get(task.id);
    seen.set(task.id, a.day);
    const event: CoachAttempt =
      a.mode === "text" ? a : { ...a, outcome: "unrated" };
    const independent =
      event.assisted === false &&
      event.phase !== "retry" &&
      last !== a.day &&
      (event.outcome === "match" || event.outcome === "error");
    const familiar = last !== undefined;
    const slow =
      independent &&
      familiar &&
      event.outcome === "match" &&
      event.latencyMs !== null &&
      Number.isFinite(event.latencyMs) &&
      event.latencyMs >= 3000;
    history.push({ task, event, independent, familiar, slow });
  }
  return history;
}

export function independentCoachAttemptIds(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
) {
  return new Set(
    trials(tasks, attempts, today)
      .filter((t) => t.independent)
      .map((t) => t.event.id),
  );
}

// Use one rolling window for the explanation and the scheduler. A speech transcript
// is a different observation and must not silently lower writing difficulty.
function evidence(history: Trial[], today: string) {
  const start = addDays(today, -13);
  const recent = history.filter((t) => t.event.day >= start);
  const written = recent.filter(
    (t) => t.event.mode === "text" && t.event.durationMs === null,
  );
  const retest = written
    .filter((t) => t.independent && t.familiar && t.event.phase === "review")
    .at(-1)?.event;
  return {
    written: written.length,
    spoken: recent.filter((t) => t.event.durationMs !== null).length,
    errors: written.filter((t) => t.event.outcome === "error").length,
    ease:
      written.slice(-4).filter((t) => t.event.outcome === "error").length >= 2,
    latestError: written.at(-1)?.event.outcome === "error",
    retest,
  };
}
export function priorityEvidence(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
  skill: string,
) {
  return evidence(
    trials(
      tasks.filter((t) => t.skill === skill),
      attempts,
      today,
    ),
    today,
  );
}
function summarize(task: CoachTask, history: Trial[], today: string) {
  const summary: CoachSkill = {
    skill: task.skill,
    title: task.title,
    due: null,
    stage: 0,
    independent: 0,
    matches: 0,
    errors: 0,
    domains: 0,
    cause: "unknown",
  };
  // Share the exact unseen-context test with reports. Replayed prompts are not new transfers.
  const transfers: string[] = [];
  const reviews = new Map<string, Review>();
  const days = new Set<string>(),
    domains = new Set<string>();

  const lastToday = new Map<string, CoachAttempt["outcome"]>();
  let transferred = false,
    delayed = false,
    possibleSlip = false;
  for (const {
    event: a,
    task: example,
    independent,
    slow,
    familiar,
  } of history) {
    if (a.day === today) lastToday.set(a.taskId, a.outcome);
    if (a.outcome !== "error" && a.outcome !== "match") continue;
    if (independent) summary.independent++;
    recordReview(reviews, a, independent);
    if (a.outcome === "error") {
      summary.errors++;

      possibleSlip =
        summary.stage >= 2 &&
        a.phase !== "transfer" &&
        example.errorType !== "word";
      if (example.errorType === "word") summary.cause = "lexical";
      else if (
        a.phase === "transfer" &&
        domains.size &&
        !domains.has(example.domain)
      )
        summary.cause = "transfer";
      else if (a.phase === "review" && summary.matches > 0)
        summary.cause = "retrieval";
      else if (summary.errors >= 2) summary.cause = "knowledge";
      else summary.cause = "unknown";
      summary.stage = 0;
      days.clear();
      domains.clear();
      transferred = false;
      delayed = false;
      continue;
    }
    if (!independent) {
      if (summary.stage === 0) summary.stage = 1;
      if (possibleSlip && a.phase === "retry" && !a.assisted)
        summary.cause = "slip";
      else if (a.assisted && summary.cause === "unknown")
        summary.cause = "retrieval";
      possibleSlip = false;
      continue;
    }
    summary.matches++;
    if (
      a.phase === "transfer" &&
      !familiar &&
      domains.size &&
      !domains.has(example.domain)
    ) {
      transferred = true;
      transfers.push(a.id);
    }
    if (a.phase === "review" && familiar && days.size && !days.has(a.day))
      delayed = true;
    days.add(a.day);
    domains.add(example.domain);
    // A text check cannot establish effortless spontaneous use (stage 4).
    summary.stage =
      days.size < 2 ? 1 : transferred && delayed && domains.size >= 2 ? 3 : 2;
    summary.cause = slow ? "fluency" : "unknown";
    possibleSlip = false;
  }
  summary.domains = domains.size;
  const outstanding = [...reviews].sort((a, b) =>
    a[1].due.localeCompare(b[1].due),
  );
  summary.due = outstanding[0]?.[1].due ?? null;
  // Keep due dates intact when an open answer cannot be assessed. Avoid
  // immediately cycling back to the same inconclusive question today.
  const due = outstanding.find(
    ([id, review]) =>
      review.due <= today &&
      (!lastToday.has(id) || lastToday.get(id) === "error"),
  );
  const stats = evidence(history, today);
  const retest = stats.retest;
  const score =
    stats.errors * 3 +
    task.impact +
    (stats.latestError ? 4 : 0) +
    (retest?.outcome === "error" ? 4 : retest?.outcome === "match" ? -2 : 0);
  return { summary, history, transfers, dueId: due?.[0], score, stats };
}

function analyze(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
) {
  const history = trials(tasks, attempts, today);
  const groups = new Map<string, { task: CoachTask; history: Trial[] }>();
  for (const t of tasks)
    if (!groups.has(t.skill)) groups.set(t.skill, { task: t, history: [] });
  for (const trial of history)
    groups.get(trial.task.skill)!.history.push(trial);
  const skills = Array.from(groups.values(), (g) =>
    summarize(g.task, g.history, today),
  );
  return { history, skills };
}

// Use a single pass so score denominators and transfer counts cannot disagree with the skill summary.
export function coachEvidence(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
) {
  const { skills, history } = analyze(tasks, attempts, today);
  return {
    skills: skills.map((s) => s.summary),
    transfers: new Set(skills.flatMap((s) => s.transfers)),
    independent: new Set(
      history.filter((t) => t.independent).map((t) => t.event.id),
    ),
  };
}

export function coachMemory(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
): CoachSkill[] {
  return analyze(tasks, attempts, today).skills.map((s) => s.summary);
}

export function selectCoachTask(
  tasks: readonly CoachTask[],
  attempts: readonly CoachAttempt[],
  today: string,
  light = false,
): CoachDecision {
  if (!tasks.length) throw Error("Empty coach bank");
  const { history, skills } = analyze(tasks, attempts, today);
  const last = history.at(-1);
  if (!last) return { task: tasks[0]!, phase: "first", reason: "baseline" };
  // Prefer an unseen context, then the least recently visited one.
  const visits = new Map(history.map((h, index) => [h.task.id, index]));
  const ordered = [...tasks].sort(
    (a, b) => (visits.get(a.id) ?? -1) - (visits.get(b.id) ?? -1),
  );
  const { event, task } = last;
  if (event.day === today) {
    const alternatives = ordered.filter(
      (t) => t.skill === task.skill && t.domain !== task.domain,
    );
    if (event.outcome === "error" && event.phase === "retry") {
      // A second failure calls for a smaller probe, not the same loop.
      const simpler = alternatives.sort(
        (a, b) => a.answer.length - b.answer.length,
      )[0];
      if (simpler)
        return { task: simpler, phase: "diagnostic", reason: "diagnostic" };
    }
    if (
      event.outcome === "error" ||
      (event.outcome === "match" && event.assisted && event.phase !== "retry")
    ) {
      return { task, phase: "retry", reason: "repair" };
    }
    // When the learner asks for a lighter day, reduce sentence length within the same
    // skill and novelty band. Repeated errors also warrant a smaller step after repair.
    const recent = skills.find((row) => row.summary.skill === task.skill);
    const ease = light || recent?.stats.ease;
    const unseen = alternatives.filter((t) => !visits.has(t.id));
    const other =
      ease && unseen.length
        ? unseen.sort(
            (a, b) =>
              a.answer.split(/\s+/u).length - b.answer.split(/\s+/u).length,
          )[0]
        : alternatives[0];
    if (other) {
      if (event.outcome === "match" && event.phase !== "transfer") {
        return {
          task: other,
          phase: "transfer",
          reason: last.slow ? "slow" : "transfer",
        };
      }
      if (
        (event.outcome === "unrated" || event.outcome === "style") &&
        event.phase !== "diagnostic"
      ) {
        return { task: other, phase: "diagnostic", reason: "diagnostic" };
      }
    }
  }
  const ranked = [...skills].sort((a, b) => b.score - a.score);
  const park =
    event.day === today &&
    event.phase === "diagnostic" &&
    (event.outcome === "unrated" || event.outcome === "style");
  const due = ranked.find(
    (s) => s.dueId && (!park || s.summary.skill !== task.skill),
  );
  if (due) {
    const review = tasks.find((t) => t.id === due.dueId)!;
    return { task: review, phase: "review", reason: "due" };
  }
  const weak = ranked.find(
    (s) =>
      s.summary.errors > 0 &&
      s.history.at(-1)?.event.day !== today &&
      s.summary.stage < 2,
  );
  if (weak)
    return {
      task: ordered.find((t) => t.skill === weak.summary.skill)!,
      phase: "first",
      reason: "weakness",
    };
  const nextSkill = skills.find((s) => !s.history.length);
  const fresh =
    nextSkill && tasks.find((t) => t.skill === nextSkill.summary.skill);
  const another = ordered.find((t) => t.skill !== task.skill);
  return {
    task: fresh ?? another ?? ordered[0]!,
    phase: "first",
    reason: "next",
  };
}
