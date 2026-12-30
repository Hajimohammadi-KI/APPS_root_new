import { expect, test } from "bun:test";
import { discourseFeedback } from "./discourse";
test("W31 claim and reason cues are descriptive and preserve original positions", () => {
  const text =
    "I think libraries matter because everyone can learn there. They should stay open.";
  const result = discourseFeedback(text, "en", "B1");
  expect(result.claimCues).toHaveLength(2);
  expect(result.reasonCues).toHaveLength(1);
  expect(result.score).toBeNull();
  for (const span of [...result.claimCues, ...result.reasonCues])
    expect(text.slice(span.start, span.end)).toBe(span.text);
  expect(
    discourseFeedback(
      "Ich denke, wir sollten bleiben, weil es regnet.",
      "de",
      "B1",
    ).reasonCues,
  ).toHaveLength(1);
});
test("W32 advanced discourse cues are level-specific observations from fixed lists", () => {
  const result = discourseFeedback(
    "Arguably, it helps. Nevertheless, more evidence is needed.",
    "en",
    "C1",
  );
  expect(result.advanced?.hedges.map((s) => s.text)).toEqual(["Arguably"]);
  expect(result.advanced?.connectors.map((s) => s.text)).toEqual([
    "Nevertheless",
  ]);
  expect(
    discourseFeedback("Dennoch ist es möglicherweise sinnvoll.", "de", "C2")
      .advanced?.hedges,
  ).toHaveLength(1);
  expect(
    discourseFeedback("However, it helps.", "en", "A1").advanced,
  ).toBeNull();
});

test("W32 offers only missing optional examples, without scoring existing cues", () => {
  for (const [language, connector, hedge] of [
    ["en", "Nevertheless", "to some extent"],
    ["de", "Dennoch", "möglicherweise"],
  ] as const) {
    const tip = (text: string) =>
      discourseFeedback(
        text,
        language,
        "C2",
      ).advanced?.suggestion.toLowerCase();
    const both = connector + " " + hedge;
    expect(tip(hedge)).toContain(connector.toLowerCase());
    expect(tip(hedge)).not.toContain(hedge);
    expect(tip(connector)).toContain(hedge);
    expect(tip(connector)).not.toContain(connector.toLowerCase());
    expect(tip(both)).not.toContain(hedge);
    expect(tip(both)).not.toContain(connector.toLowerCase());
    expect(discourseFeedback(both, language, "C2").score).toBeNull();
    expect(discourseFeedback("   ", language, "C1").advanced).toBeNull();
  }
});
test("W32 accepts spoken transcript whitespace and avoids partial Unicode words", () => {
  const text =
    "📝 Ich   denke, darüber\nhinaus hilft das möglicherweise. Überdennoch ist erfunden.";
  const result = discourseFeedback(text, "de", "C1");
  expect(result.claimCues).toHaveLength(1);
  expect(result.advanced?.connectors.map((c) => c.text)).toEqual([
    "darüber\nhinaus",
  ]);
  const span = result.advanced!.connectors[0]!;
  expect(text.slice(span.start, span.end)).toBe(span.text);
  const english = discourseFeedback(
    "éshould 2however   To   some\nextent this works.",
    "en",
    "C1",
  );
  expect(english.claimCues).toHaveLength(0);
  expect(english.advanced?.connectors).toHaveLength(0);
  expect(english.advanced?.hedges).toHaveLength(1);
});

