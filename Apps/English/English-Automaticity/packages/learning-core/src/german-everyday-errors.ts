import { memoryPreposition } from "./preposition-roles";
import { matchesOf } from "./rule-matches";
import { verbsLast } from "./verbs-last";
import { onlyInfinitive } from "./doubtful-changes";
import { germanCaseErrors, type CaseEdit } from "./german-case-errors";
import {
  germanEverydayNote,
  type GermanEverydayError,
} from "./german-everyday-explanations";
import {
  adjectiveEnding,
  determinerIn,
  genderOfNoun,
  nounForms,
  nounIn,
  onlyNumber,
  type NounGroupGender,
} from "./german-noun-group";
import { personWord } from "./german-subjects";
import { irregularParticiples } from "./german-participles";
import { regularPastSlip } from "./german-past-slips";
import { germanThirdPerson, germanVerbForms } from "./german-verb-table";
import type { WritingIssue } from "./writing-rules";

// Frequent errors of learners of German, each in a frame that leaves one
// reading. Only ungraded writing advice uses these rules.
type Support = "fa" | "de" | "en";
type Match = RegExpExecArray & {
  groups: Record<string, string>;
  indices: { groups: Record<string, [number, number]> };
};
type Put = (
  group: string,
  replacement: string,
  id: GermanEverydayError,
) => void;
type Rule = readonly [RegExp, (m: Match, put: Put, s: string) => void];
const rx = (source: string, flags = "diu") => new RegExp(source, flags);

const stop = "(?=\\s*(?:$|[.!?]))";
const clauseEnd = "(?=\\s*(?:$|[.,;:!?)]))";
const start = "(?:^|[,;:] (?:und |aber |denn |oder )?|\\b(?:und|aber|denn) )";
const time =
  "(?:(?:heute|gestern|morgen|jetzt|oft|immer|auch|noch|schon|gern|gerne|sehr|leider|dann|hier|dort|nicht|nie|manchmal|bald|wieder|nur|bitte) )";
const person =
  "(?:Mutter|Vater|Schwester|Bruder|Tochter|Sohn|Frau|Mann|Freund|Freundin|Oma|Opa|Tante|Onkel|Lehrer|Lehrerin|Nachbar|Nachbarin|Chef|Chefin|Kollege|Kollegin|Cousin|Cousine|Großmutter|Großvater|Eltern|Kinder)";
const own =
  "(?:mein|dein|sein|ihr|unser|euer|meine|deine|seine|ihre|unsere|eure|der|die)";
const name =
  "(?:Anna|Ali|Ben|Clara|Daniel|David|Emma|Eva|Felix|Hans|Jan|Jonas|Julia|Karl|Klaus|Lea|Lena|Lisa|Lukas|Maria|Marie|Markus|Martin|Max|Mia|Michael|Mina|Nina|Nora|Omar|Otto|Paul|Peter|Sara|Sarah|Simon|Sophie|Stefan|Thomas|Tim|Tom|Vera)";
const male = new Set(
  "Ali Ben Daniel David Felix Hans Jan Jonas Karl Klaus Lukas Markus Martin Max Michael Omar Otto Paul Peter Simon Stefan Thomas Tim Tom".split(
    " ",
  ),
);
const city =
  "(?:Berlin|Hamburg|München|Köln|Frankfurt|Stuttgart|Düsseldorf|Leipzig|Dresden|Bremen|Hannover|Nürnberg|Bonn|Wien|Salzburg|Graz|Linz|Zürich|Basel|Bern|Genf|Paris|London|Rom|Madrid|Prag|Istanbul|Moskau|Warschau|Athen|Deutschland|Österreich|Frankreich|Italien|Spanien|Polen|England|Griechenland|Portugal|Belgien|Dänemark|Schweden|Norwegen|Europa|Amerika|Afrika|Asien|Indien|China|Japan|Kanada|Ägypten|Marokko|Russland)";
const day = "(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)";
const season =
  "(?:Sommer|Winter|Frühling|Herbst|Januar|Februar|März|April|Juni|Juli|August|September|Oktober|November|Dezember)";
const language =
  "(?:deutsch|englisch|französisch|spanisch|italienisch|russisch|türkisch|arabisch|persisch|polnisch|chinesisch|japanisch)";
const cap = (from: string, to: string) =>
  /^\p{Lu}/u.test(from) ? to[0]!.toUpperCase() + to.slice(1) : to;
const verbIs = (word: string, ...kinds: string[]) =>
  germanVerbForms(word).some((r) => kinds.includes(r[1]));

const participles = new Map(irregularParticiples);
const plainPrefix = /^(?:be|ver|er|ent|zer|miss)/u;
/** The participle of the verbs named in the rules below. */
const participleOf = (verb: string): string => {
  const strong = participles.get(verb);
  if (strong) return strong;
  const inner = plainPrefix.exec(verb)?.[0];
  if (inner) {
    const base = participles.get(verb.slice(inner.length));
    if (base) return inner + base.slice(2);
  }
  const stem = verb.replace(/e?n$/u, "");
  const end = /(?:[dt]|(?:ch|[^aeiouhlrmnäöü])[mn])$/u.test(stem) ? "et" : "t";
  return (/ieren$/u.test(verb) || inner ? "" : "ge") + stem + end;
};
/** Verbs whose perfect always takes haben. */
const withHaben =
  "(?:gegessen|getrunken|gekauft|gelesen|geschrieben|gesehen|gemacht|gelernt|gearbeitet|geschlafen|gespielt|gekocht|gehört|gesprochen|getroffen|besucht|gefunden|telefoniert|studiert|gewartet|gelacht|gesucht|gefragt|gesagt|gebraucht|bezahlt|bestellt|geputzt|gewaschen|gefrühstückt|geduscht|ferngesehen|eingekauft|gegeben|genommen|verstanden|vergessen|gekannt|gedacht|gefeiert)";
const dependentInfinitive =
  "(?:lernen|kaufen|lesen|schreiben|machen|arbeiten|kochen|spielen|essen|trinken|schlafen|sprechen|finden|verstehen|besuchen|bezahlen|helfen|gehen|kommen|fahren|reisen|leben|wohnen|üben|sehen|hören|treffen|singen|tanzen|schwimmen|laufen|bleiben|sagen|fragen|suchen|bekommen|verbessern|sparen|warten|studieren|werden|haben|sein)";
const thing =
  "(?:Auto|Buch|Geschenk|Foto|Bild|Brief|Kuchen|Paket|Blume|Karte|Handy|Fahrrad|Tasche|Tipp|Rat|Ball|Schlüssel|Kette|Ring|Uhr|Kleid|Hund|Katze|Computer|E-Mail|Nachricht|Postkarte|Geld|Blumen|Bücher|Fotos|Zimmer|Wohnung|Haus|Stadt|Weg|Frage|Antwort|Geschichte|Aufgabe)";

const comparatives: Readonly<Record<string, string>> = {
  groß: "größer",
  klein: "kleiner",
  alt: "älter",
  jung: "jünger",
  schnell: "schneller",
  langsam: "langsamer",
  schön: "schöner",
  teuer: "teurer",
  billig: "billiger",
  lang: "länger",
  kurz: "kürzer",
  warm: "wärmer",
  kalt: "kälter",
  gut: "besser",
  schwer: "schwerer",
  leicht: "leichter",
  einfach: "einfacher",
  schwierig: "schwieriger",
  interessant: "interessanter",
  wichtig: "wichtiger",
  hoch: "höher",
  stark: "stärker",
  schwach: "schwächer",
  ruhig: "ruhiger",
  laut: "lauter",
  gesund: "gesünder",
  klug: "klüger",
  freundlich: "freundlicher",
  modern: "moderner",
  bequem: "bequemer",
  hell: "heller",
  dunkel: "dunkler",
  sauber: "sauberer",
  reich: "reicher",
  arm: "ärmer",
  lustig: "lustiger",
  gefährlich: "gefährlicher",
  günstig: "günstiger",
  nett: "netter",
};
const quality = `(?:${Object.keys(comparatives).join("|")})`;
const state =
  "(?:müde|krank|gesund|glücklich|traurig|hungrig|durstig|verheiratet|zufrieden|nervös|sicher|fertig|allein|alt|jung|reich|arm|groß|klein|gut|schlecht|schön|teuer|billig|schwer|leicht|einfach|schwierig|interessant|langweilig|wichtig|richtig|falsch|kalt|warm|heiß|laut|ruhig|freundlich|nett|böse|pünktlich|geduldig|faul|fleißig)";

/** What a thing can be; "Der Frau ist kalt" is right, so no feeling here. */
const thingState =
  "(?:klein|groß|schön|neu|alt|teuer|billig|sauber|schmutzig|hell|dunkel|ruhig|laut|modern|kaputt|offen|geschlossen|voll|leer|lang|kurz|rot|blau|grün|schwarz|weiß|interessant|langweilig|schwer|leicht|einfach|schwierig|wichtig|gut|schlecht|fertig|lecker|gemütlich|gefährlich)";
const separated =
  /^(?:ab|an|auf|aus|ein|mit|vor|zurück|weg|fern|los|nach|statt|teil|vorbei|zusammen|kennen)/u;
/** abfährt: ab + fährt. ladet, fahrt and schlaft become the right form too. */
function separable(word: string, many: boolean, who: string) {
  const prefix = separated.exec(word)?.[0];
  if (!prefix) return;
  const rest = word.slice(prefix.length);
  if (rest.length < 3) return;
  const forms = germanVerbForms(rest).filter(
    (r) => !/^ge/u.test(r[0]) || /^ge(?:hen|ben)$/u.test(r[0]),
  );
  const now = forms.filter((r) => r[1] === "present");
  // The whole word has to be a verb with this prefix.
  if (
    !now.length ||
    !germanVerbForms(word).some((r) => r[0].startsWith(prefix))
  )
    return;
  const verb = now[0]![0];
  if (
    !/^(?:fahren|kommen|fliegen|gehen|kaufen|rufen|laden|stehen|fangen|holen|räumen|machen|nehmen|sehen|bringen|hören|ziehen|steigen|schlafen|geben|waschen|bereiten|stellen|passen|lesen|probieren|füllen|melden|legen|schauen|packen|arbeiten|lernen|finden|ruhen)$/u.test(
      verb,
    )
  )
    return;
  if (many)
    return now.some((r) => r[2] === "many")
      ? { prefix, verb: rest }
      : undefined;
  if (/^ich$/iu.test(who))
    return /e$/u.test(rest) ? { prefix, verb: rest } : undefined;
  if (/^du$/iu.test(who))
    return now.some((r) => r[2] === "du") ? { prefix, verb: rest } : undefined;
  const right = germanThirdPerson(verb);
  if (!right || !/t$/u.test(rest)) return;
  return { prefix, verb: right };
}
const several = (who: string) =>
  /^(?:wir|die .*|meine Eltern|.* und .*)$/iu.test(who);

const hasFinite = (part: string) =>
  part
    .split(/[^\p{L}]+/u)
    .some(
      (w) =>
        /^\p{Ll}/u.test(w) &&
        !/^(?:sein|ihre?|meine?|deine?|seine?|eine?|gut|am|im|sehr|laut|weit)$/u.test(
          w,
        ) &&
        verbIs(w, "present", "past", "hypothetical") &&
        !verbIs(w, "infinitive", "participle"),
    );
const awaited =
  /^(?:Bus|Zug|Brief|Anruf|Antwort|Nachricht|Termin|Tag|Moment|Sommer|Winter|Frühling|Ergebnis|Taxi|Paket|E-Mail|Einladung|Entscheidung|Urlaub|Besuch|Regen|Frage|Hilfe|Lösung)$/u;
/** Object of a verb with a fixed preposition, not the place of the action. */
const spot =
  /^(?:Bahnhof|Parkplatz|Platz|Straße|Haltestelle|Hof|Balkon|Terrasse|Bank|Treppe|Flughafen|Arbeit|Party|Markt|Marktplatz|Tisch|Boden|Dach|Weg|Seite|Stuhl|Sofa|Bett|Insel|Land|Wiese|Spielplatz|Schiff|Schule|Universität|Uni|Tür|Eingang|Ecke|Ampel|Kreuzung|Ende|Stelle|Ort|Punkt|Tag|Abend|Morgen|Nachmittag|Wochenende|Fenster|Strand|See|Meer|Fluss|Wand|Tafel|Computer|Telefon|Handy|Toilette|Station|Messe|Konferenz|Hochzeit|Feier|Gang|Flur|Baum|Grenze|Bühne|Rückweg|Heimweg)$/u;

const coming =
  /(?:^|[^\p{L}])(?:morgen|übermorgen|bald|schon|nächste[mnrs]?|kommende[mnrs]?|heute Abend|am \p{Lu}\p{Ll}+(?:tag|abend|mittwoch))(?!\p{L})/iu;
const visitTime = `(?:gestern|heute|oft|schon|nie|wieder|auch|noch|nicht|letzte Woche|letzten (?:Monat|${day})|letztes Jahr|am ${day})`;
const visitSubject =
  "(?:ich habe|du hast|(?:er|sie|man) hat|(?:wir|sie) haben|ihr habt)";
const visitQuestion =
  "(?:habe ich|hast du|hat (?:er|sie|man)|haben (?:wir|sie)|habt ihr)";
const visitPlace = `(?:in ${city}|im Krankenhaus|zu Hause|in der Schule)`;
const accusative = (p: string) =>
  ({ dir: "dich", mir: "mich", ihm: "ihn" })[p.toLowerCase()]!;

