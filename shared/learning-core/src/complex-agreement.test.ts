import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Check the public advisory path, including the final conflict filters. A test of
// an isolated parser could pass while a different rule still changed the answer.
function feedback(language: "en" | "de", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    supportLanguage: "fa",
    openWriting: true,
    verdict: "not_assessed",
  });
}

// Newly observed misses in the development sample. Keep the unmodified
// comparator, wording, and neighboring noun modifiers in the controls below.
test("R35 count phrases, comparative complements and German inflection", () => {
  for (const [language, original, from, to] of [
    [
      "en",
      "We received three separate invoice after the conference ended.",
      "invoice",
      "invoices",
    ],
    [
      "en",
      "The panel proposed several alternative solution to the transport problem.",
      "solution",
      "solutions",
    ],
    [
      "en",
      "The revised model rests on two incompatible assumption about causation.",
      "assumption",
      "assumptions",
    ],
    [
      "en",
      "The second explanation was more clearer than the first one.",
      "more clearer",
      "clearer",
    ],
    [
      "en",
      "Of the two methods, this one seems more reliable as the other.",
      "as the other",
      "than the other",
    ],
    [
      "en",
      "The change was far more significant that the authors had anticipated.",
      "that the authors",
      "than the authors",
    ],
    [
      "de",
      "Mit den wichtig Unterlagen konnte sie den Antrag rechtzeitig stellen.",
      "wichtig",
      "wichtigen",
    ],
    [
      "de",
      "Der Zusammenhang zwischen Ursache und Wirkung bleiben umstritten.",
      "bleiben",
      "bleibt",
    ],
    [
      "de",
      "Trotz der wirtschaftlich Schwierigkeiten wurde das Projekt fortgesetzt.",
      "wirtschaftlich",
      "wirtschaftlichen",
    ],
    [
      "de",
      "Trotz des erheblichen Einfluss der Medien blieb das Ergebnis unverändert.",
      "Einfluss",
      "Einflusses",
    ],
  ] as const) {
    const expected = original.replace(from, to),
      result = feedback(language, original);
    expect(result.correction, original).toBe(expected);
    expect(result.response).toBe(original);
    expect(result.verdict).toBe("not_assessed");
    expect(feedback(language, expected).correction, expected).toBeNull();
  }
});

// Distinguish a count noun from a compound modifier, and a comparison
// from a role or an entire subject clause. No raw suffix replacement.
test("R35 preserves compounds, names and valid comparative readings", () => {
  for (const [language, texts] of [
    [
      "en",
      [
        "We received three separate invoice numbers yesterday.",
        "Two alternative solution providers responded.",
        "There were three study groups.",
        "The system is more reliable as a backup.",
        "It was more important that they had agreed.",
        "I would like more detailed reports than last year.",
        "The two-year study was completed in May.",
        "The two review panels met at noon.",
        "The team needs more experienced staff.",
        "We were more surprised that the authors had agreed.",
        "The investigator copied “three separate invoice” from the original form.",
      ],
    ],
    [
      "de",
      [
        "Mit den wirtschaftlich erfolgreichen Firmen sprach sie zuerst.",
        "Trotz der wirtschaftlich schwierigen Lage stiegen die Umsätze.",
        "Der Zusammenhang zwischen Kosten und Nutzen bleibt umstritten.",
        "Die Unterschiede zwischen Stadt und Land sind deutlich.",
        "Die Ergebnisse des Projekts hat die Leiterin bestätigt.",
        "Die Zahl der Anträge und die Dauer der Verfahren sind noch unklar.",
      ],
    ],
  ] as const)
    for (const text of texts)
      expect(feedback(language, text).correction, text).toBeNull();
});

// A noun can look exactly like a base verb. Line wrapping cannot detach a
// mandative or an irrealis clause from the verb that licenses it.
test("R35 nominal modifiers and line breaks do not license a new finite verb", () => {
  for (const text of [
    "The price increase was unexpected.",
    "The study support group meets on Tuesday.",
    "The research policy changes were popular.",
    "I wish\nthe result of the study were different.",
    "I recommend that\nthe proposal remain confidential.",
    "One of the people who live there is a close friend of mine.",
    "The findings may suggest that the decision be reviewed.",
    "The price of the shares and the cost of the insurance have increased.",
  ])
    expect(feedback("en", text).correction, text).toBeNull();
  // The head "one" can govern a matrix verb beyond the plural complement,
  // but does not govern a relative's own verb ("people who live").
  expect(
    feedback("en", "One of the conclusions of the study were surprising.")
      .correction,
  ).toBe("One of the conclusions of the study was surprising.");
});

