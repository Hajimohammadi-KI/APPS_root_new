// Read-only UI flow with fresh browser profiles and synthetic answers.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
const root = resolve(import.meta.dirname, "..");
const { chromium, webkit, expect } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const source = pathToFileURL(
  resolve(root, "shared/learning-core/src/automaticity/placement.ts"),
).href;
const bank = pathToFileURL(
  resolve(root, "shared/learning-core/src/automaticity/placement-bank.ts"),
).href;
const fixtureSource =
  "const {placementStep,placementResult}=await import(" +
  JSON.stringify(source) +
  ");const {placementLevels}=await import(" +
  JSON.stringify(bank) +
  ");const rows=[];for(const lang of ['en','de'])for(const [variant,rank] of [[0,3],[1,1],[1,-1]]){const answers=[],steps=[];const round={variant,method:'extended-v2',answers};for(let q;q=placementStep(lang,round);){const answer=rank<0?null:placementLevels.indexOf(q.level)<=rank?q.correct:(q.correct+1)%3;steps.push({prompt:q.prompt,answer});answers.push(answer)}const r=placementResult(lang,round);rows.push({lang,variant,rank,steps,answers,level:r.estimatedLevel})}console.log(JSON.stringify(rows));";
const fixtures = JSON.parse(
  execFileSync("bun", ["-e", fixtureSource], { cwd: root, encoding: "utf8" }),
);
const bases = {
  en: process.argv[2] ?? "http://127.0.0.1:3202",
  de: process.argv[3] ?? "http://127.0.0.1:3210",
};
let failed = 0;
for (const engine of ["chromium", "webkit"]) {
  const browser =
    engine === "chromium"
      ? await chromium.launch({ channel: "msedge", headless: true })
      : await webkit.launch({ headless: true });
  try {
    for (const lang of ["en", "de"]) {
      const base = bases[lang],
        origin = new URL(base).origin,
        prefix = "automaticity:v2:" + lang + ":";
      const context = await browser.newContext({
        viewport: { width: engine === "chromium" ? 1280 : 390, height: 900 },
        serviceWorkers: "block",
      });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin &&
        ["GET", "HEAD"].includes(route.request().method()) &&
        !new URL(route.request().url()).pathname.startsWith("/api/")
          ? route.continue()
          : route.abort(),
      );
      const page = await context.newPage();
      const placement = page.locator("[data-placement]"),
        field = (name) => placement.locator("[data-placement-" + name + "]");
      const button = field("start");
      const read = () =>
        page.evaluate(
          (k) => JSON.parse(localStorage.getItem(k)),
          prefix + "placement",
        );
      const open = async () => {
        await button.click();
        await expect(placement.locator("dialog")).toBeVisible();
      };
      const solve = async (fixture, paused = false) => {
        for (const [index, step] of fixture.steps.entries()) {
          if (paused && index === 7) {
            await field("close").click();
            const saved = await read();
            assert.deepEqual(
              saved.pending.answers,
              fixture.answers.slice(0, index),
            );
            await page.reload();
            await expect(button).toBeVisible();
            await open();
          }
          await expect(field("question")).toHaveText(step.prompt);
          assert.ok(
            await placement
              .locator("dialog")
              .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
            "placement overflows dialog",
          );
          await expect(field("next")).toBeDisabled();
          await placement
            .locator(
              "[data-placement-option='" +
                (step.answer === null ? "unsure" : step.answer) +
                "']",
            )
            .click();
          await field("next").click();
        }
        await expect(field("result")).toBeVisible();
        assert.deepEqual((await read()).completed.answers, fixture.answers);
        assert.equal((await read()).completed.method, "extended-v2");
        assert.equal(await field("domain").count(), 3);
        if (fixture.level) {
          await expect(field("level-estimate")).toContainText(fixture.level);
          const href = await field("practice").getAttribute("href");
          assert.equal(
            new URL(href, base).searchParams.get("level"),
            fixture.level,
          );
        } else {
          await expect(field("level-estimate")).not.toContainText(/[ABC][12]/);
          await expect(
            placement.locator("[data-placement-answer=error]"),
          ).toHaveCount(0);
        }
      };
      try {
        await page.goto(base);
        await page.evaluate(
          (k) => localStorage.setItem(k, "A2"),
          prefix + "level",
        );
        await page.reload();
        await expect(button).toBeVisible();
        // Optional questions are independent of placement and require no network.
        const initial = await read();
        await field("survey-start").click();
        const survey = field("survey");
        await expect(survey).toBeVisible();
        for (const [name, value] of Object.entries({
          goal: "work",
          minutes: "10",
          focus: "speaking",
          canDo: "assisted",
          clarity: "partly",
          difficulty: "hard",
          meaning: "unsure",
        }))
          await survey
            .locator(`[data-survey-field="${name}"]`)
            .selectOption(value);
        await survey.locator("[data-survey-save]").click();
        await expect(
          survey.locator('[data-survey-status="saved"]'),
        ).toBeVisible();
        assert.deepEqual(await read(), initial);
        await field("close").click();
        await page.reload();
        await field("survey-start").click();
        await expect(survey.locator('[data-survey-field="goal"]')).toHaveValue(
          "work",
        );
        await expect(
          survey.locator('[data-survey-field="clarity"]'),
        ).toHaveValue("partly");
        await expect(survey.locator('[data-survey-field="canDo"]')).toHaveValue(
          "assisted",
        );
        assert.ok(
          await placement
            .locator("dialog")
            .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
        );
        await field("close").click();
        await open();
        const target = fixtures.find(
          (x) => x.lang === lang && x.variant === 0 && x.rank === 3,
        );
        await solve(target, true);
        const completed = (await read()).completed;
        await placement.locator("[data-result-history]").click();
        await expect(field("history-row")).toHaveCount(1);
        await expect(
          field("history-row").first().locator("time"),
        ).toHaveAttribute("datetime", /T/);
        await field("close").click();
        await open();
        await field("probe-open").click();
        await expect(field("probe-compare")).toBeDisabled();
        await field("probe").fill("A private attempt");
        await field("probe-compare").click();
        await expect(field("probe-example")).toBeVisible();
        assert.deepEqual((await read()).completed, completed);
        assert.ok(!JSON.stringify(await read()).includes("A private attempt"));
        assert.equal(
          await page.evaluate((k) => localStorage.getItem(k), prefix + "level"),
          "A2",
        );
        await field("retry").click();
        assert.deepEqual((await read()).completed, completed);
        // Der Web-Lock kann asynchron erworben werden; gespeicherten Zustand abwarten.
        await expect.poll(async () => (await read()).pending?.variant).toBe(1);
        await field("close").click();
        await field("history-start").click();
        await expect(field("history-row")).toHaveCount(1);
        await field("close").click();
        await open();
        const unknown = fixtures.find((x) => x.lang === lang && x.rank === -1);
        await solve(unknown);
        await placement.locator("[data-result-history]").click();
        await expect(field("history-row")).toHaveCount(2);
        await expect(field("history-row").locator("time")).toHaveCount(2);
        await expect(field("history-row").last()).toContainText("B2");
        await field("close").click();
        await page.reload();
        await field("history-start").click();
        await expect(field("history-row")).toHaveCount(2);
        // Another tab can contribute an immutable result to the open history.
        const otherTab = await context.newPage();
        await otherTab.goto(base);
        await otherTab.evaluate((prefix) => {
          const key = Object.keys(localStorage).find((k) =>
            k.startsWith(prefix + "placement-attempt:"),
          );
          const row = JSON.parse(localStorage.getItem(key));
          const id = "10000000-0000-4000-8000-000000000001";
          localStorage.setItem(
            prefix + "placement-attempt:" + id,
            JSON.stringify({
              ...row,
              id,
              completedAt: "2026-12-29T00:00:00.000Z",
            }),
          );
        }, prefix);
        await expect(field("history-row")).toHaveCount(3);
        await otherTab.close();
        assert.equal(
          await page.evaluate((k) => localStorage.getItem(k), prefix + "level"),
          "A2",
        );
        await field("close").click();
        // An older result remains readable, but does not masquerade as an extended level.
        await page.evaluate(
          ({ key, lang }) =>
            localStorage.setItem(
              key,
              JSON.stringify({
                version: 1,
                language: lang,
                completed: { variant: 0, answers: [0, 1, 0] },
              }),
            ),
          { key: prefix + "placement", lang },
        );
        await page.reload();
        await open();
        await expect(field("result")).toBeVisible();
        assert.equal(await field("domain").count(), 0);
        await placement.locator("[data-result-history]").click();
        await expect(field("history-row")).toHaveCount(4);
        await expect(field("history-row").locator("time")).toHaveCount(3);
        await field("close").click();
        await open();
        await field("retry").click();
        await expect
          .poll(async () => (await read()).pending?.method)
          .toBe("extended-v2");
        console.log(
          "PASS",
          engine,
          lang,
          "B2 estimate, paused resume, all-unknown retake, dated history, live cross-tab history, legacy unknown date, optional survey, original level retained",
        );
      } catch (error) {
        failed++;
        console.error("FAIL", engine, lang, error.message);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
if (failed) process.exitCode = 1;
