// Aus dem geprüften Grammatikzweig 3c53bfd9 übernommen; die bisherigen Schutzregeln bleiben aktiv.
import { germanVerbForms } from "./german-verb-table";

// Partizip oder Infinitiv ebenfalls ans Ende stellen, vor das finite Verb:
// weil er im Garten gespielt hat.
export function verbsLast(rest: string, verb: string): string | undefined {
  const words = rest.trim().split(/\s+/u);
  // "weil habe ich gehört dass …": ein zweiter Nebensatz hat begonnen.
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
    // Ein weiteres Verb am Ende kann auf mehrere Fehler hinweisen.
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
