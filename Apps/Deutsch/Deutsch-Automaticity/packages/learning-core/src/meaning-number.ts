import type { Edit, Sentence } from "./meaning-diff";
import { has, helper, lower, type Pair } from "./meaning-clause";
import { supported } from "./meaning-tense";
import {
  classOf,
  englishVerb,
  finiteEnglish,
  fold,
  numberValue,
  preposition,
} from "./meaning-words";
import { clauseRange, pluralNoun } from "./german-subjects";
import { germanVerbForms } from "./german-verb-table";
import { knownWord } from "./local-writing";

// One thing or several: the noun group and its verb have to say so.
type Language = "en" | "de";
const plurals = {
  en: /^(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|\d+|many|several|few|these|those|both|various|all|most|some|other|different|are|were|couple|lot|lots|kinds|types|number|like|likes|love|hate|enjoy|enjoys|between|have)$/iu,
  de: /^(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwanzig|dreißig|hundert|\d+|viele[nr]?|alle[nr]?|mehrere[nr]?|einige[nr]?|beide[nr]?|wenige[nr]?|manche[nr]?|paar|verschiedene[nr]?|andere[nr]?|meisten|sind|waren|haben|keine[nr]?)$/iu,
} as const;
const singulars = {
  en: /^(?:a|an|one|this|that|each|every|another|is|was|has|much|little)$/iu,
  de: /^(?:ein|eine[nmrs]?|jede[nmrs]?|dieser|dieses|diesem|kein|mein|dein|sein|ihr|unser|euer|der|das|dem|des|im|am|zum|zur|vom|beim|ist|war|hat)$/iu,
} as const;
export const uncountable =
  /^(?:information|advice|homework|housework|furniture|equipment|knowledge|luggage|baggage|money|news|research|bread|traffic|weather|music|progress|evidence|feedback|software|help|work|water|rice|milk|sugar|hair|health|experience|behaviour|behavior|pollution|training|accommodation|electricity|vocabulary)s?$/iu;
const weak =
  /^(?:herr|student|beamte|graph|paragraph|bauer|fotograf|philosoph|mensch|junge|kollege|nachbar|kunde|name|polizist|tourist|präsident|assistent|patient|elefant|held|prinz|bär|löwe|affe|experte|zeuge|gedanke|buchstabe|journalist|architekt|praktikant|dozent|neffe)$/u;
/** One thing or several, although no other word of the draft says so. */
export function numberChange(
  { language, a, b, edits }: Pair,
  { at, to, from, into }: Edit,
) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  if (language === "de" && !/^\p{Lu}/u.test(into)) return false;
  const more = (one: string, many: string) =>
    language === "en"
      ? [
          one + "s",
          one + "es",
          one.replace(/y$/u, "ies"),
          one.replace(/fe?$/u, "ves"),
        ].some((form) => form !== one && form === many) ||
        /^(?:man>men|woman>women|child>children|person>people|foot>feet|tooth>teeth|mouse>mice)$/u.test(
          one + ">" + many,
        )
      : fold(many).startsWith(fold(one)) &&
        many !== one &&
        /^(?:e|en|er|n|s|nen|ern|se|sen)?$/u.test(
          fold(many).slice(fold(one).length),
        );
  const grows = more(x, y),
    shrinks = more(y, x);
  if (!grows && !shrinks) return false;
  // several differents teachers, time outdoor: no plural at all
  if (
    language === "en" &&
    (!knownWord("en", from) ||
      /^(?:different|(?:in|out)door|upstair|downstair|sometime|afterward|forward|toward|backward|overnight)s?$/u.test(
        x,
      ))
  )
    return false;
  if (
    language === "en" &&
    (uncountable.test(x) || agreement(a, b, at, to) || supported(edits, to))
  )
    return false;
  const proof = [
    ...nounGroup(language, a, at, edits, (e) => e.at),
    ...nounGroup(language, b, to, edits, (e) => e.to),
  ];
  if (language === "de") {
    // The case of the noun, not its number: also a new article shows it.
    const cases = nounGroup(language, b, to, [], (e) => e.to);
    // Vereine, Vereinen; Kinder, Kindern: the dative of the same plural
    const [short, long] = grows ? [x, y] : [y, x];
    // mit dem Studenten: one person, weak declension
    if (
      weak.test(short) &&
      cases.some((w) =>
        /^(?:den|dem|des|einen|einem|eines|(?:m|d|s|k)eine[nms]|ihre[nms]|unsere[nms]|diese[nms]|jede[nms]|im|am|zum|vom|beim)$/iu.test(
          w,
        ),
      )
    )
      return false;
    const plural = grows ? from : into;
    if (
      long === short + "n" &&
      (pluralNoun(plural) ||
        cases.some((w) =>
          /^(?:den|diesen|(?:m|d|s|k)einen|ihren|unseren|vielen|allen|mit|von|aus|bei|zu|nach|seit)$/iu.test(
            w,
          ),
        ))
    )
      return false;
    // des Vergleichs
    if (
      (long === short + "s" || long === short + "es") &&
      cases.some((w) =>
        /^(?:des|[dmks]?eines|dieses|jedes|unseres|ihres|wegen|trotz)$/iu.test(
          w,
        ),
      )
    )
      return false;
    // den neuen Voraussetzungen: den before a feminine noun means several.
    if (
      grows &&
      /(?:ung|heit|keit|schaft|ion|tät)$/u.test(x) &&
      proof.some((w) => /^den$/iu.test(w))
    )
      return false;
    // die Kinder spielen
    const verb = germanVerbForms(lower(a, at + 1));
    const [start, end] = clauseRange(a.words, a.stops, at);
    const free =
      !has(a, /^(?:ich|du|wir|man)$/iu, start, end + 1) &&
      !preposition("de", proof[0] ?? "") &&
      !proof.some((w) => preposition("de", w));
    if (free && grows && verb.some((r) => r[2] === "many")) return false;
    if (
      free &&
      shrinks &&
      verb.some((r) => r[2] === "one") &&
      !verb.some((r) => r[2] === "many")
    )
      return false;
  }
  if (proof.some((w) => (grows ? plurals : singulars)[language].test(w)))
    return false;
  // of household, compares household: one thing without any article
  if (language === "en" && grows && !proof.some((w) => singulars.en.test(w))) {
    let i = at - 1;
    while (i > at - 4 && i > 0 && !a.stops.has(i + 1) && adjective(lower(a, i)))
      i--;
    const before = lower(a, i);
    return !(
      /^(?:with|about|between|among|like)$/u.test(before) ||
      (englishVerb(before) &&
        !/^(?:go|goes|went|gone|going|is|are|was|were|be|been)$/u.test(before))
    );
  }
  return true;
}
const adjective = (w: string) =>
  /(?:al|ful|ous|ive|ic|ish|less|able|ible|ant|ent|ern|ary|ory)$/u.test(w) ||
  /^(?:big|small|new|old|good|bad|nice|red|blue|green|black|white|urban|rural|poor|rich|main|great|young|long|short|high|low|and)$/u.test(
    w,
  );
