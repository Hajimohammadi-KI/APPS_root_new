// node scripts/verify-personal-coach.mjs <English URL> <German URL>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const { chromium, webkit, devices, expect } = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
)("@playwright/test");
const origins = process.argv.slice(2).map((value) => new URL(value).origin);
assert.equal(origins.length, 2, "Supply the English and German origins");

// Read the held-out answers only in the test runner. Never inject a profile,
// score, saved stage or completed attempt into the running application.
const fixtures = JSON.parse(
  execFileSync(
    "bun",
    [
      "-e",
      `
 import { personalItems } from "./shared/learning-core/src/automaticity/personal-items";
 import { coachBank } from "./shared/learning-core/src/automaticity/coach-bank";
 const fixtures={};
 for (const language of ["en","de"]) {
   const task=coachBank.find(t=>t.id===language+"-order-study");
   const tests=personalItems(language,task.skill);
   fixtures[language]={id:task.id,skill:task.skill,correct:task.answer,wrong:task.wrong,answers:tests.map(item=>item.answers[0])};
 }
 console.log(JSON.stringify(fixtures));
`,
    ],
    { cwd: new URL("../", import.meta.url), encoding: "utf8" },
  ),
);
for (const language of ["en", "de"]) {
  const fixture = fixtures[language];
  assert.equal(fixture.answers.length, 8);
  assert.ok(
    fixture.answers.every(
      (answer) => typeof answer === "string" && answer.trim(),
    ),
  );
}

// These local dates straddle the Berlin daylight saving transition. A whole
// week must elapse after real training ends, regardless of clock or day changes.
const dayMs = 86400000;
const day = "2026-03-26";
const start = Date.UTC(2026, 2, 26, 11);
const end = start + 40 * 60000;