test("W32 asks about meaning and avoids repeating the same advice for different relations", () => {
  for (const [lang, rows] of [
    [
      "en",
      [
        "However, they changed.",
        "Consequently, they changed.",
        "Furthermore, costs rose.",
      ],
    ],
    [
      "de",
      [
        "Dennoch änderte es sich.",
        "Folglich änderte es sich.",
        "Darüber hinaus stiegen die Kosten.",
      ],
    ],
  ] as const) {
    const tips = rows.map(
      (t) => discourseFeedback(t, lang, "C1").advanced?.suggestion,
    );
    expect(new Set(tips).size).toBe(3);
    expect(discc(rows[1], lang, "C2")).not.toBe(tips[1]);
    expect(discc(rows[1] + " " + rows[1], lang, "C1")).toMatch(
      /repeat|wiederhol/iu,
    );
  }
  function discc(text: string, lang: "en" | "de", level: string) {
    return discourseFeedback(text, lang, level).advanced?.suggestion;
  }
});
test("W32 guides a claim and its reason even without a formal connector", () => {
  for (const [lang, text] of [
    ["en", "I think it always works because cost fell."],
    ["de", "Ich denke, das klappt immer, weil die Kosten sanken."],
  ] as const) {
    const result = discourseFeedback(text, lang, "C2");
    expect(result.advanced?.suggestion).toMatch(/reason|Begründung/iu);
    expect(result.advanced?.suggestion).not.toMatch(/nevertheless|dennoch/iu);
    expect(result.advanced?.suggestion).toMatch(/always|immer/iu);
    expect(result.score).toBeNull();
  }
  expect(
    discourseFeedback("Was ist denn los?", "de", "C1").reasonCues,
  ).toHaveLength(0);
  expect(
    discourseFeedback("However difficult it seems, keep going.", "en", "C1")
      .advanced?.connectors,
  ).toHaveLength(0);
});

test("W32 links distinct sentences to the original evidence without losing earlier connections", () => {
  for (const [lang, text, first, second, expected] of [
    [
      "en",
      "Dr. Lee ran a pilot. Therefore, costs may fall. For example, printing could cost less.",
      "Therefore",
      "For example",
      ["may", "could"],
    ],
    [
      "de",
      "Dr. Lang startete einen Versuch. Deshalb könnten die Kosten sinken. Zum Beispiel dürfte Papier billiger werden.",
      "Deshalb",
      "Zum Beispiel",
      ["könnten", "dürfte"],
    ],
  ] as const) {
    for (const level of ["C1", "C2"]) {
      const result = discourseFeedback(text, lang, level);
      const a = result.advanced!;
      expect(a.connectors.map((c) => c.text)).toEqual([first, second]);
      expect(a.hedges.map((c) => c.text)).toEqual([...expected]);
      expect(a.observations.map((o) => [o.sentence, o.relation])).toEqual([
        [2, "result"],
        [3, "example"],
      ]);
      for (const entry of a.observations) {
        expect(text.slice(entry.cue.start, entry.cue.end)).toBe(entry.cue.text);
        expect(a.suggestion).toContain(
          (lang === "en" ? "Sentence " : "Satz ") + entry.sentence,
        );
        expect(a.suggestion).toContain(entry.cue.text);
        expect(entry.fa).toMatch(/[آ-ی]/u);
      }
      expect(result.score).toBeNull();
    }
  }
});
test("W32 suppresses false certainty, quoted cues, ambiguous time words and irrelevant contrast", () => {
  for (const [lang, rows] of [
    [
      "en",
      [
        "It does not always help.",
        "It isn't always safe.",
        "It is almost always open.",
        "We never quite know.",
        "The author wrote “always”.",
        "May I ask? We met in May. However hard we try, we wait.",
        "We met on Friday. The train left at six.",
      ],
    ],
    [
      "de",
      [
        "Das stimmt nicht immer.",
        "Das gilt fast immer.",
        "Es wird immer mehr.",
        "Das gilt immer noch.",
        "Er sagte „immer“.",
        "Es ist wie immer. Der Zug kam um sechs.",
        "Es lief bisher noch nie so gut.",
        "Was auch immer passiert, bleib ruhig.",
      ],
    ],
  ] as const)
    for (const text of rows) {
      const a = discourseFeedback(text, lang, "C2").advanced!;
      expect(a.suggestion).not.toMatch(
        /strong wording|starke Formulierung|Nevertheless|Dennoch/iu,
      );
      expect(a.hedges).toHaveLength(0);
      expect(a.connectors).toHaveLength(0);
    }
});
test("W32 ties each caution to a particular sentence and separates contrast, concession and evidence", () => {
  for (const [lang, text] of [
    [
      "en",
      "Although attendance rose, costs grew. In contrast, profits always fell. Because the sample was tiny, the result is uncertain.",
    ],
    [
      "de",
      "Obwohl die Teilnahme stieg, wuchsen die Kosten. Im Gegensatz dazu sanken die Gewinne immer. Weil die Stichprobe klein war, ist das Ergebnis unsicher.",
    ],
  ] as const) {
    const a = discourseFeedback(text, lang, "C2").advanced!;
    expect(a.observations.map((o) => [o.sentence, o.relation])).toEqual([
      [1, "concession"],
      [2, "opposition"],
      [2, "scope"],
      [3, "reason"],
    ]);
    expect(a.suggestion).toMatch(/always|immer/iu);
    expect(a.suggestion).toMatch(/reason|Begründung/iu);
  }
});
test("W32 repetition is local, with proper numbering after common abbreviations", () => {
  for (const [lang, text] of [
    [
      "en",
      "We measured e.g. fares. Therefore, it helps. Furthermore, fees fell. Therefore, we can stay.",
    ],
    [
      "de",
      "Wir erfassten z. B. Kosten. Daher hilft es. Außerdem sanken Gebühren. Daher bleiben wir.",
    ],
  ] as const) {
    const a = discourseFeedback(text, lang, "C1").advanced!;
    expect(a.observations.map((o) => o.sentence)).toEqual([2, 3, 4]);
    expect(a.suggestion).not.toMatch(/repeat|Wiederholung/iu);
  }
});

