import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
const review = (
  language: "en" | "de",
  response: string,
  supportLanguage: "fa" | "en" | "de" = "fa",
) =>
  buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });

// Correct sentences. Several were changed into wrong ones when sentences by
// native speakers (Tatoeba, CC BY 2.0 FR) were first checked; others mark the
// limits of the general rules.
const untouched = {
  de: [
    "So schnell konnte man gar nicht kucken, wie der weg war.",
    "Es fiel mir schwer, die rechten Worte zu finden.",
    "Ich gestehe, dass ich zögerte, als ich mich entschloss in ihr Land zu fahren.",
    "Es ist lustig, wie man im Deutschen ein Verb nehmen, es halbieren und über einen Satz verteilen kann.",
    "Die Methode stammt aus dem Jahre 1969.",
    "Er wird von Johan Hagstrom trainiert.",
    "Das Schiff wurde im Kieler Tirpitzhafen in Dienst gestellt.",
    "In Liberec nahm er an den Nordischen Skiweltmeisterschaften 2009 teil.",
    "Nicht hier — sondern da, wo er lebt, ist er zu Hause.",
    "Ich weiß, dass er hat kommen müssen.",
    "Ich eben auch.",
    "Wenn er will, kann er kommen.",
    "Wir gingen in den Sprung über.",
    "Er bäckt einen Kuchen.",
    "Ich und Tom haben Zeit.",
    "Tom und Maria sind müde.",
    "Sie fragt, ob ich morgen kommen kann.",
    "Mit den Mädchen haben wir gesprochen.",
    "Die Gäste der Wohnung gegenüber sind laut.",
    "Ich morgen? Niemals.",
    "Ein Stück Land, auf dem Nahrung wächst, ist wertvoll.",
    "Der Arzt S. Harvey Mudd beschrieb die Krankheit zuerst.",
    "Wie schwer ist es eine Arbeit zu finden?",
    "Vier fehlen noch, damit es fünfzig sind.",
    "Wie auch immer, ihr braucht euch keinen Kopf zu machen.",
    "Ich war schon einmal tot — bevor ich gezeugt wurde.",
    // The pronoun das or einen, a fronted object, a missing comma.
    "Ich denke, dass man eine Frage wie diese stellen kann.",
    "Darum möchte ich ihr helfen.",
    "Die Frauen sollten nur für das kämpfen, was ihnen wichtig ist.",
    "Ob mieten oder kaufen, es ist Ihnen überlassen.",
    "Wir nennen das Freiheit.",
    "Nennst du das Gerechtigkeit?",
    "Für mich bedeutet das Freiheit.",
    "Ich finde das Verschwendung.",
    "Er hat das Prüfung genannt.",
    "Damals hat das Hoffnung gemacht.",
    "Das kostet einen Überwindung.",
    "So entsteht das Wohnung für Wohnung.",
    "Anna haben wir gestern getroffen.",
    "Tom können wir vertrauen.",
    "Maria wollten ihre Eltern besuchen.",
    "Niemand haben wir gesehen.",
    "Lisa haben Freunde besucht.",
    "Ich tanzen? Niemals!",
    "Wenn du willst ruf mich an.",
    "Wenn du kannst hilf mir bitte.",
    "Ob du willst oder nicht, du kommst mit.",
  ],
  en: [
    "Notices were issued to eateries for flouting hygiene regulations.",
    "The museum is in Vero Beach, Florida, United States and is open daily.",
    "The painting cost 5243 livres and 6 sous.",
    "I suggest that he go home.",
    "It is important that she have a choice.",
    "He put the book on the table.",
    "She read the letter yesterday.",
    "Tom and he go to school together.",
    "He used to go there, and she did too.",
    "It is a university and a European project.",
    "He is a one-man band.",
    "Take vitamin a every day.",
    "I look forward to seeing you.",
    "She is used to getting up early.",
    "The will needs a signature.",
    "Does she like jobs of this kind?",
    "Let him go home.",
    "Tom, have a seat.",
    "I heard him go out.",
    "It took an hour and an honest answer.",
    "I have broken it and he has fallen.",
    "What makes you think he does?",
    "If he were here, we would ask him.",
    "He is married with two children.",
    "They want to build a utopia.",
    // Sound instead of spelling, accompaniment, relative clauses, compounds.
    "We studied actin isoforms in normal cells.",
    "It was an unidentified object.",
    "She gave an uninteresting talk.",
    "She saw a ufo.",
    "I need a usb cable.",
    "He sent me an sms.",
    "She works for an ngo.",
    "They got married with her parents present.",
    "They got married with him in the room.",
    "We got married with a friend as our witness.",
    "He got married with a hat on.",
    "Doing what I can makes me happy.",
    "Doing all you can helps a lot.",
    "What I do she needs to know.",
    "Doing what you have to makes you strong.",
    "The ideas they have came from you.",
    "We were stuck in Sunday morning traffic.",
    "I believe in Friday, the hero of the book.",
    "He works in Monday.com.",
    "The city live music scene is great.",
    "The computer buy was a mistake.",
    "Everybody have fun.",
  ],
} as const;
for (const language of ["de", "en"] as const)
  for (const sentence of untouched[language])
    test("leaves correct " + language + ": " + sentence, () => {
      const report = review(language, sentence);
      expect(report.correction).toBeNull();
      expect(report.points).toHaveLength(0);
    });

