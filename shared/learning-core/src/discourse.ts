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
    reflect: "Does the link fit the meaning and the strength of the evidence?",
    result: [
      "Does the first idea really lead to the second?",
      "What other explanation could account for the apparent result?",
    ],
    addition: [
      "Does the new detail add a different point?",
      "Would a parallel structure make the additional point clearer?",
    ],
    opposition: [
      "Which two ideas are in contrast?",
      "Is this a contrast between facts or an exception to an expectation?",
    ],
    repeat:
      "Is the repeated link deliberate? Try reading the second sentence without it.",
    reason: "Does the reason support the whole claim or only one case?",
    scope: "What evidence would justify this strong wording?",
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
      "Passen die Verknüpfung und die Sicherheit deiner Aussage zur Beweislage?",
    result: [
      "Folgt der zweite Gedanke wirklich aus dem ersten?",
      "Welche andere Erklärung käme für die vermeintliche Folge infrage?",
    ],
    addition: [
      "Ergänzt der neue Gedanke einen anderen Aspekt?",
      "Würde ein paralleler Satzbau die Ergänzung deutlicher machen?",
    ],
    opposition: [
      "Welche zwei Gedanken stehen im Gegensatz?",
      "Ist es ein Gegensatz zwischen Fakten oder ein Bruch mit einer Erwartung?",
    ],
    repeat:
      "Ist die Wiederholung beabsichtigt? Lies den zweiten Satz einmal ohne die Verknüpfung.",
    reason:
      "Stützt die Begründung die ganze Aussage oder nur einen Einzelfall?",
    scope: "Welche Belege rechtfertigen diese starke Formulierung?",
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
  ).filter(
    (cue) =>
      cue.text.toLowerCase() !== "denn" ||
      /[,;:]\s*$/u.test(text.slice(0, cue.start)),
  );
  const cues = advancedCues[language];
  function advancedFeedback() {
    const connectors = find(cues.connectors).filter(
      (cue) =>
        cue.text.toLowerCase() !== "however" ||
        /^\s*(?:[,;.!?]|$)/u.test(text.slice(cue.end)),
    );
    const hedges = find(cues.hedges);
    const links = connectors.map((cue) =>
      cue.text.toLowerCase().replace(/\s+/gu, " "),
    );
    const last = links.at(-1);
    const absolute = find(
      language === "en" ? ["always", "never"] : ["immer", "nie"],
    )[0];
    const parts: string[] = [];
    const depth = level === "C2" ? 1 : 0;
    if (new Set(links).size < links.length) parts.push(cues.repeat);
    else if (last) {
      const relation = ["consequently", "folglich"].includes(last)
        ? "result"
        : ["furthermore", "darüber hinaus"].includes(last)
          ? "addition"
          : "opposition";
      parts.push(cues[relation][depth]!);
    } else if (reasonCues.length) parts.push(cues.reason);
    else if (claimCues.length)
      parts.push(
        language === "en"
          ? "What specific example would support your claim?"
          : "Welches konkrete Beispiel würde deine Aussage stützen?",
      );
    else if (!absolute) parts.push(cues.contrast);
    if (absolute)
      parts.push(
        (language === "en" ? "“" : "„") +
          absolute.text +
          (language === "en" ? "”" : "“") +
          " — " +
          cues.scope,
      );
    else if (!hedges.length) parts.push(cues.cautious);
    return { connectors, hedges, suggestion: parts.join(" ") || cues.reflect };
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
