import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { detectTextLanguage } from "./language";

for (const sentence of [
  "Der Untersuchung liegt eine anonyme Umfrage zugrunde.",
  "Der Untersuchung liegt eine neue Studie zugrunde.",
  "Der Entscheidung liegt ein Missverständnis zugrunde.",
  "Der Rechnung liegt ein Fehler zugrunde.",
  "Der Untersuchung liegt ein Fragebogen zugrunde.",
  "Der Schule steht ein Haus gegenüber.",
]) {
  test("preserve a fronted dative: " + sentence, () => {
    const feedback = buildCorrectionFeedback({
      language: "de",
      response: sentence,
      supportLanguage: "de",
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(feedback.correction).toBeNull();
  });
}

for (const sentence of [
  "Er spielt heute Fußball.",
  "Er wohnt in Berlin.",
  "Heute regnet es.",
  "Er ging gestern ins Kino.",
  "Anna wohnt in München.",
  "Er arbeitet jeden Tag in Berlin.",
  "Er isst gern Pizza.",
]) {
  test("identify a short German clause: " + sentence, () => {
    expect(detectTextLanguage(sentence)).toBe("de");
  });
}

for (const sentence of [
  "Er spielt with my friends.",
  "Anna studies in Munich.",
  "Hotel Taxi Berlin.",
  "Die",
  "Unknown Placeholder",
  "Er wohnt the house.",
]) {
  test("do not infer German from names or mixed evidence: " + sentence, () => {
    expect(detectTextLanguage(sentence)).not.toBe("de");
  });
}

for (const [sentence, expected] of [
  [
    "Wenn ich das gewusst hätte, ich hätte dich früher angeruft.",
    "Wenn ich das gewusst hätte, ich hätte dich früher angerufen.",
  ],
  [
    "Obwohl ich lange gearbeitet habe, ich bin noch nicht müde.",
    "Obwohl ich lange gearbeitet habe, bin ich noch nicht müde.",
  ],
  [
    "Die Entscheidung, die gestern getreffen wurde, betreffen viele Familien.",
    "Die Entscheidung, die gestern getroffen wurde, betreffen viele Familien.",
  ],
  [
    "Angesichts die steigenden Kosten müssen das Unternehmen seine Strategie ändern.",
    "Angesichts der steigenden Kosten muss das Unternehmen seine Strategie ändern.",
  ],
]) {
  test("offer a bounded German repair: " + sentence, () => {
    const feedback = buildCorrectionFeedback({
      language: "de",
      response: sentence,
      supportLanguage: "de",
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(feedback.correction).toBe(expected);
  });
}

for (const [draft, expected] of [
  [
    "Die Ergebnisse der Studie zeigt, dass die Maßnahme nicht gewirkt haben.",
    "Die Ergebnisse der Studie zeigen, dass die Maßnahme nicht gewirkt hat.",
  ],
  [
    "Die Frage, ob die Ergebnisse übertragbar ist, können derzeit nicht beantwortet werden.",
    "Die Frage, ob die Ergebnisse übertragbar sind, kann derzeit nicht beantwortet werden.",
  ],
])
  test(
    "resolve independent main/subordinate-clause agreement: " + draft,
    () => {
      expect(
        buildCorrectionFeedback({
          language: "de",
          response: draft,
          supportLanguage: "de",
          openWriting: true,
          verdict: "not_assessed",
        }).correction,
      ).toBe(expected);
    },
  );

for (const [response, expected] of [
  [
    "Ich interessiere mich an Geschichte und lese jeden Tag ein Artikel.",
    "Ich interessiere mich für Geschichte und lese jeden Tag einen Artikel.",
  ],
  [
    "Ich gehe zur Arbeit und kaufe jeden Morgen ein Kaffee.",
    "Ich gehe zur Arbeit und kaufe jeden Morgen einen Kaffee.",
  ],
  [
    "Je komplexer die Anforderungen ist, desto sorgfältiger müssen jeder einzelne Schritt dokumentiert werden.",
    "Je komplexer die Anforderungen sind, desto sorgfältiger muss jeder einzelne Schritt dokumentiert werden.",
  ],
  [
    "Je höher die Preise ist, desto genauer müssen jeder einzelne Betrag geprüft werden.",
    "Je höher die Preise sind, desto genauer muss jeder einzelne Betrag geprüft werden.",
  ],
  [
    "Wegen der steigenden Kosten müssen das Unternehmen seine Produktion erhöhen.",
    "Wegen der steigenden Kosten muss das Unternehmen seine Produktion erhöhen.",
  ],
  ["Ich lese jeden Tag und ein Artikel erscheint morgen.", null],
  [
    "Angesichts der steigenden Kosten müssen die Unternehmen ihre Strategie ändern.",
    null,
  ],
  [
    "Je komplexer die Anforderungen sind, desto sorgfältiger müssen die Schritte dokumentiert werden.",
    null,
  ],
  [
    "Die Entscheidung, die gestern getroffen wurde, betreffen viele Familien.",
    null,
  ],
  ["Wenn ich das gewusst hätte, ich hätte dich früher angerufen.", null],
]) {
  test(
    "preserve or repair independently grounded agreement: " + response,
    () => {
      expect(
        buildCorrectionFeedback({
          language: "de",
          response: response!,
          supportLanguage: "de",
          openWriting: true,
          verdict: "not_assessed",
        }).correction,
      ).toBe(expected);
    },
  );
}
