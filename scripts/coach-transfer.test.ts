import { expect, test } from "bun:test";
import { coachBank } from "../shared/learning-core/src/automaticity/coach-bank";
import type { CoachAttempt } from "../shared/learning-core/src/automaticity/coach-policy";
import {
  transferTurn,
  soundSummary,
  transferDays,
  readMark,
  writeMark,
  clearMarks,
} from "../shared/language-home/coach-transfer-model";

const today = "2026-12-23";
function attempt(
  id: string,
  taskId: string,
  extra: Partial<CoachAttempt> = {},
): CoachAttempt {
  return {
    id,
    day: today,
    taskId,
    phase: "first",
    mode: "text",
    outcome: "unrated",
    conversation: true,
    durationMs: null,
    latencyMs: null,
    assisted: false,
    ...extra,
  };
}
for (const language of ["en", "de"] as const) {
  test(
    "W04/R39 · " +
      language +
      " starts free, then blind recall, then an unused same-skill context",
    () => {
      const task = coachBank.find((t) => t.id === language + "-order-study")!;
      const history: CoachAttempt[] = [];
      const contexts = new Set<string>();
      const prompts = new Set<string>();
      for (let n = 0; n < 12; n++) {
        const turn = transferTurn(task, history, n, coachBank);
        expect(turn.step).toBe(["first", "retry", "transfer"][n % 3]!);
        if (turn.step === "first") {
          expect(turn.model).toBeNull();
          prompts.add(turn.prompt[language]);
          contexts.add(turn.domain);
        }
        if (turn.step === "transfer" && n === 2) {
          expect(turn.model?.skill).toBe(task.skill);
          expect(turn.model?.language).toBe(task.language);
          expect(turn.model?.domain).not.toBe(task.domain);
        }
        expect(turn.prompt[language]).not.toContain(task.answer);
        history.push(attempt(String(n), task.id));
      }
      expect(contexts.size).toBe(4);
      expect(prompts.size).toBe(4);
      const seen = coachBank
        .filter((t) => t.language === language && t.skill === task.skill)
        .map((t) => {
          const row = attempt("seen" + t.id, t.id);
          delete row.conversation;
          return row;
        });
      const fallback = transferTurn(
        task,
        [...seen, ...history.slice(0, 2)],
        2,
        coachBank,
      );
      expect(fallback.model).toBeNull();
      expect(fallback.domain).not.toBe(task.domain);
    },
  );
  test(
    "R39 · rotate across sessions, skills and partial days in " + language,
    () => {
      const tasks = coachBank.filter(
        (t) => t.language === language && t.domain === "study",
      );
      const history: CoachAttempt[] = [];
      const questions = new Set<string>();
      for (let i = 0; i < 8; i++) {
        const task = tasks[i]!;
        const day = "2026-12-" + (11 + i);
        const prompt = transferTurn(task, history, 0, coachBank);
        expect(questions.has(prompt.prompt[language])).toBe(false);
        questions.add(prompt.prompt[language]);
        history.push(attempt(day, task.id, { day }));
        const retry = transferTurn(task, history, 1, coachBank);
        expect(retry.domain).toBe(prompt.domain);
        if (i % 2 === 0) continue;
        history.push(attempt(day + "-r", task.id, { day }));
        const transfer = transferTurn(task, history, 2, coachBank);
        expect(transfer.domain).not.toBe(prompt.domain);
        history.push(attempt(day + "-t", task.id, { day }));
      }
    },
  );
}
test("R39 · all four fallback settings stay distinct from openers after the reviewed bank is exhausted", () => {
  const task = coachBank.find((t) => t.id === "de-order-study")!;
  const history = coachBank
    .filter((t) => t.language === task.language && t.skill === task.skill)
    .map((t) => {
      const row = attempt(t.id, t.id);
      delete row.conversation;
      return row;
    });
  const seen = new Set<string>();
  const domains = new Set<string>();
  for (let n = 0; n < 36; n++) {
    const t = transferTurn(task, history, n, coachBank);
    if (t.step === "transfer") {
      domains.add(t.domain);
      expect(t.model).toBeNull();
    }
    if (t.step !== "retry") {
      expect(seen.has(t.prompt.de)).toBe(false);
      seen.add(t.prompt.de);
    }
    history.push(attempt(String(n), task.id));
  }
  expect(domains.size).toBe(4);
});
test("W32 · an incomplete sequence cannot borrow a different sequence's retry", () => {
  const pending = ["first", "retry", "first", "transfer"] as const;
  const rows = pending.map((_, i) => attempt(String(i), "en-order-study"));
  const store = {
    getItem: (k: string) =>
      JSON.stringify({
        step: pending[Number(k.at(-1))],
        comparison: "unrated",
        unscripted: false,
      }),
  };
  expect(transferDays(rows, store, "en")[0]?.unfinished).toBe(2);
});
test("W32 · real, explicitly self-reported unscripted recordings only, no duplicate, copied or partial credit", () => {
  const entries = new Map<string, string>();
  const store = {
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, v: string) => entries.set(k, v),
    removeItem: (k: string) => entries.delete(k),
  };
  const id = "de-order-study";
  const voice = { mode: "speech", durationMs: 12600 } as const;
  const rows = [
    attempt("1", id, voice),
    attempt("2", id),
    attempt("3", id, voice),
    attempt("4", id, { ...voice, day: "2026-12-24" }),
    attempt("5", id, { ...voice, day: "2026-12-24", assisted: true }),
  ];
  for (const [i, row] of rows.entries()) {
    writeMark(store, "de", row.id, {
      step: i % 3 === 0 ? "first" : i % 3 === 1 ? "retry" : "transfer",
      unscripted: i !== 3,
      comparison: "unrated",
    });
  }
  expect(readMark(store, "en", "1")).toBeNull();
  const days = transferDays([...rows, rows[2]!], store, "de");
  expect(days).toHaveLength(2);
  expect(days[0]?.samples).toBe(0);
  expect(days[0]?.unfinished).toBe(1);
  expect(days[1]?.samples).toBe(2);
  expect(days[1]?.spokenTransfers).toBe(1);
  expect(days[1]?.recordedMs).toBe(25200);
  expect(days[1]?.compared).toBe(0);
  expect(days[1]?.unfinished).toBe(0);
  expect(transferDays(rows, store, "en")).toHaveLength(0);
  clearMarks(store, "de", rows);
  expect(transferDays(rows, store, "de")).toHaveLength(0);
});

