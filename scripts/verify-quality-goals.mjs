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
          // A device change can reset the transfer rows. Observe the actual
          // enabled state, then await the click and its own download together.
          // A blocked click must fail this test without an orphaned timeout.
          const receiveReport = async () => {
            await expect(report).toBeEnabled();
            const [file] = await Promise.all([
              p.waitForEvent("download"),
              report.click(),
            ]);
            assert.equal(
              file.suggestedFilename(),
              "device-check-" + lang + ".json",
            );
            assert.equal(await file.failure(), null);
            return JSON.parse(await readFile(await file.path(), "utf8"));
          };
          // A first visit cannot count as a next-day visit. Separate
          // accessibility checks must start blank even after keyboard use.
          await expect(
            panel.locator("[data-observation=tomorrow]"),
          ).toBeDisabled();
          for (const id of ["keyboard", "reader", "zoom", "offlineLaunch"])
            await expect(
              panel.locator("[data-observation=" + id + "]"),
            ).toHaveValue("not-tested");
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
          // The unrelated launch observation must survive both peer changes.
          await expect(panel.locator("[data-observation=launch]")).toHaveValue(
            "problem",
          );
          const result = await receiveReport();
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
              // Only a coarse time category, never the first visit timestamp.
              "returnTiming",
              "observations",
            ].sort(),
          );
          assert.equal(result.language, lang);
          assert.equal(result.version, 2);
          assert.equal(result.returnTiming, "not-tested");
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
          // Wait for two observed timer changes on each screen. Fixed sleeps
          // can expire while a loaded WebKit tab is still opening a disclosure.
          const sampleVisibleTime = async () => {
            const timer = p.locator(".session-clock [role=timer]");
            await expect(timer).toBeVisible();
            for (let second = 0; second < 2; second++) {
              const prior = await timer.innerText();
              await expect(timer).not.toHaveText(prior, { timeout: 7500 });
            }
          };
          await p.locator("[data-run-clock]").click();
          await sampleVisibleTime();
          await p
            .locator("[data-response]")
            .fill(
              index
                ? "Dann wir können jetzt den Fehler finden."
                : "Then we the error can find now.",
            );
          await p.locator("[data-send]").click();
          await expect(p.locator("[data-verdict=error]")).toBeVisible();
          await sampleVisibleTime();
          // Use the keyboard to open the real details element, and assert
          // the rule is visible before assigning its timer interval.
          await p.locator("[data-analysis] summary").focus();
          await p.keyboard.press("Enter");
          await expect(p.locator("[data-analysis]")).toHaveJSProperty(
            "open",
            true,
          );
          await expect(p.locator("[data-analysis] .ac-stack")).toBeVisible();
          await sampleVisibleTime();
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
          // Simulate the dates only in this throwaway context, after the
          // real timer checks. A date change only enables an explicit choice.
          const openReport = async () => {
            // After a reload Chromium treats the same hash as an in-page
            // jump. Only require a response on a real document navigation.
            if (p.url() !== new URL("/#install", base).href)
              await navigate("/#install");
            if (!(await p.locator("#install").evaluate((d) => d.open)))
              await p.locator("#install > summary").click();
            if (!(await panel.evaluate((d) => d.open)))
              await panel.locator("summary").click();
          };
          await p.clock.setFixedTime(new Date(2026, 11, 26, 10));
          await openReport();
          const tomorrow = panel.locator("[data-observation=tomorrow]");
          await panel
            .locator("[data-observation=start]")
            .selectOption("observed");
          await panel
            .locator("[data-observation=reader]")
            .selectOption("problem");
          await panel.locator("[data-save-observations]").click();
          await expect(tomorrow).toBeDisabled();
          await expect(panel.locator("[data-return-help]")).toBeVisible();
          await fit();
          await p.clock.setFixedTime(new Date(2026, 11, 27, 9));
          const nextVisit = await p.reload({ waitUntil: "networkidle" });
          assert.equal(nextVisit?.status(), 200);
          await openReport();
          await expect(tomorrow).toBeEnabled();
          await expect(tomorrow).toHaveValue("not-tested");
          await expect(panel.locator("[data-observation=reader]")).toHaveValue(
            "problem",
          );
          await expect(
            panel.locator("[data-observation=keyboard]"),
          ).toHaveValue("not-tested");
          await tomorrow.selectOption("observed");
          // No reported return before the learner actually chose this value.
          await expect(tomorrow).toHaveValue("observed");
          const nextDay = await receiveReport();
          assert.equal(nextDay.returnTiming, "next-day");
          assert.equal(
            nextDay.observations.find((r) => r.id === "reader").result,
            "problem",
          );
          assert.equal(
            nextDay.observations.find((r) => r.id === "tomorrow").result,
            "observed",
          );
          assert.equal(JSON.stringify(nextDay).includes(draft), false);
          await panel.locator("[data-forget-observations]").click();
          assert.deepEqual(await localKey(), []);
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
