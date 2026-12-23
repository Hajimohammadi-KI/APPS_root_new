// Lexical facts describe possible readings, not whole answers. A syncretic
// form may support several people; the subject edge narrows them in context.
export type Lang = "en" | "de";
export type Person = 0 | 1 | 2 | 3 | 4;
export interface Verb {
  lemma: string;
  forms: readonly string[];
}
function paradigm(lemma: string, ...forms: string[]): Verb {
  return { lemma, forms };
}
function regularDe(inf: string) {
  const stem = inf.slice(0, -2);
  const link = /[dt]$/u.test(stem) ? "e" : "";
  return paradigm(
    inf,
    stem + "e",
    stem + link + (/[sßzx]$/u.test(stem) ? "t" : "st"),
    stem + link + "t",
    inf,
    stem + link + "t",
  );
}
function regularEn(inf: string) {
  const third = /[^aeiou]y$/u.test(inf)
    ? inf.slice(0, -1) + "ies"
    : inf + (/(?:sh|ch|ss)$/u.test(inf) ? "es" : "s");
  return paradigm(inf, inf, inf, third, inf, inf);
}
export const verbs = {
  en: "explain test check review analyse analyze present compare describe detect identify evaluate discuss show send write read use train submit improve find solve call help understand study"
    .split(" ")
    .map(regularEn),
  de: [
    ..."erklären testen prüfen überprüfen analysieren präsentieren erkennen diskutieren zeigen schicken verwenden lösen finden verstehen trainieren untersuchen lernen schreiben beschreiben"
      .split(" ")
      .map(regularDe),
    paradigm(
      "verbessern",
      "verbessere",
      "verbesserst",
      "verbessert",
      "verbessern",
      "verbessert",
    ),
    paradigm(
      "vergleichen",
      "vergleiche",
      "vergleichst",
      "vergleicht",
      "vergleichen",
      "vergleicht",
    ),
    paradigm("lesen", "lese", "liest", "liest", "lesen", "lest"),
    paradigm(
      "besprechen",
      "bespreche",
      "besprichst",
      "bespricht",
      "besprechen",
      "besprecht",
    ),
    paradigm("helfen", "helfe", "hilfst", "hilft", "helfen", "helft"),
  ],
};
// A change of modality changes the proposition even if both verbs are
// grammatically possible. Keep tense and polarity distinct in the graph.
export const modals = {
  en: "can could may might must should will would cannot can't couldn't won't shouldn't"
    .split(" ")
    .map((v) => paradigm(v, v, v, v, v, v)),
  de: [
    paradigm("können", "kann", "kannst", "kann", "können", "könnt"),
    paradigm("müssen", "muss", "musst", "muss", "müssen", "müsst"),
    paradigm("dürfen", "darf", "darfst", "darf", "dürfen", "dürft"),
    paradigm("sollen", "soll", "sollst", "soll", "sollen", "sollt"),
    paradigm("wollen", "will", "willst", "will", "wollen", "wollt"),
    paradigm("möchte", "möchte", "möchtest", "möchte", "möchten", "möchtet"),
    paradigm("könnte", "könnte", "könntest", "könnte", "könnten", "könntet"),
  ],
};
export function lookupVerb(list: readonly Verb[], word: string) {
  return list.find((v) => v.lemma === word || v.forms.includes(word));
}

const pronouns: Record<Lang, ReadonlyMap<string, readonly Person[]>> = {
  en: new Map<string, Person[]>([
    ["i", [0]],
    ["you", [1]],
    ["he", [2]],
    ["she", [2]],
    ["it", [2]],
    ["we", [3]],
    ["they", [3]],
  ]),
  de: new Map<string, Person[]>([
    ["ich", [0]],
    ["du", [1]],
    ["er", [2]],
    ["es", [2]],
    ["sie", [2, 3]],
    ["wir", [3]],
    ["ihr", [4]],
  ]),
};
export const subjectPerson = (word: string, lang: Lang) =>
  pronouns[lang].get(word);

const deNouns = {
  m: "Algorithmus Konflikt Text Bericht Ansatz Fehler Betreuer Professor Kollege Graph Wissensgraph Datensatz Plan Entwurf Termin Antrag Vortrag Parser Klassifikator",
  f: "Methode Frage Arbeit Bachelorarbeit Abschlussarbeit Forschungsfrage Lösung Analyse Hypothese Statistik Präsentation Datei Kante Regel Prüfung Vorlesung Betreuerin Professorin Kollegin Nachricht Aufgabe Quelle Beziehung Relation Entscheidung Entität",
  n: "Modell Ergebnis Experiment Projekt Problem Beispiel System Verfahren Dokument Datum Programm Thema Seminar Treffen Sprachmodell",
  p: "Modelle Ergebnisse Konflikte Daten Methoden Quellen Beziehungen Kanten Regeln Fragen Algorithmen Datensätze Probleme Beispiele Aufgaben Texte Dokumente Graphen Wissensgraphen Sprachmodelle Programme Klassifikatoren Entitäten Forschungsfragen Relationen",
};
export type Gender = keyof typeof deNouns;
// Invariant plurals are identified by their determiner. Treating every
// occurrence as singular would silently change the learner's meaning.
export function pluralReading(noun: string, article: string) {
  return (
    /^(?:Fehler|Betreuer|Verfahren|Treffen|Parser)$/u.test(noun) &&
    germanArticle(article, "p", "nom") === article
  );
}
const german = new Map<string, Gender>();
for (const gender of Object.keys(deNouns) as Gender[]) {
  for (const noun of deNouns[gender].split(" ")) german.set(noun, gender);
}
const english = new Map<string, Gender>();
for (const word of "algorithm model result conflict graph report supervisor thesis method example study student source dataset system decision question exam lecture assignment problem issue presentation experiment paper document file project message proposal plan chapter professor colleague theory hypothesis text rule date relation edge node degree manager team program parser classifier entity error".split(
  " ",
)) {
  english.set(word, "n");
  const plural = word.endsWith("sis")
    ? word.slice(0, -2) + "es"
    : word.endsWith("y")
      ? word.slice(0, -1) + "ies"
      : word + "s";
  english.set(plural, "p");
}
// Avoid guessing the number of English data or the reading of a collective.
english.set("data", "p");
// Only known modifier/head pairs form a single referent. The modifier is
// invariant, so "knowledge graphs" takes its number from "graphs".
export function technicalTerm(modifier: string, head: string) {
  return /^(?:knowledge graphs?|language models?|research questions?)$/iu.test(
    modifier + " " + head,
  );
}
export function nominal(noun: string, lang: Lang) {
  return lang === "de" ? german.get(noun) : english.get(noun.toLowerCase());
}
const endings = {
  nom: ["", "e", "", "e"],
  acc: ["en", "e", "", "e"],
  dat: ["em", "er", "em", "en"],
};
const articles = {
  nom: ["der", "die", "das", "die"],
  acc: ["den", "die", "das", "die"],
  dat: ["dem", "der", "dem", "den"],
};
type Case = keyof typeof articles;
export function germanArticle(article: string, gender: Gender, kind: Case) {
  const pos = { m: 0, f: 1, n: 2, p: 3 }[gender];
  if (/^(?:der|die|das|den|dem)$/u.test(article)) return articles[kind][pos];
  const root = /^(ein|mein|dein|sein|ihr|unser)(?:e|en|em|er)?$/u.exec(
    article,
  )?.[1];
  if (!root || (root === "ein" && gender === "p")) return;
  return root + endings[kind][pos];
}
