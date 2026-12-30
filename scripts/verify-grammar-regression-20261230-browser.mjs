// Eigene Satzpaare. Nur isolierte Profile und lokale GET/HEAD-Zugriffe.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases) assert.equal(new URL(base).hostname,"127.0.0.1");
const cases={
 en:[
  ["Yesterday they welcame the visitors.","Yesterday they welcomed the visitors."],
  ["Yesterday they welcomed the visitors.",null],
  ["Tomorrow we welcome the guests.",null],
  ["My aunt like dogs and she have three.","My aunt likes dogs and she has three."],
  ["My aunt likes dogs and she has three.",null],
  ["I was child when my uncle die.","I was a child when my uncle died."],
  ["I was a child when my uncle died.",null],
 ],
 de:[
  ["Die Klausuren sollen morgen gesitzt werden.",null,["abgelegt","geschrieben"]],
  ["In der Prüfung habe ich lange gesitzt.","In der Prüfung habe ich lange gesessen."],
  ["Die Prüfung wurde geschrieben.",null],
  ["Wir sind nach Hause gegangen und haben wir dort gegessen.","Wir sind nach Hause gegangen und wir haben dort gegessen."],
  ["Habe ich genug gearbeitet und habe ich gut geschlafen?",null],
  ["Wir suchen ein interessantes Theme.",null,["Thema","Theme"]],
  ["Wir haben ein inhaltliches Theme für unseren Aufsatz gewählt.","Wir haben ein inhaltliches Thema für unseren Aufsatz gewählt."],
  ["Ich habe ein interessantes Theme auf meiner Website installiert.",null],
  ["Ich habe der Student geholfen.","Ich habe dem Studenten geholfen."],
  ["Ich habe dem Studenten geholfen.",null],
 ],
};
let total=0;
for(const [kind,browserType,options] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
 const browser=await browserType.launch(options);
 try{
  for(const [index,lang] of ["en","de"].entries()){
   const base=bases[index],ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
   try{
    await ctx.route("**/*",route=>new URL(route.request().url()).origin===base&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
    const page=await ctx.newPage();
    if(lang==="en"){
     await page.goto(base+"/daily");
     const guide=page.locator('a[href="/support?lang=en#user-guide"]');
     await expect(guide).toBeVisible();await guide.click();
     await expect(page).toHaveURL(base+"/support?lang=en#user-guide");
     await expect(page.locator("#user-guide")).toBeAttached();
     console.log("PASS",kind,"daily user guide navigation");
    }
    await page.goto(base+(lang==="en"?"/grammar?topic="+encodeURIComponent("Verb be: am/is/are"):"/grammatik?unit=0&exercise=0"));
    await expect(page.locator("#answerInput")).toBeVisible();
    await page.waitForFunction(()=>typeof window.AutomaticityText?.buildCorrectionFeedback==="function");
    const result=await page.evaluate(({lang,rows})=>{
     let checked=0;const failures=[];
     for(const [response,wanted,hints] of rows)for(const supportLanguage of ["en","de","fa"]){
      const x=window.AutomaticityText.buildCorrectionFeedback({language:lang,response,openWriting:true,verdict:"not_assessed",supportLanguage});
      checked++;
      if(x.correction!==wanted||x.response!==response||x.verdict!=="not_assessed"||(hints&&(!hints.every(h=>x.draftHint?.includes(h))||x.points.length!==0)))failures.push({response,wanted,supportLanguage,actual:x.correction,hint:x.draftHint});
     }
     return {checked,failures};
    },{lang,rows:cases[lang]});
    assert.deepEqual(result.failures,[],`${kind}/${lang}`);total+=result.checked;console.log("PASS",kind,lang,result.checked);
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
}
assert.equal(total,102);console.log("PASS",total,"/102 grammar regression checks");
