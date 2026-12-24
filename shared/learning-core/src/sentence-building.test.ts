import { describe, test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const examples = {
  en: [
    [
      ["I am agree with you.", "I agree with you."],
      ["I have 25 years old.", "I am 25 years old."],
      ["I very like this book.", "I really like this book."],
    ],
    [
      [
        "Can you tell me where does he live?",
        "Can you tell me where he lives?",
      ],
      [
        "Do you know where is the station?",
        "Do you know where the station is?",
      ],
      [
        "I don't know when does the train leave.",
        "I don't know when the train leaves.",
      ],
    ],
    [
      ["I did a mistake.", "I made a mistake."],
      ["She makes her homework.", "She does her homework."],
      ["I made a question in class.", "I asked a question in class."],
    ],
    [
      ["I listen music.", "I listen to music."],
      ["She is waiting the bus.", "She is waiting for the bus."],
      ["He listens the radio.", "He listens to the radio."],
    ],
    [
      [
        "I stayed home because I sick was.",
        "I stayed home because I was sick.",
      ],
      [
        "I left early because of I was tired.",
        "I left early because I was tired.",
      ],
      [
        "She stayed home because she ill was.",
        "She stayed home because she was ill.",
      ],
    ],
    [
      ["I know how swim.", "I know how to swim."],
      ["She knows how play the piano.", "She knows how to play the piano."],
      ["He knows how swimming.", "He knows how to swim."],
    ],
    [
      [
        "I introduced to my classmates.",
        "I introduced myself to my classmates.",
      ],
      [
        "She introduced to her new colleagues.",
        "She introduced herself to her new colleagues.",
      ],
      [
        "We introduced to our new neighbors.",
        "We introduced ourselves to our new neighbors.",
      ],
    ],
    [
      ["She can speaks English.", "She can speak English."],
      ["I must to go.", "I must go."],
      ["He should studies more.", "He should study more."],
    ],
    [
      ["I am interested on music.", "I am interested in music."],
      ["It depends of the weather.", "It depends on the weather."],
      ["I am good in playing chess.", "I am good at playing chess."],
    ],
    [
      ["There was strong rain last night.", "There was heavy rain last night."],
      ["We had strong rain yesterday.", "We had heavy rain yesterday."],
      ["It rained strongly yesterday.", "It rained heavily yesterday."],
    ],
  ],
  de: [
    [
      ["Ich habe 25 Jahre alt.", "Ich bin 25 Jahre alt."],
      ["Ich bin Hunger.", "Ich habe Hunger."],
      ["Ich bin Durst.", "Ich habe Durst."],
    ],
    [
      ["Morgen ich gehe zur Schule.", "Morgen gehe ich zur Schule."],
      ["Heute wir fahren nach Berlin.", "Heute fahren wir nach Berlin."],
      ["Am Montag ich arbeite zu Hause.", "Am Montag arbeite ich zu Hause."],
    ],
    [
      ["Ich mache eine Entscheidung.", "Ich treffe eine Entscheidung."],
      ["Wir machen eine Frage.", "Wir stellen eine Frage."],
      ["Wir machen ein Gespräch.", "Wir führen ein Gespräch."],
    ],
    [
      [
        "Ich warte an der Haltestelle den Bus.",
        "Ich warte an der Haltestelle auf den Bus.",
      ],
      ["Ich denke dich.", "Ich denke an dich."],
      ["Sie interessiert sich Musik.", "Sie interessiert sich für Musik."],
    ],
    [
      [
        "Ich bleibe zu Hause, weil ich bin krank.",
        "Ich bleibe zu Hause, weil ich krank bin.",
      ],
      [
        "Ich lerne Deutsch, weil ich möchte in Berlin arbeiten.",
        "Ich lerne Deutsch, weil ich in Berlin arbeiten möchte.",
      ],
      [
        "Ich komme später, weil ich muss heute arbeiten.",
        "Ich komme später, weil ich heute arbeiten muss.",
      ],
    ],
    [
      ["Ich weiß diesen Mann.", "Ich kenne diesen Mann."],
      ["Ich kenne, dass du heute kommst.", "Ich weiß, dass du heute kommst."],
      ["Ich kenne nicht, wo er wohnt.", "Ich weiß nicht, wo er wohnt."],
    ],
    [
      ["Ich interessiere für Musik.", "Ich interessiere mich für Musik."],
      ["Sie freut auf den Urlaub.", "Sie freut sich auf den Urlaub."],
      [
        "Ich beeile, um den Zug zu erreichen.",
        "Ich beeile mich, um den Zug zu erreichen.",
      ],
    ],
    [
      ["Ich muss gehen heute zur Schule.", "Ich muss heute zur Schule gehen."],
      ["Er kann spricht Deutsch.", "Er kann Deutsch sprechen."],
      ["Wir wollen morgen gefahren.", "Wir wollen morgen fahren."],
    ],
    [
      [
        "Ich freue mich für meinen nächsten Urlaub.",
        "Ich freue mich auf meinen nächsten Urlaub.",
      ],
      ["Ich interessiere mich an Musik.", "Ich interessiere mich für Musik."],
      ["Ich warte für den Bus.", "Ich warte auf den Bus."],
    ],
    [
      ["Es regnet schwer.", "Es regnet stark."],
      ["Heute regnet es schwer.", "Heute regnet es stark."],
      ["Es hat gestern schwer geregnet.", "Es hat gestern stark geregnet."],
    ],
  ],
} as const;
const controls = {
  en: [
    "I agree with you.",
    "I have 25 years of experience.",
    "I am very happy.",
    "Where does he live?",
    "Do you know who lives here?",
    "I wonder who is coming.",
    "She makes her homework fun.",
    "He made a question mark.",
    "I did a good job.",
    "Listen carefully.",
    "I listen for footsteps.",
    "I waited tables.",
    "She is waiting outside.",
    "I stayed home because of the rain.",
    "She left because I was sick.",
    "I know him.",
    "I know to call first.",
    "I know the answer.",
    "I know how he swims.",
    "She introduced me to her parents.",
    "She introduced herself to the class.",
    "We enjoyed the trip.",
    "We enjoyed helping others.",
    "He can speak.",
    "She can speak English.",
    "We should go.",
    "I am interested in music.",
    "I looked for the book.",
    "I looked at the book.",
    "I am good in a crisis.",
    "This is strong coffee.",
    "There was a strong wind.",
    "We had heavy traffic.",
    "I feel strongly about this.",
    "I know to swim near the lifeguard.",
    "I know to swim.",
    "I know how swimming works.",
    "I made a question easier.",
    "She made her homework a priority.",
    "I was introduced to my classmates.",
    "We were introduced to our new neighbors.",
    "I did a mistake analysis.",
    "I must go to school.",
    "I couldn't attend because of illness.",
    "He explained why he was late.",
    "I am waiting tables.",
    "I introduced my brother to my friends.",
    "She knows how hard I work.",
  ],
  de: [
    "Ich habe 25 Jahre in Bonn gearbeitet.",
    "Ich bin kalt.",
    "Ich habe Hunger.",
    "Ich mache einen Termin beim Arzt.",
    "Wir machen einen Spaziergang.",
    "Ich mache ein Foto.",
    "Ich treffe morgen eine Freundin.",
    "Ich warte für dich auf den Bus.",
    "Ich warte den Motor.",
    "Ich warte den Bus in unserer Werkstatt.",
    "Ich denke oft an dich.",
    "Ich kenne die Antwort.",
    "Ich weiß die Antwort.",
    "Ich weiß es.",
    "Ich kenne ihn, seit ich hier wohne.",
    "Ich freue mich für dich.",
    "Ich freue mich über das Geschenk.",
    "Wir erinnern an die Opfer.",
    "Ich wasche das Kind.",
    "Ich muss nach Hause.",
    "Ich kann Deutsch.",
    "Wir wollten eigentlich ins Kino.",
    "Wir gehen in die Schule.",
    "Wir sind in der Schule.",
    "Ich komme aus Berlin.",
    "Heute arbeite ich zu Hause.",
    "Ich glaube, dass du das weißt.",
    "Ich weiß, dass du das kennst.",
    "Der Kaffee ist stark.",
    "Sie hat großen Hunger.",
    "Ich warte den Bus.",
    "Sie hat starken Hunger.",
    "Ich denke dich glücklich.",
    "Sie freut die Kinder mit einem Geschenk.",
    "Ich weiß diesen Mann zu schätzen.",
    "Ich weiß die Lösung.",
    "Ich kenne das Lied.",
    "Ich beeile mich.",
    "Ich möchte heute in Berlin arbeiten.",
    "Ich freue mich für meinen Freund.",
    "Wir machen ein Gespräch möglich.",
    "Es regnet schwer zu sehende Tropfen.",
    "Ich kann den Wagen gefahren haben.",
    "Heute schon freue ich mich auf morgen.",
    "Ich freue mich über meinen Urlaub.",
    "Ich gehe, weil ich gehen muss.",
    "Ich könnte schwimmen gehen.",
    "Ich interessiere die Kinder für Musik.",
  ],
} as const;
for (const language of ["en", "de"] as const) {
  const review = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "fa",
    });
  describe(language + " sentence building", () => {
    for (const [i, pairs] of examples[language].entries()) {
      for (const [draft, expected] of pairs) {
        test(`topic ${i + 1} · ${draft}`, () => {
          const feedback = review(draft);
          expect(feedback.correction).toBe(expected);
          expect(feedback.response).toBe(draft);
          expect(feedback.verdict).toBe("not_assessed");
          expect(feedback.points[0]?.explanation).toMatch(/[\u0600-\u06ff]/u);
          expect(review(expected).correction).toBeFalsy();
          expect(review(expected).spellingChoice).toBeFalsy();
        });
      }
    }
    for (const example of controls[language]) {
      test("leave intact · " + example, () => {
        const checked = review(example);
        expect(checked.correction).toBeFalsy();
        expect(checked.spellingChoice).toBeFalsy();
      });
    }
  });
}
test("a later sentence keeps the punctuation and adjacent text", () => {
  const response = "Das ist gut. Ich interessiere für Kunst! Wie geht es dir?";
  expect(
    buildCorrectionFeedback({
      language: "de",
      response,
      openWriting: true,
      verdict: "not_assessed",
    }).correction,
  ).toBe("Das ist gut. Ich interessiere mich für Kunst! Wie geht es dir?");
});
