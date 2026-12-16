import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(
  new URL("../Apps/English/English-Automaticity/package.json", import.meta.url),
);
const { chromium, expect } = require("@playwright/test");
const nav = require("../../../shared/navigation-config.json");
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
let count = 0;
try {
  for (const [index, lang] of ["en", "de"].entries()) {
    const base = new URL(bases[index]).origin,
      en = lang === "en";
    const settingsKey = en
      ? "grammar-automaticity:v27"
      : "GrammarAutomaticityV11_de";
    const helpKey = en
      ? "english-explanation-language"
      : "deutsch-automaticity:explanation-language";
    for (const width of [360, 1280]) {
      const ctx = await browser.newContext({
        viewport: { width, height: width === 360 ? 740 : 900 },
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      try {
        await ctx.route("**/*", (route) =>
          new URL(route.request().url()).origin === base &&
          ["GET", "HEAD"].includes(route.request().method())
            ? route.continue()
            : route.abort(),
        );
        const page = await ctx.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const check = async (route) => {
          const excess = await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          assert.ok(
            excess <= 1,
            `${lang} ${width} ${route} overflow ${excess}`,
          );
          assert.deepEqual(errors, []);
          count++;
        };
        await page.goto(base);
        const start = page.locator(".lh-primary[href*='task=']");
        await expect(start).toBeInViewport();
        await expect(start).toContainText("شروع");
        await expect(page.locator(".lh-first-steps li")).toHaveCount(3);
        await expect(page.locator(".lh-days")).toBeHidden();
        await expect(page.locator(".lh-metrics progress")).toBeHidden();
        assert.ok((await start.boundingBox()).height >= 46);
        await check("home");
        await start.click();
        const response = page.locator("#practice-response");
        await expect(response).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute(
          "data-text-scale",
          "112",
        );
        await expect(page.locator(".practice-preparation button")).toHaveCount(
          2,
        );
        await check("practice");
        const draft = en ? "My own unfinished answer" : "Mein eigener Entwurf";
        await response.fill(draft);
        await page.reload();
        await expect(response).toHaveValue(draft);
        await expect(page.locator(".practice-resume")).toBeVisible();
        await check("draft");
        await page.goto(base);
        await expect(start).toContainText("ادامهٔ تمرین نیمه‌کاره");
        await start.click();
        await expect(response).toHaveValue(draft);
        await page.locator(".practice-resume").click();
        await expect(response).toBeFocused();
        await check("return from home");
        const settings = {
          readingProfile: "standard",
          textScale: 100,
          lowStimulation: false,
        };
        await page.evaluate(
          ({ settingsKey, settings, helpKey, lang }) => {
            const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
            saved.settings = { ...saved.settings, ...settings };
            localStorage.setItem(settingsKey, JSON.stringify(saved));
            localStorage.setItem(helpKey, lang === "en" ? "en" : "Deutsch");
          },
          { settingsKey, settings, helpKey, lang },
        );
        for (const scale of [100, 125]) {
          const expected =
            scale === 100
              ? settings
              : {
                  textScale: 125,
                  lowStimulation: true,
                  readingProfile: "dyslexia",
                };
          if (scale === 125)
            await page.evaluate(
              ({ settingsKey, expected }) => {
                const saved = JSON.parse(localStorage.getItem(settingsKey));
                Object.assign(saved.settings, expected);
                localStorage.setItem(settingsKey, JSON.stringify(saved));
              },
              { settingsKey, expected },
            );
          for (const route of [
            "/practice",
            nav[lang].main[2].href,
            nav[lang].more[0].href,
            "/",
          ]) {
            await page.goto(base + route);
            if (route === "/") {
              await expect(start).toContainText(
                en ? "Resume this exercise" : "Übung fortsetzen",
              );
            } else if (route === "/practice")
              await expect(response).toBeVisible();
            if (!en && route === "/heute") {
              const heading = page.locator("#mission-focus");
              await expect(heading).toBeVisible();
              const bounds = await heading.boundingBox();
              assert.ok(
                bounds.y >= 64 && bounds.x + bounds.width <= width,
                "German day heading overlaps header",
              );
            }
            const root = page.locator("html");
            await expect(root).toHaveAttribute(
              "data-reading-profile",
              expected.readingProfile,
            );
            await expect(root).toHaveAttribute(
              "data-text-scale",
              String(scale),
            );
            await expect(root).toHaveAttribute(
              "data-low-stimulation",
              String(expected.lowStimulation),
            );
            // Reading preferences can precede the workspace class and stylesheet.
            await expect(root, `${lang} ${route} at ${scale}`).toHaveCSS(
              "font-size",
              `${scale * 0.16}px`,
            );
            const prefs = await page.evaluate(
              (key) => JSON.parse(localStorage.getItem(key)).settings,
              settingsKey,
            );
            for (const key of Object.keys(expected))
              assert.equal(prefs[key], expected[key]);
            await check(route + " " + scale);
          }
        }
      } finally {
        await ctx.close();
      }
    }
  }
  console.log(
    "Calm learning UI:",
    count,
    "layout, draft and preference checks passed",
  );
} finally {
  await browser.close();
}
