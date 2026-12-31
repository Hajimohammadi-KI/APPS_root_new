import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const failures = [];

async function check(language, base, width) {
  const origin = new URL(base).origin;
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
  const mobile = width < 900;
  const viewport = { width, height: mobile ? 812 : 768 };
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const mark = (condition, message) => {
    if (!condition) failures.push(`${language} ${width}: ${message}`);
  };
  try {
    await context.route("**/*", (route) => {
      const request = route.request();
      return new URL(request.url()).origin === origin &&
        ["GET", "HEAD"].includes(request.method())
        ? route.continue()
        : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    page.on("pageerror", (error) => mark(false, error.message));
    const checkBrand = async (container, screen) => {
      const home = container.locator('a[href="/"][aria-label]').first();
      const icon = home.locator('[aria-hidden="true"]').first();
      mark(
        (await home.isVisible()) &&
          (await icon.isVisible()) &&
          (await icon.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            return (
              rect.width >= 44 &&
              rect.height >= 44 &&
              getComputedStyle(node).backgroundImage.includes("/icons/")
            );
          })),
        `${screen} is missing the illustrated home link`,
      );
      await expect(container.locator('a[aria-current="page"]')).toHaveCount(1);
      mark(
        await container.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        `${screen} menu overflows`,
      );
    };
    await page.goto(origin);
    const start = page.locator(".lh-primary[href*=task]");
    // The accessible starter is ready while the full catalog is still downloading.
    await expect(page.locator(".lh-primary")).toBeVisible();
    await expect(start).toBeVisible({ timeout: 20000 });
    if (mobile) {
      const trigger = page.getByRole("button", {
        name: language === "en" ? "Open navigation" : "Navigation öffnen",
      });
      await trigger.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await checkBrand(dialog, "Home");
      const close = dialog.getByRole("button", {
        name: language === "en" ? "Close navigation" : "Navigation schließen",
      });
      mark(await close.isVisible(), "no close control inside the dialog");
      if (await close.isVisible()) await close.press("Enter");
      else await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await trigger.click();
      await expect(dialog).toBeVisible();
      await page.setViewportSize({ width: 1100, height: 812 });
      await expect(
        page.locator("aside:visible .learning-navigation").first(),
      ).toBeVisible();
      await expect(dialog).toBeHidden();
      // Desktop CSS can hide the dialog one frame before the media query
      // clears its state. Require the trigger itself to close and lose its
      // expanded state before crossing back to the phone breakpoint.
      const state = page.locator(
        language === "en"
          ? "#mobile-menu-trigger"
          : "button[aria-controls=german-mobile-menu-panel]",
      );
      await expect(state).toHaveAttribute("aria-expanded", "false");
      await page.setViewportSize(viewport);
      await expect(trigger).toBeVisible();
      mark(!(await dialog.isVisible()), "mobile dialog reopens after resizing");
      if (await dialog.isVisible()) await page.keyboard.press("Escape");
      await trigger.press("Enter");
      await dialog.locator("[data-pin-home-menu]").press("Enter");
      const pinned = page.locator("[data-pinned-home-navigation]");
      const unpin = pinned.locator("[data-unpin-home-menu]");
      await expect(pinned).toBeVisible();
      await expect(unpin).toBeFocused();
      await page.reload();
      await expect(unpin).toBeVisible();
      await expect(unpin).not.toBeFocused();
      await unpin.press("Enter");
      await expect(trigger).toBeFocused();
    } else {
      await checkBrand(page.locator("aside:visible").first(), "Home");
    }

    await start.click();
    const answer = page.locator("#practice-response");
    await expect(answer).toBeVisible();
    const positions = await page.evaluate(() => {
      const box = (selector) =>
        document.querySelector(selector).getBoundingClientRect();
      return {
        labelGap: Math.round(
          box('label[for="practice-response"]').right -
            box("#practice-response").right,
        ),
        phase: Math.round(box(".worksheet-phase-label").top + scrollY),
        prompt: Math.round(box("#practice-prompt").top + scrollY),
        submit: Math.round(
          box(".task-panel form button[type=submit]").bottom + scrollY,
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    console.log(language, width, positions);
    mark(
      Math.abs(positions.labelGap) <= 1,
      "Persian label misses the right edge",
    );
    mark(
      positions.phase < positions.prompt,
      "phase appears after the question",
    );
    mark(
      positions.submit <= viewport.height,
      "short answer action below the fold",
    );
    mark(positions.overflow <= 1, "lesson overflows");
    await expect(answer).toHaveAttribute("dir", "ltr");
    await expect(answer).toHaveAttribute("lang", language);
    if (width <= 390) {
      const aids = page.locator(".practice-independent-next + .toolbar button");
      const targets = await aids.evaluateAll((buttons) =>
        buttons.map((button) => {
          const box = button.getBoundingClientRect();
          return { top: box.top, height: box.height };
        }),
      );
      mark(
        targets.length === 3 &&
          targets.every((box) => box.height >= 44) &&
          new Set(targets.map((box) => box.top)).size <= 2,
        "short lesson help takes more than two rows or has small targets",
      );
    }
    mark(
      await page.locator('.practice-preparation[role="group"]').isVisible(),
      "named preparation controls lack a group role",
    );
    if (mobile) {
      const menu = page.locator(".calm-practice-nav");
      const toggle = menu.locator(":scope > summary");
      await toggle.press("Enter");
      await checkBrand(menu.locator(".calm-practice-nav-panel"), "Practice");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Escape");
      await expect(toggle).toBeFocused();
      await toggle.click();
      await answer.focus();
      mark(
        !(await menu.evaluate((el) => el.open)),
        "lesson menu stays open over the response",
      );
      if (await menu.evaluate((el) => el.open)) await toggle.press("Escape");
      if (width === 320) {
        await page.locator(".calm-header-tools > summary").click();
        await page.locator(".calm-header-tools select").selectOption(language);
        await page.reload();
        await expect(
          page.locator('label[for="practice-response"]'),
        ).toHaveAttribute("dir", "ltr");
        await expect(page.locator(".calm-header-tools select")).toHaveValue(
          language,
        );
        const bottom = await page
          .locator(".task-panel button[type=submit]")
          .evaluate(
            (button) => button.getBoundingClientRect().bottom + scrollY,
          );
        mark(
          bottom <= viewport.height,
          `check button ends at ${bottom} with native guidance`,
        );
      }
    } else {
      await checkBrand(page.locator(".calm-practice-sidebar"), "Practice");
    }
    if (width === 390) {
      if (language === "de") {
        const catalog = await (
          await page.request.get(origin + "/learning-core/curriculum-de.json")
        ).json();
        const lesson = catalog.units.find((row) => row.id === "de.c.001");
        const task = lesson.learningCycle.steps.find(
          (step) => step.stage === "retrieve",
        );
        await page.goto(
          origin + "/practice?task=" + encodeURIComponent(task.taskId),
        );
      }
      const wrong =
        language === "en" ? "I is ready for the lesson." : "Wir ist bereit.";
      const right =
        language === "en" ? "I am ready for the lesson." : "Wir sind bereit.";
      const submit = page.locator(".task-panel form button[type=submit]");
      const result = page.locator(".lesson-result");
      await answer.fill(wrong);
      await submit.click();
      await expect(result).toHaveAttribute("data-result", "grammar");
      await expect(result.locator("[data-practice-milestone]")).toBeVisible();
      await expect(page.locator("[data-lesson-next]")).toHaveCount(0);
      // Only the verdict heading carries the state icon. The optional explanation has its own headings.
      const stateCue = () =>
        result
          .locator("h3#lesson-result-title")
          .evaluate((h) => getComputedStyle(h, "::before").maskImage);
      const editCue = await stateCue();
      await result.locator("[data-repair-action]").click();
      await expect(answer).toHaveValue(wrong);
      await answer.fill(right);
      await submit.click();
      await expect(result).toHaveAttribute("data-result", "accepted");
      const successCue = await stateCue();
      mark(
        editCue !== "none" && successCue !== "none" && editCue !== successCue,
        "revision and acceptance have no distinct visual cues beyond color and text",
      );
    }
  } finally {
    await context.close();
  }
}

try {
  for (const width of [390, 320, 768, 1366]) {
    await Promise.all([
      check("en", process.argv[2] ?? "http://127.0.0.1:3202", width),
      check("de", process.argv[3] ?? "http://127.0.0.1:3210", width),
    ]);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
