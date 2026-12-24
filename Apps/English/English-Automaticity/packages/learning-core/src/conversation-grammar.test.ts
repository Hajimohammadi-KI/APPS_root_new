import { describe, expect, test } from "bun:test";
import { compatibleQuestionEdit } from "./conversation-grammar";
import { buildCorrectionFeedback } from "./correction-feedback";

const repairs = {
  en: [
    ["Can she helps me?", "Can she help me?"],
    ["Why does she works here?", "Why does she work here?"],
    ["Can you tells me the time?", "Can you tell me the time?"],
    ["What time does the meeting starts?", "What time does the meeting start?"],
    ["I don't know how can she helps us.", "I don't know how she can help us."],
    [
      "Do you know where can I buys a ticket?",
      "Do you know where I can buy a ticket?",
    ],
    [
      "Can you tell me how do I get to the station?",
      "Can you tell me how I get to the station?",
    ],
    [
      "Do you know when does the bus leaves?",
      "Do you know when the bus leaves?",
    ],
    [
      "Could you tell me where is the station?",
      "Could you tell me where the station is?",
    ],
    [
      "Do you know when is the next train?",
      "Do you know when the next train is?",
    ],
    ["Where can I buys a ticket?", "Where can I buy a ticket?"],
    ["Could you please tells me the way?", "Could you please tell me the way?"],
    ["Do you know how she can helps us?", "Do you know how she can help us?"],
  ],
  de: [
    [
      "Kannst du mir sagen, wo ist der Bahnhof?",
      "Kannst du mir sagen, wo der Bahnhof ist?",
    ],
    ["Weißt du, wann kommt der Bus?", "Weißt du, wann der Bus kommt?"],
    [
      "Weißt du, wo kann ich ein Ticket kaufen?",
      "Weißt du, wo ich ein Ticket kaufen kann?",
    ],
    [
      "Können Sie mir sagen, wie komme ich zum Bahnhof?",
      "Können Sie mir sagen, wie ich zum Bahnhof komme?",
    ],
    ["Kannst du mir hilfst?", "Kannst du mir helfen?"],
    [
      "Können Sie mir sagen, wann fängt der Kurs an?",
      "Können Sie mir sagen, wann der Kurs anfängt?",
    ],
    ["Wissen Sie, wann fährt der Zug ab?", "Wissen Sie, wann der Zug abfährt?"],
    ["Weißt du, ob kann er kommen?", "Weißt du, ob er kommen kann?"],
    ["Weißt du, was soll ich machen?", "Weißt du, was ich machen soll?"],
    ["Kannst du mir bitte helfe?", "Kannst du mir bitte helfen?"],
    [
      "Weißt du, wann beginnt die Sitzung?",
      "Weißt du, wann die Sitzung beginnt?",
    ],
    [
      "Weißt du, wo ich kann eine Fahrkarte kaufen?",
      "Weißt du, wo ich eine Fahrkarte kaufen kann?",
    ],
  ],
} as const;
const alternatives = {
  en: [
    "Where is the station?",
    "Could you tell me where the station is?",
    "Who can help me?",
    "Where can I buy a ticket?",
    "Where do you work?",
    "Can you tell me where you work?",
    "Could you tell me where the bus stops?",
    "How can she help us?",
    "Can you help me, please?",
    "Where is it?",
    "Can she?",
    "Do you know who can help us?",
    "Could you tell me, where is the station?",
    "Do you know? Where is the station?",
    "I asked, “Where is the station?”",
    "Can she help me or should I call someone else?",
    "I know how she can help me.",
  ],
  de: [
    "Wo ist der Bahnhof?",
    "Wo finde ich den Bahnhof?",
    "Wo kann ich eine Fahrkarte kaufen?",
    "Wissen Sie, wo ich eine Fahrkarte kaufen kann?",
    "Wann kommt der Bus?",
    "Kannst du mir helfen?",
    "Können Sie mir bitte helfen?",
    "Wann fährt der Zug ab?",
    "Weißt du, wann der Bus kommt?",
    "Ich weiß, wo der Bahnhof ist.",
    "Weißt du, wer mir helfen kann?",
    "Kannst du?",
    "Kannst du mir sagen: Wo ist der Bahnhof?",
    "Er fragte: „Wo ist der Bahnhof?“",
    "Wann fängt der Kurs an?",
    "Kannst du mir sagen, wo die Busse halten?",
  ],
};
const ambiguous = {
  en: [
    "Do you know where is they going?",
    "Can you tell me where is they going?",
    "I don't know how can she helps.",
    "Do you know where are he?",
    "Do you know where can I buys?",
    "I wonder where can she buys a book.",
  ],
  de: [
    "Ich weiß nicht, wann kommt wir.",
    "Ich weiß nicht, wo kann ich kauft.",
    "Ich weiß nicht, wann kommt du.",
    "Ich weiß nicht, wo kannst ich kaufen.",
    "Ich weiß nicht, wann kann er kommt.",
    "Ich weiß nicht, wo ist wir heute.",
  ],
};

