import { memoryAfterMit } from "./preposition-roles";
import {
  adjectiveEnding,
  determinerIn,
  genderOfNoun,
  groupReadings,
  isDeterminer,
  listedPlural,
  nounForms,
  nounIn,
  onlyNumber,
  pluralOf,
  type NounCase,
  type NounGroupGender,
} from "./german-noun-group";
import { germanVerbForms } from "./german-verb-table";
import { knownGermanWord } from "./local-writing";
import type { GermanEverydayError } from "./german-everyday-explanations";
import { personWord } from "./german-subjects";

// A determiner, its adjectives and the noun must share one case. Where they do
// not, and the sentence asks for one case only (after mit, für, es gibt, helfen
// or as the object of ich kaufe), the group has one repair. Where two repairs
// are possible, nothing is said here.
export type CaseEdit = readonly [
  start: number,
  end: number,
  replacement: string,
  id: GermanEverydayError,
];
interface Word {
  readonly w: string;
  readonly at: number;
  /** What stands between this word and the next one. */
  readonly gap: string;
}
const wordsOf = (s: string): Word[] => {
  const found = [...s.matchAll(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*|\d+/gu)];
  return found.map((m, i) => ({
    w: m[0],
    at: m.index,
    gap: s.slice(m.index + m[0].length, found[i + 1]?.index ?? s.length),
  }));
};
// What somebody gets, needs or loses, said without an article
const bareThing =
  /^(?:Angst|Arbeit|Aufschluss|Auskunft|Bescheid|Energie|Freiheit|Freude|Geborgenheit|Geduld|Geld|Gelegenheit|Halt|Hilfe|Hoffnung|Kopfschmerzen|Kraft|Kummer|Lust|Luft|Mühe|Mut|Nerven|Orientierung|Platz|Raum|Ruhe|Schutz|Schwierigkeiten|Selbstvertrauen|Sicherheit|Sorgen|Spaß|Stress|Trost|Unrecht|Vertrauen|Zeit|Zuversicht)$/u;
const giving =
  /^(?:(?:ab|auf|be|ein|er|ge|ver|weg|zu)?(?:ge)?(?:geb|gib|gab|gäb|nehm|nimm|nahm|nomm|kost|mach|bring|brach|bräch|bereit|spar|schaff|lass|läss|ließ|schenk|raub|stehl|stiehl|stahl|leist|wünsch|verschaff))/u;
const dativePreposition = /^(?:mit|nach|von|aus|bei|zu)$/iu;
const accusativePreposition = /^(?:für|ohne|gegen|durch)$/iu;
const eitherPreposition =
  /^(?:in|an|auf|über|unter|vor|hinter|neben|zwischen)$/iu;
const contracted = new Map([
  ["im", ["in", "dat"]],
  ["am", ["an", "dat"]],
  ["beim", ["bei", "dat"]],
  ["vom", ["von", "dat"]],
  ["zum", ["zu", "dat"]],
  ["zur", ["zu", "dat"]],
] as const);
const contraction = (prep: string, article: string) =>
  ({
    "zu dem": "zum",
    "zu der": "zur",
    "von dem": "vom",
    "bei dem": "beim",
    "in dem": "im",
    "an dem": "am",
  })[`${prep.toLowerCase()} ${article}` as "zu dem"] as string | undefined;
const stays =
  /^(?:wohn|leb|arbeit|studier|schl(?:af|äf|ief)|sitz|saß|lieg|lag|steh|stand|bleib|blieb)(?:e|st|t|en|est|et|te|test|ten|tet)?$/u;
/** "arbeitet bis in die Nacht" and "steht auf die Band" are fine. */
const restsThere =
  /^(?:wohn|schl(?:af|äf|ief)|sitz|saß|lieg|lag)(?:e|st|t|en|est|et|te|test|ten|tet)?$/u;
const place =
  /^(?:Wand|Tisch|Bett|Boden|Baum|Stuhl|Sofa|Zimmer|Haus|Wohnung|Garten|Küche|Stadt|Dorf|Straße|Park|Schrank|Regal|Tür|Fenster|Bank|Sessel|Tasche|Schublade|Balkon|Teppich|Dach|Hotel|Keller|Wohnzimmer|Schlafzimmer|Badezimmer|Land|Schule|Auto|Zug|Bus|Wald|Wiese|Strand|Gebäude|Stock|Kinderzimmer)$/u;
// warten auf, denken an, sprechen über: no place, so always the accusative.
const fixedPair: readonly (readonly [string, RegExp])[] = [
  [
    "auf",
    /^(?:wart|hoff|freu|acht|verzicht|reagier|konzentrier|vorbereit|vorzubereit)(?:e|st|t|en|est|et|ete|eten|te|ten)$/u,
  ],
  ["an", /^(?:denk|dach|erinner|glaub|gewöhn)(?:e|st|t|en|n|te|ten)$/u],
  [
    "über",
    /^(?:sprech|sprich|sprach|red|diskutier|ärger|lach|bericht|beschwer)(?:e|st|t|en|est|et|n|te|ten)?$/u,
  ],
];
const moves =
  /^(?:geh|ging|fahr|fähr|fuhr|flieg|flog|lauf|läuf|lief|leg|stell|setz|reis|komm|kam|bring|brach|steig|stieg)(?:e|st|t|en|est|et|te|test|ten|tet)?$/u;
const dativeVerb =
  /^(?:helf|hilf|half|dank|gehör|gefall|gefäll|gefiel|antwort|gratulier|vertrau|begegn)(?:e|st|t|en|est|et|te|test|ten|tet|en)?$/u;
// Verbs whose object is a thing or a person in the accusative. "Ich folge" and
// "ich glaube" are not here.
const objectVerb =
  /^(?:mag|magst|mögen|mögt|lieb(?:e|st|t|en)|hass(?:e|t|en)|kauf(?:e|st|t|en)|brauch(?:e|st|t|en)|such(?:e|st|t|en)|find(?:e|est|et|en)|seh(?:e|t|en)|sieh(?:st|t)|hab(?:e|en|t)|hast|hat|hatte(?:n|st|t)?|nehm(?:e|t|en)|nimm(?:st|t)|ess(?:e|t|en)|isst|trink(?:e|st|t|en)|les(?:e|t|en)|liest|besuch(?:e|st|t|en)|kenn(?:e|st|t|en)|treff(?:e|t|en)|triff(?:st|t)|benutz(?:e|t|en)|bekomm(?:e|st|t|en)|bestell(?:e|st|t|en)|verlier(?:e|st|t|en)|vergess(?:e|t|en)|vergisst|putz(?:e|t|en)|öffn(?:e|est|et|en)|mach(?:e|st|t|en)|trag(?:e|t|en)|träg(?:st|t)|koch(?:e|st|t|en)|vermiss(?:e|t|en)|versteh(?:e|st|t|en)|schreib(?:e|st|t|en)|lern(?:e|st|t|en)|hör(?:e|st|t|en))$/u;
