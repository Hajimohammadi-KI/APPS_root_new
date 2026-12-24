import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

// Fresh test profiles and synthetic writing only; no learner profile is read.
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const lessons = JSON.parse(
  readFileSync(
    resolve(
      root,
      "shared/learning-core/src/automaticity/human-speech-data.json",
    ),
    "utf8",
  ),
);
const bases = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
const packs = {};
for (const language of ["en", "de"]) {
  const response = await fetch(
    `${bases[language]}/learning-core/curriculum-${language}.json`,
  );
  assert.equal(response.status, 200);
  packs[language] = await response.json();
}
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
const report = [];
const bundled = {
  crypto,
  TextEncoder,
  TextDecoder,
  URL,
  Blob,
  AbortController,
  fetch,
  setTimeout,
  clearTimeout,
};
runInNewContext(
  readFileSync(
    resolve(root, "shared/learning-core/browser/automaticity-v2.js"),
    "utf8",
  ),
  bundled,
);
const word = bundled.AutomaticityV2.vocabularyEntry("corroborate", "en");
assert.equal(
  bundled.AutomaticityV2.vocabularyQuestion(
    word,
    "offline-check",
    "/progress",
    "fa",
  ).revision,
  `${word.collocation}\n${word.example}`,
);
report.push({ browserVocabularyContext: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function profile(language, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: "block",
    acceptDownloads: true,
  });
  await context.addInitScript((language) => {
    localStorage.setItem(
      language === "en"
        ? "english-explanation-language"
        : "deutsch-automaticity:explanation-language",
      language === "en" ? "fa" : "فارسی",
    );
    localStorage.setItem("synthetic-old-choice", "preserve-this-choice");
  }, language);
  return context;
}
async function noOverflow(page) {
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "horizontal overflow",
  );
}
function activeWriting(language, level) {
  const preferred = language === "en" ? "en.c.080" : "de.c.138";
  const units = [...packs[language].units].sort(
    (a, b) => Number(b.id === preferred) - Number(a.id === preferred),
  );
  for (const unit of units.filter((u) => u.level === level)) {
    const retired = new Set(unit.retiredTasks?.map((row) => row.taskId));
    const eligible = unit.tasks.filter(
      (t) =>
        !retired.has(t.id) &&
        t.partition === "practice" &&
        t.modality === "writing" &&
        t.answerPolicy === "open",
    );
    const task = eligible.find((t) => t.stage === "transfer") ?? eligible[0];
    if (task) return { unit, task };
  }
  throw new Error(`No free writing: ${language}/${level}`);
}

