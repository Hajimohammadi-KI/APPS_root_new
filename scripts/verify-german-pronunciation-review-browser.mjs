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
assert.ok(["copy", "download", "all"].includes(mode));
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
  await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
  await context.setOffline(true);
  const card = page.locator("#studio-recording");
  if (mode !== "download") {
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
  if (mode !== "copy") {
    await card.getByRole("button", { name: /Aufnehmen/ }).click();
    await expect(card.locator(".ready")).toHaveText("Aufnahme läuft");
    await page.waitForTimeout(5600);
    await card.getByRole("button", { name: /Stoppen/ }).click();
    await expect(card.getByLabel("Aufgezeichnete Antwort")).toBeVisible();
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
  console.log(
    `German pronunciation review ${mode} ${width}px: offline text attribution and original recording download passed`,
  );
} finally {
  await context.close();
  await browser.close();
}
