// node scripts/verify-quick-placement.mjs <English origin> <German origin>
// Only same-origin reads are allowed. All choices belong to fresh test contexts.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const origins = process.argv.slice(2).map((value) => new URL(value).origin);
assert.equal(origins.length, 2, "Supply the English and German origins");
const timeout = 20000;

async function run(lang, origin, browser, profile) {
  const context = await browser.newContext({
    ...devices[profile],
    serviceWorkers: "block",
    timezoneId: "Europe/Berlin",
  });
  try {
    const errors = [];
    await context.route("**/*", (route) => {
      const request = route.request();
      if (new URL(request.url()).origin !== origin) return route.abort();
      if (["GET", "HEAD"].includes(request.method())) return route.continue();
      errors.push("Unexpected write during local placement");
      return route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(timeout);
    page.setDefaultNavigationTimeout(45000);
    await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 22, 12)));
    const prefix = "automaticity:v2:" + lang + ":";
    const go = (path) => page.goto(origin + path, { waitUntil: "networkidle" });
    const section = page.locator("[data-placement]");
    const field = (name) => section.locator("[data-placement-" + name + "]");
    const dialog = section.locator("dialog");
    const result = field("result");
    const open = async () => {
      await field("start").click();
      await expect(dialog).toBeVisible({ timeout });
      assert.equal(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        true,
        "Dialog overflows on " + profile,
      );
    };
    const answer = async (option) => {
      await expect(field("question")).toBeVisible();
      await expect(field("question")).toHaveAttribute("dir", "ltr");
      await expect(field("option")).toHaveCount(4);
      await expect(field("answer")).toHaveCount(0);
      await expect(field("next")).toBeDisabled();
      const button = section.locator(
        '[data-placement-option="' + option + '"]',
      );
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await field("next").click();
    };
    const read = (suffix) =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)),
        prefix + suffix,
      );
    const evidence = () =>
      page.evaluate(
        (prefix) => ({
          choice: localStorage.getItem(prefix + "choice"),
          level: localStorage.getItem(prefix + "level"),
          coach: localStorage.getItem(prefix + "daily-coach"),
          events: Object.keys(localStorage)
            .filter((key) => key.startsWith(prefix + "event:"))
            .sort(),
        }),
        prefix,
      );

    await go("/");
    await expect(field("later")).toBeVisible({ timeout });
    await page.evaluate((prefix) => {
      localStorage.setItem(prefix + "level", "B2");
      localStorage.setItem(
        prefix + "choice",
        JSON.stringify({
          version: 1,
          level: "B2",
          updatedAt: "2026-12-22T11:00:00Z",
        }),
      );
    }, prefix);
    const initial = await evidence();
    await field("later").click();
    await expect(field("later")).toHaveCount(0);
    await expect(field("start")).toBeVisible();
    assert.equal((await read("placement")).later, true);
    assert.deepEqual(await evidence(), initial);

    // Missing the first two probes should lead directly to a final A1 item.
    await open();
    const first = await field("question").innerText();
    await answer(0);
    const second = await field("question").innerText();
    assert.notEqual(first, second);
    await field("close").click();
    await expect(dialog).toBeHidden();
    assert.deepEqual((await read("placement")).pending.answers, [0]);
    await go("/coach");
    await open();
    await expect(field("question")).toHaveText(second);
    await answer(1);
    await answer(0);
    await expect(result).toBeVisible();
    await expect(field("question")).toHaveCount(0);
    await expect(section.locator("[data-placement-answer=error]")).toHaveCount(
      3,
    );
    assert.deepEqual((await read("placement")).completed.answers, [0, 1, 0]);
    assert.deepEqual(await evidence(), initial);
    // Independent writing must not reveal a model early or upload, grade or persist arbitrary text.
    await field("probe-open").click();
    await expect(field("probe-example")).toHaveCount(0);
    await expect(field("probe-compare")).toBeDisabled();
    await field("probe").fill("   ");
    await expect(field("probe-compare")).toBeDisabled();
    // A single placeholder must not reveal the writing model before retrieval.
    for (const placeholder of ["x", "!!!", "one one"]) {
      await field("probe").fill(placeholder);
      await expect(field("probe-compare")).toBeDisabled();
      await expect(field("probe-example")).toHaveCount(0);
    }
    await field("probe").fill("A private attempt");
    await field("probe-compare").click();
    await expect(field("probe-example")).toBeVisible();
    assert.equal(
      JSON.stringify(await read("placement")).includes("A private attempt"),
      false,
    );
    assert.deepEqual(await evidence(), initial);
    const topic =
      lang === "en"
        ? "Articles a/an/the"
        : "bestimmter und unbestimmter Artikel";
    const target = new URL(
      await field("practice").getAttribute("href"),
      origin,
    );
    assert.equal(target.pathname, "/practice");
    assert.equal(target.searchParams.get("topic"), topic);
    assert.equal(target.searchParams.get("level"), "A1");
    await field("practice").click();
    const lesson = page.locator("#practice-root .worksheet-lesson-title");
    await expect(lesson).toBeVisible({ timeout });
    await expect(lesson).toHaveText(topic);

    // The coach can use the hint without turning recognition into mastery.
    await go("/coach");
    await page.locator("[data-coach-form] [type=submit]").click();
    await expect(
      page.locator("[data-adaptive-coach] [data-response]"),
    ).toBeVisible({ timeout });
    const coach = await read("daily-coach");
    // Confirm an exact first task rather than a broad skill that can change with bank order.
    assert.equal(coach.placementSkill, lang + "-article-study");
    assert.equal(coach.training?.attempts?.length ?? 0, 0);
    const beforeRetry = await evidence();
    assert.equal(beforeRetry.level, initial.level);
    assert.equal(beforeRetry.choice, initial.choice);
    await open();
    await field("retry").click();
    await expect(field("question")).not.toHaveText(first);
    for (const pick of [0, 1, 2, 2]) await answer(pick);
    await expect(result).toBeVisible();
    await expect(result).toContainText("C1–C2");
    await expect(
      section.locator("[data-placement-answer=correct]"),
    ).toHaveCount(4);
    assert.deepEqual(await evidence(), beforeRetry);

    // Declining to guess must not count as errors or imply a level.
    await field("retry").click();
    for (let i = 0; i < 3; i++) await answer("unsure");
    await expect(result).toBeVisible();
    await expect(
      section.locator("[data-placement-answer=unknown]"),
    ).toHaveCount(3);
    await expect(section.locator("[data-placement-answer=error]")).toHaveCount(
      0,
    );
    await expect(result).not.toContainText(/[ABC]1–[ABC]2/);
    assert.deepEqual((await read("placement")).completed.answers, [
      null,
      null,
      null,
    ]);
    assert.deepEqual(await evidence(), beforeRetry);
    assert.deepEqual(errors, []);
    console.log(
      lang,
      profile,
      "placement defer, resume, targeted lesson, coach hint, retakes and unchanged evidence passed",
    );
  } finally {
    await context.close();
  }
}

for (const [engine, profile] of [
  [chromium, "Desktop Chrome"],
  [webkit, "iPhone 13"],
]) {
  const browser = await engine.launch();
  try {
    for (const [i, origin] of origins.entries())
      await run(i ? "de" : "en", origin, browser, profile);
  } finally {
    await browser.close();
  }
}
