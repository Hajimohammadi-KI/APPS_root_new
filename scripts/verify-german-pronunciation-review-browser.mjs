import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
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
const wav = resolve(process.argv[3] ?? "");
const mode = process.argv[4] ?? "all";
const width = Number(process.argv[5] ?? 390);
assert.ok(
  existsSync(wav),
  "Provide a public, consented 16-bit mono WAV sample",
);
assert.ok(["copy", "download", "all", "staff-waveform"].includes(mode));
assert.ok([390, 1280].includes(width));
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${wav}`,
  ],
});
const context = await browser.newContext({
  permissions: ["microphone"],
  serviceWorkers: "block",
  acceptDownloads: true,
  viewport: { width, height: 900 },
});
const page = await context.newPage();
await page.addInitScript(() => {
  window.__recordingConstraints = null;
  window.__recordingSettings = null;
  const getUserMedia = navigator.mediaDevices.getUserMedia.bind(
    navigator.mediaDevices,
  );
  navigator.mediaDevices.getUserMedia = (constraints) => {
    window.__recordingConstraints = constraints;
    return getUserMedia(constraints).then((stream) => {
      window.__recordingSettings = stream.getAudioTracks()[0]?.getSettings();
      return stream;
    });
  };
  window.__recordedBlobs = new Map();
  const createUrl = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (blob) => {
    const url = createUrl(blob);
    window.__recordedBlobs.set(url, blob);
    return url;
  };
});
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

try {
  if (mode === "staff-waveform") {
    const credentialsPath =
      process.env.LANGUAGE_STAFF_CREDENTIALS ??
      resolve(
        import.meta.dirname,
        "../artifacts/private/language-staff-access.json",
      );
    const credentials = JSON.parse(await readFile(credentialsPath, "utf8"));
    const login = await context.request.post(`${base}/api/staff-session`, {
      headers: { origin: base },
      data: { role: "developer", password: credentials.developerPassword },
    });
    assert.ok(login.ok(), `staff session returned ${login.status()}`);
  }
  await page.goto(
    `${base}/${mode === "staff-waveform" ? "staff/" : ""}studio`,
    { waitUntil: "networkidle" },
  );
  if (mode === "staff-waveform")
    await expect(page.locator("html")).toHaveAttribute(
      "data-staff-role",
      "developer",
    );
  await context.setOffline(true);
  await page.locator(".speech-practice-disclosure > summary").click();
  const card = page.locator("#studio-recording");
  if (mode === "staff-waveform") {
    const practice = page.getByRole("region", { name: "Laut lesen" });
    await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
    await expect(card.locator(".ready")).toHaveText(
      /Aufnahme läuft|ضبط در حال انجام است/,
    );
    await page.waitForTimeout(3200);
    await card.getByRole("button", { name: /Stoppen|توقف ضبط/ }).click();
    await expect(practice).toContainText("Beschreibung der Wellenform");
    await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
    await expect(card.locator(".ready")).toHaveText(
      /Aufnahme läuft|ضبط در حال انجام است/,
    );
    await expect(practice).not.toContainText("Beschreibung der Wellenform");
    await card.getByRole("button", { name: /Stoppen|توقف ضبط/ }).click();
  }
  if (mode !== "download" && mode !== "staff-waveform") {
    await card.locator("textarea").fill("Ein kurzes Beispiel");
    const practice = page.getByRole("region", { name: "Laut lesen" });
    await practice
      .getByLabel("Zielsatz (optional)")
      .fill("Ein kurzes Beispiel");
    await expect(practice).toContainText(
      "Der Transkripttext entspricht dem Zieltext",
    );
    await expect(practice).not.toContainText(
      "Die erkannten Wörter entsprechen",
    );
  }
  if (mode !== "copy" && mode !== "staff-waveform") {
    await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
    await expect(card.locator(".ready")).toHaveText(
      /Aufnahme läuft|ضبط در حال انجام است/,
    );
    const constraints = await page.evaluate(
      () => window.__recordingConstraints,
    );
    assert.equal(
      constraints.audio.echoCancellation,
      false,
      "capture should request no echo processing",
    );
    assert.equal(
      constraints.audio.noiseSuppression,
      false,
      "capture should request no noise processing",
    );
    assert.equal(
      constraints.audio.autoGainControl,
      false,
      "capture should request no automatic gain",
    );
    const settings = await page.evaluate(() => window.__recordingSettings);
    for (const property of [
      "echoCancellation",
      "noiseSuppression",
      "autoGainControl",
    ]) {
      if (typeof settings?.[property] === "boolean") {
        assert.equal(
          settings[property],
          false,
          `browser still applies ${property}`,
        );
      }
    }
    await page.waitForTimeout(5600);
    await card.getByRole("button", { name: /Stoppen|توقف ضبط/ }).click();
    await expect(
      card.getByLabel(/Aufgezeichnete Antwort|پخش پاسخ ضبط‌شده/),
    ).toBeVisible();
    const downloadLink = card.locator("a[data-recording-download]");
    await expect(downloadLink).toBeVisible();
    const audioUrl = await downloadLink.getAttribute("href");
    assert.ok(audioUrl?.startsWith("blob:"));
    const downloadPromise = page.waitForEvent("download");
    await downloadLink.click();
    const download = await downloadPromise;
    const downloadedBytes = await readFile(await download.path());
    const originalBytes = Buffer.from(
      await page.evaluate(
        async (url) =>
          Array.from(
            new Uint8Array(await window.__recordedBlobs.get(url).arrayBuffer()),
          ),
        audioUrl,
      ),
    );
    assert.ok(
      originalBytes.length > 1000,
      "Recording of the public voice must contain audio bytes",
    );
    const rms = await page.evaluate(async (url) => {
      const blob = window.__recordedBlobs.get(url);
      const audio = new AudioContext();
      try {
        const decoded = await audio.decodeAudioData(await blob.arrayBuffer());
        const data = decoded.getChannelData(0);
        let energy = 0;
        for (const sample of data) energy += sample * sample;
        return Math.sqrt(energy / data.length);
      } finally {
        await audio.close();
      }
    }, audioUrl);
    assert.ok(
      Number.isFinite(rms) && rms > 0.001,
      "The public recording contains audible signal",
    );
    assert.equal(
      createHash("sha256").update(downloadedBytes).digest("hex"),
      createHash("sha256").update(originalBytes).digest("hex"),
      "The download must preserve the original recorded bytes",
    );
    assert.match(download.suggestedFilename(), /\.(?:webm|ogg|m4a|wav|audio)$/);
  }
  assert.deepEqual(pageErrors, []);
  const verified = {
    "staff-waveform":
      "previous waveform cleared after starting a new recording",
    all: "offline text attribution and original recording download",
    copy: "offline text attribution",
    download: "original recording download",
  }[mode];
  console.log(
    `German pronunciation review ${mode} ${width}px: ${verified} passed`,
  );
} finally {
  await context.close();
  await browser.close();
}