// New vocabulary and settings on purpose: the rule has to carry over to
// sentences without a matching model in the course or in earlier fixtures.
const repairs = {
  en: [
    [
      "He go to the bakery every morning.",
      "He goes to the bakery every morning.",
    ],
    ["My sister don't like olives.", "My sister doesn't like olives."],
    ["They was tired after the hike.", "They were tired after the hike."],
    ["We needs a bigger table.", "We need a bigger table."],
    ["She ate a orange and an banana.", "She ate an orange and a banana."],
    ["This is an difficult puzzle.", "This is a difficult puzzle."],
    ["We needs an reliable printer.", "We need a reliable printer."],
    ["It was a unidentified object.", "It was an unidentified object."],
    ["My sister live in Porto.", "My sister lives in Porto."],
    ["She is married with a lawyer.", "She is married to a lawyer."],
    ["We met him in Friday.", "We met him on Friday."],
    ["I want to going home now.", "I want to go home now."],
    ["She can speaks three languages.", "She can speak three languages."],
    ["They have went to the harbour.", "They have gone to the harbour."],
    ["He didn't took the umbrella.", "He didn't take the umbrella."],
    [
      "She have a old car and she want to selling it.",
      "She has an old car and she wants to sell it.",
    ],
    [
      "He don't know an good dentist because he have went to none.",
      "He doesn't know a good dentist because he has gone to none.",
    ],
    [
      "I needs a umbrella because they has took mine.",
      "I need an umbrella because they have taken mine.",
    ],
  ],
  de: [
    ["Ich verlangen eine Antwort.", "Ich verlange eine Antwort."],
    ["Tom haben eine Glatze.", "Tom hat eine Glatze."],
    ["Wir müßen alles planen.", "Wir müssen alles planen."],
    ["Sie möchte eine Wohnung miten.", "Sie möchte eine Wohnung mieten."],
    ["Das ist ein shönes Land.", "Das ist ein schönes Land."],
    ["Das Entscheidung war gut.", "Die Entscheidung war gut."],
    ["Er kämpft für das Freiheit.", "Er kämpft für die Freiheit."],
    ["Maria können gut singen.", "Maria kann gut singen."],
    ["Ich suche das Wohnung.", "Ich suche die Wohnung."],
    ["Er kommt aus das Vorlesung.", "Er kommt aus der Vorlesung."],
    [
      "Ich bleibe zu Hause, weil ich bin erkältet.",
      "Ich bleibe zu Hause, weil ich erkältet bin.",
    ],
    [
      "Er sagt, dass er kann morgen helfen.",
      "Er sagt, dass er morgen helfen kann.",
    ],
    [
      "Ich verlangen, dass er ist pünktlich.",
      "Ich verlange, dass er pünktlich ist.",
    ],
    ["Ich bezweifeln seine Aussage.", "Ich bezweifle seine Aussage."],
    ["Wir sorgen uns um dem Gesundheit.", "Wir sorgen uns um die Gesundheit."],
    [
      "Niemand wusste, dass Tom waren krank.",
      "Niemand wusste, dass Tom krank war.",
    ],
    ["Die Kinder kenen ihn gut.", "Die Kinder kennen ihn gut."],
    ["Niemand wird Ihnen helfen könen.", "Niemand wird Ihnen helfen können."],
  ],
} as const;
for (const language of ["en", "de"] as const)
  for (const [draft, expected] of repairs[language])
    test("repairs " + language + ": " + draft, () => {
      for (const support of ["fa", "en", "de"] as const) {
        const report = review(language, draft, support);
        expect(report.correction).toBe(expected);
        expect(report.verdict).toBe("not_assessed");
        for (const point of report.points) {
          expect(point.explanation.length).toBeGreaterThan(10);
          if (support === "fa")
            expect(point.explanation).toMatch(/\p{Script=Arabic}/u);
        }
        expect(review(language, expected, support).correction).toBeNull();
      }
    });