/**
 * The words that say how many: articles, numbers and adjectives of the noun,
 * and its verb. A word that the suggestion changes as well proves nothing.
 */
function nounGroup(
  language: Language,
  s: Sentence,
  noun: number,
  edits: readonly Edit[],
  place: (e: Edit) => number,
) {
  const out: string[] = [];
  const kept = (i: number) =>
    !edits.some((e) => place(e) === i && e.from && e.into);
  const add = (i: number) => {
    if (i >= 0 && i < s.words.length && kept(i)) out.unshift(s.words[i]!);
  };
  let i = noun - 1;
  const verb = (w: string) =>
    language === "en" ? !!englishVerb(w) : germanVerbForms(w).some((r) => r[2]);
  const determiner = (w: string) =>
    plurals[language].test(w) || singulars[language].test(w);
  for (; i >= Math.max(0, noun - 4) && !s.stops.has(i + 1); i--) {
    const w = lower(s, i);
    if (w === "of") {
      // one of the windows, a lot of friends: several. all of the book: open
      if (
        /^(?:\d.*|one|two|three|four|five|six|ten|each|many|several|few|both|number|couple|percentage|percent|cent|proportion|majority|share|kinds|types|groups?|lot|lots|variety|range)$/u.test(
          lower(s, i - 1),
        )
      )
        out.unshift("several");
      return out;
    }
    if (preposition(language, w)) {
      add(i);
      return out;
    }
    // three separate invoices: separate is no verb here, but in was putting
    // the children it is one.
    if (
      i < noun &&
      i > 0 &&
      determiner(lower(s, i - 1)) &&
      !(language === "en" && finiteEnglish.test(lower(s, i - 1))) &&
      !determiner(w) &&
      !s.stops.has(i)
    ) {
      add(i);
      continue;
    }
    // one of my friends: my says nothing about the number
    if (language === "en" && /^(?:my|your|his|her|its|our|their)$/u.test(w)) {
      add(i);
      continue;
    }
    if (
      (classOf(language, w).some((v) => v.startsWith("person/")) &&
        !determiner(w)) ||
      (verb(w) &&
        !(
          language === "de" &&
          /^\p{Ll}+(?:e|en|er|es)$/u.test(w) &&
          i < noun - 1
        ))
    )
      break;
    add(i);
  }
  if (s.stops.has(i + 1)) return out;
  // Here are my friends, I like apples
  add(i);
  if (!s.stops.has(noun + 1) && verb(lower(s, noun + 1))) add(noun + 1);
  return out;
}
/** The first word after the subject of a which, that or whether clause. */
function relativeVerb(s: Sentence, at: number) {
  if (!englishVerb(lower(s, at))) return false;
  let i = at - 1;
  // One article with its noun
  while (
    i > at - 5 &&
    i > 0 &&
    !s.stops.has(i + 1) &&
    !/^(?:an?|the|my|your|his|her|its|our|their|this|that|these|those)$/u.test(
      lower(s, i),
    )
  )
    i--;
  return (
    i < at - 1 &&
    /^(?:which|that|whom|whose|whether|if|because|before|after|until|unless|when|while|although|how|why|where)$/u.test(
      lower(s, i - 1),
    )
  );
}
/** "The evidence suggest": the word is the verb of its clause. */
function agreement(a: Sentence, b: Sentence, at: number, to: number) {
  const previous = lower(a, at - 1),
    next = lower(a, at + 1);
  // does the meeting starts, let children plays
  if (
    /^(?:do|does|did|can|could|may|might|must|shall|should|will|would|let|make|makes|made|help|helps|helped)$/u.test(
      helper(b, to),
    )
  )
    return !!englishVerb(lower(b, to))?.has("base");
  // show how, asks for your address, review the questions
  if (
    at > 0 &&
    !a.stops.has(at + 1) &&
    /^(?:the|an?|my|your|his|its|our|their|this|these|those|how|what|whether|him|them|me|us|several|many|some|more|less)$/u.test(
      next,
    ) &&
    !/^(?:an?|the|my|your|his|her|its|our|their|this|that|these|those|of|in|on|at|for|with|by|from|some|any|no|every|each|many|much|more)$/u.test(
      previous,
    ) &&
    englishVerb(lower(a, at))
  )
    return true;
  // whether this result hold, on which the claims rests
  if (relativeVerb(a, at)) return true;
  if (
    /^(?:depend|remain|outweigh|agree|perform|indicate|suggest|appear|seem|allow|give|contain|provide|include|insist|believe|think|know|go|come|see|say|tell|make|take|save|reduce|require|prefer|send|bring|become|choose|create|decide|describe|discuss|enjoy|expect|explain|follow|forget|happen|hear|illustrate|improve|learn|listen|live|lose|meet|pay|prevent|produce|protect|prove|receive|refer|replace|represent|sell|serve|speak|spend|tend|understand|want|wear|write)s?$/u.test(
      lower(a, at),
    )
  )
    return true;
  const forms = englishVerb(lower(a, at)),
    after = englishVerb(lower(b, to));
  if (!forms || !after) return false;
  if (
    /^(?:i|you|we|they|he|she|it|who|that|which|to|not|do|does|did|can|will|must|should|could|would|may|might|everyone|everybody|somebody|someone|nobody|people|always|often|never|usually|also|sometimes|please|just|really|still|already|now)$/u.test(
      previous,
    )
  )
    return true;
  if (
    !previous ||
    a.stops.has(at) ||
    /^(?:an?|the|my|your|his|her|its|our|their|this|that|these|those|of|in|on|at|for|with|by|from|to|some|any|no|every|each|and|or|many|much|more)$/u.test(
      previous,
    ) ||
    numberValue("en", previous)
  )
    return false;
  // Another finite verb close by: the word is a noun.
  let from = at,
    end = at;
  const edge = (i: number) =>
    a.stops.has(i) ||
    /^(?:that|because|if|when|but|although|which|who|while|before|after|until|unless|since|whether|how|why|where|what|and)$/u.test(
      lower(a, i),
    );
  while (from > 0 && !edge(from)) from--;
  while (end < a.words.length - 1 && !edge(end + 1)) end++;
  return !a.words.slice(from, end + 1).some((w, i) => {
    const place = i + from;
    if (place === at) return false;
    const l = w.toLowerCase();
    return (
      finiteEnglish.test(l) ||
      (/(?:ed|s)$/u.test(l) &&
        place > at - 4 &&
        !!englishVerb(l) &&
        // The new rules applies: rules is the noun.
        !inGroup(a, place))
    );
  });
}

/** An article stands before this word, only adjectives in between. */
function inGroup(s: Sentence, i: number) {
  for (let j = i - 1; j >= Math.max(0, i - 3) && !s.stops.has(j + 1); j--) {
    const w = lower(s, j);
    if (
      /^(?:an?|the|of|my|your|his|her|its|our|their|this|that|these|those|both|all|some|many|several)$/u.test(
        w,
      )
    )
      return true;
    if (preposition("en", w) || finiteEnglish.test(w)) return false;
  }
  return false;
}
