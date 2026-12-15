import { describe, expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
import { POST as askAI } from "../app/api/ai/route";
import { POST as translate } from "../app/api/translate/route";
import { trustedReaderOrigins } from "../lib/reader-embedding";
import { DEFAULT_OPENAI_MODEL } from "../lib/model-config";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

describe("shared provider integration", () => {
  test("keeps provider secrets out of the PDF browser interface", () => {
    const page = source("../app/page.tsx");
    expect(page).not.toContain("openAiKey");
    expect(page).not.toContain("deeplKey");
    expect(page).not.toContain("pdf-studio-google-client-id");
    expect(page).toContain("Zentrale Einstellungen");
  });

  test("uses the central encrypted OpenAI and DeepL connections", () => {
    const aiRoute = source("../app/api/ai/route.ts");
    const translateRoute = source("../app/api/translate/route.ts");
    const statusRoute = source("../app/api/status/route.ts");

    for (const route of [aiRoute, translateRoute, statusRoute]) {
      expect(route).toContain("CENTRAL_STUDY_APP_URL");
      expect(route).toContain("http://127.0.0.1:4312");
    }
    expect(aiRoute).toContain("/api/ai");
    expect(translateRoute).toContain("/api/translate");
    expect(statusRoute).toContain("/api/status");
  });
});

describe("provider request boundaries", () => {
  test("uses the new model only when no explicit model was selected", () => {
    expect(DEFAULT_OPENAI_MODEL).toBe("gpt-6.2-sol");
  });

  test("reuses a stable excerpt boundary and reports only safe usage metadata", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousModel = process.env.OPENAI_MODEL;
    const previousFetch = globalThis.fetch;
    const previousInfo = console.info;
    const requests: Record<string, unknown>[] = [];
    const logs: unknown[][] = [];
    process.env.OPENAI_API_KEY = "local-test-key";
    process.env.OPENAI_MODEL = "gpt-6.2-sol";
    console.info = (...args: unknown[]) => {
      logs.push(args);
    };
    globalThis.fetch = mock(async (_input, init) => {
      requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return Response.json({
        status: "completed",
        model: "gpt-6.2-sol",
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "Answer" }],
          },
        ],
        usage: {
          input_tokens: 1200,
          input_tokens_details: {
            cached_tokens: 1000,
            cache_write_tokens: 100,
            cache_write_tokens_details: {
              ttl_30m_tokens: 100,
              ttl_12h_tokens: 0,
            },
          },
          output_tokens: 40,
          output_tokens_details: { reasoning_tokens: 10 },
        },
      });
    }) as unknown as typeof fetch;
    try {
      for (const question of [
        "First private question",
        "Second private question",
      ]) {
        const response = await askAI(
          new Request("http://localhost/api/ai", {
            method: "POST",
            body: JSON.stringify({
              selectedText: "Private excerpt",
              question,
              mode: "explain",
            }),
          }),
        );
        expect(response.status).toBe(200);
      }
      expect(requests).toHaveLength(2);
      const first = requests[0]!;
      const second = requests[1]!;
      expect(first.model).toBe("gpt-6.2-sol");
      expect(first.store).toBe(false);
      expect(first.reasoning).toEqual({ effort: "medium" });
      expect(first.prompt_cache_options).toEqual({
        mode: "explicit",
        ttl: "30m",
      });
      const input = first.input as Array<{
        role: string;
        content: string | Array<Record<string, unknown>>;
      }>;
      const input2 = second.input as typeof input;
      expect(input[0]?.role).toBe("developer");
      expect(input[1]?.role).toBe("user");
      const content = input[1]?.content as Array<Record<string, unknown>>;
      const content2 = input2[1]?.content as Array<Record<string, unknown>>;
      expect(content[0]).toEqual(content2[0]);
      expect(content[0]?.prompt_cache_breakpoint).toEqual({ mode: "explicit" });
      expect(content[1]?.text).not.toEqual(content2[1]?.text);
      const usage = JSON.parse(String(logs[0]?.[1])) as Record<string, unknown>;
      expect(usage.input_tokens).toBe(1200);
      expect(usage.cached_tokens).toBe(1000);
      expect(usage.cache_write_tokens).toBe(100);
      expect(usage.cache_write_30m_tokens).toBe(100);
      expect(usage.reasoning_tokens).toBe(10);
      const logged = JSON.stringify(logs);
      expect(logged).toContain("cached_tokens");
      expect(logged).toContain("cache_write_tokens");
      expect(logged).not.toContain("Private excerpt");
      expect(logged).not.toContain("private question");
      expect(logged).not.toContain("local-test-key");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.OPENAI_MODEL;
      else process.env.OPENAI_MODEL = previousModel;
      globalThis.fetch = previousFetch;
      console.info = previousInfo;
    }
  });

  test("keeps an explicitly selected GPT-5.6 model while enabling supported caching", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousModel = process.env.OPENAI_MODEL;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    process.env.OPENAI_API_KEY = "local-test-key";
    process.env.OPENAI_MODEL = "gpt-5.6-sol";
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ status: "completed", output_text: "Answer" });
    }) as unknown as typeof fetch;
    try {
      await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "Excerpt",
            question: "Explain",
          }),
        }),
      );
      expect(sent?.model).toBe("gpt-5.6-sol");
      expect(sent?.prompt_cache_options).toEqual({
        mode: "explicit",
        ttl: "30m",
      });
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.OPENAI_MODEL;
      else process.env.OPENAI_MODEL = previousModel;
      globalThis.fetch = previousFetch;
    }
  });

  test("tests GPT-6.2 with supported low reasoning and room for a complete response", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousModel = process.env.OPENAI_MODEL;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    process.env.OPENAI_API_KEY = "local-test-key";
    process.env.OPENAI_MODEL = "gpt-6.2-sol";
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ status: "completed", output_text: "OK" });
    }) as unknown as typeof fetch;
    try {
      expect(
        (
          await askAI(
            new Request("http://localhost/api/ai", {
              method: "POST",
              body: JSON.stringify({
                selectedText: "Connection test",
                question: "Reply with OK",
                mode: "test",
              }),
            }),
          )
        ).status,
      ).toBe(200);
      expect(sent?.model).toBe("gpt-6.2-sol");
      expect(sent?.reasoning).toEqual({ effort: "low" });
      expect(Number(sent?.max_output_tokens)).toBeGreaterThanOrEqual(512);
      expect(sent).not.toHaveProperty("prompt_cache_options");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.OPENAI_MODEL;
      else process.env.OPENAI_MODEL = previousModel;
      globalThis.fetch = previousFetch;
    }
  });

  test("preserves an explicit older model without unsupported cache parameters", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousModel = process.env.OPENAI_MODEL;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    process.env.OPENAI_API_KEY = "local-test-key";
    process.env.OPENAI_MODEL = "gpt-4o";
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ status: "completed", output_text: "Answer" });
    }) as unknown as typeof fetch;
    try {
      expect(
        (
          await askAI(
            new Request("http://localhost/api/ai", {
              method: "POST",
              body: JSON.stringify({
                selectedText: "Excerpt",
                question: "Explain",
              }),
            }),
          )
        ).status,
      ).toBe(200);
      expect(sent?.model).toBe("gpt-4o");
      expect(sent).not.toHaveProperty("prompt_cache_options");
      expect(sent).not.toHaveProperty("reasoning");
      expect(typeof sent?.input).toBe("string");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      if (previousModel === undefined) delete process.env.OPENAI_MODEL;
      else process.env.OPENAI_MODEL = previousModel;
      globalThis.fetch = previousFetch;
    }
  });
  test("accepts only exact explicitly trusted iframe-host origins", () => {
    const origins = trustedReaderOrigins(
      "http://127.0.0.1:4332",
      "https://trusted.example,https://notallowed.example/path,https://user:pass@bad.example,*,javascript:alert(1),http://localhost:3202",
    );
    expect(origins).toContain("http://127.0.0.1:4332");
    expect(origins).toContain("https://trusted.example");
    expect(origins).toContain("http://localhost:3202");
    expect(origins).not.toContain("https://bad.example");
    expect(origins).not.toContain("https://notallowed.example");
    expect(origins).not.toContain("*");
    expect(origins).not.toContain("https://trusted.example.evil.test");
  });

  test("forwards a manually selected source language to DeepL", async () => {
    const previousKey = process.env.DEEPL_API_KEY;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    process.env.DEEPL_API_KEY = "local-test:fx";
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ translations: [{ text: "Guten Morgen" }] });
    }) as unknown as typeof fetch;
    try {
      const response = await translate(
        new Request("http://localhost/api/translate", {
          method: "POST",
          body: JSON.stringify({
            text: "Good morning",
            source: "EN",
            target: "DE",
          }),
        }),
      );
      expect(response.status).toBe(200);
      expect(sent?.source_lang).toBe("EN");
      expect(sent?.target_lang).toBe("DE");
    } finally {
      if (previousKey === undefined) delete process.env.DEEPL_API_KEY;
      else process.env.DEEPL_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("rejects an invalid source language before contacting a provider", async () => {
    const previousKey = process.env.DEEPL_API_KEY;
    const previousFetch = globalThis.fetch;
    const fetchMock = mock(async () => Response.json({}));
    process.env.DEEPL_API_KEY = "local-test:fx";
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    try {
      const response = await translate(
        new Request("http://localhost/api/translate", {
          method: "POST",
          body: JSON.stringify({
            text: "Text",
            source: "EN?bad",
            target: "DE",
          }),
        }),
      );
      expect(response.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      if (previousKey === undefined) delete process.env.DEEPL_API_KEY;
      else process.env.DEEPL_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("forwards the selected source to the central translator when no direct key is configured", async () => {
    const previousKey = process.env.DEEPL_API_KEY;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    delete process.env.DEEPL_API_KEY;
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ translation: "Guten Morgen" });
    }) as unknown as typeof fetch;
    try {
      const response = await translate(
        new Request("http://localhost/api/translate", {
          method: "POST",
          body: JSON.stringify({
            text: "Good morning",
            source: "en",
            target: "DE",
          }),
        }),
      );
      expect(response.status).toBe(200);
      expect(sent?.source).toBe("EN");
    } finally {
      if (previousKey === undefined) delete process.env.DEEPL_API_KEY;
      else process.env.DEEPL_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("does not present an empty DeepL response as a translation", async () => {
    const previousKey = process.env.DEEPL_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.DEEPL_API_KEY = "local-test:fx";
    globalThis.fetch = mock(async () =>
      Response.json({ translations: [] }),
    ) as unknown as typeof fetch;
    try {
      const response = await translate(
        new Request("http://localhost/api/translate", {
          method: "POST",
          body: JSON.stringify({ text: "Good morning", target: "DE" }),
        }),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).not.toHaveProperty("translation");
    } finally {
      if (previousKey === undefined) delete process.env.DEEPL_API_KEY;
      else process.env.DEEPL_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("does not return an incomplete OpenAI response as a successful answer", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.OPENAI_API_KEY = "local-test-key";
    globalThis.fetch = mock(async () =>
      Response.json({
        status: "incomplete",
        incomplete_details: { reason: "max_output_tokens" },
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "Partielle Übersetzung" }],
          },
        ],
      }),
    ) as unknown as typeof fetch;
    try {
      const response = await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "Good morning",
            question: "Translate into German",
            mode: "translate",
          }),
        }),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).not.toHaveProperty("answer");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("rejects an empty success response from the central AI service", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousFetch = globalThis.fetch;
    delete process.env.OPENAI_API_KEY;
    globalThis.fetch = mock(async () =>
      Response.json({}),
    ) as unknown as typeof fetch;
    try {
      const response = await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "Example",
            question: "Explain",
            mode: "explain",
          }),
        }),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).not.toHaveProperty("answer");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("combines all completed text segments in the OpenAI response", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.OPENAI_API_KEY = "local-test-key";
    globalThis.fetch = mock(async () =>
      Response.json({
        status: "completed",
        output: [
          { type: "reasoning" },
          {
            type: "message",
            content: [
              { type: "output_text", text: "Erster Absatz. " },
              { type: "output_text", text: "Zweiter Absatz." },
            ],
          },
        ],
      }),
    ) as unknown as typeof fetch;
    try {
      const response = await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "First paragraph. Second paragraph.",
            question: "Translate into German",
            mode: "translate",
          }),
        }),
      );
      expect(response.status).toBe(200);
      expect(((await response.json()) as { answer: string }).answer).toBe(
        "Erster Absatz. Zweiter Absatz.",
      );
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("uses a larger bounded output limit for a long translation", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousFetch = globalThis.fetch;
    let sent: Record<string, unknown> | undefined;
    process.env.OPENAI_API_KEY = "local-test-key";
    globalThis.fetch = mock(async (_input, init) => {
      sent = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({
        status: "completed",
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: "Übersetzung" }],
          },
        ],
      });
    }) as unknown as typeof fetch;
    try {
      const response = await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "Example. ".repeat(500),
            question: "Translate into German",
            mode: "translate",
          }),
        }),
      );
      expect(response.status).toBe(200);
      expect(Number(sent?.max_output_tokens)).toBeGreaterThan(900);
      expect(Number(sent?.max_output_tokens)).toBeLessThanOrEqual(20_000);
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });

  test("treats a provider refusal as an error instead of an answer", async () => {
    const previousKey = process.env.OPENAI_API_KEY;
    const previousFetch = globalThis.fetch;
    process.env.OPENAI_API_KEY = "local-test-key";
    globalThis.fetch = mock(async () =>
      Response.json({
        status: "completed",
        output: [
          {
            type: "message",
            content: [{ type: "refusal", refusal: "Cannot comply." }],
          },
        ],
      }),
    ) as unknown as typeof fetch;
    try {
      const response = await askAI(
        new Request("http://localhost/api/ai", {
          method: "POST",
          body: JSON.stringify({
            selectedText: "Example excerpt",
            question: "Explain",
            mode: "explain",
          }),
        }),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).not.toHaveProperty("answer");
    } finally {
      if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = previousKey;
      globalThis.fetch = previousFetch;
    }
  });
});