try {
  // A direct lesson link must survive the parent page's initial level setup,
  // and a later explicit level change must still win over that link.
  for (const width of [390, 1280])
    for (const language of ["en", "de"]) {
      const context = await profile(language, width);
      try {
        const page = await context.newPage();
        const route =
          language === "en" ? "/integrated-skills" : "/fertigkeiten";
        const id = `human-${language}-c2-fleurs-1852`;
        await page.goto(`${bases[language]}${route}?level=C2&human=${id}`, {
          waitUntil: "networkidle",
        });
        const panel = page.locator("[data-human-speech]");
        await expect(panel).toHaveAttribute("data-human-lesson", id);
        if (language === "de") {
          await page.locator("details.group > summary").first().click();
          await page
            .getByRole("checkbox", { name: "Niveau A1 anzeigen" })
            .check();
          await page
            .getByRole("checkbox", { name: "Niveau C2 anzeigen" })
            .uncheck();
          await page.getByRole("button", { name: "Auswahl anwenden" }).click();
          await expect(panel).toHaveAttribute(
            "data-human-lesson",
            "human-de-a1-fleurs-1720",
          );
        }
        report.push({
          language,
          width,
          linkedLesson: true,
          ...(language === "de" ? { laterLevelChoice: true } : {}),
        });
      } finally {
        await context.close();
      }
    }
  // Verify actual hosted audio bytes, not only source manifests or HTTP status.
  for (const lesson of lessons) {
    for (const clip of lesson.clips) {
      const response = await fetch(`${bases[lesson.language]}${clip.path}`);
      assert.equal(response.status, 200, clip.path);
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(bytes.length, clip.bytes, clip.path);
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        clip.sha256,
        clip.path,
      );
      assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
    }
  }
  report.push({
    audioFiles: lessons.flatMap((lesson) => lesson.clips).length,
    hostedHashes: true,
  });

  for (const width of [390, 1280])
    for (const language of ["en", "de"]) {
      const context = await profile(language, width);
      try {
        const page = await context.newPage();
        const errors = [];
        const audioRequests = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("request", (request) => {
          if (new URL(request.url()).pathname.endsWith(".wav"))
            audioRequests.push(request.url());
        });
        const route =
          language === "en" ? "/integrated-skills" : "/fertigkeiten";
        await page.goto(`${bases[language]}${route}`);
        const panel = page.locator("[data-human-speech]");
        await expect(panel).toHaveAttribute("lang", "fa");
        await expect(panel).toHaveAttribute("dir", "rtl");
        const host = page.locator(`[data-human-speech-host="${language}"]`);
        assert.ok(
          await host.evaluate(
            (element) =>
              parseFloat(getComputedStyle(element).scrollMarginTop) >= 64,
          ),
        );
        assert.equal(
          audioRequests.length,
          0,
          "audio downloaded before an explicit play action",
        );
        for (const level of levels) {
          await panel.locator('select[id$="-level"]').focus();
          await panel.locator('select[id$="-level"]').selectOption(level);
          await expect(panel.locator('select[id$="-level"]')).toBeFocused();
          const levelLessons = lessons.filter(
            (l) => l.language === language && l.level === level,
          );
          assert.ok(levelLessons.length >= 2);
          for (const lesson of levelLessons) {
            await panel
              .locator('select[id$="-sample"]')
              .selectOption(lesson.id);
            await expect(panel).toHaveAttribute("data-human-lesson", lesson.id);
            await expect(panel.locator("[data-play-human-voice]")).toHaveCount(
              lesson.clips.length,
            );
            if (lesson.kind === "dialogue") {
              await expect(
                panel.getByRole("button", {
                  name: "گفت‌وگوی ضبط‌شده",
                  exact: true,
                }),
              ).toBeVisible();
              await expect(panel).toContainText("مالکیت عمومی");
            }
            assert.ok(
              await panel.evaluate((element) => {
                const question = element.querySelector("[data-human-check]");
                const audio = element.querySelector("audio");
                return (
                  !!question &&
                  !!audio &&
                  !!(
                    question.compareDocumentPosition(audio) &
                    Node.DOCUMENT_POSITION_FOLLOWING
                  )
                );
              }),
            );
            assert.equal(await panel.locator("audio[src]").count(), 0);
            assert.equal(
              await panel.locator("details").first().getAttribute("open"),
              null,
            );
            for (const [index, clip] of lesson.clips.entries()) {
              await panel
                .locator(`[data-play-human-voice="${index + 1}"]`)
                .click();
              const audio = panel.locator("audio").nth(index);
              await expect(audio).toHaveAttribute("src", /^blob:/, {
                timeout: 30000,
              });
              await expect
                .poll(() => audio.evaluate((element) => element.readyState), {
                  timeout: 15000,
                })
                .toBeGreaterThanOrEqual(2);
              const decoded = await page.evaluate(async (path) => {
                const context = new AudioContext();
                try {
                  const bytes = await (await fetch(path)).arrayBuffer();
                  const audio = await context.decodeAudioData(bytes);
                  return {
                    duration: audio.duration,
                    channels: audio.numberOfChannels,
                  };
                } finally {
                  await context.close();
                }
              }, clip.path);
              assert.equal(decoded.channels, 1);
              assert.ok(
                Math.abs(decoded.duration - clip.durationSeconds) < 0.01,
              );
            }
            const question = panel.locator("[data-human-check]").first();
            const definition = lesson.checks[0];
            const wrong = definition.options.find(
              (o) => o.id !== definition.correctId,
            ).id;
            await question.locator(`input[value="${wrong}"]`).check();
            await question.getByRole("button").click();
            await panel
              .locator('select[id$="-level"]')
              .selectOption(level === "C2" ? "A1" : "C2");
            await panel.locator('select[id$="-level"]').selectOption(level);
            await expect(panel.locator('select[id$="-sample"]')).toHaveValue(
              lesson.id,
            );
            await expect(
              panel
                .locator("[data-human-check]")
                .first()
                .locator(`input[value="${wrong}"]`),
            ).toBeChecked();
            await panel
              .locator("[data-human-check]")
              .first()
              .locator(`input[value="${definition.correctId}"]`)
              .check();
            await panel
              .locator("[data-human-check]")
              .first()
              .getByRole("button")
              .click();
            await noOverflow(page);
            report.push({
              language,
              width,
              level,
              recordings: lesson.clips.length,
              kind: lesson.kind ?? "read-speech",
              decoded: true,
              explicitChoiceRetained: true,
            });
          }
        }
        await page.reload();
        await expect(
          panel
            .locator("[data-human-check]")
            .first()
            .locator('input[value="a"]'),
        ).toBeChecked();
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }

  for (const width of [390, 1280])
    for (const language of ["en", "de"]) {
      const context = await profile(language, width);
      try {
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        for (const level of levels) {
          const { task } = activeWriting(language, level);
          const original =
            language === "en"
              ? "I be ready for class. This is my original response."
              : "Ich sein bereit. Das ist meine ursprüngliche Antwort.";
          const revised = `${original}\nA separately saved learner revision: ${level}.`;
          await page.goto(
            `${bases[language]}/practice?task=${encodeURIComponent(task.id)}`,
            { waitUntil: "networkidle" },
          );
          await page.locator("#practice-response").fill(original);
          await page
            .getByRole("button", { name: "ذخیرهٔ پاسخ", exact: true })
            .click();
          const workbench = page.locator("[data-writing-revision-workbench]");
          await expect(workbench).toHaveCount(1, { timeout: 20000 });
          await workbench.locator(":scope > summary").click();
          await expect(
            workbench.locator("[data-writing-original]"),
          ).toHaveValue(original);
          const events = await page.evaluate(
            (language) =>
              Object.keys(localStorage)
                .filter((k) =>
                  k.startsWith(`automaticity:v2:${language}:event:`),
                )
                .map((k) => JSON.parse(localStorage.getItem(k))),
            language,
          );
          const attemptId = await workbench.getAttribute(
            "data-writing-revision-workbench",
          );
          assert.ok(
            events.some(
              (e) =>
                e.type === "attempt" &&
                e.id === attemptId &&
                e.response.text === original,
            ),
          );
          assert.ok(
            !events.some(
              (e) =>
                e.type === "assessment" &&
                e.attemptId === attemptId &&
                e.verdict === "pass",
            ),
          );
          await workbench.locator("[data-writing-revision-text]").fill(revised);
          const quote = workbench.locator(
            '[data-writing-revision-quote="pattern"]',
          );
          await quote.fill(original.split(". ")[0] + ".");
          await expect(
            workbench.locator('[data-writing-quote-status="pattern"]'),
          ).toContainText("درستی یا کافی‌بودن");
          await quote.fill("This quotation was never in the original.");
          await expect(
            workbench.locator('[data-writing-quote-status="pattern"]'),
          ).toContainText("پیدا نشد");
          const after = await page.evaluate(
            (language) =>
              Object.keys(localStorage)
                .filter((k) =>
                  k.startsWith(`automaticity:v2:${language}:event:`),
                )
                .map((k) => JSON.parse(localStorage.getItem(k))),
            language,
          );
          assert.deepEqual(
            after,
            events,
            "revision wrote an assessment or changed an attempt",
          );
          const [download] = await Promise.all([
            page.waitForEvent("download"),
            workbench.locator("[data-writing-revision-export]").click(),
          ]);
          const packet = JSON.parse(
            readFileSync(await download.path(), "utf8"),
          );
          assert.equal(packet.status, "unverified_learner_revision");
          assert.equal(packet.original, original);
          assert.equal(packet.revision, revised);
          for (const key of ["profile", "history", "audio", "verdict", "score"])
            assert.ok(!(key in packet));
          await page.reload();
          await workbench.locator(":scope > summary").click();
          await expect(
            workbench.locator("[data-writing-revision-text]"),
          ).toHaveValue(revised);
          await expect(page.locator("#practice-response")).toHaveValue(
            original,
          );
          await expect(
            workbench.locator('[data-writing-revision-quote="pattern"]'),
          ).toHaveValue("This quotation was never in the original.");
          await noOverflow(page);
          report.push({
            language,
            width,
            level,
            revision: true,
            originalPreserved: true,
            exportUnverified: true,
          });
        }
        assert.equal(
          await page.evaluate(() =>
            localStorage.getItem("synthetic-old-choice"),
          ),
          "preserve-this-choice",
        );
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
  console.log(JSON.stringify({ passed: report.length, report }, null, 2));
} finally {
  await browser.close();
}
