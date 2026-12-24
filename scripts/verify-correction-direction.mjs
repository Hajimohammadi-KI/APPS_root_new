import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const { chromium, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const origins = process.argv.slice(2);
if (origins.length !== 2) throw Error("Supply English and German origins");
const out = process.env.CORRECTION_PREVIEWS;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
let errors = 0;
try {
  for (const width of [390, 1280, 320]) {
    await Promise.all(
      origins.map(async (base, i) => {
        const lang = i ? "de" : "en",
          task = i
            ? "de.c.086.retrieve.1.cues-202611013.errors-202611041.writing"
            : "en.c.007.retrieve.checks-202611031-0.writing";
        const input = i
          ? "Ich stehe jeden Mogen um sieben Uhr auf."
          : "My friend drinks coffee every mornig.";
        const target = i
          ? "Ich stehe jeden Morgen um sieben Uhr auf."
          : "My friend drinks coffee every morning.";
        const ctx = await browser.newContext({
          viewport: { width, height: 855 },
          serviceWorkers: "block",
        });
        await ctx.route("**/*", (route) =>
          route.request().method() === "GET" &&
          new URL(route.request().url()).origin === base &&
          !new URL(route.request().url()).pathname.startsWith("/api/")
            ? route.continue()
            : route.abort(),
        );
        const page = await ctx.newPage();
        page.setDefaultTimeout(9500);
        const faults = [];
        page.on("pageerror", (e) => faults.push(e.message));
        try {
          await page.goto(base + "/practice?task=" + task);
          const answer = page.locator("#practice-response"),
            card = page.locator(".correction-feedback").first();
          await answer.fill(input);
          await page.locator(".task-panel form button[type=submit]").click();
          await expect(card).toBeVisible();
          const more = card.locator(".lesson-feedback-details > summary");
          if (await more.count()) await more.click();
          const section = (name) =>
            card.locator('[data-correction-section="' + name + '"]');
          const rule = section("rule").locator("p").first();
          await expect(rule).toBeVisible();
          await section("correction").evaluate((el) =>
            el.scrollIntoView({ block: "start" }),
          );
          await page.evaluate(() => document.fonts.ready);
          if (out)
            await page.screenshot({
              path: resolve(out, lang + "-" + width + ".png"),
            });
          const facts = await card.evaluate((el) => ({
            verdict: el.dataset.correctionVerdict,
            rule: getComputedStyle(
              el.querySelector('[data-correction-section="rule"] p'),
            ).direction,
            answers: el.querySelector(".correction-sentence")?.innerText,
            rows: el.querySelectorAll("tbody tr").length,
          }));
          console.log(lang, width, JSON.stringify(facts));
          expect(facts.rule).toBe("ltr");
          expect(facts.verdict).toBe("needs_repair");
          expect(facts.answers).toBe(target);
          expect(facts.rows).toBe(1);
          await expect(section("correction")).toContainText(input);
          await expect(section("errors")).toContainText("املا");
          await expect(section("errors")).toContainText(i ? "Mogen" : "mornig");
          await expect(section("errors")).toContainText(
            i ? "Morgen" : "morning",
          );
          await expect(section("errors").locator("h3")).toHaveCSS(
            "direction",
            "rtl",
          );
          for (const name of ["correction", "rule", "remember", "next"])
            await expect(section(name).locator("h3")).toHaveCSS(
              "direction",
              "ltr",
            );
          expect(
            await card.evaluate(
              (el) =>
                document.documentElement.scrollWidth <= innerWidth + 1 &&
                [el, ...el.querySelectorAll(".correction-table-wrap,td")].every(
                  (e) => e.scrollWidth <= e.clientWidth + 1,
                ),
            ),
          ).toBe(true);
          await expect(answer).toHaveValue(input);
          await page.reload();
          await expect(card.locator(".correction-sentence")).toHaveText(target);
          await expect(answer).toHaveValue(input);
          expect(faults).toEqual([]);
        } catch (e) {
          errors++;
          console.error(lang, width, e.message.slice(0, 380));
        } finally {
          await ctx.close();
        }
      }),
    );
    if (errors) break;
  }
} finally {
  await browser.close();
}
if (errors) process.exitCode = 1;
