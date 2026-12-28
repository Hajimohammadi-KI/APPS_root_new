import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// Synthetic responses stay in isolated browser profiles and never touch a learner's data.
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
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
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript((lang) => {
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        );
      }, language);
      const gap =
        language === "en"
          ? "en.c.001.cycle-202611042.vary.writing"
          : "de.c.001.cycle-202611042.vary.writing";
      const c2 =
        language === "en"
          ? "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112"
          : "de.c.076.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
      await page.goto(`${base}/practice?task=${encodeURIComponent(gap)}`, {
        waitUntil: "networkidle",
      });
      await expect(page.locator("#practice-response")).toBeVisible();
      // Check the learner-facing label and default state, without opting in
      // on behalf of the learner or depending on retired explanatory copy.
      const help = page.getByRole("checkbox", {
        name: "از مترجم یا راهنمای بیرونی کمک گرفتم",
        exact: true,
      });
      await expect(help).toBeVisible();
      await expect(help).not.toBeChecked();
      await page
        .locator("#practice-response")
        .fill(
          language === "en"
            ? "They are late for the train!"
            : "Ihr seid im richtigen Raum!",
        );
      await page
        .getByRole("button", { name: "ثبت و بررسی", exact: true })
        .click();
      await expect
        .poll(() =>
          page.evaluate(
            (lang) =>
              Object.keys(localStorage)
                .filter((key) =>
                  key.startsWith(`automaticity:v2:${lang}:event:`),
                )
                .map((key) => JSON.parse(localStorage.getItem(key)))
                .find((event) => event.type === "assessment")?.verdict,
            language,
          ),
        )
        .toBe("pass");
      const repair =
        language === "en"
          ? "en.c.001.cycle-202611042.repair.writing"
          : "de.c.001.cycle-202611042.repair.writing";
      await page.goto(`${base}/practice?task=${encodeURIComponent(repair)}`, {
        waitUntil: "networkidle",
      });
      await page
        .locator("#practice-response")
        .fill(
          language === "en" ? "I is ready for the lesson." : "Wir ist bereit.",
        );
      await page
        .getByRole("button", { name: "ثبت و بررسی", exact: true })
        .click();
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
        .toBe("needs_repair");
      const ambiguous =
        language === "en"
          ? "en.c.001.retrieve.checks-202611021-0.writing"
          : "de.c.003.retrieve.checks-202611061-0.writing";
      await page.goto(
        `${base}/practice?task=${encodeURIComponent(ambiguous)}`,
        { waitUntil: "networkidle" },
      );
      await page
        .locator("#practice-response")
        .fill(
          language === "en"
            ? "My parents are at home today!"
            : "Ich akzeptiere diese Entscheidung nicht!",
        );
      await page
        .getByRole("button", { name: "ثبت و بررسی", exact: true })
        .click();
      await expect(
        page.locator('[data-feedback-category="unscored"]'),
      ).toBeVisible();
      await page.goto(`${base}/practice?task=${encodeURIComponent(c2)}`, {
        waitUntil: "networkidle",
      });
      await expect(page.locator("#practice-task-brief")).toContainText(
        "دو نسخه",
      );
      await page
        .locator("#practice-response")
        .fill(language === "en" ? "I agree." : "Ja.");
      await page
        .getByRole("button", { name: "ذخیرهٔ پاسخ", exact: true })
        .click();
      await expect(
        page.locator('[data-feedback-category="unscored"]'),
      ).toBeVisible();
      await expect(page.locator(".feedback")).toContainText(
        "خودبازبینی بدون نمره",
      );
      await expect(page.locator(".feedback")).toContainText("دو نسخه");
      await expect(page.locator(".feedback")).toContainText("یک جمله");
      await page.reload({ waitUntil: "networkidle" });
      await expect(page.locator("#practice-response")).toHaveValue(
        language === "en" ? "I agree." : "Ja.",
      );
      await expect(page.locator(".feedback")).toContainText("دو نسخه");
      await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
      const transcript = page.locator("#studio-recording textarea");
      const response =
        language === "en"
          ? "My name is Sara. I live in Berlin. I like art. How about you?"
          : "Ich wohne in Berlin. Und du?";
      await transcript.fill(response);
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      // The guided version identifies the simulated partner separately from
      // the prompt. Verify its no-score disclosure and the actual prompt.
      const conversation = page.locator(".conversation-followup-card");
      await expect(conversation).toContainText("نقش مقابل فرضی است");
      await expect(conversation).toContainText("نمره ندارند");
      await expect(conversation).toContainText(
        language === "en" ? "role-play" : "Rollenspiel",
      );
      await page
        .locator("#conversation-followup-1")
        .fill(language === "en" ? "I enjoy painting." : "Ich lese gern.");
      await page.reload({ waitUntil: "networkidle" });
      await expect(transcript).toHaveValue(response);
      await page
        .getByRole("button", { name: "پرسش پیگیری", exact: true })
        .click();
      await expect(page.locator("#conversation-followup-1")).toHaveValue(
        language === "en" ? "I enjoy painting." : "Ich lese gern.",
      );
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
