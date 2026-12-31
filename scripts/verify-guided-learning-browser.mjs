import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// پاسخ‌های ساختگی فقط در پروفایل‌های جدا اجرا می‌شوند؛ ضبط، ارسال صوت و دادهٔ واقعی نداریم.
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
const nextLabels = [
  "پرسش دوم",
  "پرسش سوم",
  "پرسش چهارم",
  "پرسش پنجم",
  "پرسش ششم",
  "پرسش هفتم",
  "پرسش هشتم",
];
const roots = {
  en: "I enjoy learning because it helps me understand new ideas.",
  de: "Ich lerne gern, weil ich neue Ideen besser verstehen möchte.",
};
const replies = {
  en: {
    simple: [
      "I read with a friend.",
      "We meet on Friday.",
      "I like stories because they are interesting.",
      "For example, I read a short story yesterday.",
      "What do you like to read?",
      "We can practise after lunch.",
      "I am not sure about the time.",
      "I will ask my friend and make a plan.",
    ],
    advanced: [
      "I prefer a small group because we can compare different ideas.",
      "For example, I changed my plan after another learner explained a problem.",
      "I am not sure this works for everyone; the sample is limited.",
      "Another view is that independent practice makes feedback more personal.",
      "What evidence would change your view?",
      "I would compare two approaches and keep the time available the same.",
      "My conclusion is tentative because we have only one example.",
      "I would limit the claim and ask for a second source before deciding.",
    ],
  },
  de: {
    simple: [
      "Ich lese mit einer Freundin.",
      "Wir treffen uns am Freitag.",
      "Ich mag Geschichten, weil sie interessant sind.",
      "Zum Beispiel habe ich gestern eine kurze Geschichte gelesen.",
      "Was liest du gern?",
      "Wir können nach dem Mittagessen üben.",
      "Ich bin nicht sicher, wann wir anfangen.",
      "Ich frage meine Freundin und mache einen Plan.",
    ],
    advanced: [
      "Ich lerne lieber in einer kleinen Gruppe, weil wir Ideen vergleichen können.",
      "Zum Beispiel habe ich meinen Plan nach einer gemeinsamen Diskussion geändert.",
      "Ich bin nicht sicher, ob das für alle gilt; die Stichprobe ist begrenzt.",
      "Ein Einwand wäre, dass selbstständiges Üben persönliches Feedback erleichtert.",
      "Welche Belege würden deine Meinung ändern?",
      "Ich würde zwei Ansätze bei gleicher Übungszeit vergleichen.",
      "Meine Schlussfolgerung bleibt vorläufig, weil wir nur ein Beispiel haben.",
      "Ich würde die Aussage begrenzen und vor einer Entscheidung eine zweite Quelle prüfen.",
    ],
  },
};
const report = [];
// Focused reruns keep one failed flow from hiding independent regressions.
const section = process.argv[4]?.replace(/^--only=/u, "") ?? "all";
assert.ok(["all", "studio", "vocabulary", "blocked"].includes(section));
let phase = "launch";
const browser = await chromium.launch({ channel: "msedge", headless: true });

async function profile(language, width, blocked = false) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: "block",
  });
  await context.addInitScript(
    ({ lang, denyStorage }) => {
      if (denyStorage) {
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            throw Error("Synthetic blocked storage profile");
          },
        });
        return;
      }
      localStorage.setItem(
        lang === "en"
          ? "english-explanation-language"
          : "deutsch-automaticity:explanation-language",
        lang === "en" ? "fa" : "فارسی",
      );
    },
    { lang: language, denyStorage: blocked },
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page, errors };
}

async function noOverflow(page) {
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    ),
    false,
    `${phase}: horizontal overflow`,
  );
}

