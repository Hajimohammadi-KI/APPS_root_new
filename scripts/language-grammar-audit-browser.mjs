// Offline browser regressions for static grammar/daily/practice routes. No learner profile or remote calls.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root=resolve(import.meta.dirname,"..");
const require=createRequire(resolve(root,"Apps/English/English-Automaticity/package.json"));
const { chromium, expect }=require("@playwright/test");
const publicDir=resolve(root,"Apps/English/English-Automaticity/apps/web/public");
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,"http://localhost").pathname;
 const file=pathname==="/grammar"?"replacements/en/grammar.html":pathname==="/daily"?"replacements/en/daily.html":pathname==="/practice"?"learning-core/practice-en.html":pathname.slice(1);
 const absolute=resolve(publicDir,file);
 if(!absolute.startsWith(publicDir+sep)){res.writeHead(403);return res.end();}
 try{res.setHeader("content-type",{".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"}[extname(file)]||"application/octet-stream");res.end(await readFile(absolute));}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({channel:"msedge",headless:true});
const fails=[];
async function scenario(name,fn){
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:900}});
 await context.route("**/*",route=>route.request().url().startsWith(base+"/")&&!route.request().url().startsWith(base+"/api/")?route.continue():route.abort());
 try{const page=await context.newPage();await fn(page,context);console.log("PASS",name);}catch(e){fails.push([name,e.message]);console.error("FAIL",name,e.message);}finally{await context.close();}
}
const grammar=base+"/grammar?topic="+encodeURIComponent("Verb be: am/is/are");
const historyKey="english-automaticity:grammar-open-responses:v1";
try {
 await scenario("correct feedback is invalidated on edit",async page=>{
  await page.goto(grammar);await page.locator("#answerInput").fill("I agree.");await page.locator("#checkBtn").click();
  await expect(page.locator("#feedback")).toHaveClass(/\bgood\b/);
  await page.locator("#answerInput").fill("I am agree.");
  await expect(page.locator("#feedback")).not.toHaveClass(/\bgood\b/,{timeout:1000});
  await expect(page.locator("#feedback")).not.toContainText("Correct stored form",{timeout:1000});
 });
 await scenario("blank and symbol-only inputs cannot generate saved practice",async page=>{
  await page.goto(grammar);await page.locator("#ownWritingBtn").click();
  for(const [text,meaning] of [["...", ""],["\u200c\u200c\u200c","\u0633\u0644\u0627\u0645"],["I am a student.","\u061f"],["I am a student.","\u06f1"]]){
   await page.locator("#answerInput").fill(text);await page.locator("#intentInput").fill(meaning);await page.locator("#checkBtn").click();
   await expect(page.locator("#checkBtn")).toBeEnabled();
  }
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||"[]").length,historyKey),0);
 });
 await scenario("two tabs do not restore obsolete answer when editing meaning",async(page,context)=>{
  await page.goto(grammar);await page.locator("#ownWritingBtn").click();await page.locator("#answerInput").fill("My sister lives in Berlin.");await page.locator("#intentInput").fill("\u0633\u0644\u0627\u0645");
  const other=await context.newPage();await other.goto(grammar);await other.locator("#ownWritingBtn").click();
  await page.locator("#answerInput").fill("My sister has lived in Berlin since 2020.");
  await other.locator("#intentInput").fill("\u0645\u0639\u0646\u06cc \u062c\u062f\u06cc\u062f");
  await page.reload();await page.locator("#ownWritingBtn").click();
  await expect(page.locator("#answerInput")).toHaveValue("My sister has lived in Berlin since 2020.");
 });
 for (const [route,id,width] of [["/daily#daily-path-plan","daily-path-plan",1440],["/daily#daily-reminder","daily-reminder",1440],["/practice#backup-tools","backup-tools",390]]) await scenario(`anchor visible: ${route}`,async page=>{
  await page.setViewportSize({width,height:900});await page.goto(base+route);await page.locator(`#${id}`).waitFor({state:"visible",timeout:12000});
  await expect.poll(()=>page.evaluate(id=>{
    const e=document.getElementById(id); const title=e.querySelector("h1,h2,h3,summary")||e;
    const bar=document.querySelector(".topbar");return title.getBoundingClientRect().top >= (bar?.getBoundingClientRect().bottom||0)-1;
  },id),{timeout:2500}).toBe(true);
 });
 for (const route of ["/grammar","/daily","/practice"]) await scenario(`layout shifts: ${route}`,async page=>{
  await page.addInitScript(()=>{
   window.__shifts=[];
   new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.__shifts.push({value:e.value,sources:e.sources.map(s=>({node:s.node?.nodeName,id:s.node?.id,className:String(s.node?.className||""),dy:Math.round(s.currentRect.y-s.previousRect.y),dx:Math.round(s.currentRect.x-s.previousRect.x)}))});}).observe({type:"layout-shift",buffered:true});
  });
  await page.goto(base+route); await page.waitForTimeout(1000);
  const shifts=await page.evaluate(()=>window.__shifts);
  const cls=shifts.reduce((sum,entry)=>sum+entry.value,0);
  console.log(route,`CLS ${cls.toFixed(4)}`,JSON.stringify(shifts));
  assert.ok(cls<0.1, `${route} has excessive layout instability: ${cls}`);
 });
} finally { await browser.close(); await new Promise(r=>server.close(r)); }
if(fails.length) {console.error("Regression failures:",fails.length); process.exitCode=1;}
