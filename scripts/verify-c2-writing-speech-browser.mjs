import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
const report = [];
try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      const origin = new URL(base).origin;
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      );
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript((lang) => {
        localStorage.setItem(
          "private-review-test-canary",
          "must-not-be-exported",
        );
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        );
        window.__referenceCalls = [];
        class LocalUtterance {
          constructor(text) {
            this.text = text;
            this.rate = 1;
          }
        }
        Object.defineProperty(window, "SpeechSynthesisUtterance", {
          configurable: true,
          value: LocalUtterance,
        });
        Object.defineProperty(window, "speechSynthesis", {
          configurable: true,
          value: {
            getVoices: () => [
              { lang: lang === "en" ? "en-US" : "de-DE", localService: true },
            ],
            speak: (utterance) =>
              window.__referenceCalls.push({
                text: utterance.text,
                rate: utterance.rate,
                local: utterance.voice.localService,
              }),
            cancel: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
          },
        });
        Object.defineProperty(window, "Worker", {
          configurable: true,
          value: class {
            constructor() {
              throw new Error("Synthetic model unavailable");
            }
          },
        });
      }, language);

      const task =
        language === "en"
          ? "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112"
          : "de.c.076.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
      const answer =
        language === "en"
          ? "1. The researcher approved the report.\n2. The supervisor approved the report."
          : "1. Die Forscherin wurde ausgewählt.\n2. Die Teilnehmerin wurde ausgewählt.";
      await page.goto(`${base}/practice?task=${encodeURIComponent(task)}`, {
        waitUntil: "networkidle",
      });
      await page.locator("#practice-response").fill(answer);
      await page
        .getByRole("button", { name: "ذخیرهٔ پاسخ", exact: true })
        .click();
      const feedback = page.locator(".feedback");
      await expect(feedback).toContainText("تفاوت نوشتاری دو خط");
      await expect(feedback).toContainText(
        language === "en" ? "researcher" : "Forscherin",
      );
      await expect(feedback).toContainText(
        language === "en" ? "supervisor" : "Teilnehmerin",
      );
      await expect(feedback).toContainText("صحت معنی و دستور را نمی‌سنجد");
      await expect(
        page.locator('[data-feedback-category="unscored"]'),
      ).toBeVisible();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page
          .getByRole("button", { name: "دریافت پاسخ برای بازبینی معلم" })
          .click(),
      ]);
      const downloadPath = await download.path();
      assert.ok(downloadPath);
      const packet = await readFile(downloadPath, "utf8");
      assert.ok(packet.includes(answer));
      assert.ok(packet.includes(task));
      assert.ok(packet.includes("not automatically assessed"));
      assert.equal(packet.includes("must-not-be-exported"), false);
      await expect
        .poll(() =>
          page.evaluate((lang) => {
            const session = JSON.parse(
              localStorage.getItem(`automaticity:v2:${lang}:session`),
            );
            return Object.keys(localStorage)
              .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
              .map((key) => JSON.parse(localStorage.getItem(key)))
              .find(
                (event) =>
                  event.type === "assessment" &&
                  event.attemptId === session?.submittedId,
              )?.verdict;
          }, language),
        )
        .toBe("not_assessed");
      await page.reload({ waitUntil: "networkidle" });
      await expect(page.locator("#practice-response")).toHaveValue(answer);
      await expect(feedback).toContainText("تفاوت نوشتاری دو خط");

      if (language === "de") {
        const scope =
          "de.c.137.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
        await page.goto(`${base}/practice?task=${encodeURIComponent(scope)}`, {
          waitUntil: "networkidle",
        });
        await page
          .locator("#practice-response")
          .fill("Alle fünf Ergebnisse waren nicht signifikant.");
        await page
          .getByRole("button", { name: "ذخیرهٔ پاسخ", exact: true })
          .click();
        await expect(feedback).toContainText(
          "سه نتیجهٔ معنادار و دو نتیجهٔ غیرمعنادار",
        );
        await expect(
          page.locator('[data-feedback-category="unscored"]'),
        ).toBeVisible();
      }

      await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
      const recording = page.locator("#studio-recording");
      await recording
        .locator("textarea")
        .fill(
          language === "en"
            ? "I work as a teacher. How about you?"
            : "Ich arbeite als Lehrerin. Und du?",
        );
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      const firstQuestion = page
        .locator(".conversation-followup-card p[lang]")
        .first();
      const playQuestion = page.getByRole("button", {
        name: "شنیدن پرسش پیگیری 1",
      });
      await expect(playQuestion).toBeVisible({ timeout: 5000 });
      await expect(firstQuestion).toContainText(
        language === "en" ? "work" : "arbeite",
      );
      await playQuestion.click();
      await expect
        .poll(() => page.evaluate(() => window.__referenceCalls.at(-1)?.text))
        .toBe(await firstQuestion.textContent());
      assert.equal(
        await page.evaluate(() => window.__referenceCalls.at(-1)?.local),
        true,
      );
      await page
        .locator("#conversation-followup-1")
        .fill(
          language === "en"
            ? "I work as a teacher. How about you?"
            : "Ich arbeite als Lehrerin. Und du?",
        );
      await page.getByRole("button", { name: "پرسش دوم" }).click();
      const secondQuestion = page
        .locator(".conversation-followup-card p[lang]")
        .nth(1);
      await expect(secondQuestion).toBeVisible();
      assert.notEqual(
        await secondQuestion.textContent(),
        await firstQuestion.textContent(),
      );
      const phrase = language === "en" ? "ship" : "schön";
      await page.getByLabel("واژه یا عبارت کوتاه برای مقایسه").fill(phrase);
      await expect(page.getByText(/تمرین اختیاری تفاوت آواها/)).toBeVisible();
      await expect(
        page.getByText(language === "en" ? /ship \/ sheep/ : /schön \/ schon/),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "شنیدن آرام بخش انتخابی" })
        .click();
      await expect
        .poll(() => page.evaluate(() => window.__referenceCalls.at(-1)?.rate))
        .toBe(0.75);
      assert.deepEqual(
        await page.evaluate(() => window.__referenceCalls.at(-1)),
        { text: phrase, rate: 0.75, local: true },
      );
      await recording
        .getByRole("button", {
          name: language === "en" ? "Record" : "Aufnehmen",
          exact: true,
        })
        .click();
      await expect(
        page.getByRole("button", { name: "شنیدن آرام بخش انتخابی" }),
      ).toBeDisabled();
      await expect(playQuestion).toBeDisabled();
      await page.waitForTimeout(700);
      await recording
        .getByRole("button", {
          name: language === "en" ? /Stop$/ : /Stoppen$/,
        })
        .click();
      const player = page.locator(".speech-practice audio").last();
      await expect(player).toBeVisible();
      await page.getByLabel("سرعت ضبط اصلی").selectOption("0.75");
      await expect
        .poll(() => player.evaluate((audio) => audio.playbackRate))
        .toBe(0.75);
      await page.getByLabel("سرعت ضبط اصلی").selectOption("1");
      await expect
        .poll(() => player.evaluate((audio) => audio.playbackRate))
        .toBe(1);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      assert.deepEqual(errors, []);
      report.push({ language, width, passed: true });
      await context.close();
    }
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
