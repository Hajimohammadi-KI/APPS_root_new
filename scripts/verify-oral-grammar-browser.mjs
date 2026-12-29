// Nur lesende Netzwerkzugriffe; synthetische Übungsverläufe in frischen Profilen.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(
  resolve(import.meta.dirname, "../Apps/English/English-Automaticity/package.json"),
)("@playwright/test");
const bases = process.argv.slice(2);
assert.equal(bases.length, 2);
for (const base of bases) assert.equal(new URL(base).hostname, "127.0.0.1");
const initial = new Date("2026-12-29T10:00:00Z");
let passed = 0;
for (const [engine, type, options] of [
  ["chromium", chromium, { channel: "msedge" }],
  ["webkit", webkit, {}],
]) {
  const browser = await type.launch(options);
  try {
    for (const [index, language] of ["en", "de"].entries()) {
      const base = bases[index];
      const width = engine === "chromium" ? 1280 : 390;
      const context = await browser.newContext({ viewport: { width, height: 900 }, timezoneId: "Europe/Berlin", serviceWorkers: "block" });
      try {
        await context.route("**/*", route => new URL(route.request().url()).origin === base &&
          ["GET","HEAD"].includes(route.request().method()) && !new URL(route.request().url()).pathname.startsWith("/api/")
          ? route.continue() : route.abort());
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push({message:error.message,url:page.url(),phase}));
        let phase="initial";
        const settle=()=>page.waitForLoadState("networkidle");
        await page.clock.install({time: initial});
        await page.goto(base); await settle(); phase="home";
        const homeLink = page.locator('a[href="/coach#oral-grammar"]');
        await page.locator("details.lh-more > summary").click();
        await expect(homeLink).toBeVisible();
        await homeLink.click(); await settle(); phase="coach";
        await expect(page).toHaveURL(/\/coach#oral-grammar$/);
        const panel = page.locator("[data-oral-grammar]");
        const field = name => panel.locator("[data-oral-"+name+"]");
        await expect(panel).toHaveAttribute("open","");
        await expect(field("start")).toBeVisible();
        assert.equal(await panel.locator("#oral-pattern option").count(),6);
        await field("start").click();
        await expect(panel.locator('[data-oral-stage="first"]')).toBeVisible();
        await expect(field("model")).toHaveCount(0);
        const firstPrompt = await panel.locator(".oral-prompt").innerText();
        // Ein anderer Tab setzt dieselbe Sitzung fort, statt ein Duplikat zu erzeugen.
        const tab = await context.newPage();
        await tab.clock.install({time:initial});
        await tab.goto(base+"/coach#oral-grammar"); await tab.waitForLoadState("networkidle"); phase="two-tab";
        const other = tab.locator("[data-oral-grammar]");
        await expect(other).toHaveAttribute("open","");
        await other.locator(".oral-row button").click();
        await expect(other.locator('[data-oral-stage="first"]')).toBeVisible();
        await field("spoken").click();
        await expect(field("model")).toBeVisible();
        await expect(other.locator("[data-oral-model]")).toBeVisible();
        await expect(field("save")).toBeDisabled();
        await panel.locator('input[name="oral-accuracy"][value="used"]').check();
        await panel.locator('input[name="oral-ease"][value="easy"]').check();
        await field("save").click();
        await expect(panel.locator('[data-oral-stage="repeat"]')).toBeVisible();
        await expect(other.locator('[data-oral-stage="repeat"]')).toBeVisible();
        assert.equal(await panel.locator(".oral-prompt").innerText(),firstPrompt);
        await expect(panel.locator("[data-oral-cue-content]")).toBeVisible();
        await expect(field("model")).toHaveCount(0);
        await tab.waitForLoadState("networkidle"); await tab.close();
        // Pause und neu laden, ohne die Antwort anzuzeigen. Danach eine fehlende Antwort erfassen.
        await field("pause").click(); await settle(); phase="resume";
        await page.reload(); await settle();
        await expect(panel).toHaveAttribute("open","");
        await panel.locator(".oral-row button").click();
        await expect(panel.locator('[data-oral-stage="repeat"]')).toBeVisible();
        await field("unable").click();
        await expect(field("model")).toBeVisible();
        await expect(panel.locator('input[name="oral-accuracy"]')).toHaveCount(0);
        await field("save").click();
        await expect(panel.locator('[data-oral-stage="transfer"]')).toBeVisible();
        assert.notEqual(await panel.locator(".oral-prompt").innerText(),firstPrompt);
        await expect(field("model")).toHaveCount(0);
        if(engine==="webkit") {
          await field("cue").click();
          await expect(panel.locator("[data-oral-cue-content]")).toBeVisible();
        }
        await field("spoken").click();
        await panel.locator('input[name="oral-accuracy"][value="used"]').check();
        await panel.locator('input[name="oral-ease"][value="easy"]').check();
        await field("save").click();
        await expect(field("complete")).toBeVisible();
        const read = () => page.evaluate(lang => Object.keys(localStorage)
          .filter(k=>k.startsWith("oral-grammar:v1:"+lang+":"))
          .map(k=>JSON.parse(localStorage.getItem(k))),language);
        let rows = await read();
        assert.equal(rows.length,1);
        assert.equal(rows[0].attempts.length,3);
        assert.equal(rows[0].attempts[0].assisted,false);
        assert.equal(rows[0].attempts[1].spoken,false);
        assert.equal(rows[0].attempts[1].accuracy,null);
        assert.equal(rows[0].attempts[2].assisted,engine==="webkit");
        assert.equal(rows[0].nextReview,"2026-12-30");
        assert.equal(await panel.locator(".oral-summary dd").first().innerText(),engine==="webkit"?"1":"2");
        assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"oral panel horizontally overflows");
        await page.clock.fastForward(24*60*60*1000); await settle(); phase="delayed";
        await page.reload(); await settle();
        await expect(panel.locator(".oral-due")).toBeVisible();
        await field("start").click();
        await expect(panel.locator('[data-oral-stage="delayed"]')).toBeVisible();
        await expect(field("model")).toHaveCount(0);
        await field("spoken").click();
        await panel.locator('input[name="oral-accuracy"][value="used"]').check();
        await panel.locator('input[name="oral-ease"][value="easy"]').check();
        await field("save").click();
        await expect(field("complete")).toBeVisible();
        rows=await read();
        assert.equal(rows.length,2);
        const review=rows.find(row=>row.delayed);
        assert.equal(review.attempts[0].fresh,true);
        assert.equal(review.nextReview,"2027-01-02");
        assert.equal(rows.find(row=>!row.delayed).nextReview,"2026-12-30");
        // Beide Hilfssprachen enthalten weiterhin acht Kapitel und einen Link zu dieser Funktion.
        for(const support of [language,"fa"]){
          await settle(); phase="help "+support; await page.goto(base+"/support?lang="+support+"#help-skills"); await settle();
          await expect(page.locator("[data-help-chapter]")).toHaveCount(8);
          await expect(page.locator('[data-oral-help] a[href="/coach#oral-grammar"]')).toBeVisible();
        }
        assert.deepEqual(errors,[]);
        console.log("PASS",language,engine,width,"Home/Help link · first/repeat/transfer · multi-tab resume · reload · delayed review · local data only");
        passed++;
      } finally {await context.close();}
    }
  } finally {await browser.close();}
}
assert.equal(passed,4);
console.log("PASS",passed+"/4");

