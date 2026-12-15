import { describe, expect, mock, test } from "bun:test";
import { testOpenAI } from "../lib/provider-tests";
import { DEFAULT_OPENAI_MODEL } from "../lib/model-config";

describe("OpenAI connection test", () => {
  test("offers GPT-6.2 Sol as the default without replacing the selected model", () => {
    expect(DEFAULT_OPENAI_MODEL).toBe("gpt-6.2-sol");
  });
  test("rejects an incomplete HTTP-success response", async () => {
    const previousFetch = globalThis.fetch;
    globalThis.fetch = mock(async () =>
      Response.json({ status: "incomplete", output: [] }),
    ) as unknown as typeof fetch;
    try {
      const result = await testOpenAI({
        apiKey: "local-test-key",
        model: "gpt-5.6-sol",
      });
      expect(result.ok).toBe(false);
      expect(result.state).toBe("error");
    } finally {
      globalThis.fetch = previousFetch;
    }
  });

  test("tests the selected model and accepts only a completed OK response", async () => {
    const previousFetch = globalThis.fetch;
    let payload: Record<string, unknown> | undefined;
    globalThis.fetch = mock(async (_input, init) => {
      payload = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({
        status: "completed",
        model: "selected-model",
        output: [
          { type: "message", content: [{ type: "output_text", text: "OK" }] },
        ],
      });
    }) as unknown as typeof fetch;
    try {
      const result = await testOpenAI({
        apiKey: "local-test-key",
        model: "selected-model",
      });
      expect(result.ok).toBe(true);
      expect(payload?.model).toBe("selected-model");
      expect(Number(payload?.max_output_tokens)).toBeGreaterThan(16);
      expect(payload?.store).toBe(false);
    } finally {
      globalThis.fetch = previousFetch;
    }
  });

  test("does not claim success when no OK text is returned", async () => {
    const previousFetch = globalThis.fetch;
    globalThis.fetch = mock(async () =>
      Response.json({ status: "completed", output: [] }),
    ) as unknown as typeof fetch;
    try {
      expect(
        (
          await testOpenAI({
            apiKey: "local-test-key",
            model: "selected-model",
          })
        ).ok,
      ).toBe(false);
    } finally {
      globalThis.fetch = previousFetch;
    }
  });
});
