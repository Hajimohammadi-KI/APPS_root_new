import { germanVerbForms } from "./german-verb-table";

// "weil er hat gespielt im Garten": the participle or infinitive goes to the
// end as well, right in front of the finite verb: im Garten gespielt hat.
export function verbsLast(rest: string, verb: string): string | undefined {
  const words = rest.trim().split(/\s+/u);
  // "weil habe ich gehört dass …": a second clause has begun.
  if (words.some((w) => /^(?:dass|ob|weil|wenn|obwohl|damit)$/u.test(w)))
    return;
  const kind = /^(?:hab|hat|hast|bin|bist|ist|sind|seid|war)/u.test(verb)
    ? "participle"
    : /^(?:kann|könn|konn|muss|müss|will|woll|soll|darf|dürf|durf|möch)/u.test(
          verb,
        )
      ? "infinitive"
      : undefined;
  const fits = (w: string) =>
    /^\p{Ll}{4,}$/u.test(w) && germanVerbForms(w).some((r) => r[1] === kind);
  if (kind && words.length > 1 && fits(words[0]!)) {
    // Another verb at the end: the clause holds more than one mistake.
    if (/^\p{Ll}+(?:en|t)$/u.test(words.at(-1)!) && fits(words.at(-1)!))
      return kind === "infinitive" ? [...words, verb].join(" ") : undefined;
    if (
      words.some(
        (w, i) =>
          i > 0 &&
          /^\p{Ll}+$/u.test(w) &&
          germanVerbForms(w).some((r) => r[1] === "infinitive") &&
          w.length > 4,
      )
    )
      return;
    words.push(words.shift()!);
  }
  return [...words, verb].join(" ");
}
