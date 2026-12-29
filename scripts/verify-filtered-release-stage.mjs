import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const [stageArg,language,release,baseline]=process.argv.slice(2);
assert.ok(stageArg && ["en","de"].includes(language) && /^\d{4}\.\d{2}\.\d{2}\.\d+$/.test(release) && /^[a-f0-9]{7,40}$/.test(baseline),"Usage: stage en|de release baselineCommit");
const root=process.cwd(), stage=await fs.realpath(stageArg);
const folder=language==="en"?"English/English-Automaticity":"Deutsch/Deutsch-Automaticity";
const prefix="Apps/"+folder+"/";
const expectedProject=language==="en"?"english-grammar-automaticity-pwa":"deutschflow-grammar";
const config=JSON.parse(await fs.readFile(path.join(stage,".vercel/project.json"),"utf8"));
assert.equal(config.projectName,expectedProject);
assert.equal(config.settings.rootDirectory,prefix+"apps/web");
const equalHash=async(rel)=>{
 const actual=await fs.readFile(path.resolve(stage,rel));
 const expected=await fs.readFile(path.resolve(root,rel));
 const hash=b=>createHash("sha256").update(b).digest("hex");
 assert.equal(hash(actual),hash(expected),rel+" stage mismatch");
};
const version=JSON.parse(await fs.readFile(path.join(stage,prefix,"apps/web/public/web-release.json"),"utf8"));
assert.equal(version.release,release);
assert.equal(version.language,language);
const diff=execFileSync("git",["diff","--name-only",baseline,"HEAD"],{encoding:"utf8"}).trim().split(/\r?\n/u);
const files=new Set(diff.filter(f=>f.startsWith(prefix)&&/^(apps\/web\/|packages\/learning-core\/)/u.test(f.slice(prefix.length))&&!/\.test\./u.test(f)));
for(const f of ["docs/language-apps-roadmap.json",...["web-release.json","sw.js","release-manifest.json","improvements.html","roadmap.html"].map(f=>prefix+"apps/web/public/"+f)])files.add(f);
for(const rel of files)await equalHash(rel);
// Keine Rohdaten, Zugangsdaten, Testartefakte oder Build-Caches in den Upload.
async function scan(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);const rel=path.relative(stage,p).replaceAll("\\","/");assert.ok(!e.isSymbolicLink(),"symlink in stage: "+rel);assert.ok(!/(^|\/)(\.git|node_modules|\.next|research|artifacts|backups|\.env[^/]*)(\/|$)|\.(pem|pfx|p12|key|sqlite|log)$/iu.test(rel),"unexpected upload file: "+rel);if(e.isDirectory())await scan(p);else if(rel.startsWith(".vercel/"))assert.equal(rel,".vercel/project.json");}}
await scan(stage);
const result=execFileSync("bun",["scripts/language-apps-roadmap.mjs","--check","--app="+language],{cwd:stage,encoding:"utf8"});console.log(result.trim());console.log("PASS",language,release,files.size,"verified files in actual deployment root");
