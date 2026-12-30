import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const base = new URL(process.argv[2]).origin;
const mock = process.argv.includes("--mock-public-css");
assert.ok(mock ? base === "https://english-grammar-automaticity-pwa.vercel.app" : new URL(base).hostname === "127.0.0.1");
const css = await readFile("Apps/English/English-Automaticity/apps/web/app/styles/01-legal-pages.css", "utf8");
const patch = css.slice(css.indexOf("/* Native Dateiauswahl"));
assert.ok(patch.startsWith("/* Native Dateiauswahl"));
for (const type of [chromium, webkit]) {
  const browser = await type.launch(type === chromium ? { channel: "msedge" } : {});
  try {
    for (const width of [320, 390, 768]) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: "block", reducedMotion: "reduce" });
      try {
        // Keine echten Einsendungen, keine externen Dienste oder gespeicherten Nutzerprofile.
        await context.route("**/*", route => ["GET", "HEAD"].includes(route.request().method()) && new URL(route.request().url()).origin === base && !new URL(route.request().url()).pathname.startsWith("/api/") ? route.continue() : route.abort());
        const page = await context.newPage();
        await page.goto(base + "/support?lang=fa");
        await expect(page.locator("#contact-screenshot")).toBeVisible();
        if (mock) {
          await page.locator(".legal-contact > form").evaluate(el => el.classList.add("contact-report-form"));
          await page.addStyleTag({ content: patch });
        }
        const form = page.locator(".contact-report-form");
        await expect(form).toBeVisible();
        const geometry = await form.evaluate(el => {
          const box = el.getBoundingClientRect();
          const clipped = [...el.querySelectorAll("select,textarea,input,button")].filter(control => {
            const rect = control.getBoundingClientRect();
            return rect.width && (rect.left < box.left - 1 || rect.right > box.right + 1);
          }).map(control => control.id || control.textContent);
          return { clipped, overflow: el.scrollWidth - el.clientWidth };
        });
        assert.deepEqual(geometry.clipped, []);
        assert.ok(geometry.overflow < 2);
        const select = page.locator("#contact-category");
        await select.focus();
        await page.keyboard.press("Tab");
        const message = page.locator("#contact-message");
        await expect(message).toBeFocused();
        assert.equal(await message.getAttribute("dir"), "auto");
        await message.fill("\u062a\u0633\u062a \u0633\u0627\u062e\u062a\u06af\u06cc");
        assert.equal(await message.evaluate(el => getComputedStyle(el).direction), "rtl");
        await page.keyboard.press("Tab");
        await expect(page.locator("#contact-screenshot")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator("#download-feedback")).toBeFocused();
        if (!mock) {
          await page.goto(base + "/settings");
          await expect(page.locator(".settings-screen")).toBeVisible();
          await expect(page.getByRole("main")).toHaveCount(1);
          await expect(page.getByRole("main")).toContainText("Settings");
        }
        console.log("PASS", type.name(), width, mock ? "isolated CSS preview; settings skipped" : "support form and settings landmark");
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
