// Check German clause boundaries before a model reads an article as dative.
import {
  distinctGermanName,
  nobleName,
  regionalSpelling,
} from "./distinct-words";
import { startsGermanGroup } from "./advanced-german-clauses";
import { intendedParticiple } from "./german-participles";
import { rareVerbForm } from "./german-word-roles";
import { misplacedSpelling } from "./misplaced-spelling";
// A noun after have can look like an irregular past-tense verb.
import { possibleSpokeNoun } from "./advanced-english";
// Preserve the explicitly plural article before inferring singular gender.
import { markedPlural } from "./advanced-german";
import { inShortOrder } from "./german-short-orders";
import {
  germanInterestRole,
  memoryAfterMit,
  supportedComplement,
} from "./preposition-roles";
import {
  academicSpelling,
  spellingFrame,
  stressedForm,
} from "./english-spelling";
import {
  hasContrast,
  contrastInContext,
  sentenceReadings,
} from "./spelling-readings";
import {
  adjacentSwap,
  contextualRepair,
  hasSpellingFrame,
  competingSpelling,
} from "./spelling-swaps";
import {
  commonMisspellings,
  openMisspelling,
  openReadings,
} from "./common-misspellings";
import {
  anotherNoun,
  anotherVerb,
  modernSpelling,
  nameInGenitive,
  plainLetters,
  regularForm,
  shortVerb,
  threeLetters,
} from "./german-letters";
import { germanVerbForms } from "./german-verb-table";
import { participleOfTwoVerbs } from "./participle-of-two-verbs";
import { regularSlip } from "./regular-slips";
import { byEar, neighbours, settle } from "./spelling-rivals";
import {
  judge,
  onlyReading,
  prefixedVerb,
  readings,
} from "./spelling-likelihood";
import { fitsSlot } from "./spelling-slot";
import { mannerOf } from "./manner-or-quality";
import { drinkOrPerson } from "./person-or-thing";
import { rareWord } from "./rare-words";
import {
  asTyped,
  droppedAdjectiveVowel,
  inflectedSwap,
  candidateForm,
  contraction,
  keepSpelling,
  plausibleForm,
  spellingContrast,
  compound,
  possibleCompound,
  widerSwap,
  internalRepair,
  pluralRotation,
} from "./spelling-vocabulary";
import { wrongPreposition } from "./general-sentence-rules";
import {
  checkWordSense,
  spellingInContext,
  type SpellingChoice,
} from "./spelling-context";
import type { CorrectionPoint } from "./correction-feedback";
import {
  contextualSpellings,
  spellingExplanation,
} from "./automaticity/spelling-feedback";
import { en } from "./local-writing-en";
import { de } from "./local-writing-de";
import { network } from "./local-writing-network";
import {
  lookup,
  confidence,
  signals,
  type Lexicon,
  type WritingLanguage,
  type EditType,
} from "./local-writing-model";

// Initialise one language on the first free response, never during a closed test.
const banks: Partial<Record<WritingLanguage, Lexicon>> = {};
const bank = (language: WritingLanguage) =>
  (banks[language] ??= lookup(
    language === "en" ? en : de,
    commonMisspellings[language],
  ));
