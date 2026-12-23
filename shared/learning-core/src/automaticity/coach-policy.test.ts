import { test, expect } from "bun:test";
import type { CoachTask } from "./coach-bank";
import { addDays } from "./daily-coach";
import {
  priorityEvidence,
  assessCoach,
  coachMemory,
  independentCoachAttemptIds,
  selectCoachTask,
  type CoachAttempt,
} from "./coach-policy";

const start = "2026-12-29";
const date = (n = 0) => addDays(start, n);
function item(
  id: string,
  skill: string,
  domain: CoachTask["domain"],
  impact: CoachTask["impact"],
): CoachTask {
  return {
    id,
    skill,
    domain,
    impact,
    language: "de",
    category: "verb",
    title: skill,
    prompt: "Start",
    promptFa: "پرسش",
    answer: "Dann komme ich.",
    variants: ["Dann komme ich zurück."],
    wrong: "Dann ich komme.",
    wrongFa: "",
    whyFa: "",
    rule: "",
    hintFa: "",
    answerFa: "",
    chunk: "",
    vocabulary: { de: "", en: "", fa: "", forms: "", example: "" },
    errorType: "grammar",
  };
}
const tasks = [
  item("1", "V2", "study", 3),
  item("2", "V2", "life", 3),
  item("3", "V2", "work", 3),
  item("4", "V2", "thesis", 3),
  item("5", "Case", "study", 1),
  item("6", "Case", "life", 1),
  item("7", "Modal", "work", 2),
  item("8", "Modal", "thesis", 2),
];
let id = 0;
function event(
  taskId = "1",
  outcome: CoachAttempt["outcome"] = "match",
  day = 0,
  phase: CoachAttempt["phase"] = "first",
  extra: Partial<CoachAttempt> = {},
): CoachAttempt {
  return {
    id: String(++id),
    taskId,
    day: date(day),
    phase,
    assisted: false,
    outcome,
    mode: "text",
    latencyMs: null,
    durationMs: null,
    ...extra,
  };
}
const next = (a: CoachAttempt[], day = 0) =>
  selectCoachTask(tasks, a, date(day));
const progress = (a: CoachAttempt[], day = 0) =>
  coachMemory(tasks, a, date(day))[0]!;

test("W04 baseline asks one first task and changes direction according to evidence", () => {
  expect(next([])).toMatchObject({
    task: tasks[0],
    phase: "first",
    reason: "baseline",
  });
  const a = [event("1", "error")];
  expect(next(a)).toMatchObject({
    task: tasks[0],
    phase: "retry",
    reason: "repair",
  });
  a.push(event("1", "match", 0, "retry"));
  expect(next(a)).toMatchObject({
    task: tasks[1],
    phase: "transfer",
    reason: "transfer",
  });
  a.push(event("2", "match", 0, "transfer"));
  expect(next(a).task.skill).not.toBe("V2");
  expect(next([event("1", "unrated")])).toMatchObject({
    task: tasks[1],
    phase: "diagnostic",
    reason: "diagnostic",
  });
  expect(
    next([event("1", "unrated"), event("2", "unrated", 0, "diagnostic")]).task
      .skill,
  ).not.toBe("V2");
});

test("W04 known complete text only, no case folding, extra clauses, question loss, fabricated speech grades or style errors", () => {
  const a = tasks[0]!;
  for (const text of [
    "Dann komme ich.",
    " Dann komme ich ",
    "Dann   komme ich.",
    "Dann komme ich zurück.",
  ])
    expect(assessCoach(a, text)).toBe("match");
  expect(assessCoach(a, a.wrong)).toBe("error");
  expect(assessCoach({ ...a, errorType: "style" }, a.wrong)).toBe("style");
  expect(assessCoach(a, a.answer, "speech")).toBe("unrated");
  for (const text of [
    "",
    "dann komme ich.",
    "Dann komme ich?",
    "Dann komme ich..",
    "Dann komme ich. Du gehst.",
    "Dann komme ich nicht.",
    "Dann ich komme gern.",
  ])
    expect(assessCoach(a, text)).toBe("unrated");
  const english = {
    ...a,
    language: "en" as const,
    answer: "Are you ready?",
    wrong: "You are ready?",
    variants: [],
  };
  expect(assessCoach(english, "Are you ready")).toBe("unrated");
  expect(assessCoach(english, english.answer)).toBe("match");
});

test("W04 no independent credit after help, retry, repeat, style, unrated or unverified speech", () => {
  const assisted = event("1", "match", 0, "first", { assisted: true });
  const a = [
    assisted,
    event("1", "match", 0, "retry"),
    event("1"),
    event("2", "unrated"),
    event("2"),
    event("3", "match", 0, "first", { mode: "speech" }),
    event("4", "style"),
  ];
  expect(next([assisted]).phase).toBe("retry");
  expect(independentCoachAttemptIds(tasks, a, start).size).toBe(0);
  expect(progress(a)).toMatchObject({
    independent: 0,
    matches: 0,
    stage: 1,
    errors: 0,
  });
  expect(
    progress([event("1", "error", 0, "first", { mode: "speech" })]),
  ).toMatchObject({ independent: 0, stage: 0, errors: 0, due: null });
  const one = event();
  expect(
    progress([one, one, event("3", "match", 9), event("unknown")]),
  ).toMatchObject({ independent: 1, matches: 1, stage: 1 });
});

