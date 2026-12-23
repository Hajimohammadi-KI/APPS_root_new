/** A score is a model-specific signal, not necessarily a probability. */
export interface AcousticObservation {
  readonly sampleId: string;
  readonly speakerId: string;
  readonly split: "calibration" | "evaluation";
  readonly group: string;
  readonly language: "en" | "de";
  readonly label: "correct" | "error";
  readonly labelSource: "human";
  /** null retains unusable inference in the cohort without inventing a score. */
  readonly score: number | null;
}
export interface CalibrationConfig {
  readonly language: "en" | "de";
  readonly requiredGroups: readonly string[];
  readonly modelSha256: string;
  readonly labelsSha256: string;
  readonly sourceUrl: string;
}
export interface CalibrationSlice {
  readonly group: string;
  readonly unscored: number;
  readonly remainingSpeakers: Record<
    AcousticObservation["split"],
    Record<AcousticObservation["label"], number>
  >;
  readonly calibrationNegativeSpeakers: number;
  readonly calibrationPositiveSpeakers: number;
  readonly negativeSpeakers: number;
  readonly falseAlertSpeakers: number;
  readonly falseAlertUpper95: number;
  readonly positiveSpeakers: number;
  readonly detectedSpeakers: number;
  readonly sensitivity: number | null;
  readonly coverage: Record<
    AcousticObservation["split"],
    Record<AcousticObservation["label"], ScoreCoverage>
  >;
}
export interface ScoreCoverage {
  readonly total: number;
  readonly scored: number;
  readonly unusable: number;
}
interface SpeakerScores {
  correct: number | null;
  error: number | null;
  group: string;
  split: AcousticObservation["split"];
}

/** Exact one-sided 95% Clopper–Pearson upper bound, including zero events. */
export function falseAlertUpper95(events: number, trials: number): number {
  if (
    !Number.isSafeInteger(events) ||
    !Number.isSafeInteger(trials) ||
    trials <= 0 ||
    events < 0 ||
    events > trials
  )
    return 1;
  if (events === trials) return 1;
  if (events === 0) return 1 - Math.pow(0.05, 1 / trials);
  const cdf = (probability: number) => {
    let logTerm = trials * Math.log1p(-probability),
      logSum = logTerm;
    for (let k = 1; k <= events; k++) {
      logTerm +=
        Math.log(trials - k + 1) -
        Math.log(k) +
        Math.log(probability) -
        Math.log1p(-probability);
      const maximum = Math.max(logSum, logTerm);
      logSum =
        maximum +
        Math.log(Math.exp(logSum - maximum) + Math.exp(logTerm - maximum));
    }
    return Math.exp(logSum);
  };
  let low = 0,
    high = 1;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (cdf(middle) > 0.05) low = middle;
    else high = middle;
  }
  return high;
}

// Reject ambiguous external IDs instead of silently merging two records.
function validId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    id.length > 0 &&
    id.length <= 128 &&
    id === id.trim() &&
    id === id.normalize("NFC") &&
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(id)
  );
}

