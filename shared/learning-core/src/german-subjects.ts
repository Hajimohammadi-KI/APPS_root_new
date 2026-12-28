import { germanPerson } from "./everyday-nouns";
import { germanVerbForms, type VerbNumber } from "./german-verb-table";
import { sameForm, smallForm } from "./german-word-roles";
import { isGermanNoun } from "./local-writing";

// Which words of a clause can be the subject? German marks the subject by
// case and verb number, not by position, so more than one group may fit.
export interface SubjectReading {
  readonly numbers: ReadonlySet<VerbNumber>;
  /** ich, wir, der Mann: never an object. */
  readonly sure: boolean;
  readonly animate: boolean;
  readonly at: number;
}
const limit =
  /^(?:dass|daß|weil|ob|wenn|falls|obwohl|bevor|nachdem|während|damit|sodass|aber|denn|sondern)$/iu;
const preposition =
  /^(?:mit|von|zu|zum|zur|bei|beim|vom|nach|aus|seit|für|ohne|gegen|um|durch|in|im|ins|an|am|ans|auf|aufs|über|unter|vor|hinter|neben|zwischen|wegen|trotz|bis|außer|gegenüber|statt)$/iu;
const objectPronoun = /^(?:mich|mir|dich|dir|ihn|ihm|uns|euch|ihnen|sich)$/u;
const objectForm =
  /^(?:den|dem|des|einen|einem|einer|eines|(?:k|m|d|s)eine[nmrs]|ihre[nmrs]|unsere[nmrs]|eure[nmrs]|diese[nms]|jede[nms]|welche[nms]|alle[nr]|viele[nr]|beide[nr]|einige[nr])$/iu;
const several =
  /^(?:genügend|alle|viele|beide|einige|mehrere|manche|wenige|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|\d+)$/iu;
const single =
  /^(?:das|dies|ein|eine|kein|mein|dein|sein|ihr|unser|euer|jede|jedes|jeder|dieses)$/iu;
const either =
  /^(?:die|diese|jene|welche|keine|meine|deine|seine|ihre|unsere|eure|solche)$/iu;
const people =
  /^(?:Kind(?:er)?|Eltern|Großeltern|Freunde?|Nachbarn?|Leute|Kollegen?|Gast|Gäste|Schüler|Lehrer|Student(?:en)?|Studierenden|Mensch(?:en)?|Frau(?:en)?|Mann|Männer|Jungen?|Mädchen|Bruder|Brüder|Schwestern?|Geschwister|Sohn|Söhne|Tochter|Töchter|Mutter|Mütter|Vater|Väter|Oma|Opa|Tante|Onkel|Chef|Verwandten?|Bekannten?|Kunden?|Arzt|Ärzte|Besucher|Mitarbeiter|Polizist(?:en)?|Polizei|Hund|Hunde|Katzen?|Tier|Tiere|Familien?|Nachbarin|Herr|Doktor)$/u;
const names =
  /^(?:Anna|Anne|Ali|Amir|Ben|Clara|Daniel|David|Emma|Eva|Felix|Frank|Hans|Jan|Jonas|Julia|Karl|Klaus|Lea|Lena|Leo|Lisa|Lukas|Maria|Marie|Markus|Martin|Max|Mia|Michael|Mina|Nina|Nora|Omar|Oskar|Otto|Paul|Peter|Sara|Sarah|Simon|Sophie|Stefan|Thomas|Tim|Tom|Vera|John|James|Mary|Müller|Meyer|Schmidt|Schneider|Weber|Fischer|Wagner|Becker)$/u;
const feminine =
  /(?:ung|heit|keit|schaft|ion|tät|ik|ur|ei|ie|enz|anz|in)$|^(?:Frau|Mutter|Schwester|Tochter|Oma|Tante|Stadt|Firma|Arbeit|Polizei|Zeit|Woche|Nacht|Hand|Welt|Bank|Musik|Uni|Post|Bahn|Tür|Wand|Zahl|Angst)$|^(?!(?:Junge|Kollege|Kunde|Name|Käse|Ende|Auge|Interesse|Gebäude|Gemüse|Kaffee|Neffe|Nachbar))\p{Lu}\p{L}+e$/u;
/** Somebody, not something: Nachbarin, Anna, Kinder */
export const personNoun = (noun: string) =>
  people.test(noun) ||
  names.test(noun) ||
  /(?:erin|istin|entin|ärztin|öchin|innen)$/u.test(noun);
/** The same for one person of any trade: Mitarbeiter, Fahrer, Techniker */
export const personWord = (noun: string) =>
  personNoun(noun) ||
  germanPerson.test(noun) ||
  /(?:arbeiter|euer|eur|igner|iker|ist|ler|rainer|[^h]or)$/u.test(noun) ||
  // Fahrer and Verkäufer come from a verb, Zimmer and Fenster do not.
  (/(?<!^Mess)er$/u.test(noun) &&
    germanVerbForms(noun.slice(0, -2).toLowerCase() + "en").some(
      (r) => r[1] === "infinitive",
    ));
