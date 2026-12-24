// Offline layout regression using the studio's real styles and representative markup.
// Run with Node: node scripts/verify-studio-entry-layout.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium } = require("@playwright/test");
const products = [
  ["en", "Apps/English/English-Automaticity/apps/web/app/studio/source"],
  ["de", "Apps/Deutsch/Deutsch-Automaticity/apps/web/src/app/studio/source"],
];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];
try {
  for (const [language, directory] of products) {
    const styles = await Promise.all([
      ...["globals.css", "redesign.css", "calm.css"].map((file) =>
        readFile(resolve(root, directory, file), "utf8"),
      ),
      readFile(resolve(root, "shared/language-web/learner.css"), "utf8"),
      readFile(resolve(root, "shared/language-web/worksheet.css"), "utf8"),
    ]);
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route("**/*", (route) => route.abort());
      await page.setContent(`<!doctype html><html lang="${language}"><meta charset="utf-8"><style>
        ${styles.join("\n")}
        body { margin: 0; padding: 16px; font-family: "Segoe UI", sans-serif; }
        .entry-guide { min-height: 48px; margin-bottom: 12px; }
      </style><main><details class="entry-guide"><summary>راهنمای فارسی</summary></details>
      <div class="conversation-page"><div class="studio-main">
        <header><div><h1>${language === "de" ? "Gesprächsstudio" : "Conversation Studio"}</h1><p>Sprechen, verbessern und Sicherheit gewinnen</p></div></header>
        <details class="studio-options"><summary>Thema &amp; Übungsart <span>A1 · Sich vorstellen</span></summary></details>
        <div class="workspace"><section class="studio">
          <details class="studio-step-picker"><summary>گام 2 از 7 · پاسخ بده</summary></details>
          <div class="coach-card"><div class="coach-topic"><h2>Sich vorstellen</h2><span>A1 · Persönliches</span></div>
            <div class="coach-stage"><div class="coach-glow"><div class="coach-avatar"></div></div><div class="coach-dialogue">
              <strong>Ava · Deine Sprechtrainerin</strong><p>Sprich über das Thema „Sich vorstellen“. Nenne drei persönliche Informationen und stelle am Ende eine einfache Frage.</p>
              <button class="prompt-audio">متن سؤال را بشنو</button> <a class="studio-record-link" href="#studio-recording">برو به ضبط پاسخ</a>
            </div></div>
            <details class="studio-persian-task-guide" dir="rtl"><summary>این گفت‌وگو را چگونه انجام دهم؟</summary></details>
          </div>
          <div class="record-card" id="studio-recording"><div class="mic">♩</div><div class="record-main">
            <h3>ضبط پاسخ</h3><strong>0:00 / 2:00</strong><span class="ready">آماده</span>
            <div class="wave">${'<i style="height:20px"></i>'.repeat(58)}</div>
            <label class="browser-speech-choice" dir="rtl"><input type="checkbox"><span><b>تبدیل گفتار به متن با مرورگر</b><small>مرورگر ممکن است صدای شما را برای تبدیل به متن به سرویس سازندهٔ مرورگر بفرستد. ضبط و تایپ بدون این گزینه هم کار می‌کند. این انتخاب فقط در این صفحه می‌ماند؛ ویرایش دستی متن، تبدیل گفتار را متوقف می‌کند.</small></span></label>
            <div class="record-controls"><button disabled>پخش ضبط</button><button id="start-recording">شروع ضبط</button><button disabled>مکث</button><button disabled>توقف ضبط</button><button disabled>بررسی دستور متن</button></div>
            <label>متن گفتار<textarea></textarea></label>
          </div></div>
        </section></div>
      </div></div></main></html>`);
      const result = await page
        .locator("#start-recording")
        .evaluate((button) => {
          const box = button.getBoundingClientRect();
          return {
            top: box.top,
            bottom: box.bottom,
            height: box.height,
            overflow: document.documentElement.scrollWidth - innerWidth,
          };
        });
      console.log(
        `${language} ${width}: record action ends at ${Math.round(result.bottom)}px`,
      );
      if (result.bottom > 876)
        console.log(
          await page.evaluate(() =>
            [
              "header",
              ".studio-options",
              ".studio-step-picker",
              ".coach-card",
              ".coach-topic",
              ".coach-stage",
              ".studio-persian-task-guide",
              ".record-card",
              ".browser-speech-choice",
              ".record-controls",
            ].map((selector) => {
              const element = document.querySelector(selector);
              const box = element.getBoundingClientRect();
              return {
                selector,
                top: Math.round(box.top),
                height: Math.round(box.height),
              };
            }),
          ),
        );
      try {
        assert.ok(
          result.height >= 44,
          "record target remains at least 44px high",
        );
        assert.ok(
          result.bottom <= 876,
          `record action starts too far down: ${result.bottom}px`,
        );
        assert.ok(
          result.overflow <= 2,
          `horizontal overflow: ${result.overflow}px`,
        );
        await page.locator("#start-recording").focus();
        assert.ok(
          await page
            .locator("#start-recording")
            .evaluate((button) => document.activeElement === button),
          "record action stays keyboard focusable",
        );
      } catch (error) {
        failures.push(`${language} ${width}: ${error.message}`);
      }
      await page.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
