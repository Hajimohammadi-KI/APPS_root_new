// Nur synthetische Antworten in getrennten Browserprofilen; keine Schreibzugriffe auf den Server.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve(import.meta.dirname,"../Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases) assert.equal(new URL(base).hostname,"127.0.0.1");
let passed=0;
for(const [engine,browserType,options] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
 const browser=await browserType.launch(options);
 try{
 for(const [index,lang] of ["en","de"].entries()){
  const base=bases[index];
  for(const kind of ["start","finish"]){
  const context=await browser.newContext({serviceWorkers:"block",timezoneId:"Europe/Berlin",viewport:{width:390,height:900}});
  try{
   await context.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
   const page=await context.newPage();
   await page.clock.install({time:new Date("2026-12-29T22:58:00Z")});
   await page.goto(base+"/coach#oral-grammar");
   const p=page.locator("[data-oral-grammar]"),f=n=>p.locator("[data-oral-"+n+"]");
   await expect(f("start")).toBeVisible();
   // Die Systemzeit direkt nach Mitternacht setzen, ohne den minutenweisen UI-Timer auszulösen.
   const crossMidnight=()=>page.clock.setSystemTime(new Date("2026-12-29T23:00:01Z"));
   if(kind==="start")await crossMidnight();
   await f("start").click();
   await expect(p.locator("[data-oral-stage=first]")).toBeVisible();
   const read=()=>page.evaluate(l=>Object.keys(localStorage).filter(k=>k.startsWith("oral-grammar:v1:"+l+":")).map(k=>JSON.parse(localStorage.getItem(k)))[0],lang);
   assert.equal((await read()).day,kind==="start"?"2026-12-30":"2026-12-29");
   for(const stage of ["first","repeat","transfer"]){
    await expect(p.locator("[data-oral-stage="+stage+"]")).toBeVisible();
    await f("unable").click();await expect(f("model")).toBeVisible();
    if(kind==="finish"&&stage==="transfer")await crossMidnight();
    await f("save").click();
   }
   await expect(f("complete")).toBeVisible();
   const row=await read();
   assert.equal(row.completedDay,"2026-12-30");
   assert.equal(row.nextReview,"2026-12-31");
   assert.equal(row.attempts.length,3);
   console.log("PASS",engine,lang,kind,row.day,row.completedDay,row.nextReview);passed++;
  }finally{await context.close()}
  }
 }
 }finally{await browser.close()}
}
assert.equal(passed,8);console.log("PASS "+passed+"/8");
