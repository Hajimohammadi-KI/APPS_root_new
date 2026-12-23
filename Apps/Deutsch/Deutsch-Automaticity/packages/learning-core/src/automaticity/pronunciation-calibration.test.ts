import { expect, test } from "bun:test";
import {
  evaluatePronunciationCalibration,
  type AcousticObservation,
} from "../pronunciation-calibration";

const config = {
  language: "en" as const,
  requiredGroups: ["fa"],
  modelSha256: "a".repeat(64),
  labelsSha256: "b".repeat(64),
  sourceUrl: "https://example.org/corpus",
};
function rows(group = "fa"): AcousticObservation[] {
  return ["calibration", "evaluation"].flatMap((split) =>
    Array.from({ length: 80 }, (_, i) => [
      {
        sampleId: `${split}-${i}-c`,
        speakerId: `${split}-${i}`,
        split,
        group,
        language: "en",
        label: "correct",
        labelSource: "human",
        score: 0.1,
      },
      {
        sampleId: `${split}-${i}-e`,
        speakerId: `${split}-${i}`,
        split,
        group,
        language: "en",
        label: "error",
        labelSource: "human",
        score: 0.9,
      },
    ]).flat(),
  ) as AcousticObservation[];
}
test("W26 independently evaluates speakers and never makes a synthetic report production approval", () => {
  const report = evaluatePronunciationCalibration(rows(), config);
  expect(report.threshold).toBe(0.9);
  expect(report.meetsStatisticalGate).toBe(true);
  expect(report.readyForProduction).toBe(false);
  expect(report.slices[0]).toMatchObject({
    group: "fa",
    negativeSpeakers: 80,
    falseAlertSpeakers: 0,
    positiveSpeakers: 80,
    detectedSpeakers: 80,
  });
  expect(report.slices[0]!.falseAlertUpper95).toBeCloseTo(
    1 - Math.pow(0.05, 1 / 80),
    8,
  );
});
test("W26 requires target groups and independent evaluation speakers", () => {
  expect(
    evaluatePronunciationCalibration(rows("zh"), config).meetsStatisticalGate,
  ).toBe(false);
  const repeated = rows().map((r) => ({
    ...r,
    speakerId: `${r.split}-one-person`,
  }));
  expect(
    evaluatePronunciationCalibration(repeated, config).meetsStatisticalGate,
  ).toBe(false);
  const leaked = rows();
  leaked[0] = { ...leaked[0]!, speakerId: "evaluation-0" };
  expect(() => evaluatePronunciationCalibration(leaked, config)).toThrow(
    "speaker",
  );
  const oneFalseAlert = rows();
  const firstCorrect = oneFalseAlert.findIndex(
    (r) => r.split === "evaluation" && r.label === "correct",
  );
  oneFalseAlert[firstCorrect] = {
    ...oneFalseAlert[firstCorrect]!,
    score: 0.99,
  };
  expect(
    evaluatePronunciationCalibration(oneFalseAlert, config)
      .meetsStatisticalGate,
  ).toBe(false);
});
test("W26 rejects labels explicitly marked synthetic, inconsistent model scope and invalid scores", () => {
  const invalid = rows();
  invalid[0] = { ...invalid[0]!, labelSource: "synthetic" } as never;
  expect(() => evaluatePronunciationCalibration(invalid, config)).toThrow(
    "human",
  );
  expect(() =>
    evaluatePronunciationCalibration(rows(), {
      ...config,
      modelSha256: "invalid",
    }),
  ).toThrow("hash");
  const invalidScore = rows();
  invalidScore[0] = { ...invalidScore[0]!, score: Number.NaN };
  expect(() => evaluatePronunciationCalibration(invalidScore, config)).toThrow(
    "score",
  );
});
test("W26 retains unusable observations in coverage and cannot qualify a selectively scored cohort", () => {
  for (const split of ["calibration", "evaluation"] as const) {
    for (const label of ["correct", "error"] as const) {
      const cohort = rows();
      cohort.push({
        ...cohort.find((row) => row.split === split && row.label === label)!,
        sampleId: "unusable-sample",
        score: null,
      });
      const report = evaluatePronunciationCalibration(cohort, config);
      expect(report.threshold).toBe(0.9);
      expect(report.meetsStatisticalGate).toBe(false);
      expect(report.readyForProduction).toBe(false);
      expect(report.slices[0]!.coverage[split][label]).toEqual({
        total: 81,
        scored: 80,
        unusable: 1,
      });
      expect(report.slices[0]!.negativeSpeakers).toBe(80);
      expect(report.slices[0]!.detectedSpeakers).toBe(80);
    }
  }
});
test("W26 an entirely unusable cohort returns coverage without inventing scores or passing the gate", () => {
  const report = evaluatePronunciationCalibration(
    rows().map((row) => ({ ...row, score: null })),
    config,
  );
  expect(report.meetsStatisticalGate).toBe(false);
  expect(report.readyForProduction).toBe(false);
  expect(report.slices[0]).toMatchObject({
    negativeSpeakers: 0,
    positiveSpeakers: 0,
    sensitivity: null,
    falseAlertUpper95: 1,
    coverage: {
      evaluation: {
        correct: { total: 80, scored: 0, unusable: 80 },
        error: { total: 80, scored: 0, unusable: 80 },
      },
    },
  });
});

