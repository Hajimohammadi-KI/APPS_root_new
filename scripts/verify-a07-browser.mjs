import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
// Regression testet den ausgelieferten Browser-Bundle, nicht nur den TypeScript-Quelltext.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);
const source=readFileSync("shared/learning-core/src/delivery-agreement.test.ts","utf8");
const rows=section=>[...section.matchAll(/^\s*(\["(?:en|de)",.*\]),\s*$/gmu)].map(m=>JSON.parse(m[1]));
const repairs=rows(source.split("const repairs = [")[1].split("] as const;")[0]);
const controls=[...repairs.map(([lang,,response])=>[lang,response,null]),...rows(source.split("const controls = [")[1].split("] as const;")[0]).map(([lang,response])=>[lang,response,null])];
assert.equal(repairs.length,9);assert.equal(controls.length,22);
let count=0;
for(const type of [chromium,webkit]){const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i];assert.equal(new URL(base).hostname,"127.0.0.1");
  const ctx=await browser.newContext({serviceWorkers:"block"});await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
  try{const p=await ctx.newPage();await p.goto(base+(lang==="en"?"/grammar?topic="+encodeURIComponent("Verb be: am/is/are"):"/grammatik"));await expect(p.locator("#answerInput")).toBeVisible();await p.waitForFunction(()=>typeof window.AutomaticityText?.buildCorrectionFeedback==="function");const result=await p.evaluate(cases=>{let count=0;const failures=[];for(const [language,response,wanted] of cases)for(const supportLanguage of ["en","de","fa"]){const r=window.AutomaticityText.buildCorrectionFeedback({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});if(r.correction!==wanted||r.response!==response||r.verdict!=="not_assessed")failures.push({language,response,supportLanguage,actual:r.correction,wanted});count++}return {count,failures}},[...repairs,...controls].filter(r=>r[0]===lang));assert.deepEqual(result.failures,[]);count+=result.count;console.log("PASS",type.name(),lang,result.count)}finally{await ctx.close()}
 }}finally{await browser.close()}}
assert.equal(count,186);console.log("PASS",count);

