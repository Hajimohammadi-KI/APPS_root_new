// Exercise the real path and saved attempts in throwaway profiles. Never send
// learner data to a service or run these scenarios against a published app.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function check(language, address) {
  const { origin, hostname } = new URL(address);
  assert.ok(["127.0.0.1", "localhost"].includes(hostname));
  const en = language === "en";
  const context = await browser.newContext({
    viewport: { width: 2060, height: 820 },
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
    page.on("pageerror", (e) => errors.push(e.message));
    const { units } = await (
      await page.request.get(
        origin + "/learning-core/curriculum-" + language + ".json",
      )
    ).json();
    const group = units.filter((u) => u.level === "A1");
    const path = page.locator("[data-lesson-path]");
    const current = path.locator('[aria-current="step"]');
    const next = path.locator("[data-path-next]");
    const done = path.locator("[data-path-complete]");
    const primary = page.locator(".lh-hero [data-learning-path-primary]");
    const toggle = path.locator("button[aria-expanded]");
    const field = page.locator("#practice-response");
    const storage = "automaticity:v2:" + language + ":";
    const choice = storage + "choice";
    // Both ways into the current lesson must reach the same exact task.
    async function home(index, count) {
      await page.goto(origin);
      await expect(path).toHaveAttribute("data-completed", String(count));
      await expect(current).toHaveCount(1);
      await expect(current).toContainText(group[index].title);
      await expect(primary).toHaveAttribute(
        "href",
        await current.getAttribute("href"),
      );
      await expect(page.locator("[data-learning-path-focus]")).toContainText(
        group[index].title,
      );
      await expect(next).toContainText(group[index + 1].title);
    }
    // A recommendation or a mere visit must not fabricate a completed lesson.
    await home(0, 0);
    await expect(done).toHaveCount(0);
    await expect(path).toHaveAttribute("dir", "rtl");
    await expect(current.locator("bdi")).toHaveAttribute("lang", language);
    const review = group[0].learningCycle.steps.find(
      (s) => s.stage === "retain",
    ).taskId;
    async function submit(task, text) {
      await page.goto(origin + "/practice?task=" + encodeURIComponent(task));
      await expect(field).toBeEditable();
      await field.fill(text);
      await page.locator(".task-panel form button[type=submit]").click();
      await expect(page.locator(".lesson-result")).toHaveAttribute(
        "data-result",
        "unscored",
      );
    }
    // An unrecognized closed answer cannot count as a lesson finish.
    await submit(
      review,
      en ? "They are in another room." : "Wir sind in einem anderen Raum.",
    );
    await expect(page.locator("[data-next-lesson]")).toHaveCount(0);
    await home(0, 0);
    // The final open response counts as practice exactly once, with no score.
    const transfer = group[0].learningCycle.steps.find(
      (s) => s.stage === "transfer",
    ).taskId;
    await submit(
      transfer,
      en
        ? "Welcome! I am Mina. Our group is ready."
        : "Willkommen! Ich bin Mina. Wir sind alle bereit.",
    );
    await expect(page.locator("[data-next-lesson]")).toContainText(
      group[1].title,
    );
    await home(1, 1);
    await expect(primary).toContainText("ادامه");
    await expect(done).toContainText(group[0].title);
    await expect(done).toHaveCount(1);
    await expect(path).toBeInViewport({ ratio: 1 });
    // Include the common 720p display. A long RTL activity note or card
    // margin must not push the bar outside the initial viewport.
    for (const [width, height] of [
      [1366, 768],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(page.locator(".lh-goal progress")).toBeInViewport({
        ratio: 1,
      });
    }
    // Keep every lesson reachable without horizontal scrolling or changing levels.
    for (const [width, height] of [
      [3218, 1280],
      [1366, 768],
      [768, 960],
      [390, 844],
      [320, 760],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(primary).toBeInViewport({ ratio: 1 });
      await toggle.press("Enter");
      await expect(path.locator("li")).toHaveCount(group.length);
      await expect(current).toHaveCount(1);
      await expect(done).toHaveCount(1);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
      );
      await toggle.press("Enter");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();
    }
    // Continue, save a draft and return with the keyboard. An explicit pin
    // then takes priority without turning earlier lessons into completions.
    await primary.press("Enter");
    await expect(page.locator(".worksheet-lesson-title")).toHaveText(
      group[1].title,
    );
    const draft = en ? "I am working on this." : "Ich übe noch.";
    await field.fill(draft);
    await field.blur();
    await home(1, 1);
    await primary.press("Enter");
    await expect(field).toHaveValue(draft);
    const pinned = JSON.stringify({
      version: 1,
      level: "A1",
      constructionId: group[4].id,
      updatedAt: new Date().toISOString(),
    });
    await page.evaluate(
      ([key, bytes, lang]) => {
        localStorage.setItem(key, bytes);
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang,
        );
      },
      [choice, pinned, language],
    );
    await home(4, 1);
    await expect(path).toHaveAttribute("dir", "ltr");
    await expect(primary).toContainText(en ? "Continue" : "fortsetzen");
    await expect(done).toContainText(group[0].title);
    await next.press("Enter");
    await expect(page.locator(".worksheet-lesson-title")).toHaveText(
      group[5].title,
    );
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), choice),
      pinned,
    );
    // Save another topic out of order, then complete a review of the
    // first topic. The pin wins, skipped lessons stay open and the same
    // lesson still counts only once even when it has two final attempts.
    const another = group[2].tasks.find(
      (t) =>
        t.stage === "transfer" &&
        t.modality === "writing" &&
        t.answerPolicy === "open" &&
        !group[2].retiredTasks?.some((r) => r.taskId === t.id),
    );
    await submit(
      another.id,
      en
        ? "I have an idea for our class."
        : "Ich lerne jeden Tag mit meiner Freundin.",
    );
    await page.goto(origin + "/practice?task=" + encodeURIComponent(review));
    // The prior unscored response reopens read-only. Only the learner's
    // explicit edit action may start a corrected response.
    await page.locator(".lesson-result [data-repair-action]").press("Enter");
    await expect(field).toBeEditable();
    await field.fill(
      group[0].tasks.find((t) => t.id === review).acceptedAnswers[0],
    );
    await page.locator(".task-panel form button[type=submit]").click();
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "accepted",
    );
    await home(4, 2);
    await toggle.press("Enter");
    await expect(done.locator("bdi")).toHaveText([
      group[0].title,
      group[2].title,
    ]);
    await expect(path.locator("li").nth(1).locator("a")).not.toHaveAttribute(
      "data-path-complete",
      "true",
    );
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), choice),
      pinned,
    );
    // Incomplete history must never turn into an apparently empty path.
    await page.evaluate(
      (k) => localStorage.setItem(k, "{"),
      storage + "event:broken",
    );
    await page.goto(origin);
    await expect(page.locator(".lh-data-notice")).toContainText(
      en ? "could not be read" : "konnte nicht gelesen",
    );
    await expect(path).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(
      language,
      "lesson path, closed and open submissions, draft, choice, keyboard, widths and unavailable history passed",
    );
  } finally {
    await context.close();
  }
}
// Report failures for both courses, including the first run before the UI exists.
try {
  const runs = await Promise.allSettled([
    check("en", process.argv[2] ?? "http://127.0.0.1:3202"),
    check("de", process.argv[3] ?? "http://127.0.0.1:3210"),
  ]);
  for (const [index, run] of runs.entries())
    if (run.status === "rejected") {
      console.error(index ? "de" : "en", run.reason);
      process.exitCode = 1;
    }
} finally {
  await browser.close();
}
