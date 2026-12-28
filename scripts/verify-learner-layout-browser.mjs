import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const routes = JSON.parse(
  await readFile(resolve(root, "shared/navigation-config.json"), "utf8"),
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

async function review(language, base, width, height) {
  const config = routes[language];
  const context = await browser.newContext({
    viewport: { width, height },
    serviceWorkers: "block",
  });
  // The flow only needs local static content. No learner or provider submissions.
  await context.route("**/*", (route) => {
    const request = route.request();
    return new URL(request.url()).origin === new URL(base).origin &&
      ["GET", "HEAD"].includes(request.method())
      ? route.continue()
      : route.abort();
  });
  const page = await context.newPage();
  const label = `${language}/${width}`;
  page.on("pageerror", (e) => problems.push(`${label} ${e.message}`));
  try {
    let rail;
    for (const { href } of [
      ...config.main,
      { href: config.settings },
      config.more[0],
    ]) {
      const id = label + href;
      await page.goto(new URL(href, base).href, {
        waitUntil: "domcontentloaded",
      });
      await page
        .locator(
          "header:is(.topbar,.app-topbar,.german-app-topbar,.standalone-learning-header)",
        )
        .first()
        .waitFor();
      if (href === "/") {
        const action = page.locator(".lh-primary");
        await expect(action).toHaveAttribute("href", /task=/);
        const box = await action.boundingBox();
        check(
          box && box.y + box.height <= height && box.height >= 44,
          id + " continue action must fit before scrolling",
        );
        check(
          (await page.locator(".lh-days time").count()) === 7,
          id + " missing daily activity",
        );
        // On a fresh profile the weekly activity disclosure stays closed.
        // Check the language the learner actually sees after opening it.
        const calendar = page.locator(".lh-week-preview");
        await expect(calendar).toHaveCount(1);
        const weeklyToggle = calendar.locator("summary");
        await weeklyToggle.press("Enter");
        const note = calendar.locator("#lh-activity-note");
        await expect(note).toBeVisible();
        const support = await calendar.getAttribute("lang");
        const activity = {
          en: /These numbers show practice activity/,
          de: /Diese Zahlen zeigen Übungsaktivität/,
          fa: /این عددها فقط میزان تمرین را نشان می‌دهند/,
        };
        await expect(note).toHaveText(activity[support]);
        await expect(page.getByText(activity[support])).toHaveCount(1);
        await expect(page.locator("#lh-activity-note")).toHaveCount(1);
        await weeklyToggle.press("Enter");
        const guide = page.locator("[data-persian-route-guide]");
        await guide.locator("summary").press("Enter");
        await expect(guide.locator("a")).toBeVisible();
        await expect(guide.locator("a")).toBeInViewport();
        await guide.locator("summary").press("Enter");
      }
      if (href === config.main[4].href) {
        const summary = page.locator("[data-practice-summary]");
        await expect(summary).toBeVisible();
        check(
          (await summary.locator("li strong").count()) === 3,
          id + " practice results aren't separated by assessment status",
        );
      }
      const tools = page
        .locator("header :is(.app-tools,.calm-header-tools) > summary")
        .first();
      await expect(tools).toBeVisible();
      const visible = await tools.evaluate((node) => {
        const r = node.getBoundingClientRect();
        return (
          r.height >= 44 &&
          r.width >= 44 &&
          node.scrollWidth <= node.clientWidth + 1 &&
          node.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      });
      check(visible, id + " tools control obscured or undersized");
      if (width >= 1000) {
        const links = page.locator(
          "aside:is(.app-sidebar,.german-app-sidebar,.standalone-learning-sidebar) .learning-navigation > ul > li > a, .calm-primary-nav:visible > a",
        );
        await expect(links).toHaveCount(config.main.length);
        const boxes = await links.evaluateAll((anchors) =>
          anchors.map((a) => {
            const box = a.getBoundingClientRect();
            return [box.x, box.y, box.width, box.height];
          }),
        );
        rail ??= boxes;
        check(
          boxes.every(
            (box, i) =>
              box[3] >= 44 && box.every((n, k) => Math.abs(n - rail[i][k]) < 4),
          ),
          id + " inconsistent primary navigation",
        );
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      check(overflow <= 1, id + " horizontal overflow " + overflow);
      if (href === config.settings) {
        await tools.click({ timeout: 3000 });
        const panel = page.locator("header .app-tools-panel:visible").first();
        check(
          await panel.locator(".neuro-ruler-toggle span").isVisible(),
          id + " missing reading ruler label",
        );
        check(
          await panel.evaluate(
            (element) =>
              element.scrollWidth <= element.clientWidth + 1 &&
              [
                ...element.querySelectorAll(
                  ":scope > button,.neuro-reader-controls button,.install-app-controls button",
                ),
              ].every((button) => {
                const box = button.getBoundingClientRect();
                return !box.width || (box.width >= 44 && box.height >= 44);
              }),
          ),
          id + " tools need accessible touch targets",
        );
        check(
          await page
            .locator("[data-native-language-select]")
            .first()
            .isVisible(),
          id + " cannot open language tools",
        );
      }
    }
    console.log(label, "checked 7 learner screens");
  } finally {
    await context.close();
  }
}

try {
  for (const [width, height] of [
    [360, 740],
    [1280, 900],
    [768, 1024],
  ]) {
    await Promise.all([
      review("en", process.argv[2] ?? "http://127.0.0.1:3202", width, height),
      review("de", process.argv[3] ?? "http://127.0.0.1:3210", width, height),
    ]);
  }
  if (problems.length) throw new Error(problems.join("\n"));
} finally {
  await browser.close();
}