// The tense, person or number intended here is open. Never guess one.
for (const [language, draft] of [
  ["en", "She help me yesterday."],
  ["en", "He go there last week."],
  ["en", "She open her eyes and the first thing she saw was the sky."],
  ["en", "He go home because it was late."],
  ["de", "Es ist verboten zu lugnen."],
  ["de", "Liebe Julia, wir geht es dir?"],
  ["de", "Ich bin froh, weil ich eine neue Arbeit bekommen."],
  ["de", "Ich gingen nach Hause."],
  // Dative, accusative or genitive: only the learner knows.
  ["de", "In eine Gespräch sagt er das, was er denkt."],
  ["de", "Sie wird innerhalb ein Woche zurück sein."],
  ["de", "Sie steht auf das Zeitung."],
  ["de", "Ich habe einem Zeitung abonniert."],
  ["de", "Englisch ist eine Sprache das Wissenschaft."],
  ["de", "Damals begegnete er ein Frau, die bald darauf seine Gattin wurde."],
] as const)
  test("does not guess a reading: " + draft, () => {
    const c = review(language, draft).correction;
    expect(
      c === null ||
        !/\b(?:helps|goes|opens|lungen|gehen|bekomme|ginge|(?:die|der|einer) (?:Zeitung|Wissenschaft)|eine (?:Frau|Woche)|ein Gespräch)\b/u.test(
          c,
        ),
    ).toBe(true);
  });

// A revision can repair some errors and miss others. Say so beside it.
for (const [support, notice] of [
  ["en", "Other errors may remain."],
  ["de", "Weitere Fehler sind möglich."],
  ["fa", "شاید خطای دیگری هم مانده باشد."],
] as const)
  test("an ungraded revision never claims to be complete / " + support, () => {
    const html = renderCorrectionFeedback(
      review("en", "She have a old car and she want to selling it.", support),
    );
    expect(html).toContain(notice);
    expect(html.match(/class="correction-source"/gu)).toHaveLength(1);
    expect(
      renderCorrectionFeedback(
        review("en", "She has an old car and she wants to sell it.", support),
      ),
    ).not.toContain(notice);
  });

