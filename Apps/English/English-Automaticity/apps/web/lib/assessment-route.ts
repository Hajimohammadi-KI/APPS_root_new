import {
  handleGrammarFeedback,
  type GrammarRateLimiter,
} from "@automaticity/learning-core/grammar-feedback-server";

const MAX_JSON_BYTES = 64 * 1024;
async function boundedJSON(request: Request): Promise<unknown> {
  const declaredLength = request.headers.get("content-length");
  // Mehrdeutige oder negative Laengenangaben nicht als JSON akzeptieren.
  if (declaredLength !== null && !/^\d+$/.test(declaredLength))
    throw new Error("Invalid content length");
  const length = declaredLength === null ? null : Number(declaredLength);
  if (
    length !== null &&
    (!Number.isSafeInteger(length) || length > MAX_JSON_BYTES)
  )
    throw new RangeError("Request too large");
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader(),
    chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      bytes += next.value.byteLength;
      if (bytes > MAX_JSON_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new RangeError("Request too large");
      }
      chunks.push(next.value);
    }
    const result = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(result));
  } finally {
    reader.releaseLock();
  }
}
/** Den bestehenden geschützten Korrekturdienst an den Schreibvertrag anbinden.
 * Ohne ausdrückliche Konfiguration bleibt der Endpunkt deaktiviert. */
export async function handleAssessmentRequest(
  request: Request,
  endpoint: string | null,
  fetcher: typeof fetch = fetch,
  limiter?: GrammarRateLimiter,
): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  if (!endpoint)
    return Response.json(
      {
        error:
          "Online writing assessment is unavailable. Your response is not graded.",
      },
      { status: 503, headers },
    );
  const origin = request.headers.get("origin"),
    fetchSite = request.headers.get("sec-fetch-site");
  if (
    (origin !== null && origin !== new URL(request.url).origin) ||
    (fetchSite !== null && fetchSite !== "same-origin" && fetchSite !== "none")
  )
    return Response.json(
      { error: "Cross-origin assessment requests are not allowed." },
      { status: 403, headers },
    );
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") ?? "",
    )
  )
    return Response.json(
      { error: "Expected a JSON body." },
      { status: 415, headers },
    );
  let body: unknown;
  try {
    body = await boundedJSON(request);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof RangeError
            ? "Assessment request too large."
            : "Invalid JSON body.",
      },
      { status: error instanceof RangeError ? 413 : 400, headers },
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return Response.json(
      { error: "Invalid assessment input." },
      { status: 400, headers },
    );
  const input = body as Record<string, unknown>;
  const variant = input.language ?? "en-US";
  if (variant !== "en-US" && variant !== "en-GB")
    return Response.json(
      { error: "Unsupported English variant." },
      { status: 400, headers },
    );
  const forwarded = new Headers({ "content-type": "application/json" });
  for (const name of ["x-forwarded-for", "x-real-ip"]) {
    const value = request.headers.get(name);
    if (value) forwarded.set(name, value);
  }
  const response = await handleGrammarFeedback(
    new Request(request.url, {
      method: "POST",
      headers: forwarded,
      body: JSON.stringify({
        text: input.text,
        language: "en",
        variant,
        consent: input.consent,
      }),
    }),
    endpoint,
    fetcher,
    limiter,
  );
  if (!response.ok) return response;
  const result = (await response.json()) as {
    original: string;
    corrected: string;
    issues: {
      message: string;
      offset: number;
      length: number;
      replacements: string[];
      ruleId: string;
      category: string;
    }[];
  };
  return Response.json(
    {
      original: result.original,
      corrected: result.corrected,
      changed: result.corrected !== result.original,
      online: true,
      matches: result.issues.map((issue) => ({
        message: issue.message,
        offset: issue.offset,
        length: issue.length,
        replacements: issue.replacements.map((value) => ({ value })),
        rule: { id: issue.ruleId, category: { name: issue.category } },
      })),
    },
    { headers },
  );
}

/** Kein impliziter öffentlicher Endpunkt. Externe Auswertung erfordert
 * eine ausdrückliche Freigabe und einen autorisierten Endpunkt. */
export function configuredAssessmentEndpoint(config: {
  enabled?: string;
  endpoint?: string;
}): string | null {
  if (config.enabled !== "1" || !config.endpoint) return null;
  try {
    const url = new URL(config.endpoint);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
