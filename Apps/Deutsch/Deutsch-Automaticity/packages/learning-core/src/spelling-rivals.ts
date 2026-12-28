import type { Lexicon, WritingLanguage } from "./local-writing-model";
import { germanVerbForms } from "./german-verb-table";
import { adjacentSwap } from "./spelling-swaps";

// A misspelling can lie one letter from several words. The nearest word in a
// table is not always the word the writer had in mind, so the last step looks
// at every neighbour before one of them is put into the sentence.

const alphabet = {
  en: "abcdefghijklmnopqrstuvwxyz",
  de: "abcdefghijklmnopqrstuvwxyzäöüß",
} as const;
const manyBefore =
  /^(?:viele|vielen|einige|einigen|mehrere|mehreren|wenige|wenigen|alle|allen|beide|beiden|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)$/iu;
const oneBefore =
  /^(?:der|das|dem|des|ein|eine|einen|einem|einer|eines|kein|mein|dein|sein|ihr|unser|euer|(?:mein|dein|sein|ihr|unser|kein)e[mrs]|dies(?:er|es|em)|jede[mnrs]?|im|am|zum|zur|vom|beim|ins|ans)$/iu;
const umlaut: Record<string, string> = { a: "ä", o: "ö", u: "ü" };
/** Listed words one letter away, with their frequency on a 0 to 20 scale. */
export function neighbours(lex: Lexicon, lang: WritingLanguage, w: string) {
  const found = new Map<string, number>();
  const look = (y: string) => {
    const id = lex.id(y);
    if (id >= 0 && y !== w) found.set(y, lex.frequency(id));
  };
  // Missing dots are no second mistake: moche, möchte
  const add = (y: string) => {
    look(y);
    if (lang === "de")
      for (let i = 0; i < y.length; i++)
        if (umlaut[y[i]!]) look(y.slice(0, i) + umlaut[y[i]!] + y.slice(i + 1));
  };
  add(w);
  for (let i = 0; i <= w.length; i++) {
    const a = w.slice(0, i),
      b = w.slice(i);
    if (b) add(a + b.slice(1));
    if (b.length > 1) add(a + b[1] + b[0] + b.slice(2));
    for (const letter of alphabet[lang]) {
      add(a + letter + b);
      if (b) add(a + letter + b.slice(1));
    }
  }
  return found;
}
/**
 * Spellings that sound alike: one letter or two, z or tz, k or ck, ie or ei,
 * a silent h, dots on a vowel. Learners mix these up far more often than
 * unrelated letters.
 */
const english = (w: string) =>
  w
    .replace(/ph/gu, "f")
    .replace(/c(?=[eiy])/gu, "s")
    .replace(/tch/gu, "ch")
    .replace(/wh/gu, "w");
const sound = (lang: WritingLanguage, word: string) =>
  (lang === "en" ? english(word) : word)
    .replace(/ä/gu, "a")
    .replace(/ö/gu, "o")
    .replace(/ü/gu, "u")
    .replace(/ß/gu, "s")
    .replace(/ck/gu, "k")
    .replace(/tz/gu, "z")
    .replace(/ei/gu, "ie")
    .replace(/([aeiou])h/gu, "$1")
    .replace(/(.)\1/gu, "$1");
/** The same word with another ending. */
function sameWord(lang: WritingLanguage, a: string, b: string) {
  const stem = (w: string) =>
    w.replace(
      /(?:ing|est|sten|ten|ter|tes|te|ed|em|en|er|es|st|e|n|s|t|d)$/u,
      "",
    );
  const [x, y] = [stem(a), stem(b)];
  return (
    (x.length > 2 && (x === y || a.startsWith(b) || b.startsWith(a))) ||
    // marveled, marvelled
    sound(lang, a) === sound(lang, b)
  );
}
const beforeBase =
  /^(?:will|would|can|could|shall|should|may|might|must|to|do|does|did|don't|doesn't|didn't|won't|can't|cannot|couldn't|wouldn't|shouldn't)$/u;
