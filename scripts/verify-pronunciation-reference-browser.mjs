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
const [base, language, widthArgument = "390"] = process.argv.slice(2);
assert.ok(base && ["en", "de"].includes(language));
const width = Number(widthArgument);
assert.ok([390, 1280].includes(width));
const target = language === "en" ? "They heard a funny noise" : "Das ist gut";
const locale = language === "en" ? "en-US" : "de-DE";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({
  serviceWorkers: "block",
  viewport: { width, height: 900 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.addInitScript(() => {
  window.__referenceCalls = [];
  window.__referenceVoiceListeners = new Set();
  window.__referenceVoices = [
    { lang: "en-US", localService: true, name: "local American" },
    { lang: "en-GB", localService: true, name: "local British" },
    { lang: "de-DE", localService: true, name: "local German" },
    { lang: "en-US", localService: false, name: "remote American" },
  ];
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
      this.lang = "";
      this.voice = null;
      this.onerror = null;
    }
  };
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      getVoices: () => window.__referenceVoices,
      addEventListener: (type, listener) => {
        if (type === "voiceschanged")
          window.__referenceVoiceListeners.add(listener);
      },
      removeEventListener: (type, listener) => {
        if (type === "voiceschanged")
          window.__referenceVoiceListeners.delete(listener);
      },
      cancel: () => {},
      speak: (utterance) => {
        window.__lastReferenceUtterance = utterance;
        window.__referenceCalls.push({
          text: utterance.text,
          lang: utterance.lang,
          voice: utterance.voice,
        });
      },
    },
  });
});
try {
  await page.goto(`${base.replace(/\/$/u, "")}/studio`, {
    waitUntil: "networkidle",
  });
  await context.setOffline(true);
  const panel = page.getByRole("region", {
    name: language === "en" ? "Read aloud practice" : "Laut lesen",
  });
  const input = panel.getByLabel(
    language === "en" ? "Target sentence (optional)" : "Zielsatz (optional)",
  );
  await input.fill(target);
  await panel
    .getByRole("button", {
      name: language === "en" ? /Hear target/ : /Zielsatz hören/,
    })
    .click();
  await expect
    .poll(() => page.evaluate(() => window.__referenceCalls.length))
    .toBe(1);
  const call = await page.evaluate(() => window.__referenceCalls[0]);
  assert.equal(call.text, target);
  assert.equal(call.lang, locale);
  assert.equal(call.voice.localService, true);
  assert.equal(call.voice.lang, locale);
  await input.fill(language === "en" ? "think" : "ich");
  await panel
    .getByRole("button", {
      name:
        language === "en" ? "Listen (device voice)" : "Anhören (Gerätestimme)",
    })
    .click();
  assert.equal(await page.evaluate(() => window.__referenceCalls.length), 2);
  assert.equal(
    await page.evaluate(() => window.__referenceCalls[1].text),
    language === "en" ? "think, sink" : "ich, ach",
  );
  await page.evaluate(() => {
    window.__lastReferenceUtterance.onerror({ error: "synthesis-failed" });
  });
  await expect(
    panel.getByText(
      language === "en"
        ? /matching on-device voice is unavailable/u
        : /passende Gerätestimme ist nicht verfügbar/u,
    ),
  ).toBeVisible();
  await page.evaluate((voiceLocale) => {
    window.__referenceVoices = [
      { lang: voiceLocale, localService: false, name: "remote only" },
    ];
  }, locale);
  await panel
    .getByRole("button", {
      name: language === "en" ? /Hear target/u : /Zielsatz hören/u,
    })
    .click();
  assert.equal(await page.evaluate(() => window.__referenceCalls.length), 2);
  await expect(
    panel.getByText(
      language === "en"
        ? /matching on-device voice is unavailable/u
        : /passende Gerätestimme ist nicht verfügbar/u,
    ),
  ).toBeVisible();
  await page.evaluate(() => {
    window.__referenceVoices = [];
  });
  await input.fill("old reference");
  await panel
    .getByRole("button", {
      name: language === "en" ? /Hear target/u : /Zielsatz hören/u,
    })
    .click();
  await input.fill("new reference");
  await panel
    .getByRole("button", {
      name: language === "en" ? /Hear target/u : /Zielsatz hören/u,
    })
    .click();
  await page.evaluate((voiceLocale) => {
    window.__referenceVoices = [
      { lang: voiceLocale, localService: true, name: "late local voice" },
    ];
    for (const listener of window.__referenceVoiceListeners) listener();
  }, locale);
  await expect
    .poll(() => page.evaluate(() => window.__referenceCalls.length))
    .toBe(3);
  assert.equal(
    await page.evaluate(() => window.__referenceCalls[2].text),
    "new reference",
  );
  assert.equal(
    await page.evaluate(() => window.__referenceVoiceListeners.size),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    `${language} ${width}px: target uses a local voice while offline`,
  );
} finally {
  await context.close();
  await browser.close();
}