// Each minimal pair is also a negative control. A grammatical version must
// never receive the reverse suggestion, or a score for matching the example.
const pairs = [
  [
    "en",
    "The quality of the reports submitted by the two reviewers are improving.",
    "are",
    "is",
  ],
  [
    "en",
    "The reports, which the editor had requested, was published without comment.",
    "was",
    "were",
  ],
  [
    "en",
    "The findings of the study, despite the limited sample, suggests otherwise.",
    "suggests",
    "suggest",
  ],
  [
    "en",
    "The effect of the changes that were introduced last June are still unclear.",
    "are",
    "is",
  ],
  [
    "en",
    "The question of whether the figures are reliable remain open.",
    "remain",
    "remains",
  ],
  [
    "en",
    "The results of the latest survey shows that the policy is unpopular.",
    "shows",
    "show",
  ],
  [
    "en",
    "The number of students who need more time have increased since March.",
    "have",
    "has",
  ],
  [
    "en",
    "A number of students who need more time has applied for an extension.",
    "has",
    "have",
  ],
  [
    "en",
    "Although the evidence is limited, the conclusions of the report seems plausible.",
    "seems",
    "seem",
  ],
  [
    "en",
    "The proposals, which the committee has already considered, remains on the table.",
    "remains",
    "remain",
  ],
  [
    "de",
    "Die Ergebnisse der Studie ist noch nicht veröffentlicht worden.",
    "ist",
    "sind",
  ],
  [
    "de",
    "Der Einfluss der neuen Maßnahmen auf die Preise sind schwer zu beurteilen.",
    "sind",
    "ist",
  ],
  [
    "de",
    "Die Annahme, dass er die Berichte gelesen habe, bleiben unbewiesen.",
    "bleiben",
    "bleibt",
  ],
  [
    "de",
    "Die Ergebnisse, die wir gestern vorgestellt haben, ist noch vorläufig.",
    "ist",
    "sind",
  ],
  [
    "de",
    "Die Frage, ob die Maßnahmen wirksam sind, bleiben offen.",
    "bleiben",
    "bleibt",
  ],
  [
    "de",
    "Die Auswirkungen des Beschlusses bleibt abzuwarten.",
    "bleibt",
    "bleiben",
  ],
  ["de", "Die Folgen der Entscheidung war zunächst unklar.", "war", "waren"],
  [
    "de",
    "Die Zahl der Anträge haben sich in den vergangenen Jahren verdoppelt.",
    "haben",
    "hat",
  ],
  [
    "de",
    "Trotz der schwierig Bedingungen konnten wir die Studie abschließen.",
    "schwierig",
    "schwierigen",
  ],
  [
    "de",
    "Mit den neu Erkenntnissen lässt sich die Frage besser beantworten.",
    "neu",
    "neuen",
  ],
  [
    "de",
    "Wegen des neuen Gesetz müssen die Unterlagen aktualisiert werden.",
    "Gesetz",
    "Gesetzes",
  ],
] as const;
for (const [lang, original, from, to] of pairs)
  test("R35 ungraded writing · " + original, () => {
    const result = feedback(lang, original);
    const target = original.replace(" " + from + " ", " " + to + " ");
    expect(target).not.toBe(original);
    expect(result.verdict).toBe("not_assessed");
    expect(result.response).toBe(original);
    expect(result.correction).toBe(target);
    expect(result.points).toHaveLength(1);
    expect(result.points[0]?.explanation).toMatch(/\p{Script=Arabic}/u);
    expect(feedback(lang, target).correction).toBeNull();
    expect(
      buildCorrectionFeedback({
        language: lang,
        response: original,
        openWriting: false,
        verdict: "not_assessed",
      }).correction,
    ).toBeNull();
  });

// A number can be a pronoun followed by a verb. A contrast can also
// describe a role or open a content clause. No noun/than is implied.
test("R35 leaves nominal subjects, roles, and content clauses intact", () => {
  for (const source of [
    "Of the ten researchers, three report on transport policy.",
    "Two report for duty at six, and three report for duty at noon.",
    "Two request to be excused, while the others wait.",
    "Several question, quite reasonably, whether the figures are reliable.",
    "Of our analysts, two measure in inches and three measure in centimetres.",
    "Several argue for a freeze and two reason from precedent.",
    "We saw several report on the war.",
    "Several document their work, while two report on the results.",
    "Of the actors playing twin roles, he was more convincing as the other one.",
    "Nothing is more convincing that I expected, rather than knew, the outcome.",
    "It therefore seems more significant that they expected, rather than ruled out, a decline.",
    "The results show is on television tonight.",
  ]) {
    const result = feedback("en", source);
    expect(result.correction, source).toBeNull();
    expect(result.verdict).toBe("not_assessed");
    expect(result.response).toBe(source);
  }
});

