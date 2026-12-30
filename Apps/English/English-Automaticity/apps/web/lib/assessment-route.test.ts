import { expect, test } from "bun:test";
import { createGrammarRateLimiter } from "@automaticity/learning-core/grammar-feedback-server";
import {
  handleAssessmentRequest,
  configuredAssessmentEndpoint,
} from "./assessment-route";
const endpoint = "https://qa.invalid/check";
const request = (body: unknown) =>
  new Request("https://example.invalid/api/assessment", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const mock = (fn: (url: unknown, init?: RequestInit) => Response) =>
  ((url: unknown, init?: RequestInit) =>
    Promise.resolve(fn(url, init))) as typeof fetch;
test("same-origin adapter preserves source, UK variant and verified spans (synthetic mock only)", async () => {
  const original = "  I am agree.  ";
  let sent = false;
  const result = await handleAssessmentRequest(
    request({ text: original, language: "en-GB", consent: true }),
    endpoint,
    mock((url, init) => {
      expect(url).toBe(endpoint);
      const data = init?.body as URLSearchParams;
      expect(data.get("text")).toBe(original);
      expect(data.get("language")).toBe("en-GB");
      sent = true;
      return Response.json({
        matches: [
          {
            message: "Remove am",
            offset: 4,
            length: 3,
            replacements: [{ value: "" }],
            rule: { id: "TEST", category: { name: "GRAMMAR" } },
          },
        ],
      });
    }),
    createGrammarRateLimiter(),
  );
  expect(sent).toBe(true);
  expect(result.status).toBe(200);
  const body = await result.json();
  expect(body.original).toBe(original);
  expect(body.corrected).toBe("  I agree.  ");
  expect(body.online).toBe(true);
  expect(body.matches[0]).toMatchObject({
    offset: 4,
    length: 3,
    replacements: [{ value: "" }],
  });
});
test("disabled route, missing consent and invalid variant never call provider", async () => {
  let count = 0;
  const fetcher = mock(() => {
    count++;
    return Response.json({ matches: [] });
  });
  expect(
    (
      await handleAssessmentRequest(
        request({ text: "I agree.", consent: true }),
        null,
        fetcher,
      )
    ).status,
  ).toBe(503);
  expect(
    (
      await handleAssessmentRequest(
        request({ text: "I agree.", language: "en-US" }),
        endpoint,
        fetcher,
        createGrammarRateLimiter(),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await handleAssessmentRequest(
        request({ text: "I agree.", language: "de-DE", consent: true }),
        endpoint,
        fetcher,
        createGrammarRateLimiter(),
      )
    ).status,
  ).toBe(400);
  expect(count).toBe(0);
  expect(configuredAssessmentEndpoint({ endpoint })).toBeNull();
  expect(configuredAssessmentEndpoint({ enabled: "1" })).toBeNull();
  expect(configuredAssessmentEndpoint({ enabled: "1", endpoint })).toBe(
    endpoint,
  );
});
test("unavailable, incomplete or disputed feedback never reports online success", async () => {
  for (const body of [
    null,
    { warnings: { incompleteResults: true }, matches: [] },
    {
      matches: [
        {
          message: "Ambiguous",
          offset: 0,
          length: 1,
          replacements: [{ value: "A" }, { value: "B" }],
        },
      ],
    },
  ]) {
    const response = await handleAssessmentRequest(
      request({ text: "I agree.", consent: true }),
      endpoint,
      mock(() =>
        body === null
          ? new Response("unavailable", { status: 503 })
          : Response.json(body),
      ),
      createGrammarRateLimiter(),
    );
    expect(response.status).toBe(502);
    expect((await response.json()).online).toBeUndefined();
  }
});
test("cross-origin and oversized streamed requests never reach proofreading", async () => {
  let count = 0;
  const fetcher = mock(() => {
    count++;
    return Response.json({ matches: [] });
  });
  const cross = new Request("https://example.invalid/api/assessment", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://other.invalid",
    },
    body: JSON.stringify({ text: "Synthetic.", consent: true }),
  });
  expect(
    (
      await handleAssessmentRequest(
        cross,
        endpoint,
        fetcher,
        createGrammarRateLimiter(),
      )
    ).status,
  ).toBe(403);
  const streamed = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(65 * 1024));
      controller.close();
    },
  });
  const tooLarge = new Request("https://example.invalid/api/assessment", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: streamed,
    duplex: "half",
  } as RequestInit);
  expect(
    (
      await handleAssessmentRequest(
        tooLarge,
        endpoint,
        fetcher,
        createGrammarRateLimiter(),
      )
    ).status,
  ).toBe(413);
  expect(count).toBe(0);
});

// Nur eindeutig gekennzeichnete JSON-Anfragen duerfen den Dienst erreichen.
test("malformed media types and content length never reach provider", async () => {
  let calls = 0;
  const fetcher = mock(() => {
    calls++;
    return Response.json({ matches: [] });
  });
  for (const [headers, status] of [
    [{ "content-type": "application/jsonx" }, 415],
    [{ "content-type": "application/json-patch+json" }, 415],
    [{ "content-type": "application/json", "content-length": "-1" }, 400],
    [
      { "content-type": "application/json", "content-length": "not-a-number" },
      400,
    ],
    [{ "content-type": "application/json", "content-length": "0, 10" }, 400],
  ] as const) {
    const r = new Request("https://example.invalid/api/assessment", {
      method: "POST",
      headers,
      body: JSON.stringify({ text: "A synthetic example.", consent: true }),
    });
    expect(
      (
        await handleAssessmentRequest(
          r,
          endpoint,
          fetcher,
          createGrammarRateLimiter(),
        )
      ).status,
    ).toBe(status);
  }
  expect(calls).toBe(0);
});
