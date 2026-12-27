import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

for (const draft of [
  "Anna, my brother, and my sister work in a hospital.",
  "The manager, the director, and my mother travel to Berlin every week.",
  "If I had known he was here I would have left.",
  "When I found out he was ill I left early.",
  "When I heard she was waiting I called her.",
]) {
  test("preserve coordinated heads and nested complements / " + draft, () => {
    expect(review("en", draft).correction).toBeNull();
  });
}

function review(language: "de" | "en", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
}

test("a comma anchored on either side of the same gap is one correction", () => {
  const out = review("de", "Ich habe keine Zeit um zu kochen.");
  expect(out.correction).toBe("Ich habe keine Zeit, um zu kochen.");
  expect(out.points).toHaveLength(1);
});

for (const [language, draft, reference] of [
  [
    "en",
    "We arrived to the museum before lunch and arrived to the airport at noon.",
    "We arrived at the museum before lunch and arrived at the airport at noon.",
  ],
  [
    "en",
    "My sister work at a hospital, but my brother drive to college every morning.",
    "My sister works at a hospital, but my brother drives to college every morning.",
  ],
  [
    "en",
    "She is interested in play chess and he is interested in learn German.",
    "She is interested in playing chess and he is interested in learning German.",
  ],
  [
    "de",
    "Ich besuche meine Bruder, weil ich habe heute Zeit.",
    "Ich besuche meinen Bruder, weil ich heute Zeit habe.",
  ],
  [
    "de",
    "Wir haben gestern eine Pizza geesst und er ist nach Hause gefahrt.",
    "Wir haben gestern eine Pizza gegessen und er ist nach Hause gefahren.",
  ],
  [
    "de",
    "Ich versuche, früher zu aufstehen, aber sie versucht, mich zu anrufen.",
    "Ich versuche, früher aufzustehen, aber sie versucht, mich anzurufen.",
  ],
  [
    "de",
    "Ich weiß nicht, wann kommt der Bus, aber ich weiß, wo arbeitet deine Schwester.",
    "Ich weiß nicht, wann der Bus kommt, aber ich weiß, wo deine Schwester arbeitet.",
  ],
  ["de", "Ich gebe den Kind den Kuchen.", "Ich gebe dem Kind den Kuchen."],
  [
    "de",
    "Ich zeige den Kind meinen Wagen.",
    "Ich zeige dem Kind meinen Wagen.",
  ],
] as const) {
  test("connected draft / " + draft, () => {
    const out = review(language, draft);
    expect(out.verdict).toBe("not_assessed");
    expect(out.response).toBe(draft);
    expect(out.correction).toBe(reference);
    expect(review(language, reference).correction).toBeNull();
    expect(out.points.length).toBeGreaterThanOrEqual(
      draft.includes("Kind") ? 1 : 2,
    );
    for (const p of out.points) {
      expect(draft).toContain(p.original);
      expect(p.explanation).toMatch(/\p{Script=Arabic}/u);
    }
  });
}

for (const draft of [
  "Shot peening improves the strength of the metal.",
  "The band started gigging in local clubs.",
  "An Olympic medallist spoke at the school.",
  "We use a ticker to display prices during trading.",
  "They are scrapping the proposed timetable.",
  "The comune is responsible for local roads.",
  "The teacher and my sister work at the same hospital.",
  "I would like to know when the train leaves and where the bus stops.",
  "They arrived to meet our team and arrived to see the show.",
  "I watched my father and my brother drive away.",
  "They asked that my mother and my father stay home.",
  "Her brother and my cousin work together.",
])
  test("preserve valid English / " + draft, () =>
    expect(review("en", draft).correction).toBeNull(),
  );

for (const draft of [
  "Ich zeige den Hund meinen Freunden.",
  "Ich weiß, dass er heute mitkommt und sie morgen fährt.",
  "Der Mann, den wir gestern getroffen haben, war sehr nett.",
  "Sie schenkt den Kindern einen Kuchen.",
  "Ich lese das Buch, weil es mir gefällt.",
])
  test("preserve valid German / " + draft, () =>
    expect(review("de", draft).correction).toBeNull(),
  );
