// Run with Node. Uses temporary browser profiles with synthetic progress only.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
const { chromium, webkit, devices, expect } = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2, "Supply the English and German origins");
const urls = [
  "https://english-automaticity-learn.vercel.app/",
  "https://deutsch-automaticity-learn.vercel.app/",
];
const failures = [];
async function test(browser, i, profile, expected) {
  const lang = i ? "de" : "en",
    base = new URL(bases[i]).origin;
  const label = lang + " " + profile;
  const offline = profile === "Pixel 7";
  const context = await browser.newContext({
    ...devices[profile],
    acceptDownloads: true,
    serviceWorkers: offline ? "allow" : "block",
  });
  const unexpected = [];
  try {
    context.on("request", (r) => {
      if (!["GET", "HEAD"].includes(r.method())) unexpected.push(r.method());
    });
    const page = await context.newPage();
    page.setDefaultTimeout(16000);
    page.setDefaultNavigationTimeout(45000);
    const goto = async (path) =>
      assert.equal(
        (
          await page.goto(base + path, { waitUntil: "domcontentloaded" })
        ).status(),
        200,
        path,
      );
    const fits = async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      assert(
        overflow <= 1,
        label +
          " overflow " +
          overflow +
          "px at " +
          new URL(page.url()).pathname,
      );
    };
    const shoot = async (name) => {
      if (process.env.DEVICE_SCREENSHOTS)
        await page.screenshot({
          path: resolve(
            process.env.DEVICE_SCREENSHOTS,
            lang + "-" + expected + "-" + name + ".png",
          ),
        });
    };
    if (offline) {
      // First visit is a deep link. The launcher, studio and settings have never been opened.
      await goto("/coach");
      await page.waitForFunction(
        () => navigator.serviceWorker.controller?.state === "activated",
        null,
        { timeout: 85000 },
      );
      const cached = await page.evaluate(async () =>
        Promise.all(
          [
            "/",
            "/coach",
            "/studio",
            "/icons/open-app.svg",
            "/manifest.webmanifest",
          ].map(async (path) => (await caches.match(path))?.ok),
        ),
      );
      assert(cached.every(Boolean), "critical entries missing " + cached);
      await context.setOffline(true);
    }
    await goto("/");
    const guide = page.locator("#install .device-guide");
    await expect(guide).toHaveAttribute("data-platform", expected, {
      timeout: 20000,
    });
    const manifest = await page.evaluate(
      async () => await (await fetch("/manifest.webmanifest")).json(),
    );
    assert.equal(manifest.shortcuts[0].url, "/coach");
    assert.equal(manifest.display, "standalone");
    const icon = page.locator('head link[rel="apple-touch-icon"]').first();
    await expect(icon).toHaveAttribute("href", "/icons/apple-touch-icon.png");
    const summary = page.locator("#install > summary");
    if (devices[profile].hasTouch) await summary.tap();
    else await summary.press("Enter");
    await expect(guide).toBeVisible();
    await expect(guide.locator("select")).toHaveValue(expected);
    await expect(guide.locator(".device-code")).toHaveAttribute(
      "href",
      urls[i],
    );
    await expect(guide.locator(".device-code span")).toHaveCSS(
      "background-image",
      /open-app\.svg/,
    );
    await expect(guide.locator("ol")).toContainText(
      expected === "mac"
        ? "Dock"
        : expected === "android"
          ? "Chrome"
          : "Safari",
    );
    await fits();
    await guide.scrollIntoViewIfNeeded();
    await shoot("guide");
    await guide.locator("select").selectOption("mac");
    await expect(guide.locator("ol")).toContainText("Sonoma 14");
    await guide.locator("select").selectOption("ipad");
    await expect(guide.locator("ol")).toContainText("Home");
    await guide.locator(".device-transfer a").click();
    const backup = page.locator("#backup");
    await expect(backup).toBeInViewport({ timeout: 20000 });
    await fits();
    if (!i) {
      await page.locator(".install-guide-button:visible").last().click();
      const modal = page.locator("dialog.install-dialog[open]");
      await expect(modal.locator(".device-guide")).toHaveAttribute(
        "data-platform",
        expected,
      );
      assert(
        await modal
          .locator(".install-dialog-panel")
          .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        "guide panel overflow",
      );
      await modal.locator(".device-transfer a").click();
      await expect(modal).toHaveCount(0);
      await expect(backup).toBeInViewport();
    } else {
      await page.locator("#installationsschritte summary").click();
      await expect(
        page.locator("#installationsschritte .device-guide"),
      ).toBeVisible();
      await fits();
    }
    if (expected === "iphone" || offline) {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        backup.click(),
      ]);
      assert.equal(await file.failure(), null);
      const payload = JSON.parse(await readFile(await file.path(), "utf8"));
      assert(
        JSON.stringify(payload).includes(
          i ? "GrammarAutomaticityV11_de" : "grammar-automaticity:v27",
        ),
      );
      await fits();
      await page.locator("[data-confirm-backup]").click();
      const gate = page.locator("[data-delete-all-data]");
      const typed = gate.locator("input:not([type=checkbox])");
      const remove = gate.locator("button").last();
      await typed.fill(i ? "LÖSCHEN" : "DELETE");
      await expect(remove).toBeDisabled();
      await Promise.all([
        page.waitForEvent("download"),
        gate.locator("button").first().click(),
      ]);
      await expect(remove).toBeDisabled();
      await fits();
      await gate.locator("[data-confirm-backup]").click();
      await expect(remove).toBeEnabled();
      await typed.fill("");
      await expect(remove).toBeDisabled();
    }
    if (offline) {
      await goto("/studio");
      await page.locator("textarea[data-no-context-help]").first().waitFor();
      await goto("/coach");
      await page.locator("[data-coach-form] [type=submit]").click();
      await expect(page.locator("[data-response]")).toBeVisible();
    }
    assert.deepEqual(unexpected, []);
    console.log(
      label,
      offline
        ? "offline cold start, backup and coach passed"
        : "install and transfer passed",
    );
  } catch (error) {
    failures.push(label + " " + String(error.stack).slice(0, 900));
  } finally {
    await context.close();
  }
}
for (const [engine, cases] of [
  [
    webkit,
    [
      ["iPhone SE", "iphone"],
      ["iPad Pro 11", "ipad"],
      ["Desktop Safari", "mac"],
    ],
  ],
  [chromium, [["Pixel 7", "android"]]],
]) {
  const browser = await engine.launch({ headless: true });
  try {
    for (const [profile, device] of cases)
      await Promise.all(bases.map((_, i) => test(browser, i, profile, device)));
  } finally {
    await browser.close();
  }
}
if (failures.length) throw Error(failures.join("\n"));