test("W32 · transfer notes retain only metadata, reject unreadable notes and separate assisted responses", () => {
  const entries = new Map<string, string>();
  const store = {
    getItem: (k: string) => entries.get(k) ?? null,
    setItem: (k: string, value: string) => entries.set(k, value),
  };
  const extra = {
    step: "transfer" as const,
    comparison: "match" as const,
    unscripted: true,
    text: "Do not keep",
    audio: "blob:discard",
  };
  const rows = [
    attempt("1", "en-order-work", { assisted: true, durationMs: 1300 }),
    attempt("2", "en-order-work", { assisted: true }),
    attempt("3", "en-order-work"),
    attempt("4", "en-order-work", { mode: "speech", durationMs: null }),
  ];
  for (const a of rows) writeMark(store, "en", a.id, extra);
  expect(
    [...entries.values()].every(
      (s) => !s.includes("text") && !s.includes("audio"),
    ),
  ).toBe(true);
  const [day] = transferDays(rows, store, "en");
  expect(day?.samples).toBe(0);
  expect(day?.matches).toBe(1);
  expect(day?.compared).toBe(1);
  expect(() =>
    readMark(
      { getItem: () => JSON.stringify({ ...extra, unscripted: "yes" }) },
      "en",
      "1",
    ),
  ).toThrow();
});

test("sound summaries exclude missing onset times and preserve a measured zero", () => {
  const sample = { decodedMs: 2000, activeMs: 600, gaps: 0, onsetMs: null };
  expect(soundSummary([sample])).toBeNull();
  expect(
    soundSummary([
      sample,
      { ...sample, onsetMs: 0 },
      { ...sample, onsetMs: 400 },
    ]),
  ).toEqual({
    count: 2,
    activeMs: 600,
    gaps: 0,
    onsetMs: 200,
  });
});
