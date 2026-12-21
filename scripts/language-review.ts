import { observationForm, summarizeObservations } from "./learner-observation";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  auditPacket,
  auditPronunciationCohort,
} from "../shared/learning-core/src/review-audit";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { makeDiscourseSheet } from "../shared/learning-core/src/review-sheet";
import { compareTeacherReviews } from "../shared/learning-core/src/review-results";

// Parallel cases for an independent teaching review. They are not learner evidence.
const cases = {
  en: [
    "The evening course was shorter. However, more people finished it.",
    "I think the library should open on Sundays because many parents work on Saturdays.",
    "Our pilot included two towns. Furthermore, it covered a rural area. Furthermore, we interviewed commuters.",
    "The buses ran more often. For example, we had three evening departures instead of one.",
    "Dr. Lee revised the timetable. Therefore, costs may fall.",
    "The first group took the train. The second group went by bus.",
    "Fares fell during a mild winter. Consequently, cheaper tickets alone explain the rise in train use.",
    "I believe this approach always works because the two volunteers improved.",
    "The sample was small. Nevertheless, the findings support our proposal to some extent.",
    "Attendance did not always rise. In contrast, waiting times fell in both trials.",
    "Although the data cover a full year, the pattern could be local. For instance, both towns have a university.",
    "In May we added a bus. However hard we tried, we could not shorten the route. Unless demand grows, the service may end.",
  ],
  de: [
    "Der Abendkurs war kürzer. Dennoch haben ihn mehr Menschen abgeschlossen.",
    "Ich denke, die Bibliothek sollte sonntags öffnen, weil viele Eltern samstags arbeiten.",
    "Unser Versuch umfasste zwei Städte. Darüber hinaus bezogen wir eine ländliche Region ein. Darüber hinaus befragten wir Pendler.",
    "Die Busse fuhren öfter. Zum Beispiel gab es abends drei Abfahrten statt einer.",
    "Dr. Lang änderte den Fahrplan. Deshalb könnten die Kosten sinken.",
    "Die erste Gruppe fuhr mit dem Zug. Die zweite Gruppe nahm den Bus.",
    "In einem milden Winter sanken die Fahrpreise. Folglich lässt sich der Anstieg der Bahnfahrten allein durch günstigere Fahrkarten erklären.",
    "Ich glaube, dieser Ansatz funktioniert immer, weil die beiden Freiwilligen Fortschritte gemacht haben.",
    "Die Stichprobe war klein. Dennoch stützen die Ergebnisse unseren Vorschlag bis zu einem gewissen Grad.",
    "Die Teilnehmerzahl stieg nicht immer. Im Gegensatz dazu sanken die Wartezeiten in beiden Versuchen.",
    "Obwohl die Daten ein ganzes Jahr abdecken, könnte das Muster lokal begrenzt sein. Beispielsweise haben beide Städte eine Universität.",
    "Im Mai kam ein Bus hinzu. Die Strecke ist immer noch lang. Falls die Nachfrage gering bleibt, könnte die Linie eingestellt werden.",
  ],
};
const [mode, first, second, third] = Bun.argv.slice(2);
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
async function readForm(file: string) {
  const input = Bun.file(file);
  if (!input.size || input.size > 19000000)
    throw Error("Expected an offline form under 19 MB.");
  return input.text();
}

async function calibration(file: string) {
  // Keep the manifest, pinned model and exported files in one local directory.
  // Each record references form/first/second by basename, with the original split,
  // speakerId, group, consent, modelSha256, score and independent adjudication.
  const base = dirname(file);
  const input = Bun.file(file);
  if (!input.size || input.size > 64000000)
    throw Error("Invalid manifest size");
  const config = await input.json();
  if (!Array.isArray(config?.records) || config.records.length > 100000)
    throw Error("Expected a list of records");
  async function localFile(name: unknown, extension: string) {
    if (
      typeof name !== "string" ||
      !/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]{0,199}$/u.test(name) ||
      !name.toLowerCase().endsWith(extension) ||
      /[. ]$/u.test(name)
    )
      throw Error("Use local filenames only");
    const path = join(base, name);
    if (!(await lstat(path)).isFile()) throw Error("Expected an ordinary file");
    return path;
  }
  const hash = createHash("sha256");
  for await (const part of createReadStream(await localFile(config.model, "")))
    hash.update(part);
  if (hash.digest("hex") !== config.modelSha256)
    throw Error("Model does not match the manifest");
  async function* pairs() {
    for (const entry of config.records) {
      const html = await readForm(await localFile(entry.form, ".html"));
      const first = await readFile(await localFile(entry.first, ".json"));
      const second = await readFile(await localFile(entry.second, ".json"));
      yield { ...entry, html, first, second };
    }
  }
  return auditPronunciationCohort(pairs(), config);
}
if (mode === "calibrate" && first && !second) {
  console.log(JSON.stringify(await calibration(first), null, 2));
} else if (
  mode === "audit" &&
  first &&
  second &&
  third &&
  Bun.argv.length === 6
) {
  const html = await readForm(first);
  const pair = {
    html,
    first: await readFile(second),
    second: await readFile(third),
  };
  const scope = {
    language: html.includes('data-language="de"') ? "de" : "en",
    kind: html.includes('data-kind="speech"') ? "speech" : "discourse",
  } as const;
  console.log(JSON.stringify(await auditPacket(pair, scope), null, 2));
} else if (mode === "generate" && first && !second) {
  await mkdir(first, { recursive: true });
  for (const lang of ["en", "de"] as const) {
    const html = await makeDiscourseSheet(
      lang,
      cases[lang].map((text, index) => ({
        text,
        level: index < 6 ? "C1" : "C2",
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
    "Use calibrate <local manifest.json>, audit <original.html> <first.json> <second.json>, generate <new directory>, compare <first.json> <second.json>, observe <output.html> or summarize <five JSON files>.",
  );
