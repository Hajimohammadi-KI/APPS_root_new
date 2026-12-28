import { pluralThing } from "./counted-nouns";
import { englishReading } from "./english-verb-table";
import { nounForms } from "./german-noun-group";
import { germanVerbForms } from "./german-verb-table";

/** Spellings with a doubled consonant that dictionaries list as variants. */
const variant =
  /^(?:gossipp|worshipp|kidnapp|benefitt|combatt|focuss|biass|programm|diagramm|bussed|bussing)(?:ed|ing|er|ers)?$/iu;
/** These verbs describe nobody: "an enjoying day" is no English. */
const neverBeforeNoun =
  /^(?:enjoying|liking|wanting|needing|having|knowing|owning|believing|hating|preferring)$/iu;
// Permit sentence-initial determiners while requiring the adjective to
// start lowercase. In "für ihre Rechte kämpften" Rechte ends the noun
// group. Folding case here could suppress the repair of the following verb.
const possessive =
  /(?:^|\s)(?:[Mm]ein|[Dd]ein|[Ss]ein|[Ii]hr|[Uu]nser|[Ee]ur)(?:e|en|er|em) (?:\p{Ll}+(?:en|e|er) )?$/u;
const describedGroup =
  /(?:^|\s)(?:[Dd](?:ie|er|en|iese|ieser|iesen)|[Aa]llen?|[Vv]ielen?|[Bb]esten?) \p{Ll}+(?:en|e|er) $/u;
const groupEnds =
  /^\s*(?:$|[.,;:!?)]|(?:zum|zur|für|von|an|auf|in|im|und|oder|mit|aus|bei|nach|über|zu|vor|sind|ist|waren|war|haben|hat)(?!\p{L}))/u;
const modal =
  /(?:^|\s)(?:kann|kannst|können|könnt|muss|musst|müssen|will|willst|wollen|soll|sollst|sollen|darf|darfst|dürfen|möchte|möchtest|möchten|könnte|könntest|könnten|sollte|solltest|sollten|würde|würdest|würden) [^,;:.!?]*$/iu;

/**
 * Does a suggested spelling fit its place in the sentence? A verb where a
 * noun stands, or an adverb where an adjective stands, teaches a wrong form.
 * Returns the form that fits, or nothing.
 */
export function fitsSlot(
  lang: "en" | "de",
  original: string,
  word: string,
  before: string,
  following: string,
): string | undefined {
  if (lang === "en") {
    if (variant.test(original)) return;
    // The list knows Amendment as a title only; in a sentence it is a noun.
    if (
      /^\p{Ll}/u.test(original) &&
      /^\p{Lu}\p{Ll}{3,}(?:ment|tion|sion|ness|ship|ity|ance|ence|ism)s?$/u.test(
        word,
      )
    )
      word = word.toLowerCase();
    const [, next = ""] = /^ (\p{Ll}+)/u.exec(following) ?? [];
    // impresse: impress or impressed? The sentence decides, not the letters.
    if (
      word === original + "d" &&
      englishReading(original.slice(0, -1))?.forms.has("base") &&
      !/(?:^|\s)(?:am|is|are|was|were|be|been|have|has|had|very|so) $/iu.test(
        before,
      )
    )
      return;
    const slot =
      /(?:^|\s)(?:an?|the|my|your|his|her|our|their|this|these|those|some) $/iu.test(
        before,
      );
    if (!slot || !next) return word;
    if (neverBeforeNoun.test(word)) return;
    // "the recenty years": an adverb cannot describe a noun.
    if (
      /\p{L}{3}ly$/u.test(word) &&
      !/^(?:daily|weekly|monthly|yearly|friendly|lonely|lovely|lively|early|family|elderly|only|likely|ugly|silly|deadly|costly|orderly|cowardly|homely|timely|motherly|fatherly|brotherly|heavenly|worldly|scholarly|curly|chilly|hilly|jolly|holy|assembly|supply|reply|italy|july|anomaly|butterfly|belly|jelly|bully|ally)$/iu.test(
        word,
      ) &&
      (pluralThing(next) ||
        /^(?:years|days|weeks|months|times|people|children|places|things|questions|problems)$/u.test(
          next,
        ))
    )
      return word.replace(/ly$/u, "");
    return word;
  }
  // An English word in a German sentence: "Ich hope" is no slip for habe.
  if (
    /^(?:hope|much|want|like|they|what|when|then|this|with|work|make|love)$/u.test(
      original,
    )
  )
    return;
  // "eine lange Büsse": one thing, so the plural Busse is another word.
  const forms = /^\p{Lu}/u.test(word) ? nounForms(word) : [];
  if (
    forms.length &&
    forms.every((f) => f.gender === "p") &&
    /(?:^|\s)(?:eine?|einen|einem|einer|jede[rsnm]?|dieses|das) (?:\p{Ll}+(?:e|er|es|en) )?$/iu.test(
      before,
    )
  )
    return;
  if (/^\p{Ll}/u.test(original) && /^\p{Lu}/u.test(word)) {
    // Du bist schuld; ein bestimmtes Ziel
    if (
      word === "Schuld" &&
      (/^ (?:bin|bist|ist|sind|seid|war|waren|sein)(?!\p{L})/u.test(
        following,
      ) ||
        /(?:^|\s)(?:bin|bist|ist|sind|seid|war|waren) (?:\p{L}+ ){0,3}$/iu.test(
          before,
        )) &&
      !/(?:^|\s)(?:die|keine|eine|meine|deine|seine|ihre|unsere|der|viel|hat|haben|habe|hast) $/iu.test(
        before,
      )
    )
      return "schuld";
    if (
      !forms.length &&
      /(?:es|er|en|em|e)$/u.test(word) &&
      /^ \p{Lu}\p{Ll}/u.test(following)
    )
      return word.toLowerCase();
    return word;
  }
  if (/^\p{Lu}/u.test(original) || !/^\p{Ll}/u.test(word)) return word;
  return verbSlot(word, before, following);
}

function verbSlot(
  word: string,
  before: string,
  following: string,
): string | undefined {
  const forms = germanVerbForms(word);
  if (!forms.length) return word;
  const only = (kind: string) => forms.every((f) => f[1] === kind);
  const infinitive = forms.some((f) => f[1] === "infinitive");
  const participle = forms.some((f) => f[1] === "participle");
  // "deine wünche": a noun with its capital letter
  if (
    !participle &&
    (possessive.test(before) || describedGroup.test(before)) &&
    groupEnds.test(following)
  ) {
    const noun = word[0]!.toUpperCase() + word.slice(1);
    return nounForms(noun).some((f) => f.gender === "p") ? noun : undefined;
  }
  // "…, die sich eintscheiden haben": the place of a participle
  if (
    infinitive &&
    !participle &&
    /^ (?:haben|habe|hat|hast|habt|hatte|hatten|hattest)\s*(?:$|[.,;!?])/u.test(
      following,
    ) &&
    !modal.test(before)
  )
    return;
  // "Kannst du heute geganen?": the place of an infinitive
  if (
    only("participle") &&
    /^\s*(?:$|[.,;!?])/u.test(following) &&
    modal.test(before)
  )
    return;
  return word;
}
