import type { Lexicon } from "./local-writing-model";
import { germanVerbForms } from "./german-verb-table";
import { adjacentSwap } from "./spelling-swaps";

// A German word that is missing from the word list is not always misspelled.
// The nearest listed word can mean the opposite: Aberkennung, Anerkennung.
// These checks only withhold a repair, apart from the old spelling with ß.

const verb = (w: string) => germanVerbForms(w).length > 0;
const known = (lex: Lexicon, w: string) => lex.id(w) >= 0 || verb(w);

/** Before this ß the vowel is long, or the ß belongs to two vowels. */
const longVowel =
  /(?:stra|gro|grö|fu|fü|sü|gru|grü|spa|spä|ma|mä|blo|blö|sto|stö|bu|bü|sa|sä|fra|frä|so|klo|klö|verga|vergä|^ru|^[aä]|(?:auf|ab|mit)[aä]|[aeiouäöüy][aeiouäöüy])ß$/u;
/**
 * daß, Fluß, gewußt, schmiß: since the reform of 1996 ss stands behind a
 * short vowel. Schoß and Floß are words of their own.
 */
export function modernSpelling(lex: Lexicon, token: string) {
  const w = token.toLowerCase();
  if (/^müßig|geschoß/u.test(w) || (w !== token && /^(?:schoß|floß)/u.test(w)))
    return;
  for (let i = w.indexOf("ß"); i > 0; i = w.indexOf("ß", i + 1)) {
    if (!/[aeiouäöüy]/u.test(w[i - 1]!)) continue;
    // Between two vowels the old spelling had ss as well, except where two
    // words meet: Flußufer. So goßen is no gossen but großen without its r.
    if (
      /[aeiouäöüy]/u.test(w[i + 1] ?? "") &&
      !w.startsWith("miß") &&
      !/^\p{Lu}/u.test(lex.words[lex.id(w.slice(0, i) + "ss")] ?? "")
    )
      continue;
    if (longVowel.test(w.slice(0, i + 1)) && !w.startsWith("rußland")) continue;
    const id = lex.id(w.slice(0, i) + "ss" + w.slice(i + 1)),
      own = lex.id(w);
    if (id < 0 || (own >= 0 && lex.frequency(own) > lex.frequency(id)))
      continue;
    return token.slice(0, i) + "ss" + token.slice(i + 1);
  }
  return;
}

/**
 * fliessen, geniesst, waere: the same word without ß or dots at hand. Two
 * swapped letters explain Huete better (heute), but not schoen (schön).
 */
export function plainLetters(lex: Lexicon, w: string, target: string) {
  const swapped = adjacentSwap(w, target),
    rival = lex.frequency(lex.id(target));
  const dotted = w
    .replace(/ae/gu, "ä")
    .replace(/oe/gu, "ö")
    .replace(/ue/gu, "ü");
  return [w.replace(/ss/u, "ß"), dotted, dotted.replace(/ss/u, "ß")].some(
    (y) =>
      y !== w &&
      // disskutiert: any stem can stand before -ieren, so dißkutiert proves
      // nothing unless it is listed.
      (swapped || /ier(?:e|en|end|s?t|te|ten|tes?t)$/u.test(y)
        ? lex.id(y) >= 0 && lex.frequency(lex.id(y)) > (swapped ? rival : -1)
        : known(lex, y)),
  );
}

/** stilllegen, Schifffahrt, Betttuch: all three letters stay. */
export function threeLetters(lex: Lexicon, w: string): boolean {
  const at = /(\p{L})\1\1/u.exec(w)?.index;
  if (at === undefined) return false;
  const [first, second] = [w.slice(0, at + 2), w.slice(at + 2)];
  return (
    first.length > 2 &&
    second.length > 2 &&
    known(lex, first) &&
    (known(lex, second) || threeLetters(lex, second))
  );
}

/**
 * Short verb forms. "Würfle das Fleisch", "ich klingle" come from würfeln and
 * klingeln, "Verleih dein Rad nicht" and "Vermeid es" from an infinitive.
 */
export function shortVerb(lex: Lexicon, w: string, starts: boolean) {
  const infinitive = (y: string) =>
    germanVerbForms(y).some(([, form]) => form === "infinitive");
  if (/[^aeiouäöü][lr]e$/u.test(w)) {
    const base = w.slice(0, -2) + "e" + w.at(-2);
    // höhre is no verb form: höher is an adjective.
    return (
      lex.words[lex.id(base)] !== base &&
      (lex.words[lex.id(base + "n")] === base + "n" || infinitive(base + "n"))
    );
  }
  return (
    starts &&
    /(?:ei|ie|au|eu|[aeiouäöü])[^aeiouäöü]{1,2}$/u.test(w) &&
    germanVerbForms(w + "en").some(([, form]) => form === "infinitive")
  );
}