const rules: readonly Rule[] = [
  // Mein Bruder und ich gehe
  [
    rx(
      `${start}(?<a>${own} ${person}|${name}) und (?<b>ich|du|er|${own} ${person}|${name}) (?<v>\\p{Ll}+)\\b(?!,)`,
    ),
    (m, put, s) => {
      const { v, b } = m.groups as { v: string; b: string };
      const forms = germanVerbForms(v).filter((r) => r[1] === "present");
      if (!forms.length || forms.some((r) => r[2] === "many")) return;
      if (/^(?:du|er)$/iu.test(b) && !/^(?:ist|hat|geht|kommt)$/u.test(v)) {
        // "Mein Vater und du geht" is right in spoken use (ihr geht).
        if (/^du$/iu.test(b)) return;
      }
      if (new RegExp(`^${name}$`, "u").test(b) && /^(?:ist|war)$/u.test(v))
        return;
      const verb = forms[0]![0];
      const many = verb === "sein" ? "sind" : verb;
      if (forms.some((r) => r[0] !== verb)) return;
      // "Mein Vater ist da und meine Mutter kommt": the first group has a verb
      if (
        /[,;:]/u.test(s.slice(0, m.index + 1)) &&
        /\bund $/u.test(m[0].slice(0, 5))
      )
        return;
      put("v", many, "deVerbTwoSubjects");
    },
  ],
  // Er ist einen Kuchen gegessen. Ich bin gut geschlafen.
  [
    rx(
      `${start}(?:(?<s>ich|du|er|wir) (?<v>bin|bist|ist|sind)|(?<w>bin|bist|ist|sind) (?:ich|du|er|wir)) (?<o>[^.!?,;:]*?)\\b(?<p>${withHaben})${clauseEnd}`,
    ),
    (m, put) => {
      const { o, p } = m.groups as { o: string; p: string };
      const v = m.groups.v ?? m.groups.w!;
      // "Er ist gut besucht", "Ich bin angesprochen worden", "Wir sind von … eingeladen"
      if (/\b(?:und|oder)\b/u.test(o) || /\bge\p{Ll}+(?:t|en)\b/u.test(o))
        return;
      if (
        /\b(?:von|vom|durch|zu|gern|gerne|genug|worden|es|das|gut|nie|viel|oft|schlecht|sehr|wenig|schon)\b/iu.test(
          o,
        ) &&
        !/^(?:geschlafen|gearbeitet|gelernt|gespielt|telefoniert|studiert|gewartet|gelacht|gefrühstückt|geduscht|ferngesehen|eingekauft)$/u.test(
          p,
        )
      )
        return;
      const object =
        /\b(?:einen|den|ein|eine|das|die|viel|kein|keinen|keine|mein|meinen|meine)\s+(?:\p{Ll}+\s+)?\p{Lu}/u.test(
          o,
        );
      const alone =
        /^(?:geschlafen|gearbeitet|gelernt|gespielt|telefoniert|studiert|gewartet|gelacht|gefrühstückt|ferngesehen|eingekauft)$/u.test(
          p,
        );
      if (!object && !alone) return;
      if (/^gelernt$/u.test(p) && !object) return;
      put(
        m.groups.v ? "v" : "w",
        cap(
          v,
          { bin: "habe", bist: "hast", ist: "hat", sind: "haben" }[
            v.toLowerCase()
          ]!,
        ),
        "dePerfectHaben",
      );
    },
  ],
  // Ich habe das nicht verstehen.
  [
    rx(
      `^(?:(?:ich|du|er|sie|wir|ihr|man|${own} ${person}|${name}) (?:habe|hast|hat|haben|habt)|(?:gestern|heute|dann|am \\p{L}+) (?:habe|hast|hat|haben|habt) (?:ich|du|er|sie|wir|ihr|man)) (?<o>[^.!?,;:]*?)\\b(?<v>verstehen|studieren|kaufen|schreiben|machen|lernen|arbeiten|kochen|spielen|besuchen|bezahlen|telefonieren|finden|trinken|sprechen|treffen|essen|lesen|sehen|schlafen|bestellen|suchen|fragen|sagen|feiern|putzen|reparieren|erzählen|erklären|antworten)(?=\\s*(?:$|[.!?]|, (?:warum|wie|dass|wo|was|wann|wer)\\b))`,
    ),
    (m, put) => {
      const { o, v } = m.groups as { o: string; v: string };
      if (/^\p{Lu}/u.test(v)) return;
      if (
        /\b(?:zu|um|Lust|Zeit|Angst|Idee|Recht|Pflicht|gut|leicht|Plan|Problem|nichts|etwas|viel|gehen|kommen|lassen|sehen|hören|helfen|lernen|wollen|müssen|können|sollen|dürfen|und|oder)\b/iu.test(
          o,
        )
      )
        return;
      // Bei sehen ist der Ersatzinfinitiv üblich: „den Mann tanzen
      // sehen“. Nur eine einfache Objektgruppe mit Zeitangabe belegt
      // das fehlende Partizip; unbekannte Verben bleiben unangetastet.
      if (
        v === "sehen" &&
        !/^(?:(?:gestern|heute|schon|eben|gerade|dort|hier|noch|nicht|nie) ){0,3}(?:den|die|das|einen|eine|ein|meinen|meine|mein) (?:\p{Ll}+en )?\p{Lu}\p{Ll}+(?: (?:gestern|heute|schon|eben|gerade|dort|hier|noch|nicht|nie)){0,3} $/u.test(
          o,
        )
      )
        return;
      put("v", participleOf(v), "dePerfectParticiple");
    },
  ],
  // Im Nebensatz steht das Partizip vor dem gebeugten Hilfsverb.
  // Nur eine klar abgegrenzte Objektgruppe, kein Ersatzinfinitiv.
  [
    rx(
      "(?:^|, )(?:weil|dass|obwohl|nachdem|wenn) (?:ich|du|er|sie|wir|ihr|man) (?:(?:gestern|heute|schon|eben|gerade|dort|hier|noch|nicht|nie) ){0,3}(?:den|die|das|einen|eine|ein|meinen|meine|mein) (?:\\p{Ll}+en )?\\p{Lu}\\p{Ll}+ (?:(?:gestern|heute|schon|eben|gerade|dort|hier|noch|nicht|nie) ){0,3}(?<v>verpassen) (?:habe|hast|hat|haben|habt|hatte|hatten)(?=\\s*(?:$|[,.!?]))",
    ),
    (_, put) => put("v", "verpasst", "dePerfectParticiple"),
  ],
  // aufgestehen
  [
    rx(
      "\\b(?<p>(?:auf|aus|ein|an|ab|mit|zurück|weg|los)ge(?:stehen|gehen|kommen|fahren|rufen|nehmen|schreiben|bleiben|laden|steigen|fliegen|ziehen|sprechen))\\b",
    ),
    (m, put, s) => {
      const p = m.groups.p!;
      // angenehmen and eingestehen are words of their own
      if (/^\p{Lu}|^(?:angenehmen|eingestehen)$/u.test(p)) return;
      if (
        !/\b(?:bin|bist|ist|sind|seid|habe|hast|hat|haben|habt|war|waren|hatte|hatten)\b/iu.test(
          s,
        )
      )
        return;
      const [, prefix, verb] = /^(.+?)ge(\p{L}+)$/u.exec(p.toLowerCase()) ?? [];
      const right = verb && participles.get(verb);
      if (right) put("p", prefix + right, "dePerfectParticiple");
    },
  ],
  // geantworten, aufgeräumen
  [
    rx(
      "\\b(?:habe|hast|hat|haben|habt|hatte|hatten) (?:[^.!?,;:]+ )?(?<p>(?:auf|aus|ein|an|ab|mit|zu|vor|weg)?ge\\p{Ll}{2,}en)(?=\\s*(?:$|[.,!?]| (?:und|oder|weil)\\b))",
    ),
    (m, put) => {
      const p = m.groups.p!;
      if (
        germanVerbForms(p).length ||
        /\b(?:zu|kann|will|muss|möchte|soll)\b/u.test(m[0])
      )
        return;
      const [, prefix, verb] =
        /^(auf|aus|ein|an|ab|mit|zu|vor|weg)?ge(\p{L}+)$/u.exec(p) ?? [];
      if (
        !verb ||
        !germanVerbForms(participleOf(verb)).some(
          (r) => r[0] === verb && r[1] === "participle",
        )
      )
        return;
      put("p", (prefix ?? "") + participleOf(verb), "dePerfectParticiple");
    },
  ],
  // Der Zug abfährt um neun Uhr.
  [
    rx(
      `^(?:(?:Heute|Morgen|Jetzt|Dann) )?(?<s>ich|du|er|sie|es|wir|man|${own} \\p{Lu}\\p{Ll}+|das \\p{Lu}\\p{Ll}+|${name}) (?<x>(?<v>\\p{Ll}{5,})(?<r>(?: [^.!?,;:]+)?))${stop}`,
    ),
    (m, put) => {
      const { v, r } = m.groups as { v: string; r: string };
      const who = m.groups.s!;
      if (
        r &&
        r
          .split(" ")
          .some(
            (w) =>
              /^\p{Ll}/u.test(w) &&
              verbIs(w, "present", "past", "participle", "infinitive") &&
              !/^(?:am|im|um|sein|ihre?|meine|deine|sieben|morgen|einen|seine)$/u.test(
                w,
              ),
          )
      )
        return;
      if (/ (?:und|oder|wie|als)\b/u.test(r)) return;
      // Sie einladet, sie einladen: one person or several
      const many = several(who) || (/^sie$/iu.test(who) && /en$/u.test(v));
      const found = separable(v, many, who);
      if (!found) return;
      put("x", `${found.verb}${r} ${found.prefix}`, "deSeparable");
    },
  ],
  // Er hat gekauft ein Auto.
  [
    rx(
      `^(?:ich|du|er|sie|wir|ihr|man|${own} ${person}|${name}|(?:gestern|heute|dann) (?:habe|hast|hat|haben|habt)) (?:habe|hast|hat|haben|habt|ich|du|er|sie|wir) (?<x>(?:(?<t>gestern|heute|schon|gerade|auch|dann|am \\p{Lu}\\p{Ll}+) )?(?<p>\\p{Ll}{4,}) (?<o>(?:ein|eine|einen|das|die|den|mein|meine|meinen|kein|keine|keinen|viele|zwei|drei|neue|einige) (?:\\p{Ll}+(?:e|en|es) )?\\p{Lu}\\p{L}+(?: (?:gestern|heute|in der \\p{Lu}\\p{Ll}+|im \\p{Lu}\\p{Ll}+|am \\p{Lu}\\p{Ll}+))?))${stop}`,
    ),
    (m, put) => {
      const { t, p, o } = m.groups as { t?: string; p: string; o: string };
      const forms = germanVerbForms(p);
      if (
        !forms.some((r) => r[1] === "participle") ||
        forms.some((r) => r[1] === "infinitive")
      )
        return;
      if (/^(?:gehabt|gewusst|genannt|geheißen|gekostet|gedauert)$/u.test(p))
        return;
      put("x", `${t ? t + " " : ""}${o} ${p}`, "deParticipleEnd");
    },
  ],
  // Ich nicht verstehe.
  [
    rx(
      `${start}(?<s>ich|du|er|wir|man) (?<x>nicht (?<v>\\p{Ll}{3,}))(?<o>(?: (?:das|dich|ihn|es|viel|gut))?)${stop}`,
    ),
    (m, put, s) => {
      const { v } = m.groups as { v: string };
      const forms = germanVerbForms(v).filter((r) => r[1] === "present");
      if (!forms.length || verbIs(v, "participle") || m.groups.o) return;
      // "…, was ich nicht verstehe": a dependent clause ends with its verb.
      if (
        /\b(?:dass|weil|ob|wenn|was|wer|wie|wo|warum|obwohl|den|die|das|der|als|wen|wem|damit|bis|seit|falls|welche\p{L}*)\b/iu.test(
          s.slice(0, m.index + 2),
        ) ||
        (m.index > 0 && !/^[,;]? ?(?:aber|denn|und) /u.test(m[0]))
      )
        return;
      put("x", `${v} nicht`, "deNotBehindVerb");
    },
  ],
  // …, ob kommst du. …, weil habe ich keine Zeit.
  [
    rx(
      `\\b(?<c>ob|weil|dass|obwohl) (?<x>(?<v>\\p{Ll}{2,}) (?<s>ich|du|er|sie|es|wir|ihr|man)(?<r>(?: [^.!?,;:()]+)?))(?=\\s*(?:$|[.,;!?]))`,
    ),
    (m, put) => {
      const { v, s: who, r } = m.groups as Record<"v" | "s" | "r", string>;
      const forms = germanVerbForms(v).filter(
        (f) => f[1] === "present" || f[1] === "past" || f[1] === "hypothetical",
      );
      if (
        !forms.length ||
        /^(?:sein|ihr|zu|es|sie|er|man|einen|meine|deine|seine|ihre|sieben|morgen)$/u.test(
          v,
        )
      )
        return;
      // "Ich glaube, dass muss ich nicht": here dass stands for das.
      if (
        /^dass$/iu.test(m.groups.c!) &&
        !/^(?:komm|geh|fähr|fahr|wohn|arbeit|leb|schläf|schlaf|bleib)/u.test(v)
      )
        return;
      if (/ (?:und|oder|aber|sondern|denn)\b/u.test(r)) return;
      // Another subject: the clause has run on.
      if (/\b(?:ich|du|er|wir|man)\b/u.test(r) || r.split(" ").length > 10)
        return;
      const last = r.trim().split(" ").at(-1) ?? "";
      if (
        last &&
        verbIs(last, "present", "past", "hypothetical") &&
        !verbIs(last, "infinitive", "participle")
      )
        return;
      if (verbIs(v, "infinitive") && !/^(?:wir|sie)$/iu.test(who)) return;
      const moved = r.trim() ? verbsLast(r, v) : v;
      if (moved) put("x", `${who} ${moved}`, "deVerbEnd");
    },
  ],
  // …, dass Deutsch ist schwer.
  [
    rx(
      `\\b(?<c>dass|weil|obwohl|ob) (?<s>das|ich|du|er|sie|es|wir|ihr|man|(?:(?:der|die|das|ein|eine|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|diese|dieser|dieses) )?(?:\\p{Ll}+(?:e|er|es|en) )?\\p{Lu}\\p{L}+) (?<x>(?<v>ist|sind|war|waren|hat|haben|hatte|kann|können|muss|müssen|will|wollen|soll|darf) (?<r>[^.!?,;:()]+?))(?=\\s*(?:$|[.!?]))`,
    ),
    (m, put) => {
      const {
        v,
        r,
        c,
        s: who,
      } = m.groups as Record<"v" | "r" | "c" | "s", string>;
      // Das can be the subject by itself. A bare adverb cannot. Check
      // the final noun outside /iu so all engines enforce its capital.
      if (
        !/^(?:das|ich|du|er|sie|es|wir|ihr|man)$/iu.test(who) &&
        !/(?:^| )\p{Lu}\p{L}+$/u.test(who)
      )
        return;
      // "dass Tom waren krank": the verb needs another form as well.
      if (
        /^(?:sind|waren|haben|hatten|können|müssen|werden|wollen)$/u.test(v) &&
        (!/ /u.test(who)
          ? !nounForms(who).length || onlyNumber(who) === "one"
          : onlyNumber(who.split(" ").at(-1)!) === "one")
      )
        return;
      if (
        / (?:und|oder|aber|sondern|denn|wie|als)\b/u.test(" " + r) ||
        /^(?:ich|du|er|sie|es|wir|ihr|man)\b/iu.test(r)
      )
        return;
      const words = r.trim().split(/\s+/u);
      const last = words.at(-1)!;
      if (
        words.some(
          (w) =>
            verbIs(w, "present", "past", "hypothetical") &&
            !verbIs(w, "infinitive", "participle") &&
            /^\p{Ll}/u.test(w) &&
            !/^(?:sehr|am|im|gut|laut|weit|sein|ihre?|seine|meine|deine)$/u.test(
              w,
            ),
        )
      )
        return;
      if (
        /^(?:kann|können|muss|müssen|will|wollen|soll|darf)$/u.test(v) &&
        !verbIs(last, "infinitive")
      )
        return;
      // With an Ersatzinfinitiv the auxiliary leads the verb cluster:
      // "weil Tom hat arbeiten müssen". Moving hat to the end would undo
      // the dedicated word-order repair, even with a perfectly clear noun.
      if (
        /^(?:hat|haben|hatte)$/u.test(v) &&
        verbIs(last, "infinitive") &&
        !verbIs(last, "participle")
      )
        return;
      // Spoken "weil das Wetter ist schlecht" is common, but written German
      // needs the verb at the end as well.
      void c;
      // Auch ein vorangestelltes Partizip oder ein Infinitiv gehört in die rechte Satzklammer.
      const moved = verbsLast(r, v);
      if (moved) put("x", moved, "deVerbEnd");
    },
  ],
  // Ich versuche Deutsch lernen.
  [
    rx(
      `^(?<a>(?:ich|du|er|sie|wir|man) (?:versuche|versuchst|versucht|versuchen|hoffe|hofft|hoffen|plane|plant|planen|beginne|beginnt|beginnen|vergesse|vergisst|vergessen)|(?:es ist|es war|ist es) (?:(?:sehr|immer|auch|nicht|so) )?(?:wichtig|gut|schön|schwer|leicht|einfach|schwierig|möglich|interessant|gesund|gefährlich|verboten|besser|notwendig|nötig))(?<c>,?) (?<o>(?:[^.!?,;:]+ )?)(?<v>${dependentInfinitive})${stop}`,
    ),
    (m, put) => {
      const { o, v } = m.groups as { o: string; v: string };
      if (/^\p{Lu}/u.test(v) || hasFinite(o)) return;
      if (
        /\b(?:zu|zum|dass|wenn|und|oder|aber|denn|doch|sondern|als|können|wollen|müssen|sollen|dürfen|möchten|nicht nur|ich|du|er|wir|man)\b|(?:^| )daß /iu.test(
          o,
        )
      )
        return;
      if (/^(?:haben|sein|werden)$/u.test(v) && !o) return;
      // "Es ist besser, wir gehen": a new subject begins its own clause.
      if (
        /^(?:ich|du|er|es|ihr|man|wir|sie|die|alle|viele|meine|unsere) /iu.test(
          o,
        )
      )
        return;
      if (o && !m.groups.c && /^(?:es|ist)/iu.test(m.groups.a!))
        put("a", m.groups.a! + ",", "deInfinitiveComma");
      put("v", "zu " + v, "deInfinitiveZu");
    },
  ],
  // Die Art und weise, wie er spricht, gefällt mir.
  [
    rx("\\bArt und (?<x>weise)\\b"),
    (_, put) => put("x", "Weise", "deNounPhraseCapital"),
  ],
  // Ich habe Lust ins Kino gehen.
  [
    rx(
      `\\b(?<h>habe|hast|hat|haben|hatte|hatten) (?:(?:ich|er|sie|wir|du) )?(?:(?:keine|große|viel|leider|heute|die) ){0,2}(?<n>(?:Lust|Zeit|Angst|Möglichkeit|Chance)(?<c>,?)) (?<o>(?:[^.!?,;:]+ )?)(?<v>${dependentInfinitive})${stop}`,
    ),
    (m, put) => {
      const { o, v, n, c } = m.groups as Record<"o" | "v" | "n" | "c", string>;
      if (/^\p{Lu}/u.test(v) || hasFinite(o)) return;
      if (
        /\b(?:zu|zum|zur|dass|wenn|weil|und|oder|aber|denn|doch|sondern|als|für|auf|vor|können|konnten|könnten|wollen|wollten|müssen|mussten|müssten|sollen|sollten|dürfen|durften|mögen|möchten|werden|würden|gehabt)\b/iu.test(
          o,
        )
      )
        return;
      if (!c) put("n", n + ",", "deInfinitiveComma");
      put("v", "zu " + v, "deInfinitiveZu");
    },
  ],
  // …, um in Deutschland arbeiten.
  [
    rx(`, um (?<o>(?:[^.!?,;:]+ )?)(?<v>${dependentInfinitive})${stop}`),
    (m, put) => {
      const { o, v } = m.groups as { o: string; v: string };
      if (/^\p{Lu}/u.test(v) || hasFinite(o)) return;
      if (
        /\b(?:zu|uhr|und|so|willen|eins|halb|dass|das[s]?|ich|du|er|wir|man)\b/iu.test(
          o,
        ) ||
        /\d/u.test(o) ||
        !o
      )
        return;
      if (/\b(?:können|müssen|sollen|wollen|kann|muss|soll|will)\b/u.test(o))
        return;
      put("v", "zu " + v, "deInfinitiveZu");
    },
  ],
  // Er kann gut zu kochen.
  [
    rx(
      `^(?:ich|du|er|sie|wir|man|ihr|${own} ${person}|${name}) (?:kann|kannst|können|könnt|muss|musst|müssen|darf|darfst|dürfen|soll|sollst|sollen) (?<o>(?:(?:gut|nicht|sehr|schnell|heute|morgen|auch|hier|dort|nur|jetzt|mehr|oft|das|es|dich|ihn|mir|dir|ihm|Deutsch|Englisch|am \\p{Lu}\\p{Ll}+|nach Hause|ins \\p{Lu}\\p{Ll}+|(?:ein|eine|einen|das|die|den|mein|meine|meinen) \\p{Lu}\\p{Ll}+) ){0,3})(?<x>zu (?<v>${dependentInfinitive}))${stop}`,
    ),
    (m, put) => {
      const v = m.groups.v!;
      if (/^(?:essen|trinken|sein|haben)$/u.test(v)) return;
      put("x", v, "deModalNoZu");
    },
  ],
  [
    rx(
      `^(?:(?:ich|du|er|sie|wir|man|ihr|${own} ${person}|${name}) (?:kann|kannst|können|könnt|muss|musst|müssen|darf|darfst|dürfen|soll|sollst|sollen|möchte|möchten|will|wollen)|(?:heute|morgen|jetzt|dann) (?:kann|können|muss|müssen|soll|sollen|darf|möchte|will) (?:ich|er|sie|wir|man)) (?<o>[^.!?,;:]+ )(?<x>zu (?<v>\\p{Ll}+))${stop}`,
    ),
    (m, put) => {
      const { o, v } = m.groups as { o: string; v: string };
      if (
        !verbIs(v, "infinitive") ||
        /^(?:essen|trinken|sein|haben|tun|lesen|sehen|sagen)$/u.test(v)
      )
        return;
      // anfangen zu lernen, nichts zu tun, keine Zeit zu warten
      if (
        o
          .trim()
          .split(/\s+/u)
          .some(
            (w) =>
              verbIs(w, "infinitive", "present", "past", "participle") &&
              /^\p{Ll}/u.test(w) &&
              !/^(?:gern|gerne|am|im|um|sein|seine?[nmr]?|ihre?[nmr]?|meine?[nmr]?|deine?[nmr]?|eine?[nmr]?|einen|morgen|sieben|gut|laut|weit)$/u.test(
                w,
              ),
          )
      )
        return;
      if (
        /\b(?:nichts|etwas|was|viel|wenig|genug|und|oder|ohne|um|statt|anstatt|Zeit|Lust|Mut|Kraft|Recht|Angst|Chance|Möglichkeit|Grund|Gelegenheit|Versuch|Erlaubnis|Pflicht|ab|bis) $|\b(?:Lage|Stande) |\b(?:um|ohne|statt|anstatt|und|oder)\b/iu.test(
          o,
        )
      )
        return;
      put("x", v, "deModalNoZu");
    },
  ],
  // Er kann sehr gut spielen Klavier.
  [
    rx(
      `^(?:(?:ich|du|er|sie|wir|man|ihr|${own} ${person}|${name}) (?:kann|kannst|können|könnt|muss|musst|müssen|darf|darfst|dürfen|soll|sollst|sollen|möchte|möchten|möchtest|will|willst|wollen|werde|wirst|wird|werden)) (?:(?:sehr|gut|gern|gerne|nicht|heute|morgen|auch|jetzt|bald|schnell|oft|später|am \\p{Lu}\\p{Ll}+) ){0,3}(?<x>(?<v>kaufen|spielen|lesen|schreiben|essen|trinken|kochen|lernen|sprechen|besuchen|machen|sehen|verstehen|finden|bezahlen|bestellen|treffen|suchen|haben|benutzen|verkaufen|putzen|reparieren|öffnen) (?<o>(?:(?:ein|eine|einen|das|die|den|mein|meine|meinen|dein|deine|deinen|viele|neue|zwei|drei) (?:\\p{Ll}+(?:e|en|es) )?\\p{Lu}\\p{Ll}+|Klavier|Gitarre|Tennis|Fußball|Karten|Schach|Deutsch|Englisch|Französisch|Spanisch|Kaffee|Tee|Wasser|Brot|Pizza|Suppe|Bücher|Musik)(?: (?:heute|morgen|in der \\p{Lu}\\p{Ll}+|im \\p{Lu}\\p{Ll}+|am \\p{Lu}\\p{Ll}+))?))${stop}`,
    ),
    (m, put) => put("x", `${m.groups.o} ${m.groups.v}`, "deInfinitiveLast"),
  ],
  // Er gehte. Wir findeten. Sie entschiedete sich.
  [
    rx("(?<= |^)(?<v>\\p{Ll}{3,}te(?:n|st|t)?)\\b"),
    (m, put, s) => {
      const right = regularPastSlip(m.groups.v!);
      // "die leste Frage": the word stands where an adjective stands.
      if (
        /^ \p{Lu}/u.test(s.slice(m.index + m[0].length)) &&
        /\b(?:der|die|das|den|dem|des|(?:ein|kein|mein|dein|sein|ihr|unser|dies|jed)e?[nmrs]?|am|im|zum|zur|vom|beim) $/iu.test(
          s.slice(0, m.index),
        )
      )
        return;
      if (right) put("v", right, "dePastForm");
    },
  ],
  // Er konzentriert nicht auf den Text. Sie erinnert nicht an den Namen.
  [
    rx(
      `(?:^|, (?:und |aber |denn )?|\\b(?:und|aber|denn) )(?:(?<s>ich|du|er|sie|wir|man|${own} ${person}|(?:die|viele|alle|manche) \\p{Lu}\\p{Ll}+|${name}) (?<x>(?<v>\\p{Ll}+))|(?:heute|jetzt|dann|oft|manchmal|dort|in \\p{L}+(?: \\p{Ll}+)? \\p{Lu}\\p{Ll}+) (?<y>(?<w>\\p{Ll}+) (?<t>ich|du|er|wir|man|die \\p{Lu}\\p{Ll}+)))(?<r>(?: (?:heute|nicht|nur|sehr|oft|immer|schon|noch|auch|gern|gerne|manchmal|jetzt|besonders|gut|kaum|wieder|mehr|zu|viel|nie)){0,3}) (?<p>auf|an|für|über|um)\\b`,
    ),
    (m, put, s) => {
      // The adverb group always participates (possibly as the empty
      // string). Only the two word-order alternatives v and w are optional.
      const { v, w, p, r } = m.groups as {
        v?: string;
        w?: string;
        p: string;
        r: string;
      };
      const verb = v ?? w!;
      const needs = [
        ["auf", /^(?:konzentrier|freu)(?:e|st|t|en)$/u],
        ["an", /^erinner(?:e|st|t|n)$/u],
        ["für", /^(?:interessier|bedank)(?:e|st|t|en)$/u],
        ["über", /^(?:beschwer|wunder|freu|ärger)(?:e|st|t|en|n)$/u],
        ["um", /^(?:bewerb|bewirb|kümmer)(?:e|st|t|en|n)$/u],
      ] as const;
      if (!needs.some(([q, f]) => q === p && f.test(verb))) return;
      if (/\b(?:mich|dich|sich|uns|euch|mir|dir)\b/iu.test(s.slice(m.index)))
        return;
      // "Das Denkmal erinnert an den Krieg": only a person remembers something.
      if (/^zu$/u.test(r.trim())) return;
      const who = (m.groups.s ?? m.groups.t)!.toLowerCase();
      if (
        /^erinner/u.test(verb) &&
        /^(?:die|viele|alle|manche) /u.test(who) &&
        !personWord(
          who.split(" ")[1]!.replace(/^\p{Ll}/u, (c) => c.toUpperCase()),
        )
      )
        return;
      if (
        /^erinner/u.test(verb) &&
        !/ nicht| gut| gern| kaum| oft| noch| nie/u.test(r)
      )
        return;
      const self = { ich: "mich", du: "dich", wir: "uns" }[who] ?? "sich";
      if (m.groups.x) put("x", `${verb} ${self}`, "deReflexive");
      else
        put(
          "y",
          `${verb} ${/^(?:die) /iu.test(m.groups.t!) ? `${self} ${m.groups.t}` : `${m.groups.t} ${self}`}`,
          "deReflexive",
        );
    },
  ],
  // Ich fühle heute nicht gut.
  [
    rx(
      `^(?<s>ich|du|er|sie|wir|${name}) (?<x>(?<v>fühle|fühlst|fühlt|fühlen))(?: (?:heute|nicht|sehr|so|wieder|jetzt|oft|noch|schon|hier|immer|auch)){0,3} (?:gut|schlecht|krank|wohl|müde|allein|besser|schwach|glücklich|einsam|sicher|gesund|schlapp|stark)${stop}`,
    ),
    (m, put) =>
      put(
        "x",
        `${m.groups.v} ${{ ich: "mich", du: "dich", wir: "uns" }[m.groups.s!.toLowerCase()] ?? "sich"}`,
        "deReflexive",
      ),
  ],
  // Sie hat Angst von Hunden.
  [
    rx(
      "\\b(?:habe|hast|hat|haben|habt|hatte|hatten) (?:(?:ich|er|sie|wir|du) )?(?:(?:keine|große|viel|immer|oft|sehr|auch|noch) ){0,2}Angst (?<p>von)\\b",
    ),
    (m, put) => put("p", "vor", "deVerbPreposition"),
  ],
  [
    rx(
      "\\bverheiratet (?<p>zu|von|bei)(?= (?:ein(?:em|er)|dem|der|mein(?:em|er)|\\p{Lu}))",
    ),
    (m, put) => put("p", "mit", "deVerbPreposition"),
  ],
  // einverstanden für den Plan, Ich freue mich an der Urlaub
  [
    rx(
      "\\b(?:(?<e>einverstanden)|freu(?:e|st|t|en) (?:ich )?(?:mich|dich|sich|uns)(?: (?:schon|sehr|auch|so)){0,2}) (?<p>für|zu|auf|an|über|von|mit|nach|in) (?<d>der|die|das|den|dem|(?:mein|dein|sein|ihr|unser|dies)(?:e[nmrs]?)?) (?:(?<j>\\p{Ll}+e[nmrs]?) )?(?<n>\\p{Lu}\\p{Ll}+)(?! \\p{Lu})(?!-)",
    ),
    (m, put, s) => {
      const { e, p, d, j, n } = m.groups as Record<string, string | undefined>;
      if (
        e
          ? p === "mit" || p === "in"
          : p === "auf" || p === "über" || p === "für"
      )
        return;
      if (
        !e &&
        !/^(?:Wochenende|Urlaub|Ferien|Party|Sommer|Winter|Geburtstag|Reise|Konzert|Feier|Hochzeit|Besuch|Ausflug|Treffen|Fest|Abend|Kurs)$/u.test(
          n!,
        )
      )
        return;
      // auf looks forward, über looks back: only a coming event is certain.
      if (
        !e &&
        !/^(?:Wochenende|Urlaub|Ferien|Sommer|Winter)$/u.test(n!) &&
        !coming.test(s)
      )
        return;
      const number = n === "Ferien" ? "many" : onlyNumber(n!);
      const gender =
        number === "many"
          ? "p"
          : number === "one"
            ? genderOfNoun(n!)
            : undefined;
      const kase = e ? "dat" : "acc";
      const to = gender && determinerIn(d!, gender, kase);
      if (!to) return;
      put("p", e ? "mit" : "auf", "deVerbPreposition");
      if (to !== d) put("d", to, "deVerbPrepositionCase");
      if (j) {
        const written =
          j.replace(/e[nmrs]?$/u, "") + adjectiveEnding(to, gender, kase);
        if (written !== j) put("j", written, "deAdjectiveEnding");
      }
      const noun = nounIn(n!, gender, kase);
      if (noun !== n) put("n", noun, "deDativePlural");
    },
  ],
  // Das hängt von dem Wetter.
  [
    rx(
      `^(?:das|es|alles) hängt (?:(?:auch|nur|sehr|immer|oft|ganz) ){0,2}(?<x>(?:vom|von (?:dem|der|den|meinem|meiner|deinem|deiner|unserem|unserer|dir|mir|uns|ihm|ihr|euch))(?: \\p{Lu}\\p{Ll}+)?)${stop}`,
    ),
    (m, put) => {
      if (
        /\b(?:Decke|Dach|Wand|Baum|Balken|Ast|Himmel|Haken|Kran|Balkon|Lampe)$/u.test(
          m.groups.x!,
        )
      )
        return;
      put("x", m.groups.x! + " ab", "deSeparable");
    },
  ],
  // Ich fahre mit Bus zur Arbeit.
  [
    rx(
      "\\b(?:fahr(?:e|en|t)|fährst|fährt|komm(?:e|st|t|en)|reis(?:e|t|en)|flieg(?:e|st|t|en)|gefahren|gekommen|geh(?:e|st|t|en))\\b[^.!?,;:]{0,25}? ?(?<x>mit (?<n>Bus|Zug|Auto|Fahrrad|Taxi|Flugzeug|Schiff|Straßenbahn|U-Bahn|S-Bahn|Bahn|Rad))(?=\\s*(?:$|[.,!?]| (?:zur|zum|nach|in|ins|am|um|oder|fahren|gefahren|gekommen|kommen|von)\\b))(?! oder (?:Bahn|zu Fuß))|\\bmit(?<y>) (?=Bus zur\\b)",
    ),
    (m, put) => {
      const { n, x } = m.groups as Record<string, string | undefined>;
      if (!x) return;
      put("x", `mit ${/ahn$/u.test(n!) ? "der" : "dem"} ${n}`, "deVehicle");
    },
  ],
  // Ein Vortrag, Referat oder Aufsatz liefert den fachlichen Themenbezug.
  // Bei grafischen Vorlagen ist Theme hingegen ein gültiges Fachwort.
  [
    rx(
      "\\b(?:ein|kein|mein|dein|sein|ihr|unser|das) inhaltliches (?<x>Theme) für (?:einen|den|meinen|unseren) (?:Vortrag|Aufsatz|Referat)\\b",
      "du",
    ),
    (m, put, s) => {
      if (
        /\b(?:Software|Website|Webseite|WordPress|App|Design|Layout|Oberfläche|Editor|Blog|Plugin|Farbschema|installier\p{L}*|aktivier\p{L}*)\b/iu.test(
          s,
        )
      )
        return;
      put("x", "Thema", "dePresentationTopic");
    },
  ],
  // Zwei vollständige Aussagesätze; und besetzt nicht das Vorfeld.
  // Keine Änderung bei gemeinsamer Vorfeldangabe, Fragen oder Nebensätzen.
  [
    rx(
      "^(?:Ich|Du|Er|Sie|Es|Wir|Ihr) (?:habe|hast|hat|haben|habt|bin|bist|ist|sind|seid|hatte|hatten|war|waren) (?:[\\p{L}-]+ ){0,8}(?:gelesen|gegessen|getrunken|gearbeitet|gelernt|gespielt|geschrieben|gesprochen|gegangen|gekommen|geschlafen|gewartet) und (?<x>(?<v>habe|hast|hat|haben|habt|bin|bist|ist|sind|seid|hatte|hatten|war|waren) (?<p>ich|du|er|sie|es|wir|ihr|Sie)) (?:[\\p{L}-]+ ){0,5}(?:gelesen|gegessen|getrunken|gearbeitet|gelernt|gespielt|geschrieben|gesprochen|gegangen|gekommen|geschlafen|gewartet)[.]?$",
      "du",
    ),
    (m, put, s) => {
      if (
        /\b(?:weil|dass|ob|wenn|als|obwohl|bevor|nachdem|und|oder)\b/u.test(
          s.slice(0, m.indices.groups.x![0]).replace(/ und $/u, ""),
        )
      )
        return;
      const { v, p } = m.groups;
      const forms: Record<string, RegExp> = {
        ich: /^(?:habe|bin|hatte|war)$/u,
        du: /^(?:hast|bist)$/u,
        er: /^(?:hat|ist|hatte|war)$/u,
        sie: /^(?:hat|ist|hatte|war|haben|sind|hatten|waren)$/u,
        es: /^(?:hat|ist|hatte|war)$/u,
        wir: /^(?:haben|sind|hatten|waren)$/u,
        ihr: /^(?:habt|seid)$/u,
        Sie: /^(?:haben|sind|hatten|waren)$/u,
      };
      if (!p || !v || !forms[p]?.test(v)) return;
      put("x", `${p} ${v}`, "deCoordinatedStatement");
    },
  ],
  // An deiner Stelle ich würde warten. Im Sommer wir fahren weg.
  [
    rx(
      "^(?:an|in|auf|nach|vor|bei|mit|seit|im|am|zum|zur|beim|vom) (?:(?:mein|dein|sein|ihr|unser|dies|ein)(?:em|er|en)|der|dem|den)? ?(?:\\p{Ll}+e[nr] )?(?<noun>\\p{Lu}\\p{Ll}+) (?<x>(?<s>ich|du|er|wir|man) (?<v>\\p{Ll}+))\\b(?!,)",
    ),
    (m, put, s) => {
      const { v, s: who } = m.groups as { v: string; s: string };
      if (
        // The frame ignores case to accept "Am Abend Ich war ...".
        // Require an actual capitalized noun: in "Vor dem Essen gehe ich
        // spazieren", "Essen gehe" is not an adjective followed by a noun.
        !/^\p{Lu}/u.test(m.groups.noun!) ||
        !verbIs(v, "present", "past", "hypothetical") ||
        /^(?:sein|einen|meine|deine|ihre)$/u.test(v)
      )
        return;
      // "Nach dem Essen, das …" and "Seit dem Tag er …": a full clause follows
      if (/,/u.test(s.slice(0, m.index + m[0].length))) return;
      put("x", `${v} ${who.toLowerCase()}`, "deVerbSecond");
    },
  ],
  // In der Sommer
  [
    rx(
      `(?<=^|[ ,])(?<x>in (?:der|das|die)) (?<n>${season})\\b(?!\\p{L}|-| \\p{Lu})`,
    ),
    (m, put) => put("x", cap(m.groups.x!, "im"), "deTimePreposition"),
  ],
  // Das Haus wurde in 1990 gebaut.
  [
    rx(
      "\\b(?<x>in (?<y>(?:19|20)\\d\\d))(?=\\s*(?:$|[.,!?]| (?:geboren|gebaut|gegründet|gekommen|gestorben|passiert|eröffnet|begonnen|war|wurde|habe|haben|hat|bin|ist|sind)\\b))",
    ),
    (m, put) => put("x", m.groups.y!, "deYear"),
  ],
  // Wir treffen uns um Abend.
  [
    rx(
      "\\b(?:treff\\p{Ll}+ (?:wir )?(?:uns|sich|mich)|komm\\p{Ll}*|arbeit\\p{Ll}*|lern\\p{Ll}*|geh\\p{Ll}*|fahr\\p{Ll}*|beginnt|schlaf\\p{Ll}*|telefonier\\p{Ll}*)(?: (?:ich|wir|er|sie|immer|oft|heute|erst))? (?<p>um|in) (?<n>Abend|Morgen|Nachmittag|Vormittag|Wochenende)(?=\\s*(?:$|[.,!?]| (?:mit|bei|im|in)\\b))",
    ),
    (m, put) => put("p", "am", "deTimePreposition"),
  ],
  // Mein Auto ist schneller wie deins.
  [
    rx(
      `\\b(?:${Object.values(comparatives).join("|")}|anders) (?<p>wie) (?=(?:ich|du|er|sie|wir|ihr|früher|sonst|gestern|heute|letztes|deins|meins|seins|deine|meine|mein|dein|sein|seine|ihre|unser|unsere|der|die|das|ein|eine|im|in|${name}|andere)\\b)`,
    ),
    (m, put, s) => {
      // "immer schneller wie ein Pfeil", "Es war besser, wie er sagte"
      if (
        /\b(?:immer|so|genauso|ebenso|nicht)\b/iu.test(
          s.slice(Math.max(0, m.index - 12), m.index),
        )
      )
        return;
      const rest = s.slice(m.index + m[0].length).split(/[^\p{L}]+/u);
      if (
        rest.some(
          (w) =>
            /^\p{Ll}/u.test(w) &&
            verbIs(w, "present", "past") &&
            !/^(?:sein|ihre?|meine|deine|seine|gestern|unsere)$/u.test(w),
        )
      )
        return;
      put("p", "als", "deThan");
    },
  ],
  // Wegen das schlechte Wetter
  [
    rx(
      "\\b(?<p>wegen|trotz|angesichts) (?<d>das|die|der|den|mein|dein|sein|unser|ihr|meine|deine|seine|unsere|ihre|ein|eine) (?:(?<j>\\p{Ll}+e[nrs]?) )?(?<n>\\p{Lu}\\p{Ll}+)(?! \\p{Lu})(?!-)",
    ),
    (m, put, s) => {
      const { d, j, n } = m.groups as Record<string, string | undefined>;
      const number = onlyNumber(n!);
      const gender =
        number === "many"
          ? "p"
          : number === "one"
            ? genderOfNoun(n!)
            : undefined;
      // "der Kinder wegen", "von Rechts wegen"
      if (
        /\p{Lu}\p{Ll}+ $/u.test(s.slice(0, m.index)) &&
        !/Hause $/u.test(s.slice(0, m.index))
      )
        return;
      if (!gender || (j && !/^\p{Ll}{3,}e[nrs]?$/u.test(j))) return;
      if (gender === "p" && nounForms(n!).every((f) => !f.cases.has("nom")))
        return;
      const to = determinerIn(d!, gender, "gen");
      // "wegen der Kinder", "wegen meiner Schwester" are right.
      if (!to || to === d!.toLowerCase()) return;
      const weak = nounIn(n!, gender, "acc");
      const noun =
        gender === "f" || gender === "p"
          ? n!
          : weak !== n
            ? weak
            : /(?:ismus|asmus|kasus|status|virus|campus|zirkus|rhythmus|kursus|bonus|fokus|konsens)$/iu.test(
                  n!,
                )
              ? n!
              : /nis$/u.test(n!)
                ? n + "ses"
                : /(?:[sßxz]|sch|tz)$/u.test(n!)
                  ? n + "es"
                  : /[aeiouäöü].*[aeiouäöü]/iu.test(
                        n!.replace(/ie|ei|au|eu|äu|aa|ee|oo/gu, "a"),
                      )
                    ? n + "s"
                    : n + "es";
      if (d!.toLowerCase() !== to) put("d", to, "deBecauseOf");
      if (j) {
        const written = j.replace(/e[nrs]?$/u, "") + "en";
        if (written !== j) put("j", written, "deAdjectiveEnding");
      }
      if (noun !== n) put("n", noun, "deBecauseOf");
    },
  ],
  // Ich stelle die Vase auf dem Tisch.
  [
    rx(
      `^(?:(?:ich|du|er|sie|wir|man|${own} ${person}|${name}) (?:stelle|stellst|stellt|stellen|lege|legst|legt|legen|hänge|hängst)|(?:heute|jetzt|dann) (?:stelle|stellt|stellen|lege|legt|legen) (?:ich|er|sie|wir)) (?:(?:das|die|den|ein|eine|einen|mein|meine|meinen|dein|deine|deinen) (?:\\p{Ll}+(?:e|en|es) )?(?<o>\\p{Lu}\\p{Ll}+)|es|ihn) (?<x>(?<p>auf|in|an|unter|neben|hinter|vor) (?<d>dem|der|(?:mein|dein|sein|ihr|unser|ein)e[mr])|(?<c>im|am)) (?:(?<j>\\p{Ll}+en) )?(?<n>Tisch|Bett|Boden|Stuhl|Sofa|Schrank|Regal|Schublade|Tasche|Wand|Ecke|Kiste|Kühlschrank|Schreibtisch|Koffer|Korb|Bank|Fensterbank|Tür|Lampe|Herd|Teppich|Zimmer|Küche|Keller)${stop}`,
    ),
    (m, put) => {
      const { o, p, c, d, j, n } = m.groups as Record<
        string,
        string | undefined
      >;
      if (
        o &&
        /^(?:Frage|Fragen|Antrag|Aufgabe|Aufgaben|Uhr|Wecker|Ei|Eier|Forderung|Grundstein)$/u.test(
          o,
        )
      )
        return;
      const gender = genderOfNoun(n!);
      if (!gender) return;
      const to = determinerIn(d ?? "dem", gender, "acc")!;
      const base = p ?? (c!.toLowerCase() === "im" ? "in" : "an");
      const short =
        to === "das" && base === "in"
          ? "ins"
          : to === "das" && base === "an"
            ? "ans"
            : `${base} ${to}`;
      put("x", short, "deCasePlace");
      if (j)
        put(
          "j",
          j.replace(/en$/u, "") + adjectiveEnding(to, gender, "acc"),
          "deAdjectiveEnding",
        );
    },
  ],
  // Die Behauptungen, die ich genannt habe, ist falsch.
  [
    rx(
      "^(?:die|diese|meine|deine|seine|unsere|ihre|viele|alle) (?:\\p{Ll}+en )?(?<n>\\p{Lu}\\p{Ll}+), (?:die|deren|denen) [^.!?,;:]+ \\p{Ll}+, (?<v>ist|war|hat|wird|kann|muss)(?= (?:nicht |sehr |auch |immer |oft |noch |heute |leider |ganz |so |zu ){0,2}\\p{Ll}+)",
    ),
    (m, put, s) => {
      const { n, v } = m.groups as { n: string; v: string };
      if (
        onlyNumber(n) !== "many" ||
        nounForms(n).every((f) => !f.cases.has("nom"))
      )
        return;
      // "Die Kinder, die dort spielen, hat er gesehen"
      if (
        /^ (?:er|sie|es|man|ich|wer|der|die|das|ein|eine|mein|meine|dein|sein|seine|ihr|ihre|unser|unsere|jeder|jede|niemand|jemand|keiner|mir|ihm|uns|dir)\b/u.test(
          s.slice(m.index + m[0].indexOf(", " + v, n.length) + 2 + v.length),
        )
      )
        return;
      put(
        "v",
        {
          ist: "sind",
          war: "waren",
          hat: "haben",
          wird: "werden",
          kann: "können",
          muss: "müssen",
        }[v]!,
        "deNounVerbNumber",
      );
    },
  ],
  // Er erklärt, warum ist das falsch.
  [
    rx(
      "\\b(?:weiß|weißt|wissen|wisst|sag\\p{Ll}*|gesagt|erklär\\p{Ll}*|frag\\p{Ll}*|gefragt|versteh\\p{Ll}*|verstanden|zeig\\p{Ll}*|gezeigt|erzähl\\p{Ll}*|vergessen|vergesse|gelernt)(?: (?:nicht|mir|dir|uns|ihm|ihr|euch|genau|noch|auch)){0,2}, (?:warum|wie|wo|wann|woher|wohin|was|wer|wieso) (?<x>(?<v>ist|sind|war|waren|hat|haben|kann|können|muss|müssen|soll|will|darf|macht|geht|kommt|heißt|kostet|liegt|wohnt|funktioniert) (?<r>(?:das|es|er|sie|ich|wir|du|man|(?:der|die|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere) \\p{Lu}\\p{Ll}+)(?: [^.!?,;:]+)?))(?=\\s*\\.|\\s*$)",
    ),
    (m, put) => {
      const { v, r } = m.groups as { v: string; r: string };
      if (/ (?:und|oder|aber|denn|sondern)\b/u.test(r)) return;
      const rest = r.split(" ").slice(1);
      if (
        rest.some(
          (w) =>
            /^\p{Ll}/u.test(w) &&
            verbIs(w, "present", "past", "hypothetical") &&
            !verbIs(w, "infinitive", "participle") &&
            !/^(?:gut|laut|weit|am|im)$/u.test(w),
        )
      )
        return;
      put("x", `${r} ${v}`, "deVerbEnd");
    },
  ],
  // Die Zahlen stimmt nicht.
  [
    rx(
      "^(?:die|diese|meine|deine|seine|unsere|ihre|viele|alle) (?:\\p{Ll}+en )?(?<n>\\p{Lu}\\p{Ll}+) (?<v>\\p{Ll}+t)(?=(?: (?:nicht|sehr|gut|immer|oft|heute|noch|auch|schon|jetzt|gern|gerne|schlecht|viel|lange|hier|dort|zusammen|leider|schnell|wirklich|zu|ganz|genau|laut|teuer|billig|schwer|leicht|schön|müde|neu|alt)){0,4}\\s*(?:$|[.!?]))",
    ),
    (m, put) => {
      const { n, v } = m.groups as { n: string; v: string };
      if (
        onlyNumber(n) !== "many" ||
        nounForms(n).every((f) => !f.cases.has("nom"))
      )
        return;
      const forms = germanVerbForms(v).filter((r) => r[1] === "present");
      if (
        !forms.some((r) => r[2] === "one") ||
        forms.some((r) => r[2] === "many")
      )
        return;
      const verb = forms[0]![0];
      put("v", verb === "sein" ? "sind" : verb, "deNounVerbNumber");
    },
  ],
  // Ein eindeutiger maskuliner Singular mit attributivem Adjektiv
  // bleibt Singular; Dativartikel aendern, Adjektivendung behalten.
  [
    rx(
      "^(?:ich|du|er|sie|wir|ihr|man) (?:habe|hast|hat|haben|habt) (?<d>den|einen) (?:alten|jungen|kranken|netten|freundlichen|bekannten|neuen) (?:Mann|Arzt|Chef)(?: (?:gestern|heute|oft|schon|wirklich|nicht|auch))* geholfen" +
        stop,
    ),
    (m, put) =>
      put("d", m.groups.d === "den" ? "dem" : "einem", "deDativeVerb"),
  ],
  // Im Perfekt von bestehen ist bestand in dieser Objektkonstruktion
  // keine eigenstaendige finite Erzaehlform.
  [
    rx(
      "^(?:ich|du|er|sie|wir|ihr|man) (?:habe|hast|hat|haben|habt) (?:(?:gestern|heute|schon|endlich|nicht|leider) )*(?:die Prüfung|den Test|das Examen|den Abschluss)(?: (?:gestern|heute|schon|endlich|nicht|leider))* (?<v>bestand)" +
        stop,
    ),
    (_, put) => put("v", "bestanden", "dePerfectParticiple"),
  ],
  // Im eindeutigen Perfekt-Rahmen regiert helfen den Dativ, auch bei N-Deklination.
  [
    rx(
      "^(?:ich|du|er|sie|wir|ihr|man|der (?:Lehrer|Mann|Arzt|Chef|Nachbar)|die (?:Lehrerin|Frau|Ärztin|Chefin|Nachbarin)) (?:habe|hast|hat|haben|habt) (?<d>den|einen) (?<n>Student|Junge|Kollege|Kunde|Patient|Mann|Lehrer|Arzt|Chef|Nachbar)(?: (?:gestern|heute|oft|schon|wirklich|nicht|sehr|auch|dabei))* geholfen" +
        stop,
    ),
    (m, put) => {
      const noun = m.groups.n!;
      if (!/^\p{Lu}/u.test(noun)) return;
      put("d", m.groups.d === "den" ? "dem" : "einem", "deDativeVerb");
      const inflected = nounIn(noun, "m", "dat");
      if (inflected !== noun) put("n", inflected, "deDativeVerb");
    },
  ],
  // Anrufen verlangt ein Akkusativobjekt; kein Eingriff in andere Dativrahmen.
  [
    rx(
      "^(?<s>ich|du|er|sie|wir|ihr|man) (?:habe|hast|hat|haben|habt) (?<p>mir|dir|ihm|ihnen)(?: (?:gestern|heute|oft|schon|wirklich|nicht|auch|noch|wieder|früher))* angerufen" +
        stop,
    ),
    (m, put) => {
      const p = m.groups.p!.toLowerCase();
      if (
        (m.groups.s!.toLowerCase() === "ich" && p === "mir") ||
        (m.groups.s!.toLowerCase() === "du" && p === "dir")
      )
        return;
      if (m.groups.p === "Ihnen") return; // Formelle Anrede nicht stillschweigend umdeuten.
      const target = { mir: "mich", dir: "dich", ihm: "ihn", ihnen: "sie" }[
        p as "mir" | "dir" | "ihm" | "ihnen"
      ]!;
      put("p", target, "deAccusativePronoun");
    },
  ],
  // Er hat mich geholfen. Das gefällt mich. Wie geht es dich?
  [
    rx(
      `${start}(?:ich|du|er|sie|es|wir|ihr|man|das|wer|${own} ${person}|${name}) (?:habe|hast|hat|haben|habt) (?<p>mich|dich|ihn)(?: (?:sehr|oft|viel|gut|immer|nicht|gestern|dabei|auch|nie|schon))* (?:geholfen|gedankt|geantwortet|gratuliert|gefallen|vertraut|zugehört|gehört)${clauseEnd}`,
    ),
    (m, put) => {
      if (/gehört$/u.test(m[0]) && !/zugehört$/u.test(m[0])) return;
      put("p", dative(m.groups.p!), "deDativePronoun");
    },
  ],
  [
    rx(
      `\\b(?:(?:gefällt|gefallen|gefiel|gehört|gehören|schmeckt|schmecken) (?<p>mich|dich|ihn)|(?<h>helfe|hilfst|hilft|helfen|helft|danke|dankt|danken|antworte|antwortet|antworten|gratuliere|gratuliert) (?<q>mich|dich|ihn))(?=\\s*(?:$|[.,!?]| (?:sehr|nicht|gut|auch|bei|beim|immer|oft|für|zum|zur|wirklich|besonders|gar)\\b))`,
    ),
    (m, put, s) => {
      const g = m.groups.p ? "p" : "q";
      if (
        /\b(?:weil|dass|wenn|ob)\b/iu.test(s) &&
        /^(?:gehört|gehören|gefallen)/iu.test(m[0])
      )
        return;
      put(g, dative(m.groups[g]!), "deDativePronoun");
    },
  ],
  [
    rx(
      `\\bgeht(?:['’]s| es) (?<p>dich|ihn|mich)(?=\\s*(?:$|[.,!?]| (?:heute|gut|sehr|nicht|auch|jetzt|wieder|besser|schlecht)\\b))`,
    ),
    (m, put, s) => {
      if (/\b(?:was|nichts|an|um)\b/iu.test(s)) return;
      put("p", dative(m.groups.p!), "deDativePronoun");
    },
  ],
  // Ich liebe dir.
  [
    rx(
      `${start}(?:ich|er|sie|wir|man) (?:(?<a>liebe|liebt|lieben|hasse|hasst|hassen|vermisse|vermisst|vermissen|besuche|besucht|besuchen|kenne|kennt|kennen)|(?<b>sehe|sieht|sehen|verstehe|versteht|verstehen|frage|fragt|fragen)) (?<p>dir|mir|ihm)(?<r>(?: (?:sehr|auch|nicht|gut|so|heute|morgen|immer|am \\p{Lu}\\p{Ll}+|schon|seit \\p{L}+ \\p{L}+))*)${stop}`,
    ),
    (m, put, s) => {
      if (
        /^(?:ich) \p{L}+ mir\b/iu.test(m[0].trim()) ||
        /\bsehen? dir (?:am|heute)/u.test(s)
      )
        return;
      put("p", accusative(m.groups.p!), "deAccusativePronoun");
    },
  ],
  // The pronoun is the sole object of besuchen. No coordinated verbs,
  // extra objects or inferred reflexives (e.g. "ich habe mir ...").
  [
    rx(
      `^(?:${visitSubject}|(?:${visitTime} )?${visitQuestion}) (?<p>dir|mir|ihm)(?: ${visitTime}){0,2}(?: ${visitPlace})? besucht${stop}`,
    ),
    (m, put) => {
      if (
        /\b(?:ich habe mir|habe ich mir|du hast dir|hast du dir)\b/iu.test(m[0])
      )
        return;
      put("p", accusative(m.groups.p!), "deAccusativePronoun");
    },
  ],
  // "sich an ... erinnern" with a memory as the complement. A place,
  // companion or manner such as "auf der Reise" can be an adjunct.
  [memoryPreposition, (_, put) => put("p", "an", "deRemember")],
  // Ich freue mir auf dich.
  [
    rx(
      `\\b(?:(?:freue|interessiere|erinnere|ärgere|beeile|konzentriere|entschuldige|beschwere|bewerbe|verliebe|erkälte|bedanke|kümmere|langweile|wundere)(?: ich)? (?<a>mir)|(?:freust|interessierst|erinnerst|ärgerst|beeilst|konzentrierst|entschuldigst|bewirbst|kümmerst|langweilst)(?: du)? (?<b>dir))\\b`,
    ),
    (m, put) =>
      put(m.groups.a ? "a" : "b", m.groups.a ? "mich" : "dich", "deReflexive"),
  ],
  // Ich wasche mich die Hände.
  [
    rx(
      `\\b(?:ich (?:wünsche|kaufe|wasche|putze|breche|leihe|merke)|(?:wünsche|kaufe|wasche|putze) ich) (?<p>mich) (?:heute |jetzt |immer |oft |zuerst )?(?=(?:ein|eine|einen|neue|die (?:Hände|Zähne|Haare|Füße)|das (?:Gesicht|Bein)|den (?:Arm|Kopf|Fuß))\\b)`,
    ),
    (m, put) => put("p", "mir", "deReflexiveDative"),
  ],
  // Ein eindeutig bezeichneter Empfänger braucht Dativ. Das zweite
  // Akkusativobjekt muss erkennbar sein; ohne Gegenstand keine Änderung.
  [
    rx(
      `^(?:ich|du|er|sie|wir|man) (?:gebe|gibst|gibt|geben|gab|gaben|schenke|schenkst|schenkt|schenken|schicke|schickt|schicken|zeige|zeigst|zeigt|zeigen) (?<d>der|das) (?<n>Kind|Mädchen)(?= (?:ein|eine|einen|das|die|den) (?:\\p{Ll}+ )?${thing}\\b)`,
    ),
    (m, put) => {
      // Mädchen hat im Singular und Plural dieselbe Form. Nur das
      // bestimmte Neutrum ist hier ein eindeutiger Singularhinweis.
      if (
        m.groups.n?.toLowerCase() === "mädchen" &&
        m.groups.d?.toLowerCase() !== "das"
      )
        return;
      put("d", "dem", "deTwoObjects");
    },
  ],
  // Zwei Gegenstände unterscheiden: Kind hat einen eindeutigen
  // Singular; der Artikel und die Endung des Adjektivs müssen zusammenpassen.
  [
    rx(
      `^(?:ich|du|er|sie|wir|man) (?:gebe|gibst|gibt|geben|gab|gaben|schenke|schenkst|schenkt|schenken|schicke|schickt|schicken|zeige|zeigst|zeigt|zeigen) (?<d>der|das|dem) (?<j>(?:klein|jung|alt|nett|freundlich)(?:e[nmrs]?)?) Kind(?= (?:ein|eine|einen|das|die|den) (?:\\p{Ll}+ )?(?:Stift|Kugelschreiber|${thing})\\b)`,
    ),
    (m, put) => {
      // Die Endung wird im selben Bearbeitungsschritt ersetzt.
      const adjective = m.groups.j!;
      if (!/^\p{Ll}+$/u.test(adjective)) return;
      if (m.groups.d !== "dem") put("d", "dem", "deTwoObjects");
      if (!adjective.endsWith("en"))
        put(
          "j",
          adjective.replace(/e[nmrs]?$/u, "") + "en",
          "deAdjectiveEnding",
        );
    },
  ],
  // Ich gebe meine Mutter ein Geschenk.
  [
    rx(
      `^(?:ich|du|er|sie|wir|man) (?:gebe|gibst|gibt|geben|schenke|schenkst|schenkt|schenken|schicke|schickt|schicken|zeige|zeigst|zeigt|zeigen|erkläre|erklärt|erklären|bringe|bringt|bringen|kaufe|kauft|kaufen|schreibe|schreibt|schreiben|leihe|leiht|leihen) (?:heute |morgen |oft |immer )?(?<d>meine[nm]?|deine[nm]?|seine[nm]?|ihre[nm]?|unsere[nm]?|die|den|mein|dein|sein|ihr|unser) (?<n>${person}) (?=(?:heute |morgen |oft )?(?:ein|eine|einen|das|die|den|viele|neue) (?:\\p{Ll}+ )?${thing}\\b)`,
    ),
    (m, put) => {
      const { d, n } = m.groups as { d: string; n: string };
      if (/^ihr$/iu.test(m[0].slice(0, 3))) return;
      const number = onlyNumber(n);
      const gender: NounGroupGender | undefined =
        n === "Eltern" || number === "many" ? "p" : genderOfNoun(n);
      if (!gender) return;
      const to = determinerIn(d, gender, "dat");
      const noun = nounIn(n, gender, "dat");
      if (!to || to === d.toLowerCase()) return;
      put("d", to, "deTwoObjects");
      if (noun !== n) put("n", noun, "deDativePlural");
    },
  ],
  // Wir sprechen über dem Film. Ich denke an meiner Mutter.
  [
    rx(
      `\\b(?:(?<a>wart(?:e|est|et|en|ete)|hoff(?:e|st|t|en)|freu(?:e|st|t|en) (?:ich )?(?:mich|dich|sich|uns)|acht(?:e|et|en)|verzicht(?:e|et|en)|reagier(?:e|t|en)|konzentrier(?:e|st|t|en) (?:mich|dich|sich|uns)|bereit(?:e|et|en) (?:mich|dich|sich|uns)|antwort(?:e|et|en))|(?<b>denk(?:e|st|t|en)|erinner(?:e|st|t|n) (?:ich )?(?:mich|dich|sich|uns)|glaub(?:e|st|t|en)|gewöhn(?:e|t|en) (?:mich|dich|sich|uns))|(?<c>sprech(?:e|t|en)|spricht|red(?:e|et|en)|diskutier(?:e|t|en)|ärger(?:e|st|t|n) (?:ich )?(?:mich|dich|sich|uns)|lach(?:e|t|en)|berichte[tn]?|informier(?:e|t|en) (?:mich|dich|sich|uns)|beschwer(?:e|t|en) (?:mich|dich|sich|uns)|freu(?:e|st|t|en) (?:mich|dich|sich|uns)))(?: (?:ich|du|er|sie|wir|man|oft|immer|schon|sehr|heute|noch|nicht|gerade|gern|viel|lange|jetzt|auch|nur)){0,3} (?<p>auf|an|über) (?<d>dem|der|(?:mein|dein|sein|ihr|unser|dies|ein|kein)e[mr]) (?:(?<j>\\p{Ll}+en) )?(?<n>\\p{Lu}\\p{Ll}+)(?!-)(?! \\p{Lu})`,
    ),
    (m, put, s) => {
      const { a, b, c, p, d, n, j } = m.groups as Record<
        string,
        string | undefined
      >;
      if (
        p !== (a ? "auf" : b ? "an" : c ? "über" : "") &&
        !(c && /^freu/iu.test(c))
      )
        return;
      // "Ich warte auf dem Hügel": a place, unless it is something to wait for
      if (/^wart/iu.test(m[0]) && !personWord(n!) && !awaited.test(n!)) return;
      // Auch Fest und Reise bezeichnen einen Ort oder Zeitraum.
      // Bei „sich auf dem Fest über etwas freuen“ ist auf eine freie
      // Ortsangabe; den Dativ nicht in die Erwartung eines Fests umdeuten.
      if (
        p === "auf" &&
        /^freu/iu.test(m[0]) &&
        (/^(?:Fest|Reise|Konzert|Ausflug|Veranstaltung|Treffen)$/u.test(n!) ||
          /\büber (?:den|die|das|einen|eine|ein|jeden|jede|jedes|seine|ihre|meine)\b/u.test(
            s.slice(m.index + m[0].length),
          ))
      )
        return;
      if (spot.test(n!) || /\b(?:vorbei|entlang|zusammen)\b/u.test(s)) return;
      // auf der Suche warten, an der Uni: only a singular thing or person
      const forms = nounForms(n!).filter((f) => f.cases.has("dat"));
      const gender = forms.length === 1 ? forms[0]!.gender : genderOfNoun(n!);
      if (!gender || gender === "p") return;
      if (/r$/u.test(d!) !== (gender === "f")) return;
      const to = determinerIn(d!, gender, "acc");
      if (!to || to === d) return;
      put("d", to, "deVerbPrepositionCase");
      if (j)
        put(
          "j",
          j.replace(/en$/u, "") + adjectiveEnding(to, gender, "acc"),
          "deAdjectiveEnding",
        );
    },
  ],
  // Der Possessivartikel mit -en und ein maskulines Singularobjekt
  // belegen den Akkusativ; ein freies Orts-/Zeitadverbial bleibt unberührt.
  [
    rx(
      "\\bfreu(?:e|st|t|en) (?:ich )?(?:mich|dich|sich|uns) (?:schon |sehr |auch |so ){0,2}auf (?:meinen|deinen|seinen|ihren|unseren|euren) (?<j>nett|kurz|lang|schön|gut|neu|alt|lieb|freundlich|gemeinsam|geplant|erwartet|baldig) (?<n>Besuch|Urlaub|Ausflug|Abend|Sommer|Winter|Geburtstag|Kurs)(?![\\p{L}-])",
    ),
    (m, put) => {
      if (
        onlyNumber(m.groups.n!) === "one" &&
        genderOfNoun(m.groups.n!) === "m"
      )
        put("j", m.groups.j! + "en", "deAdjectiveEnding");
    },
  ],
  // Ich freue mich für das Wochenende.
  [
    rx(
      "\\bfreu(?:e|st|t|en) (?:ich )?(?:mich|dich|sich|uns) (?:schon |sehr |auch |so ){0,2}(?<p>für) (?:das|die|den|meinen|unseren|unsere|meine|deinen) (?:Wochenende|Urlaub|Ferien|Party|Sommer|Winter|Geburtstag|Reise|Konzert|Feier|Hochzeit|(?<o>Besuch|Essen)|Ausflug|Sonntag|Samstag|Freitag|Treffen|Fest|Abend|Kurs)\\b",
    ),
    (m, put, s) => {
      // auf or über unseren Besuch? Only a coming visit is certain.
      if (m.groups.o && !coming.test(s)) return;
      put("p", "auf", "deVerbPreposition");
    },
  ],
  // Er träumt über ein Haus.
  [
    rx(
      "\\bträum(?:e|st|t|en) (?:oft |immer |schon |auch |manchmal )?(?<x>(?:über|für|auf) (?<d>eine?|einen|mein|meine|meinen|sein|seine|seinen|ihr|ihre|ihren|unser|unsere|den|die|das) (?:(?<j>\\p{Ll}+e[nsr]?) )?(?<n>\\p{Lu}\\p{Ll}+))",
    ),
    (m, put) => {
      const { d, n, j } = m.groups as Record<string, string | undefined>;
      if (/^Wolke/u.test(n!)) return;
      const number = onlyNumber(n!);
      const gender =
        number === "many"
          ? "p"
          : number === "one"
            ? genderOfNoun(n!)
            : undefined;
      const to = gender && determinerIn(d!, gender, "dat");
      if (!to) return;
      const article = to === "dem" ? "vom" : "von " + to;
      put(
        "x",
        `${article} ${j ? j.replace(/e[nsr]?$/u, "") + "en " : ""}${nounIn(n!, gender, "dat")}`,
        "deVerbPreposition",
      );
    },
  ],
  // Ich interessiere mich über Musik. Sie ist stolz über ihren Sohn.
  [
    rx(
      "\\binteressier(?:e|st|t|en) (?:ich )?(?:mich|dich|sich|uns) (?:sehr |auch |nicht |besonders ){0,2}(?<p>über|an|auf|in|mit)\\b(?= (?:\\p{Lu}|die |das |den |ein |eine ))",
    ),
    (m, put, s) => {
      const p = m.groups.p!;
      // "Sie interessiert sich in der Schule …": a place
      if (/^(?:in|an|auf)$/u.test(p) && / für /u.test(s)) return;
      put("p", "für", "deVerbPreposition");
    },
  ],
  [
    rx(
      "\\b(?:bin|bist|ist|sind|war|waren) (?:ich |sie |er |wir )?(?:sehr |so |auch )?stolz (?<p>über|für) (?=(?:mein|dein|sein|ihr|unser)e?n? \\p{Lu}|dich|mich|ihn|uns|euch)",
    ),
    (m, put) => put("p", "auf", "deVerbPreposition"),
  ],
  // Das Relativpronomen ist Subjekt, wenn vor dem finiten Hilfsverb
  // nur ein Kasusobjekt bzw. eine Zeitangabe steht. Die geschlossene
  // Verbgruppe schließt ein weiteres Subjekt und Objektlesarten aus.
  [
    rx(
      "(?:^|\\b(?:ist|war|sind|waren|kenne|habe) )(?<a>das|der|die|ein|eine|kein|mein|meine|dieses|dieser|diese) (?:\\p{Ll}+(?:e|er|es|en) )?(?<n>\\p{Lu}\\p{Ll}+), (?<r>der|die|das|den|dem|denen) (?:(?:mir|dir|ihm|uns|euch|ihnen|mich|dich|ihn) )?(?:(?:gestern|heute|schon|eben|gerade|dort|hier|noch|nicht|nie) ){0,3}(?:(?:geholfen|gedankt|geantwortet|gesehen|besucht|angerufen|gearbeitet) (?<h>hat|haben)|(?:angekommen|gekommen|gegangen|geblieben|abgereist) (?<b>ist|sind))(?=\\s*(?:$|[,.!?]))",
    ),
    (m, put) => {
      const { n, r, h, b } = m.groups as Record<string, string | undefined>;
      const number = onlyNumber(n!);
      const gender =
        number === "many"
          ? "p"
          : number === "one"
            ? genderOfNoun(n!)
            : undefined;
      if (
        !gender ||
        (gender === "p") !== /^(?:haben|sind)$/u.test(h ?? b ?? "")
      )
        return;
      const to = { m: "der", f: "die", n: "das", p: "die" }[gender];
      if (r !== to) put("r", to, "deRelativeForm");
    },
  ],
  // Das Buch, die ich lese. Der Film, der ich gesehen habe.
  [
    rx(
      "(?:^|\\b(?:ist|war|kenne|habe) )(?<a>das|der|die|ein|eine|kein|mein|meine|dieses|dieser|diese) (?:\\p{Ll}+(?:e|er|es) )?(?<n>\\p{Lu}\\p{Ll}+), (?<r>der|die|das|den) (?:ich|du|er|wir|man) (?<c>[^.!?,;:]+)(?=\\s*[,.!?]|$)",
    ),
    (m, put) => {
      const { n, r, c } = m.groups as Record<"n" | "r" | "c", string>;
      const gender = genderOfNoun(n);
      if (!gender || onlyNumber(n) !== "one") return;
      const words = c.trim().split(/\s+/u);
      const verbs = words
        .slice(-2)
        .flatMap((w) => germanVerbForms(w).map((f) => f[0]));
      if (
        !verbs.length ||
        verbs.some((v) =>
          /^(?:helfen|danken|gehören|gefallen|folgen|antworten|vertrauen|begegnen|geben|schenken|zeigen|sagen|erzählen|widersprechen|zuhören|zustimmen|glauben|schaden|dienen|verzeihen|gratulieren|raten|drohen|ausweichen|nachlaufen|ähneln|misstrauen)$/u.test(
            v,
          ),
        )
      )
        return;
      if (
        /\b(?:widersprochen|zugehört|zugestimmt|geglaubt|geschadet|gedient|verziehen|gratuliert|geraten|gedroht|misstraut|ausgewichen|angehört|gefolgt|vertraut|begegnet)\b/u.test(
          c,
        )
      )
        return;
      // A second object would leave another role for the pronoun.
      if (/\b(?:einen|den|das|ein|eine|die)\b/iu.test(c)) return;
      const to = { m: "den", f: "die", n: "das" }[gender];
      if (to === r) return;
      put("r", to, "deRelativeForm");
    },
  ],
  [
    rx(
      "(?:^|\\b(?:ist|war|sind|waren|kenne|habe) )(?:das|der|die|den|ein|eine|einen|mein|meine|meinen|diese[rsn]?) (?:\\p{Ll}+(?:e|er|es|en) )?(?<n>\\p{Lu}\\p{Ll}+), (?:mit|von|bei|aus|nach) (?<r>den|der|die|das|dem) (?:ich|du|er|wir|man|sie)\\b",
    ),
    (m, put) => {
      const { n, r } = m.groups as { n: string; r: string };
      const number = onlyNumber(n);
      const gender =
        number === "many"
          ? "p"
          : number === "one"
            ? genderOfNoun(n)
            : undefined;
      if (!gender) return;
      const to = { m: "dem", n: "dem", f: "der", p: "denen" }[gender];
      if (to !== r) put("r", to, "deRelativeForm");
    },
  ],
  // Ich mochte eine Fahrkarte haben.
  [
    rx(
      "^(?:Guten (?:Tag|Morgen|Abend), )?ich (?<v>mochte) (?!nicht|nie|immer|früher|damals)(?:gern |gerne |bitte )?(?:(?:(?!nicht\\b|kein)\\p{L}+) ){1,5}(?:haben|bestellen|kaufen|reservieren|buchen|mieten|wissen)(?=\\s*(?:$|[.!?]))",
    ),
    (m, put, s) => {
      if (
        !/\b(?:als|damals|früher|gestern|nicht|nie|kein\p{L}*|immer|lieber)(?!\p{L})/iu.test(
          s,
        )
      )
        put("v", "möchte", "dePoliteWish");
    },
  ],
  // Das Wasser ist genug warm.
  [
    rx(
      "\\b(?:ist|sind|war|waren|bin|bist|sei|wäre) (?:nicht |noch nicht |jetzt |schon )?(?<x>genug (?<a>groß|klein|warm|kalt|alt|jung|gut|stark|schnell|lang|kurz|hoch|breit|reif|reich|hell|laut|klug|mutig|gesund|fit|schön|sauber|sicher|weit|schwer|leicht|bekannt|vorsichtig))(?=\\s*(?:$|[.,!?])| (?:für|um|zum|zur)\\b)|\\b(?<y>genug (?<b>groß|klein|warm|kalt|alt|jung|gut|stark|schnell|lang|kurz|hoch|breit|reif|reich|hell|laut|klug|mutig|gesund|fit|sicher|verantwortungsbewusst)) (?:ist|sind|war|waren|bin|bist)(?=\\s*(?:$|[.,!?]))",
    ),
    (m, put) =>
      put(
        m.groups.x ? "x" : "y",
        (m.groups.a ?? m.groups.b) + " genug",
        "deEnough",
      ),
  ],
  // Ich kann mit deiner Meinung nicht zustimmen.
  [
    rx(
      "\\b(?<x>mit (?<n>(?:meiner|deiner|seiner|ihrer|eurer|unserer|dieser|der|diesem|dem|seinem|ihrem|deinem) (?:\\p{Ll}+en )?(?:Meinung|Aussage|Idee|Vorschlag|Plan|Entscheidung|These|Ansicht|Autor|Autorin|Behauptung|Argument))) (?:nicht |völlig |voll |ganz |auch |nur )*(?:zustimme|zustimmst|zustimmt|zustimmen|zuzustimmen|zugestimmt|zu(?=\\s*(?:$|[.!?])))",
    ),
    (m, put, s) => {
      if (/zu$/u.test(m[0]) && !/\bstimm(?:e|st|t|en)\b/u.test(s)) return;
      put("x", m.groups.n!, "deVerbNoPreposition");
    },
  ],
  // Das hat der Kindern geschadet. Er hilft der Kindern.
  [
    rx(
      "(?<=(?:^|\\s)(?!(?:in|an|auf|von|mit|aus|bei|zu|nach|vor|seit|unter|über|neben|hinter|zwischen|gegenüber|wegen|trotz|während|statt|und|oder|als|wie|nicht nur) )\\p{Ll}+ )(?<d>der) (?:\\p{Ll}+en )?(?<n>\\p{Lu}\\p{Ll}+)(?= (?:(?:nicht|sehr|viel|fast|nur|oft|auch|immer|schon|gut|wirklich|mehr) )*(?:geschadet|geholfen|gedankt|gefallen|gehört|gratuliert|vertraut|geantwortet|gefolgt|schadet|hilft|helfen|schaden)(?=\\s*(?:$|[.,!?]| (?:hat|haben|hatte|wird|kann|können|soll|will))))",
    ),
    (m, put) => {
      const { n } = m.groups as { n: string };
      if (onlyNumber(n) !== "many") return;
      const to = nounIn(n, "p", "dat");
      put("d", cap(m.groups.d!, "den"), "deDativeVerb");
      if (to !== n) put("n", to, "deDativeVerb");
    },
  ],
  // Bücher über der Natur, Gesetze über der Umwelt
  [
    rx(
      "\\b(?:Buch|Bücher|Film|Filme|Information|Informationen|Gesetz|Gesetze|Gesetzen|Diskussion|Diskussionen|Bericht|Berichte|Gespräch|Gespräche|Vortrag|Geschichte|Geschichten|Meinung|Fragen|spreche|sprechen|spricht|gesprochen|diskutieren|diskutiert|berichtet|berichten|informiert|schreiben|geschrieben) über (?<d>der) (?:\\p{Ll}+en )?(?<n>Natur|Umwelt|Politik|Kriminalität|Religion|Liebe|Zukunft|Vergangenheit|Schule|Arbeit|Familie|Gesundheit|Wirtschaft|Gesellschaft|Technik|Kunst|Musik|Geschichte|Situation|Freiheit|Bildung|Erziehung|Reise|Kultur|Sprache|Gleichberechtigung|Rolle|Bedeutung|Rede)(?!\\p{L})",
    ),
    (_, put) => put("d", "die", "deVerbPrepositionCase"),
  ],
  // Das ist auf einer Krankheit zurückzuführen.
  [
    rx(
      "\\bauf (?<d>einer|der|dieser|seiner|ihrer) (?:\\p{Ll}+en )?(?<n>\\p{Lu}\\p{Ll}+)(?:, [^,]*,)? (?:zurückzuführen|zurückführen|zurückgeführt|zurückgeht)\\b",
    ),
    (m, put) => {
      if (
        genderOfNoun(m.groups.n!) === "f" &&
        onlyNumber(m.groups.n!) === "one"
      )
        put(
          "d",
          m.groups.d!.replace(/^der$/u, "die").replace(/er$/u, "e"),
          "deVerbPrepositionCase",
        );
    },
  ],
  // Im Deutschland arbeiten viele Leute.
  [
    rx(
      "\\b(?<x>im) (?=(?:Deutschland|Österreich|Frankreich|Italien|Spanien|Polen|England|Griechenland|Portugal|Russland|China|Japan|Indien|Brasilien|Kanada|Amerika|Europa|Afrika|Asien|Ägypten|Syrien|Afghanistan|Belgien|Schweden|Norwegen|Dänemark|Finnland|Ungarn|Berlin|München|Hamburg|Wien|Köln)(?=\\s*(?:$|[.,!?])| (?!des|der|von|vor|nach|im|um|zu|zur|zwischen|südlich|nördlich|östlich|westlich|ohne|mit)\\p{Ll}))",
    ),
    (m, put) => put("x", cap(m.groups.x!, "in"), "deInCountry"),
  ],
  // Die Studierende lernen viel.
  [
    rx(
      "${start}die (?<n>Studierende|Angestellte|Erwachsene|Verwandte|Bekannte|Jugendliche|Kranke|Arbeitslose|Reisende|Behinderte|Verletzte|Obdachlose|Auszubildende|Lernende|Beamte|Fremde) (?:sind|haben|waren|hatten|können|müssen|sollen|wollen|werden|\\p{Ll}{3,}en)\\b".replace(
        "${start}",
        start,
      ),
    ),
    (m, put, s) => {
      const verb = / (\p{L}+)$/u.exec(m[0])![1]!;
      if (
        /^(?:sind|haben|waren|hatten|können|müssen|sollen|wollen|werden)$/u.test(
          verb,
        ) ||
        verbIs(verb, "present")
      )
        if (!/\b(?:dass|weil|wenn)\b/u.test(s.slice(0, m.index + 3)))
          put("n", m.groups.n! + "n", "deAdjectiveEnding");
    },
  ],
  // …, dass die Unterricht langweilig ist
  [
    rx(
      "(?:^|, |\\b(?:und|aber) )(?:dass|weil|wenn|obwohl|ob|da) (?<d>die|den|das|der) (?<n>\\p{Lu}\\p{Ll}+) (?<r>[^,;:.!?]*?)(?<v>\\p{Ll}+)(?=\\s*(?:$|[.,;!?]))",
    ),
    (m, put) => {
      const { d, n, r, v } = m.groups as Record<"d" | "n" | "r" | "v", string>;
      const gender = genderOfNoun(n);
      if (
        !gender ||
        onlyNumber(n) !== "one" ||
        nounForms(n).some((f) => f.gender !== gender)
      )
        return;
      // Only a determiner that fits the noun in no case is surely wrong.
      const fits = (["nom", "acc", "dat", "gen"] as const).some(
        (k) => determinerIn("die", gender, k) === d,
      );
      if (fits) return;
      if (
        !/^(?:ist|war|wird|hat|kann|muss|soll|darf|macht|hilft|beginnt|endet|stattfindet|dauert|kostet|funktioniert)$/u.test(
          v,
        )
      )
        return;
      if (
        /(?:^|\s)(?:ich|du|er|es|wir|ihr|man|der|die|das|ein|eine|\p{Lu}\p{Ll}+) /u.test(
          r,
        ) &&
        !/\b(?:im|am|in|für|mit|zu|auf|an|bei|von|zum|zur|um) /u.test(r)
      )
        return;
      put("d", { m: "der", f: "die", n: "das" }[gender], "deCaseForm");
    },
  ],
  // Ich mochte einen Kaffee, bitte.
  [
    rx(
      "\\b(?<v>mochte|mochten)\\b(?=[^.!?]*\\bbitte\\b)|\\bich (?<w>mochte) (?=(?:Sie|dich|euch|Ihnen) [^.!?,]*\\b(?:bitten|fragen|einladen|informieren|danken|sprechen)\\b)",
    ),
    (m, put) =>
      put(
        m.groups.v ? "v" : "w",
        (m.groups.v ?? m.groups.w)!.replace("o", "ö"),
        "dePoliteWish",
      ),
  ],
  // Ich lerne deutsch.
  [
    rx(
      `\\b(?:lern(?:e|st|t|en|te|ten)|unterricht(?:e|et|en)|studier(?:e|t|en)|auf|kann|können|mein|mein gutes) (?:(?:ich|wir|er|sie|du|gern|gerne|seit \\p{L}+ \\p{L}+|jetzt|auch|hier|gut|viel) ){0,2}(?<l>${language})(?=\\s*(?:$|[.,!?]| (?:und|in|an|mit|seit|am|bei|weil|zu|für|im|lernen|sprechen|gut|nicht|sehr|als|kurs)\\b))`,
    ),
    (m, put) => {
      const l = m.groups.l!;
      if (/^\p{Lu}/u.test(l)) return;
      // "kann deutsch sprechen" is fine in small letters as well.
      if (/^(?:kann|können)/iu.test(m[0])) return;
      put("l", l[0]!.toUpperCase() + l.slice(1), "deLanguageName");
    },
  ],
  // Ich mag kalte Wasser.
  [
    rx(
      "\\b(?:(?:ich|du|er|wir|man|sie) (?:mag|magst|mögen|trinke|trinkst|trinkt|trinken|esse|isst|essen|kaufe|kauft|kaufen|brauche|braucht|brauchen|bestelle|bestellen)|(?:trinke|esse|kaufe|brauche|mag) ich) (?:gern |gerne |nur |oft |kein |auch |immer ){0,2}(?<a>(?:kalt|warm|heiß|frisch|gut|deutsch|schwarz|grün|rot|weiß|italienisch|mager|gesund)(?:e|er|es|en)) (?<n>Wasser|Bier|Fleisch|Obst|Gemüse|Brot|Essen|Kaffee|Tee|Wein|Saft|Käse|Fisch|Reis|Milch|Butter|Schokolade)(?=\\s*(?:$|[.!?,]| (?:und|mit|am|zum)\\b))",
    ),
    (m, put) => {
      const { a, n } = m.groups as { a: string; n: string };
      if (/kein $/iu.test(m[0].slice(0, m[0].length - a.length - n.length - 1)))
        return;
      const gender = genderOfNoun(n);
      if (!gender) return;
      put(
        "a",
        a.replace(/e[nrs]?$/u, "") + { m: "en", f: "e", n: "es" }[gender],
        "deAdjectiveEnding",
      );
    },
  ],
  // Der Wohnung ist zu klein.
  [
    rx(
      `^(?<d>der) (?<n>\\p{Lu}\\p{Ll}+) (?:ist|war) (?:(?:sehr|zu|nicht|leider|auch|so|heute|ganz|nur) ){0,2}${thingState}${stop}|^(?<e>der) (?<k>\\p{Lu}\\p{Ll}+) (?:(?:macht|gefällt) (?:mir|uns|ihm|ihr|dir|allen|den Kindern|viel|keinen|großen)|beginnt|dauert|endet|kostet|schmeckt|funktioniert|steht|liegt|hängt)\\b`,
    ),
    (m, put, s) => {
      // A fronted dative may precede the subject in separable dative frames.
      if (
        m.groups.k &&
        /\b(?:zugrunde|gegen\u00fcber|zugute)\b/u.test(
          s.slice(m.index! + m[0].length),
        )
      )
        return;
      const n = (m.groups.n ?? m.groups.k)!;
      if (genderOfNoun(n) !== "f" || onlyNumber(n) !== "one" || personWord(n))
        return;
      put(m.groups.n ? "d" : "e", "Die", "deCaseForm");
    },
  ],
  // Das hängt vom das Wetter ab. Glückwunsch zum deinen Geburtstag
  [
    rx(
      "\\b(?<x>(?<p>vom|zum|zur|beim|im|am) (?<o>(?:mein|dein|sein|ihr|unser|dies)(?:e[nmrs]?)?)) (?:(?<j>\\p{Ll}+e[nmrs]?) )?(?<n>\\p{Lu}\\p{Ll}+)(?! \\p{Lu})(?!-)",
    ),
    (m, put) => {
      const { p, o, j, n } = m.groups as Record<"p" | "o" | "j" | "n", string>;
      const gender = onlyNumber(n) === "one" ? genderOfNoun(n) : undefined;
      const to = gender && determinerIn(o, gender, "dat");
      if (!to) return;
      const base = {
        vom: "von",
        zum: "zu",
        zur: "zu",
        beim: "bei",
        im: "in",
        am: "an",
      }[p.toLowerCase()]!;
      put("x", cap(p, base + " " + to), "deShortArticle");
      if (j) put("j", j.replace(/e[nmrs]?$/u, "") + "en", "deAdjectiveEnding");
    },
  ],
  [
    rx(
      "\\b(?<x>(?<p>vom|zum|zur|beim|im|am) (?:der|die|das|den|dem)) (?<n>\\p{Lu}\\p{Ll}+)(?! \\p{Lu})(?!-)",
    ),
    (m, put, s) => {
      const { p, n } = m.groups as { p: string; n: string };
      const gender = onlyNumber(n) === "one" ? genderOfNoun(n) : undefined;
      if (!gender || /^,/u.test(s.slice(m.index + m[0].length))) return;
      const base = {
        vom: "von",
        zum: "zu",
        zur: "zu",
        beim: "bei",
        im: "in",
        am: "an",
      }[p.toLowerCase()]!;
      const short = { von: "vom", zu: "zum", bei: "beim", in: "im", an: "am" }[
        base
      ]!;
      put(
        "x",
        cap(
          p,
          gender === "f" ? (base === "zu" ? "zur" : base + " der") : short,
        ),
        "deShortArticle",
      );
    },
  ],
  // Ich habe er gesehen.
  [
    rx(
      "\\b(?:ich|wir|du|sie) (?:habe|hast|haben) (?<p>er) (?:(?:gestern|heute|schon|nicht|nie|oft|gut|lange|am \\p{Lu}\\p{Ll}+|im \\p{Lu}\\p{Ll}+|in der \\p{Lu}\\p{Ll}+) ){0,2}(?:gesehen|getroffen|gefragt|besucht|angerufen|gehört|gefunden|verstanden|gekannt|eingeladen|abgeholt|vergessen|geliebt)\\b",
    ),
    (m, put) => put("p", "ihn", "deAccusativePronoun"),
  ],
  // mehr groß als
  [
    // "mehr breit als lang" compares two qualities and is right.
    rx(
      `\\b(?<x>mehr (?<q>${quality})) (?=als (?!${quality}\\b)(?!(?!(?:ich|du|er|sie|es|wir|ihr|je|früher|sonst|gestern|heute|zuvor|vorher|erwartet|gedacht|alle|andere|meine[rs]?|deine[rs]?|seine[rs]?|diese[rs]?)\\b)\\p{Ll}+\\s*(?:$|[.,;!?]))\\p{L})`,
    ),
    (m, put) =>
      put("x", comparatives[m.groups.q!.toLowerCase()]!, "deComparative"),
  ],
  // so alt als ich
  [
    rx(
      `\\b(?<!doppelt )(?:genau|nicht|genauso|ebenso|fast)? ?so (?:${quality}|viel|oft) (?<p>als) (?=(?:ich|du|er|sie|wir|ihr|mein|meine|dein|deine|sein|seine|ihre|der|die|das|${name})\\b)`,
    ),
    (m, put, s) => {
      // "so gut, als ob", "er war so jung, als er kam"
      const rest = s.slice(m.index + m[0].length);
      if (
        /^\p{L}+ [^.!?]*\p{Ll}/u.test(rest) &&
        rest
          .split(" ")
          .some(
            (w) =>
              /^\p{Ll}/u.test(w.replace(/[^\p{L}]/gu, "")) &&
              verbIs(w.replace(/[^\p{L}]/gu, ""), "present", "past"),
          )
      )
        return;
      put("p", "wie", "deSoWie");
    },
  ],
  // Das ist am besten Restaurant.
  [
    rx(
      "\\b(?:ist|war|sind) (?<x>am (?<q>(?:best|schönst|größt|kleinst|ältest|neuest|billigst|teuerst|wichtigst|höchst|längst)en) (?<n>\\p{Lu}\\p{Ll}+))(?=\\s*(?:$|[.,!?]| (?:der|in|von|für)\\b))",
    ),
    (m, put) => {
      const { q, n } = m.groups as Record<"q" | "n", string>;
      const gender = onlyNumber(n) === "one" ? genderOfNoun(n) : undefined;
      if (!gender) return;
      put(
        "x",
        `${determinerIn("der", gender, "nom")} ${q.slice(0, -1)} ${n}`,
        "deSuperlative",
      );
    },
  ],
  // Ich bin kein müde.
  [
    rx(
      `\\b(?:bin|bist|ist|sind|seid|war|waren) (?:ich |er |sie |das |es |heute ){0,2}(?<p>keine?) (?:sehr )?${state}${stop}`,
    ),
    (m, put) => put("p", "nicht", "deNotAdjective"),
  ],
  // Das ist nicht ein Problem. Ich habe nicht ein Auto.
  [
    rx(
      "\\b(?:(?:das|es|er|sie) ist|ich habe|wir haben|er hat|sie hat|ich brauche|es gibt) (?<x>nicht (?<d>ein|eine|einen)) (?:\\p{Ll}+(?:e|es|en|er) )?(?<n>\\p{Lu}\\p{Ll}+)(?=\\s*(?:$|[.!?]))",
    ),
    (m, put, s) => {
      if (
        /^(?:Wort|Mal|Tag|Cent|Euro|Mensch|Menschen|Moment|Stück|Tropfen|Minute|Sekunde|Stunde)$/u.test(
          m.groups.n!,
        )
      )
        return;
      if (/\b(?:sondern|einzig\p{L}*|nur|sogar)\b/u.test(s)) return;
      put("x", "k" + m.groups.d!, "deNoNoun");
    },
  ],
  // Ich trinke nicht Kaffee.
  [
    rx(
      "^(?:ich|er|sie|wir|man) (?:trinke|trinkt|trinken|esse|isst|essen|habe|hat|haben|brauche|braucht|brauchen|kaufe|kauft|kaufen) (?<x>nicht (?<n>Kaffee|Tee|Wein|Bier|Milch|Wasser|Fleisch|Fisch|Obst|Gemüse|Käse|Brot|Zucker|Reis|Alkohol|Zeit|Geld|Hunger|Durst|Angst|Hilfe|Lust|Glück))(?=\\s*(?:$|[.!?]))",
    ),
    (m, put) => {
      const n = m.groups.n!;
      const gender =
        /^(?:Kaffee|Tee|Wein|Fisch|Käse|Zucker|Reis|Alkohol|Hunger|Durst)$/u.test(
          n,
        )
          ? "m"
          : /^(?:Milch|Zeit|Angst|Hilfe|Lust)$/u.test(n)
            ? "f"
            : "n";
      put(
        "x",
        `${{ m: "keinen", f: "keine", n: "kein" }[gender]} ${n}`,
        "deNoNoun",
      );
    },
  ],
  // Ich fahre zu Berlin. Ich fahre in Berlin is a place and stays.
  [
    rx(
      `\\b(?:fahr(?:e|en|t)|fährst|fährt|flieg(?:e|st|t|en)|reis(?:e|t|en)|gefahren|geflogen|gereist|zieh(?:e|t|en)|fuhr(?:en)?|flog(?:en)?)\\b[^.!?,;:]{0,30}? (?<p>zu|zum|zur) (?<c>${city})(?=\\s*(?:$|[.,!?]| (?:und|mit|am|im|um|fahren|fliegen|gefahren|geflogen|gereist|reisen)\\b))`,
    ),
    (m, put) => put("p", "nach", "deToPlace"),
  ],
  [
    rx(
      `\\b(?<p>zu|zum|zur|in|nach) (?<c>${city}) (?=(?:fahren|fliegen|reisen|gefahren|geflogen|gereist|umziehen)\\b)`,
    ),
    (m, put, s) => {
      const p = m.groups.p!;
      if (
        /^(?:nach|in)$/iu.test(p) ||
        /\b(?:von|bis) /iu.test(s.slice(Math.max(0, m.index - 20), m.index))
      )
        return;
      put("p", "nach", "deToPlace");
    },
  ],
  // Ich gehe zu Hause.
  [
    rx(
      `${start}(?:(?:ich|du|er|wir|man) (?:gehe|gehst|geht|gehen|fahre|fährst|fährt|fahren|laufe|läuft|laufen)|(?:gehe|gehen|fahre|fahren) (?:ich|wir)) (?:(?:jetzt|heute|dann|morgen|schnell|allein|zu Fuß|mit dem \\p{Lu}\\p{Ll}+|um \\p{L}+ Uhr|um \\d+ Uhr|bald) ){0,2}(?<p>zu Haus(?:e)?)${stop}`,
    ),
    (m, put) => put("p", "nach Hause", "deToPlace"),
  ],
  // Finale Konjunktion mit eigenem Subjekt und finitem Verb.
  [
    rx(
      ",? (?<x>um) (?:ich|du|er|wir|ihr) (?<r>[^.,!?;:]+?) (?:kann|kannst|können|könnt|könnte|könntest|könnten|muss|musst|müssen|will|willst|wollen|darf|darfst|dürfen)(?=\\s*(?:$|[.,!?]))",
    ),
    (m, put) => {
      if (onlyInfinitive(m.groups.r!.split(" ").at(-1)!))
        put("x", "damit", "deSoThat");
    },
  ],
  // …, dass viele Leute kommen wurden.
  [
    rx(
      "\\b(?:dass|ob|weil|wenn) (?<s>[^.,!?;:]+?) (?<i>\\p{Ll}+n) (?<x>wurden?)(?=\\s*(?:$|[.,!?]))",
    ),
    (m, put) => {
      const { s: before, i } = m.groups as { s: string; i: string };
      const who = before.split(/\b(?:dass|ob|weil|wenn) /u).at(-1)!;
      if (!onlyInfinitive(i) || /\b(?:von|durch|zu)\b/u.test(who)) return;
      const many = /^(?:wir|viele|mehrere|alle|einige)(?!\p{L})/iu.test(who);
      const one =
        /^(?:ich|er|es|man|(?:mein|dein|sein|ihr|unser|der|das|ein) \p{Lu}\p{L}+)(?!\p{L})/iu.test(
          who,
        );
      put(
        "x",
        many ? "würden" : one ? "würde" : m.groups.x!.replace("u", "ü"),
        "deWouldForm",
      );
    },
  ],
  // München ist einer schöne Stadt.
  [
    rx(
      "\\b(?:ist|war|bleibt|wird|wäre) (?:(?:auch|wirklich|noch|sicher|für mich) )?(?<x>einer) (?<a>(?:\\p{Ll}+e,? )*\\p{Ll}+e) (?<n>\\p{Lu}\\p{L}+)(?=\\s*(?:$|[.,!?]| (?:und|mit|in|für|von|aus|am|im)\\b))",
    ),
    (m, put) => {
      if (genderOfNoun(m.groups.n!) === "f") put("x", "eine", "deCaseIs");
    },
  ],
  // nach die Türkei
  [
    rx(
      "\\b(?<x>(?:nach|zu|zur|zum|in|in der|nach der) (?:die )?(?<c>Türkei|Schweiz|Ukraine|Slowakei|Mongolei|USA|Niederlande))(?=\\s*(?:$|[.,!?]| \\p{Ll}))",
    ),
    (m, put, s) => {
      const x = m.groups.x!;
      const next = /^ (\p{Ll}+)/u.exec(s.slice(m.index + x.length))?.[1];
      if (
        next &&
        !/^nach die /iu.test(x) &&
        !/^(?:und|mit|am|im|um|fahren|fliegen|gefahren|geflogen|gereist|reisen)$/u.test(
          next,
        )
      )
        return;
      const to = "in die " + m.groups.c!;
      if (x.toLowerCase() === to.toLowerCase()) return;
      if (!/^nach (?:die )?/iu.test(x) || /^nach der/iu.test(x)) return;
      if (
        !/\b(?:fahr|fähr|flieg|flog|geflogen|gefahren|reis|gereist|geh|zieh|möchte|will|komm|gezogen)/iu.test(
          s,
        )
      )
        return;
      put("x", cap(x, to), "deCountryArticle");
    },
  ],

  // In Montag habe ich Kurs.
  [
    rx(
      `(?:^|\\b(?!(?:von|bis) ))(?<p>in|im|um) (?<d>${day}|${day}(?:abend|morgen|nachmittag))(?=\\s*(?:$|[.,!?]| \\p{Ll}))`,
    ),
    (m, put) => {
      put("p", cap(m.groups.p!, "am"), "deTimePreposition");
    },
  ],
  [
    rx(
      `^(?<p>am|an|um) (?<d>${season}) (?=(?:fahre|fahren|fährt|fliege|fliegen|reise|reisen|gehe|gehen|geht|mache|machen|macht|habe|haben|hat|bin|sind|war|waren|besuche|besuchen|arbeite|arbeiten|spiele|spielen|beginnt|ist es|regnet|schneit|schwimme|schwimmen) )`,
    ),
    (m, put) => put("p", cap(m.groups.p!, "im"), "deTimePreposition"),
  ],
  [
    rx(
      `^(?<p>um|in) (?<d>Morgen|Abend|Nachmittag|Vormittag|Wochenende) (?=\\p{Ll}+ (?:ich|wir|er|sie|du)\\b)`,
    ),
    (m, put) => put("p", "Am", "deTimePreposition"),
  ],
  [
    rx(
      "(?<!\\p{L} bis )\\b(?<p>in|an|am|zu) (?:\\d{1,2}(?:[:.]\\d\\d)?|ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|halb \\p{Ll}+) Uhr\\b",
    ),
    (m, put, s) => {
      // "von acht bis zehn Uhr", "Punkt acht Uhr"
      if (/\b(?:verschob|verschieb|verleg|gestellt|stell)/iu.test(s)) return;
      put("p", cap(m.groups.p!, "um"), "deTimePreposition");
    },
  ],
  // Am 2020 bin ich
  [
    rx(
      "^(?<x>(?:am|im|an|um) (?<y>(?:19|20)\\d\\d)) (?=\\p{Ll}+ (?:ich|wir|er|sie|es|du|man|mein|meine|die|der|das)\\b)",
    ),
    (m, put) => put("x", m.groups.y!, "deYear"),
  ],
  // Für zwei Jahren lerne ich Deutsch.
  [
    rx(
      "\\b(?<p>für|vor|von) (?:\\d+|ein(?:em|er)|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|vielen) (?<n>Jahren|Monaten|Wochen|Tagen|Monat|Jahr|Woche)\\b",
    ),
    (m, put, s) => {
      if (
        !/^für/iu.test(m[0]) ||
        /^für \p{L}*\d* Wochen/iu.test(m[0]) ||
        (/\b(?:Woche|Jahr|Monat)$/u.test(m[0]) && !/ein(?:em|er) /iu.test(m[0]))
      )
        return;
      // "Ich habe mich sofort für drei Monaten angemeldet": a length of time
      // that has not begun. Only the case is wrong.
      if (
        /\b(?:sofort|ab|bis|nur|morgen|bald|nächste[nmrs]?|gebucht|gemietet|gesperrt|\p{Ll}+ge\p{Ll}+(?:t|en)|(?:be|ver|er|ent)\p{Ll}{3,}t)(?!\p{L})/iu.test(
          s,
        )
      ) {
        if (
          /^(?:Jahr|Monat|Tag)en$/u.test(m.groups.n!) &&
          !/vielen/u.test(m[0])
        )
          put("n", m.groups.n!.slice(0, -1), "deCasePreposition");
        return;
      }
      if (
        !/\b(?:lerne|lernst|lernt|lernen|wohne|wohnst|wohnt|wohnen|lebe|lebt|leben|arbeite|arbeitet|arbeiten|studiere|studiert|studieren|bin|ist|sind|habe|hat|haben|spiele|spielt|spielen|kenne|kennt|kennen|warte|wartet|warten)\b/iu.test(
          s,
        )
      )
        return;
      if (
        /\b(?:werde|wird|will|möchte|muss|kann|soll|war|hatte|ge\p{Ll}+t|ge\p{Ll}+en)\b/iu.test(
          s.replace(/\bgern(?:e)?\b/giu, ""),
        )
      )
        return;
      put("p", cap(m.groups.p!, "seit"), "deSince");
    },
  ],
  // Greetings
  [
    rx(
      "\\bMit (?<a>freundlich(?:e|er|em|es|en)) (?<n>Grüße|Grüßen|Gruß)(?=\\s*(?:$|[.,!\\n]))",
    ),
    (m, put) => {
      const { a, n } = m.groups as { a: string; n: string };
      if (
        /^freundlichen Grüßen$/u.test(`${a} ${n}`) ||
        (n === "Gruß" && a === "freundlichem")
      )
        return;
      if (n === "Gruß") return put("a", "freundlichem", "deGreeting");
      if (a !== "freundlichen") put("a", "freundlichen", "deGreeting");
      if (n !== "Grüßen") put("n", "Grüßen", "deGreeting");
    },
  ],
  [
    rx(
      "^(?<a>Schöne|Schöner|Schönen|Gute|Guter|Guten|Schönes|Gutes) (?<n>Wochenende|Tag|Abend|Morgen|Nacht|Reise|Urlaub|Feierabend|Gruß|Appetit)(?=\\s*(?:$|[.,!]))",
    ),
    (m, put) => {
      const { a, n } = m.groups as { a: string; n: string };
      const end = /^(?:Wochenende)$/u.test(n)
        ? "es"
        : /^(?:Nacht|Reise)$/u.test(n)
          ? "e"
          : "en";
      put("a", a.replace(/e[nrs]?$/u, "") + end, "deGreeting");
    },
  ],
  [
    rx(`(?:^|, |\\n)(?<a>liebe|lieber) (?<n>${name})(?=\\s*(?:$|[.,!\\n]))`),
    (m, put) => {
      const { a, n } = m.groups as { a: string; n: string };
      put("a", cap(a, male.has(n) ? "lieber" : "liebe"), "deGreeting");
    },
  ],
];
function dative(p: string) {
  if (p === "Ihn") return "Ihnen";
  return { mich: "mir", dich: "dir", ihn: "ihm" }[p.toLowerCase()]!;
}

