import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/Deutsch/Deutsch-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const base = (process.argv[2] ?? "http://127.0.0.1:3210").replace(/\/$/, "");
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function openStudio(width) {
  const context = await browser.newContext({
    serviceWorkers: "block",
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__speechStarts = 0;
    window.__speechStops = 0;
    window.__latestRecognizer = null;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
      },
    });
    window.MediaRecorder = class {
      state = "inactive";
      mimeType = "audio/webm";
      start() {
        this.state = "recording";
      }
      pause() {
        this.state = "paused";
      }
      resume() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.onstop?.();
      }
    };
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        window.__speechStarts++;
        window.__latestRecognizer = this;
      }
      stop() {
        window.__speechStops++;
      }
    };
  });
  await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
  await page.locator("#studio-recording").waitFor();
  await context.setOffline(true);
  return { context, page, card: page.locator("#studio-recording") };
}

try {
  for (const width of [390, 1280]) {
    {
      const { context, page, card } = await openStudio(width);
      try {
        await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
        await expect(card.locator(".ready")).toHaveText(
          /Aufnahme läuft|ضبط در حال انجام است/,
        );
        assert.equal(
          await page.evaluate(() => window.__speechStarts),
          0,
          "Recording without an explicit speech choice must not start browser recognition",
        );
        await expect(
          card.locator("[data-browser-speech-consent]"),
        ).not.toBeChecked();
        await expect(
          card.locator(".browser-speech-choice small"),
        ).toBeVisible();
        assert.equal(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth,
          ),
          true,
          `${width}px studio has no horizontal overflow`,
        );
        await card.locator("textarea").fill("A learner's own draft");
        await card.getByRole("button", { name: /Pause|مکث/ }).click();
        await card
          .getByRole("button", { name: /Fortsetzen|ادامهٔ ضبط/ })
          .click();
        assert.equal(
          await page.evaluate(() => window.__speechStarts),
          0,
          "Resuming without consent must not start browser recognition",
        );
        await expect(card.locator("textarea")).toHaveValue(
          "A learner's own draft",
        );
      } finally {
        await context.close();
      }
    }

    {
      const { context, page, card } = await openStudio(width);
      try {
        const consent = card.locator("[data-browser-speech-consent]");
        await expect(consent).not.toBeChecked();
        await consent.check();
        await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
        await expect
          .poll(() => page.evaluate(() => window.__speechStarts))
          .toBe(1);
        await card.getByRole("button", { name: /Pause|مکث/ }).click();
        await card
          .getByRole("button", { name: /Fortsetzen|ادامهٔ ضبط/ })
          .click();
        await expect
          .poll(() => page.evaluate(() => window.__speechStarts))
          .toBe(2);
        const stopsBeforeWithdrawal = await page.evaluate(
          () => window.__speechStops,
        );
        await consent.uncheck();
        await expect
          .poll(() => page.evaluate(() => window.__speechStops))
          .toBeGreaterThan(stopsBeforeWithdrawal);
        await page.evaluate(() => {
          window.__latestRecognizer.onresult?.({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: "late result" } }],
          });
        });
        await expect(card.locator("textarea")).toHaveValue("");
        await consent.check();
        await expect
          .poll(() => page.evaluate(() => window.__speechStarts))
          .toBe(3);
        await card.locator("textarea").fill("Explicit learner text");
        const startsBeforeResume = await page.evaluate(
          () => window.__speechStarts,
        );
        await card.getByRole("button", { name: /Pause|مکث/ }).click();
        await card
          .getByRole("button", { name: /Fortsetzen|ادامهٔ ضبط/ })
          .click();
        assert.equal(
          await page.evaluate(() => window.__speechStarts),
          startsBeforeResume,
          "Resuming must not restart recognition over manually edited text",
        );
        await expect(card.locator("textarea")).toHaveValue(
          "Explicit learner text",
        );
        await context.setOffline(false);
        await page.reload({ waitUntil: "networkidle" });
        await expect(card.locator("textarea")).toHaveValue(
          "Explicit learner text",
        );
        await expect(consent).not.toBeChecked();
      } finally {
        await context.close();
      }
    }
    console.log(
      `German Studio ${width}px: offline recording, opt-in, withdrawal, resume and manual text passed`,
    );
  }
} finally {
  await browser.close();
}
