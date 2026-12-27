import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const browser = await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
async function check(lang, base, width) {
  const en = lang === "en";
  const context = await browser.newContext({
    viewport: { width, height: width < 600 ? 740 : 900 },
    serviceWorkers: "block",
  });
  await context.route("**/*", (route) => {
    const req = route.request();
    return new URL(req.url()).origin === new URL(base).origin &&
      ["GET", "HEAD"].includes(req.method())
      ? route.continue()
      : route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const id = lang + " " + width;
  page.on("pageerror", (error) => errors.push(id + " " + error.message));
  page.on("download", () => errors.push(id + " unexpected download"));
  async function visit(path, test) {
    try {
      const response = await page.goto(new URL(path, base).href, {
        waitUntil: "domcontentloaded",
      });
      expect(response.ok()).toBe(true);
      await test();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      console.log(id, path, "OK");
    } catch (error) {
      errors.push(id + " " + path + " " + error.message.slice(0, 420));
    }
  }
  try {
    await visit(en ? "/resources" : "/ressourcen", async () => {
      if (en) {
        const level = page.locator("#resource-level"),
          skill = page.locator("#resource-skill");
        await expect(page.locator(".resource-card")).toHaveCount(17);
        await level.selectOption("A2");
        await skill.selectOption("Grammar");
        await expect(
          level.locator("option").filter({ hasText: /^A2$/ }),
        ).toHaveCount(0);
        await expect(level).toHaveValue("All");
        await skill.selectOption("All");
        await expect(level).toHaveValue("A2");
        await page.locator("#resource-search").fill("no-such-resource-987");
        await page
          .getByRole("button", { name: "Clear filters" })
          .click({ timeout: 4000 });
        await expect(page.locator(".resource-card")).toHaveCount(17);
      } else {
        const area = page.getByRole("combobox", {
            name: "Lernbereich",
            exact: true,
          }),
          level = page.getByRole("combobox", { name: "Niveau", exact: true }),
          topic = page.getByRole("combobox", { name: "Thema", exact: true });
        await level.selectOption("C1", { timeout: 6000 });
        await topic.selectOption({ index: 1 });
        const selected = await topic.inputValue();
        await area.selectOption("Prüfung");
        await level.selectOption("TestDaF");
        await area.selectOption("Grammatik");
        await expect(level).toHaveValue("C1");
        await expect(topic).toHaveValue(selected);
        await area.selectOption("Prüfung");
        await expect(level).toHaveValue("TestDaF");
        await expect(
          level.locator("option").filter({ hasText: "C1" }),
        ).toHaveCount(0);
      }
    });
    const review = en ? "/practice?review=1" : "/wiederholungen",
      repair = en ? "/errors" : "/fehler";
    await visit("/", async () => {
      await expect(
        page.locator('.lh-metrics a[href="' + review + '"]'),
      ).toBeVisible();
      await expect(
        page.locator('.lh-metrics a[href="' + repair + '"]'),
      ).toBeVisible();
    });
    await visit(en ? "/settings" : "/einstellungen", async () => {
      const jump = page.locator('a[href="#backup"]');
      await expect(jump).toBeInViewport();
      await jump.press("Enter");
      const target = page.getByRole("button", {
        name: en ? "Export data" : "Lerndaten exportieren",
        exact: true,
      });
      await expect(target).toBeFocused();
      await expect(target).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Tab");
      await expect(target).not.toBeFocused();
    });
    await visit("/studio", async () => {
      const options = page.locator(".studio-options");
      await options.locator(":scope > summary").click();
      const level = width < 600 ? "C1" : "C2";
      await options.locator("select").first().selectOption(level);
      await expect(options.locator(":scope > summary")).toContainText(level);
      const text = page.locator("#studio-recording textarea");
      const tip = page.locator("[data-discourse-tip]");
      const connector = en
        ? "Nevertheless, the change lasted."
        : "Dennoch hielt die Wirkung an.";
      const example = en ? "to some extent" : "möglicherweise";
      await text.fill(connector);
      await expect(tip).toBeVisible();
      await tip.locator("summary").press("Enter");
      const questions = tip.locator(".discourse-questions");
      await expect(questions).toContainText(example);
      await expect(questions).not.toContainText(
        en ? "Nevertheless" : "Dennoch",
      );
      await expect(tip.locator('[lang="fa"][dir="rtl"] > p')).toContainText(
        "نمره‌ای ثبت نمی‌شود",
      );
      const revised =
        connector +
        (en
          ? " It helped to some extent."
          : " Es hat möglicherweise geholfen.");
      await text.fill(revised);
      await expect(questions).not.toContainText(example);
      await expect(text).toHaveValue(revised);
      await text.fill("");
      await expect(tip).toHaveCount(0);
    });
    await visit(repair, async () => {
      await expect(
        page.locator('main a[href="/practice?notebook=1"]').first(),
      ).toBeVisible();
      await expect(page.getByText("Mission 1", { exact: true })).toHaveCount(0);
    });
    await visit(review, async () => {
      await expect(
        page.locator(en ? "#practice-history" : "main h1").first(),
      ).toBeVisible();
      await expect(page.getByText("Mission 1", { exact: true })).toHaveCount(0);
    });
  } finally {
    await context.close();
  }
}
try {
  for (const width of [360, 1280]) {
    await Promise.all([
      check("en", process.argv[2] ?? "http://127.0.0.1:3202", width),
      check("de", process.argv[3] ?? "http://127.0.0.1:3210", width),
    ]);
    if (errors.length) throw Error(errors.join("\n"));
  }
} finally {
  await browser.close();
}
