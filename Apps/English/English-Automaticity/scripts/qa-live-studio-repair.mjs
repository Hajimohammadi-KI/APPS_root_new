// Run against the rebuilt local app only. No external traffic or actual learner data.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const origin=process.env.QA_ORIGIN||"http://127.0.0.1:3292";
const browser=await chromium.launch({channel:"msedge",headless:true});
let passes=0,failures=0;
async function scenario(label,fn){
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1440,height:900}});
 await context.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
 const page=await context.newPage();
 try{await fn(page,context);passes++;console.log("PASS",label);}catch(e){failures++;console.error("FAIL",label,e.message);}finally{await context.close();}
}
const text=(p)=>p.locator("textarea[placeholder*=suggested]");
const stateKey="grammar-automaticity:v27";
const draftKey="automaticity:v2:en:studio-draft:en-a1-001";
async function seedError(p){
 await p.goto(origin+"/errors");await p.waitForTimeout(500);
 await p.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));s.errors=[{id:"qa-e1",grammarTitle:"Verb be: am/is/are",topic:"Verb be",errorClass:"grammar",originalText:"I am agree.",correctedText:"I agree.",explanation:"Agree is a verb.",occurrenceCount:1,repairStatus:"new",nextRepairAt:0,lastSeenAt:new Date().toISOString()}];s.activity={};s.attempts=[];localStorage.setItem(key,JSON.stringify(s));},stateKey);
 await p.reload();await p.getByRole("textbox",{name:"New repair sentence"}).waitFor();
}
try {
 await scenario("same-topic conflicting drafts remain recoverable",async(a,c)=>{
  const b=await c.newPage();await Promise.all([a.goto(origin+"/studio"),b.goto(origin+"/studio")]);
  await text(a).fill("First independent draft about my education.");await text(b).fill("Second independent draft about my job.");
  await b.locator("[data-studio-draft-recovery] summary").click();await b.getByRole("button",{name:"Restore version 1"}).click();
  assert.equal(await text(b).inputValue(),"First independent draft about my education.");
  const row=await b.evaluate(k=>JSON.parse(localStorage.getItem(k)),draftKey);assert.equal(row.reviewRequired,true);assert.ok(row.conflictVersions.some(v=>v.transcript==="Second independent draft about my job."));
  await b.reload();assert.equal(await text(b).inputValue(),"First independent draft about my education.");
 });
 await scenario("blank, invisible and punctuation-only repairs never earn activity",async p=>{
  await seedError(p);const field=p.getByRole("textbox",{name:"New repair sentence"}),button=p.getByRole("button",{name:"Evaluate repair"});
  for(const value of ["","\u200c\u200b","...?!","1234"]){await field.fill(value);assert.equal(await button.isEnabled(),false);}
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),stateKey);assert.deepEqual(s.activity,{});assert.deepEqual(s.attempts,[]);
 });
 await scenario("meaningful offline repair is saved but never marked verified",async p=>{
  await seedError(p);await p.getByRole("textbox",{name:"New repair sentence"}).fill("I agree with your important idea.");await p.getByRole("checkbox",{name:"I repeated the corrected form out loud."}).check();await p.getByRole("checkbox",{name:"This is a new context, not a copy."}).check();await p.getByRole("button",{name:"Evaluate repair"}).click();await p.getByText("Practice saved, but this unverified response does not mark the error fixed.").waitFor();const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),stateKey);assert.equal(s.errors[0].repairStatus,"new");assert.equal(s.attempts.at(-1).verified,false);assert.equal(s.attempts.at(-1).passed,false);
 });
} finally {await browser.close();}
console.log(`Live Studio/repair: ${passes} pass, ${failures} fail`);if(failures)process.exitCode=1;