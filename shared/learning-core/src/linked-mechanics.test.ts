// Original mixed-language and cross-clause exercises. Test the public
// response, including the second round, before inspecting any model output.
import { compatibleGrammarEdit } from "./grammar-graph";
import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const inspect = (
  language: "en" | "de",
  response: string,
  supportLanguage: "en" | "de" | "fa" = "en",
) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });

// Use precomposed and combining accents, true first-person pronouns and
// mixed errors where capitalizing one word exposes another repair.
for (const [language, response, goal] of [
  [
    "en",
    "i’ve never visited Köln, but i’d like to go.",
    "I’ve never visited Köln, but I’d like to go.",
  ],
  ["en", "she dont study in Zürich.", "She doesn't study in Zürich."],
  [
    "en",
    "my brother live in Düsseldorf, but i live in Leeds.",
    "My brother lives in Düsseldorf, but I live in Leeds.",
  ],
  [
    "en",
    "we stayed in a café; i couldn't hear my friend.",
    "We stayed in a café; I couldn't hear my friend.",
  ],
  [
    "en",
    "i went to the café because i was tired.",
    "I went to the café because I was tired.",
  ],
  [
    "en",
    "unfortunately i cannot explains the algorithm.",
    "Unfortunately I cannot explain the algorithm.",
  ],
  ["en", "finally i received an answer.", "Finally I received an answer."],
  [
    "en",
    "after we arrived i called my mother.",
    "After we arrived, I called my mother.",
  ],
  [
    "en",
    "before we left i checked the details.",
    "Before we left, I checked the details.",
  ],
  [
    "en",
    "in my opinion, We should give everyone the same chance.",
    "In my opinion, we should give everyone the same chance.",
  ],
  [
    "en",
    "If They work together, They can finish the project.",
    "If they work together, they can finish the project.",
  ],
  [
    "en",
    "Despite the rain, We visited a museum and We enjoyed the exhibition.",
    "Despite the rain, we visited a museum and we enjoyed the exhibition.",
  ],
  [
    "en",
    "I think That We need to change the plan.",
    "I think that we need to change the plan.",
  ],
  [
    "en",
    "I live in austria, but we often travel to germany.",
    "I live in Austria, but we often travel to Germany.",
  ],
  ["de", "ich erkläre der Algorithmus.", "Ich erkläre den Algorithmus."],
  ["de", "wir prüfen die Ergebnisse.", "Wir prüfen die Ergebnisse."],
  ["de", "das ist ein gute Idee.", "Das ist eine gute Idee."],
  [
    "de",
    "es gibt ein Problem mit der verbindung.",
    "Es gibt ein Problem mit der Verbindung.",
  ],
  [
    "de",
    "er arbeitet in einer fabrik und sie arbeitet in einem büro.",
    "Er arbeitet in einer Fabrik und sie arbeitet in einem Büro.",
  ],
  [
    "de",
    "Meine Mutter arbeitet an der universität und mein Vater in der industrie.",
    "Meine Mutter arbeitet an der Universität und mein Vater in der Industrie.",
  ],
  [
    "de",
    "Die Kosten für die versicherung und die unterkunft sind gestiegen.",
    "Die Kosten für die Versicherung und die Unterkunft sind gestiegen.",
  ],
  [
    "de",
    "Ich fahre mit meinem fahrrad zum bahnhof.",
    "Ich fahre mit meinem Fahrrad zum Bahnhof.",
  ],
  [
    "de",
    "Sie hat sich für das studium an der universität entschieden.",
    "Sie hat sich für das Studium an der Universität entschieden.",
  ],
  [
    "de",
    "Wir müssen die umwelt und die natur schützen.",
    "Wir müssen die Umwelt und die Natur schützen.",
  ],
  [
    "de",
    "Ich glaube, Dass Wir die Prüfung bestehen können.",
    "Ich glaube, dass wir die Prüfung bestehen können.",
  ],
  [
    "de",
    "Ich bleibe heute zu Hause, Weil Ich krank bin.",
    "Ich bleibe heute zu Hause, weil ich krank bin.",
  ],
  [
    "de",
    "Er sagt, Dass Er nächste Woche kommt.",
    "Er sagt, dass er nächste Woche kommt.",
  ],
  [
    "de",
    "Ich denke, Wir müssen das Problem lösen.",
    "Ich denke, wir müssen das Problem lösen.",
  ],
  ["de", "die kinder spielen im garten.", "Die Kinder spielen im Garten."],
  [
    "de",
    "heute ich kann die Ergebnisse präsentieren.",
    "Heute kann ich die Ergebnisse präsentieren.",
  ],
  [
    "de",
    "wenn ich Zeit habe gehe ich ins Museum.",
    "Wenn ich Zeit habe, gehe ich ins Museum.",
  ],
  [
    "en",
    "the café was full, so i didnt stay.",
    "The café was full, so I didn't stay.",
  ],
  [
    "en",
    "the café was full, so i didnt stay.",
    "The café was full, so I didn't stay.",
  ],
  [
    "en",
    "we met Zoë at the café, but i didnt knew the answer.",
    "We met Zoë at the café, but I didn't know the answer.",
  ],
  [
    "de",
    "meine Schwester arbeitet in einer fabrik.",
    "Meine Schwester arbeitet in einer Fabrik.",
  ],
  [
    "de",
    "er sagt, Dass Wir morgen früher kommen müssen.",
    "Er sagt, dass wir morgen früher kommen müssen.",
  ],
  [
    "de",
    "Wir haben mit der Ärztin gesprochen, Weil Wir Fragen hatten.",
    "Wir haben mit der Ärztin gesprochen, weil wir Fragen hatten.",
  ],
  [
    "de",
    "Ich freue mich über die möglichkeit, an dem Seminar teilzunehmen.",
    "Ich freue mich über die Möglichkeit, an dem Seminar teilzunehmen.",
  ],
  [
    "de",
    "Die entwicklung der wirtschaft ist für die gesellschaft wichtig.",
    "Die Entwicklung der Wirtschaft ist für die Gesellschaft wichtig.",
  ],
  [
    "de",
    "Wir sprechen über die ausbildung und die gesundheit.",
    "Wir sprechen über die Ausbildung und die Gesundheit.",
  ],
] as const)
  test("mechanics and grammar / " + response, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const turn = inspect(language, response, support);
      expect(turn.response).toBe(response);
      expect(turn.correction).toBe(goal);
      expect(turn.verdict).toBe("not_assessed");
      expect(turn.points.length).toBeGreaterThan(0);
      expect(
        turn.points.every(
          (p) =>
            response.includes(p.original) &&
            goal.includes(p.corrected) &&
            p.explanation.trim(),
        ),
      ).toBe(true);
      expect(inspect(language, goal, support).correction).toBeNull();
    }
  });