const ownsOrUses =
  /^(?:hat|haben|hatte|hatten|kauft|kaufen|trägt|tragen|trinkt|trinken|isst|essen|liest|lesen|braucht|brauchen|schreibt|schreiben|benutzt|bestellt|kocht)$/u;
const between =
  /^(?:gern|gerne|sehr|auch|noch|heute|morgen|jetzt|oft|immer|manchmal|nur|schon|leider|dort|hier|dann)$/u;
const adverb =
  /^(?:immer|aber|leider|hier|gerne|heute|oder|unter|über|sehr|besonders|wieder|später|weder|morgen|gestern|außer|hinter|seit|wegen|gegen|neben|zusammen|gegenüber|bisher|vorher|nachher|daher|woher|eher|jeder|jeden|dieser|diese|dieses|diesen|alle|allen|aller|keine|keinen|unsere|unseren|meine|meinen|seine|seinen|ihre|ihren|deine|deinen|eine|einen|einer|einem|eines|deren|dessen|denen|welche|welcher|zwischen|statt|haben|sind|werden|können|wollen|müssen|ohne|einige|einigen|manche|manchen|viele|vielen|mehrere|mehreren|wenige|wenigen|solche|solchen|bisschen|nahe|gerade|lange|beinahe|ihnen|jene|jenen|beide|beiden|nichts|anstatt|während|innerhalb|außerhalb|einander|riesen|wie|sowie|selbste)$/u;
/** in Wirklichkeit, in Erfüllung gehen: these phrases have no article. */
const noArticle = /^(?:Wirklichkeit|Erfüllung|Gefahr|Ordnung|Eile|Wahrheit)$/u;
const setPhrase =
  /^(?:Frage|Beziehung|Bezug|Natur|Gewalt|Betracht|Kontakt|Verbindung|Hinsicht|Zeit|Kraft|Ruhe|Richtung)$/u;
const describes = (w: string) =>
  /^\p{Ll}{2,}(?:e|en|er|es|em)$/u.test(w) &&
  !adverb.test(w) &&
  !isDeterminer(w);
const pronoun = /^(?:ich|du|er|wir|man)$/iu;
const several =
  /^(?:viele|mehrere|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwanzig|hundert|tausend)$/iu;
/** "zwei Kilo", "drei Glas Bier", "acht Uhr", "viel(e) Arbeit" keep the singular. */
const measure =
  /^(?:Kilo|Kilogramm|Gramm|Stück|Euro|Cent|Dollar|Grad|Prozent|Meter|Kilometer|Zentimeter|Liter|Mal|Uhr|Glas|Paar|Pfund|Blatt|Fuß|Mann|Dutzend|Bund|Schritt|Jahr|Satz|Arbeit|Zeit|Mühe|Sorte|Monat|Bier|Kaffee|Tee|Schuss|Schluck|Zoll|Karat|Sack|Fass|Karton|Watt|Volt|Block|Punkt|Schlag|Halb|Viertel|Drittel|Achtel|Teil|Programm|Klasse|Platz|Kapitel|Seite|Band|Liga|Euro|Mark|Pfennig|Zug|Bus|Linie|Komma|Weise|Niveau|Junge)$/u;
/** viel, never viele: these have no plural in this sense. */
const uncountable =
  /(?:losigkeit$|^(?:Korruption|Kriminalität|Respekt|Glück|Stress|Spaß|Geld|Wasser|Hunger|Durst|Lärm|Verkehr|Müll|Obst|Fleisch|Gemüse|Geduld|Mut|Regen|Schnee|Energie|Erfolg|Kontakt|Verständnis|Vertrauen|Angst|Gewalt|Armut)$)/u;
/** viel Erfahrung and viele Erfahrungen: the writer has to choose. */
const eitherWay =
  /^(?:Erfahrung|Freiheit|Enttäuschung|Einfluss|Information|Belastung|Hoffnung|Unterstützung|Hilfe|Freude|Liebe|Schmerz|Kraft|Macht|Arbeit|Kultur|Bildung|Musik|Lust|Unterricht|Verantwortung|Leid|Interesse|Sprache|Essen|Kleidung|Werbung|Übung)$/u;
const cutEnding = (w: string) => w.replace(/e[nrsm]?$/u, "");
/** aktvistische: the spelling comes first, the ending later. */
const knownAdjective = (w: string) =>
  ["", "e", "en", "er", "es", "em"].some((end) =>
    knownGermanWord(cutEnding(w) + end),
  );
/** Without an article only these nouns are complete in the singular. */
const mass =
  /^(?:Freude|Angst|Mühe|Liebe|Hilfe|Zeit|Energie|Kraft|Musik|Geduld|Lust|Erfolg|Interesse|Respekt|Wasser|Milch|Wetter|Holz|Gold|Silber|Fleisch|Gemüse|Obst|Brot|Käse|Qualität|Geschwindigkeit|Stimme|Luft|Butter|Sahne|Bedeutung|Vergnügen|Wein|Bier|Reis|Salz|Zucker|Leder|Wolle|Papier|Glas|Blut|Mut|Stolz|Vorsicht|Sorgfalt|Unterstützung|Begeisterung|Sicherheit|Leidenschaft)$/u;

