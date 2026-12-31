import { participleOfTwoVerbs } from "./participle-of-two-verbs";
// Learner forms of the German past participle, built from verbs whose
// participle is certain. A form that is a German word itself (gesteht,
// gehören, gefriert) is left out: it may be what the learner meant.
// The table only leads to a suggestion. It never decides a score.
const irregular =
  "essen:gegessen backen:gebacken lesen:gelesen sehen:gesehen geben:gegeben nehmen:genommen sprechen:gesprochen helfen:geholfen treffen:getroffen werfen:geworfen brechen:gebrochen sterben:gestorben schreiben:geschrieben bleiben:geblieben steigen:gestiegen leihen:geliehen scheinen:geschienen schneiden:geschnitten reiten:geritten streiten:gestritten fliegen:geflogen ziehen:gezogen schließen:geschlossen frieren:gefroren riechen:gerochen fahren:gefahren tragen:getragen waschen:gewaschen schlafen:geschlafen laufen:gelaufen fallen:gefallen halten:gehalten lassen:gelassen rufen:gerufen gehen:gegangen stehen:gestanden kommen:gekommen finden:gefunden trinken:getrunken singen:gesungen springen:gesprungen schwimmen:geschwommen sitzen:gesessen liegen:gelegen denken:gedacht bringen:gebracht kennen:gekannt nennen:genannt rennen:gerannt wissen:gewusst brennen:gebrannt schlagen:geschlagen fangen:gefangen laden:geladen binden:gebunden gießen:gegossen messen:gemessen wachsen:gewachsen";
// Preterite stems that learners put after ge-: gelas, gehielten, getrank.
// Verbs with a real word of this form (gefiel, gestand, gefror) are left out.
const preterite =
  "essen:aß lesen:las sehen:sah geben:gab nehmen:nahm sprechen:sprach helfen:half treffen:traf werfen:warf sterben:starb schreiben:schrieb bleiben:blieb steigen:stieg leihen:lieh scheinen:schien schneiden:schnitt reiten:ritt streiten:stritt fliegen:flog ziehen:zog schließen:schloss riechen:roch fahren:fuhr tragen:trug waschen:wusch schlafen:schlief laufen:lief halten:hielt lassen:ließ rufen:rief gehen:ging kommen:kam finden:fand trinken:trank singen:sang springen:sprang schwimmen:schwamm sitzen:saß liegen:lag schlagen:schlug fangen:fing laden:lud binden:band gießen:goss wachsen:wuchs";
const regular =
  "kaufen machen lernen sagen fragen arbeiten warten kochen spielen suchen öffnen wohnen hören lachen tanzen brauchen zeigen legen stellen setzen holen packen putzen reisen wandern regnen feiern glauben hoffen lieben leben danken buchen zahlen wählen mieten malen bauen heiraten planen prüfen schenken schicken schmecken merken parken rauchen ändern decken drucken drücken duschen fehlen folgen freuen führen füllen grüßen kosten landen melden nutzen passen rechnen retten sammeln schauen teilen testen träumen üben wechseln wecken weinen wünschen zählen spülen klingeln kämpfen frühstücken";
// These verbs take no ge-: gebesucht, getelefoniert.
const bare =
  "besucht verstanden vergessen verkauft bezahlt bekommen erklärt erzählt verloren verpasst versucht bestellt entschuldigt benutzt beantwortet telefoniert studiert fotografiert repariert reserviert probiert passiert trainiert informiert organisiert diskutiert kontrolliert notiert gratuliert funktioniert verdient vermisst entschieden empfohlen erreicht übersetzt überlegt wiederholt unterschrieben unterrichtet begonnen gewonnen";
// Real words among the generated forms.
const words = new Set(
  "gesteht gestehen gefriert gefrieren gedenkt gedenken gehören gebrauchen gelegen gelegt gemach genehmen gewissen geziehen gestellen gebrechen gesuch gehör gebrauch gestell gesetz gesetzen gedanken geschenk geschenken geschick geschient gerauch gespiel gebau gesang gesängen gesprächen getränken".split(
    " ",
  ),
);

const learnerForms = new Map<string, readonly [string, boolean]>();
const put = (wrong: string, right: string, weak: boolean) => {
  if (
    wrong !== right &&
    !/ttt?$/u.test(wrong) &&
    !words.has(wrong) &&
    !learnerForms.has(wrong)
  )
    learnerForms.set(wrong, [right, weak]);
};
const dental = (stem: string) =>
  /(?:[dt]|[^aeiouhlräöü][mn])$/u.test(stem) ? "et" : "t";
const stemOf = (verb: string) => verb.replace(/e?n$/u, "");
for (const pair of irregular.split(" ")) {
  const [verb, right] = pair.split(":") as [string, string];
  const stem = stemOf(verb);
  // gegeht, geschneidet, geschneidt; gegehen, getrinken
  for (const end of ["t", "et"]) put("ge" + stem + end, right, false);
  put("ge" + verb, right, false);
  // gegangt, geschriebt, gefundet
  if (right.endsWith("en"))
    for (const end of ["t", "et"]) put(right.slice(0, -2) + end, right, false);
}
const participles = new Map(
  irregular.split(" ").map((pair) => pair.split(":") as [string, string]),
);
for (const pair of preterite.split(" ")) {
  const [verb, stem] = pair.split(":") as [string, string];
  const changed = stem.replace(
    /[au](?=[^aeiou]*$)/u,
    (vowel) => ({ a: "ä", u: "ü" })[vowel]!,
  );
  // gelas, gehielten, gerieft; gesähen, gewüschen
  for (const form of [stem, stem + "en", stem + "t", changed + "en"])
    put("ge" + form, participles.get(verb)!, false);
}
for (const verb of regular.split(" ")) {
  const stem = stemOf(verb);
  const right = "ge" + stem + dental(stem);
  // gekaufen, gewarten; gekauf, gearbeite
  put("ge" + verb, right, true);
  put(right.slice(0, -1), right, true);
}
for (const right of bare.split(" ")) put("ge" + right, right, false);
// Untrennbares starkes Verb: dieses Partizip erhält kein zusätzliches ge-.
put("versprocht", "versprochen", false);

