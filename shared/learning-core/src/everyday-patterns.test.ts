import { expect, test } from "bun:test";
import { freeWritingHints } from "./free-writing";
import { compatibleGrammarEdit } from "./grammar-graph";
import { everydayEnglish, everydayGerman } from "./everyday-patterns";

// Frequent errors of Persian-speaking learners that earlier versions left
// without any comment. Each repaired sentence must itself raise no advice.
const repairs = {
  en: [
    ["She can sings well.", "She can sing well."],
    ["He must finds a job.", "He must find a job."],
    ["I want that you help me.", "I want you to help me."],
    ["We want that he comes early.", "We want him to come early."],
    ["There is many people here.", "There are many people here."],
    ["There was several problems.", "There were several problems."],
    ["The informations are useful.", "The information is useful."],
    ["I need some advices.", "I need some advice."],
    [
      "If I will have time, I will call you.",
      "If I have time, I will call you.",
    ],
    ["If it will rain, we will stay home.", "If it rains, we will stay home."],
    ["She is more taller than me.", "She is taller than me."],
    [
      "The model were trained on new data.",
      "The model was trained on new data.",
    ],
    ["My teacher are very kind.", "My teacher is very kind."],
    ["My parents lives in Tehran.", "My parents live in Tehran."],
    ["The students wants to leave.", "The students want to leave."],
    ["The results is clear.", "The results are clear."],
    ["The students has a question.", "The students have a question."],
    ["Every students has a laptop.", "Every student has a laptop."],
    ["We arrived to the station.", "We arrived at the station."],
    [
      "This experiments show a clear trend.",
      "These experiments show a clear trend.",
    ],
    ["One of my friend is a doctor.", "One of my friends is a doctor."],
  ],
  de: [
    ["Er ist ein Buch gelesen.", "Er hat ein Buch gelesen."],
    ["Wir sind einen Brief geschrieben.", "Wir haben einen Brief geschrieben."],
    ["Ich möchte trinken Wasser.", "Ich möchte Wasser trinken."],
    ["Er will lernen Deutsch.", "Er will Deutsch lernen."],
    ["Du sprechst gut Deutsch.", "Du sprichst gut Deutsch."],
    ["Er nehmt den Bus.", "Er nimmt den Bus."],
    ["Wir wohnen in eine Wohnung.", "Wir wohnen in einer Wohnung."],
    ["Ich wohne in ein Dorf.", "Ich wohne in einem Dorf."],
    ["Das ist ein gute Idee.", "Das ist eine gute Idee."],
    ["Ich sehe der Mann.", "Ich sehe den Mann."],
    ["Ich habe keine Zeit für lernen.", "Ich habe keine Zeit zum Lernen."],
    ["Meine Eltern wohnt in Teheran.", "Meine Eltern wohnen in Teheran."],
    ["Die Kinder spielt im Garten.", "Die Kinder spielen im Garten."],
    ["Ich danke dich für die Hilfe.", "Ich danke dir für die Hilfe."],
    ["Das Buch gefällt mich.", "Das Buch gefällt mir."],
    ["Er fragt mir.", "Er fragt mich."],
    ["Sie ist mehr groß als ich.", "Sie ist größer als ich."],
    ["Ich bin älter wie du.", "Ich bin älter als du."],
    ["Der Modell ist gut.", "Das Modell ist gut."],
    ["Das Tisch ist neu.", "Der Tisch ist neu."],
    ["Das Frage ist wichtig.", "Die Frage ist wichtig."],
    ["Ich habe nicht Zeit.", "Ich habe keine Zeit."],
    ["Wir haben nicht Hunger.", "Wir haben keinen Hunger."],
  ],
} as const;