/** One letter written for another that sounds the same or lies beside it. */
const alike =
  /^(?:ck|kc|cz|zc|cs|sc|fv|vf|vw|wv|dt|td|bp|pb|gk|kg|sz|zs|sß|ßs|zß|ßz|iy|yi|üy|yü|äe|eä|aä|äa|oö|öo|uü|üu|yz|zy)$/u;
const keys = "qwertzuiopü asdfghjklöä yxcvbnm";
/** Bakterie beside Bakterien, Aufwind from auf and Wind */
function formed(lex: Lexicon, w: string) {
  const noun = (y: string) => /^\p{Lu}/u.test(lex.words[lex.id(y)] ?? "");
  const stem =
    /^(?:ab|an|auf|aus|bei|ein|gegen|haupt|hinter|mit|nach|neben|ober|rück|über|um|un|unter|vor|zu|zwischen)(\p{L}{4,})$/u.exec(
      w,
    )?.[1];
  return (
    ["n", "en", "s", "es"].some((ending) => noun(w + ending)) ||
    (!!stem && noun(stem))
  );
}
/**
 * Bakterie is no Batterie and Bewirtung no Bewertung. In a well-formed noun
 * one letter for another counts as a slip when both sound alike, or when the
 * keys lie side by side and the word cannot be explained in another way.
 */
export function anotherNoun(lex: Lexicon, w: string, y: string) {
  if (w.length !== y.length || lex.unseenWindows(w).length > 1) return false;
  const at = [...w].findIndex((c, i) => c !== y[i]);
  if (at < 0 || w.slice(at + 1) !== y.slice(at + 1)) return false;
  const [a, b] = [w[at]!, y[at]!];
  return (
    !alike.test(a + b) &&
    !(/^r[aeio]ck/u.test(w) && y.startsWith("rück")) &&
    (Math.abs(keys.indexOf(a) - keys.indexOf(b)) !== 1 || formed(lex, w))
  );
}
/** mitreisen, einsaß, losen: a verb form of its own, not mitreißen or lösen. */
export function anotherVerb(lex: Lexicon, w: string, y: string) {
  // eine nährende Suppe: the participle of nähren
  const base = /^(\p{L}{3,}n)d(?:e[mnrs]?)?$/u.exec(w)?.[1];
  if (base && germanVerbForms(base).some(([, form]) => form === "infinitive"))
    return true;
  return (
    // Any stem can stand before -ieren, so that ending proves nothing.
    !/ier(?:e|en|s?t|te|ten|tes?t)?$/u.test(w) &&
    !adjacentSwap(w, y) &&
    // A past form has to fit its clause: rareVerbForm looks at that.
    germanVerbForms(w).some(([, form]) => form !== "past")
  );
}

/**
 * des Ausschlusses, mit furchtbarem Lärm: the regular form of a listed noun
 * or, before a noun, of a listed adjective.
 */
export function regularForm(
  lex: Lexicon,
  w: string,
  capital: boolean,
  after: string,
) {
  const listed = (y: string) => lex.words[lex.id(y)] ?? "";
  if (capital)
    return (
      /[^aeiouyäöü]es$/u.test(w) &&
      w.length > 5 &&
      /^\p{Lu}/u.test(listed(w.slice(0, -2)))
    );
  // segnend, leugnende: an infinitive with -d is its present participle.
  const action = /^(\p{L}{3,}n)d(?:e[mnrs]?)?$/u.exec(w)?.[1];
  if (action && listed(action) === action) return true;
  const stem = /^(\p{L}{4,}?)(?:er|st)?e[mnrs]?$/u.exec(w)?.[1];
  return (
    !!stem &&
    /(?:ig|lich|isch|bar|sam|haft|los|voll|reich|arm|frei|fest|wert|end|ell|iv|ös|ant|ent)$/u.test(
      stem,
    ) &&
    listed(stem) === stem &&
    /^\s+(?:\p{Ll}+(?:e[mnrs]?)\s+)?\p{Lu}/u.test(after)
  );
}

const determiner =
  /^(?:der|die|das|den|dem|des|ein|eine[nmrs]?|k?eine[nmrs]?|diese[nmrs]?|jede[nmrs]?|(?:mein|dein|sein|ihr|unser|euer|eur)(?:e[nmrs]?)?)$/iu;
/** Dürers Bilder, Genuas Hafen: a name in the genitive before a noun. */
export const nameInGenitive = (token: string, left: string, after: string) =>
  /^\p{Lu}\p{Ll}+[^s]s$/u.test(token) &&
  /^\s+\p{Lu}\p{Ll}/u.test(after) &&
  !determiner.test(left);
