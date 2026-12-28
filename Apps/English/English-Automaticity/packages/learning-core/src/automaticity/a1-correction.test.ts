import { expect, test } from "bun:test";
import { checkClosedAnswer, type ClosedAnswerTask } from "./closed-answer";
import { freeWritingHints } from "../free-writing";

// The final exercise may be stored as a transformation even with a visible gap.
// Score only a known wrong form with all the fixed context intact.
const controlled = [
  [
    "en",
    "A colleague asks about Maya. Complete with am, is or are and write the full sentence: Maya ___ at the office.",
    "Maya is at the office.",
    "Maya are at the office.",
    "Maya was at the office.",
  ],
  [
    "en",
    "At a station, two friends are late. Complete with am, is or are; write the full sentence: They ___ late for the train.",
    "They are late for the train.",
    "They is late for the train.",
    "They were late for the train.",
  ],
  [
    "en",
    "Write the plural of the noun in brackets: Two ___ are waiting outside. (child)",
    "Two children are waiting outside.",
    "Two childs are waiting outside.",
    "Two children are waiting inside.",
  ],
  [
    "en",
    "Use the verb in brackets in the present simple: She ___ to work by bus. (go)",
    "She goes to work by bus.",
    "She go to work by bus.",
    "She can go to work by bus.",
  ],
  [
    "de",
    "Ergänze die passende Form von sein und schreibe den ganzen Satz: Du ___ heute pünktlich.",
    "Du bist heute pünktlich.",
    "Du ist heute pünktlich.",
    "Du warst heute pünktlich.",
  ],
  [
    "de",
    "Ergänze die passende Form von sein und schreibe den ganzen Satz: Ihr ___ im richtigen Raum.",
    "Ihr seid im richtigen Raum.",
    "Ihr sind im richtigen Raum.",
    "Ihr wart im richtigen Raum.",
  ],
  [
    "de",
    "Ergänze die Lücke und schreibe die vollständige Antwort auf Deutsch: Ich ___ Studentin. (sein)",
    "Ich bin Studentin.",
    "Ich bist Studentin.",
    "Ich bin heute Studentin.",
  ],
  [
    "de",
    "Setze die passende Präsensform von haben ein. Schreibe den vollständigen Satz: Ich ___ heute Zeit.",
    "Ich habe heute Zeit.",
    "Ich hat heute Zeit.",
    "Ich hätte heute Zeit.",
  ],
] as const;
for (const [lang, prompt, key, wrong, other] of controlled) {
  test("A1 controlled feedback: " + wrong, () => {
    const task: ClosedAnswerTask = {
      prompt,
      acceptedAnswers: [key],
      terminalFullStop: true,
      modality: "writing",
      responseKind: /Maya|train|pünktlich|Raum/u.test(key)
        ? "transformation"
        : "cloze",
    };
    const result = checkClosedAnswer(task, wrong, lang);
    expect(result.verdict).toBe("needs_repair");
    expect(result.spans.length).toBeGreaterThan(0);
    expect(checkClosedAnswer(task, key, lang).verdict).toBe("pass");
    expect(checkClosedAnswer(task, other, lang).verdict).toBe("not_assessed");
    expect(
      checkClosedAnswer({ ...task, modality: "speaking" }, wrong, lang).verdict,
    ).not.toBe("pass");
    expect(
      checkClosedAnswer({ ...task, prompt: "Write a sentence." }, wrong, lang)
        .verdict,
    ).toBe("not_assessed");
  });
}

