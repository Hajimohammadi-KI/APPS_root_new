import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import {
  isRecord,
  type Language,
} from "../../shared/learning-core/src/automaticity/contracts";
import { visibleText } from "../../shared/learning-core/src/writing-pilot-contract";
import {
  reviewInput,
  validateProposal,
} from "../../research/assessment-benchmark/paired-correction";
import {
  votePrompt,
  voteSchema,
} from "../../research/assessment-benchmark/paired-verdict";
import { editDecodingProfile } from "../../research/assessment-benchmark/edit-decoding";
import { attestLocalLaunch } from "../../research/assessment-benchmark/attest-local-launch";
import type { Work } from "./queue";
import { schema, system } from "./protocol";

// Pin the exact local GGUF variants used for the paired comparison. No model
// registry, download command, cloud fallback or browser-supplied path is used.
const models = {
  qwen: {
    file: "Qwen3.5-27B-Q4_K_M.gguf",
    sha256: "84b5f7f112156d63836a01a69dc3f11a6ba63b10a23b8ca7a7efaf52d5a2d806",
    layers: "58",
  },
  gemma: {
    file: "gemma-4-26B-A4B-it-Q4_0.gguf",
    sha256: "d208665ab1cd3a69f7a9a4bc59430e8448c8093d9b06334f566ac59d6d504a03",
    layers: "31",
  },
};
type Model = keyof typeof models;
const runtimeHash =
  "7b886298b688509ced3e92b420edd57dd3d665da72c1fc207d7a537be5870352";
const data = resolve(
  import.meta.dir,
  "../../research/assessment-benchmark/data",
);
const exe = resolve(data, "runtime/llama-server.exe"),
  keyPath = resolve(data, "llama-api-key.local");
const origin = "http://127.0.0.1:8769";
const files = new Map<string, string>();
const stamp = async (path: string) => {
  const s = await stat(path, { bigint: true });
  return [s.size, s.ino, s.ctimeNs, s.mtimeNs].join(":");
};

// Verify both large files once per worker lifetime and reject any later changes.
// Streaming avoids making a second in-memory copy of a 16 GB model.
async function verifyFile(path: string, hash: string) {
  const first = await stamp(path);
  if (files.get(path) === first) return;
  const digest = createHash("sha256");
  for await (const part of createReadStream(path, {
    highWaterMark: 4 * 1024 * 1024,
  }))
    digest.update(part);
  if (digest.digest("hex") !== hash || (await stamp(path)) !== first)
    throw Error("Unexpected local model identity");
  files.set(path, first);
}
export async function verifyModels() {
  await verifyFile(exe, runtimeHash);
  for (const model of Object.values(models))
    await verifyFile(resolve(data, model.file), model.sha256);
  if (!(await Bun.file(keyPath).text()).trim())
    throw Error("Local model authentication is unavailable");
}
export function serverArguments(id: Model) {
  return [
    "--model",
    resolve(data, models[id].file),
    "--host",
    "127.0.0.1",
    "--port",
    "8769",
    "--api-key-file",
    keyPath,
    "--ctx-size",
    "16384",
    "--parallel",
    "4",
    "--gpu-layers",
    models[id].layers,
    "--reasoning",
    "off",
    "--reasoning-budget",
    "768",
    "--reasoning-format",
    "deepseek",
    "--flash-attn",
    "on",
    "--offline",
    "--no-webui",
    "--no-agent",
    "--no-slots",
    "--log-disable",
    "--cache-ram",
    "0",
    "--no-cache-idle-slots",
    "--no-context-shift",
    "--cors-origins",
    origin,
  ];
}
export function requestFor(
  id: Model,
  language: Language,
  text: string,
  proposal?: string,
) {
  // No answer key, exercise title, instructor note or staff identifier is a model input.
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
  const reviewing = proposal !== undefined;
  return {
    model: models[id].file,
    temperature,
    top_p,
    top_k,
    min_p,
    presence_penalty,
    repeat_penalty,
    seed,
    chat_template_kwargs,
    // A longer paragraph needs extra room. Any actual cutoff is still rejected.
    max_tokens: reviewing
      ? 192
      : Math.max(192, Math.min(1100, Math.ceil(text.length * 0.68) + 64)),
    cache_prompt: false,
    messages: [
      { role: "system", content: reviewing ? votePrompt : system },
      {
        role: "user",
        content: JSON.stringify(
          reviewing
            ? reviewInput(language, text, proposal)
            : { language, response: text },
        ),
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "revision",
        strict: true,
        schema: reviewing ? voteSchema : schema,
      },
    },
  };
}
export function parseCompletion(value: unknown): unknown {
  if (
    !isRecord(value) ||
    !Array.isArray(value.choices) ||
    value.choices.length !== 1
  )
    return null;
  const choice: unknown = value.choices[0];
  if (
    !isRecord(choice) ||
    choice.finish_reason !== "stop" ||
    !isRecord(choice.message)
  )
    return null;
  const {
    content,
    reasoning_content: reasoning,
    tool_calls: tools,
  } = choice.message;
  if (
    typeof content !== "string" ||
    !content ||
    content.length > 10000 ||
    reasoning ||
    tools
  )
    return null;
  try {
    return JSON.parse(content) as unknown;
  } catch {
    return null;
  }
}

