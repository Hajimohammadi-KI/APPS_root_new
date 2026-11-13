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
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
await page.addInitScript(() => {
  window.__micRequests = 0;
  window.__trackStops = 0;
  window.__grantMicrophone = null;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () => {
        window.__micRequests++;
        return new Promise((resolve) => {
          window.__grantMicrophone = () => {
            let stopped = false;
            const track = {
              stop: () => {
                if (!stopped) {
                  stopped = true;
                  window.__trackStops++;
                }
              },
            };
            resolve({ getTracks: () => [track] });
          };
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
  await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
  await context.setOffline(true);
  const card = page.locator("#studio-recording");
  const record = card.getByRole("button", { name: /Aufnehmen|شروع ضبط/ });
  await record.click();
  await expect.poll(() => page.evaluate(() => window.__micRequests)).toBe(1);
  await expect(record).toBeDisabled();
  await card.locator("[data-cancel-microphone-request]").click();
  await expect(record).toBeEnabled();
  await page.evaluate(() => window.__grantMicrophone());
  await expect.poll(() => page.evaluate(() => window.__trackStops)).toBe(1);
  await expect(card.locator(".ready")).not.toHaveText(
    /Aufnahme läuft|ضبط در حال انجام است/,
  );

  await record.click();
  await expect.poll(() => page.evaluate(() => window.__micRequests)).toBe(2);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(record).toBeEnabled();
  await page.evaluate(() => window.__grantMicrophone());
  await expect.poll(() => page.evaluate(() => window.__trackStops)).toBe(2);
  await record.click();
  await expect.poll(() => page.evaluate(() => window.__micRequests)).toBe(3);
  await page.evaluate(() => window.__grantMicrophone());
  await expect(card.locator(".ready")).toHaveText(
    /Aufnahme läuft|ضبط در حال انجام است/,
  );
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect.poll(() => page.evaluate(() => window.__trackStops)).toBe(3);
  await expect(card.locator(".ready")).not.toHaveText(
    /Aufnahme läuft|ضبط در حال انجام است/,
  );
  console.log(
    "German Studio: pending microphone requests cancel and release late grants",
  );
} finally {
  await context.close();
  await browser.close();
}
