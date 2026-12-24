import { resolve } from "node:path";
import {
  checkClosedAnswer,
  type ClosedAnswerCheck,
} from "../shared/learning-core/src/automaticity/closed-answer";
import { buildCorrectionFeedback } from "../shared/learning-core/src/correction-feedback";
import { grammarChallenges } from "./lib/grammar-challenges";
import {
  caseDigest,
  digest,
  parseManifest,
  reviewedManifest,
  type BenchmarkDraft,
  type BenchmarkManifest,
} from "./lib/model-benchmark";

type Language = keyof typeof grammarChallenges;
type Grade = ClosedAnswerCheck["verdict"];
type Decision = readonly ["pass" | "needs_repair", Grade];
const languages = ["de", "en"] as const;
const root = resolve(import.meta.dir, "..");

// An abstention is neither acceptance nor rejection. Keep both denominators
// visible even when the evaluator declines every previously unseen answer.
export function summarizeGrades(pairs: readonly Decision[]) {
  const count = (expected: Decision[0], actual?: Grade) =>
    pairs.filter(([e, a]) => e === expected && (!actual || actual === a))
      .length;
  const correctAnswers = count("pass"),
    incorrectAnswers = count("needs_repair");
  const withheldCorrect = count("pass", "not_assessed"),
    withheldIncorrect = count("needs_repair", "not_assessed");
  return {
    correctAnswers,
    incorrectAnswers,
    falseAccepted: count("needs_repair", "pass"),
    falseRejected: count("pass", "needs_repair"),
    unassessed: withheldCorrect + withheldIncorrect,
    withheldCorrect,
    withheldIncorrect,
  };
}

function prompt(language: Language, source: string) {
  return (
    (language === "de"
      ? "Korrigiere den Satz und erhalte die Bedeutung: "
      : "Correct the sentence and keep its meaning: ") + source
  );
}
function grade(
  language: Language,
  question: string,
  key: string,
  response: string,
) {
  return checkClosedAnswer(
    {
      modality: "writing",
      responseKind: "correction",
      prompt: question,
      acceptedAnswers: [key],
      terminalFullStop: false,
    },
    response,
    language,
  ).verdict;
}
function reviewDraft(language: Language, response: string) {
  const report = buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage: "fa",
  });
  if (report.verdict !== "not_assessed" || report.response !== response)
    throw Error("Open feedback changed the grade or draft");
  return report;
}

function reportLanguage(language: Language) {
  const all: Decision[] = [],
    novel: Decision[] = [];
  const byRule = new Map<string, Decision[]>();
  const openHints = {
    targeted: 0,
    exactCorrections: 0,
    meaningQuestions: 0,
    misses: 0,
    valid: 0,
    unwantedCorrections: 0,
    additionalErrors: 0,
    additionalExactCorrections: 0,
    additionalErrorsWithoutCorrection: 0,
    additionalUnexpectedCorrections: 0,
  };
  for (const [rule, source, correct, valid, wrong] of grammarChallenges[
    language
  ]) {
    const predict = (response: string) =>
      grade(language, prompt(language, source), correct, response);
    // Checking the key and an unchanged source is a wiring test. Separate
    // those predictable decisions from responses outside the stored key.
    const extra: Decision[] = [
      ["pass", predict(valid)],
      ["needs_repair", predict(wrong)],
    ];
    const pairs: Decision[] = [
      ["pass", predict(correct)],
      ["needs_repair", predict(source)],
      ...extra,
    ];
    all.push(...pairs);
    novel.push(...extra);
    byRule.set(rule, [...(byRule.get(rule) ?? []), ...pairs]);
    // An open hint is never a grade. Count clarification questions apart
    // from actual corrections and do not infer success from silence.
    const hint = reviewDraft(language, source);
    openHints.targeted++;
    if (hint.correction === correct) openHints.exactCorrections++;
    else if (
      language === "en" &&
      rule === "meaning" &&
      !hint.correction &&
      hint.usageNote?.kind === "meaning"
    )
      openHints.meaningQuestions++;
    else openHints.misses++;
    for (const sentence of [valid, correct]) {
      openHints.valid++;
      if (reviewDraft(language, sentence).correction)
        openHints.unwantedCorrections++;
    }
    openHints.additionalErrors++;
    // A plausible but different rewrite still needs review. Do not count
    // arbitrary output as an exact match.
    const additional = reviewDraft(language, wrong).correction;
    if (!additional) openHints.additionalErrorsWithoutCorrection++;
    else if (additional === correct) openHints.additionalExactCorrections++;
    else openHints.additionalUnexpectedCorrections++;
  }
  return {
    total: summarizeGrades(all),
    outsideKey: summarizeGrades(novel),
    rules: Object.fromEntries(
      [...byRule].map(([rule, pairs]) => [rule, summarizeGrades(pairs)]),
    ),
    openHints,
    teacherAgreement: null,
  };
}
export function reportChallenges() {
  return { de: reportLanguage("de"), en: reportLanguage("en") };
}