const beforePlural =
  /^(?:two|three|four|five|six|seven|eight|nine|ten|many|several|few|both|these|those|various|\d+)$/u;
const oddPlural =
  /^(?:people|children|men|women|feet|teeth|mice|sheep|fish|police|species|series)$/u;

/**
 * The word to put in place of the draft, or undefined when only the writer
 * can say which word was meant.
 */
export function settle(
  lex: Lexicon,
  lang: WritingLanguage,
  draft: string,
  choice: string,
  left: string,
  right: string,
): string | undefined {
  const x = draft.toLowerCase(),
    y = choice.toLowerCase();
  const near = neighbours(lex, lang, x);
  const frequency = near.get(y) ?? lex.frequency(lex.id(y));
  const before = (w: string) => lex.association(lex.id(left), lex.id(w)),
    after = (w: string) => lex.association(lex.id(w), lex.id(right));
  const link = (w: string) => before(w) + after(w);
  const typed = (w: string) => {
    const listed = lex.words[lex.id(w)] ?? w;
    return /^\p{Lu}/u.test(choice) ? w[0]!.toUpperCase() + w.slice(1) : listed;
  };
  if (lang === "de") {
    // geniessen: with ß after a long vowel
    const long = y.replace(/ss/u, "ß");
    if (long !== y && (near.get(long) ?? 0) > frequency) return typed(long);
    // "zu öffen": an infinitive follows zu, not öffne.
    const base = (w: string) =>
      germanVerbForms(w).some(([, form]) => form === "infinitive");
    if (
      left === "zu" &&
      !base(y) &&
      germanVerbForms(y).some(([, form]) => form !== "participle")
    ) {
      const bases = [...near.keys()].filter(base);
      return bases.length === 1 ? typed(bases[0]!) : undefined;
    }
    // "Die Tür ist öffen": no finite verb follows ist, so offen, not öffne.
    if (/^(?:bin|bist|ist|sind|seid|war|waren)$/u.test(left)) {
      const verb = germanVerbForms(y);
      if (verb.length && verb.every(([, form]) => form === "present")) {
        const others = [...near].filter(
          ([w, f]) =>
            f >= frequency &&
            !germanVerbForms(w).length &&
            !/^\p{Lu}/u.test(lex.words[lex.id(w)] ?? ""),
        );
        return others.length === 1 ? typed(others[0]![0]) : undefined;
      }
    }
    // Problme: Problem or Probleme. Only a word in front tells the number.
    const capital = (w: string) => /^\p{Lu}/u.test(lex.words[lex.id(w)] ?? "");
    const plural = ["e", "en", "er", "n"]
      .map((ending) => y + ending)
      .find((w) => near.has(w) && capital(w) && capital(y));
    if (plural) {
      if (manyBefore.test(left)) return typed(plural);
      if (!oneBefore.test(left)) return;
    }
  } else {
    // will happend: the ending has to go, not the missing letter to come.
    const base = /^(.{3,})ed$/u.exec(y)?.[1];
    if (base && beforeBase.test(left) && near.has(base)) return typed(base);
    // two contrats: a word in the singular does not fit.
    if (beforePlural.test(left) && !y.endsWith("s") && !oddPlural.test(y)) {
      const plurals = [...near.keys()].filter(
        (w) => w.endsWith("s") && near.get(w)! >= 4,
      );
      if (plurals.length === 1) return typed(plurals[0]!);
      if (plurals.length) return;
    }
  }
  const alike = sound(lang, x) === sound(lang, y);
  // Two letters that changed places: the writer typed every letter.
  const swapped = adjacentSwap(x, y);
  // ander: andre is only a short form of andere, and anders fits as well.
  if (
    [...near].some(
      ([w, f]) =>
        f >= frequency + 3 && w.replace(/e(?=[lnr]e)/u, "") === y && w !== y,
    )
  )
    return;
  const change = (w: string) => Math.sign(w.length - x.length);
  const small =
    /^(?:to|the|an?|and|or|of|in|on|at|is|was|i|it|you|we|he|she|they|ich|du|er|sie|es|wir|ihr|und|oder|zu|der|die|das|den|dem|ein|eine|einen|ist|war|in|im|an|am|auf|mit|von)$/u;
  const evidence = (w: string) =>
    (small.test(left) ? 0 : before(w)) + (small.test(right) ? 0 : after(w));
  const noun = (w: string) => /^\p{Lu}/u.test(lex.words[lex.id(w)] ?? "");
  const inner = !!left && !/^[.!?]$/u.test(left);
  const rivals = [...near].filter(
    ([w, f]) =>
      w !== y &&
      // The first letter is rarely wrong, and a capital marks a noun.
      w[0] === x[0] &&
      !(lang === "de" && draft !== x && inner && !noun(w)) &&
      !sameWord(lang, w, y) &&
      ((f >= frequency + 3 && link(w) >= link(y) && !alike && !swapped) ||
        (f >= frequency - 2 && link(w) >= link(y) + 4) ||
        (!alike &&
          sound(lang, w) === sound(lang, x) &&
          link(w) >= link(y) &&
          f >= (swapped ? frequency : Math.max(2, frequency - 6))) ||
        (!alike &&
          !swapped &&
          change(w) === change(y) &&
          f >= frequency - 1 &&
          evidence(y) < 3 &&
          evidence(w) >= evidence(y))),
  );
  if (!rivals.length) return choice;
  // in Bezuf auf: both neighbours of the word support Bezug.
  const fitting = rivals.filter(
    ([w]) => before(w) > 0 && after(w) > 0 && link(w) >= 10,
  );
  return fitting.length === 1 && link(y) < link(fitting[0]![0]) - 3
    ? typed(fitting[0]![0])
    : undefined;
}

