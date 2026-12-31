import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { examSittingContext } from "./german-participles";

// Targeted developer examples, separate from the independent sample.
// No writing hint should grade or replace the learner's own answer.
const exams = [
  "Prüfung gesitzt",
  "Gestern habe ich die Prüfung gesitzt.",
  "Sie hat letzte Woche eine Prüfung gesitzt.",
  "Ich habe gestern meine Deutschprüfung gesitzt.",
  "Wir haben die letzte Prüfung gesitzt.",
  "Ich habe eine schwere Prüfung gesitzt.",
  "Ich habe heute zwei Prüfungen gesitzt.",
  "Hast du die Prüfung gesitzt?",
  "Er hat die Prüfung schon zweimal gesitzt.",
  "Sie sagt, dass sie die Prüfung gesitzt hat.",
  "Die Prüfung ist gestern gesitzt worden.",
  "Die Prüfung wird nächste Woche gesitzt.",
  "Meine Schwester hat die Prüfung gesitzt.",
  "Am Montag habe ich meine mündliche B2-Prüfung gesitzt.",
  "Ich habe am Freitag die Klausur gesitzt.",
  "Die schriftliche Prüfung habe ich gestern gesitzt.",
  "Nach der Pause haben wir das Examen gesitzt.",
  "Die Prüfungen müssen bald gesitzt werden.",
  "Er hat den Test vorbereitet. Gestern hat er die Prüfung gesitzt.",
  "Leider habe ich die Abschlussprüfung noch nicht gesitzt.",
  "Die Prüfung wurde von den Schülern gesitzt.",
  "Sie hat die Prüfung erfolgreich gesitzt.",
  "Ich habe die Prüfung im Mai gesitzt.",
  "Ich habe die Prüfung in Deutsch gesitzt.",
  "Ich habe diese Prüfung zum ersten Mal gesitzt.",
  "Ich habe die Prüfung vor zwei Tagen gesitzt.",
  "Ich habe in der Schule die Prüfung gesitzt.",
  "Die B1-Prüfung muss von allen Teilnehmern gesitzt werden.",
  "Wir haben die Schulprüfung gesitzt.",
  "Ich habe die Abiturprüfung gesitzt.",
  "Ich habe die Prüfung am 5. Mai gesitzt.",
  "Sie hat die Prüfung am Montag und Dienstag gesitzt.",
  "Die Prüfung wurde am 23. Dezember gesitzt.",
  "Ich habe meine mündliche Abschlussprüfung am Freitag gesitzt.",
  "Mein Bruder hat gestern die Aufnahmeprüfung gesitzt.",
  "Warum hast du die Prüfung nicht gesitzt?",
  "Sie hat die mündliche und die schriftliche Prüfung gesitzt.",
  "Wir haben die große Prüfung letztes Jahr in Köln gesitzt.",
  "Ich habe die Fahrprüfung gesitzt.",
  "Wir haben am Freitag die Theorieprüfung gesitzt.",
  "Sie hat die praktische Fahrprüfung gesitzt.",
  "Die Fachprüfung muss im Januar gesitzt werden.",
  "Er hat gerade die Einbürgerungsprüfung gesitzt.",
  "Hast du die Bachelorprüfung gesitzt?",
  "Gestern habe ich meine Masterprüfung gesitzt.",
  "Sie hat die telc-Prüfung gesitzt.",
  "Er hat die Goethe-Prüfung bereits zweimal gesitzt.",
];
const sitting = [
  "Ich habe in der Prüfung gesitzt.",
  "Ich habe während der Prüfung gesitzt.",
  "Ich habe die ganze Prüfung gesitzt.",
  "Wir haben nach der Prüfung im Park gesitzt.",
  "Ich habe vor der schriftlichen Prüfung gesitzt.",
  "Sie hat bei der Prüfung neben mir gesitzt.",
  "Ich habe die Prüfung bestanden und danach auf der Bank gesitzt.",
  "Nach der Prüfung muss dort gesitzt werden.",
  "Während der Prüfung habe ich gesitzt.",
  "Ich habe bei meiner letzten schriftlichen Prüfung gesitzt.",
  "Ich habe für die Prüfung lange am Schreibtisch gesitzt.",
  "Ich habe die ganze Prüfung über gesitzt.",
  "Ich habe die Prüfung bestanden und danach im Park gesitzt.",
  "Ich habe gestern für die Prüfung gelernt und dann auf dem Sofa gesitzt.",
  "Ich habe vor der Schulprüfung im Flur gesitzt.",
  "Sie hat während der Abiturprüfung hinten gesitzt.",
  "Ich habe die Prüfung am Montag geschrieben und am Dienstag im Park gesitzt.",
  "Wir haben nach der Prüfung am 5. Mai lange gesitzt.",
  "Ich habe nach der Überprüfung auf einer Bank gesitzt.",
  "Ich habe während der Fahrprüfung hinten im Auto gesitzt.",
  "Er hat vor der Theorieprüfung im Flur gesitzt.",
];
const preferences = [
  "I prefer tea than coffee",
  "I prefer tea than coffee.",
  "She prefers coffee than tea.",
  "We prefer walking than driving.",
  "I preferred the train than the bus.",
  "Do you prefer tea than coffee?",
  "My parents prefer green tea than black tea.",
  "They prefer reading books than watching movies.",
  "I prefer English than German.",
  "I usually prefer water than juice.",
  "I prefer green tea than coffee in the morning.",
  "I prefer science fiction than poetry.",
  "I prefer going by train than driving.",
  "I prefer the blue one than the red one.",
  "Do you prefer living in Rome than living in Paris?",
  "I’d prefer reading than writing.",
  "She prefers drinking tea than drinking coffee.",
  "I prefer summer than winter.",
  "I prefer a cup of tea than a cup of coffee.",
  "He prefers a glass of water than juice.",
  "You prefer a piece of cake than a biscuit.",
  "I prefer action movies than dramas.",
  "I prefer horror films than comedies.",
  "We prefer classical music than pop music.",
  "Do you prefer rock music than jazz?",
  "She prefers jazz music than rock music.",
  "They prefer ice cream than cake.",
  "We prefer apple juice than orange juice.",
  "I prefer fruit juice than soda.",
  "He prefers mineral water than tea.",
  "I prefer dark chocolate than milk chocolate.",
  "They prefer train travel than air travel.",
  "She prefers online classes than evening classes.",
  "My sister prefers team sports than individual sports.",
  "I prefer watching movies than playing games.",
];
const unchanged = {
  en: [
    "I prefer tea to coffee.",
    "I prefer tea rather than coffee.",
    "I prefer to walk rather than drive.",
    "I would rather have tea than coffee.",
    "I prefer more tea than coffee.",
    "I prefer warmer tea than this.",
    "More people prefer tea than coffee.",
    "I prefer tea more than coffee.",
    "I prefer tea better than this.",
    "I would prefer not to go.",
    "I prefer less than a teaspoon.",
    "I prefer tea over coffee.",
    "I like tea better than coffee.",
    "I prefer drinking tea to drinking coffee.",
    "I prefer smaller than usual.",
    "I prefer hotter than average.",
    "I prefer larger than normal.",
    "I prefer cooler than usual.",
    "I prefer reading rather than writing.",
    "I prefer going by train to driving.",
    "I prefer tea to coffee in the morning.",
    "More students said they prefer tea than coffee.",
    "I prefer a cup of tea rather than coffee.",
    "I would prefer to walk rather than drive.",
    "I prefer a larger cup of tea than this.",
    "I prefer action movies to dramas.",
    "I prefer action movies rather than dramas.",
    "More people prefer horror films than comedies.",
    "I prefer more ice cream than cake.",
    "I prefer orange juice over apple juice.",
    "I prefer rock music to pop music.",
    "I would prefer to watch movies rather than play games.",
    "I prefer playing games to watching movies.",
  ],
  de: [
    "Ich habe gestern die Prüfung geschrieben.",
    "Gestern habe ich die Prüfung abgelegt.",
    "Die Prüfung wurde abgelegt.",
    "Ich habe in der Prüfung lange gesessen.",
    "Vor der Prüfung habe ich im Flur gesessen.",
    "Ich habe die ganze Prüfung gesessen.",
    "Die Prüfung ist vorbei. Wir haben im Park gesessen.",
    "Die Prüfung muss am Freitag geschrieben werden.",
    "Ich habe meine Fahrprüfung abgelegt.",
    "Sie hat am Dienstag die Theorieprüfung bestanden.",
  ],
};
for (const supportLanguage of ["de", "en", "fa"] as const) {
  const review = (language: "de" | "en", response: string) => {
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
  for (const response of exams)
    test(`exam guidance in ${supportLanguage} / ${response}`, () => {
      const report = review("de", response);
      expect(examSittingContext(response)).toBe(true);
      expect(report.correction).toBeNull();
      expect(report.spellingRevision ?? null).toBeNull();
      expect(report.draftHint).toContain("abgelegt");
      expect(report.draftHint).toContain("geschrieben");
      expect(report.points).toHaveLength(0);
    });
  for (const response of sitting)
    test(`literal sitting in ${supportLanguage} / ${response}`, () => {
      const report = review("de", response);
      expect(examSittingContext(response)).toBe(false);
      expect(report.correction).toBe(response.replace("gesitzt", "gesessen"));
    });
  for (const response of preferences)
    test(`preference in ${supportLanguage} / ${response}`, () => {
      const report = review("en", response);
      const corrected = response.replace(" than ", " to ");
      expect(report.correction).toBe(corrected);
      expect(report.points).toHaveLength(1);
      expect(report.points[0]?.explanation).toContain("prefer");
      expect(review("en", corrected).correction).toBeNull();
    });
  for (const language of ["en", "de"] as const)
    for (const response of unchanged[language])
      test(`control in ${supportLanguage} / ${response}`, () => {
        const report = review(language, response);
        expect(report.correction).toBeNull();
        expect(report.points).toHaveLength(0);
        expect(report.draftHint ?? null).toBeNull();
      });
}
