import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const examples = {
  de: [
    [
      "Ich helfe, sobald ich bin zu Hause.",
      "Ich helfe, sobald ich zu Hause bin.",
    ],
    [
      "Ich gehe, bevor er kommt nach Hause.",
      "Ich gehe, bevor er nach Hause kommt.",
    ],
    [
      "Ich gehe ins Bett, nachdem ich habe gegessen.",
      "Ich gehe ins Bett, nachdem ich gegessen habe.",
    ],
    [
      "Ich bleibe hier, bis du kommst zurück.",
      "Ich bleibe hier, bis du zurückkommst.",
    ],
    [
      "Wir lernen, damit wir können die Prüfung bestehen.",
      "Wir lernen, damit wir die Prüfung bestehen können.",
    ],
    [
      "Ich weiß nicht, ob er kommt morgen.",
      "Ich weiß nicht, ob er morgen kommt.",
    ],
    [
      "Ich frage mich, wann du kommst nach Hause.",
      "Ich frage mich, wann du nach Hause kommst.",
    ],
    [
      "Das ist der Mann, der arbeitet in Berlin.",
      "Das ist der Mann, der in Berlin arbeitet.",
    ],
    [
      "Obwohl ich bin müde, ich gehe zur Arbeit.",
      "Obwohl ich müde bin, gehe ich zur Arbeit.",
    ],
    [
      "Wenn es regnet, ich bleibe zu Hause.",
      "Wenn es regnet, bleibe ich zu Hause.",
    ],
    ["Trotzdem ich gehe zur Schule.", "Trotzdem gehe ich zur Schule."],
    ["Außerdem wir lernen Deutsch.", "Außerdem lernen wir Deutsch."],
    ["Aus diesem Grund er bleibt hier.", "Aus diesem Grund bleibt er hier."],
    ["In Berlin ich wohne seit Mai.", "In Berlin wohne ich seit Mai."],
    [
      "Ich bin krank, deshalb ich bleibe zu Hause.",
      "Ich bin krank, deshalb bleibe ich zu Hause.",
    ],
    ["Ich gehe, denn ich müde bin.", "Ich gehe, denn ich bin müde."],
    ["Warum du lernst Deutsch?", "Warum lernst du Deutsch?"],
    ["Wann du kommst?", "Wann kommst du?"],
    [
      "Ich bleibe hier, solange ich habe Zeit.",
      "Ich bleibe hier, solange ich Zeit habe.",
    ],
    ["Falls du hast Zeit, ruf mich an.", "Falls du Zeit hast, ruf mich an."],
    ["Ich danke dir, dass du bist hier.", "Ich danke dir, dass du hier bist."],
    [
      "Ich bin froh, weil ich stehe früh auf.",
      "Ich bin froh, weil ich früh aufstehe.",
    ],
    [
      "Er sagt, dass er muss heute früh aufstehen.",
      "Er sagt, dass er heute früh aufstehen muss.",
    ],
    [
      "Je mehr ich übe, desto besser ich spreche Deutsch.",
      "Je mehr ich übe, desto besser spreche ich Deutsch.",
    ],
    [
      "Weil ich bin krank, bleibe ich zu Hause.",
      "Weil ich krank bin, bleibe ich zu Hause.",
    ],
    [
      "Er kommt nicht, weil er arbeiten müssen hat.",
      "Er kommt nicht, weil er hat arbeiten müssen.",
    ],
  ],
  en: [
    ["Never I have seen this before.", "Never have I seen this before."],
    ["Rarely she goes to the cinema.", "Rarely does she go to the cinema."],
    ["Seldom he visits us.", "Seldom does he visit us."],
    [
      "Not only she speaks English, but she also speaks German.",
      "Not only does she speak English, but she also speaks German.",
    ],
    [
      "Hardly we had arrived when it started to rain.",
      "Hardly had we arrived when it started to rain.",
    ],
    [
      "No sooner he had left than the phone rang.",
      "No sooner had he left than the phone rang.",
    ],
    [
      "Under no circumstances you should open the door.",
      "Under no circumstances should you open the door.",
    ],
    [
      "Only then I understood the problem.",
      "Only then did I understand the problem.",
    ],
    [
      "Only when she arrived I understood the problem.",
      "Only when she arrived did I understand the problem.",
    ],
    [
      "Not until he left I realized the truth.",
      "Not until he left did I realize the truth.",
    ],
    [
      "Only after the meeting we could talk.",
      "Only after the meeting could we talk.",
    ],
    [
      "I can't swim, and neither she can.",
      "I can't swim, and neither can she.",
    ],
    [
      "If had I known, I would have called.",
      "If I had known, I would have called.",
    ],
    ["If should you need help, call me.", "If you should need help, call me."],
    ["If were I you, I would stay.", "If I were you, I would stay."],
    ["I wonder whether is she ready.", "I wonder whether she is ready."],
    ["He asked why was I late.", "He asked why I was late."],
    [
      "Although was he tired, he kept working.",
      "Although he was tired, he kept working.",
    ],
    [
      "Because I was sick, stayed I home.",
      "Because I was sick, I stayed home.",
    ],
    ["Why you are late?", "Why are you late?"],
    ["Where she lives?", "Where does she live?"],
    [
      "Never before we had seen such a storm.",
      "Never before had we seen such a storm.",
    ],
    ["When I arrived, was she tired.", "When I arrived, she was tired."],
    ["At no time we were alone.", "At no time were we alone."],
    [
      "Only by practising we can improve.",
      "Only by practising can we improve.",
    ],
  ],
} as const;
const controls = {
  de: [
    "Trotzdem ich krank bin, arbeite ich.",
    "Ich komme, weil ich habe arbeiten müssen.",
    "Du weißt, dass ich ihn habe kommen sehen.",
    "Es ist gut, wenn wir schwimmen gehen.",
    "Ich war müde, aber ich ging weiter.",
    "Ich weiß, wo sie wohnt.",
    "Ich sah, wie sie arbeiten ging.",
    "Ich bleibe, denn heute habe ich Zeit.",
    "Er sagt, er ist krank.",
    "Er tut so, als wäre er müde.",
    "Es ist kalt, trotzdem gehe ich spazieren.",
    "Wann du kommst, weiß ich nicht.",
    "Wann du kommst, ist mir egal.",
    "Die Frau, die ich gestern getroffen habe, ist hier.",
    "Wenn ich Zeit habe, dann komme ich.",
    "Sie sagt, dass ich den Entwurf habe prüfen lassen.",
    "Und du bleibst hier?",
    "Heute schon kann sie kommen.",
    "Nicht nur ich arbeite hier.",
    "In der Schule lernen wir Deutsch.",
    "Wer kommt heute?",
    "Je früher, desto besser.",
    "Sie sagt, dass es geht.",
    "Ich sah ihn, als er nach Hause kam.",
    "Wenn wir nach Hause fahren, können wir reden.",
    "Wenn Sie Zeit haben, rufen Sie mich an.",
    "Sie lernt, um die Prüfung zu bestehen.",
    "Warum du hier bist, verstehe ich jetzt.",
  ],
  en: [
    "Only John knew the answer.",
    "Only the teacher could help.",
    "Only she knows.",
    "Not only John but also Mary came.",
    "Not only he but also she can swim.",
    "No student had arrived.",
    "I seldom go out.",
    "I wonder who called.",
    "Who lives here?",
    "Where she lives is a secret.",
    "Why you are late is unclear.",
    "When I arrived, did she leave?",
    "When she arrived, she called me.",
    "If I had known, I would have called.",
    "Had I known, I would have called.",
    "Were I you, I would stay.",
    "Should you need help, call me.",
    "If only I had known!",
    "Only after I left did I see it.",
    "No sooner had I sat down than the phone rang.",
    "She was tired, so she went to bed.",
    "I know, and so I do my best.",
    "So I do.",
    "Here comes the train.",
    "There she goes.",
    "I don't know if he works here.",
    "She knows how it works.",
    "I don't know why she is here.",
    "I wonder how many people came.",
    "Where are you?",
    "He told me where he lived.",
    "Not until then did she speak.",
    "I listen because I want to learn.",
    "They asked who did it.",
    "Hardly anyone was there.",
    "I have never been there.",
    "Not once did he call.",
    "Not only did she work, but she also studied.",
    "Neither she nor I can swim.",
    "Little I can do will help.",
    "However hard it is, we keep going.",
    "He likes tea, and so I do.",
    "So I am.",
    "If it rains, will you stay here?",
    "He asked whether I was ready.",
  ],
} as const;
for (const language of ["en", "de"] as const) {
  const check = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
  for (const [draft, target] of examples[language])
    test(language + " word order · " + draft, () => {
      const result = check(draft);
      expect(result.correction).toBe(target);
      expect(result.verdict).toBe("not_assessed");
      expect(result.response).toBe(draft);
      expect(result.points[0]?.explanation).toMatch(/[\u0600-\u06ff]/u);
      expect(check(target).correction).toBeFalsy();
    });
  for (const draft of controls[language])
    test(language + " preserve · " + draft, () => {
      expect(check(draft).correction).toBeFalsy();
    });
}

