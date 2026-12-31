import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

// Independently reproduced gaps in feedback. A correction must itself be
// accepted without another correction, in all three explanation languages.
const fixes = {
  en: [
    ["I have been in London yesterday.", "I was in London yesterday."],
    [
      "My sister has been in Paris last year.",
      "My sister was in Paris last year.",
    ],
    ["We have been at home last night.", "We were at home last night."],
    [
      "They have gone to the park yesterday.",
      "They went to the park yesterday.",
    ],
    ["She has worked from home last week.", "She worked from home last week."],
    ["I have visited Berlin last month.", "I visited Berlin last month."],
    ["I have been there yesterday.", "I was there yesterday."],
    ["He has been ill yesterday.", "He was ill yesterday."],
    ["Yesterday, they have been here.", "Yesterday, they were here."],
    [
      "My parents have been in New York two days ago.",
      "My parents were in New York two days ago.",
    ],
    ["Last Friday I have been at school.", "Last Friday I was at school."],
    ["You have worked in London last year.", "You worked in London last year."],
    ["We have gone home yesterday evening.", "We went home yesterday evening."],
    [
      "They have visited the museum last weekend.",
      "They visited the museum last weekend.",
    ],
    [
      "I like Berlin. I have been there last week.",
      "I like Berlin. I was there last week.",
    ],
  ],
  de: [
    ["Er hat mir besucht.", "Er hat mich besucht."],
    ["Gestern hat er mir besucht.", "Gestern hat er mich besucht."],
    ["Er hat mir gestern besucht.", "Er hat mich gestern besucht."],
    ["Er hat dir letzte Woche besucht.", "Er hat dich letzte Woche besucht."],
    [
      "Wir haben ihm letzte Woche besucht.",
      "Wir haben ihn letzte Woche besucht.",
    ],
    ["Ich habe ihm in Berlin besucht.", "Ich habe ihn in Berlin besucht."],
    ["Hast du mir schon besucht?", "Hast du mich schon besucht?"],
    ["Ihr habt ihm oft besucht.", "Ihr habt ihn oft besucht."],
    [
      "Am Montag hat sie mir in Köln besucht.",
      "Am Montag hat sie mich in Köln besucht.",
    ],
    [
      "Sie hat dir gestern im Krankenhaus besucht.",
      "Sie hat dich gestern im Krankenhaus besucht.",
    ],
    [
      "Er kam nach Hause. Er hat mir besucht.",
      "Er kam nach Hause. Er hat mich besucht.",
    ],
    ["Ich erinnere mich auf den Urlaub.", "Ich erinnere mich an den Urlaub."],
    ["Wir erinnern uns über den Ausflug.", "Wir erinnern uns an den Ausflug."],
    ["Sie erinnert sich für den Termin.", "Sie erinnert sich an den Termin."],
    ["Ich erinnere mich auf dich.", "Ich erinnere mich an dich."],
    ["Sie erinnert sich auf die Reise.", "Sie erinnert sich an die Reise."],
    [
      "Erinnerst du dich noch auf den Abend?",
      "Erinnerst du dich noch an den Abend?",
    ],
    ["Ich erinnere mich mit den Tag.", "Ich erinnere mich an den Tag."],
    ["Ich erinnere mich mit das Fest.", "Ich erinnere mich an das Fest."],
    [
      "Ich erinnere mich mit die Reise. Er fährt mit den Bus.",
      "Ich erinnere mich an die Reise. Er fährt mit dem Bus.",
      2,
    ],
    [
      "Wir erinnern uns gerne auf das Konzert.",
      "Wir erinnern uns gerne an das Konzert.",
    ],
  ],
} as const;
const controls = {
  en: [
    "I have been in London since yesterday.",
    "I have been there since yesterday.",
    "I have been living in Paris since last year.",
    "I have been tired since last week.",
    "I have had this car since last year.",
    "She has worked from home since last week.",
    "We have gone to the park twice in the last week.",
    "They have visited Berlin in the last year.",
    "I have seen a film about yesterday.",
    "I have visited the museum that opened last month.",
    "I have been thinking about last summer.",
    "I have been to London twice.",
    "I have been in London for a week.",
    "I have been at home all day.",
    "I had been in London two days earlier.",
    "I have been there more often than last year.",
    "She told me yesterday that she has been ill.",
  ],
  de: [
    "Ich habe mir die Stadt angesehen.",
    "Sie hat mir den Besuch abgesagt.",
    "Er hat mir gestern geholfen.",
    "Sie hat mir gesagt, dass er uns besucht.",
    "Er hat mir geschrieben und sie besucht.",
    "Ihr habt mir oft geschrieben.",
    "Ich habe mir gestern ein Buch gekauft.",
    "Sie hat ihm gedankt.",
    "Wir haben dir den Besuch abgesagt.",
    "Ich erinnere mich auf der Reise an dich.",
    "Auf der Reise erinnere ich mich an den Urlaub.",
    "Ich erinnere mich auf diese Weise.",
    "Ich erinnere mich mit Freude an den Tag.",
    "Ich erinnere mich mit meinem Bruder an die Reise.",
    "Sie erinnert sich mit uns.",
    "Er erinnert sich mit euch.",
    "Ich erinnere mich auf der Reise.",
    "Ich erinnere mich für immer an ihn.",
    "Er erinnert mich an meinen Vater.",
    "Er erinnert mich auf der Fahrt an den Termin.",
    "Wir freuen uns auf den Ausflug.",
  ],
} as const;

for (const supportLanguage of ["en", "de", "fa"] as const) {
  for (const language of ["en", "de"] as const) {
    const review = (response: string) => {
      const report = buildCorrectionFeedback({
        language,
        response,
        supportLanguage,
        openWriting: true,
        verdict: "not_assessed",
      });
      expect(report.response).toBe(response);
      expect(report.verdict).toBe("not_assessed");
      return report;
    };
    for (const [response, expected, edits = 1] of fixes[language])
      test(`writing feedback in ${supportLanguage} / ${response}`, () => {
        const report = review(response);
        expect(report.correction).toBe(expected);
        expect(report.points).toHaveLength(edits);
        expect(report.points[0]?.explanation).toBeTruthy();
        expect(review(expected).correction).toBeNull();
      });
    for (const response of controls[language])
      test(`safe context in ${supportLanguage} / ${response}`, () => {
        const report = review(response);
        expect(report.correction).toBeNull();
        expect(report.draftHint ?? null).toBeNull();
        expect(report.points).toHaveLength(0);
      });
  }
}
