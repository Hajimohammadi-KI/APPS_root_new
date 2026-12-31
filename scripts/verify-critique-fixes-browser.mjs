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
const results = [];
try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.setDefaultTimeout(20000);
      try {
        await page.goto(base, { waitUntil: "networkidle" });
        const levelLink = page.locator("a.lh-settings");
        await expect(levelLink).toHaveAttribute(
          "href",
          "/practice?options=1#practice-options",
        );
        await levelLink.click();
        const options = page.locator("#practice-options");
        await expect(options).toHaveAttribute("open", "");
        const level = options.getByRole("combobox", {
          name: language === "en" ? "Practice level" : "Übungsniveau",
        });
        await expect(level).toBeFocused();
        await level.selectOption("B1");
        await page.goto(base, { waitUntil: "networkidle" });
        await expect(levelLink).toContainText("B1");
        await context.close();
      } catch (error) {
        await context.close();
        throw error;
      }

      const testContext = await browser.newContext({
        viewport: { width, height: 844 },
        serviceWorkers: "block",
      });
      // These assertions exercise target-language repair labels. The complete
      // lesson check covers the default Persian labels in a separate context.
      await testContext.addInitScript((target) => {
        const key =
          target === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language";
        if (location.pathname === "/practice")
          localStorage.setItem(key, target);
        else localStorage.removeItem(key);
      }, language);
      const testPage = await testContext.newPage();
      testPage.on("pageerror", (error) => errors.push(error.message));
      testPage.setDefaultTimeout(20000);
      try {
        const pack = await (
          await testPage.request.get(
            `${base}/learning-core/curriculum-${language}.json`,
          )
        ).json();
        await testPage.goto(`${base}/practice`, { waitUntil: "networkidle" });
        const response = testPage.locator("#practice-response");
        await expect(response).toBeVisible();
        const taskId = new URL(testPage.url()).searchParams.get("task");
        const task = pack.units
          .flatMap((unit) => unit.tasks)
          .find((item) => item.id === taskId);
        assert.ok(
          task?.acceptedAnswers.length,
          `${language}: initial task has an accepted form`,
        );
        const correct = task.acceptedAnswers[0];
        const wrong =
          language === "en"
            ? correct.replace(/\bam\b/u, "are")
            : correct[0].toLowerCase() + correct.slice(1);
        assert.notEqual(wrong, correct);
        await response.fill(wrong);
        await testPage
          .locator("#practice-root form button[type=submit]")
          .click();
        const feedback = testPage.locator(".repair-guidance");
        await expect(feedback).toHaveAttribute(
          "data-feedback-category",
          "grammar",
        );
        await expect(feedback.locator("button")).toHaveCount(1);
        await expect(feedback.locator("button")).toHaveText(
          language === "en"
            ? "Revise my response"
            : "Meine Antwort überarbeiten",
        );
        await expect(
          testPage.getByRole("button", {
            name: "Repair before continuing",
            exact: true,
          }),
        ).toHaveCount(0);
        await feedback.locator("button").click();
        await expect(response).toHaveValue(wrong);
        await response.fill(correct);
        await testPage
          .locator("#practice-root form button[type=submit]")
          .click();
        const personal = testPage.locator(
          ".practice-independent-next button.primary",
        );
        await expect(personal).toBeVisible();
        await personal.click();
        const draft =
          language === "en"
            ? "Hello! I am Sam. We are ready."
            : "Ich bin Sam. Wir sind bereit.";
        await response.fill(draft);
        await testPage.reload({ waitUntil: "networkidle" });
        await expect(response).toHaveValue(draft);
        await testPage
          .locator("#practice-root form button[type=submit]")
          .click();
        await expect(feedback).toHaveAttribute(
          "data-feedback-category",
          "unscored",
        );
        await expect(feedback.locator("button")).toHaveText(
          language === "en" ? "Edit my response" : "Meine Antwort bearbeiten",
        );
        await expect(testPage.locator("#practice-root")).not.toContainText(
          /claim cues|reason cues|Behauptungssignale|Begründungssignale/u,
        );
        const stages = testPage.locator(".practice-stage-options");
        await expect(stages).not.toHaveAttribute("open", "");
        await expect(
          stages.getByRole("button", {
            name: /Next step in this topic|Nächster Schritt in diesem Thema/u,
          }),
        ).toHaveCount(0);
        await testPage.goto(
          `${base}/${language === "en" ? "progress" : "fortschritt"}`,
          { waitUntil: "networkidle" },
        );
        const summary = testPage.locator("[data-practice-summary]");
        await expect(summary).toContainText(
          language === "en" ? "1 unscored" : "1 ohne Bewertung",
        );
        await expect(summary).toContainText(
          language === "en" ? "0 need repair" : "0 offen zur Korrektur",
        );
        await testPage.goto(
          `${base}/${language === "en" ? "grammar" : "grammatik"}`,
          { waitUntil: "networkidle" },
        );
        await expect(
          testPage.locator("[data-library-progress-note]"),
        ).toBeVisible();
        await testPage.goto(`${base}/studio`, { waitUntil: "networkidle" });
        const guide = testPage.locator("details.studio-persian-task-guide");
        await expect(guide).toBeVisible();
        await expect(guide).not.toHaveAttribute("open", "");
        // The direct recording link is inside the skip option during rehearsal.
        const skip = testPage.locator("details.rehearsal-skip");
        await skip.locator("summary").press("Enter");
        await expect(skip).toHaveAttribute("open", "");
        const recording = skip.locator('a[href="#studio-recording"]');
        await expect(recording).toBeVisible();
        await recording.click();
        await expect(testPage.locator("#studio-recording")).toBeInViewport();
        await testPage.mouse.move(1, 1);
        await testPage.locator("#studio-recording textarea").focus();
        await expect(
          testPage.locator('[role="tooltip"].persian-word-help-card'),
        ).toHaveCount(0);
        assert.ok(
          await testPage.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          `${language}/${width}: no horizontal overflow`,
        );
        assert.deepEqual(errors, [], `${language}/${width}: no page errors`);
        results.push({
          language,
          width,
          checked:
            "level choice, wrong answer, repair, draft, unscored feedback, progress, library, Studio, keyboard",
        });
      } finally {
        await testContext.close();
      }
    }
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