for (const language of ["en", "de"] as const) {
  const check = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
  describe(language + " conversational constraints", () => {
    for (const [draft, expected] of repairs[language]) {
      test(draft, () => {
        const result = check(draft);
        expect(result.correction).toBe(expected);
        expect(result.verdict).toBe("not_assessed");
        expect(result.source).toBe("bounded");
        expect(result.points[0]?.explanation).toMatch(/\p{Script=Arabic}/u);
        expect(check(expected).correction).toBeNull();
      });
    }
    for (const draft of [...alternatives[language], ...ambiguous[language]]) {
      test("no invented rewrite: " + draft, () => {
        const result = check(draft);
        expect(result.correction).toBeNull();
        expect(result.verdict).toBe("not_assessed");
        expect(result.points).toHaveLength(0);
      });
    }
  });
}

const cleanQuestions = {
  en: [
    "Do you know if she can bring the report?",
    "Do you know if she will need help?",
    "Do you know when I should feed the cat?",
    "Do you know if I can sing today?",
    "Do you know when I should read the report?",
    "Where are the bus stops?",
    "Do the bus drivers work here?",
    "Where are the train stations?",
    "Are he and his wife joining us?",
    "Were it not for the rain, we would go.",
    "Do you know where the ticket offices are?",
    "Who knows where the bus stops?",
    "Can you help me, please?",
    "Could you tell me what she can do?",
    "I wonder what she can help me with.",
  ],
  de: [
    "Weißt du, wo ihr Hund ist?",
    "Wo ist ihr Ticket?",
    "Weißt du, wann der Bus und der Zug kommen?",
    "Weißt du, wann wir kommen können?",
    "Weißt du, wie sie uns helfen kann?",
    "Wissen Sie, wann der Kurs anfängt?",
    "Wo wohnt ihr jetzt?",
    "Wo ist Ihr Büro?",
  ],
};
const unsafeDrafts = {
  en: [
    "I can sends me the report.",
    "I can helps me.",
    "We can calls us later.",
    "Can you sends you the report?",
    "Do you know where is they now working?",
    "Please tell me where can she goes.",
    "Hi. Do you know where is they going?",
    "Do you know where is they going? I need help.",
    "Can you tell me how can she speaks English?",
    "Do you know where can she goes?",
    "Do you know when can she studies tomorrow?",
    "I wonder what can she help me.",
    "Do you know how do I get to airport?",
    "Do you know how can she explained it?",
  ],
  de: [
    "Weißt du, wo ist sie zum Bahnhof?",
    "Kannst du mir sagen, wo ist der Bus zur Schule?",
    "Hallo. Ich weiß nicht, wann kommt wir.",
    "Ich weiß nicht, wann kommt wir. Danke.",
    "Ich weiß nicht, wann kann er spielt.",
    "Weißt du, was kann ich ein Ticket kaufen?",
    "Weißt du, wo fängt der Kurs heute?",
  ],
};
for (const language of ["en", "de"] as const) {
  const check = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
  for (const draft of cleanQuestions[language])
    test("preserve the complete subject: " + draft, () => {
      const result = check(draft);
      expect(result.correction).toBeNull();
      expect(result.draftHint).toBeUndefined();
    });
  for (const draft of unsafeDrafts[language])
    test("no partial clause repair: " + draft, () => {
      expect(check(draft).correction).toBeNull();
    });
}
test("a greeting, a second turn or a shifted boundary cannot hide an invalid rewrite", () => {
  for (const [a, b] of [
    ["Where is the station? Thank you.", "Where the station is? Thank you."],
    ["Hi! Where is the station?", "Hi! Where the station is?"],
    ["Hallo. Wo ist der Bahnhof?", "Hallo. Wo der Bahnhof ist?"],
    ["Hi! Where is the station?", "Hi where the station is?"],
    ["Where is the station? Thank you.", "Where the station is thank you."],
  ] as const)
    expect(compatibleQuestionEdit(a, b)).toBe(false);
  expect(
    compatibleQuestionEdit("Hi! Can she helps me?", "Hi! Can she help me?"),
  ).toBe(true);
  expect(
    compatibleQuestionEdit(
      "Wo ist der Bahnhof? Ich lerne Detsch.",
      "Wo ist der Bahnhof? Ich lerne Deutsch.",
    ),
  ).toBe(true);
});

