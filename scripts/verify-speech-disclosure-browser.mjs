import assert from "node:assert/strict";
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
    "--autoplay-policy=no-user-gesture-required",
  ],
});

try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
        permissions: ["microphone"],
      });
      const origin = new URL(base).origin;
      await context.route("**/*", (route) => {
        const request = route.request();
        return new URL(request.url()).origin === origin &&
          ["GET", "HEAD"].includes(request.method())
          ? route.continue()
          : route.abort();
      });
      await context.addInitScript((lang) => {
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        );
        window.Worker = class {
          constructor() {
            throw new Error("Offline test: model loading disabled");
          }
        };
      }, language);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`${base}/studio`, { waitUntil: "networkidle" });

      const disclosure = page.locator(".speech-practice-disclosure");
      const summary = disclosure.locator(":scope > summary");
      const panel = disclosure.locator(".speech-practice");
      await expect(disclosure).not.toHaveAttribute("open", "");
      await expect(panel).toBeHidden();

      await page.locator(".studio-options > summary").click();
      await page.locator(".mode-cards button").nth(2).click();
      await expect(disclosure).toHaveAttribute("open", "");
      await summary.focus();
      await page.keyboard.press("Enter");
      await expect(disclosure).not.toHaveAttribute("open", "");
      await summary.focus();
      await page.keyboard.press("Enter");
      await expect(panel).toBeVisible();

      const recorder = page.locator("#studio-recording");
      await recorder
        .getByRole("button", {
          name: language === "en" ? /^Record$/ : /شروع ضبط/,
        })
        .click();
      await page.waitForTimeout(1000);
      await recorder
        .getByRole("button", {
          name: language === "en" ? /Stop$/ : /توقف ضبط/,
        })
        .click();
      const audio = panel.locator("audio").first();
      await expect(audio).toBeVisible();
      const audioSrc = await audio.getAttribute("src");
      assert.ok(audioSrc?.startsWith("blob:"));
      const transcript = recorder.locator("textarea");
      const target = panel.getByLabel(
        language === "en"
          ? "Target sentence (optional)"
          : "Zielsatz (optional)",
      );
      await transcript.fill("A learner's explicit draft");
      await target.fill("A learner's target");
      await audio.evaluate(async (element) => {
        element.loop = true;
        await element.play();
      });
      await expect
        .poll(() => audio.evaluate((element) => element.paused))
        .toBe(false);
      await summary.click();
      await expect(panel).toBeHidden();
      await expect
        .poll(() => audio.evaluate((element) => element.paused))
        .toBe(true);
      await expect(transcript).toHaveValue("A learner's explicit draft");
      await expect(target).toHaveValue("A learner's target");
      await summary.click();
      await expect(audio).toHaveAttribute("src", audioSrc);
      await expect(transcript).toHaveValue("A learner's explicit draft");
      await expect(target).toHaveValue("A learner's target");
      assert.deepEqual(errors, [], `${language}/${width}: page errors`);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${language}/${width}: horizontal overflow`,
      );
      console.log(
        `${language}/${width}: disclosure, keyboard, text and recording preserved`,
      );
      await context.close();
    }
  }
} finally {
  await browser.close();
}