test("ambiguous introductory phrases retain their own clause type", () => {
  const check = (response: string, language: "en" | "de" = "de") =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
    }).correction;
  for (const clean of [
    "Auch ich lerne Deutsch.",
    "Ich komme, damit sie lernt.",
    "Ich bin froh, seitdem ich arbeite.",
    "Seitdem sie studiert, ist sie hier.",
    "Da er kommt, gehe ich.",
    "Wie er arbeitet, überrascht mich.",
    "Wann du kommst, weiß ich nicht.",
    "Er weiß, dass er gehen darf.",
    "Ich weiß, dass du es gern hast.",
    "Ich sah, wie sie ging.",
    "Als ich ging, stand er auf.",
    "Als ich sie sah, war ich froh.",
    "Ich weiß, was sie hat.",
    "Wenn ich es schaffe, dann komme ich.",
  ])
    expect(check(clean)).toBeFalsy();
  expect(check("Seitdem er wohnt in Berlin, arbeitet er hier.")).toBe(
    "Seitdem er in Berlin wohnt, arbeitet er hier.",
  );
  expect(check("Ich lerne Deutsch, damit ich finde eine Arbeit.")).toBe(
    "Ich lerne Deutsch, damit ich eine Arbeit finde.",
  );
  expect(
    check("Wann du kommst, weiß ich nicht. Warum du lernst Deutsch?"),
  ).toBe("Wann du kommst, weiß ich nicht. Warum lernst du Deutsch?");
  for (const clean of [
    "Hardly anyone spoke.",
    "Only she knows.",
    "Do you know when the train leaves?",
    "Only when I work do I feel calm.",
    "Only once I arrived did I understand.",
    "He knows where she lives.",
    "Why she left is unknown.",
    "Never have I seen that.",
    "However, was he ready?",
    "Are you sure he came?",
  ])
    expect(check(clean, "en")).toBeFalsy();
});

