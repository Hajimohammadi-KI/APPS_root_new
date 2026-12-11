import { afterEach, expect, it, mock } from "bun:test";
import { POST } from "./route";

const previousFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = previousFetch;
});

it("English grammar evaluation requests five-part English correction and a Persian meaning", async () => {
  let forwarded = "";
  globalThis.fetch = mock(async (_input, init) => {
    forwarded = String(init?.body);
    return Response.json({
      answer: JSON.stringify({
        verdict: "needs_revision",
        targetUsed: true,
        complete: true,
        correctedSentence: "I attended an English course up to B2 level.",
        translationFa: "من تا سطح ب۲ در دورهٔ انگلیسی شرکت کردم.",
        errors: [
          {
            category: "verb",
            original: "I am attended",
            correction: "I attended",
            explanation: "Use the simple past for this completed action.",
            kind: "error",
          },
        ],
        grammarRule: {
          title: "Past simple",
          explanation: "Use the past form without am.",
          examples: ["I attended a seminar."],
        },
        reminders: ["attend → attended"],
        nextExercise: {
          prompt: "Which scientific seminar did you attend? Use attended.",
          translationFa: "در کدام سمینار علمی شرکت کردی؟",
          meaningExampleFa: "من در یک سمینار دربارهٔ یادگیری ماشین شرکت کردم.",
        },
        feedbackPoints: [{ type: "verb", message: "Use attended without am." }],
        issueTypes: ["verb"],
      }),
    });
  }) as unknown as typeof fetch;
  const result = await POST(
    new Request("http://localhost/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: "Target: past simple",
        learnerIntentFa: "من در یک دوره شرکت کردم.",
        learnerInput: "I am attended a course.",
        language: "فارسی",
        purpose: "grammar-evaluation",
        consent: true,
      }),
    }),
  );
  expect(result.status).toBe(200);
  const question = JSON.parse(forwarded).question as string;
  expect(question).toContain("English production");
  expect(question).toContain("translationFa");
  expect(question).toContain("meaningExampleFa");
  expect(question).toContain(
    "Do not produce a score or claim verified mastery",
  );
  const body = await result.json();
  expect(JSON.parse(body.text).correctedSentence).toBe(
    "I attended an English course up to B2 level.",
  );
});

it("does not contact AI for grammar feedback without permission", async () => {
  let calls = 0;
  globalThis.fetch = mock(async () => {
    calls++;
    return Response.json({});
  }) as unknown as typeof fetch;
  const result = await POST(
    new Request("http://localhost/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: "past simple",
        learnerIntentFa: "من شرکت کردم.",
        learnerInput: "I attended.",
        purpose: "grammar-evaluation",
        consent: false,
      }),
    }),
  );
  expect(result.status).toBe(403);
  expect(calls).toBe(0);
});
