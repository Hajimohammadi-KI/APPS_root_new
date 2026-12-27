import { afterEach, expect, it, mock } from "bun:test";
import { POST, PUT } from "./route";

const previousFetch = globalThis.fetch;
async function personalHeaders() {
  const url = "http://localhost/api/ai",
    origin = "http://localhost";
  const response = await PUT(
    new Request(url, {
      method: "PUT",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        apiKey: "sk-test-only-fixture-no-real-credential",
      }),
    }),
  );
  const { proof } = await response.json();
  return {
    origin,
    "content-type": "application/json",
    cookie: response.headers.get("set-cookie")?.split(";")[0] ?? "",
    "x-learner-session": proof as string,
  };
}
afterEach(() => {
  globalThis.fetch = previousFetch;
});

it("English grammar evaluation requests five-part English correction and a Persian meaning", async () => {
  let forwarded = "";
  globalThis.fetch = mock(async (_input, init) => {
    forwarded = String(init?.body);
    return Response.json({
      choices: [
        {
          finish_reason: "stop",
          message: {
            content: JSON.stringify({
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
                prompt:
                  "Which scientific seminar did you attend? Use attended.",
                translationFa: "در کدام سمینار علمی شرکت کردی؟",
                meaningExampleFa:
                  "من در یک سمینار دربارهٔ یادگیری ماشین شرکت کردم.",
              },
              feedbackPoints: [
                { type: "verb", message: "Use attended without am." },
              ],
              issueTypes: ["verb"],
            }),
          },
        },
      ],
    });
  }) as unknown as typeof fetch;
  // Use one provider response for two submissions. B2 and the language
  // of the course must come from the learner, never from a verb repair.
  const evaluate = async (learnerInput: string, learnerIntentFa: string) =>
    POST(
      new Request("http://localhost/api/ai", {
        method: "POST",
        headers: await personalHeaders(),
        body: JSON.stringify({
          content: "Target: past simple",
          learnerIntentFa,
          learnerInput,
          language: "فارسی",
          purpose: "grammar-evaluation",
          personalRequest: true,
          consent: true,
        }),
      }),
    );
  const result = await evaluate(
    "I am attended an English course up to B2 level.",
    "من تا سطح ب۲ در دورهٔ انگلیسی شرکت کردم.",
  );
  expect(result.status).toBe(200);
  const question = JSON.parse(forwarded).messages[0].content as string;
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

  // Adding a language or level to the short original invents a claim.
  const expanded = await evaluate(
    "I am attended a course.",
    "من در یک دوره شرکت کردم.",
  );
  expect(expanded.status).toBe(502);
  expect(await expanded.json()).toMatchObject({ reason: "invalid_response" });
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
      headers: await personalHeaders(),
      body: JSON.stringify({
        content: "past simple",
        learnerIntentFa: "من شرکت کردم.",
        learnerInput: "I attended.",
        purpose: "grammar-evaluation",
        personalRequest: true,
        consent: false,
      }),
    }),
  );
  expect(result.status).toBe(403);
  expect(calls).toBe(0);
});
