// Eigene Satzpaare. Nur isolierte Profile und lesende GET/HEAD-Zugriffe.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
const live = ["https://english-automaticity-learn.vercel.app", "https://deutsch-automaticity-learn.vercel.app"];
if (!bases.every(base => new URL(base).hostname === "127.0.0.1"))
  assert.deepEqual(bases, live);
const cases={
 en:[
  ["She is more tall than wide.",null],
  ["She is more kind than clever.",null],
  ["She is more tall than me.","She is taller than me."],
  ["She is more tall than John.","She is taller than John."],
  ["He prevented me to leave.","He prevented me from leaving."],
  ["All the students has finished.","All the students have finished."],
  ["The two boxes is heavy.","The two boxes are heavy."],
  ["He insisted to pay for dinner.","He insisted on paying for dinner."],
  ["He prevented me from leaving.",null],
  ["All the students have finished.",null],
  ["The two boxes are heavy.",null],
  ["He insisted on paying for dinner.",null],
  ["Yesterday they welcame the visitors.","Yesterday they welcomed the visitors."],
  ["Yesterday they welcomed the visitors.",null],
  ["Tomorrow we welcome the guests.",null],
  ["My aunt like dogs and she have three.","My aunt likes dogs and she has three."],
  ["My aunt likes dogs and she has three.",null],
  ["I was child when my uncle die.","I was a child when my uncle died."],
  ["I was a child when my uncle died.",null],
  ["My neighbours enjoys gardening and I has a balcony.","My neighbours enjoy gardening and I have a balcony."],
  ["Most of my colleagues has lunch at noon.","Most of my colleagues have lunch at noon."],
  ["There were much people in the hall.","There were many people in the hall."],
  ["I bought two furniture from the shop.","I bought two pieces of furniture from the shop."],
  ["The student like me struggles with math.",null],
  ["When I arrived she has left.","When I arrived, she had left."],
  ["I don't know how long has he been living here.","I don't know how long he has been living here."],
  ["The person who live next door is friendly.","The person who lives next door is friendly."],
  ["The books that he reads is interesting.","The books that he reads are interesting."],
  ["If I will see him, I will tell him.","If I see him, I will tell him."],
  ["She is as tall like her brother.","She is as tall as her brother."],
  ["This is the most easiest question.","This is the easiest question."],
  ["If you will come with me, I will help you.",null],
  ["I bought two furniture items from the shop.",null],
 ],
 de:[
  ["Vor dem Essen gehe ich spazieren.",null],
  ["Nach dem Essen gehen wir spazieren.",null],
  ["Nach dem Essen will ich lesen.",null],
  ["An deiner Stelle ich würde warten.","An deiner Stelle würde ich warten."],
  ["Dieses Ergebnis, das muss betont werden ist vorläufig.","Dieses Ergebnis, das muss betont werden, ist vorläufig."],
  ["Das ist der Mann, den mir geholfen hat.","Das ist der Mann, der mir geholfen hat."],
  ["Sie hilft den alte Frau.","Sie hilft der alten Frau."],
  ["Wenn ich mehr Zeit hätte, ich würde reisen.",null,null,false,"grammar",["Wenn ich mehr Zeit hätte, würde ich reisen."]],
  ["Weil ich gestern den Bus verpassen habe, kam ich zu spät.","Weil ich gestern den Bus verpasst habe, kam ich zu spät."],
  ["Er hat es mir versprocht.","Er hat es mir versprochen."],
  ["Sie gab der kleinen Kind einen Stift.","Sie gab dem kleinen Kind einen Stift."],
  ["Das ist die Frau, der gestern angekommen ist.","Das ist die Frau, die gestern angekommen ist."],
  ["Die Leute, die gestern kommt, sind müde.",null,null,false,"clarify",["gestern kamen","gestern kommen"]],
  ["Ich freue mich auf deinen nett Besuch.","Ich freue mich auf deinen netten Besuch."],
  ["Das ist der Mann, der mir geholfen hat.",null],
  ["Sie hilft der alten Frau.",null],
  ["Wenn ich mehr Zeit hätte, würde ich reisen.",null],
  ["Weil ich gestern den Bus verpasst habe, kam ich zu spät.",null],
  ["Er hat es mir versprochen.",null],
  ["Sie gab dem kleinen Kind einen Stift.",null],
  ["Das ist die Frau, die gestern angekommen ist.",null],
  ["Die Leute, die gestern kamen, sind müde.",null],
  ["Ich freue mich auf deinen netten Besuch.",null],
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
  ["Ich helfe einem alte Mann.","Ich helfe einem alten Mann."],
  ["Der Chef erklärt den Mitarbeiter die neue Regel.",null,null,true],
  ["Ich freue mich auf dem Fest über den Kuchen.",null],
  ["Ich habe den Mann gestern sehen.","Ich habe den Mann gestern gesehen."],
  ["Er gibt der Kind ein Buch.","Er gibt dem Kind ein Buch."],
  ["Ich habe den Mann laufen sehen.",null],
  ["Wir freuen uns auf dem Fest über die Musik.",null],
  ["Der Chef erklärt den Mitarbeitern die neue Regel.",null],
 ],
};
let total=0;
for(const [kind,browserType,options] of [["chromium",chromium,process.env.PLAYWRIGHT_CHROMIUM_CHANNEL === "chromium-headless-shell" ? {} : {channel:"msedge"}],["webkit",webkit,{}]]){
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
     for(const [response,wanted,hints,clarify,noteKind,noteExamples] of rows)for(const supportLanguage of ["en","de","fa"]){
      const x=window.AutomaticityText.buildCorrectionFeedback({language:lang,response,openWriting:true,verdict:"not_assessed",supportLanguage});
      checked++;
      if(x.correction!==wanted||x.response!==response||x.verdict!=="not_assessed"||(clarify&&x.usageNote?.kind!=="clarify")||(noteKind&&(x.usageNote?.kind!==noteKind||!noteExamples?.every(example=>x.usageNote?.example?.includes(example))))||(hints&&(!hints.every(h=>x.draftHint?.includes(h))||x.points.length!==0)))failures.push({response,wanted,supportLanguage,actual:x.correction,hint:x.draftHint});
     }
     return {checked,failures};
    },{lang,rows:cases[lang]});
    assert.deepEqual(result.failures,[],`${kind}/${lang}`);total+=result.checked;console.log("PASS",kind,lang,result.checked);
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
}
assert.equal(total,6*(cases.en.length+cases.de.length));console.log("PASS",total,"grammar regression checks");
