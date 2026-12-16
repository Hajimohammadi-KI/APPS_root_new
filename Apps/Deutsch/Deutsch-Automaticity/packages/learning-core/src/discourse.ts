const advancedCues = {
  en: {
    connectors: [
      "however",
      "nevertheless",
      "furthermore",
      "whereas",
      "consequently",
    ],
    hedges: [
      "arguably",
      "possibly",
      "to some extent",
      "it appears that",
      "tends to",
    ],
    contrast:
      "If the second idea contrasts with the first, try “The trial was short. Nevertheless, the change lasted.”",
    cautious:
      "If the evidence is limited, try “The results support this view to some extent.”",
    reflect:
      "Read the two ideas again. Does the link express your meaning? Does the strength of the claim match the evidence?",
  },
  de: {
    connectors: [
      "allerdings",
      "dennoch",
      "darüber hinaus",
      "wohingegen",
      "folglich",
    ],
    hedges: [
      "möglicherweise",
      "es scheint",
      "tendenziell",
      "bis zu einem gewissen Grad",
    ],
    contrast:
      "Für einen Gegensatz kannst du zum Beispiel sagen „Der Versuch war kurz. Dennoch hielt die Wirkung an.“",
    cautious:
      "Bei unsicherer Datenlage kannst du sagen „Die Änderung hat möglicherweise geholfen.“",
    reflect:
      "Lies die beiden Gedanken noch einmal. Passt die Verbindung zur Aussage? Wie sicher ist deine Schlussfolgerung?",
  },
};
interface DiscourseSpan {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}
export function discourseFeedback(
  text: string,
  language: "en" | "de",
  level: string,
) {
  const collect = (pattern: RegExp): DiscourseSpan[] =>
    Array.from(text.slice(0, 20000).matchAll(pattern), (m) => ({
      text: m[0],
      start: m.index,
      end: m.index + m[0].length,
    }));
  // Match whole cues in the original text so spans still select the learner's words.
  const find = (list: readonly string[]) =>
    collect(
      new RegExp(
        "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
          list.join("|").replaceAll(" ", "\\s+") +
          ")(?![\\p{L}\\p{M}\\p{N}_])",
        "giu",
      ),
    );
  const claimCues = find(
    language === "en"
      ? ["I think", "in my view", "should", "I believe"]
      : ["ich denke", "meiner Meinung nach", "sollte", "sollten", "ich glaube"],
  );
  const reasonCues = find(
    language === "en"
      ? ["because", "for this reason"]
      : ["weil", "denn", "aus diesem Grund"],
  );
  const cues = advancedCues[language];
  function advancedFeedback() {
    const connectors = find(cues.connectors);
    const hedges = find(cues.hedges);
    const examples = [];
    if (!connectors.length) examples.push(cues.contrast);
    if (!hedges.length) examples.push(cues.cautious);
    return {
      connectors,
      hedges,
      suggestion: examples.length ? examples.join(" ") : cues.reflect,
    };
  }
  const advanced =
    ["C1", "C2"].includes(level) && /\p{L}/u.test(text.slice(0, 20000))
      ? advancedFeedback()
      : null;
  return {
    claimCues,
    reasonCues,
    score: null,
    level,
    advanced,
    description:
      language === "en"
        ? `Structure observations: ${claimCues.length} opinion/claim cues and ${reasonCues.length} reason cues. These counts do not assess logic, truth or argument quality.`
        : `Strukturbeobachtungen: ${claimCues.length} Meinungs-/Behauptungssignale und ${reasonCues.length} Begründungssignale. Diese Zahlen bewerten weder Logik noch Wahrheit oder Argumentationsqualität.`,
  } as const;
}
