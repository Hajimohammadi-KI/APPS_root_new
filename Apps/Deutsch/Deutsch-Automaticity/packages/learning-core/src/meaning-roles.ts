import type { Edit, Sentence } from "./meaning-diff";
import { has, lower, type Pair } from "./meaning-clause";
import { isName } from "./meaning-names";
import { contactClause } from "./english-recheck";
import { openCount } from "./german-recheck";
import { attribute, ruler, supported } from "./meaning-tense";
import { classOf, englishVerb, functional, inflected } from "./meaning-words";
import { clauseRange, possibleSubjects } from "./german-subjects";
import { germanVerbForms, type VerbNumber } from "./german-verb-table";
import { openNumber } from "./german-word-roles";

// Who does what to whom: a new verb form or a new case can turn subject and
// object around although the draft was fine.
type Language = "en" | "de";
/** I told him, He told me: both pronouns change sides. */
const sides = {
  en: [/^(?:i|he|she|we|they)$/u, /^(?:me|him|her|us|them)$/u],
  de: [/^(?:ich|du|er|wir)$/u, /^(?:mich|mir|dich|dir|ihn|ihm|uns)$/u],
} as const;
export function pronounSwap(language: Language, edits: readonly Edit[]) {
  const [subject, object] = sides[language];
  const change = (from: RegExp, into: RegExp) =>
    edits.find(
      (e) => from.test(e.from.toLowerCase()) && into.test(e.into.toLowerCase()),
    );
  const down = change(subject, object);
  return down && change(object, subject) ? down : undefined;
}
/** Another group of the clause already fits the verb as it stands. */
export function germanRoles({ a, b, edits, origin }: Pair) {
  const toObject: Edit[] = [],
    toSubject: Edit[] = [];
  for (const edit of edits) {
    if (edit.at < 0 || edit.to < 0) continue;
    const x = edit.from.toLowerCase(),
      y = edit.into.toLowerCase();
    // Der Hund beißt den Mann, Den Hund beißt der Mann
    const subjectCase = /^(?:der|ein|kein|mein|dein|sein|ihr|unser|dieser)$/u,
      objectCase = /^(?:den|einen|(?:k|m|d|s)einen|ihren|unseren|diesen)$/u;
    if (subjectCase.test(x) && objectCase.test(y)) toObject.push(edit);
    if (objectCase.test(x) && subjectCase.test(y)) toSubject.push(edit);
    // mit den Vereinen: a noun
    if (/^\p{Lu}/u.test(edit.from) && !a.starts.has(edit.at)) continue;
    const P = germanVerbForms(x).filter((r) => r[2]),
      Q = germanVerbForms(y).filter((r) => r[2]);
    if (!P.length || !Q.length) continue;
    const verbs = P.filter((p) => Q.some((q) => q[0] === p[0]));
    if (!verbs.length) continue;
    const from = new Set(verbs.map((r) => r[2] as VerbNumber)),
      into = new Set(Q.map((r) => r[2] as VerbNumber));
    if ([...from].some((n) => into.has(n))) continue;
    const [start, end] = clauseRange(b.words, b.stops, edit.to);
    const around = b.words
      .slice(start, end + 1)
      .filter((_, i) => i + start !== edit.to);
    if (
      germanVerbForms(y).some((r) => r[1] === "infinitive") &&
      around.some((w) => ruler.test(w))
    )
      continue;
    // wurden … verkauft; heißen Tee
    if (
      (germanVerbForms(y).some((r) => r[1] === "participle") &&
        around.some((w) =>
          germanVerbForms(w).some((r) =>
            ["haben", "sein", "werden"].includes(r[0]),
          ),
        )) ||
      (/^heiß/u.test(x) && /^\p{Lu}/u.test(a.words[edit.at + 1] ?? "")) ||
      attribute(a, edit.at) ||
      // es gibt viele Restaurants
      (verbs[0]![0] === "geben" && around.some((w) => /^es$/iu.test(w)))
    )
      continue;
    // The suggestion holds the commas that the draft may lack.
    const now = possibleSubjects(b.words, b.stops, b.starts, edit.to);
    const toDraft = (set: ReadonlySet<number>, own: ReadonlySet<number>) =>
      new Set([
        ...own,
        ...[...set].flatMap((j) => {
          const i = origin.get(j);
          return i === undefined ? [] : [i];
        }),
      ]);
    const before = possibleSubjects(
      a.words,
      toDraft(b.stops, a.stops),
      toDraft(b.starts, a.starts),
      edit.at,
    );
    // ich, wir, man: this word is the subject and decides, unless the verb
    // already fits the group before it: Die Frau begrüßt wir.
    const decides = now.find(
      (r) => r.sure && [...r.numbers].some((n) => into.has(n)),
    );
    // Kommst bitte mit! There is no subject to agree with.
    if (!before.length && !now.length) return edit;
    // A thing does not read, buy or check anything.
    const needsPerson =
      /^(?:haben|essen|trinken|lesen|kaufen|verkaufen|brauchen|lernen|machen|schreiben|spielen|hören|kochen|suchen|finden|mögen|nehmen|prüfen|besuchen|fragen|sagen|öffnen|putzen|packen|bestellen|bezahlen|trinken|holen|feiern|planen|wissen|denken|glauben)$/u.test(
        verbs[0]![0],
      ) &&
      !around.some((w) =>
        germanVerbForms(w).some(
          (r) => r[1] === "participle" || r[1] === "infinitive",
        ),
      );
    const fits = before.filter(
      (r) =>
        [...r.numbers].some((n) => from.has(n)) && !(needsPerson && !r.animate),
    );
    if (decides) {
      if (decides.at > edit.to && fits.some((r) => r.at < edit.at && !r.sure))
        return edit;
      continue;
    }
    if (
      fits.length ||
      openNumber(a.words.slice(0, edit.at).join(" ")) ||
      openCount(a, b, edit, into.has("many"))
    )
      return edit;
  }
  return toObject.length && toSubject.length ? toObject[0] : undefined;
}
/** The boys Tom knows; Doing all you can helps: the verb has its subject. */
export function englishRoles({ a }: Pair, edits: readonly Edit[]) {
  return edits.find(({ at, to, from, into }) => {
    if (at < 1 || !from || !into || supported(edits, to)) return false;
    if (!inflected("en", from, into)) return false;
    const p = englishVerb(from.toLowerCase()),
      q = englishVerb(into.toLowerCase());
    const one = p?.has("present") && !p.has("base") && q?.has("base"),
      many = p?.has("base") && q?.has("present") && !q.has("base");
    if (!one && !many) return false;
    const previous = lower(a, at - 1),
      earlier = lower(a, at - 2);
    if (a.stops.has(at) || /^(?:of|and|with|or)$/u.test(earlier)) return false;
    if (one)
      return (
        (/^(?:he|she|it|this|everyone|everybody|someone|somebody|nobody)$/u.test(
          previous,
        ) &&
          !/^(?:do|does|did|can|could|will|would|should|must|may|might|let|make|makes|made|help|helped|see|hear)$/u.test(
            earlier,
          )) ||
        (isName("en", a, at - 1) &&
          !/^(?:does|did|do|can|will|let)$/u.test(earlier)) ||
        // Doing all you can helps, Everything she could mattered
        (/^(?:can|could|will|would|should|must|may|might)$/u.test(previous) &&
          contactClause(a, at - 2))
      );
    return /^(?:i|you|we|they)$/u.test(previous) &&
      !/^(?:does|did|do)$/u.test(earlier)
      ? true
      : // Everybody have fun! Everyone do your best.
        at === 1 &&
          /^every(?:one|body)$/u.test(previous) &&
          (/!\s*$/u.test(a.text) ||
            has(a, /^your$/iu, at) ||
            /^\p{L}+ have (?:fun|a (?:seat|nice|good|great|safe|look))/iu.test(
              a.text,
            ));
  });
}
/** Two names or two nouns that trade places change who does what. */
export function tradedPlaces({ language, a, b }: Pair) {
  const nouns = (s: Sentence) =>
    s.words
      .map((w, i) => {
        const l = w.toLowerCase();
        if (functional(language, l) || classOf(language, l).length) return "";
        if (isName(language, s, i)) return l;
        if (language === "de") return i && /^\p{Lu}\p{Ll}/u.test(w) ? l : "";
        return /^(?:an?|the|my|your|his|her|our|their|this|that)$/u.test(
          lower(s, i - 1),
        )
          ? l
          : "";
      })
      .filter(Boolean);
  const before = nouns(a),
    after = nouns(b);
  return before.length > 1 &&
    [...before].sort().join() === [...after].sort().join() &&
    before.join() !== after.join()
    ? ([before.join(" "), after.join(" ")] as const)
    : undefined;
}
