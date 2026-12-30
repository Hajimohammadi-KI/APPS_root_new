import { expect, test } from "bun:test";
import { freeWritingHints } from "./free-writing";
import { buildCorrectionFeedback } from "./correction-feedback";

// These catalog sentences used to lose past time, keep half of a spelling
// error or change just the first word. Protect scope and real-word readings.
for (const [lang, x, y] of [
  ["en", "They must forgot.", "They must have forgotten."],
  [
    "en",
    "He must forgot the keys yesterday.",
    "He must have forgotten the keys yesterday.",
  ],
  ["en", "my sisters live in canada.", "My sisters live in Canada."],
  ["en", "in python, i can open a file.", "In Python, I can open a file."],
  [
    "de",
    "Was ist der unterschied zwichen einer Klass und einer Struktur?",
    "Was ist der Unterschied zwischen einer Klasse und einer Struktur?",
  ],
] as const)
  test("preserve meaning during repair: " + x, () => {
    expect(freeWritingHints(x, lang, "fa")?.correction).toBe(y);
    expect(freeWritingHints(y, lang, "fa")?.correction).toBeFalsy();
  });
test("do not infer past events, names or a coding context from a noun alone", () => {
  for (const x of [
    "We must forget the past.",
    "They must have forgotten.",
    "I saw a python in the zoo.",
    "We saw a Canada goose.",
    "We must forgot our bags tomorrow.",
  ]) {
    expect(freeWritingHints(x, "en", "fa")?.correction, x).toBeFalsy();
  }
  expect(
    freeWritingHints("Frau Klass ist in Wien.", "de", "fa")?.correction,
  ).toBeFalsy();
});

