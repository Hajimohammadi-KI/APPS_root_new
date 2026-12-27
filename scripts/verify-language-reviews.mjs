import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
const require = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
const [dir, ...bases] = process.argv.slice(2);
const temp = await mkdtemp(join(tmpdir(), "review-check-"));
const errors = [];
async function checkForm(file, kind, language, total, width) {
  const context = await browser.newContext({
    viewport: { width, height: 830 },
    serviceWorkers: "block",
  });
  try {
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await context.route("**/*", (route) => {
      if (route.request().url().startsWith("file:")) return route.continue();
      errors.push("unexpected network access in review form");
      return route.abort();
    });
    await page.goto(pathToFileURL(resolve(file)).href);
    const cases = page.locator("article");
    await expect(cases).toHaveCount(total);
    await expect(page.locator("article input:checked")).toHaveCount(0);
    await expect(page.locator("article details[open]")).toHaveCount(0);
    await expect(page.locator("audio")).toHaveCount(kind === "speech" ? 1 : 0);
    if (kind === "speech")
      await expect
        .poll(() => page.locator("audio").evaluate((a) => a.readyState))
        .toBeGreaterThan(0);
    await page.locator("#reviewer").fill(width === 360 ? "S01" : "S02");
    await page
      .locator("#qualification")
      .fill("Synthetic browser verification only");
    for (const article of await cases.all()) {
      await article.locator("summary").click();
      await article.locator("input[value=uncertain]").check();
      await article.locator("[data-observation]").fill("Synthetic observation");
      await article.locator("[data-next]").fill("Synthetic follow-up");
    }
    await page.locator("#independent").check();
    if (kind === "speech") {
      const downloads = [];
      page.on("download", () => downloads.push(true));
      await page.locator("button[type=submit]").click();
      await expect(page.locator("[role=status]")).toContainText(
        language === "en" ? "Listen" : "Höre",
      );
      assert.equal(downloads.length, 0);
      await page.locator("audio").evaluate(async (player) => {
        player.muted = true;
        await player.play();
      });
      await expect
        .poll(() => page.locator("audio").evaluate((player) => player.ended))
        .toBe(true);
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 5000 }),
      page.locator("button[type=submit]").click(),
    ]);
    const result = JSON.parse(await readFile(await download.path(), "utf8"));
    assert.equal(result.language, language);
    assert.equal(result.kind, kind);
    assert.equal(result.rows.length, total);
    assert.equal(result.independent, true);
    assert.equal(result.exposure, kind === "speech" ? "played" : "opened");
    for (const row of result.rows) {
      assert.match(row.id, /^[a-f0-9]{64}$/);
      assert.equal(row.verdict, "uncertain");
      assert.deepEqual(Object.keys(row).sort(), [
        "id",
        "next",
        "observation",
        "verdict",
      ]);
    }
    assert.doesNotMatch(
      JSON.stringify(result),
      /data:audio|synthetic private|Consequently|Folglich/i,
    );
    assert.deepEqual(errors, []);
    console.log(
      language,
      width,
      kind,
      total,
      "offline answers, no external traffic",
    );
    return result;
  } finally {
    await context.close();
  }
}
async function checkStudio(language, base, width) {
  const en = language === "en";
  const context = await browser.newContext({
    viewport: { width, height: 880 },
    permissions: ["microphone"],
    serviceWorkers: "block",
  });
  try {
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === new URL(base).origin &&
      ["GET", "HEAD"].includes(route.request().method())
        ? route.continue()
        : route.abort(),
    );
    await context.addInitScript(() => {
      window.Worker = class {
        constructor() {
          throw Error("Offline test");
        }
      };
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/studio", base).href, {
      waitUntil: "networkidle",
    });
    const recorder = page.locator("#studio-recording"),
      options = page.locator(".studio-options");
    await options.locator(":scope > summary").click();
    const level = width === 360 ? "C1" : "C2";
    await options.locator("select").first().selectOption(level);
    await expect(options.locator(":scope > summary")).toContainText(level);
    const text = recorder.locator("textarea").first();
    await text.fill("Synthetic private <b>safe</b>.");
    const tip = page.locator("[data-discourse-tip]");
    const pair = page.locator("[data-review-pair]");
    await expect(pair).toBeVisible();
    await tip.locator("summary").click();
    const example = en
      ? "Costs fell. Therefore, we may stay. It does not always help."
      : "Die Kosten sanken. Deshalb könnten wir bleiben. Das hilft nicht immer.";
    await text.fill(example);
    const questions = tip.locator(".discourse-questions");
    await expect(questions).toContainText(
      en ? "Sentence 2 · “Therefore”" : "Satz 2 · „Deshalb“",
    );
    await expect(questions).not.toContainText(
      en ? "strong wording" : "starke Formulierung",
    );
    if (!en)
      await expect(tip.locator("[data-discourse-fa]")).toContainText("جملهٔ 2");
    await expect(text).toHaveValue(example);
    await text.fill("Synthetic private <b>safe</b>.");
    async function capture(button, kind) {
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 7000 }),
        button.click(),
      ]);
      const file = join(temp, [language, width, kind].join("-") + ".html");
      await download.saveAs(file);
      const rating = await checkForm(file, kind, language, 1, width);
      const value = (reviewer) => ({
        name: reviewer + ".json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ ...rating, reviewer })),
      });
      const source = {
        name: "original.html",
        mimeType: "text/html",
        buffer: await readFile(file),
      };
      await pair.locator("summary").click();
      const input = pair.locator("input[type=file]");
      await input.setInputFiles([source, value("T01"), value("t01")]);
      await expect(pair.locator("[role=alert]")).toBeVisible();
      await input.setInputFiles([source, value("T01"), value("T02")]);
      await expect(pair.locator("[data-pair-report]")).toHaveAttribute(
        "data-unresolved",
        "1",
      );
      await expect(pair.locator("[role=alert]")).toHaveCount(0);
      await expect(pair.locator("[data-pair-report]")).toHaveAttribute(
        "data-kind",
        kind,
      );
      await expect(pair.locator('[data-case-number="1"]')).toContainText("1");
      await expect(pair.locator("[data-pair-report]")).not.toContainText(
        rating.rows[0].id.slice(0, 12),
      );
      await expect(pair.locator("label.rr-picker")).toBeVisible();
      await expect(input).toHaveCSS("opacity", "0");
      if (kind === "discourse")
        await expect(pair.locator("[data-review-level]")).toHaveAttribute(
          "data-review-level",
          level,
        );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const [report] = await Promise.all([
        page.waitForEvent("download"),
        pair.locator("[data-pair-download]").click(),
      ]);
      const content = await readFile(await report.path(), "utf8");
      assert.equal(JSON.parse(content).readyForProduction, false);
      assert.doesNotMatch(content, /Synthetic|data:audio|T01|T02/iu);
      await pair.locator("[data-pair-clear]").click();
      await expect(pair.locator("[data-pair-report]")).toHaveCount(0);
      await pair.locator("summary").click();
      return readFile(file, "utf8");
    }
    const html = await capture(tip.locator("button"), "discourse");
    assert.ok(html.includes("&lt;b&gt;safe&lt;/b&gt;") && html.includes(level));
    await expect(text).toHaveValue("Synthetic private <b>safe</b>.");
    await text.fill("");
    if (!(await options.evaluate((el) => el.open)))
      await options.locator(":scope > summary").click();
    await page.locator(".mode-cards button").nth(2).click();
    const panel = page.locator(".speech-practice-disclosure .speech-practice");
    await expect(panel).toBeVisible();
    const typed = en ? "I need 2 books" : "Ich brauche 2 Bücher";
    const field = panel.getByLabel(
      en ? "Target sentence (optional)" : "Zielsatz (optional)",
    );
    await field.fill(typed);
    await text.fill(typed);
    const match = panel.locator("[data-transcript-match]");
    await expect(match).toContainText(
      en
        ? "The transcript matches the target text"
        : "Der Transkripttext entspricht dem Zieltext",
    );
    await expect(panel).not.toContainText(
      /Die erkannten Wörter entsprechen|The recognized words match/iu,
    );
    await text.fill(typed.replace("2", "3"));
    await expect(match).toHaveCount(0);
    await field.fill("...");
    await text.fill("...");
    await expect(match).toHaveCount(0);
    await text.fill("");
    await field.fill("");
    await recorder
      .getByRole("button", { name: en ? /^Record$/ : /شروع ضبط/ })
      .click();
    await page.waitForTimeout(1000);
    await recorder
      .getByRole("button", { name: en ? /Stop$/ : /توقف ضبط/ })
      .click();
    await expect(panel.locator("audio").first()).toBeVisible();
    const target = panel.getByLabel(
      en ? "Target sentence (optional)" : "Zielsatz (optional)",
    );
    await target.fill("");
    // The adjacent learner tools can stay in Persian on the same screen.
    const human = panel.locator(".human-speech-review");
    await expect(human).toHaveAttribute("lang", en ? "en" : "de");
    await expect(human).toHaveAttribute("dir", "ltr");
    await human.locator("summary").click();
    const format = human.locator("[data-review-format]");
    await expect(format).toHaveValue("print");
    await format.selectOption("form");
    await expect(human.locator("button")).toBeDisabled();
    await target.fill("...");
    await expect(human.locator("button")).toBeDisabled();
    await target.fill("Synthetic private target");
    const speech = await capture(human.locator("button"), "speech");
    // The recording and learner response remain synthetic in this exercise.
    assert.doesNotMatch(speech, /lang="fa"|dir="rtl"|\p{Script=Arabic}/u);
    assert.ok(
      speech.includes("Synthetic private target") &&
        speech.includes("data:audio/"),
    );
    await expect(target).toHaveValue("Synthetic private target");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
