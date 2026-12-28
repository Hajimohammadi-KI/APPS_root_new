import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(
  bases.length,
  2,
  "Pass English and German base URLs in that order.",
);

// Fresh profiles and a blocked sync endpoint keep pairing checks independent of learner accounts.
async function exercise(browser, device, base, index) {
  const context = await browser.newContext({
    ...device,
    serviceWorkers: "block",
  });
  const errors = [];
  try {
    const origin = new URL(base).origin;
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url()),
        method = route.request().method();
      if (
        url.pathname === "/api/progress-sync" ||
        !["GET", "HEAD"].includes(method)
      ) {
        errors.push(method + " " + url.pathname);
        return route.abort();
      }
      return url.origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => errors.push(error.message));
    const visit = async (path) => {
      const response = await page.goto(origin + path, {
        waitUntil: "networkidle",
        timeout: 45000,
      });
      assert.equal(response?.status(), 200);
    };
    const fit = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "unexpected horizontal overflow",
      );
    await visit("/");
    const primary = page.locator(".lh-hero [data-learning-path-primary]");
    await expect(primary).toHaveCount(1);
    await expect(primary).toBeInViewport();
    await expect(primary).toHaveAttribute("href", /^\/practice/);
    const alternative = page.locator(".lh-hero a.lh-coach-link");
    await expect(alternative).toHaveAttribute("href", "/coach");
    await expect(alternative).toBeVisible();
    await expect(page.locator(".lh-first-steps:not([open])")).toHaveCount(1, {
      timeout: 15000,
    });
    await expect(
      page.locator("[data-home-tools] #install>summary"),
    ).toBeVisible();
    await expect(page.locator("[data-placement-start]")).toBeVisible();
    await fit();
    await page.locator(".lh-first-steps summary").press("Enter");
    await expect(page.locator(".lh-first-steps ol")).toBeVisible();
    await alternative.click();
    await expect(page.locator("[data-coach-form]")).toBeVisible({
      timeout: 15000,
    });
    // The form renders before the coach has loaded its lesson and review data.
    // A forced navigation during either download cancels it in WebKit. Inspect
    // the settled layout and keep reporting all actual browser errors below.
    await page.waitForLoadState("networkidle", { timeout: 45000 });
    await fit();
    await visit("/#progress-sync");
    const panel = page.locator("[data-progress-sync]");
    await expect(panel).toHaveAttribute("data-status", "off");
    await expect(
      panel.locator('[data-sync-step="source"] [data-sync-create]'),
    ).toBeVisible();
    await expect(
      panel.locator('[data-sync-step="join"] [data-sync-join]'),
    ).toBeVisible();
    await expect(panel.locator('[data-sync-step="verify"]')).toHaveCount(0);
    await fit();
    const input = panel.locator("[data-sync-input]"),
      demo = "test".repeat(8);
    await input.fill(demo);
    await panel.locator("[data-sync-create]").click();
    await expect(input).toHaveValue(demo);
    await expect(input).toBeFocused();
    await expect(panel).toHaveAttribute("data-status", "off");
    await expect(panel.locator("[data-sync-guard]")).toContainText(
      /Connect with code|Mit Code verbinden|برای اتصال/,
    );
    await expect(panel.locator(".sync-files a").first()).toHaveAttribute(
      "href",
      index ? "/einstellungen#backup" : "/settings#backup",
    );
    await panel.locator('.sync-files a[href="/#device-report"]').click();
    await expect(page.locator("#install .device-guide")).toBeVisible();
    await expect(input).toHaveValue("");
    await expect(page.locator("[data-device-check] summary")).toBeFocused();
    // The sync panel is shared with Settings, but the report itself lives on Home.
    await visit((index ? "/einstellungen" : "/settings") + "#progress-sync");
    await panel.locator('.sync-files a[href="/#device-report"]').click();
    await expect(page.locator("[data-device-check] [data-peer]")).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator("[data-device-check] summary")).toBeFocused();
    await fit();
    assert.deepEqual(errors, []);
    console.log(
      index ? "de" : "en",
      browser.browserType().name(),
      device.viewport.width,
      "primary, optional help, direct coach, setup roles, sync guard and device report passed",
    );
  } finally {
    await context.close();
  }
}

for (const [type, device] of [
  [webkit, devices["iPad Pro 11"]],
  [chromium, { viewport: { width: 360, height: 800 } }],
]) {
  const browser = await type.launch();
  try {
    await Promise.all(
      bases.map((base, index) => exercise(browser, device, base, index)),
    );
  } finally {
    await browser.close();
  }
}
