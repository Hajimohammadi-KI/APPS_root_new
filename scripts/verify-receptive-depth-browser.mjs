import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

// این بررسی انتشار، متن مرجع را با متن واقعاً قابل‌دسترسی در مرورگر مقایسه می‌کند.
const root = resolve(import.meta.dirname, "..");
const require = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
);
const { chromium, expect } = require("@playwright/test");
const enImport = JSON.stringify(
  resolve(
    root,
    "Apps/English/English-Automaticity/packages/content/src/integrated-skills.ts",
  ).replaceAll("\\", "/"),
);
const deImport = JSON.stringify(
  resolve(
    root,
    "Apps/Deutsch/Deutsch-Automaticity/packages/content/src/receptive-samples.ts",
  ).replaceAll("\\", "/"),
);
const generated = spawnSync(
  "bun",
  [
    "-e",
    `import{integratedSkillsLevels}from${enImport};import{getReceptiveSamples}from${deImport};console.log(JSON.stringify({en:integratedSkillsLevels.filter(l=>${process.argv.includes("--all-levels") ? "true" : "['B2','C1'].includes(l.cefr)"}).flatMap(l=>l.units),de:Object.fromEntries(['A1','A2','B1','B2','C1','C2'].map(l=>[l,getReceptiveSamples(l)]))}));`,
  ],
  { cwd: root, encoding: "utf8" },
);
assert.equal(generated.status, 0, generated.stderr);
const data = JSON.parse(generated.stdout);
const bases = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = [];
try {
  for (const width of [390, 1280])
    for (const language of ["en", "de"]) {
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
        if (language === "en")
          for (const unit of data.en)
            for (const skill of ["reading", "listening"]) {
              await page.goto(
                `${bases.en}/integrated-skills?unit=${unit.id}&skill=${skill}`,
                { waitUntil: "networkidle" },
              );
              await expect(
                page.getByRole("heading", { name: unit.title, exact: true }),
              ).toBeVisible({ timeout: 20000 });
              const text = unit[`${skill}Text`];
              const material = page
                .locator("#active-mission p")
                .filter({ hasText: text.slice(0, 50) })
                .first();
              await expect(material).toBeAttached({ timeout: 20000 });
              if (skill === "listening") {
                await expect(material).toBeHidden();
                await page
                  .getByRole("button", {
                    name: "Show support",
                    exact: true,
                  })
                  .click();
              }
              await expect(material).toBeVisible();
              await expect(material).toHaveText(text);
              await expect(
                page.getByRole("region", {
                  name: "Check one detail",
                  exact: true,
                }),
              ).toHaveCount(/^(?:b2|c1)-/u.test(unit.id) ? 3 : 2);
              assert.ok(
                await page.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth + 1,
                ),
              );
              report.push({ language, width, id: unit.id, skill });
            }
        if (language === "de")
          for (const [level, samples] of Object.entries(data.de)) {
            await page.goto(`${bases.de}/fertigkeiten?level=${level}`, {
              waitUntil: "networkidle",
            });
            const levelCard = page.locator(`details[data-level="${level}"]`);
            await levelCard.locator(":scope > summary").click();
            for (const [index, sample] of samples.entries()) {
              const card = page.locator(
                `[data-receptive-sample="${level}:${index + 1}"]`,
              );
              await card.locator(":scope > summary").click();
              const reading = card.locator('[data-receptive-mode="reading"]');
              const listening = card.locator(
                '[data-receptive-mode="listening"]',
              );
              const questions = "[data-receptive-question] fieldset:visible";
              await expect(reading).toBeVisible();
              await expect(listening).toBeHidden();
              await expect(
                reading.getByText(sample.passage, { exact: true }).first(),
              ).toHaveText(sample.passage);
              await expect(reading.locator(questions)).toHaveCount(
                1 + (sample.additionalChecks?.length ?? 0),
              );
              const modeButton = card.getByRole("button", {
                name: "شنیدن",
                exact: true,
              });
              await modeButton.click();
              await expect(reading).toBeHidden();
              await expect(listening).toBeVisible();
              const spoken = sample.listeningPassage ?? sample.passage;
              const transcript = listening
                .getByText(spoken, { exact: true })
                .first();
              await expect(transcript).toBeAttached();
              await expect(transcript).toBeHidden();
              await expect(listening.locator(questions)).toHaveCount(
                sample.listeningChecks?.length ??
                  1 + (sample.additionalChecks?.length ?? 0),
              );
              report.push({
                language,
                width,
                id: `${level}:${index + 1}`,
                skill: "reading+listening",
              });
              await card.locator(":scope > summary").click();
            }
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth + 1,
              ),
            );
          }
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
  console.log(
    JSON.stringify({
      passed: report.length,
      enUnits: data.en.length,
      deSamples: Object.values(data.de).flat().length,
      widths: [390, 1280],
    }),
  );
} finally {
  await browser.close();
}
