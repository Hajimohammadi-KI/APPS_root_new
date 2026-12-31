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
          ? "1. The researcher met the supervisor before the researcher approved the report.\n2. The researcher met the supervisor before the supervisor approved the report."
          : "1. Die Forscherin wurde ausgewählt.\n2. Die Teilnehmerin wurde ausgewählt.";
      await page.goto(`${base}/practice?task=${encodeURIComponent(task)}`, {
        waitUntil: "networkidle",
      });
      // Fetching the pack can finish before the editor has persisted its
      // first session. A reload before that point tests a first visit.
      const input = page.locator("#practice-response");
      const saved = () =>
        page.evaluate(
          ([lang, id]) => {
            const key = `automaticity:v2:${lang}:session`;
            const session = localStorage.getItem(key);
            if (
              !session ||
              localStorage.getItem(`${key}:task:${encodeURIComponent(id)}`) !==
                session
            )
              return null;
            const state = JSON.parse(session);
            return state.taskId === id && !state.submittedId
              ? state.draft
              : null;
          },
          [language, task],
        );
      await expect(input).toBeEditable();
      await expect.poll(saved).toBe("");
      await page.reload({ waitUntil: "networkidle" });
      await expect(page.locator(".feedback")).toContainText(
        "پاسخ نوشتاری برای بازیابی وجود نداشت",
      );
      await input.fill(answer);
      await expect.poll(saved).toBe(answer);
      await page.reload({ waitUntil: "networkidle" });
      await expect(input).toHaveValue(answer);
      await expect(page.locator(".feedback")).toContainText(
        "پیش‌نویس پاسخ بازگردانده شد",
      );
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
      if (language === "en")
        await expect(feedback).toContainText("ملاقات پیش از تأیید گزارش");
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
          .fill("Insgesamt waren alle fünf Ergebnisse nicht signifikant.");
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
            ? "I am a student. How about you?"
            : "Ich bin Studentin. Und du?",
        );
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      const firstQuestion = page
        .locator(
          ".conversation-followup-card > div:has(textarea) > p:nth-of-type(2)",
        )
        .first();
      const playQuestion = page.getByRole("button", {
        name: "شنیدن پرسش پیگیری 1",
      });
      await expect(playQuestion).toBeVisible({ timeout: 5000 });
      await expect(firstQuestion).toContainText(
        language === "en" ? "studies" : "Studium",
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
            ? "I am a student. How about you?"
            : "Ich bin Studentin. Und du?",
        );
      await page.getByRole("button", { name: "پرسش دوم" }).click();
      const secondQuestion = page
        .locator(
          ".conversation-followup-card > div:has(textarea) > p:nth-of-type(2)",
        )
        .nth(1);
      await expect(secondQuestion).toBeVisible();
      assert.notEqual(
        await secondQuestion.textContent(),
        await firstQuestion.textContent(),
      );
      const followupResponse =
        language === "en"
          ? "I am a student. How about you?"
          : "Ich bin Studentin. Und du?";
      await page.locator("#conversation-followup-2").fill(followupResponse);
      await page.getByRole("button", { name: "پرسش سوم" }).click();
      await page.locator("#conversation-followup-3").fill(followupResponse);
      await page.getByRole("button", { name: "پرسش چهارم" }).click();
      await page
        .locator("#conversation-followup-4")
        .fill("A fourth draft stays separate.");
      const allQuestions = await page
        .locator(
          ".conversation-followup-card > div:has(textarea) > p:nth-of-type(2)",
        )
        .allTextContents();
      assert.equal(allQuestions.length, 4);
      assert.equal(new Set(allQuestions).size, 4);
      await expect(page.locator("#conversation-followup-1")).toHaveValue(
        followupResponse,
      );
      await expect(page.locator("#conversation-followup-2")).toHaveValue(
        followupResponse,
      );
      await page.reload({ waitUntil: "networkidle" });
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      await expect(page.locator("#conversation-followup-1")).toHaveValue(
        followupResponse,
      );
      await page.getByRole("button", { name: "پرسش دوم" }).click();
      await expect(page.locator("#conversation-followup-2")).toHaveValue(
        followupResponse,
      );
      await page.getByRole("button", { name: "پرسش سوم" }).click();
      await expect(page.locator("#conversation-followup-3")).toHaveValue(
        followupResponse,
      );
      await page.getByRole("button", { name: "پرسش چهارم" }).click();
      await expect(page.locator("#conversation-followup-4")).toHaveValue(
        "A fourth draft stays separate.",
      );
      const phrase = language === "en" ? "cat" : "bieten";
      await page.locator(".speech-practice-disclosure > summary").click();
      await page.getByLabel("واژه یا عبارت کوتاه برای مقایسه").fill(phrase);
      await expect(page.getByText(/تمرین اختیاری تفاوت آواها/)).toBeVisible();
      const contrast = language === "en" ? "cat / cut" : "bieten / bitten";
      await expect(page.getByText(contrast, { exact: true })).toBeVisible();
      await expect(
        page
          .locator(".speech-practice li")
          .filter({ hasText: contrast + " (" }),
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
          name: language === "en" ? "Record" : /شروع ضبط/,
          exact: language === "en",
        })
        .click();
      await expect(
        page.getByRole("button", { name: "شنیدن آرام بخش انتخابی" }),
      ).toBeDisabled();
      await expect(playQuestion).toBeDisabled();
      await page.waitForTimeout(700);
      await recording
        .getByRole("button", {
          name: language === "en" ? /Stop$/ : /توقف ضبط/,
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