const messages = {
  en: [
    ["Can you sends me the report?", "Can you send me the report?"],
    ["Can you calls me later?", "Can you call me later?"],
    ["I could tells you the way.", "I could tell you the way."],
    [
      "Could you please sends us the file?",
      "Could you please send us the file?",
    ],
    ["We can talks tomorrow.", "We can talk tomorrow."],
    ["Can I asks you something?", "Can I ask you something?"],
    ["Can you asks her?", "Can you ask her?"],
  ],
  de: [
    ["Ich kann dir helfe.", "Ich kann dir helfen."],
    ["Er kann mir hilft.", "Er kann mir helfen."],
    ["Ich kann eine Fahrkarte kaufe.", "Ich kann eine Fahrkarte kaufen."],
    ["Du kannst mir morgen hilfst.", "Du kannst mir morgen helfen."],
    ["Ich kann dich später anrufe.", "Ich kann dich später anrufen."],
    ["Du kannst mir die Datei schickst.", "Du kannst mir die Datei schicken."],
    ["Ich kann dir den Bericht schicke.", "Ich kann dir den Bericht schicken."],
    ["Ich kann dir das erkläre.", "Ich kann dir das erklären."],
    ["Kannst du mir das erklärst?", "Kannst du mir das erklären?"],
    [
      "Könnten Sie mir bitte die Datei schicken?",
      "Könnten Sie mir bitte die Datei schicken?",
    ],
    ["Ich möchte ein Ticket kaufe.", "Ich möchte ein Ticket kaufen."],
  ],
} as const;
// Questions and responses share the same complement and can differ
// in both subject and word order. Neither form proves conversational mastery.
for (const language of ["en", "de"] as const) {
  for (const [draft, expected] of messages[language])
    test("request or reply: " + draft, () => {
      for (const supportLanguage of ["fa", "en", "de"] as const) {
        const check = (response: string) =>
          buildCorrectionFeedback({
            language,
            response,
            openWriting: true,
            verdict: "not_assessed",
            supportLanguage,
          });
        const result = check(draft);
        expect(result.correction).toBe(draft === expected ? null : expected);
        expect(result.verdict).toBe("not_assessed");
        expect(check(expected).correction).toBeNull();
        expect(check(expected).draftHint).toBeUndefined();
      }
    });
}
