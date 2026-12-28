import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const check = (language: "en" | "de", response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });

test("the end of von ... aus does not govern the next object", () => {
  expect(check("de", "Man sieht vom Bus aus das Hotel.").correction).toBeNull();
  expect(
    check("de", "Wir sehen von der Brücke aus das Museum.").correction,
  ).toBeNull();
});

for (const [lang, draft, expected] of [
  [
    "en",
    "When I arrived at the office I found a empty envelope.",
    "When I arrived at the office, I found an empty envelope.",
  ],
  [
    "en",
    "If the train is late we will miss the meeting.",
    "If the train is late, we will miss the meeting.",
  ],
  [
    "en",
    "While he was working from home he received a urgent call.",
    "While he was working from home, he received an urgent call.",
  ],
  [
    "en",
    "After my manager called I sent a updated copy.",
    "After my manager called, I sent an updated copy.",
  ],
  [
    "en",
    "On July 4, 2019 the council opened a new library.",
    "On July 4, 2019, the council opened a new library.",
  ],
  [
    "en",
    "By September 12, 2022 they had already received the permit.",
    "By September 12, 2022, they had already received the permit.",
  ],
  [
    "en",
    "She was an European researcher working at University of Oxford.",
    "She was a European researcher working at the University of Oxford.",
  ],
  [
    "en",
    "He graduated from University of Toronto in June.",
    "He graduated from the University of Toronto in June.",
  ],
  [
    "en",
    "i work with three people and i travel every day.",
    "I work with three people and I travel every day.",
  ],
  [
    "en",
    "They are the the only team still waiting.",
    "They are the only team still waiting.",
  ],
  [
    "en",
    "I need to to submit a copy of of the form.",
    "I need to submit a copy of the form.",
  ],
  [
    "de",
    "ich suche eine Wohnung weil ich in Berlin arbeite.",
    "Ich suche eine Wohnung, weil ich in Berlin arbeite.",
  ],
  ["de", "Kanst du mir bitte helfen.", "Kannst du mir bitte helfen."],
  ["de", "Wie geht es dir.", "Wie geht es dir?"],
  [
    "de",
    "Ich bin seit Montag in Berlin und Ich suche noch eine Wohnung.",
    "Ich bin seit Montag in Berlin und ich suche noch eine Wohnung.",
  ],
  [
    "de",
    "Ich weis nicht, ob ich kommen kann.",
    "Ich weiß nicht, ob ich kommen kann.",
  ],
  [
    "de",
    "Ich weiß nicht ob Ich Zeit habe.",
    "Ich weiß nicht, ob ich Zeit habe.",
  ],
] as const)
  test("connected sentences / " + draft, () => {
    const edited = check(lang, draft);
    expect(edited.response).toBe(draft);
    expect(edited.verdict).toBe("not_assessed");
    expect(edited.correction).toBe(expected);
    expect(check(lang, expected).correction).toBeNull();
    expect(edited.points.length).toBeGreaterThan(0);
    for (const point of edited.points)
      expect(point.explanation).toMatch(/\p{Script=Arabic}/u);
  });
for (const [lang, drafts] of [
  [
    "en",
    [
      "I knew that that report was old.",
      "I wish I had had more time.",
      "She is working at University College London.",
      "He graduated from the University of Toronto.",
      "If you know anyone who can drive me home, please call.",
      "This happened on March 2, 2024.",
      "When she arrived, she called me.",
      "The letter i is missing.",
      "We were in in-person training.",
      "It is an honour to be here.",
      "An EU official visited the centre.",
      "He works as a university lecturer.",
      "If I can help you I will.",
      "When he asked if I was free, I said yes.",
    ],
  ],
  [
    "de",
    [
      "Können wir uns einigen, dann machen wir weiter.",
      "Ich weiß nicht, wann der Zug fährt.",
      "Der Knast ist nicht weit von hier.",
      "Das Ich und das Es sind Begriffe der Psychoanalyse.",
      "Sie kennt die Frau, die die Wohnung gemietet hat.",
      "Ich weiß, dass ich heute später komme.",
      "Wie gut es hier riecht.",
      "Ich weiss nicht, wann er kommt.",
      "Schreib mir bitte, sobald du Zeit hast.",
      "Die Frage lautet, ob wir uns das leisten können.",
    ],
  ],
] as const)
  for (const text of drafts)
    test("preserve meaning / " + text, () =>
      expect(check(lang, text).correction).toBeNull(),
    );

test("an indirect request can end in a period", () => {
  expect(
    check("de", "Können Sie mir sagen, wann der Zug fährt.").correction,
  ).toBeNull();
});
for (const text of [
  "When I said he was tired, nobody believed me.",
  "When I arrived and he was still there, I was surprised.",
  "The library I went to to study was closed.",
  "This is the person I spoke to to resolve my issue.",
]) {
  test("preserve embedded boundaries / " + text, () =>
    expect(check("en", text).correction).toBeNull(),
  );
}
test("nominal Ich stays capitalized", () =>
  expect(
    check("de", "Es und Ich sind zentrale Begriffe der Psychoanalyse.")
      .correction,
  ).toBeNull());
for (const text of [
  "Sie will damit ihr Studium bezahlen.",
  "Ich kann damit ihr Problem lösen.",
  "Ich will damit ihr helfen.",
]) {
  test("preserve instrumental damit / " + text, () =>
    expect(check("de", text).correction).toBeNull(),
  );
}
for (const text of [
  "The class were talking when the bell rang.",
  "The class have completed the test, but they need more time.",
]) {
  test("preserve collective agreement / " + text, () =>
    expect(check("en", text).correction).toBeNull(),
  );
}
