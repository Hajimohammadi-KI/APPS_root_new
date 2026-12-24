// Install from public GETs, then exercise the cached pages and local-only responses.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
async function check(language, base, width) {
  const ctx = await browser.newContext({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  try {
    const page = await ctx.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(15000);
    await page.goto(base + "/");
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      null,
      { timeout: 60000 },
    );
    await ctx.setOffline(true);
    const pack = await page.evaluate(async (lang) => {
      const response = await fetch(
        "/learning-core/curriculum-" + lang + ".json",
      );
      return response.json();
    }, language);
    const produce = pack.units
      .find((row) => row.id === language + ".c.001")
      .learningCycle.steps.find((step) => step.stage === "produce");
    const [draft, expected] =
      language === "en"
        ? [
            "She go to school every morning.",
            "She goes to school every morning.",
          ]
        : [
            "Ich fahre mit den Bus zur Arbeit.",
            "Ich fahre mit dem Bus zur Arbeit.",
          ];
    await page.goto(
      base + "/practice?task=" + encodeURIComponent(produce.taskId),
    );
    const field = page.locator("#practice-response");
    await field.fill(draft);
    await page.locator(".task-panel form button[type=submit]").click();
    const next = page.locator('[data-lesson-next="repair"]');
    const sentence = page.locator(".correction-sentence");
    await expect(sentence).toHaveText(expected);
    await expect(next).toBeVisible();
    assert.ok(
      (await sentence.boundingBox()).y < (await next.boundingBox()).y,
      "Show the correction before the next exercise",
    );
    const why = page.locator("[data-practice-explanation]");
    await expect(why).toBeVisible();
    await expect(why).toContainText(/\p{Script=Arabic}/u);
    assert.ok((await why.boundingBox()).y < (await next.boundingBox()).y);
    await expect(next).toContainText("جملهٔ جدید");
    await expect(field).toHaveValue(draft);
    await expect(page.locator(".lesson-result")).toHaveAttribute(
      "data-result",
      "unscored",
    );
    await page.locator("[data-repair-action]").click();
    await expect(field).toHaveValue(draft);
    await field.fill(expected);
    await page.locator(".task-panel form button[type=submit]").click();
    await expect(next).toContainText("جملهٔ جدید");
    await expect(page.locator("[data-practice-explanation]")).toHaveCount(0);
    await next.click();
    await expect(field).toBeEnabled();
    await expect(field).toHaveValue("");
    if (language === "de") {
      for (const [unitId, answer] of [
        ["de.c.001", "Sie sind müde."],
        ["de.c.016", "Sie sind gestern nach Hause gegangen."],
        ["de.c.111", "Sie lassen ihre Haare schneiden."],
      ]) {
        const unit = pack.units.find((row) => row.id === unitId);
        const item = unit.tasks.find(
          (row) =>
            row.acceptedAnswers.includes(answer) &&
            !unit.retiredTasks.some((old) => old.taskId === row.id),
        );
        assert.ok(item, answer);
        await page.goto(base + "/practice?task=" + encodeURIComponent(item.id));
        await field.fill(answer);
        await page.locator(".task-panel form button[type=submit]").click();
        await expect(page.locator(".lesson-result")).toHaveAttribute(
          "data-result",
          "accepted",
        );
        await expect(page.locator("[data-lesson-next]")).toBeVisible();
      }
    }
    const pages =
      language === "en"
        ? [
            "/progress",
            "/errors",
            "/resources",
            "/flashcards",
            "/integrated-skills",
            "/library",
            "/privacy",
            "/offline",
          ]
        : [
            "/fortschritt",
            "/fehler",
            "/wiederholungen",
            "/ressourcen",
            "/audio",
            "/fertigkeiten",
            "/privacy",
          ];
    for (const path of pages) {
      const response = await page.goto(base + path, { waitUntil: "load" });
      assert.ok(response.fromServiceWorker(), path);
      await expect(page.locator("body")).not.toContainText(
        /Checking saved learning data|Gespeicherte Lerndaten werden geprüft|Application error|This page couldn.t load|Du bist gerade offline/,
      );
      if (path === "/offline")
        await expect(
          page.getByText("You are offline", { exact: true }),
        ).toBeVisible();
      else await expect(page.locator("main h1").first()).toBeVisible();
      assert.deepEqual(errors, [], path);
    }
    console.log(
      language,
      width,
      pages.length,
      "offline pages, corrections, editing and navigation passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const [index, language] of ["en", "de"].entries()) {
    const origin = new URL(
      process.argv[index + 2] || "http://127.0.0.1:" + (index ? 3210 : 3202),
    ).origin;
    for (const width of [375, 1280]) await check(language, origin, width);
  }
} finally {
  await browser.close();
}
