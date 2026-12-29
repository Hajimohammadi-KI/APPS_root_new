import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { execFileSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const baseline =
  process.env.UPGRADE_BASELINE ?? "cd74db7372f1ea55860b58b4c4ab859f10fd569f";
const changed = new Set(
  execFileSync(
    "git",
    ["-c", "core.safecrlf=false", "diff", "--name-only", baseline],
    { cwd: root, encoding: "utf8" },
  )
    .trim()
    .split(/\r?\n/),
);
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".html": "text/html",
  ".woff2": "font/woff2",
};
const browser = await chromium.launch({ channel: "msedge", headless: true });
let failed = 0;
// Actual old/new public files and service worker; unrelated Next shell routes
// use deterministic local fixture chunks. No production origin or account.
try {
  for (const language of process.argv.includes("--english-only")
    ? ["en"]
    : ["en", "de"]) {
    const app =
      language === "en"
        ? "Apps/English/English-Automaticity"
        : "Apps/Deutsch/Deutsch-Automaticity";
    const relative = app + "/apps/web/public";
    const publicDir = resolve(root, relative);
    const oldFiles = new Map();
    let candidate = false;
    const grammar = language === "en" ? "/grammar" : "/grammatik";
    const daily = language === "en" ? "/daily" : "/heute";
    const prefix =
      language === "en" ? "english-automaticity-web-" : "deutschflow-web-";
    const oldRelease = process.env.UPGRADE_OLD_RELEASE ?? "2026.12.28.2",
      newRelease = process.env.UPGRADE_NEW_RELEASE ?? "2026.12.28.3";
    const routes = {
      [grammar]:
        language === "en"
          ? "replacements/en/grammar.html"
          : "replacements/de/grammatik.html",
      [daily]:
        language === "en"
          ? "replacements/en/daily.html"
          : "replacements/de/heute.html",
      "/practice": "learning-core/practice-" + language + ".html",
    };
    const server = createServer(async (req, res) => {
      const path = new URL(req.url, "http://127.0.0.1").pathname;
      let file = routes[path] || path.slice(1);
      res.setHeader("content-type", types[extname(file)] || "text/html");
      try {
        if (path === "/manifest.webmanifest") {
          res.end(JSON.stringify({ name: "Upgrade test", start_url: "/" }));
          return;
        }
        if (path === "/_next/static/chunks/shell.js") {
          res.end("document.documentElement.dataset.ready='true';");
          return;
        }
        if (!extname(path) && !routes[path]) {
          res.end(
            '<!doctype html><main>App shell fixture</main><script src="/_next/static/chunks/shell.js"></script>',
          );
          return;
        }
        const absolute = resolve(publicDir, file);
        assert.ok(absolute.startsWith(publicDir + sep));
        let bytes;
        const rel = relative + "/" + file;
        if (!candidate && changed.has(rel)) {
          if (!oldFiles.has(rel))
            oldFiles.set(
              rel,
              execFileSync("git", ["show", baseline + ":" + rel], {
                cwd: root,
                maxBuffer: 40 * 1024 * 1024,
              }),
            );
          bytes = oldFiles.get(rel);
        } else bytes = await readFile(absolute);
        if (candidate && (path === "/sw.js" || path === "/web-release.json"))
          bytes = Buffer.from(
            bytes.toString("utf8").replaceAll(oldRelease, newRelease),
          );
        if (path === "/sw.js")
          bytes = Buffer.concat([
            bytes,
            Buffer.from(
              '\nself.addEventListener("message",e=>{if(e.data?.type==="TEST_RELEASE"&&e.ports?.[0])e.ports[0].postMessage(CACHE);});',
            ),
          ]);
        res.end(bytes);
      } catch (error) {
        res.statusCode = 404;
        res.end();
        console.error(language, "missing", path, error.message.slice(0, 160));
      }
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const origin = "http://127.0.0.1:" + server.address().port;
    const ctx = await browser.newContext({
      viewport: { width: 1200, height: 900 },
    });
    await ctx.route("**/*", (route) =>
      route
        .request()
        .url()
        .startsWith(origin + "/")
        ? route.continue()
        : route.abort(),
    );
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const draft = "Synthetic unfinished answer on old version",
      meaning =
        "\u0645\u0639\u0646\u06cc \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc";
    const progress = async (p) =>
      p.evaluate(() =>
        Object.fromEntries(
          Object.entries(localStorage).filter(([k]) =>
            /progress|history|responses|evidence|daily-session|attempt|completion/i.test(
              k,
            ),
          ),
        ),
      );
    async function ready(p, release, activeOnly = false) {
      await p.evaluate(
        (cache) => (window.__expectedCache = cache),
        prefix + release,
      );
      await expect
        .poll(
          () =>
            p.evaluate(async (activeOnly) => {
              const worker = activeOnly
                ? (await navigator.serviceWorker.getRegistration())?.active
                : navigator.serviceWorker.controller;
              if (!worker) return null;
              const port = new MessageChannel();
              return new Promise((resolve) => {
                const timer = setTimeout(() => resolve(null), 3000);
                port.port1.onmessage = (e) => {
                  clearTimeout(timer);
                  resolve(e.data);
                };
                worker.postMessage({ type: "TEST_RELEASE" }, [port.port2]);
              });
            }, activeOnly),
          { timeout: 45000 },
        )
        .toBe(prefix + release);
      if (activeOnly) return;
      await expect
        .poll(
          () =>
            p.evaluate(async () => {
              const reg = await navigator.serviceWorker.getRegistration();
              return {
                controller: navigator.serviceWorker.controller?.state,
                active: reg?.active?.state,
                hasRelease: (await caches.keys()).includes(
                  window.__expectedCache,
                ),
              };
            }),
          { timeout: 45000 },
        )
        .toEqual({
          controller: "activated",
          active: "activated",
          hasRelease: true,
        });
      await expect
        .poll(
          () =>
            p.evaluate(async () => {
              const port = new MessageChannel(),
                worker = navigator.serviceWorker.controller;
              return new Promise((resolve) => {
                const timer = setTimeout(() => resolve("timeout"), 3000);
                port.port1.onmessage = (e) => {
                  clearTimeout(timer);
                  resolve(e.data);
                };
                worker.postMessage({ type: "LESSON_CACHE_STATUS" }, [
                  port.port2,
                ]);
              });
            }),
          { timeout: 15000 },
        )
        .toBe("ready");
    }
    let lessonURL = origin + grammar;
    async function selectOpen(p, first = false) {
      if (language === "en") {
        // New releases restore the writing mode from the URL after reload.
        // Enter the mode only when it is closed, never toggle a restored mode off.
        if (!(await p.locator("#intentInput").isVisible()))
          await p.locator("#ownWritingBtn").click();
      } else {
        for (
          let i = 0;
          i < 50 && !(await p.locator("#intentInput").isVisible());
          i++
        ) {
          if (!(await p.locator("#nextBtn").isEnabled())) break;
          await p.locator("#nextBtn").click();
        }
      }
      await expect(p.locator("#intentInput")).toBeVisible();
    }
    try {
      if (language === "en")
        lessonURL += "?topic=" + encodeURIComponent("Verb be: am/is/are");
      else lessonURL += "?unit=0&exercise=0";
      await page.goto(lessonURL);
      await page.locator("#answerInput").waitFor();
      await page.evaluate(() => navigator.serviceWorker.register("/sw.js"));
      await ready(page, oldRelease);
      await page
        .locator("#answerInput")
        .fill(
          language === "en"
            ? "I agree."
            : "Ich bin m" + String.fromCharCode(252) + "de.",
        );
      await page.locator("#checkBtn").click();
      await expect
        .poll(
          () =>
            page.evaluate(() =>
              Object.keys(localStorage).some((k) =>
                k.includes("grammar-progress"),
              ),
            ),
          { timeout: 5000 },
        )
        .toBe(true);
      await selectOpen(page, true);
      if (language === "de") lessonURL = page.url();
      console.log(language, "lesson", lessonURL);
      await page.locator("#answerInput").fill(draft);
      await page.locator("#intentInput").fill(meaning);
      const key = await page.evaluate(
        () =>
          Object.entries(localStorage).find(
            ([k, v]) =>
              k.includes(":grammar-draft:") &&
              JSON.parse(v).answer ===
                "Synthetic unfinished answer on old version",
          )?.[0],
      );
      assert.ok(key, "Old draft was persisted");
      const before = await progress(page);
      // Keep old page alive during worker claim; reload only the second client.
      await page.evaluate(() => {
        window.__upgradeChanged = false;
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => (window.__upgradeChanged = true),
        );
      });
      candidate = true;
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg.update();
      });
      if (language === "en") {
        await expect
          .poll(
            () =>
              page.evaluate(async () => {
                const reg = await navigator.serviceWorker.getRegistration();
                const waiting = reg?.waiting;
                if (!waiting) return null;
                const channel = new MessageChannel();
                const release = await new Promise((resolve) => {
                  const timer = setTimeout(() => resolve("unresponsive"), 3000);
                  channel.port1.onmessage = (e) => {
                    clearTimeout(timer);
                    resolve(e.data);
                  };
                  waiting.postMessage({ type: "TEST_RELEASE" }, [
                    channel.port2,
                  ]);
                });
                waiting.postMessage({ type: "SKIP_WAITING" });
                return release;
              }),
            { timeout: 45000 },
          )
          .toBe(prefix + newRelease);
        console.log(
          language,
          "update message sent to candidate waiting worker",
        );
      }
      await expect
        .poll(
          () =>
            page.evaluate(async () => {
              const r = await navigator.serviceWorker.getRegistration();
              return !r?.waiting && r?.active?.state === "activated";
            }),
          { timeout: 45000 },
        )
        .toBe(true);
      await ready(page, newRelease, true);
      console.log(language, "candidate registration active");
      const newPage = await ctx.newPage();
      newPage.setDefaultTimeout(20000);
      await newPage.goto(lessonURL);
      await ready(newPage, newRelease);
      await selectOpen(newPage);
      await expect(newPage.locator("#answerInput")).toHaveValue(draft);
      await expect(newPage.locator("#intentInput")).toHaveValue(meaning);
      assert.deepEqual(await progress(newPage), before);
      await newPage
        .locator("#answerInput")
        .fill("Candidate version answer before old-tab edit.");
      await page
        .locator("#intentInput")
        .fill(
          "" +
            String.fromCharCode(0x0645) +
            String.fromCharCode(0x0639) +
            String.fromCharCode(0x0646) +
            String.fromCharCode(0x06cc) +
            " old client",
        );
      await expect(newPage.locator("#answerInput")).toHaveValue(
        "Candidate version answer before old-tab edit.",
      );
      await expect(newPage.locator("#intentInput")).toHaveValue(/old client/);
      await newPage.locator("#answerInput").fill(draft);
      await newPage.locator("#intentInput").fill(meaning);
      await page.reload();
      await ready(page, newRelease);
      await selectOpen(page);
      await expect(page.locator("#answerInput")).toHaveValue(draft);
      await expect(page.locator("#intentInput")).toHaveValue(meaning);
      const changedAnswer = "Newest candidate answer on the same exercise.";
      await newPage.locator("#answerInput").fill(changedAnswer);
      await page
        .locator("#intentInput")
        .fill("\u0645\u0639\u0646\u06cc \u062c\u062f\u06cc\u062f");
      await ctx.setOffline(true);
      await newPage.reload();
      await selectOpen(newPage);
      await expect(newPage.locator("#answerInput")).toHaveValue(changedAnswer);
      await expect(newPage.locator("#intentInput")).toHaveValue(
        "\u0645\u0639\u0646\u06cc \u062c\u062f\u06cc\u062f",
      );
      assert.deepEqual(await progress(newPage), before);
      await newPage.goto(origin + daily);
      await expect(
        newPage.locator(
          "[data-learning-path-daily] a[data-learning-path-primary][href*='task=']",
        ),
      ).toBeVisible({ timeout: 15000 });
      await expect(newPage.locator("[data-startup-status]")).toBeHidden();
      assert.deepEqual(await progress(newPage), before);
      console.log(
        "PASS",
        language,
        "old-to-new worker, saved unfinished answer/intent, both tabs, unchanged progress, offline reload",
      );
    } catch (error) {
      failed++;
      console.error("FAIL", language, error.message);
      console.error("url", page.url());
      console.error(
        "worker states",
        await page
          .evaluate(async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            return {
              active: reg?.active?.state,
              waiting: reg?.waiting?.state,
              installing: reg?.installing?.state,
              caches: await caches.keys(),
            };
          })
          .catch(() => null),
      );
    } finally {
      await ctx.close();
      await new Promise((r) => server.close(r));
    }
  }
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;