// Separate local free-writing suggestions from any controlled verdict. Each
// corrected sentence must itself be stable in Persian and the course language.
const drafts = [
  // The same structures also occur outside the prompted exercise, sometimes
  // alongside another error. The second sentence must retain its meaning.
  [
    "en",
    "On Tuesday I goes to work. At night we watches TV.",
    "On Tuesday I go to work. At night we watch TV.",
  ],
  [
    "en",
    "In the morning I eats bread. In the afternoon they plays football.",
    "In the morning I eat bread. In the afternoon they play football.",
  ],
  [
    "en",
    "We has two cousin and three sister.",
    "We have two cousins and three sisters.",
  ],
  [
    "en",
    "She is at home but he are at work. I has four cousin.",
    "She is at home but he is at work. I have four cousins.",
  ],
  [
    "en",
    "I no speak German. My friend doesn’t drinks tea.",
    "I do not speak German. My friend doesn’t drink tea.",
  ],
  [
    "en",
    "Her lives in Leeds. Him works here.",
    "She lives in Leeds. He works here.",
  ],
  ["en", "I have car. We meet in Friday.", "I have a car. We meet on Friday."],
  [
    "en",
    "Don’t to run in the hall. Do not to touch the screen.",
    "Don’t run in the hall. Do not touch the screen.",
  ],
  [
    "en",
    "How many information do you need? How many money do we have?",
    "How much information do you need? How much money do we have?",
  ],
  [
    "de",
    "Hier liegen zwei Buch. Ich kaufe drei Apfel.",
    "Hier liegen zwei Bücher. Ich kaufe drei Äpfel.",
  ],
  [
    "de",
    "Ich oft lerne Deutsch. Hier trinken man Tee.",
    "Ich lerne oft Deutsch. Hier trinkt man Tee.",
  ],
  [
    "de",
    "Wir haben viele Zeit. Heute haben wir viele Arbeit.",
    "Wir haben viel Zeit. Heute haben wir viel Arbeit.",
  ],
  [
    "de",
    "Das ist Buch. Ich kenne er gut.",
    "Das ist ein Buch. Ich kenne ihn gut.",
  ],
  [
    "de",
    "Der kleine Mädchen liest. Ich sehe er.",
    "Das kleine Mädchen liest. Ich sehe ihn.",
  ],
  [
    "de",
    "Ich lerne Deutsch, denn wohne ich in Bonn. Ich esse jetzt, denn habe ich Hunger.",
    "Ich lerne Deutsch, denn ich wohne in Bonn. Ich esse jetzt, denn ich habe Hunger.",
  ],
  [
    "en",
    "I have two childs. My sister have three boxs.",
    "I have two children. My sister has three boxes.",
  ],
  [
    "en",
    "I have two sister and three brother.",
    "I have two sisters and three brothers.",
  ],
  [
    "en",
    "I is a student. My brother are a teacher.",
    "I am a student. My brother is a teacher.",
  ],
  [
    "en",
    "I can to swim and she can to dance.",
    "I can swim and she can dance.",
  ],
  [
    "en",
    "She go to school and he play football.",
    "She goes to school and he plays football.",
  ],
  [
    "en",
    "My brother study English every evening. She have two childs.",
    "My brother studies English every evening. She has two children.",
  ],
  [
    "en",
    "This is mine phone. This is hers bag.",
    "This is my phone. This is her bag.",
  ],
  [
    "de",
    "Ich habe zwei Buch. Er hat drei Kind.",
    "Ich habe zwei Bücher. Er hat drei Kinder.",
  ],
  [
    "de",
    "Ich habe ein Hund. Mein Bruder hat ein Katze.",
    "Ich habe einen Hund. Mein Bruder hat eine Katze.",
  ],
  [
    "de",
    "Ich bin Studentin. Mein Bruder haben ein Auto.",
    "Ich bin Studentin. Mein Bruder hat ein Auto.",
  ],
  [
    "de",
    "Das ist mein Tasche. Das ist mein Schwester.",
    "Das ist meine Tasche. Das ist meine Schwester.",
  ],
  ["de", "Ich bin müde und du ist hier.", "Ich bin müde und du bist hier."],
  [
    "de",
    "Heute ich gehe zur Schule und morgen ich bleibe zu Hause.",
    "Heute gehe ich zur Schule und morgen bleibe ich zu Hause.",
  ],
  [
    "de",
    "Ich aufstehe um sieben Uhr. Ich habe zwei Bruder.",
    "Ich stehe um sieben Uhr auf. Ich habe zwei Brüder.",
  ],
  // Later examples exposed partial corrections in neighbouring clauses.
  // Keep them separate from any future independent quality measurement.
  [
    "en",
    "He play football. His sister watch TV every night.",
    "He plays football. His sister watches TV every night.",
  ],
  [
    "en",
    "I am a student and she are my friend.",
    "I am a student and she is my friend.",
  ],
  [
    "en",
    "We have three car and two bike.",
    "We have three cars and two bikes.",
  ],
  ["en", "Does she can drive? I can to walk.", "Can she drive? I can walk."],
  [
    "en",
    "This shoes are red. Those shoe are blue.",
    "These shoes are red. Those shoes are blue.",
  ],
  [
    "de",
    "Mein Freund haben ein Hund. Ich habe kein Katze.",
    "Mein Freund hat einen Hund. Ich habe keine Katze.",
  ],
  [
    "de",
    "Ich kann nicht schwimme. Sie kann gut singt.",
    "Ich kann nicht schwimmen. Sie kann gut singen.",
  ],
  [
    "de",
    "Ich fahre in Montag nach Hause. Der Kurs beginnt am acht Uhr.",
    "Ich fahre am Montag nach Hause. Der Kurs beginnt um acht Uhr.",
  ],
] as const;
for (const [language, input, expected] of drafts)
  test("A1 ungraded draft: " + input, () => {
    for (const support of ["fa", language] as const) {
      const result = freeWritingHints(input, language, support);
      expect(result?.correction).toBe(expected);
      expect(
        result?.points.every(
          (p) => p.explanation.trim() && input.includes(p.original),
        ),
      ).toBe(true);
      expect(
        freeWritingHints(expected, language, support)?.correction,
      ).toBeFalsy();
    }
  });

