import { describe, expect, mock, test } from "bun:test";
import { testOpenAI } from "../lib/provider-tests";
import { DEFAULT_OPENAI_MODEL } from "../lib/model-config";

describe("OpenAI connection test", () => {
  test("offers GPT-6.2 Sol as the default without replacing the selected model", () => {
    expect(DEFAULT_OPENAI_MODEL).toBe("gpt-6.2-sol");
  });

  test("reports connection-test usage without logging the API key", async () => {
    const previousFetch = globalThis.fetch;
    const previousInfo = console.info;
    const logs: unknown[][] = [];
    console.info = (...args: unknown[]) => {
      logs.push(args);
    };
    globalThis.fetch = mock(async () =>
      Response.json({
        status: "completed",
        model: "gpt-6.2-sol",
        output_text: "OK",
        usage: {
          input_tokens: 8,
          input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 },
          output_tokens: 3,
          output_tokens_details: { reasoning_tokens: 1 },
        },
      }),
    ) as unknown as typeof fetch;
    try {
      expect(
        (await testOpenAI({ apiKey: "private-test-key", model: "gpt-6.2-sol" }))
          .ok,
      ).toBe(true);
      const usage = JSON.parse(String(logs[0]?.[1])) as Record<string, unknown>;
      expect(usage.task).toBe("connection-test");
      expect(usage.input_tokens).toBe(8);
      expect(usage.reasoning_tokens).toBe(1);
      expect(JSON.stringify(logs)).not.toContain("private-test-key");
    } finally {
      globalThis.fetch = previousFetch;
      console.info = previousInfo;
    }
  });

  test("tests the selected GPT-6.2 model with supported low reasoning and sufficient output budget", async () => {
    const previousFetch = globalThis.fetch;
    let payload: Record<string, unknown> | undefined;
    globalThis.fetch = mock(async (_input, init) => {
      payload = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ status: "completed", output_text: "OK" });
    }) as unknown as typeof fetch;
    try {
      expect(
        (await testOpenAI({ apiKey: "local-test-key", model: "gpt-6.2-sol" }))
          .ok,
      ).toBe(true);
      expect(payload?.model).toBe("gpt-6.2-sol");
      expect(payload?.reasoning).toEqual({ effort: "low" });
      expect(Number(payload?.max_output_tokens)).toBeGreaterThanOrEqual(512);
    } finally {
      globalThis.fetch = previousFetch;
    }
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
