import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve, join } from "node:path";
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const bases = [
  process.argv[2] ?? "http://127.0.0.1:3202",
  process.argv[3] ?? "http://127.0.0.1:3210",
];
async function checkSentences(page, lang) {
  const german = lang === "de";
  const card = page.locator("#coach-sentences");
  await expect(card).toBeVisible({ timeout: 8000 });
  const count = card.locator("[data-sentence-count]");
  const choice = (name) => card.getByRole("button", { name, exact: true });
  await expect(card.locator("select option")).toHaveCount(10);
  await expect(count).toContainText("0 / 30");
  await choice(
    german ? "Ich habe 25 Jahre alt." : "I am agree with you.",
  ).click();
  await expect(card.locator("[data-result=retry] [lang=fa]")).toBeVisible();
  await expect(count).toContainText("0 / 30");
  await choice(german ? "Ich bin 25 Jahre alt." : "I agree with you.").click();
  await expect(card.locator("[data-result=right]")).toBeVisible();
  await expect(count).toContainText("1 / 30");
  await card.locator("[data-connectors]").click();
  const search = card.getByRole("searchbox");
  const picker = card.locator("select");
  await picker.selectOption(german ? "frontTime" : "negative");
  const expand = card.locator("[aria-controls=dc-s-terms]");
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.click();
  await expect(card.locator(".dc-terms button").last()).toBeVisible();
  await expect(expand).toHaveAttribute("aria-expanded", "true");
  await expand.click();
  await expect(card.locator(".dc-terms button")).toHaveCount(6);
  await search.fill(german ? "obwohl" : "only then");
  await choice(german ? "obwohl" : "only then").click();
  await choice(
    german
      ? "Ich gehe spazieren, obwohl es regnet."
      : "Only then did I understand the problem.",
  ).click();
  await expect(card.locator("[data-result=right] [lang=fa]")).toBeVisible();
  await expect(count).toContainText("1 / ");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
    false,
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(count).toContainText("1 / 30", { timeout: 12000 });
  await card.locator("[data-connectors]").click();
  await expect(count).toContainText("1 / ");
}
async function verifyFreshOfflineCoach(url, lang) {
  const context = await browser.newContext({
    serviceWorkers: "allow",
    viewport: { width: 390, height: 844 },
    timezoneId: "Europe/Berlin",
  });
  try {
    const page = await context.newPage();
    const writes = [];
    await context.route("**/*", (route) => {
      const req = route.request();
      if (!["GET", "HEAD"].includes(req.method())) writes.push(req.method());
      return !["GET", "HEAD"].includes(req.method()) ||
        new URL(req.url()).origin !== url
        ? route.abort()
        : route.continue();
    });
    const res = await page.goto(url + "/coach", {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    assert.equal(res?.status(), 200);
    await page.locator("[data-coach-ready]").waitFor();
    await page.locator("[data-coach-form] [name=minutes]").selectOption("30");
    await page.locator("[data-coach-form] button[type=submit]").click();
    const step = page.locator("[data-coach-plan] input[type=checkbox]").first();
    await step.check();
    await expect(step).toBeChecked();
    await page.waitForFunction(
      () => !!navigator.serviceWorker.controller,
      null,
      { timeout: 45000 },
    );
    await context.setOffline(true);
    const reload = await page.reload({
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });
    assert.equal(reload?.status(), 200);
    await page.locator("[data-coach-ready]").waitFor({ timeout: 15000 });
    await expect(step).toBeChecked();
    await checkSentences(page, lang);
    const writing = page.locator("#coach-writing");
    await writing.locator("textarea").fill("Offline test entry");
    await writing.locator("button[type=submit]").click();
    await expect(writing).toContainText("Offline test entry");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(writing).toContainText("Offline test entry", {
      timeout: 10000,
    });
    await expect(step).toBeChecked();
    assert.deepEqual(writes, []);
    console.log(
      lang,
      "fresh direct link, first offline reload and saved writing passed",
    );
  } finally {
    await context.close();
  }
}

try {
  await Promise.all(
    bases.map(async (base, index) => {
      const url = new URL(base).origin,
        lang = index ? "de" : "en";
      const label = index ? "Tagescoach" : "Daily coach";
      await verifyFreshOfflineCoach(url, lang);
      for (const width of [390, 1280]) {
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          serviceWorkers: "block",
          timezoneId: "Europe/Berlin",
        });
        const errors = [],
          writes = [];
        await context.route("**/*", (route) => {
          const r = route.request();
          if (!["GET", "HEAD"].includes(r.method())) writes.push(r.method());
          return new URL(r.url()).origin !== url ||
            !["GET", "HEAD"].includes(r.method())
            ? route.abort()
            : route.continue();
        });
        try {
          const page = await context.newPage();
          page.on("pageerror", (e) => errors.push(e.message));
          page.setDefaultTimeout(url.startsWith("https:") ? 30000 : 7500);
          page.setDefaultNavigationTimeout(40000);
          const visit = async (route) => {
            const res = await page.goto(url + route, {
              waitUntil: "domcontentloaded",
            });
            assert.equal(res.status(), 200);
          };
          const freeze = async (days) =>
            page.clock.setFixedTime(
              new Date(Date.UTC(2026, 11, 20 + days, 12)),
            );
          const visible = async () => {
            await page.locator("[data-coach-ready]").waitFor();
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth + 1,
              ),
              false,
            );
          };
          const shot = async (kind) => {
            if (process.env.COACH_SCREENSHOTS)
              await page.screenshot({
                path: join(
                  process.env.COACH_SCREENSHOTS,
                  lang + "-" + width + "-" + kind + ".png",
                ),
              });
          };
          await freeze(0);
          await visit("/");
          // A new profile reads the home link in its default support language.
          // The destination heading must still identify the target-language coach.
          const link = page.locator('.lh-hero a[href="/coach"]');
          await expect(link).toHaveAttribute("lang", "fa", { timeout: 8500 });
          await expect(link).toHaveAttribute("dir", "rtl");
          await expect(link).toHaveText("مربی روزانه · ۴۵ یا ۱۰ دقیقه");
          await link.click();
          await visible();
          await expect(page.locator("h1").first()).toHaveText(label);
          await shot("setup");
          const form = page.locator("[data-coach-form]");
          await form
            .locator("[name=goal]")
            .fill(
              index
                ? "Zwei Minuten frei sprechen"
                : "Speak freely for two minutes",
            );
          await form.locator("[name=minutes]").selectOption("60");
          await form.locator("[name=starter]").setChecked(width === 390);
          await form.locator("[type=submit]").click();
          const tasks = page.locator("[data-coach-task]"),
            steps = tasks.getByRole("checkbox");
          await expect(steps).toHaveCount(width === 390 ? 3 : 6);
          await checkSentences(page, lang);
          await page.locator("#coach-sentences").scrollIntoViewIfNeeded();
          await shot("connectors");
          await expect(page.locator("[data-coach-total]")).toContainText(
            width === 390 ? "30" : "60",
          );
          const localWriting = page.locator("#coach-writing");
          if (width === 1280) {
            const open = tasks.locator('a[href="#coach-writing"]').first();
            await expect(open).toBeVisible();
            await open.click();
            await expect(localWriting).toBeFocused();
          }
          await expect(
            page.locator(
              '.daily-coach a[href="/notebook"],.daily-coach a[href="/notizbuch"]',
            ),
          ).toHaveCount(0);
          await localWriting
            .locator("[name=draft]")
            .fill("First version.\nA second line.");
          await localWriting.locator("[type=submit]").click();
          await expect(localWriting).toContainText("First version.");
          await expect(steps.first()).not.toBeChecked();
          await steps.first().check();
          await page.reload({ waitUntil: "domcontentloaded" });
          await visible();
          await expect(steps.first()).toBeChecked();
          await shot("plan");
          const collection = page.locator("#coach-cards");
          await collection.locator("[name=cue]").fill("a test");
          await collection.locator("[name=answer]").fill("eine Probe");
          await collection.locator("[type=submit]").click();
          await expect(page.locator("[name=cue]")).toHaveValue("");
          if (width === 390) {
            const sample = page.locator("#coach-snapshot");
            for (const n of ["listening", "speaking", "reading", "writing"])
              await sample.locator("[name=" + n + "]").selectOption("1");
            await sample.locator("[name=sample]").fill("First sample");
            await sample.locator("[type=submit]").click();
            await expect(sample).toContainText("First sample");
          }
          for (let i = 1; i < (await steps.count()); i++)
            await steps.nth(i).check();
          await expect(page.locator("[data-coach-complete]")).toBeVisible();
          await freeze(1);
          await visit("/coach");
          await visible();
          await expect(steps.first()).not.toBeChecked();
          await expect(localWriting).toContainText("First version.");
          await expect(page.locator("[data-coach-plan]")).toHaveAttribute(
            "data-coach-plan",
            width === 390 ? "start2" : "regular60",
          );
          const review = page.locator("[data-card-review]");
          await expect(review).toContainText("a test");
          await expect(review).not.toContainText("eine Probe");
          await review.locator("button").first().click();
          await expect(review).toContainText("eine Probe");
          await review.locator("[data-rating=easy]").click();
          await expect(review).toHaveCount(0);
          if (width === 390) {
            await freeze(28);
            await visit("/coach");
            await visible();
            await expect(page.locator("[data-coach-plan]")).toHaveAttribute(
              "data-coach-plan",
              "return1",
            );
            const sample = page.locator("#coach-snapshot");
            await expect(sample.locator("[name=sample]")).toBeVisible();
            for (const n of ["listening", "speaking", "reading", "writing"])
              await sample.locator("[name=" + n + "]").selectOption("2");
            await sample.locator("[name=sample]").fill("Another sample");
            await sample.locator("[type=submit]").click();
            await expect(sample).toContainText("First sample");
            await expect(sample).toContainText("Another sample");
          }
          await visible();
          assert.deepEqual(errors, []);
          assert.deepEqual(writes, []);
          console.log(
            lang,
            width,
            "coach, session, recall, progress and privacy passed",
          );
        } finally {
          await context.close();
        }
      }
    }),
  );
} finally {
  await browser.close();
}
