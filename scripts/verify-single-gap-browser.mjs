import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const base = process.argv[2] ?? "http://127.0.0.1:3210";
const pack = await (
  await fetch(`${base}/learning-core/curriculum-de.json`)
).json();
const unit = pack.units.find((item) => item.id === "de.c.087");
assert.ok(unit, "The reviewed German unit is available");
const cases = [
  [
    "de.c.087.retrieve.revision1-time-prepositions.writing",
    "Am Dienstag beginnt der Kurs am zehn Uhr.",
  ],
  [
    "de.c.087.retrieve.revision1-time-sequence.writing",
    "Ich lese zuerst den Text und schreibe zuerst eine Zusammenfassung.",
  ],
];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (const width of [390, 1280]) {
    for (const [oldId, wrong] of cases) {
      const old = unit.tasks.find((task) => task.id === oldId);
      const retired = unit.retiredTasks.find((row) => row.taskId === oldId);
      const replacement = unit.tasks.find(
        (task) => task.id === retired?.replacementTaskId,
      );
      assert.ok(old && replacement);
      assert.equal((replacement.prompt.match(/_{2,}/gu) ?? []).length, 1);
      const draft = `Unfinished prior response for ${oldId}`;
      const session = {
        version: 2,
        taskId: old.id,
        taskVersion: old.version,
        draft,
        startedAt: "2026-09-05T08:00:00.000Z",
        hintCount: 0,
        solutionRevealed: false,
        exampleSeen: false,
        selfReportedAssistance: false,
        previousAttemptId: null,
        submittedId: null,
        audioId: null,
      };
      const attempt = {
        version: 2,
        type: "attempt",
        id: `old-${old.id}`,
        language: "de",
        at: session.startedAt,
        task: old,
        response: {
          text: draft,
          sha256: createHash("sha256").update(draft).digest("hex"),
          originalTranscriptSha256: null,
          transcriptEdited: false,
        },
        timing: {
          startedAt: session.startedAt,
          activeMs: null,
          firstInputMs: null,
          source: "unavailable",
        },
        assistance: {
          hintCount: 0,
          solutionRevealed: false,
          exampleSeen: false,
          selfReportedAssistance: false,
        },
        audio: null,
        previousAttemptId: null,
      };
      const taskKey = `automaticity:v2:de:session:task:${encodeURIComponent(old.id)}`;
      const eventKey = `automaticity:v2:de:event:${encodeURIComponent(attempt.id)}`;
      const sessionBytes = JSON.stringify(session),
        eventBytes = JSON.stringify(attempt);
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.setDefaultTimeout(20000);
      await context.addInitScript(
        ({ taskKey, eventKey, sessionBytes, eventBytes }) => {
          if (!localStorage.getItem("single-gap-test-seeded")) {
            localStorage.setItem(
              "deutsch-automaticity:explanation-language",
              "Deutsch",
            );
            localStorage.setItem("automaticity:v2:de:session", sessionBytes);
            localStorage.setItem(taskKey, sessionBytes);
            localStorage.setItem(eventKey, eventBytes);
            localStorage.setItem("single-gap-test-seeded", "1");
          }
        },
        { taskKey, eventKey, sessionBytes, eventBytes },
      );
      try {
        const originalStored = () =>
          page.evaluate(
            ({ taskKey, eventKey }) => ({
              draft: localStorage.getItem(taskKey),
              attempt: localStorage.getItem(eventKey),
            }),
            { taskKey, eventKey },
          );
        await page.goto(`${base}/practice?task=${encodeURIComponent(old.id)}`, {
          waitUntil: "networkidle",
        });
        await page
          .getByText("Frühere Aufgabe und gespeicherte Antwort ansehen", {
            exact: true,
          })
          .click();
        const archived = page.getByRole("textbox", {
          name: "Archivierte Antwort",
        });
        await expect(archived).toHaveValue(draft);
        await expect(archived).toHaveAttribute("readonly", "");
        await expect(
          page.getByRole("button", {
            name: "Speichern und prüfen",
            exact: true,
          }),
        ).toHaveCount(0);
        assert.deepEqual(await originalStored(), {
          draft: sessionBytes,
          attempt: eventBytes,
        });
        await page
          .getByRole("button", {
            name: "Mit der neuen Übung fortfahren",
            exact: true,
          })
          .click();
        await expect(page.locator("#practice-prompt")).toContainText(
          replacement.prompt,
        );
        const response = page.locator("#practice-response");
        await expect(response).toHaveValue("");
        await response.fill(wrong);
        await page.locator("#practice-root form button[type=submit]").click();
        await expect(page.locator(".repair-guidance")).toHaveAttribute(
          "data-feedback-category",
          "grammar",
        );
        await page
          .getByRole("button", {
            name: "Meine Antwort überarbeiten",
            exact: true,
          })
          .click();
        await expect(response).toHaveValue(wrong);
        await response.fill(replacement.acceptedAnswers[0]);
        await page.locator("#practice-root form button[type=submit]").click();
        await expect(page.locator("#practice-root")).toContainText(
          "zulässigen Form",
        );
        const verdicts = await page.evaluate((id) => {
          const events = Object.keys(localStorage)
            .filter((key) => key.startsWith("automaticity:v2:de:event:"))
            .map((key) => JSON.parse(localStorage.getItem(key)));
          const attempts = events.filter(
            (row) => row.type === "attempt" && row.task.id === id,
          );
          return attempts.map(
            (row) =>
              events.find(
                (event) =>
                  event.type === "assessment" && event.attemptId === row.id,
              )?.verdict,
          );
        }, replacement.id);
        assert.deepEqual(verdicts.sort(), ["needs_repair", "pass"].sort());
        assert.deepEqual(await originalStored(), {
          draft: sessionBytes,
          attempt: eventBytes,
        });
        await page.goto(`${base}/practice?task=${encodeURIComponent(old.id)}`, {
          waitUntil: "networkidle",
        });
        await page
          .getByText("Frühere Aufgabe und gespeicherte Antwort ansehen", {
            exact: true,
          })
          .click();
        await expect(archived).toHaveValue(draft);
        assert.deepEqual(await originalStored(), {
          draft: sessionBytes,
          attempt: eventBytes,
        });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        assert.deepEqual(errors, []);
        results.push({
          width,
          task: oldId,
          archivedDraftAndAttempt: "preserved",
          wrong: "needs_repair",
          correct: "pass",
        });
      } finally {
        await context.close();
      }
    }
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