const prefix =
  /^(?:zurück|zusammen|vorbei|weiter|wieder|kennen|teil|fern|fest|los|weg|auf|aus|ein|mit|nach|vor|her|hin|ab|an|zu|um)(?=ge)/u;

// An ordinal before a month is part of the sentence ("am 5. Mai").
export const dayOfMonth =
  /\b(?:0?[1-9]|[12]\d|3[01])\.(?= (?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)/gu;
const pairedDays =
  /\b((?:Mon|Diens|Donners|Frei|Sams|Sonn)tag|Mittwoch) (?:und|oder) (?:am )?(?:(?:Mon|Diens|Donners|Frei|Sams|Sonn)tag|Mittwoch)\b/giu;

// An exam can be the object of "ablegen" or the subject of its passive.
// A time or location adjunct ("in der Prüfung", "die ganze Prüfung")
// still allows literal sitting. Keep the decision local to the verb group.
const examNoun =
  /^(?:(?:[abc][12]|deutsch|englisch|mathe(?:matik)?|sprach|abschluss|aufnahme|abitur|bachelor|master|fach|fahr|theorie|praxis|eignungs|einbürgerungs|führerschein|goethe|telc|nach|schul|semester|staats|universitäts|universitaets|zwischen|zulassungs)-?)?(?:prüfung(?:en)?|klausur(?:en)?|examen)$/u;
const examArticle =
  /^(?:die|das|ein|eine|kein|keine|meine?|deine?|seine?|ihre?|unsere?|eure?|dies(?:e|es)|welche|beide|alle|mehrere|zwei|drei)$/u;
const examAdjunct =
  /^(?:in|im|an|am|auf|bei|beim|vor|nach|während|seit|bis|zwischen|hinter|neben|über|unter|wegen|für|mit|trotz|statt|zu|zur|zum|der|dem|den|einer|dieser|meiner|seiner|ihrer|ganze[nmsr]?|gesamte[nmsr]?|komplette[nmsr]?)$/u;

export function examSittingContext(text: string): boolean {
  if (!/\bgesitzt\b/iu.test(text)) return false;
  const clauses = text
    .normalize("NFC")
    .replace(dayOfMonth, "Tag")
    .replace(pairedDays, "$1")
    .toLowerCase()
    .split(
      /[.?!,;:\n]|\b(?:und|aber|oder|sondern|weil|obwohl|währenddessen)\b/u,
    );
  for (const clause of clauses) {
    const words = clause.trim().split(/\s+/u);
    for (const [at, word] of words.entries()) {
      if (word !== "gesitzt") continue;
      // The subject can follow the verb in a question. Dates and the
      // agent of a passive can separate the exam from the participle.
      let noun = at - 1;
      while (noun >= 0 && at - noun <= 10 && !examNoun.test(words[noun]!))
        noun--;
      if (noun < 0 || at - noun > 10) continue;
      if (/^(?:lang|über|hindurch)$/u.test(words[noun + 1]!)) continue;
      // Inspect the exam phrase, not an earlier place or date. Compare
      // "in der Schule die Prüfung" with "in der schriftlichen Prüfung".
      let adjunct = false;
      for (let i = noun - 1; i >= 0 && noun - i <= 5; i--) {
        const previous = words[i]!;
        if (examArticle.test(previous)) {
          adjunct = i > 0 && examAdjunct.test(words[i - 1]!);
          break;
        }
        if (examAdjunct.test(previous)) {
          adjunct = true;
          break;
        }
        if (
          /^(?:habe|hast|hat|haben|habt|hatte|hatten|ist|sind)$/u.test(previous)
        )
          break;
      }
      if (!adjunct) return true;
    }
  }
  return false;
}

/**
 * The participle a learner form stands for, or null for any other word. With
 * the words around it, a form of two verbs ("geholen") is read by them.
 */
export function intendedParticiple(
  word: string,
  before?: string,
  after?: string,
) {
  if (
    word === "gesitzt" &&
    before !== undefined &&
    examSittingContext(before + word + (after ?? ""))
  )
    return null;
  const two =
    before === undefined
      ? undefined
      : participleOfTwoVerbs(word, before, after);
  // gefuhrt: geführt only lacks its dots, a matter of spelling.
  if (two)
    return two.right && !/^\p{L}*gefuhrt$/u.test(word)
      ? { right: two.right, weak: /t$/u.test(two.right) }
      : null;
  const separated = prefix.exec(word)?.[0] ?? "";
  const found = learnerForms.get(word.slice(separated.length));
  return found ? { right: separated + found[0], weak: found[1] } : null;
}
export const participleLearnerForms = () => [...learnerForms.keys()];
const listed = (pairs: string) =>
  pairs.split(" ").map((pair) => pair.split(":") as [string, string]);
export const irregularParticiples = listed(irregular);
export const preteriteStems = listed(preterite);
export const regularVerbs = regular.split(" ");
