// Run with Node and two public or localhost origins. All browser writes are local.
// Each language uses an isolated profile. No key, online grading or learner data.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { levels, cases, expand } from "./measure-local-writing.mjs";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  await Promise.all(
    bases.map(async (base, j) => {
      const language = j ? "de" : "en",
        origin = new URL(base).origin;
      const pack = await (
        await fetch(
          origin + "/learning-core/curriculum-" + language + ".json",
          { redirect: "error" },
        )
      ).json();
      const ctx = await browser.newContext({
        serviceWorkers: "block",
        reducedMotion: "reduce",
      });
      const calls = [];
      await ctx.route("**/*", (route) => {
        const req = route.request(),
          url = new URL(req.url());
        // The separate "report exercise" widget probes availability on load.
        // Block even this static GET. Any query, payload or other API fails.
        if (
          req.method() === "GET" &&
          !req.postData() &&
          url.href === origin + "/api/learner-feedback"
        )
          return route.abort();
        if (
          req.method() !== "GET" ||
          url.origin !== origin ||
          url.pathname.startsWith("/api/")
        ) {
          calls.push(req.method() + " " + url.pathname);
          return route.abort();
        }
        return route.continue();
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(16000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const [index, level] of levels.entries()) {
        const unit = pack.units.find(
          (u) => u.learningCycle && u.level === level,
        );
        const task = unit.learningCycle.steps.find(
          (s) => s.stage === "produce",
        ).taskId;
        const [before, after] = expand(
          cases[language][index][
            (j ? [2, 0, 1, 0, 0, 2] : [0, 0, 0, 0, 2, 0])[index]
          ],
        );
        await page.setViewportSize({
          width: [320, 1280, 390, 1280, 320, 1280][index],
          height: 880,
        });
        await ctx.setOffline(false);
        await page.goto(origin + "/practice?task=" + encodeURIComponent(task), {
          waitUntil: "domcontentloaded",
          timeout: 40000,
        });
        const input = page.locator("#practice-response");
        await expect(input).toBeEnabled();
        await ctx.setOffline(true);
        await input.fill(before);
        const tick = await page.evaluate(() => performance.now());
        await page.locator(".task-panel form button[type=submit]").click();
        const card = page.locator(".correction-feedback").first();
        await expect(card).toHaveAttribute(
          "data-correction-verdict",
          "not_assessed",
        );
        await expect(card.locator(".correction-sentence")).toHaveText(after);
        await expect(card.locator(".correction-sentence")).toHaveCSS(
          "direction",
          "ltr",
        );
        await expect(card.locator(".correction-source")).toContainText(
          /مدل آفلاین|Offline model|Offline-Modells/u,
        );
        await expect(card.locator(".correction-original")).toContainText(
          before,
        );
        const uiMs = await page.evaluate(
          (start) => Math.round(performance.now() - start),
          tick,
        );
        await card.locator("summary").first().click();
        await expect(card.locator("tbody tr").first()).toBeVisible();
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 2,
          ),
          "overflow " + language + level,
        );
        console.log(
          "practice",
          language,
          level,
          uiMs,
          "ms including Playwright actions",
        );
      }
      await ctx.setOffline(false);
      await page.goto(
        origin +
          (j
            ? "/grammatik?topic=wenn%20und%20als"
            : "/grammar?topic=First%20conditional"),
        { waitUntil: "domcontentloaded", timeout: 50000 },
      );
      if (j) for (let k = 0; k < 4; k++) await page.locator("#nextBtn").click();
      else await page.locator("#ownWritingBtn").click();
      await ctx.setOffline(true);
      const measurements = await page.evaluate(
        ({ language, tests }) => {
          const core = window.AutomaticityText;
          const check = (response) =>
            core.buildCorrectionFeedback({
              language,
              response,
              verdict: "not_assessed",
              openWriting: true,
            });
          const start = performance.now();
          check(language === "de" ? "Ich lese oft." : "I read a lot.");
          const cold = performance.now() - start;
          const rows = tests.map((pairs) => {
            let exact = 0,
              cleanChanges = 0;
            for (const [input, expected] of pairs) {
              const r = check(input);
              if (r.verdict !== "not_assessed" || r.response !== input)
                throw Error("unexpected grade or draft");
              if (r.correction === expected) exact++;
              if (check(expected).correction) cleanChanges++;
            }
            const batches = [];
            for (let i = 0; i < 15; i++) {
              const t = performance.now();
              for (let n = 0; n < 5; n++)
                for (const [input, expected] of pairs) {
                  check(input);
                  check(expected);
                }
              batches.push((performance.now() - t) / (pairs.length * 10));
            }
            batches.sort((a, b) => a - b);
            return {
              exact,
              cleanChanges,
              medianMs: Number(batches[7].toFixed(4)),
            };
          });
          return { cold, rows };
        },
        { language, tests: cases[language].map((set) => set.map(expand)) },
      );
      console.log("model", language, JSON.stringify(measurements));
      assert.equal(
        measurements.rows.reduce((n, r) => n + r.cleanChanges, 0),
        0,
      );
      const [answer, correction] = expand(cases[language][1][0]);
      await page
        .locator("#intentInput")
        .fill(j ? "ما دیروز با هم درس خواندیم." : "ما دیروز رسیدیم.");
      await page.locator("#answerInput").fill(answer);
      await page.locator("#checkBtn").click();
      const result = page.locator("#feedback .correction-feedback").first();
      await expect(result.locator(".correction-sentence")).toHaveText(
        correction,
      );
      await expect(result).toHaveAttribute(
        "data-correction-verdict",
        "not_assessed",
      );
      await expect(page.locator("#answerInput")).toHaveValue(answer);
      assert.deepEqual(errors, []);
      assert.deepEqual(calls, []);
      console.log(
        "PASS",
        language,
        "A1-C2 and Grammar Lab, offline, no text sent or requests to AI",
      );
      await ctx.close();
    }),
  );
} finally {
  await browser.close();
}
