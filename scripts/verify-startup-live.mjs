// Read-only production verification with independent blank profiles.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
const root = resolve(import.meta.dirname, "..");
const { chromium, expect } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const targets = [
  {
    language: "en",
    url: "https://english-automaticity-learn.vercel.app",
    app: "Apps/English/English-Automaticity",
    routes: ["grammar", "daily"],
  },
  {
    language: "de",
    url: "https://deutsch-automaticity-learn.vercel.app",
    app: "Apps/Deutsch/Deutsch-Automaticity",
    routes: ["grammatik", "heute"],
  },
];
const hash = (b) => createHash("sha256").update(b).digest("hex");
const out = [];
const expectedRelease = process.argv[2] ?? "2026.12.28.3";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const target of targets) {
    const base = target.url;
    const marker = await (
      await fetch(base + "/web-release.json?verify=" + Date.now())
    ).json();
    assert.equal(marker.release, expectedRelease);
    for (const name of [
      "device-access/page-chrome.js",
      "device-access/page-chrome.css",
      "learning-core/overview.js",
      "sw.js",
      "improvements.html",
    ]) {
      const res = await fetch(base + "/" + name + "?verify=" + Date.now());
      assert.equal(res.status, 200, name);
      assert.equal(
        hash(Buffer.from(await res.arrayBuffer())),
        hash(
          await readFile(resolve(root, target.app, "apps/web/public", name)),
        ),
        name + " deployed hash mismatch",
      );
    }
    const priv = await fetch(base + "/roadmap.html", { redirect: "manual" });
    assert.ok(
      [302, 303, 307, 308, 401, 403].includes(priv.status),
      "staff roadmap exposed",
    );
    for (const width of [390, 1280]) {
      for (const [index, name] of target.routes.entries()) {
        for (const slow of [false, true]) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            serviceWorkers: "block",
          });
          await context.route("**/*", async (route) => {
            const req = route.request(),
              u = new URL(req.url());
            if (
              u.origin !== base ||
              !["GET", "HEAD"].includes(req.method()) ||
              u.pathname.startsWith("/api/")
            )
              return route.abort();
            if (
              slow &&
              /overview\.js|curriculum-(en|de)\.json|support-language\.js|grammar-runtime\.js|grammar-curriculum\.js/.test(
                u.pathname,
              )
            )
              await new Promise((r) => setTimeout(r, 700));
            return route.continue();
          });
          const page = await context.newPage();
          await page.addInitScript(() => {
            window.__shifts = [];
            new PerformanceObserver((list) => {
              for (const e of list.getEntries())
                if (!e.hadRecentInput)
                  window.__shifts.push({
                    value: e.value,
                    sources: e.sources.map((s) => ({
                      id: s.node?.id,
                      cls: String(s.node?.className || ""),
                      dy: Math.round(s.currentRect.y - s.previousRect.y),
                    })),
                  });
            }).observe({ type: "layout-shift", buffered: true });
          });
          try {
            await page.goto(base + "/" + name, {
              waitUntil: "commit",
              timeout: 30000,
            });
            const loader = page.locator("[data-startup-status]");
            if (slow) {
              await expect(loader).toBeVisible({ timeout: 20000 });
              await expect(loader.locator("a[href='/practice']")).toBeVisible();
            }
            if (index === 1) {
              const primary = page.locator(
                "[data-learning-path-daily] a[data-learning-path-primary][href*='task=']",
              );
              await expect(primary).toBeVisible({ timeout: 30000 });
              const box = await primary.boundingBox();
              assert.ok(
                box && box.height >= 44 && box.y + box.height <= 900,
                "Primary exercise action must be in first viewport",
              );
            } else
              await expect(page.locator("#exercisePrompt")).toBeVisible({
                timeout: 30000,
              });
            await expect(loader).toBeHidden({ timeout: 30000 });
            await page.waitForLoadState("load", { timeout: 30000 });
            await page.waitForTimeout(1500);
            const shifts = await page.evaluate(() => window.__shifts);
            const total = shifts.reduce((a, b) => a + b.value, 0);
            const row = {
              language: target.language,
              width,
              route: name,
              slow,
              total,
              shifts,
            };
            out.push(row);
            console.log(JSON.stringify(row));
            if (total > 0.1) process.exitCode = 1;
          } catch (error) {
            const row = {
              language: target.language,
              width,
              route: name,
              slow,
              error: error.message,
            };
            out.push(row);
            console.error(JSON.stringify(row));
            process.exitCode = 1;
          } finally {
            await context.close();
          }
        }
      }
    }
  }
} finally {
  await browser.close();
}
console.log(
  "Cases",
  out.length,
  "passed",
  out.filter((r) => !r.error && r.total <= 0.1).length,
);
