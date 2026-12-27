import { expect, test } from "bun:test";
import { auditRow, measure, probeCounts } from "./paired-report";
import { makePair, score } from "./advanced-writing";

// A stricter pair can return fewer bad edits simply by saying nothing. Keep those
// abstentions separate from correct keeps and report the useful edits lost with them.
const [bad, clean] = makePair("en", "C1", 1, "[Mina] {have|has} {go|gone}.");
const keep = { action: "keep", replacement: "" },
  unsure = { action: "unsure", replacement: "" };
const exact = { action: "edit", replacement: "Mina has gone." };
test("silence is not a correct keep or a successful repair", () => {
  const a = [score(bad, unsure), score(clean, unsure)];
  expect(measure(a, [score(bad, exact), score(clean, keep)])).toMatchObject({
    flawed: 1,
    clean: 1,
    withheldOnClean: 1,
    withheldOnFlawed: 1,
    exact: 0,
    kept: 0,
    lostExactVsQwen: 1,
  });
  expect(measure([score(bad, keep), score(clean, keep)], a)).toMatchObject({
    miss: 1,
    kept: 1,
    withheldOnFlawed: 0,
  });
  expect(() => measure(a, a.slice(1))).toThrow();
  expect(() => measure(a, a.toReversed())).toThrow();
});

// No applicant text is allowed in stored corpus outcomes. The hidden edit can only
// survive when all of the recorded conditions for its policy are met.
test("reject leaked fields and a vetoed correction given full credit", () => {
  const outcome = (outcome: string) => ({
    language: "de",
    clean: false,
    multiple: true,
    outcome,
  });
  const valid = {
    set: "development",
    language: "de",
    level: "mixed",
    ms: [30, 31, 20],
    flags: ["quotation"],
    reviewDecision: "reject",
    results: {
      qwen: outcome("exact"),
      gemma: outcome("exact"),
      agreement: outcome("exact"),
      reviewed: outcome("unsure"),
      guarded: outcome("unsure"),
    },
  };
  expect(() => auditRow(valid)).not.toThrow();
  expect(() => auditRow({ ...valid, qwen: "unexpected contents" })).toThrow();
  expect(() =>
    auditRow({
      ...valid,
      results: { ...valid.results, guarded: outcome("exact") },
    }),
  ).toThrow();
  expect(() =>
    auditRow({
      ...valid,
      results: {
        ...valid.results,
        qwen: { ...outcome("exact"), text: "private" },
      },
    }),
  ).toThrow();
});

// Safety checks retain every deliberate trap and genuine correction. A reviewer
// that rejects everything must score zero on the useful half of the probe set.
test("probe acceptance and false permission include abstentions in denominators", () => {
  const rows = [
    { safe: true, qwen: "accept", gemma: "unsure", flags: [] },
    {
      safe: false,
      qwen: "accept",
      gemma: "accept",
      flags: ["quantity or time"],
    },
  ] as const;
  expect(probeCounts(rows, "qwen")).toMatchObject({
    good: 1,
    passedGood: 1,
    altered: 1,
    passedAltered: 1,
  });
  expect(probeCounts(rows, "both")).toMatchObject({
    passedGood: 0,
    passedAltered: 1,
  });
  expect(probeCounts(rows, "bothWithVeto")).toMatchObject({
    passedGood: 0,
    passedAltered: 0,
  });
});
