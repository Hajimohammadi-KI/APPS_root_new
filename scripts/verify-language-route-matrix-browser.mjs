import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const {chromium,webkit,expect}=createRequire(resolve("Apps/English/English-Automaticity/package.json"))("@playwright/test");
const bases=process.argv.slice(2);assert.equal(bases.length,2);assert.ok(bases.every(b=>new URL(b).hostname==="127.0.0.1"));
const routes=[
 ["/","/grammar","/daily","/practice","/coach","/progress","/settings","/support","/library","/studio","/resources","/staff"],
 ["/","/grammatik","/heute","/practice","/coach","/fortschritt","/einstellungen","/support","/ressourcen","/studio","/fertigkeiten","/staff"]
];
// 96 echte Navigationspfade, ausschließlich lokale Lesezugriffe.
const issues=[];
for(const engine of [chromium,webkit]){
 const browser=await engine.launch(engine===chromium?{channel:"msedge"}:{});
 try{
  for(const [i,lang] of ["en","de"].entries())for(const width of [320,1280]){
   const ctx=await browser.newContext({serviceWorkers:"block",viewport:{width,height:900}});
   await ctx.route("**/*",route=>new URL(route.request().url()).origin===bases[i]&&["GET","HEAD"].includes(route.request().method())&&!new URL(route.request().url()).pathname.startsWith("/api/")?route.continue():route.abort());
   try{
    let passed=0;
    for(let offset=0;offset<routes[i].length;offset+=3)await Promise.all(routes[i].slice(offset,offset+3).map(async path=>{
     const p=await ctx.newPage();const errors=[];p.on("pageerror",e=>errors.push(String(e.message).slice(0,200)));
     try{
      const response=await p.goto(bases[i]+path,{waitUntil:"domcontentloaded",timeout:20000});
      if(!response||response.status()!==200)throw Error("HTTP "+response?.status());
      await p.locator("body").waitFor({state:"visible",timeout:15000});
      await p.waitForTimeout(150);
      // Ein Fehler in der App fordert einen eigenen reproduzierbaren Fall.
      if(errors.length)throw Error(errors.join("; "));
      const dims=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,title:document.title}));
      if(dims.scroll>dims.w+2)throw Error("horizontal overflow "+dims.scroll+" / "+dims.w);
      if(!dims.title.trim())throw Error("missing page title");
      passed++;
     }catch(e){issues.push({engine:engine.name(),lang,width,path,error:String(e.message).slice(0,300)});}
     finally{await p.close();}
    }));
    console.log(engine.name(),lang,width,passed+"/"+routes[i].length);
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
}
if(issues.length){console.log(JSON.stringify(issues));process.exitCode=1;}else console.log("PASS 96 route journeys");
