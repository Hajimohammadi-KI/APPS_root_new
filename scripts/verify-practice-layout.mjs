// Reproduce a wide window at the same layout scale as the reported screen.
// Each case uses disposable storage and only reads the local preview.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];
async function review(language, base) {
  const origin = new URL(base).origin;
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
  const ctx = await browser.newContext({
    viewport: { width: 2060, height: 820 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const mark = (ok, issue) => {
    if (!ok) failures.push(language + " " + issue);
  };
  const en = language === "en";
  try {
    await ctx.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    const page = await ctx.newPage();
    page.on("pageerror", (error) => mark(false, error.message));
    page.setDefaultTimeout(9000);
    const fits = async (label) =>
      mark(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        label + " overflows",
      );
    await page.goto(origin);
    const start = page.locator(".lh-primary[href*=task]");
    await expect(start).toBeVisible();
    await expect(page.locator(".lh-first-steps")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const dimensions = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      return {
        page: document.documentElement.scrollHeight,
        extra: Math.round(box(".lh-explore").height),
        hero: Math.round(box(".lh-hero").height),
        tools: Math.round(box(".lh-tools").width),
        rail: box("aside").width,
      };
    });
    console.log(language, dimensions);
    // The topbar and the rail must meet, even if an older selector wins.
    mark(
      dimensions.rail === 240 &&
        (await page.evaluate(
          () =>
            document
              .querySelector("header.app-topbar,header.german-app-topbar")
              .getBoundingClientRect().left === 240,
        )),
      "rail overlaps topbar",
    );
    mark(
      dimensions.page < 1120 &&
        dimensions.extra <= 64 &&
        dimensions.hero <= 270,
      "oversized desktop home",
    );
    mark(dimensions.tools <= 600, "setup still uses a full desktop row");
    for (const selector of [
      ".lh-more",
      ".lh-week-preview",
      ".lh-method",
      ".lh-evidence",
    ]) {
      const summary = page.locator(selector + ">summary");
      mark(
        (await summary.boundingBox()).height >= 44,
        "small target " + selector,
      );
      await summary.press("Enter");
      await expect(page.locator(selector + "[open]")).toBeVisible();
      await fits(selector);
      await summary.press("Enter");
    }
    await start.click();
    const field = page.locator("#practice-response");
    await expect(field).toBeVisible();
    const path = page.locator(".worksheet-phase-track");
    mark(
      await path.evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <= innerHeight &&
          !!el.closest(".side-column"),
      ),
      "phase map below desktop exercise",
    );
    await expect(path.locator('[aria-current="step"]')).toHaveCount(1);
    // The same map follows the question as the window changes size.
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = page.locator(".lesson-path>summary");
    await expect(toggle).toBeVisible();
    await toggle.press("Enter");
    await expect(path).toBeVisible();
    await expect(path.locator("li")).toHaveCount(3);
    await toggle.press("Enter");
    await expect(path).toBeHidden();
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect(
      page.locator(".side-column .worksheet-phase-track"),
    ).toHaveCount(1);
    if (!en) {
      const pack = await (
        await page.request.get(origin + "/learning-core/curriculum-de.json")
      ).json();
      const id = pack.units
        .find((u) => u.id === "de.c.001")
        .learningCycle.steps.find((s) => s.stage === "retrieve").taskId;
      await page.goto(origin + "/practice?task=" + encodeURIComponent(id));
    }
    // A saved attempt contributes to activity without granting a match.
    await field.fill(en ? "I is ready for the lesson." : "Wir ist bereit.");
    await page.locator(".task-panel form button[type=submit]").click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "grammar",
    );
    await expect(page.locator("[data-lesson-next]")).toHaveCount(0);
    await page.goto(origin + (en ? "/progress" : "/fortschritt"));
    await expect(
      page.locator("[data-practice-summary] [data-result=matched] strong"),
    ).toHaveText("0");
    await expect(
      page.locator("[data-practice-summary] [data-result=needsRepair] strong"),
    ).toHaveText("1");
    const count = page.locator(".practice-activity progress");
    await expect(page.locator(".practice-activity")).toBeVisible();
    await expect(count).toHaveAttribute("value", "1");
    await expect(page.locator(".practice-activity time")).toHaveCount(7);
    await expect(
      page.locator(".practice-activity [data-practised]"),
    ).toHaveCount(1);
    await page.reload();
    await expect(count).toHaveAttribute("value", "1");
    for (const width of [320, 390, 768, 1366, 2060]) {
      await page.setViewportSize({ width, height: 820 });
      await fits("progress " + width);
      // Check inside the card too. The full page can fit while a long Persian heading overlaps the calendar.
      mark(
        await page
          .locator(".practice-activity h2")
          .evaluateAll(
            (nodes) =>
              nodes.length === 2 &&
              nodes.every(
                (n) =>
                  n.getBoundingClientRect().width <=
                    n.parentElement.getBoundingClientRect().width + 1 &&
                  n.scrollWidth <= n.clientWidth + 1 &&
                  parseFloat(getComputedStyle(n).fontSize) <= 21,
              ),
          ),
        "oversized activity title " + width,
      );
    }
    await page.goto(origin);
    await expect(page.locator(".lh-week")).toBeVisible();
    await expect(page.locator(".lh-goal progress")).toHaveAttribute(
      "value",
      "1",
    );
    mark(
      await page
        .locator(".lh-goal progress")
        .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
      "daily goal below fold",
    );
    await fits("home with activity");
  } finally {
    await ctx.close();
  }
}
try {
  await Promise.all([
    review("en", process.argv[2] ?? "http://127.0.0.1:3202"),
    review("de", process.argv[3] ?? "http://127.0.0.1:3210"),
  ]);
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
