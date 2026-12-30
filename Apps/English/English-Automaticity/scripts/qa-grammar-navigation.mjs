// Isolated browser QA for browser history and exercise-position retention.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { chromium, webkit } from "@playwright/test";
const publicDir = resolve(import.meta.dirname,"../apps/web/public");
const server = createServer(async(req,res)=>{
  const path = new URL(req.url,"http://localhost").pathname;
  const file = resolve(publicDir,path==="/grammar"?"replacements/en/grammar.html":path==="/daily"?"replacements/en/daily.html":path.slice(1));
  if(!file.startsWith(publicDir+sep)){res.writeHead(403);return res.end();}
  try { res.setHeader("content-type",{".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"}[extname(file)]||"application/octet-stream");res.end(await readFile(file)); }
  catch {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base=`http://127.0.0.1:${server.address().port}`;
let passed=0, failed=0;
try {
 for(const [name,engine,options] of [["Chromium",chromium,{channel:"msedge"}],["WebKit",webkit,{}]]) {
  const browser=await engine.launch({headless:true,...options});
  async function run(label,fn,width=1440) {
   const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block"});
   await context.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
   const page=await context.newPage();
   try {await fn(page,context);console.log("PASS",name,label);passed++;}
   catch(e){console.error("FAIL",name,label,e.message);failed++;}
   finally {await context.close();}
  }
  const selectTopic=async(p,t)=>{await p.locator("#catalogToggle").click();await p.locator(`.topic[data-topic="${t}"]`).click({timeout:4000});};
  const verifyTopic=async(p,t)=>{await p.waitForFunction(t=>document.querySelector("#lessonTitle").textContent===t,t,{timeout:2500});assert.equal(await p.locator("#lessonTitle").innerText(),t);};
  async function firstThenNext(p) {
   await p.goto(base+"/grammar");await p.locator("#answerInput").fill("I agree.");await p.locator("#checkBtn").click();await p.waitForFunction(()=>!document.querySelector("#nextBtn").disabled);await p.locator("#nextBtn").click();await p.locator("#answerInput").fill("I am a student in Berlin.");
  }
  await run("reload current exercise and restore draft",async p=>{
   await firstThenNext(p);const prompt=await p.locator("#exercisePrompt").innerText();await p.reload();await p.locator("#answerInput").waitFor({state:"visible"});assert.equal(await p.locator("#exercisePrompt").innerText(),prompt);assert.equal(await p.locator("#answerInput").inputValue(),"I am a student in Berlin.");
  });
  await run("history Back/Forward restores exact topics and draft",async p=>{
   await p.goto(base+"/grammar");await p.locator("#answerInput").fill("First draft");await selectTopic(p,"Subject pronouns");await p.locator("#answerInput").fill("Second draft");await selectTopic(p,"Articles a/an/the");await p.goBack();await verifyTopic(p,"Subject pronouns");assert.equal(await p.locator("#answerInput").inputValue(),"Second draft");await p.goBack();await verifyTopic(p,"Verb be: am/is/are");assert.equal(await p.locator("#answerInput").inputValue(),"First draft");await p.goForward();await verifyTopic(p,"Subject pronouns");
  });
  await run("daily return stays in English app",async p=>{
   await p.goto(base+"/grammar?from=daily&level=A1&topic=Verb%20be%3A%20am%2Fis%2Fare&return=https%3A%2F%2Fother.invalid%2F");await p.locator("#previousBtn").click();await p.waitForURL(base+"/daily",{timeout:2500});
  });
  await run("own-writing mode and draft survive reload",async p=>{
   await p.goto(base+"/grammar");await p.locator("#ownWritingBtn").click();await p.locator("#answerInput").fill("I am ready for class.");await p.locator("#intentInput").fill("\u0645\u0646 \u0622\u0645\u0627\u062f\u0647 \u0647\u0633\u062a\u0645");await p.reload();await p.locator("#intentRow").waitFor({state:"visible",timeout:4000});assert.equal(await p.locator("#answerInput").inputValue(),"I am ready for class.");assert.equal(await p.locator("#intentInput").inputValue(),"\u0645\u0646 \u0622\u0645\u0627\u062f\u0647 \u0647\u0633\u062a\u0645");
  });
  await run("yesterday's optional activities do not count today",async p=>{
   await p.addInitScript(()=>{localStorage.setItem("english-automaticity:daily-session:v1",JSON.stringify({startedAt:"2020-01-01T10:00:00.000Z",updatedAt:"2020-01-01T11:00:00.000Z",completedActivities:[1,2,3,4,5,6,7],mistakes:[]}));});await p.goto(base+"/daily");await p.locator("#activity-summary").waitFor({state:"visible"});assert.match(await p.locator("#activity-summary").innerText(),/^0 of 7/);
  });
  await run("daily rollover keeps previous snapshot and saves new completion",async p=>{
   await p.addInitScript(()=>localStorage.setItem("english-automaticity:daily-session:v1",JSON.stringify({sessionDay:"2020-01-01",completedActivities:[7],mistakes:[{text:"old mistake"}]})));
   await p.goto(base+"/grammar?from=daily&level=A1&topic=Verb%20be%3A%20am%2Fis%2Fare&activity=1");await p.locator("#answerInput").fill("I agree.");await p.locator("#checkBtn").click();await p.locator("#dailyCompleteDialog").waitFor({state:"visible",timeout:5000});let session=await p.evaluate(()=>JSON.parse(localStorage.getItem("english-automaticity:daily-session:v1")));assert.deepEqual(session.completedActivities,[1]);assert.deepEqual(session.mistakes,[]);assert.deepEqual(session.pastSessions[0].completedActivities,[7]);assert.equal(session.pastSessions[0].mistakes[0].text,"old mistake");
  });
  await run("daily page staying open resets at midnight",async p=>{
   await p.clock.install({time:new Date(2026,11,30,23,58,50)});
   await p.addInitScript(()=>localStorage.setItem("english-automaticity:daily-session:v1",JSON.stringify({sessionDay:"2026-12-30",completedActivities:[1],mistakes:[]})));
   await p.goto(base+"/daily");await p.locator("#activity-summary").waitFor({state:"visible"});assert.match(await p.locator("#activity-summary").innerText(),/^1 of 7/);await p.clock.fastForward(80000);assert.match(await p.locator("#activity-summary").innerText(),/^0 of 7/);assert.equal(await p.locator(".activity.done").count(),0);assert.notEqual(await p.locator(".activity .tag").first().innerText(),"Completed");
  });
  await run("corrupt daily session stays intact and completion dialog stays closed",async p=>{
   await p.addInitScript(()=>localStorage.setItem("english-automaticity:daily-session:v1","{malformed"));await p.goto(base+"/grammar?from=daily&level=A1&topic=Verb%20be%3A%20am%2Fis%2Fare&activity=1");await p.locator("#answerInput").fill("I agree.");await p.locator("#checkBtn").click();await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>localStorage.getItem("english-automaticity:daily-session:v1")),"{malformed");assert.equal(await p.locator("#dailyCompleteDialog").isVisible(),false);
  });
  await run("parallel tabs retain two history rows and daily activities",async(p,c)=>{
   const q=await c.newPage();await Promise.all([p.goto(base+"/grammar?from=daily&level=A1&topic=Verb%20be%3A%20am%2Fis%2Fare&activity=1"),q.goto(base+"/grammar?from=daily&level=A1&topic=Subject%20pronouns&activity=4")]);await p.locator("#answerInput").fill("I agree.");await q.locator("#answerInput").fill("She works here.");await Promise.all([p.locator("#checkBtn").click(),q.locator("#checkBtn").click()]);await Promise.all([p.locator("#dailyCompleteDialog").waitFor({state:"visible",timeout:5000}),q.locator("#dailyCompleteDialog").waitFor({state:"visible",timeout:5000})]);const snapshot=await p.evaluate(()=>({activities:JSON.parse(localStorage.getItem("english-automaticity:daily-session:v1")).completedActivities,rows:JSON.parse(localStorage.getItem("english-automaticity:grammar-open-responses:v1"))}));assert.deepEqual(new Set(snapshot.activities),new Set([1,4]));assert.deepEqual(new Set(snapshot.rows.map(r=>r.inputText)),new Set(["I agree.","She works here."]));
  });
  await run("silently dropped answer history cannot earn completion",async p=>{
   await p.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==="english-automaticity:grammar-open-responses:v1")return;return original.call(this,key,value);};});await p.goto(base+"/grammar");await p.locator("#answerInput").fill("I agree.");await p.locator("#checkBtn").click();await p.locator("#feedback.bad").waitFor({state:"visible",timeout:5000});assert.equal(await p.locator("#nextBtn").isEnabled(),false);assert.equal(await p.evaluate(()=>localStorage.getItem("english-automaticity:grammar-open-responses:v1")),null);
  });
  await run("corrupt answer history is never overwritten",async p=>{
   await p.addInitScript(()=>localStorage.setItem("english-automaticity:grammar-open-responses:v1","[null]"));await p.goto(base+"/grammar");await p.locator("#answerInput").fill("I agree.");await p.locator("#checkBtn").click();await p.locator("#feedback.bad").waitFor({state:"visible",timeout:5000});assert.equal(await p.locator("#nextBtn").isEnabled(),false);assert.equal(await p.evaluate(()=>localStorage.getItem("english-automaticity:grammar-open-responses:v1")),"[null]");
  });
    await run("catalog search survives another tab completing a task", async (a, context) => {
      const b = await context.newPage();
      await Promise.all([a.goto(base+"/grammar"),b.goto(base+"/grammar")]);
      await a.locator("#catalogToggle").click();
      await a.locator("#topicSearch").fill("present perfect");
      const snapshot=()=>a.evaluate(()=>({query:document.querySelector("#topicSearch").value,shown:[...document.querySelectorAll(".topic")].filter(x=>!x.hidden).length,live:document.querySelector("#topicSearchStatus").textContent}));
      const before=await snapshot(); assert.equal(before.shown,4);
      await b.locator("#answerInput").fill("I agree.");await b.locator("#checkBtn").click();await b.waitForFunction(()=>!document.querySelector("#nextBtn").disabled);await a.waitForTimeout(300);
      assert.deepEqual(await snapshot(),before);
    },390);
  await browser.close();
 }
} finally {await new Promise(r=>server.close(r));}
console.log(`Navigation QA: ${passed} passed, ${failed} failed`);if(failed)process.exitCode=1;