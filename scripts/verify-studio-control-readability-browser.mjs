import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium } = require("@playwright/test");
const targets = [
  { language: "en", base: process.argv[2] ?? "http://127.0.0.1:3202" },
  { language: "de", base: process.argv[3] ?? "http://127.0.0.1:3210" },
];
const saveScreenshots = process.argv.includes("--screenshots");
const failures = [];
const browser = await chromium.launch({ channel: "msedge", headless: true });

try {
  for (const { language, base } of targets) {
    for (const width of [320, 390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      try {
        // Only the selected app is reachable; no external service is needed.
        await context.route("**/*", (route) => {
          const url = new URL(route.request().url());
          return url.origin === new URL(base).origin
            ? route.continue()
            : route.abort();
        });
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
        const controls = page.locator(".record-controls button");
        assert.equal(
          await controls.count(),
          5,
          "expected five recording controls",
        );
        const metrics = await controls.evaluateAll((buttons) =>
          buttons.map((button) => {
            const rect = button.getBoundingClientRect();
            return {
              label: button.textContent?.trim(),
              font: Number.parseFloat(getComputedStyle(button).fontSize),
              height: rect.height,
              left: rect.left,
              right: rect.right,
            };
          }),
        );
        for (const control of metrics) {
          assert.ok(
            control.font >= 14,
            `${control.label}: font ${control.font}px`,
          );
          assert.ok(
            control.height >= 43.9,
            `${control.label}: height ${control.height}px`,
          );
          assert.ok(
            control.left >= 0 && control.right <= width + 1,
            `${control.label}: outside the ${width}px viewport`,
          );
        }
        const status = page.locator(".record-main .ready");
        assert.equal(
          await status.count(),
          1,
          "recording status must be visible",
        );
        assert.ok(await status.isVisible(), "recording status must be visible");
        const statusFont = Number.parseFloat(
          await status.evaluate((node) => getComputedStyle(node).fontSize),
        );
        assert.ok(statusFont >= 14, `recording status: font ${statusFont}px`);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          true,
          "studio must not overflow horizontally",
        );
        assert.deepEqual(errors, [], "unexpected page errors");
        if (saveScreenshots && width === 390) {
          const output = resolve("artifacts/pronunciation-research");
          await mkdir(output, { recursive: true });
          await page.locator("#studio-recording").scrollIntoViewIfNeeded();
          await page.screenshot({
            path: resolve(output, `studio-${language}-controls.png`),
          });
        }
        console.log(
          `${language} ${width}: ${metrics.length} controls readable and within viewport`,
        );
      } catch (error) {
        failures.push(`${language} ${width}: ${error.message}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

assert.deepEqual(failures, [], failures.join("\n"));
