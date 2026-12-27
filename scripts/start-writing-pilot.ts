// Run from the repository root with Bun after both standalone builds.
// This deliberately foreground-only launcher does not install an autostart,
// contact deployment services, or take ownership of an occupied port.
import { randomBytes } from "node:crypto";
import { access } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { startWorker } from "./writing-pilot/worker";
import { teacherCredential } from "./writing-pilot/credential";
import {
  inferenceQueue,
  stopInference,
  verifyModels,
} from "./writing-pilot/models";

const root = resolve(import.meta.dir, "..");
const apps = [
  {
    port: 3202,
    web: resolve(root, "Apps/English/English-Automaticity/apps/web"),
  },
  {
    port: 3210,
    web: resolve(root, "Apps/Deutsch/Deutsch-Automaticity/apps/web"),
  },
];
const loopback = "127.0.0.1";

// Check both ports before creating a per-user teacher credential. An existing
// listener is never replaced, and --check never creates a new password.
async function checkPort(port: number) {
  await new Promise<void>((ok, reject) => {
    const probe = createServer();
    probe.once("error", () =>
      reject(Error("Local preview port occupied: " + port)),
    );
    probe.listen(port, loopback, () =>
      probe.close((error) => (error ? reject(error) : ok())),
    );
  });
}
async function start() {
  if (process.platform !== "win32" || process.env.VERCEL)
    throw Error("Local Windows previews only");
  const node = Bun.which("node");
  if (!node) throw Error("Node is required for the local web previews");
  for (const app of apps) {
    await access(resolve(app.web, ".next/standalone/apps/web/server.js"));
    await access(resolve(app.web, "public/learning-core/writing-pilot.js"));
  }
  if (Bun.argv.includes("--check")) {
    // A read-only readiness check can run while other previews still serve.
    await verifyModels();
    console.log("Both local models, runtime and preview assets verified.");
    return;
  }
  for (const app of apps) await checkPort(app.port);
  const teacher = await teacherCredential();
  const key = randomBytes(32).toString("hex");
  const stop = await startWorker(key, inferenceQueue());
  const children: ReturnType<typeof Bun.spawn>[] = [];
  let closing = false;
  function close() {
    if (closing) return;
    closing = true;
    stop();
    stopInference();
    for (const child of children) if (child.exitCode === null) child.kill();
  }
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
  process.once("exit", close);
  try {
    // Launch the usual standalone previews in the foreground with a fresh
    // session scope. Only server processes receive the temporary worker key.
    for (const { port, web } of apps) {
      const de = port === 3210;
      const cwd = de ? web : resolve(web, ".next/standalone/apps/web");
      const args = de
        ? [
            "../../scripts/start-standalone.mjs",
            "--hostname",
            loopback,
            "--port",
            String(port),
          ]
        : ["server.js"];
      const child = Bun.spawn([node, ...args], {
        cwd,
        windowsHide: true,
        stdin: "ignore",
        stdout: "inherit",
        stderr: "inherit",
        env: {
          SystemRoot: process.env.SystemRoot,
          PATH: process.env.PATH,
          TEMP: process.env.TEMP,
          TMP: process.env.TMP,
          LOCALAPPDATA: process.env.LOCALAPPDATA,
          USERPROFILE: process.env.USERPROFILE,
          HOSTNAME: loopback,
          PORT: String(port),
          NODE_ENV: "production",
          NEXT_TELEMETRY_DISABLED: "1",
          HF_HUB_OFFLINE: "1",
          TRANSFORMERS_OFFLINE: "1",
          LANGUAGE_WRITING_KEY: key,
          LANGUAGE_WRITING_TEACHER: teacher,
        },
      });
      children.push(child);
    }
    console.log(
      "Local writing · 127.0.0.1:3202/writing and 127.0.0.1:3210/writing",
    );
    // Checking files does not load either model on the GPU. On failure each
    // request fails safely; both course previews remain usable independently.
    void verifyModels()
      .then(() => console.log("Local model files verified."))
      .catch(() =>
        console.warn(
          "Local models unavailable. No external service will be used.",
        ),
      );
    const code = await Promise.race(children.map((p) => p.exited));
    if (!closing && code !== 0) process.exitCode = code || 1;
  } finally {
    close();
  }
}
if (import.meta.main) await start();
