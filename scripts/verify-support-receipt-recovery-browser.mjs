import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {spawn} from "node:child_process";
import readline from "node:readline";
// S01/S02: realer Serverhandler mit flüchtigem synthetischem Speicher; kein produktiver Schreibzugriff.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);
assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
const child=spawn("bun",["scripts/support-inbox-test-harness.ts"],{stdio:["ignore","pipe","pipe"]});
const rl=readline.createInterface({input:child.stdout});
const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("harness timeout")),10000);rl.on("line",line=>{if(line.startsWith("HARNESS ")){clearTimeout(timer);resolve(line.slice(8))}});child.on("exit",()=>reject(Error("harness exit")))});
const harness="http://127.0.0.1:"+port;
async function api(lang,path,data){const url=new URL(path,harness);url.searchParams.set("lang",lang);const r=await fetch(url,{method:data?"POST":"GET",headers:{"content-type":"application/json",origin:harness},...(data?{body:JSON.stringify(data)}:{})});assert.ok(r.ok,await r.clone().text());return r.json();}
let passed=0;
try{for(const engine of [chromium,webkit]){const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],key="automaticity:support-inbox:v1:"+lang,ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  const captures=[];let lost=true,delay=false;
  await ctx.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();
   if(u.pathname==="/api/support-inbox"){const url=new URL(u.pathname+u.search,harness);url.searchParams.set("lang",lang);const d=r.method()==="POST"?r.postDataJSON():null;if(d?.action==="create")captures.push(d);
    const reply=await fetch(url,{method:r.method(),headers:{"content-type":"application/json",origin:harness},...(d?{body:JSON.stringify(d)}:{})});
    if(d?.action==="create"&&lost){lost=false;assert.ok(reply.ok);return route.fulfill({status:503,json:{error:"synthetic_response_lost"}})}
    if(d?.action==="create"&&delay)await new Promise(r=>setTimeout(r,700));
    return route.fulfill({status:reply.status,contentType:"application/json",body:await reply.text()});}
   if(!["GET","HEAD"].includes(r.method())||u.pathname.startsWith("/api/"))return route.abort();return route.continue();
  });
  const p=await ctx.newPage(),path=base+"/support?lang=fa#local-report";
  const get=(p,n)=>p.locator("[data-support-"+n+"]"),status=p=>get(p,"inbox").getByRole("status");
  const ready=async(p,text)=>{await p.locator("#contact-message").fill(text);await get(p,"consent").check();await expect(get(p,"send")).toBeEnabled();};
  const receipts=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  try{
   await p.goto(path);await ready(p,"Synthetic report with lost response "+engine.name());await get(p,"send").click();
   await expect(status(p)).toContainText(lang==="en"?"could not be confirmed":"nicht bestätigt");assert.equal(captures.length,1);const first=captures[0];assert.equal((await receipts(p))[0].status,"pending");
   await p.reload();await ready(p,"Synthetic report with lost response "+engine.name());await get(p,"send").click();await expect(status(p)).toContainText(first.id);assert.equal(captures.length,2);assert.equal(captures[1].id,first.id);assert.equal(captures[1].token,first.token);assert.equal((await receipts(p)).length,1);assert.equal((await api(lang,"/api/support-inbox/review")).items.length,1);
   console.log("PASS",engine.name(),lang,"S01 saved reply lost then reload: one ticket");passed++;
   // Eine zweite echte Seite teilt dieselbe IDB-Koordination; keine doppelte Meldung.
   const q=await ctx.newPage();await q.goto(path);await Promise.all([ready(p,"Synthetic simultaneous "+engine.name()),ready(q,"Synthetic simultaneous "+engine.name())]);delay=true;
   await Promise.all([get(p,"send").click(),get(q,"send").click()]);await expect.poll(()=>captures.length).toBe(3);
   await expect.poll(async()=> (await receipts(p)).filter(r=>r.status==="new").length).toBe(2);
   await expect.poll(()=>api(lang,"/api/support-inbox/review").then(x=>x.items.length)).toBe(2);assert.equal(captures.length,3);await q.close();delay=false;
   console.log("PASS",engine.name(),lang,"S01 concurrent identical sends: one ticket");passed++;
   // 100 Quittungen, davon 98 bereits widerrufen. Kein aktiver Code wird entfernt.
   await p.evaluate(k=>{const items=JSON.parse(localStorage.getItem(k));for(let i=0;i<98;i++)items.push({id:"13ee534a-1300-4bdb-bc21-"+String(i).padStart(12,"0"),token:"A".repeat(43),status:"withdrawn"});localStorage.setItem(k,JSON.stringify(items))},key);
   await p.reload();await ready(p,"Synthetic capacity "+engine.name());await get(p,"send").click();await expect(status(p)).toContainText(lang==="en"?"storage is full":"speicher ist voll");assert.equal(captures.length,3);
   await get(p,"inbox").locator("summary").click();await get(p,"clear-withdrawn").click();await get(p,"clear-confirm").click();await expect(status(p)).toContainText(lang==="en"?"Active reports were kept":"Aktive Berichte bleiben erhalten");assert.equal((await receipts(p)).length,2);
   await ready(p,"Synthetic capacity "+engine.name());await get(p,"send").click();await expect.poll(()=>captures.length).toBe(4);await expect(status(p)).toContainText(captures[3].id);assert.equal((await receipts(p)).length,3);
   console.log("PASS",engine.name(),lang,"S02 full receipts cleared explicitly; active kept");passed++;
   // Keine Nachrichten aus diesem Test bleiben im Harness zwischen Browserläufen.
   for(const id of [first.id,captures[2].id,captures[3].id]){const detail=await api(lang,"/api/support-inbox/review",{action:"detail",id});await api(lang,"/api/support-inbox/review",{action:"delete",id,etag:detail.etag});}
  }finally{await ctx.close();}
 }}finally{await browser.close()}}}finally{rl.close();child.kill();}
assert.equal(passed,12);
