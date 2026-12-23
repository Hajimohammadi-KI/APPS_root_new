import { test, expect } from "bun:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { grammarChallenges } from "./lib/grammar-challenges";
import { buildCorrectionFeedback } from "../shared/learning-core/src/correction-feedback";

// Follow the public free-writing path. A suggestion must never change a grade.
function feedback(language: "en" | "de", response: string) {
  const report = buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage: "fa",
  });
  expect(report.response).toBe(response);
  expect(report.verdict).toBe("not_assessed");
  return report;
}
for (const language of ["de", "en"] as const) {
  for (const [rule, source, correct, valid] of grammarChallenges[language]) {
    test(language + " " + rule + " · " + source, () => {
      const r = feedback(language, source);
      if (language === "en" && rule === "meaning") {
        // The learner may have intended either direction of the loan.
        expect(r.usageNote?.kind).toBe("meaning");
        expect(r.correction).toBeNull();
        expect(r.usageNote?.example).toContain("borrow");
        expect(r.usageNote?.example).toContain("lend");
      } else {
        expect(r.correction).toBe(correct);
        expect(
          r.points.some((p) => /\p{Script=Arabic}/u.test(p.explanation)),
        ).toBe(true);
      }
      for (const s of [correct, valid, "“" + source + "”"])
        expect(feedback(language, s).correction, s).toBeNull();
    });
  }
}
const preserve = {
  de: [
    "Ich spreche mit Professorin Schmidtt.",
    "Ich arbeite mit Doktor Schmidtt.",
    "Ich treffe Herrn Doktor Schmidtt.",
    "Ich spreche mit Frau Becekr.",
    "Wann muss ich die Daten auswerten?",
    "Wir wissen die Antwort seit zwei Jahren.",
    "Sie nimmt an einer Tagung teil.",
    "Anschließend reichen wir den Antrag ein.",
    "Ein Kurs in Bamberg beginnt im Mai.",
    "Ich arbeite mit einem kleinen Modell.",
    "Wir wissen, dass er die Daten sammeln muss.",
    "Wenn wir versuchen, sie auswerten zu lassen, brauchen wir Zeit.",
  ],
  en: [
    "When does the seminar begin?",
    "When will the lecture start?",
    "Do you know when the lectures begin?",
    "I wonder when the students will start.",
    "Only the results were available.",
    "Not until the results were available could we publish the report.",
    "The report consists of three sections.",
    "I borrowed a book from my sister.",
    "I borrowed a book to read on the train.",
    "We lent a laptop to our colleague.",
    "They each require training.",
    "I work with Dr Teh.",
    "I met An in Berlin.",
    "May works in Berlin.",
  ],
};
for (const language of ["de", "en"] as const) {
  for (const s of preserve[language])
    test("No repair · " + s, () =>
      expect(feedback(language, s).correction).toBeNull(),
    );
}
for (const [language, s, kind] of [
  ["de", "Schicken Sie mir bitte die Datei.", "style"],
  ["en", "Please send me the file.", "style"],
  ["de", "Ich leihe mir ein Buch.", "meaning"],
  ["en", "I borrowed a book from my sister.", "meaning"],
] as const)
  test("Advisory text only · " + s, () => {
    const r = feedback(language, s);
    expect(r.correction).toBeNull();
    expect(r.points).toHaveLength(0);
    expect(r.usageNote?.kind).toBe(kind);
  });
test("Separate false decisions from abstentions and diagnostics from independent review", async () => {
  const { reportChallenges, summarizeGrades } =
    await import("./grammar-challenges");
  const mixed = summarizeGrades([
    ["pass", "needs_repair"],
    ["needs_repair", "pass"],
    ["pass", "not_assessed"],
    ["needs_repair", "not_assessed"],
  ]);
  expect(mixed).toMatchObject({
    falseAccepted: 1,
    falseRejected: 1,
    unassessed: 2,
    correctAnswers: 2,
    incorrectAnswers: 2,
  });
  const reports = reportChallenges();
  for (const language of ["en", "de"] as const) {
    const r = reports[language];
    expect(r.total).toMatchObject({
      falseAccepted: 0,
      falseRejected: 0,
      correctAnswers: 24,
      incorrectAnswers: 24,
      unassessed: 24,
    });
    expect(Object.keys(r.rules)).toHaveLength(6);
    expect(r.teacherAgreement).toBeNull();
    expect(r.openHints).toMatchObject({
      unwantedCorrections: 0,
      misses: 0,
      additionalExactCorrections: language === "de" ? 11 : 12,
      additionalErrorsWithoutCorrection: language === "de" ? 1 : 0,
      additionalUnexpectedCorrections: 0,
    });
  }
});
test("Teacher results cannot be derived from an unverified answer table", async () => {
  const { reviewedReport, challengeManifest } =
    await import("./grammar-challenges");
  await expect(
    reviewedReport({ schemaVersion: 1, cases: [] }),
  ).rejects.toThrow();
  const manifest = challengeManifest();
  expect(manifest.cases).toHaveLength(72);
  await expect(reviewedReport(manifest)).rejects.toThrow("Two distinct");
  manifest.cases[0]!.acceptedAnswers = ["Changed key."];
  await expect(reviewedReport(manifest)).rejects.toThrow(
    "Not the current challenge set",
  );
});
test("Render the real blind review page without exposing the answer key or draft labels", async () => {
  const script = resolve(import.meta.dir, "prepare-model-benchmark.ts");
  // Avoid writing to any real review directory with an older generator.
  expect(await readFile(script, "utf8")).toContain("--challenges");
  const folder = await mkdtemp(resolve(tmpdir(), "grammar-review-"));
  try {
    const job = Bun.spawnSync([
      process.execPath,
      script,
      "--challenges",
      folder,
    ]);
    expect(job.exitCode, job.stderr.toString()).toBe(0);
    const page = await readFile(resolve(folder, "REVIEW.html"), "utf8");
    const rows = JSON.parse(
      page.match(
        /<script type="application\/json" id="data">(.+?)<\/script>/u,
      )![1]!,
    );
    expect(rows).toHaveLength(72);
    for (const row of rows)
      expect(Object.keys(row).sort()).toEqual([
        "caseSha256",
        "id",
        "language",
        "prompt",
        "response",
      ]);
    expect(page).not.toContain("These 20 examples");
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
// These alternate mistakes exercise different constructions than the
// source errors. Leave compound mistakes open instead of manufacturing a repair.
for (const language of ["en", "de"] as const) {
  for (const [, , correct, , other] of grammarChallenges[language]) {
    test("Other construction · " + other, () => {
      const expected =
        other === "Ich weiß meine Kollegin seit drei Jahr." ? null : correct;
      expect(feedback(language, other).correction).toBe(expected);
    });
  }
}
