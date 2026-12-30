import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],url=base+(lang==="en"?"/grammar?topic="+encodeURIComponent("Verb be: am/is/are"):"/grammatik?unit=0&exercise=0");
  const key=(lang==="en"?"english-automaticity":"deutsch-automaticity")+":grammar-open-responses:v1";
  const ctx=await browser.newContext({serviceWorkers:"block"});
  await ctx.addInitScript(()=>Object.defineProperty(navigator,"locks",{value:undefined,configurable:true}));
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{
   const a=await ctx.newPage(),b=await ctx.newPage();await Promise.all([a.goto(url),b.goto(url)]);
   for(const p of [a,b]){await expect(p.locator("#answerInput")).toBeVisible();await p.waitForFunction(()=>typeof window.AutomaticityText?.withLearningWriteLock==="function");}
   const [first,second]=lang==="en"?["I am ready for class.","I was ready yesterday."]:["Ich bin heute bereit.","Ich war gestern bereit."];
   // Das Storage-Ereignis deterministisch zwischen Fokus und erste Eingabe setzen.
   await b.locator("#answerInput").focus();
   await b.evaluate(()=>{window.qaDraftRemoteSeen=false;window.addEventListener("storage",event=>{if(event.key?.includes(":grammar-draft:")&&event.key.endsWith(":merged"))window.qaDraftRemoteSeen=true;});});
   await a.evaluate(value=>{const input=document.querySelector("#answerInput");input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));},first);
   await b.waitForFunction(()=>window.qaDraftRemoteSeen);
   assert.equal(await b.locator("#answerInput").inputValue(),"");
   await b.locator("#answerInput").fill(second);
   assert.equal(await b.locator("#answerInput").inputValue(),second);
   for(const p of [a,b])if(await p.locator("#intentInput").isVisible()&&await p.locator("#intentInput").isEnabled())await p.locator("#intentInput").fill("من برای کلاس آماده هستم.");
   // Eine echte laufende Schreibtransaktion hält denselben leeren Mutex.
   await a.evaluate(async key=>{
    localStorage.removeItem(key);
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("automaticity-placement-coordination-v1",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("mutex"))r.result.createObjectStore("mutex");};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    window.releaseQaGrammarHold=false;
    await new Promise((resolve,reject)=>{
     const tx=db.transaction("mutex","readwrite"),store=tx.objectStore("mutex");let ready=false;
     const keep=()=>{const r=store.get(key);r.onsuccess=()=>{if(!ready){ready=true;resolve();}if(!window.releaseQaGrammarHold)keep();};r.onerror=()=>reject(r.error);};
     tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error);keep();
    });
   },key);
   await Promise.all([a.locator("#checkBtn").click(),b.locator("#checkBtn").click()]);
   await new Promise(r=>setTimeout(r,150));
   assert.equal(await b.evaluate(k=>localStorage.getItem(k),key),null);
   await a.evaluate(()=>{window.releaseQaGrammarHold=true;});
   await b.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||"[]").length===2,key);
   const rows=await b.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const actual=rows.map(r=>lang==="en"?r.inputText:r.response).sort();assert.deepEqual(actual,[first,second].sort());
   // Fehlt auch IndexedDB, dürfen keine ungeschützten Schreibvorgänge erfolgen.
   const safe=await b.evaluate(async()=>{Object.defineProperty(window,"indexedDB",{value:undefined,configurable:true});let wrote=false;try{await window.AutomaticityText.withLearningWriteLock("qa-failure",()=>{wrote=true;});return false;}catch{return !wrote;}});
   assert.equal(safe,true);
   console.log("PASS",engine.name(),lang,"2 tabs, real IDB mutex, both original responses retained, no APIs fails closed");
  }finally{await ctx.close();}
 }}finally{await browser.close();}
}
