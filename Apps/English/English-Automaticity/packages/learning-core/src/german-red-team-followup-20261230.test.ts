import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// Unabhängige synthetische Minimalpaare für N04–N09. Die Rückmeldung
// zur freien Textproduktion darf in keiner Hilfssprache eine Note erzeugen.
const edits = [
  [
    "Das ist der Mann, den mir geholfen hat.",
    "Das ist der Mann, der mir geholfen hat.",
  ],
  [
    "Das ist die Frau, der gestern angekommen ist.",
    "Das ist die Frau, die gestern angekommen ist.",
  ],
  [
    "Das ist das Kind, dem mir geholfen hat.",
    "Das ist das Kind, das mir geholfen hat.",
  ],
  [
    "Das sind die Kinder, denen mir geholfen haben.",
    "Das sind die Kinder, die mir geholfen haben.",
  ],
  ["Sie hilft den alte Frau.", "Sie hilft der alten Frau."],
  [
    "Ich danke den freundliche Lehrerin.",
    "Ich danke der freundlichen Lehrerin.",
  ],
  [
    "Sie gab der kleinen Kind einen Stift.",
    "Sie gab dem kleinen Kind einen Stift.",
  ],
  ["Er gibt der klein Kind ein Buch.", "Er gibt dem kleinen Kind ein Buch."],
  [
    "Weil ich gestern den Bus verpassen habe, kam ich zu spät.",
    "Weil ich gestern den Bus verpasst habe, kam ich zu spät.",
  ],
  [
    "Ich weiß, dass er den Zug verpassen hat.",
    "Ich weiß, dass er den Zug verpasst hat.",
  ],
  ["Er hat es mir versprocht.", "Er hat es mir versprochen."],
  ["Wir haben es euch versprocht.", "Wir haben es euch versprochen."],
  [
    "Ich freue mich auf deinen nett Besuch.",
    "Ich freue mich auf deinen netten Besuch.",
  ],
  [
    "Wir freuen uns auf unseren gemeinsam Ausflug.",
    "Wir freuen uns auf unseren gemeinsamen Ausflug.",
  ],
] as const;
const controls = [
  "Das ist der Mann, der mir geholfen hat.",
  "Das ist die Frau, die gestern angekommen ist.",
  "Das ist das Kind, das mir geholfen hat.",
  "Das sind die Kinder, die mir geholfen haben.",
  "Das ist der Mann, dem ich geholfen habe.",
  "Das ist der Mann, dem ihr geholfen habt.",
  "Das ist der Mann, den ich gestern gesehen habe.",
  "Das ist die Frau, der ich geantwortet habe.",
  "Das ist die Frau, die ich gestern besucht habe.",
  "Das sind die Kinder, denen wir geholfen haben.",
  "Sie hilft der alten Frau.",
  "Ich danke der freundlichen Lehrerin.",
  "Sie gab dem kleinen Kind einen Stift.",
  "Sie gab der kleinen Frau einen Stift.",
  "Er gibt dem kleinen Kind ein Buch.",
  "Weil ich gestern den Bus verpasst habe, kam ich zu spät.",
  "Weil ich gestern den Bus verpassen konnte, bin ich früher aufgestanden.",
  "Ich weiß, dass er den Zug nicht verpassen will.",
  "Er hat es mir versprochen.",
  "Wir haben es euch versprochen.",
  "Ich möchte es dir versprechen.",
  "Ich freue mich auf deinen netten Besuch.",
  "Wir freuen uns auf unseren gemeinsamen Ausflug.",
  "Ich freue mich auf dem Fest über den Kuchen.",
  "Ich freue mich auf der Reise über jeden Sonnentag.",
  "Die Leute, die gestern kamen, sind müde.",
  "Die Leute, die gestern kommen, sind müde.",
  "Wenn ich mehr Zeit hätte, würde ich reisen.",
] as const;
for (const supportLanguage of ["de", "en", "fa"] as const) {
  function review(response: string) {
    return buildCorrectionFeedback({
      language: "de",
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  }
  for (const [response, corrected] of edits) {
    test(supportLanguage + " – " + response, () => {
      const result = review(response);
      expect(result.correction).toBe(corrected);
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
      expect(result.points.length).toBeGreaterThan(0);
    });
  }
  for (const response of controls) {
    test(supportLanguage + " – unverändert: " + response, () => {
      const result = review(response);
      expect(result.correction).toBeNull();
      expect(result.response).toBe(response);
      expect(result.verdict).toBe("not_assessed");
    });
  }
  test(supportLanguage + " – Zeitlesart klären", () => {
    const response = "Die Leute, die gestern kommt, sind müde.";
    const result = review(response);
    expect(result.correction).toBeNull();
    expect(result.response).toBe(response);
    expect(result.verdict).toBe("not_assessed");
    expect(result.usageNote?.kind).toBe("clarify");
    expect(result.usageNote?.example).toContain("gestern kamen");
    expect(result.usageNote?.example).toContain("gestern kommen");
  });
  test(supportLanguage + " – V2 grammatisch erklären", () => {
    const response = "Wenn ich mehr Zeit hätte, ich würde reisen.";
    const result = review(response);
    expect(result.correction).toBeNull();
    expect(result.response).toBe(response);
    expect(result.verdict).toBe("not_assessed");
    expect(result.usageNote?.kind).toBe("grammar");
    expect(result.usageNote?.example).toBe(
      "Wenn ich mehr Zeit hätte, würde ich reisen.",
    );
    const html = renderCorrectionFeedback(result);
    expect(html).toContain('data-usage-note="grammar"');
    expect(html).toContain(
      { de: "Grammatikhilfe", en: "Grammar guidance", fa: "راهنمای گرامر" }[
        supportLanguage
      ],
    );
  });
}