// A blind review covers the original errors and alternatives outside the
// answer key. The key and system verdict stay off the review sheet.
export function challengeManifest(): BenchmarkManifest {
  const version = "grammar-challenges-v1";
  const cases: BenchmarkDraft[] = [];
  for (const language of languages) {
    for (const [
      index,
      [rule, source, correct, valid, wrong],
    ] of grammarChallenges[language].entries()) {
      const question = prompt(language, source),
        family = language + "-" + rule + "-" + index;
      for (const response of [source, valid, wrong]) {
        const contentFingerprint = digest(
          JSON.stringify([
            language,
            question.toLowerCase(),
            response.toLowerCase(),
          ]),
        );
        cases.push({
          id: "grammar-" + contentFingerprint.slice(0, 20),
          language,
          modality: "writing",
          contentVersion: version,
          sourceId: version,
          license: "Original synthetic examples for project testing",
          constructionId: rule,
          rubricVersion: version,
          partition: "development",
          itemFamily: family,
          sourceGroup: version,
          templateFamily: family,
          learnerGroup: null,
          contentFingerprint,
          category:
            response === valid ? "correct_alternative" : "grammar_error",
          expected: response === valid ? "pass" : "needs_repair",
          humanReviewIds: [],
          adjudicated: false,
          prompt: question,
          response,
          acceptedAnswers: [correct],
          taskVersion: version,
          normalisation: { terminalFullStop: false },
          authoredBy: "Codex",
          reviewStatus: "pending",
          reviews: [],
          adjudication: null,
          audioSha256: null,
        });
      }
    }
  }
  // Stable randomized ordering avoids exposing an alternating answer pattern.
  cases.sort((a, b) => a.id.localeCompare(b.id, "en"));
  return parseManifest({
    schemaVersion: 1,
    version,
    createdAt: new Date().toISOString(),
    purpose: "Synthetic writing checks only. No human labels are assumed.",
    cases,
  });
}

export async function reviewedReport(value: unknown) {
  const actual = parseManifest(value),
    reference = challengeManifest();
  const expected = new Map(
    reference.cases.map((item) => [item.id, caseDigest(item)]),
  );
  if (
    actual.version !== reference.version ||
    actual.cases.length !== reference.cases.length ||
    actual.cases.some((item) => caseDigest(item) !== expected.get(item.id))
  )
    throw Error("Not the current challenge set");
  // Verify independent evidence, case hashes and adjudication first. Imported
  // reviewer identities are locally recorded and require human confirmation.
  const checked = await reviewedManifest(root, actual);
  return languages.flatMap((language) =>
    [...new Set(grammarChallenges[language].map((row) => row[0]))].map(
      (rule) => {
        const rows = checked.cases.filter(
          (r) => r.language === language && r.constructionId === rule,
        );
        const pairs: Decision[] = [];
        for (const item of rows) {
          if (item.expected !== "pass" && item.expected !== "needs_repair")
            continue;
          pairs.push([
            item.expected,
            grade(
              language,
              item.prompt,
              item.acceptedAnswers[0]!,
              item.response,
            ),
          ]);
        }
        const stats = summarizeGrades(pairs);
        const compared = pairs.length - stats.unassessed,
          agree = compared - stats.falseAccepted - stats.falseRejected;
        return {
          language,
          rule,
          ...stats,
          reviewerUndecidedOrOffTarget: rows.length - pairs.length,
          compared,
          agree,
          agreement: compared ? agree / compared : null,
        };
      },
    ),
  );
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  if (args.length && !(args.length === 2 && args[0] === "--reviewed"))
    throw Error(
      "Usage: bun scripts/grammar-challenges.ts [--reviewed manifest.json]",
    );
  const reviewed = args[1]
    ? await reviewedReport(await Bun.file(args[1]).json())
    : null;
  console.log(
    JSON.stringify(
      {
        scope:
          "Synthetic development samples. Independent review is reported separately. Reviewer identities and teaching roles require confirmation.",
        synthetic: reportChallenges(),
        independentReview: reviewed,
      },
      null,
      2,
    ),
  );
}
