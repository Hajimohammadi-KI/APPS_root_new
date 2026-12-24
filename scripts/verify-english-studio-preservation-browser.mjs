import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const base = (process.argv[2] ?? "http://127.0.0.1:3202").replace(/\/$/, "");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
await page.addInitScript(() => {
  let requests = 0;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () => {
        requests++;
        if (requests !== 2)
          return Promise.resolve({ getTracks: () => [{ stop() {} }] });
        return new Promise(() => {});
      },
    },
  });
  window.MediaRecorder = class {
    state = "inactive";
    mimeType = "audio/webm";
    start() {
      if (window.__failRecorderStart)
        throw new Error("Simulated recorder failure");
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({
        data: new Blob(["synthetic audio"], { type: this.mimeType }),
      });
      this.onstop?.();
    }
  };
});

try {
  await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
  await context.setOffline(true);
  const card = page.locator("#studio-recording");
  await card.locator("textarea").fill("A preserved learner draft");
  const record = card.getByRole("button", { name: /^Record$/ });
  await record.click();
  await expect(card.locator(".ready")).toHaveText("Listening");
  await card.getByRole("button", { name: /Stop/ }).click();
  await expect(card.locator("audio")).toBeVisible();
  await record.click();
  await expect(card.locator("audio")).toBeVisible();
  await card.locator("[data-cancel-microphone-request]").click();
  await expect(card.locator("audio")).toBeVisible();
  await expect(card.locator("textarea")).toHaveValue(
    "A preserved learner draft",
  );
  await page.evaluate(() => {
    window.__failRecorderStart = true;
  });
  await record.click();
  await expect(card.locator(".mic-error")).toContainText(
    "could not be started",
  );
  await expect(card.locator("audio")).toBeVisible();
  await expect(card.locator("textarea")).toHaveValue(
    "A preserved learner draft",
  );
  console.log(
    "English Studio: cancelling a microphone request preserves the prior recording and draft",
  );
} finally {
  await context.close();
  await browser.close();
}
