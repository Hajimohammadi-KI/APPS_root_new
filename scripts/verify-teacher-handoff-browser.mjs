import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
// Use the existing loopback teacher only when this check runs on a private
// installation. The public route must remain unavailable to guests.
import { prepareReviewBrowser } from "./lib/local-review-browser.mjs";
const installed = process.argv.includes("--installed");
const isolated = process.argv[2] === "--isolated";
const targets = isolated
  ? [[process.argv[3], process.env.E2E_BASE_URL]]
  : [
      ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
      ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
    ];

async function signIn(page, base, language) {
  if (installed) return prepareReviewBrowser(page, base, language, true);
  if (!isolated) return;
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.ok(["en", "de"].includes(language));
  const password = process.env.E2E_TEACHER_PASSWORD;
  assert.ok(password, "Use verify-language-end-to-end.mjs --handoff");
  const anonymous = await page.request.get(
    base + "/assessment-readiness.json",
    { maxRedirects: 0 },
  );
  assert.equal(anonymous.status(), 401);
  const session = await page.request.post(base + "/api/staff-session", {
    data: { role: "teacher", password },
    headers: { origin: base },
    maxRedirects: 0,
  });
  assert.equal(session.status(), 200);
  assert.equal((await session.json()).role, "teacher");
}
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ headless: true });
const report = [];
try {
  for (const [language, base] of targets) {
    // Reuse a temporary signed-in profile for the protected metadata.
    const contextForData = await browser.newContext({
      serviceWorkers: "block",
    });
    const readiness = await (async () => {
      try {
        await signIn(await contextForData.newPage(), base, language);
        const response = await contextForData.request.get(
          `${base}/assessment-readiness.json`,
          { maxRedirects: 0 },
        );
        assert.equal(response.status(), 200);
        return await response.json();
      } finally {
        await contextForData.close();
      }
    })();
    const links = readiness.reviewReadiness.selectedCycleReviewLinks;
    assert.equal(links.length, 6);
    assert.equal(readiness.reviewReadiness.status, "awaiting_human_evidence");
    if (process.argv.includes("--study")) {
      assert.equal(readiness.personalStudyPreparation.activePlan, false);
      assert.equal(readiness.personalStudyPreparation.actualObservations, 0);
      assert.equal(
        readiness.personalStudyPreparation.causalBenefitEstablished,
        false,
      );
      assert.deepEqual(
        readiness.personalStudyPreparation.phases.map((row) => row.phase),
        ["pre", "post", "day7", "day30"],
      );
      assert.doesNotMatch(
        JSON.stringify(readiness.personalStudyPreparation),
        /"(?:prompt|acceptedAnswers|solution|response)"/u,
      );
    }
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 1000 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        // Simulate a Persian learner hint choice only in this empty profile.
        // The entire guide, including its collapsed task descriptions, stays LTR.
        await signIn(page, base, language);
        const key =
          language === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language";
        await page.addInitScript((key) => {
          // Seed once, so a change made during navigation stays observable.
          if (
            window === top &&
            !sessionStorage.getItem("test-learner-seeded")
          ) {
            localStorage.setItem(key, "fa");
            sessionStorage.setItem("test-learner-seeded", "1");
          }
        }, key);
        await page.goto(`${base}/assessment-readiness.html`, {
          waitUntil: "networkidle",
        });
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
        assert.doesNotMatch(
          await page.locator("main").textContent(),
          /\p{Script=Arabic}/u,
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
        await expect(
          page.getByRole("heading", {
            name: language === "en" ? "Review a lesson" : "Eine Lektion prüfen",
          }),
        ).toBeVisible();
        if (process.argv.includes("--study"))
          await expect(
            page.getByRole("heading", {
              name:
                language === "en"
                  ? "Prepare the writing study"
                  : "Schreibstudie vorbereiten",
            }),
          ).toBeVisible();
        for (const link of links)
          await expect(page.locator(`a[href="${link.url}"]`)).toBeVisible();
        await page.locator(`a[href="${links[0].url}"]`).click();
        await expect(page.locator("#review-unit")).toHaveValue(links[0].unitId);
        await expect(page.locator("#review-cycles-only")).toBeChecked();
        await expect(page.locator("#review-unit option")).toHaveCount(6);
        await expect(page.locator(".review-guide")).toBeVisible();
        await expect(page.locator(".review-cycle-goals")).toBeVisible();
        // Following a review link may not replace the learner's explicit choice.
        assert.equal(
          await page.evaluate((k) => localStorage.getItem(k), key),
          "fa",
        );
        assert.doesNotMatch(
          await page.locator(".review-guide").textContent(),
          /\p{Script=Arabic}/u,
        );
        await expect(page.locator("[data-review-cycle-task]")).toHaveCount(7);
        await expect(
          page.getByRole("button", {
            name:
              language === "en"
                ? "Approve this unit"
                : "Diese Einheit freigeben",
            exact: true,
          }),
        ).toBeDisabled();
        const href = await page
          .locator(".review-share-link")
          .getAttribute("href");
        assert.equal(new URL(href).origin, new URL(base).origin);
        assert.equal(new URL(href).searchParams.get("unit"), links[0].unitId);
        await expect(page.locator(".review-other-tasks")).toBeVisible();
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
        assert.deepEqual(errors, []);
        report.push({
          language,
          width,
          status: "pass",
          checks: [
            "teacher guide and six exact links",
            "seven cycle tasks and goals",
            "full-unit approval guarded",
            "share link",
            ...(process.argv.includes("--study")
              ? [
                  "four preparation phases; no active study, observations or future questions",
                ]
              : []),
            "no errors or overflow",
          ],
        });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