async function chooseStudioLevel(page, base, level, navigate = true) {
  if (navigate) await page.goto(`${base}/studio`, { waitUntil: "networkidle" });
  const picker = page.locator(".studio-options");
  await expect(picker).toBeVisible();
  if (!(await picker.evaluate((element) => element.open)))
    await picker.locator(":scope > summary").click();
  await picker.locator("select").first().selectOption(level);
  await expect(picker.locator(":scope > summary")).toContainText(level);
  // Adjacent keyed studio panels must not leave an old, still-visible conversation behind.
  await expect(page.locator(".conversation-followup-card")).toHaveCount(1);
  await expect(
    page.locator(".speech-practice:has(.pronunciation-coach)"),
  ).toHaveCount(1);
  await expect(page.locator(".pronunciation-coach")).toHaveCount(1);
  // The guidance paragraphs can have their own language. Only the lesson
  // heading identifies the active level and topic in the target language.
  await expect(
    page.locator('.conversation-followup-card > p[lang][dir="ltr"] > strong'),
  ).toContainText(level);
}

function prompts(page, language) {
  return page.locator(
    `.conversation-followup-card > div > p[lang="${language}"][dir="ltr"]`,
  );
}

async function ask(page, turn) {
  await page
    .getByRole("button", {
      name: turn === 0 ? "پرسش پیگیری" : nextLabels[turn - 1],
      exact: true,
    })
    .click();
  await expect(
    page.locator(`#conversation-followup-${turn + 1}`),
  ).toBeVisible();
}

async function followupJournal(page, language) {
  return page.evaluate((lang) => {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(`automaticity:v3:${lang}:followups:`))
      .flatMap((key) => JSON.parse(localStorage.getItem(key)).entries ?? []);
  }, language);
}

async function verifyStudio(page, base, language, level) {
  phase = `${language} studio ${level} ${page.viewportSize().width}`;
  await chooseStudioLevel(page, base, level);
  const root = page.locator("#studio-recording textarea");
  await root.fill(roots[language]);
  const answers =
    replies[language][["A1", "A2"].includes(level) ? "simple" : "advanced"];
  for (let turn = 0; turn < 8; turn++) {
    await ask(page, turn);
    await page
      .locator(`#conversation-followup-${turn + 1}`)
      .fill(answers[turn]);
  }
  const texts = await prompts(page, language).allTextContents();
  assert.equal(texts.length, 8, `${phase}: expected eight partner turns`);
  assert.equal(
    new Set(texts.map((text) => text.trim())).size,
    8,
    `${phase}: repeated prompt`,
  );
  const goals = page
    .locator(".conversation-followup-card > div > p")
    .filter({ hasText: "هدف پاسخ:" });
  await expect(goals).toHaveCount(8);
  for (const goal of await goals.allTextContents())
    assert.ok(goal.trim().length > 20);
  await page.locator(".speech-practice-disclosure > summary").click();
  await expect(page.locator(".pronunciation-coach h4")).toContainText(level);
  const focus = page
    .locator(".speech-practice:has(.pronunciation-coach) input")
    .nth(1);
  await focus.fill(language === "en" ? "thin" : "schön");
  await expect(page.locator(".pronunciation-coach")).toContainText(
    language === "en" ? "نوک زبان" : "لب",
  );
  const checks = page.locator('.pronunciation-coach input[type="radio"]');
  await expect(checks).toHaveCount(3);
  for (const check of await checks.all()) await expect(check).toBeDisabled();
  await noOverflow(page);

  if (["A1", "C2"].includes(level)) {
    await expect
      .poll(
        async () =>
          (await followupJournal(page, language)).filter((entry) =>
            answers.includes(entry.answer),
          ).length,
      )
      .toBeGreaterThanOrEqual(8);
    await page.reload({ waitUntil: "networkidle" });
    await chooseStudioLevel(page, base, level, false);
    await root.fill(roots[language]);
    for (let turn = 0; turn < 8; turn++) {
      await ask(page, turn);
      await expect(
        page.locator(`#conversation-followup-${turn + 1}`),
      ).toHaveValue(answers[turn]);
    }
    assert.deepEqual(await prompts(page, language).allTextContents(), texts);

    await root.fill(
      `${roots[language]} ${language === "en" ? "This is a different context." : "Das ist ein anderer Kontext."}`,
    );
    await ask(page, 0);
    await expect(page.locator("#conversation-followup-1")).toHaveValue("");
    assert.ok(
      (await followupJournal(page, language)).some(
        (entry) => entry.answer === answers[1],
      ),
      `${phase}: previous context was lost`,
    );

    await root.fill(roots[language]);
    await ask(page, 0);
    await expect(page.locator("#conversation-followup-1")).toHaveValue(
      answers[0],
    );
    await page
      .locator("#conversation-followup-1")
      .fill(
        `${answers[0]} ${language === "en" ? "A different detail." : "Ein anderes Detail."}`,
      );
    await ask(page, 1);
    await expect(page.locator("#conversation-followup-2")).toHaveValue("");
    assert.ok(
      (await followupJournal(page, language)).some(
        (entry) => entry.answer === answers[1],
      ),
      `${phase}: earlier answer was overwritten`,
    );
    await page.locator("#conversation-followup-1").fill(answers[0]);
    await ask(page, 1);
    await expect(page.locator("#conversation-followup-2")).toHaveValue(
      answers[1],
    );
    await noOverflow(page);
  }
  return {
    level,
    turns: texts.length,
    firstPrompt: texts[0],
    restored: ["A1", "C2"].includes(level),
  };
}

