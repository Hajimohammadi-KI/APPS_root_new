import { differences } from "./meaning-diff";
import type { Edit, Sentence } from "./meaning-diff";
import { englishVerb, preposition } from "./meaning-words";
import { germanVerbForms } from "./german-verb-table";

// Clauses, helper verbs and the time that a sentence speaks about.
type Language = "en" | "de";
export interface Pair {
  readonly language: Language;
  readonly a: Sentence;
  readonly b: Sentence;
  readonly edits: readonly Edit[];
  readonly origin: ReturnType<typeof differences>["origin"];
}
export const lower = (s: Sentence, i: number) =>
  s.words[i]?.toLowerCase() ?? "";
export const has = (
  s: Sentence,
  test: { test(w: string): boolean },
  from = 0,
  to = s.words.length,
) => s.words.slice(Math.max(0, from), to).some((w) => test.test(w));

const opener = {
  en: /^(?:that|which|who|whom|whose|what|where|when|why|how|if|whether|because|although|though|unless|before|after|until|while|since|than|without|and|but|or|so)$/u,
  de: /^(?:dass|ob|weil|wenn|falls|als|obwohl|bevor|nachdem|bis|während|damit|sodass|und|aber|oder|denn|sondern)$/u,
} as const;
/** First and last word of the clause around this word. */
export function ownClause(language: Language, s: Sentence, at: number) {
  let start = at,
    end = at;
  const edge = (i: number) =>
    s.stops.has(i) || opener[language].test(lower(s, i));
  while (start > 0 && !edge(start)) start--;
  while (end < s.words.length - 1 && !edge(end + 1)) end++;
  return [start, end] as const;
}
// A clause after these words has its own time: I know that …, the path which …
const ownTime = {
  en: /^(?:that|which|who|whom|whose|what|where|why|how|whether|than|since|provided|given)$/u,
  de: /^(?:dass|ob|wie|was|wer|wen|wem|wo|wohin|woher|warum|weshalb|wieso|woran|worauf|wofür|womit|seit)$/u,
} as const;
/** Opens at this word a clause with its own time? */
function apart(language: Language, s: Sentence, i: number) {
  const w = lower(s, i);
  if (ownTime[language].test(w)) return true;
  if (language === "en") return false;
  // der Mann, der …; das Haus, in dem …; but: …, die Kinder schliefen
  const relative = /^(?:de[rmns]|die|das|dessen|deren|denen|welche[mnrs]?)$/u;
  const next = s.words[i + 1] ?? "";
  if (s.stops.has(i) && !s.starts.has(i))
    return (
      (relative.test(w) && !/^\p{Lu}/u.test(next)) ||
      (!!preposition("de", w) &&
        relative.test(next.toLowerCase()) &&
        !/^\p{Lu}/u.test(s.words[i + 2] ?? ""))
    );
  return false;
}
/** The words that stand in the same time as this verb, without the verb. */
export function timeFrame(language: Language, s: Sentence, at: number) {
  const [start, end] = ownClause(language, s, at);
  const out: number[] = [];
  const free = apart(language, s, start);
  let blocked = false;
  for (let i = 0; i < s.words.length; i++) {
    if (i >= start && i <= end) {
      if (i !== at) out.push(i);
      blocked = false;
      continue;
    }
    if (free) continue;
    if (s.starts.has(i)) blocked = false;
    // A comma may end the inner clause, a new subject begins the main one.
    if (apart(language, s, i)) blocked = true;
    else if (s.stops.has(i) && opener[language].test(lower(s, i)))
      blocked = false;
    if (!blocked) out.push(i);
  }
  return out;
}
/** Another verb of the same time stands in the past. */
export function pastNearby(
  language: Language,
  s: Sentence,
  at: number,
  within: readonly [number, number] = [0, s.words.length],
) {
  const frame = timeFrame(language, s, at).filter(
    (i) => i >= within[0] && i < within[1],
  );
  return frame.some((i) => {
    const w = s.words[i]!;
    if (language === "de") {
      if (/^\p{Lu}/u.test(w) && !s.starts.has(i)) return false;
      const f = new Set(germanVerbForms(w).map((r) => r[1]));
      return f.has("past") && !f.has("present") && !f.has("participle");
    }
    const forms = englishVerb(w.toLowerCase());
    if (!forms?.has("past") || forms.has("base")) return false;
    // a bit noisy
    const previous = lower(s, i - 1);
    const group =
      /^(?:an?|the|my|your|his|her|its|our|their|this|that|some|very|more|most|well|newly|so|too|as)$/u;
    const [from, to] = ownClause("en", s, i);
    // as though they were interchangeable
    if (
      /^(?:if|though|unless)$/u.test(lower(s, from)) &&
      /^w(?:as|ere)$/iu.test(w)
    )
      return false;
    if (!forms.has("participle")) return !/^an?$/u.test(previous);
    // said: he said, it is said, the said man, a bridge built in …
    if (
      helper(s, i) ||
      group.test(previous) ||
      /^(?:so|too)$/u.test(lower(s, i - 2))
    )
      return false;
    // once denounced as an eyesore: nobody is named who did it.
    if (
      !/^(?:and|but|or)$/u.test(lower(s, from)) &&
      s.words
        .slice(from, i)
        .every((x) =>
          /^(?:once|when|while|if|though|although|as|not|never|\p{L}+ly)$/iu.test(
            x,
          ),
        )
    )
      return false;
    return !s.words
      .slice(from, to + 1)
      .some(
        (x, j) =>
          j + from !== i &&
          /^(?:is|are|am|was|were|has|have|had|do|does|did|can|could|will|would|may|might|must|should|'s)$/iu.test(
            x,
          ),
      );
  });
}
export const bareVerb =
  /^(?:to|do|does|did|can|could|may|might|must|shall|should|will|would|let)$/u;
/** The helper verb that rules this verb: has often seen, Did you see. */
export function helper(s: Sentence, i: number) {
  const helping =
    /^(?:do|does|did|to|can|could|may|might|must|shall|should|will|would|let|make|makes|made|help|helps|helped|have|has|had|having|be|is|am|are|was|were|been|being|get|gets|got|'s)$/u;
  let j = i - 1;
  while (
    j >= 0 &&
    !s.stops.has(j + 1) &&
    /^(?:not|never|ever|also|just|only|already|still|always|often|usually|sometimes|soon|even|all|both|really|quite|well|\p{L}{2,}ly)$/u.test(
      lower(s, j),
    )
  )
    j--;
  if (j < 0 || s.stops.has(j + 1)) return "";
  // Let's go: let us go
  if (lower(s, j) === "'s" && lower(s, j - 1) === "let") return "let";
  if (helping.test(lower(s, j))) return lower(s, j);
  // Did your brother see, let him go, make them wait
  for (let back = 1; back <= 3 && j - back >= 0; back++) {
    if (s.stops.has(j - back + 1)) break;
    const w = lower(s, j - back);
    if (
      /^(?:do|does|did|let|make|makes|made|help|helps|helped)$/u.test(w) ||
      (helping.test(w) &&
        w !== "to" &&
        (j - back === 0 ||
          s.stops.has(j - back) ||
          /^(?:what|where|when|why|who|how|which)$/u.test(
            lower(s, j - back - 1),
          )))
    )
      return w;
    if (englishVerb(w) || preposition("en", w)) break;
  }
  return "";
}
