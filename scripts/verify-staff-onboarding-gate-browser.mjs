import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
// Alle API-Schreibzugriffe werden abgefangen. Keine echten Konten oder Schlüssel.
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],t=(en,de)=>lang==="en"?en:de;
  for(const role of ["teacher","developer"]){
   let pending=true,posts=0;
   const ctx=await browser.newContext({serviceWorkers:"block"});
   await ctx.route("**/*",route=>{
    const r=route.request(),u=new URL(r.url());
    if(u.origin!==base)return route.abort();
    if(u.pathname==="/api/staff-session"&&r.method()==="GET")return route.fulfill({status:200,json:{role,configured:true,isOwner:false,email:"fixture@example.invalid",setupAvailable:false,passwordChangeRequired:pending}});
    if(u.pathname==="/api/staff-password"&&r.method()==="POST"){
     posts++;assert.deepEqual(Object.keys(r.postDataJSON()).sort(),["currentPassword","newPassword"]);pending=false;return route.fulfill({status:200,json:{changed:true}});
    }
    return ["GET","HEAD"].includes(r.method())&&!u.pathname.startsWith("/api/")?route.continue():route.abort();
   });
   try{
    const p=await ctx.newPage();await p.goto(base+"/staff");
    await expect(p.getByRole("heading",{name:t("Choose your own password before continuing","Wähle vor dem Fortfahren dein eigenes Passwort")})).toBeVisible();
    await expect(p.getByRole("heading",{name:t("Teacher menu","Menü für Lehrkräfte")})).toHaveCount(0);
    await expect(p.locator('a[href="/staff/developer/accounts"]')).toHaveCount(0);
    const form=p.locator("form").filter({has:p.locator('input[name="newPassword"]')});
    await expect(form.locator('input[name="newPassword"]')).toBeVisible();
    await form.locator('input[name="currentPassword"]').fill("synthetic-temporary-password");
    await form.locator('input[name="newPassword"]').fill("synthetic-personal-password");
    await form.locator('input[name="confirmation"]').fill("synthetic-personal-password");
    await form.locator('button[type="submit"]').click();
    await expect(p.getByRole("heading",{name:t("Teacher menu","Menü für Lehrkräfte")})).toBeVisible();
    assert.equal(posts,1);
    await expect(p.locator('a[href="/staff/developer/accounts"]')).toHaveCount(0);
    console.log("PASS",engine.name(),lang,role,"mandatory password change before normal menus");
   }finally{await ctx.close();}
  }
  const ctx=await browser.newContext({serviceWorkers:"block"});let setupPosts=0;
  await ctx.route("**/*",route=>{
   const r=route.request(),u=new URL(r.url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==="/api/staff-session"&&r.method()==="GET")return route.fulfill({status:200,json:{role:null,configured:true,isOwner:false,email:null,setupAvailable:true,legacyRoles:["teacher","developer"]}});
   if(u.pathname==="/api/staff-setup"&&r.method()==="POST"){setupPosts++;return route.fulfill({status:401,json:{error:"invalid_credentials"}});}
   return ["GET","HEAD"].includes(r.method())&&!u.pathname.startsWith("/api/")?route.continue():route.abort();
  });
  try{
   const p=await ctx.newPage();await p.goto(base+"/staff");
   await p.locator("summary").filter({hasText:t("Create your private owner account","Privates Eigentümerkonto erstellen")}).click();
   const form=p.locator("form").filter({has:p.locator('input[name="setupKey"]')});
   await form.locator('input[type="checkbox"]').check();
   await form.locator('input[name="email"]').fill("synthetic@example.invalid");
   await form.locator('input[name="password"]').fill("synthetic-test-password");
   await form.locator('input[name="confirmation"]').fill("synthetic-test-password");
   await form.locator('input[name="setupKey"]').fill("synthetic-invalid-activation-key");
   await form.locator('button[type="submit"]').click();
   await expect(p.getByText(t("The owner account has not been created.","Das Eigentümerkonto wurde nicht erstellt."),{exact:false})).toBeVisible();
   assert.equal(setupPosts,1);assert.equal(new URL(p.url()).pathname,"/staff");
   console.log("PASS",engine.name(),lang,"rejected activation explicitly reports account not created");
  }finally{await ctx.close();}
 }}finally{await browser.close();}
}
