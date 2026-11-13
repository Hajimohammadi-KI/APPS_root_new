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
const base = process.argv[2] ?? "http://127.0.0.1:3202";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const origin = new URL(base).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem(
      "grammar-automaticity:v27",
      JSON.stringify({ version: 27, settings: { englishVariant: "en-GB" } }),
    );
    window.__spokenLocales = [];
    window.__recognitionLocales = [];
    class MockUtterance {
      constructor(text) {
        this.text = text;
        this.rate = 1;
        this.lang = "";
      }
    }
    class MockRecognition {
      lang = "";
      start() {
        window.__recognitionLocales.push(this.lang);
      }
      stop() {}
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: MockUtterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {},
        speak: (utterance) => window.__spokenLocales.push(utterance.lang),
      },
    });
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      value: MockRecognition,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      configurable: true,
      value: MockRecognition,
    });
  });
  await page.goto(`${base}/integrated-skills`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Play original listening" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__spokenLocales.at(-1)))
    .toBe("en-GB");
  await page
    .getByRole("checkbox", { name: /Optional browser speech-to-text/ })
    .check();
  await page.getByRole("button", { name: "Dictate instead of typing" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__recognitionLocales.at(-1)))
    .toBe("en-GB");
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("grammar-automaticity:v27")).settings
          .englishVariant,
    ),
    "en-GB",
  );
  console.log(
    "Selected English voice variant was preserved for playback and opt-in dictation.",
  );
  await context.close();
} finally {
  await browser.close();
}
