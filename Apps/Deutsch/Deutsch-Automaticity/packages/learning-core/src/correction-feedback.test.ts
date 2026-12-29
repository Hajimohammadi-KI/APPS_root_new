import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

const wrongGerman = "Ich bin bis B2 in Deutschkurs teilgenommen.";

test("the reported teilnehmen sentence gets a correction, Persian meaning and factual separate explanations", () => {
  const report = buildCorrectionFeedback({
    language: "de",
    response: wrongGerman,
    verdict: "not_assessed",
  });
  expect(report.correction).toBe(
    "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen.",
  );
  expect(report.meaningFa).toContain("دورهٔ زبان آلمانی");
  expect(report.points.some((point) => point.original.includes("bin"))).toBe(
    true,
  );
  expect(report.points.find((point) => point.original === "bis B2")?.kind).toBe(
    "style",
  );
  expect(report.rule).toContain("an + Dativ");
  expect(report.reminders.join(" ")).toContain("haben");
  expect(report.nextExercise).toContain("سمینار");
  expect(report.nextExercise).toContain(
    "من در یک سمینار درباره یادگیری ماشین شرکت کرده‌ام.",
  );
  expect(report.verdict).toBe("not_assessed");
});

test("the bounded explanation follows the actual sentence instead of an unrelated selected lesson", () => {
  const report = buildCorrectionFeedback({
    language: "de",
    response: wrongGerman,
    rule: "Personalpronomen: Ich bin Studentin.",
    verdict: "not_assessed",
  });
  expect(report.rule).toContain("teilnehmen");
  expect(report.rule).toContain("an + Dativ");
  expect(report.rule).not.toContain("Studentin");
});

test("the exact English agree example gets bounded Persian correction guidance without a grade", () => {
  const report = buildCorrectionFeedback({
    language: "en",
    response: "I am agree.",
    intendedMeaningFa: "من موافقم.",
    rule: "be: I am happy.",
    verdict: "not_assessed",
  });
  expect(report.correction).toBe("I agree.");
  expect(report.meaningFa).toBe("من موافقم.");
  expect(report.points).toHaveLength(1);
  expect(report.points[0]?.original).toBe("am agree");
  expect(report.points[0]?.corrected).toBe("agree");
  expect(report.points[0]?.explanation).toContain("فعل");
  expect(report.rule).toContain("I agree");
  expect(report.rule).not.toContain("I am happy");
  expect(report.nextExercise).toContain("agree with");
  expect(report.source).toBe("bounded");
  expect(report.verdict).toBe("not_assessed");
});

test("bounded agree guidance never rewrites another tense, negation, or quoted wording", () => {
  for (const response of [
    "I am agreeing.",
    "I do not agree.",
    'He said "I am agree".',
    "I was agree.",
    "I agree.",
  ]) {
    const report = buildCorrectionFeedback({
      language: "en",
      response,
      verdict: "not_assessed",
    });
    expect(report.correction).toBeNull();
    expect(report.points).toHaveLength(0);
    expect(report.verdict).toBe("not_assessed");
  }
});

test("both apps render the five requested sections and a four-column error table", () => {
  for (const language of ["de", "en"] as const) {
    const report = buildCorrectionFeedback({
      language,
      response: language === "de" ? "Ich sein müde." : "I be tired.",
      correction: language === "de" ? "Ich bin müde." : "I am tired.",
      rule: language === "de" ? "Ich + bin" : "I + am",
      verdict: "needs_repair",
    });
    const html = renderCorrectionFeedback(report);
    for (const marker of [
      'data-correction-section="correction"',
      'data-correction-section="errors"',
      'data-correction-section="rule"',
      'data-correction-section="remember"',
      'data-correction-section="next"',
      "اشتباه شما",
      "اصلاح",
      "چرا؟",
      'scope="col"',
      'class="correction-table-wrap"',
    ])
      expect(html).toContain(marker);
    expect(report.correction).toContain(language === "de" ? "bin" : "am");
    expect(report.verdict).toBe("needs_repair");
  }
});

