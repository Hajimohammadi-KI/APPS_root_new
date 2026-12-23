import { evaluateAnswer } from "@grammar/domain";
import { describe, expect, it } from "bun:test";
import { requestEvaluation } from "./evaluation-client";

describe("unassessed evaluation responses", () => {
  it("keeps unknown language unassessed through the client and spelling accommodation", async () => {
    const report = await requestEvaluation({
      allowOnlineFeedback: false,
      apiBaseUrl: "",
      text: "Hotel",
      grammar: {
        title: "Nomen",
        rule: "Verwende ein Nomen.",
        examples: ["Das Hotel ist offen."],
      },
      kind: "free",
      spellingAffectsMastery: false,
    });
    expect(report).toMatchObject({
      status: "language_uncertain",
      accuracyScore: null,
      verified: false,
      ok: false,
    });
    expect(report.corrected).toBe("Hotel");
  });
});

it("binds a requested check to the current answer without changing explicit offline mode", async () => {
  const originalFetch = globalThis.fetch;
  const request = {
    allowOnlineFeedback: true,
    apiBaseUrl: "",
    kind: "review",
    text: "Ich bin nach Berlin gegangen.",
    grammar: {
      title: "Perfekt",
      rule: "sein mit Partizip",
      examples: ["Ich bin nach Berlin gegangen."],
    },
  } as const;
  const assessment = (answer: string) =>
    evaluateAnswer(answer, request.grammar, "review", {
      matches: [],
      online: true,
    });
  try {
    for (const fixture of [
      () => new Response("{"),
      () => new Response("", { status: 503 }),
      () => Response.json(assessment("Ich bin nach Hamburg gegangen.")),
    ]) {
      globalThis.fetch = (async () => fixture()) as unknown as typeof fetch;
      const result = await requestEvaluation(request);
      expect(result.original).toBe(request.text);
      expect(result.accuracyScore).toBeNull();
      expect(result.verified).toBe(false);
      expect(result.ok).toBe(false);
    }
    globalThis.fetch = (async () =>
      Response.json(assessment(request.text))) as unknown as typeof fetch;
    expect(
      (await requestEvaluation({ ...request, text: " " + request.text + " " }))
        .verified,
    ).toBe(true);
    expect(
      (await requestEvaluation({ ...request, allowOnlineFeedback: false }))
        .practiceReady,
    ).toBe(true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
