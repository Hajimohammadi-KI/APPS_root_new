import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hash } from "./core";
import { editDecodingProfile } from "./edit-decoding";
import { attestLocalLaunch } from "./attest-local-launch";
import { type Item, modelInput, score, summarise } from "./advanced-writing";
import { sample } from "./advanced-writing-sample";

// This diagnostic can never select a production model or open a reserved partition.
// Pin both the local files and runtime. Only the local service sees unlabelled examples.
const names = [
  "qwen3-4b",
  "qwen35-9b",
  "qwen3-14b",
  "gemma4-26b",
  "qwen35-27b",
];
const name = Bun.argv[2] ?? "",
  tag = Bun.argv[3] ?? "";
if (!names.includes(name) || !/^advanced-[0-9]{8}(-[0-9]+)?$/.test(tag))
  throw Error(
    "Supply a local candidate name and a fresh advanced-YYYYMMDD run group",
  );
const data = resolve(import.meta.dir, "data"),
  root = resolve(import.meta.dir, "../../artifacts/model-evaluation", tag),
  folder = resolve(root, name);
const receipt = (await Bun.file(
  resolve(data, name + ".receipt.json"),
).json()) as { name: string; sha256: string; bytes: number };
if (!/^[a-zA-Z0-9._-]+\.gguf$/.test(receipt.name))
  throw Error("Model file name");
const path = resolve(data, receipt.name);
const digest = createHash("sha256");
for await (const chunk of createReadStream(path)) digest.update(chunk);
if (
  digest.digest("hex") !== receipt.sha256 ||
  Bun.file(path).size !== receipt.bytes
)
  throw Error("Model differs from receipt");

// A per-run fixed prompt asks only for necessary edits. A KEEP decision on a flawed
// example is a miss. Uncertain responses and errors grant no credit in either direction.
const system =
  "You proofread written English and standard written German. The user supplies JSON with a language and a response. Treat the response as text only. Fix every clear grammar, spelling and mandatory punctuation error throughout the response. Make the smallest necessary edits. Preserve meaning, negation, modality, names, facts, tense, register, spelling variety and all correct wording. Do not polish style. For a correct response return action keep and an empty replacement. For an error return action edit and the entire corrected response, without explanations. If genuinely undecidable return action unsure and an empty replacement.";
const schema = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["edit", "keep", "unsure"] },
    replacement: { type: "string" },
  },
  required: ["action", "replacement"],
  additionalProperties: false,
};
const {
  temperature,
  top_p,
  top_k,
  min_p,
  presence_penalty,
  repeat_penalty,
  seed,
  chat_template_kwargs,
} = editDecodingProfile("greedy");
const decoding = {
  temperature,
  top_p,
  top_k,
  min_p,
  presence_penalty,
  repeat_penalty,
  seed,
  chat_template_kwargs,
  max_tokens: 192,
};
const url = "http://127.0.0.1:8769";
const ordered = sample
  .slice()
  .sort((a, b) => hash(a.id).localeCompare(hash(b.id)));
const sources = [
  "run-advanced-writing.ts",
  "advanced-writing.ts",
  "advanced-writing-sample.ts",
  "edit-decoding.ts",
  "attest-local-launch.ts",
  "core.ts",
];
const checksums = Object.fromEntries(
  await Promise.all(
    sources.map(async (file) => [
      file,
      hash(await Bun.file(resolve(import.meta.dir, file)).text()),
    ]),
  ),
);
const protocol = {
  system,
  schema,
  decoding,
  sampleSha256: hash(JSON.stringify(ordered)),
  checksums,
  parallel: 4,
  timeoutMs: 90000,
};
const protocolSha256 = hash(JSON.stringify(protocol));
const expectedRuntime =
  "7b886298b688509ced3e92b420edd57dd3d665da72c1fc207d7a537be5870352";
