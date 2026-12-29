// Rein synthetischer Browser-Regressionsnachweis: Kein Mikrofon, kein POST
// an den Anbieter. Alle Schreibvorgaenge werden abgefangen bzw. verweigert.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, expect } = createRequire(resolve(import.meta.dirname, "../Apps/Deutsch/Deutsch-Automaticity/package.json"))("@playwright/test");
const base = new URL(process.argv[2] ?? "http://127.0.0.1:3210").origin;
assert.equal(new URL(base).hostname, "127.0.0.1", "Nur lokale Testinstanz");
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const scenario of ["edit", "reset", "unchanged"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    let arrived, release, completed;
    const request = new Promise((resolve) => arrived = resolve);
    const hold = new Promise((resolve) => release = resolve);
    const done = new Promise((resolve) => completed = resolve);
    try {
      await context.route("**/*", async (route) => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin === base && url.pathname === "/api/conversation/evaluate" && req.method() === "POST") {
          const sent = req.postDataJSON();
          arrived(sent);
          await hold;
          try {
            await route.fulfill({ status: 200, json: {
              original: sent.text,
              corrected: sent.text,
              provider: "LanguageTool",
              checkedAt: "2026-12-29T22:00:00Z",
              issues: [],
            }});
          } catch (error) {
            // Der Browser darf die alte Anfrage bei Reset/Bearbeitung abbrechen.
            if (scenario === "unchanged") throw error;
          } finally { completed(); }
          return;
        }
        return url.origin === base && ["GET","HEAD"].includes(req.method()) ? route.continue() : route.abort();
      });
      await page.addInitScript(() => {
        localStorage.setItem("deutsch-automaticity:explanation-language", "Deutsch");
        window.Worker = class { constructor() { throw Error("offline fixture"); } };
      });
      await page.goto(base + "/studio", { waitUntil: "networkidle" });
      await page.locator(".studio-options > summary").click();
      await page.locator(".mode-cards button").nth(2).click();
      const card = page.locator("#studio-recording"), draft = card.locator("textarea");
      const a = ("Ich habe heute mit Freunden gesprochen und viele neue Woerter gelernt. ").repeat(15);
      const b = ("Ich besuche morgen meine Schwester und wir trinken Kaffee im Garten. ").repeat(15);
      await draft.fill(a);
      await card.locator(".record-controls button.primary").click();
      if (await card.locator(".online-consent").isVisible()) await card.locator(".online-consent").click();
      const sent = await Promise.race([request, new Promise((_, reject) => setTimeout(() => reject(Error("Keine Mock-Anfrage")), 10000))]);
      assert.equal(sent.text, a.trim());
      assert.equal(sent.consent, true);
      assert.deepEqual(Object.keys(sent).sort(), ["consent","language","text","variant"]);
      if (scenario === "edit") await draft.fill(b);
      if (scenario === "reset") {
        await page.locator(".mode-cards button").nth(1).click();
        await expect(draft).toHaveValue("");
      }
      release();
      await done;
      const evidence = page.locator(".review-panel .review-grid");
      if (scenario === "unchanged") {
        await expect(evidence.getByText(a.trim(), { exact:true })).toBeVisible();
      } else {
        await page.waitForTimeout(500);
        await expect(evidence).toHaveCount(0);
        if (scenario === "edit") await expect(draft).toHaveValue(b);
      }
      console.log("PASS", scenario);
    } finally {
      release();
      await context.close();
    }
  }
} finally { await browser.close(); }