test("W04 response speed affects fluency practice only with observed familiar onset, never a grade", () => {
  const slow = { latencyMs: 4100 };
  const first = event("1", "match", 0, "first", slow);
  expect(next([first]).reason).not.toBe("slow");
  const second = event("1", "match", 1, "review", slow);
  expect(next([first, second], 1).reason).toBe("slow");
  expect(progress([first, second], 1)).toMatchObject({
    cause: "fluency",
    matches: 2,
    stage: 2,
  });
  expect(next([first, { ...second, latencyMs: null }], 1).reason).not.toBe(
    "slow",
  );
  expect(next([first, { ...second, outcome: "error" }], 1).reason).toBe(
    "repair",
  );
});

test("W04 error hypotheses depend on comparable observations", () => {
  expect(progress([]).cause).toBe("unknown");
  expect(progress([event("1", "error")]).cause).toBe("unknown");
  expect(
    progress([event("1", "error"), event("1", "error", 0, "retry")]).cause,
  ).toBe("knowledge");
  expect(progress([event(), event("1", "error", 1, "review")], 1).cause).toBe(
    "retrieval",
  );
  expect(progress([event(), event("2", "error", 0, "transfer")]).cause).toBe(
    "transfer",
  );
  expect(
    coachMemory(
      [{ ...tasks[0]!, errorType: "word" }],
      [event("1", "error")],
      start,
    )[0]?.cause,
  ).toBe("lexical");
});

test("W04 stage requires delayed cross-context production, never assumes spontaneous proficiency", () => {
  const a = [event(), event("2", "match", 0, "transfer")];
  expect(progress(a)).toMatchObject({ stage: 1, domains: 2 });
  a.push(event("1", "match", 1, "review"));
  expect(progress(a, 1).stage).toBe(3);
  for (const d of [3, 7, 14, 30]) a.push(event("1", "match", d, "review"));
  expect(progress(a, 30).stage).toBe(3);
  a.push(event("1", "error", 31, "review"));
  expect(progress(a, 31).stage).toBe(0);
  a.push(event("1", "match", 31, "retry"));
  expect(progress(a, 31)).toMatchObject({ stage: 1, cause: "slip" });
});

test("W04 priority considers fresh errors, error frequency, impact, delayed review and individual outstanding mistakes", () => {
  const errors = [event("5", "error"), event("1", "error")];
  expect(next(errors, 1).task.id).toBe("1");
  errors.push(event("5", "error", 0, "retry"), event("5", "error", 0, "retry"));
  expect(next(errors, 1).task.id).toBe("5");
  const two = [
    event("1", "error"),
    event("2", "error"),
    event("2", "match", 0, "retry"),
    event("3", "match", 0, "transfer"),
  ];
  expect(next(two).task.id).toBe("1");
  expect(progress(two).due).toBe(start);
});

test("W04 same-session repair, 1/3/7/14/30 days, no early advancement or transfer debt, shorter after relapse", () => {
  const a = [event("1", "error")];
  expect(progress(a).due).toBe(start);
  a.push(event("1", "match", 0, "retry"), event("2", "match", 0, "transfer"));
  for (const [d, expected] of [
    [1, 3],
    [3, 7],
    [7, 14],
    [14, 30],
    [30, 60],
  ] as const) {
    expect(next(a, d)).toMatchObject({
      task: tasks[0],
      phase: "review",
      reason: "due",
    });
    a.push(event("1", "match", d, "review"));
    expect(progress(a, d).due).toBe(date(expected));
    a.push(event("1", "match", d, "review", { assisted: true }));
    expect(progress(a, d).due).toBe(date(expected));
  }
  a.push(event("1", "error", 31, "review"));
  expect(progress(a, 31).due).toBe(date(31));
  a.push(event("1", "match", 31, "retry"));
  expect(progress(a, 31).due).toBe(date(32));
});

