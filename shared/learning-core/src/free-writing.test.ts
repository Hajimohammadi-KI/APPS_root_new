import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { writingIssues } from "./writing-rules";

const pairs = {
  en: [
    ["She have a bike.", "She has a bike."],
    [
      "I bought a umbrella. He don't work here.",
      "I bought an umbrella. He doesn't work here.",
    ],
    ["She can speaks English.", "She can speak English."],
    ["I look forward to hear from you.", "I look forward to hearing from you."],
    [
      "Despite of the delay, we finished the analysis.",
      "Despite the delay, we finished the analysis.",
    ],
    [
      "Had I knew about the risks, I would have reconsidered.",
      "Had I known about the risks, I would have reconsidered.",
    ],
  ],
  de: [
    ["Ich gehe mit du.", "Ich gehe mit dir."],
    [
      "Ich habe nach Hause gegangen. Heute ich lerne Deutsch.",
      "Ich bin nach Hause gegangen. Heute lerne ich Deutsch.",
    ],
    ["Ich bleibe, weil ich bin müde.", "Ich bleibe, weil ich müde bin."],
    [
      "Die Frau, der hier wohnt, ist nett.",
      "Die Frau, die hier wohnt, ist nett.",
    ],
    [
      "Ich bin der Meinung, dass wir sollten handeln.",
      "Ich bin der Meinung, dass wir handeln sollten.",
    ],
    [
      "Hätte ich früher angekommen, hätte ich den Zug erreicht.",
      "Wäre ich früher angekommen, hätte ich den Zug erreicht.",
    ],
  ],
} as const;
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
for (const language of ["en", "de"] as const) {
  const review = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      verdict: "not_assessed",
      openWriting: true,
    });
  pairs[language].forEach(([response, expected], i) => {
    test(
      language +
        " " +
        levels[i] +
        " repairs a local pattern without approving the open response",
      () => {
        const result = review(response);
        expect(result.response).toBe(response);
        expect(result.correction).toBe(expected);
        expect(result.points.length).toBe(i === 1 ? 2 : 1);
        expect(result.rule).toMatch(/\p{Script=Arabic}/u);
        for (const issue of writingIssues(response, language))
          expect(response.slice(issue.start, issue.end)).toBe(issue.original);
        expect(renderCorrectionFeedback(result)).toContain('dir="ltr"');
        expect(result.source).toBe("bounded");
        expect(result.verdict).toBe("not_assessed");
        expect(review(expected).correction).toBeNull();
        expect(review("„" + response + "“").correction).toBeNull();
        const base = { language, response, verdict: "not_assessed" } as const;
        expect(buildCorrectionFeedback(base).correction).toBeNull();
        expect(
          buildCorrectionFeedback({
            ...base,
            openWriting: true,
            source: "human",
            correction: "Reviewed",
          }).correction,
        ).toBe("Reviewed");
        expect(
          buildCorrectionFeedback({
            ...base,
            openWriting: true,
            verdict: "pass",
          }).correction,
        ).toBeNull();
      },
    );
  });
}
test("a local suggestion preserves unrelated wording and punctuation, including repeated edits", () => {
  const response = "I bought a apple!\nShe have an umbrella. She have a car.";
  const result = buildCorrectionFeedback({
    response,
    language: "en",
    verdict: "not_assessed",
    openWriting: true,
  });
  expect(result.correction).toBe(
    "I bought an apple!\nShe has an umbrella. She has a car.",
  );
  expect(result.points).toHaveLength(3);
});
test("no speculative rewrite of names, quotations, links, subjunctives, ambiguous or incomplete phrases", () => {
  const cases = {
    en: [
      "They demanded that she go to school.",
      "He and she work here.",
      "She can saw wood.",
      "I look forward to spring.",
      "Despite appearances, we agree.",
      "Had I known about the risk, I would have stayed.",
      "'She have a bike' was the example.",
      "I said, “He don't work here.”",
      "You can drink water.",
      "She may work late.",
      "She can speaksEnglish.",
      "She have a bike. https://example.com",
      "I insisted that he do not leave.",
      "She read the book yesterday.",
    ],
    de: [
      "Wenn ich gehe, komme ich wieder.",
      "Ich sehe ein Haus.",
      "Ich kann gut gehen.",
      "Ich weiß, dass wir handeln sollten.",
      "Ich hoffe, dass wir bald kommen können.",
      "Ich bin nicht sicher, ob sie arbeiten.",
      "Hätte ich früher gearbeitet, wäre ich jetzt fertig.",
      "Heute arbeite ich.",
      "Ich und du gehen zusammen.",
      "Das Beispiel lautet „Heute ich lerne Deutsch.“",
      "Ich gehe mit ihr.",
      "Morgen kann ich gehen.",
    ],
  };
  for (const language of ["en", "de"] as const)
    for (const response of cases[language])
      expect(
        buildCorrectionFeedback({
          response,
          language,
          verdict: "not_assessed",
          openWriting: true,
        }).correction,
        response,
      ).toBeNull();
});
test("common beginner forms are also recognised", () => {
  for (const [language, response, expected] of [
    ["en", "She go to school.", "She goes to school."],
    ["en", "He work every day.", "He works every day."],
    ["en", "She do not understand.", "She does not understand."],
    ["de", "Ich gehen zur Schule.", "Ich gehe zur Schule."],
    ["de", "Ich hat Zeit.", "Ich habe Zeit."],
    ["de", "Ich habe ein Hund.", "Ich habe einen Hund."],
    ["de", "Ich kann gehe.", "Ich kann gehen."],
  ] as const) {
    expect(
      buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
      }).correction,
      response,
    ).toBe(expected);
  }
});

