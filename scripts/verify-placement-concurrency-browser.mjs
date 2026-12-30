import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
// Neue Profile, synthetische Antworten, keine Schreibzugriffe auf einen Dienst.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
let passed=0;
for(const type of [chromium,webkit]){
 const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],key="automaticity:v2:"+lang+":placement";
  const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  if(process.env.PLACEMENT_DISABLE_LOCKS==="1") await ctx.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{
   const a=await ctx.newPage(),b=await ctx.newPage(),f=(p,n)=>p.locator("[data-placement-"+n+"]"),read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const pick=(p,n)=>p.locator("[data-placement-option='"+n+"']").click();
   await a.goto(base);await f(a,"start").click();await f(a,"question").waitFor();
   await b.goto(base);await f(b,"start").click();await f(b,"question").waitFor();
   const before=await f(b,"question").innerText();
   await pick(a,0);await pick(b,1);await f(a,"next").click();await expect(f(a,"question")).not.toHaveText(before);
   await f(b,"next").click();
   await expect(f(b,"conflict")).toBeVisible();
   await expect(f(b,"question")).toHaveText(await f(a,"question").innerText());
   await expect(f(b,"next")).toBeDisabled();
   assert.deepEqual((await read(b)).pending.answers,[0]);
   assert.equal((await read(b)).pending.method,"extended-v2");
   // Der alte Klick wird verworfen; ab der gespeicherten Frage ist Schreiben wieder moeglich.
   await pick(b,2);await f(b,"next").click();
   await expect.poll(async()=>(await read(b)).pending.answers).toEqual([0,2]);
   await expect(f(b,"conflict")).toHaveCount(0);
   // Speicherausfall: kein Fortschritt vortaeuschen, Auswahl bleibt wiederholbar.
   await pick(b,1);const question=await f(b,"question").innerText();
   await b.evaluate(key=>{const original=Storage.prototype.setItem;window.__restorePlacementSet=()=>{Storage.prototype.setItem=original};Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException("Synthetic quota","QuotaExceededError");return original.call(this,k,v)}},key);
   await f(b,"next").click();await expect(f(b,"save-failed")).toBeVisible();
   await expect(f(b,"question")).toHaveText(question);
   assert.deepEqual((await read(b)).pending.answers,[0,2]);
   await expect(b.locator("[data-placement-option='1']")).toHaveAttribute("aria-pressed","true");
   await b.evaluate(()=>window.__restorePlacementSet());
   await f(b,"next").click();await expect.poll(async()=>(await read(b)).pending.answers).toEqual([0,2,1]);
   await expect(f(b,"save-failed")).toHaveCount(0);
   await f(b,"close").click();await b.reload();await f(b,"start").click();await f(b,"question").waitFor();
   assert.deepEqual((await read(b)).pending.answers,[0,2,1]);
   console.log("PASS",type.name(),lang,"conflict recovery, save failure, retry, reload");passed++;
  }finally{await ctx.close()}
 }}finally{await browser.close()}
}
assert.equal(passed,4);
