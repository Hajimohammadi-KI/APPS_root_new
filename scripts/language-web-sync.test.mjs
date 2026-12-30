import {expect,test} from "bun:test";
import {mkdtemp,mkdir,readFile,writeFile,rm,unlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {resolve,dirname} from "node:path";
import {synchronizeLanguageWeb} from "./sync-language-web.mjs";
const files=["mobile-drawer.js","mobile-drawer.css","writing.js","writing.css","grammar-layout.js","grammar-drafts.js","grammar-tutor.js","learning-path.js","page-chrome.js","page-chrome.css","calm-theme.css","explanation-language.css","worksheet.css","learner.css"];
// Ein falscher Spiegel muss fehlschlagen, ohne den Fehler zu ueberschreiben.
test("web sync check never repairs stale or missing assets",async()=>{
 const root=await mkdtemp(resolve(tmpdir(),"language-web-sync-fixture-"));
 try{
  const source=resolve(root,"shared/language-web");await mkdir(source,{recursive:true});
  await writeFile(resolve(root,"shared/navigation-config.json"),"{}");
  for(const f of files)await writeFile(resolve(source,f),f);
  await synchronizeLanguageWeb({root});await synchronizeLanguageWeb({root,check:true});
  const path=resolve(root,"Apps/English/English-Automaticity/apps/web/public/device-access/grammar-drafts.js");
  await writeFile(path,"stale");
  await expect(synchronizeLanguageWeb({root,check:true})).rejects.toThrow("grammar-drafts.js");
  expect(await readFile(path,"utf8")).toBe("stale");
  await unlink(path);await expect(synchronizeLanguageWeb({root,check:true})).rejects.toThrow("grammar-drafts.js");
  await expect(readFile(path)).rejects.toThrow();
  await synchronizeLanguageWeb({root});await synchronizeLanguageWeb({root,check:true});
  const nav=resolve(source,"navigation-config.js");await writeFile(nav,"stale");
  await expect(synchronizeLanguageWeb({root,check:true})).rejects.toThrow("navigation-config.js");
  expect(await readFile(nav,"utf8")).toBe("stale");
 }finally{if(dirname(root)===resolve(tmpdir()))await rm(root,{recursive:true,force:true});}
});