// Exercise the offline volunteer form with synthetic choices only. Failed
// submissions must retain existing fields and must not download a report.
async function checkObservation(file, width, language) {
  const context = await browser.newContext({
    viewport: { width, height: 820 },
    serviceWorkers: "block",
  });
  try {
    const formURL = pathToFileURL(resolve(file)).href;
    await context.route("**/*", (route) => {
      if (route.request().url() === formURL) return route.continue();
      errors.push("unexpected request from observation form");
      return route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.name));
    const downloads = [];
    page.on("download", (download) => downloads.push(download));
    await page.goto(formURL);
    await expect(page.locator("form")).toHaveAttribute(
      "data-version",
      "language-navigation-v2",
    );
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.selectOption("[name=language]", language);
    await page.selectOption("[name=code]", "P01");
    const confirm = page.locator("[name=consent]");
    await expect(confirm).not.toBeChecked();
    const submit = page.locator("button[type=submit]");
    for (const part of await page.locator("fieldset").all()) {
      await part.locator("input").fill("38.5");
      await part.locator("select").selectOption("help");
    }
    // Missing consent and a partially filled optional observation are both
    // recoverable without serializing an incomplete or misleading result.
    await submit.click();
    await expect(confirm).toBeFocused();
    await confirm.check();
    const present = width < 600 ? "mobile" : "desktop";
    const row = page.locator('[data-today-device="' + present + '"]');
    const method = present === "mobile" ? "reader" : "keyboard";
    await row.locator("select").nth(0).selectOption(method);
    await submit.click();
    await expect(row.locator("input")).toBeFocused();
    await expect(page.locator("[role=status]")).toContainText("هر چهار");
    assert.equal(downloads.length, 0);
    await row.locator("input").fill("23.5");
    await row.locator("select").nth(1).selectOption("alone");
    await row.locator("select").nth(2).selectOption("feedback");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 5000 }),
      submit.click(),
    ]);
    assert.equal(
      download.suggestedFilename(),
      "navigation-" + language + "-P01.json",
    );
    const result = JSON.parse(await readFile(await download.path(), "utf8"));
    assert.deepEqual(Object.keys(result).sort(), [
      "code",
      "consented",
      "language",
      "rows",
      "today",
      "version",
    ]);
    assert.equal(result.language, language);
    assert.equal(result.consented, true);
    assert.equal(result.rows.length, 6);
    assert(
      result.rows.every((r) => r.seconds === 38.5 && r.outcome === "help"),
    );
    assert.equal(result.today.length, 2);
    for (const entry of result.today) {
      assert.deepEqual(
        entry,
        entry.device === present
          ? {
              device: present,
              method,
              seconds: 23.5,
              outcome: "alone",
              barrier: "feedback",
            }
          : {
              device: present === "mobile" ? "desktop" : "mobile",
              method: "",
              seconds: null,
              outcome: "",
              barrier: "",
            },
      );
    }
    assert.equal(downloads.length, 1);
    assert.deepEqual(errors, []);
    console.log(
      language,
      width,
      "offline observation, consent, keyboard focus and empty trial passed",
    );
  } finally {
    await context.close();
  }
}
try {
  for (const [i, lang] of ["en", "de"].entries()) {
    for (const width of [360, 1280]) {
      // Older packets have no daily exercise section. Keep those usable.
      const observation = join(dir, "Observation-v2.html");
      if (dir !== "-" && existsSync(observation))
        await checkObservation(observation, width, lang);
      if (dir !== "-")
        await checkForm(
          join(dir, (i === 0 ? "English" : "German") + "-C1-C2.html"),
          "discourse",
          lang,
          12,
          width,
        );
      if (bases[i]) await checkStudio(lang, bases[i], width);
    }
  }
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
}