// Authored diagnostic examples, not human ratings. Check several errors in
// one draft as well as a paraphrase outside the catalog at each level.
const examples = {
  en: {
    A2: [
      [
        "They playing football now. She will to call you.",
        "They are playing football now. She will call you.",
      ],
      [
        "We going to travel in May. You must to wear a helmet.",
        "We are going to travel in May. You must wear a helmet.",
      ],
      [
        "This room is more smaller than mine. This is the most cheapest hotel.",
        "This room is smaller than mine. This is the cheapest hotel.",
      ],
      [
        "She goed home. He buyed a new phone.",
        "She went home. He bought a new phone.",
      ],
      ["Please call I. Can you help we?", "Please call me. Can you help us?"],
    ],
    B1: [
      [
        "We have lived here since two years. The room is enough big.",
        "We have lived here for two years. The room is big enough.",
      ],
      [
        "She works here since 2020. I have known her since ten years.",
        "She has worked here since 2020. I have known her for ten years.",
      ],
      [
        "She can swim, doesn’t she? You’re ready, isn’t it?",
        "She can swim, can’t she? You’re ready, aren’t you?",
      ],
      [
        "The book who I read was long. It depends of the weather.",
        "The book that I read was long. It depends on the weather.",
      ],
      [
        "The quality of these photographs are excellent. Everybody know the answer.",
        "The quality of these photographs is excellent. Everybody knows the answer.",
      ],
    ],
    B2: [
      [
        "This time tomorrow, I will travelling. At ten tomorrow, she will working.",
        "This time tomorrow, I will be travelling. At ten tomorrow, she will be working.",
      ],
      [
        "If we had known, we would have help you. She must left early.",
        "If we had known, we would have helped you. She must have left early.",
      ],
      [
        "I am working since eight. We are waiting here since noon.",
        "I have been working since eight. We have been waiting here since noon.",
      ],
      [
        "She asked where did I live. He asked where did we work.",
        "She asked where I lived. He asked where we worked.",
      ],
      [
        "He must to be tired. This route is very shorter.",
        "He must be tired. This route is much shorter.",
      ],
    ],
    C1: [
      [
        "What I need it is practice. What she wants it is a break.",
        "What I need is practice. What she wants is a break.",
      ],
      [
        "Had we knew about the delay, we would have called.",
        "Had we known about the delay, we would have called.",
      ],
      [
        "This is the method which we relied on it. Turn down it.",
        "This is the method which we relied on. Turn it down.",
      ],
      [
        "She denied to take the files. He admitted to make the mistake.",
        "She denied taking the files. He admitted to making the mistake.",
      ],
      [
        "In 2019, the study has demonstrated a clear effect. In 2020, the team has published the results.",
        "In 2019, the study demonstrated a clear effect. In 2020, the team published the results.",
      ],
    ],
    C2: [
      [
        "The report, published last week, it surprised many readers.",
        "The report, published last week, surprised many readers.",
      ],
      [
        "Only then the implications became clear. Not only she was late, but she also forgot the keys.",
        "Only then did the implications become clear. Not only was she late, but she also forgot the keys.",
      ],
      [
        "The result was promising, however it was inconclusive. The plan was good, however it was expensive.",
        "The result was promising; however, it was inconclusive. The plan was good; however, it was expensive.",
      ],
      [
        "Yesterday the team finish the analysis and sended the report. Last week we choose a topic and writed the report.",
        "Yesterday the team finished the analysis and sent the report. Last week we chose a topic and wrote the report.",
      ],
      [
        "Although the study was small, its method, which were transparent, convinced the reviewers.",
        "Although the study was small, its method, which was transparent, convinced the reviewers.",
      ],
    ],
  },
  de: {
    A2: [
      [
        "Ich habe gestern Suppe kochen. Ich muss heute zu lernen.",
        "Ich habe gestern Suppe gekocht. Ich muss heute lernen.",
      ],
      [
        "Ich interessiere für Musik. Ich warte für den Bus.",
        "Ich interessiere mich für Musik. Ich warte auf den Bus.",
      ],
      [
        "Ich gebe der Mann das Buch. Er trägt einen warme Mantel.",
        "Ich gebe dem Mann das Buch. Er trägt einen warmen Mantel.",
      ],
      [
        "Ich werde arbeite. Ich weiß nicht, ob findet der Kurs statt.",
        "Ich werde arbeiten. Ich weiß nicht, ob der Kurs stattfindet.",
      ],
      [
        "Ich lerne Deutsch, weil ich lebe in Berlin. Ich hoffe, dass er kommt heute.",
        "Ich lerne Deutsch, weil ich in Berlin lebe. Ich hoffe, dass er heute kommt.",
      ],
    ],
    B1: [
      [
        "Die Frau, mit die ich spreche, ist Ärztin. Ich lasse mein Fahrrad zu reparieren.",
        "Die Frau, mit der ich spreche, ist Ärztin. Ich lasse mein Fahrrad reparieren.",
      ],
      [
        "Ich würde gern nach Berlin reist. Ich versuche, früher zu aufstehen.",
        "Ich würde gern nach Berlin reisen. Ich versuche, früher aufzustehen.",
      ],
      [
        "Das Haus wird bauen. Die Schule ist 1990 gebaut geworden.",
        "Das Haus wird gebaut. Die Schule ist 1990 gebaut worden.",
      ],
      [
        "Ich weiß nicht, wann beginnt der Kurs. Er ging, ohne zu sich verabschieden.",
        "Ich weiß nicht, wann der Kurs beginnt. Er ging, ohne sich zu verabschieden.",
      ],
      [
        "Ich bin stolz über meinen Fortschritt. Niemand sind gekommen.",
        "Ich bin stolz auf meinen Fortschritt. Niemand ist gekommen.",
      ],
    ],
    B2: [
      [
        "Sobald die Ergebnisse vorliegen, wir informieren alle Beteiligten.",
        "Sobald die Ergebnisse vorliegen, informieren wir alle Beteiligten.",
      ],
      [
        "Je mehr ich übe, ich spreche sicherer. Sie spricht sowohl Deutsch und Englisch.",
        "Je mehr ich übe, desto sicherer spreche ich. Sie spricht sowohl Deutsch als auch Englisch.",
      ],
      [
        "Die warten Gäste sitzen im Foyer. Hinsichtlich den Ergebnissen bleiben mehrere Fragen offen.",
        "Die wartenden Gäste sitzen im Foyer. Hinsichtlich der Ergebnisse bleiben mehrere Fragen offen.",
      ],
      [
        "Ich spreche mit dem Student. Wir müssen heute eine Entscheidung machen.",
        "Ich spreche mit dem Studenten. Wir müssen heute eine Entscheidung treffen.",
      ],
      [
        "Bis morgen wird sie angekommen haben. Viele lernende wünschen sich mehr Zeit.",
        "Bis morgen wird sie angekommen sein. Viele Lernende wünschen sich mehr Zeit.",
      ],
    ],
    C1: [
      [
        "Das Problem lässt lösen. Die Analyse beruht von sorgfältig dokumentierten Annahmen.",
        "Das Problem lässt sich lösen. Die Analyse beruht auf sorgfältig dokumentierten Annahmen.",
      ],
      [
        "Wie die Autorin zeigt, die Genauigkeit hängt vom Kontext ab.",
        "Wie die Autorin zeigt, hängt die Genauigkeit vom Kontext ab.",
      ],
      [
        "Ein Ergebnis blieb stabil die hohe Präzision. Er hat heute arbeiten gemusst.",
        "Ein Ergebnis blieb stabil: die hohe Präzision. Er hat heute arbeiten müssen.",
      ],
      [
        "Der Befund lässt sich teilweise an die veränderte Stichprobe zurückführen.",
        "Der Befund lässt sich teilweise auf die veränderte Stichprobe zurückführen.",
      ],
      [
        "Die Sprecherin sagt, sie seist krank. Wir analysieren die erhobenen im Rahmen der Studie Daten.",
        "Die Sprecherin sagt, sie sei krank. Wir analysieren die im Rahmen der Studie erhobenen Daten.",
      ],
    ],
    C2: [
      [
        "Die Ergebnisse, die wir gestern präsentiert haben, überzeugt alle Beteiligten.",
        "Die Ergebnisse, die wir gestern präsentiert haben, überzeugen alle Beteiligten.",
      ],
      [
        "Es wären denkbar, dass die Maßnahme unbeabsichtigte Folgen hat. Die Maßnahme könnte unbeabsichtigte Folgen hat.",
        "Es wäre denkbar, dass die Maßnahme unbeabsichtigte Folgen hat. Die Maßnahme könnte unbeabsichtigte Folgen haben.",
      ],
      [
        "Dieser Befund, das muss erwähnt werden bleibt umstritten.",
        "Dieser Befund, das muss erwähnt werden, bleibt umstritten.",
      ],
      [
        "Dieses Ergebnis, das muss betont werden ist vorläufig. Wir müssen jetzt Verantwortung nehmen.",
        "Dieses Ergebnis, das muss betont werden, ist vorläufig. Wir müssen jetzt Verantwortung übernehmen.",
      ],
      [
        "Obwohl die Studie klein war, überzeugte ihre Methode, weil sie war transparent dokumentiert.",
        "Obwohl die Studie klein war, überzeugte ihre Methode, weil sie transparent dokumentiert war.",
      ],
      [
        "Die nach mehrfacher Prüfung bestätigten Abweichung erfordert eine neue Erklärung.",
        "Die nach mehrfacher Prüfung bestätigte Abweichung erfordert eine neue Erklärung.",
      ],
    ],
  },
} as const;

