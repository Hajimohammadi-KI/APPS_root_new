// Nur isolierter Browserspeicher: keine Kontodaten und keine Schreibzugriffe auf einen Dienst.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const targets = [["en", process.argv[2] ?? "http://127.0.0.1:3294"], ["de", process.argv[3] ?? "http://127.0.0.1:3295"]];
let failures = 0;
for (const type of [chromium, webkit]) {
  const browser = await type.launch(type === chromium ? { channel: "msedge", headless: true } : { headless: true });
  try {
    for (const [lang, base] of targets) {
      const origin = new URL(base).origin;
      const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 900 } });
      if(process.env.PLACEMENT_DISABLE_LOCKS==="1") await context.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
      await context.route("**/*", route => new URL(route.request().url()).origin === origin && ["GET", "HEAD"].includes(route.request().method()) && !new URL(route.request().url()).pathname.startsWith("/api/") ? route.continue() : route.abort());
      try {
        const a = await context.newPage(), b = await context.newPage();
        const field = (page, name) => page.locator(`[data-survey-field="${name}"]`);
        const key = `automaticity:v2:${lang}:learning-survey`;
        const read = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
        const save = async (page, status = "saved") => {
          await page.locator("[data-survey-save]").click();
          await expect(page.locator(`[data-survey-status="${status}"]`)).toBeVisible();
        };
        for (const page of [a, b]) {
          await page.goto(base);
          await page.locator("[data-placement-survey-start]").click();
          await field(page, "goal").waitFor();
        }
        // Die ungespeicherte Auswahl in Tab B muss ein Speicherereignis aus Tab A überstehen.
        await field(b, "focus").selectOption("speaking");
        await field(a, "goal").selectOption("work");
        await save(a);
        await expect(field(b, "goal")).toHaveValue("work");
        await expect(field(b, "focus")).toHaveValue("speaking");
        await save(b);
        assert.deepEqual((await read(b)).answers, { goal: "work", focus: "speaking" });
        // Bewusstes Leeren entfernt nur dieses Feld und keine anderen Antworten.
        await expect(field(a, "focus")).toHaveValue("speaking");
        await field(a, "goal").selectOption("");
        await save(a);
        assert.deepEqual((await read(a)).answers, { focus: "speaking" });
        // Gleichzeitige Änderungen verschiedener Felder werden bei Web-Locks-Unterstützung serialisiert.
        await field(a, "minutes").selectOption("10");
        await field(b, "canDo").selectOption("assisted");
        await Promise.all([save(a), save(b)]);
        assert.deepEqual((await read(b)).answers, { focus: "speaking", minutes: "10", canDo: "assisted" });
        // Beschädigte Daten oder Daten neuerer Formatversionen beim Speichern nicht überschreiben.
        const damaged = '{"version":999,"answers":{"future":"keep"}}';
        await a.evaluate(([k, v]) => localStorage.setItem(k, v), [key, damaged]);
        await field(a, "focus").selectOption("writing");
        await save(a, "failed");
        assert.equal(await a.evaluate(k => localStorage.getItem(k), key), damaged);
        console.log("PASS", type.name(), lang, "disjoint edits, live merge, explicit clear, simultaneous save, unreadable record preserved");
      } catch (error) {
        failures++;
        console.error("FAIL", type.name(), lang, error.message);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
if (failures) process.exitCode = 1;