test("W04 transfer rotates across each scenario without repeating the source or ignoring fresh domains", () => {
  const a = [event()];
  expect(next(a).task.domain).toBe("life");
  a.push(event("2", "match", 0, "transfer"), event("1", "match", 1, "review"));
  expect(next(a, 1).task.domain).toBe("work");
  a.push(event("3", "match", 1, "transfer"), event("1", "match", 3, "review"));
  expect(next(a, 3).task.domain).toBe("thesis");
});
test("W04 one failed repair probes an easier task, retains the error and avoids spinning on an inconclusive probe", () => {
  const a = [event("1", "error"), event("1", "error", 0, "retry")];
  const probe = next(a);
  expect(probe.phase).toBe("diagnostic");
  expect(probe.task.skill).toBe("V2");
  expect(probe.task.id).not.toBe("1");
  expect(progress(a).due).toBe(start);
  a.push(event(probe.task.id, "unrated", 0, "diagnostic"));
  expect(next(a).task.skill).not.toBe("V2");
  expect(next(a, 1)).toMatchObject({ phase: "review", task: tasks[0] });
});
test("W04 unfinished aided recall schedules a probe without upgrading an already due attempt", () => {
  const a = [event("1", "match", 0, "first", { assisted: true })];
  expect(progress(a)).toMatchObject({ due: date(1), stage: 1, matches: 0 });
  expect(next(a, 1)).toMatchObject({ phase: "review", reason: "due" });
  a.push(
    event("1", "match", 1, "review", { assisted: true }),
    event("1", "match", 1, "retry"),
  );
  expect(progress(a, 1)).toMatchObject({ due: date(1), stage: 1, matches: 0 });
  expect(next(a, 2)).toMatchObject({ phase: "review", reason: "due" });
});
test("W04 a new failure on a repeated prompt still schedules repair without double-counting mastery", () => {
  const a = [
    event(),
    event("1", "error"),
    event("2", "unrated", 0, "first"),
    event("3", "unrated", 0, "diagnostic"),
  ];
  expect(progress(a)).toMatchObject({
    stage: 0,
    due: start,
    errors: 1,
    matches: 1,
    independent: 1,
  });
  expect(next(a, 1)).toMatchObject({ phase: "review", task: tasks[0] });
});
test("W04 pre-existing strengths do not mask a newly failed transfer", () => {
  const a = [
    event(),
    event("1", "match", 1, "review"),
    event("2", "error", 1, "transfer"),
    event("2", "match", 1, "retry"),
  ];
  expect(progress(a, 1)).toMatchObject({ stage: 1, cause: "transfer" });
});
test("W04 no repeated evidence after same-day exposure and no impact from future events", () => {
  const a = [
    event("1", "match", 1, "review"),
    event("1", "match", 0, "retry"),
    event("2", "unrated"),
    event("2", "match", 0, "transfer"),
    event("2", "match", 1, "transfer"),
  ];
  expect(progress(a)).toMatchObject({ stage: 1, matches: 0 });
  expect(progress(a, 1)).toMatchObject({ stage: 1, matches: 2 });
  expect(a[0]?.day).toBe(date(1));
});
test("W04 a familiar review after help cannot postpone an unassisted check", () => {
  const a = [
    event("1", "error"),
    event("1", "match", 0, "retry"),
    event("1", "match", 1, "review"),
  ];
  expect(progress(a, 1)).toMatchObject({ stage: 1, due: date(3) });
  expect(next(a, 2)).toMatchObject({ reason: "weakness", phase: "first" });
  a.push(event("1", "match", 2, "first"));
  expect(progress(a, 2).due).toBe(date(3));
  a.push(event("1", "match", 3, "review", { assisted: true }));
  expect(next(a, 3).phase).toBe("retry");
  expect(progress(a, 3).due).toBe(date(3));
  expect(next(a, 4).phase).toBe("review");
});
test("W04 unknown questions, contradictory rubrics and absent transfer domains never fabricate a result", () => {
  const one = tasks[0]!;
  expect(assessCoach({ ...one, wrong: one.answer }, one.answer)).toBe(
    "unrated",
  );
  expect(selectCoachTask([one], [event()], start)).toMatchObject({
    phase: "first",
    reason: "next",
  });
  expect(() => selectCoachTask([], [], start)).toThrow();
  const unscored = [
    event("1", "style"),
    event("2", "unrated", 0, "diagnostic"),
  ];
  expect(progress(unscored)).toMatchObject({
    stage: 0,
    independent: 0,
    matches: 0,
    errors: 0,
    due: null,
  });
});

test("R25 a failed independent retest outranks an isolated slip even on a higher impact skill", () => {
  const history = [
    event("5", "match", 0),
    event("5", "error", 1, "review"),
    event("1", "error", 1),
  ];
  expect(next(history, 2).task.id).toBe("5");
  expect(
    next(
      history.map((a) => (a.phase === "review" ? { ...a, assisted: true } : a)),
      2,
    ).task.id,
  ).toBe("1");
});
test("R25 short transfer picks the lighter unseen prompt, never a repeated prompt or a less urgent task", () => {
  const bank = tasks.map((a) =>
    a.id === "2"
      ? { ...a, answer: "Ich gehe heute mit jemandem in das Kino." }
      : a,
  );
  expect(selectCoachTask(bank, [event("1")], date(), true).task.id).toBe("3");
  expect(
    selectCoachTask(bank, [event("1", "error")], date(), true).task.id,
  ).toBe("1");
  expect(
    selectCoachTask(bank, [event("3", "match", -1), event("1")], date(), true)
      .task.id,
  ).toBe("4");
});

test("R25 speech drafts and stale retests cannot lower written difficulty or count as failed retests", () => {
  const mixed = [
    event("1", "match", -18),
    event("1", "error", -17, "review"),
    event("2", "error", -2, "first", { durationMs: 1400, assisted: true }),
    event("3", "error", -1, "first", { durationMs: 600, assisted: true }),
    event("4", "match"),
  ];
  expect(priorityEvidence(tasks, mixed, start, "V2")).toMatchObject({
    spoken: 2,
    errors: 0,
    written: 1,
    retest: undefined,
    ease: false,
  });
});
