import { createRequire } from "node:module";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const { chromium, webkit, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
// Use empty profiles and read-only routes so even a production smoke check cannot submit private learning data.
async function exercise(type, base, language) {
  const de = language === "de";
  const browser = await type.launch();
  try {
    const context = await browser.newContext({
      serviceWorkers: "block",
      viewport: { width: 375, height: 812 },
    });
    const errors = [];
    await context.route("**/*", (route) =>
      ["GET", "HEAD"].includes(route.request().method()) &&
      new URL(route.request().url()).origin === new URL(base).origin
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(14000);
    await page.goto(new URL("/coach", base).href, {
      waitUntil: "networkidle",
      timeout: 50000,
    });
    await page.locator("[data-coach-form] [type=submit]").click();
    const coach = page.locator("[data-adaptive-coach]");
    const box = coach.locator("[data-response]");
    const next = coach.locator("[data-next]");
    const advance = coach.locator("[data-advance]");
    const focus = coach.locator("[data-focus-toggle]");
    await expect(focus).toBeChecked();
    await expect(page.locator(".dc-heading button")).toBeVisible();
    const distance = await box.evaluate(
      (el) =>
        el.getBoundingClientRect().top -
        el.closest("[data-adaptive-coach]").getBoundingClientRect().top,
    );
    assert.ok(distance < 800, language + " response " + distance);
    await focus.uncheck();
    await page.reload({ waitUntil: "networkidle" });
    await expect(focus).not.toBeChecked();
    await focus.check();
    const send = async (value) => {
      await box.fill(value);
      await coach.locator("[data-send]").click();
    };
    await send("x");
    await expect(coach.locator("#ac-validation")).toBeVisible();
    await expect(box).toHaveValue("x");
    await expect(advance).toBeDisabled();
    const answer = de
      ? "Dann können wir jetzt den Fehler finden."
      : "Then we can now find the error.";
    await send(
      de
        ? "Dann wir können jetzt den Fehler finden."
        : "Then we the error can find now.",
    );
    await expect(coach.locator("[data-verdict=error]")).toContainText(answer);
    await advance.click();
    await expect(coach).not.toContainText(answer);
    await send(answer);
    await expect(coach.locator("[data-verdict=match]")).toBeVisible();
    await advance.click();
    const free = coach.locator("[data-conversation-response]");
    await free.fill(
      de
        ? "Ich bin unsicher, ob die Daten reichen."
        : "I am not sure whether we have enough data.",
    );
    await coach.locator("[data-conversation-send]").click();
    await next.click();
    await expect(coach.locator("#conversation-question")).toContainText(
      de ? "klären" : "clarify",
    );
    await free.fill(
      de
        ? "Ich weiß nicht, was sollte ich machen."
        : "I don't know what should I do.",
    );
    await coach.locator("[data-conversation-send]").click();
    const suggestion = coach.locator("[data-writing-advice]");
    await expect(suggestion).toContainText(
      de ? "was ich machen sollte" : "what I should do",
    );
    await suggestion.locator("button").click();
    // The response and its rule are separate quotations. Neither may leak during recall.
    const prompts = coach.locator("[data-free-review] > .ac-quote");
    await expect(prompts).toHaveCount(2);
    await expect(
      coach.locator("[data-free-review] > .ac-quote:visible"),
    ).toHaveCount(0);
    await suggestion
      .locator("textarea")
      .fill(
        de
          ? "Ich weiß nicht, was ich machen sollte."
          : "I don't know what I should do.",
      );
    await suggestion.locator("button").click();
    // Reproduce a fast learner focusing the new answer before the scheduled
    // scroll runs. The coach must not steal focus or lose the first keystroke.
    await page.evaluate(() => {
      const area = document.querySelector("[data-adaptive-coach]");
      const observer = new MutationObserver(() => {
        const input = area.querySelector("[data-response]");
        if (!input) return;
        observer.disconnect();
        input.focus();
      });
      observer.observe(area, { childList: true, subtree: true });
    });
    await advance.click();
    await expect(box).toBeVisible();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(true)),
          ),
        ),
    );
    await expect(box).toBeFocused({ timeout: 1500 });
    await send(
      de ? "Dann knnen wir den Fehler finden." : "Then we can find the eror.",
    );
    await expect(coach.locator("[data-verdict=unrated]")).toBeVisible();
    await suggestion.locator("button").click();
    await expect(coach.locator(".ac-pair")).toBeHidden();
    const attempts = await page.evaluate(
      (l) =>
        JSON.parse(
          localStorage.getItem("automaticity:v2:" + l + ":daily-coach"),
        ).training.attempts,
      language,
    );
    assert.deepEqual(
      attempts.map((a) => a.outcome),
      ["error", "match", "unrated", "unrated", "unrated"],
    );
    assert.ok(!JSON.stringify(attempts).includes("should I do"));
    assert.deepEqual(errors, []);
    console.log(
      language,
      type.name(),
      "coach interaction passed, response offset",
      distance,
    );
  } finally {
    await browser.close();
  }
}
for (const type of [chromium, webkit])
  await Promise.all(
    bases.map((url, i) => exercise(type, url, i ? "de" : "en")),
  );
