import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Exercise the public open-writing path so a detector cannot silently grant
// credit or change the learner's draft while offering an academic correction.
function review(language: "de" | "en", response: string) {
  const result = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    supportLanguage: "fa",
    verdict: "not_assessed",
  });
  expect(result.verdict).toBe("not_assessed");
  expect(result.response).toBe(response);
  return result;
}

// Include unseen contexts alongside the original misses to catch rules
// which merely memorize one exercise or misplace a clause boundary.
const repairs = {
  de: [
    [
      "Wenn eine Kante ist falsch, korrigieren wir sie.",
      "Wenn eine Kante falsch ist, korrigieren wir sie.",
    ],
    [
      "Ich arbeite sorgfältig, weil das ist eine Bachelorarbeit.",
      "Ich arbeite sorgfältig, weil das eine Bachelorarbeit ist.",
    ],
    [
      "Ich weiß nicht, was sollte ich machen.",
      "Ich weiß nicht, was ich machen sollte.",
    ],
    [
      "Obwohl die Daten sind unvollständig, funktioniert der Algorithmus.",
      "Obwohl die Daten unvollständig sind, funktioniert der Algorithmus.",
    ],
    [
      "Ich habe mit die Professorin gesprochen.",
      "Ich habe mit der Professorin gesprochen.",
    ],
    ["Heute ich analysiere die Daten.", "Heute analysiere ich die Daten."],
    // Keep V2 feedback when there really is a complete subordinate clause.
    [
      "Wenn die Daten vorliegen, ich überprüfe die Ergebnisse.",
      "Wenn die Daten vorliegen, überprüfe ich die Ergebnisse.",
    ],
    [
      "Da wir Zeit haben, wir analysieren die Daten.",
      "Da wir Zeit haben, analysieren wir die Daten.",
    ],
    ["Ich muss die Methode erkläre.", "Ich muss die Methode erklären."],
    [
      "Ich interessiere für maschinelles Lernen.",
      "Ich interessiere mich für maschinelles Lernen.",
    ],
    [
      "Wir prüfen, ob die Ergebnisse sind zuverlässig.",
      "Wir prüfen, ob die Ergebnisse zuverlässig sind.",
    ],
    [
      "Morgen wir überprüfen die Ergebnisse.",
      "Morgen überprüfen wir die Ergebnisse.",
    ],
    ["Ich möchte das Modell beschreibe.", "Ich möchte das Modell beschreiben."],
    [
      "Wir fragen uns, was sollten wir tun.",
      "Wir fragen uns, was wir tun sollten.",
    ],
    [
      "Wir interessieren für künstliche Intelligenz.",
      "Wir interessieren uns für künstliche Intelligenz.",
    ],
    [
      "Sie hat mit die Dozentin telefoniert.",
      "Sie hat mit der Dozentin telefoniert.",
    ],
    ["Ich spreche mit die Professorin.", "Ich spreche mit der Professorin."],
    [
      "Ich weiß nicht, wie soll ich die Frage beantworten.",
      "Ich weiß nicht, wie ich die Frage beantworten soll.",
    ],
  ],
  en: [
    ["I don't know what should I do.", "I don't know what I should do."],
    ["She explained me the algorithm.", "She explained the algorithm to me."],
    [
      "The algorithm work well on small graphs.",
      "The algorithm works well on small graphs.",
    ],
    ["Yesterday I analyze the data.", "Yesterday I analyzed the data."],
    [
      "We don’t know where should we start.",
      "We don’t know where we should start.",
    ],
    ["He explained us the new models.", "He explained the new models to us."],
    [
      "This model perform well on small datasets.",
      "This model performs well on small datasets.",
    ],
    ["Last week we analyse the results.", "Last week we analysed the results."],
  ],
} as const;

for (const language of ["de", "en"] as const) {
  for (const [draft, corrected] of repairs[language]) {
    test(`ungraded ${language} draft · ${draft}`, () => {
      const report = review(language, draft);
      expect(report.correction).toBe(corrected);
      expect(
        report.points.some((point) =>
          /\p{Script=Arabic}/u.test(point.explanation),
        ),
      ).toBe(true);
      // Rechecking a corrected answer and quoting an error for discussion
      // must both be safe even when the words match a known pattern.
      expect(review(language, corrected).correction).toBeNull();
      expect(review(language, `“${draft}”`).correction).toBeNull();
    });
  }
}

// Similar surface forms can be valid in direct questions, narrative
// present, object clauses, and sentences with plural or compound subjects.
const preserve = {
  de: [
    "Was sollte ich machen?",
    "Ich weiß nicht. Was sollte ich machen?",
    "Ich versuche, die Professorin zu erreichen.",
    "Er interessiert die Studierenden für maschinelles Lernen.",
    "Ich rede mit den Professorinnen.",
    "Das ist eine Bachelorarbeit.",
    "Ich muss erklären, wie ich die Methode anwende.",
    "Da ist eine Kante falsch.",
    "Was ich analysiere, ist die Verteilung.",
    // The comma can introduce a nonfinite group with an accusative object,
    // or a new main clause after a fronted adverb. Neither requires inversion.
    "Wenn wir versuchen, sie analysieren zu lassen, entstehen Kosten.",
    "Wenn wir versuchen, sie überprüfen zu lassen, entstehen Kosten.",
    "Wenn wir versuchen, sie arbeiten zu lassen, bleiben sie ruhig.",
    "Wenn ich plane, sie lesen zu lassen, brauche ich Zeit.",
    "Damit ist die Frage beantwortet, ich überprüfe jetzt die Daten.",
    "Da liegt ein Fehler vor, ich prüfe die Rechnung.",
    "Seitdem arbeiten wir zusammen, wir analysieren die Daten.",
    "Da ist ein Problem, ich komme gleich.",
    "Damit endet die Sitzung, ich überprüfe die Ergebnisse.",
    "Heute analysiere ich die Daten und morgen die Ergebnisse.",
  ],
  en: [
    "What should I do?",
    "I don't know what should be done.",
    "I don't know. What should I do?",
    "She explained me to the team.",
    "The algorithm and the model work well on small graphs.",
    "I saw the algorithm work well on small graphs.",
    "The algorithms work well on small graphs.",
    "Yesterday I analyze the data, today I present the results.",
    "Yesterday I analyze the data. Today I present the results.",
    "Yesterday I analyzed the data.",
  ],
} as const;
for (const language of ["de", "en"] as const) {
  for (const text of preserve[language]) {
    test(`leave intact · ${text}`, () => {
      expect(review(language, text).correction).toBeNull();
    });
  }
}

// Spoken and narrative choices need a register note, not a counted error.
test("keep deliberate register choices distinct from grammar errors", () => {
  expect(
    review("de", "Weil das ist eine Bachelorarbeit.").points[0]?.kind,
  ).toBe("style");
  expect(review("en", "Yesterday I analyze the data.").points[0]?.kind).toBe(
    "style",
  );
});
