import { germanPlural } from "./german-noun-review";
import { genderOfNoun } from "./german-noun-group";
import { personWord } from "./german-subjects";
import { irregularParticiples } from "./german-participles";
import { germanVerbForms } from "./german-verb-table";

// Changes that a rule proposes for one word although the sentence around it
// says something else. Each check names the reading that speaks against it.
const isInfinitive = (w: string) =>
  germanVerbForms(w).some((r) => r[1] === "infinitive");
const participles = new Set(irregularParticiples.map(([, form]) => form));
/** entscheiden, kommen; bekommen and vergessen are participles as well. */
export const onlyInfinitive = (w: string) =>
  /^\p{Ll}+n$/u.test(w) &&
  isInfinitive(w) &&
  !participles.has(w) &&
  !germanVerbForms(w).some((r) => r[1] === "participle");
const number =
  /^(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf)$/iu;
const unit =
  /^(?:Jahr|Monat|Woche|Tag|Stunde|Minute|Sekunde|Nacht|Abend|Kilometer|Meter|Person|Leute)$/u;
const finiteHelper =
  /(?:^|\s)(?:kann|kannst|könnt|könn(?:en|te|test|ten|tet)|muss|musst|müss(?:en|t|te|test|ten)|will|willst|woll(?:en|t|te|test|ten)|soll|sollst|soll(?:en|t|te|test|ten)|darf|darfst|dürf(?:en|t|te|test|ten)|habe|hast|hat|haben|habt|bin|bist|ist|sind|seid|wird|wirst|werden|werdet|würde\p{Ll}*)$/u;

