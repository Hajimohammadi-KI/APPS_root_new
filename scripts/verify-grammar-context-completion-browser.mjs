// Die kanonischen Testsaetze auch im ausgelieferten Browser-Bundle verifizieren.
// Nur neue Profile mit synthetischen Eingaben und lesenden GET/HEAD-Zugriffen.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=resolve(import.meta.dirname,"..");
const {chromium,webkit,expect}=createRequire(resolve(root,"Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
const raw=await readFile(resolve(root,"shared/learning-core/src/grammar-context-completion-20261229.test.ts"),"utf8");
const fixture=raw.match(/const cases\s*=\s*(\[[\s\S]*?\])\s+as const;/u);
assert.ok(fixture,"Testdaten fehlen");
const cases=JSON.parse(fixture[1].replace(/,(\s*\])/gu,"$1"));
assert.equal(cases.length,31);
const noteFixture=raw.match(/const notes\s*=\s*(\[[\s\S]*?\])\s+as const;/u);
assert.ok(noteFixture);
const notes=JSON.parse(noteFixture[1].replace(/,(\s*\])/gu,"$1"));
assert.equal(notes.length,4);
for(const row of cases)assert.ok(Array.isArray(row)&&row.length===3&&["en","de"].includes(row[0])&&typeof row[1]==="string"&&(row[2]===null||typeof row[2]==="string"));
let total=0;
for(const [engine,btype,options] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
 const browser=await btype.launch(options);
 try{
 for(const [index,lang] of ["en","de"].entries()){
  const base=bases[index];
  const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{
   const page=await ctx.newPage();
   await page.goto(base+(lang==="en"?"/grammar?topic="+encodeURIComponent("Verb be: am/is/are"):"/grammatik?unit=0&exercise=0"));
   await expect(page.locator("#answerInput")).toBeVisible();
   await page.waitForFunction(()=>typeof window.AutomaticityText?.buildCorrectionFeedback==="function");
   const rows=cases.filter(x=>x[0]===lang);
   const report=await page.evaluate(({rows,notes})=>{
      let checked=0;const issues=[];
      for(const [language,response,wanted] of rows)for(const supportLanguage of ["en","de","fa"]){
        const result=window.AutomaticityText.buildCorrectionFeedback({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});
        const got=result.spellingChoice?"asks":result.correction??null;
        checked++;
        if(got!==wanted||result.response!==response||result.verdict!=="not_assessed")issues.push({response,wanted,got,supportLanguage});
      }
      for(const [response,wanted,kind,example,intendedMeaningFa] of notes)for(const supportLanguage of ["en","de","fa"]){
        const result=window.AutomaticityText.buildCorrectionFeedback({language:"de",response,openWriting:true,verdict:"not_assessed",supportLanguage,intendedMeaningFa});
        checked++;
        const rendered=document.createElement("div");
        rendered.innerHTML=window.AutomaticityText.renderCorrectionFeedback(result);
        const shown=rendered.querySelector("[data-usage-note] .usage-example");
        if(shown?.textContent!==example||shown?.getAttribute("lang")!=="de")issues.push({response,example,shown:shown?.textContent,supportLanguage});
        if(result.correction!==wanted||result.usageNote?.kind!==kind||result.usageNote?.example!==example||result.response!==response||result.verdict!=="not_assessed")issues.push({response,wanted,got:result.correction,kind,example,actual:result.usageNote,supportLanguage});
      }
      return {checked,issues}
   },{rows,notes:lang==="de"?notes:[]});
   assert.deepEqual(report.issues,[],engine+" "+lang);
   total+=report.checked;
   console.log("PASS",engine,lang,report.checked);
  }finally{await ctx.close()}
 }
 }finally{await browser.close()}
}
assert.equal(total,210);console.log("PASS "+total+"/210");
