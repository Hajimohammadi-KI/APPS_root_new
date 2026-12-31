import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
// Several instructions live in nested disclosures to keep the practice
// action on screen. Exercise their summaries instead of assuming they start open.
async function reveal(panel) {
  await expect(panel).toBeAttached({ timeout: 20000 });
  const closed = panel.locator("xpath=ancestor::details[not(@open)]");
  for (let count = await closed.count(); count > 0; count--) {
    await closed.first().locator(":scope > summary").click();
    await expect(closed).toHaveCount(count - 1);
  }
  await expect(panel).toBeVisible();
  if (
    await panel.evaluate(
      (node) => node instanceof HTMLDetailsElement && !node.open,
    )
  )
    await panel.locator(":scope > summary").click();
  await expect(panel).toBeVisible();
}

async function routeHelp(page) {
  const help = page.locator("[data-persian-route-guide]");
  await reveal(help);
  await expect(help).toHaveAttribute("dir", "rtl");
  await expect(help.locator("ol > li").first()).toBeVisible();
  // In the header the title is part of the panel. In the page it is
  // already in the summary, so the duplicate panel title is hidden.
  await expect(
    help.locator(".guide-topic:visible, .guide-panel-title:visible").first(),
  ).toBeVisible();
}
const results = [];

try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    const pack = await (
      await fetch(`${base}/learning-core/curriculum-${language}.json`)
    ).json();
    const unit = pack.units.find((row) => row.learningCycle);
    assert.ok(unit, `${language}: no learning cycle`);
    const taskId = unit.learningCycle.steps.find(
      (row) => row.stage === "retrieve",
    )?.taskId;
    assert.ok(taskId, `${language}: no retrieval task`);
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 950 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        await page.goto(base, { waitUntil: "networkidle" });
        await expect(page.locator(".lh-days time")).toHaveCount(7);
        await routeHelp(page);
        await expect(page.locator(".guide-panel-title")).toHaveText(
          "از اینجا شروع کن",
        );
        const seed = await page.evaluate((lang) => {
          const now = new Date().toISOString();
          const key = `calendar-fixture-${lang}`;
          const storageKey = "automaticity:learning-evidence:v1";
          const original = localStorage.getItem(storageKey);
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              schemaVersion: "1.0.0",
              contentUnits: [{ id: key, language: lang }],
              dailyPlans: [],
              responses: [
                {
                  id: `${key}:response`,
                  contentUnitId: key,
                  submittedAt: now,
                  inputText: "Recorded conversation response.",
                },
              ],
              evidence: [],
              events: [],
            }),
          );
          return original;
        }, language);
        await page.reload({ waitUntil: "networkidle" });
        await expect(
          page.locator(".lh-days li").last().locator(".lh-day-count"),
        ).toHaveText("۱");
        await page.evaluate((original) => {
          const key = "automaticity:learning-evidence:v1";
          if (original === null) localStorage.removeItem(key);
          else localStorage.setItem(key, original);
        }, seed);

        await page.goto(`${base}/practice?task=${encodeURIComponent(taskId)}`, {
          waitUntil: "networkidle",
        });
        await reveal(page.locator(".practice-task-steps"));
        await expect(page.locator(".practice-task-steps")).toContainText(
          "از من چه پاسخی خواسته شده؟",
        );
        await reveal(page.locator(".learning-cycle-goals"));
        await expect(page.locator(".learning-cycle-goals[open]")).toBeVisible();
        await reveal(page.locator(".practice-stage-options"));
        await expect(
          page.locator(".practice-stage-options[open]"),
        ).toBeVisible();
        const response = page.locator("#practice-response");
        await response.fill(
          language === "de" ? "Ich bin Studentin." : "I am ready.",
        );
        await reveal(page.locator(".support-language-guide"));
        await page
          .locator(".support-language-guide select")
          .selectOption(language);
        await expect(page.locator(".practice-task-steps")).toHaveCount(0);
        await expect(response).toHaveValue(
          language === "de" ? "Ich bin Studentin." : "I am ready.",
        );
        await reveal(page.locator(".support-language-guide"));
        await page.locator(".support-language-guide select").selectOption("fa");
        await reveal(page.locator(".practice-task-steps"));
        await expect(response).toHaveValue(
          language === "de" ? "Ich bin Studentin." : "I am ready.",
        );

        await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
        await reveal(page.locator(".studio-persian-task-guide"));
        await routeHelp(page);
        await expect(page.locator(".studio-step-picker")).toContainText(
          "پاسخ بده",
        );
        await page.goto(
          language === "de" ? `${base}/automatik` : `${base}/flashcards`,
          { waitUntil: "networkidle" },
        );
        await routeHelp(page);
        if (language === "de") {
          await expect(
            page.locator(".automatik-persian-exercise-guide"),
          ).toHaveCount(3);
          await page
            .getByRole("button", { name: /2\. Automatisieren/ })
            .click();
          await expect(
            page.getByRole("region", { name: "راهنمای فارسی نوشتن" }),
          ).toBeVisible();
          await page.getByRole("button", { name: /3\. Frei sprechen/ }).click();
          await expect(
            page.getByRole("region", { name: "راهنمای فارسی گفتن" }),
          ).toBeVisible();
        }
        await page.goto(
          language === "de" ? `${base}/lehrkraft` : `${base}/teacher`,
          { waitUntil: "networkidle" },
        );
        // Guest profiles must reach sign-in. The authenticated teacher
        // guide runs separately in verify-language-end-to-end --handoff.
        await expect(page).toHaveURL(/\/staff(?:\?|$)/u);
        const pages = language === "de" ? ["heute", "grammatik"] : ["daily", "grammar"];
        for (const route of pages) {
          await page.goto(`${base}/${route}`, { waitUntil: "networkidle" });
          const host = page.locator(".native-language-guide-host");
          await expect(host.locator(":scope > .support-language-copy")).toBeVisible();
          const guide = host.locator(".support-language-guide");
          await reveal(guide);
          await expect(guide.locator(".support-language-copy")).toBeVisible();
        }
        assert.deepEqual(errors, [], `${language} ${width}px page errors`);
        results.push(
          `${language} ${width}px: calendar, Persian practice, studio, daily and grammar passed`,
        );
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

console.log(results.join("\n"));
