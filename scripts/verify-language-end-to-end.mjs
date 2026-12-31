// Run with Node after both production builds. No cloud accounts, staff passwords
// or remote language service are needed. All test records are synthetic.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const projects = {
  en: join(root, "Apps/English/English-Automaticity"),
  de: join(root, "Apps/Deutsch/Deutsch-Automaticity"),
};
const host = "127.0.0.1";
const bun = process.env.BUN_EXECUTABLE || "bun";
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) =>
    /^(path|home|userprofile|systemroot|temp|tmp|tmpdir|localappdata|LD_LIBRARY_PATH|DISPLAY|XDG_RUNTIME_DIR|LANG|TZ|PLAYWRIGHT_BROWSERS_PATH|PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS)$/i.test(
      key,
    ),
  ),
);
const children = new Set();
const scratch = await mkdtemp(join(tmpdir(), "language-browsers-"));
const url = (port) => "http://" + host + ":" + port;
const password = () => randomBytes(32).toString("base64url");
const accountTests = process.argv.includes("--staff-accounts");
const accountServers = [];
const signal = new AbortController();
for (const name of ["SIGINT", "SIGTERM"]) {
  process.once(name, () => {
    signal.abort();
    for (const child of children) child.kill();
  });
}

function start(cwd, binary, args, settings) {
  signal.signal.throwIfAborted();
  const child = spawn(binary, args, {
    cwd,
    env: { ...env, ...settings },
    stdio: "inherit",
  });
  children.add(child);
  child.once("close", () => children.delete(child));
  child.once("error", (err) => {
    console.error(err.message);
    signal.abort(err);
  });
  return child;
}

async function listen(server) {
  server.listen(0, host);
  await once(server, "listening");
  return server.address().port;
}

async function localServer(cwd, binary, args, settings, route, key = "PORT") {
  const probe = createServer();
  const port = await listen(probe);
  await new Promise((done) => probe.close(done));
  const child = start(cwd, binary, args, {
    ...settings,
    HOSTNAME: host,
    [key]: String(port),
  });
  const origin = url(port);
  for (let attempt = 0; attempt < 120; attempt++) {
    signal.signal.throwIfAborted();
    if (child.exitCode !== null || child.signalCode) break;
    try {
      const result = await fetch(origin + route, {
        signal: AbortSignal.timeout(2000),
      });
      await result.body?.cancel();
      if (result.ok && child.exitCode === null) return origin;
    } catch {
      // The local server may still be starting.
    }
    await delay(250);
  }
  throw new Error("Could not start " + origin + route);
}

// Reproduce the ambiguous past and present suggestions returned for this exercise.
const provider = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  const form = new URLSearchParams(body);
  const text = form.get("text");
  if (
    req.method !== "POST" ||
    req.url !== "/v2/check" ||
    form.get("language") !== "en-US" ||
    text !== "She don't work here."
  ) {
    res.writeHead(400).end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify({
      matches: [
        {
          message: "Check subject-verb agreement.",
          offset: 4,
          length: 2,
          context: { text, offset: 4, length: 2 },
          rule: { id: "HE_VERB_AGR" },
          replacements: [{ value: "did" }, { value: "does" }],
        },
      ],
    }),
  );
});

