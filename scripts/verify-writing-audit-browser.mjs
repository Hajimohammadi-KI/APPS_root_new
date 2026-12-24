import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// پاسخ‌های ساختگی فقط در پروفایل‌های جدا نوشته می‌شوند؛ دادهٔ یادگیرنده خوانده نمی‌شود.
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const bases = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
const equivalents = [
  {
    language: "en",
    unit: "en.c.048",
    answer: "If I'd known, I'd have helped you.",
    wrong: "If I had known, I would have help you.",
  },
  {
    language: "en",
    unit: "en.c.072",
    answer:
      "Although the study was small, its method, which convinced the reviewers, was transparent.",
    wrong:
      "Although the study was small, its method, which were transparent, convinced the reviewers.",
  },
  {
    language: "de",
    unit: "de.c.071",
    answer: "Unbeabsichtigte Folgen könnte die Maßnahme haben.",
    wrong: "Die Maßnahme könnte unbeabsichtigte Folgen hat.",
  },
];
const open = [
  {
    language: "en",
    id: "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer:
      "Friendly: Our review showed that the original plan was successful!\nFormal: The policy review established the success of the original plan.",
    needle: /states success|success.*failed/iu,
  },
  {
    language: "de",
    id: "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer: "Beide Studien waren erfolgreich.",
    needle: /behauptet Erfolg|asserts success/iu,
  },
  {
    language: "en",
    id: "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer:
      "Friendly: Great news: our first plan worked very well!\nFormal: The initial proposal achieved its goals, according to the review.",
    needle: /states success/iu,
  },
  {
    language: "de",
    id: "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer:
      "Die Ergebnisse der zweiten Untersuchung zeigen einen deutlichen Erfolg. Auch die erste Untersuchung war ein Erfolg.",
    needle: /behauptet Erfolg/iu,
  },
  {
    language: "en",
    id: "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer:
      "Friendly: The original plan was a triumph.\nFormal: The original proposal was remarkably effective.",
    needle: /states success/iu,
  },
  {
    language: "de",
    id: "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    answer:
      "Die erste Studie war ebenfalls erfolgreich. Die zweite Studie ist fehlgeschlagen.",
    needle: /Ergebnis der ersten Studie ist unbekannt/iu,
  },
  {
    language: "en",
    id: "en.c.029.transfer.0.writing.clarity-202611064",
    answer: "Yesterday I walked to the shop. Then I bought milk.",
    needle: /present perfect/iu,
  },
];
const further = [
  {
    language: "en",
    unit: "en.c.048",
    answer: "If I had known, I would've helped you.",
    wrong: "If I had not known, I would've helped you.",
  },
  {
    language: "de",
    unit: "de.c.071",
    answer: "Die Maßnahme könnte Folgen haben, die unbeabsichtigt sind.",
    wrong: "Die Maßnahme könnte Folgen haben, die beabsichtigt sind.",
  },
];
const reported = [
  {
    language: "en",
    unit: "en.c.048",
    answer: "If I'd known, I would've helped you.",
    wrong: "If I'd known, I wouldn't have helped you.",
  },
  {
    language: "de",
    unit: "de.c.071",
    answer: "Es könnte sein, dass die Maßnahme unbeabsichtigte Folgen hat.",
    wrong:
      "Es könnte sein, dass die Maßnahme keine unbeabsichtigten Folgen hat.",
  },
];
const packs = new Map();
for (const language of ["en", "de"]) {
  const response = await fetch(
    `${bases[language]}/learning-core/curriculum-${language}.json`,
  );
  assert.equal(response.status, 200);
  packs.set(language, await response.json());
}
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = [];
async function check(language, id, text, width, expected, needle) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: "block",
  });
  try {
    await context.addInitScript(
      (lang) =>
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        ),
      language,
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(
      `${bases[language]}/practice?task=${encodeURIComponent(id)}`,
      { waitUntil: "networkidle" },
    );
    await page.locator("#practice-response").fill(text);
    await page
      .getByRole("button", {
        name: expected === "not_assessed" ? "ذخیرهٔ پاسخ" : "ثبت و بررسی",
        exact: true,
      })
      .click();
    const assessment = () =>
      page.evaluate((lang) => {
        const session = JSON.parse(
          localStorage.getItem(`automaticity:v2:${lang}:session`) ?? "null",
        );
        return (
          Object.keys(localStorage)
            .filter((key) => key.startsWith(`automaticity:v2:${lang}:event:`))
            .map((key) => JSON.parse(localStorage.getItem(key)))
            .find(
              (event) =>
                event.type === "assessment" &&
                event.attemptId === session?.submittedId,
            ) ?? null
        );
      }, language);
    await expect
      .poll(async () => !!(await assessment()), { timeout: 20000 })
      .toBe(true);
    const result = await assessment();
    if (expected === "never_pass")
      assert.notEqual(result.verdict, "pass", `${id}: wrong answer passed`);
    else assert.equal(result.verdict, expected, `${id}: unexpected verdict`);
    if (needle)
      assert.match(
        result.feedback,
        needle,
        `${id}: task-specific feedback missing`,
      );
    assert.deepEqual(errors, []);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    report.push({ language, id, width, expected, verdict: result.verdict });
  } finally {
    await context.close();
  }
}
try {
  for (const width of [390, 1280]) {
    for (const row of equivalents) {
      const unit = packs
        .get(row.language)
        .units.find((unit) => unit.id === row.unit);
      const task = unit?.tasks.find(
        (item) =>
          (item.id.includes("alternatives-202611133") ||
            item.id.includes(".reported-202611153.")) &&
          !(unit.retiredTasks ?? []).some(
            (retired) => retired.taskId === item.id,
          ),
      );
      assert.ok(task, `${row.unit}: new authored alternative task missing`);
      await check(row.language, task.id, row.answer, width, "pass");
      await check(row.language, task.id, row.wrong, width, "never_pass");
    }
    for (const row of further) {
      const unit = packs
        .get(row.language)
        .units.find((unit) => unit.id === row.unit);
      const task = unit?.tasks.find(
        (item) =>
          item.id.includes(".reported-202611153.") &&
          !(unit.retiredTasks ?? []).some(
            (retired) => retired.taskId === item.id,
          ),
      );
      assert.ok(task, `${row.unit}: additional authored alternative missing`);
      await check(row.language, task.id, row.answer, width, "pass");
      await check(row.language, task.id, row.wrong, width, "never_pass");
    }
    for (const row of reported) {
      const unit = packs
        .get(row.language)
        .units.find((unit) => unit.id === row.unit);
      const task = unit?.tasks.find(
        (item) =>
          item.id.includes(".reported-202611153.") &&
          !(unit.retiredTasks ?? []).some(
            (retired) => retired.taskId === item.id,
          ),
      );
      assert.ok(task, `${row.unit}: reported authored alternative missing`);
      await check(row.language, task.id, row.answer, width, "pass");
      await check(row.language, task.id, row.wrong, width, "never_pass");
    }
    for (const row of open)
      await check(
        row.language,
        row.id,
        row.answer,
        width,
        "not_assessed",
        row.needle,
      );
  }
  console.log(JSON.stringify({ passed: report.length, report }, null, 2));
} finally {
  await browser.close();
}