// Keep unambiguous noun uses available, including irregular nominal endings.
test("R35 counts only a clear noun object or a noun with an adjective", () => {
  for (const [source, expected] of [
    [
      "They submitted two report for review.",
      "They submitted two reports for review.",
    ],
    [
      "We received several new request in March.",
      "We received several new requests in March.",
    ],
    [
      "The team compared two alternative hypothesis.",
      "The team compared two alternative hypotheses.",
    ],
  ]) {
    expect(feedback("en", source).correction, source).toBe(expected);
    expect(feedback("en", expected).correction, expected).toBeNull();
  }
});

// Applying by original offset must keep every other occurrence, number,
// whitespace character, letter and modal in a multi-sentence draft.
test("R35 edits the controlling clause, keeping all other text verbatim", () => {
  for (const [language, source, expected] of [
    [
      "en",
      "The conclusions of the report was unclear.\nThe evidence from two studies were inconclusive.",
      "The conclusions of the report were unclear.\nThe evidence from two studies was inconclusive.",
    ],
    [
      "de",
      "Die Ergebnisse der Untersuchung war eindeutig.  Die Ursache der Fehler waren unklar.",
      "Die Ergebnisse der Untersuchung waren eindeutig.  Die Ursache der Fehler war unklar.",
    ],
    [
      "en",
      "The result, which was checked twice in 2024, were unexpected.",
      "The result, which was checked twice in 2024, was unexpected.",
    ],
    [
      "de",
      "Die Frage, ob die Ergebnisse stimmen, bleiben vorerst offen.",
      "Die Frage, ob die Ergebnisse stimmen, bleibt vorerst offen.",
    ],
  ] as const) {
    const result = feedback(language, source);
    expect(result.correction, source).toBe(expected);
    expect(result.response).toBe(source);
    expect(result.verdict).toBe("not_assessed");
    expect(feedback(language, expected).correction).toBeNull();
  }
});

// Protect accepted alternatives, real quotation boundaries, fronted objects,
// predicates with a different grammatical number and ambiguous number readings.
test("R35 abstains when a nearby noun is not an unambiguous controller", () => {
  for (const [language, cases] of [
    [
      "en",
      [
        "The committee are divided on this issue.",
        "The data are incomplete, but the analysis is still sound.",
        "I recommend that the report remain confidential until the review is complete.",
        "The papers that the student was reading were written in 1999.",
        "The results of the survey and the interview were published.",
        "The quality of the reports and the consistency of the evidence are related.",
        "The number of patients is growing.",
        "It is essential that the results remain confidential.",
        "The price of the shares has doubled, but the dividends have fallen.",
        "The editor wrote, ‘The reports was delayed.’",
        "The reports, which I was told were missing, have arrived.",
        "The result of the study is that the volunteers have more time.",
        "The results of these studies may have been misinterpreted.",
      ],
    ],
    [
      "de",
      [
        "Die Ergebnisse hat er selbst geprüft.",
        "Die Ergebnisse der Studie hat die Vorsitzende persönlich geprüft.",
        "Die Ursache der Probleme sind die hohen Kosten.",
        "Die Frage ist, ob sich die Annahmen bestätigen lassen.",
        "Die Vorsitzende erklärte, die Maßnahme werde geprüft.",
        "Die Ergebnisse der Messung und die Kosten waren entscheidend.",
        "Die Frau, die gestern mit ihren Kindern kam, war müde.",
        "Mit den neu gewonnenen Erkenntnissen ändert sich vieles.",
        "Trotz der unerwartet hohen Kosten konnte er bleiben.",
        "Die Daten, die das Institut gestern veröffentlicht hat, sind noch unvollständig.",
        "Die Frage, ob die Ergebnisse stimmen, bleibt offen.",
        "Die Vorsitzende zitierte: „Die Gründe ist bekannt.“",
        "Die Unterlagen haben Sie bereits eingereicht.",
        "Die Teilnehmerin erklärte, die Ergebnisse seien gültig.",
      ],
    ],
  ] as const)
    for (const text of cases)
      expect(feedback(language, text).correction, text).toBeNull();
});