export const feminineNoun = (noun: string) => feminine.test(noun);
const capital = (w: string | undefined) => !!w && /^\p{Lu}\p{Ll}/u.test(w);
const plain = (w: string) =>
  w.replace(/[äöü]/gu, (v) => ({ ä: "a", ö: "o", ü: "u" })[v]!);
/** der Schlüssel, die Schlüssel */
export const keepsForm = (noun: string) =>
  sameForm.test(noun) || smallForm(noun);
/** Freunde, Blumen, Häuser: a form that belongs to a listed singular. */
export function pluralNoun(noun: string) {
  if (
    /^(?:Eltern|Leute|Geschwister|Kosten|Ferien|Großeltern|Daten|Möbel|Medien|Lebensmittel|Belege|Folgen|Gründe)$/u.test(
      noun,
    )
  )
    return true;
  if (
    /(?:nisse|ungen|heiten|keiten|schaften|ionen|täten|innen|ien)$/u.test(noun)
  )
    return true;
  if (
    /(?:ung|heit|keit|schaft|ion|tät|enz|anz|in|us|is)$|^(?:Reise|Karte|Weise|Speise|Seite|Sache|Frage|Farbe|Stelle|Rolle|Ware)$/u.test(
      noun,
    )
  )
    return false;
  for (const end of ["nen", "en", "er", "e", "n", "s"]) {
    if (!noun.endsWith(end) || noun.length - end.length < 3) continue;
    const stem = noun.slice(0, -end.length);
    if ([stem, plain(stem)].some(isGermanNoun)) return true;
  }
  // Forschungsfragen, Sprachmodelle: the last part decides.
  if (!isGermanNoun(noun))
    for (let cut = 3; cut <= noun.length - 4; cut++) {
      const last = noun[cut]!.toUpperCase() + noun.slice(cut + 1);
      if (isGermanNoun(last)) return pluralNoun(last);
    }
  return false;
}
export function clauseRange(
  words: readonly string[],
  stops: ReadonlySet<number>,
  verb: number,
) {
  let from = verb,
    to = verb;
  while (from > 0 && !stops.has(from) && !limit.test(words[from - 1]!)) from--;
  while (
    to < words.length - 1 &&
    !stops.has(to + 1) &&
    !limit.test(words[to + 1]!)
  )
    to++;
  return [from, to] as const;
}
/** The groups of the clause that can be its subject, from left to right. */
export function possibleSubjects(
  words: readonly string[],
  stops: ReadonlySet<number>,
  starts: ReadonlySet<number>,
  verb: number,
): SubjectReading[] {
  const [from, to] = clauseRange(words, stops, verb);
  // Der Antrag, den die Behörde abgelehnt hat, enthält Fehler: the subject
  // stands before the clause in between.
  let begin = from;
  if (from === verb && from > 0 && stops.has(from)) {
    while (begin > 0 && !starts.has(begin)) begin--;
    const [, end] = clauseRange(words, stops, begin);
    const opener = words.slice(begin, begin + 2).join(" ");
    // Ob das ausreicht, lässt sich nicht sagen: the clause is the subject.
    if (
      /^(?:ob|dass|wie|wer|was|wann|wo|warum|inwieweit|inwiefern|weshalb|welche[mnrs]?)(?![\p{L}])/iu.test(
        opener,
      )
    )
      return [
        {
          at: begin,
          numbers: new Set<VerbNumber>(["one"]),
          sure: true,
          animate: false,
        },
        ...subjectsBetween(words, stops, from, to, verb),
      ];
    // Hätte man gehandelt, hätten sich …: that clause has its own verb.
    const complete =
      words
        .slice(begin, end + 1)
        .some(
          (w) => /^\p{Ll}/u.test(w) && germanVerbForms(w).some((r) => r[2]),
        ) || germanVerbForms(words[begin]!).some((r) => r[2]);
    // Selbst wenn …, müssten viele Fragen: no subject before the comma
    if (!complete && end < verb - 1 && stops.has(end + 1))
      return [
        ...subjectsBetween(words, stops, begin, end, verb),
        ...subjectsBetween(words, stops, from, to, verb),
      ];
  }
  return subjectsBetween(words, stops, from, to, verb);
}
function subjectsBetween(
  words: readonly string[],
  stops: ReadonlySet<number>,
  from: number,
  to: number,
  verb: number,
): SubjectReading[] {
  const out: SubjectReading[] = [];
  const add = (
    at: number,
    numbers: readonly VerbNumber[],
    animate: boolean,
    sure = false,
  ) => out.push({ at, numbers: new Set(numbers), animate, sure });
  let i = from;
  // The noun that ends a group which starts here.
  const head = (start: number): number => {
    let j = start;
    const first = j;
    while (j <= to && j - first < 8 && j !== verb) {
      if (capital(words[j]) && (j > 0 || start === 0)) {
        while (j < to && j + 1 !== verb && capital(words[j + 1])) j++;
        return j;
      }
      if (/^(?:und|oder)$/u.test(words[j]!)) return -1;
      if (preposition.test(words[j]!)) {
        // der damals unter Vorbehalt getroffenen Entscheidungen
        const inner = head(j + 1);
        if (
          inner < 0 ||
          !/^\p{Ll}+(?:e|en|er|es|em)$/u.test(words[inner + 1] ?? "") ||
          preposition.test(words[inner + 1]!)
        )
          return -1;
        j = inner + 1;
      }
      j++;
    }
    return -1;
  };
  while (i <= to) {
    const w = words[i]!,
      l = w.toLowerCase();
    if (i === verb) {
      i++;
      continue;
    }
    if (preposition.test(l)) {
      const end = i < to && !preposition.test(words[i + 1]!) ? head(i + 1) : -1;
      i = end < 0 ? i + 2 : end + 1;
      // mit Tom und Lisa
      while (words[i] === "und" && i < to && head(i + 1) > 0 && i + 1 !== verb)
        i = head(i + 1) + 1;
      continue;
    }
    if (/^(?:ich|er|man|wer|jemand|niemand|keiner)$/u.test(l)) {
      // Niemand haben sie gefragt: niemand can be the object.
      add(i++, ["one"], true, !/(?:jemand|niemand)$/u.test(l));
      continue;
    }
    if (l === "du" || l === "wir") {
      add(i++, [l === "du" ? "du" : "many"], true, true);
      continue;
    }
    if (l === "es") {
      add(i++, ["one"], false);
      continue;
    }
    if (l === "sie") {
      add(i++, ["one", "many"], true);
      continue;
    }
    const next = words[i + 1];
    // Die Mittel, die … stehen: the noun before the comma decides.
    if (
      i === from &&
      stops.has(i) &&
      i > 0 &&
      /^(?:die|der|das|welche[rs]?)$/u.test(l) &&
      !(i < to && i + 1 !== verb && head(i + 1) === i + 1)
    ) {
      let start = i - 1;
      while (start > 0 && !stops.has(start)) start--;
      const owner = subjectsBetween(words, stops, start, i - 1, -1).at(-1);
      if (owner) {
        add(i++, [...owner.numbers], owner.animate, l !== "die");
        continue;
      }
    }
    if (l === "ihr" && !(i < to && head(i + 1) > 0)) {
      add(i++, ["ihr"], true, true);
      continue;
    }
    if (objectPronoun.test(l)) {
      i++;
      continue;
    }
    if (objectForm.test(l)) {
      const end = i < to ? head(i + 1) : -1;
      i = end < 0 ? i + 1 : end + 1;
      continue;
    }
    const determiner =
      l === "der" || single.test(l) || either.test(l) || several.test(l);
    const end = determiner
      ? i < to && i + 1 !== verb
        ? head(i + 1)
        : -1
      : capital(w) &&
          (names.test(w) || people.test(w) || i > 0 || isGermanNoun(w))
        ? head(i)
        : -1;
    if (end < 0) {
      if (several.test(l)) add(i, ["many"], true);
      else if (l === "die") add(i, ["one", "many"], true);
      else if (/^(?:das|dies|jeder|der)$/u.test(l))
        add(i, l === "das" || l === "dies" ? ["one", "many"] : ["one"], true);
      i++;
      continue;
    }
    const noun = words[end]!;
    // die Einführung neuer Regeln: a genitive without an article
    if (
      !determiner &&
      i === end &&
      i > from + 1 &&
      /^\p{Ll}+er$/u.test(words[i - 1]!) &&
      capital(words[i - 2]) &&
      pluralNoun(noun)
    ) {
      i = end + 1;
      continue;
    }
    const alive = personNoun(noun);
    // der Nachbarin, der Kinder: a genitive or a dative
    if (l === "der" && (feminine.test(noun) || pluralNoun(noun))) {
      i = end + 1;
      continue;
    }
    let numbers: VerbNumber[] =
      l === "der" || single.test(l)
        ? ["one"]
        : several.test(l)
          ? ["many"]
          : pluralNoun(noun) && !names.test(noun)
            ? ["many"]
            : sameForm.test(noun)
              ? either.test(l)
                ? ["many"]
                : ["one", "many"]
              : ["one"];
    let last = end;
    while (
      /^(?:und|oder|sowie)$/u.test(words[last + 1] ?? "") &&
      last + 2 <= to &&
      last + 1 !== verb &&
      head(last + 2) > 0
    ) {
      numbers = words[last + 1] === "oder" ? ["one", "many"] : ["many"];
      last = head(last + 2);
    }
    add(i, numbers, alive, l === "der");
    i = last + 1;
  }
  return out;
}