export function germanEverydayErrors(
  text: string,
  support: Support,
  known: readonly WritingIssue[],
  /** A second reading of the sentence is as likely as this correction. */
  doubtful: (issue: WritingIssue) => boolean = () => false,
): WritingIssue[] {
  if (text.length > 2400) return [];
  const found: WritingIssue[] = [];
  const add = (s: string, at: number, edits: readonly CaseEdit[]) => {
    const changes = edits
      .map(([from, to, replacement, ruleId]): WritingIssue => {
        const original = s.slice(from, to);
        return {
          start: at + from,
          end: at + to,
          original,
          replacement,
          ruleId,
          message: germanEverydayNote(
            ruleId,
            support,
            replacement.trim(),
            original.trim(),
          ),
        };
      })
      .filter((c) => c.original !== c.replacement);
    if (changes.some(doubtful)) return;
    if (
      changes.some((c) =>
        [...known, ...found].some((k) => k.start < c.end && c.start < k.end),
      )
    )
      return;
    found.push(...changes);
  };
  for (const part of text.matchAll(
    /(?:[^.!?\n\r]|\.(?=\s*\p{Ll})|[.!?](?=[\p{L}\d]))+[.!?]*/gu,
  )) {
    const s = part[0].trimStart();
    const at = part.index + part[0].length - s.length;
    if (s.length > 400 || !/\p{Ll}/u.test(s)) continue;
    for (const [pattern, edit] of rules) {
      for (const m of matchesOf(pattern, s) as Iterable<Match>) {
        const edits: CaseEdit[] = [];
        edit(
          m,
          (group, replacement, id) => {
            const range = m.indices.groups[group]!;
            edits.push([range[0], range[1], replacement, id]);
          },
          s,
        );
        add(s, at, edits);
      }
    }
    for (const group of germanCaseErrors(s)) add(s, at, [group]);
  }
  return found;
}
