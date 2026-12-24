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
const base = (
  process.argv[2] ?? "https://english-grammar-automaticity-pwa.vercel.app"
).replace(/\/$/, "");
const wav = resolve(process.argv[3] ?? "");
const credentialsPath =
  process.env.LANGUAGE_STAFF_CREDENTIALS ??
  resolve(
    import.meta.dirname,
    "../artifacts/private/language-staff-access.json",
  );
const credentials = JSON.parse(await readFile(credentialsPath, "utf8"));
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${wav}`,
  ],
});
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      permissions: ["microphone"],
    });
    try {
      const login = await context.request.post(`${base}/api/staff-session`, {
        headers: { origin: base },
        data: { role: "developer", password: credentials.developerPassword },
      });
      assert.ok(login.ok(), `staff session returned ${login.status()}`);
      const page = await context.newPage();
      const requests = [],
        errors = [];
      page.on("request", (request) =>
        requests.push({
          url: request.url(),
          method: request.method(),
          bytes: request.postDataBuffer()?.length ?? 0,
        }),
      );
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript(() => {
        window.__recordedBlobs = new Map();
        const createUrl = URL.createObjectURL.bind(URL);
        URL.createObjectURL = (blob) => {
          const url = createUrl(blob);
          window.__recordedBlobs.set(url, blob);
          return url;
        };
        window.__speechRecognitionCalls = 0;
        window.SpeechRecognition = window.webkitSpeechRecognition = class {
          constructor() {
            window.__speechRecognitionCalls++;
            throw new Error("Cloud recognition must not start");
          }
        };
        window.__phonemeResult = null;
        window.__phonemeError = null;
        window.__phonemeMessageKeys = [];
        const NativeWorker = window.Worker;
        window.Worker = class extends NativeWorker {
          constructor(...args) {
            super(...args);
            const phonemeWorker = String(args[0]).includes(
              "local-pronunciation-worker.js",
            );
            this.addEventListener("message", (event) => {
              if (
                event.data?.type === "result" &&
                event.data?.result?.source === "local_phoneme_model"
              )
                window.__phonemeResult = event.data.result;
              if (phonemeWorker && event.data?.type === "error")
                window.__phonemeError = event.data.error;
            });
          }
          postMessage(message, ...args) {
            if (message?.type === "analyse" || message?.type === "load")
              window.__phonemeMessageKeys.push(Object.keys(message).sort());
            return super.postMessage(message, ...args);
          }
        };
      });
      await page.goto(`${base}/staff/studio`, { waitUntil: "networkidle" });
      const panel = page.getByRole("region", {
        name: "Pronunciation from recording",
      });
      await expect(panel).toBeVisible();
      const transcript = page.getByRole("textbox", {
        name: "Your transcript",
        exact: true,
      });
      await transcript.fill("My manual transcript remains unchanged.");
      await page.getByRole("button", { name: "Record", exact: true }).click();
      await page.waitForTimeout(3200);
      await page
        .locator(".record-controls button", { hasText: /Stop/ })
        .click();
      await expect(
        panel.getByRole("link", { name: "Download original recording" }),
      ).toBeVisible();
      await page.locator(".speech-practice-disclosure > summary").click();
      await expect(
        page.getByRole("region", { name: "Read aloud practice" }),
      ).toContainText("Waveform description");
      const audioUrl = await panel
        .getByRole("link", { name: "Download original recording" })
        .getAttribute("href");
      const channels = await page.evaluate(async (url) => {
        const audio = new AudioContext();
        try {
          const decoded = await audio.decodeAudioData(
            await window.__recordedBlobs.get(url).arrayBuffer(),
          );
          const first = decoded.getChannelData(0);
          const second =
            decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : first;
          let aa = 0,
            bb = 0,
            diff = 0,
            cross = 0;
          for (let i = 0; i < first.length; i++) {
            aa += first[i] * first[i];
            bb += second[i] * second[i];
            diff += (first[i] - second[i]) ** 2;
            cross += first[i] * second[i];
          }
          return {
            channels: decoded.numberOfChannels,
            rate: decoded.sampleRate,
            samples: decoded.length,
            rms0: Math.sqrt(aa / first.length),
            rms1: Math.sqrt(bb / first.length),
            normalizedDifference: Math.sqrt(diff / Math.max(aa, bb, 1e-20)),
            correlation: cross / Math.sqrt(Math.max(aa * bb, 1e-20)),
          };
        } finally {
          await audio.close();
        }
      }, audioUrl);
      console.log(JSON.stringify({ width, channels }));
      if (process.argv[4] === "inspect") continue;
      const load = panel.getByRole("button", {
        name: "Load local speech model",
      });
      const analyse = panel.getByRole("button", {
        name: "Analyze sounds on this device",
      });
      await expect(load).toBeEnabled();
      await load.click();
      await expect(analyse).toBeEnabled({ timeout: 120000 });
      await context.setOffline(true);
      await analyse.click();
      await page.waitForFunction(
        () => window.__phonemeResult || window.__phonemeError,
        null,
        { timeout: 120000 },
      );
      const workerError = await page.evaluate(() => window.__phonemeError);
      assert.equal(
        workerError,
        null,
        `Local sound worker failed: ${workerError}`,
      );
      await expect(
        panel.getByRole("region", { name: "Acoustic observations" }),
      ).toBeVisible({ timeout: 120000 });
      const result = await page.evaluate(() => window.__phonemeResult);
      assert.equal(result.source, "local_phoneme_model");
      assert.equal(result.verified, false);
      assert.equal(result.pronunciationScore, null);
      assert.ok(result.phonemes.length > 0);
      await expect(transcript).toHaveValue(
        "My manual transcript remains unchanged.",
      );
      assert.equal(
        await page.evaluate(() => window.__speechRecognitionCalls),
        0,
      );
      for (const keys of await page.evaluate(
        () => window.__phonemeMessageKeys,
      )) {
        assert.ok(
          JSON.stringify(keys) === JSON.stringify(["requestId", "type"]) ||
            JSON.stringify(keys) ===
              JSON.stringify(["requestId", "sampleRate", "samples", "type"]),
        );
      }
      assert.equal(
        requests.filter((r) => r.method !== "GET" || r.bytes > 0).length,
        0,
        "No audio or transcript uploads",
      );
      assert.deepEqual(
        requests.filter((r) => {
          const url = new URL(r.url);
          return (
            url.protocol !== "edge:" && url.origin !== new URL(base).origin
          );
        }),
        [],
      );
      assert.deepEqual(errors, []);
      console.log(
        `English local sound observation ${width}px: public audio, offline analysis and no score passed`,
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
