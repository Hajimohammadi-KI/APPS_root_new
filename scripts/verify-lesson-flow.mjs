import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ?? "msedge",
  headless: true,
});
const errors = [];
const lessons = [
  {
    id: "en.c.001",
    wrong: "I is ready for the lesson.",
    correct: "I am ready for the lesson.",
    steps: {
      vary: "They are late for the train.",
      produce: "I am Mina. I am happy today.",
      repair: "I am ready for the lesson.",
      transfer:
        "Welcome! I am Mina, your new teacher. Our group is in room three. We are ready to start.",
      retain: "Maya is at the office.",
    },
  },
  {
    id: "de.c.001",
    wrong: "Wir ist bereit.",
    correct: "Wir sind bereit.",
    steps: {
      vary: "Ihr seid im richtigen Raum.",
      produce: "Ich bin Mina. Ich bin heute glücklich.",
      repair: "Wir sind bereit.",
      transfer:
        "Willkommen! Wir sind das neue Team. Wir sind in Raum drei und bereit.",
      retain: "Du bist heute pünktlich.",
    },
  },
];
async function walk(i, width) {
  const lesson = lessons[i],
    base = new URL(
      process.argv[2 + i] || "http://127.0.0.1:" + (i ? 3210 : 3202),
    ).origin;
  const ctx = await browser.newContext({
    viewport: { width, height: 844 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  try {
    await ctx.route("**/*", (route) =>
      new URL(route.request().url()).origin === base &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    const page = await ctx.newPage();
    // Let the catalog arrive while the learner is pressing the menu. The
    // primary action should keep working while the exact lesson loads.
    const lang = i ? "de" : "en";
    const catalog = base + "/learning-core/curriculum-" + lang + ".json";
    const scheduler = base + "/learning-core/scheduler-pilot-" + lang + ".json";
    let release,
      requests = 0,
      plans = 0;
    const waiting = new Promise((resolve) => {
      release = resolve;
    });
    // Observe the plan before navigating. Do not hold it behind the menu:
    // the optional plan deliberately times out after two seconds.
    let planStatus;
    page.on("request", (request) => {
      if (request.url() === scheduler) plans++;
    });
    page.on("response", (response) => {
      if (response.url() === scheduler) planStatus = response.status();
    });
    await page.route(catalog, async (route) => {
      requests++;
      await waiting;
      await route.continue();
    });
    await page.addInitScript(() => {
      if (location.pathname !== "/") return;
      const observer = new MutationObserver(() => {
        if (document.querySelector(".lh-primary")) {
          performance.mark("practice-link-mounted");
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    page.setDefaultTimeout(12000);
    page.on("pageerror", (error) => errors.push(error.message));
    const answer = page.locator("#practice-response"),
      question = page.locator("#practice-prompt"),
      next = page.locator("[data-lesson-next]"),
      finish = page.locator("[data-lesson-home]"),
      repair = page.locator("[data-repair-action]"),
      result = page.locator(".lesson-result");
    const visible = async (locator, name) => {
      await expect(locator).toBeVisible();
      const box = await locator.boundingBox();
      assert.ok(
        box.y >= 0 && box.y + Math.min(80, box.height) <= 844,
        name + " is out of view at " + Math.round(box.y),
      );
      assert.ok(
        await locator.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(
              b.x + b.width / 2,
              b.y + Math.min(18, b.height / 2),
            ),
          );
        }),
        name + " is obscured",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + " overflows",
      );
      return Math.round(box.y);
    };
    async function submit(value) {
      await answer.fill(value);
      await page.locator(".task-panel form button[type=submit]").click();
      await expect(answer).toBeDisabled();
      await expect(page.locator(".task-panel")).not.toHaveAttribute(
        "aria-busy",
        "true",
      );
    }
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const link = page.locator(".lh-primary[href*=task]");
    const menu = page.locator("details.lh-more > summary");
    try {
      await expect(page.locator(".lh-first-steps")).toBeVisible({
        timeout: 20000,
      });
      await expect(page.locator(".lh-primary")).toHaveAttribute(
        "href",
        "/practice",
      );
      await menu.hover();
      await expect.poll(() => plans, { timeout: 20000 }).toBe(1);
      await page.mouse.down();
      const lessonsReady = page.waitForResponse(catalog, { timeout: 20000 });
      release();
      const response = await lessonsReady;
      assert.ok(response.ok());
      await response.finished();
      await expect.poll(() => planStatus, { timeout: 20000 }).toBe(200);
      await page.evaluate(async () => {
        for (let frame = 0; frame < 5; frame++)
          await new Promise((resolve) => requestAnimationFrame(resolve));
      });
      // The exact task must not move the menu underneath the press.
      await expect(page.locator(".lh-primary")).toHaveAttribute(
        "href",
        "/practice",
      );
    } finally {
      release();
      await page.mouse.up();
    }
    await expect(page.locator('a[href="/coach#oral-grammar"]')).toBeVisible();
    await expect(link).toBeVisible({ timeout: 20000 });
    assert.equal(requests, 1, "The home page must share one catalog request");
    assert.equal(plans, 1, "The home page must share one plan request");
    assert.ok(
      await page.evaluate(
        (url) =>
          performance.getEntriesByName(url)[0]?.startTime <=
          performance.getEntriesByName("practice-link-mounted")[0]?.startTime,
        catalog,
      ),
      "Start the catalog during recovery, before mounting the practice link",
    );
    await expect(link).toContainText("شروع");
    await link.click();
    await expect(answer).toBeVisible();
    assert.ok(page.url().includes(lesson.id));
    if (i) {
      // The first German warm-up has no authored rejection. Use the same
      // unit's retrieval step to exercise the graded correction and revision.
      const pack = await (
        await page.request.get(base + "/learning-core/curriculum-de.json")
      ).json();
      const unit = pack.units.find((row) => row.id === lesson.id);
      const task = unit.learningCycle.steps.find(
        (row) => row.stage === "retrieve",
      );
      await page.goto(
        base + "/practice?task=" + encodeURIComponent(task.taskId),
      );
    }
    const draft = lesson.correct.split(" ")[0];
    await answer.fill(draft);
    await page.locator(".practice-preparation button").first().click();
    await expect(page.locator(".task-panel .reference")).not.toBeEmpty();
    const exampleY = await visible(question, "question with example");
    await page.locator("[data-close-reference]").click();
    await expect(answer).toBeFocused();
    await expect(answer).toHaveValue(draft);
    await expect(page.locator("[data-close-reference]")).toBeHidden();
    await expect(page.locator(".task-panel .reference")).toBeEmpty();
    await submit(lesson.wrong);
    const repairY = await visible(repair, "repair action");
    await expect(repair).toHaveText("اصلاح پاسخم");
    await expect(result).toHaveAttribute("data-result", "grammar");
    const milestone = page.locator("[data-practice-milestone]");
    await expect(milestone).toContainText("اولین پاسخ امروز ثبت شد");
    await expect(next).toHaveCount(0);
    await expect(page.locator(".correction-sentence")).toContainText(
      lesson.correct,
    );
    assert.equal(
      await page
        .locator(".correction-summary")
        .evaluate((e) => getComputedStyle(e).direction),
      "ltr",
    );
    await repair.click();
    await expect(answer).toHaveValue(lesson.wrong);
    await visible(answer, "original answer");
    await submit(lesson.correct);
    await expect(result).toHaveAttribute("data-result", "accepted");
    await expect(milestone).toBeHidden();
    const saved = await page.evaluate(
      (lang) => {
        const rows = Object.keys(localStorage)
          .filter((key) =>
            key.startsWith("automaticity:v2:" + lang + ":event:"),
          )
          .map((key) => JSON.parse(localStorage.getItem(key)));
        return rows
          .filter((r) => r.type === "attempt")
          .map((r) => ({
            id: r.id,
            prior: r.previousAttemptId,
            text: r.response.text,
            exampleSeen: r.assistance?.exampleSeen,
            verdict: rows.find(
              (a) => a.type === "assessment" && a.attemptId === r.id,
            )?.verdict,
          }));
      },
      i ? "de" : "en",
    );
    assert.equal(saved.length, 2);
    const original = saved.find((r) => r.text === lesson.wrong),
      revision = saved.find((r) => r.text === lesson.correct);
    assert.equal(original.verdict, "needs_repair");
    assert.equal(original.exampleSeen, true);
    assert.equal(revision.verdict, "pass");
    assert.equal(revision.prior, original.id);
    for (const [stage, text] of Object.entries(lesson.steps)) {
      if (stage === "retain") {
        await visible(finish, "end today's practice");
        await expect(next).toHaveCount(0);
        const menu = page.locator(".practice-stage-options");
        await menu.locator("summary").first().click();
        await page.locator("[data-cycle-stage=retain]").click();
      } else {
        await expect(next).toHaveAttribute("data-lesson-next", stage);
        await visible(next, stage);
        await next.click();
      }
      await expect(answer).toBeEnabled();
      await visible(question, stage + " prompt");
      if (stage === "produce") {
        await answer.fill(text.slice(0, 8));
        await page.reload();
        await expect(answer).toHaveValue(text.slice(0, 8));
      }
      await submit(text);
      await visible(result, stage + " outcome");
      if (stage === "vary" && width === 390) {
        await expect(milestone).toContainText("به هدف تمرین امروز رسیدی");
        const peer = await ctx.newPage();
        const peerUrl = new URL("/practice", base);
        peerUrl.searchParams.set(
          "task",
          new URL(page.url()).searchParams.get("task"),
        );
        await peer.goto(peerUrl.href);
        const peerMilestone = peer.locator("[data-practice-milestone]");
        await expect(peerMilestone).toBeVisible();
        await page.locator("#daily-response-goal").evaluate((goal) => {
          goal.value = "5";
          goal.dispatchEvent(new Event("change"));
        });
        await expect(milestone).toBeHidden();
        await expect(peerMilestone).toBeHidden();
        await expect(peer.locator("#daily-response-goal")).toHaveValue("5");
        await expect(answer).toHaveValue(text);
        const toggle = page.locator("#daily-practice-toggle");
        const peerAnswer = peer.locator("#practice-response");
        await toggle.evaluate((button) => button.click());
        await expect(peerAnswer).toHaveCount(0);
        await peer.reload();
        await expect(peer.locator("#daily-practice-toggle")).toHaveText(
          /Resume practice|Weiterüben/,
        );
        await toggle.evaluate((button) => button.click());
        await expect(peerAnswer).toHaveValue(text);
        await expect(peerAnswer).toBeDisabled();
        await expect(answer).toHaveValue(text);
        await peer.close();
      }
      const accepted = ["vary", "repair", "retain"].includes(stage);
      await expect(result).toHaveAttribute(
        "data-result",
        accepted ? "accepted" : "unscored",
      );
      if (!accepted) {
        await expect(result).toContainText("بدون نمره");
        await expect(repair).toHaveText("ویرایش پاسخم");
      }
    }
    await expect(next).toHaveCount(0);
    await visible(finish, "finish after review");
    await finish.click();
    await expect(page).toHaveURL(base + "/");
    await expect(link).toBeVisible({ timeout: 20000 });
    if (width === 390) {
      const retired = i
        ? "de.c.005.retrieve.98.cues-202611013.distinct-202611022.speaking"
        : "en.c.096.retrieve.98.cues-202611013.distinct-202611022.speaking";
      await page.goto(base + "/practice?task=" + retired);
      const preview = page.locator(".task-panel .task-prompt").first();
      await expect(preview).toBeVisible();
      const instruction = (await preview.innerText()).trim();
      assert.doesNotMatch(instruction, /\b(write|schreibe)\b/i);
      await page
        .getByRole("button", {
          name: /Continue with the updated exercise|Mit der neuen Übung fortfahren/,
        })
        .click();
      await expect(question).toHaveText(instruction, { useInnerText: true });
    }
    console.log(
      lesson.id,
      width,
      { exampleY, repairY },
      "saved, resumed, finished",
    );
  } finally {
    await ctx.close();
  }
}
// The browser may keep a document in its back/forward cache after pagehide
// has released the practice lock. Exercise both outcomes deterministically.
async function restoredPractice(i) {
  const language = i ? "de" : "en";
  const base = new URL(
    process.argv[2 + i] || "http://127.0.0.1:" + (i ? 3210 : 3202),
  ).origin;
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  try {
    await ctx.route("**/*", (route) =>
      new URL(route.request().url()).origin === base &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    const first = await ctx.newPage();
    const peer = await ctx.newPage();
    for (const p of [first, peer]) {
      p.on("pageerror", (e) => errors.push([language, "restore", e.message]));
    }
    const answer = first.locator("#practice-response");
    const key = "automaticity:v2:" + language + ":session";
    const transition = (name) =>
      first.evaluate((type) => {
        window.dispatchEvent(
          new PageTransitionEvent(type, { persisted: true }),
        );
      }, name);
    await first.goto(base + "/practice");
    await answer.fill("Before navigation");
    await transition("pagehide");
    await peer.goto(first.url());
    const newer = "Saved in another tab";
    await peer.locator("#practice-response").fill(newer);
    await transition("pageshow");
    await expect(answer).toHaveValue(newer, { timeout: 20000 });
    await expect(answer).toBeDisabled();
    await peer.close();
    await first.reload();
    await expect(answer).toBeEditable({ timeout: 20000 });
    await expect(answer).toHaveValue(newer);
    await first.evaluate((name) => {
      const save = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, value) {
        if (k === name) throw new DOMException("Full", "QuotaExceededError");
        return save.call(this, k, value);
      };
    }, key);
    const unsaved = "Keep this available to copy";
    await answer.fill(unsaved);
    await expect(first.locator("#practice-error")).not.toBeEmpty();
    await transition("pagehide");
    await transition("pageshow");
    await expect(first.locator("[data-practice-reload]")).toBeVisible();
    await expect(answer).toHaveValue(unsaved);
    await expect(answer).toHaveJSProperty("readOnly", true);
    assert.equal(
      await first.evaluate(
        (name) => JSON.parse(localStorage.getItem(name)).draft,
        key,
      ),
      newer,
    );
    console.log(
      language,
      "restored tab protected the newer draft and kept unsaved text available",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const width of [390, 1280, 320]) {
    const runs = await Promise.allSettled([walk(0, width), walk(1, width)]);
    for (const [i, r] of runs.entries())
      if (r.status === "rejected")
        errors.push([lessons[i].id, width, r.reason.message.slice(0, 230)]);
  }
  for (const i of [0, 1]) await restoredPractice(i);
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
