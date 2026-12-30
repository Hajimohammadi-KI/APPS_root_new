import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
// Regression der erlaubten Altrollen-Migration, kein echtes Konto und kein echter Schlüssel.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
for(const engine of [chromium,webkit]){const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i];let state={role:null,configured:true,isOwner:false,email:null,setupAvailable:true,legacyRoles:["teacher","developer"]};
  const ctx=await browser.newContext({serviceWorkers:"block"});let posts=0;
  await ctx.route("**/*",route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();if(u.pathname==="/api/staff-session"&&r.method()==="GET")return route.fulfill({status:200,json:state});if(!["GET","HEAD"].includes(r.method())){posts++;return route.abort();}return u.pathname.startsWith("/api/")?route.abort():route.continue();});
  const p=await ctx.newPage();await p.goto(base+"/staff");
  const summary=p.locator("summary").filter({hasText:lang==="en"?"Create your private owner account":"Privates Eigentümerkonto erstellen"});
  await expect(summary).toBeVisible();await summary.click();await expect(p.getByRole("heading",{name:lang==="en"?"Create owner account":"Eigentümerkonto erstellen"})).toBeVisible();await expect(p.locator("fieldset input[type=checkbox]")).toBeVisible();
  assert.equal(posts,0);
  state={...state,setupAvailable:false};await p.reload();await expect(p.getByRole("button",{name:lang==="en"?"Sign in":"Anmelden"})).toBeVisible();await expect(summary).toHaveCount(0);
  state={...state,configured:true,legacyRoles:[],setupAvailable:true};await p.reload();await expect(p.getByRole("button",{name:lang==="en"?"Sign in":"Anmelden"})).toBeVisible();await expect(summary).toHaveCount(0);assert.equal(posts,0);
  console.log("PASS",engine.name(),lang,"legacy migration visible only when permitted; no real signup");await ctx.close();
 }}finally{await browser.close()}}
