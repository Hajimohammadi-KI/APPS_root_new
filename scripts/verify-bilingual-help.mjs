// Read-only, isolated profiles to verify the real help and topic navigation.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const { chromium, webkit, expect } = createRequire(
  resolve(root, "Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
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
      const key =
        lang === "en"
          ? "english-explanation-language"
          : "deutsch-automaticity:explanation-language";
      const original = lang === "en" ? "en" : "Deutsch";
      const viewport = {
        width: engine === "chromium" ? 1280 : 390,
        height: 900,
      };
      const context = await browser.newContext({
        viewport,
        serviceWorkers: "block",
      });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin &&
        ["GET", "HEAD"].includes(route.request().method()) &&
        !new URL(route.request().url()).pathname.startsWith("/api/")
          ? route.continue()
          : route.abort(),
      );
      // Sample the first visible frame, before a later React effect can
      // conceal a flash of the wrong language or reading direction.
      await context.addInitScript(() => {
        if (
          location.pathname !== "/support" ||
          new URLSearchParams(location.search).get("lang") !== "fa"
        )
          return;
        const inspect = () => {
          const guide = document.querySelector("[data-app-usage-guide]");
          if (!guide?.getBoundingClientRect().height) {
            requestAnimationFrame(inspect);
            return;
          }
          window.firstHelpFrame = { lang: guide.lang, dir: guide.dir };
        };
        requestAnimationFrame(inspect);
      });
      const page = await context.newPage(),
        errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const read = () =>
        page.evaluate(
          ({ key, prefix }) => [
            localStorage.getItem(key),
            localStorage.getItem(prefix + "level"),
          ],
          { key, prefix },
        );
      const help = page.locator("[data-app-usage-guide]");
      const chapter = (id) => help.locator("[data-help-chapter='" + id + "']");
      const switchTo = (code) =>
        help.locator("[data-help-language='" + code + "']").click();
      const fit = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        );
      try {
        await page.goto(base);
        await page.evaluate(
          ({ key, original, prefix }) => {
            localStorage.setItem(key, original);
            localStorage.setItem(prefix + "level", "B2");
          },
          { key, original, prefix },
        );
        await page.goto(base + "/support?lang=fa#help-placement");
        await page.waitForFunction(() => window.firstHelpFrame, null, {
          timeout: 15000,
        });
        assert.deepEqual(await page.evaluate(() => window.firstHelpFrame), {
          lang: "fa",
          dir: "rtl",
        });
        await expect(help).toHaveAttribute("lang", "fa");
        await expect(help).toHaveAttribute("dir", "rtl");
        await expect(
          help.locator("[data-help-languages] legend span[lang=fa]"),
        ).toHaveAttribute("dir", "rtl");
        await expect(
          help.locator(`[data-help-languages] legend span[lang=${lang}]`),
        ).toHaveAttribute("dir", "ltr");

        await expect(chapter("help-placement")).toHaveAttribute("open", "");
        await expect(chapter("help-placement")).toContainText("۲۴ تا ۳۶");
        await expect(chapter("help-placement")).toContainText("CEFR");
        assert.equal(await help.locator("[data-help-chapter]").count(), 8);
        assert.ok(await fit(), "Persian help overflow");
        assert.deepEqual(await read(), [original, "B2"]);
        await switchTo(lang);
        await expect(help).toHaveAttribute("lang", lang);
        await expect(help).toHaveAttribute("dir", "ltr");
        await expect(
          help.locator("[data-help-languages] legend span[lang=fa]"),
        ).toHaveAttribute("dir", "rtl");
        await expect(
          help.locator(`[data-help-languages] legend span[lang=${lang}]`),
        ).toHaveAttribute("dir", "ltr");

        await expect(chapter("help-placement")).toContainText("24–36");
        assert.deepEqual(await read(), [original, "B2"]);
        await page.reload();
        await expect(help).toHaveAttribute("lang", lang);
        await switchTo("fa");
        await help
          .locator("[data-help-toc] a[href='#help-troubleshooting']")
          .click();
        await expect(chapter("help-troubleshooting")).toHaveAttribute(
          "open",
          "",
        );
        await expect(
          chapter("help-troubleshooting").locator("a[href='#local-report']"),
        ).toBeVisible();
        await chapter("help-troubleshooting")
          .locator("a[href='#local-report']")
          .click();
        await expect(page.locator("#contact-title")).toBeVisible();
        await expect
          .poll(() =>
            page
              .locator("#contact-title")
              .evaluate((e) => e.getBoundingClientRect().top),
          )
          .toBeGreaterThanOrEqual(50);
        assert.deepEqual(await read(), [original, "B2"]);
        if (!process.env.SKIP_OFFLINE_HELP) {
          await page.goto(base + "/support?lang=fa#help-offline");
          await expect(chapter("help-offline")).toHaveAttribute("open", "");
          await chapter("help-offline")
            .locator("a[href='/#offline-ready']")
            .click();
          await expect(page.locator("#offline-ready")).toHaveAttribute(
            "open",
            "",
          );
        }
        await page.goto(base + "/support?lang=fa#help-placement");
        await expect(chapter("help-placement")).toHaveAttribute("open", "");
        await chapter("help-placement")
          .locator("a[href='/#placement-check']")
          .click();
        await expect(
          page.locator("#placement-check [data-placement-start]"),
        ).toBeVisible();
        await expect
          .poll(
            async () => {
              const pos = await page.locator("#placement-check").boundingBox();
              return Boolean(pos && pos.y >= 0 && pos.y < viewport.height - 45);
            },
            { timeout: 8000 },
          )
          .toBe(true);
        assert.deepEqual(await read(), [original, "B2"]);
        await page.goto(base);
        await expect(page.locator(".lh-primary")).toBeVisible();
        const primary = await page.locator(".lh-primary").boundingBox();
        assert.ok(
          primary && primary.y + primary.height <= viewport.height,
          "help competes with the primary start",
        );
        await page.locator("[data-user-guide-link]").click();
        await expect(help).toHaveAttribute("lang", lang);
        // The Persian grammar CTA must follow the actual topic, not a stale global level.
        await page.evaluate(
          ({ key, lang }) =>
            localStorage.setItem(key, lang === "en" ? "fa" : "فارسی"),
          { key, lang },
        );
        const topic = lang === "en" ? "Present perfect" : "haben";
        await page.goto(
          base +
            (lang === "en" ? "/grammar" : "/grammatik") +
            "?topic=" +
            encodeURIComponent(topic),
        );
        await expect(page.locator("#lessonTitle")).toHaveText(topic);
        const practice = page
          .locator(".support-language-copy a[href*='/practice']")
          .filter({ hasText: "تمرین این مبحث" });
        await expect(practice).toBeVisible();
        await expect
          .poll(
            async () =>
              new URL(
                await practice.getAttribute("href"),
                base,
              ).searchParams.get("topic"),
            { timeout: 8000 },
          )
          .toBe(topic);
        const href = await practice.getAttribute("href"),
          u = new URL(href, base);
        assert.equal(u.searchParams.get("topic"), topic);
        assert.ok(
          ["A1", "A2", "B1", "B2", "C1", "C2"].includes(
            u.searchParams.get("level"),
          ),
        );
        await practice.click();
        await expect(page.locator(".worksheet-lesson-title")).toHaveText(topic);
        assert.deepEqual(errors, []);
        console.log(
          "PASS",
          engine,
          lang,
          "8 chapters, independent language switch, help anchors, placement and correct-topic practice",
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
