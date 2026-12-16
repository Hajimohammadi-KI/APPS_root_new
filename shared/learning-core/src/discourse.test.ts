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
