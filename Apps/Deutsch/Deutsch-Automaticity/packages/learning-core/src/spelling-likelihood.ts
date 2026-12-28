import {
  pairBase,
  type Lexicon,
  type WritingLanguage,
} from "./local-writing-model";
import { englishReading } from "./english-verb-table";
import { firstName } from "./distinct-words";
import { rareWord } from "./rare-words";
import { germanVerbForms } from "./german-verb-table";

// Which word did the learner mean? Two things decide: how easily a hand or an
// ear turns the intended word into the draft, and how common that word is.
// The nearest word by letters alone is often another one: tehnology lacks a c
// and is no ethnology, geschiet lacks a silent h and is not gescheit.
// All costs are on a logarithmic scale, so that they can be added.

const pairs = (list: string) =>
  new Set(
    list.split(" ").flatMap((pair) => [pair, pair[1]! + pair[0]!]),
  ) as ReadonlySet<string>;
const vowel = /[aeiouyäöü]/u;
/** Letters that stand for the same or nearly the same sound. */
const alike = {
  en: pairs("ck cs ks sz fv iy qk gj dt pb wv xs ao ae ei"),
  de: pairs("ck sz ßs ßz fv vw dt bp gk iy xs kq äe öo üu äa üy ie"),
} as const;
const rows = {
  en: ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
  de: ["qwertzuiopü", "asdfghjklöä", "yxcvbnm"],
} as const;
function neighbouringKeys(lang: WritingLanguage, a: string, b: string) {
  return rows[lang].some((row) => {
    const [i, j] = [row.indexOf(a), row.indexOf(b)];
    return i >= 0 && j >= 0 && Math.abs(i - j) === 1;
  });
}
// A few hundred pairs of letters return again and again.
const replacing = {
  en: new Map<string, number>(),
  de: new Map<string, number>(),
};
/** The draft has `a` where the word has `b`. */
function replaced(lang: WritingLanguage, a: string, b: string) {
  const held = replacing[lang].get(a + b);
  if (held !== undefined) return held;
  const cost = replacedBy(lang, a, b);
  replacing[lang].set(a + b, cost);
  return cost;
}
function replacedBy(lang: WritingLanguage, a: string, b: string) {
  if (lang === "de" && /^(?:aä|oö|uü)$/u.test(a + b)) return 3;
  if (alike[lang].has(a + b)) return 4.5;
  if (vowel.test(a) && vowel.test(b)) return 5.5;
  return neighbouringKeys(lang, a, b) ? 8 : 9.5;
}
/** The word has this letter, the draft leaves it out. */
function missing(lang: WritingLanguage, y: string, j: number) {
  const [last = "", letter, next = ""] = [y[j - 1], y[j]!, y[j + 1]];
  if (letter === last || letter === next) return 3;
  // Letters that are written and not heard.
  if (letter === "h" && (/[aeiouäöüctgrw]/u.test(last) || !next)) return 3.5;
  if (letter === "e" && (!next || (/[^aeiouäöü]/u.test(last) && next === "d")))
    return 4;
  if (letter === "e" && last === "i") return 3.5;
  // redte, antwortst: the e between two dentals is hardly heard.
  if (
    lang === "de" &&
    letter === "e" &&
    /[dt]/u.test(last) &&
    /[st]/u.test(next)
  )
    return 2;
  if (lang === "de" && letter === "i" && next === "e") return 4;
  if (lang === "de" && letter === "s" && /^ch/u.test(y.slice(j + 1))) return 4;
  if (letter === "c" && next === "k") return 3;
  if (letter === "t" && /[cz]/u.test(next)) return 3;
  if (lang === "en" && letter === "g" && /[hn]/u.test(next)) return 4.5;
  if (vowel.test(letter)) return 6;
  // wold, shuld: ou before ld sounds like one short vowel.
  if (
    lang === "en" &&
    /^(?:ou|uo)$/u.test(letter + next) &&
    /^.?ld$/u.test(y.slice(j + 1))
  )
    return 3.5;
  // One of several consonants in a row: enviroment, tehnology
  return /[^aeiouyäöü]/u.test(last) || /[^aeiouyäöü]/u.test(next) ? 5.5 : 6.5;
}
/** The draft has this letter, the word does not. */
function added(x: string, i: number) {
  const [last = "", letter, next = ""] = [x[i - 1], x[i]!, x[i + 1]];
  if (letter === last || letter === next) return 3.5;
  if (letter === "h" || (letter === "e" && (!next || last === "i"))) return 5;
  if (letter === "d" && next === "g") return 4.5;
  if (letter === "c" && next === "k") return 4;
  if (letter === "t" && /[cz]/u.test(next)) return 4;
  // dauting: au has a sound of its own, so the u was heard somewhere.
  if (/^(?:au|ou|oi|eu|äu)$/u.test(last + letter)) return 9;
  return vowel.test(letter) ? 7 : 7.5;
}
function swapped(a: string, b: string) {
  return /^(?:ie|ei|ea|ae|ue|eu|au|ua|ou|uo)$/u.test(a + b) ? 4 : 5;
}
const digraph: Readonly<Record<string, string>> = { ä: "ae", ö: "oe", ü: "ue" };
// One ending, three spellings: station, passion, extension
const shun = /(?:t|ss|s|c)(?=ions?$|ial(?:ly)?$)/u;
// A second slip in the same word is rarer than the first.
const second = 1.5;
/** How unlikely it is that someone who means `y` writes `x`. */
export function slipCost(
  lang: WritingLanguage,
  x: string,
  y: string,
  limit: number,
) {
  const n = x.length,
    m = y.length;
  if (Math.abs(n - m) > 2) return Infinity;
  // emition: -ition for -ission is one mistake of the ear, not two slips.
  if (
    lang === "en" &&
    shun.test(x) &&
    x.replace(shun, "t") === y.replace(shun, "t")
  )
    return 4.5;
  let before: number[] = [],
    row: number[] = [0];
  const left: number[] = [];
  for (let j = 1; j <= m; j++) {
    left[j] = missing(lang, y, j - 1) + second + (j === 1 ? 3 : 0);
    row[j] = row[j - 1]! + left[j]!;
  }
  for (let i = 1; i <= n; i++) {
    const extra = added(x, i - 1) + second + (i === 1 ? 3 : 0);
    const next = [row[0]! + extra];
    let least = next[0]!;
    for (let j = 1; j <= m; j++) {
      const a = x[i - 1]!,
        b = y[j - 1]!;
      // The first letter is rarely wrong.
      const first = i === 1 || j === 1 ? 3 : 0;
      let cost = Math.min(
        row[j - 1]! + (a === b ? 0 : replaced(lang, a, b) + second + first),
        row[j]! + extra,
        next[j - 1]! + left[j]!,
      );
      if (i > 1 && j > 1 && a !== b && a === y[j - 2] && b === x[i - 2])
        cost = Math.min(
          cost,
          before[j - 2]! +
            swapped(b, a) +
            second +
            // Two letters in the wrong order are a slip of the fingers. At the
            // start of a word it is rare.
            (i === 2 || j === 2 ? 3 : -1),
        );
      // Keyboards without umlauts: fuer, schoen, gruessen
      if (lang === "de" && i > 1) {
        const two = x[i - 2]! + a;
        if (two === "ss" ? b === "ß" : two === digraph[b])
          cost = Math.min(
            cost,
            before[j - 1]! + (b === "ß" ? 1.5 : 2) + second,
          );
      }
      next[j] = cost;
      if (cost < least) least = cost;
    }
    // The cell before last still counts for swaps and for two-letter umlauts.
    if (least > limit && Math.min(...row) > limit) return Infinity;
    before = row;
    row = next;
  }
  return row[m]! - second;
}

