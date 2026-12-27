// Learner forms of the German past participle, built from verbs whose
// participle is certain. A form that is a German word itself (gesteht,
// gehören, gefriert) is left out: it may be what the learner meant.
// The table only leads to a suggestion. It never decides a score.
const irregular =
  "essen:gegessen lesen:gelesen sehen:gesehen geben:gegeben nehmen:genommen sprechen:gesprochen helfen:geholfen treffen:getroffen werfen:geworfen brechen:gebrochen sterben:gestorben schreiben:geschrieben bleiben:geblieben steigen:gestiegen leihen:geliehen scheinen:geschienen schneiden:geschnitten reiten:geritten streiten:gestritten fliegen:geflogen ziehen:gezogen schließen:geschlossen frieren:gefroren riechen:gerochen fahren:gefahren tragen:getragen waschen:gewaschen schlafen:geschlafen laufen:gelaufen fallen:gefallen halten:gehalten lassen:gelassen rufen:gerufen gehen:gegangen stehen:gestanden kommen:gekommen finden:gefunden trinken:getrunken singen:gesungen springen:gesprungen schwimmen:geschwommen sitzen:gesessen liegen:gelegen denken:gedacht bringen:gebracht kennen:gekannt nennen:genannt rennen:gerannt wissen:gewusst brennen:gebrannt schlagen:geschlagen fangen:gefangen laden:geladen binden:gebunden gießen:gegossen messen:gemessen wachsen:gewachsen";
const regular =
  "kaufen machen lernen sagen fragen arbeiten warten kochen spielen suchen öffnen wohnen hören lachen tanzen brauchen zeigen legen stellen setzen holen packen putzen reisen wandern regnen feiern glauben hoffen lieben leben danken buchen zahlen wählen mieten malen bauen heiraten planen prüfen schenken schicken schmecken merken parken rauchen ändern decken drucken drücken duschen fehlen folgen freuen führen füllen grüßen kosten landen melden nutzen passen rechnen retten sammeln schauen teilen testen träumen üben wechseln wecken weinen wünschen zählen spülen klingeln kämpfen frühstücken";
// These verbs take no ge-: gebesucht, getelefoniert.
const bare =
  "besucht verstanden vergessen verkauft bezahlt bekommen erklärt erzählt verloren verpasst versucht bestellt entschuldigt benutzt beantwortet telefoniert studiert fotografiert repariert reserviert probiert passiert trainiert informiert organisiert diskutiert kontrolliert notiert gratuliert funktioniert verdient vermisst entschieden empfohlen erreicht übersetzt überlegt wiederholt unterschrieben unterrichtet begonnen gewonnen";
// Real words among the generated forms.
const words = new Set(
  "gesteht gestehen gefriert gefrieren gedenkt gedenken gehören gebrauchen gelegen gelegt gemach genehmen gewissen geziehen gestellen gebrechen gesuch gehör gebrauch gestell gesetz gesetzen gedanken geschenk geschenken geschick geschient gerauch gespiel gebau".split(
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
for (const verb of regular.split(" ")) {
  const stem = stemOf(verb);
  const right = "ge" + stem + dental(stem);
  // gekaufen, gewarten; gekauf, gearbeite
  put("ge" + verb, right, true);
  put(right.slice(0, -1), right, true);
}
for (const right of bare.split(" ")) put("ge" + right, right, false);

const prefix =
  /^(?:zurück|zusammen|vorbei|weiter|wieder|kennen|teil|fern|fest|los|weg|auf|aus|ein|mit|nach|vor|her|hin|ab|an|zu|um)(?=ge)/u;

/** The participle a learner form stands for, or null for any other word. */
export function intendedParticiple(word: string) {
  const separated = prefix.exec(word)?.[0] ?? "";
  const found = learnerForms.get(word.slice(separated.length));
  return found ? { right: separated + found[0], weak: found[1] } : null;
}
export const participleLearnerForms = () => [...learnerForms.keys()];
