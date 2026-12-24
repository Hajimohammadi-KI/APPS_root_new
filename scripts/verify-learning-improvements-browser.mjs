import assert from "node:assert/strict";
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
const report = [];
try {
  for (const width of [390, 1280]) {
    for (const [language, base] of [
      ["en", process.argv[2] ?? "http://127.0.0.1:3202"],
      ["de", process.argv[3] ?? "http://127.0.0.1:3210"],
    ]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      const origin = new URL(base).origin;
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      );
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript((lang) => {
        localStorage.setItem(
          lang === "en"
            ? "english-explanation-language"
            : "deutsch-automaticity:explanation-language",
          lang === "en" ? "fa" : "فارسی",
        );
      }, language);

      if (language === "en") {
        await page.goto(`${base}/integrated-skills`, {
          waitUntil: "networkidle",
        });
        await expect(
          page.getByRole("button", { name: "Show support", exact: true }),
        ).toBeVisible();
        await expect(
          page.getByText("Hello, my name is Mina.", { exact: false }),
        ).toHaveCount(0);
        await page
          .getByRole("button", { name: "Show support", exact: true })
          .click();
        await expect(
          page.getByText("Hello, my name is Mina.", { exact: false }),
        ).toBeVisible();
        await page.getByText("Unit multi-select", { exact: true }).click();
        await page
          .getByRole("searchbox", { name: "Search units" })
          .fill("family");
        const row = page
          .locator("div")
          .filter({
            has: page.getByRole("checkbox", {
              name: "Show Unit 5: Talk about family and friends",
            }),
          })
          .last();
        await row.getByRole("button", { name: "Open", exact: true }).click();
        await expect(
          page.getByRole("heading", { name: "Talk about family and friends" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Show support", exact: true }),
        ).toBeVisible();
        const detail = page.getByRole("region", { name: "Check one detail" });
        await expect(detail).toContainText(
          "When do Sara and her sibling visit their parents?",
        );
        await detail.getByLabel("On Sunday").check();
        await detail.getByRole("button", { name: "Check detail" }).click();
        await expect(detail.getByRole("status")).toContainText("Not yet");
        await detail.getByLabel("On Saturday").check();
        await detail.getByRole("button", { name: "Check detail" }).click();
        await expect(detail.getByRole("status")).toContainText("Correct.");
        await page
          .getByRole("button", { name: "Show support", exact: true })
          .click();
        await expect(
          page.getByText("My sister Sara lives near me.", { exact: false }),
        ).toBeVisible();
        await expect(
          page.getByRole("progressbar", { name: /practice stages recorded/ }),
        ).toHaveAttribute("aria-valuenow", "0");
        await page.locator(".integrated-navigator summary").click();
        await page
          .locator(".integrated-navigator")
          .getByRole("button", { name: /^Reading\b/ })
          .click();
        const reading = page.getByRole("region", { name: "Check one detail" });
        await expect(reading).toContainText("When is the family afternoon?");
        await reading.getByLabel("On Sunday").check();
        await reading.getByRole("button", { name: "Check detail" }).click();
        await expect(reading.getByRole("status")).toContainText("Correct.");
        await expect(
          page.getByText("The community centre has a family afternoon", {
            exact: false,
          }),
        ).toBeVisible();
      } else {
        await page.goto(`${base}/fertigkeiten`, { waitUntil: "networkidle" });
        const level = page.locator('[data-level="A1"]');
        await level.locator("summary").first().click();
        const first = level
          .getByText("نمونهٔ خواندن و شنیدن", { exact: true })
          .locator("..");
        const second = level
          .getByText("نمونهٔ دوم خواندن و شنیدن", { exact: true })
          .locator("..");
        await first.locator("summary").first().click();
        await second.locator("summary").first().click();
        await first.getByLabel("Um neun Uhr").check();
        await second.getByLabel("Am Montag").check();
        await expect(first.getByLabel("Um neun Uhr")).toBeChecked();
        await second.getByRole("button", { name: "بررسی پاسخ" }).click();
        await expect(second.getByRole("status")).toContainText(
          "هنوز درست نیست",
        );
        await second.getByLabel("Am Dienstag").check();
        await second.getByRole("button", { name: "بررسی پاسخ" }).click();
        await expect(second.getByRole("status")).toContainText("درست است");
        await expect(second.getByRole("status")).toContainText("سه‌شنبه");
        await expect(first.getByLabel("Um neun Uhr")).toBeChecked();
      }
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      assert.deepEqual(errors, []);
      report.push({ language, width, passed: true });
      await context.close();
    }
  }
  for (const width of [390, 1280]) {
    const base = process.argv[2] ?? "http://127.0.0.1:3202";
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem(
        "grammar-automaticity:v27",
        JSON.stringify({
          version: 27,
          integratedSkills: {
            activeLevel: "A1",
            activeUnitId: "a1-family",
            activeSkill: "listening",
            activeStep: 0,
            responses: {
              "a1-family:listening:understand":
                "My previous response stays exactly.",
            },
            completedAt: {
              "a1-family:listening:understand": "2026-11-01T12:00:00.000Z",
            },
            reviewDue: {},
          },
        }),
      );
    });
    await page.goto(`${base}/integrated-skills`, { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: "Talk about family and friends" }),
    ).toBeVisible();
    await expect(
      page.getByRole("progressbar", { name: /practice stages recorded/ }),
    ).toHaveAttribute("aria-valuenow", "0");
    await page
      .getByText("Earlier responses to the previous material", { exact: true })
      .click();
    await expect(
      page.getByText("My previous response stays exactly."),
    ).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("grammar-automaticity:v27")),
    );
    assert.equal(stored.integratedSkills.activeUnitId, "a1-family");
    assert.equal(
      stored.integratedSkills.responses["a1-family:listening:understand"],
      "My previous response stays exactly.",
    );
    assert.equal(
      stored.integratedSkills.completedAt["a1-family:listening:understand"],
      "2026-11-01T12:00:00.000Z",
    );
    report.push({ language: "en", width, priorResponsePreserved: true });
    await context.close();
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
