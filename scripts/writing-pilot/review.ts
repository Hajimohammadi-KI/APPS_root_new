import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// R35 uses original, author-created diagnostics only. It cannot issue a
// curriculum approval, write a grade or import labels into a research corpus.
type Language = "en" | "de";
type Level = "B2" | "C1" | "C2";
type Entry = { id: string; text: string };
type Panel = { id: string; language: Language; level: Level; items: Entry[] };
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Explicitly project two safe fields. Sorting by an opaque id breaks up
// ordered clean/error groups without including a source id or a suggestion.
export function blindSet(
  rows: unknown[],
  language: Language,
  level: Level,
): Panel {
  const items: Entry[] = [],
    seen = new Set<string>();
  for (const row of rows) {
    if (!isObject(row) || row.language !== language || row.level !== level)
      continue;
    if (
      typeof row.text !== "string" ||
      !row.text.trim() ||
      row.text.length > 2400
    )
      throw Error("Missing source text");
    const id = hash(
      JSON.stringify([language, level, row.text.normalize("NFC").trim()]),
    ).slice(0, 20);
    if (seen.has(id)) throw Error("Duplicate source text");
    seen.add(id);
    items.push({ id, text: row.text });
  }
  if (!items.length) throw Error("No authored cases for this level");
  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return {
    id: hash(JSON.stringify([language, level, items])),
    language,
    level,
    items,
  };
}

// This fixed script never interpolates original writing or reviewer text into
// JavaScript. No network, persistent storage, identifiable input or telemetry.
const client = String.raw`"use strict";
const form=document.querySelector("form"), notice=document.querySelector("[role=status]");
const articles=Array.from(form.querySelectorAll("article"));
// Apply one rule to the counter and the download. Compare equivalent
// Unicode spellings without rewriting any text entered by the reviewer.
function revisionIssue(article,choice,revision){
  if(choice!=="change")return revision?"remove":null;
  const source=article.querySelector("[data-source]").textContent.trim();
  return !revision||revision.normalize("NFC")===source.normalize("NFC")?"repair":null;
}
function update(event){
  // Changing the judgment can also resolve a correction error. Remove
  // stale custom validity without clearing a teacher's typed explanation.
  for(const field of event.target.closest("article")?.querySelectorAll("textarea")??[])field.setCustomValidity("");
  // A copied source or a leftover correction cannot complete the case.
  const n=articles.filter(a=>{
    const choice=a.querySelector("select").value;
    return choice&&a.querySelector("[data-reason]").value.trim()&&
      !revisionIssue(a,choice,a.querySelector("[data-revision]").value.trim());
  }).length;
  document.querySelector("progress").value=n;
  document.querySelector("output").textContent=n+" / "+articles.length;
  notice.textContent="";
}
form.addEventListener("input",update);
function stop(input,key){
  notice.textContent=form.dataset[key];
  input.setCustomValidity(form.dataset[key]);
  input.reportValidity();
  // The next input anywhere in this case revalidates the pair of fields.
}
form.addEventListener("submit",event=>{
 event.preventDefault();
 const rows=[];
 for(const a of articles){
   const choice=a.querySelector("select").value;
   const fix=a.querySelector("[data-revision]"),note=a.querySelector("[data-reason]");
   const revision=fix.value.trim(),reason=note.value.trim();
   // Focus the same problem that prevented this row from being counted.
   const problem=revisionIssue(a,choice,revision);
   if(problem)return stop(fix,problem);
   if(!reason)return stop(note,"explain");
   rows.push({id:a.dataset.id,choice,revision,reason});
 }
 if(!form.reportValidity())return;
 const record={version:"writing-blind-1",packet:form.dataset.packet,role:form.dataset.role,independent:form.elements.independent.checked,rows};
 const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:"application/json"}));
 const link=document.createElement("a");link.href=url;link.download=form.dataset.file;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
 notice.textContent=form.dataset.done;
});`;

