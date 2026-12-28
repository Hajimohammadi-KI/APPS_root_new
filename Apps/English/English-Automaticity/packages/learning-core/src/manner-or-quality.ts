// "eine schlecht bezahlte Arbeit" says how the work is paid and "eine
// schlechte bezahlte Arbeit" what the work is like. In front of these
// participles the first is meant far more often, but both are German.
const quality =
  /^(gut|schlecht|neu|frisch|schwer|leicht|richtig|falsch|schnell|sicher|hoh)e[nmrs]?$/u;
const participle =
  "(?:ausgebildet|bezahlt|vorbereitet|organisiert|erzogen|informiert|gekleidet|ausgestattet|qualifiziert|verletzt|entwickelt|gebaut|eröffnet|gegründet|gekocht|gebacken|geschrieben|erhalten|bekannt|integriert|betreut|versorgt|geplant|finanziert|motiviert|besucht|gelaunt)e[nmrs]?";
const participleNext = new RegExp(
  "^\\s+" + participle + "\\s+(?:\\p{Ll}+e[nmrs]?\\s+)?\\p{Lu}",
  "u",
);
const adverb = (stem: string) => (stem === "hoh" ? "hoch" : stem);

/** schlecht for schlechten, if the word can say how something was done. */
export function mannerOf(word: string, following: string): string | undefined {
  const stem = quality.exec(word.toLowerCase())?.[1];
  return stem && participleNext.test(following) ? adverb(stem) : undefined;
}
export function mannerExample(text: string): string | undefined {
  for (const m of text.matchAll(/(?<![\p{L}-])(\p{Ll}+)(?=\s)/gu)) {
    const rest = text.slice(m.index + m[0].length);
    const manner = mannerOf(m[1]!, rest);
    if (!manner) continue;
    const [group] = /^(?:\s+\p{Ll}+){1,2}\s+\p{Lu}[\p{L}-]*/u.exec(rest)!;
    return `${manner}${group} · ${m[1]},${group}`;
  }
}
