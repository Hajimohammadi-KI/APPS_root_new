import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile, unlink, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname, basename, join } from "node:path";
// R93: Produktionsdateien werden nur gelesen. Simulierte fehlende/veraltete
// Dateien leben in einem separaten Temporärverzeichnis, nicht im Checkout.
const root=resolve(import.meta.dirname,".."),canonical="shared/learning-core/sync-workspaces.mjs";
const actual=spawnSync(process.execPath,[canonical,"--check"],{cwd:root,encoding:"utf8"});assert.equal(actual.status,0,actual.stderr);console.log(actual.stdout.trim());
const temp=await mkdtemp(join(tmpdir(),"learning-core-sync-fixture-")),source=join(temp,"shared/learning-core");
const write=async(path,value)=>{await mkdir(dirname(path),{recursive:true});await writeFile(path,value);};
const run=(...args)=>spawnSync(process.execPath,[join(source,"sync-workspaces.mjs"),...args],{cwd:temp,encoding:"utf8"});
const check=()=>run("--check");
const apps=["Apps/English/English-Automaticity","Apps/Deutsch/Deutsch-Automaticity"];
try{
 await write(join(source,"sync-workspaces.mjs"),await readFile(join(root,canonical)));
 await write(join(source,"src/example.ts"),"export const example = true;\n");
 await write(join(source,"browser/example.js"),"globalThis.example = true;\n");
 assert.equal(run().status,0);assert.equal(check().status,0);
 // Neu hinzugekommene kanonische Datei muss automatisch in beiden Apps auftauchen.
 await write(join(source,"src/new-example.ts"),"export const second = true;\n");
 let r=check();assert.equal(r.status,1);assert.match(r.stderr,/Missing:.*new-example\.ts/);assert.equal(run().status,0);assert.equal(check().status,0);
 // Fehlende und geänderte Kopien werden erkannt, unabhängig vom Dateityp.
 for(const target of [join(temp,apps[0],"packages/learning-core/src/example.ts"),join(temp,apps[1],"apps/web/public/learning-core/example.js")]){
  const original=await readFile(target);await write(target,Buffer.concat([original,Buffer.from("// stale fixture\n")]));
  r=check();assert.equal(r.status,1);assert.match(r.stderr,/Stale:/);
  await unlink(target);r=check();assert.equal(r.status,1);assert.match(r.stderr,/Missing:/);
  assert.equal(run().status,0);assert.equal(check().status,0);assert.deepEqual(await readFile(target),original);
 }
 // Zusätzliche Datei in einer App darf nicht stillschweigend behalten werden.
 const extra=join(temp,apps[0],"packages/learning-core/src/extra.ts");await write(extra,"export const extra=true;");
 r=check();assert.equal(r.status,1);assert.match(r.stderr,/Not in the canonical source/);await unlink(extra);assert.equal(check().status,0);
 console.log("PASS: new canonical file, stale source mirror, missing source mirror, stale public bundle, missing public bundle, extra app file; no actual workspace files modified.");
}finally{
 const target=await realpath(temp),parent=await realpath(tmpdir());
 assert.equal(dirname(target),parent);assert.ok(basename(target).startsWith("learning-core-sync-fixture-"));
 await rm(target,{recursive:true,force:true});
}
