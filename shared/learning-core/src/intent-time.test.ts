import { test, expect } from "bun:test";
import { reviewIntent } from "./intent-review";
import { buildCorrectionFeedback } from "./correction-feedback";

const starts = "پروژه در سال ۲۰۲۰ شروع شد.";
const ends = "دوره در سال ۲۰۱۹ به پایان رسید.";
const duration = "جلسه دو ساعت طول کشید.";

test("W29 only the year or duration of the same event is evidence, never a grammar grade", () => {
  for (const [language, intendedMeaningFa, response, evidence, label] of [
    ["en", starts, "The project started in 2021.", "2021", "شروع"],
    ["de", starts, "Das Projekt begann im Jahr 2021.", "2021", "شروع"],
    ["de", starts, "2021 begann das Projekt.", "2021", "شروع"],
    ["en", starts, "In 2021, the project began.", "2021", "شروع"],
    ["en", ends, "The course ended in 2018.", "2018", "پایان"],
    ["de", ends, "Der Kurs endete 2018.", "2018", "پایان"],
    [
      "en",
      "جلسه نه ساعت طول کشید.",
      "The meeting lasted two hours.",
      "two hours",
      "مدت",
    ],
    [
      "de",
      "جلسه نه ساعت طول کشید.",
      "Die Sitzung dauerte zwei Stunden.",
      "zwei Stunden",
      "مدت",
    ],
    ["en", duration, "The meeting lasted three hours.", "three hours", "مدت"],
    [
      "de",
      duration,
      "Die Sitzung dauerte drei Stunden.",
      "drei Stunden",
      "مدت",
    ],
    [
      "de",
      "پروژه ۳ سال طول کشید.",
      "Das Projekt dauerte 5 Jahre.",
      "5 Jahre",
      "مدت",
    ],
    [
      "en",
      "پروژه ۳ سال طول کشید.",
      "The project lasted 5 years.",
      "5 years",
      "مدت",
    ],
  ] as const) {
    const feedback = buildCorrectionFeedback({
      language,
      intendedMeaningFa,
      response,
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(feedback.meaningIssues, response).toHaveLength(1);
    expect(feedback.meaningIssues?.[0], response).toEqual({
      kind: "time",
      evidence,
      note: expect.stringContaining(label),
    });
    expect(feedback.correction, response).toBeNull();
    expect(feedback.verdict).toBe("not_assessed");
  }
});

test("W29 dates with uncertain precision, identity, scope or calendar cannot fall back to raw number comparison", () => {
  for (const [lang, fa, answer] of [
    ["en", starts, "The project began in 2020."],
    ["de", starts, "Im Jahr 2020 begann das Projekt."],
    ["en", starts, "The course began in 2021."],
    ["de", starts, "Der Kurs begann 2021."],
    ["en", starts, "Her second project began in 2021."],
    ["de", starts, "Das zweite Projekt begann 2021."],
    ["en", starts, "The project probably started in 2021."],
    ["de", starts, "Das Projekt begann um 2021."],
    ["de", starts, "Das Projekt begann nicht vor 2021."],
    ["en", starts, "The project did not start until 2021."],
    [
      "en",
      "پروژه دوم در سال ۲۰۲۰ شروع شد.",
      "The second project did not start until 2020.",
    ],
    [
      "en",
      "پروژه من در سال ۲۰۲۰ شروع شد.",
      "My project did not start until 2020.",
    ],
    ["en", "پروژه حدود سال ۲۰۲۰ شروع شد.", "The project started in 2021."],
    ["de", "پروژه در سال ۱۴۰۰ شروع شد.", "Das Projekt begann 2021."],
    [
      "de",
      "پروژه در سال ۲۰۲۰ آغاز شد. پروژه در سال ۲۰۲۲ آغاز شد.",
      "Das Projekt begann 2022. Das Projekt begann 2020.",
    ],
    ["en", starts, "The project ended in 2021."],
    ["de", starts, "Das Projekt endete 2021."],
    ["en", duration, "The meeting lasted two hours."],
    ["de", duration, "Das Treffen dauerte 120 Minuten."],
    ["en", duration, "The meeting lasted about 3 hours."],
    ["de", duration, "Der Kurs dauerte drei Stunden."],
    ["en", "جلسه ما دو ساعت طول کشید.", "Their meeting lasted three hours."],
    ["en", duration, "The meeting lasted two and a half hours."],
    ["de", duration, "Die Sitzung dauerte nicht drei Stunden."],
  ] as const) {
    expect(
      reviewIntent(fa, answer, lang).filter((x) =>
        ["time", "date", "quantity"].includes(x.kind),
      ),
      answer,
    ).toEqual([]);
  }
});

test("Non-temporal numbers still receive quantity feedback", () => {
  expect(
    reviewIntent("ما ۲۰۲۰ کتاب خریدیم.", "We bought 2021 books.", "en")[0]
      ?.kind,
  ).toBe("quantity");
  expect(
    reviewIntent(
      "ما ۲۰۲۰ پروژه را شروع کردیم.",
      "We started 2021 projects.",
      "en",
    )[0]?.kind,
  ).toBe("quantity");
});

test("W29 an unmatched date or 'not until' cannot turn into a false action or polarity warning", () => {
  for (const [lang, text] of [
    ["en", "The project did not start until 2020."],
    ["de", "Das Projekt begann nicht vor 2020."],
    ["en", "The course ended in 2021."],
    ["de", "Der Kurs wurde 2021 beendet."],
    ["en", "The second project finished in 2021."],
  ] as const) {
    expect(reviewIntent(starts, text, lang), text).toEqual([]);
  }
});

test("W29 when a start becomes an end, compare the actions, not their dates", () => {
  for (const [lang, text] of [
    ["en", "The project ended in 2021."],
    ["de", "Das Projekt endete 2021."],
  ] as const) {
    expect(
      reviewIntent(starts, text, lang).map((issue) => issue.kind),
      text,
    ).toEqual(["action"]);
  }
});

test("An unknown episode with a delayed start does not imply negation", () => {
  expect(
    reviewIntent(
      "پروژه دوم در سال ۲۰۲۰ شروع شد.",
      "The second project did not start until 2020.",
      "en",
    ),
  ).toEqual([]);
  expect(
    reviewIntent(
      "پروژه من در سال ۲۰۲۰ شروع شد.",
      "My project did not start until 2020.",
      "en",
    ),
  ).toEqual([]);
});