export function doubtfulGermanChange(
  before: string,
  after: string,
  original: string,
  replacement: string,
): boolean {
  const word = original.toLowerCase();
  // die letzten vier Jahre: a number has no ending here.
  if (number.test(word) && /^\p{L}+$/u.test(replacement)) return true;
  // zwei Stock are floors; Stöcke are sticks.
  if (original === "Stock" && /^Stöcken?$/u.test(replacement)) return true;
  // "einen anderen Typ": Typen is the plural, or a rarer form of the same case.
  if (
    original === "Typ" &&
    replacement === "Typen" &&
    /(?:^|\s)(?:eine[nms]?|keine[nm]?|de[nms]|diese[nm]|jede[nm])(?: \p{Ll}+)* $/iu.test(
      before,
    )
  )
    return true;
  // "ein neun Wohnung": neun may stand for neue or neuen.
  if (
    /(?:^|\s)neun (?:\p{Ll}+ )?$/iu.test(before) &&
    /^\p{Lu}/u.test(original) &&
    // Only a singular: "seit neun Monate" clearly counts something.
    (germanPlural(original) ?? original) !== original &&
    !unit.test(original)
  )
    return true;
  // "…, dass ich mein Traumberuf ist", "alles, was ich koche ist gut", "ich
  // Deutsch für wichtig ist": the verb does not belong to ich.
  if (word === "ist" && replacement === "bin") {
    const since = /(?:^|\s)ich ([^,;:]*)$/iu.exec(before)?.[1] ?? "";
    if (
      /(?:^|\s)(?:mein|dein|sein|ihr|unser|euer|der|das|die) (?:\p{L}+ ){1,3}$/u.test(
        since,
      ) ||
      /(?:^|\s)für (?:\p{L}+ )?(?:sehr |so |ganz |nicht )?\p{Ll}+ $/u.test(
        since,
      ) ||
      since
        .split(" ")
        .some((w) =>
          germanVerbForms(w).some((r) => r[1] === "present" && r[2] === "one"),
        )
    )
      return true;
  }
  // "um du nach Berlin fahren kannst" means damit, not um dich.
  if (
    /^(?:ich|du|er|wir|ihr)$/u.test(word) &&
    /(?:^|\s)um $/iu.test(before) &&
    finiteHelper.test(after.split(/[,;:]/u)[0]!.trimEnd())
  )
    return true;
  // "ich mochten euch besuchen" is a wish: möchte, not mochte.
  if (
    /^(?:mochten|konnten)$/u.test(word) &&
    /^(?:mochte|konnte)$/iu.test(replacement) &&
    /(?:^|\s)ich $/iu.test(before) &&
    onlyInfinitive(after.trim().split(" ").at(-1)!)
  )
    return true;
  // "Geben es essen": es gibt needs something that there is.
  if (
    word === "geben" &&
    /^gibt$/iu.test(replacement) &&
    /^ es \p{Ll}+n(?!\p{L})/u.test(after) &&
    !/^ es (?:einen|keinen|den)(?!\p{L})/u.test(after)
  )
    return true;
  // "Ich passe auf, und hat mein Mann gekocht": he cooks, not ich.
  const shared =
    /(?:^|\s)(?:ich|du|wir)\s[^.!?]*(?:und|oder) (?:(hat|ist|war|wird|\p{Ll}+t) )?$/iu.exec(
      before,
    );
  if (
    shared &&
    (shared[1]
      ? /^(?:mein|dein|sein|ihr|unser|euer)$/u.test(word) &&
        ownSubject(original + after)
      : /^(?:hat|ist|war|wird|\p{Ll}+t)$/u.test(original) &&
        ownSubject(after.trimStart()))
  )
    return true;
  // "…, dass einen anderen Menschen zu töten ein Mord ist": the object of töten.
  if (
    /en$/u.test(word) &&
    /(?:ein|der|er)$/u.test(replacement) &&
    /^ (?:\p{Ll}+en )*\p{Lu}\p{L}+ (?:\p{Ll}+ )?(?:zu \p{Ll}+n|\p{Ll}+zu\p{Ll}+n)(?!\p{L})/u.test(
      after,
    )
  )
    return true;
  // "keine freue Tage": freie, and no form of sich freuen.
  if (/^freu(?:e|en|er|es)$/u.test(word) && /^freu/u.test(replacement))
    return /^ \p{Lu}/u.test(after);
  // "…, dass viele sich entscheiden wurde": würden.
  if (
    /^wurden?$/u.test(word) &&
    /^wurden?$/u.test(replacement) &&
    onlyInfinitive(before.trimEnd().split(" ").at(-1)!)
  )
    return true;
  // "mit die spielen": no noun follows, die are the people to play with.
  if (
    /^(?:der|die|das)$/u.test(word) &&
    /^de[mnr]$/u.test(replacement) &&
    /^ \p{Ll}+n(?!\p{L})/u.test(after)
  ) {
    const verb = /^ (\p{Ll}+)/u.exec(after)![1]!;
    if (
      onlyInfinitive(verb) &&
      !/^(?:essen|leben|treffen|einkaufen|schwimmen|frühstücken|vergnügen)$/u.test(
        verb,
      )
    )
      return true;
  }
  // "Damit man reden kann, und seine Bücher liest, …": man reads the books.
  if (
    /[^e]t$/u.test(word) &&
    /n$/u.test(replacement) &&
    /^\s*(?:[,.!?;:]|$)/u.test(after) &&
    /(?:^|, |\s)(?:dass|weil|wenn|damit|ob|obwohl|falls|bevor|nachdem|sobald) (?:ich|du|er|sie|es|man|(?:der|die|das|ein|eine|mein|meine|sein|seine|ihr|ihre) \p{Lu}\p{L}+|\p{Lu}\p{L}+) [^.!?]*,? (?:und|oder) (?:die|seine|ihre|meine|deine|unsere|alle|viele|keine) (?:\p{Ll}+ )?\p{Lu}\p{L}+ $/iu.test(
      before,
    )
  )
    return true;
  return false;
}
/** "mein Mann …", "der Staat …": only a subject looks like this. */
export function ownSubject(text: string) {
  const [, first = "", noun = ""] =
    /^(der|mein|dein|sein|ihr|unser|euer|meine|deine|seine|ihre|unsere|eure) (?:\p{Ll}+e[rn]? )?(\p{Lu}\p{L}+)/u.exec(
      text,
    ) ?? [];
  if (!noun) return false;
  return first === "der"
    ? genderOfNoun(noun) === "m"
    : personWord(noun) &&
        (/e$/u.test(first)
          ? genderOfNoun(noun) === "f"
          : genderOfNoun(noun) === "m");
}

export function doubtfulEnglishChange(
  before: string,
  after: string,
  original: string,
): boolean {
  // "I ask him how do you do": the greeting stays as it is.
  if (
    /^(?:do you|do you do)$/u.test(original) &&
    /(?:^|\s)how $/iu.test(before) &&
    /^(?: do)?\s*(?:[,;:”"]|$)/u.test(after)
  )
    return true;
  // "in August of two thousand and eleven year": the name of a year.
  if (
    original === "year" &&
    /(?:^|\s)(?:in|of|since|from|until|by|the) (?:the )?(?:year )?(?:two thousand|nineteen|twenty)(?: and)?(?: \p{Ll}+)? $/iu.test(
      before,
    )
  )
    return true;
  // "I am 28 year old woman" needs a 28-year-old woman.
  return (
    original === "year" &&
    /^ old (?!and |but |or |when |now |today |then |so |because |in |at |this |next |last |too |already )\p{Ll}/u.test(
      after,
    )
  );
}
