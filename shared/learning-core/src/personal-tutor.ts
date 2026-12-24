import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { handleTutorFeedback, tutorOrigin } from "./ai-tutor-route";
type Language = "en" | "de";
const MAX_AGE = 3600;
const model = "gpt-6.2-sol";
const keyFormat = /^sk-[a-zA-Z0-9_-]{20,300}$/u;
type Lease = { key: string; expires: number; remaining: number };
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};
const denied = (reason: string, status = 403) =>
  Response.json({ connected: false, reason }, { status, headers });

// The tab holds only a random wrapping key. The authenticated ciphertext is
// HttpOnly. Neither half alone authenticates a request or reveals an API key.
// Nothing is persisted in server memory between requests, including on Vercel.
function seal(value: Lease, proof: string, scope: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(proof, "hex"), iv);
  cipher.setAAD(Buffer.from(scope));
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}
function unseal(raw: string, proof: string, scope: string): Lease | null {
  if (!/^[a-f0-9]{64}$/u.test(proof) || !/^[-_A-Za-z0-9]{45,900}$/u.test(raw))
    return null;
  try {
    const value = Buffer.from(raw, "base64url");
    const cipher = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(proof, "hex"),
      value.subarray(0, 12),
    );
    cipher.setAAD(Buffer.from(scope));
    cipher.setAuthTag(value.subarray(-16));
    const data = JSON.parse(
      Buffer.concat([
        cipher.update(value.subarray(12, -16)),
        cipher.final(),
      ]).toString("utf8"),
    ) as Lease;
    return typeof data.key === "string" &&
      keyFormat.test(data.key) &&
      Number.isSafeInteger(data.expires) &&
      data.expires > Date.now() &&
      Number.isInteger(data.remaining) &&
      data.remaining >= 0 &&
      data.remaining <= 3
      ? data
      : null;
  } catch {
    return null;
  }
}
async function complete(
  key: string,
  question: string,
  lesson: string,
  transport: typeof fetch,
) {
  const boundary = question.lastIndexOf("\nLesson topic JSON:");
  if (boundary < 1) return new Response(null, { status: 400 });
  const response = await transport(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(38000),
      headers: {
        authorization: "Bearer " + key,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        store: false,
        reasoning_effort: "medium",
        max_completion_tokens: 1800,
        prompt_cache_options: { mode: "explicit", ttl: "30m" },
        messages: [
          { role: "developer", content: question.slice(0, boundary) },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Lesson data: " + lesson,
                prompt_cache_breakpoint: { mode: "explicit" },
              },
              { type: "text", text: question.slice(boundary + 1) },
            ],
          },
        ],
      }),
    },
  );
  if (!response.ok) return new Response(null, { status: response.status });
  const data = (await response.json()) as {
    choices?: { finish_reason?: string; message?: { content?: unknown } }[];
  };
  const choice = data?.choices?.[0],
    answer = choice?.message?.content;
  return Response.json({
    answer:
      choice?.finish_reason === "stop" &&
      typeof answer === "string" &&
      !answer.includes(key)
        ? answer
        : null,
  });
}

export async function personalTutor(
  request: Request,
  language: Language,
  transport: typeof fetch = fetch,
): Promise<Response> {
  const url = tutorOrigin(request);
  if (!url) return denied("access_denied");
  const secure = url.protocol === "https:";
  if (!secure && !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
    return denied("access_denied");
  const origin = request.headers.get("origin");
  if ((request.method !== "GET" || origin) && origin !== url.origin)
    return denied("access_denied");
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return denied("access_denied");
  const name = (secure ? "__Secure-" : "") + "learner-ai-" + language;
  const scope = url.origin + "/" + language;
  const cookie = (data: string, age: number) =>
    name +
    "=" +
    data +
    "; Path=/api/ai; HttpOnly; SameSite=Strict; Max-Age=" +
    age +
    (secure ? "; Secure" : "");
  const proof = request.headers.get("x-learner-session") || "";
  const raw =
    request.headers
      .get("cookie")
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(name + "="))
      ?.slice(name.length + 1) ?? "";
  const session = unseal(raw, proof, scope);
  if (request.method === "GET")
    return Response.json(
      {
        available: true,
        connected: !!session,
        model: session ? model : null,
        remaining: session?.remaining ?? 0,
        reason: session ? null : "personal_required",
      },
      { headers },
    );
  if (request.method === "DELETE") {
    if (raw && !session) return denied("personal_required");
    return Response.json(
      { connected: false },
      { headers: { ...headers, "set-cookie": cookie("", 0) } },
    );
  }
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim() !==
    "application/json"
  )
    return denied("invalid_request", 415);
  if (request.method === "PUT") {
    let apiKey: unknown;
    try {
      const text = await request.text();
      if (text.length > 512) return denied("invalid_request", 413);
      apiKey = (JSON.parse(text) as { apiKey: unknown }).apiKey;
    } catch {
      return denied("invalid_request", 400);
    }
    if (typeof apiKey !== "string" || !keyFormat.test(apiKey))
      return denied("invalid_key", 400);
    const wrap = randomBytes(32).toString("hex"),
      expires = Date.now() + MAX_AGE * 1000;
    const ciphertext = seal(
      { key: apiKey, expires, remaining: 3 },
      wrap,
      scope,
    );
    return Response.json(
      { proof: wrap, model, expires, remaining: 3 },
      { headers: { ...headers, "set-cookie": cookie(ciphertext, MAX_AGE) } },
    );
  }
  if (request.method !== "POST" || !session) return denied("personal_required");
  if (!session.remaining) return denied("session_limit", 429);
  let attempted = false;
  const res = await handleTutorFeedback(request, {
    language,
    deliver: (question, lesson) => {
      attempted = true;
      return complete(session.key, question, lesson, transport);
    },
  });
  if (attempted)
    res.headers.set(
      "set-cookie",
      cookie(
        seal({ ...session, remaining: session.remaining - 1 }, proof, scope),
        Math.max(0, Math.floor((session.expires - Date.now()) / 1000)),
      ),
    );
  return res;
}