// A single copied line does not tell us whether it starts a sentence
// or follows a German letter greeting. Teach both readings of sie
// instead of silently turning third person into a form of address.
for (const response of [
  "sie haben die Datei erhalten.",
  "sie hat mir gestern geschrieben, dass die Prüfung stattfindet.",
  "sie sprechen heute mit dem Lehrer.",
] as const)
  test("explain the isolated sie / " + response, () => {
    for (const guide of ["fa", "en", "de"] as const) {
      const turn = inspect("de", response, guide);
      expect(turn.correction).toBeNull();
      expect(turn.draftHint).toContain("Sie");
      expect(turn.draftHint).toContain("sie");
      expect(turn.verdict).toBe("not_assessed");
    }
  });

// Another clear error still deserves a repair. In the middle of a
// sentence an explicit choice of addressee must survive that change.
for (const [response, goal] of [
  ["sie hat den zug verpasst.", "Sie hat den Zug verpasst."],
  [
    "Ich möchte Ihnen eine Email schreiben.",
    "Ich möchte Ihnen eine E-Mail schreiben.",
  ],
  ["Ich habe sie am bahnhof getroffen.", "Ich habe sie am Bahnhof getroffen."],
  ["Ich habe Sie am bahnhof getroffen.", "Ich habe Sie am Bahnhof getroffen."],
] as const)
  test("preserve the chosen form of address / " + response, () => {
    const turn = inspect("de", response);
    expect(turn.correction).toBe(goal);
    expect(turn.response).toBe(response);
    expect(turn.verdict).toBe("not_assessed");
  });

// A missing apostrophe does not cancel the negative when a later verb
// is a modal. Repair its spelling while rejecting the affirmative.
test("an earlier contraction retains polarity before another predicate", () => {
  const source = "She doesnt think this changes will help.";
  expect(
    compatibleGrammarEdit(
      source,
      "She doesn't think these changes will help.",
      "en",
    ),
  ).toBeTrue();
  expect(
    compatibleGrammarEdit(source, "She thinks these changes will help.", "en"),
  ).toBeFalse();
});

