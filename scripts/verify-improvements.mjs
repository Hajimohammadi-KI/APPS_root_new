// Check anonymous links against the actual build, without modifying an existing learner profile.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { chromium, webkit, devices, expect } = createRequire(
  resolve("Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
const data = JSON.parse(
  readFileSync("docs/language-apps-roadmap.json", "utf8"),
);
// Cross-check the browser against the release that carried each change,
// even when its original local revision never shipped independently.
const releases = new Map(data.changes.map((c) => [c.ref, c]));
const proofs = data.changes.flatMap((c) =>
  (c.proofs ?? []).map((p) => ({
    proof: p,
    build: releases.get(p.verified?.release ?? c.ref),
  })),
);
const published = proofs.filter(
  ({ proof, build }) =>
    !proof.scope &&
    build?.state === "published" &&
    ["en", "de"].every((lang) => {
      const date = proof.verified?.[lang];
      return (
        date >= build.date &&
        date <= data.updated &&
        Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().slice(0, 10) === date
      );
    }),
).length;
// An out-of-scope proof must be visible as an explanation, never as the
// raw local test report or a request to enable private services online.
const outside = proofs.filter(({ proof }) => proof.scope);
const local = proofs.filter(
  ({ proof, build }) => proof.scope || build.state === "local",
);
// The generated public page exposes counts, not private proof text.
const finishedLocal = outside.filter(
  ({ proof }) => proof.localCheck?.result === "passed",
);
// Cross-check even when only some gaps have owner requests. Never expose the
// private log itself to a site visitor or infer the IDs from screen order.
const ownerRequests = [
  ...data.items,
  ...data.work.batches.flatMap((b) => b.items),
].flatMap(({ review }) =>
  (review?.gaps ?? [])
    .map((gap) => review.ownerRequests?.[gap])
    .filter(Boolean),
);
const expectedOpen =
  proofs.length -
  published -
  finishedLocal.length +
  [...data.items, ...data.work.batches.flatMap((b) => b.items)].reduce(
    (n, area) => n + (area.review?.gaps.length ?? 0),
    0,
  );
for (const [type, profile, label] of [
  [webkit, devices["iPad Pro 11"], "tablet"],
  [chromium, { viewport: { width: 375, height: 812 } }, "mobile"],
  [chromium, { viewport: { width: 1440, height: 910 } }, "desktop"],
]) {
  const browser = await type.launch();
  try {
    await Promise.all(
      bases.map(async (base, i) => {
        const lang = i ? "de" : "en",
          origin = new URL(base).origin;
        const ctx = await browser.newContext({
          ...profile,
          serviceWorkers: "block",
        });
        const writes = [],
          errors = [];
        await ctx.route("**/*", (route) => {
          const req = route.request();
          if (!["GET", "HEAD"].includes(req.method())) {
            writes.push(req.method());
            return route.abort();
          }
          return new URL(req.url()).origin === origin
            ? route.continue()
            : route.abort();
        });
        const p = await ctx.newPage();
        p.setDefaultTimeout(19000);
        p.setDefaultNavigationTimeout(44000);
        p.on("pageerror", (e) => errors.push(e.message));
        const go = async (path) => {
          const r = await p.goto(origin + path, {
            waitUntil: "domcontentloaded",
          });
          assert.equal(r.status(), 200);
          return r;
        };
        const fit = async () =>
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            lang + " " + label + " overflow",
          );
        const res = await go("/improvements.html");
        const file =
          "Apps/" +
          (i ? "Deutsch/Deutsch" : "English/English") +
          "-Automaticity/apps/web/public/improvements.html";
        assert.ok(
          (await res.body()).equals(readFileSync(file)),
          lang + " public projection does not match",
        );
        await expect(p.locator("[data-area]")).toHaveCount(10);
        await expect(p.locator("[data-ref]")).toHaveCount(
          data.items.length + data.work.batches.flatMap((b) => b.items).length,
        );
        await expect(
          p.locator('[data-ref="W26"],[data-ref="W32"]'),
        ).toHaveCount(2);
        await expect(p.locator('[data-done="true"]')).toHaveCount(published);
        await expect(p.locator("[data-score],script,iframe")).toHaveCount(0);
        // Confirm that both apps show the same red requests and left-to-right
        // evidence codes, including on an RTL phone with wrapped lines.
        if (ownerRequests.length) {
          await p.locator("label[for=show-owner]").click();
          const visible = p.locator(".board .owner-request:visible");
          await expect(visible).toHaveCount(ownerRequests.length);
          await expect(p.locator(".board li:visible")).toHaveCount(
            ownerRequests.length,
          );
          const copy = await visible.evaluateAll((entries) =>
            entries.map((entry) => ({
              key: entry.querySelector("bdi")?.textContent,
              direction: entry.querySelector("bdi")?.dir,
              text: entry.textContent,
              color: getComputedStyle(entry).color,
            })),
          );
          for (const request of ownerRequests) {
            const found = copy.filter((entry) => entry.text.endsWith(request));
            assert.equal(
              found.length,
              1,
              "Missing or duplicate evidence request",
            );
            assert.equal(found[0].key, request.split(" ")[0]);
            assert.equal(found[0].direction, "ltr");
            assert.equal(found[0].color, "rgb(165, 28, 45)");
          }
          await fit();
          await p.locator("label[for=show-all]").click();
        }
        // Inspect the actual local filter, including its private/desktop rows.
        if (local.length) {
          await p.locator("label[for=show-local]").click();
          await expect(p.locator(".board li:visible")).toHaveCount(
            local.length,
          );
          await expect(p.locator(".board li:visible .open-reason")).toHaveCount(
            local.length - finishedLocal.length,
          );
          // Keep the five historical tasks inspectable in the local filter.
          await expect(
            p.locator('.board [data-local-check="true"]:visible'),
          ).toHaveCount(finishedLocal.length);
          await expect(p.locator(".board .owner-request:visible")).toHaveCount(
            0,
          );
          const text = await p.locator(".board").innerText();
          for (const { proof } of outside) {
            assert(text.includes(proof.openReason));
            assert(!text.includes(proof.proof));
            if (proof.localCheck)
              assert(!text.includes(proof.localCheck.evidence));
          }
          await fit();
          await p.locator("label[for=show-all]").click();
        }
        await fit();
        if (process.env.COACH_SCREENSHOTS)
          await p.screenshot({
            path: resolve(
              process.env.COACH_SCREENSHOTS,
              "changes-" + lang + "-" + label + ".png",
            ),
          });
        await p.locator("label[for=show-open]").click();
        // No local receipt should masquerade as an outstanding decision.
        await expect(p.locator(".board .completed-local:visible")).toHaveCount(
          0,
        );
        await expect(p.locator(".board li:visible")).toHaveCount(expectedOpen);
        await expect(p.locator(".delivered:visible")).toHaveCount(0);
        await expect(p.locator(".pending:visible").first()).toBeVisible();
        await p.locator("label[for=show-done]").click();
        await expect(p.locator(".board .completed-local:visible")).toHaveCount(
          0,
        );
        await expect(p.locator(".pending:visible")).toHaveCount(0);
        await expect(p.locator(".delivered:visible").first()).toBeVisible();
        await p.locator("label[for=show-all]").click();
        await p.locator(".index summary").click();
        await expect(p.locator(".index a")).toHaveCount(11);
        await p.locator('.index a[href="#coach"]').click();
        await expect(p.locator("#coach h2")).toBeInViewport();
        await fit();
        if (label !== "desktop") {
          // A short plan is an explicit choice. Following a direct link must not opt in or reset it.
          await go("/coach");
          const form = p.locator("[data-coach-form]");
          await form.locator("[name=minutes]").selectOption("30");
          await form.locator("[type=submit]").click();
          const saved = () =>
            p.evaluate(
              (key) => JSON.parse(localStorage.getItem(key)),
              "automaticity:v2:" + lang + ":daily-coach",
            );
          await expect(p.locator("[data-response]")).toBeVisible({
            timeout: 18000,
          });
          const before = await saved();
          assert.equal(before.prefs.minutes, 30);
          await go("/improvements.html#coach");
          await p.locator('#coach a[href="/coach#personal-check"]').click();
          await expect(p.locator("[data-personal-plan]")).toBeVisible({
            timeout: 18000,
          });
          await expect(p.locator("#personal-check")).toBeInViewport();
          assert.deepEqual((await saved()).prefs, before.prefs);
          if (label === "tablet") {
            await p.locator("[data-personal-plan]").click();
            await expect(p.locator("[data-personal-enable]")).toBeVisible();
            assert.equal(!!(await saved()).personal?.enabled, false);
            await p.locator("[data-personal-enable]").click();
            await expect(
              p.locator('[data-personal-phase="pre"]'),
            ).toBeVisible();
          } else {
            await p.evaluate(() => {
              window.location.hash = "";
            });
            await p
              .locator("[data-response]")
              .fill(
                lang === "en"
                  ? "Then we the error can find."
                  : "Dann wir können den Fehler finden.",
              );
            await p.locator("[data-send]").click();
            await expect(p.locator('[data-verdict="error"]')).toBeVisible();
            const attempted = await saved();
            // A same-page fragment changes without an HTTP response.
            await p.evaluate(() => {
              window.location.hash = "personal-check";
            });
            await expect(p.locator("[data-personal-started]")).toBeVisible({
              timeout: 18000,
            });
            await expect(p.locator("[data-personal-plan]")).toHaveCount(0);
            assert.deepEqual(
              (await saved()).training.attempts,
              attempted.training.attempts,
            );
          }
          assert.deepEqual((await saved()).prefs, before.prefs);
          await fit();
        }
        assert.deepEqual(writes, []);
        assert.deepEqual(errors, []);
        console.log(
          lang,
          label,
          published,
          "verified fixes; private data absent; filters, navigation and preferences pass",
        );
        await ctx.close();
      }),
    );
  } finally {
    await browser.close();
  }
}
