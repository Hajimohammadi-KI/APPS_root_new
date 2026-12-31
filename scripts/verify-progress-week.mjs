// Only exercise disposable browser profiles on the two local previews.
// The browser clock supplies real calendar boundaries without touching a learner's history.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function check(language, address) {
  const { origin, hostname } = new URL(address);
  assert.ok(["localhost", "127.0.0.1"].includes(hostname));
  const en = language === "en";
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    timezoneId: "Europe/Berlin",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  try {
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const progress = origin + (en ? "/progress" : "/fortschritt");
    const { units } = await (
      await page.request.get(
        origin + "/learning-core/curriculum-" + language + ".json",
      )
    ).json();
    const panel = page.locator(".practice-activity");
    const streak = panel.locator("[data-streak]");
    const lessons = panel.locator("[data-completed-lessons]");
    const goal = panel.locator("progress");
    const week = panel.locator("[data-week-days]");
    const date = (day) => new Date(Date.UTC(2026, 11, day, 12));
    const key = "automaticity:v2:" + language + ":daily-plan:2026-12-05";
    // Choose a fixed week with one gap and verify first use is honest.
    await page.clock.setFixedTime(date(1));
    await page.goto(progress);
    await expect(streak).toHaveAttribute("data-streak", "0");
    await expect(lessons).toHaveAttribute("data-completed-lessons", "0");
    await expect(week).toHaveAttribute("data-week-days", "0");
    // Welcome a new learner without assigning a failed week.
    await expect(week).toContainText("اولین روز تمرینت");
    await expect(goal).toHaveAttribute("value", "0");
    await expect(panel).toHaveAttribute("dir", "rtl");
    await expect(week.locator("time")).toHaveCount(7);
    // Real end-of-lesson responses, including an unscored one in another level.
    async function finish(unit, day, review = false) {
      await page.clock.setFixedTime(date(day));
      const task = review
        ? unit.tasks.find(
            (t) =>
              t.id ===
              unit.learningCycle.steps.find((s) => s.stage === "retain").taskId,
          )
        : unit.tasks.find(
            (t) =>
              t.stage === "transfer" &&
              t.modality === "writing" &&
              t.answerPolicy === "open" &&
              !unit.retiredTasks?.some((r) => r.taskId === t.id),
          );
      await page.goto(origin + "/practice?task=" + encodeURIComponent(task.id));
      const field = page.locator("#practice-response");
      // Reopening the submitted review protects the saved answer until
      // the learner explicitly chooses to edit it.
      if (review) {
        await expect(field).toBeDisabled();
        await page
          .locator(".lesson-result [data-repair-action]")
          .press("Enter");
      }
      await expect(field).toBeEditable();
      await field.fill(
        review
          ? task.acceptedAnswers[0]
          : en
            ? "Welcome! I am Mina. Our group is ready."
            : "Willkommen! Ich bin Mina. Wir sind alle bereit.",
      );
      await page.locator(".task-panel form button[type=submit]").click();
      await expect(page.locator(".lesson-result")).toHaveAttribute(
        "data-result",
        review ? "accepted" : "unscored",
      );
      await expect(page.locator("[data-next-lesson]")).toBeVisible();
    }
    const other = units.find((u) => u.level === "B1");
    // A saved but unrecognised response to a closed review is activity only.
    // It must never award a completed lesson, even at the last stage.
    const closedReview = units[0].learningCycle.steps.find(
      (step) => step.stage === "retain",
    ).taskId;
    await page.goto(
      origin + "/practice?task=" + encodeURIComponent(closedReview),
    );
    await page
      .locator("#practice-response")
      .fill(
        en ? "They are in another room." : "Wir sind in einem anderen Raum.",
      );
    // A real clock correction can put wall time before the start of the task.
    // Keep the original answer while excluding this interval from latency.
    await page.clock.setFixedTime(new Date(date(1).getTime() - 2_000));
    await page.locator(".task-panel form button[type=submit]").click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "unscored",
    );
    const recorded = await page.evaluate((lang) => {
      const prefix = "automaticity:v2:" + lang + ":";
      const { submittedId } = JSON.parse(
        localStorage.getItem(prefix + "session"),
      );
      return Object.keys(localStorage)
        .filter((name) => name.startsWith(prefix + "event:"))
        .map((name) => JSON.parse(localStorage.getItem(name)))
        .find((event) => event.type === "attempt" && event.id === submittedId);
    }, language);
    assert.equal(
      recorded.response.text,
      en ? "They are in another room." : "Wir sind in einem anderen Raum.",
    );
    assert.deepEqual(recorded.timing, {
      startedAt: recorded.at,
      activeMs: null,
      firstInputMs: null,
      source: "unavailable",
    });
    await page.clock.setFixedTime(date(1));
    await page.goto(progress);
    await expect(goal).toHaveAttribute("value", "1");
    await expect(lessons).toHaveAttribute("data-completed-lessons", "0");
    // Only qualifying final responses contribute to the cross-level list.
    await finish(units[0], 1);
    await finish(other, 3);
    await finish(units[1], 4);
    await page.clock.setFixedTime(date(5));
    await page.goto(progress);
    // Yesterday's streak remains visible, and the week's active days
    // span a gap. Neither number is the number of completed lessons.
    await expect(streak).toHaveAttribute("data-streak", "2");
    await expect(streak).toContainText("دیروز");
    await expect(week).toHaveAttribute("data-week-days", "3");
    await expect(lessons).toHaveAttribute("data-completed-lessons", "3");
    await expect(goal).toHaveAttribute("value", "0");
    await finish(units[0], 5, true);
    await page.goto(progress);
    await expect(streak).toHaveAttribute("data-streak", "3");
    await expect(week).toHaveAttribute("data-week-days", "4");
    await expect(week.locator("[data-practised]")).toHaveCount(4);
    // On wide screens Persian day names are easier to distinguish in full.
    await expect(week.getByText("چهارشنبه", { exact: true })).toBeVisible();
    await expect(week.locator('time[aria-current="date"]')).toHaveAttribute(
      "datetime",
      "2026-12-05",
    );
    await expect(lessons).toHaveAttribute("data-completed-lessons", "3");
    await expect(goal).toHaveAttribute("value", "1");
    if (!en) {
      // The former German three-day badge read an unrelated activity store.
      await page
        .getByRole("button", { name: /Wochenziele und Badges/ })
        .click();
      await expect(page.locator('[data-achievement="streak"]')).toContainText(
        "Erreicht",
      );
      await page
        .getByRole("button", { name: /Wochenziele und Badges/ })
        .click();
    }
    // Expanding the dated list is keyboard accessible and does not add a response.
    const show = lessons.locator("button");
    await show.press("Enter");
    const list = panel.locator("#completed-practice");
    await expect(list.locator("a")).toHaveCount(3);
    await expect(list.locator("bdi[lang='" + language + "']")).toHaveText([
      units[0].title,
      units[1].title,
      other.title,
    ]);
    await expect(list).toContainText("بدون نمره");
    for (const [width, height] of [
      [320, 760],
      [390, 844],
      [768, 980],
      [1366, 768],
      [2060, 820],
      [3218, 1280],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => scrollTo(0, 0));
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
      );
      if (width >= 1366) await expect(panel).toBeInViewport({ ratio: 1 });
      assert.equal(
        await panel
          .locator("li")
          .evaluateAll((rows) =>
            rows.every((r) => r.scrollWidth <= r.clientWidth + 1),
          ),
        true,
      );
    }
    await show.press("Enter");
    await expect(show).toBeFocused();
    await expect(show).toHaveAttribute("aria-expanded", "false");
    // React to a changed goal and a paused plan without rewriting the chosen bytes.
    async function plan(paused) {
      const bytes = JSON.stringify({
        version: 1,
        day: "2026-12-05",
        responseGoal: 5,
        paused,
      });
      await page.evaluate(
        ([k, v]) => {
          localStorage.setItem(k, v);
          window.dispatchEvent(new Event("automaticity-history-updated"));
        },
        [key, bytes],
      );
      return bytes;
    }
    await plan(false);
    await expect(goal).toHaveAttribute("max", "5");
    const paused = await plan(true);
    await expect(goal).toHaveCount(0);
    await expect(panel).toContainText("مکث");
    await expect(streak).toHaveAttribute("data-streak", "3");
    await page.evaluate(
      (l) =>
        localStorage.setItem(
          l === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          l,
        ),
      language,
    );
    await page.reload();
    await expect(panel).toHaveAttribute("dir", "ltr");
    await expect(lessons).toHaveAttribute("data-completed-lessons", "3");
    // At 320px the final German label used to split "Heute", which shifted
    // the whole bar up and made equal amounts of practice look different.
    await page.setViewportSize({ width: 320, height: 760 });
    const baselines = await week
      .locator(".activity-column")
      .evaluateAll((bars) =>
        bars.map((bar) => bar.getBoundingClientRect().bottom),
      );
    assert.equal(baselines.length, 7);
    assert.ok(
      Math.max(...baselines) - Math.min(...baselines) <= 1,
      "Weekly bars must share one baseline",
    );
    await page.setViewportSize({ width: 1366, height: 768 });
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), key),
      paused,
    );
    await show.press("Enter");
    await list.locator("a").last().press("Enter");
    await expect(page.locator(".worksheet-lesson-title")).toHaveText(
      other.title,
    );
    // An unreadable record should lead to an explicit data warning, never fictional zeroes.
    await page.evaluate(
      (l) =>
        localStorage.setItem("automaticity:v2:" + l + ":event:unreadable", "{"),
      language,
    );
    await page.goto(progress);
    await expect(page.locator("[data-progress-unavailable]")).toBeVisible();
    await expect(streak).toHaveCount(0);
    await expect(lessons).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(
      language,
      "daily goal, pause, streak, week, cross-level completions, keyboard, layout and unreadable history passed",
    );
  } finally {
    await context.close();
  }
}
// Report failures for each language independently.
try {
  const results = await Promise.allSettled([
    check("en", process.argv[2] ?? "http://127.0.0.1:3202"),
    check("de", process.argv[3] ?? "http://127.0.0.1:3210"),
  ]);
  for (const [index, result] of results.entries())
    if (result.status === "rejected") {
      console.error(index ? "de" : "en", result.reason);
      process.exitCode = 1;
    }
} finally {
  await browser.close();
}