test("W26 ambiguous identifiers cannot split speakers or duplicate samples", () => {
  for (const field of ["speakerId", "sampleId"] as const) {
    for (const invalid of [
      "  ",
      "\u200b",
      "p\u0000q",
      42,
      "a\u0308",
      "evaluation-0 ",
      " evaluation-0-c",
      "al\u200bice",
      "p\nq",
    ]) {
      const cohort = rows();
      cohort[0] = { ...cohort[0]!, [field]: invalid };
      expect(() => evaluatePronunciationCalibration(cohort, config)).toThrow(
        /speaker|sample/u,
      );
    }
  }
  const valid = rows();
  valid[0] = { ...valid[0]!, speakerId: "گوینده ۱۲", sampleId: "Probe-ä" };
  expect(
    evaluatePronunciationCalibration(valid, config).readyForProduction,
  ).toBe(false);
});

test("W26 a small cohort can pass numerical checks but still falls short of R99 coverage in each language", () => {
  for (const language of ["en", "de"] as const) {
    const data = rows()
      .filter((_, index) => index % 160 < 120)
      .map((r) => ({ ...r, language }));
    const report = evaluatePronunciationCalibration(data, {
      ...config,
      language,
    });
    expect(report.recordingCoverage).toEqual({
      scored: 240,
      minimum: 200,
      missing: 0,
    });
    const minimal = data.filter(
      (r) => r.label === "correct" || Number(r.speakerId.split("-")[1]) < 20,
    );
    const sparse = evaluatePronunciationCalibration(minimal, {
      ...config,
      language,
    });
    expect(sparse.recordingCoverage).toEqual({
      scored: 160,
      minimum: 200,
      missing: 40,
    });
    expect(sparse.meetsStatisticalGate).toBe(false);
    expect(sparse.readyForProduction).toBe(false);
  }
});

test("W26 unrelated speakers and unscored observations cannot fill the requested group's gap", () => {
  const data = rows().map((r, index) => ({
    ...r,
    score: index < 125 ? null : r.score,
  }));
  const other = rows("other").map((r) => ({
    ...r,
    speakerId: "other-" + r.speakerId,
    sampleId: "other-" + r.sampleId,
  }));
  const result = evaluatePronunciationCalibration([...data, ...other], config);
  expect(result.recordingCoverage).toEqual({
    scored: 195,
    minimum: 200,
    missing: 5,
  });
  expect(result.meetsStatisticalGate).toBe(false);
});

test("W26 rejects an invalid source and duplicate population definitions", () => {
  for (const bad of [
    { sourceUrl: "https://" },
    { requiredGroups: ["fa", "fa"] },
    { requiredGroups: ["fa", null] },
    { modelSha256: ["a".repeat(64)] },
  ])
    expect(() =>
      evaluatePronunciationCalibration(rows(), {
        ...config,
        ...bad,
      } as typeof config),
    ).toThrow();
});
test("W26 reports the actual remaining evidence separately by speaker split and class", () => {
  const tiny = rows().slice(0, 6);
  const result = evaluatePronunciationCalibration(tiny, config);
  expect(result.slices[0]?.remainingSpeakers).toEqual({
    calibration: { correct: 57, error: 17 },
    evaluation: { correct: 60, error: 20 },
  });
  expect(result.slices[0]?.unscored).toBe(0);
  expect(result.recordingCoverage.missing).toBe(194);
  expect(result.readyForProduction).toBeFalse();
});

for (const language of ["en", "de"] as const) {
  test(
    language +
      " W26 refuses to echo private invitation links into a shareable calibration report",
    () => {
      const data = rows().map((row) => ({ ...row, language }));
      for (const suffix of [
        "?signature=private",
        "#token",
        "/\nprivate",
        "?user=private#token",
      ]) {
        expect(() =>
          evaluatePronunciationCalibration(data, {
            ...config,
            language,
            sourceUrl: config.sourceUrl + suffix,
          }),
        ).toThrow();
      }
      expect(
        evaluatePronunciationCalibration(data, { ...config, language })
          .readyForProduction,
      ).toBeFalse();
    },
  );
}
