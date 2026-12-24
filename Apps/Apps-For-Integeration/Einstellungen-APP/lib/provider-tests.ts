export type OpenAIConfig = { apiKey: string; model: string };
export type DeepLConfig = { apiKey: string; tier: "free" | "pro" };

type TestResult = {
  ok: boolean;
  state: "connected" | "quota_exhausted" | "error";
  message: string;
  metadata?: Record<string, unknown>;
};

async function safeJson(response: Response) {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function usageCount(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}

function logOpenAIUsage(
  model: string,
  started: number,
  status: string,
  data: Record<string, unknown> = {},
) {
  const usage = record(data.usage);
  const input = record(usage.input_tokens_details);
  const output = record(usage.output_tokens_details);
  const writes = record(input.cache_write_tokens_details);
  console.info(
    "openai_usage",
    JSON.stringify({
      model,
      task: "connection-test",
      status,
      service_tier: [
        "default",
        "priority",
        "flex",
        "scale",
        "ultrafast",
      ].includes(String(data.service_tier))
        ? data.service_tier
        : null,
      duration_ms: Math.max(0, Date.now() - started),
      input_tokens: usageCount(usage.input_tokens),
      cached_tokens: usageCount(input.cached_tokens),
      cache_write_tokens: usageCount(input.cache_write_tokens),
      cache_write_30m_tokens: usageCount(writes.ttl_30m_tokens),
      cache_write_12h_tokens: usageCount(writes.ttl_12h_tokens),
      output_tokens: usageCount(usage.output_tokens),
      reasoning_tokens: usageCount(output.reasoning_tokens),
    }),
  );
}

function outputText(data: Record<string, unknown>) {
  if (typeof data.output_text === "string") return data.output_text;
  if (!Array.isArray(data.output)) return "";
  return data.output
    .flatMap((item: unknown) => {
      if (!item || typeof item !== "object") return [];
      const message = item as Record<string, unknown>;
      if (message.type !== "message" || !Array.isArray(message.content))
        return [];
      return message.content.flatMap((part: unknown) => {
        if (!part || typeof part !== "object") return [];
        const content = part as Record<string, unknown>;
        return content.type === "output_text" &&
          typeof content.text === "string"
          ? [content.text]
          : [];
      });
    })
    .join("");
}

export async function testOpenAI(config: OpenAIConfig): Promise<TestResult> {
  const started = Date.now();
  const modernReasoning = [
    "gpt-6.2-sol",
    "gpt-6.2-astra",
    "gpt-6.3-astra",
  ].includes(config.model);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        input: "Reply with OK.",
        max_output_tokens: modernReasoning ? 1024 : 256,
        ...(modernReasoning ? { reasoning: { effort: "low" } } : {}),
        store: false,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await safeJson(response);
    const status = response.ok
      ? ["completed", "incomplete", "failed"].includes(String(data.status))
        ? String(data.status)
        : "unknown"
      : `http_${response.status}`;
    logOpenAIUsage(config.model, started, status, data);
    if (response.ok) {
      if (
        data.status !== "completed" ||
        !/^OK[.!]?$/i.test(outputText(data).trim())
      ) {
        return {
          ok: false,
          state: "error",
          message:
            "Der OpenAI-Test wurde nicht vollständig beantwortet. Bitte erneut versuchen.",
        };
      }
      return {
        ok: true,
        state: "connected",
        message: "OpenAI hat erfolgreich geantwortet.",
        metadata: { model: String(data.model || config.model) },
      };
    }
    if (response.status === 401)
      return {
        ok: false,
        state: "error",
        message: "Der OpenAI API-Schlüssel ist ungültig oder wurde widerrufen.",
      };
    if (response.status === 429)
      return {
        ok: false,
        state: "quota_exhausted",
        message:
          "OpenAI meldet ein Limit- oder Guthabenproblem. Bitte API-Konto und Abrechnung prüfen.",
      };
    if (response.status === 404 || response.status === 400)
      return {
        ok: false,
        state: "error",
        message: `Das Modell „${config.model}“ ist für diesen API-Schlüssel nicht verfügbar oder falsch geschrieben.`,
      };
    return {
      ok: false,
      state: "error",
      message:
        "OpenAI konnte die Testanfrage nicht verarbeiten. Bitte später erneut versuchen.",
    };
  } catch {
    logOpenAIUsage(config.model, started, "request_failed");
    return {
      ok: false,
      state: "error",
      message:
        "OpenAI konnte nicht erreicht werden. Bitte Internetverbindung prüfen und erneut testen.",
    };
  }
}

export async function testDeepL(config: DeepLConfig): Promise<TestResult> {
  const host =
    config.tier === "free"
      ? "https://api-free.deepl.com"
      : "https://api.deepl.com";
  try {
    const response = await fetch(`${host}/v2/usage`, {
      headers: { Authorization: `DeepL-Auth-Key ${config.apiKey}` },
      signal: AbortSignal.timeout(12000),
    });
    const data = await safeJson(response);
    if (response.ok)
      return {
        ok: true,
        state: "connected",
        message: "DeepL wurde erfolgreich geprüft.",
        metadata: {
          tier: config.tier,
          characterCount: Number(
            data.character_count || data.api_key_character_count || 0,
          ),
          characterLimit: Number(
            data.character_limit || data.api_key_character_limit || 0,
          ),
        },
      };
    if (response.status === 401 || response.status === 403)
      return {
        ok: false,
        state: "error",
        message:
          "Der DeepL API-Schlüssel ist ungültig oder passt nicht zur gewählten Free/Pro-Version.",
      };
    if (response.status === 456)
      return {
        ok: false,
        state: "quota_exhausted",
        message: "Das DeepL-Kontingent ist aufgebraucht.",
      };
    if (response.status === 429)
      return {
        ok: false,
        state: "error",
        message:
          "DeepL hat zu viele Anfragen erhalten. Bitte kurz warten und erneut testen.",
      };
    return {
      ok: false,
      state: "error",
      message: "DeepL konnte die Testanfrage nicht verarbeiten.",
    };
  } catch {
    return {
      ok: false,
      state: "error",
      message:
        "DeepL konnte nicht erreicht werden. Bitte später erneut testen.",
    };
  }
}