// Dec 28 audit: correct sentences must not be changed.
test("Dec 28 audit: EN-S01", () => {
  const report = review("en", "No one but my parents knows.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S02", () => {
  const report = review("en", "No one but my parents knows the answer.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S03", () => {
  const report = review("en", "Nobody but my friends knows the answer.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S04", () => {
  const report = review("en", "No one but the children knows the answer.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S05", () => {
  const report = review("en", "Nobody but the teachers knows the truth.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S06", () => {
  const report = review("en", "Nobody but my parents has a key.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S07", () => {
  const report = review("en", "Nobody but my brothers is interested.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: EN-S08", () => {
  const report = review("en", "Everybody but my friends has left.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S01", () => {
  const report = review("de", "Tom haben gestern fünf Kinder eingeladen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S02", () => {
  const report = review("de", "Tom haben gestern sieben Freunde angerufen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S03", () => {
  const report = review("de", "Tom haben gestern Freunde angerufen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S04", () => {
  const report = review(
    "de",
    "Tom haben gestern zahlreiche Kollegen angerufen.",
  );
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S05", () => {
  const report = review("de", "Tom haben fünf Kinder eingeladen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S06", () => {
  const report = review(
    "de",
    "Tom haben gestern mindestens zehn Freunde eingeladen.",
  );
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S07", () => {
  const report = review("de", "Tom haben schon Hunderte besucht.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S08", () => {
  const report = review("de", "Anna haben heute acht Menschen besucht.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S09", () => {
  const report = review("de", "Paul haben heute nur wenige Leute gesehen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S10", () => {
  const report = review("de", "Maria haben heute etliche Gäste gratuliert.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S11", () => {
  const report = review(
    "de",
    "Lisa haben gestern mehr als fünf Gäste geholfen.",
  );
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S12", () => {
  const report = review("de", "Max haben am Dienstag sechs Lehrer gefragt.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S13", () => {
  const report = review("de", "Tom haben deutsche Journalisten befragt.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S14", () => {
  const report = review(
    "de",
    "Lisa haben inzwischen hunderte Menschen geschrieben.",
  );
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S15", () => {
  const report = review("de", "Anna werden bestimmt noch mehr Leute besuchen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S16", () => {
  const report = review("de", "Peter müssen heute noch fünf Schüler anrufen.");
  expect(report.correction).toBeNull();
});
test("Dec 28 audit: DE-S17", () => {
  const report = review(
    "de",
    "Sara haben gestern fünf Leute im Bahnhof gesehen.",
  );
  expect(report.correction).toBeNull();
});

// Independent co-occurring errors; no change to the intended meaning.
test("Dec 28 multi: EN-M05", () => {
  const report = review("en", "I didn't went to work because I was feel sick.");
  expect(report.correction).toBe(
    "I didn't go to work because I was feeling sick.",
  );
});
test("Dec 28 multi: EN-M06", () => {
  const report = review(
    "en",
    "There is two books on the table and both belongs to me.",
  );
  expect(report.correction).toBe(
    "There are two books on the table and both belong to me.",
  );
});
test("Dec 28 multi: EN-M07", () => {
  const report = review(
    "en",
    "She has went to London twice and have met my uncle.",
  );
  expect(report.correction).toBe(
    "She has gone to London twice and has met my uncle.",
  );
});
test("Dec 28 multi: EN-M10", () => {
  const report = review(
    "en",
    "I look forward to hear from you and I hope you replies soon.",
  );
  expect(report.correction).toBe(
    "I look forward to hearing from you and I hope you reply soon.",
  );
});
test("Dec 28 multi: EN-M13", () => {
  const report = review(
    "en",
    "She didn't realized that the documents had already been send.",
  );
  expect(report.correction).toBe(
    "She didn't realize that the documents had already been sent.",
  );
});
test("Dec 28 multi: EN-M16", () => {
  const report = review(
    "en",
    "By the time the meeting started, we had already wrote the report and send it to the manager.",
  );
  expect(report.correction).toBe(
    "By the time the meeting started, we had already written the report and sent it to the manager.",
  );
});
test("Dec 28 multi: EN-M17", () => {
  const report = review(
    "en",
    "Had she knew the risks, she would never have sign the agreement.",
  );
  expect(report.correction).toBe(
    "Had she known the risks, she would never have signed the agreement.",
  );
});