export const minimumRecordings = 200;
// Intake and statistical analysis must report the same per-split speaker requirements.
export const minimumSpeakers = { correct: 60, error: 20 } as const;
export function checkCalibrationScope(config: CalibrationConfig) {
  if (
    typeof config.modelSha256 !== "string" ||
    typeof config.labelsSha256 !== "string" ||
    !/^[a-f0-9]{64}$/u.test(config.modelSha256) ||
    !/^[a-f0-9]{64}$/u.test(config.labelsSha256)
  )
    throw Error("Invalid artifact hash");
  if (
    typeof config.sourceUrl !== "string" ||
    !/^https:\/\/[^/\s]+/u.test(config.sourceUrl) ||
    // Published research summaries echo this URL. A private query, token fragment
    // or an invisible line break must never be copied into an exported report.
    /[?#\s\p{Cc}\p{Cf}]/u.test(config.sourceUrl) ||
    !URL.canParse(config.sourceUrl) ||
    new URL(config.sourceUrl).username ||
    new URL(config.sourceUrl).password ||
    !["en", "de"].includes(config.language) ||
    !Array.isArray(config.requiredGroups) ||
    !config.requiredGroups.length ||
    new Set(config.requiredGroups).size !== config.requiredGroups.length ||
    config.requiredGroups.some(
      (g) => typeof g !== "string" || !/^[A-Za-z0-9_-]{1,64}$/u.test(g),
    )
  )
    throw Error("Invalid calibration scope");
}

/** Threshold is selected only on calibration speakers, then audited on held-out
 * speakers. All numerical results are research evidence, never model approval. */
export function evaluatePronunciationCalibration(
  observations: readonly AcousticObservation[],
  config: CalibrationConfig,
) {
  checkCalibrationScope(config);
  if (!observations.length || observations.length > 100_000)
    throw Error("Invalid observation count");
  const samples = new Set<string>(),
    speakers = new Map<string, SpeakerScores>();
  for (const row of observations) {
    if (row.labelSource !== "human") throw Error("A human label is required");
    if (
      row.score !== null &&
      (!Number.isFinite(row.score) || row.score < 0 || row.score > 1)
    )
      throw Error("Invalid score");
    if (!validId(row.sampleId) || samples.has(row.sampleId))
      throw Error("Invalid or duplicate sample");
    if (
      !validId(row.speakerId) ||
      typeof row.group !== "string" ||
      !/^[A-Za-z0-9_-]{1,64}$/u.test(row.group) ||
      row.language !== config.language ||
      !["calibration", "evaluation"].includes(row.split) ||
      !["correct", "error"].includes(row.label)
    )
      throw Error("Invalid speaker, split or scope");
    samples.add(row.sampleId);
    const existing = speakers.get(row.speakerId);
    if (
      existing &&
      (existing.split !== row.split || existing.group !== row.group)
    )
      throw Error("Each speaker must belong to exactly one split and group");
    const speaker = existing ?? {
      correct: null,
      error: null,
      group: row.group,
      split: row.split,
    };
    if (row.score !== null)
      speaker[row.label] = Math.max(speaker[row.label] ?? -1, row.score);
    speakers.set(row.speakerId, speaker);
  }
  const required = new Set(config.requiredGroups);
  const minimum = minimumRecordings;
  const scored = observations.filter(
    (r) => required.has(r.group) && r.score !== null,
  ).length;
  const recordingCoverage = {
    scored,
    minimum,
    missing: Math.max(0, minimum - scored),
  };
  const training = [...speakers.values()].filter(
    (s) => s.split === "calibration" && required.has(s.group),
  );
  const events = new Map<number, { negative: number; positive: number }>();
  for (const person of training)
    for (const kind of ["correct", "error"] as const) {
      const score = person[kind];
      if (score === null) continue;
      const event = events.get(score) ?? { negative: 0, positive: 0 };
      if (kind === "correct") event.negative++;
      else event.positive++;
      events.set(score, event);
    }
  let missed = training.filter((s) => s.error !== null).length,
    falseAlerts = 0;
  let threshold = 1.000001,
    bestCost = missed;
  for (const [score, event] of [...events].sort((a, b) => b[0] - a[0])) {
    falseAlerts += event.negative;
    missed -= event.positive;
    const cost = 10 * falseAlerts + missed;
    if (cost < bestCost) {
      threshold = score;
      bestCost = cost;
    }
  }
  const groups = [
    ...new Set([...config.requiredGroups, ...observations.map((r) => r.group)]),
  ].sort();
  const slices: CalibrationSlice[] = groups.map((group) => {
    const groupRows = observations.filter((row) => row.group === group);
    const coverageFor = (
      split: AcousticObservation["split"],
      label: AcousticObservation["label"],
    ): ScoreCoverage => {
      const rows = groupRows.filter(
        (row) => row.split === split && row.label === label,
      );
      const scored = rows.filter((row) => row.score !== null).length;
      return { total: rows.length, scored, unusable: rows.length - scored };
    };
    const cal = training.filter((s) => s.group === group);
    const held = [...speakers.values()].filter(
      (s) => s.group === group && s.split === "evaluation",
    );
    const negative = held.filter((s) => s.correct !== null),
      positive = held.filter((s) => s.error !== null);
    const falseAlertSpeakers = negative.filter(
      (s) => s.correct! >= threshold,
    ).length;
    const detectedSpeakers = positive.filter(
      (s) => s.error! >= threshold,
    ).length;
    const calibrationNegativeSpeakers = cal.filter(
      (s) => s.correct !== null,
    ).length;
    const calibrationPositiveSpeakers = cal.filter(
      (s) => s.error !== null,
    ).length;
    const remaining = (correct: number, error: number) => ({
      correct: Math.max(0, minimumSpeakers.correct - correct),
      error: Math.max(0, minimumSpeakers.error - error),
    });
    return {
      group,
      calibrationNegativeSpeakers,
      calibrationPositiveSpeakers,
      unscored: groupRows.filter((r) => r.score === null).length,
      remainingSpeakers: {
        calibration: remaining(
          calibrationNegativeSpeakers,
          calibrationPositiveSpeakers,
        ),
        evaluation: remaining(negative.length, positive.length),
      },
      negativeSpeakers: negative.length,
      falseAlertSpeakers,
      falseAlertUpper95: falseAlertUpper95(falseAlertSpeakers, negative.length),
      positiveSpeakers: positive.length,
      detectedSpeakers,
      sensitivity: positive.length ? detectedSpeakers / positive.length : null,
      coverage: {
        calibration: {
          correct: coverageFor("calibration", "correct"),
          error: coverageFor("calibration", "error"),
        },
        evaluation: {
          correct: coverageFor("evaluation", "correct"),
          error: coverageFor("evaluation", "error"),
        },
      },
    };
  });
  const meetsStatisticalGate =
    recordingCoverage.missing === 0 &&
    threshold <= 1 &&
    config.requiredGroups.every((group) => {
      const s = slices.find((slice) => slice.group === group)!;
      return (
        // Conditional scores alone cannot qualify an incompletely scored
        // cohort. This is a research gate, never production authorization.
        Object.values(s.coverage).every((split) =>
          Object.values(split).every((label) => label.unusable === 0),
        ) &&
        Object.values(s.remainingSpeakers).every(
          (split) => !split.correct && !split.error,
        ) &&
        s.falseAlertUpper95 <= 0.05 &&
        (s.sensitivity ?? 0) >= 0.2
      );
    });
  return {
    threshold,
    slices,
    recordingCoverage,
    meetsStatisticalGate,
    readyForProduction: false as const,
    modelSha256: config.modelSha256,
    labelsSha256: config.labelsSha256,
    sourceUrl: config.sourceUrl,
    language: config.language,
  };
}