/** One letter that is written but not heard: komt, wone, schiken, beleive */
function silentLetter(a: string, b: string) {
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  const vowels = (w: string) => w.replace(/ei/gu, "ie");
  if (a.length === b.length)
    return vowels(a) === vowels(b) || english(a) === english(b);
  if (long.length !== short.length + 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  const letter = long[i]!,
    last = long[i - 1] ?? "",
    next = long[i + 1] ?? "";
  return (
    letter === last ||
    letter === next ||
    (letter === "h" && /[aeiouäöüw]/u.test(last)) ||
    (letter === "c" && next === "k") ||
    (letter === "t" && /[zc]/u.test(next))
  );
}
/**
 * schiken, mutch, wich: one frequent word sounds like the draft, and no other
 * neighbour fits better. Small letters only, since a capital can be a name.
 * Dots on a vowel make another German word, so they never decide.
 */
export function byEar(
  lex: Lexicon,
  lang: WritingLanguage,
  draft: string,
  left: string,
  right: string,
): string | undefined {
  if (draft.length < 4 || draft !== draft.toLowerCase()) return;
  const near = [...neighbours(lex, lang, draft)].filter(
    ([w]) => w[0] === draft[0],
  );
  const link = (w: string) =>
    lex.association(lex.id(left), lex.id(w)) +
    lex.association(lex.id(w), lex.id(right));
  const [best, second] = near
    .filter(
      ([w, f]) =>
        f >= 6 &&
        w.length > 3 &&
        sound(lang, w) === sound(lang, draft) &&
        silentLetter(w, draft) &&
        w.replace(/[^äöü]/gu, "") === draft.replace(/[^äöü]/gu, ""),
    )
    .sort((a, b) => b[1] - a[1]);
  if (!best || (second && second[1] > best[1] - 4)) return;
  const [word, frequency] = best;
  if (
    near.some(
      ([w, f]) =>
        w !== word &&
        ((f >= frequency + 4 && link(w) >= link(word)) ||
          (f >= frequency - 3 && link(w) >= link(word) + 3)),
    )
  )
    return;
  const listed = lex.words[lex.id(word)]!;
  if (lang === "en") return listed === word ? word : undefined;
  // erfühlen is a verb of its own. unternemmen is no company.
  if (germanVerbForms(draft).length) return;
  return germanVerbForms(word).length ? word : listed;
}