async function showEnglishWord(page, word) {
  // Reading opens support once the linked lesson has hydrated. Avoid
  // clicking the transient button from the previous lesson during startup.
  const card = page.locator(`[data-vocabulary-word="${word}"]`);
  await expect(card).toBeVisible({ timeout: 20000 });
  if (!(await card.evaluate((element) => element.open)))
    await card.locator(":scope > summary").click();
  return card;
}

async function showGermanWord(page, word) {
  const level = page.locator('details[data-level="A1"]');
  await expect(level).toBeVisible();
  if (!(await level.evaluate((element) => element.open)))
    await level.locator(":scope > summary").click();
  const sample = page.locator('[data-receptive-sample="A1:1"]');
  await expect(sample).toBeVisible();
  if (!(await sample.evaluate((element) => element.open)))
    await sample.locator(":scope > summary").click();
  const card = sample.locator(`[data-vocabulary-word="${word}"]`);
  await expect(card).toBeVisible();
  if (!(await card.evaluate((element) => element.open)))
    await card.locator(":scope > summary").click();
  return card;
}

async function receptiveRecords(page, language) {
  return page.evaluate(
    (lang) =>
      JSON.parse(
        localStorage.getItem(`automaticity:v1:${lang}:receptive-practice`) ??
          '{"records":[]}',
      ).records,
    language,
  );
}

async function verifyGermanModes(page) {
  const sample = page.locator('[data-receptive-sample="A1:1"]');
  const reading = sample.locator('[data-receptive-mode="reading"]');
  const listening = sample.locator('[data-receptive-mode="listening"]');
  const firstReading = reading.locator('[data-receptive-question="A1:1"]');
  await firstReading.getByRole("radio").first().check();
  const selectedReading = await firstReading
    .getByRole("radio")
    .first()
    .getAttribute("value");
  await sample.getByRole("button", { name: "شنیدن", exact: true }).click();
  await expect(listening).toBeVisible();
  const transcript = listening.locator("details").first();
  assert.equal(await transcript.evaluate((element) => element.open), false);
  await expect(transcript.locator('p[lang="de"]')).not.toBeVisible();
  const firstListening = listening.locator(
    '[data-receptive-question="A1:1:listening:1"]',
  );
  await firstListening.getByRole("radio").nth(1).check();
  const selectedListening = await firstListening
    .getByRole("radio")
    .nth(1)
    .getAttribute("value");
  const stored = await receptiveRecords(page, "de");
  assert.equal(
    stored.find((row) => row.question.id === "A1:1")?.selectedId,
    selectedReading,
  );
  assert.equal(
    stored.find((row) => row.question.id === "A1:1:listening:1")?.selectedId,
    selectedListening,
  );
  await sample.getByRole("button", { name: "خواندن", exact: true }).click();
  await expect(firstReading.getByRole("radio").first()).toBeChecked();
}