test("a free unassessed answer never turns a model example into its correction or an invented translation", () => {
  const input = {
    language: "en" as const,
    response: "My explanation is different but may be valid.",
    correction: "I am a student.",
    verdict: "not_assessed" as const,
    feedback: "This wording needs a suitable review.",
  };
  const original = JSON.stringify(input);
  const report = buildCorrectionFeedback(input);
  expect(report.correction).toBeNull();
  expect(report.meaningFa).toBeNull();
  expect(report.points).toHaveLength(0);
  expect(report.verdict).toBe("not_assessed");
  expect(renderCorrectionFeedback(report)).not.toContain("I am a student.");
  expect(JSON.stringify(input)).toBe(original);
});

test("a correct answer is not given invented error rows", () => {
  const report = buildCorrectionFeedback({
    language: "de",
    response: "Ich bin müde.",
    correction: "Ich bin müde.",
    verdict: "pass",
  });
  expect(report.points).toHaveLength(0);
  expect(report.verdict).toBe("pass");
});

test("an AI tutor suggestion remains unscored and keeps the learner's intended meaning separate from its translation", () => {
  const report = buildCorrectionFeedback({
    language: "en",
    response: "I be tired.",
    correction: "I am tired.",
    translationFa: "من خسته‌ام.",
    intendedMeaningFa: "می‌خواهم بگویم امروز خسته هستم.",
    verdict: "not_assessed",
    source: "ai",
    points: [
      {
        category: "Verb",
        original: "be",
        corrected: "am",
        explanation: "Use am with I in this present-tense statement.",
      },
    ],
  });
  expect(report.correction).toBe("I am tired.");
  expect(report.meaningFa).toBe("من خسته‌ام.");
  expect(report.intendedMeaningFa).toBe("می‌خواهم بگویم امروز خسته هستم.");
  expect(report.verdict).toBe("not_assessed");
  expect(renderCorrectionFeedback(report)).toContain(
    "نمرهٔ تأییدشدهٔ تسلط نیست",
  );
});

test("an intended meaning never substitutes for the missing correction translation", () => {
  const report = buildCorrectionFeedback({
    language: "en",
    response: "I be tired.",
    correction: "I am tired.",
    intendedMeaningFa: "راهنمای معنی",
    verdict: "needs_repair",
  });
  expect(report.meaningFa).toBeNull();
  expect(report.intendedMeaningFa).toBe("راهنمای معنی");
});

test("style is not presented as a grammar failure and exact stored choices are not changed", () => {
  const report = buildCorrectionFeedback({
    language: "en",
    supportLanguage: "en",
    response: "I am tired.",
    correction: "I feel tired.",
    verdict: "needs_repair",
    points: [
      {
        category: "Register",
        original: "am",
        corrected: "feel",
        explanation: "A stylistic alternative only.",
        kind: "style",
      },
    ],
  });
  expect(report.points[0]?.kind).toBe("style");
  expect(renderCorrectionFeedback(report)).toContain("Style");
  expect(renderCorrectionFeedback(report)).toContain('lang="en"');
});

test("feedback text is escaped and long output is bounded before HTML rendering", () => {
  const report = buildCorrectionFeedback({
    language: "en",
    response: '<img src=x onerror="alert(1)">',
    correction: "<script>alert(2)</script>",
    rule: "<iframe src=evil>",
    feedback: "& untrusted",
    verdict: "needs_repair",
    points: Array.from({ length: 30 }, () => ({
      category: "<b>",
      original: "<svg>",
      corrected: "<a>",
      explanation: "x".repeat(5000),
    })),
  });
  const html = renderCorrectionFeedback(report);
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<iframe src=evil>");
  expect(html).not.toContain("<img src=x");
  expect(html).toContain("&lt;img");
  expect(report.points.length).toBeLessThanOrEqual(12);
  expect(report.points[0]!.explanation.length).toBeLessThanOrEqual(2000);
});