type Kind = "spelling" | "case" | "perfect" | "preposition" | "article";
type Choice = { replacement: string; kind: Kind };
const perfect = new Map(
  Object.entries({
    went: "gone",
    wrote: "written",
    ate: "eaten",
    chose: "chosen",
    came: "come",
    drew: "drawn",
    took: "taken",
    broke: "broken",
    drove: "driven",
    began: "begun",
    gave: "given",
    flew: "flown",
    knew: "known",
    spoke: "spoken",
    stole: "stolen",
    drank: "drunk",
    sang: "sung",
    threw: "thrown",
    forgot: "forgotten",
    grew: "grown",
    fell: "fallen",
    swam: "swum",
    ran: "run",
    saw: "seen",
    wore: "worn",
    did: "done",
  }),
);
function inPersonalName(before: string): boolean {
  // Only continue through capitalized name components, initials and academic
  // suffixes. A later occurrence in a different context needs its own review.
  let prefix = before.trimEnd();
  for (let count = 0; count <= 3; count++) {
    if (
      /(?:^|[\s,(])(?:herrn?|frau|fr\.|dr\.?|prof\.?|professor(?:in)?|doktor(?:in)?|kolleg(?:e|in)|freund(?:in)?|familie|liebe[rn]?|hallo|hei(?:ß|ss)[et]|(?:nachname|name) (?:ist|lautet)|m(?:r|rs|s)\.?|miss|sir|doctor|dear|hello|called|named|friend|teacher|coach|(?:surname|name)(?: is|['’]s))$/iu.test(
        prefix,
      )
    )
      return true;
    const component =
      /\s+(?:\p{Lu}[\p{L}\p{M}'’-]*|\p{Lu}\.|med\.|von|van|de|der)$/u.exec(
        prefix,
      );
    if (!component) break;
    prefix = prefix.slice(0, component.index);
  }
  return false;
}
// An uncommon trading name or surname need not be a spelling mistake.
// Anchor the decision to this occurrence, never to the whole response.
function germanNameSlot(token: string, before: string, after: string) {
  return (
    /^(?:Hoff?|Kauff?)manns?$/u.test(token) ||
    /(?:^|[\s,(])(?:Firma|Unternehmen|Verlag|Marke|mit dem Namen)\s+$/u.test(
      before,
    ) ||
    /^\s+(?:GmbH|AG|KG|UG|OHG|GbR|Ltd|LLC|Inc|(?:&|und)\s+(?:Partner|Co))(?=$|[\s.,!?()])/u.test(
      after,
    )
  );
}
const governed = new Map(
  Object.entries({
    interested: ["on for", "in"],
    depends: ["of", "on"],
    depend: ["of", "on"],
    depending: ["of", "on"],
    afraid: ["from", "of"],
    responsible: ["of", "for"],
    proud: ["from", "of"],
    capable: ["for", "of"],
    rely: ["of", "on"],
  }),
);
/**
 * "von ein Universität Studium": two nouns that are one word in German. The
 * last one decides about the article, so the first says nothing about it.
 */
export const splitCompound = (first: string, second: string) =>
  /^\p{Lu}\p{Ll}/u.test(first) &&
  /^\p{Lu}\p{Ll}/u.test(second) &&
  ["", "s", "n", "es", "en"].some((link) =>
    listedWord("de", (first + link + second).toLowerCase()),
  );
function grammatical(
  lex: Lexicon,
  lang: WritingLanguage,
  before: string[],
  word: string,
  right: string,
  after: string,
  following: string,
  lead: string,
): Choice | null {
  const left = before.at(-1) ?? "",
    next = right.toLowerCase(),
    prev = before.at(-2) ?? "";
  if (!left || !next || word !== word.toLowerCase()) return null;
  const score = (y: string) =>
    confidence(network, signals(lex, left, word, next, y, "grammar"));
  if (lang === "en") {
    if (
      word === "a" &&
      /^[aeio][a-z]+$/.test(right) &&
      !/^(?:one|once|euro|ewe|eu|uni|use)/.test(right) &&
      lex.association(lex.id("an"), lex.id(next)) >= 5 &&
      !lex.association(lex.id("a"), lex.id(next)) &&
      score("an") > 0.78
    )
      return { replacement: "an", kind: "article" };
    // In a reduced object relative, had can mean possession. The next
    // verb is then the main past predicate, not a perfect participle.
    const relativePossession =
      // "The ideas they have came from you."
      /(?:^|[.!?;,] )\s*(?:the|these|those|all) (?:[a-z]+ ){1,3}(?:I|you|he|she|it|we|they) (?:has|have|had)\s*$/iu.test(
        lead,
      ) ||
      (left === "had" &&
        /\b(?:chance|chances|time|money|opportunity|opportunities|funds|savings|energy|authority|power|freedom|resources|evidence|information|attention|experience|support|cash|influence|choice|opposition|advantages?|tools?|equipment|space|hours?|options?|means|votes?|assets?|income|food|courage) (?:(?:that|which) )?(?:(?:I|she|he|we|you|they)|(?:(?:the|my|our|his|her|their) )?[a-z]+)(?: (?:ever|already|once|still|then|left|actually|finally))? had\s*$/iu.test(
          lead,
        ));
    const p = perfect.get(word);
    if (
      p &&
      !relativePossession &&
      /^(?:has|had|have)$/.test(left) &&
      prev &&
      !/^(?:what|that|which|who|whom|we've)$/.test(prev) &&
      // Present-tense homographs (a saw, a fall, etc.) need independent evidence.
      !/^(?:saw|fell|wore|broke)$/.test(word) &&
      // Protect the noun in a compound before a model can rewrite it.
      !possibleSpokeNoun(word, next) &&
      (score(p) > 0.65 ||
        lex.association(lex.id("have"), lex.id(p)) >= 5 ||
        (left === "have" &&
          /^(?:might|must|may|should|could|would)$/.test(prev) &&
          lex.frequency(lex.id(p)) >= 5))
    )
      return { replacement: p, kind: "perfect" };
    const [wrong, replacement] = governed.get(left) ?? [];
    if (
      wrong?.split(" ").includes(word) &&
      replacement &&
      !/^(?:with|on)$/.test(next) &&
      supportedComplement(left, word, following, lead) &&
      score(replacement) > 0.84
    )
      return { replacement, kind: "preposition" };
    if (
      left === "good" &&
      word === "in" &&
      next.endsWith("ing") &&
      score("at") > 0.91
    )
      return { replacement: "at", kind: "preposition" };
    return null;
  }
  if (
    /^(?:aus|bei|mit|nach|seit|von|zu|ohne|gegen|für|durch)$/u.test(left) &&
    /^[A-ZÄÖÜ]/u.test(right)
  ) {
    // A preposition can instead be part of an idiom, an infinitive, a
    // relative clause or a longer noun modifier. Do not infer gender there.
    if (
      // A following infinitive can belong to mithelfen. A finite verb
      // can make seit a conjunction instead of a case governor.
      startsGermanGroup(left, lead, word + following) ||
      (left === "mit" && memoryAfterMit(lead, word + following)) ||
      // In "ohne dem Kind zu helfen", helfen governs the dative.
      // Do not turn the recipient into an accusative object of ohne.
      (left === "ohne" &&
        /^\s+\p{Lu}[\p{L}-]+(?:\s+[\p{L}-]+){0,5}\s+zu\s+\p{Ll}+(?:en|ern|eln)\b/u.test(
          following,
        )) ||
      prev === "," ||
      prev === "was" ||
      (left === "zu" && prev === "und") ||
      (left === "aus" &&
        /\b(?:von|vom) (?:[\p{L}-]+ ){1,4}aus\s+$/iu.test(lead)) ||
      after === "-" ||
      /end(?:e|en|er|es|em)$/u.test(after) ||
      splitCompound(
        right,
        /^\s+[\p{L}-]+\s+([\p{L}-]+)/u.exec(following)?.[1] ?? "",
      )
    )
      return null;
    const observed = lex.gender(next);
    const gender =
      observed === "-" &&
      next.length >= 6 &&
      /(?:ung|heit|keit|schaft|tion)$/u.test(next)
        ? "f"
        : observed;
    const dat = /^(?:aus|bei|mit|nach|seit|von|zu)$/u.test(left);
    // Let the clause reviewer choose den, or abstain on a nested modifier.
    if (dat && markedPlural(word, right)) return null;
    if (
      !(dat ? /^(?:die|das|ein|eine|einen)$/ : /^(?:dem|einem|einer)$/).test(
        word,
      )
    )
      return null;
    if (gender === "f" || gender === "n" || gender === "m") {
      const definite = word.startsWith("d");
      // Do not change a possible plural reading or a following genitive.
      if (word === "die" && gender !== "f" && /(?:en|er|el|s)$/.test(next))
        return null;
      const replacement = definite
        ? dat
          ? gender === "f"
            ? "der"
            : "dem"
          : gender === "f"
            ? "die"
            : gender === "m"
              ? "den"
              : "das"
        : dat
          ? gender === "f"
            ? "einer"
            : "einem"
          : gender === "f"
            ? "eine"
            : gender === "m"
              ? "einen"
              : "ein";
      if (word !== replacement && score(replacement) > 0.83)
        return { replacement, kind: "case" };
    }
  }
  if (
    word === "an" &&
    germanInterestRole(following) === "topic" &&
    /^(?:interessiere|interessiert|interessieren|interessierst)$/u.test(prev) &&
    /^(mich|dich|sich|uns|euch)$/.test(left) &&
    lex.association(lex.id(left), lex.id("für")) >= 5 &&
    /^[A-ZÄÖÜ]/u.test(right)
  )
    return { replacement: "für", kind: "preposition" };
  return null;
}
const sorted = (word: string) => [...word.toLowerCase()].sort().join("");
/** A German word that only looks like a slip for a more common one. */
// Every noun that forms its plural with an umlaut and -er. Schüler and Bäcker
// have the same ending, but name one person.
const umlautPlural =
  /(?:^|\p{L})(?:ämter|bäder|bänder|blätter|bücher|dächer|dörfer|fässer|gemächer|gewänder|gläser|götter|gräber|gräser|güter|häuser|hörner|hühner|kälber|körner|kräuter|lämmer|löcher|männer|mäuler|münder|pfänder|räder|ränder|schlösser|sträucher|täler|tücher|tümer|völker|wälder|wörter|würmer)$|^(?:bundes|nachbar|industrie)?länder$/u;
/** The words in front show that the noun behind them stands for one thing. */
function namesOne(context: string, following: string) {
  if (
    /(?<!\p{L})(?:einen|einem|jede[mnr]|(?:[dkms]ein|ihr|unser|eur)e[mn]|dem)\s*$/iu.test(
      context,
    )
  )
    return true;
  if (
    /(?<!\p{L})den\s*$/iu.test(context) &&
    !/(?<!\p{L})(?:an|auf|aus|bei|hinter|in|mit|nach|neben|seit|unter|über|von|vor|zu|zwischen)\s+den\s*$/iu.test(
      context,
    )
  )
    return true;
  return (
    (/(?<!\p{L})(?:[dkms]?ein|ihr|unser|euer)\s*$/iu.test(context) ||
      /(?:^|[.!?,;:„“"–-]\s*|(?<!\p{L})(?:und|oder|aber|denn|dass|weil|wenn|ob|als|wie|ist|war|liegt|lag|steht|stand|hat|wird|wurde|kann|kostet|kommt|fehlt|gehört|gefällt)\s+)(?:der|dieser)\s*$/iu.test(
        context,
      )) &&
    !/^\s+(?:\p{Ll}+ )?(?:sind|waren|haben|hatten|werden|wurden|können|konnten|müssen|liegen|lagen|stehen|standen|kosten|kommen|gehören|gefallen|fehlen)(?!\p{L})/u.test(
      following,
    )
  );
}
function ownWord(
  lex: Lexicon,
  token: string,
  replacement: string,
  left: string,
  following: string,
  context: string,
) {
  const w = token.toLowerCase(),
    y = replacement.toLowerCase();
  if (commonMisspellings.de.has(w)) return false;
  // "Der Locher liegt im Büro", "einen Taler": the article names one thing, so
  // the word is no plural such as Löcher. "die Preise der Bucher" is one.
  if (
    w !== token &&
    umlautPlural.test(y) &&
    y.normalize("NFD").replace(/\u0308/gu, "") === w &&
    namesOne(context, following)
  )
    return true;
  // Er watet durch den Bach, but: Er watet auf den Bus.
  if (/^wate(?:n|t|te|ten)$/u.test(w))
    return !/^\s+(?:\p{L}+ ){0,2}(?:auf|bis|schon|noch|lange|seit|hier)(?!\p{L})/u.test(
      following,
    );
  // The Glaser mends a window. Two of them on a table are Gläser.
  if (regularForm(lex, w, w !== token, following)) return true;
  // Eine Wand wird verfugt. Er verfugt über viel Geld is a slip for verfügt.
  if (w === "verfugt")
    return /^\s+(?:hat|haben|ist|sein|sind|war|waren|werden|wird|worden|wurden?)(?!\p{L})/u.test(
      following,
    );
  // "das trunkne Herz", "die bittren Früchte", "nichts Geschehnes": words in
  // -en and -er can drop that e. offne is a slip for öffne instead.
  const [, open = "", last = ""] = /^(\p{L}{3,})([nr])e[mnrs]?$/u.exec(w) ?? [];
  if (
    open &&
    lex.words[lex.id(open + "e" + last)] === open + "e" + last &&
    (w === token
      ? (/[äöü]/u.test(open) === /[äöü]/u.test(y) ||
          /^(?:d(?:as|em|en|er|ie)|(?:k?ein|mein|dein|sein|ihr|unser)\p{Ll}*)$/u.test(
            left,
          )) &&
        /^\s+\p{Lu}/u.test(following)
      : /^(?:alles|etwas|nichts|nie|nicht|viel|vom|zum|das|dem|des)$/u.test(
          left,
        ))
  )
    return true;
  // "einen beigen Mantel": beige is an adjective, and no infinitive such as
  // biegen can stand in front of a noun. "Wir beigen Rohre" stays a slip.
  if (
    w === token &&
    /en$/u.test(w) &&
    (lex.id(w.slice(0, -1)) >= 0 || keepSpelling(lex, "de", w.slice(0, -1))) &&
    !/^(?:wir|sie)$/iu.test(left) &&
    /^(?:, \p{Ll}+en)* \p{Lu}/u.test(following) &&
    germanVerbForms(y).some(([, form]) => form === "infinitive")
  )
    return true;
  // "der abgeschossene Pfeil": a prefix before a known participle. It is not
  // abgeschlossene with a letter missing.
  const joined =
    /^(?:ab|an|auf|aus|bei|da|dar|durch|ein|empor|fest|fort|frei|her|heraus|herein|herum|herunter|hin|hinaus|hinein|hoch|los|mit|nach|nieder|über|um|unter|vor|voraus|vorbei|weg|weiter|zu|zurück|zusammen)(ge\p{L}+(?:t|en))(?:e[mnrs]?)?$/u.exec(
      w,
    )?.[1];
  if (
    joined &&
    germanVerbForms(joined).some(([, form]) => form === "participle")
  )
    return true;
  // "unedel", "unklug": un- before a listed adjective. Its inflected form shows
  // that the rest is an adjective.
  const positive = /^un(\p{L}{4,})$/u.exec(w)?.[1];
  if (
    positive &&
    w === token &&
    lex.words[lex.id(positive)] === positive &&
    [positive + "e", positive.replace(/e([lr])$/u, "$1e")].some(
      (form) => form !== positive && lex.words[lex.id(form)] === form,
    )
  )
    return true;
  // "eiteln Glanz", "im dunkeln Wald": dunklen has this older twin.
  const dark = /^(\p{L}{2,})eln$/u.exec(w)?.[1];
  if (
    dark &&
    y === dark + "len" &&
    lex.words[lex.id(dark + "el")] === dark + "el"
  )
    return true;
  if (w === "glaser")
    return !/^(?:die|diese|zwei|drei|vier|fünf|sechs|viele|einige|mehrere|alle|leere|volle|paar)$/u.test(
      left,
    );
  if (w !== token)
    return (
      anotherNoun(lex, w, y) ||
      nameInGenitive(token, left, following) ||
      plainLetters(lex, w, y)
    );
  if (plainLetters(lex, w, y)) return true;
  // "der Welt zu weihn": in verse and speech -en can lose its e after a vowel.
  if (/[aeiouhäöü]n$/u.test(w)) {
    const full = w.slice(0, -1) + "en";
    if (
      lex.words[lex.id(full)] === full &&
      /^(?:der|die|das|zu|sich|kann|will|muss|soll|wird|darf|wir|sie)$/u.test(
        left,
      )
    )
      return true;
  }
  return (
    anotherVerb(lex, w, y) &&
    // das Problem gelost: this noun goes with gelöst.
    !(
      /^\p{Lu}/u.test(lex.words[lex.id(left)] ?? "") &&
      lex.association(lex.id(left), lex.id(y)) >= 4
    )
  );
}
function spell(
  lex: Lexicon,
  lang: WritingLanguage,
  left: string,
  token: string,
  right: string,
  context: string,
  following: string,
  intent: string,
  support: WritingLanguage | "fa",
): Choice | SpellingChoice | null {
  if (lang === "de") {
    const w = token.toLowerCase();
    // Nur ein explizites du lizenziert brauchst; Er brauchts bleibt unangetastet.
    if (w === "brauchts" && (left === "du" || right.toLowerCase() === "du"))
      return {
        replacement: w === token ? "brauchst" : "Brauchst",
        kind: "spelling",
      };
    const modern = modernSpelling(lex, token);
    if (modern) return { replacement: modern, kind: "spelling" };
    if (
      !commonMisspellings.de.has(w) &&
      (threeLetters(lex, w) ||
        ((w === token || !left || /^[.!?:([„“”"‚‘•*–—)-]$/u.test(left)) &&
          shortVerb(lex, w, w !== token)))
    )
      return null;
  }
  const change = search(
    lex,
    lang,
    left,
    token,
    right,
    context,
    following,
    intent,
    support,
  );
  if (!change || !("replacement" in change)) return change;
  // Die Wortform muss zur grammatischen Position passen; keine Singularisierung eines Plurals.
  if (
    misplacedSpelling(
      lang,
      change.replacement,
      token.toLowerCase(),
      context,
      following,
    )
  )
    return null;
  if (lang === "en") return change;
  // gwußt: gewusst, not the older gewußt
  const today = modernSpelling(lex, change.replacement);
  return today ? { ...change, replacement: today } : change;
}
const nounPlace = /^(?:im|am|zum|vom|beim|ins|dem|des|sein|ihr|mein)$/u;
function search(
  lex: Lexicon,
  lang: WritingLanguage,
  left: string,
  token: string,
  right: string,
  context: string,
  following: string,
  intent: string,
  support: WritingLanguage | "fa",
): Choice | SpellingChoice | null {
  const w = token.toLowerCase(),
    capital = w !== token;

  // Transliteration is common on keyboards without umlauts. Mapping
  // koennen to kennen would change ability into acquaintance.
  if (
    lang === "de" &&
    /^(?:koenn(?:en|t|te|ten|test|tet)|duerf(?:en|t|te|ten|test|tet)|muess(?:en|t|te|ten|test|tet)|moechte(?:n|st|t)?)$/u.test(
      w,
    )
  )
    return null;

  // An inverted modal followed by du is stronger evidence than the
  // adjacent-letter swap that would yield the unrelated noun Knast.
  if (lang === "de" && w === "kanst" && right === "du")
    return { replacement: capital ? "Kannst" : "kannst", kind: "spelling" };

  // "chevaux de frise", "crème de la crème": the next word is not English.
  if (
    lang === "en" &&
    /^(?:de|del|della|der|des|di|du|el|et|la|le|les|sans|sur|van|von)$/u.test(
      left,
    )
  )
    return null;

  if (
    (w.length < 3 && !(lang === "en" && token === "gp")) ||
    w.length > 26 ||
    (capital &&
      (!/^[A-ZÄÖÜ][a-zäöüß]+$/u.test(token) ||
        /^(?:herr|herrn|frau|dr|liebe|lieber|hallo|heißt|heisst|heiße|heisse|mr|mrs|ms|miss|dear|hello|professor|named|called)$/u.test(
          left,
        ))) ||
    /^(?:nicht|kein)/u.test(w) ||
    (lang === "en" &&
      ((/^never/u.test(w) && right !== ",") ||
        /^(?:nevre|nveer|neevr|enver)$/u.test(w)))
  )
    return null;
  // A correct word stays as it is, whatever stands close to it. After an
  // object, kundigen can only be kündigen.
  if (rareWord(lang, w, capital) && !/^kundigen$/u.test(w)) return null;
  // "ich löffle", "das heitre Wetter": spoken and older German drops an e.
  if (
    lang === "de" &&
    !capital &&
    ((/^(?:heit|fins|mag|sich|mind|sond|bitt|unsich|saub|tapf|mun|lock|nücht|düst|teu|sau)(?:t?r|ter|er)e[mnrs]?$/u.test(
      w,
    ) &&
      /[^e]re[mnrs]?$/u.test(w)) ||
      (left === "ich" &&
        /[^aeiouäöü][lr]e$/u.test(w) &&
        lex.id(w.replace(/([lr])e$/u, "e$1")) >= 0))
  )
    return null;
  // Klare Satzpositionen lösen nur die jeweilige Schreibmehrdeutigkeit auf.
  if (
    lang === "de" &&
    w === "neugierieg" &&
    /\b(?:bin|bist|ist|sind|seid|war|waren) (?:\p{Ll}+ )*(?:und|oder) $/u.test(
      context,
    ) &&
    /^\s*(?:$|[,.!?;:])/u.test(following)
  )
    return { replacement: "neugierig", kind: "spelling" };
  if (
    lang === "en" &&
    w === "evryday" &&
    left &&
    !/^(?:am|is|are|was|were|be|been)$/u.test(left) &&
    /^\s*(?:$|[,.!?;:])/u.test(following) &&
    context.trim().split(/\s+/u).length > 2
  )
    return { replacement: "every day", kind: "spelling" };
  // Physisch und psychisch haben unterschiedliche Bedeutungen; nicht raten.
  if (lang === "de" && /^psysisch(?:e[rmns]?)?$/u.test(w)) {
    const suffix = w.slice("psysisch".length);
    return {
      original: token,
      options: ["psychisch", "physisch"].map((word) => ({
        word:
          (capital ? word[0]!.toUpperCase() + word.slice(1) : word) + suffix,
        meaning: "",
      })),
    };
  }
  const near = capital && left ? undefined : openReadings(lang, w);
  if (near && !hasSpellingFrame(lang, token) && !hasContrast(lang, token))
    return {
      original: token,
      options: near.map((option) => ({
        word: capital ? option[0]!.toUpperCase() + option.slice(1) : option,
        meaning: "",
      })),
    };
  // "Ich habe Brot geholen", "Er hat mir geholen": geholt or geholfen?
  const two =
    lang === "de" && !capital
      ? participleOfTwoVerbs(w, context, following)
      : undefined;
  // Where the verb is clear, the rule for participles repairs and explains it.
  if (two)
    return two.right
      ? /gefuhrt$/u.test(w)
        ? { replacement: two.right, kind: "spelling" }
        : null
      : {
          original: token,
          options: two.options.map((word) => ({ word, meaning: "" })),
        };
  if (openMisspelling.test(w)) return null;
  // A fiend is a monster, but best and close go with friends.
  if (
    /^fiends?$/u.test(w) &&
    /^(?:best|good|close|closest|old|new)$/u.test(left)
  )
    return { replacement: w.replace("fie", "frie"), kind: "spelling" };
  // "…, was ich morgen erledigen mussen": muss, or habe erledigen müssen?
  if (
    /^(?:mussen|konnen|durfen)$/u.test(w) &&
    /(?:en|ern|eln)$/u.test(left) &&
    /\b(?:ich|du|er|es|man)\b[^.!?]*$/u.test(context)
  )
    return null;
  // Artz and Wendt stand for people, der Artz for a doctor.
  const usual =
    lang === "de" && distinctGermanName(token, left)
      ? undefined
      : commonMisspellings[lang].get(w);
  if (usual)
    return {
      replacement: capital ? usual[0]!.toUpperCase() + usual.slice(1) : usual,
      kind: "spelling",
    };
  // gelasen and gehielt stand for gelesen and gehalten. A search by letters
  // alone reaches gelassen and geheilt, so the participle rule decides.
  const participle = lang === "de" && !capital ? intendedParticiple(w) : null;
  if (participle && !participle.weak) return null;
  const contextual =
    competingSpelling(lang, token, context, following) ??
    (lang === "en" && !capital
      ? pluralRotation(lex, w, left, right)
      : undefined);
  if (contextual) return { replacement: contextual, kind: "spelling" };
  const sense = checkWordSense(
    lang,
    token,
    context,
    following,
    intent,
    support,
  );
  if (sense)
    return typeof sense === "string"
      ? { replacement: sense, kind: "spelling" }
      : sense;
  // heavyest, easyer: y becomes i before the ending of a comparison.
  const compared =
    lang === "en" &&
    /^(heav|eas|bus|happ|sunn|funn|nois|prett|earl|dirt|hungr|angr|luck|health|tast|wind|rain|cloud|dr|laz|craz|tid|friendl|lovel|ugl|thirst|dust|sill|read|empt)y(er|est)$/u.exec(
      w,
    );
  if (compared && w !== "dryer") {
    const right =
      compared[1] + "i" + (/^\s+than\b/iu.test(following) ? "er" : compared[2]);
    return {
      replacement: capital ? right[0]!.toUpperCase() + right.slice(1) : right,
      kind: "spelling",
    };
  }
  // Proteins and similar terms are real words, not a slip for -ion.
  if (
    lang === "en" &&
    /^(?:actin|myosin|biotin|lectin|pectin|keratin|chromatin|statin|tubulin|ferritin|leptin|melatonin|serotonin)s?$/u.test(
      w,
    )
  )
    return null;
  if (w.length < 3 || keepSpelling(lex, lang, w)) return null;
  if (
    lang === "de" &&
    (distinctGermanName(token, left) ||
      (capital &&
        (behindName(lex, context) || placeName(lex, left, following))) ||
      // the English names of the tenses: Present perfect, Past perfect
      (w === "perfect" && /^(?:present|past|future)$/iu.test(left)))
  )
    return null;
  // "nicht allein, sonder auch": only sondern stands between the two parts.
  if (lang === "de" && w === "sonder" && !capital && /,\s*$/u.test(context))
    return { replacement: "sondern", kind: "spelling" };
  // "seinem Arbeitsplatze", "in einem alten Hause": the older dative.
  if (
    lang === "de" &&
    capital &&
    w.endsWith("e") &&
    /^\p{Lu}/u.test(lex.words[lex.id(w.slice(0, -1))] ?? "") &&
    /(?:^|\s)(?:\p{L}*em|im|am|zum|vom|beim)\s+(?:\p{Ll}+en\s+)?$/iu.test(
      context,
    )
  )
    return null;
  // überlas and verschöben are rare, but they fit their clause.
  if (lang === "de" && !capital && rareVerbForm(w, context, following))
    return null;
  const own = (word: string) =>
    lang === "de" && ownWord(lex, token, word, left, following, context);
  // Every general search ends here: one clear reading, a question between
  // close ones, or nothing.
  const weigh = (word: string): Choice | SpellingChoice | null => {
    // "Dear", "sehr geehrte": the formula leaves no other word.
    const formula =
      lang === "de" &&
      left === "sehr" &&
      /^geehrte[rs]?$/iu.test(word) &&
      /^(?:damen|herr|herren|frau)$/u.test(right);
    const found = formula
      ? { word }
      : judge(lex, lang, token, word, left, right);
    if (!found) return null;
    const drink =
      lang === "en" && "word" in found
        ? drinkOrPerson(token, found.word, context, support)
        : undefined;
    if (drink) return drink;
    const manner =
      lang === "de" && !capital && "word" in found
        ? mannerOf(found.word, following)
        : undefined;
    if (manner && "word" in found)
      return {
        original: token,
        options: [manner, found.word].map((option) => ({
          word: option,
          meaning: "",
        })),
      };
    // Without a readable neighbour, or in front of a title such as Towers,
    // only an easy slip for a common word is certain enough.
    if (
      "word" in found &&
      lang === "en" &&
      ((/^\p{Ll}{4,}$/u.test(left) &&
        lex.id(left) < 0 &&
        !oneSwap(lex, left) &&
        !lex.protectedWord(left) &&
        !plausibleForm(lex, lang, left, false)) ||
        (!capital &&
          /^\s+\p{Lu}\p{Ll}/u.test(following) &&
          /^\p{Ll}/u.test(lex.words[lex.id(right)] ?? ""))) &&
      (readings(lex, lang, token, left, right).find(
        (r) => r.word.toLowerCase() === found.word.toLowerCase(),
      )?.score ?? 9) > 1
    )
      return null;
    if ("options" in found)
      return found.options.some((option) => own(option))
        ? null
        : {
            original: token,
            options: found.options.map((option) => ({
              word: capital
                ? option[0]!.toUpperCase() + option.slice(1)
                : lang === "de" &&
                    (germanVerbForms(option.toLowerCase()).length ||
                      (/(?:en|ern|eln)$/u.test(option) &&
                        !nounPlace.test(left)))
                  ? option.toLowerCase()
                  : option,
              meaning: "",
            })),
          };
    if (found.word === word) return { replacement: word, kind: "spelling" };
    const typed =
      capital || /^\p{Lu}/u.test(word)
        ? found.word[0]!.toUpperCase() + found.word.slice(1)
        : found.word;
    return own(typed) ? null : { replacement: typed, kind: "spelling" };
  };
  const slip = regularSlip(lex, lang, token, left, right);
  if (slip) return own(slip) ? null : weigh(slip);
  if (lang === "de" && !capital) {
    // lügen or leugnen: only the learner knows.
    if (w === "lugnen") return null;
    // shön, müßen, eiwig and miten each have one regular repair. A search by
    // distance alone reaches Söhnen, müssten, einigen and mitten.
    const regular = /^sh[^aeiou]?[aeiouäöü]/u.test(w)
      ? "sch" + w.slice(2)
      : /[aeiouäöü]ßt?en$/u.test(w)
        ? w.replace("ß", "ss")
        : /^eiwige?[nmrs]?$/u.test(w)
          ? w.slice(0, 1) + w.slice(2)
          : w === "miten"
            ? "mieten"
            : undefined;
    if (
      regular &&
      !plausibleForm(lex, lang, w, false) &&
      (plausibleForm(lex, lang, regular, false) ||
        /^(?:mieten|schöne[mnrs]?)$/u.test(regular))
    )
      return { replacement: regular, kind: "spelling" };
  }
  if (lang === "en" && !capital) {
    const specific =
      spellingFrame(w, left, right, context) ?? stressedForm(lex, w);
    if (specific) return { replacement: specific, kind: "spelling" };
  }
  if (lang === "de" && !capital) {
    const adjective = droppedAdjectiveVowel(w);
    if (adjective) return { replacement: adjective, kind: "spelling" };
  }
  // Final stressed -mit doubles t before a vowel. The ordinary regular
  // inflection guard would otherwise accept the shorter spelling.
  if (
    lang === "en" &&
    !capital &&
    /^(?:ad|com|o|per|re|sub|trans)mit(?:ed|ing)$/u.test(w)
  )
    return { replacement: w.replace(/t(?=ed$|ing$)/u, "tt"), kind: "spelling" };
  // A possible regular -s inflection should not hide a missing silent e.
  // Both the singular and plural must exist, and the shorter stem must not.
  if (lang === "en" && !capital && w.length >= 6 && /ats$/u.test(w)) {
    const base = w.slice(0, -1);
    if (
      !lex.protectedWord(base) &&
      lex.words[lex.id(base + "e")] === base + "e" &&
      lex.words[lex.id(base + "es")] === base + "es"
    )
      return { replacement: base + "es", kind: "spelling" };
  }
  // A missing double consonant before -en restores the infinitive or plural.
  // Ranking alone can prefer kenne to kennen after a plural subject.
  // Before a noun the word may be a determiner: kenen Sinn is keinen Sinn.
  if (
    lang === "de" &&
    !capital &&
    /[aeiouäöü][fklmnprst]en$/u.test(w) &&
    !/^\s+\p{Lu}/u.test(following)
  ) {
    const doubled = w.slice(0, -2) + w.at(-3) + "en";
    // geniesen: ß after a long vowel
    const long = lex.id(w.slice(0, -3) + "ßen");
    const target =
      w.endsWith("sen") && lex.frequency(long) > lex.frequency(lex.id(doubled))
        ? lex.words[long]!
        : w.length >= 5 && lex.words[lex.id(doubled)] === doubled
          ? doubled
          : undefined;
    if (target)
      return own(target) ? null : { replacement: target, kind: "spelling" };
  }
  if (lang === "en" && !capital && /^(?:celars?|neded)$/u.test(w))
    return {
      replacement: w === "neded" ? "needed" : w.replace("cel", "cell"),
      kind: "spelling",
    };
  const plausible = plausibleForm(lex, lang, w, capital);
  if (w.length >= 4 && !plausible) {
    const reading = spellingInContext(
      lex,
      lang,
      token,
      context,
      following,
      intent,
      support,
    );
    if (reading)
      return typeof reading === "string"
        ? { replacement: reading, kind: "spelling" }
        : reading;
  }
  // Finite separable verbs retain their umlaut at the end of a subordinate clause.
  if (
    lang === "de" &&
    !capital &&
    /^(?:stand|an|auf|durch|mit|ab|aus|ein|fest|zusammen)halt$/u.test(w) &&
    /^[.!?,]$/u.test(right) &&
    /\b(?:dass|ob|wenn|weil|inwiefern|sofern|solange) [^.!?,]{1,110} $/u.test(
      context,
    )
  )
    return { replacement: w.slice(0, -3) + "ält", kind: "spelling" };
  if (lang === "de" && capital && w === "fahhrad")
    return { replacement: "Fahrrad", kind: "spelling" };
  if (
    plausible ||
    (lang === "en" && w === "metes") ||
    rareWord(lang, w, capital) ||
    (lang === "de" && prefixedVerb(w))
  )
    return null;
  // From here on the draft is no word, and no rule has objected.
  const sure = (): Choice | null => {
    const word = onlyReading(lex, lang, token, left, right);
    if (!word || negation.test(word.toLowerCase())) return null;
    // settzen: setzen or setzten
    if (/ttzen$/u.test(w) && left !== "gestern") return null;
    const typed = capital ? word[0]!.toUpperCase() + word.slice(1) : word;
    const written =
      /^\p{Lu}/u.test(word) &&
      !capital &&
      lang === "de" &&
      germanVerbForms(word).length
        ? word.toLowerCase()
        : typed;
    return own(written) ? null : { replacement: written, kind: "spelling" };
  };
  return general() ?? sure();
  function general(): Choice | SpellingChoice | null {
    if (w.length === 3) {
      const key =
        lang === "en"
          ? w === "teh"
            ? "the"
            : w === "adn"
              ? "and"
              : null
          : w === "dsa"
            ? "das"
            : w === "udn"
              ? "und"
              : null;
      if (
        !key ||
        (capital && left) ||
        (left && !right) ||
        (right && !/^\p{L}/u.test(right))
      )
        return null;
      return {
        replacement: capital ? key[0]!.toUpperCase() + key.slice(1) : key,
        kind: "spelling",
      };
    }
    const unknown = lex.unseenWindows(w);
    const choices = new Map<string, number>();
    const rivals = new Map<string, number>();
    const nounRepairs = new Set<string>();
    const academic = new Set<string>();

    // Two adjacent letter swaps can move a single letter two positions.
    // Restrict this wider search to a named language in a language-learning phrase.
    if (
      capital &&
      lang === "de" &&
      /^(?:lerne|lernst|lernt|lernen|spreche|spricht|sprechen|übe|üben)$/u.test(
        left,
      )
    ) {
      const names = [
        "Deutsch",
        "Englisch",
        "Französisch",
        "Spanisch",
        "Italienisch",
        "Persisch",
      ];
      for (let i = 1; i < w.length - 2; i++) {
        const a = w.slice(0, i),
          b = w.slice(i + 3),
          s = w.slice(i, i + 3);
        const name = names.find(
          (n) =>
            n.toLowerCase() === a + s[2] + s.slice(0, 2) + b ||
            n.toLowerCase() === a + s.slice(1) + s[0] + b,
        );
        if (name) return { replacement: name, kind: "spelling" };
      }
    }
    const tryWord = (y: string, t: EditType, position: number) => {
      const target =
        candidateForm(lex, lang, y) ??
        (lang === "de" &&
        t === "transpose" &&
        (unknown.length >= 2 || (capital && w.length >= 10))
          ? inflectedSwap(lex, y, capital)
          : undefined);
      if (!target || target.toLowerCase() === w) return;
      const swap = t === "transpose";
      if (
        swap &&
        /([a-zäöüß])\1\1/u.test(w) &&
        (w.length < 7 ||
          lex.frequency(lex.id(y)) < 8 ||
          /([a-zäöüß])\1\1/u.test(y) ||
          !/([a-zäöüß])\1/u.test(y))
      )
        return;
      if (lang === "de" && w.endsWith("lest") && y.endsWith("elst")) return;
      if (lang === "de" && swap && position === 0 && !unknown.length) return;
      if (
        lang === "de" &&
        w.endsWith("ss") &&
        y.endsWith("s") &&
        !unknown.length &&
        !/(?:nis|bus)$/u.test(y)
      )
        return;
      const triple = t === "double" && /([a-zäöüß])\1\1/u.test(w);
      // Do not turn a short noun into an adjective just because it has
      // the same letters. The surrounding article supports a noun reading.
      if (
        lang === "de" &&
        capital &&
        target === y &&
        swap &&
        w.length <= 5 &&
        !/^(?:bitte|heute|immer|jetzt|danke|diese|meine|deine|keine|haben|nicht|warum|wann|dann|aber|auch|wenn)$/u.test(
          y,
        )
      )
        return;
      const correct = asTyped(
        lang,
        target,
        capital,
        left,
        right,
        swap || triple || (t === "double" && w.length >= 6 && y.endsWith("en")),
      );
      if (!correct) return;
      const id = lex.id(y);
      const frequency = lex.frequency(id);
      const a = lex.association(lex.id(left), id),
        b = lex.association(id, lex.id(right));
      if (
        lang === "en" &&
        !capital &&
        frequency >= 6 &&
        academicSpelling(w, y, t, position)
      )
        academic.add(correct);
      const repeated =
        t === "double" ||
        (t === "insert" &&
          (y[position] === w[position] || y[position] === w[position - 1]));
      const accent =
        lang === "de" &&
        t === "substitute" &&
        /^(?:aä|oö|uü)$/u.test(w[position]! + y[position]!);
      // A nearby word still competes even if it is ineligible as a proposal.
      // Avoid turning an ambiguous short draft into a different word.
      if (
        frequency >= 6 &&
        (swap || repeated || t === "insert" || t === "substitute")
      )
        rivals.set(correct, a + b);
      if (
        lang === "de" &&
        /^(?:wirst|wisst)$/u.test(y) &&
        ![left, right].includes(y === "wirst" ? "du" : "ihr")
      )
        return;
      if (
        lang === "en" &&
        capital &&
        right !== "," &&
        /^(?:nevertheless|furthermore|however|moreover|consequently|additionally|unfortunately)$/u.test(
          y,
        )
      )
        return;
      if (lang === "de" && capital && t === "remove" && /([a-z])\1\1/u.test(w))
        return;
      // For bare words, do not infer an inflection or accept a common rival.
      // Inside a sentence require a noun slot or strong collocation as well.
      const keys =
        lang === "en"
          ? "qwertyuiop asdfghjkl zxcvbnm"
          : "qwertzuiopü asdfghjklöä yxcvbnm";
      const dativePlural =
        lang === "de" &&
        capital &&
        w.endsWith("en") &&
        lex.protectedWord(w.slice(0, -1));
      const nearby =
        !dativePlural &&
        t === "substitute" &&
        position > 0 &&
        position < w.length - 1 &&
        Math.abs(keys.indexOf(y[position]!) - keys.indexOf(w[position]!)) === 1;
      const bare = !left && (!right || /^[.!?]$/u.test(right));
      const nominal = lang === "de" ? capital && target !== y : !capital;
      const nounSlot =
        lang === "de"
          ? /^(?:das|der|die|dem|den|dieser|diese|dieses|mein|meine|dein|deine|sein|seine|ihr|ihre|ein|eine|einer|einem|einen|zum|zur|im)$/u.test(
              left,
            )
          : /^(?:a|an|the|my|his|her|your|its|their|our)$/u.test(left);
      const derived =
        lang === "en" &&
        frequency >= 2 &&
        w.length >= 6 &&
        /(?:ancy|ency|ity|ment|tion|sion|ness)$/u.test(y) &&
        (unknown.length >= 2 || (w.length >= 9 && nearby));
      if (
        nominal &&
        (bare || nounSlot || a + b >= 4 || derived) &&
        (frequency >= 6 || derived) &&
        ((swap && unknown.length >= 2 && w.length >= 4) ||
          (t === "insert" &&
            w.length === 4 &&
            frequency >= 7 &&
            unknown.length >= 2 &&
            position > 0 &&
            /[aeiouäöü]/u.test(y[position]!)) ||
          (w.length >= 5 &&
            t === "insert" &&
            position > 0 &&
            (position < w.length - 1 || /(?:ang|ter|tor)$/u.test(y)) &&
            (!/(?:es|em|en|te)$/u.test(y) ||
              (lang === "de" && w.length >= 8 && position < w.length - 3))) ||
          (w.length >= 6 && nearby))
      )
        nounRepairs.add(correct);
      // A replacement may be a valid rare word. Only widen the search for
      // short, common words when the edit explains every unseen window.
      const unlikely =
        unknown.length > 0 &&
        unknown.every((start) => position >= start && position < start + 4);
      // Adjacent keys near the end of a word. Avoid guessing German
      // adjective endings (-em/-en) or switching singular and plural.
      const finalKey =
        t === "substitute" &&
        position === w.length - 1 &&
        (lang === "en"
          ? /(?:tio|sio|me)[bm]$/u.test(w) && y.endsWith("n")
          : capital &&
            ((w.endsWith("unh") && y.endsWith("ung")) ||
              (w.endsWith("em") &&
                y.endsWith("en") &&
                (frequency >= 6 || unlikely) &&
                /^\p{Lu}/u.test(target))));
      const lexicalContext =
        t === "substitute" &&
        a >= 3 &&
        w.length >= 6 &&
        Math.abs(keys.indexOf(y[position]!) - keys.indexOf(w[position]!)) ===
          1 &&
        (lang === "de" ? capital && target !== y : !capital) &&
        position > 0 &&
        position < w.length - 1 &&
        (unknown.length > 0 ||
          /^(?:die|der|das|eine|ein|the|my|a)$/u.test(left)) &&
        (frequency >= 6 || unknown.length >= 2);
      const endingContrast =
        t === "substitute" &&
        ((lang === "en" &&
          !capital &&
          w.endsWith("ssoon") &&
          y.endsWith("ssion")) ||
          (lang === "de" &&
            capital &&
            /^r[aeio]ck/u.test(w) &&
            /^rück(?:kehr|fahrt|weg|reise|meldung|gabe)$/u.test(y)));
      const keyboard =
        endingContrast ||
        finalKey ||
        lexicalContext ||
        (t === "substitute" &&
          w.length >= 4 &&
          unknown.length >= 2 &&
          unlikely &&
          (frequency >= 8 || w.length >= 7) &&
          (lang === "de" || !capital) &&
          position > 0 &&
          position < w.length - 1) ||
        ((t !== "substitute" || !/[ßäöü]/u.test(y[position]!)) &&
          unlikely &&
          w.length >= 5 &&
          (frequency >= 5 || a + b >= 3 || w.length >= 9) &&
          !(lang === "de" && capital && position === 0) &&
          (position !== 0 || unknown.length >= 2) &&
          (t !== "substitute" ||
            ((!capital || lang === "de") &&
              (unknown.length >= 2 ||
                a + b >= 3 ||
                (frequency >= 8 && w.length >= 6)))) &&
          (t !== "remove" || w.length >= 7));
      // Keep inflection, regional variants and contractions out of the search.
      // In particular "siehts", "bessre" and ambiguous past-tense endings are
      // not evidence that the adjacent letters should trade places.
      if (
        lang === "de" &&
        ((swap &&
          w.endsWith("ts") &&
          y.endsWith("st") &&
          left !== "du" &&
          right !== "du") ||
          (swap &&
            w.endsWith("re") &&
            y.endsWith("er") &&
            right &&
            lex.words[lex.id(right)]?.match(/^\p{Lu}/u)) ||
          (swap && w.endsWith("le") && y.endsWith("el") && !capital) ||
          (/ttzen$/u.test(w) &&
            (/tzen$/u.test(y) || (left !== "gestern" && /tzten$/u.test(y)))) ||
          (w.endsWith("s") && y.endsWith("es") && t === "insert") ||
          (t === "insert" &&
            position >= w.length - 2 &&
            /^(?:e|n|r|s)$/u.test(y[position]!) &&
            /(?:en|ern|er|em|es|re)$/u.test(y) &&
            !repeated &&
            !a &&
            !b &&
            !/(?:nahme|heit)$/u.test(y)) ||
          (t === "substitute" &&
            !accent &&
            !keyboard &&
            position >= w.length - 3))
      )
        return;
      if (/^(?:no|not|never|nevermore|kein(?:e|en|er|em|es)?|nicht)$/u.test(y))
        return;
      // Give an unambiguous swap priority over deleting or inserting a letter.
      // This also preserves the intended spelling in pairs like travelled/traveled.
      if (y.length < 4 || w.length < 4) return;
      if (w.length === 4 || y.length === 4) {
        if (!swap && !repeated && !accent && !keyboard) return;
        if (frequency < 8 || (!a && !b && !repeated && !accent && !keyboard))
          return;
      }
      if (
        swap &&
        lang === "de" &&
        ((/et$/u.test(w) && /te$/u.test(y)) ||
          (/^[^aeiouäöü]+ehne$/u.test(w) && y.endsWith("hen")) ||
          (capital &&
            position === w.length - 2 &&
            w.endsWith("an") &&
            y.endsWith("na")) ||
          (position === 0 && w.length < 9 && frequency < 7))
      )
        return;
      if (
        accent &&
        !/^(?:prüfung|fünf|küche|gemüse|getränk|früchte|müde|stück|tür|für|über|öffn|mög|spät|könn|müss|wünsch|hör|grün|gefähr|schön|bücher|mädchen|früh|hätte|näch|ärzt|stück)|(?:ät|ätigung|ätzung|änkung|ätig|ätigkeit|ätigen|ähig|fähigkeit|üssig|ück|üfen|ündung|ätung|ücksichtig(?:en|t)|ändlich|änderung|führung|ährung|örung|prüfung|fügung|öffentlich|tät|öffnung|fühl|über|verlässig)$/u.test(
          y,
        )
      )
        return;
      if (!swap && !repeated && !accent && !keyboard) {
        if (
          t === "substitute" &&
          (lang === "de" || !spellingContrast(w, y, position))
        )
          return;
        const affixRepair =
          lang === "de" &&
          /(?:igkeit|heit|bewusstsein|fähig|zeitig|nahme|schützt|pflicht|gespräch|bestätigung|grund|recht|kunft|zeit|schaft|stellung|schluss|lichkeit|rechnung|chung|stück|änderung|bedingung|richtung)$/u.test(
            y,
          );
        if (
          t === "remove" &&
          !affixRepair &&
          w[position] !== w[position + 1] &&
          w[position] !== w[position - 1] &&
          !/[^aeiouäöü]{5}/u.test(w)
        )
          return;
        if (
          lang === "de" &&
          t === "insert" &&
          !a &&
          !b &&
          !affixRepair &&
          !(
            /(?:ung|heit|keit|tion|schaft|nis|tät|grund|gespräch|termin|wort|sicht|stand|chen|lich|icht|gleich|en)$/u.test(
              y,
            ) && !/(?:e|ern|eln|ien|ten|et|te|re|en|t|n)$/u.test(w)
          )
        )
          return;
        if (
          lang === "de" &&
          !affixRepair &&
          t === "insert" &&
          (/(?:[ei]ere|rn|es|re|te)$/u.test(w) ||
            (/^(?:auf|ab|be|ver|ge|er|ent|aus)/u.test(w) &&
              !capital &&
              !a &&
              !b))
        )
          return;
        if (t === "substitute" && w.length < 7) return;
        if (
          t === "remove" &&
          (w.length < 8 || (lang === "de" && position >= w.length - 3))
        )
          return;
        if (
          !a &&
          !b &&
          w.length < 6 &&
          !(lang === "en" && t === "insert" && frequency >= 9)
        )
          return;
        if (
          frequency <= 2 &&
          w.length < (t === "insert" ? 8 : 10) &&
          !affixRepair
        )
          return;
      }
      if (swap && w.length < 6 && frequency < 5 && !a && !b) return;
      if (repeated && frequency <= 2 && w.length < 7 && !a && !b) return;
      if (accent && w.length < 6 && frequency < 6) return;
      const value = confidence(network, signals(lex, left, w, right, y, t));
      const strong = swap || repeated || accent;
      const prior = swap
        ? 1.35
        : repeated
          ? 0.78
          : accent
            ? 0.69
            : t === "insert"
              ? 0.35
              : t === "remove"
                ? 0.15
                : keyboard
                  ? 0.24
                  : 0;
      // Use model and neighbouring words to resolve rivals within a class.
      // Avoid promoting rare replacements on weak substitutions.
      const rank =
        (t === "double" &&
        (/([a-zäöüß])\1\1/u.test(w) ||
          (/(?:sse|d[e]d)$/u.test(w) && !y.endsWith("s")))
          ? 1
          : 0) +
        prior +
        0.045 * (a + b) +
        0.02 * Math.min(10, frequency) +
        (strong ? 0.16 : 0.32) * value;
      if (rank > (choices.get(correct) ?? 0)) choices.set(correct, rank);
    };
    const letters =
      lang === "en"
        ? "abcdefghijklmnopqrstuvwxyz"
        : "abcdefghijklmnopqrstuvwxyzäöüß";
    for (let i = 0; i < w.length; i++) {
      const a = w.slice(0, i),
        b = w.slice(i + 1),
        c = w[i]!;
      if (b && b[0] !== c) tryWord(a + b[0] + c + b.slice(1), "transpose", i);
      if (!i) {
        if (c === b[0] && w.length >= 6) tryWord(b, "double", 0);
        continue;
      }
      if (b || w[i - 1] === c)
        tryWord(a + b, w[i - 1] === c ? "double" : "remove", i);
      for (const v of letters) {
        tryWord(a + v + c + b, "insert", i);
        if (
          v !== c &&
          (b
            ? w.length >= 6 || unknown.length || /[äöü]/u.test(v)
            : w.length >= 6 && /[nbmg]/u.test(v))
        )
          tryWord(a + v + b, "substitute", i);
      }
    }
    // Before a word goes into the sentence, compare it with every neighbour.
    const decide = (word: string): Choice | SpellingChoice | null => {
      const settled = settle(lex, lang, token, word, left, right);
      if (settled) return own(settled) ? null : weigh(settled);
      // ander: andere, anders or an der. Too many readings for a question.
      if (own(word) || w === "ander") return null;
      const open = weigh(word);
      return open && "options" in open ? open : null;
    };
    const heard = (): Choice | SpellingChoice | null => {
      const word = byEar(lex, lang, token, left, right);
      return word && !own(word) ? weigh(word) : null;
    };
    const [first, second] = [...choices].sort((a, b) => b[1] - a[1]);
    // A swap with a rare or unrelated initial can outrank a missing
    // nasal consonant. Require agreement among all frequent neighbours.
    if (
      academic.size === 1 &&
      [...rivals.keys()].every(
        (word) => academic.has(word) || word[0] !== w[0],
      ) &&
      (!first || first[0][0] !== w[0] || academic.has(first[0]))
    )
      return decide([...academic][0]!);
    if (
      !first &&
      nounRepairs.size === 1 &&
      [...rivals.keys()].every((word) => nounRepairs.has(word))
    )
      return decide([...nounRepairs][0]!);
    if (!first) {
      if (
        lang === "de" &&
        capital &&
        w.length >= 10 &&
        unknown.length > 0 &&
        !possibleCompound(lex, w)
      ) {
        const compounds = new Set<string>();
        for (let i = 1; i < w.length - 1; i++) {
          if (w[i] === w[i + 1]) continue;
          const y = w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
          // Reset + Logik: the second noun stands as it is, and the first part
          // reads like a word. A word list does not know every first part.
          if (
            [...Array(Math.max(0, w.length - i - 5)).keys()].some((k) => {
              const cut = i + 2 + k;
              return (
                cut >= 5 &&
                /^\p{Lu}/u.test(lex.words[lex.id(w.slice(cut))] ?? "") &&
                !lex.unseenWindows(w.slice(0, cut)).length
              );
            })
          )
            continue;
          if (compound(lex, y)) compounds.add(y);
        }
        if (compounds.size > 1) return null;
        if (compounds.size === 1) {
          const y = [...compounds][0]!;
          if (own(y)) return null;
          return { replacement: token[0] + y.slice(1), kind: "spelling" };
        }
      }
      const wide =
        unknown.length || lang === "en"
          ? widerSwap(lex, lang, w, capital)
          : undefined;
      return wide ? decide(wide) : heard();
    }
    if (second && first[1] - second[1] < 0.23) {
      // When two nouns can both be recovered, require a specific preceding
      // activity. Do not select by frequency alone, especially in isolation.
      if (lang === "de" && capital) {
        const food =
          /\b(?:esse|essen|isst|aß|aßen|schäle|schälen|presse|pressen) (?:gerne? |frische |zwei |drei )?$/u.test(
            context,
          );
        const anatomy =
          /\b(?:funktion|transplantation|untersuchung|versagen) (?:der |von |von inneren )$/u.test(
            context,
          );
        const supported = [...choices.keys()].filter(
          (name) =>
            (food &&
              /^(?:Orangen|Bananen|Kartoffeln|Zitronen|Äpfel|Brot|Reis|Birnen|Gemüse|Tomaten)$/u.test(
                name,
              )) ||
            (anatomy &&
              /^(?:Organen|Organ|Organe|Gewebe|Nieren|Herzen|Lunge|Leber)$/u.test(
                name,
              )),
        );
        if (supported.length === 1)
          return { replacement: supported[0]!, kind: "spelling" };
      }
      return null;
    }
    if (
      w.length <= 6 &&
      first[1] < 1.35 &&
      !/([a-zäöüß])\1\1/u.test(w) &&
      [...rivals].some(
        ([name, score]) =>
          name !== first[0] && score >= (rivals.get(first[0]) ?? 0),
      )
    )
      return heard();
    return decide(first[0]) ?? heard();
  }
}
/** "für Boris Beker", "Familie Schuhlz": the word behind a name is a name. */
function behindName(lex: Lexicon, before: string) {
  const [, lead = "", name = ""] =
    /(^|\P{L}+)(\p{Lu}\p{Ll}+\.?) $/u.exec(before) ?? [];
  // "mit Herrn Beker Kontakt aufnehmen": the noun follows a full name.
  if (!name || /\p{Lu}\p{L}+\.? \p{Lu}\p{Ll}+ $/u.test(before)) return false;
  if (/^(?:Herrn?|Frau|Familie|Firma|Dr\.|Prof\.)$/u.test(name)) return true;
  if (
    isGermanNoun(name) ||
    /(?:e[mnrs]?|\.)$/u.test(name) ||
    /^(?:Sie|Ihr|Ihnen|Du|Dein|Euch|Ein|Kein|Mein|Unser)$/u.test(name)
  )
    return false;
  // Every sentence starts with a capital, so a rare word has to show the name.
  const id = lex.id(name.toLowerCase());
  return (
    /^ $/u.test(lead) ||
    (id < 0 ? lex.protectedWord(name.toLowerCase()) : id > 9000)
  );
}
/** "in Belo Horizonte": after a bare preposition, two capitals name a place. */
function placeName(lex: Lexicon, left: string, after: string) {
  const next = /^ (\p{Lu}\p{Ll}{3,})/u.exec(after)?.[1];
  return (
    !!next &&
    /^(?:in|nach|aus|bei|von)$/iu.test(left) &&
    (lex.id(next.toLowerCase()) < 0 ||
      // Horizonte is also the plural of Horizont.
      /^(?:Horizonte|Verde|Alegre|Rica|Rico|Faso|Leone|Haag|Aires|Janeiro|Lanka|Lumpur|Angeles)$/u.test(
        next,
      ))
  );
}
/** nveer: two letters have changed places in a word everybody can read. */
const oneSwap = (lex: Lexicon, w: string) =>
  [...w].some(
    (letter, i) =>
      i > 0 &&
      letter !== w[i - 1] &&
      lex.frequency(
        lex.id(w.slice(0, i - 1) + letter + w[i - 1] + w.slice(i + 1)),
      ) > 6,
  );
const negation = /^(?:no|not|never|none|kein(?:e[mnrs]?)?|nicht|nie|nichts)$/u;
function explain(
  kind: Kind,
  original: string,
  replacement: string,
  support: WritingLanguage | "fa",
) {
  if (kind === "spelling")
    return spellingExplanation(original, replacement, support);
  if (kind === "article")
    return support === "fa"
      ? "این واژه با صدای واکه شروع می‌شود. قبل از آن از an استفاده کن."
      : support === "de"
        ? "Vor einem Vokallaut steht an."
        : "Use an before a vowel sound.";
  if (kind === "perfect")
    return support === "fa"
      ? "بعد از فعل کمکی در زمان کامل، شکل سوم فعل را بررسی کن."
      : support === "de"
        ? "Prüfe das Partizip nach dem Hilfsverb."
        : "Check the past participle after the auxiliary.";
  if (kind === "case")
    return support === "fa"
      ? "حالت دستوری بعد از حرف اضافه و جنس اسم را با حرف تعریف پیشنهادی مقایسه کن."
      : support === "de"
        ? "Vergleiche den Kasus nach der Präposition und das Genus des Nomens."
        : "Check the case after the preposition and the gender of the noun.";
  return support === "fa"
    ? "این ترکیب معمولاً با حرف اضافهٔ پیشنهادی می‌آید. مطمئن شو معنای موردنظرت حفظ شده است."
    : support === "de"
      ? "Diese Verbindung steht meist mit der vorgeschlagenen Präposition. Prüfe die Bedeutung."
      : "This expression usually takes the suggested preposition. Check your intended meaning.";
}
function describe(
  kind: Kind,
  original: string,
  replacement: string,
  support: WritingLanguage | "fa",
): CorrectionPoint {
  return {
    original,
    corrected: replacement,
    category:
      support === "fa"
        ? kind === "spelling"
          ? "املا"
          : "دستور و ترکیب"
        : support === "de"
          ? kind === "spelling"
            ? "Schreibung"
            : "Grammatik"
          : kind === "spelling"
            ? "Spelling"
            : "Grammar",
    explanation: explain(kind, original, replacement, support),
  };
}

/** Membership in the German word list, for rules that derive a verb form. */
export const knownGermanWord = (word: string) => bank("de").id(word) >= 0;
/** The word list writes this word with a capital letter. */
export const isGermanNoun = (word: string) => {
  const lex = bank("de");
  return /^\p{Lu}/u.test(candidateForm(lex, "de", word.toLowerCase()) ?? "");
};
/** How often two words stand side by side: 0 for never seen, then a scale. */
export function wordLink(
  language: WritingLanguage,
  left: string,
  right: string,
) {
  const lex = bank(language);
  return lex.association(
    lex.id(left.toLowerCase()),
    lex.id(right.toLowerCase()),
  );
}
/** The word list holds this very form, not only a word it could come from. */
export const listedWord = (language: WritingLanguage, word: string) =>
  bank(language).id(word.toLowerCase()) >= 0;
/** Does the last step of the spelling check agree to this word? */
export function spellingSettled(
  language: WritingLanguage,
  draft: string,
  choice: string,
  left: string,
  right: string,
) {
  const listed = commonMisspellings[language].get(draft.toLowerCase());
  if (listed) return listed === choice.toLowerCase();
  const word = settle(bank(language), language, draft, choice, left, right);
  return word?.toLowerCase() === choice.toLowerCase();
}
/** A word, or a regular form of a word, that the language has. */
export function knownWord(language: WritingLanguage, word: string) {
  const lex = bank(language);
  const w = word.toLowerCase();
  return (
    !commonMisspellings[language].has(w) &&
    (lex.id(w) >= 0 || plausibleForm(lex, language, w, w !== word) !== false)
  );
}

// The network ranks local token replacements. No free generation, insertion
// of facts, change to a numeric value, grading or writing back into the draft.
/** Henriette, Parisa: no German word, and no slip for one either. */
function foreignName(lex: Lexicon, word: string) {
  const w = word.toLowerCase();
  // Becekr: no name ends like that.
  if (w.length < 3 || lex.id(w) >= 0 || /[bcdfgkpst][lnr]$/u.test(w))
    return false;
  const near = (y: string) => lex.id(y) >= 0;
  const letters = "abcdefghijklmnopqrstuvwxyzäöüß";
  for (let i = 0; i <= w.length; i++) {
    const [a, b] = [w.slice(0, i), w.slice(i)];
    if (b && near(a + b.slice(1))) return false;
    if (b.length > 1 && near(a + b[1] + b[0] + b.slice(2))) return false;
    for (const x of letters)
      if (near(a + x + b) || (b && near(a + x + b.slice(1)))) return false;
  }
  return true;
}
export function predictLocalEdits(
  response: string,
  lang: WritingLanguage,
  support: WritingLanguage | "fa",
  intent = "",
) {
  if (
    response.length > 1600 ||
    /[^\p{Script=Latin}\p{M}0-9\s.,!?;:'’()°→–—-]/u.test(response)
  )
    return null;
  const seq = [
    ...response.matchAll(/[A-Za-zäöüÄÖÜß]+(?:['’][A-Za-z]+)?|[^\s]/gu),
  ];
  if (!seq.length || seq.length > 150) return null;
  const lex = bank(lang);
  const lower = seq.map((m) => m[0].toLowerCase());
  let cursor = 0,
    out = "",
    previous = -2,
    previousSpelling = false;
  const points: CorrectionPoint[] = [];
  // Bind the teaching topic to the first actual point by reference.
  // A deferred spelling decision can still insert a different lead edit.
  let teaching:
    | { point: CorrectionPoint; kind: "perfect" | "article" | "case" }
    | undefined;
  const spellingPoints: CorrectionPoint[] = [];
  const pending: {
    at: number;
    index: number;
    original: string;
    choice?: SpellingChoice;
    repairedTitle?: boolean;
    retryWith?: string;
  }[] = [];
  // Collect context-bound matches once. All edits refer to offsets in the
  // original text, including repeated words with different neighbours.
  const contextual = new Map(
    Array.from(
      contextualSpellings(response, lang),
      (match) => [match.start, match] as const,
    ),
  );
  let grammarCount = 0;
  for (let i = 0; i < seq.length; i++) {
    const m = seq[i]!,
      original = m[0],
      start = m.index!,
      end = start + original.length;
    const modal =
      lang === "en" && /^[A-Za-z][a-z]+['’](?:ve|t)$/u.test(original)
        ? contraction(original)
        : undefined;
    const suffix = lang === "en" ? (original.match(/['’]s$/u)?.[0] ?? "") : "";
    const stem = original.slice(0, original.length - suffix.length);
    if (
      // "rtires" in "Mártires" is the rest of a name, not a word.
      /[\p{L}\p{M}]/u.test(response[start - 1] ?? "") ||
      /[\p{L}\p{M}]/u.test(response[end] ?? "") ||
      (!modal && !/^[a-zA-ZäöüÄÖÜß]+$/u.test(stem)) ||
      (response[end] === "." && /[a-zA-Z0-9]/u.test(response[end + 1] ?? "")) ||
      (response[start - 1] === "." &&
        /[a-zA-Z0-9]/u.test(response[start - 2] ?? "")) ||
      /[-'’\p{M}\p{N}]/u.test(
        (response[start - 1] ?? "") + (response[end] ?? ""),
      )
    )
      continue;
    const previousFixed: boolean = i === previous + 1 && previousSpelling;
    const left: string = previousFixed
        ? points[points.length - 1]!.corrected.toLowerCase()
        : (lower[i - 1] ?? ""),
      right = seq[i + 1]?.[0] ?? "";
    // The article and noun can both be mistyped. Keep the token spans in
    // the original response but use the corrected preceding word as context.
    const before: string = previousFixed
      ? (out.slice(-128) + response.slice(cursor, start)).slice(-128)
      : response.slice(Math.max(0, start - 128), start);
    // A personal name may include a given name, initials or several titles.
    // Use the original context so a mistyped title still gets the existing
    // uncertainty-labelled comparison, and stop at ordinary sentence words.
    if (
      /^\p{Lu}/u.test(original) &&
      // Check the adjacent words before ranking possible repairs. A
      // genuine typo with identical letters elsewhere remains eligible.
      ((lang === "de" &&
        germanNameSlot(original, before, response.slice(end, end + 48))) ||
        inPersonalName(response.slice(Math.max(0, start - 128), start)) ||
        /^(?:doktor|doktorin|doctor|professorin|prof)$/u.test(left) ||
        (left === "." &&
          /^(?:mr|mrs|ms|dr|prof|fr)$/u.test(lower[i - 2] ?? "")) ||
        /^(?:name|nachname|surname)$/u.test(lower[i - 2] ?? ""))
    )
      continue;
    // The surname after an initial and a given name: S. Harvey Mudd.
    if (
      /^\p{Lu}/u.test(original) &&
      /(?:^|\s)\p{Lu}\. (?:\p{Lu}\p{Ll}+ )?$/u.test(before)
    )
      continue;
    const hint = contextual.get(start);
    // The following infinitive may itself contain a typo. Defer the
    // Statt/Satt choice until the spelling pass has seen the entire phrase.
    if (
      lang === "de" &&
      /^[Ss]attt$/u.test(original) &&
      /(?:^|[,.;!?]\s*)$/u.test(before) &&
      /^\s+zu\s+(?!sein\b|werden\b)\p{L}+\s*,/u.test(
        response.slice(end, end + 128),
      )
    ) {
      pending.push({
        at: out.length + start - cursor,
        index: points.length,
        original: stem,
      });
      continue;
    }
    const proposed: Choice | SpellingChoice | null =
      hint && hint.original === original
        ? { replacement: hint.corrected, kind: "spelling" }
        : modal
          ? { replacement: modal, kind: "spelling" }
          : ((/\b(?:Meinung|Ansicht|Auffassung) nach\s+$/u.test(before) ||
            (lang === "de" &&
              wrongPreposition(
                before.replace(/\s+/gu, " "),
                response.slice(end, end + 128).split(/[.!?\n]/u)[0]!,
              ))
              ? null
              : grammatical(
                  lex,
                  lang,
                  lower.slice(Math.max(0, i - 3), i),
                  original,
                  /^\p{L}/u.test(right) ? right : "",
                  lower[i + 2] ?? "",
                  response.slice(end, end + 128),
                  before,
                )) ??
            spell(
              lex,
              lang,
              left,
              stem,
              right.toLowerCase(),
              before.toLowerCase(),
              response.slice(end, end + 128),
              intent,
              support,
            ));
    // A verb where a noun stands is no repair.
    const fitting =
      proposed &&
      "replacement" in proposed &&
      proposed.kind === "spelling" &&
      !suffix &&
      !modal
        ? fitsSlot(
            lang,
            original,
            proposed.replacement,
            before,
            response.slice(end, end + 48),
          )
        : "";
    const change =
      fitting === undefined
        ? null
        : fitting && proposed && "replacement" in proposed
          ? { ...proposed, replacement: fitting }
          : proposed;
    // In running text two capitalized words in a row form a personal name or
    // a place name (Johan Hagstrom, Kieler Hafen). An unknown one is no typo.
    // Swapped letters (Hrern for Herrn) still count as one.
    if (
      change &&
      lang === "de" &&
      /^\p{Lu}\p{Ll}+$/u.test(original) &&
      (nobleName(before) ||
        // "Henriette Presburg": a capital in front that is no German word and
        // no slip for one is a first name.
        (/(?:^|\s)\p{Lu}\p{Ll}+\s$/u.test(before) &&
          foreignName(lex, seq[i - 1]?.[0] ?? "")))
    )
      continue;
    if (
      change &&
      lang === "de" &&
      i > 0 &&
      /^\p{Lu}\p{Ll}+$/u.test(original) &&
      /^\p{Lu}\p{Ll}+$/u.test(right) &&
      /^\s+$/u.test(response.slice(end, seq[i + 1]!.index!)) &&
      (/er$/u.test(original) ||
        (!lex.protectedWord(right.toLowerCase()) &&
          sorted("replacement" in change ? change.replacement : original) !==
            sorted(original))) &&
      /^(?:von|mit|bei|durch|und|für|im|am|in|zum|zur|der|die|das|dem|den|[.])$/u.test(
        left,
      )
    )
      continue;
    if (
      change &&
      lang === "de" &&
      /^\p{Lu}/u.test(original) &&
      behindName(lex, before)
    )
      continue;
    if (!change) {
      // Only a listed short-word contrast may be reconsidered. Let the
      // adjacent words settle before matching the same construction again.
      if (
        !suffix &&
        !grammarCount &&
        stem.length === 3 &&
        (lang === "en"
          ? /^(?:mch|lve|ned|pay|wth|tke|tok|bke|eds)$/u
          : /^(?:hbe|Nch|nch|aht|Txi|Prk)$/u
        ).test(stem)
      ) {
        pending.push({
          at: out.length + start - cursor,
          index: points.length,
          original: stem,
        });
        continue;
      }
      if (
        suffix ||
        grammarCount ||
        stem.length < 4 ||
        stem.length > 26 ||
        (lang === "de" &&
          rareVerbForm(
            stem,
            before.toLowerCase(),
            response.slice(end, end + 128),
          ))
      )
        continue;
      // Keep unresolved spans until the neighbouring spelling edits are known.
      // A retry of the full ranker still needs two adjacent spelling repairs.
      const retry =
        previousFixed &&
        /^\p{L}+$/u.test(right) &&
        !keepSpelling(lex, lang, stem.toLowerCase());
      if (
        retry ||
        hasSpellingFrame(lang, stem) ||
        hasContrast(lang, stem) ||
        !keepSpelling(lex, lang, stem.toLowerCase())
      ) {
        pending.push({
          at: out.length + start - cursor,
          index: points.length,
          original: stem,
          ...(retry ? { retryWith: right } : {}),
          repairedTitle:
            previousFixed &&
            left === "herrn" &&
            (lower[i - 1] === "hrrn" || adjacentSwap(lower[i - 1]!, "herrn")),
        });
      }
      continue;
    }
    if ("options" in change) {
      pending.push({
        at: out.length + start - cursor,
        index: points.length,
        original: change.original,
        choice: change,
      });
      continue;
    }
    // British and American spellings are both standard. A bracketed word may
    // quote another language: "teilen (share)".
    if (
      change.kind === "spelling" &&
      ((lang === "en" && regionalSpelling(stem, change.replacement)) ||
        (lang === "de" &&
          /^\p{Ll}+$/u.test(stem) &&
          response[start - 1] === "(" &&
          response[end] === ")"))
    )
      continue;
    if (
      lang === "de" &&
      change.kind !== "spelling" &&
      inShortOrder(response, start, end)
    )
      continue;
    // Block only deletion of the e in a valid keyboard spelling of an
    // umlaut. A real swap such as Huete → Heute still needs correction.
    if (lang === "de" && change.kind === "spelling" && /[aou]e/iu.test(stem)) {
      const lowerStem = stem.toLowerCase();
      const restored = lowerStem
        .replace(/ae/gu, "ä")
        .replace(/oe/gu, "ö")
        .replace(/ue/gu, "ü");
      if (
        change.replacement.toLowerCase() ===
          lowerStem.replace(/([aou])e/gu, "$1") &&
        (lex.protectedWord(restored) ||
          lex.words[lex.id(restored)] === restored)
      )
        continue;
    }
    if (
      (i === previous + 1 &&
        (change.kind !== "spelling" || !previousSpelling)) ||
      // Keep the limit on grammatical proposals, independent of how many
      // spelling slips were found. Token and draft bounds apply to both.
      (change.kind !== "spelling" && ++grammarCount > 3)
    )
      return null;
    previous = i;
    const kind: Kind = change.kind;
    previousSpelling = kind === "spelling";
    const replacement = change.replacement + suffix;
    // Preserve the model's existing choice. Record only the topic for
    // practices that have a matching example in both course interfaces.
    const point = describe(kind, original, replacement, support);
    if (
      !points.length &&
      (kind === "perfect" || kind === "article" || kind === "case")
    )
      teaching = { point, kind };
    points.push(point);
    if (previousSpelling) spellingPoints.push(points[points.length - 1]!);
    out += response.slice(cursor, start) + replacement;
    cursor = end;
  }
  // A corrected neighbour can disambiguate a word (e.g. kitcen tble).
  // Revisit each occurrence once against the same snapshot. Never let a
  // newly selected reading decide another reading or override an intent.
  const snapshot = out + response.slice(cursor);
  let correction = snapshot;
  const unresolved = new Map<string, SpellingChoice>();
  const hadEdits = points.length > 0;
  for (let i = pending.length - 1; i >= 0; i--) {
    const {
      at,
      index,
      choice: existing,
      original,
      repairedTitle,
      retryWith,
    } = pending[i]!;
    const end = at + original.length;
    const before = snapshot.slice(Math.max(0, at - 128), at).toLowerCase();
    const after = snapshot.slice(end, end + 128);
    const deferredStatt =
      lang === "de" && /^[Ss]attt$/u.test(original) && /^\s+zu\s/u.test(after);
    if ((original.length === 3 || deferredStatt) && !existing) {
      if (
        (deferredStatt || (hadEdits && !grammarCount)) &&
        snapshot.slice(at, end) === original
      ) {
        const shortWord = competingSpelling(lang, original, before, after);
        if (shortWord) {
          correction =
            correction.slice(0, at) + shortWord + correction.slice(end);
          points.splice(
            index,
            0,
            describe("spelling", original, shortWord, support),
          );
        }
      }
      continue;
    }
    const choice =
      existing ??
      (hadEdits && !grammarCount && snapshot.slice(at, end) === original
        ? contrastInContext(lang, original, before, after, support)
        : undefined);
    if (!choice) {
      if (grammarCount || snapshot.slice(at, end) !== original) continue;
      const match = contextualRepair(
        lang,
        original,
        before,
        after,
        keepSpelling(lex, lang, original.toLowerCase()),
        intent,
        !!repairedTitle,
      );
      let word =
        match?.word ??
        (hadEdits
          ? internalRepair(lex, lang, original, before, after)
          : undefined);
      // abgeschossen stays a word when another word of the draft is misspelled.
      if (
        !match &&
        word &&
        lang === "de" &&
        ownWord(
          lex,
          original,
          word,
          before.trimEnd().match(/\p{L}+$/u)?.[0] ?? "",
          after,
          before,
        )
      )
        word = undefined;
      const next = retryWith && after.match(/^\s+(\p{L}+)/u)?.[1];
      if (!word && retryWith && next && adjacentSwap(retryWith, next)) {
        const left = before.trimEnd().match(/\p{L}+$/u)?.[0] ?? "";
        const attempt = spell(
          lex,
          lang,
          left,
          original,
          next.toLowerCase(),
          before,
          after,
          intent,
          support,
        );
        if (
          attempt &&
          "kind" in attempt &&
          attempt.kind === "spelling" &&
          adjacentSwap(original, attempt.replacement)
        )
          word = attempt.replacement;
      }
      if (!word) continue;
      correction = correction.slice(0, at) + word + correction.slice(end);
      const point = describe("spelling", original, word, support);
      points.splice(
        index,
        0,
        match?.name
          ? {
              ...point,
              kind: "comparison",
              checkName: true,
              category: {
                fa: "املای احتمالی نام",
                en: "Possible name",
                de: "Möglicher Name",
              }[support],
              explanation: {
                fa: "املای نام خانوادگی را با شخص موردنظر بررسی کن. اگر نام را درست نوشته‌ای، همان را نگه دار.",
                en: "Check the surname with the person. Keep your spelling if it is correct.",
                de: "Prüfe den Nachnamen bei der Person. Behalte deine Schreibweise bei, wenn sie stimmt.",
              }[support],
            }
          : point,
      );
      continue;
    }
    const reading =
      existing &&
      hadEdits &&
      !grammarCount &&
      snapshot.slice(at, end) === original
        ? (checkWordSense(lang, original, before, after, intent, support) ??
          spellingInContext(
            lex,
            lang,
            original,
            before,
            after,
            intent,
            support,
          ))
        : undefined;
    if (
      typeof reading === "string" &&
      choice.options.some((option) => option.word === reading)
    ) {
      correction = correction.slice(0, at) + reading + correction.slice(end);
      points.splice(index, 0, describe("spelling", original, reading, support));
    } else {
      unresolved.set(original, choice);
    }
  }
  // Keep undecided readings out of correction and grading.
  const [spellingChoice, ...otherSpellings] = Array.from(
    unresolved.values(),
  ).reverse();
  if (spellingChoice)
    return {
      correction: null,
      // The certain changes, with the open words as the learner wrote them.
      partial: !grammarCount && points.length ? correction : undefined,
      points: grammarCount ? spellingPoints : points,
      spellingChoice:
        !grammarCount && !otherSpellings.length && points.length
          ? sentenceReadings(spellingChoice, correction)
          : spellingChoice,
      otherSpellings,
    };
  return points.length
    ? {
        correction,
        points,
        spellingOnly: grammarCount === 0,
        // Returning only the topic avoids keeping a duplicate of the answer.
        ...(teaching && points[0] === teaching.point
          ? { leadTopic: teaching.kind }
          : {}),
      }
    : null;
}
