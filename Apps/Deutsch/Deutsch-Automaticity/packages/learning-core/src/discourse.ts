type Language = "en" | "de";
const links = {
  en: {
    result: [
      "as a result",
      "for this reason",
      "consequently",
      "therefore",
      "thus",
      "hence",
      "accordingly",
      "as a consequence",
    ],
    addition: [
      "in addition",
      "additionally",
      "furthermore",
      "moreover",
      "what is more",
      "on top of that",
    ],
    concession: [
      "even though",
      "although",
      "nevertheless",
      "nonetheless",
      "even so",
      "in spite of this",
      "despite this",
    ],
    opposition: [
      "however",
      "whereas",
      "in contrast",
      "by contrast",
      "on the other hand",
      "conversely",
      "on the contrary",
    ],
    example: ["for example", "for instance", "to illustrate", "as an example"],
    condition: ["provided that", "on condition that", "unless", "even if"],
  },
  de: {
    result: [
      "aus diesem Grund",
      "folglich",
      "demzufolge",
      "deshalb",
      "daher",
      "deswegen",
      "somit",
      "infolgedessen",
      "dementsprechend",
      "aus diesem Grunde",
      "als Folge davon",
    ],
    addition: [
      "darüber hinaus",
      "außerdem",
      "zusätzlich",
      "ferner",
      "des Weiteren",
      "zudem",
      "überdies",
      "hinzu kommt",
    ],
    concession: [
      "obwohl",
      "obgleich",
      "auch wenn",
      "dennoch",
      "gleichwohl",
      "trotzdem",
      "nichtsdestotrotz",
      "wenngleich",
    ],
    opposition: [
      "allerdings",
      "wohingegen",
      "im Gegensatz dazu",
      "hingegen",
      "dagegen",
      "andererseits",
      "im Unterschied dazu",
      "demgegenüber",
    ],
    example: ["zum Beispiel", "beispielsweise", "als Beispiel", "etwa bei"],
    condition: [
      "sofern",
      "falls",
      "vorausgesetzt dass",
      "unter der Bedingung dass",
    ],
  },
} as const;
const qualifications = {
  en: [
    "arguably",
    "possibly",
    "probably",
    "to some extent",
    "it appears that",
    "it seems that",
    "tends to",
    "tend to",
    "seems to",
    "appears to",
    "may",
    "might",
    "could",
    "suggests that",
    "is likely to",
    "in some cases",
    "perhaps",
    "potentially",
  ],
  de: [
    "möglicherweise",
    "es scheint",
    "tendenziell",
    "bis zu einem gewissen Grad",
    "könnte",
    "könnten",
    "dürfte",
    "dürften",
    "vermutlich",
    "vielleicht",
    "wahrscheinlich",
    "in manchen Fällen",
    "es ist möglich",
    "es deutet darauf hin",
    "scheint zu",
    "scheinen zu",
  ],
};
const prompts = {
  result: [
    [
      "Does the first idea really lead to this result?",
      "What other explanation could account for the apparent result?",
    ],
    [
      "Folgt dieses Ergebnis wirklich aus dem ersten Gedanken?",
      "Welche andere Erklärung käme für die vermeintliche Folge infrage?",
    ],
    "آیا شواهد نتیجه را توضیح می‌دهند؟ یک علت احتمالی دیگر را هم در نظر بگیر.",
  ],
  addition: [
    [
      "What new point does this detail add?",
      "Would a parallel structure make the additional point clearer?",
    ],
    [
      "Welchen neuen Aspekt ergänzt dieser Gedanke?",
      "Würde ein paralleler Satzbau die Ergänzung deutlicher machen?",
    ],
    "بررسی کن این جمله چه نکتهٔ تازه‌ای اضافه می‌کند.",
  ],
  opposition: [
    [
      "Which two ideas are in contrast?",
      "Are you comparing two facts on the same basis?",
    ],
    [
      "Welche zwei Gedanken stehen im Gegensatz?",
      "Vergleichst du zwei Sachverhalte nach demselben Maßstab?",
    ],
    "دو نکته‌ای را که مقایسه می‌کنی مشخص کن. آیا مبنای مقایسه یکی است؟",
  ],
  concession: [
    [
      "What would the reader have expected instead?",
      "Which expectation does the outcome challenge, and why?",
    ],
    [
      "Was hätte man stattdessen erwartet?",
      "Welche Erwartung widerlegt das Ergebnis und warum?",
    ],
    "بگو انتظار چه نتیجه‌ای می‌رفت و چه اتفاقی برخلاف آن افتاد.",
  ],
  example: [
    [
      "Which point does this example illustrate?",
      "How far can you generalise from this example?",
    ],
    [
      "Welchen Gedanken veranschaulicht dieses Beispiel?",
      "Wie weit lässt sich dieses Beispiel verallgemeinern?",
    ],
    "مثال کدام ادعا را روشن می‌کند؟ ببین تا چه حد می‌توان آن را تعمیم داد.",
  ],
  condition: [
    [
      "Under what condition does this hold?",
      "Would the claim still hold if the condition changed?",
    ],
    [
      "Unter welcher Bedingung gilt das?",
      "Gälte die Aussage auch bei einer anderen Bedingung?",
    ],
    "اگر شرط عوض شود، باز هم این ادعا درست است؟",
  ],
  repeat: [
    [
      "Is the repeated link deliberate? Try reading this sentence without it.",
      "Does the repeated link clarify the progression, or would the relationship be clear without it?",
    ],
    [
      "Ist die Wiederholung beabsichtigt? Lies diesen Satz einmal ohne die Verknüpfung.",
      "Verdeutlicht die Wiederholung den Gedankengang oder ist der Zusammenhang auch ohne sie klar?",
    ],
    "این جمله را یک بار بدون رابط تکراری بخوان و وضوح ارتباط را مقایسه کن.",
  ],
  reason: [
    [
      "Which claim does this reason support?",
      "Does the reason support the whole claim or only one case?",
    ],
    [
      "Welche Aussage stützt die Begründung?",
      "Stützt die Begründung die ganze Aussage oder nur einen Einzelfall?",
    ],
    "دلیل را با ادعا مقایسه کن. آیا برای کل ادعا کافی است؟",
  ],
  scope: [
    [
      "What evidence would justify this strong wording?",
      "What evidence would justify this strong wording? Consider one possible exception.",
    ],
    [
      "Welche Belege rechtfertigen diese starke Formulierung?",
      "Welche Belege rechtfertigen diese starke Formulierung? Prüfe eine mögliche Ausnahme.",
    ],
    "آیا این حکم کلی استثنا دارد؟ میزان قطعیت را با شواهد بسنج.",
  ],
} as const;