const further = {
  de: [
    [
      "Er fährt mit dem Bus, obwohl er hat ein Auto.",
      "Er fährt mit dem Bus, obwohl er ein Auto hat.",
    ],
    [
      "Wir lernen, damit wir die Prüfung können bestehen.",
      "Wir lernen, damit wir die Prüfung bestehen können.",
    ],
    [
      "Ich komme später, weil ich muss länger arbeiten.",
      "Ich komme später, weil ich länger arbeiten muss.",
    ],
    [
      "Ich weiß, dass er spricht gut Deutsch.",
      "Ich weiß, dass er gut Deutsch spricht.",
    ],
    [
      "Ich weiß, dass sie heute kann nicht kommen.",
      "Ich weiß, dass sie heute nicht kommen kann.",
    ],
    [
      "Er sagt, dass er ist ein guter Lehrer.",
      "Er sagt, dass er ein guter Lehrer ist.",
    ],
    ["Trotzdem ich möchte heute kommen.", "Trotzdem möchte ich heute kommen."],
    [
      "Ich bleibe zu Hause, denn bin ich krank.",
      "Ich bleibe zu Hause, denn ich bin krank.",
    ],
    [
      "Ich mag Deutsch, aber lerne ich Englisch.",
      "Ich mag Deutsch, aber ich lerne Englisch.",
    ],
    [
      "Sie sagt, dass er heute steht früh auf.",
      "Sie sagt, dass er heute früh aufsteht.",
    ],
    [
      "Ich komme mit, obwohl bin ich müde.",
      "Ich komme mit, obwohl ich müde bin.",
    ],
    [
      "Obwohl ist sie krank, arbeitet sie.",
      "Obwohl sie krank ist, arbeitet sie.",
    ],
    [
      "Ich weiß, dass er morgen fährt nach Berlin.",
      "Ich weiß, dass er morgen nach Berlin fährt.",
    ],
    [
      "Sobald ich komme nach Hause, ich rufe dich an.",
      "Sobald ich nach Hause komme, rufe ich dich an.",
    ],
    ["Trotzdem ich gehe spazieren.", "Trotzdem gehe ich spazieren."],
  ],
  en: [
    ["I stayed home because was I sick.", "I stayed home because I was sick."],
    ["If I had time, would I go there.", "If I had time, I would go there."],
    ["Why she doesn't come?", "Why doesn't she come?"],
    ["What she does for work?", "What does she do for work?"],
    ["Little I knew about it.", "Little did I know about it."],
    ["Rarely I have time to cook.", "Rarely do I have time to cook."],
    ["Where he works?", "Where does he work?"],
    ["I am tired because I late was.", "I am tired because I was late."],
    ["She was tired, so went she home.", "She was tired, so she went home."],
    [
      "Only when he called me I understood the problem.",
      "Only when he called me did I understand the problem.",
    ],
    [
      "I was late because I the bus missed.",
      "I was late because I missed the bus.",
    ],
    [
      "When I arrived, he already sleeping was.",
      "When I arrived, he was already sleeping.",
    ],
    [
      "No sooner had we arrived when it started to rain.",
      "No sooner had we arrived than it started to rain.",
    ],
  ],
} as const;
const untouched = {
  de: [
    "Ich lerne Deutsch, denn ich möchte in Köln leben.",
    "Wir warten, bis ihr da seid.",
    "Trotzdem ich krank war, ging ich zur Schule.",
    "Sie sagt, dass sie hat arbeiten müssen.",
    "Die Idee, dass wir mehr lesen sollten, gefällt mir.",
    "Ich weiß nicht, ob er kommen kann.",
    "Kommst du oder bleibst du zu Hause?",
    "Ich möchte gehen, aber kann ich das?",
    "Ich habe Zeit und lerne Deutsch.",
    "Was machst du, wenn du müde bist?",
    "Wenn ich aufstehe, ist es noch dunkel.",
    "Ich weiß, dass sie früh aufsteht.",
    "Ich weiß, dass sie das Wort lernen will.",
    "Das ist ein Film, den ich gut finde.",
    "Als ich krank war, hat sie mir geholfen.",
    "Ich frage, ob er morgen nach Berlin fährt.",
  ],
  en: [
    "If I had time, would I go there?",
    "Only when he called me did I understand him.",
    "I asked why she didn't come.",
    "I thought so, but was he right?",
    "Little time was left.",
    "Why doesn't she go?",
    "No sooner had I arrived than he left.",
    "Only the people I know came.",
    "Rarely do I have time to cook.",
    "I am not sure what she does for work.",
    "When you arrived, what did you see?",
    "Here we are.",
    "He thinks so, and so do I.",
    "Not only did she call, but she also came.",
    "She left because I was already sleeping.",
  ],
} as const;
for (const language of ["en", "de"] as const) {
  const check = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
  for (const [draft, expected] of further[language])
    test("second context · " + draft, () => {
      const advice = check(draft);
      expect(advice.correction).toBe(expected);
      expect(advice.verdict).toBe("not_assessed");
      expect(advice.points[0]?.explanation).toMatch(/[آ-ی]/u);
      expect(check(expected).correction).toBeFalsy();
    });
  for (const clean of untouched[language])
    test("keep meaning · " + clean, () =>
      expect(check(clean).correction).toBeFalsy(),
    );
}

