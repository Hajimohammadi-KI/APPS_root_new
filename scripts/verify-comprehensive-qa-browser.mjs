import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
// Nur synthetische Antworten in isolierten Profilen und GET/HEAD am Ziel.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2,4);
const release=process.argv[4]??"2026.12.29.14";
assert.equal(bases.length,2);
const publicBases=["https://english-automaticity-learn.vercel.app","https://deutsch-automaticity-learn.vercel.app"];
assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1")||JSON.stringify(bases)===JSON.stringify(publicBases));
const source=readFileSync("shared/learning-core/src/full-audit-grammar-20261229.test.ts","utf8");
const cases=JSON.parse(source.match(/const cases\s*=\s*(\[[\s\S]*?\])\s+as const;/u)[1].replace(/,(\s*\])/gu,"$1"));
assert.equal(cases.length,40);
let headings=0,grammar=0;
for(const type of [chromium,webkit]){
 const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i];
  const marker=await (await fetch(base+"/web-release.json")).json();assert.equal(marker.release,release);
  for(const width of [320,390,1280]){
   const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width,height:900}});
   await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
   try{
    const p=await ctx.newPage();
    await p.goto(base+(lang==="en"?"/progress":"/grammatik"));const h1=p.locator("h1:visible");
    await expect(h1).toHaveCount(1);await expect(h1).toHaveText(lang==="en"?"Practice progress":"Grammatik");
    if(lang==="en"){
      const summary=p.getByText("Additional practice & earlier learning tools",{exact:true});
      if(await summary.isVisible() && !(await summary.evaluate(e=>e.closest("details")?.open))) await summary.click();
      await expect(p.getByRole("heading",{name:"Supplementary Automaticity Mission",level:2})).toBeVisible();
      await expect(h1).toHaveCount(1);
    }
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
    headings++;
    if(width===390){
     if(lang==="en")await p.goto(base+"/grammar?topic="+encodeURIComponent("Verb be: am/is/are"));
     await expect(p.locator("#answerInput")).toBeVisible();
     await p.waitForFunction(()=>typeof window.AutomaticityText?.buildCorrectionFeedback==="function");
     const res=await p.evaluate(rows=>{
      let checked=0;const failures=[];for(const [language,response,wanted,kind,example] of rows)for(const supportLanguage of ["en","de","fa"]){
       const r=window.AutomaticityText.buildCorrectionFeedback({language,response,openWriting:true,verdict:"not_assessed",supportLanguage});
       let ok=r.correction===wanted&&r.response===response&&r.verdict==="not_assessed";
       if(kind==="draftHint")ok=ok&&r.draftHint?.includes(example);
       else if(kind)ok=ok&&r.usageNote?.kind===kind&&r.usageNote?.example===example;
       if(!ok)failures.push({language,response,supportLanguage,actual:r.correction,kind,note:r.usageNote});
       checked++;
      }return {checked,failures};
     },cases.filter(r=>r[0]===lang));
     assert.deepEqual(res.failures,[]);grammar+=res.checked;
    }
   }finally{await ctx.close()}
  }
 }}finally{await browser.close()}
}
assert.equal(headings,12);assert.equal(grammar,240);
console.log("PASS",headings,"heading checks",grammar,"grammar checks");
for(const [i,lang] of ["en","de"].entries()){
 const base=bases[i],paths=[lang==="en"?"/notebook":"/notizbuch","/pdf-reader"];
 for(const path of paths){
  const res=await fetch(base+path+"?return="+encodeURIComponent(lang==="en"?"/daily":"/heute"),{redirect:"manual"});assert.equal(res.status,307);
  const target=new URL(res.headers.get("location"));assert.equal(target.searchParams.get("lang"),lang);
  assert.equal(new URL(target.searchParams.get("return")).origin,base);
  if(publicBases.includes(base))assert.equal(target.origin,"https://research-pdf-studio.vercel.app");
  else assert.ok(["http://127.0.0.1:4332","https://research-pdf-studio.vercel.app"].includes(target.origin));
  console.log("PASS",lang,path,target.origin);
 }
}
