import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const app = (name) =>
  createRequire(resolve(import.meta.dirname, "../Apps", name, "package.json"));
const { chromium, webkit, expect } = app("English/English-Automaticity")(
  "@playwright/test",
);
const axe = app("Deutsch/Deutsch-Automaticity").resolve("axe-core/axe.min.js");
const bases = process.argv.slice(2);
assert.equal(
  bases.length,
  2,
  "Pass the English and German app URLs, in that order.",
);

// Fresh profiles, synthetic answers and read-only routes keep learner records out of the audit.
async function exercise(browser, base, de, viewport) {
  const context = await browser.newContext({
    viewport,
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  try {
    await context.route("**/*", (route) =>
      ["GET", "HEAD"].includes(route.request().method()) &&
      new URL(route.request().url()).origin === new URL(base).origin
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript({ path: axe });
    page.setDefaultTimeout(16000);
    const visit = async (path) =>
      page.goto(new URL(path, base).href, {
        waitUntil: "networkidle",
        timeout: 50000,
      });
    const audit = async (selector) => {
      await expect(page.locator(selector)).toBeVisible();
      const result = await page.evaluate(async (selector) => {
        const { violations } = await window.axe.run(selector, {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        });
        return {
          overflow: Math.max(
            0,
            document.documentElement.scrollWidth - window.innerWidth,
          ),
          violations: violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target),
          ]),
        };
      }, selector);
      assert.deepEqual(
        result,
        { overflow: 0, violations: [] },
        base + " " + selector + " " + JSON.stringify(result),
      );
    };
    const enter = async (selector) => {
      const control = page.locator(selector);
      await expect(control).toBeEnabled();
      await control.focus();
      await page.keyboard.press("Enter");
    };
    const focus = async (selector) => {
      const target = page.locator(selector);
      await expect(target).toBeFocused();
      await expect(target).toBeInViewport();
    };
    await visit("/");
    await audit(".learning-home");
    await enter("[data-placement-later]");
    await focus("[data-placement-start]");
    await page.keyboard.press("Enter");
    await focus("[data-placement] dialog[open] h2");
    await audit("[data-placement] dialog[open]");
    await page.keyboard.press("Escape");
    await focus("[data-placement-start]");
    await visit("/coach");
    await audit(".daily-coach");
    await enter("[data-coach-form] [type=submit]");
    const written = "[data-response]";
    const spoken = "[data-conversation-response]";
    const verdict = "[data-verdict] h2";
    const submit = "[data-send]";
    const finish = "[data-conversation-send]";
    const checkEditor = async (field, button, question, text, heading) => {
      const box = page.locator(field);
      // Start with a real keystroke. A bulk fill during a focus transition
      // can send WebKit's first input to the previous focus owner.
      await box.focus();
      await expect(box).toBeFocused();
      await page.keyboard.press("x");
      await expect(box).toHaveValue("x");
      await enter(button);
      await focus(field);
      await expect(box).toHaveValue("x");
      await expect(box).toHaveAttribute("aria-invalid", "true");
      await expect(box).toHaveAttribute(
        "aria-describedby",
        question + " ac-validation",
      );
      await expect(page.locator("#ac-validation")).toBeVisible();
      await audit(".daily-coach");
      await box.fill(text);
      await expect(box).toHaveValue(text);
      await expect(page.locator("#ac-validation")).toHaveCount(0);
      await expect(box).toHaveAttribute("aria-describedby", question);
      await enter(button);
      await focus(heading);
      await audit(".daily-coach");
    };
    // Saving a new plan first focuses the session panel. Later turns
    // announce the question heading, which is checked separately below.
    await focus("#coach-focus");
    await checkEditor(
      written,
      submit,
      "ac-question",
      de
        ? "Dann wir können jetzt den Fehler finden."
        : "Then we the error can find now.",
      verdict,
    );
    await expect(page.locator("[data-verdict=error]")).toBeVisible();
    await enter("[data-advance]");
    await focus("#ac-question");
    await page
      .locator(written)
      .fill(
        de
          ? "Dann können wir jetzt den Fehler finden."
          : "Then we can now find the error.",
      );
    await enter(submit);
    await focus(verdict);
    await expect(page.locator("[data-verdict=match]")).toBeVisible();
    // A block above the next question can expand one frame after focus
    // moves. Simulate late layout without waiting for a particular font.
    await page.evaluate(() => {
      const resize = (event) => {
        if (event.target.id !== "conversation-question") return;
        document.removeEventListener("focusin", resize);
        const heading = event.target;
        requestAnimationFrame(() => {
          heading.style.marginBlockStart = window.innerHeight + 10 + "px";
          heading.dataset.resized = "true";
        });
      };
      document.addEventListener("focusin", resize);
    });
    await enter("[data-advance]");
    await page
      .locator("#conversation-question[data-resized]")
      .waitFor({ state: "attached" });
    await focus("#conversation-question");
    // Explicit scrolling wins even if the question still has keyboard focus.
    await page.evaluate(async () => {
      window.dispatchEvent(new WheelEvent("wheel", { deltaY: -500 }));
      window.scrollTo({ top: 0, behavior: "instant" });
      for (let frame = 0; frame < 4; frame++)
        await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    await expect(page.locator("#conversation-question")).toBeFocused();
    await expect(page.locator("#conversation-question")).not.toBeInViewport();
    await page.locator("#conversation-question").evaluate((heading) => {
      heading.style.removeProperty("margin-block-start");
      delete heading.dataset.resized;
    });
    await checkEditor(
      spoken,
      finish,
      "conversation-question",
      de
        ? "Ich bin unsicher, ob die Daten reichen."
        : "I am not sure whether we have enough data.",
      "[data-free-review] h2",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      browser.browserType().name(),
      viewport.width,
      de ? "DE" : "EN",
      "placement, keyboard recovery, coach feedback, reflow and axe",
    );
  } finally {
    await context.close();
  }
}

// These are browser checks. A physical tablet and human screen-reader tasks remain separate evidence.
for (const [type, viewport] of [
  [chromium, { width: 320, height: 780 }],
  [webkit, { width: 820, height: 1180 }],
]) {
  const browser = await type.launch();
  try {
    await Promise.all(
      bases.map((base, index) =>
        exercise(browser, base, index === 1, viewport),
      ),
    );
  } finally {
    await browser.close();
  }
}