// Localize the review task itself. A volunteer should not need to know the
// learner's support language to detect a change of meaning or a style edit.
const copy = {
  en: {
    title: "Independent writing review",
    role: "Reviewer",
    instruction:
      "Read each sentence on its own. Correct only a necessary error. Keep facts, names, time, uncertainty and negation. If more context is needed, say so. A style preference alone is not an error.",
    privacy:
      "These examples were written for testing. Use no personal details. Nothing is sent or saved automatically. Keep this page open until you download your decisions.",
    choose: "Your judgment",
    empty: "Choose",
    keep: "Accept as written",
    change: "Needs correction",
    unclear: "Need more context",
    revision: "Minimal corrected sentence, only for a necessary error",
    reason: "Why? Mention any acceptable alternative.",
    sign: "I made these judgments independently without seeing a key, a model answer or the other review.",
    // Help reviewers resolve an unchanged sentence without inventing an edit.
    repair:
      "Enter a minimal correction that differs from the original, or change your judgment.",
    remove: "Remove the correction or choose “Needs correction”.",
    explain: "Give a reason for this judgment.",
    save: "Download decisions",
    done: "Check your downloads. Nothing was sent.",
    count: "Completed sentences",
  },
  de: {
    title: "Unabhängige Textprüfung",
    role: "Prüfperson",
    instruction:
      "Lies jeden Satz für sich. Korrigiere nur eindeutige Fehler. Erhalte Fakten, Namen, Zeitbezug, Unsicherheit und Verneinung. Markiere fehlenden Kontext. Eine stilistische Vorliebe allein ist kein Fehler.",
    privacy:
      "Die Beispiele wurden für diesen Test geschrieben. Bitte keine persönlichen Angaben eintragen. Das Formular sendet und speichert nichts automatisch. Lass es bis zum Download geöffnet.",
    choose: "Deine Einschätzung",
    empty: "Bitte wählen",
    keep: "So akzeptabel",
    change: "Korrektur nötig",
    unclear: "Mehr Kontext nötig",
    revision: "Minimal korrigierter Satz, nur bei einem Fehler",
    reason: "Begründung und mögliche Alternativen",
    sign: "Ich habe unabhängig geurteilt, ohne Lösungsschlüssel, Modellvorschläge oder die andere Beurteilung zu sehen.",
    // Make it clear that a different assessment is also a valid choice.
    repair:
      "Ändere nur das Nötige am Originalsatz oder wähle eine andere Einschätzung.",
    remove: "Lösche den Vorschlag oder wähle „Korrektur nötig“.",
    explain: "Begründe deine Einschätzung.",
    save: "Urteile herunterladen",
    done: "Prüfe deine Downloads. Es wurde nichts gesendet.",
    count: "Bearbeitete Sätze",
  },
};
export function writingForm(set: Panel, role: "A" | "B") {
  const { language, level, items } = set,
    t = copy[language],
    suffix = language + "-" + level + "-" + role;
  const digest = createHash("sha256").update(client).digest("base64");
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title} · ${suffix}</title>
  <style>
  *{box-sizing:border-box}body{margin:0;color:#153746;background:#f8f7f1;font:1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
  main{max-width:45rem;padding:clamp(.65rem,3vw,2rem);margin:auto}h1{line-height:1.2;font-size:clamp(1.5rem,5vw,2rem)}
  article,header{background:#fff;border:1px solid #bfd4cf;border-radius:1rem;padding:clamp(.85rem,3vw,1.4rem);margin-bottom:1rem}
  header{border-top:5px solid #006357}section{position:sticky;top:0;display:flex;align-items:center;gap:1rem;background:#f8f7f1;padding:.8rem 0}
  strong,h2{color:#005d50}h2{font-size:.92rem;margin:0}progress{flex:1;min-width:0;accent-color:#006357}output{white-space:nowrap;font-variant-numeric:tabular-nums}
  [data-source]{font-size:1.16rem;font-weight:600;white-space:pre-wrap}
  textarea,select,button{display:block;width:100%;border:1px solid #587b76;font:inherit;color:inherit;background:white;padding:.55rem;border-radius:.55rem;min-height:2.9rem;scroll-margin-block:5rem}
  label{display:block;margin-top:.85rem;font-weight:500}textarea{resize:vertical;font-weight:400}input{width:1.3rem;height:1.3rem;vertical-align:middle;accent-color:#006357}
  button{font-weight:bold;background:#006357;color:#fff;cursor:pointer;margin-top:1rem}*:focus-visible{outline:3px solid #97440f;outline-offset:3px}
  </style></head><body><main>
  <header><strong>${level} · ${t.role} ${role}</strong><h1>${t.title}</h1><p>${t.instruction}</p><p>${t.privacy}</p></header>
  <section><progress max="${items.length}" value="0" aria-label="${t.count}"></progress><output>0 / ${items.length}</output></section>
  <form autocomplete="off" data-packet="${set.id}" data-file="review-${suffix}.json" data-role="${role}" data-done="${t.done}" data-repair="${t.repair}" data-remove="${t.remove}" data-explain="${t.explain}">
  ${items
    .map(
      (
        { id, text },
        i,
      ) => `<article data-id="${id}" aria-labelledby="n${i}"><h2 id="n${i}">${level} · ${i + 1} / ${items.length}</h2><p data-source>${escape(text)}</p>
  <label>${t.choose}<select required><option value="">${t.empty}</option><option value="keep">${t.keep}</option><option value="change">${t.change}</option><option value="unclear">${t.unclear}</option></select></label>
  <label>${t.revision}<textarea maxlength="2400" rows="2" data-revision dir="auto" spellcheck="false"></textarea></label>
  <label>${t.reason}<textarea maxlength="700" rows="2" data-reason dir="auto" required spellcheck="false"></textarea></label></article>`,
    )
    .join("")}
  <label><input required name="independent" type="checkbox"> ${t.sign}</label>
  <button type="submit">${t.save}</button><p role="status"></p></form></main><script>${client}</script></body></html>`;
}

// Re-check every field offline. Two different role labels are necessary
// for comparison, but cannot prove who completed a form or its independence.
function verify(set: Panel, raw: unknown, role: "A" | "B") {
  if (
    !isObject(raw) ||
    Object.keys(raw).sort().join() !== "independent,packet,role,rows,version" ||
    raw.packet !== set.id ||
    raw.role !== role ||
    raw.version !== "writing-blind-1" ||
    raw.independent !== true ||
    !Array.isArray(raw.rows) ||
    raw.rows.length !== set.items.length
  )
    throw Error(
      "Expected an independent review for the selected packet and role",
    );
  // Returned files, including those from previous forms, must not count
  // a keyboard's alternate encoding of the same sentence as a correction.
  const source = new Map(
    set.items.map((item) => [item.id, item.text.trim().normalize("NFC")]),
  );
  const rows = new Map<string, { choice: string; revision: string }>();
  for (const row of raw.rows) {
    if (
      !isObject(row) ||
      Object.keys(row).sort().join() !== "choice,id,reason,revision" ||
      typeof row.id !== "string" ||
      !source.has(row.id) ||
      rows.has(row.id) ||
      typeof row.choice !== "string" ||
      !["keep", "change", "unclear"].includes(row.choice) ||
      typeof row.reason !== "string" ||
      !row.reason.trim() ||
      row.reason.length > 700 ||
      typeof row.revision !== "string" ||
      row.revision.length > 2400 ||
      (row.choice === "change"
        ? !row.revision.trim() ||
          row.revision.trim().normalize("NFC") === source.get(row.id)!
        : !!row.revision.trim())
    )
      throw Error("Missing, duplicate or invalid judgment");
    rows.set(row.id, {
      choice: row.choice,
      revision: row.revision.trim().normalize("NFC"),
    });
  }
  return rows;
}

export function compareReviews(set: Panel, first: unknown, second: unknown) {
  const a = verify(set, first, "A"),
    b = verify(set, second, "B");
  const result = {
    language: set.language,
    level: set.level,
    items: set.items.length,
    bothKeep: 0,
    sameRepair: 0,
    differentRepair: 0,
    unclear: 0,
    disagreement: 0,
    needsDiscussion: 0,
    questions: [] as number[],
    identityVerified: false,
    automaticApproval: false,
  };
  for (const [index, item] of set.items.entries()) {
    const x = a.get(item.id)!,
      y = b.get(item.id)!;
    if (x.choice === "unclear" || y.choice === "unclear") result.unclear++;
    else if (x.choice !== y.choice) result.disagreement++;
    else if (x.choice === "keep") {
      result.bothKeep++;
      continue;
    } else if (x.revision === y.revision) {
      result.sameRepair++;
      continue;
    } else result.differentRepair++;
    result.questions.push(index + 1);
  }
  result.needsDiscussion = result.questions.length;
  return result;
}

// Only the pinned author-created evidence is eligible for this export.
// Never read the learner store, the teacher queue or any sealed evaluation.
const inputs = [
  [
    "supervised-20261226-2/frozen-challenge.json",
    "8a33558f93f1f3221676be95d51f0028178c318df66da78e70116cf5520ecf37",
  ],
  [
    "supervised-20261226-3/offline-transfer.json",
    "8a6a28201784276fa774bed5d40d46a300e2c744c8eb48b5543a8c2bc0662320",
  ],
] as const;
async function authored() {
  const rows: unknown[] = [];
  for (const [file, digest] of inputs) {
    const body = await readFile(
      resolve(import.meta.dir, "../../artifacts/model-evaluation", file),
      "utf8",
    );
    if (hash(body) !== digest) throw Error("Authoring fixture changed");
    const sample = JSON.parse(body).samples;
    if (!Array.isArray(sample)) throw Error("Missing sample");
    rows.push(...sample);
  }
  if (rows.length !== 168) throw Error("Incomplete local diagnostic");
  return rows;
}
async function response(path: string) {
  const source = Bun.file(path);
  if (!source.size || source.size > 512 * 1024)
    throw Error("Unexpected report size");
  try {
    return await source.json();
  } catch {
    throw Error("Unreadable review");
  }
}

if (import.meta.main) {
  const [command, language, level, a, b] = Bun.argv.slice(2);
  if (
    command === "generate" &&
    language &&
    !level &&
    /^[a-z0-9][a-z0-9.-]{1,39}$/u.test(language)
  ) {
    const rows = await authored(),
      dir = resolve(
        import.meta.dir,
        "../../artifacts/language-reviews",
        "blind-" + language,
      );
    const forms = [];
    for (const course of ["en", "de"] as const)
      for (const stage of ["B2", "C1", "C2"] as const) {
        const panel = blindSet(rows, course, stage);
        if (panel.items.length !== 28) throw Error("Incomplete level");
        for (const role of ["A", "B"] as const)
          forms.push([
            course + "-" + stage + "-" + role + ".html",
            writingForm(panel, role),
          ] as const);
      }
    await mkdir(dir);
    for (const [name, html] of forms)
      await writeFile(join(dir, name), html, { flag: "wx" });
    console.log(
      forms.length,
      "independent offline forms created. No review or approval recorded.",
    );
  } else if (
    command === "compare" &&
    (language === "de" || language === "en") &&
    (level === "B2" || level === "C1" || level === "C2") &&
    a &&
    b &&
    Bun.argv.length === 7
  ) {
    console.log(
      JSON.stringify(
        compareReviews(
          blindSet(await authored(), language, level),
          await response(a),
          await response(b),
        ),
        null,
        2,
      ),
    );
  } else
    throw Error(
      "Use generate <new-tag> or compare <en|de> <B2|C1|C2> <A.json> <B.json>",
    );
}