// Similar but legitimate forms involve a change of meaning, regional usage,
// reported speech, a question or a different clause boundary.
const preserve = {
  en: [
    "I stopped to smoke last year.",
    "I was boring during the lecture.",
    "I am liking this song.",
    "We would live in Madrid.",
    "I studied when you called.",
    "I am working since you are ill.",
    "Since last week, we have worked here.",
    "I hope they will travel in May.",
    "The report that she published surprised us.",
    "In 2020, she said the team has published enough.",
    "The report, however, was inconclusive.",
    "What I need is time.",
    "If she were here, she would know.",
    "Only then did I understand.",
    "He admitted to making a mistake.",
    "There was enough clear water.",
    "She asked where I lived.",
    "I know she can swim, can’t she?",
    "You must be tired.",
    "The most carefully designed study won.",
  ],
  de: [
    "Ich hab heute Zeit.",
    "Die Autorin berichtete, sie habe die Daten geprüft.",
    "Sie sagt, sie sei krank.",
    "Sie haben den Bus für uns bestellt.",
    "Ich warte hier für dich.",
    "Ich habe ihn kochen sehen.",
    "Das Haus ist alt geworden.",
    "Sie hat gestern arbeiten müssen.",
    "Wir sprechen sowohl Deutsch als auch Englisch.",
    "Die lernenden Kinder freuen sich.",
    "Die Ergebnisse, die ich gestern präsentiert habe, überzeugen mich.",
    "Die Frage, die wir gestellt haben, überzeugt niemanden.",
    "Es wären mehrere Lösungen denkbar.",
    "Ich werde heute arbeiten.",
    "Sie sagte, du seist krank.",
    "Ich helfe dem Studenten.",
    "Er ging, ohne sich zu verabschieden.",
    "Das Problem lässt mich nicht los.",
    "Obwohl sie müde war, arbeitete sie weiter.",
    "Ich weiß, dass er heute kommt.",
  ],
};

for (const language of ["en", "de"] as const) {
  for (const [level, rows] of Object.entries(examples[language])) {
    for (const [input, key] of rows)
      test(language + " " + level + " open: " + input, () => {
        for (const support of ["fa", language] as const) {
          const draft = freeWritingHints(input, language, support);
          expect(draft?.correction, input).toBe(key);
          expect(
            draft?.points.every(
              (p) => p.explanation.trim() && input.includes(p.original),
            ),
          ).toBe(true);
          expect(
            freeWritingHints(key, language, support)?.correction,
            key,
          ).toBeFalsy();
        }
        const shown = buildCorrectionFeedback({
          language,
          response: input,
          // A free draft can be opened from an unrelated lesson. Its
          // current topic must not override this particular explanation.
          rule: "Unrelated lesson on be or sein",
          openWriting: true,
          verdict: "not_assessed",
          supportLanguage: "fa",
        });
        expect(shown.response).toBe(input);
        expect(shown.verdict).toBe("not_assessed");
        expect(shown.correction).toBe(key);
        expect(shown.rule).not.toContain("Unrelated lesson");
        expect(shown.rule.trim().length).toBeGreaterThan(0);
      });
  }
  test(language + " leave valid forms unchanged", () => {
    for (const text of preserve[language])
      expect(
        freeWritingHints(text, language, "fa")?.correction,
        text,
      ).toBeFalsy();
  });
}
