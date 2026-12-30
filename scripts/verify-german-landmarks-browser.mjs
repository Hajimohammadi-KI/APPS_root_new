import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const base = new URL(process.argv[2]).origin;
assert.ok(new URL(base).hostname === "127.0.0.1" || base === "https://deutsch-automaticity-learn.vercel.app");
for (const type of [chromium, webkit]) {
  const browser = await type.launch(type === chromium ? { channel: "msedge" } : {});
  try {
    for (const width of [320, 390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: "block" });
      try {
        await context.route("**/*", route => ["GET", "HEAD"].includes(route.request().method()) && new URL(route.request().url()).origin === base && !new URL(route.request().url()).pathname.startsWith("/api/") ? route.continue() : route.abort());
        const page = await context.newPage();
        for (const path of ["/support", "/privacy", "/practice"]) {
          await page.goto(base + path, { waitUntil: "networkidle" });
          // Erst nach dem Laden der Uebung pruefen: Im Startzustand gibt es nur eine Statusmeldung.
          if (path === "/practice") await expect(page.locator("#practice-response")).toBeVisible({ timeout: 20000 });
          await expect(page.locator("h1:visible")).toHaveCount(1);
          await expect(page.getByRole("main")).toHaveCount(1);
          if (path !== "/practice") {
            await expect(page.getByRole("main")).toHaveAttribute("id", "main-content");
            const skip = page.locator("a.skip-link[href='#main-content']");
            await skip.focus();
            await page.keyboard.press("Enter");
            await expect(page.getByRole("main")).toBeFocused();
          }
          console.log("PASS", type.name(), width, path);
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
