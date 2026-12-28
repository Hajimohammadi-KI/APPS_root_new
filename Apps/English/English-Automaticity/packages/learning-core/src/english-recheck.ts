import type { Edit, Sentence } from "./meaning-diff";
import {
  has,
  helper,
  lower,
  ownClause,
  pastNearby,
  type Pair,
} from "./meaning-clause";
import { uncountable } from "./meaning-number";
import {
  classOf,
  englishVerb,
  finiteEnglish,
  functional,
  numberValue,
  preposition,
  type MeaningKind,
} from "./meaning-words";
import { knownWord } from "./local-writing";

// Corrections of English sentences that stop half-way, and corrections that
// decide something which only the writer can know.
const person = /^(?:i|you|he|she|it|we|they|one)$/u;
/** The boys I know, All you can, The ideas they have: no comma, no that. */
export function contactClause(a: Sentence, subject: number) {
  return (
    subject > 0 &&
    person.test(lower(a, subject)) &&
    !a.stops.has(subject) &&
    !/^(?:and|but|if|because|that|when|so|after|before|until|while|once|since|than|as|wish|think|know|say|said|hope|then|now)$/u.test(
      lower(a, subject - 1),
    ) &&
    // the ideas they …, all you …
    (/^(?:all|everything|anything|nothing|what|whatever)$/u.test(
      lower(a, subject - 1),
    ) ||
      [2, 3].some(
        (back) =>
          /^(?:an?|the|my|your|his|her|our|their|these|those|some|most|all)$/u.test(
            lower(a, subject - back),
          ) && !a.stops.has(subject - back + 1),
      ))
  );
}
const pastSign =
  /\b(?:yesterday|ago|last (?:night|weekend|week|month|year|summer|winter|spring|autumn|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/iu;
const stuff =
  /^(?:salt|sugar|oil|butter|milk|water|rice|bread|money|information|advice|homework|furniture|luggage|music|news|traffic|weather|knowledge|equipment|research|evidence|progress|housework|cheese|coffee|tea|juice|meat|snow|rain|help|time)$/u;

const clauseText = (s: Sentence, at: number) => {
  const [from, to] = ownClause("en", s, at);
  return s.words.slice(from, to + 1).join(" ");
};
/** When she arrive, he was sleeping: one moment for both verbs. */
function sameMoment(s: Sentence, at: number) {
  let from = at,
    to = at + 1;
  while (from > 0 && !s.starts.has(from)) from--;
  while (to < s.words.length && !s.starts.has(to)) to++;
  return (
    has(s, /^(?:when|while|before|after|until|till|once)$/iu, from, to) &&
    pastNearby("en", s, at, [from, to])
  );
}
/** two report, a new request: the place of a noun */
const nounPlace = (s: Sentence, i: number) =>
  !s.stops.has(i) &&
  (!!numberValue("en", lower(s, i - 1)) ||
    /^(?:several|many|few|some|these|those|all|both|other|such|any|no|various|different|new|old|more|most)$/u.test(
      lower(s, i - 1),
    ));
function half({ a, b }: Pair, { at, to, from, into }: Edit) {
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const previous = lower(b, to - 1),
    earlier = lower(b, to - 2),
    next = lower(b, to + 1);
  const p = englishVerb(x),
    q = englishVerb(y);
  // a few salt, a few salts
  if (stuff.test(x) && (y === x + "s" || y === x + "es")) return true;
  // Who did called, Who did call: the question asks for the subject.
  if (
    q?.has("base") &&
    /^(?:do|does|did)$/u.test(previous) &&
    /^(?:who|what)$/u.test(earlier) &&
    p &&
    !p.has("base")
  )
    return true;
  // The map is your, Is it your? yours is missing, not you.
  if (
    /^(?:my|your|his|her|our|their)$/u.test(x) &&
    /^(?:me|you|him|us|them|i|he|she|we|they)$/u.test(y)
  )
    return !(
      englishVerb(next) ||
      /^(?:can|will|must|should|could|would|may|might|not)$/u.test(next) ||
      ((!next || b.stops.has(to + 1)) &&
        (!!preposition("en", previous) ||
          (!!englishVerb(previous) &&
            !/^(?:is|are|was|were|am|be|been)$/u.test(previous))))
    );
  // Their have two dogs, Their are my cousins: they, not there
  if (/^the(?:ir|y)$/u.test(x) && y === "there")
    return (
      (/^(?:have|has|had)$/u.test(next) && lower(b, to + 2) !== "been") ||
      /^(?:my|your|his|her|our|their|the|very|so|all|both)$/u.test(
        lower(b, to + 2),
      )
    );
  // Are that your shoes, Is those a train
  const pointing = [previous, next].find((w) =>
    /^(?:this|that|these|those)$/u.test(w),
  );
  if (/^(?:is|are)$/u.test(x) && /^(?:is|are)$/u.test(y) && pointing) {
    const rest = b.words
      .slice(Math.max(to, b.words.indexOf(pointing)) + 1)
      .map((w) => w.toLowerCase());
    const one = /^(?:an?|one)$/u.test(rest[0] ?? "");
    const noun = rest.at(-1) ?? "";
    const many = !one && /[^s]s$/u.test(noun);
    if (y === "are" ? one : many) return true;
  }
  // It snow last night, It snows last night
  if (
    p?.has("base") &&
    q?.has("present") &&
    !q.has("past") &&
    !p.has("past") &&
    x !== "have" &&
    !nounPlace(b, to) &&
    (pastSign.test(clauseText(a, at)) ||
      sameMoment(a, at) ||
      // For several years a shop increase: has increased
      /\b(?:for|since) (?:the last |the past |many |several |some |\d+ |two |three )?(?:years?|months?|weeks?|ages|\d{4})\b/iu.test(
        clauseText(a, at),
      ))
  )
    return true;
  // The ideas they have came from you: came is the verb of the sentence.
  if (
    at > 1 &&
    /^(?:have|has|had)$/u.test(lower(a, at - 1)) &&
    p?.has("past") &&
    q?.has("participle") &&
    contactClause(a, at - 2)
  )
    return true;
  // Doing what you want to gives you energy
  return (
    !!p?.has("present") &&
    !!q?.has("base") &&
    lower(a, at - 1) === "to" &&
    at > 3 &&
    contactClause(a, at - 3)
  );
}

const article = /^(?:an?|the)$/u;
const be = /^(?:is|are|am|was|were|be|been|being|'s)$/u;
const auxiliary = /^(?:do|does|did|has|have|had|having)$/u;
/** Small words of one kind can stand for each other. */
const kindOf = (w: string) =>
  article.test(w)
    ? "article"
    : be.test(w)
      ? "be"
      : auxiliary.test(w)
        ? "auxiliary"
        : preposition("en", w)
          ? "preposition"
          : /^(?:that|which|who|whom|whose|what)$/u.test(w)
            ? "relative"
            : w;
const mixedUp = new Set(
  "of/have have/am to/too too/to of/off off/of an/and and/an then/than than/then its/it's as/than than/as were/where where/were as/has has/as is/has has/is was/has are/have have/are be/been been/be a/an an/a for/to to/for that/than than/that there/the the/there more/most most/more".split(
    " ",
  ),
);
const describing = (w: string) =>
  /(?:al|ful|ous|ive|ic|ish|less|able|ible|ant|ent|ern|ary|ory|ly|y|er|ed|ing)$/u.test(
    w,
  ) ||
  /^(?:big|small|new|old|good|bad|nice|hot|cold|warm|late|early|fast|slow|hard|soft|long|short|high|low|far|near|close|soon|much|many|few|little|well|sure|sad|glad|young|cheap|safe|dark|light|loud|weak|strong|rich|poor|fat|thin|wide|deep|same|true|wrong|right|great|fine|free|full|tired|so|always|every|all|only|very|enough|even|quite|just|really|also)$/u.test(
    w,
  );
/** An article or a possessive in the noun group that ends at this word. */
function determined(s: Sentence, noun: number) {
  for (let i = noun; i >= Math.max(0, noun - 4); i--) {
    if (i < noun && s.stops.has(i + 1)) return false;
    const w = lower(s, i);
    if (
      /^(?:an?|the|my|your|his|her|its|our|their|this|that|one|each|every|another|either|neither|no)$/u.test(
        w,
      ) ||
      /'s$/u.test(w)
    )
      return true;
    if (i < noun && (preposition("en", w) || finiteEnglish.test(w)))
      return false;
  }
  return false;
}
const mass = (w: string) =>
  uncountable.test(w) ||
  stuff.test(w) ||
  /(?:ment|ness|ity|tion|sion|ance|ence|ism|ship|hood|ing|ics|logy|graphy)$/u.test(
    w,
  );

export function englishRecheck(
  pair: Pair,
  edit: Edit,
): MeaningKind | undefined {
  const { a, b } = pair;
  const { at, to, from, into } = edit;
  if (from && half(pair, edit)) return "incomplete";
  if (!from) return;
  const x = from.toLowerCase(),
    y = into.toLowerCase();
  const p = englishVerb(x),
    q = englishVerb(y);
  const next = lower(b, to + 1),
    previous = lower(b, to - 1);
  // I am agree: I agree, or I am agreeing?
  if (
    p?.has("base") &&
    !p.has("participle") &&
    q?.has("ing") &&
    /^(?:is|are|am|was|were|be|been)$/u.test(helper(b, to))
  )
    return "unclear";
  const small = (w: string) =>
    functional("en", w) || /^(?:too|not|no|an?|the)$/u.test(w);
  if (small(x) && small(y) && kindOf(x) !== kindOf(y)) {
    if (!mixedUp.has(x + "/" + y) && !classOf("en", x).length) return "content";
  }
  switch (x + ">" + y) {
    case "to>too":
      return !next || b.stops.has(to + 1) || describing(next)
        ? undefined
        : "incomplete";
    case "too>to":
      return /^(?:be|have|do|go)$/u.test(next) ||
        (englishVerb(next)?.has("base") && !be.test(previous)) ||
        (englishVerb(previous) &&
          !be.test(previous) &&
          /^(?:the|an?|my|your|his|her|our|their|\p{L}+)$/u.test(next) &&
          !describing(next))
        ? undefined
        : "incomplete";
    case "no>not":
      return englishVerb(next) || functional("en", next) || describing(next)
        ? undefined
        : "incomplete";
    case "not>no":
      return next &&
        !functional("en", next) &&
        !(englishVerb(next) && !mass(next))
        ? undefined
        : "incomplete";
    case "many>much":
    case "few>little":
      return mass(next) ||
        /^(?:transport|transportation|time|rain|snow|food|fun|noise|space|room|sleep|love|air|energy)$/u.test(
          next,
        )
        ? undefined
        : "unclear";
    case "much>many":
    case "little>few":
      return /s$|^(?:people|children|men|women|different|other|new|more)$/u.test(
        next,
      )
        ? undefined
        : "unclear";
    case "you>your":
      // you tube, you're stress
      return knownWord("en", y.slice(0, 3) + next) ||
        a.words.length > b.words.length
        ? "incomplete"
        : undefined;
    case "an>a":
    case "a>an": {
      // looking at me an screaming: and
      const forms = englishVerb(next);
      const after = lower(b, to + 2);
      return forms &&
        !forms.has("base") &&
        (!after || b.stops.has(to + 2) || functional("en", after))
        ? "incomplete"
        : undefined;
    }
    default:
  }
  const pairOf = `${x}>${y}`;
  const agrees =
    /^(?:is>are|are>is|was>were|were>was|has>have|have>has|do>does|does>do)$/u.test(
      pairOf,
    ) ||
    (!!p && !!q && p.has("base") && !q.has("base") && q.has("present")) ||
    (!!p && !!q && q.has("base") && !p.has("base") && p.has("present"));
  if (agrees && !helper(b, to)) {
    // If are not used to it, whishing never have to: nobody does it.
    let i = to - 1;
    while (
      i >= 0 &&
      !b.stops.has(i + 1) &&
      /^(?:not|never|also|just|only|already|still|always|often|usually|sometimes|really|\p{L}{3,}ly)$/u.test(
        lower(b, i),
      )
    )
      i--;
    const before = lower(b, i);
    if (
      i >= 0 &&
      !b.stops.has(i + 1) &&
      (/^(?:if|because|although|though|unless|when|while|whether|until|to)$/u.test(
        before,
      ) ||
        (/ing$/u.test(before) &&
          !!englishVerb(before) &&
          !determined(b, i) &&
          !!helper(b, i)))
    )
      return "incomplete";
    // There are ice skating park, school of English are opening
    if (/^(?:are>is|were>was|have>has)$/u.test(pairOf) && openNoun(b, to))
      return "unclear";
    // The man usually wear their best suits
    if (
      q?.has("present") &&
      !q.has("base") &&
      has(b, /^(?:their|theirs|they|themselves)$/iu, to, to + 6) &&
      /^(?:the|this|that|a)$/u.test(lower(b, i - 1)) &&
      !classOf("en", before).length
    )
      return "unclear";
  }
  // a flowers: a flower, or some flowers?
  if (
    /[^s]s$/u.test(x) &&
    !/s$/u.test(y) &&
    !finiteEnglish.test(x) &&
    !numberValue("en", x) &&
    [at - 1, at - 2].some(
      (i) =>
        i >= 0 &&
        !a.stops.has(i + 1) &&
        /^(?:an?|this|that|another)$/u.test(lower(a, i)) &&
        (i === at - 1 || describing(lower(a, at - 1))),
    ) &&
    !q?.has("base")
  )
    return "unclear";
  return;
}
/** The subject is a bare or an open noun: school of English are, some man are */
function openNoun(s: Sentence, verb: number) {
  // The suggestion that both … has, How long has this machine
  const settled =
    /^(?:an?|the|my|your|his|her|its|our|their|this|that|one|each|every|what|whatever)$/u;
  let first = verb;
  while (first > 0 && !s.starts.has(first)) first--;
  if (settled.test(lower(s, first)) || settled.test(lower(s, verb + 1)))
    return false;
  const right = /^(?:there|here|where|what|why|how|when)$/u.test(
    lower(s, verb - 1),
  );
  let noun = -1;
  if (right) {
    for (let i = verb + 1; i < s.words.length && i < verb + 7; i++) {
      if (i > verb + 1 && s.stops.has(i)) break;
      if (preposition("en", lower(s, i)) && i > verb + 1) break;
      noun = i;
    }
  } else {
    // The first noun group of the clause, before any preposition
    const [start] = ownClause("en", s, verb);
    for (let i = start; i < verb; i++) {
      if (i > start && preposition("en", lower(s, i))) break;
      if (
        !/^(?:not|never|also|just|only|already|still|always|often|usually|sometimes|\p{L}{3,}ly)$/u.test(
          lower(s, i),
        )
      )
        noun = i;
    }
  }
  if (noun < 0) return false;
  const w = lower(s, noun);
  if (
    classOf("en", w).length ||
    functional("en", w) ||
    mass(w) ||
    /s$/u.test(w) ||
    (/^\p{Lu}/u.test(s.words[noun]!) && !s.starts.has(noun)) ||
    !knownWord("en", w)
  )
    return false;
  return !determined(s, noun);
}
