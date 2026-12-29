// Sichtbarkeit der fokussierten Aufgabe unter der festen Kopfzeile prüfen.
// Eigene Testprofile, synthetische Antworten, keine Netzwerk-Schreibzugriffe.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve(import.meta.dirname,"../Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
let passed=0;
for(const [engine,btype,options] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
 const browser=await btype.launch(options);
 try{
 for(const [index,lang] of ["en","de"].entries()){
  const base=bases[index];
  for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block"});
  try{
   await context.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
   const page=await context.newPage();await page.goto(base+"/coach#oral-grammar");
   const p=page.locator("[data-oral-grammar]"),f=n=>p.locator("[data-oral-"+n+"]");
   const heading=p.locator(".oral-body h3[tabindex='-1']");
   // Sichtbarkeit allein genügt nicht: ein überlagerndes Element kann den Text verdecken.
   const inspect=()=>heading.evaluate(e=>{const r=e.getBoundingClientRect();const included=[r.top+5,r.bottom-5].every(y=>e.contains(document.elementFromPoint(r.left+r.width/2,y)));return {focused:document.activeElement===e,inside:r.top>=0&&r.bottom<=innerHeight+1,visible:included}});
   const check=async phase=>{await expect(heading).toBeVisible();await expect.poll(inspect,{message:engine+" "+lang+" "+width+" "+phase,timeout:6000}).toEqual({focused:true,inside:true,visible:true});passed++};
   await f("start").click();await expect(p.locator("[data-oral-stage=first]")).toBeVisible();await check("first");
   await f("pause").click();await expect(p.locator(".oral-row button")).toBeVisible();await check("pause");
   await p.locator(".oral-row button").click();await expect(p.locator("[data-oral-stage=first]")).toBeVisible();await check("resume");
   for(const stage of ["repeat","transfer","complete"]){
    await f("unable").click();await expect(f("model")).toBeVisible();await f("save").click();
    await expect(stage==="complete"?f("complete"):p.locator("[data-oral-stage="+stage+"]")).toBeVisible();await check(stage);
   }
   await f("complete").locator("button").click();await expect(p.locator("[data-oral-pattern]")).toBeVisible();await check("choose another");
   console.log("PASS",engine,lang,width,"7/7");
  }finally{await context.close()}
  }
 }
 }finally{await browser.close()}
}
assert.equal(passed,84);console.log("PASS "+passed+"/84");