test("A11 closed quotations preserve sentence numbering without exposing quoted cues", () => {
  for (const [language, text, cue] of [
    [
      "en",
      "\uD83D\uDCDD She said: \u201cIt always works.\u201d Therefore, we kept the tool.",
      "Therefore",
    ],
    [
      "de",
      "Sie sagte: \u201eEs funktioniert immer.\u201c Deshalb behielten wir das Werkzeug.",
      "Deshalb",
    ],
    [
      "en",
      "She said: \u201cTry \u2018it always works.\u2019\u201d Therefore, we kept the tool.",
      "Therefore",
    ],
    [
      "de",
      "Sie sagte: \u201eVersuch es mit \u201aEs funktioniert immer.\u2018\u201c Deshalb behielten wir das Werkzeug.",
      "Deshalb",
    ],
    [
      "en",
      "\u201cReally?\u201d I asked. Therefore, we checked the tool.",
      "Therefore",
    ],
    [
      "en",
      "\u201cReally?\u201d Alice asked. Therefore, we checked the tool.",
      "Therefore",
    ],
    [
      "de",
      "\u201eWirklich?\u201c, fragte sie. Deshalb pr\u00fcften wir das Werkzeug.",
      "Deshalb",
    ],
    [
      "en",
      "She wrote \u201cDr.\u201d Smith in the notes. Therefore, we checked the spelling.",
      "Therefore",
    ],
    [
      "en",
      "She wrote \u201cIt works\u201d. Therefore, we checked the tool.",
      "Therefore",
    ],
  ] as const) {
    const result = discourseFeedback(text, language, "C2");
    const observations = result.advanced!.observations;
    expect(
      observations.map((o) => [o.sentence, o.relation, o.cue.text]),
    ).toEqual([[2, "result", cue]]);
    for (const o of observations)
      expect(text.slice(o.cue.start, o.cue.end)).toBe(cue);
    expect(result.advanced!.suggestion).toContain(
      (language === "en" ? "Sentence " : "Satz ") + "2",
    );
    expect(result.score).toBeNull();
  }
});
