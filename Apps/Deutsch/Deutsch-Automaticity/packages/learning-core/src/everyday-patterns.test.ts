import { expect, test } from "bun:test";
import { freeWritingHints } from "./free-writing";
import { compatibleGrammarEdit } from "./grammar-graph";
import { everydayEnglish, everydayGerman } from "./everyday-patterns";

// Frequent errors of Persian-speaking learners that earlier versions left
// without any comment. Each repaired sentence must itself raise no advice.
const repairs = {
  en: [
    [
      "The results of the study shows a clear pattern.",
      "The results of the study show a clear pattern.",
    ],
    [
      "The findings of this review suggests a change.",
      "The findings of this review suggest a change.",
    ],
    [
      "One of my friends live in Hamburg.",
      "One of my friends lives in Hamburg.",
    ],
    [
      "One of our colleagues work at the university.",
      "One of our colleagues works at the university.",
    ],
    [
      "We are interested on learning Spanish.",
      "We are interested in learning Spanish.",
    ],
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
    ["I have been to Berlin last year.", "I went to Berlin last year."],
    [
      "She has been to the museum yesterday.",
      "She went to the museum yesterday.",
    ],
    ["He is good in math.", "He is good at math."],
    ["The university have a library.", "The university has a library."],
    ["The cats was hungry.", "The cats were hungry."],
    ["My dogs is tired.", "My dogs are tired."],
    ["People is friendly.", "People are friendly."],
    ["People was very kind.", "People were very kind."],
  ],
  de: [
    [
      "Meine Schwester arbeiten im Krankenhaus.",
      "Meine Schwester arbeitet im Krankenhaus.",
    ],
    ["Sein Bruder arbeiten in Berlin.", "Sein Bruder arbeitet in Berlin."],
    [
      "Ich bin gestern nach Hause gegangt.",
      "Ich bin gestern nach Hause gegangen.",
    ],
    ["Wir sind zur Schule gegangt.", "Wir sind zur Schule gegangen."],
    [
      "Ich möchte ein Termin vereinbaren.",
      "Ich möchte einen Termin vereinbaren.",
    ],
    [
      "Wir möchten ein Termin verschieben.",
      "Wir möchten einen Termin verschieben.",
    ],
    [
      "Ich interessiere mich für die deutschen Sprache.",
      "Ich interessiere mich für die deutsche Sprache.",
    ],
    [
      "Sie interessiert sich für die englischen Sprache.",
      "Sie interessiert sich für die englische Sprache.",
    ],
    ["Ich kaufe mir einen neues Fahrrad.", "Ich kaufe mir ein neues Fahrrad."],
    ["Er kauft sich einen kleines Auto.", "Er kauft sich ein kleines Auto."],
    ["Ich muss morgen früh aufstehe.", "Ich muss morgen früh aufstehen."],
    ["Du musst heute arbeite.", "Du musst heute arbeiten."],
    [
      "Die Ergebnisse der Studie zeigt einen Unterschied.",
      "Die Ergebnisse der Studie zeigen einen Unterschied.",
    ],
    [
      "Die Resultate der Analyse zeigt eine klare Tendenz.",
      "Die Resultate der Analyse zeigen eine klare Tendenz.",
    ],
    ["Ich habe keine Zeit um zu kochen.", "Ich habe keine Zeit, um zu kochen."],
    ["Wir haben Zeit um zu lernen.", "Wir haben Zeit, um zu lernen."],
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
    ["Ich bin 20 Jahre.", "Ich bin 20 Jahre alt."],
    ["Ich habe Angst für Hunde.", "Ich habe Angst vor Hunden."],
    ["Er hat Angst für die Prüfung.", "Er hat Angst vor der Prüfung."],
    ["Ich versuche zu lerne Deutsch.", "Ich versuche, Deutsch zu lernen."],
    [
      "Wir versuchen zu finden eine Wohnung.",
      "Wir versuchen, eine Wohnung zu finden.",
    ],
    ["Ich will dass du kommst.", "Ich will, dass du kommst."],
    ["Er sagt dass er keine Zeit hat.", "Er sagt, dass er keine Zeit hat."],
    ["Ich nehme teil an den Kurs.", "Ich nehme an dem Kurs teil."],
    ["Sie nimmt teil an die Konferenz.", "Sie nimmt an der Konferenz teil."],
    ["Die Text ist lang.", "Der Text ist lang."],
    ["Ich gebe der Mann das Buch.", "Ich gebe dem Mann das Buch."],
    ["Er zeigt den Lehrer einen Brief.", "Er zeigt dem Lehrer einen Brief."],
    ["Meine Tochter ist 5 Jahre.", "Meine Tochter ist 5 Jahre alt."],
    ["Ich helfe der Mann.", "Ich helfe dem Mann."],
    ["Meine Eltern kommen aus der Iran.", "Meine Eltern kommen aus dem Iran."],
    ["Er antwortet mich.", "Er antwortet mir."],
    ["Wir antworten ihn sofort.", "Wir antworten ihm sofort."],
    ["Ich komme aus der Iran.", "Ich komme aus dem Iran."],
    ["Sie kommt aus die Türkei.", "Sie kommt aus der Türkei."],
  ],
} as const;

