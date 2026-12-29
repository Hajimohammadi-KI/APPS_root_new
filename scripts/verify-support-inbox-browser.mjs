import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {spawn} from "node:child_process";
import readline from "node:readline";
// Browser-Funktionstest mit synthetischen Dateien und isoliertem Speicher.
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);
assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
const child=spawn("bun",["scripts/support-inbox-test-harness.ts"],{stdio:["ignore","pipe","pipe"]});
const rl=readline.createInterface({input:child.stdout});
const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("harness timeout")),10000);rl.on("line",line=>{if(line.startsWith("HARNESS ")){clearTimeout(timer);resolve(line.slice(8))}});child.on("exit",()=>reject(Error("harness exit")))});
const harness="http://127.0.0.1:"+port;
const bridge=async(lang,request)=>{
 const url=new URL(request.url());const dest=new URL(url.pathname+url.search,harness);dest.searchParams.set("lang",lang);
 return await fetch(dest,{method:request.method(),headers:{"content-type":"application/json",origin:harness},...(request.method()==="POST"?{body:request.postData()}: {})})
};
async function api(lang,path,data){const url=new URL(path,harness);url.searchParams.set("lang",lang);const r=await fetch(url,{method:data?"POST":"GET",headers:{"content-type":"application/json",origin:harness},...(data?{body:JSON.stringify(data)}:{})});assert.ok(r.ok,await r.clone().text());return r.json();}
let passed=0;
try{for(const engine of [chromium,webkit]){const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{for(const [i,lang] of ["en","de"].entries()){
  const base=bases[i],ctx=await browser.newContext({serviceWorkers:"block",acceptDownloads:true,viewport:{width:390,height:900}});
  const captures=[];await ctx.route("**/*",async route=>{const r=route.request(),u=new URL(r.url());if(u.origin!==base)return route.abort();if(u.pathname==="/api/support-inbox"){if(r.method()==="POST")captures.push(r.postDataJSON());const reply=await bridge(lang,r);const body=await reply.text();if(r.method()==="POST"&&r.postDataJSON().action==="create"&&!reply.ok)console.log("CREATE_FAILED",engine.name(),lang,reply.status,JSON.parse(body).error);return route.fulfill({status:reply.status,contentType:"application/json",body});}if(!["GET","HEAD"].includes(r.method())||u.pathname.startsWith("/api/"))return route.abort();return route.continue();});
  try{const p=await ctx.newPage();await p.goto(base+"/support?lang=fa#local-report");const section=p.locator("[data-support-inbox]"),consent=p.locator("[data-support-consent]"),send=p.locator("[data-support-send]");
   await expect(consent).toBeVisible();await expect(send).toBeDisabled();
   await p.locator("#contact-message").fill("Synthetic support question only");
   await p.locator("#contact-category").selectOption("question");await consent.check();await p.locator("#contact-message").fill("Synthetic revised question");await expect(consent).not.toBeChecked();await consent.check();await send.click();
   await expect.poll(()=>captures.length).toBe(1);const first=captures[0];assert.equal(first.message,"Synthetic revised question");assert.equal(first.category,"question");assert.equal(first.attachment,undefined);await expect(section.getByRole("status")).toContainText(lang==="en"?"Sent privately. Your report number is "+first.id:"Privat gesendet. Deine Vorgangsnummer: "+first.id);
   const detail=await api(lang,"/api/support-inbox/review",{action:"detail",id:first.id});assert.equal(detail.message,first.message);assert.equal(detail.tokenHash,undefined);
   await api(lang,"/api/support-inbox/review",{action:"update",id:first.id,status:"resolved",reply:"Synthetic answer from owner",etag:detail.etag});
   await section.locator("summary").click();await section.getByRole("button",{name:lang==="en"?"Check reply":"Antwort prüfen"}).first().click();await expect(section).toContainText("Synthetic answer from owner");
   await section.getByRole("button",{name:lang==="en"?"Withdraw report":"Bericht zurückziehen"}).first().click();await section.getByRole("button",{name:lang==="en"?"Confirm withdrawal":"Rückzug bestätigen"}).click();await expect(section).toContainText("withdrawn");
   const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=160;c.height=100;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,160,100);x.fillStyle="#222";x.fillText("Synthetic only",8,20);return c.toDataURL("image/png").split(",")[1];});
   await p.locator("#contact-message").fill("");await p.locator("#contact-screenshot").setInputFiles({name:"synthetic-screen.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});await expect(p.locator("img[alt*='Screenshot']")).toBeVisible();
   await expect(consent).not.toBeChecked();await consent.check();await send.click();await expect.poll(()=>captures.length).toBe(4);const second=captures[3];assert.ok(second.attachment?.base64);assert.equal(second.message,"");await expect(section.getByRole("status")).toContainText(lang==="en"?"Sent privately. Your report number is "+second.id:"Privat gesendet. Deine Vorgangsnummer: "+second.id);
   const image=await api(lang,"/api/support-inbox/review",{action:"detail",id:second.id});assert.equal(image.attachment.mime,"image/png");assert.ok(image.attachment.base64.length>0);
   const list=await api(lang,"/api/support-inbox/review");assert.equal(list.items.length,1);assert.equal(list.items[0].attachment,undefined);
   const downloadPromise=p.waitForEvent("download");await p.locator("#download-feedback").click();const dl=await downloadPromise;assert.match(dl.suggestedFilename(),/\.zip$/u);await dl.delete();
   await p.getByRole("button",{name:lang==="en"?"Remove screenshot":"Screenshot entfernen"}).click();await expect(consent).not.toBeChecked();await expect(send).toBeDisabled();
   await api(lang,"/api/support-inbox/review",{action:"delete",id:second.id,etag:image.etag});
   console.log("PASS",engine.name(),lang,"consent, text, photo-only, reply, withdrawal, ZIP, no direct write");passed++;
  }finally{await ctx.close();}
 }}finally{await browser.close()}}}finally{rl.close();child.kill();}
assert.equal(passed,4);