interface DiscourseSpan {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}
type Relation = keyof typeof prompts;
type Link = keyof typeof links.en;
type Finding = {
  sentence: number;
  cue: DiscourseSpan;
  relation: Relation;
  question: string;
  fa: string;
};
const normalize = (word: string) => word.toLowerCase().replace(/\s+/gu, " ");
// Preserve UTF-16 offsets while keeping reported wording out of the advice.
function maskQuotations(text: string) {
  return text.replace(
    /„[^„“]*“|“[^“”]*”|«[^«»]*»|»[^«»]*«|"[^"]*"|‘[^‘’]*’/gu,
    (v, start: number) => {
      const masked = " ".repeat(v.length);
      // Satzzeichen am Ende eines abgeschlossenen Zitats erhalten, ohne den
      // zitierten Inhalt als eigenen sprachlichen Befund zu behandeln.
      const body = v.slice(0, -1);
      const end = /([.?!]+)[\u00bb\u00ab\u201c\u201d\u2018\u2019"']*\s*$/u.exec(
        body,
      );
      if (!end || end.index === undefined) return masked;
      if (
        /(?:\b(?:Dr|Mr|Mrs|Ms|Prof|bzw|usw|ca|z|z\.\s?B|e\.g|i\.e))\.$/iu.test(
          body.slice(0, end.index + end[1]!.length),
        )
      )
        return masked;
      const following = text.slice(start + v.length);
      if (!/^\s*(?:\p{Lu}|$)/u.test(following)) return masked;
      // Englische Redebegleitsätze können mit großgeschriebenem Namen oder I
      // beginnen; in diesen Fällen endet der Satz erst nach dem Begleitsatz.
      if (
        /^\s+(?:I|[\p{Lu}][\p{L}'\u2019-]*)\s+(?:said|asked|replied|added|answered|whispered|shouted|cried|explained|continued|remarked|responded|muttered|exclaimed)\b/u.test(
          following,
        )
      )
        return masked;
      const punctuation = end[1]!;
      return (
        masked.slice(0, end.index) +
        punctuation +
        masked.slice(end.index + punctuation.length)
      );
    },
  );
}
function sentences(text: string) {
  const ends: number[] = [];
  for (const m of text.matchAll(/[.?!]+(?=\s|$)/gu)) {
    const end = m.index + m[0].length;
    if (
      /\b(?:Dr|Mr|Mrs|Ms|Prof|bzw|usw|ca|z|z\.\s?B|e\.g|i\.e)\.$/iu.test(
        text.slice(Math.max(0, end - 10), end),
      )
    )
      continue;
    ends.push(end);
  }
  if (text.slice(ends.at(-1) ?? 0).trim()) ends.push(text.length);
  return ends;
}

