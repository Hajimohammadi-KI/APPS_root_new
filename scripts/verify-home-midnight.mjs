// Real Home UI, fake Berlin clock, synthetic coach profile and no focus/reload.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
for (const base of bases) assert.equal(new URL(base).hostname, "127.0.0.1");
let passed = 0;
for (const [name, type, options] of [
  ["chromium", chromium, { channel: "msedge" }],
  ["webkit", webkit, {}],
]) {
  const browser = await type.launch(options);
  try {
    for (const [index, language] of ["en", "de"].entries())
      for (const completed of [true, false]) {
        const base = bases[index],
          context = await browser.newContext({
            timezoneId: "Europe/Berlin",
            viewport: { width: 390, height: 900 },
            serviceWorkers: "block",
          });
        try {
          await context.route("**/*", (route) =>
            new URL(route.request().url()).origin === base &&
            ["GET", "HEAD"].includes(route.request().method())
              ? route.continue()
              : route.abort(),
          );
          const key = `automaticity:v2:${language}:daily-coach`;
          const initial = {
            version: 1,
            language,
            started: "2026-12-29",
            prefs: {
              goal: "Synthetic midnight QA",
              deadline: "2027-01-19",
              time: "16:00",
              available: 250,
              minutes: 45,
              starter: true,
            },
            days: {
              "2026-12-29": {
                plan: "start1",
                done: completed ? [0, 1, 2] : [0],
              },
            },
            cards: [],
            snapshots: [],
          };
          const bytes = JSON.stringify(initial);
          await context.addInitScript(
            ({ key, bytes }) => localStorage.setItem(key, bytes),
            { key, bytes },
          );
          const page = await context.newPage();
          await page.clock.install({ time: new Date("2026-12-29T22:59:20Z") });
          await page.goto(base);
          const main = page.locator(".lh-primary");
          // Both profiles initially render the generic /practice link. Wait
          // for the local plan and curriculum before moving the test clock.
          await expect(main).toHaveAttribute(
            "href",
            completed ? /practice\?task=/ : "/coach",
            { timeout: 20000 },
          );
          if (!completed) {
            await expect(main).toHaveAttribute("data-resume-coach", "resume");
          }
          // The dashboard refresh runs at least once after midnight. Do not send
          // a focus/storage/page event that could accidentally mask the defect.
          await page.clock.fastForward(120000);
          await expect(main).toHaveAttribute("href", "/coach", {
            timeout: 10000,
          });
          await expect(main).toHaveAttribute("data-resume-coach", "start");
          assert.equal(
            await page.evaluate(() => new Date().toLocaleDateString("sv-SE")),
            "2026-12-30",
          );
          assert.equal(
            await page.evaluate((k) => localStorage.getItem(k), key),
            bytes,
          );
          console.log(
            "PASS",
            name,
            language,
            completed ? "completed previous day" : "unfinished previous day",
            "Coach new-day action and exact prior history",
          );
          passed++;
        } finally {
          await context.close();
        }
      }
  } finally {
    await browser.close();
  }
}
assert.equal(passed, 8);
console.log(`PASS ${passed}/8 midnight cases`);