test("empty feedback remains an explicit unassessed review and never invents text", () => {
  const report = buildCorrectionFeedback({
    language: "de",
    response: "",
    verdict: "not_assessed",
  });
  expect(report.correction).toBeNull();
  expect(report.meaningFa).toBeNull();
  expect(report.points).toHaveLength(0);
  expect(renderCorrectionFeedback(report)).toContain("هنوز");
});

test("contextual spelling is explained without upgrading unassessed writing or altering the learner's response", () => {
  for (const [language, response, before, after] of [
    ["de", "Ich stehe jeden Mogen um sieben Uhr auf.", "Mogen", "Morgen"],
    ["de", "Wir fahren jeden Morgn mit dem Bus.", "Morgn", "Morgen"],
    ["en", "My friend drinks coffee every mornig.", "mornig", "morning"],
    ["en", "I study every moring.", "moring", "morning"],
  ] as const) {
    const r = buildCorrectionFeedback({
      language,
      verdict: "not_assessed",
      response,
    });
    expect(r.response).toBe(response);
    expect(r.correction).toBe(response.replace(before, after));
    expect(r.points[0]).toMatchObject({
      original: before,
      corrected: after,
      category: "املا",
    });
    expect(r.source).toBe("bounded");
    expect(r.verdict).toBe("not_assessed");
    expect(renderCorrectionFeedback(r)).not.toContain("در این بررسی، خطای");
  }
  for (const response of [
    "Frau Mogen wohnt hier.",
    "Ich stehe jeden Morgen auf.",
    "Jeden Abend lese ich.",
    "Wir mögen Kaffee.",
    "Ich schrieb „jeden Mogen“.",
    "Every mourning is different.",
  ]) {
    const r = buildCorrectionFeedback({
      language: response.startsWith("Every") ? "en" : "de",
      response,
      verdict: "not_assessed",
    });
    expect(r.correction).toBeNull();
  }
});
test("target text and headings have their own reading direction even with Persian support", () => {
  for (const language of ["en", "de"] as const) {
    const response = language === "de" ? "Ich bin müde." : "I am tired.";
    const rule =
      language === "de" ? "Setze das Verb ans Satzende." : "Use a verb.";
    const html = renderCorrectionFeedback(
      buildCorrectionFeedback({
        language,
        response,
        verdict: "not_assessed",
        rule,
        reminders: ["جمله را با I agree شروع کن.", response],
        nextExercise: response,
        feedback: "معنی را بررسی کن.",
      }),
    );
    expect(html).toContain('<h3 lang="' + language + '" dir="ltr">');
    expect(html).toContain(
      '<p lang="' + language + '" dir="ltr">' + rule + "</p>",
    );
    expect(html).toContain(
      '<li lang="' + language + '" dir="ltr">' + response + "</li>",
    );
    expect(html).toContain(
      '<bdi lang="' + language + '" dir="ltr">I agree</bdi>',
    );
    expect(html).toContain(
      '<p class="correction-summary" lang="fa" dir="rtl">',
    );
  }
});

for (const supportLanguage of ["fa", "de", "en"] as const) {
  test(`${supportLanguage} asks about subject role after a safe spelling repair`, () => {
    const response =
      "Die Entscheidung, die gestern getreffen wurde, betreffen viele Familien.";
    const result = buildCorrectionFeedback({
      language: "de",
      supportLanguage,
      response,
      openWriting: true,
      verdict: "not_assessed",
    });
    expect(result.correction).toBe(
      "Die Entscheidung, die gestern getroffen wurde, betreffen viele Familien.",
    );
    expect(result.usageNote?.kind).toBe("clarify");
    expect(result.usageNote?.example).toContain("betrifft viele Familien");
    expect(result.usageNote?.message).toContain("betreffen");
    expect(result.verdict).toBe("not_assessed");
    expect(
      buildCorrectionFeedback({
        language: "de",
        supportLanguage,
        response: "Die Maßnahme betrifft viele Familien.",
        openWriting: true,
        verdict: "not_assessed",
      }).correction,
    ).toBeNull();
  });
}
