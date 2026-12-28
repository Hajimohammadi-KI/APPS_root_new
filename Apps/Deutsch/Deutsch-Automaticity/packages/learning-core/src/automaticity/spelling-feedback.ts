type Language = "en" | "de";

// Context and spelling must both match. Avoid blanket edit-distance corrections
// of valid words, proper names, quoted examples and arbitrary user text.
const patterns = {
  de: [
    [
      /\b(?:[Jj]eden|[Gg]uten|[Aa]m|[Hh]eute|[Mm]orgen|[Gg]estern) (Mogen|Morgn|Morgne|Morgenn|Mrogen)(?![\p{L}\p{M}'-])/gu,
      "Morgen",
    ],
    [
      /\b(?:[Dd]as|[Ee]in|[Zz]um|[Mm]ein) (Frühstük|Früstück|Frühstuck)(?![\p{L}\p{M}'-])/gu,
      "Frühstück",
    ],
    [
      /\b(?:[Mm]eine|[Dd]ie|[Dd]eine|[Ss]eine|[Ii]hre) (Hausaufgben|Hausaufgabn|Hauaufgaben)(?![\p{L}\p{M}'-])/gu,
      "Hausaufgaben",
    ],
    [
      /\b(?:[Dd]ie|[Dd]er|[Mm]eine|[Ee]ine) (Schuhle|Shule|Schuel)(?![\p{L}\p{M}'-])/gu,
      "Schule",
    ],
    [
      /\b(?:[Dd]ie|[Dd]er|[Ee]ine|[Zz]ur) (Bibilothek|Bibliotek|Bbliothek)(?![\p{L}\p{M}'-])/gu,
      "Bibliothek",
    ],
  ],
  en: [
    [
      /\b(?:[Ee]very|[Tt]his|[Gg]ood|[Tt]he|[Tt]omorrow|[Yy]esterday|[Ee]ach) (moring|mornig|monring|mornign|morinng|morningg)(?![\p{L}\p{M}'-])/gu,
      "morning",
    ],
    [
      /\b(?:[Tt]he|[Aa]|[Oo]ur|[Mm]y) (libary|libray|librery)(?![\p{L}\p{M}'-])/gu,
      "library",
    ],
    [
      /\b(?:[Tt]he|[Aa]|[Oo]ur|[Mm]y) (shcool|schol|scool)(?![\p{L}\p{M}'-])/gu,
      "school",
    ],
    [
      /\b(?:[Tt]he|[Aa]|[Oo]ur|[Mm]y) (studnet|stduent|studetn)(?![\p{L}\p{M}'-])/gu,
      "student",
    ],
    [
      /\b(?:[Tt]he|[Aa]|[Oo]ur|[Mm]y) (techer|teahcer|teachar)(?![\p{L}\p{M}'-])/gu,
      "teacher",
    ],
    [
      /\b(?:[Ff]or|[Hh]ave|[Hh]ad|[Ee]at|[Ee]ats|[Mm]y) (breakfest|brekfast|beakfast)(?![\p{L}\p{M}'-])/gu,
      "breakfast",
    ],
  ],
} as const;
export function* contextualSpellings(response: string, language: Language) {
  if (response.length > 2000 || /["«»„“”‘’\x27<>_@]/u.test(response)) return;
  for (const [pattern, corrected] of patterns[language]) {
    for (const match of response.matchAll(pattern)) {
      const original = match[1]!;
      const end = match.index + match[0].length;
      const start = end - original.length;
      const phrase = match[0].slice(0, -original.length) + corrected;
      yield { original, corrected, phrase, start, end };
    }
  }
}

// A closed exercise must still have a single isolated spelling error.
export function spellingHint(response: string, language: Language) {
  const matches = contextualSpellings(response, language);
  const first = matches.next();
  if (first.done || !matches.next().done) return null;
  const { start, end, corrected } = first.value;
  return {
    ...first.value,
    correction: response.slice(0, start) + corrected + response.slice(end),
  };
}

export function spellingExplanation(
  original: string,
  corrected: string,
  support: Language | "fa",
) {
  if (/ß/u.test(original) && original.replace("ß", "ss") === corrected)
    return {
      fa: `امروز بعد از واکهٔ کوتاه ss نوشته می‌شود: «${corrected}». بعد از واکهٔ بلند ß می‌ماند، مانند Straße.`,
      en: `After a short vowel, today's German spelling has ss: “${corrected}”. After a long vowel ß stays, as in Straße.`,
      de: `Nach einem kurzen Vokal steht heute ss: „${corrected}“. Nach einem langen Vokal bleibt ß, zum Beispiel in Straße.`,
    }[support];
  let k = 0;
  while (k < original.length && original[k] === corrected[k]) k++;
  const letter = corrected[k],
    old = original[k];
  if (
    old &&
    letter &&
    original[k + 1] === letter &&
    corrected[k + 1] === old &&
    original.slice(k + 2) === corrected.slice(k + 2)
  )
    return {
      fa: `برای نوشتن «${corrected}»، جای «${old}» و «${letter}» را جابه‌جا کن.`,
      en: `Swap “${old}” and “${letter}” to spell “${corrected}”.`,
      de: `Vertausche „${old}“ und „${letter}“, um „${corrected}“ zu schreiben.`,
    }[support];
  if (old && original.slice(k + 1) === corrected.slice(k))
    return {
      fa: `در «${original}» یک «${old}» اضافی است. املای پیشنهادی «${corrected}» است.`,
      en: `Remove the extra “${old}” in “${original}” to spell “${corrected}”.`,
      de: `Streiche das zusätzliche „${old}“ in „${original}“. So erhältst du „${corrected}“.`,
    }[support];
  if (old && letter && original.slice(k + 1) === corrected.slice(k + 1))
    return {
      fa: `در «${corrected}» به‌جای «${old}» از «${letter}» استفاده کن.`,
      en: `Use “${letter}” in place of “${old}” to spell “${corrected}”.`,
      de: `Schreibe „${letter}“ statt „${old}“ wie in „${corrected}“.`,
    }[support];
  if (letter && k > 0 && corrected.slice(k + 1) === original.slice(k)) {
    const after = original[k - 1];
    if (support === "fa")
      return `در واژهٔ «${corrected}» پس از «${after}» حرف «${letter}» می‌آید.`;
    if (support === "en")
      return `In “${corrected}”, add “${letter}” after “${after}”.`;
    return `In „${corrected}“ steht nach „${after}“ ein „${letter}“.`;
  }
  return support === "fa"
    ? `در این عبارت، ترتیب حروف را با «${corrected}» مقایسه کن.`
    : support === "en"
      ? `Check the spelling of “${corrected}” in this phrase.`
      : `Prüfe die Schreibweise von „${corrected}“ in dieser Wendung.`;
}
