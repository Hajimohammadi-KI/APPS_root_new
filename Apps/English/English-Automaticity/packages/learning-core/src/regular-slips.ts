import type { Lexicon, WritingLanguage } from "./local-writing-model";

// Slips that follow a pattern of the language: billich, fersuchen, Meinug,
// naturlich, becaus, stoped. The pattern leads to exactly one common word, so
// it needs no search among all neighbours. The draft itself is no known word.
const umlaut: Readonly<Record<string, string>> = { a: "ä", o: "ö", u: "ü" };
// kuche: Küche or Kuchen. Only the writer knows.
const open = /^(?:kuche|schuler|fuhr|mochte|konnte|wurde|hatte)$/u;

function german(w: string): string[] {
  const found: string[] = [];
  const change = (pattern: RegExp, to: string) => {
    if (pattern.test(w)) found.push(w.replace(pattern, to));
  };
  change(/ich(e[nmrs]?|er)?$/u, "ig$1");
  // neugierieg, lebendiege
  change(/ieg(e[nmrs]?|er)?$/u, "ig$1");
  // schencken, dancken: there is no ck behind l, m, n and r.
  change(/([lmnr])ck/u, "$1k");
  change(/^fer(?=\p{L}{3})/u, "ver");
  change(/^v(?=[aeiouräöü]\p{L}{2})/u, "f");
  change(/^f(?=[eio]\p{L}{2})/u, "v");
  change(/(?<!n)ug(en|s)?$/u, "ung$1");
  change(/([hk])eid(en)?$/u, "$1eit$2");
  change(/^((?:ge|be|ver|er|ent)\p{L}{2,})d$/u, "$1t");
  // Stems in -t, -d and a consonant with n or m keep an e before the ending:
  // arbeitte, redte, öffnte, geheiratt.
  change(/^(\p{L}*\p{L}(?:[td]|[^aeiouäöü][mn]))(te(?:st|n|t)?)$/u, "$1e$2");
  change(/^(\p{L}*ge\p{L}+(?:[td]|[^aeiouäöü][mn]))t$/u, "$1et");
  return found;
}
function english(w: string): string[] {
  const found: string[] = [];
  const change = (pattern: RegExp, to: string) => {
    if (pattern.test(w)) found.push(w.replace(pattern, to));
  };
  change(/([^aeiou])yed$/u, "$1ied");
  // actores, factores: the plural of -or is -ors.
  change(/([ct])ores$/u, "$1ors");
  change(/([^eoy])eing$/u, "$1ing");
  change(/([^aeiou][aeiou])([bdgklmnprt])(ed|ing|er|est)$/u, "$1$2$2$3");
  return found;
}
/** fater: fatter fits the pattern, but father is far more common. */
const rivalled = (lex: Lexicon, w: string, y: string) => {
  const frequency = lex.frequency(lex.id(y));
  for (let i = 1; i <= w.length; i++)
    for (const letter of "abcdefghijklmnopqrstuvwxyz") {
      const rival = w.slice(0, i) + letter + w.slice(i);
      if (
        rival !== y &&
        lex.words[lex.id(rival)] === rival &&
        lex.frequency(lex.id(rival)) > frequency + 1
      )
        return true;
    }
  return false;
};
/** One missing mute e: becaus, befor, imagin. */
function mute(lex: Lexicon, w: string) {
  if (!/[^aeiouy]$/u.test(w)) return;
  const y = w + "e";
  const frequency = lex.frequency(lex.id(y));
  if (lex.words[lex.id(y)] !== y || frequency < 8) return;
  // hous can also be hours: compare with every word that has one letter more
  // or another last letter.
  for (let i = 1; i <= w.length; i++)
    for (const letter of "abcdefghijklmnopqrstuvwxyz") {
      const longer = w.slice(0, i) + letter + w.slice(i);
      const other =
        i < w.length ? w.slice(0, i) + letter + w.slice(i + 1) : longer;
      for (const rival of [longer, other])
        if (
          rival !== y &&
          rival !== w &&
          lex.words[lex.id(rival)] === rival &&
          lex.frequency(lex.id(rival)) > frequency - 3
        )
          return;
    }
  return y;
}
function dots(lex: Lexicon, w: string) {
  const found: [string, number][] = [];
  for (let i = 0; i < w.length; i++) {
    const dotted = umlaut[w[i]!];
    // au becomes äu, and ue is another way to write ü.
    if (
      !dotted ||
      /[aeiou]/u.test(w[i - 1] ?? "") ||
      /[ei]/u.test(w[i + 1] ?? "")
    )
      continue;
    const y = w.slice(0, i) + dotted + w.slice(i + 1);
    const id = lex.id(y);
    if (id >= 0) found.push([y, lex.frequency(id)]);
  }
  const [first, second] = found.sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < 6 || (second && second[1] > first[1] - 4)) return;
  return first[0];
}

export function regularSlip(
  lex: Lexicon,
  lang: WritingLanguage,
  token: string,
  left: string,
  right: string,
): string | undefined {
  const w = token.toLowerCase();
  const capital = w !== token;
  const starts = !left || /^[.!?]$/u.test(left);
  if (w.length < 4 || open.test(w) || !/^\p{Lu}?\p{Ll}+$/u.test(token)) return;
  // A capital inside an English sentence marks a name.
  if (lang === "en" && capital && !starts) return;
  const known = (y: string, least: number) => {
    const id = lex.id(y);
    return id >= 0 && lex.frequency(id) >= least;
  };
  const all = (lang === "de" ? german(w) : english(w)).filter((y) =>
    known(y, 5),
  );
  if (new Set(all).size > 1) return;
  const y = all[0] ?? (lang === "de" ? dots(lex, w) : mute(lex, w));
  if (!y || y === w || (lang === "en" && all[0] && rivalled(lex, w, y))) return;
  const listed = lex.words[lex.id(y)] ?? y;
  const noun = /^\p{Lu}/u.test(listed);
  if (lang === "de") {
    // A capital inside the sentence stands for a noun, or for a surname.
    if (capital && !starts && !noun)
      // "ich Schencke dir": behind its pronoun it can only be the verb.
      return /^(?:ich|du|er|wir)$/iu.test(left) ? y : undefined;
    if (noun) return capital || nounSlot.test(left) ? listed : undefined;
  } else if (noun) return;
  // Becaus we: a name would hardly be followed by a second subject.
  if (capital && lang === "en" && !subject.test(right)) return;
  return capital ? y[0]!.toUpperCase() + y.slice(1) : y;
}
const subject =
  /^(?:i|we|you|he|she|it|they|the|my|your|his|her|our|their|this|that|there|a|an|of|going|to)$/iu;
const nounSlot =
  /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|kein|keine|keinen|mein|meine|meinen|meinem|meiner|dein|deine|deinen|sein|seine|seinen|seiner|ihr|ihre|ihren|unser|unsere|unseren|diese|dieser|dieses|diesen|zur|zum|im|am|beim|vom|ins|viele|zwei|drei)$/iu;