type Infer = (job: Work, proposal?: string) => Promise<unknown>;
export type LocalRunner = (
  id: Model,
  execute: (fn: Infer) => Promise<void>,
) => Promise<void>;
async function reserveCheck() {
  // Never take over an already running local inference process.
  await new Promise<void>((ok, fail) => {
    const socket = createServer();
    socket.once("error", fail);
    socket.listen(8769, "127.0.0.1", () =>
      socket.close((err) => (err ? fail(err) : ok())),
    );
  });
}
let current: ReturnType<typeof Bun.spawn> | undefined;
export function stopInference() {
  if (current && current.exitCode === null) current.kill();
}

// This computer has one GPU. Start one verified engine at a time, and release it
// before loading the next one. Stop only the process this worker actually created.
export const localRunner: LocalRunner = async (id, execute) => {
  await verifyModels();
  await reserveCheck();
  const child = Bun.spawn([exe, ...serverArguments(id)], {
    cwd: resolve(data, "runtime"),
    windowsHide: true,
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
    env: {
      SystemRoot: process.env.SystemRoot,
      PATH: process.env.PATH,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
      LOCALAPPDATA: process.env.LOCALAPPDATA,
      USERPROFILE: process.env.USERPROFILE,
      HF_HUB_OFFLINE: "1",
      TRANSFORMERS_OFFLINE: "1",
    },
  });
  current = child;
  try {
    const until = Date.now() + 150000;
    // Wait without exposing authentication to a different process on this port.
    while (true) {
      if (child.exitCode !== null || Date.now() > until)
        throw Error("Local model could not start");
      const ready = await fetch(origin + "/health", {
        redirect: "error",
        signal: AbortSignal.timeout(1500),
      }).catch(() => null);
      if (ready?.ok) break;
      await Bun.sleep(350);
    }
    const launched = await attestLocalLaunch();
    if (launched.pid !== child.pid || launched.executableSha256 !== runtimeHash)
      throw Error("Wrong local runtime");
    const headers = {
      authorization: "Bearer " + (await Bun.file(keyPath).text()).trim(),
      "content-type": "application/json",
    };
    const response = await fetch(origin + "/props", {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    const props: unknown = await response.json();
    if (
      !response.ok ||
      !isRecord(props) ||
      typeof props.model_path !== "string" ||
      resolve(props.model_path) !== resolve(data, models[id].file) ||
      props.total_slots !== 4 ||
      props.cors_proxy_enabled ||
      props.build_info !== "b11146-7fe450e19"
    )
      throw Error("Unexpected local inference configuration");
    await execute(async (job, proposal) => {
      if (child.exitCode !== null || job.signal.aborted)
        throw Error("Local model is unavailable");
      const result = await fetch(origin + "/v1/chat/completions", {
        headers,
        method: "POST",
        redirect: "error",
        body: JSON.stringify(requestFor(id, job.language, job.text, proposal)),
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(150000)]),
      });
      if (!result.ok) throw Error("Local inference failed");
      return parseCompletion(await result.json());
    });
  } finally {
    if (child.exitCode === null) child.kill();
    await child.exited;
    current = undefined;
  }
};

// Each model first reads the unchanged original without seeing the other model's
// proposal. A separate single-field Gemma vote checks a genuine Qwen edit only.
export async function runBatch(batch: Work[], run: LocalRunner = localRunner) {
  const qwen = new Map<Work, unknown>();
  const live = (job: Work) => !job.signal.aborted;
  try {
    if (!batch.some(live)) return;
    for (const job of batch.filter(live)) job.stage("qwen");
    await run("qwen", async (infer) => {
      for (const job of batch) {
        if (!live(job)) continue;
        try {
          qwen.set(job, await infer(job));
        } catch {
          job.fail();
        }
      }
    });
    const remaining = batch.filter((job) => live(job) && qwen.has(job));
    if (!remaining.length) return;
    for (const job of remaining) job.stage("gemma");
    await run("gemma", async (infer) => {
      for (const job of remaining) {
        if (!live(job)) continue;
        try {
          const first = qwen.get(job),
            second = await infer(job);
          const q = validateProposal(job.text, first);
          let review: unknown = null;
          if (q?.action === "edit" && visibleText(q.replacement) && live(job)) {
            job.stage("checking");
            review = await infer(job, q.replacement);
          }
          if (live(job)) job.finish(first, second, review);
        } catch {
          job.fail();
        }
      }
    });
  } catch {
    for (const job of batch) job.fail();
  }
}

// One serialized consumer for both apps; short bursts share model startup cost.
export function inferenceQueue() {
  const pending: Work[] = [];
  let active = false;
  const drain = async () => {
    while (pending.length) {
      const batch = pending.splice(0, 4);
      await runBatch(batch);
    }
    active = false;
  };
  return (job: Work) => {
    pending.push(job);
    if (!active) {
      active = true;
      setTimeout(() => void drain(), 350);
    }
  };
}
