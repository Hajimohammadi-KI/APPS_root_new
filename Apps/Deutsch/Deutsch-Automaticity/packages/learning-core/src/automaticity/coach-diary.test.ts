import { test, expect } from "bun:test";
import {
  createCoach,
  chooseCoachDay,
  coachDay,
  setCoachStep,
} from "./daily-coach";
import {
  coachReport,
  train,
  hint,
  timed,
  savePracticeMinutes,
  currentQuestion,
} from "./coach-diary";
import { coachBank } from "./coach-bank";
const day = "2026-12-22";
const seed = createCoach("en", day, {
  goal: "Present",
  deadline: "2027-01-21",
  starter: false,
  time: "18:00",
  minutes: 45,
  available: 300,
});
const tasks = coachBank.filter((t) => t.language === "en");
test("W04 one attempt cannot turn an explanation or a tick into evidence", () => {
  const marked = setCoachStep(seed, day, 0, true);
  const report = coachReport(marked, day, tasks);
  expect(report.independent).toBe(0);
  expect(report.minutes).toBeNull();
  expect(report.latencyMs).toBeNull();
  const first = currentQuestion(marked, day, tasks);
  const helped = hint(marked, day, first.task);
  const stored = train(helped, day, tasks, first.task.id, {
    mode: "text",
    text: first.task.answer,
    latencyMs: 1,
  });
  expect(stored.training?.attempts[0]).toMatchObject({
    assisted: true,
    latencyMs: null,
  });
  expect(coachReport(stored, day, tasks).independent).toBe(0);
  expect(currentQuestion(stored, day, tasks).phase).toBe("retry");
  expect(() =>
    train(marked, day, tasks, "other", {
      mode: "text",
      text: first.task.answer,
      latencyMs: 1,
    }),
  ).toThrow();
  expect(() =>
    train(marked, day, tasks, first.task.id, {
      mode: "text",
      text: "   ",
      latencyMs: 1,
    }),
  ).toThrow();
});
test("W04 closed matches, transfer, recurrence, measured intervals and unassessed audio are separate", () => {
  const first = currentQuestion(seed, day, tasks).task;
  const take = (s: typeof seed, d: string, text: string) =>
    train(s, d, tasks, first.id, { mode: "text", text, latencyMs: 4500 });
  const failed = take(timed(seed, true), day, first.wrong);
  const corrected = take(failed, day, first.answer);
  const transfer = currentQuestion(corrected, day, tasks);
  expect(transfer.task.domain).not.toBe(first.domain);
  const audio = train(corrected, day, tasks, transfer.task.id, {
    mode: "speech",
    durationMs: 3456,
  });
  expect(coachReport(audio, day, tasks)).toMatchObject({
    independent: 1,
    correct: 0,
    unrated: 1,
    recordingMs: 3456,
    minutes: null,
    latencyMs: null,
  });
  expect(coachDay(audio, day).weekMinutes).toBe(0);
  const updated = take(audio, "2026-12-23", first.answer);
  expect(coachReport(updated, "2026-12-23", tasks)).toMatchObject({
    correct: 1,
    independent: 1,
    latencyMs: 4500,
  });
  expect(coachReport(updated, day, tasks).latencyMs).toBeNull();
  expect(savePracticeMinutes(updated, day, 10).training?.minutes[day]).toBe(10);
  expect(() => savePracticeMinutes(updated, day, -3)).toThrow();
  expect(() =>
    train(corrected, day, tasks, transfer.task.id, {
      mode: "speech",
      durationMs: 0,
    }),
  ).toThrow();
});
test("W04 unverified responses never become saved text, errors or successes", () => {
  const a = train(seed, day, tasks, tasks[0]!.id, {
    mode: "text",
    text: "Unverified private text.",
    latencyMs: 5432,
  });
  expect(JSON.stringify(a)).not.toContain("Unverified");
  expect(coachReport(a, day, tasks)).toMatchObject({
    independent: 0,
    correct: 0,
    unrated: 1,
    errors: [],
  });
  expect(a.training?.attempts[0]?.latencyMs).toBeNull();
});

test("W04 switching plans cannot hide pending help", () => {
  expect(() => chooseCoachDay(hint(seed, day, tasks[0]!), day, true)).toThrow();
});
test("W04 narrow exercise metrics do not conflate form, word order and pronoun selection", () => {
  for (const id of [
    "en-case-study",
    "de-relative-life",
    "en-bracket-work",
    "en-modal-study",
    "de-modal-work",
    "en-adjective-life",
    "en-separable-study",
  ]) {
    const task = coachBank.find((t) => t.id === id)!;
    const data = train({ ...seed, language: task.language }, day, [task], id, {
      mode: "text",
      text: task.wrong,
      latencyMs: null,
    });
    const report = coachReport(data, day, [task]);
    expect(report.independent).toBe(1);
    expect(report.week.verb.count + report.week.inflection.count).toBe(0);
  }
});
test("W04 pasted answers cannot be evidence of retrieval or latency", () => {
  const task = tasks[0]!;
  const attempt = train(timed(seed, true), day, tasks, task.id, {
    mode: "text",
    text: task.answer,
    latencyMs: 1,
    pasted: true,
  });
  expect(attempt.training?.attempts[0]).toMatchObject({
    assisted: true,
    latencyMs: null,
  });
  expect(coachReport(attempt, day, tasks).independent).toBe(0);
});

test("W04 short plan keeps three time slots with one personal practice goal", () => {
  const plan = coachDay(chooseCoachDay(seed, day, true), day);
  expect(plan.blocks).toEqual([
    ["retrieve", 4],
    ["spontaneous", 4],
    ["revisePattern", 2],
  ]);
});
test("W04 English possessives account for modifiers and the determiner its", () => {
  expect(tasks.find((t) => t.skill === "article")?.rule).toContain(
    "my new book",
  );
  expect(tasks.find((t) => t.id === "en-case-life")?.rule).toContain("its");
});

test("W04 checking a manual transcript grades only the wording, never speech or unaided retrieval", () => {
  const t = tasks[0]!;
  const take = (text: string, transcribedMs: number) =>
    train(timed(seed, true), day, tasks, t.id, {
      mode: "text",
      text,
      latencyMs: 50,
      transcribedMs,
    });
  const matched = take(t.answer, 1807);
  expect(matched.training?.attempts[0]).toMatchObject({
    outcome: "match",
    mode: "text",
    durationMs: 1807,
    assisted: true,
    latencyMs: null,
  });
  expect(coachReport(matched, day, tasks)).toMatchObject({
    recordingMs: 1807,
    independent: 0,
    correct: 0,
  });
  expect(currentQuestion(take(t.wrong, 875), day, tasks).phase).toBe("retry");
  expect(() => take(t.answer, -1)).toThrow();
  expect(JSON.stringify(matched)).not.toContain(t.answer);
});

test("W04 after all scenarios are familiar, do not claim new transfer or conceal the limit", () => {
  const group = tasks.filter((t) => t.skill === "order");
  let s = seed;
  for (let i = 0; i < 4; i++) {
    const { task } = currentQuestion(s, day, group);
    s = train(s, day, group, task.id, {
      mode: "text",
      text: task.answer,
      latencyMs: null,
    });
  }
  expect(coachReport(s, day, group).exhausted).toEqual(["order"]);
  expect(coachReport(seed, day, group).exhausted).toEqual([]);
});
