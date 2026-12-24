import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const base = (process.argv[2] || "http://127.0.0.1:3210").replace(/\/$/, "");
const wav = process.argv[3] ? resolve(process.argv[3]) : "";
assert.ok(
  wav && existsSync(wav),
  "Supply a nonprivate German speech WAV as the second argument",
);
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--use-file-for-fake-audio-capture=" + wav,
  ],
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 900 },
    permissions: ["microphone"],
  });
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  context.on("request", (r) =>
    requests.push({
      url: r.url(),
      method: r.method(),
      body: r.postDataBuffer()?.length ?? 0,
    }),
  );
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.cloudRecognitionStarts = 0;
    class Forbidden {
      constructor() {
        window.cloudRecognitionStarts++;
        throw Error("Unexpected cloud recognition");
      }
    }
    window.SpeechRecognition = Forbidden;
    window.webkitSpeechRecognition = Forbidden;
  });
  await page.goto(base + "/studio", { waitUntil: "networkidle" });
  const worker = await context.request.get(
    base + "/local-transcription/worker.js",
  );
  assert.equal(worker.status(), 200);
  assert.match(
    worker.headers()["content-security-policy"] || "",
    /connect-src 'self'(?:;|$)/,
  );
  await expect
    .poll(
      () => page.evaluate(() => Boolean(navigator.serviceWorker?.controller)),
      { timeout: 15000 },
    )
    .toBe(true);
  const card = page.locator("#studio-recording"),
    box = card.locator("textarea");
  await expect(box).toHaveValue("");
  async function record() {
    await card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ }).click();
    await page.waitForTimeout(5500);
    await card.getByRole("button", { name: /Stoppen|توقف ضبط/ }).click();
    await expect(card.locator("audio")).toBeVisible();
  }
  async function transcribe() {
    await card.getByRole("button", { name: "رونویسی ضبط با مدل محلی" }).click();
    await expect
      .poll(() => box.inputValue(), {
        timeout: 120000,
        message: "Local German model should produce a transcript",
      })
      .toMatch(/Berlin|Deutsch/i);
    await expect(
      card.getByRole("button", { name: /Antwort auswerten|بررسی دستور متن/ }),
    ).toBeDisabled();
    await expect(
      card.getByRole("button", { name: "متن را بررسی و تأیید کردم" }),
    ).toBeVisible();
  }
  await record();
  await card.getByRole("button", { name: "رونویسی ضبط با مدل محلی" }).click();
  await card.getByRole("button", { name: "لغو رونویسی" }).click();
  await expect(
    card.getByText("رونویسی لغو شد؛ ضبط اصلی حفظ شد."),
  ).toBeVisible();
  await expect(card.locator("audio")).toBeVisible();
  await expect(box).toHaveValue("");
  await transcribe();
  const first = await box.inputValue();
  await box.fill("Mein überprüfter Entwurf bleibt erhalten.");
  await page.reload({ waitUntil: "networkidle" });
  await expect(box).toHaveValue("Mein überprüfter Entwurf bleibt erhalten.");
  await expect(
    card.getByRole("button", { name: /Antwort auswerten|بررسی دستور متن/ }),
  ).toBeDisabled();
  await card.getByRole("button", { name: "متن را بررسی و تأیید کردم" }).click();
  await expect(
    card.getByRole("button", { name: /Antwort auswerten|بررسی دستور متن/ }),
  ).toBeEnabled();
  await record();
  await expect(box).toHaveValue("Mein überprüfter Entwurf bleibt erhalten.");
  await expect(
    card.getByRole("button", { name: /Antwort auswerten|بررسی دستور متن/ }),
  ).toBeDisabled();
  await card.getByRole("button", { name: "متن را بررسی و تأیید کردم" }).click();
  await box.fill("");
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await record();
  await transcribe();
  const offline = await box.inputValue();
  await box.fill("Mein eigener Text bleibt unverändert.");
  await page.waitForTimeout(1200);
  await expect(box).toHaveValue("Mein eigener Text bleibt unverändert.");
  assert.equal(await page.evaluate(() => window.cloudRecognitionStarts), 0);
  assert.equal(
    requests.filter((r) => r.method !== "GET" || r.body > 0).length,
    0,
  );
  assert.deepEqual(
    requests.filter((r) => {
      const u = new URL(r.url);
      return u.protocol !== "edge:" && u.origin !== new URL(base).origin;
    }),
    [],
  );
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        first,
        offline,
        confirmedDraftRequired: true,
        manualTextPreserved: true,
        cloudRecognitionStarts: 0,
        uploads: 0,
        externalRequests: 0,
        passed: true,
      },
      null,
      2,
    ),
  );
  await context.close();
} finally {
  await browser.close();
}
