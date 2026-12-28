import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
// Notebook counts are private to staff. Replay the learner's test events
// through the real reducer and counter instead of exposing staff UI to check them.
function notebookPasses(pack, histories) {
  const counts = execFileSync(
    "bun",
    [
      "--no-install",
      "-e",
      `
      import { reduceAutomaticityEvents } from "./evidence.ts";
      import { notebookProgress } from "./notebook-practice.ts";
      const { pack, histories } = await Bun.stdin.json();
      const now = new Date().toISOString();
      console.log(JSON.stringify(histories.map(events => {
        const { attempts } = reduceAutomaticityEvents(events, pack.language, now);
        return notebookProgress(pack, attempts, { now }).passed;
      })));
      `,
    ],
    {
      cwd: resolve(
        import.meta.dirname,
        "../shared/learning-core/src/automaticity",
      ),
      input: JSON.stringify({ pack, histories }),
      encoding: "utf8",
    },
  );
  return JSON.parse(counts);
}
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = [];
try {
  for (const [language, base] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    const pack = await (
      await fetch(`${base}/learning-core/curriculum-${language}.json`)
    ).json();
    // Choose a current, checked item in the same catalog the page just loaded.
    const task = pack.units
      .flatMap((unit) =>
        unit.tasks.filter(
          (task) =>
            !unit.retiredTasks?.some((retired) => retired.taskId === task.id),
        ),
      )
      .find(
        (task) =>
          task.sourceId.startsWith("learner-notebook-") &&
          task.answerPolicy === "closed" &&
          task.modality === "writing" &&
          !task.constructionAssessment &&
          task.acceptedAnswers.length &&
          task.rejectedAnswers?.length,
      );
    assert.ok(task);
    // Exercise both the default Persian controls and an explicit target-language choice.
    const profiles = [390, 1280].flatMap((width) =>
      ["fa", language].map((support) => ({ width, support })),
    );
    for (const { width, support } of profiles) {
      const context = await browser.newContext({
        viewport: { width, height: 1000 },
        serviceWorkers: "block",
      });
      if (support !== "fa") {
        // Seed only this empty test profile. Later visits must read the persisted choice.
        await context.addInitScript((lang) => {
          const key =
            lang === "en"
              ? "english-explanation-language"
              : "deutsch-automaticity:explanation-language";
          if (localStorage.getItem(key) === null)
            localStorage.setItem(key, lang === "en" ? "en" : "Deutsch");
        }, language);
      }
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      try {
        const saved = [];
        const histories = [];
        for (const [answer, passed] of [
          [task.acceptedAnswers[0], 1],
          [task.rejectedAnswers[0].answer, 0],
          [task.acceptedAnswers[0], 1],
        ]) {
          await page.goto(
            `${base}/practice?task=${encodeURIComponent(task.id)}`,
            { waitUntil: "networkidle" },
          );
          await page.locator("#practice-response").fill(answer);
          await page
            .getByRole("button", {
              name:
                support === "fa"
                  ? "ثبت و بررسی"
                  : language === "en"
                    ? "Save and check"
                    : "Speichern und prüfen",
              exact: true,
            })
            .click();
          await expect(page.locator(".task-panel")).not.toHaveAttribute(
            "aria-busy",
            "true",
          );
          // Wait for this attempt's visible result. A missing or ungraded response
          // cannot stand in for the expected rejection.
          const result = page.locator(".lesson-result");
          await expect(result).toBeVisible();
          await expect(result).toHaveAttribute(
            "data-result",
            passed ? "accepted" : /^(grammar|context|target)$/,
          );
          await expect(page.locator(".practice-notebook")).not.toContainText(
            /latest response|checked pass|Zählung|Beherrschung/u,
          );
          const events = await page.evaluate(
            (lang) =>
              Object.keys(localStorage)
                .filter((key) =>
                  key.startsWith(`automaticity:v2:${lang}:event:`),
                )
                .map((key) => JSON.parse(localStorage.getItem(key))),
            language,
          );
          histories.push(events);
          for (const original of saved)
            assert.deepEqual(
              events.find((event) => event.id === original.id),
              original,
            );
          const attempts = events.filter((event) => event.type === "attempt");
          assert.equal(attempts.length, saved.length + 1);
          const latest = attempts.find(
            (event) => !saved.some((old) => old.id === event.id),
          );
          // This should be the exact submitted text in the exercise we requested.
          assert.equal(latest?.task.id, task.id);
          assert.equal(latest.response.text, answer);
          saved.push(latest);
          await page.evaluate(
            ({ lang, taskId }) => {
              localStorage.removeItem(`automaticity:v2:${lang}:session`);
              localStorage.removeItem(
                `automaticity:v2:${lang}:session:task:${encodeURIComponent(taskId)}`,
              );
            },
            { lang: language, taskId: task.id },
          );
        }
        // The latest response changes progress without rewriting the previous two.
        assert.deepEqual(notebookPasses(pack, histories), [1, 0, 1]);
        assert.deepEqual(errors, []);
        report.push({
          language,
          support,
          width,
          status: "pass",
          checks: [
            "current pass 1→0→1",
            "earlier responses immutable",
            "no page errors",
          ],
        });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(report, null, 2));
