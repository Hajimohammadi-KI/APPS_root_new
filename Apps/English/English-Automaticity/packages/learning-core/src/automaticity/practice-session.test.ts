import { describe, expect, test } from "bun:test";
import {
  hasMeaningfulPracticeResponse,
  parseSavedPracticeSession,
  persistPracticeSession,
  preparePracticeSession,
  practiceResumeNotice,
  shouldResumeSavedPractice,
  type PracticeSession,
} from "./practice-session";

const task = { id: "task", version: "1" };
const at = "2026-10-02T10:00:00.000Z";
const saved: PracticeSession = {
  version: 2,
  taskId: task.id,
  taskVersion: task.version,
  draft: "My unfinished answer",
  startedAt: at,
  hintCount: 0,
  solutionRevealed: false,
  exampleSeen: false,
  selfReportedAssistance: false,
  previousAttemptId: null,
  submittedId: null,
  audioId: null,
};

describe("practice session continuity", () => {
  for (const language of ["en", "de"] as const) {
    const key = "automaticity:v2:" + language + ":session";
    const perTask = key + ":task:" + encodeURIComponent(task.id);
    for (const failure of ["quota", "ignored", "concurrent"] as const) {
      test(`${language} restores the previous resume entry after a ${failure} task write`, () => {
        const data = new Map([
          [key, "previous session"],
          [perTask, "saved draft"],
        ]);
        let failing = true;
        const storage = {
          getItem: (k: string) => data.get(k) ?? null,
          removeItem: (k: string) => data.delete(k),
          setItem(k: string, value: string) {
            if (failing && k === perTask) {
              if (failure === "ignored") return;
              if (failure === "concurrent") data.set(key, "newer session");
              throw new DOMException("Full", "QuotaExceededError");
            }
            data.set(k, value);
          },
        };
        expect(() =>
          persistPracticeSession(storage, language, saved),
        ).toThrow();
        expect(data.get(key)).toBe(
          failure === "concurrent" ? "newer session" : "previous session",
        );
        expect(data.get(perTask)).toBe("saved draft");
        failing = false;
        persistPracticeSession(storage, language, saved);
        expect(data.get(perTask)).toBe(JSON.stringify(saved));
        expect(data.get(key)).toBe(data.get(perTask));
      });
    }

    test(`${language} a failed first draft leaves no phantom resume entry`, () => {
      const data = new Map<string, string>();
      const storage = {
        getItem: (k: string) => data.get(k) ?? null,
        removeItem: (k: string) => data.delete(k),
        setItem(k: string, value: string) {
          if (k === key) data.set(k, value);
        },
      };
      expect(() => persistPracticeSession(storage, language, saved)).toThrow();
      expect(data.size).toBe(0);
    });
  }

  test("rejects invisible and punctuation-only answers without blocking language-specific text", () => {
    for (const invalid of [
      "",
      " ",
      "\u200c",
      "\u200b\u200d\u2060",
      "...",
      "؟",
      "\u00a0",
    ]) {
      expect(hasMeaningfulPracticeResponse(invalid)).toBe(false);
    }
    for (const valid of [
      "I agree.",
      "Ich bin müde.",
      "Persian: می‌روم",
      "2026",
    ]) {
      expect(hasMeaningfulPracticeResponse(valid)).toBe(true);
    }
  });
  test("a reopened empty question is not described as a restored draft", () => {
    const empty = { ...saved, draft: "" };
    expect(practiceResumeNotice(empty, "fa")).toContain(
      "پاسخ نوشتاری برای بازیابی وجود نداشت",
    );
    expect(practiceResumeNotice(empty, "en")).toContain(
      "No written draft was restored",
    );
    expect(practiceResumeNotice(saved, "fa")).toContain(
      "پیش‌نویس پاسخ بازگردانده شد",
    );
    expect(
      practiceResumeNotice({ ...empty, audioId: "recording-1" }, "fa"),
    ).toContain("اطلاعات تلاش قبلی");
  });
  test("returning to a task restores its draft and original help state", () => {
    const assisted = { ...saved, hintCount: 2, exampleSeen: true };
    const restored = preparePracticeSession(
      task,
      assisted,
      "2026-10-02T11:00:00Z",
    );
    expect(restored.resumed).toBe(true);
    expect(restored.session).toEqual(assisted);
    expect(restored.archive).toBeNull();
  });
  test("every kind of help preserves even a blank session on general entry", () => {
    for (const help of [
      { hintCount: 1 },
      { solutionRevealed: true },
      { exampleSeen: true },
      { selfReportedAssistance: true },
    ]) {
      const assisted = { ...saved, draft: "", ...help };
      expect(shouldResumeSavedPractice(assisted, "general")).toBe(true);
      expect(preparePracticeSession(task, assisted, at).session).toEqual(
        assisted,
      );
    }
  });
  test("a recording alone is unfinished work and retains its audio identity", () => {
    const spoken = { ...saved, draft: "", audioId: "recording-1" };
    expect(preparePracticeSession(task, spoken, at).session.audioId).toBe(
      "recording-1",
    );
  });
  test("an empty untouched session starts with a fresh clock", () => {
    const result = preparePracticeSession(
      task,
      { ...saved, draft: "" },
      "2026-10-02T11:00:00Z",
    );
    expect(result.resumed).toBe(false);
    expect(result.session.startedAt).toBe("2026-10-02T11:00:00Z");
  });
  test("a completed response remains reviewable but is not reused as a fresh answer", () => {
    const completed = { ...saved, submittedId: "attempt-1" };
    expect(shouldResumeSavedPractice(completed, "explicit_task")).toBe(true);
    expect(shouldResumeSavedPractice(completed, "general")).toBe(false);
    const next = preparePracticeSession(task, completed, at);
    expect(next.resumed).toBe(false);
    expect(next.session.draft).toBe("");
    expect(next.session.submittedId).toBeNull();
  });
  test("a new repair archives a different unfinished answer before replacing it", () => {
    const result = preparePracticeSession(task, saved, at, "failed-1");
    expect(result.resumed).toBe(false);
    expect(result.archive).toEqual(saved);
    expect(result.session.previousAttemptId).toBe("failed-1");
    expect(result.session.draft).toBe("");
  });
  test("resuming the same repair keeps its draft and original response link", () => {
    const repair = { ...saved, previousAttemptId: "failed-1" };
    expect(
      preparePracticeSession(task, repair, at, "failed-1").session,
    ).toEqual(repair);
  });
  test("a changed task version preserves the old draft without using it for the new prompt", () => {
    const result = preparePracticeSession({ ...task, version: "2" }, saved, at);
    expect(result.archive).toEqual(saved);
    expect(result.session.taskVersion).toBe("2");
    expect(result.session.draft).toBe("");
  });
  test("task identity cannot leak another prompt's answer", () => {
    const result = preparePracticeSession(
      { ...task, id: "another" },
      saved,
      at,
    );
    expect(result.resumed).toBe(false);
    expect(result.session.taskId).toBe("another");
    expect(result.archive).toEqual(saved);
  });
  test("saved sessions are validated without silently discarding corrupt data", () => {
    expect(parseSavedPracticeSession(null)).toBeNull();
    expect(parseSavedPracticeSession(JSON.stringify(saved))).toEqual(saved);
    expect(() => parseSavedPracticeSession("{")).toThrow();
    expect(() =>
      parseSavedPracticeSession(JSON.stringify({ ...saved, hintCount: -1 })),
    ).toThrow();
    expect(() =>
      parseSavedPracticeSession(JSON.stringify({ ...saved, audioId: 3 })),
    ).toThrow();
    expect(() =>
      parseSavedPracticeSession(
        JSON.stringify({ ...saved, startedAt: "not a date" }),
      ),
    ).toThrow();
  });
});

test("a separate Persian meaning survives a pause without becoming the target-language answer", () => {
  const note = { ...saved, draft: "", meaningFa: "جلسهٔ ما فرداست." };
  expect(shouldResumeSavedPractice(note, "general")).toBe(true);
  const restored = preparePracticeSession(
    task,
    parseSavedPracticeSession(JSON.stringify(note)),
    at,
  );
  expect(restored.resumed).toBe(true);
  expect(restored.session.draft).toBe("");
  expect(restored.session.meaningFa).toBe(note.meaningFa);
  expect(() =>
    parseSavedPracticeSession(JSON.stringify({ ...note, meaningFa: 12 })),
  ).toThrow("invalid_session");
});