export interface Reading {
  readonly word: string;
  /** Slip, rarity and place together: the lower, the likelier. */
  readonly score: number;
}
const small =
  /^(?:to|the|an?|and|or|of|in|on|at|is|was|i|it|you|we|he|she|they|ich|du|er|sie|es|wir|ihr|und|oder|zu|der|die|das|den|dem|ein|eine|einen|ist|war|im|am|auf|mit|von)$/u;
/** Which letters occur, one bit for each. */
const letters = (w: string) => {
  let set = 0;
  for (let i = 0; i < w.length; i++) set |= 1 << (w.charCodeAt(i) & 31);
  return set;
};
const bits = (n: number) => {
  let count = 0;
  for (let rest = n; rest; rest &= rest - 1) count++;
  return count;
};
interface Shelf {
  readonly ids: number[];
  readonly words: string[];
  readonly sets: number[];
}
const shelves = new WeakMap<Lexicon, Shelf[]>();
/** The word list by length, so that a search reads only a part of it. */
function byLength(lex: Lexicon) {
  const held = shelves.get(lex);
  if (held) return held;
  const all: Shelf[] = [];
  lex.words.forEach((listed, id) => {
    const y = listed.toLowerCase();
    if (y.length < 2 || lex.id(y) !== id) return;
    const shelf = (all[y.length] ??= { ids: [], words: [], sets: [] });
    shelf.ids.push(id);
    shelf.words.push(y);
    shelf.sets.push(letters(y));
  });
  shelves.set(lex, all);
  return all;
}

