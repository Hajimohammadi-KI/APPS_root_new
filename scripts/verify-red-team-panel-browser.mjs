import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { execFileSync } from "node:child_process";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(resolve(root, "Apps/English/English-Automaticity/package.json"));
const { chromium, webkit, expect } = require("@playwright/test");
const registry = JSON.parse(execFileSync("bun", ["-e", 'import {redTeamIssues} from "./shared/learning-core/src/red-team-registry.ts"; console.log(JSON.stringify(redTeamIssues))'], {cwd:root,encoding:"utf8"}));
assert.equal(registry.length,29);
const temp = await mkdtemp(resolve(tmpdir(), "qa-panel-browser-"));
// Vollständig synthetische Browser-Umgebung; kein echtes Konto, keine Blob-Daten.
try {
 for (const [lang,rel] of [["en","Apps/English/English-Automaticity/apps/web"],["de","Apps/Deutsch/Deutsch-Automaticity/apps/web"]]) {
  const web=resolve(root,rel);const panel=resolve(web,lang==="de"?"src/components/red-team-panel.tsx":"components/red-team-panel.tsx");
  const entry=resolve(temp,`${lang}-entry.ts`),bundle=resolve(temp,`${lang}-panel.js`);
  const path = p=>JSON.stringify(p.replaceAll("\\","/"));
  const appRequire=createRequire(resolve(web,"package.json"));
  await writeFile(entry,`import React from ${path(appRequire.resolve("react"))}; import {createRoot} from ${path(appRequire.resolve("react-dom/client"))}; import {RedTeamPanel} from ${path(panel)}; createRoot(document.getElementById("qa")).render(React.createElement(RedTeamPanel,{language:${JSON.stringify(lang)}}));`);
  execFileSync("bun",["build",entry,"--target=browser",`--outfile=${bundle}`],{cwd:root,stdio:"pipe"});
  const js=await readFile(bundle);
  for(const [name,type,options] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
   const browser=await type.launch(options);
   try{
    const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:900}});
    let states={},etag=null,rev=0,unavailable=false,posts=0;
    const snap=()=>({items:registry.map(i=>({...i,workflowStatus:states[i.id]??"open"})),etag});
    const page=await ctx.newPage();
    await ctx.route("**/*",async route=>{
     const u=new URL(route.request().url());if(u.origin!=="https://redteam-fixture.test")return route.abort();
     if(u.pathname==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><meta charset="utf-8"><div id="qa"></div><script src="/panel.js"></script>'});
     if(u.pathname==="/panel.js")return route.fulfill({contentType:"application/javascript",body:js});
     if(u.pathname!=="/api/red-team")return route.abort();
     if(unavailable)return route.fulfill({status:403,contentType:"application/json",body:'{"error":"staff_access_required"}'});
     if(route.request().method()==="POST"){
      posts++;const x=route.request().postDataJSON();if(x.etag!==etag)return route.fulfill({status:409,contentType:"application/json",body:'{"error":"conflict"}'});
      states[x.id]=x.status;etag=String(++rev);
     }
     return route.fulfill({contentType:"application/json",body:JSON.stringify(snap())});
    });
    await page.goto("https://redteam-fixture.test/");await expect(page.locator("article[data-qa-id]")).toHaveCount(registry.length);
    if(lang==="de"){await expect(page.getByRole("heading",{level:1})).toContainText("Privates Red Team");await page.getByLabel("Sprache der Übersicht").selectOption("en");}
    await expect(page.getByRole("heading",{level:1})).toContainText("Private Red Team");
    const a=page.locator('[data-qa-id="E01"]'),b=page.locator('[data-qa-id="N01"]');
    await page.getByLabel("Priority").selectOption("P0");await expect(page.locator("article[data-qa-id]")).toHaveCount(registry.filter(i=>i.priority==="P0").length);
    await page.getByLabel("Priority").selectOption("all");await page.getByLabel("Application").selectOption("en");await expect(page.locator("article[data-qa-id]")).toHaveCount(registry.filter(i=>i.app==="en"||i.app==="both").length);
    await page.getByLabel("Application").selectOption("all");
    await a.getByLabel("Workflow status").selectOption("in_progress");await b.getByLabel("Workflow status").selectOption("fix_pending_verification");
    await a.getByRole("button",{name:"Save status"}).click();await expect(a).toContainText("Saved status: In progress");
    await expect(b.getByLabel("Workflow status")).toHaveValue("fix_pending_verification");
    etag="external";await b.getByRole("button",{name:"Save status"}).click();await expect(page.getByRole("status")).toContainText("Another session changed");
    await page.getByRole("button",{name:"Refresh"}).click();await expect(b.getByLabel("Workflow status")).toHaveValue("fix_pending_verification");
    await b.getByRole("button",{name:"Save status"}).click();await expect(b).toContainText("Saved status: Fixed, verification pending");
    await expect(a).toContainText("Candidate fixed");assert.equal(posts,3);
    await page.getByLabel("Panel language").selectOption("fa");await expect(page.locator('[dir="rtl"][lang="fa"]')).toBeVisible();await expect(a.getByText("پیشنهاد رفع",{exact:true})).toBeVisible();
    await page.getByLabel("زبان پنل").selectOption("en");
    unavailable=true;await page.getByRole("button",{name:"Refresh"}).click();await expect(page.getByRole("status")).toContainText("unavailable");await expect(page.locator("article[data-qa-id]")).toHaveCount(0);
    await ctx.close();console.log("PASS",name,lang,"29 issues, filters, evidence, preserved drafts, CAS conflict, RTL, deny");
   }finally{await browser.close()}
  }
 }
}finally{
 const checked=await realpath(temp),parent=await realpath(tmpdir());assert.equal(dirname(checked).toLowerCase(),parent.toLowerCase());await rm(checked,{recursive:true,force:true});
}
