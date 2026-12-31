import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { waitForPracticeCache } from "./wait-for-practice-cache.mjs";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
// The worker validates the MIME type of each cached asset. Serve the
// shipped public files with the same types that the two sites return.
const contentTypes = new Map([
  [".js", "text/javascript"],
  [".css", "text/css"],
  [".json", "application/json"],
  [".webmanifest", "application/manifest+json"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".html", "text/html"],
]);
const output = resolve(
  root,
  `artifacts/practice-offline/${new Date().toISOString().replace(/[:.]/g, "-")}`,
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel:
    process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ||
    (process.platform === "win32" ? "msedge" : undefined),
  headless: true,
});
const report = {
  createdAt: new Date().toISOString(),
  scope:
    "Source worker and practice assets on isolated HTTP origins with synthetic drafts",
  cases: [],
};
try {
  for (const language of ["en", "de"]) {
    const app =
      language === "en"
        ? "Apps/English/English-Automaticity"
        : "Apps/Deutsch/Deutsch-Automaticity";
    const server = createServer(async (req, res) => {
      const path = new URL(req.url, "http://localhost").pathname;
      try {
        res.setHeader(
          "Content-Type",
          contentTypes.get(extname(path)) ?? "text/html",
        );
        if (path === "/coach") {
          res.end(
            '<!doctype html><link rel="stylesheet" href="/_next/static/css/coach.css?build=1"><main id="coach">Loading</main><script src="/_next/static/chunks/coach.js?build=1"></script><link rel="prefetch" href="/staff/never-cache.js">',
          );
          return;
        }
        if (path === "/_next/static/chunks/coach.js") {
          res.end(
            'document.getElementById("coach").textContent="Coach ready";',
          );
          return;
        }
        if (path === "/_next/static/css/coach.css") {
          res.end("#coach { color: rgb(1, 2, 3) }");
          return;
        }
        // These Next.js routes have no file in public. Each entry page must
        // reference a real script before the worker can finish its install.
        if (path === "/manifest.webmanifest") {
          res.end(JSON.stringify({ name: "Offline practice", start_url: "/" }));
        } else if (path === "/_next/static/chunks/shell.js") {
          res.end("document.documentElement.dataset.ready = 'true';");
        } else if (path === "/practice") {
          res.end(
            await readFile(
              resolve(
                root,
                `shared/learning-core/browser/practice-${language}.html`,
              ),
            ),
          );
        } else if (!extname(path)) {
          res.end(
            '<!doctype html><main>Practice fixture</main><script src="/_next/static/chunks/shell.js"></script>',
          );
        } else {
          res.end(
            await readFile(resolve(root, app, "apps/web/public", "." + path)),
          );
        }
      } catch {
        res.statusCode = 404;
        res.end();
      }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const context = await browser.newContext(),
      page = await context.newPage();
    page.setDefaultTimeout(15000);
    const row = { language, status: "running" };
    report.cases.push(row);
    try {
      const base = `http://127.0.0.1:${server.address().port}`;
      await page.goto(base + "/practice");
      await page.locator("#practice-response").waitFor();
      await page
        .locator("#practice-response")
        .fill("Synthetic offline task draft");
      // An incomplete install can leave serviceWorker.ready pending forever.
      // Bound the wait and proceed only after the actual page is controlled.
      await page.waitForFunction(
        () => navigator.serviceWorker.controller?.state === "activated",
      );
      const { release } = JSON.parse(
        await readFile(
          resolve(root, app, "apps/web/public/web-release.json"),
          "utf8",
        ),
      );
      await waitForPracticeCache(page, expect, language, release);
      assert(new URL(page.url()).searchParams.has("task"));
      await page.evaluate(async () => {
        for (const name of await caches.keys()) {
          const cache = await caches.open(name);
          for (const request of await cache.keys()) {
            const url = new URL(request.url);
            if (url.pathname === "/practice" && url.search)
              await cache.delete(request);
          }
        }
      });
      await context.setOffline(true);
      await page.reload();
      await expect(page.locator("#practice-response")).toHaveValue(
        "Synthetic offline task draft",
      );
      await page.locator("#practice-options > summary").click();
      const topics = page.getByLabel(
        language === "en" ? "Grammar topic" : "Grammatikthema",
        { exact: true },
      );
      const choices = await topics
        .locator("option")
        .evaluateAll((nodes) => nodes.map((node) => node.value));
      await topics.selectOption(choices[2]);
      await page
        .locator("#practice-response")
        .fill("Second task chosen while offline");
      await page.reload();
      await expect(page.locator("#practice-response")).toHaveValue(
        "Second task chosen while offline",
      );
      row.controllerClaimed = true;
      row.uncachedTaskRestored = true;
      row.taskChangedAndReloadedOffline = true;
      await page.goto(base + "/coach");
      await expect(page.locator("#coach")).toHaveText("Coach ready", {
        timeout: 1800,
      });
      await expect(page.locator("#coach")).toHaveCSS("color", "rgb(1, 2, 3)");
      assert.equal(
        await page.evaluate(async () =>
          Boolean(await caches.match("/staff/never-cache.js")),
        ),
        false,
      );
      row.coachWithStaticFilesOffline = true;
      row.status = "passed";
    } catch (error) {
      row.status = "failed";
      row.error = error.message;
      row.body = await page
        .locator("body")
        .innerText()
        .catch(() => "");
    } finally {
      await context.close();
      await new Promise((resolve) => server.close(resolve));
      console.log(JSON.stringify(row));
    }
  }
} finally {
  await browser.close();
  report.status = report.cases.every((row) => row.status === "passed")
    ? "passed"
    : "failed";
  await writeFile(
    resolve(output, "report.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(`Evidence: ${output}`);
}
assert.equal(report.status, "passed");
