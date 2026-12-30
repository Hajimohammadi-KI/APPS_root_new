// Read-only online smoke using the provided audit inputs in isolated browser contexts.
// No responses are sent to a service, and user profiles are not used.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const audit = JSON.parse(await readFile(process.argv[2], "utf8"));
const release = process.argv[3] || "2026.12.28.2";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const targets = [
  {
    language: "en",
    base:
      process.env.AUDIT_BASE_EN ??
      "https://english-automaticity-learn.vercel.app",
    app: "Apps/English/English-Automaticity",
    route: "/grammar?topic=" + encodeURIComponent("Verb be: am/is/are"),
    worker: "english-automaticity-web-",
    expected: 24,
  },
  {
    language: "de",
    base: process.env.AUDIT_BASE_DE ?? "https://deutsch-automaticity-learn.vercel.app",
    app: "Apps/Deutsch/Deutsch-Automaticity",
    route: "/grammatik?unit=0&exercise=0",
    worker: "deutschflow-web-",
    expected: 22,
  },
];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const target of targets.filter(
    (t) => !process.argv.includes("--english-only") || t.language === "en",
  )) {
    const ctx = await browser.newContext({
      serviceWorkers: "block",
      viewport: { width: 1280, height: 900 },
    });
    await ctx.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      return u.origin === target.base &&
        ["GET", "HEAD"].includes(req.method()) &&
        !u.pathname.startsWith("/api/")
        ? route.continue()
        : route.abort();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.addInitScript(() => {
      window.__auditShift = 0;
      window.__auditShifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) {
            window.__auditShift += entry.value;
            window.__auditShifts.push({
              value: entry.value,
              sources: entry.sources.map((x) => ({
                node: x.node?.nodeName,
                id: x.node?.id,
                cls: String(x.node?.className || ""),
                dy: Math.round(x.currentRect.y - x.previousRect.y),
              })),
            });
          }
      }).observe({ type: "layout-shift", buffered: true });
    });
    try {
      const marker = await ctx.request.get(
        target.base + "/web-release.json?verify=" + Date.now(),
      );
      assert.equal(marker.status(), 200);
      assert.equal((await marker.json()).release, release);
      for (const asset of [
        "learning-core/text.js",
        "device-access/grammar-drafts.js",
        "device-access/page-chrome.css",
        "sw.js",
      ]) {
        const res = await ctx.request.get(
          target.base + "/" + asset + "?verify=" + Date.now(),
        );
        assert.equal(res.status(), 200, asset);
        const local = await readFile(
          resolve(root, target.app, "apps/web/public", asset),
        );
        assert.equal(
          hash(await res.body()),
          hash(local),
          asset + " differs from tested file",
        );
        if (asset === "sw.js")
          assert.ok(local.toString().includes(target.worker + release));
      }
      const response = await page.goto(target.base + target.route, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200);
      await expect(page.locator("#answerInput")).toBeVisible();
      await page.waitForFunction(
        () =>
          typeof window.AutomaticityText?.buildCorrectionFeedback ===
          "function",
      );
      const cases = audit.checks.filter((row) => row.l === target.language);
      const report = await page.evaluate((rows) => {
        const engine = window.AutomaticityText,
          result = {
            multi: 0,
            correct: 0,
            partial: 0,
            none: 0,
            controls: 0,
            danger: [],
            languageTotal: 0,
            languages: 0,
          };
        for (const row of rows) {
          if (row.group === 9) {
            result.languageTotal++;
            if (engine.detectTextLanguage(row.text) === "de")
              result.languages++;
            continue;
          }
          const feedback = engine.buildCorrectionFeedback({
            language: row.l,
            response: row.text,
            intendedMeaningFa: row.meaning,
            supportLanguage: "fa",
            openWriting: true,
            verdict: "not_assessed",
          });
          if (row.group === 8) {
            result.multi++;
            if (feedback.correction === row.expected) result.correct++;
            else if (feedback.correction) result.partial++;
            else result.none++;
          } else {
            result.controls++;
            if (feedback.correction && feedback.correction !== row.text)
              result.danger.push(row.id);
          }
        }
        return result;
      }, cases);
      assert.equal(report.multi, 24);
      assert.equal(report.correct, target.expected);
      assert.deepEqual(report.danger, []);
      assert.equal(report.languages, report.languageTotal);
      // A narrow synthetic migration in two independently created helpers.
      const migration = await page.evaluate((language) => {
        const k = "automaticity:v2:" + language + ":grammar-draft:live-proof";
        const legacy = {
          answer: "Prior synthetic answer",
          intent: "prior intent",
          assisted: false,
        };
        localStorage.setItem(k, JSON.stringify(legacy));
        const make = () => {
          const answer = document.createElement("input"),
            intent = document.createElement("textarea");
          const d = window.createGrammarDrafts({
            language,
            answer,
            intent,
            onError: () => {
              throw Error("save failed");
            },
          });
          d.load("live-proof");
          return { answer, intent, d };
        };
        const first = make();
        first.answer.value = "Latest synthetic answer";
        first.answer.dispatchEvent(new Event("input"));
        localStorage.setItem(
          k,
          JSON.stringify({ ...legacy, intent: "legacy client changed intent" }),
        );
        const second = make();
        return {
          answer: second.answer.value,
          intent: second.intent.value,
          legacy: JSON.parse(localStorage.getItem(k)).answer,
        };
      }, target.language);
      assert.deepEqual(migration, {
        answer: "Latest synthetic answer",
        intent: "legacy client changed intent",
        legacy: "Prior synthetic answer",
      });
      const layout = [];
      await page.waitForTimeout(1000);
      layout.push({
        route: "grammar",
        CLS: await page.evaluate(() => window.__auditShift),
        shifts: await page.evaluate(() => window.__auditShifts),
      });
      const daily = target.language === "en" ? "/daily" : "/heute";
      for (const [route, id, width] of [
        [daily + "#daily-path-plan", "daily-path-plan", 1280],
        [daily + "#daily-reminder", "daily-reminder", 1280],
        ["/practice#backup-tools", "backup-tools", 390],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        const r = await page.goto(target.base + route, {
          waitUntil: "domcontentloaded",
        });
        if (r) assert.equal(r.status(), 200, route);
        await page.locator("#" + id).waitFor({ state: "visible" });
        await expect
          .poll(
            () =>
              page.evaluate((id) => {
                const e = document.getElementById(id);
                const title = e.querySelector("h1,h2,h3,summary") || e;
                const bar = document.querySelector(".topbar");
                return (
                  title.getBoundingClientRect().top >=
                  (bar?.getBoundingClientRect().bottom || 0) - 1
                );
              }, id),
            { timeout: 8000 },
          )
          .toBe(true);
        await page.waitForTimeout(1000);
        layout.push({
          route,
          CLS: await page.evaluate(() => window.__auditShift),
          shifts: await page.evaluate(() => window.__auditShifts),
        });
      }
      results.push({
        language: target.language,
        release,
        assetsMatched: 4,
        migration: true,
        layout,
        ...report,
      });
      console.log("PASS", JSON.stringify(results.at(-1)));
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
assert.equal(
  results.reduce((sum, row) => sum + row.controls, 0),
  process.argv.includes("--english-only") ? 8 : 30,
);
assert.equal(
  results.reduce((sum, row) => sum + row.languageTotal, 0),
  process.argv.includes("--english-only") ? 0 : 7,
);
console.log(
  "ONLINE AUDIT PASS",
  release,
  process.argv.includes("--english-only") ? "English cases" : "all 85 cases",
);
