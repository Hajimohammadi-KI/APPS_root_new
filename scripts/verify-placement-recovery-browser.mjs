import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {execFileSync} from "node:child_process";
// Nur synthetische Antworten in isolierten lokalen Profilen.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
const fixture=JSON.parse(execFileSync("bun",["-e","import { placementStep } from './shared/learning-core/src/automaticity/placement.ts';const out={};for(const l of ['en','de']){let r={variant:0,method:'extended-v1',answers:[]};let q;while(q=placementStep(l,r)){const p={...r,answers:[...r.answers,q.correct]};if(!placementStep(l,p)){out[l]={pending:r,last:q.correct,completed:p};break}r=p}}console.log(JSON.stringify(out));"],{encoding:"utf8"}));
let passed=0;
for(const type of [chromium,webkit]){
 const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries())for(const scenario of ["quarantine","blocked-copy","ambiguous","simultaneous","held-idb"]){
  const base=bases[i],key="automaticity:v2:"+lang+":placement";
  const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  await ctx.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{
   const p=await ctx.newPage(),read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const archive=()=>p.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+"-attempt:")).sort().map(x=>[x,localStorage.getItem(x)]),key);
   const f=(page,n)=>page.locator("[data-placement-"+n+"]");
   await p.goto(base);
   await p.evaluate(({key,lang,pending})=>localStorage.setItem(key,JSON.stringify({version:1,language:lang,pending})),{key,lang,pending:fixture[lang].pending});
   await p.reload();
   await f(p,"start").click();await f(p,"question").waitFor();
   await expect(p.locator("[data-placement-option='"+fixture[lang].last+"']")).toBeEnabled();await expect(f(p,"save-failed")).toHaveCount(0);
   if(scenario==="held-idb"){
    const q=await ctx.newPage();await q.goto(base);
    // Ein anderer Tab hält die schreibende Transaktion: Der Klick wartet,
    // bis der Mutex frei ist; die gespeicherten Antworten bleiben unverändert.
    await q.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open("automaticity-placement-coordination-v1",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("mutex");
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{const db=req.result,tx=db.transaction("mutex","readwrite"),store=tx.objectStore("mutex");
        window.__releasePlacementMutex=false;let started=false;
        const step=()=>{const r=store.get("held");r.onsuccess=()=>{if(!started){started=true;resolve(null)}if(!window.__releasePlacementMutex)step()};};
        tx.oncomplete=()=>db.close();step();
      };
    }));
    await p.locator("[data-placement-option='"+fixture[lang].last+"']").click();await f(p,"next").click();
    await expect(f(p,"next")).toBeDisabled();
    assert.deepEqual((await read()).pending,fixture[lang].pending);assert.equal((await archive()).length,0);
    await q.evaluate(()=>window.__releasePlacementMutex=true);
    await expect(f(p,"result")).toBeVisible();assert.deepEqual((await read()).completed,fixture[lang].completed);assert.equal((await archive()).length,1);await q.close();
   }else if(scenario==="simultaneous"){
    const q=await ctx.newPage();await q.goto(base);await f(q,"start").click();await f(q,"question").waitFor();
    for(const page of [p,q])await page.locator("[data-placement-option='"+fixture[lang].last+"']").click();
    await Promise.all([f(p,"next").click(),f(q,"next").click()]);
    await expect.poll(async()=>(await read()).completed).toEqual(fixture[lang].completed);
    await expect.poll(async()=>(await archive()).length).toBe(1);
    // Weder ein zweiter Verlaufseintrag noch ein zweiter Abschluss darf entstehen.
    await Promise.all([p.reload(),q.reload()]);
    await f(p,"start").click();await expect(f(p,"result")).toBeVisible();
    assert.equal((await archive()).length,1);await q.close();
   }else{
    if(scenario==="ambiguous"){
     await p.locator("[data-placement-option='"+fixture[lang].last+"']").click();
     await p.evaluate(k=>{const original=Storage.prototype.setItem;window.__restore=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(name,value){if(name===k)throw new DOMException("Synthetic quota","QuotaExceededError");return original.call(this,name,value)}},key);
     await f(p,"next").click();await expect(f(p,"save-failed")).toBeVisible();
     assert.equal((await archive()).length,1);await p.evaluate(()=>window.__restore());
    }
    await p.evaluate(k=>localStorage.setItem(k+"-finalization","synthetic-corrupted-receipt"),key);
    if(scenario==="blocked-copy"){
     await p.evaluate(k=>{const original=Storage.prototype.setItem;window.__restore=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(name,value){if(name.startsWith(k+"-finalization:quarantine:"))throw new DOMException("Synthetic quota","QuotaExceededError");return original.call(this,name,value)}},key);
    }
    await p.locator("[data-placement-option='"+fixture[lang].last+"']").click();
    await f(p,"next").click();
    if(scenario!=="quarantine"){
     await expect(f(p,"save-failed")).toBeVisible();
     await expect(p.locator("[data-placement-option='"+fixture[lang].last+"']")).toBeEnabled();
     assert.deepEqual((await read()).pending,fixture[lang].pending);
     assert.equal(await p.evaluate(k=>localStorage.getItem(k+"-finalization"),key),"synthetic-corrupted-receipt");
     if(scenario==="ambiguous"){assert.equal((await archive()).length,1);console.log("PASS",type.name(),lang,scenario);passed++;continue;}
     assert.equal((await archive()).length,0);await p.evaluate(()=>window.__restore());await p.locator("[data-placement-option='"+fixture[lang].last+"']").click();await f(p,"next").click();
    }
    await expect(f(p,"result")).toBeVisible();
    assert.deepEqual((await read()).completed,fixture[lang].completed);
    assert.equal((await archive()).length,1);
    const receipts=await p.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+"-finalization:quarantine:")).map(x=>localStorage.getItem(x)),key);
    assert.deepEqual(receipts,["synthetic-corrupted-receipt"]);assert.equal(await p.evaluate(k=>localStorage.getItem(k+"-finalization"),key),null);
   }
   console.log("PASS",type.name(),lang,scenario);passed++;
  }finally{await ctx.close()}
 }}finally{await browser.close()}
}
assert.equal(passed,20);

