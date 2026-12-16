import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { CORRECT_DE, CORRECT_EN } from "./writing-precision-fixtures";
test("W29 no unsolicited edits on reviewed controls and non-governing contexts", () => {
  for (const language of ["en", "de"] as const) {
    const controls =
      language === "de"
        ? [
            ...CORRECT_DE,
            "Sie hilft bei den Hausaufgaben.",
            "Ich komme aus der Schule.",
            "Wir helfen ab und zu einer Nachbarin.",
          ]
        : [
            ...CORRECT_EN,
            "They are married with three children.",
            "I have never been interested in cars.",
          ];
    expect(controls.filter((s) => check(language, s).correction)).toEqual([]);
  }
});
function check(language: "en" | "de", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
}
test("W29 local model proposes the edit without deciding correctness or changing the draft", () => {
  for (const [lang, before, after] of [
    ["en", "I was sick yesteday.", "I was sick yesterday."],
    [
      "en",
      "My sister is interested on photography.",
      "My sister is interested in photography.",
    ],
    ["de", "Wir haben gesterrn gekocht.", "Wir haben gestern gekocht."],
    [
      "de",
      "Das hängt von die Entscheidung ab.",
      "Das hängt von der Entscheidung ab.",
    ],
    [
      "en",
      "She go to school every moring.",
      "She goes to school every morning.",
    ],
    [
      "de",
      "Ich gehen morgen zur Schule. Wir haben gesterrn gespielt.",
      "Ich gehe morgen zur Schule. Wir haben gestern gespielt.",
    ],
  ] as const) {
    const result = check(lang, before);
    expect(result.correction, before).toBe(after);
    expect(result.response).toBe(before);
    expect(result.verdict).toBe("not_assessed");
    expect(result.source).toBe("bounded");
    expect(check(lang, after).correction).toBeNull();
  }
});
test("local inference abstains on protected text and never replaces an assessment", () => {
  for (const [lang, text] of [
    ["en", "She met Yesteday in London."],
    ["en", "You wrote “I was sick yesteday.”"],
    ["en", "I saved yesteday@host.com."],
    ["en", "This is my yesteday-report."],
    ["en", "I did not go yesterday."],
    ["en", "I'd rather she went today."],
    ["en", "I like the colour of the theatre."],
    ["de", "Er kennt Frau Mogen."],
    ["de", "Mit den Kindern lacht sie."],
    ["de", "Die Gesten sind höflich."],
    ["de", "Sie hat für die Kinder gekocht."],
    ["de", "Ich mag das Wort „gesterrn“."],
    ["de", "Ich weiß, dass sie heute kommen kann."],
    ["en", "من I was sick yesteday."],
    ["de", "<script>gesterrn</script>"],
  ] as const)
    expect(check(lang, text).correction, text).toBeNull();
  for (const verdict of ["pass", "needs_repair", "not_assessed"] as const) {
    const input = {
      language: "en",
      response: "I was sick yesteday.",
      verdict,
    } as const;
    expect(buildCorrectionFeedback(input).correction).toBeNull();
    expect(
      buildCorrectionFeedback({
        ...input,
        openWriting: true,
        source: "human",
        correction: "Reviewed as submitted.",
      }).correction,
    ).toBe("Reviewed as submitted.");
  }
});
test("leave German inflection, substantive spelling and quoted or hyphenated clauses alone", () => {
  for (const text of [
    "Pronomen dürfen nicht auf mehrere gleich plausible Referenten verweisen.",
    "Wir suchen eine flexible Lösung.",
    "Die Kinder saugten an den Strohhalmen.",
    "Diese Form der Erzielung ist ungewöhnlich.",
    "Das ist die beste Zeit meines Lebens.",
    "Er ist ein Freund meines Freunds.",
  ])
    expect(check("de", text).correction, text).toBeNull();
});
test("model-supported articles, case and auxiliary contexts", () => {
  for (const [lang, before, after] of [
    ["en", "He is a engineer.", "He is an engineer."],
    ["en", "We should have drew a map.", "We should have drawn a map."],
    [
      "de",
      "Mit die Versicherung habe ich gesprochen.",
      "Mit der Versicherung habe ich gesprochen.",
    ],
    ["de", "Ich möchte ein Termin.", "Ich möchte einen Termin."],
    [
      "de",
      "Sie bleibt, weil sie ist noch nicht fertig.",
      "Sie bleibt, weil sie noch nicht fertig ist.",
    ],
  ] as const)
    expect(check(lang, before).correction, before).toBe(after);
});
test("an offline suggestion shows its source, direction and original, without a personal key", () => {
  const r = check("en", "I was sick yesteday.");
  const h = renderCorrectionFeedback(r);
  expect(h).toContain("مدل آفلاین");
  expect(h).toContain('lang="en" dir="ltr"');
  expect(h).toContain(r.response);
  expect(h).toContain("I was sick yesterday.");
  expect(h).toContain('data-correction-verdict="not_assessed"');
});
