import { createRequire } from "node:module";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  for (const [index, base] of bases.entries()) {
    const de = index === 1;
    const context = await browser.newContext({
      serviceWorkers: "block",
      viewport: { width: 390, height: 900 },
    });
    const errors = [];
    try {
      await context.route("**/*", (route) => {
        const req = route.request();
        if (!["GET", "HEAD"].includes(req.method())) errors.push(req.method());
        return new URL(req.url()).origin === new URL(base).origin &&
          ["GET", "HEAD"].includes(req.method())
          ? route.continue()
          : route.abort();
      });
      // Supply two artificial tones separated by silence. Never open a real microphone.
      await context.addInitScript(() => {
        // Hold the web audio decoder until the test releases it. A fast machine
        // must exercise the same pending state as a slow mobile device.
        const decode = OfflineAudioContext.prototype.decodeAudioData;
        OfflineAudioContext.prototype.decodeAudioData = async function (bytes) {
          await new Promise((resolve, reject) => {
            window.finishTestDecode = (fail) =>
              fail ? reject(new Error("unsupported test codec")) : resolve();
          });
          return decode.call(this, bytes);
        };
        navigator.mediaDevices.getUserMedia = async () => {
          const context = new AudioContext();
          await context.resume();
          const target = context.createMediaStreamDestination();
          for (const start of [0.2, 1.5]) {
            const source = context.createOscillator();
            source.connect(target);
            source.start(context.currentTime + start);
            // Keep the second tone active until Stop so encoder time tracks the recording under load.
            if (start === 0.2) source.stop(context.currentTime + start + 0.38);
          }
          return target.stream;
        };
      });
      const page = await context.newPage();
      page.setDefaultTimeout(18000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(new URL("/coach", base).href, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await page.locator("[data-coach-form] [type=submit]").click();
      const coach = page.locator("[data-adaptive-coach]");
      const text = de
        ? "Dann können wir jetzt den Fehler finden."
        : "Then we can now find the error.";
      const write = async () => {
        await coach.locator("[data-response]").fill(text);
        await coach.locator("[data-send]").click();
        await coach.locator("[data-advance]").click();
      };
      await write();
      await write();
      for (const step of ["first", "retry"]) {
        await expect(coach.locator("[data-conversation]")).toHaveAttribute(
          "data-turn",
          step,
        );
        await coach.locator("[data-conversation-response]").fill(text);
        await coach.locator("[data-conversation-send]").click();
        await coach.locator("[data-next]").click();
      }
      await expect(coach.locator("[data-conversation]")).toHaveAttribute(
        "data-turn",
        "transfer",
      );
      await coach.locator("[data-voice-start]").click();
      await expect(coach.locator("[data-voice-stop]")).toBeVisible();
      await page.waitForTimeout(2250);
      await coach.locator("[data-voice-stop]").click();
      const finish = coach.locator("[data-voice-submit]");
      const inspect = coach.locator("[data-inspect-sound]");
      async function decode(fail) {
        await inspect.click();
        await page.waitForFunction(
          () => typeof window.finishTestDecode === "function",
        );
        await expect(finish).toBeDisabled({ timeout: 1000 });
        await expect(coach.locator("[data-transcript]")).not.toBeEditable();
        await expect(coach.locator("[data-voice-discard]")).toBeEnabled();
        await page.evaluate((failed) => {
          window.finishTestDecode(failed);
          delete window.finishTestDecode;
        }, fail);
        await expect(finish).toBeEnabled();
        await expect(coach.locator("[data-transcript]")).toBeEditable();
      }
      await decode(true);
      await expect(coach.locator("[data-sound-result]")).toContainText(
        "ممکن نشد",
      );
      await decode(false);
      await expect(coach.locator("[data-sound-result]")).toContainText(
        "اولین صدا",
      );
      await coach.locator("[data-voice-submit]").click();
      const note = () =>
        page.evaluate(() =>
          Object.keys(localStorage)
            .filter((k) => k.startsWith("coach-transfer:v1:"))
            .map((k) => JSON.parse(localStorage.getItem(k)))
            .find((m) => m.step === "transfer"),
        );
      await expect.poll(note).toBeTruthy();
      assert.equal((await note()).sound, undefined);
      const choice = coach.locator("[data-no-script]");
      await choice.check();
      const timing = (await note()).sound;
      assert.ok(timing.activeMs >= 500 && timing.activeMs < timing.decodedMs);
      assert.equal(timing.gaps, 1);
      assert.deepEqual(Object.keys(timing).sort(), [
        "activeMs",
        "decodedMs",
        "gaps",
        "onsetMs",
      ]);
      await choice.uncheck();
      assert.equal((await note()).sound, undefined);
      await choice.check();
      await coach.locator("[data-advance]").click();
      await write();
      const history = coach.locator("[data-transfer-trend]");
      await history.locator("summary").click();
      await expect(
        history.locator("[data-sound-trend] [data-sound-day]"),
      ).toHaveCount(1);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      );
      await history.locator("button").first().click();
      await history.locator("button").first().click();
      await expect(history.locator("[data-sound-trend]")).toHaveCount(0);
      assert.equal(await note(), undefined);
      assert.deepEqual(errors, []);
      console.log(
        de ? "de" : "en",
        "synthetic tone, quiet gap, opt-in and local erasure passed",
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
