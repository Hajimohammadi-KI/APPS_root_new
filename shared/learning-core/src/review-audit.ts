import { discourseFeedback } from "./discourse";
import { sha256 } from "./automaticity/backup";
import { isRecord } from "./automaticity/contracts";
import {
  compareTeacherReviews,
  reviewFormat,
  type ReviewKind,
} from "./review-results";
import { speechAudioSource, hasSpeechTarget } from "./speech-review-document";
import { makePronunciationSheet } from "./review-sheet";
import { isStandardReview, matchesTeacherForm } from "./standard-review";
import {
  checkCalibrationScope,
  evaluatePronunciationCalibration,
  minimumRecordings,
  type AcousticObservation,
} from "./pronunciation-calibration";

type Language = "en" | "de";
export interface ReviewFiles {
  html: string;
  first: unknown;
  second: unknown;
}
export interface ReviewScope {
  language: Language;
  kind: ReviewKind;
}
interface VerifiedCase {
  id: string;
  level?: "C1" | "C2";
  audioId?: string;
}

function unescapeNote(s: string) {
  return s
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

// Parse only inert fields from our offline export. Never insert an imported
// document into the DOM or run its scripts. A match proves neither identity
// nor independence. It connects the returned categories to this exact example.
async function inspectCase(
  body: string,
  id: string,
  scope: ReviewScope,
  original: string,
): Promise<VerifiedCase> {
  const language = scope.language;
  if (scope.kind === "speech") {
    const source =
      /<audio controls preload="metadata" src="(data:(audio\/[a-z0-9]+);base64,([A-Za-z0-9+/]+=*))"><\/audio>/u.exec(
        body,
      );
    const fields =
      /<p dir="auto">([^<]*)<\/p><p dir="auto">([^<]*)<\/p><\/details>/u.exec(
        body,
      );
    if (!source || !fields) throw Error("Original recording or target missing");
    const intendedWords = unescapeNote(fields[1]!),
      focus = unescapeNote(fields[2]!);
    const audioBase64 = source[3]!;
    if (
      !hasSpeechTarget(intendedWords) ||
      speechAudioSource({
        language,
        audioBase64,
        audioMime: source[2]!,
        intendedWords,
        focus,
      }) !== source[1] ||
      (await sha256(
        JSON.stringify([
          reviewFormat,
          "speech",
          language,
          source[1],
          intendedWords,
          focus,
        ]),
      )) !== id
    )
      throw Error("Changed speech case");
    // A correct sample hash alone cannot detect swapped labels on the ballot.
    const expected = await makePronunciationSheet({
      language,
      audioBase64,
      audioMime: source[2]!,
      intendedWords,
      focus,
    });
    // Apply the same strict, version-aware comparison to the speech ballot.
    if (!expected || !matchesTeacherForm(language, original, expected))
      throw Error("Changed speech choices");
    return { id, audioId: await sha256(audioBase64) };
  }
  const fields =
    /<h2>[0-9]+ · (C[12])<\/h2><p dir="auto">([^<]*)<\/p>\s*<details><summary>[^<]*<\/summary><p>([^<]*)<\/p><\/details>/u.exec(
      body,
    );
  if (!fields) throw Error("Missing level, text or guidance");
  const level = fields[1] as "C1" | "C2",
    text = unescapeNote(fields[2]!),
    // Windows editors may save generated multi-line advice with CRLF.
    // Keep the original learner text byte-for-byte for the case identity.
    tip = unescapeNote(fields[3]!).replaceAll("\r\n", "\n");
  if (
    text.length > 20000 ||
    !tip ||
    discourseFeedback(text, language, level).advanced?.suggestion !== tip ||
    (await sha256(
      JSON.stringify([reviewFormat, "discourse", language, level, text, tip]),
    )) !== id
  )
    throw Error("Changed or outdated advice");
  return { id, level };
}

// Intake needs the verified audio identity to deduplicate recordings. Keep
// that identity out of the public, shareable comparison returned by auditPacket.
export async function checkPair(files: ReviewFiles, scope: ReviewScope) {
  const { html, first, second } = files;
  if (
    typeof html !== "string" ||
    html.length > 19000000 ||
    !html.includes(
      '<form data-format="' +
        reviewFormat +
        '" data-language="' +
        scope.language +
        '" data-kind="' +
        scope.kind +
        '"',
    )
  )
    throw Error("Invalid original form or language");
  const articles = html.split('<article data-id="').slice(1);
  if (
    !articles.length ||
    articles.length > 32 ||
    (scope.kind === "speech" && articles.length !== 1)
  )
    throw Error("Unexpected sample count");
  const cases: VerifiedCase[] = [];
  for (const a of articles) {
    const id = a.slice(0, 64),
      end = a.indexOf("</article>");
    if (!/^[a-f0-9]{64}$/u.test(id) || a.slice(64, 66) !== '">' || end < 0)
      throw Error("Malformed review packet");
    cases.push(await inspectCase(a.slice(66, end), id, scope, html));
  }
  const result = compareTeacherReviews(first, second, {
    ...scope,
    ids: cases.map((c) => c.id),
  });
  for (const [which, raw] of [
    ["first", first],
    ["second", second],
  ] as const) {
    const required =
      scope.kind === "discourse"
        ? "opened"
        : result.rows[0]![which] === "unusable"
          ? "unusable"
          : "played";
    if (!isRecord(raw) || raw.exposure !== required)
      throw Error("Review lacks inspection of this example");
  }
  return { cases, result };
}

export async function auditPacket(files: ReviewFiles, scope: ReviewScope) {
  const { cases, result } = await checkPair(files, scope);
  const byId = new Map(result.rows.map((r) => [r.id, r]));
  // Keep the action count per level so a C1 revision cannot hide in the C2 results.
  const counts = () => ({
    reviewed: 0,
    useful: 0,
    flagged: 0,
    unresolved: 0,
    actionRequired: 0,
  });
  const levels =
    scope.kind === "discourse" ? { C1: counts(), C2: counts() } : null;
  const rows = cases.map(({ id, level }) => {
    const row = byId.get(id)!;
    const flagged = row.first === "misleading" || row.second === "misleading";
    if (level && levels) {
      const part = levels[level];
      part.reviewed++;
      if (row.agreed && row.first === "useful") part.useful++;
      if (flagged) part.flagged++;
      if (!row.agreed) part.unresolved++;
      if (row.actionRequired) part.actionRequired++;
    }
    return { ...row, level: level ?? null, flagged };
  });
  // Custom examples remain reviewable but cannot substitute for the current
  // 12-case teaching packet, even when both sets have equal level totals.
  const standardPacket =
    scope.kind === "discourse" &&
    cases.length === 12 &&
    (await isStandardReview(scope.language, files.html));
  return { ...result, rows, levels, standardPacket };
}

interface ResearchPair extends ReviewFiles {
  consent: boolean;
  modelSha256: string;
  speakerId: string;
  split: "calibration" | "evaluation";
  group: string;
  score: number | null;
  adjudication: "correct" | "error" | null;
}
type ResearchConfig = {
  language: Language;
  modelSha256: string;
  sourceUrl: string;
};

// Use only independently adjudicated outcomes. A specific concern is not
// automatically an error, and an unavailable score remains in coverage.
export async function auditPronunciationCohort(
  entries: Iterable<ResearchPair> | AsyncIterable<ResearchPair>,
  config: ResearchConfig,
) {
  const { language, modelSha256, sourceUrl } = config;
  const rows: AcousticObservation[] = [];
  const scope = { language, modelSha256, sourceUrl, requiredGroups: ["fa"] };
  checkCalibrationScope({ ...scope, labelsSha256: await sha256("[]") });
  const recordings = new Set<string>(),
    splits = new Map<string, string>();
  let unresolved = 0;
  for await (const entry of entries) {
    if (
      recordings.size >= 100000 ||
      entry.consent !== true ||
      entry.group !== "fa" ||
      entry.modelSha256 !== modelSha256 ||
      typeof entry.speakerId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,128}$/u.test(entry.speakerId) ||
      !["calibration", "evaluation"].includes(entry.split) ||
      (entry.score !== null &&
        (typeof entry.score !== "number" ||
          !Number.isFinite(entry.score) ||
          entry.score < 0 ||
          entry.score > 1))
    )
      throw Error(
        "Invalid consent, model, population, speaker, split or score",
      );
    const speakerId = entry.speakerId.toLowerCase();
    if (splits.has(speakerId) && splits.get(speakerId) !== entry.split)
      throw Error("Speaker in both splits");
    splits.set(speakerId, entry.split);
    const { cases, result } = await checkPair(entry, {
      kind: "speech",
      language,
    });
    const recording = cases[0]!.audioId!;
    if (recordings.has(recording)) throw Error("Repeated recording");
    recordings.add(recording);
    const pair = result.rows[0]!,
      label = entry.adjudication;
    if (label === null) {
      unresolved++;
      continue;
    }
    if (
      !pair.agreed ||
      !(
        (label === "correct" && pair.first === "clear") ||
        (label === "error" && pair.first === "concern")
      )
    )
      throw Error("A confirmed label must match both reviewers");
    rows.push({
      sampleId: pair.id,
      speakerId,
      group: "fa",
      language,
      split: entry.split,
      score: entry.score,
      label,
      labelSource: "human",
    });
  }
  const labelsSha256 = await sha256(
    JSON.stringify(
      rows
        .map((r) => [r.sampleId, r.speakerId, r.split, r.label])
        .sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
    ),
  );
  const calibration = rows.length
    ? evaluatePronunciationCalibration(rows, { ...scope, labelsSha256 })
    : null;
  return {
    language,
    submitted: recordings.size,
    unresolved,
    missing: calibration?.recordingCoverage.missing ?? minimumRecordings,
    calibration,
    completeStatisticalEvidence:
      unresolved === 0 && calibration?.meetsStatisticalGate === true,
    readyForProduction: false as const,
  };
}