async function verifyVocabulary(page, base, language) {
  phase = `${language} vocabulary ${page.viewportSize().width}`;
  const word = language === "en" ? "corroborate" : "Bibliothek";
  const path =
    language === "en"
      ? "/integrated-skills?unit=c2-multisource&skill=reading"
      : "/fertigkeiten?level=A1";
  const open = () =>
    language === "en"
      ? showEnglishWord(page, word)
      : showGermanWord(page, word);
  await page.goto(base + path, { waitUntil: "networkidle" });
  let card = await open();
  if (language === "de") await verifyGermanModes(page);
  const note = `Synthetic ${language} contextual note ${page.viewportSize().width}`;
  await card.locator("textarea").fill(note);
  if (language === "en") {
    await page
      .getByRole("button", { name: "Hide support", exact: true })
      .click();
    await expect(card.locator("textarea")).not.toBeVisible();
    await page
      .getByRole("button", { name: "Show support", exact: true })
      .click();
    card = await open();
    await expect(card.locator("textarea")).toHaveValue(note);
  }
  await page.reload({ waitUntil: "networkidle" });
  card = await open();
  await expect(card.locator("textarea")).toHaveValue(note);
  await card.getByRole("radio").first().check();
  const getWordRecord = async () =>
    (await receptiveRecords(page, language)).find(
      (row) =>
        row.question.id.startsWith("vocabulary:") &&
        row.question.id.endsWith(`:${word}`),
    );
  await expect.poll(async () => !!(await getWordRecord())).toBe(true);
  const question = (await getWordRecord()).question;
  const wrong = question.options.find(
    (option) => option.id !== question.correctId,
  ).id;
  await card
    .locator(`input[type="radio"][value=${JSON.stringify(wrong)}]`)
    .check();
  await card.getByRole("button", { name: "بررسی معنی", exact: true }).click();
  await expect(card.getByRole("status")).toContainText(
    "این معنی با ترکیب سازگار نیست",
  );
  await expect
    .poll(async () => (await getWordRecord()).attempts.at(-1)?.selectedId)
    .toBe(wrong);
  assert.ok((await getWordRecord()).dueAt <= Date.now());
  await noOverflow(page);

  await page.goto(base, { waitUntil: "networkidle" });
  const reviewHref =
    language === "de"
      ? "/fortschritt#receptive-reviews"
      : "/progress#receptive-reviews";
  await expect(page.locator(".lh-primary")).toHaveAttribute("href", reviewHref);
  const dueMetric = page.locator(".lh-metric").nth(1);
  await expect(dueMetric.locator("strong")).toHaveText("1");
  await expect(dueMetric).toHaveAttribute("href", reviewHref);
  await noOverflow(page);
  await page.locator(".lh-primary").click();
  await expect(page).toHaveURL(`${base}${reviewHref}`);
  await expect(page.locator("#receptive-reviews > summary")).toContainText("1");

  await page.goto(base + path, { waitUntil: "networkidle" });
  card = await open();
  await expect(
    card.locator(`input[type="radio"][value=${JSON.stringify(wrong)}]`),
  ).toBeChecked();
  await card
    .locator(`input[type="radio"][value=${JSON.stringify(question.correctId)}]`)
    .check();
  await card.getByRole("button", { name: "بررسی معنی", exact: true }).click();
  await expect(card.getByRole("status")).toContainText(
    "معنی این ترکیب درست انتخاب شد",
  );
  await expect
    .poll(async () => (await getWordRecord()).attempts.at(-1)?.selectedId)
    .toBe(question.correctId);
  assert.ok((await getWordRecord()).dueAt > Date.now());
  await page.goto(base, { waitUntil: "networkidle" });
  await expect(page.locator(".lh-metric").nth(1).locator("strong")).toHaveText(
    "0",
  );
  await expect(page.locator(".lh-primary")).not.toHaveAttribute(
    "href",
    reviewHref,
  );
  return {
    word,
    noteRestored: true,
    wrongDue: 1,
    correctedDue: 0,
    separateReadingListening: language === "de",
  };
}

