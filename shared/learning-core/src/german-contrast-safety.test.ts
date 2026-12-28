// Distinguish the German intensifier or modal particle from a conjunction.
// Never fix punctuation by turning an object into the subject of a new clause.
import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import { germanClauseReview } from "./german-clause-review";

const supports = ["fa", "de", "en"] as const;
const inspect = (text: string, lang: (typeof supports)[number]) =>
  buildCorrectionFeedback({
    language: "de",
    response: text,
    supportLanguage: lang,
    verdict: "not_assessed",
    openWriting: true,
  });

// The verb at the right edge can be an infinitive even when its spelling
// is identical to a finite plural verb. Vary modal, tense, position and object.
for (const text of [
  "Wir müssen heute aber die Kinder abholen und nach Hause bringen.",
  "Wir wollten damals aber die Wohnung sehen und nicht das Haus.",
  "Heute möchte ich aber sie besuchen und nicht ihn.",
  "Sie hätte heute aber das Paket abholen können.",
  "Wir sollten heute aber die Wohnung sehen können.",
  "Ich habe dort aber die Kinder spielen sehen.",
  "Heute sehen wir aber die Kinder spielen und lachen.",
  "Ich will morgen aber die Tickets kaufen und nicht verkaufen.",
  "Ich denke, dass er heute aber das Auto kaufen will.",
  "Gestern konnten wir aber die Leute kommen hören.",
  "Nach der Arbeit können wir aber sie treffen und etwas essen.",
  "Sie sagt, dass wir heute aber alle kommen müssen.",
  "Ich muss morgen aber die Rechnung bezahlen können.",
  "Wenn es regnet, können heute aber die Kinder spielen gehen.",
  "Warum sollte ich aber das Buch kaufen wollen?",
  "Du musst heute aber die Kinder besuchen und pünktlich zurückkommen.",
  "Ich möchte heute aber die Mutter anrufen und nicht den Vater.",
  "Sie hat gestern aber die Kinder kommen hören.",
  "Du kannst heute aber die Gäste warten lassen.",
  "Ich weiß, dass heute aber die Kinder kommen können.",
  "Heute wird er aber die Rechnung bezahlen müssen.",
  "Ich muss aber die Kinder sehen.",
  "Das ist aber schön.",
  "Sie spielen heute aber wirklich gut.",
  "Er ist heute aber sehr müde.",
  "Die Kinder kommen aber heute zu spät.",
  "Ich habe gestern aber die Kinder spielen lassen.",
  "Peter hat Maria aber die Kinder besuchen lassen.",
  "Können wir morgen aber die Kinder besuchen gehen?",
  "Du kannst mir aber die Unterlagen zeigen und danach gehen.",
  "Das ist doch aber nur ein Beispiel.",
  "Was wir hier aber die Kinder machen lassen, ist wichtig.",
]) {
  test("particle inside the predicate / " + text, () => {
    expect(
      germanClauseReview(text, "de").filter(
        (i) => i.ruleId === "contrastComma",
      ),
    ).toHaveLength(0);
    for (const support of supports) {
      const value = inspect(text, support);
      expect(value.correction).toBeNull();
      expect(value.verdict).toBe("not_assessed");
      expect(value.response).toBe(text);
      expect(value.draftHint).toBeUndefined();
    }
  });
}
// Explicit predicates in different clauses must still receive a comma and
// an explanation in the selected support language, plus an example to try.
for (const text of [
  "Ich war gestern krank aber meine Freunde waren bei mir.",
  "Das sieht gut aus aber ich weiß es nicht.",
  "Die Jacke ist sehr schön aber zu teuer.",
  "Er spielt nicht nur Fußball sondern auch Handball.",
  "Morgen habe ich keine Zeit aber meine Freunde kommen trotzdem.",
  "Sie ist nett aber ihre Freunde sind unfreundlich.",
  "Ich weiß, dass er kommen kann aber sie möchte heute nicht.",
  "Ich muss heute arbeiten aber die Kinder spielen im Garten.",
  "Wir möchten früher gehen aber sie bleiben bis morgen.",
  "Der Kurs ist gut aber zu teuer.",
  "Ich bleibe nicht hier sondern fahre nach Hause.",
  "Sie arbeitet heute nicht im Büro sondern zu Hause.",
  "Die Wohnung ist sehr schön aber zu teuer.",
  "Gestern war ich krank aber er hat mich besucht.",
  "Ich möchte zu Hause bleiben aber meine Freunde gehen ins Kino.",
]) {
  test("contrast between clauses / " + text, () => {
    const notes = new Set<string>(),
      practice = new Set<string>(),
      target = text.replace(/ (aber|sondern) /u, ", $1 ");
    for (const lang of supports) {
      const value = inspect(text, lang);
      expect(value.correction).toBe(target);
      expect(value.points).toHaveLength(1);
      expect(value.example).toBeTruthy();
      expect(value.example).not.toBe(target);
      expect(value.nextExercise).toBeTruthy();
      notes.add(value.points[0]!.explanation);
      practice.add(value.nextExercise!);
      expect(renderCorrectionFeedback(value)).toContain(
        "data-correction-section=",
      );
      for (const sentence of [target, value.example!])
        expect(inspect(sentence, lang).correction).toBeNull();
    }
    expect(notes.size).toBe(3);
    expect(practice.size).toBe(3);
  });
}
// A question about one clause must still teach a separate, undisputed
// grammatical fact. Never turn either interpretation into an answer key.
for (const [text, words] of [
  [
    "Falls der Plan abgelehnt wird werden, müssen wir uns erneut mit die Folgen befassen.",
    ["abgelehnt wird", "abgelehnt werden wird", "mit den Folgen"],
  ],
  [
    "Wenn das Projekt verschoben wird werden, sollten wir uns mit die Kosten befassen.",
    ["verschoben wird", "verschoben werden wird", "mit den Kosten"],
  ],
  [
    "Falls die Regelung geändert wird werden, müssen wir uns auch mit die Auswirkungen befassen.",
    ["geändert wird", "geändert werden wird", "mit den Auswirkungen"],
  ],
] as const) {
  test("independent case during a tense choice / " + text, () => {
    for (const support of supports) {
      const value = inspect(text, support);
      expect(value.verdict).toBe("not_assessed");
      expect(value.correction).toBeNull();
      expect(value.points).toHaveLength(0);
      for (const word of words) expect(value.draftHint).toContain(word);
      expect(renderCorrectionFeedback(value)).toContain("data-draft-hint");
    }
  });
}
// If was could denote the actor, ask instead of changing its number.
// Still present the independent passive correction and the choice of roles.
for (const text of [
  "Was die Forscher bisher übersehen hat, ist der Umstand, dass den Familien eine Frist hätte eingeräumt müssen werden.",
  "Was die Gerichte bislang übersehen hat, ist der Umstand, dass den Klägern eine Frist hätte eingeräumt müssen werden.",
]) {
  test(
    "verb-order guidance and subject choice appear together / " + text,
    () => {
      for (const lang of supports) {
        const f = inspect(text, lang);
        expect(f.draftHint).toContain("übersehen haben");
        expect(f.draftHint).toContain("übersehen hat");
        expect(f.draftHint).toContain("werden müssen");
        expect(f.verdict).toBe("not_assessed");
        expect(f.correction).toBeNull();
        expect(f.points).toHaveLength(0);
      }
    },
  );
}