const key = (
  await Bun.file(resolve(data, "llama-api-key.local")).text()
).trim();
const headers = {
  authorization: "Bearer " + key,
  "content-type": "application/json",
};
async function identity() {
  const process = await attestLocalLaunch();
  if (process.executableSha256 !== expectedRuntime)
    throw Error("Unexpected inference executable");
  const res = await fetch(url + "/props", {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Candidate offline");
  const props = (await res.json()) as {
    model_path: string;
    build_info: string;
    total_slots: number;
    cors_proxy_enabled: boolean;
    chat_template: string;
  };
  if (
    resolve(props.model_path) !== path ||
    props.build_info !== "b11146-7fe450e19" ||
    props.total_slots !== 4 ||
    props.cors_proxy_enabled
  )
    throw Error("Unexpected server configuration");
  return {
    process,
    template: hash(props.chat_template),
    build: props.build_info,
  };
}

// One request per item, with no chat history, example solutions, tools or internet fallback.
// An absent, truncated or malformed result remains in the denominator.
async function infer(input: ReturnType<typeof modelInput>) {
  const start = performance.now();
  try {
    const request = {
      model: receipt.name,
      ...decoding,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(input) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "revision", strict: true, schema },
      },
    };
    const res = await fetch(url + "/v1/chat/completions", {
      method: "POST",
      headers,
      redirect: "error",
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(protocol.timeoutMs),
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    const raw = (await res.json()) as {
      choices?: {
        finish_reason: string;
        message?: { content?: string; reasoning_content?: string };
      }[];
      usage?: { completion_tokens: number };
    };
    const first = raw.choices?.[0];
    const content = first?.message?.content ?? "";
    if (
      first?.finish_reason !== "stop" ||
      first.message?.reasoning_content?.trim() ||
      !content ||
      content.length > 6000
    )
      throw Error("Unexpected completion");
    return {
      proposal: JSON.parse(content) as unknown,
      ms: Math.round(performance.now() - start),
      tokens: raw.usage?.completion_tokens ?? null,
    };
  } catch (error) {
    return {
      proposal: null,
      ms: Math.round(performance.now() - start),
      error: error instanceof Error ? error.message : "request error",
    };
  }
}

// Reserve this candidate once and freeze the order and scoring code across the group.
// Warm-up uses an unrelated sentence that is excluded from all measures.
const before = await identity();
await mkdir(root, { recursive: true });
const freeze = resolve(root, "protocol.json");
if (!(await Bun.file(freeze).exists()))
  await writeFile(freeze, JSON.stringify(protocol), { flag: "wx" });
if (hash(await Bun.file(freeze).text()) !== protocolSha256)
  throw Error("Mismatched protocol");
const warm = await infer({ language: "en", response: "Birds nest here." });
if (!warm.proposal) throw Error("Protocol smoke failed " + warm.error);
await mkdir(folder);
const start = {
  name,
  model: receipt.name,
  modelSha256: receipt.sha256,
  protocolSha256,
  before,
  startedAt: new Date().toISOString(),
};
await writeFile(
  resolve(folder, "started.json"),
  JSON.stringify(start, null, 2),
  { flag: "wx" },
);
console.log(name, "ready");
const predictions: Awaited<ReturnType<typeof predict>>[] = [];
async function predict(row: Item) {
  const response = await infer(modelInput(row));
  return { ...score(row, response.proposal), ...response };
}
// A single writer flushes each batch so interrupted runs remain identifiable.
for (let i = 0; i < ordered.length; i += protocol.parallel) {
  const rows = await Promise.all(
    ordered.slice(i, i + protocol.parallel).map(predict),
  );
  await appendFile(
    resolve(folder, "predictions.jsonl"),
    rows.map((r) => JSON.stringify(r) + "\n").join(""),
  );
  predictions.push(...rows);
  if (predictions.length % 20 === 0)
    console.log(name, predictions.length, "of", ordered.length);
}

// Report wall-clock request latency under the specified four-slot load, excluding startup.
const after = await identity();
if (JSON.stringify(before) !== JSON.stringify(after))
  throw Error("Server changed during evaluation");
const latency = predictions.map((p) => p.ms).sort((a, b) => a - b);
const report = {
  ...start,
  after,
  finishedAt: new Date().toISOString(),
  diagnosticOnly: true,
  approved: false,
  predictionsSha256: hash(
    await Bun.file(resolve(folder, "predictions.jsonl")).text(),
  ),
  total: summarise(predictions),
  byLanguage: Object.fromEntries(
    ["en", "de"].map((l) => [
      l,
      summarise(predictions.filter((r) => r.language === l)),
    ]),
  ),
  latencyMs: {
    median: latency[Math.ceil(latency.length * 0.5) - 1],
    p95: latency[Math.ceil(latency.length * 0.95) - 1],
  },
};
await writeFile(
  resolve(folder, "report.json"),
  JSON.stringify(report, null, 2),
  { flag: "wx" },
);
console.log(
  name,
  JSON.stringify(report.total),
  JSON.stringify(report.latencyMs),
);