test("local explanations add one independent example and never suggest partial repairs when subject and verb conflict", () => {
  const report = buildCorrectionFeedback({
    language: "de",
    response: "Ich gehen zur Schule.",
    openWriting: true,
    verdict: "not_assessed",
  });
  expect(renderCorrectionFeedback(report)).toContain("Ich wohne in Berlin.");
  expect(
    renderCorrectionFeedback(report)
      .replace(/<[^>]*>/gu, "")
      .split(report.points[0]!.explanation),
  ).toHaveLength(2);
  // hätte needs two changes: the person of wir and the verb sein. Only the
  // finished form is shown, with a reason for each of them.
  for (const [response, correction] of [
    [
      "Hätte wir früher angekommen, hätten wir den Zug erreicht.",
      "Wären wir früher angekommen, hätten wir den Zug erreicht.",
    ],
    [
      "Hättest ich früher angekommen, hätte ich den Zug erreicht.",
      "Wäre ich früher angekommen, hätte ich den Zug erreicht.",
    ],
  ] as const) {
    const repaired = buildCorrectionFeedback({
      response,
      language: "de",
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(repaired.correction).toBe(correction);
    expect(repaired.points).toHaveLength(1);
    expect(repaired.points[0]!.explanation.split(". ").length).toBeGreaterThan(
      1,
    );
  }
});

test("basic agreement and unambiguous perfect forms work without guessing at homographs or the subjunctive", () => {
  for (const [language, response, expected] of [
    ["en", "I goes to school.", "I go to school."],
    ["en", "They is happy.", "They are happy."],
    ["en", "She are at work.", "She is at work."],
    ["en", "I are here.", "I am here."],
    ["en", "You was at home.", "You were at home."],
    ["en", "I have went to school.", "I have gone to school."],
    ["en", "She has took a train.", "She has taken a train."],
    ["en", "She has wrote a letter.", "She has written a letter."],
    ["en", "I am agree with you.", "I agree with you."],
    ["en", "They works together.", "They work together."],
    ["de", "Wir ist müde.", "Wir sind müde."],
    ["de", "Du ist nett.", "Du bist nett."],
    ["de", "Er gehen heute zur Schule.", "Er geht heute zur Schule."],
    ["de", "Wir hat Zeit.", "Wir haben Zeit."],
    ["de", "Wir geht nach Hause.", "Wir gehen nach Hause."],
    ["de", "Ich bin einen Fehler gemacht.", "Ich habe einen Fehler gemacht."],
  ] as const) {
    const review = (text: string) =>
      buildCorrectionFeedback({
        language,
        response: text,
        openWriting: true,
        verdict: "not_assessed",
      });
    expect(review(response).correction, response).toBe(expected);
    expect(review(expected).correction).toBeNull();
  }
  for (const [language, texts] of [
    [
      "en",
      [
        "We have saw blades.",
        "I have broke friends.",
        "I have spoke wheels.",
        "She has left.",
        "I have written a letter.",
        "They were happy.",
        "They have read the book.",
        "If she were here, we could start.",
        "I insist that he be here.",
        "You have made a mistake.",
      ],
    ],
    [
      "de",
      [
        "Er habe keine Zeit.",
        "Sie gehen nach Hause.",
        "Sie geht nach Hause.",
        "Er sei müde.",
        "Wir sind für diese Arbeit gemacht.",
        "Ich bin heute fertig geworden.",
        "Er würde gern kommen.",
        "Ihr habt Zeit.",
      ],
    ],
  ] as const)
    for (const response of texts)
      expect(writingIssues(response, language), response).toEqual([]);
});

test("inverted conditions match a whole verb, never a prefix of an already valid participle", () => {
  const valid =
    "Had we chosen another supplier, we might have avoided the delay.";
  expect(writingIssues(valid, "en")).toEqual([]);
  expect(
    writingIssues(
      "Had we chosenSomething, we might have avoided the delay.",
      "en",
    ),
  ).toEqual([]);
  const suggested = buildCorrectionFeedback({
    language: "en",
    response: "Had we chose another supplier, we might have avoided the delay.",
    openWriting: true,
    verdict: "not_assessed",
  });
  expect(suggested.correction).toBe(valid);
});