// The same dative is required when the tense is already clear. A
// feminine singular die needs der. Leave that separate reading alone.
for (const [original, target] of [
  [
    "Wir müssen uns mit die Folgen befassen.",
    "Wir müssen uns mit den Folgen befassen.",
  ],
  ["Ich befasse mich mit die Kosten.", "Ich befasse mich mit den Kosten."],
  [
    "Wir sollten uns genauer mit die Probleme befassen.",
    "Wir sollten uns genauer mit den Problemen befassen.",
  ],
  [
    "Die Stadt befasst sich mit die Risiken.",
    "Die Stadt befasst sich mit den Risiken.",
  ],
  [
    "Falls das Gesetz geändert wird, müssen wir uns erneut mit die Auswirkungen befassen.",
    "Falls das Gesetz geändert wird, müssen wir uns erneut mit den Auswirkungen befassen.",
  ],
] as const) {
  test("dative complements across the clause boundary / " + original, () => {
    const notes = new Set<string>(),
      practice = new Set<string>();
    for (const support of supports) {
      const f = inspect(original, support);
      expect(f.verdict).toBe("not_assessed");
      expect(f.correction).toBe(target);
      notes.add(f.points[0]!.explanation);
      practice.add(f.nextExercise!);
      expect(f.example).toBeTruthy();
      expect(f.draftHint).toBeUndefined();
      expect(inspect(target, support).correction).toBeNull();
    }
    expect(notes.size).toBe(3);
    expect(practice.size).toBe(3);
  });
}
// Do not use a whole-sentence plural guess for a singular subject or article.
for (const text of [
  "Sie befasst sich mit der Frage.",
  "Wir befassen uns mit den Folgen.",
  "Wir müssen uns mit dem Problem befassen.",
  "Ich befasse mich mit der Wirkung.",
  "Wenn die Regeln geändert werden, prüfen wir die Folgen.",
]) {
  test("preserve ordinary complements / " + text, () => {
    expect(inspect(text, "de").correction).toBeNull();
  });
}
