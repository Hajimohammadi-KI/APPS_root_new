import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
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
    await page.goto(base);
    const link = page.locator(".lh-primary[href*=task]");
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
    await expect(link).toBeVisible();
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
try {
  for (const width of [390, 1280, 320]) {
    const runs = await Promise.allSettled([walk(0, width), walk(1, width)]);
    for (const [i, r] of runs.entries())
      if (r.status === "rejected")
        errors.push([lessons[i].id, width, r.reason.message.slice(0, 230)]);
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