// Keep multilingual names, mathematical indices, headings, fragments,
// letter greetings, German polite address and proper nouns intact.
for (const [language, examples] of [
  [
    "en",
    [
      "We met Zoë at the café.",
      "The variable i represents the result in Zürich.",
      "I read chapter i in the café.",
      "She lives in São Paulo and works at a café.",
      "Please find i and j.",
      "The value of i is constant.",
      "I think that May is a beautiful month.",
      "I spoke to Will and May in Vienna.",
      "We visited the Musée d’Orsay.",
      "If they work together, they can finish the project.",
      "After school.",
      "After school",
      "after school",
      "before the conference",
      "in a café",
      "I work with a colleague called Will.",
      "I saw the film It in Zürich.",
      "The title is We the People.",
      "They call the method i.",
      "We are using the iPhone app in Köln.",
      "The letter i is lowercase.",
      "The aim is to find i in this example.",
      "Café du Monde is in New Orleans.",
      "I stayed at a hotel in New York. It was warm.",
      "I use an e-mail address at work.",
    ],
  ],
  [
    "de",
    [
      "Ich weiß, dass Du in Berlin wohnst.",
      "Ich denke, Sie möchten heute anrufen.",
      "Ich glaube, dass Sie in Wien wohnen.",
      "Ich hoffe, Ihr habt Zeit.",
      "Ich freue mich, Ihnen die Ergebnisse zu zeigen.",
      "Liebe Anna,\nich bin nun in Berlin.",
      "Sehr geehrte Frau Berger,\nwir freuen uns auf Ihre Antwort.",
      "Liebe Grüße aus der Schweiz!",
      "Das Gute daran ist die Zeit.",
      "das ganze Jahr",
      "heute und morgen",
      "im Sommer",
      "wenn möglich",
      "Das ist die beste Lösung.",
      "Ich bin mir meiner Sache sicher.",
      "Vor dem Essen gehe ich spazieren.",
      "Nach dem Essen gehen wir spazieren.",
      "Vor dem Schlafen gehe ich schwimmen.",
      "Nach dem Essen will ich lesen.",
      "Ich möchte mit dir sprechen.",
      "Das Buch ist schwer zu lesen.",
      "Das ist mein erstes Mal.",
      "Wir nehmen an der Veranstaltung teil.",
      "Die meisten wollen bleiben.",
      "Wir besuchen die anderen am Abend.",
      "Wir arbeiten zusammen, weil wir uns gut verstehen.",
      "Wir arbeiten mit denen, die uns helfen.",
      "Kann ich Sie fragen, ob Sie morgen kommen?",
      "Ich möchte, dass Du Dir Zeit nimmst.",
      "Ich habe mich für die zweite entschieden.",
      "Sie stehen an der Tür.",
      "Sie rief: Wir sind angekommen!",
      "Morgen schreibe ich Dir eine E-Mail.",
    ],
  ],
] as const)
  for (const response of examples)
    test("keep mechanics / " + response, () => {
      const turn = inspect(language, response);
      expect(turn.response).toBe(response);
      expect(turn.correction).toBeNull();
      expect(turn.verdict).toBe("not_assessed");
    });

// Permit sentence casing only on a verified reading. An uppercased
// name, polite Sie or changed actor must not relax the agreement gate.
for (const [source, target, expected] of [
  ["ich erkläre der Algorithmus.", "Ich erkläre den Algorithmus.", true],
  ["wir prüfen die Ergebnisse.", "Wir prüfen die Ergebnisse.", true],
  [
    "heute ich kann die Ergebnisse präsentieren.",
    "Heute kann ich die Ergebnisse präsentieren.",
    true,
  ],
  ["ich erkläre der Algorithmus.", "Ich erkläre der Algorithmus.", false],
  ["wir prüfen die Ergebnisse.", "Wir prüfen die Ergebnisse?", false],
  ["ich erkläre der Algorithmus.", "Er erklärt den Algorithmus.", false],
  ["ich erkläre der Algorithmus.", "Ich erkläre die Methode.", false],
  [
    "heute ich kann die Ergebnisse präsentieren.",
    "Heute kann ich die Ergebnisse nicht präsentieren.",
    false,
  ],
  ["wir prüfen die Ergebnisse.", "Wir prüfen die ergebnisse.", false],
] as const)
  test("case and grammar graph / " + target, () => {
    expect(compatibleGrammarEdit(source, target, "de")).toBe(expected);
  });
