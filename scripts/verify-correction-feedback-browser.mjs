import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";

const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const output = resolve(
  root,
  "artifacts/correction-feedback-browser",
  new Date().toISOString().replaceAll(/[:.]/g, "-"),
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = {
  scope:
    "Synthetic text in isolated browser contexts; AI responses are fixtures, not a live-provider claim",
  cases: [],
};
const app = (language) =>
  language === "en"
    ? "Apps/English/English-Automaticity/apps/web/public"
    : "Apps/Deutsch/Deutsch-Automaticity/apps/web/public";
const servers = [];
async function local(language) {
  const directory = resolve(root, app(language));
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const file =
      path === "/grammar"
        ? "replacements/en/grammar.html"
        : path === "/grammatik"
          ? "replacements/de/grammatik.html"
          : path === "/practice"
            ? `learning-core/practice-${language}.html`
            : path.slice(1);
    const absolute = resolve(directory, file);
    if (
      !absolute.startsWith(directory + "/") &&
      !absolute.startsWith(directory + "\\")
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      const bytes = await readFile(absolute);
      res.setHeader(
        "content-type",
        {
          ".js": "text/javascript",
          ".css": "text/css",
          ".html": "text/html",
          ".json": "application/json",
        }[extname(file)] || "application/octet-stream",
      );
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  servers.push(server);
  return `http://127.0.0.1:${server.address().port}`;
}
try {
  for (const language of ["de", "en"]) {
    const base =
      process.argv[language === "en" ? 2 : 3] || (await local(language));
    for (const width of [390, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      const requests = [];
      let connected = false;
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/api/ai", async (route) => {
        if (route.request().method() === "PUT") {
          connected = true;
          return route.fulfill({
            json: {
              proof: "a".repeat(64),
              remaining: 3,
              expires: Date.now() + 60000,
            },
          });
        }
        if (route.request().method() === "GET")
          return route.fulfill({
            json: {
              connected,
              remaining: connected ? 3 : 0,
            },
          });
        assert.equal(route.request().method(), "POST");
        requests.push(route.request().postDataJSON());
        const evaluation = {
          verdict: "needs_revision",
          targetUsed: true,
          complete: true,
          correctedSentence: "She is a researcher.",
          translationFa: "او پژوهشگر است.",
          errors: [
            {
              category: "مطابقت فعل",
              original: "She are",
              correction: "She is",
              explanation: "با she از is استفاده کن.",
              kind: "error",
            },
          ],
          grammarRule: {
            title: "be",
            explanation: "She takes is.",
            examples: ["She is a researcher."],
          },
          reminders: ["she → is"],
          nextExercise: {
            prompt: "Write one sentence about a colleague using she is.",
            translationFa: "یک جمله دربارهٔ همکارت با she is بنویس.",
            meaningExampleFa: "او پژوهشگر است.",
          },
          feedbackPoints: [{ type: "grammar", message: "Use is with she." }],
          issueTypes: ["grammar"],
        };
        return route.fulfill({
          json: {
            text: JSON.stringify(evaluation),
            providerLabel: "Fixture",
            model: "offline-test",
          },
        });
      });
      const path = language === "en" ? "grammar" : "grammatik";
      await page.goto(`${base}/${path}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("#answerInput")).toBeVisible();
      const wrong = language === "en" ? "I am agree." : "Ich sein müde.";
      await page.locator("#answerInput").fill(wrong);
      await page.locator("#checkBtn").click();
      await expect(
        page.locator("#feedback [data-correction-section]"),
      ).toHaveCount(5);
      await expect(
        page.locator("#feedback [data-correction-verdict]"),
      ).toHaveAttribute("data-correction-verdict", "needs_repair");
      await expect(page.locator("#feedback .correction-sentence")).toHaveText(
        language === "en" ? "I agree." : "Ich bin müde.",
      );
      assert.equal(await page.locator("#answerInput").inputValue(), wrong);
      if (language === "de") {
        for (let i = 0; i < 4; i++) await page.locator("#nextBtn").click();
        await expect(page.locator("#intentInput")).toBeVisible();
        await page
          .locator("#intentInput")
          .fill("من در یک دورهٔ زبان آلمانی تا سطح B2 شرکت کرده‌ام.");
        await page
          .locator("#answerInput")
          .fill("Ich bin bis B2 in Deutschkurs teilgenommen.");
        await page.locator("#checkBtn").click();
        await expect(page.locator("#feedback .correction-sentence")).toHaveText(
          "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen.",
        );
        await expect(page.locator("#feedback")).toContainText("یادگیری ماشین");
        await expect(page.locator("#feedback")).toContainText("روی دستگاه");
        await expect(
          page.locator("#feedback [data-personal-check]"),
        ).toHaveCount(0);
        assert.equal(requests.length, 0);
      } else {
        await page.locator("#ownWritingBtn").click();
        await page.locator("#intentInput").fill("او پژوهشگر است.");
        await page.locator("#answerInput").fill("She are a researcher.");
        // Use the intercepted session endpoint. Ordinary checks stay local
        // even with a session until the learner explicitly requests a review.
        await page.evaluate(() =>
          window.AutomaticityText.personalAI.connect(
            "sk-" + "fixture-only-".repeat(2),
          ),
        );
        await page.locator("#checkBtn").click();
        await expect(page.locator("#feedback .correction-sentence")).toHaveText(
          "She is a researcher.",
        );
        await expect(
          page.locator("#feedback [data-correction-verdict]"),
        ).toHaveAttribute("data-correction-verdict", "not_assessed");
        assert.equal(requests.length, 0);
        const personal = page.locator("#feedback [data-personal-check]");
        page.once("dialog", (dialog) => dialog.dismiss());
        await personal.click();
        assert.equal(requests.length, 0);
        page.once("dialog", (dialog) => dialog.accept());
        await personal.click();
        await expect(page.locator("#feedback")).toContainText("Fixture");
        assert.equal(requests.length, 1);
        assert.equal(requests[0].personalRequest, true);
        assert.equal(requests[0].targetLanguage, "en");
        assert.equal(requests[0].consent, true);
        const initial = await page.locator("#answerInput").inputValue();
        await page.locator("#ownWritingBtn").click();
        await expect(page.locator("#answerInput")).toHaveValue(wrong);
        await page.locator("#ownWritingBtn").click();
        await expect(page.locator("#answerInput")).toHaveValue(initial);
        await page.locator("#checkBtn").click();
        await expect(page.locator("#feedback .correction-sentence")).toHaveText(
          "She is a researcher.",
        );
      }
      await expect(
        page.locator("#feedback .correction-feedback"),
      ).toBeVisible();
      const categoryWidth = await page
        .locator("#feedback th[scope='row']")
        .first()
        .evaluate((node) => node.getBoundingClientRect().width);
      assert.ok(
        categoryWidth >= 96,
        `${language}/${width}: correction category width ${categoryWidth} must remain legible`,
      );
      await page.locator("#feedback .correction-feedback").screenshot({
        path: resolve(output, `${language}-${width}-feedback.png`),
      });
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: resolve(output, `${language}-${width}.png`),
        fullPage: true,
      });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        "page must not overflow horizontally",
      );
      const persisted = await page.locator("#answerInput").inputValue();
      if (language === "de") {
        await page.reload();
        for (let i = 0; i < 4; i++) await page.locator("#nextBtn").click();
        await expect(page.locator("#answerInput")).toHaveValue(persisted);
      }
      await page.evaluate((language) => {
        if (language === "de")
          localStorage.setItem(
            "GrammarAutomaticityV11_de",
            JSON.stringify({ learner: { allowOnlineAI: false } }),
          );
        else
          localStorage.setItem(
            "study-suite:learner-profile:v1",
            JSON.stringify({ privacy: { allowOnlineAI: false } }),
          );
      }, language);
      const before = requests.length;
      await page.locator("#checkBtn").click();
      await expect(page.locator("#feedback")).toContainText("روی دستگاه");
      await expect(page.locator("#feedback [data-personal-check]")).toHaveCount(
        0,
      );
      assert.equal(requests.length, before);
      const pack = JSON.parse(
        await readFile(
          resolve(
            root,
            app(language),
            `learning-core/curriculum-${language}.json`,
          ),
          "utf8",
        ),
      );
      const unit = pack.units.find((unit) =>
        unit.tasks.some(
          (task) =>
            task.partition === "practice" &&
            task.modality === "writing" &&
            task.answerPolicy === "closed" &&
            !task.constructionAssessment &&
            task.rejectedAnswers?.length,
        ),
      );
      const task = unit.tasks.find(
        (task) =>
          task.partition === "practice" &&
          task.modality === "writing" &&
          task.answerPolicy === "closed" &&
          !task.constructionAssessment &&
          task.rejectedAnswers?.length,
      );
      await page.goto(
        `${base}/practice?${new URLSearchParams({ task: task.id, level: unit.level, topic: unit.title })}`,
        { waitUntil: "domcontentloaded" },
      );
      await page
        .locator("#practice-response")
        .fill(task.rejectedAnswers[0].answer);
      await page
        .getByRole("button", { name: "ثبت و بررسی", exact: true })
        .click();
      await expect(
        page.locator(".correction-feedback [data-correction-section]"),
      ).toHaveCount(5);
      await expect(page.locator(".correction-feedback")).toHaveAttribute(
        "data-correction-verdict",
        "needs_repair",
      );
      await expect(page.locator("#practice-response")).toHaveValue(
        task.rejectedAnswers[0].answer,
      );
      assert.deepEqual(errors, []);
      report.cases.push({
        language,
        width,
        status: "passed",
        postCount: requests.length,
        preservedText: true,
        independentPractice:
          "known wrong response stays wrong with five-part feedback",
        pageErrors: errors,
      });
      await context.close();
    }
  }
  await writeFile(
    resolve(output, "report.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({ output, ...report }, null, 2));
} finally {
  await browser.close();
  for (const server of servers) server.close();
}
