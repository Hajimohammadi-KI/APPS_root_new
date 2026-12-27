import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const review = (language: "en" | "de", response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
  });

test("ambiguous German ihr offers both readings without changing the draft", () => {
  for (const response of [
    "Ihr ist heute zu spät.",
    "Ihr ist morgen zu früh.",
  ]) {
    for (const supportLanguage of ["fa", "de", "en"] as const) {
      const result = buildCorrectionFeedback({
        response,
        language: "de",
        supportLanguage,
        verdict: "not_assessed",
        openWriting: true,
      });
      expect(result.verdict).toBe("not_assessed");
      expect(result.response).toBe(response);
      expect(result.correction).toBeNull();
      expect(result.draftHint).toContain("ihr seid");
      expect(result.draftHint).toContain("ihr ist");
    }
  }
  expect(review("de", "Ihr ist heute zu kalt.").draftHint).toBeUndefined();
  expect(review("de", "Ihr seid heute zu spät.").draftHint).toBeUndefined();
});

test("a later German dative plural can already name the recipient", () => {
  for (const draft of [
    "Ich zeige den Hund meinen Freunden.",
    "Ich schenke den Hund den Kindern.",
    "Ich zeige den Lehrer den Eltern.",
    "Sie zeigt den Arzt ihren alten Freunden.",
    "Wir zeigen den Mann den Fans.",
    "Ich zeige den Hund  meinen Freunden.",
  ]) {
    expect(review("de", draft).correction).toBeNull();
  }
  expect(review("de", "Ich zeige den Kind den Hund.").correction).toBe(
    "Ich zeige dem Kind den Hund.",
  );
  expect(review("de", "Ich zeige den Mann das Foto.").correction).toBe(
    "Ich zeige dem Mann das Foto.",
  );
});

// Spaces pasted from a phone, keyboard or PDF must not shift a correction
// onto a different word. Leave surrounding punctuation and spacing intact.
for (const [language, draft, expected] of [
  ["en", "I very  like swimming.", "I really  like swimming."],
  ["de", "Ich\u00a0 bin Hunger!", "Ich\u00a0 habe Hunger!"],
  [
    "en",
    "I\tvery like it.  Can you\u00a0helps me?",
    "I\treally like it.  Can you\u00a0help me?",
  ],
  [
    "de",
    "Ich  bin Hunger.\r\nEr  braucht ein neuen Mantel.",
    "Ich  habe Hunger.\r\nEr  braucht einen neuen Mantel.",
  ],
  [
    "en",
    "Can you tell me when does  the train leave?",
    "Can you tell me when the train leaves?",
  ],
] as const) {
  test("preserve the learner's text around each edit / " + draft, () => {
    const feedback = review(language, draft);
    expect(feedback.verdict).toBe("not_assessed");
    expect(feedback.response).toBe(draft);
    expect(feedback.correction).toBe(expected);
    expect(review(language, expected).correction).toBeNull();
    for (const point of feedback.points) {
      expect(draft).toContain(point.original);
      expect(expected).toContain(point.corrected);
    }
  });
}

test("a number needs a unit, never a partial singularization", () => {
  const draft = "We received two useful informations.";
  expect(review("en", draft).correction).toBe(
    "We received two useful pieces of information.",
  );
  // Unsupported quantifiers can be left alone but never leave a bare
  // mass noun with a count determiner.
  for (const count of ["seven", "23", "several", "many", "a few", "one"]) {
    const prefix = "They sent us " + count + " detailed ";
    expect(review("en", prefix + "informations.").correction).not.toBe(
      prefix + "information.",
    );
  }
  expect(review("en", "We need more informations.").correction).toBe(
    "We need more information.",
  );
  expect(
    review("en", "Several people want more informations.").correction,
  ).toBe("Several people want more information.");
  expect(review("en", "The city needs more informations.").correction).toBe(
    "The city needs more information.",
  );
});

for (const [language, response] of [
  ["en", "Could she opens the window?"],
  ["de", "Ich brauche ein neuen Pass."],
] as const) {
  test("draft advice is separate from task assessment / " + language, () => {
    const input = { language, response, openWriting: true };
    const result = review(language, response);
    expect(result.correction).toBeTruthy();
    expect(result.points[0]?.explanation).toMatch(/\p{Script=Arabic}/u);
    for (const verdict of ["needs_repair", "pass"] as const) {
      const task = buildCorrectionFeedback({ ...input, verdict });
      expect(task.verdict).toBe(verdict);
      expect(task.correction).toBeNull();
    }
    const human = buildCorrectionFeedback({
      ...input,
      source: "human",
      verdict: "needs_repair",
      correction: "Teacher feedback.",
    });
    expect(human.verdict).toBe("needs_repair");
    expect(human.correction).toBe("Teacher feedback.");
    for (const protectedText of [
      "«" + response + "»",
      response + " https://example.org",
      "مثال " + response,
      response + " user_name",
    ])
      expect(review(language, protectedText).correction).toBeNull();
  });
}