export function germanCaseErrors(s: string): CaseEdit[] {
  const words = wordsOf(s);
  const found: CaseEdit[] = [];
  let lastGroup:
    { end: number; kase: NounCase; id: GermanEverydayError } | undefined;
  const next = (i: number) =>
    words[i]?.gap === " " ? words[i + 1] : undefined;
  const lower = words.map((x) => x.w.toLowerCase());
  const clauseFrom = (i: number) => {
    let from = i;
    while (from > 0 && !/[,;:–—()]/u.test(words[from - 1]!.gap)) from--;
    return from;
  };
  const clauseTo = (i: number) => {
    let to = i;
    while (to < words.length - 1 && !/[,;:–—()]/u.test(words[to]!.gap)) to++;
    return to;
  };
  for (let i = 0; i < words.length; i++) {
    const det = words[i]!;
    const joined = contracted.get(lower[i] as "im");
    const plain = isDeterminer(det.w);
    if (!plain && !joined) continue;
    // auf der einen Seite; "von des Menschen Hand"
    if (/^des$/u.test(lower[i]!)) continue;
    if (
      i > 0 &&
      ((/^ein/u.test(lower[i]!) && isDeterminer(words[i - 1]!.w)) ||
        contracted.has(lower[i - 1]! as "im"))
    )
      continue;
    // welcher, jene and manches often stand alone; euere is a longer eure.
    if (/^(?:welch|jen|manch|solch|euer.)/u.test(lower[i]!)) continue;
    // …, die kleine Kinder haben; …, in dem viele leben: a relative pronoun
    if (/^(?:der|die|das|den|dem)$/u.test(lower[i]!)) {
      const comma = (k: number) => k >= 0 && /,/u.test(words[k]!.gap);
      if (
        comma(i - 1) ||
        (comma(i - 2) &&
          (dativePreposition.test(lower[i - 1]!) ||
            accusativePreposition.test(lower[i - 1]!) ||
            eitherPreposition.test(lower[i - 1]!)))
      )
        continue;
    }
    // Adjectives and the noun
    let j = i;
    const adjectives: Word[] = [];
    while (adjectives.length < 2 && next(j) && describes(next(j)!.w))
      adjectives.push(words[++j]!);
    const noun = next(j);
    if (!noun || !/^\p{Lu}\p{Ll}+$/u.test(noun.w)) continue;
    // das am höchsten entwickelte Wesen
    if (joined && adjectives.some((a) => /ste[nr]?$/u.test(a.w))) continue;
    const n = j + 1;
    // "der Kinder-", "der Bus Nr.": part of something longer
    if (/^-|^\/|^ ?[&+]|^\*/u.test(noun.gap)) continue;
    if (noun.gap === " " && /^\p{Lu}/u.test(words[n + 1]?.w ?? "")) continue;
    const forms = nounForms(noun.w).filter(
      (f) => !f.rare && !(f.cases.size === 1 && f.cases.has("gen")),
    );
    if (!forms.length) continue;
    const before = i > 0 && words[i - 1]!.gap === " " ? lower[i - 1]! : "";
    if (before === "mit" && memoryAfterMit(s.slice(0, det.at), s.slice(det.at)))
      continue;
    const from = clauseFrom(i),
      to = clauseTo(i);
    const near = lower.slice(from, to + 1);
    const verbs = near.filter((_, k) => /^\p{Ll}/u.test(words[from + k]!.w));
    const number = onlyNumber(noun.w);
    const shared = groupReadings(
      joined ? (lower[i] === "zur" ? "der" : "dem") : det.w,
      noun.w,
    );
    const after = noun.gap === " " ? (words[n + 1]?.w ?? "") : "";
    // "beim Zeitung lesen"; "einen Furcht einflößenden Hai"
    if (
      joined &&
      after &&
      germanVerbForms(after).some((r) => r[1] === "infinitive") &&
      !shared.length
    )
      continue;
    if (/^\p{Ll}+end(?:e[nrsm]?)?$/u.test(after) && !shared.length) continue;
    // "mit diesem verbundene Sprache", "einen medizinische Hilfe …": the
    // adjective begins a new group.
    // Eindeutiges, abschließendes Personenobjekt eines Dativverbs:
    // hier dürfen Artikel und Adjektiv zusammen berichtigt werden.
    const certainDativeGroup =
      i === from + 2 &&
      n === to &&
      number === "one" &&
      personWord(noun.w) &&
      adjectives.length === 1 &&
      /^(?:ich|du|er|sie|wir|man)$/u.test(lower[from]!) &&
      dativeVerb.test(lower[from + 1]!);
    if (
      !certainDativeGroup &&
      !shared.length &&
      ((/(?:em|en|er)$/u.test(lower[i]!) &&
        lower[i] !== "der" &&
        adjectives.some((a) => !/en$/u.test(a.w))) ||
        adjectives.some((a) => a.w === "anderen"))
    )
      continue;
    if (/^Uhr$/u.test(noun.w) || (i === 0 && /^Dem$/u.test(det.w))) continue;
    // "das Zeitung lesen", "das Prüfung genannt"
    if (
      noun.gap === " " &&
      /^(?:genannt|nennen|nennt|heißt|heißen|lesen|spielen|hören|fahren)$/u.test(
        lower[n + 1] ?? "",
      ) &&
      /^das$/u.test(lower[i]!)
    )
      continue;
    // Freund:innen
    if (/^[:*_(]\p{Ll}|^\(/u.test(noun.gap) || /^[:*_]$/u.test(noun.gap))
      continue;
    // "der vor ihr stehenden Aufgabe": ihr is a person here
    if (/^ihr$/u.test(lower[i]!) && adjectives.length) continue;
    // "um das Morgen", "eine der Ihren", "von den anderen Abschied nehmen",
    // "In dieselben Flüsse": none of these is an article of the noun.
    if (
      (/^(?:Morgen|Heute|Gestern|Jetzt)$/u.test(noun.w) &&
        /^(?:das|dem|des|ein|einem)$/u.test(lower[i]!)) ||
      (/^(?:Ihr|Unser|Sein|Mein|Dein|Eur)en$/u.test(words[i]!.w) &&
        /^(?:der|die|den|dem)$/u.test(before)) ||
      (/^(?:den|der)$/u.test(lower[i]!) &&
        adjectives.length === 1 &&
        /^(?:anderen|beiden|meisten|übrigen)$/u.test(adjectives[0]!.w) &&
        number === "one" &&
        !personWord(noun.w))
    )
      continue;
    // "Das gibt einem Arbeit", "Es kostet keinen Zeit": somebody gets or loses
    // something here, and the noun needs no article.
    if (
      /^(?:(?:k?ein|jed)e[mnr])$/u.test(lower[i]!) &&
      !dativePreposition.test(before) &&
      !accusativePreposition.test(before) &&
      !eitherPreposition.test(before) &&
      bareThing.test(noun.w) &&
      verbs.some((v) => giving.test(v))
    )
      continue;
    // "Ich habe ihr Arbeit angeboten", "bei ihr Vater und Mutter"
    if (
      /^ihr$/u.test(lower[i]!) &&
      (/^(?:und|oder)$/u.test(after) ||
        verbs.some((v) =>
          /^(?:(?:an|ge|be|er|mit|ver|vor|zu)?(?:ge)?(?:bot|boten|biete|bieten|geb|gib|gab|bring|brach|schenk|zeig|klär|sag|teil|kauf|schick|send|sand|leih|lieh|empf|sprech|sproch|schreib|schrieb|mach|stohl|nehm|nomm))/u.test(
            v,
          ),
        ))
    )
      continue;
    // "für einem Verein angehörende Personen", "mit die Kunden betreffenden
    // Daten": the article belongs to an attribute, not to the preposition.
    if (
      after &&
      /(?:end|[^aeiou]t|lich|ig|isch|bar)e[nmrs]?$/u.test(after) &&
      /^\p{Lu}/u.test(words[n + 2]?.w ?? "") &&
      words[n + 1]!.gap === " "
    )
      continue;
    // "Das sind mit meine besten Freunde": mit means among here.
    if (
      before === "mit" &&
      /^(?:bin|bist|ist|sind|seid|war|waren|zählt|zählen)$/u.test(
        lower[i - 2] ?? "",
      )
    )
      continue;
    // "ohne ein Mann zu sein", "durch und durch ein Mann der Tat"
    if (
      (/^(?:ohne|um|statt)$/u.test(before) &&
        /^zu$/u.test(lower[n + 1] ?? "") &&
        /^(?:sein|werden|bleiben|heißen|scheinen)$/u.test(
          lower[n + 2] ?? "",
        )) ||
      (before === "durch" && lower[i - 2] === "und")
    )
      continue;
    // "Zu das Fenster!": an order without a verb
    if (
      i === 1 &&
      words.length < 5 &&
      /^(?:zu|aus|an|auf|weg|her)$/u.test(before)
    )
      continue;

    // "mit einem Freundschaft schließen": einem is a person here as well.
    if (
      /^(?:einem|jedem|keinem)$/u.test(lower[i]!) &&
      !adjectives.length &&
      /^(?:mit|zu|bei)$/u.test(before) &&
      /^(?:Freundschaft|Bekanntschaft|Mitleid|Mitgefühl|Streit|Kontakt|Frieden|Geduld|Nachsicht|Erbarmen|Vertrauen|Ärger|Schluss)$/u.test(
        noun.w,
      )
    )
      continue;
    // "Das kann einem Hoffnung geben": einem and jedem mean a person.
    if (
      /^(?:einem|jedem|keinem)$/u.test(lower[i]!) &&
      !adjectives.length &&
      !(
        before &&
        (dativePreposition.test(before) || eitherPreposition.test(before))
      ) &&
      (/(?:(?<!schw|spr)ung|(?<!sc)heit|keit|tät|ion|schaft|anz|enz)$/u.test(
        noun.w,
      ) ||
        noArticle.test(noun.w) ||
        mass.test(noun.w))
    )
      continue;

    let kase: NounCase | undefined;
    let id: GermanEverydayError = "deCaseForm";
    let prep = "";
    if (joined) {
      kase = "dat";
      prep = joined[0];
      id = "deCasePreposition";
      if (setPhrase.test(noun.w)) continue;
      if (
        !shared.length &&
        noArticle.test(noun.w) &&
        prep === "in" &&
        !adjectives.length
      ) {
        found.push([
          det.at,
          det.at + det.w.length,
          /^I/u.test(det.w) ? "In" : "in",
          id,
        ]);
        continue;
      }
    } else if (dativePreposition.test(before)) {
      const ahead = lower[i - 2] ?? "";
      // "meiner Meinung nach", "ab und zu", "vom Balkon aus", "mit das beste"
      if (
        ahead === "und" ||
        (before === "nach" &&
          /^(?:meinung|ansicht|auffassung|erfahrung|struktur|namen|reihe|form|natur|größe|anschein|sache|herkunft|bedeutung|allem|überzeugung|einschätzung)$/u.test(
            ahead,
          )) ||
        // "nach ein anderes Land": the preposition is wrong as well
        (before === "nach" &&
          /^(?:Land|Stadt|Haus|Dorf|Ausland|Universität|Schule|Ort)$/u.test(
            noun.w,
          )) ||
        (before === "zu" &&
          near.length > n - from + 1 &&
          germanVerbForms(near.at(-1)!).some((r) => r[1] === "infinitive")) ||
        (before === "aus" &&
          near.slice(0, i - from).some((w) => /^vo[nm]$/u.test(w))) ||
        (before === "mit" &&
          /^(?:das|die|der)$/u.test(lower[i]!) &&
          adjectives.some((a) => /ste$/u.test(a.w))) ||
        // "mit ihr Kontakt aufnehmen": ihr is the person
        (/^ihr$/u.test(lower[i]!) && !personWord(noun.w))
      )
        continue;
      kase = "dat";
      prep = before;
      id = "deCasePreposition";
      // "die Aufgabe, die er mit der Kinder …": der may open a genitive
      if (/^der$/u.test(lower[i]!) && number === "many") continue;
    } else if (accusativePreposition.test(before)) {
      // "Was für ein Mensch", "was ist das für ein Lärm"; "ohne ein Morgen"
      if (/^für$/u.test(before) && near.slice(0, i - from).includes("was"))
        continue;
      if (noun.w === "Morgen") continue;
      // "ohne einem Mann zu helfen"
      if (
        /^ohne$/u.test(before) &&
        near.slice(n - from).includes("zu") &&
        shared.some((r) => r.kase === "dat")
      )
        continue;
      kase = "acc";
      prep = before;
      id = "deCasePreposition";
      if (/^der$/u.test(lower[i]!) && number === "many") continue;
    } else if (eitherPreposition.test(before)) {
      prep = before;
      // With two verbs, "saß am Fenster und blickte in den Garten", the
      // preposition may belong to either.
      const single =
        verbs.filter((v) =>
          germanVerbForms(v).some((r) => r[1] === "present" || r[1] === "past"),
        ).length < 2 &&
        !near.some((v) =>
          /^(?:hin|her)(?:aus|ein|auf|unter|über|an)$/u.test(v),
        );
      const there = single && verbs.some((v) => stays.test(v));
      const goal = single && verbs.some((v) => moves.test(v));
      const fixed = fixedPair.some(
        ([p, verb]) => p === before && verbs.some((v) => verb.test(v)),
      );
      id = "deCasePlace";
      if (fixed) {
        if (!shared.length) {
          kase = "acc";
          id = "deVerbPrepositionCase";
        }
      } else if (
        // "Ein altes Buch liege ich in die Tasche": lege is meant.
        (there &&
          /^(?:lieg|sitz|steh|häng)e$/u.test(
            near[near.indexOf("ich") - 1] ?? "",
          ) &&
          near.indexOf("ich") > 1) ||
        // "Sie steht auf das Fest": to stand on it, or to like it?
        (there &&
          before === "auf" &&
          !shared.length &&
          near.some((v) => /^steh/u.test(v)))
      ) {
        continue;
      } else if (
        /^(?:in|an|auf|unter|vor|hinter|neben|über)$/u.test(before) &&
        there !== goal
      ) {
        // Both cases exist: "Ich gehe in der Schule umher". Only a verb of
        // rest with a real place leaves one reading.
        if (!shared.length) kase = there ? "dat" : "acc";
        else if (
          there &&
          place.test(noun.w) &&
          !/^über$/u.test(before) &&
          !near.includes("bis") &&
          (verbs.some((v) => restsThere.test(v)) ||
            /^häng/u.test(near[2] ?? ""))
        )
          kase = "dat";
      } else if (
        !there &&
        !goal &&
        place.test(noun.w) &&
        /^(?:das|der|die) \p{L}+ hängt (?:an|über|in|neben)$/u.test(
          near.slice(0, i - from).join(" "),
        )
      )
        kase = "dat";
    } else if (
      /^(?:es gibt|es gab|gibt es|gab es)$/u.test(
        lower.slice(i - 2, i).join(" "),
      ) ||
      (/^(?:es gibt|es gab|gibt es|gab es)$/u.test(
        lower.slice(i - 3, i - 1).join(" "),
      ) &&
        /^(?:auch|noch|hier|dort|heute|leider|nur|schon|da)$/u.test(before))
    ) {
      // "Sie gab es dem Kind": es is the thing here.
      if (
        !/^dem$|em$/u.test(lower[i]!) &&
        !shared.some((r) => r.kase === "dat")
      )
        kase = "acc";
      id = "deThereIs";
    } else if (
      /^(?:gibt|gab|gäbe)$/u.test(near.at(-1)!) &&
      (before === "es" ||
        (between.test(before) && lower[i - 2] === "es") ||
        (before === "nicht" && lower[i - 2] === "es")) &&
      n === to - 1
    ) {
      if (!shared.some((r) => r.kase === "dat")) kase = "acc";
      id = "deThereIs";
    } else if (
      i >= 2 &&
      /^(?:das|dies|es|er|sie) (?:ist|war)$/u.test(
        lower.slice(i - 2, i).join(" "),
      ) &&
      (i === 2 || /[,;:]/u.test(words[i - 3]!.gap)) &&
      number === "one"
    ) {
      kase = "nom";
      id = "deCaseIs";
      if (/^(?:Wert|Schuld|Leid|Recht|Klasse|Spitze)$/u.test(noun.w)) continue;
      // "Es ist den Preis wert", "Er ist meiner Meinung": other cases fit too
      if (lower[i] === "der" && genderOfNoun(noun.w) === "f") kase = undefined;
      if (
        !/^(?:der|die|das|ein|eine|mein|meine|dein|deine|kein|keine|unser|unsere|sein|seine|ihr|ihre)$/u.test(
          lower[i]!,
        )
      )
        kase = undefined;
    } else {
      // ich mag die Unterricht; der alte Mann hat ein großer Hund
      let k = i - 1;
      while (k > from && between.test(lower[k]!) && words[k]!.gap === " ") k--;
      const v = lower[k] ?? "";
      const who = lower[k - 1] ?? "";
      const front = words.slice(from, k).map((x) => x.w);
      let turned =
        lower[k] === "beispiel" && lower[k - 1] === "zum" ? k - 2 : k;
      while (turned > from && between.test(lower[turned]!)) turned--;
      const inverted =
        turned > from &&
        pronoun.test(lower[turned]!) &&
        objectVerb.test(lower[turned - 1]!) &&
        !words.slice(turned - 1, i).some((x) => x.gap !== " ") &&
        // "Wen besuche ich, der Mann …" and dependent clauses
        !/^(?:dass|weil|ob|wenn|als|wie|wer|wen|was)$/u.test(lower[from]!);
      const group =
        (front.length === 2 || (front.length === 3 && describes(front[1]!))) &&
        isDeterminer(front[0]!)
          ? front.at(-1)!
          : undefined;
      const heads = group
        ? groupReadings(front[0]!, group).filter((r) => r.kase === "nom")
        : [];
      if (inverted) {
        if (!shared.some((r) => r.kase === "dat")) kase = "acc";
        id = "deCaseObject";
      } else if (
        k > from &&
        words[k]!.gap === " " &&
        (objectVerb.test(v) || /^(?:trägt|tragen)$/u.test(v)) &&
        ((pronoun.test(who) && k - 1 === from) ||
          // "Die Frau sieht ein Hund": only a verb for people as subjects
          (heads.length > 0 &&
            personWord(group!) &&
            (!groupReadings(front[0]!, group!).some((r) => r.kase === "acc") ||
              ownsOrUses.test(v)) &&
            // "Die Frau hat ein Hund gebissen" is right.
            (!personWord(noun.w) ||
              (/^(?:hat|haben|hatte|hatten)$/u.test(v) &&
                n === to &&
                /^k?ein/u.test(lower[i]!)))))
      ) {
        // "Ich habe meinem Sohn Geld gegeben": the person who receives it
        if (!shared.some((r) => r.kase === "dat")) kase = "acc";
        id = "deCaseObject";
      } else if (
        k > from &&
        k === i - 1 &&
        /^(?:ich|du|er|sie|wir|man)$/u.test(who) &&
        k - 1 === from &&
        dativeVerb.test(v) &&
        personWord(noun.w)
      ) {
        kase = "dat";
        id = "deDativeVerb";
      } else if (
        k === i - 1 &&
        /^(?:gehört|gehören|gefällt|gefallen|gefiel)$/u.test(v) &&
        heads.length > 0 &&
        !personWord(group!) &&
        personWord(noun.w)
      ) {
        kase = "dat";
        id = "deDativeVerb";
      }
    }
    // "mit meiner Mutter und die Kindern": the noun shows the same case.
    if (
      !kase &&
      (!shared.length ||
        forms.every((f) => f.cases.size === 1 && f.cases.has("dat"))) &&
      !joined &&
      /^(?:und|oder)$/u.test(before) &&
      lastGroup?.end === i - 2 &&
      !shared.some((r) => r.kase === lastGroup!.kase)
    ) {
      kase = lastGroup.kase;
      id = lastGroup.id;
    }
    // Wir sorgen uns um dem Kind: um without zu takes the accusative.
    if (!kase && before === "um" && !shared.length && !near.includes("zu")) {
      kase = "acc";
      id = "deCasePreposition";
    }
    // Er ist einen guten Lehrer.
    if (
      !kase &&
      !joined &&
      !prep &&
      number !== "many" &&
      personWord(noun.w) &&
      /^(?:ein|kein|mein|dein|sein|ihr|unser)en$/u.test(lower[i]!) &&
      !/^(?:und|oder|um|bis|pro|wie|als)$/u.test(before) &&
      verbs.some((v) => /^(?:bin|bist|ist|sind|war|waren)$/u.test(v)) &&
      !verbs.some((v) => objectVerb.test(v)) &&
      // "Ich bin nicht dumm oder wir suchten unseren Hund": the verb next to
      // the noun decides, and that is suchten.
      /^(?:bin|bist|ist|sind|war|waren)$/u.test(
        near
          .slice(0, i - from)
          .filter(
            (w) =>
              germanVerbForms(w).some(
                (r) => r[1] === "present" || r[1] === "past",
              ) || /^(?:bin|bist|ist|sind|war|waren)$/u.test(w),
          )
          .at(-1) ?? "ist",
      ) &&
      !germanVerbForms(near.at(-1)!).some((r) =>
        /^(?:participle|infinitive)$/u.test(r[1]),
      )
    ) {
      kase = "nom";
      id = "deCaseIs";
    }
    // Endings that fit one case only, whatever stands before them.
    if (!joined && !shared.length && !kase) {
      const w = lower[i]!;
      if (
        /^(?:dem|(?:kein|mein|dein|sein|ihr|unser|eur|ein|dies|jed)em)$/u.test(
          w,
        )
      )
        kase = "dat";
      else if (
        number === "many" &&
        /^(?:den|(?:kein|mein|dein|sein|ihr|unser|eur|dies)en)$/u.test(w) &&
        prep &&
        !verbs.some((v) => moves.test(v))
      )
        kase = "dat";
      else if (
        number === "many" &&
        /^(?:die|(?:kein|mein|dein|sein|ihr|unser|eur|dies)e)$/u.test(w)
      )
        kase = "nom";
      else if (
        number === "one" &&
        /^(?:kein|mein|dein|sein|ihr|unser|eur|ein)en$/u.test(w) &&
        !verbs.some((v) => dativeVerb.test(v)) &&
        // "mir und meinen Familie" asks for another case.
        (between.test(before) ||
          /^(?:nicht|doch|ich|er|wir|man|kein|dir|mir)$/u.test(before) ||
          germanVerbForms(before).some(
            (r) => r[1] === "present" || r[1] === "past",
          ))
      )
        kase = "acc";
      if (prep) id = "deCasePlace";
      // "in meinen Klasse" may be a place or a goal.
      if (kase === "acc" && prep) kase = undefined;
    }
    // die individuelle Lösungen: the plural always takes -en here.
    if (
      !joined &&
      shared.length > 0 &&
      adjectives.every((a) => /[^e]e$/u.test(a.w) && knownAdjective(a.w)) &&
      noun.w !== "Rechte" &&
      shared.every((r) => r.gender === "p") &&
      number === "many" &&
      /^(?:die|(?:kein|mein|dein|sein|ihr|unser|eur|dies)e)$/u.test(
        lower[i]!,
      ) &&
      !(lower[i] === "die" && /^\p{Lu}/u.test(words[i - 1]?.w ?? "") && i > 1)
    )
      for (const a of adjectives)
        if (/[^e]e$/u.test(a.w))
          found.push([a.at, a.at + a.w.length, a.w + "n", "deAdjectiveEnding"]);
    // mein neue Haus, dein altes Freund: ein, mein and unser show no gender, so
    // the adjective does.
    if (
      /^(?:k?ein|mein|dein|sein|unser|euer)$/u.test(lower[i]!) &&
      number === "one" &&
      !/^(?:wegen|trotz|während|statt|außer|gegenüber|seit)$/u.test(before) &&
      (!prep || kase === "acc") &&
      shared.length > 0 &&
      shared.every((r) => r.gender === shared[0]!.gender) &&
      (shared[0]!.gender === "n" ||
        (shared[0]!.gender === "m" &&
          !prep &&
          (i === from || kase === "nom") &&
          (kase === "nom" ||
            germanVerbForms(after).some((r) =>
              /^(?:present|past)$/u.test(r[1]),
            )))) &&
      // ein solide gebautes Rad; kein anderer; ein weniger heftiges Spiel
      (adjectives.length === 1 ||
        adjectives.every((a) => a.w.endsWith(adjectives[0]!.w.slice(-2)))) &&
      !adjectives.some(
        (a) =>
          /^(?:weniger|mehrere)$|^andere?r$/u.test(a.w) ||
          (/^kein$/u.test(lower[i]!) && /er$/u.test(a.w)),
      )
    )
      for (const a of adjectives) {
        const written =
          cutEnding(a.w) + (shared[0]!.gender === "n" ? "es" : "er");
        if (
          /[^e](?:e|es|er)$/u.test(a.w) &&
          written !== a.w &&
          knownAdjective(a.w)
        )
          found.push([a.at, a.at + a.w.length, written, "deAdjectiveEnding"]);
      }
    if (kase && (joined || prep || id === "deThereIs"))
      lastGroup = { end: n, kase, id };
    if (!kase) continue;
    if (shared.some((r) => r.kase === kase)) {
      // Dativartikel und Nomen können stimmen, obwohl das flektierte
      // Adjektiv falsch ist. Nur eindeutige Dativobjekte (ein Adjektiv)
      // korrigieren; erweiterte Attribute nicht umdeuten.
      if (
        (joined ||
          (id === "deDativeVerb" && adjectives.length === 1 && n === to)) &&
        shared.every((r) => r.gender !== "p")
      )
        for (const a of adjectives) {
          const written = cutEnding(a.w) + "en";
          if (
            written !== a.w &&
            (joined ? /em$/u.test(a.w) : /e[nmrs]?$/u.test(a.w)) &&
            knownAdjective(a.w)
          )
            found.push([a.at, a.at + a.w.length, written, "deAdjectiveEnding"]);
        }
      continue;
    }
    // den Reise: with one letter less the group is right.
    if (!shared.length && !joined && /e$/u.test(noun.w)) {
      const g = genderOfNoun(noun.w.slice(0, -1));
      if (g && determinerIn(det.w, g, kase) === lower[i]) continue;
    }
    // "in dem Fächer", "mit einem Kinder": one or several?
    if (
      number === "many" &&
      (joined ||
        /^(?:dem|das|ein|eine[nmr]?|jede[nmrs]?|\p{L}+em)$/u.test(lower[i]!))
    )
      continue;
    // Which number does the learner mean? The noun decides, then the article.
    const numbers = new Set(
      shared
        .filter((r) => r.kase !== "gen")
        .map((r) => (r.gender === "p" ? "many" : "one")),
    );
    const hinted =
      /^(?:ein|eine|einen|einem|einer|dem|das|jede[nmrs]?|(?:mein|dein|sein|ihr|unser)e[mr])$/u.test(
        lower[i]!,
      ) || joined
        ? "one"
        : undefined;
    // "von ihren Mitarbeiter", "für ihren ganzen Leben": one or several?
    if (
      !number &&
      /^(?:den|(?:kein|mein|dein|sein|ihr|unser|eur|dies)en)$/u.test(lower[i]!)
    )
      continue;
    if (
      !number &&
      adjectives.some((a) => !/en$/u.test(a.w)) &&
      /^(?:die|(?:kein|mein|dein|sein|ihr|unser|eur|dies)e)$/u.test(lower[i]!)
    )
      continue;
    // von ihrer Kunden: ihrem or ihren? Kunden is one form for both.
    if (
      !number &&
      /er$/u.test(lower[i]!) &&
      forms.some((f) => f.gender === "p") &&
      forms.some((f) => f.gender === "m") &&
      nounIn(noun.w, "p", "dat") === noun.w
    )
      continue;
    const many = number ?? (numbers.size === 1 ? [...numbers][0] : hinted);
    if (!many) continue;
    // "mit den Nachbar": one neighbour or several
    if (
      kase === "dat" &&
      /^(?:den|(?:kein|mein|dein|sein|ihr|unser|eur|dies)en)$/u.test(
        lower[i]!,
      ) &&
      number === "one" &&
      nounIn(noun.w, "m", "dat") !== noun.w
    )
      continue;
    const genders = new Set(
      forms
        .map((f) => f.gender)
        .filter((g) => (g === "p") === (many === "many")),
    );
    if (genders.size !== 1) continue;
    const gender = [...genders][0] as NounGroupGender;
    let target = determinerIn(joined ? "der" : det.w, gender, kase);
    if (!target) continue;
    const nounTo = nounIn(noun.w, gender, kase);
    // Wrong only in the noun: "mit den Kinder"
    const edits: CaseEdit[] = [];
    const cap = (w: string, model: string) =>
      /^\p{Lu}/u.test(model) ? w[0]!.toUpperCase() + w.slice(1) : w;
    if (joined) {
      const short = contraction(prep, target);
      if (short === lower[i]) {
        // im Büchern: the number does not fit im
        if (gender === "p") continue;
      }
      const written =
        noun.w === "Arbeit" && /^(?:in|an)$/u.test(prep)
          ? "bei der"
          : (short ?? `${prep} ${target}`);
      if (written !== lower[i])
        edits.push([
          det.at,
          det.at + det.w.length,
          cap(written, det.w),
          gender === "f" || gender === "p" ? "deShortArticle" : id,
        ]);
    } else if (target !== lower[i]) {
      const short =
        /^(?:der|die|das|den)$/u.test(lower[i]!) &&
        /^(?:zu|von|bei)$/u.test(prep)
          ? contraction(prep, target)
          : undefined;
      if (short) {
        const p = words[i - 1]!;
        edits.push([p.at, det.at + det.w.length, cap(short, p.w), id]);
      } else {
        target = cap(target, det.w);
        edits.push([det.at, det.at + det.w.length, target, id]);
      }
    }
    for (const a of adjectives) {
      const ending = adjectiveEnding(
        joined ? target : target.toLowerCase(),
        gender,
        kase,
      );
      const written = cutEnding(a.w) + ending;
      if (written !== a.w && knownAdjective(a.w))
        edits.push([a.at, a.at + a.w.length, written, "deAdjectiveEnding"]);
    }
    // "die kleinen Betrieben zugutekommt": the noun is right, the article is not.
    if (
      nounTo !== noun.w &&
      kase !== "dat" &&
      !prep &&
      nounIn(noun.w, "p", "dat") === noun.w &&
      verbs.some((w) =>
        /^(?:ge)?(?:zugute|hilf|helf|half|holf|dank|gehör|gefall|gefäll|gefiel|schad|dien|folg|nütz|fehl|entsprech|entsprich|begegn|vertrau|gratulier|widersprech|widersprich|zustimm)/u.test(
          w,
        ),
      )
    )
      continue;
    if (nounTo !== noun.w)
      edits.push([
        noun.at,
        noun.at + noun.w.length,
        nounTo,
        kase === "dat" ? "deDativePlural" : "dePluralForm",
      ]);
    found.push(...edits);
  }

  // Nouns without a determiner
  for (let i = 0; i < words.length; i++) {
    const noun = words[i]!;
    if (!/^\p{Lu}\p{Ll}+$/u.test(noun.w) || /^[-/*&+]/u.test(noun.gap))
      continue;
    if (noun.gap === " " && /^\p{Lu}/u.test(words[i + 1]?.w ?? "")) continue;
    if (i === 0) continue;
    let k = i - 1;
    if (words[k]!.gap !== " ") continue;
    const long = /^lange$/u.test(words[k]!.w) && onlyNumber(noun.w) === "many";
    if (
      (describes(words[k]!.w) || long) &&
      k > 0 &&
      words[k - 1]!.gap === " " &&
      !several.test(words[k]!.w) &&
      !(
        objectVerb.test(words[k]!.w) &&
        /^(?:ich|du|er|sie|wir|man)$/u.test(lower[k - 1]!)
      )
    )
      k--;
    const before = lower[k]!;
    const beforeThat = k > 0 && words[k - 1]!.gap === " " ? lower[k - 1]! : "";
    const adjective = k < i - 1 ? words[i - 1]! : undefined;
    // viele Mensch, zwei Buch
    if (
      several.test(before) ||
      (/^\d{1,3}$/u.test(before) &&
        +before > 1 &&
        /^(?:mit|für|nur|noch|etwa|fast|sind|gibt|es|wir|ich|und)$|^(?:hab|hat|kauf|seh|brauch|nehm|bestell)/u.test(
          beforeThat,
        ))
    ) {
      const forms = nounForms(noun.w);
      if (!forms.length) continue;
      const governed =
        dativePreposition.test(beforeThat) || /^seit$/u.test(beforeThat);
      const one = onlyNumber(noun.w) === "one";
      // "für viele frischen Wind", "Freund:innen"
      if (adjective && /(?:en|er|em)$/u.test(adjective.w) && one) continue;
      if (/^[:*_(]/u.test(noun.gap)) continue;
      const wanted: NounCase = governed ? "dat" : "nom";
      if (
        one &&
        !measure.test(noun.w) &&
        listedPlural(noun.w) &&
        !eitherPreposition.test(beforeThat)
      ) {
        if (
          /^\d+$/u.test(before) &&
          noun.gap !== " " &&
          !/^[.!?,]/u.test(noun.gap)
        )
          continue;
        // die viele Arbeit
        if (
          /^(?:die|der|den|das|dem|ein|eine[nmr]?|mit|nach|kapitel|seite|nummer)$/u.test(
            beforeThat,
          )
        )
          continue;
        // "viel Arbeitslosigkeit", but "viele Möglichkeiten"
        if (uncountable.test(noun.w)) {
          if (before === "viele" && !adjective)
            found.push([
              words[k]!.at,
              words[k]!.at + before.length,
              /^V/u.test(words[k]!.w) ? "Viel" : "viel",
              "deMuch",
            ]);
          continue;
        }
        if (eitherWay.test(noun.w)) continue;
        const many = pluralOf(noun.w)!;
        found.push([
          noun.at,
          noun.at + noun.w.length,
          nounIn(many, "p", wanted),
          "dePluralAfterNumber",
        ]);
      } else if (
        /^viele$/u.test(before) &&
        !governed &&
        onlyNumber(noun.w) === "many"
      ) {
        // viele Freunden
        const nominal = nounIn(noun.w, "p", "nom");
        if (nominal !== noun.w && !forms.some((f) => f.cases.has("nom"))) {
          // vor viele Jahren, in viele Ländern: the noun shows the dative
          if (
            /^(?:vor|in|an|auf|unter|zwischen|neben|hinter)$/u.test(beforeThat)
          ) {
            found.push([
              words[k]!.at,
              words[k]!.at + before.length,
              "vielen",
              "deCasePlace",
            ]);
            continue;
          }
          if (
            /^da(?:zu|von|mit|bei)$/u.test(beforeThat) ||
            noun.w === "Gründen"
          )
            continue;
          if (adjective && /en$/u.test(adjective.w))
            found.push([
              adjective.at,
              adjective.at + adjective.w.length,
              adjective.w.slice(0, -1),
              "deAdjectiveEnding",
            ]);
          found.push([
            noun.at,
            noun.at + noun.w.length,
            nominal,
            "dePluralForm",
          ]);
        }
      } else if (
        !governed &&
        !/^(?:Jahren|Monaten|Wochen|Tagen|Stunden|Minuten)$/u.test(noun.w) &&
        !eitherPreposition.test(beforeThat) &&
        onlyNumber(noun.w) === "many" &&
        !forms.some((f) => f.cases.has("nom"))
      ) {
        const from = clauseFrom(i);
        const at = lower.slice(from, k).findIndex((w) => objectVerb.test(w));
        if (
          at >= 0 &&
          !lower
            .slice(from, k)
            .some(
              (w) =>
                dativePreposition.test(w) ||
                eitherPreposition.test(w) ||
                contracted.has(w as "im"),
            )
        )
          found.push([
            noun.at,
            noun.at + noun.w.length,
            nounIn(noun.w, "p", "acc"),
            "dePluralForm",
          ]);
      }
      continue;
    }
    // Artikeln und Büchern after a verb with a direct object: both change.
    const last = found.at(-1);
    if (
      /^(?:und|oder)$/u.test(lower[i - 1]!) &&
      last?.[3] === "dePluralForm" &&
      i > 1 &&
      last[1] === words[i - 2]!.at + words[i - 2]!.w.length &&
      onlyNumber(noun.w) === "many" &&
      nounForms(noun.w).every((f) => f.cases.has("dat") && f.cases.size === 1)
    ) {
      found.push([
        noun.at,
        noun.at + noun.w.length,
        nounIn(noun.w, "p", "acc"),
        "dePluralForm",
      ]);
      continue;
    }
    // Ärzte oder Lehrern: one case for both
    const other = words[i - 2];
    if (
      /^(?:und|oder)$/u.test(lower[i - 1]!) &&
      other &&
      /^\p{Lu}\p{Ll}+$/u.test(other.w) &&
      other.gap === " " &&
      onlyNumber(noun.w) === "many" &&
      onlyNumber(other.w) === "many" &&
      nounForms(noun.w).every(
        (f) => f.cases.has("dat") && f.cases.size === 1,
      ) &&
      nounForms(other.w).every((f) => !f.cases.has("dat")) &&
      !/^(?:mit|von|bei|aus|nach|zu)$/u.test(lower[i - 3] ?? "") &&
      !/^(?:mit|von|bei|aus|nach|zu)$/u.test(lower[i - 4] ?? "")
    ) {
      found.push([
        noun.at,
        noun.at + noun.w.length,
        nounIn(noun.w, "p", "nom"),
        "dePluralForm",
      ]);
      continue;
    }
    // in arabischen Länder: -en without an article is the dative plural.
    if (
      adjective &&
      eitherPreposition.test(before) &&
      /en$/u.test(adjective.w) &&
      // "in dieselben Flüsse" is the accusative; "unter anderen" stands for
      // "unter anderem".
      !/^(?:dieselben|diejenigen)$/u.test(adjective.w) &&
      !(before === "unter" && adjective.w === "anderen") &&
      knownAdjective(adjective.w) &&
      onlyNumber(noun.w) === "many" &&
      !nounForms(noun.w).some((f) => f.cases.has("dat")) &&
      /^(?:in|an|auf|vor|unter|bei|seit|zwischen)$/u.test(before) &&
      !/^(?:und|oder|bzw)$/u.test(lower[i + 1] ?? "")
    ) {
      found.push([
        noun.at,
        noun.at + noun.w.length,
        nounIn(noun.w, "p", "dat"),
        "deDativePlural",
      ]);
      continue;
    }
    // mit freundliche Nachbarn, mit große Freude
    if (
      adjective &&
      /^(?:mit|von|bei|aus)$/u.test(before) &&
      /[^e]e$/u.test(adjective.w) &&
      !germanVerbForms(adjective.w).some((r) => r[1] === "present") &&
      !/^(?:mal|pro|je)$/u.test(beforeThat)
    ) {
      const fits = nounForms(noun.w).filter(
        (f) => !f.rare && f.cases.has("dat"),
      );
      const one =
        onlyNumber(noun.w) === "one" ? genderOfNoun(noun.w) : undefined;
      // mit ganze Familie: an article may be missing as well.
      if ((one && !mass.test(noun.w)) || !knownAdjective(adjective.w)) continue;
      const end = one
        ? adjectiveEnding(undefined, one, "dat")
        : fits.some((f) => f.gender === "p")
          ? "en"
          : undefined;
      if (end) {
        found.push([
          adjective.at,
          adjective.at + adjective.w.length,
          cutEnding(adjective.w) + end,
          "deAdjectiveEnding",
        ]);
        continue;
      }
    }
    if (onlyNumber(noun.w) !== "many") continue;
    // "für guten Gründen" needs aus; "für neuen Jahren" is one year.
    if (/spielen$/u.test(noun.w)) continue;
    if (/^(?:Gründen|Jahren|Monaten|Wochen|Tagen|Stunden)$/u.test(noun.w))
      continue;
    const forms = nounForms(noun.w);
    const nominal = forms.some((f) => f.cases.has("nom"));
    const dative = forms.some((f) => f.cases.has("dat"));
    const put = (kase: NounCase, id: GermanEverydayError) => {
      if (adjective) {
        const written =
          cutEnding(adjective.w) + adjectiveEnding(undefined, "p", kase);
        if (written !== adjective.w && knownAdjective(adjective.w))
          found.push([
            adjective.at,
            adjective.at + adjective.w.length,
            written,
            "deAdjectiveEnding",
          ]);
      }
      found.push([
        noun.at,
        noun.at + noun.w.length,
        nounIn(noun.w, "p", kase),
        id,
      ]);
    };
    // für Kindern, mit Kinder
    if (accusativePreposition.test(before) && beforeThat !== "was" && !nominal)
      put("acc", "dePluralForm");
    else if (
      /^(?:mit|von|bei|aus|nach|zu)$/u.test(before) &&
      !dative &&
      !/^(?:und|oder|bzw)$/u.test(lower[i + 1] ?? "")
    ) {
      if (!/^(?:von|zu|nach|bei|aus)$/u.test(before) || !/^\s*$/u.test(""))
        put("dat", "deDativePlural");
    } else if (
      !nominal &&
      adjective &&
      /[^e]e$/u.test(adjective.w) &&
      (long || !germanVerbForms(adjective.w).some((r) => r[1] === "present")) &&
      before !== "zu" &&
      !dativePreposition.test(before) &&
      !eitherPreposition.test(before) &&
      !isDeterminer(before) &&
      !/^(?:seit|außer|gegenüber|trotz|wegen|ab|seite|nummer)$/u.test(before) &&
      !contracted.has(before as "im") &&
      (/^(?:und|oder|auch|gern|gerne|noch|schon|nur|ich|er|sie|wir|du|man|heute|gestern|dort|hier|oft|immer|manchmal|sehr|dann|jetzt|es|gibt)$/u.test(
        before,
      ) ||
        germanVerbForms(before).length > 0)
    ) {
      // Sie schreibt lange Briefen.
      put("acc", "dePluralForm");
    } else if (
      before === "über" &&
      !nominal &&
      (/^(?:Bücher|Buch|Film|Filme|Artikel|Bericht|Text|Vortrag|Gespräch|Diskussion|Informationen|Geschichte|Geschichten|Witze)$/u.test(
        words[k - 1]?.w ?? "",
      ) ||
        lower
          .slice(clauseFrom(i), k)
          .some(
            (w) =>
              fixedPair[2]![1].test(w) ||
              /^(?:les|lies|schreib|erzähl|wiss|weiß|informier)/u.test(w),
          ))
    ) {
      // Bücher über Tieren
      put("acc", "dePluralForm");
    } else if (!nominal) {
      // Ich esse gern Äpfeln.
      let v = k;
      while (v > 0 && between.test(lower[v]!) && words[v - 1]!.gap === " ") v--;
      if (
        v > 0 &&
        ((objectVerb.test(lower[v]!) &&
          /^(?:ich|du|er|sie|wir|man)$/u.test(lower[v - 1]!)) ||
          // Abends sehen wir Filmen.
          (objectVerb.test(lower[v - 1]!) &&
            /^(?:ich|du|er|wir|man)$/u.test(lower[v]!))) &&
        /^\s*(?:$|[.!?,])/u.test(noun.gap)
      )
        put("acc", "dePluralForm");
    }
  }
  return found;
}
