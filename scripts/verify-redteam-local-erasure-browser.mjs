// Nur lokale, neue Browserprofile mit synthetischen Quittungen; kein Serverkontakt.
import {createRequire} from "node:module";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases)assert.equal(new URL(base).hostname,"127.0.0.1");
let count=0;
for(const type of [chromium,webkit]){
 const browser=await type.launch(type===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],other=lang==="en"?"de":"en",key="automaticity:support-inbox:v1:"+lang,otherKey="automaticity:support-inbox:v1:"+other;
  const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
  const writes=[];
  try{
   await ctx.route("**/*",route=>{
    const req=route.request(), url=new URL(req.url());
    if(!["GET","HEAD"].includes(req.method())){writes.push(req.method());return route.abort()}
    return url.origin===base&&!url.pathname.startsWith("/api/")?route.continue():route.abort();
   });
   const p=await ctx.newPage();
   await p.goto(base+(lang==="en"?"/settings":"/einstellungen"));
   await p.evaluate(({key,otherKey})=>{
    localStorage.setItem(key,"synthetic-own-receipt");
    localStorage.setItem(key+":salt","B".repeat(43));
    localStorage.setItem(otherKey,"synthetic-other-receipt");
    localStorage.setItem(otherKey+":salt","C".repeat(43));
   },{key,otherKey});
   const card=p.locator("[data-delete-all-data]");
   await expect(card).toBeVisible();
   await expect(card).toContainText(lang==="en"?"not reports from the private inbox":"nicht die Berichte im privaten Postfach");
   const confirm=card.getByRole("button",{name:lang==="en"?/3\. Delete all my data/:/3\. Alle meine Daten löschen/});
   await expect(confirm).toBeDisabled();
   await card.getByRole("checkbox").check();
   await expect(confirm).toBeDisabled();
   await card.locator("input:not([type=checkbox])").fill(lang==="en"?"DELETE":"LÖSCHEN");
   await expect(confirm).toBeEnabled();
   await confirm.click();
   await p.waitForURL(base+"/",{timeout:30000});
   const data=await p.evaluate(({key,otherKey})=>[localStorage.getItem(key),localStorage.getItem(key+":salt"),localStorage.getItem(otherKey),localStorage.getItem(otherKey+":salt")],{key,otherKey});
   assert.deepEqual(data,[null,null,"synthetic-other-receipt","C".repeat(43)]);
   assert.deepEqual(writes,[]);
   console.log("PASS",type.name(),lang,"own receipt/salt removed, other language preserved, no outgoing writes");count++;
  }finally{await ctx.close()}
 }}finally{await browser.close()}
}
assert.equal(count,4);
