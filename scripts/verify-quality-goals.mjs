// Run with Node and two fresh origins. No user profile, real device pairing or upload is used.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { webkit, chromium, devices, expect } = createRequire(
  resolve("Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const urls = process.argv.slice(2);
assert.equal(urls.length, 2);
for (const [browserType, profile] of [
  [webkit, devices["iPad Pro 11"]],
  [chromium, { viewport: { width: 375, height: 824 } }],
]) {
  const browser = await browserType.launch();
  try {
    await Promise.all(
      urls.map(async (base, index) => {
        const lang = index ? "de" : "en";
        const ctx = await browser.newContext({
          ...profile,
          serviceWorkers: "block",
        });
        const failures = [];
        try {
          await ctx.route("**/*", (route) => {
            const req = route.request();
            if (!["GET", "HEAD"].includes(req.method()))
              failures.push(req.method());
            return new URL(req.url()).origin === new URL(base).origin &&
              ["GET", "HEAD"].includes(req.method())
              ? route.continue()
              : route.abort();
          });
          const p = await ctx.newPage();
          p.on("pageerror", (err) => failures.push(err.message));
          p.setDefaultTimeout(18000);
          const navigate = async (path) => {
            const r = await p.goto(new URL(path, base).href, {
              waitUntil: "networkidle",
              timeout: 60000,
            });
            assert.equal(r.status(), 200);
          };
          const fit = async () =>
            assert.ok(
              await p.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              lang + " horizontal overflow " + p.url(),
            );
          await navigate("/improvements.html");
          await expect(p.locator("[data-goal='10']")).toHaveCount(10);
          await expect(p.locator("[data-score]")).toHaveCount(0);
          await navigate("/#install");
          await expect(p.locator(".lh-more:not([open])")).toHaveCount(1);
          const panel = p.locator("[data-device-check]");
          await panel.locator("summary").focus();
          await p.keyboard.press("Enter");
          await expect(
            panel.locator("[data-observation=launch]"),
          ).toBeVisible();
          const report = panel.locator("[data-device-report]");
          await expect(report).toBeDisabled();
          await panel
            .locator("[data-observation=launch]")
            .selectOption("problem");
          await panel.locator("[data-peer]").selectOption({ label: "Mac" });
          await panel
            .locator("[data-observation=send]")
            .selectOption("observed");
          await panel.locator("[data-peer]").selectOption({ label: "Windows" });
          await expect(panel.locator("[data-observation=send]")).toHaveValue(
            "not-tested",
          );
          await fit();
          const save = p.waitForEvent("download");
          await report.click();
          const result = JSON.parse(
            await readFile(await (await save).path(), "utf8"),
          );
          assert.deepEqual(
            Object.keys(result).sort(),
            [
              "version",
              "language",
              "exportedAt",
              "device",
              "standaloneNow",
              "peer",
              "source",
              "observations",
            ].sort(),
          );
          assert.equal(result.language, lang);
          assert.equal(result.source, "self-report");
          assert.equal(
            result.observations.filter((x) => x.result !== "not-tested").length,
            1,
          );
          assert.equal(result.observations[0].result, "problem");
          // Voluntary persistence has to survive a new visit without inventing a next-day result.
          const localKey = () =>
            p.evaluate(() =>
              Object.keys(localStorage).filter((k) =>
                k.startsWith("device-check:v1:"),
              ),
            );
          assert.deepEqual(await localKey(), []);
          await panel.locator("[data-save-observations]").click();
          await expect(
            panel.locator("[data-forget-observations]"),
          ).toBeVisible();
          assert.equal((await localKey()).length, 1);
          // Reopening the same hash can be a same-document navigation in Chromium.
          const reload = await p.reload({ waitUntil: "networkidle" });
          assert.equal(reload?.status(), 200);
          if (!(await p.locator("#install").evaluate((d) => d.open)))
            await p.locator("#install > summary").click();
          if (!(await panel.evaluate((d) => d.open)))
            await panel.locator("summary").click();
          await expect(panel.locator("[data-observation=launch]")).toHaveValue(
            "problem",
          );
          await expect(
            panel.locator("[data-observation=tomorrow]"),
          ).toHaveValue("not-tested");
          await expect(panel.locator("[data-peer]")).toHaveValue("Windows");
          await fit();
          await panel.locator("[data-forget-observations]").click();
          await expect(panel.locator("summary")).toBeFocused();
          await expect(report).toBeDisabled();
          assert.deepEqual(await localKey(), []);
          await navigate("/coach");
          await p.locator("[data-coach-form] [type=submit]").click();
          const saved = () =>
            p.evaluate(
              (key) => JSON.parse(localStorage.getItem(key)),
              "automaticity:v2:" + lang + ":daily-coach",
            );
          const prefs = (await saved()).prefs;
          await p.locator("[data-why-task] summary").click();
          await p.locator("[data-short]").click();
          await expect(
            p.locator("[data-coach-plan=regular10]").first(),
          ).toBeVisible();
          assert.deepEqual((await saved()).prefs, prefs);
          await p.locator("[data-short]").click();
          // Use real clock intervals; verify persisted seconds for all three screen types.
          await p.locator("[data-run-clock]").click();
          await p.waitForTimeout(2250);
          await p
            .locator("[data-response]")
            .fill(
              index
                ? "Dann wir können jetzt den Fehler finden."
                : "Then we the error can find now.",
            );
          await p.locator("[data-send]").click();
          await expect(p.locator("[data-verdict=error]")).toBeVisible();
          await p.waitForTimeout(2250);
          await p.locator("[data-analysis] summary").click();
          await p.waitForTimeout(2250);
          await p.locator("[data-pause-clock]").click();
          await p.locator("[data-effort] summary").click();
          await expect(p.locator("[data-effort] li")).toHaveCount(3);
          const today = Object.values((await saved()).days)[0];
          assert.ok(
            today.effort[0].every((n) => n > 0),
            JSON.stringify(today),
          );
          assert.ok(
            today.effort[0].reduce((x, y) => x + y, 0) <= today.elapsed[0],
          );
          await p.locator("[data-next]").click();
          const draft = index ? "Mein eigener Entwurf" : "My personal draft";
          await p.locator("[data-response]").fill(draft);
          await navigate("/");
          const primary = p.locator("[data-learning-path-primary]");
          await expect(primary).toHaveCount(1);
          await expect(primary).toHaveAttribute("data-resume-coach", "resume");
          await expect(primary).toHaveAttribute("href", "/coach");
          await fit();
          await primary.click();
          await expect(p.locator("[data-response]")).toHaveValue(draft);
          assert.deepEqual((await saved()).prefs, prefs);
          await fit();
          assert.deepEqual(failures, []);
          console.log(
            lang,
            browserType.name(),
            "device report, goal, clock categories, short day, resume passed",
          );
        } finally {
          await ctx.close();
        }
      }),
    );
  } finally {
    await browser.close();
  }
}
