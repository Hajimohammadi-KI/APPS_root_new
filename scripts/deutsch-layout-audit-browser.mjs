import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const app = resolve(root, "Apps/Deutsch/Deutsch-Automaticity");
const require = createRequire(resolve(app, "package.json"));
const { chromium, expect } = require("@playwright/test");
const publicDir = resolve(app, "apps/web/public");
const routes = {
  "/grammatik": "replacements/de/grammatik.html",
  "/heute": "replacements/de/heute.html",
  "/practice": "learning-core/practice-de.html",
};
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  const file = routes[pathname] || pathname.slice(1);
  const absolute = resolve(publicDir, file);
  if (!absolute.startsWith(publicDir + sep)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    res.setHeader("content-type", {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
    }[extname(file)] || "application/octet-stream");
    res.end(await readFile(absolute));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "msedge", headless: true });
const fail = [];
async function scenario(name, width, fn) {
  const context = await browser.newContext({ serviceWorkers: "block", viewport: { width, height: 900 } });
  await context.route("**/*", route => route.request().url().startsWith(base + "/") && !route.request().url().startsWith(base + "/api/") ? route.continue() : route.abort());
  try {
    const page = await context.newPage();
    await fn(page);
    console.log("PASS", name);
  } catch(e) {
    fail.push(name);
    console.error("FAIL", name, e.message);
  } finally { await context.close(); }
}
try {
  for (const [route, id, width] of [["/heute#daily-path-plan", "daily-path-plan", 1440], ["/heute#daily-reminder", "daily-reminder", 1440], ["/practice#backup-tools", "backup-tools", 390]]) {
    await scenario("anchor visible: " + route, width, async page => {
      await page.goto(base + route);
      await page.locator("#" + id).waitFor({ state: "visible", timeout: 12000 });
      await expect.poll(() => page.evaluate(id => {
        const element = document.getElementById(id);
        const title = element.querySelector("h1,h2,h3,summary") || element;
        const bar = document.querySelector(".topbar");
        return title.getBoundingClientRect().top >= (bar?.getBoundingClientRect().bottom || 0) - 1;
      }, id), {timeout: 2500}).toBe(true);
    });
  }
  for (const route of ["/grammatik", "/heute", "/practice"]) {
    await scenario("layout stability: " + route, 1440, async page => {
      await page.addInitScript(() => {
        window.__shifts = [];
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) {
            window.__shifts.push({ value: entry.value, sources: entry.sources.map(s => ({node: s.node?.nodeName, id: s.node?.id, className: String(s.node?.className || ""), dy: Math.round(s.currentRect.y - s.previousRect.y)})) });
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(base + route);
      await page.waitForTimeout(1000);
      const shifts = await page.evaluate(() => window.__shifts);
      const total = shifts.reduce((sum, shift) => sum + shift.value, 0);
      console.log(route, "layout shifts:", total.toFixed(5), JSON.stringify(shifts));
      assert.ok(total <= 0.1, "CLS exceeds 0.1: " + total);
    });
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
if(fail.length) { console.error("Regression failures:", fail.length); process.exitCode = 1; }