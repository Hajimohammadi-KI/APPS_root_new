// Use the two local practice engines with disposable profiles. Never submit to a provider.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function check(lang, address) {
  const { hostname, origin } = new URL(address);
  assert.ok(["127.0.0.1", "localhost"].includes(hostname));
  const en = lang === "en";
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
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const { units } = await (
      await page.request.get(
        origin + "/learning-core/curriculum-" + lang + ".json",
      )
    ).json();
    const unit = units[0];
    const field = page.locator("#practice-response");
    const result = page.locator(".lesson-result");
    const next = page.locator("[data-next-lesson]");
    const daily = page.locator(".completion-progress progress");
    const topic = page.locator(".worksheet-lesson-title");

    // Navigate by the authored cycle and save actual responses, including an ungraded one.
    async function open(id) {
      await page.goto(origin + "/practice?task=" + encodeURIComponent(id));
      await expect(field).toBeEditable();
    }
    async function submit(text, kind) {
      await field.fill(text);
      await page.locator(".task-panel form button[type=submit]").click();
      await expect(result).toHaveAttribute("data-result", kind);
    }
    const step = (stage) =>
      unit.learningCycle.steps.find((s) => s.stage === stage).taskId;
    // A one-off lesson may differ from the learner's pinned topic. Do not
    // rewrite either the pinned topic or its timestamp when following Next.
    const choiceKey = "automaticity:v2:" + lang + ":choice";
    const choice = JSON.stringify({
      version: 1,
      level: units[2].level,
      constructionId: units[2].id,
      updatedAt: new Date().toISOString(),
    });
    await page.goto(origin);
    await page.evaluate(
      ([key, bytes]) => localStorage.setItem(key, bytes),
      [choiceKey, choice],
    );
    // A missing entry script must not strand the learner on a loading page.
    // Retrying must open this exact task without modifying the saved choice.
    const lesson =
      origin + "/practice?task=" + encodeURIComponent(step("transfer"));
    const entry = "**/learning-core/practice.js";
    await page.route(entry, (route) => route.abort("failed"));
    await page.goto(lesson);
    const retry = page.locator("[data-practice-retry]");
    await expect(retry).toBeVisible({ timeout: 15000 });
    await expect(page.locator("[data-practice-daily]")).toHaveAttribute(
      "href",
      en ? "/daily" : "/heute",
    );
    assert.equal(await retry.evaluate((link) => link.href), lesson);
    await page.unroute(entry);
    await retry.press("Enter");
    await expect(field).toBeEditable({ timeout: 20000 });
    await expect(retry).toHaveCount(0);
    // The loaded worksheet adds the authored topic and level to the URL.
    const restored = new URL(lesson);
    restored.searchParams.set("topic", unit.title);
    restored.searchParams.set("level", unit.level);
    await expect(page).toHaveURL(restored.href);
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), choiceKey),
      choice,
    );
    // A multi-sentence answer catches a full-width label squeezing the saved
    // textarea to one third of the card on a desktop.
    const draft = en
      ? "Welcome! I am Mina, your new teacher. Our group is in room three and ready."
      : "Willkommen! Wir sind das neue Team. Wir sind in Raum drei und bereit.";
    // The global resume entry and the per-task copy must agree, even when
    // storage fills halfway through a switch to a different question.
    const sessionKey = "automaticity:v2:" + lang + ":session";
    const taskKey = (id) => sessionKey + ":task:" + encodeURIComponent(id);
    const saved = (key) => page.evaluate((k) => localStorage.getItem(k), key);
    await field.fill(draft);
    const original = await saved(sessionKey);
    assert.equal(JSON.parse(original).draft, draft);
    // A preference failure must not throw from a secondary change listener
    // or make the selectors disagree with the visible worksheet.
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("Full", "QuotaExceededError");
      };
    });
    const chooser = page.locator(
      en
        ? 'select[aria-label="Grammar topic"]'
        : 'select[aria-label="Grammatikthema"]',
    );
    await chooser.evaluate((select) => {
      select.selectedIndex = 1;
      select.dispatchEvent(new Event("change"));
    });
    const storageError = en ? "Storage is full" : "Speicher ist voll";
    await expect(page.locator("#practice-error")).toContainText(storageError);
    assert.deepEqual(errors, []);
    await expect(chooser).toHaveValue(unit.id);
    assert.equal(await saved(choiceKey), choice);
    await page.reload();
    await expect(field).toHaveValue(draft);
    const other = taskKey(step("retrieve"));
    await page.evaluate((key) => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, value) {
        if (k === key) throw new DOMException("Full", "QuotaExceededError");
        return write.call(this, k, value);
      };
    }, other);
    await page.locator(".practice-stage-options").evaluate((details) => {
      details.open = true;
    });
    await page.locator('[data-cycle-stage="retrieve"]').click();
    await expect(page.locator("#practice-error")).toContainText(storageError);
    await expect(field).toHaveValue(draft);
    await expect(page).toHaveURL(restored.href);
    assert.equal(await saved(sessionKey), original);
    assert.equal(await saved(other), null);
    const revised = draft + " OK.";
    await field.fill(revised);
    const active = await saved(sessionKey);
    assert.equal(JSON.parse(active).taskId, step("transfer"));
    assert.equal(JSON.parse(active).draft, revised);
    assert.equal(await saved(taskKey(step("transfer"))), active);
    await page.reload();
    await expect(field).toHaveValue(revised);
    // Interrupt either half of submitting an answer, then retry. An answer
    // without a matching resume record must never count as another attempt.
    const attempts = () =>
      page.evaluate(
        (prefix) =>
          Object.keys(localStorage)
            .filter((key) => key.startsWith(prefix))
            .map((key) => JSON.parse(localStorage.getItem(key)))
            .filter((event) => event.type === "attempt").length,
        "automaticity:v2:" + lang + ":event:",
      );
    // Simulate closing the browser between saving the resume link and
    // writing the matching answer. A link alone is not a saved attempt.
    await page.evaluate(
      (keys) => {
        for (const key of keys) {
          const current = JSON.parse(localStorage.getItem(key));
          current.submittedId = "interrupted-before-attempt";
          localStorage.setItem(key, JSON.stringify(current));
        }
      },
      [sessionKey, taskKey(step("transfer"))],
    );
    await page.reload();
    await expect(field).toBeEditable();
    await expect(field).toHaveValue(revised);
    await expect(result).toHaveCount(0);
    assert.equal(await attempts(), 0);
    for (const failAt of ["session", "attempt"]) {
      await page.evaluate(
        ({ failAt, task, events }) => {
          const write = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, value) {
            if (
              failAt === "session"
                ? k === task && JSON.parse(value).submittedId
                : k.startsWith(events) && JSON.parse(value).type === "attempt"
            )
              throw new DOMException("Full", "QuotaExceededError");
            return write.call(this, k, value);
          };
        },
        {
          failAt,
          task: taskKey(step("transfer")),
          events: "automaticity:v2:" + lang + ":event:",
        },
      );
      await page.locator(".task-panel form button[type=submit]").click();
      await expect(page.locator("#practice-error")).toContainText(storageError);
      assert.equal(await attempts(), 0, failAt);
      await expect(field).toBeEditable();
      await expect(field).toHaveValue(revised);
      assert.equal(await saved(sessionKey), active);
      assert.equal(await saved(taskKey(step("transfer"))), active);
      await page.reload();
      await expect(field).toHaveValue(revised);
    }
    await submit(draft, "unscored");
    assert.equal(await attempts(), 1);
    await expect(next).toBeVisible();
    await expect(result).toContainText("بدون نمره");
    await expect(result).toHaveAttribute("dir", "rtl");
    await expect(next).toContainText("درس بعدی");
    await expect(next).toContainText(units[1].title);
    await expect(page.locator(".completion-skill")).toContainText(
      en ? "am" : "sein",
    );
    await expect(daily).toHaveJSProperty("value", 1);
    await expect(daily).toHaveJSProperty("max", 3);
    await expect(page.locator("[data-lesson-next]")).toHaveCount(0);

    // The local goal changes independently of the exercise. A reload must
    // retain that choice and must never add another practice response.
    await page.locator("#daily-response-goal").evaluate((el) => {
      el.value = "5";
      el.dispatchEvent(new Event("change"));
    });
    await expect(daily).toHaveJSProperty("max", 5);
    await page.reload();
    await expect(daily).toHaveJSProperty("value", 1);
    await expect(daily).toHaveJSProperty("max", 5);
    await expect(field).toHaveValue(draft);
    // At the normal laptop and wide-screen sizes, reaching the answer and
    // its revision controls should not require scrolling past the recap.
    for (const [width, height] of [
      [1366, 768],
      [2060, 820],
      [3218, 1280],
      [390, 844],
      [320, 812],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      if (width >= 1366) {
        const layout = await page.evaluate(() => [
          document.documentElement.scrollHeight,
          scrollY,
        ]);
        assert.deepEqual(
          layout,
          [height, 0],
          lang + " " + width + " completion height",
        );
        await expect(field).toBeInViewport({ ratio: 1 });
        assert.ok(
          await field.evaluate(
            (e) => e.clientWidth >= e.form.clientWidth * 0.6,
          ),
        );
      }
      await expect(next).toBeInViewport({ ratio: 1 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
      );
    }
    // Reviewing the question must also keep the original prompt controls.
    await page.locator(".lesson-notes>summary").press("Enter");
    await expect(page.locator("#practice-prompt")).toBeVisible();
    await page.locator(".lesson-notes>summary").press("Enter");
    await page.setViewportSize({ width: 1366, height: 768 });
    await result.locator("[data-repair-action]").press("Enter");
    await expect(field).toBeEditable();
    await expect(field).toHaveValue(draft);
    await expect(next).toHaveCount(0);

    // Only a checked review earns the review-complete message. Unrecognised
    // closed answers and known mistakes must still lead to repair.
    await open(step("retain"));
    const review = unit.tasks.find((t) => t.id === step("retain"));
    await submit(
      en ? "They are in another room." : "Wir sind in einem anderen Raum.",
      "unscored",
    );
    await expect(next).toHaveCount(0);
    await result.locator("[data-repair-action]").click();
    await submit(review.acceptedAnswers[0], "accepted");
    await expect(next).toBeVisible();
    await expect(result).toContainText("مرور");
    await expect(result.locator("[data-lesson-home]")).toBeVisible();
    await expect(field).toHaveValue(review.acceptedAnswers[0]);
    // Use the ordinary topic link so that changing lessons never overwrites
    // a stored level or topic, and that the next screen is a real exercise.
    await next.press("Enter");
    await expect(topic).toHaveText(units[1].title);
    await expect(field).toBeEditable();
    await expect(next).toHaveCount(0);
    await expect(page.locator("#daily-response-goal")).toHaveValue("5");
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), choiceKey),
      choice,
    );
    // A lesson without a seven-step map gets its authored rule and the
    // native-language call to action, including on a small phone.
    await page.locator(".calm-header-tools > summary").click();
    await page.locator(".calm-header-tools select").selectOption(lang);
    const writing = (u) =>
      u.tasks.find(
        (t) =>
          t.stage === "transfer" &&
          t.modality === "writing" &&
          t.answerPolicy === "open" &&
          !u.retiredTasks?.some((r) => r.taskId === t.id),
      ).id;
    await page.setViewportSize({ width: 320, height: 812 });
    await open(writing(units[1]));
    await submit(draft, "unscored");
    await expect(result).toHaveAttribute("dir", "ltr");
    await expect(next).toContainText(en ? "Next lesson" : "Nächste Lektion");
    await expect(next).toContainText(units[2].title);
    await expect(next).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".completion-skill")).toHaveText(units[1].rule);
    // The last topic can lead to a review but cannot auto-advance the level.
    const group = units.filter((u) => u.level === unit.level);
    await open(writing(group.at(-1)));
    await submit(draft, "unscored");
    await expect(next).toContainText(
      en ? "Review this level" : "Dieses Niveau wiederholen",
    );
    const destination = new URL(await next.getAttribute("href"), origin);
    assert.equal(destination.searchParams.get("topic"), unit.title);
    assert.equal(destination.searchParams.get("level"), unit.level);
    await expect(daily).toHaveJSProperty("value", 5);
    await expect(page.locator(".completion-progress b")).toHaveText("5");
    assert.deepEqual(errors, []);
    console.log(
      lang,
      "recap, saved work, review, progress and keyboard navigation passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  const checks = await Promise.allSettled([
    check("en", process.argv[2] ?? "http://127.0.0.1:3202"),
    check("de", process.argv[3] ?? "http://127.0.0.1:3210"),
  ]);
  for (const [index, run] of checks.entries())
    if (run.status === "rejected") {
      console.error(index ? "de" : "en", run.reason);
      process.exitCode = 1;
    }
} finally {
  await browser.close();
}