// Guard legitimate purpose clauses, noun uses, reported speech and dates.
test("A1: do not flatten an infinitive of purpose or change reported speech", () => {
  for (const s of [
    "I run as fast as I can to help.",
    "I came as quickly as I could to see her.",
    "Does she can fruit?",
    "That shoe is blue.",
    "It is important that his sister watch TV.",
    "I have three bike helmets.",
  ])
    expect(freeWritingHints(s, "en", "fa")?.correction, s).toBeFalsy();
  for (const s of [
    "Mein Bruder habe Zeit.",
    "Ich fahre am Montag nach Hause.",
    "Ich habe ein Hundert Euro.",
    "Ich kann gut schwimmen.",
    "Der Kurs beginnt am Montag um acht Uhr.",
  ])
    expect(freeWritingHints(s, "de", "fa")?.correction, s).toBeFalsy();
});
// Preserve names, plural subjects, units used as modifiers, local quotations,
// hypothetical clauses and legitimate singular forms. Unknown wording is safe.
for (const [lang, rows] of [
  [
    "en",
    [
      // Compound nouns, possessives, metalinguistic use, other tenses and
      // temporal modifiers must not become short beginner corrections.
      "I have car insurance.",
      "I have two cousin visits planned.",
      "Her works here are on display.",
      "How many information desks do we have?",
      "How many money orders do you need?",
      "We meet in Monday's class.",
      "At night he watches TV.",
      "My friend doesn’t drink tea.",
      "I no longer like eggs.",
      "They had three dogs.",
      // I following a numbered reference is a Roman numeral, not a speaker.
      "Vol. I has three chapters.",
      "Art. I has ten sections.",
      "Ch. I has three pages.",
      "My brother and I are students.",
      "My sisters are teachers.",
      "I have a two year old dog.",
      "I have two fish.",
      "I have two book clubs.",
      "There are two child actors.",
      "She can go to school.",
      "I went as fast as I can to help.",
      "I can swim and he plays football.",
      "I want to swim.",
      "It is important that he play football.",
      "The can to my right is empty.",
      "“I can to swim” is the example.",
      "My brother is a teacher.",
      "This is mine. Her bag is blue.",
    ],
  ],
  [
    "de",
    [
      // Keep reported speech, informal language, currencies and expanded
      // phrases intact when a full correction would need more context.
      "Er wohne in Köln.",
      "Ich hab ein Fahrrad.",
      "Wir haben viele Zeiten gelernt.",
      "Ich kaufe zwei Stück Kuchen.",
      "Der Vater der kleinen Mädchen liest.",
      "Das ist Buch Nummer zwei.",
      "Hier trinkt man Tee.",
      "Ich sehe ihn heute.",
      "Wo wohne ich denn?",
      "Mein Bruder und ich haben Zeit.",
      "Meine Eltern haben ein Auto.",
      "Das ist mein Buch.",
      "Das ist mein Schwesterchen.",
      "Ich habe zwei Stück Kuchen.",
      "Ich habe zwei Euro.",
      "Ich habe ein Buch für meine Schwester.",
      "Du kommst morgen?",
      "Du komm bitte herein.",
      "Ich weiß, dass ich um sieben Uhr aufstehe.",
      "Ich möchte heute aufstehen.",
      "„Ich habe zwei Buch“ ist ein Beispiel.",
      "Ich bin müde und sie ist hier.",
      "Mein Bruder hat kein Auto.",
    ],
  ],
] as const)
  test("A1 preserves surrounding meaning and correct controls " + lang, () => {
    for (const text of rows)
      expect(freeWritingHints(text, lang, "fa")?.correction, text).toBeFalsy();
  });
