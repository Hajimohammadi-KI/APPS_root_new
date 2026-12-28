import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { detectTextLanguage } from "./language";

for (const draft of [
  "Die Kidner spielen draußen.",
  "Der Zug kommt funf Minuten später.",
  "Die another day.",
  "Die",
  "Mir",
  "Unknown Placeholder",
  "Die Frau works with the team.",
  "Die Sonne und ماه",
])
  test("keep sparse or mixed evidence uncertain / " + draft, () =>
    expect(detectTextLanguage(draft)).not.toBe("de"),
  );

const check = (language: "en" | "de", response: string) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
for (const draft of [
  "Ich freue mich, weil mein Bruder und meine Schwester heute kommen.",
  "Der Kurs beginnt, wenn der Lehrer und die Schüler da sind.",
  "Die Kinder hat meine Mutter betreut.",
  "Die Kinder hat Peter gesehen.",
  "Ich weiß, dass das Problem viele Menschen haben.",
  "Mit zwei Praktika fand ich schnell Arbeit.",
  "Ich reise mit zwei Visa.",
  "Die Kinder hat gestern mein Bruder abgeholt.",
  "Die Kinder, die das Fenster geöffnet haben, sind im Garten.",
  "Die Frau, die meine Kinder gesehen hat, wohnt hier.",
  "Der Kollege, der die Kinder gesehen hat, arbeitet hier.",
  "Die Leute, die das Buch gelesen haben, sind begeistert.",
  "Ich hoffe, dass ich dort viel lernen, aber auch etwas beitragen kann.",
  "Sie sagt, dass er die Formulare prüfen, dann ausfüllen und mitbringen wird.",
  "Er erklärt, dass ich früher gehen, aber am Samstag arbeiten muss.",
])
  test("preserve alternative German readings / " + draft, () =>
    expect(check("de", draft).correction).toBeNull(),
  );
for (const draft of [
  "I wish I were at home, but I have to work.",
  "The house I went to had a pool.",
  "We go to shows every month.",
  "They went to paid work.",
  "The room we came to had a desk.",
  "They went to see the show.",
  "I wish that she were here.",
  "I went to work before the rain started.",
  "Do the phone calls cost extra?",
  "Have the price changes been confirmed?",
  "Do the student passes for this bus still work?",
  "Did the phone calls help?",
])
  test("preserve alternative English readings / " + draft, () =>
    expect(check("en", draft).correction).toBeNull(),
  );
for (const [lang, draft, expected] of [
  [
    "de",
    "Ich bleibe zu Hause, weil ich habe kein Zeit.",
    "Ich bleibe zu Hause, weil ich keine Zeit habe.",
  ],
  [
    "de",
    "Sie sagt, dass sie hat eine Problem.",
    "Sie sagt, dass sie ein Problem hat.",
  ],
  [
    "de",
    "Wir fahren mit den Zug, weil wir haben kein Auto.",
    "Wir fahren mit dem Zug, weil wir kein Auto haben.",
  ],
  [
    "de",
    "Ich komme später, weil ich habe den Bus verpasst.",
    "Ich komme später, weil ich den Bus verpasst habe.",
  ],
  [
    "de",
    "Ich war nervös, weil ich hatte meine Schlüssel vergessen.",
    "Ich war nervös, weil ich meine Schlüssel vergessen hatte.",
  ],
  [
    "de",
    "Ich weiß nicht, wo ist mein Schlüssel.",
    "Ich weiß nicht, wo mein Schlüssel ist.",
  ],
  [
    "de",
    "Weißt du, wann ist der nächste Termin?",
    "Weißt du, wann der nächste Termin ist?",
  ],
  [
    "de",
    "Ich glaube, dass er hat noch nie in Berlin gearbeitet.",
    "Ich glaube, dass er noch nie in Berlin gearbeitet hat.",
  ],
  [
    "en",
    "I had to went to the bank because they lost the form.",
    "I had to go to the bank because they lost the form.",
  ],
  [
    "en",
    "He didn't knew that we had to paid online.",
    "He didn't know that we had to pay online.",
  ],
  [
    "en",
    "We weren't able to joined the workshop, but we hope to attend tomorrow.",
    "We weren't able to join the workshop, but we hope to attend tomorrow.",
  ],
  [
    "en",
    "Please let us to know when you can come.",
    "Please let us know when you can come.",
  ],
  [
    "en",
    "Would you mind to send me a new copy?",
    "Would you mind sending me a new copy?",
  ],
  [
    "en",
    "Would you mind to close the door?",
    "Would you mind closing the door?",
  ],
  [
    "en",
    "You must to submit the report before you leave.",
    "You must submit the report before you leave.",
  ],
  [
    "en",
    "We wanted to booked a table, but we forgot to called the restaurant.",
    "We wanted to book a table, but we forgot to call the restaurant.",
  ],
] as const)
  test("combine dependent edits / " + draft, () => {
    const first = check(lang, draft);
    expect(first.verdict).toBe("not_assessed");
    expect(first.response).toBe(draft);
    expect(first.correction).toBe(expected);
    expect(check(lang, expected).correction).toBeNull();
    expect(first.points.length).toBeGreaterThan(0);
  });
for (const [lang, rows] of [
  [
    "en",
    [
      "We look forward to working with the team.",
      "I object to paid leave being described as a gift.",
      "It was hard to believe that the shop had closed.",
      "You should have told me how to get there.",
      "The files were sent to trained staff.",
      "The project is open to registered students.",
      "They decided to leave before the storm.",
      "Please let us in to see the manager.",
    ],
  ],
  [
    "de",
    [
      "Wir haben die Rechnung bezahlt, weil wir sie geprüft haben.",
      "Sie weiß nicht, wo die Tasche ist.",
      "Nachdem wir den Raum verlassen hatten, ging das Licht aus.",
      "Ich weiß, wo wir sind.",
      "Ich bin nicht sicher, ob sie den Zug genommen hat.",
      "Weil ich meine Familie liebe, bleibe ich hier.",
      "Das Buch, das ich gestern gekauft habe, ist sehr gut.",
    ],
  ],
] as const)
  for (const text of rows)
    test("preserve clause / " + text, () =>
      expect(check(lang, text).correction).toBeNull(),
    );