async function blockedNote(base, width) {
  phase = `en blocked-storage note ${width}`;
  // A denied getter at boot must preserve records behind recovery, not create a fresh store.
  const recovery = await profile("en", width, true);
  try {
    await recovery.page.goto(
      `${base}/integrated-skills?unit=c2-multisource&skill=reading`,
      {
        waitUntil: "networkidle",
      },
    );
    const alert = recovery.page.locator("main[role=alert]");
    await expect(alert).toContainText(
      "This browser blocked access to saved progress",
      { timeout: 20000 },
    );
    await expect(alert).toContainText("Keep your existing site data");
    await expect(
      alert.getByRole("link", { name: "Practice without saving" }),
    ).toHaveAttribute("href", "/daily");
    assert.deepEqual(recovery.errors, []);
  } finally {
    await recovery.context.close();
  }
  const { context, page, errors } = await profile("en", width);
  try {
    await page.goto(
      `${base}/integrated-skills?unit=c2-multisource&skill=reading`,
      { waitUntil: "networkidle" },
    );
    let card = await showEnglishWord(page, "corroborate");
    // Simulate quota/write failure after mounting, while reads and the lesson remain available.
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException(
          "Synthetic storage quota exhausted",
          "QuotaExceededError",
        );
      };
    });
    const note = `Unsaved synthetic note ${width}`;
    await card.locator("textarea").fill(note);
    await expect(card.getByRole("alert").last()).toContainText(
      /could not be saved|ذخیره نشد/,
    );
    await page
      .getByRole("button", { name: "Hide support", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Show support", exact: true })
      .click();
    card = await showEnglishWord(page, "corroborate");
    await expect(card.locator("textarea")).toHaveValue(note);
    await noOverflow(page);
    assert.deepEqual(errors, []);
    return { width, deniedReadRecovery: true, unsavedNoteRetained: true };
  } finally {
    await context.close();
  }
}

try {
  for (const [language, rawBase] of [
    ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
    ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
  ]) {
    const base = rawBase.replace(/\/$/u, "");
    for (const width of [390, 1280]) {
      const testedLevels = [];
      if (section === "all" || section === "studio") {
        const studio = await profile(language, width);
        try {
          for (const level of levels)
            testedLevels.push(
              await verifyStudio(studio.page, base, language, level),
            );
          assert.notEqual(
            testedLevels[0].firstPrompt,
            testedLevels[5].firstPrompt,
            `${language}: A1/C2 prompts were identical`,
          );
          assert.deepEqual(studio.errors, []);
        } finally {
          await studio.context.close();
        }
      }
      let vocabularyResult = null;
      if (section === "all" || section === "vocabulary") {
        const vocabulary = await profile(language, width);
        try {
          vocabularyResult = await verifyVocabulary(
            vocabulary.page,
            base,
            language,
          );
          assert.deepEqual(vocabulary.errors, []);
        } finally {
          await vocabulary.context.close();
        }
      }
      if (testedLevels.length || vocabularyResult) {
        report.push({
          language,
          width,
          levels: testedLevels.map(({ level, turns, restored }) => ({
            level,
            turns,
            restored,
          })),
          vocabulary: vocabularyResult,
          passed: true,
        });
      }
    }
  }
  const enBase = (process.argv[2] ?? "http://127.0.0.1:3202").replace(
    /\/$/u,
    "",
  );
  const blocked = [];
  if (section === "all" || section === "blocked") {
    for (const width of [390, 1280])
      blocked.push(await blockedNote(enBase, width));
  }
  console.log(
    JSON.stringify({
      passed: true,
      section,
      views: report,
      blockedStorage: blocked,
    }),
  );
} catch (error) {
  console.error(
    JSON.stringify({
      passed: false,
      phase,
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