test("a question can follow a coordinated statement", () => {
  const response = "Ich verstehe Deutsch, aber spreche ich Deutsch?";
  expect(
    buildCorrectionFeedback({
      language: "de",
      response,
      openWriting: true,
      verdict: "not_assessed",
    }).correction,
  ).toBeFalsy();
});
test("subject nouns and embedded clauses keep their boundaries", () => {
  for (const [language, response, target] of [
    [
      "de",
      "Ich hoffe, dass der Zug kommt pünktlich.",
      "Ich hoffe, dass der Zug pünktlich kommt.",
    ],
    [
      "de",
      "Weil das Wetter ist schön, gehen wir spazieren.",
      "Weil das Wetter schön ist, gehen wir spazieren.",
    ],
    [
      "de",
      "Er bleibt, weil seine Mutter ist krank.",
      "Er bleibt, weil seine Mutter krank ist.",
    ],
    [
      "de",
      "Ich frage mich, ob der Bus kommt heute.",
      "Ich frage mich, ob der Bus heute kommt.",
    ],
    [
      "en",
      "No sooner we had arrived when it started to rain.",
      "No sooner had we arrived than it started to rain.",
    ],
    [
      "en",
      "Not until Friday she called me.",
      "Not until Friday did she call me.",
    ],
  ] as const) {
    const r = buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(r.correction, response).toBe(target);
    expect(
      buildCorrectionFeedback({
        language,
        response: target,
        openWriting: true,
        verdict: "not_assessed",
      }).correction,
    ).toBeFalsy();
  }
});