function strongClaim(source: string, cue: DiscourseSpan) {
  const before = source.slice(Math.max(0, cue.start - 64), cue.start);
  const after = source.slice(cue.end, cue.end + 48);
  if (
    /(?:\b(?:not|almost|nearly|hardly|virtually|rarely|as|ever|like|without|than|nicht|fast|kaum|wie|noch|schon|nahezu|beinahe|bisher|auch|seit|oder|so|für|auf)|n['’]t)\s+(?:\p{L}+\s+){0,2}$/iu.test(
      before,
    )
  )
    return false;
  if (
    /^\s+(?:noch|mehr|weniger|wieder|weiter|besser|schlimmer|größer|kleiner|öfter|häufiger|mal|so|dann|erst|schon|quite|before|again|mind|the same)\b/iu.test(
      after,
    )
  )
    return false;
  return true;
}
export function discourseFeedback(
  input: string,
  language: Language,
  level: string,
) {
  const source = input.slice(0, 20000);
  const text = maskQuotations(source);
  const en = language === "en";
  const find = (list: readonly string[]): DiscourseSpan[] => {
    const re = new RegExp(
      "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
        list.join("|").replaceAll(" ", "\\s+") +
        ")(?![\\p{L}\\p{M}\\p{N}_])",
      "giu",
    );
    return Array.from(text.matchAll(re), (m) => ({
      text: source.slice(m.index, m.index + m[0].length),
      start: m.index,
      end: m.index + m[0].length,
    }));
  };
  const claimCues = find(
    en
      ? ["I think", "in my view", "should", "I believe"]
      : ["ich denke", "meiner Meinung nach", "sollte", "sollten", "ich glaube"],
  );
  const reasonCues = find(
    en
      ? ["because", "for this reason", "given that"]
      : ["weil", "denn", "aus diesem Grund", "zumal"],
  ).filter(
    (cue) =>
      normalize(cue.text) !== "denn" ||
      /[,;:]\s*$/u.test(text.slice(Math.max(0, cue.start - 20), cue.start)),
  );
  function advancedFeedback() {
    const linkTypes = new Map<string, Link>();
    for (const [kind, words] of Object.entries(links[language]))
      for (const word of words) linkTypes.set(normalize(word), kind as Link);
    const connectors = find([...linkTypes.keys()]).filter((cue) => {
      const word = normalize(cue.text),
        tail = text.slice(cue.end, cue.end + 64);
      if (word === "however") return /^\s*(?:[,;.!?]|$)/u.test(tail);
      if (word === "in addition") return !/^\s+to\b/iu.test(tail);
      if (word === "as a result" || word === "as a consequence")
        return !/^\s+of\b/iu.test(tail);
      if (word === "daher" || word === "dagegen")
        return !/(?:\bkommt|\bkomme|\bkommen|\bbin|\bist|\bsind|\bwar)\s*$/iu.test(
          text.slice(Math.max(0, cue.start - 20), cue.start),
        );
      if (word === "zusätzlich") return !/^\s+zu(?:m|r)?\b/iu.test(tail);
      return true;
    });
    const hedges = find(qualifications[language]).filter((cue) => {
      if (!/^(?:may|might|could|könnten?|dürften?)$/iu.test(cue.text))
        return true;
      const before = text.slice(Math.max(0, cue.start - 32), cue.start);
      const after = text.slice(cue.end, cue.end + 48);
      if (
        /^\s*(?:[,.;:!?\d]|$)/u.test(after) ||
        !before.trim() ||
        /[.?!]\s*$/u.test(before)
      )
        return false;
      if (
        normalize(cue.text) === "may" &&
        (/(?:\b(?:in|of|by|until|during|last|next|since|from|before|after|this|through)|\d)\s+$/iu.test(
          before,
        ) ||
          cue.text === "May")
      )
        return false;
      return !/^\s+(?:I|we|you|ich|wir|Sie|du)\b/u.test(after);
    });
    const absolutes = find(en ? ["always", "never"] : ["immer", "nie"]).filter(
      (cue) => strongClaim(text, cue),
    );
    const ends = sentences(text);
    const indexed = new Map<
      number,
      { cue: DiscourseSpan; relation: Relation }
    >();
    for (const cue of reasonCues)
      indexed.set(cue.start, { cue, relation: "reason" });
    for (const cue of connectors)
      indexed.set(cue.start, {
        cue,
        relation: linkTypes.get(normalize(cue.text))!,
      });
    for (const cue of absolutes)
      indexed.set(cue.start, { cue, relation: "scope" });
    const observations: Finding[] = [];
    const previous = new Map<string, number>();
    let sentence = 1;
    for (const entry of [...indexed.values()].sort(
      (a, b) => a.cue.start - b.cue.start,
    )) {
      const { cue } = entry;
      while (sentence < ends.length && cue.start >= ends[sentence - 1]!)
        sentence++;
      const word = normalize(cue.text);
      let relation = entry.relation;
      if (linkTypes.has(word)) {
        if ((previous.get(word) ?? -1) >= sentence - 1) relation = "repeat";
        previous.set(word, sentence);
      }
      const prompt = prompts[relation];
      const question = prompt[en ? 0 : 1][level === "C2" ? 1 : 0];
      observations.push({ cue, relation, sentence, question, fa: prompt[2] });
    }
    const multiple = ends.length > 1;
    // Keep the exercise short. Make room for a strong claim even in longer texts.
    const featured = observations.slice(0, 4);
    const scope = observations.find((o) => o.relation === "scope");
    if (scope && !featured.includes(scope)) featured[3] = scope;
    const parts = featured.map((o) => {
      const location = multiple
        ? (en ? "Sentence " : "Satz ") + o.sentence + " · "
        : "";
      const word =
        multiple || o.relation === "scope"
          ? (en
              ? "“" + o.cue.text.replace(/\s+/gu, " ") + "”"
              : "„" + o.cue.text.replace(/\s+/gu, " ") + "“") + " — "
          : "";
      return location + word + o.question;
    });
    if (!parts.length) {
      if (claimCues.length)
        parts.push(
          en
            ? "What specific example would support your claim?"
            : "Welches konkrete Beispiel würde deine Aussage stützen?",
        );
      else if (multiple)
        parts.push(
          en
            ? "Read sentences 1 and 2 together. What does the second add to the first?"
            : "Lies die Sätze 1 und 2 zusammen. Was ergänzt der zweite Satz?",
        );
      else if (
        hedges.length &&
        normalize(text.trim()) === normalize(hedges[0]!.text)
      )
        parts.push(
          en
            ? "If two ideas contrast, try “The trial was short. Nevertheless, the change lasted.”"
            : "Für einen Gegensatz kannst du zum Beispiel sagen „Der Versuch war kurz. Dennoch hielt die Wirkung an.“",
        );
      else
        parts.push(
          en
            ? "What is the main point? If you develop it, which detail would help the reader?"
            : "Was ist der Kerngedanke? Welches Detail könnte ihn bei Bedarf verdeutlichen?",
        );
    }
    if (
      !multiple &&
      !absolutes.length &&
      !hedges.length &&
      (connectors.length || claimCues.length)
    )
      parts.push(
        en
          ? "If the evidence is limited, try “The results support this view to some extent.”"
          : "Bei unsicherer Datenlage kannst du sagen „Die Änderung hat möglicherweise geholfen.“",
      );
    return {
      connectors,
      hedges,
      observations,
      featured,
      suggestion: parts.join("\n"),
    };
  }
  const advanced =
    ["C1", "C2"].includes(level) && /\p{L}/u.test(text)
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