async function run(lang, project) {
  const app = join(project, "apps/web");
  const dest = join(scratch, lang);
  const target = join(dest, "apps/web");
  const copy = {
    recursive: true,
    verbatimSymlinks: true,
    filter: (src) => !/^\.env(?:$|\.)/.test(basename(src)),
  };
  await cp(join(app, ".next/standalone"), dest, copy);
  await cp(join(app, ".next/static"), join(target, ".next/static"), copy);
  await cp(join(app, "public"), join(target, "public"), copy);
  const teacher = password();
  const developer = password();
  const setup = password();
  const web = await localServer(
    target,
    process.execPath,
    [
      "--require",
      join(root, "scripts/language-browser-fixture.cjs"),
      "server.js",
    ],
    {
      LANGUAGE_TEST_ROOT: project,
      ...(accountTests
        ? {
            LANGUAGE_STAFF_SETUP_SECRET: setup,
            VERCEL_BLOB_API_URL: "https://staff-fixture.invalid",
          }
        : {
            LANGUAGE_TEACHER_PASSWORD: teacher,
            LANGUAGE_DEVELOPER_PASSWORD: developer,
          }),
      LANGUAGE_STAFF_SESSION_SECRET: password(),
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_localteststore_offlinefixture",
    },
    "/",
  );
  if (accountTests) {
    accountServers.push({ lang, web, setup });
    return;
  }
  const settings = {
    CI: "1",
    PLAYWRIGHT_PWA: "1",
    PLAYWRIGHT_VISUAL: "1",
    PLAYWRIGHT_BASE_URL: web,
    E2E_BASE_URL: web,
    E2E_TEACHER_PASSWORD: teacher,
    E2E_DEVELOPER_PASSWORD: developer,
  };
  const workspace = process.argv.includes("--staff-workspace");
  if (process.argv.includes("--handoff") || workspace) {
    // The local German developer view checks the desktop API. Use this
    // build on a private loopback port, even when a desktop app is running.
    const api =
      workspace && lang === "de"
        ? await localServer(
            join(project, "apps/api"),
            bun,
            ["dist/main.js"],
            { API_LOOPBACK_ONLY: "1" },
            "/api/v1/health",
            "API_PORT",
          )
        : null;
    const child = start(
      root,
      process.execPath,
      [
        join(
          root,
          workspace
            ? "scripts/verify-staff-workspace-browser.mjs"
            : "scripts/verify-teacher-handoff-browser.mjs",
        ),
        "--isolated",
        lang,
        "--study",
      ],
      {
        E2E_BASE_URL: web,
        E2E_TEACHER_PASSWORD: teacher,
        ...(api ? { E2E_API_URL: api } : {}),
        ...(workspace ? { E2E_DEVELOPER_PASSWORD: developer } : {}),
      },
    );
    const [code] = await once(child, "close");
    if (code !== 0) process.exitCode = 1;
    return;
  }
  if (lang === "en") {
    const port = await listen(provider);
    settings.E2E_API_URL = await localServer(
      join(project, "apps/api"),
      bun,
      ["dist/main.js"],
      {
        API_LOOPBACK_ONLY: "1",
        CORS_ORIGINS: web,
        LANGUAGETOOL_URL: url(port) + "/v2/check",
      },
      "/api/health",
    );
    settings.E2E_LEGACY_URL = await localServer(
      project,
      bun,
      ["scripts/serve-legacy.ts"],
      {},
      "/legacy/index.html",
      "LEGACY_PORT",
    );
  }
  console.log("Testing", lang, web);
  const child = start(
    lang === "en" ? project : app,
    process.execPath,
    [
      join(project, "node_modules/@playwright/test/cli.js"),
      "test",
      "--workers=1",
      "--retries=0",
      "--timeout=60000",
      "--reporter=list",
      "--trace=off",
      ...process.argv.slice(2).filter((arg) => arg.startsWith("--grep=")),
    ],
    settings,
  );
  const [code] = await once(child, "close");
  if (code !== 0) process.exitCode = 1;
}

try {
  const only = process.argv
    .slice(2)
    .find((arg) => arg.startsWith("--only="))
    ?.slice(7);
  if (only !== undefined && !Object.hasOwn(projects, only))
    throw new Error("Use --only=en or --only=de");
  for (const [lang, project] of Object.entries(projects)) {
    if (!only || lang === only) await run(lang, project);
  }
  if (accountTests) {
    const child = start(
      root,
      process.execPath,
      [join(root, "scripts/verify-staff-accounts-browser.mjs"), "--isolated"],
      { E2E_STAFF_SERVERS: JSON.stringify(accountServers) },
    );
    const [code] = await once(child, "close");
    if (code !== 0) process.exitCode = 1;
  }
} finally {
  if (provider.listening) {
    provider.closeAllConnections();
    provider.close();
  }
  await Promise.all(
    [...children].map(async (child) => {
      const stopped = once(child, "close");
      child.kill();
      const timer = setTimeout(() => child.kill("SIGKILL"), 4000);
      try {
        await stopped;
      } finally {
        clearTimeout(timer);
      }
    }),
  );
  await rm(scratch, { recursive: true, force: true, maxRetries: 3 });
}
