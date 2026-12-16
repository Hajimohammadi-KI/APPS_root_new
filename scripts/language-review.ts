import { observationForm, summarizeObservations } from "./learner-observation";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { makeDiscourseSheet } from "../shared/learning-core/src/review-sheet";
import { compareTeacherReviews } from "../shared/learning-core/src/review-results";

// Parallel cases for an independent teaching review. They are not learner evidence.
const cases = {
  en: [
    "The evening course was shorter. However, more people finished it.",
    "I think the library should open on Sundays because many parents work on Saturdays.",
    "Our pilot included two towns. Furthermore, it covered a rural area. Furthermore, we interviewed commuters.",
    "Fares fell during a mild winter. Consequently, cheaper tickets alone explain the rise in train use.",
    "I believe this approach always works because the two volunteers improved.",
    "The sample was small. Nevertheless, the findings support our proposal to some extent.",
  ],
  de: [
    "Der Abendkurs war kürzer. Dennoch haben ihn mehr Menschen abgeschlossen.",
    "Ich denke, die Bibliothek sollte sonntags öffnen, weil viele Eltern samstags arbeiten.",
    "Unser Versuch umfasste zwei Städte. Darüber hinaus bezogen wir eine ländliche Region ein. Darüber hinaus befragten wir Pendler.",
    "In einem milden Winter sanken die Fahrpreise. Folglich lässt sich der Anstieg der Bahnfahrten allein durch günstigere Fahrkarten erklären.",
    "Ich glaube, dieser Ansatz funktioniert immer, weil die beiden Freiwilligen Fortschritte gemacht haben.",
    "Die Stichprobe war klein. Dennoch stützen die Ergebnisse unseren Vorschlag bis zu einem gewissen Grad.",
  ],
};
const [mode, first, second] = Bun.argv.slice(2);
async function readFile(file: string) {
  const input = Bun.file(file);
  if (!input.size || input.size > 512 * 1024)
    throw Error("Expected a JSON response up to 512 KiB.");
  try {
    return await input.json();
  } catch {
    throw Error("Invalid JSON response.");
  }
}
if (mode === "generate" && first && !second) {
  await mkdir(first, { recursive: true });
  for (const lang of ["en", "de"] as const) {
    const html = await makeDiscourseSheet(
      lang,
      cases[lang].map((text, index) => ({
        text,
        level: index < 3 ? "C1" : "C2",
      })),
    );
    if (!html) throw Error("Invalid example set.");
    const output = join(
      first,
      (lang === "en" ? "English" : "German") + "-C1-C2.html",
    );
    await writeFile(output, html, { encoding: "utf8", flag: "wx" });
    console.log(output);
  }
} else if (mode === "observe" && first && !second) {
  await writeFile(first, observationForm(), { encoding: "utf8", flag: "wx" });
} else if (mode === "summarize") {
  console.log(
    summarizeObservations(await Promise.all(Bun.argv.slice(3).map(readFile))),
  );
} else if (mode === "compare" && first && second) {
  const summary = compareTeacherReviews(
    await readFile(first),
    await readFile(second),
  );
  console.log(JSON.stringify(summary, null, 2));
} else
  throw Error(
    "Use generate <new directory>, compare <first.json> <second.json>, observe <output.html> or summarize <five JSON files>.",
  );
