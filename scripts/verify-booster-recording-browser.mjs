// Use isolated browser profiles and Chrome's synthetic microphone on local builds.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const browser = await chromium.launch({
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const attempts = "automaticity-booster-attempts-v1";
const failures = [];
try {
  for (const [i, language] of ["en", "de"].entries()) {
    const base = new URL(
      process.argv[2 + i] ?? "http://127.0.0.1:" + (i ? 3210 : 3202),
    );
    assert.equal(base.hostname, "127.0.0.1");
    const route = new URL((i ? "/heute" : "/daily") + "?mode=booster", base)
      .href;
    for (const scenario of [
      "late grant",
      "interrupted save",
      "private playback",
      "save recording",
    ]) {
      const page = await browser.newPage({
        permissions: ["microphone"],
        serviceWorkers: "block",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(15000);
      try {
        await page.addInitScript(
          ({ scenario, attempts }) => {
            localStorage.setItem(
              "automaticity-feature-flags-v1",
              JSON.stringify({ booster_mode: true }),
            );
            const preference = (storeAudio) =>
              localStorage.setItem(
                "study-suite:learner-profile:v1",
                JSON.stringify({ privacy: { storeAudio } }),
              );
            preference(scenario === "save recording");
            window.acceptAudio = () => preference(true);
            if (scenario === "late grant") {
              const original = navigator.mediaDevices.getUserMedia.bind(
                navigator.mediaDevices,
              );
              navigator.mediaDevices.getUserMedia = async (constraints) => {
                const stream = await original(constraints);
                window.micStopped = () =>
                  stream.getTracks().every((t) => t.readyState === "ended");
                return new Promise((resolve) => {
                  window.finishPermission = () => resolve(stream);
                });
              };
            }
            if (scenario === "interrupted save") {
              const write = Storage.prototype.setItem;
              Storage.prototype.setItem = function (key, value) {
                if (key !== attempts) write.call(this, key, value);
              };
              window.restoreWrites = () => {
                Storage.prototype.setItem = write;
              };
            }
          },
          { scenario, attempts },
        );
        await page.goto(route);
        const root = page.locator("#forced-output-booster");
        const record = root.locator(".record-button");
        const typing = root.locator('[data-mode="typing"]');
        const submit = root.locator('[data-action="submit"]');
        const response = root.locator("textarea");
        await expect(root).toBeVisible({ timeout: 15000 });
        if (scenario === "late grant") {
          await record.click();
          await page.waitForFunction(() => !!window.finishPermission);
          await typing.click();
          await page.evaluate(() => window.finishPermission());
          await expect
            .poll(() => page.evaluate(() => window.micStopped()))
            .toBe(true);
          await expect(record).toHaveAttribute("data-recording", "false");
          await expect(typing).toHaveAttribute("aria-pressed", "true");
        } else {
          const text = i
            ? "Wir sind heute hier. Ich bin zu Hause."
            : "We are here today. I am at home.";
          if (scenario === "interrupted save") {
            await typing.click();
            await response.fill(text);
            await page.waitForTimeout(1100);
            await submit.click();
            await expect(root.locator("p.status")).toContainText(
              i ? "nicht lokal gespeichert" : "could not be saved",
            );
            await expect(root).not.toContainText(
              i ? "wurde lokal gespeichert" : "evidence saved locally",
            );
            await expect(response).toHaveValue(text);
            await expect(submit).toBeEnabled();
            await page.evaluate(() => window.restoreWrites());
          } else {
            await record.click();
            await expect(record).toHaveAttribute("data-recording", "true");
            await response.fill(text);
            await page.waitForTimeout(1400);
            await record.click();
            await expect(root.locator("audio")).toBeVisible();
            // Enabling storage after a private recording must not save that clip.
            if (scenario === "private playback")
              await page.evaluate(() => window.acceptAudio());
          }
          await submit.click();
          await expect(root.locator("p.status")).toContainText(
            i ? "wurde lokal gespeichert" : "evidence saved locally",
          );
          const rows = await page.evaluate(
            (key) => JSON.parse(localStorage.getItem(key) ?? "[]"),
            attempts,
          );
          assert.equal(rows.length, 1);
          assert.equal(rows[0].masteryEligible, false);
          assert.equal(
            rows[0].speakingEvidence,
            scenario !== "interrupted save",
          );
          const persisted = await page.evaluate(async () => {
            const name = "automaticity-booster-audio-v1";
            if (!(await indexedDB.databases()).some((db) => db.name === name))
              return 0;
            return new Promise((resolve, reject) => {
              const open = indexedDB.open(name);
              open.onerror = () => reject(open.error);
              open.onsuccess = () => {
                const db = open.result;
                const count = db
                  .transaction("recordings")
                  .objectStore("recordings")
                  .count();
                count.onsuccess = () => resolve(count.result);
                count.onerror = () => reject(count.error);
                db.close();
              };
            });
          });
          assert.equal(persisted, scenario === "save recording" ? 1 : 0);
        }
        assert.deepEqual(errors, []);
        console.log("PASS", language, scenario);
      } catch (e) {
        failures.push([language, scenario, e.message.slice(0, 320), ...errors]);
        console.log("Failed", language, scenario, e.message.slice(0, 125));
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
