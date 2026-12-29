import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const output = resolve(
  root,
  "artifacts/online-choice-browser",
  new Date().toISOString().replaceAll(/[:.]/g, "-"),
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const [language, base] of [
    ["en", process.argv[2] || "http://127.0.0.1:3202"],
    ["de", process.argv[3] || "http://127.0.0.1:3210"],
  ]) {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      const posts = [];
      await page.route("**/*", route=>new URL(route.request().url()).origin===new URL(base).origin && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (
          r.method() === "POST" &&
          /\/api\/(ai|conversation\/evaluate)/.test(r.url())
        )
          posts.push(r.url());
      });
      await page.goto(
        `${base}/${language === "en" ? "settings" : "einstellungen"}`,
        { waitUntil: "domcontentloaded" },
      );
      const choice = page.getByLabel(
        language === "en"
          ? /Allow online feedback when I request a check/
          : /Online-KI für ausdrücklich gestartete Rückmeldungen erlauben/,
      );
      // Online feedback is opt-in in a fresh browser.
      await expect(choice).not.toBeChecked();
      await choice.check();
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(choice).toBeChecked();
      await choice.uncheck();
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(choice).not.toBeChecked();
      await choice.check();
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(choice).toBeChecked();
      const saved = await page.evaluate((language) => {
        const portable = JSON.parse(
          localStorage.getItem("study-suite:learner-profile:v1") || "{}",
        );
        const current = JSON.parse(
          localStorage.getItem(
            language === "en"
              ? "grammar-automaticity:v27"
              : "GrammarAutomaticityV11_de",
          ) || "{}",
        );
        return {
          portable: portable.privacy?.allowOnlineAI,
          current:
            language === "en"
              ? current.settings?.onlineFeedback
              : current.learner?.allowOnlineAI,
        };
      }, language);
      assert.deepEqual(saved, { portable: true, current: true });
      await page.goto(`${base}/studio`, { waitUntil: "domcontentloaded" });
      const start = page
        .locator("#studio-recording")
        .getByRole("button", { name: /^Record$|شروع ضبط|Antwort aufnehmen/i })
        .first();
      await expect(start).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        scrollTo(0, 0);
      });
      const box = await start.boundingBox();
      const bottom = box.y + box.height;
      assert.ok(
        box.height >= 43,
        "recording control target remains at least 44px",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      assert.deepEqual(
        posts,
        [],
        "settings and studio entry never send learner text automatically",
      );
      assert.deepEqual(errors, []);
      await page.screenshot({
        path: resolve(output, `${language}-${width}-studio.png`),
      });
      results.push({
        language,
        width,
        explicitDisableAndImmediateEnableReload: "passed",
        saved,
        recordButtonBottom: Math.round(bottom),
        inFirstViewport: bottom <= 900,
        pageErrors: errors,
        automaticTextPosts: posts.length,
      });
      await context.close();
    }
  }
  await writeFile(
    resolve(output, "report.json"),
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify({ output, results }, null, 2));
} finally {
  await browser.close();
}