const functionWord = {
  en: /^(?:the|an?|and|or|of|in|on|at|to|with|for|from|by|as|if|but|than|then|that|this|these|those|which|what|who|when|where|because|while|i|it|you|we|he|she|they|me|him|her|them|us|is|are|was|were|has|have|had|do|does|did|will|would|can|could|should|may|might|must|not|so|too|very|there|here)$/u,
  de: /^(?:der|die|das|den|dem|des|ein(?:e[nmrs]?)?|und|oder|aber|von|mit|in|an|auf|aus|bei|zu|zum|zur|für|über|unter|vor|nach|durch|um|als|wie|wenn|dass|ob|weil|ich|du|er|sie|es|wir|ihr|mich|dich|ihn|uns|euch|mir|dir|ihm|ist|sind|war|waren|hat|haben|hatte|hatten|wird|werden|wurde|kann|können|will|wollen|muss|müssen|soll|sollen|nicht|auch|so|sehr|nur|da|dann|hier)$/u,
};
const determiner = {
  en: /^(?:the|an?|my|your|his|its|our|their|this|that|these|those|some|any|every|each|no)$/u,
  de: /^(?:der|die|das|den|dem|des|(?:[mds]?ein|kein|ihr|unser)(?:e[mnrs]?)?|dies(?:e[mnrs]?)|jede[mnrs]?|im|am|zum|zur|vom|beim|ins|ans)$/u,
};
const modal =
  /^(?:will|would|can|could|shall|should|may|might|must|do|does|did|don't|doesn't|didn't|won't|can't|cannot|couldn't|wouldn't|shouldn't)$/u;
const objectNext =
  /^(?:me|it|him|her|them|us|you|the|an?|my|your|his|our|their|this|that|these|those)$/u;
const endsLikeNoun =
  /(?:tion|sion|ness|ment|ity|ance|ence|ship|hood|ism|ist|dom|ure|cy)s?$/u;
/** Fixed phrases: between these two words hardly another one is possible. */
const phrases = {
  en: /^(?:(?:for|as an) (?:example|instance) (?:,|\.|of|the|in|a|i|we|you)|in (?:addition|contrast|order|comparison|relation|response) to|in front of|instead of \p{L}+|(?:|\p{L}+) (?:instead|because) of|(?:|\p{L}+) (?:according|thanks|due) to|each other .*|of course .*|at least .*|as (?:soon|well|long|far|much|many) as)$/u,
  de: /^(?:(?:in|mit) bezug auf|im (?:gegensatz|vergleich|unterschied) (?:zu|zum|zur)|im hinblick auf|zum beispiel .*|(?:auf|in) jeden fall .*|(?:|\p{L}+) (?:aufgrund|wegen|anstatt|trotz) (?:des|der|dieser|dieses|einer|eines)|in ordnung .*|zum glück .*|vor allem .*)$/u,
};
const preposition = /^(?:mit|bei|von|aus|nach|seit|zu)$/u;
/** A word that cannot stand in this place is a less likely reading. */
const adverb =
  /^(?:rather|never|always|often|also|still|soon|even|just|ever|almost|sometimes|already|perhaps|maybe|better|only|both|all|either|neither|again|now|then|later|indeed|somehow|therefore|otherwise|together)$/u;
