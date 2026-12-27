import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const inspect = (
  language: "en" | "de",
  response: string,
  supportLanguage: "en" | "de" | "fa" = "fa",
) =>
  buildCorrectionFeedback({
    language,
    response,
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });

// A past condition does not fix the time of its result. Ask before
// selecting a tense, including on an inverted conditional or second sentence.
for (const [text, now, past] of [
  [
    "If she had agreed, we would finished by now.",
    "would finish",
    "would have finished",
  ],
  [
    "If they had called earlier, he could visited them.",
    "could visit",
    "could have visited",
  ],
  [
    "We waited. Had he stayed, we might spoke yesterday.",
    "might speak",
    "might have spoken",
  ],
  [
    "If we had checked the figures, we would not sent the letter.",
    "would not send",
    "would not have sent",
  ],
  [
    "We would arrived on time if the flight had left earlier.",
    "would arrive",
    "would have arrived",
  ],
] as const)
  test("R35 preserve result time: " + text, () => {
    for (const lang of ["en", "fa", "de"] as const) {
      const report = inspect("en", text, lang);
      expect(report.verdict).toBe("not_assessed");
      expect(report.response).toBe(text);
      expect(report.correction).toBeNull();
      expect(report.draftHint).toContain(past);
      expect(report.draftHint).toContain(now);
      // Persian readers get isolated verb phrases. An external opening
      // guillemet could be stranded on the previous line on a phone.
      if (lang === "fa") expect(report.draftHint).not.toMatch(/[«»]/u);
    }
  });

// Existing valid mixed and past conditionals must never get the question.
for (const text of [
  "If you had called earlier, I would be ready now.",
  "If she had agreed, we would have finished by now.",
  "If the train had stopped there, we could still get home.",
  "Had I stayed, I might have known the reason.",
  "I would have arrived on time if the train had left earlier.",
  "Had she stayed, she would read the report today.",
  "If she had not objected, the plan might go ahead.",
  "He wrote “If he had stayed, he would arrived on time” in his notes.",
])
  test("R35 no ambiguity manufactured: " + text, () => {
    const report = inspect("en", text);
    expect(report.correction).toBeNull();
    expect(report.draftHint).toBeUndefined();
  });

// Transfer errors found in independent authored probes, with fresh contexts.
// Each edit must be idempotent and avoid any incidental style change.
const cases = [
  [
    "en",
    "They suggested to visit the gallery before lunch.",
    "to visit",
    "visiting",
  ],
  ["en", "I am good at to explain complex ideas.", "to explain", "explaining"],
  [
    "en",
    "The researchers insist on to check the original document.",
    "to check",
    "checking",
  ],
  [
    "en",
    "By the time I arrived, the panel had already wrote its decision.",
    "wrote",
    "written",
  ],
  [
    "en",
    "The extent to which earlier decisions may have affected prices remain uncertain.",
    "remain",
    "remains",
  ],
  [
    "en",
    "At no point the committee admitted that the evidence was incomplete.",
    "the committee admitted",
    "did the committee admit",
  ],
  ["en", "The debt should be wrote off in full.", "wrote", "written"],
  [
    "en",
    "The estimate was less robust then we had anticipated.",
    "then",
    "than",
  ],
  [
    "de",
    "Er hat schon seinem Vater geholfen. Sie hat gestern ihren Sohn geholfen.",
    "ihren Sohn",
    "ihrem Sohn",
  ],
  ["de", "Er hat sich um die freie Stelle bewirbt.", "bewirbt", "beworben"],
  ["de", "Die Kosten für das Projekt ist höher als erwartet.", "ist", "sind"],
  // A degree modifier before a comparative does not change the subject.
  [
    "de",
    "Die Kosten für das Verfahren war deutlich geringer als geplant.",
    "war",
    "waren",
  ],
  [
    "de",
    "Wir freuen uns darauf, euch bald wiedersehen.",
    "wiedersehen",
    "wiederzusehen",
  ],
  ["de", "Sie sind letztes Jahr nach Hamburg gezieht.", "gezieht", "gezogen"],
  [
    "de",
    "Angesichts der erheblich Unterschiede baten wir um eine Erklärung.",
    "erheblich",
    "erheblichen",
  ],
  [
    "de",
    "Wir wären gekommen, wenn sie genug Zeit gehabt wäre.",
    "gehabt wäre",
    "gehabt hätte",
  ],
  [
    "de",
    "Die Folgen der Entscheidung wurde bisher unterschätzt.",
    "wurde",
    "wurden",
  ],
  [
    "de",
    "Ungeachtet des alten Gesetz wurden die Anträge bearbeitet.",
    "Gesetz",
    "Gesetzes",
  ],
  ["de", "Das Verfahren müsste sofort geprüft geworden.", "geworden", "werden"],
] as const;
for (const [lang, text, from, to] of cases)
  test("R35 transfer: " + text, () => {
    const r = inspect(lang, text),
      expected = text.replace(from, to);
    expect(r.correction).toBe(expected);
    expect(r.response).toBe(text);
    expect(r.verdict).toBe("not_assessed");
    expect(inspect(lang, expected).correction).toBeNull();
  });

// Do not infer errors from a noun before a preposition, a missing clause
// boundary, a dative plural, or auxiliary verbs in a completed passive.
for (const [lang, text] of [
  ["en", "The editor suggested to me that the paper needed more evidence."],
  ["en", "We discussed the changes they suggested to improve access."],
  ["en", "At no point did the team admit that the plan had changed."],
  ["en", "The report we insisted on to protect our position is missing."],
  ["en", "It was less robust then than it is now."],
  ["en", "The extent to which prices may have changed remains uncertain."],
  ["de", "Sie hat sich beworben und arbeitet jetzt in Bonn."],
  ["de", "Die Kosten für die Reparatur ist er bereit zu tragen."],
  ["de", "Die Folgen der Entscheidung wurde die Behörde nicht los."],
  // Guard against dative forms and nominal auxiliaries in otherwise valid texts.
  ["de", "Die Kosten für das Verfahren ist niemand bereit zu übernehmen."],
  ["de", "Ein solcher Fall wäre denkbar, wenn du mehr Zeit gehabt hättest."],
  ["en", "I would pay the bill if I had the money."],
  ["en", "If I had the cash, I would travel more."],
  ["de", "Wenn ich mehr Zeit gehabt hätte, wäre ich länger geblieben."],
  ["de", "Wir sehen uns morgen wieder."],
  ["de", "Wir freuen uns darauf, dass wir uns bald wiedersehen."],
  ["de", "Sie sind vor Jahren aus Berlin weggezogen."],
  ["de", "Sie ist inzwischen zur Leiterin ernannt worden."],
  ["de", "Wäre sie früher angekommen, wäre alles anders geworden."],
  ["de", "Trotz der erheblich gestiegenen Kosten war der Kurs voll."],
] as const)
  test("R35 literal control: " + text, () => {
    const r = inspect(lang, text);
    expect(r.correction).toBeNull();
    expect(r.response).toBe(text);
  });
