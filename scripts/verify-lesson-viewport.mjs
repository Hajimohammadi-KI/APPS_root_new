// Exercise real, isolated lessons. No sync, scoring provider or learner profile is contacted.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];
async function check(lang, address) {
  const { origin, hostname } = new URL(address);
  assert.ok(["localhost", "127.0.0.1"].includes(hostname));
  const ctx = await browser.newContext({
    viewport: { width: 2060, height: 820 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  try {
    await ctx.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    const page = await ctx.newPage();
    page.on("pageerror", (error) => failures.push(error.message));
    page.setDefaultTimeout(9000);
    const field = page.locator("#practice-response");
    const submit = page.locator(".task-panel form button[type=submit]");
    // Measure both ends after the lesson has moved focus. A clipped page would otherwise pass.
    async function fit(state, step, target) {
      await expect(page.locator(target)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of [
        [1366, 768],
        [2060, 820],
        [2560, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        const measured = await page.evaluate(async (selector) => {
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
          const box = (s) => document.querySelector(s)?.getBoundingClientRect();
          const progress = document.querySelector(".lesson-heading progress");
          const bounds = [
            ".lesson-heading",
            "#practice-prompt",
            "#practice-response",
            selector,
          ].map(box);
          const top = box(".calm-practice-topbar").bottom;
          return {
            count: document.querySelectorAll(".task-panel #practice-response")
              .length,
            height: document.documentElement.scrollHeight,
            scrollY,
            fits: bounds.every(
              (b) =>
                b &&
                b.top >= top - 1 &&
                b.width > 1 &&
                b.bottom <= innerHeight + 1,
            ),
            value: progress?.value,
            max: progress?.max,
            named: !!progress?.getAttribute("aria-label"),
            over: document.documentElement.scrollWidth - innerWidth,
          };
        }, target);
        if (
          measured.count !== 1 ||
          !measured.fits ||
          measured.scrollY !== 0 ||
          measured.height > height + 1 ||
          measured.over > 1 ||
          measured.value !== step ||
          measured.max !== 7 ||
          !measured.named
        )
          failures.push({ lang, state, width, ...measured });
      }
    }
    await page.goto(origin);
    await page.locator(".lh-primary[href*=task]").click();
    await expect(field).toBeEditable();
    await fit("first", 2, "form button[type=submit]");
    // Use the reviewed retrieval question for both repair attempts. Never award progress on an incorrect answer.
    if (lang === "de") {
      const pack = await (
        await page.request.get(origin + "/learning-core/curriculum-de.json")
      ).json();
      const id = pack.units
        .find((u) => u.id === "de.c.001")
        .learningCycle.steps.find((s) => s.stage === "retrieve").taskId;
      await page.goto(origin + "/practice?task=" + encodeURIComponent(id));
    }
    const wrong =
      lang === "en" ? "I is ready for the lesson." : "Wir ist bereit.";
    const right =
      lang === "en" ? "I am ready for the lesson." : "Wir sind bereit.";
    await field.fill(wrong);
    await submit.click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "grammar",
    );
    await expect(page.locator("[data-lesson-next]")).toHaveCount(0);
    await fit("repair", 2, "[data-repair-action]");
    await expect(page.locator(".correction-sentence")).toBeVisible();
    await page.locator("[data-repair-action]").click();
    await expect(field).toHaveValue(wrong);
    await fit("retry", 2, "form button[type=submit]");
    await field.fill(right);
    await submit.click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "accepted",
    );
    await fit("accepted", 2, "[data-lesson-next]");
    await page.locator("[data-lesson-next]").click();
    await expect(field).toBeEditable();
    await fit("next", 3, "form button[type=submit]");
    // The full reference remains available on demand, even on a small screen.
    await page.setViewportSize({ width: 390, height: 844 });
    const notes = page.locator(".lesson-notes>summary");
    const variation =
      lang === "en"
        ? "They are late for the train."
        : "Ihr seid im richtigen Raum.";
    await field.fill(variation);
    await notes.press("Enter");
    await expect(
      page.locator(".lesson-notes .practice-lesson-goal"),
    ).toBeVisible();
    await notes.press("Enter");
    await expect(field).toHaveValue(variation);
    // Continue into open writing. Its two optional review tools must remain usable
    // and an unscored response must never be shown as an accepted answer.
    await page.setViewportSize({ width: 2060, height: 820 });
    await submit.click();
    await fit("variation", 3, "[data-lesson-next]");
    await page.locator("[data-lesson-next]").click();
    await expect(field).toBeEditable();
    await fit("writing", 4, "form button[type=submit]");
    await field.fill(
      lang === "en"
        ? "I am Mina. I am happy today."
        : "Ich bin Mina. Ich bin heute glücklich.",
    );
    await submit.click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "unscored",
    );
    await fit(
      "saved without score",
      4,
      ".writing-revision-workbench > summary",
    );
    // A stage choice must leave just the requested question on screen.
    await page.locator(".practice-stage-options > summary").press("Enter");
    await page.locator('[data-cycle-stage="transfer"]').click();
    await expect(field).toBeEditable();
    await expect(page.locator(".stage-nav")).toBeHidden();
    await fit("transfer", 6, "form button[type=submit]");
    // A long C2 prompt used to scroll the meter under the header as soon as
    // an unmatched answer gained focus. Keep the full comparison reachable.
    await page.setViewportSize({ width: 2060, height: 820 });
    const catalog = await (
      await page.request.get(
        origin + "/learning-core/curriculum-" + lang + ".json",
      )
    ).json();
    const longUnit = lang === "en" ? "en.c.072" : "de.c.071";
    const variationId = catalog.units
      .find((row) => row.id === longUnit)
      .learningCycle.steps.find((step) => step.stage === "vary").taskId;
    await page.goto(
      origin + "/practice?task=" + encodeURIComponent(variationId),
    );
    await field.fill(
      lang === "en"
        ? "I am ready to join the group and work on this question."
        : "Ich bin bereit und möchte mit der Gruppe an dieser Frage arbeiten.",
    );
    await submit.click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "unscored",
    );
    // Wait for the focused response to settle without resetting the viewport.
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator(".lesson-meter")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("[data-repair-action]")).toBeInViewport({
      ratio: 1,
    });
    // Both the annotated sentence and the list of differences follow the
    // target language, even when the containing feedback reads right to left.
    const comparison = page.locator(".answer-diff");
    await expect(comparison).toBeHidden();
    await page.locator(".lesson-feedback-details > summary").press("Enter");
    await expect(comparison).toBeVisible();
    const reasons = page.locator(".answer-diff-notes");
    await expect(reasons).toHaveAttribute("dir", "ltr");
    await expect(reasons).toHaveAttribute("lang", lang);
    await reasons.locator("summary").press("Enter");
    await expect(reasons.locator("p").first()).toBeVisible();
    console.log(
      lang,
      "9 lesson states at three desktop sizes, mobile notes and C2 comparison checked",
    );
  } finally {
    await ctx.close();
  }
}
try {
  await Promise.all([
    check("en", process.argv[2] ?? "http://127.0.0.1:3202"),
    check("de", process.argv[3] ?? "http://127.0.0.1:3210"),
  ]);
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