/** The verb table leaves these out because they are nouns just as often. */
const nounOrVerb =
  /^(?:act|attack|balance|ban|base|bless|book|camp|care|challenge|chat|clap|classify|copy|cough|crash|cross|cure|decrease|email|excuse|focus|illustrate|interest|murder|post|produce|rule|skate|supply|telephone|text|transport|upload)$/u;
function misfit(
  lang: WritingLanguage,
  listed: string,
  draft: string,
  left: string,
  right: string,
) {
  const y = listed.toLowerCase();
  if (phrases[lang].test([left, y, right].join(" "))) return -5;
  if (determiner[lang].test(left) && functionWord[lang].test(y))
    return lang === "de" && /^(?:die|das|der|den)$/u.test(left) ? 3 : 5;
  if (lang === "en") {
    const verb = englishReading(y);
    const free =
      functionWord.en.test(y) ||
      y.endsWith("ly") ||
      nounOrVerb.test(y) ||
      adverb.test(y);
    // can whatch: no question word stands here.
    if (modal.test(left))
      return verb?.forms.has("base") ||
        (free && !/^(?:wh|th[ae]|an?$|of$|and$)/u.test(y))
        ? 0
        : verb
          ? 2
          : 5;
    // "Rarely do we see": this order needs a word such as rarely or never.
    if (!left && /^(?:do|does|did)$/u.test(right))
      return /^(?:rarely|seldom|never|hardly|scarcely|little|only|why|how|when|where|what)$/u.test(
        y,
      )
        ? -2
        : 2;
    // "in started": a preposition goes with a noun or with -ing.
    if (
      /^(?:in|of|at|with|for|from|by|on|into|about)$/u.test(left) &&
      y.length > 4 &&
      !verb?.forms.has("base") &&
      /(?:[^e]ed|ept|ought|aught)$/u.test(y) &&
      !/^\p{L}/u.test(right)
    )
      return 3;
    if (left === "to" && objectNext.test(right))
      return free || verb?.forms.has("base") ? 0 : verb ? 2 : 4;
    // eigth: eight ducks, the eighth duck
    if (/^(?:eighth|ninth|sixth|fifth|fourth|seventh|tenth)$/u.test(y))
      return right.endsWith("s") && !determiner.en.test(left) ? 3 : 0;
    // "I sopuse it": a verb or an adverb follows, and no noun.
    if (/^(?:i|we|they|he|she)$/u.test(left))
      return verb || free ? 0 : endsLikeNoun.test(y) || knownNoun(y) ? 5 : 2;
    return 0;
  }
  const forms = germanVerbForms(y);
  // "dann fälschen sie": no adjective stands in front of a pronoun.
  if (
    /^\p{Ll}\p{L}*e[mnrs]?$/u.test(listed) &&
    !forms.length &&
    !functionWord.de.test(y) &&
    /^(?:ich|du|er|sie|es|wir|ihr|man)$/u.test(right)
  )
    return 4;
  const noun = /^\p{Lu}/u.test(listed) && !forms.length;
  const capital = /^\p{Lu}/u.test(draft);
  const inside = !!left && !/^[.!?:;„“"–(-]$/u.test(left);
  if (capital && inside && !/^\p{Lu}/u.test(listed)) return 4;
  if (!capital && noun) return determiner.de.test(left) ? 1 : 2.5;
  // "immer voher": a question word opens its clause.
  if (/^(?:woher|wohin|wieso|weshalb|warum|wann|wo|wer|wen|wem)$/u.test(y))
    return inside && !/^(?:und|oder|aber|von|bis|seit|,)$/u.test(left) ? 3 : 0;
  const finite = forms.filter(
    ([, form]) => form !== "participle" && form !== "infinitive",
  );
  if (left === "zu" && forms.length)
    return forms.some(([, form]) => form === "infinitive") ? 0 : 3;
  // "zu klein", not "zu kein": these prepositions take the dative.
  if (preposition.test(left) && /^(?:ein|kein|[mds]ein|unser|euer)$/u.test(y))
    return 5;
  const verbOnly =
    forms.length > 0 && forms.every(([, form]) => form !== "participle");
  // "ist offen", not "ist öffnen"
  if (
    verbOnly &&
    /^(?:bin|bist|ist|sind|war|waren)$/u.test(left) &&
    /^[.!?,]?$/u.test(right)
  )
    return 7;
  // "bietet seinen", not "bietet seien": one finite verb is there already.
  if (
    forms.length &&
    finite.length === forms.length &&
    left.length > 3 &&
    finiteOnly(left)
  )
    return 3;
  // "Gestern setzten wir": the day is over.
  if (
    /^(?:gestern|vorgestern|damals|früher)$/u.test(left) &&
    forms.length &&
    forms.every(([, form]) => /^(?:present|infinitive|reported)$/u.test(form))
  )
    return 5;
  const person =
    left === "du"
      ? "du"
      : /^(?:ich|er|es|man)$/u.test(left)
        ? "one"
        : left === "wir"
          ? "many"
          : undefined;
  if (person && finite.length)
    return finite.some(([, , who]) => who === person) ? 0 : 3;
  return 0;
}
const finiteOnly = (word: string) => {
  const list = germanVerbForms(word);
  return (
    list.length > 0 &&
    list.every(([, form]) => form !== "participle" && form !== "infinitive")
  );
};
/** Names that fill the example sentences behind the frequency list. */
const storyName =
  /^(?:toms?|marys?|johns?|kens?|jacks?|jims?|bobs?|bills?|sam[iy]?|layla|ziri|yanni|mennad|boldi|dan|linda|skura|rima|ann|mike|fadil)$/u;
const knownNoun = (w: string) =>
  /^(?:spouse|ones|cause|case|people|child|children|man|woman)$/u.test(w);
const known = new WeakMap<Lexicon, Map<string, readonly Reading[]>>();
/**
 * Every listed word the draft can stand for, likeliest first. The words next
 * to it count when they are content words.
 */
export function readings(
  lex: Lexicon,
  lang: WritingLanguage,
  draft: string,
  left: string,
  right: string,
): readonly Reading[] {
  const x = draft.toLowerCase();
  const memo = known.get(lex) ?? new Map<string, readonly Reading[]>();
  known.set(lex, memo);
  const key = [draft, left, right].join(" ");
  const held = memo.get(key);
  if (held) return held;
  const own = letters(x);
  const found: Reading[] = [];
  for (const shelf of byLength(lex).slice(
    Math.max(2, x.length - 2),
    x.length + 3,
  ))
    for (let k = 0; k < (shelf?.ids.length ?? 0); k++) {
      const y = shelf!.words[k]!;
      // Two slips at most, seen from the letters alone.
      if (bits(own ^ shelf!.sets[k]!) > 4 || y === x) continue;
      let slip = slipCost(lang, x, y, 14);
      // treath: all letters of threat, in another order
      if (
        lang === "en" &&
        slip > 6 &&
        x.length > 5 &&
        own === shelf!.sets[k]! &&
        x[0] === y[0] &&
        oneMoved(x, y)
      )
        slip = 6;
      if (slip > 14) continue;
      const id = shelf!.ids[k]!;
      const listed = lex.words[id]!;
      // Danmark, Presburg: rare names are no rivals of ordinary words.
      if (id >= pairBase && /^\p{Lu}/u.test(listed) && !lex.gender(y)?.trim())
        continue;
      const link =
        (small.test(left) ? 0 : lex.association(lex.id(left), id)) +
        (small.test(right) ? 0 : lex.association(id, lex.id(right)));
      found.push({
        word: listed,
        score:
          slip -
          0.6 * lex.frequency(id) -
          0.4 * Math.min(link, 10) +
          misfit(lang, listed, draft, left, right),
      });
    }
  found.sort((a, b) => a.score - b.score);
  const best = found.slice(0, 10);
  if (memo.size > 400) memo.clear();
  memo.set(key, best);
  return best;
}

/** One letter stands in another place: treath and threat. */
function oneMoved(a: string, b: string) {
  if (a.length !== b.length) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = a.length;
  while (j > i && a[j - 1] === b[j - 1]) j--;
  const [x, y] = [a.slice(i, j), b.slice(i, j)];
  return x.slice(1) + x[0]! === y || x.at(-1)! + x.slice(0, -1) === y;
}

/** The same word in another form or in another accepted spelling. */
export function sameWord(lang: WritingLanguage, a: string, b: string) {
  const plain = (w: string) => {
    const y = w.toLowerCase();
    return lang === "de"
      ? y.replace(/ß/gu, "ss").replace(/sst/gu, "st")
      : y
          .replace(/is(?=e[drs]?$|ing$|ations?$)/u, "iz")
          .replace(/our/gu, "or")
          .replace(/ll(?=ed$|ing$|ers?$)/u, "l")
          .replace(/c(?=es?$)/u, "s");
  };
  const [x, y] = [plain(a), plain(b)];
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  // smell, smelled, smells: one word with different endings
  return (
    x === y || (i > 2 && [x, y].every((w) => inflection[lang].test(w.slice(i))))
  );
}
const inflection = {
  en: /^(?:|e|y|s|es|ed|d|ied|ies|ing|ings|er|ers|r|rs|est|ly|ily|n|en|ning)$/u,
  de: /^(?:|se|sen|ses|e|n|en|er|em|es|s|r|m|t|st|et|est|te|ten|test|tet|ere[mnrs]?|ste[mnrs]?|en[mnrs]|ende?[mnrs]?|n[aeiou]?)$/u,
};

// The less likely a reading is by itself, the more room it needs around it.
const clearance = (score: number) => 1.5 + 0.5 * Math.max(0, score);
/** undertwo: two everyday words without their space */
const twoWords = (lex: Lexicon, x: string) =>
  [...x].some(
    (_, i) =>
      i > 2 &&
      x.length - i > 2 &&
      lex.frequency(lex.id(x.slice(0, i))) >= 9 &&
      lex.frequency(lex.id(x.slice(i))) >= 9,
  );
/**
 * Is `word` the one reading of the draft? A close rival leaves the decision
 * to the learner. A far better rival takes its place.
 */
export function judge(
  lex: Lexicon,
  lang: WritingLanguage,
  draft: string,
  word: string,
  left: string,
  right: string,
): { word: string } | { options: string[] } | undefined {
  const all = readings(lex, lang, draft, left, right);
  const mine = all.find((r) => r.word.toLowerCase() === word.toLowerCase());
  if (lang === "en" && twoWords(lex, draft.toLowerCase())) return;
  if (!mine) {
    // A compound or an inflected form that the list does not hold.
    if (lex.id(word.toLowerCase()) < 0)
      return all[0] && all[0].score < 0 ? undefined : { word };
    // spraren is far from sparren and near to sparen.
    const other = all.find((r) => !sameWord(lang, r.word, all[0]!.word));
    return all[0] && all[0].score < 3 && (other?.score ?? 99) > all[0].score + 4
      ? { word: all[0].word }
      : all[0] && all[0].score < 0
        ? undefined
        : { word };
  }
  // "coming pmor wedding": four letters have too many neighbours, unless two
  // of them have only changed places.
  if (draft.length < 5 && mine.word.length <= draft.length && mine.score > 1.5)
    return;
  // "in started": the word does not fit the place it is offered for.
  if (lang === "en" && misfit(lang, mine.word, draft, left, right) >= 3) return;
  // priviledge: another form of the same word is much nearer.
  const nearer = all.find((r) => sameWord(lang, r.word, mine.word));
  if (
    nearer &&
    nearer !== mine &&
    nearer.score < mine.score - 4 &&
    nearer === all[0]
  )
    return { word: nearer.word };
  if (lang === "en" && mine.score > 5.5) return;
  const rivals = all.filter(
    (r) => r !== mine && !sameWord(lang, r.word, mine.word),
  );
  const best = rivals[0];
  const clear = clearance(mine.score);
  if (!best || best.score >= mine.score + clear) return { word };
  const next = rivals.find((r) => !sameWord(lang, r.word, best.word));
  if (
    best.score <= mine.score - 4 &&
    (!next || next.score >= best.score + 3) &&
    best.score < 1
  )
    return { word: best.word };
  const near = Math.min(best.score, mine.score) + clear + 1;
  const options = [mine, ...rivals.filter((r) => r.score < near).slice(0, 2)]
    .sort((a, b) => a.score - b.score)
    .map((r) => r.word);
  return { options };
}

const folded = (w: string) =>
  w
    .replace(/ä/gu, "ae")
    .replace(/ö/gu, "oe")
    .replace(/ü/gu, "ue")
    .replace(/ß/gu, "ss");
const undotted = (w: string) => w.normalize("NFD").replace(/\u0308/gu, "");
/** Regular endings on a listed word: neatest, brunches, clasped, gutting */
function grown(x: string, has: (w: string) => boolean) {
  const [, stem = "", end = ""] =
    /^(\p{L}{3,}?)(iest|est|ed|ing|es|s)$/u.exec(x) ?? [];
  if (!stem) return false;
  if (end === "s")
    return !/(?:[sxz]|ch|sh|[^aeiou]y)$/u.test(stem) && has(stem);
  if (end === "es") return /(?:[sxz]|ch|sh)$/u.test(stem) && has(stem);
  if (end === "iest") return has(stem + "y");
  const twice = /([bdgklmnprt])\1$/u.test(stem) && has(stem.slice(0, -1));
  return (
    (end === "est" || stem.length > 3) &&
    (has(stem) || has(stem + "e") || twice)
  );
}
/** mittun, abverlangen: a separable prefix and a verb make a verb. */
export const prefixedVerb = (x: string) => {
  const rest =
    /^(?:mit|an|ab|auf|aus|bei|ein|nach|vor|zu|um|durch|unter|wider|nieder|empor|dar|her|hin|weg|los|fort|fern|übrig|zurecht|zurück|(?:steh|sitz|lieg|häng)en)(\p{L}{3,})$/u.exec(
      x,
    )?.[1];
  return (
    !!rest &&
    (rest === "tun" ||
      germanVerbForms(rest).some(
        (f) =>
          f[1] === "infinitive" ||
          (f[1] === "past" && /^(?:bl|st|w|pr|r)ie/u.test(rest)),
      ))
  );
};
/** A regular word that the list does not hold: signer, curries, Bewahrung. */
function derived(lex: Lexicon, lang: WritingLanguage, x: string) {
  const has = (w: string) => w.length > 2 && lex.id(w) >= 0;
  if (lang === "en") {
    const base = /^(\p{L}{3,}?)(?:ers?|ees?|ish|less|able|like|y)$/u.exec(
      x,
    )?.[1];
    return (
      (!!base &&
        (has(base) ||
          has(base + "e") ||
          (/(.)\1$/u.test(base) && has(base.slice(0, -1))))) ||
      (x.endsWith("ies") && has(x.slice(0, -3) + "y")) ||
      (x.endsWith("men") && has(x.slice(0, -2) + "an")) ||
      grown(x, has)
    );
  }
  const verb = (w: string) => has(w) || germanVerbForms(w).length > 0;
  return (
    prefixedVerb(x) ||
    germanVerbForms(x).length > 0 ||
    (/\p{L}{3}ung(?:en)?$/u.test(x) &&
      ["en", "n"].some((end) => verb(x.replace(/ung(?:en)?$/u, end)))) ||
    // rassisch, städtischen: an adjective from a noun
    (/\p{L}{3}isch(?:e[mnrs]?)?$/u.test(x) &&
      ["", "e"].some((end) => has(x.replace(/isch(?:e[mnrs]?)?$/u, end)))) ||
    // teuerer, finsterer
    (/e[lr]er(?:e[mnrs]?)?$/u.test(x) &&
      has(x.replace(/er(?:e[mnrs]?)?$/u, ""))) ||
    // fernblieben, hinaufwollen
    has(
      /^(?:fern|hinauf|hinaus|hinein|hinunter|hinüber|herauf|heraus|herein|herunter|herüber|vorbei|weiter|wieder|zurück|zusammen|auseinander|entgegen|voraus|vorüber|heim|fest|los|fort)(\p{L}{4,})$/u.exec(
        x,
      )?.[1] ?? "",
    ) ||
    (/\p{L}{3}end(?:e[mnrs]?)?$/u.test(x) &&
      germanVerbForms(x.replace(/d(?:e[mnrs]?)?$/u, "")).length > 0)
  );
}
/**
 * The one word a misspelling can stand for, or nothing. Used where no rule
 * knows the slip: the reading has to be easy, common and far from all others.
 */
export function onlyReading(
  lex: Lexicon,
  lang: WritingLanguage,
  draft: string,
  left: string,
  right: string,
): string | undefined {
  const x = draft.toLowerCase();
  const capital = x !== draft;
  const all = readings(lex, lang, draft, left, right);
  const best = all[0];
  if (!best || best.score > 1 || /^['’]$/u.test(right)) return;
  // Near by its letters, impossible in its place: "becoming in started"
  if (misfit(lang, best.word, draft, left, right) >= 3) return;
  const y = best.word.toLowerCase();
  const next = all.find((r) => !sameWord(lang, r.word, best.word));
  const form = all.find((r) => r !== best && sameWord(lang, r.word, best.word));
  const gap = (next?.score ?? 99) - best.score;
  if (
    gap < (lang === "en" ? 5 : 4.5) ||
    (form && form.score < best.score + 2.5)
  )
    return;
  const slip = slipCost(lang, x, y, 14);
  const n = x.length;
  // Short words have many neighbours.
  if (rareWord(lang, x, capital)) return;
  if (lang === "en") {
    // Names stay as they are, also at the start of a sentence.
    if (firstName(y)) return;
    if (
      capital &&
      (noun(best.word)
        ? !calendar.test(y)
        : slip > 5.5 || n < 6 || !!(left && !/^[.!?:"“(–-]$/u.test(left)))
    )
      return;
    // "Freind called yesterday": one thing needs an article, a person does not.
    if (capital && lex.id(y + "s") >= 0 && !functionWord.en.test(y)) return;
    if (n < 5 && !(slip <= 3.5 && gap >= 5 && best.score < -3)) return;
    if (n === 5 && slip > 3.5 && !(best.score < -3 && gap >= 7)) return;
    // physic, mathematic: a missing s is a question of number.
    if (x + "s" === y || storyName.test(y) || derived(lex, lang, x)) return;
    return best.word;
  }
  if (n < 4 && !(slip <= 3.5 && gap >= 6 && best.score < -3)) return;
  // grosser in Switzerland, koennen on a foreign keyboard
  if (folded(x) === folded(y)) return;
  if (derived(lex, lang, x)) return;
  // The ending belongs to grammar: hoche, genügende, bessre, Ihner
  const rest = x.startsWith(y)
    ? x.slice(y.length)
    : y.startsWith(x)
      ? y.slice(n)
      : "";
  if (
    /^(?:e[mnrst]?|ere?n?|n|r|s|t|st)$/u.test(rest) &&
    !(capital && y === x + "e" && noun(best.word))
  )
    return;
  const ending = (w: string) => /e[mnrs]?$/u.exec(w)?.[0] ?? "";
  if (ending(x) !== ending(y) && ending(x) && ending(y)) return;
  if (capital) {
    const start = !left || /^[.!?:„“"–-]$/u.test(left);
    // "Jake kommt morgen": a name, and no jacket.
    if (start && noun(best.word) && germanVerbForms(right).length) return;
    if (!noun(best.word) && !(start && best.score <= 0 && gap >= 6)) return;
    if ((n < 5 || (slip > 5.5 && n < 8)) && !(slip <= 3.5)) return;
    // Mexico, Marocco: names keep the spelling of their country.
    if (x.replace(/c/gu, "k") === y) return;
    // Losung and Lösung, Fahre and Fähre: two words, unless one is no word.
    if (undotted(x) === undotted(y) && /(?:ung|er|e)$/u.test(x) && gap < 6)
      return;
  }
  return best.word;
}
const calendar =
  /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december|english|german|french|spanish|italian|persian|arabic|turkish|germany|england|america|europe|austria|switzerland)s?$/u;
const noun = (listed: string) => /^\p{Lu}/u.test(listed);
