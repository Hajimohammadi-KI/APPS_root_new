// Nur synthetische, stumme Aufnahmen in frischen Browserprofilen. Kein echtes Mikrofon.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { chromium, webkit, expect } = createRequire(resolve(import.meta.dirname,"../Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);
assert.equal(bases.length,2);
for(const base of bases) assert.equal(new URL(base).hostname,"127.0.0.1");
const source = () => {
  const stats={requested:0,opened:0,closed:0,revoked:[],created:[],blobs:[],live:0};
  let pending=null;
  const mock={stats,mode:"normal",resolve:()=>pending?.()};
  window.__oralMock=mock;
  const stream=()=>{
    stats.live++;
    let stopped=false;
    const track={stop(){if(!stopped){stopped=true;stats.closed++;stats.live--}}};
    return {getTracks:()=>[track]};
  };
  Object.defineProperty(navigator,"mediaDevices",{configurable:true,value:{getUserMedia(){
    stats.requested++;
    if(mock.mode==="deny") return Promise.reject(new Error("denied"));
    if(mock.mode==="pending") return new Promise(resolve=>{pending=()=>{pending=null;resolve(stream())}});
    return Promise.resolve(stream());
  }}});
  // 100 ms PCM-Stille als gültige WAV-Datei; keine Stimme oder Aufnahme vom Gerät.
  const audioBlob=()=>{
    const bytes=new Uint8Array(44+1600), v=new DataView(bytes.buffer);
    bytes.set([82,73,70,70],0);v.setUint32(4,bytes.length-8,true);
    bytes.set([87,65,86,69,102,109,116,32],8);v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
    bytes.set([100,97,116,97],36);v.setUint32(40,1600,true);
    return new Blob([bytes],{type:"audio/wav"});
  };
  window.MediaRecorder=class {
    state="inactive";
    mimeType="audio/wav";
    ondataavailable=null;onstop=null;onerror=null;
    constructor(){stats.opened++}
    start(){this.state="recording"}
    stop(){this.state="inactive";queueMicrotask(()=>{this.ondataavailable?.({data:audioBlob()});this.onstop?.()})}
  };
  const create=URL.createObjectURL.bind(URL), revoke=URL.revokeObjectURL.bind(URL);
  URL.createObjectURL=blob=>{const url=create(blob);stats.created.push(url);void blob.arrayBuffer().then(buffer=>stats.blobs.push({size:buffer.byteLength,type:blob.type,header:String.fromCharCode(...new Uint8Array(buffer).slice(0,4))}));return url};
  URL.revokeObjectURL=url=>{stats.revoked.push(url);revoke(url)};
};
let cases=0;
for(const [engine,type,opts] of [["chromium",chromium,{channel:"msedge"}],["webkit",webkit,{}]]){
  const browser=await type.launch(opts);
  try{
    for(const [index,lang] of ["en","de"].entries()){
      const base=bases[index],ctx=await browser.newContext({viewport:{width:engine==="webkit"?390:1280,height:900},timezoneId:"Europe/Berlin",serviceWorkers:"block"});
      try{
        const writes=[];
        await ctx.route("**/*",route=>{
          const req=route.request(),u=new URL(req.url());
          if(!["GET","HEAD"].includes(req.method())) writes.push(req.method()+" "+u.pathname);
          return u.origin===base&&["GET","HEAD"].includes(req.method())&&!u.pathname.startsWith("/api/")?route.continue():route.abort();
        });
        await ctx.addInitScript(source);
        const page=await ctx.newPage();
        await page.clock.install({time:new Date("2026-12-29T10:00:00Z")});
        await page.goto(base+"/coach#oral-grammar");await page.waitForLoadState("networkidle");
        const panel=page.locator("[data-oral-grammar]"),voice=panel.locator("[data-oral-voice]"),field=id=>panel.locator(`[data-oral-${id}]`);
        const stats=()=>page.evaluate(()=>window.__oralMock.stats);
        const mode=async value=>page.evaluate(v=>window.__oralMock.mode=v,value);
        const state=async value=>expect(voice).toHaveAttribute("data-oral-voice-state",value);
        await expect(panel).toHaveAttribute("open","");
        await field("start").click();await state("idle");
        assert.equal((await stats()).requested,0);
        await field("record").click();await state("recording");
        assert.equal((await stats()).requested,1);
        await expect(field("model")).toHaveCount(0);
        await page.clock.fastForward(1000);await field("record-stop").click();
        await expect.poll(async()=>(await stats()).created.length).toBe(1);
        const url=(await stats()).created.at(-1);assert.ok(url.startsWith("blob:"));
        assert.equal((await stats()).live,0);
        await expect.poll(async()=>(await stats()).blobs.at(-1)).toEqual({size:1644,type:"audio/wav",header:"RIFF"});
        const mediaStatus=()=>page.evaluate(()=>{
          const el=document.querySelector("[data-oral-voice]"),a=el?.querySelector("audio");
          if(el?.getAttribute("data-oral-voice-state")==="error")return "error";
          return a&&a.readyState>0?"playable":"waiting";
        });
        await expect.poll(mediaStatus).toMatch(/^(playable|error)$/);
        const playable=(await mediaStatus())==="playable";
        if(engine==="chromium") assert.equal(playable,true);
        if(playable){
          await state("ready");assert.equal(await voice.locator("audio").evaluate(a=>a.paused),true);
        }else{
          // Windows-WebKit kann den synthetischen WAV-Codec nicht laden. Der Fehler
          // muss die Aufnahme freigeben, ohne die selbstständige Übung zu blockieren.
          await state("error");assert.ok((await stats()).revoked.includes(url));
          await expect(voice.locator("audio")).toHaveCount(0);
        }
        console.log("media result",lang,engine,playable?"native metadata loaded":"native codec error; safe fallback");
        await field("spoken").click();await expect(field("model")).toBeVisible();
        await expect(field("record")).toHaveCount(0);
        if(playable){await state("ready");await expect(voice.locator("audio")).toHaveAttribute("src",url)}
        else{await state("error");await expect(voice.locator("audio")).toHaveCount(0)}
        await panel.locator('[name="oral-accuracy"][value="used"]').check();
        await panel.locator('[name="oral-ease"][value="easy"]').check();
        await field("save").click();await expect(panel.locator('[data-oral-stage="repeat"]')).toBeVisible();await state("idle");
        assert.ok((await stats()).revoked.includes(url));
        const stored=await page.evaluate(l=>Object.keys(localStorage).filter(k=>k.startsWith("oral-grammar:v1:"+l+":")).map(k=>localStorage.getItem(k)),lang);
        assert.equal(stored.length,1);assert.ok(!stored[0].includes("blob:")&&!stored[0].includes("audio/wav"));
        // Beim Einklappen und beim Pausieren keine aktive Aufnahme zurücklassen.
        await field("record").click();await state("recording");
        await panel.locator(":scope > summary").click();
        await expect.poll(async()=>(await stats()).live).toBe(0);
        await panel.locator(":scope > summary").click();await state("idle");
        await mode("pending");await field("record").click();await state("requesting");
        const openedBefore=(await stats()).opened;
        await field("pause").click();await expect(voice).toHaveCount(0);
        await page.evaluate(()=>window.__oralMock.resolve());
        await expect.poll(async()=>(await stats()).live).toBe(0);
        assert.equal((await stats()).opened,openedBefore);
        await panel.locator(".oral-row button").click();await state("idle");
        await mode("deny");await field("record").click();await state("error");
        await expect(field("spoken")).toBeEnabled();await expect(field("unable")).toBeEnabled();
        await mode("normal");await field("record").click();await state("recording");
        const createdBefore=(await stats()).created.length;
        await page.clock.fastForward(61_000);
        await expect.poll(async()=>(await stats()).created.length).toBe(createdBefore+1);
        assert.equal((await stats()).live,0);
        const boundedUrl=(await stats()).created.at(-1);
        await expect.poll(mediaStatus).toMatch(/^(playable|error)$/);
        if((await mediaStatus())==="playable"){
          await field("record-discard").click();await state("idle");
        }else await state("error");
        assert.ok((await stats()).revoked.includes(boundedUrl));
        // Beim Hintergrundwechsel und pagehide wird Audio verworfen, ohne die Selbstauskunft zu ändern.
        await field("record").click();await state("recording");
        await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));});
        await state("idle");assert.equal((await stats()).live,0);
        await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));});
        await field("record").click();await state("recording");
        await page.evaluate(()=>window.dispatchEvent(new Event("pagehide")));await state("idle");assert.equal((await stats()).live,0);
        await field("unable").click();await expect(field("model")).toBeVisible();await expect(voice).toHaveCount(0);
        await field("save").click();await expect(panel.locator('[data-oral-stage="transfer"]')).toBeVisible();
        assert.ok((await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1)));
        await page.goto(base+"/support?lang=fa#help-skills");await page.waitForLoadState("networkidle");
        await expect(page.locator("[data-oral-help]")).toContainText("۶۰");
        assert.deepEqual(writes,[]);
        console.log("PASS",lang,engine,"explicit mic, valid local WAV blob and controls, self-report independent, task cleanup, late permission, denial, 60s cap, hidden/pagehide, no network writes");cases++;
      }finally{await ctx.close()}
      // Nicht unterstützte Mikrofon-API verhindert keine gewöhnliche Übung.
      const unsupported=await browser.newContext({serviceWorkers:"block"});
      try{
        await unsupported.route("**/*",r=>new URL(r.request().url()).origin===base&&["GET","HEAD"].includes(r.request().method())&&!new URL(r.request().url()).pathname.startsWith("/api/")?r.continue():r.abort());
        await unsupported.addInitScript(()=>Object.defineProperty(window,"MediaRecorder",{configurable:true,value:undefined}));
        const p=await unsupported.newPage();await p.goto(base+"/coach#oral-grammar");await p.waitForLoadState("networkidle");
        await p.locator("[data-oral-start]").click();await expect(p.locator("[data-oral-voice]")).toHaveAttribute("data-oral-voice-state","unsupported");
        await p.locator("[data-oral-spoken]").click();await expect(p.locator("[data-oral-model]")).toBeVisible();
        console.log("PASS",lang,engine,"unsupported browser can still practise");cases++;
      }finally{await unsupported.close()}
    }
  }finally{await browser.close()}
}
assert.equal(cases,8);console.log("PASS",cases+"/8");