for (const language of ["en", "de"] as const) {
  for (const support of ["fa", "en", "de"] as const) {
    test(`R100 ${language} agreement, case and word-order repairs with ${support} explanations`, () => {
      const missed: string[] = [];
      for (const [source, expected] of repairs[language]) {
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
  }
}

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
It is more long than wide.
She is more kind than clever.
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
I have been to Berlin.
I have been to Berlin twice in the last year.
I have been to Berlin since last year.
She has been to the museum this week.
The food is good in Berlin.
He is good in small groups.
He is good in the role.
The university have changed their minds.
The university has a library.
The team have a meeting.
The cat's bowl is empty.
The cats were hungry.
People is a magazine.
People is available online.
The people is a legal concept.
The results of the study show a clear pattern.
The results of the study she shows us are surprising.
One of my friends lives in Hamburg.
I heard one of my friends live in concert.
One of my friends and I live in Hamburg.
We were interested on learning that the class was free.
We are interested on learning that our course is full.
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
Das Mädchen gefällt ihm.
Ich bin 20 Jahre alt.
Ich bin 20 Jahre älter als du.
Ich bin 20 Jahre dort gewesen.
Ich habe Angst um dich.
Ich helfe der Frau.
Ich helfe den Freunden.
Mein Bruder ist 20 Jahre älter.
Ich habe für Hunde Futter.
Ich versuche zu lernen.
Ich versuche, Deutsch zu lernen.
Ich will das nicht.
Ich weiß, dass er kommt.
Ich nehme teil an den Kursen.
Ich nehme teil an dem Kurs.
Ich nehme den Kurs ernst.
Die Texte sind lang.
Ich gebe der Frau das Buch.
Ich gebe den Männern das Buch.
Ich gebe den Lehrern das Buch.
Ich gebe den Brief der Frau.
Das Buch gibt der Mann der Frau.
Er antwortet mir.
Ich komme aus der Schweiz.
Ich komme aus dem Iran.
Ich komme aus den Niederlanden.
Ich komme aus der Iran-Ausstellung.
Meine Schwester und ich arbeiten im Krankenhaus.
Meine Schwester arbeiten zu sehen, macht mir Freude.
Die Ergebnisse der Studie zeigt der Forscher.
Die Ergebnisse der Studie zeigt eine neue Grafik.
Die Ergebnisse der Studie zeigt ein Diagramm.
Ich möchte ein Terminangebot bekommen.
Ich kaufe mir einen neuen Fahrradhelm.
Ich interessiere mich für die deutschen Sprachen.
Ich habe keine Zeit um acht Uhr.
Ich habe Zeit, um zu kochen.
Ich muss morgen früh aufstehen.
Ich bin gestern nach Hause gegangen.`,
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

// Some speakers use these wordings, so the note must not call them mistakes.
test("R100 regional and informal variants are explained as such", () => {
  for (const [source, language, note] of [
    ["He is good in math.", "en", /some speakers/u],
    ["The university have a library.", "en", /British/u],
    ["Ich bin 20 Jahre.", "de", /Umgangssprache/u],
  ] as const)
    expect(
      freeWritingHints(source, language, language)?.points[0]?.explanation,
    ).toMatch(note);
});
