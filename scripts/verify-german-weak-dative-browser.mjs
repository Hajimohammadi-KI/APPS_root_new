import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const base=process.argv[2];assert.equal(new URL(base).hostname,"127.0.0.1");
const nouns=[["Kollege","Kollegen"],["Student","Studenten"],["Kunde","Kunden"],["Patient","Patienten"],["Junge","Jungen"],["Experte","Experten"],["Zeuge","Zeugen"]];
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{
  const ctx=await browser.newContext({serviceWorkers:"block"});
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  const page=await ctx.newPage();await page.goto(base+"/grammatik?unit=0&exercise=0");await expect(page.locator("#answerInput")).toBeVisible();
  await page.waitForFunction(()=>typeof window.AutomaticityText?.buildCorrectionFeedback==="function");
  const result=await page.evaluate(nouns=>{
   const errors=[];let checked=0;
   for(const supportLanguage of ["de","en","fa"])for(const [noun,declined] of nouns)for(const [a,b] of [["Ich helfe","."],["Ich habe"," geholfen."]]){
    for(const [article,wanted,ambiguous] of [["der",a+" dem "+declined+b,false],["dem",a+" dem "+declined+b,false],["den",null,true]]){
     const response=a+" "+article+" "+noun+b;const r=window.AutomaticityText.buildCorrectionFeedback({language:"de",response,verdict:"not_assessed",openWriting:true,supportLanguage});
     checked++;if(r.correction!==wanted||r.verdict!=="not_assessed"||ambiguous&&!r.draftHint?.includes("den "+declined))errors.push({response,got:r.correction,hint:r.draftHint});
    }
    const response=a+" den "+declined+b;const r=window.AutomaticityText.buildCorrectionFeedback({language:"de",response,verdict:"not_assessed",openWriting:true,supportLanguage});
    checked++;if(r.correction!==null||r.draftHint)errors.push({response});
   }
   return {checked,errors};
  },nouns);assert.deepEqual(result.errors,[]);console.log("PASS",engine.name(),result.checked,"G01 German shipped bundle, ambiguity and valid plural");
 }finally{await browser.close();}
}