test("R100 RED everyday agreement, case and word-order errors get one exact repair", () => {
  const missed: string[] = [];
  for (const language of ["en", "de"] as const)
    for (const [source, expected] of repairs[language])
      for (const support of ["fa", "en", "de"] as const) {
        const found = freeWritingHints(source, language, support);
        if (found?.correction !== expected)
          missed.push(`${source} -> ${found?.correction ?? "no advice"}`);
        else if (freeWritingHints(expected, language, support))
          missed.push(`${expected} is not stable`);
        if (
          support === "fa" &&
          found?.points.some((p) => !/\p{Script=Arabic}/u.test(p.explanation))
        )
          missed.push(`${source} has no Persian explanation`);
      }
  expect([...new Set(missed)]).toEqual([]);
});

// Each of these resembles an error above but has a valid reading.
const valid = {
  en: `There is many a reason to stay.
There is a book and several pens on the desk.
That experiments fail is normal.
The informations were filed in court.
If you will wait here, I will call him.
If he will not listen, we will leave.
One of my team is ill.
One of the staff is absent.
We arrived to the sound of music.
We arrived to the station being closed.
She is more tall than wide.
The more students work, the more they learn.
I insist that the model be tested.
Were the model wrong, we would know.
If the model were wrong, we would know.
Every student has a laptop.
Every ten students have one tutor.
The students' needs are clear.
I know the students and teacher are here.
My parents' lives in Tehran were quiet.
The family are at home.
The police are here.
The series is long.
His friends wants are few.
I want that book.
I want that one you showed me.
This works well.
He can use this.`,
  de: `Die Daten prüft der Forscher.
Meine Eltern kennt er gut.
Die Kinder hat sie abgeholt.
Die Kinder geht das nichts an.
Die Kinder spielt ein Schauspieler.
Die Kinder ist er los.
Er ist mehr groß als breit.
Er ist älter, wie du weißt.
Er ist so alt wie du.
Der Frau ist kalt.
Der Freundin gefällt das Buch.
Das ist ein guter Plan.
Das ist ein gutes Buch.
Ich sehe der Frau zu.
Ich sehe der Zukunft entgegen.
Er fragt mir Löcher in den Bauch.
Ich ziehe in eine Wohnung.
Wir gehen in ein Dorf.
Ich habe nicht Zeit, sondern Geld.
Ich habe nicht viel Zeit.
Ich danke dir.
Er ist ein Buchhändler.
Ihr sprecht gut Deutsch.
Ihr nehmt den Bus.
Er nimmt den Bus.
Ich möchte trinken.
Ich habe Zeit für dich.
Das Tischtuch ist neu.
Das Mädchen gefällt ihm.`,
} as const;

test("R100 everyday patterns leave similar valid sentences alone", () => {
  const changed = (["en", "de"] as const).flatMap((language) =>
    valid[language]
      .split("\n")
      .map((text) => [text, freeWritingHints(text, language, "en")] as const)
      .filter(([, advice]) => advice)
      .map(([text, advice]) => `${text} -> ${advice!.correction}`),
  );
  expect(changed).toEqual([]);
});

test("R100 dropping will from a condition never lets the speaker change", () => {
  const source = "If it will rain, we will stay home.";
  expect(
    compatibleGrammarEdit(source, "If it rains, we will stay home.", "en"),
  ).toBeTrue();
  for (const other of [
    "If it rains, they will stay home.",
    "If they rain, we will stay home.",
    "If it rains, we will not stay home.",
  ])
    expect(compatibleGrammarEdit(source, other, "en")).toBeFalse();
});

// The edit position is taken from the end of the match.
test("R100 every everyday pattern ends with the text it replaces", () => {
  const seen = new Set<unknown>();
  for (const [rules, rows] of [
    [everydayEnglish, repairs.en],
    [everydayGerman, repairs.de],
  ] as const)
    for (const rule of rules)
      for (const [source] of rows) {
        const found = rule[0].exec(source.slice(0, -1));
        if (!found) continue;
        seen.add(rule);
        expect(found[0].endsWith(found[1]!)).toBeTrue();
      }
  expect(
    [...everydayEnglish, ...everydayGerman]
      .filter((rule) => !seen.has(rule))
      .map((rule) => rule[1] + " " + rule[0].source.slice(0, 60)),
  ).toEqual([]);
});
