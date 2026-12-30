import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
// Sämtliche API-Aufrufe werden abgefangen. Keine echte Anmeldung oder
// Passwortänderung, kein privater Schlüssel und keine produktiven Daten.
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{
  for(const [i,lang] of ["en","de"].entries()){
   const base=bases[i];
   for(const role of ["teacher","developer"]){
    const owner=role==="developer";
    const ctx=await browser.newContext({serviceWorkers:"block"});
    const current="synthetic-current-password-123";
    const next="synthetic-next-password-456";
    const posts=[];
    await ctx.route("**/*",route=>{
     const req=route.request(),u=new URL(req.url());
     if(u.origin!==base)return route.abort();
     if(u.pathname==="/api/staff-session"&&req.method()==="GET")
      return route.fulfill({status:200,json:{role,configured:true,isOwner:owner,email:role+"@example.invalid",setupAvailable:false}});
     if(u.pathname==="/api/staff-password"&&req.method()==="POST"){
      posts.push(req.postDataJSON());
      return route.fulfill({status:200,json:{changed:true}});
     }
     if(!["GET","HEAD"].includes(req.method())||u.pathname.startsWith("/api/"))return route.abort();
     return route.continue();
    });
    try{
     const page=await ctx.newPage();
     await page.goto(base+"/staff");
     const label=lang==="en"?"Change my private password":"Mein privates Passwort ändern";
     const summary=page.locator("summary").filter({hasText:label});
     await expect(summary).toBeVisible();
     if(owner)await expect(page.locator('a[href="/staff/developer/accounts"]')).toBeVisible();
     else await expect(page.locator('a[href="/staff/developer/accounts"]')).toHaveCount(0);
     await summary.click();
     const form=page.locator("form").filter({has:page.locator('input[name="newPassword"]')});
     await form.locator('input[name="currentPassword"]').fill(current);
     await form.locator('input[name="newPassword"]').fill(next);
     await form.locator('input[name="confirmation"]').fill("synthetic-nonmatching-789");
     await form.locator('button[type="submit"]').click();
     await expect(form.locator('[role="status"]')).toBeVisible();
     assert.equal(posts.length,0);
     await form.locator('input[name="confirmation"]').fill(next);
     await form.locator('button[type="submit"]').click();
     await expect(form.locator('[role="status"]')).toContainText(lang==="en"?"Your password was changed":"Dein Passwort wurde geändert");
     assert.deepEqual(posts,[{currentPassword:current,newPassword:next}]);
     for(const name of ["currentPassword","newPassword","confirmation"])await expect(form.locator('input[name="'+name+'"]')).toHaveValue("");
     console.log("PASS",engine.name(),lang,role,"personal form, confirmation, scoped payload, cleared secrets");
    }finally{await ctx.close();}
   }
  }
 }finally{await browser.close();}
}
