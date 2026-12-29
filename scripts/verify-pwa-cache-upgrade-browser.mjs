import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
// Synthetischer Altcache, keine echten Daten und keine installierten Nutzerprofile.
// Kein Nachweis eines physischen Geräteupgrades.
const {chromium,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2,4),release=process.argv[4]??"2026.12.29.15",old=process.argv[5]??"2026.12.29.14";
assert.equal(bases.length,2);
const browser=await chromium.launch({channel:"msedge",headless:true});
try{for(const [i,lang] of ["en","de"].entries()){
 const base=bases[i];assert.equal(new URL(base).hostname,"127.0.0.1");
 const prefix=lang==="en"?"english-automaticity-web-":"deutschflow-web-";
 const ctx=await browser.newContext({viewport:{width:390,height:900}});
 try{
  const p=await ctx.newPage();await p.goto(base+"/web-release.json");
  const key="automaticity:v2:"+lang+":placement";
  const bytes=JSON.stringify({version:1,language:lang,pending:{variant:0,method:"extended-v1",answers:[0]}});
  await p.evaluate(async ({prefix,old,key,bytes})=>{
   localStorage.setItem(key,bytes);
   await (await caches.open(prefix+old)).put("/synthetic-old-cache",new Response("old"));
   await (await caches.open("synthetic-unrelated-cache")).put("/synthetic-other",new Response("keep"));
   await new Promise((resolve,reject)=>{const req=indexedDB.open("synthetic-upgrade-evidence",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("test");
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction("test","readwrite");tx.objectStore("test").put("synthetic-original","evidence");tx.oncomplete=()=>{db.close();resolve(null)};tx.onerror=()=>reject(tx.error);};
   });
  },{prefix,old,key,bytes});
  await p.goto(base);
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:90000});
  await expect.poll(()=>p.evaluate(()=>caches.keys()),{timeout:30000}).toContain(prefix+release);
  const keys=await p.evaluate(()=>caches.keys());assert.ok(!keys.includes(prefix+old));assert.ok(keys.includes("synthetic-unrelated-cache"));
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),bytes);
  const saved=await p.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open("synthetic-upgrade-evidence",1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const tx=db.transaction("test","readonly"),r=tx.objectStore("test").get("evidence");r.onsuccess=()=>resolve(r.result);tx.oncomplete=()=>db.close();};}));
  assert.equal(saved,"synthetic-original");
  await ctx.setOffline(true);await p.goto(base+"/practice");await expect(p.locator("#practice-response")).toBeVisible();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),bytes);
  console.log("PASS",lang,"old cache removed, unrelated cache and synthetic IDB/localStorage retained, offline practice");
 }finally{await ctx.close()}
}}finally{await browser.close()}
