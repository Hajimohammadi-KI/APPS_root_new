import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {execFileSync} from "node:child_process";
// Nur synthetische Antworten in neuen Profilen, kein Dienst-Schreibzugriff.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
const fixture=JSON.parse(execFileSync("bun",["-e","import { placementStep } from './shared/learning-core/src/automaticity/placement.ts';const out={};for(const l of ['en','de'])for(const method of ['extended-v1','extended-v2']){let r={variant:0,method,answers:[]};let q;while(q=placementStep(l,r)){const p={...r,answers:[...r.answers,q.correct]};if(!placementStep(l,p)){out[l+method]={pending:r,last:q.correct,completed:p};break}r=p}}console.log(JSON.stringify(out));"],{encoding:"utf8"}));
let passed=0;
for(const type of [chromium,webkit]){
 const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries())for(const method of ["extended-v1","extended-v2"])for(const scenario of ["retry","reload"]){
  const base=bases[i],key="automaticity:v2:"+lang+":placement";
  const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  if(process.env.PLACEMENT_DISABLE_LOCKS==="1") await ctx.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{
   const p=await ctx.newPage(),read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const archive=()=>p.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+"-attempt:")).sort().map(x=>[x,localStorage.getItem(x)]),key);
   const f=n=>p.locator("[data-placement-"+n+"]");
   await p.goto(base);
   await p.evaluate(({key,lang,pending})=>localStorage.setItem(key,JSON.stringify({version:1,language:lang,pending})),{key,lang,pending:fixture[lang+method].pending});
   await p.reload();await f("start").click();await f("question").waitFor();
   await p.locator("[data-placement-option='"+fixture[lang+method].last+"']").click();
   await p.evaluate(key=>{const original=Storage.prototype.setItem;window.__restore=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException("Synthetic quota","QuotaExceededError");return original.call(this,k,v)}},key);
   await f("next").click();await expect(f("save-failed")).toBeVisible();
   assert.deepEqual((await read()).pending,fixture[lang+method].pending);
   const savedArchive=await archive();assert.equal(savedArchive.length,1);
   await expect(f("result")).toHaveCount(0);
   if(scenario==="retry"){
    await p.evaluate(()=>window.__restore());
    await f("next").click();
   }else{
    await p.reload();await f("start").click();
   }
   await expect(f("result")).toBeVisible();await expect(f("recovered")).toBeVisible();
   assert.deepEqual((await read()).completed,fixture[lang+method].completed);
   assert.deepEqual(await archive(),savedArchive);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k+"-finalization"),key),null);
   await f("close").click();await f("history-start").click();await expect(f("history-row")).toHaveCount(1);
   console.log("PASS",type.name(),lang,method,scenario,"single immutable archive");passed++;
  }finally{await ctx.close()}
 }}finally{await browser.close()}
}
assert.equal(passed,16);
