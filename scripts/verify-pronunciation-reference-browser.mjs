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
const testPartialVoices = process.argv[5] !== "recording-only";
const testTargetEdits = process.argv[5] !== "recording-only";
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
  window.__referenceCancelCount = 0;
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
      cancel: () => window.__referenceCancelCount++,
      speak: (utterance) => {
        window.__lastReferenceUtterance = utterance;
        window.__referenceCalls.push({
          text: utterance.text,
          lang: utterance.lang,
          voice: utterance.voice,
          rate: utterance.rate,
        });
      },
    },
  });
  window.__referenceMicrophoneRequests = 0;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () => {
        window.__referenceMicrophoneRequests++;
        return new Promise((resolve) => {
          window.__grantReferenceMicrophone = () =>
            resolve({ getTracks: () => [{ stop: () => {} }] });
        });
      },
    },
  });
  window.MediaRecorder = class {
    state = "inactive";
    mimeType = "audio/webm";
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.onstop?.();
    }
  };
});
try {
  await page.goto(`${base.replace(/\/$/u, "")}/studio`, {
    waitUntil: "networkidle",
  });
  await page.locator(".speech-practice-disclosure > summary").click();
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
  const hearTarget = panel.getByRole("button", {
    name: language === "en" ? /Hear target/u : /Zielsatz hören/u,
  });
  if (testTargetEdits) {
    // Editing the target invalidates a pending request for the old wording.
    await page.evaluate(() => {
      window.__referenceVoices = [];
    });
    await input.fill("superseded target");
    await hearTarget.click();
    await input.fill("revised target");
    await page.evaluate((voiceLocale) => {
      window.__referenceVoices = [
        { lang: voiceLocale, localService: true, name: "late local voice" },
      ];
      for (const listener of window.__referenceVoiceListeners) listener();
    }, locale);
    assert.equal(await page.evaluate(() => window.__referenceCalls.length), 3);
  }
  if (testPartialVoices) {
    // A partially populated list may gain the requested local voice later.
    await page.evaluate((voiceLocale) => {
      window.__referenceVoices = [
        { lang: voiceLocale, localService: false, name: "remote only" },
        { lang: "fr-FR", localService: true, name: "other local voice" },
      ];
    }, locale);
    await input.fill("late local reference");
    await hearTarget.click();
    await page.evaluate((voiceLocale) => {
      window.__referenceVoices.push({
        lang: voiceLocale,
        localService: true,
        name: "late requested local voice",
      });
      for (const listener of window.__referenceVoiceListeners) listener();
    }, locale);
    await expect
      .poll(() => page.evaluate(() => window.__referenceCalls.length))
      .toBe(4);
    assert.equal(
      await page.evaluate(() => window.__referenceCalls[3].text),
      "late local reference",
    );
  }
  const previousCalls = testPartialVoices ? 4 : 3;
  const contrastWords = language === "en" ? ["think", "sink"] : ["ich", "ach"];
  await input.fill(contrastWords[0]);
  for (const word of contrastWords)
    await panel
      .getByRole("button", {
        name: new RegExp(
          `^(?:شنیدن آرام ${word} با صدای دستگاه|Hear ${word} slowly|${word} langsam)`,
          "u",
        ),
      })
      .click();
  const playedContrasts = await page.evaluate(
    (start) => window.__referenceCalls.slice(start),
    previousCalls,
  );
  assert.deepEqual(
    playedContrasts.map(({ text, rate }) => ({ text, rate })),
    contrastWords.map((word) => ({ text: word, rate: 0.75 })),
  );
  const expectedCalls = previousCalls + contrastWords.length;

  // Starting a microphone request must cancel pending playback, even if the
  // voice is announced while the learner is still granting permission.
  await page.evaluate(() => {
    window.__referenceVoices = [];
  });
  const recordingTarget = language === "en" ? "think" : "ich";
  await input.fill(recordingTarget);
  await hearTarget.click();
  const cancellationsBeforeRecording = await page.evaluate(
    () => window.__referenceCancelCount,
  );
  const card = page.locator("#studio-recording");
  await card
    .getByRole("button", {
      name: language === "en" ? "Record" : /^(?:Aufnehmen|شروع ضبط)$/,
      exact: true,
    })
    .click();
  await expect
    .poll(() => page.evaluate(() => window.__referenceMicrophoneRequests))
    .toBe(1);
  await expect
    .poll(() => page.evaluate(() => window.__referenceCancelCount))
    .toBeGreaterThan(cancellationsBeforeRecording);
  await page.evaluate((voiceLocale) => {
    window.__referenceVoices = [
      { lang: voiceLocale, localService: true, name: "late local voice" },
    ];
    for (const listener of window.__referenceVoiceListeners) listener();
  }, locale);
  assert.equal(
    await page.evaluate(() => window.__referenceCalls.length),
    expectedCalls,
  );
  await expect(hearTarget).toBeDisabled();
  const hearContrast = panel.getByRole("button", {
    name:
      language === "en" ? "Listen (device voice)" : "Anhören (Gerätestimme)",
  });
  await expect(hearContrast).toBeDisabled();
  for (const word of contrastWords)
    await expect(
      panel.getByRole("button", {
        name: new RegExp(
          `^(?:شنیدن آرام ${word} با صدای دستگاه|Hear ${word} slowly|${word} langsam)`,
          "u",
        ),
      }),
    ).toBeDisabled();
  await page.evaluate(() => window.__grantReferenceMicrophone());
  await expect(card.locator(".ready")).toHaveText(
    language === "en" ? "Listening" : /Aufnahme läuft|ضبط در حال انجام است/,
  );
  await expect(hearTarget).toBeDisabled();
  await card
    .getByRole("button", {
      name: language === "en" ? /Stop$/u : /(?:Stoppen|توقف ضبط)$/u,
    })
    .click();
  await expect(hearTarget).toBeEnabled();
  await expect(hearContrast).toBeEnabled();
  await hearTarget.click();
  await expect
    .poll(() => page.evaluate(() => window.__referenceCalls.length))
    .toBe(expectedCalls + 1);
  // Editing after playback has actually begun must stop the old reference.
  const cancellationsBeforeEdit = await page.evaluate(
    () => window.__referenceCancelCount,
  );
  await input.fill("changed after playback started");
  assert.equal(
    await page.evaluate(() => window.__referenceCancelCount),
    cancellationsBeforeEdit + 1,
  );
  await hearTarget.click();
  await page.evaluate(() => window.__lastReferenceUtterance.onend?.());
  const cancellationsAfterEnd = await page.evaluate(
    () => window.__referenceCancelCount,
  );
  await input.fill("changed after playback ended");
  assert.equal(
    await page.evaluate(() => window.__referenceCancelCount),
    cancellationsAfterEnd,
  );
  assert.deepEqual(errors, []);
  console.log(
    `${language} ${width}px: target uses a local voice while offline`,
  );
} finally {
  await context.close();
  await browser.close();
}
