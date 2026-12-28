import { germanVerbForms } from "./german-verb-table";
import { irregularParticiples } from "./german-participles";

// gehte, findeten and entschiedete: a strong verb with the ending of a weak
// one. The verb table names its past form, so there is one repair.
const strongVerbs = new Set(irregularParticiples.map(([verb]) => verb));
const prefix = /^(?:be|ver|er|ent|zer|miss)/u;
const isStrong = (verb: string) =>
  strongVerbs.has(verb) || strongVerbs.has(verb.replace(prefix, ""));

/** The past form of a verb of this table: one or several persons. */
function pastOf(verb: string, many: boolean): string | undefined {
  if (!pastForms) {
    pastForms = new Map();
    for (const v of strongVerbs)
      for (const p of ["", "be", "ver", "er", "ent", "zer"])
        for (const w of candidates(p + v)) {
          const form = germanVerbForms(w).find(
            (r) =>
              r[0] === p + v &&
              r[1] === "past" &&
              (r[2] === "one" || r[2] === "many"),
          );
          if (form) pastForms.set(`${form[0]} ${form[2]}`, w);
        }
  }
  return pastForms.get(`${verb} ${many ? "many" : "one"}`);
}
let pastForms: Map<string, string> | undefined;
const vowels = ["a", "ie", "i", "o", "u"];
/** All ways to change the stem vowel; the verb table keeps the real one. */
function* candidates(verb: string): Iterable<string> {
  const stem = verb.replace(/e?n$/u, "");
  const place = /(?:ei|ie|eu|au|äu|ee|[aeiouäöü])(?=[^aeiouäöü]*$)/u.exec(stem);
  if (!place) return;
  const head = stem.slice(0, place.index);
  const tail = stem.slice(place.index + place[0].length);
  for (const v of vowels)
    for (const t of new Set([
      tail,
      tail.replace(/(.)\1$/u, "$1"),
      tail + tail.slice(-1),
      tail.replace(/ß$/u, "ss"),
      tail.replace(/ss$/u, "ß"),
      tail.replace(/h$/u, "ng"),
      tail.replace(/d$/u, "tt"),
      tail.replace(/mm$/u, "m"),
      tail.replace(/h$/u, "g"),
    ])) {
      yield head + v + t;
      yield head + v + t + "en";
    }
}

/** Stems whose past form the vowel change above does not reach. */
const others: Readonly<Record<string, string>> = {
  steh: "stand",
  versteh: "verstand",
  sitz: "saß",
  bitt: "bat",
  beginn: "begann",
  verlier: "verlor",
  vergess: "vergaß",
  denk: "dachte",
  bring: "brachte",
  wiss: "wusste",
  nenn: "nannte",
  entscheid: "entschied",
};

export function regularPastSlip(word: string): string | undefined {
  const form = /^(\p{Ll}{2,}?)(e?)te(n?)$/u.exec(word);
  if (!form || /^gelang/u.test(word) || germanVerbForms(word).length) return;
  const [, stem, e, many] = form;
  const other = Object.prototype.hasOwnProperty.call(others, stem!)
    ? others[stem!]
    : undefined;
  if (other) return other + (many ? (/e$/u.test(other) ? "n" : "en") : "");
  // gehte, trinkte, findete
  for (const verb of [`${stem}en`, `${stem}n`]) {
    if (
      isStrong(verb) &&
      germanVerbForms(verb).some((r) => r[0] === verb && r[1] === "infinitive")
    )
      return pastOf(verb, !!many);
  }
  // entschiedete, gingte: the past form with a second ending
  // lasten and begabten are other words.
  if (!/(?:ie[bdßlf]|ng|nk|hm|am|ie[lt]|[ou]g|oh)$/u.test(stem!)) return;
  for (const past of new Set([stem!, stem! + e])) {
    const found = germanVerbForms(past).filter(
      (r) => r[1] === "past" && r[2] === "one",
    );
    if (found.length && !/e$/u.test(past))
      return pastOf(found[0]![0], !!many) ?? (many ? undefined : past);
  }
  return;
}
