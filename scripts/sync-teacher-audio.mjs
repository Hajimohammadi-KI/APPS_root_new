import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
// Der identische Lebenszyklus und die Sprachtexte werden in beiden Apps ausgeliefert.
for (const destination of [
  "Apps/English/English-Automaticity/apps/web/features/components",
  "Apps/Deutsch/Deutsch-Automaticity/apps/web/src/components",
]) {
  for (const name of ["teacher-audio-components.tsx", "teacher-audio-lifecycle.ts"]) {
    const source = await readFile(resolve(root, "shared/language-home", name));
    const target = resolve(root, destination, name);
    if (process.argv.includes("--check")) {
      if (!source.equals(await readFile(target))) throw new Error(`Teacher audio mirror differs: ${target}`);
    } else await writeFile(target, source);
  }
}
console.log("Teacher audio source matches both apps.");
