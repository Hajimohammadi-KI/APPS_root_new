import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assets = [
  "mobile-drawer.js",
  "mobile-drawer.css",
  "writing.js",
  "writing.css",
  "grammar-layout.js",
  "grammar-drafts.js",
  "grammar-tutor.js",
  "learning-path.js",
  "navigation-config.js",
  "page-chrome.js",
  "page-chrome.css",
  "calm-theme.css",
  "explanation-language.css",
  "worksheet.css",
  "learner.css",
];

// Im Pruefmodus wird kein Verzeichnis und keine Datei geschrieben.
export async function synchronizeLanguageWeb({root=repositoryRoot,check=false}={}) {
  const sync = async (target, bytes) => {
    if (check) {
      let actual;
      try { actual=await readFile(target); } catch(error) {
        if(error.code!=="ENOENT")throw error;
      }
      if(!actual?.equals(bytes)) throw new Error(`Stale or missing language web asset: ${target}`);
      return;
    }
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,bytes);
  };
  const source = asset=>resolve(root,"shared/language-web",asset);
  const navigation=JSON.parse(await readFile(resolve(root,"shared/navigation-config.json"),"utf8"));
  await sync(source("navigation-config.js"),Buffer.from(
    `/* Generated from shared/navigation-config.json by scripts/sync-language-web.mjs. Do not edit. */\nwindow.languageNavigation = ${JSON.stringify(navigation, null, 2)};\n`,"utf8"));
  for(const app of ["Apps/English/English-Automaticity","Apps/Deutsch/Deutsch-Automaticity"]){
    const destination=resolve(root,app,"apps/web/public/device-access");
    for(const asset of assets)await sync(resolve(destination,asset),await readFile(source(asset)));
  }
  for(const styles of ["Apps/English/English-Automaticity/apps/web/app/styles","Apps/Deutsch/Deutsch-Automaticity/apps/web/src/app/styles"]){
    await sync(resolve(root,styles,"learner.css"),await readFile(source("learner.css")));
    await sync(resolve(root,styles,"103-worksheet.css"),await readFile(source("worksheet.css")));
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  if(args.some(arg=>arg!=="--check"))throw Error("Use --check or no argument.");
  const check=args.includes("--check");
  await synchronizeLanguageWeb({check});
  console.log(check?"Language web assets match the canonical source.":"Language web assets synchronized to both apps.");
}