async function run(browser, options, lang, origin, profile) {
  const context = await browser.newContext({
    ...options,
    serviceWorkers: "block",
    timezoneId: "Europe/Berlin",
  });
  const errors = [],
    writes = [];
  try {
    // Synthetic returns must remain local, including when testing the public origins.
    await context.route("**/*", (route) => {
      const request = route.request();
      if (!["GET", "HEAD"].includes(request.method())) {
        writes.push(request.method());
        return route.abort();
      }
      return new URL(request.url()).origin === origin
        ? route.continue()
        : route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(18000);
    page.setDefaultNavigationTimeout(45000);
    const fixture = fixtures[lang];
    const get = () =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)),
        `automaticity:v2:${lang}:daily-coach`,
      );
    const cycle = async () => (await get()).personal.cycles[day];
    // Synthetic date jumps used to abandon the previous page mid-download.
    // WebKit can report that cancellation as an access error. Require a complete
    // curriculum response before every jump, without filtering any page errors.
    const catalog = "/learning-core/curriculum-" + lang + ".json";
    let received = 0;
    page.on("requestfinished", (request) => {
      if (new URL(request.url()).pathname === catalog) received++;
    });
    page.on("requestfailed", (request) => {
      if (new URL(request.url()).pathname === catalog)
        errors.push(request.failure()?.errorText ?? "Catalog request failed");
    });
    page.on("response", (response) => {
      if (new URL(response.url()).pathname === catalog && !response.ok())
        errors.push("Catalog HTTP " + response.status());
    });
    const checkCatalog = async () => {
      await page.waitForLoadState("networkidle");
      assert.ok(received > 0, "Curriculum download did not finish");
      received = 0;
    };
    const reload = async (time) => {
      await checkCatalog();
      await page.clock.setFixedTime(new Date(time));
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.locator("[data-coach-ready]")).toBeVisible({
        timeout: 18000,
      });
    };
    const fit = () =>
      expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
        )
        .toBeLessThanOrEqual(1);
    const phases = ["pre", "post", "day7", "day30"];
    const unknown = "QA private answer no match";
    const personal = page.locator("[data-personal-phase]");
    const input = page.locator("[data-personal-answer]");
    const question = async (phase) => {
      await expect(personal).toHaveAttribute("data-personal-phase", phase, {
        timeout: 18000,
      });
      await expect(input).toBeVisible();
      await expect(input).toHaveValue("");
    };
    const answer = async (phase, index) => {
      await question(phase);
      const other = phase === "pre" && index === 0;
      const text = other
        ? unknown
        : fixture.answers[phases.indexOf(phase) * 2 + index];
      // Type rather than paste, as copied answers cannot measure independent recall.
      await input.pressSequentially(text);
      await page.locator("[data-personal-submit]").click();
      await expect
        .poll(async () => (await cycle())?.[phase]?.length)
        .toBe(index + 1);
      const entry = await cycle();
      assert.equal(entry.skill, fixture.skill);
      assert.equal(entry[phase][index].result, other ? "other" : "match");
      assert.doesNotMatch(JSON.stringify(await get()), new RegExp(unknown));
      assert.ok(!JSON.stringify(entry).includes(text));
    };
    const pair = async (phase) => {
      await answer(phase, 0);
      await answer(phase, 1);
      await expect(
        page.locator(`[data-personal-phase="${phase}"]`),
      ).toHaveCount(0);
    };
    await page.clock.setFixedTime(new Date(start));
    await page.goto(origin + "/coach", { waitUntil: "domcontentloaded" });
    const setup = page.locator("[data-coach-form]");
    await expect(setup.locator("[name=minutes]")).toHaveValue("45", {
      timeout: 18000,
    });
    assert.equal(await get(), null);
    await setup.locator("[type=submit]").click();
    await page.locator("[data-personal-enable]").click();
    await question("pre");
    assert.equal((await get()).personal.enabled, true);
    await fit();

    // A reload between the two questions must preserve both cursor and opt-in.
    await answer("pre", 0);
    await reload(start + 1000);
    await answer("pre", 1);
    assert.equal((await get()).training?.attempts?.length ?? 0, 0);
    assert.equal((await cycle()).endedAt, undefined);
    const coach = page.locator("[data-adaptive-coach]");
    const bar = coach.locator("[data-guided]");
    const stage = (name) => expect(bar).toHaveAttribute("data-guided", name);
    const next = bar.locator("[data-advance]");
    const write = async (text) => {
      await coach.locator("[data-response]").fill(text);
      await coach.locator("[data-send]").click();
    };

    // Complete the ordinary five-block path, including a confirmed error and
    // a repair from memory. The personal responses cannot unlock these steps.
    await stage("retrieve");
    await expect(next).toBeDisabled();
    await expect(coach).toHaveAttribute("data-task", fixture.id);
    assert.deepEqual(
      await bar
        .locator("[data-stage-minutes]")
        .evaluateAll((nodes) =>
          nodes.map((el) => Number(el.dataset.stageMinutes)),
        ),
      [5, 10, 15, 10, 5],
    );
    await write(fixture.wrong);
    await expect(coach.locator("[data-verdict=error]")).toBeVisible();
    await next.click();
    await stage("automate");
    await write(fixture.correct);
    await next.click();
    await stage("spontaneous");
    await coach.locator("[data-conversation-response]").fill(fixture.correct);
    await coach.locator("[data-conversation-send]").click();
    await coach.locator("[data-next]").click();
    await next.click();
    await stage("revisePattern");
    await write(fixture.correct);
    assert.equal((await cycle()).endedAt, undefined);
    await page.clock.setFixedTime(new Date(end));
    await next.click();
    await question("post");
    assert.equal((await cycle()).endedAt, end);
    await pair("post");
    await stage("dailyReport");
    await next.click();
    await stage("complete");
    const baseline = await get();
    assert.equal(baseline.days[day].done.length, 5);
    assert.equal(baseline.training.attempts.length, 4);

    // Check both sides of each eligibility boundary. A long break should
    // not hide a due follow-up behind the coach's separate comeback plan.
    for (const [phase, delay] of [
      ["day7", 7],
      ["day30", 30],
    ]) {
      const due = end + delay * dayMs;
      await reload(due - 1);
      await expect(
        page.locator(`[data-personal-phase="${phase}"]`),
      ).toHaveCount(0);
      assert.equal((await cycle())[phase], undefined);
      await reload(due);
      await question(phase);
      if (phase === "day7") {
        // Postponing never creates evidence or permanently disables future checks.
        await page.locator("[data-personal-defer]").click();
        await reload(due + 1000);
        await expect(input).toHaveCount(0);
        assert.equal((await cycle()).day7, undefined);
        await page.locator("[data-personal-resume]").click();
      }
      await pair(phase);
      assert.ok((await cycle())[phase].every((row) => row.at >= due));
    }
    await reload(end + 30 * dayMs + 2000);
    const history = page.locator("details[data-personal-history]");
    await expect(history).toBeVisible();
    if (!(await history.evaluate((node) => node.open)))
      await history.locator(":scope > summary").click();
    const report = history.locator("[data-personal-cycle]");
    await expect(report).toHaveCount(1);
    // Paired baselines and follow-ups must describe exactly what was typed.
    // Exercise the real download and reject any unexpected private fields.
    const overview = history.locator("[data-personal-evidence]");
    await expect(overview).toContainText("7/8");
    for (const phase of phases.slice(1)) {
      await expect(
        overview.locator('[data-personal-pair="' + phase + '"]'),
      ).toContainText("1/2 → 2/2");
    }
    const downloaded = page.waitForEvent("download");
    await overview.locator("[data-personal-export]").click();
    const data = JSON.parse(
      await readFile(await (await downloaded).path(), "utf8"),
    );
    const comparison = {
      pairs: 1,
      baseline: 1,
      matches: 2,
      attemptsPerStage: 2,
      latePairs: 0,
    };
    assert.deepEqual(data, {
      version: 1,
      language: lang,
      measure: "personal-writing-target-matches",
      counts: {
        sessions: 1,
        independentBaselines: 1,
        independent: 8,
        matches: 7,
        unverified: 1,
        skipped: 0,
        assisted: 0,
        incomplete: 0,
        post: comparison,
        day7: comparison,
        day30: comparison,
      },
    });
    // The target label and actual elapsed interval should both be visible.
    for (const days of [7, 30]) {
      await expect(
        report.locator('[data-personal-summary="day' + days + '"]'),
      ).toContainText(
        new RegExp("(after " + days + " days|nach " + days + " Tagen)"),
      );
    }
    for (const phase of phases) {
      await expect(
        report.locator(`[data-personal-summary="${phase}"]`),
      ).toHaveAttribute("data-matches", phase === "pre" ? "1" : "2");
    }
    await fit();
    const final = await get();
    assert.deepEqual(final.training.attempts, baseline.training.attempts);
    assert.deepEqual(final.prefs, baseline.prefs);
    assert.deepEqual(final.snapshots, baseline.snapshots);
    await checkCatalog();
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    console.log(
      lang,
      profile,
      "45 min, pre/post, reload, deferral, 7/30 day checks, automatic private report passed",
    );
  } finally {
    await context.close();
  }
}

for (const [engine, options, profile] of [
  [
    chromium,
    { viewport: { width: 390, height: 900 }, isMobile: true, hasTouch: true },
    "390px",
  ],
  [webkit, devices["iPad Pro 11"], "iPad Pro 11"],
]) {
  const browser = await engine.launch();
  try {
    await Promise.all(
      ["en", "de"].map((lang, i) =>
        run(browser, options, lang, origins[i], profile),
      ),
    );
  } finally {
    await browser.close();
  }
}
