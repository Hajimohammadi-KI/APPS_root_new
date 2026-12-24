import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
// Never guess a missing subject or choose one of two meanings for the learner.
for (const [language, response] of [
  ["de", "Dann kann sucht."],
  ["de", "Ich muss darüber denken."],
  ["en", "Then can finds."],
  ["en", "I need to think about."],
] as const) {
  test("ungraded clarification for " + response, () => {
    for (const supportLanguage of ["fa", "de", "en"] as const) {
      const review = buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
        supportLanguage,
      });
      expect(review.draftHint).toBeTruthy();
      expect(review.points).toHaveLength(0);
      expect(review.correction).toBeNull();
      expect(review.verdict).toBe("not_assessed");
    }
  });
}

function openReview(
  language: "en" | "de",
  response: string,
  supportLanguage: "fa" | "en" | "de" = "fa",
) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });
}
test("R35 preserve English duration adjuncts with modifiers", () => {
  for (const draft of [
    "I was interested for a whole week, but then I lost interest.",
    "She was interested for an entire semester.",
    "I was interested for two full years.",
    "He was interested for the next six months.",
    "I was interested for twenty minutes.",
    "I was interested for a very long time.",
    "I was interested for several consecutive weeks.",
  ]) {
    const f = openReview("en", draft);
    expect(f.correction, draft).toBeNull();
    expect(f.verdict).toBe("not_assessed");
  }
});
test("R35 missing subjects get an actionable verb cue without an invented person", () => {
  for (const [lang, text, cue] of [
    ["de", "Dann kann sucht.", "suchen"],
    ["en", "Then can finds.", "find"],
  ] as const) {
    for (const support of ["de", "en", "fa"] as const) {
      const review = openReview(lang, text, support);
      expect(review.draftHint).toContain(cue);
      expect(review.correction).toBeNull();
      expect(review.verdict).toBe("not_assessed");
    }
  }
});
test("R35 correct unambiguous modal forms once the learner supplies the subject", () => {
  for (const [lang, draft, correct] of [
    ["de", "Dann kann er sucht.", "Dann kann er suchen."],
    ["de", "Dann kann sie suchen.", null],
    ["en", "Then he can finds.", "Then he can find."],
    ["en", "Then he can find it.", null],
  ] as const) {
    const f = openReview(lang, draft);
    expect(f.correction, draft).toBe(correct);
    expect(f.verdict).toBe("not_assessed");
  }
});

test("R35 don't turn an adjunct of time, purpose or viewpoint into the topic of interest", () => {
  for (const draft of [
    "I was interested on paper.",
    "I became interested on learning that the job was available.",
    "She became interested on reading the report.",
    "I was interested on learning of the discovery.",
    "I was interested for as long as I could remember.",
    "She was interested for my sake.",
    "I am interested for now.",
    "I was interested for the rest of the day.",
    "I was interested for a bit.",
    "He was interested on his own terms.",
    "I was interested on more than one occasion.",
    "She was interested for at least 20 minutes.",
    "She was interested for the sake of her child.",
    "I was interested for the duration of the event.",
    "I have been interested for the past ten years.",
    "She was interested for 1.5 hours.",
    "I was interested for both personal and professional reasons.",
    "I was interested on and off for a decade.",
  ]) {
    expect(openReview("en", draft).correction, draft).toBeNull();
  }
});
test("R35 modal corrections keep the real object, punctuation and support language", () => {
  for (const [lang, draft, correct] of [
    ["de", "Dann kann er den Fehler sucht.", "Dann kann er den Fehler suchen."],
    [
      "de",
      "Dann kann sie das Problem erklärt!",
      "Dann kann sie das Problem erklären!",
    ],
    [
      "de",
      "Heute muss ich die Kante prüft.",
      "Heute muss ich die Kante prüfen.",
    ],
    ["de", "Wir können den Fehler findet.", "Wir können den Fehler finden."],
    ["en", "Then she can checks the result.", "Then she can check the result."],
    ["en", "He can explains the problem.", "He can explain the problem."],
  ] as const) {
    for (const support of ["de", "en", "fa"] as const) {
      const f = openReview(lang, draft, support);
      expect(f.correction, draft).toBe(correct);
      expect(f.verdict).toBe("not_assessed");
      expect(f.points.length).toBe(1);
      expect(openReview(lang, correct, support).correction).toBeNull();
    }
  }
});
test("R35 keep modal nouns, embedded clauses and reported examples untouched", () => {
  for (const [lang, draft] of [
    ["de", "Dann kann Sucht entstehen."],
    ["de", "Dann kann er sagen, wer den Fehler sucht."],
    ["de", "Dann kann er die Sucht erklären."],
    ["de", "Er liest: „Dann kann er sucht.“"],
    ["de", "Dann kann man sehen, dass sie sucht."],
    ["en", "The can checks were successful."],
    ["en", "Then he can see what she finds."],
    ["en", "He can explain why she checks the result."],
    ["en", "He reads “Then she can checks.”"],
  ] as const) {
    expect(openReview(lang, draft).correction, draft).toBeNull();
  }
});

test("R35 partitive duration expressions keep their own preposition", () => {
  for (const period of [
    "a short period of time",
    "five and a half years",
    "one and a half hours",
    "the whole of last week",
    "most of last year",
    "all of five minutes",
    "a quarter of an hour",
    "this week only",
    "much of the week",
    "the first half of the session",
    "the last couple of months",
    "the better part of a year",
    "just over a week",
    "the next two weeks",
    "another few hours",
  ]) {
    const draft = "I was interested for " + period + ".";
    expect(openReview("en", draft).correction, draft).toBeNull();
  }
});
test("R35 a later time expression cannot hide a separately governed topic", () => {
  for (const time of ["next year", "last week", "this year", "every day"]) {
    const draft = "I was interested for the project " + time + ".";
    expect(openReview("en", draft).correction, draft).toBe(
      draft.replace("for", "in"),
    );
  }
});

test("R35 withhold preposition edits for ambiguous purposes and unfamiliar time spans", () => {
  for (const period of [
    "the entirety of the course",
    "the best part of a week",
    "only a fraction of a second",
    "a long period",
    "a brief period",
    "quite a while",
    "the whole evening",
    "the entire afternoon",
    "a little over a week",
    "an extended period of time",
    "a lifetime",
    "my entire life",
    "the foreseeable future",
    "a little longer",
    "her own benefit",
    "a different reason altogether",
    "the first few lectures",
  ]) {
    const draft = "I was interested for " + period + ".";
    expect(openReview("en", draft).correction, draft).toBeNull();
  }
  for (const topic of [
    "the project",
    "music",
    "photography",
    "learning English",
    "computer science",
  ]) {
    const draft = "I am interested for " + topic + ".";
    expect(openReview("en", draft).correction, draft).toBe(
      draft.replace("for", "in"),
    );
  }
});
