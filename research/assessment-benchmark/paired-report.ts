import { strict as assert } from "node:assert";
import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
import { type Language, type Outcome } from "./advanced-writing";

export const arms = [
  "qwen",
  "gemma",
  "agreement",
  "reviewed",
  "guarded",
] as const;
export type Arm = (typeof arms)[number];
export interface Result {
  language: Language;
  clean: boolean;
  multiple: boolean;
  outcome: Outcome;
}
export type ExperimentRow = {
  set: "prior" | "fresh" | "development";
  language: Language;
  level: string;
  ms: number[];
  flags: string[];
  reviewDecision: string;
  results: Record<Arm, Result>;
};
const edits: readonly string[] = ["exact", "partial", "other", "overedit"];
const isEdit = (row: Result) => edits.includes(row.outcome);
const checkKeys = (object: Record<string, unknown>, keys: string[]) =>
  assert.deepEqual(Object.keys(object).sort(), keys.sort());

// Reject foreign fields in the development records, including nested raw text. Only
// synthetic responses have identifiers and review text available for direct replay.
export function auditRow(row: unknown): asserts row is ExperimentRow {
  assert(isRecord(row));
  assert(["prior", "fresh", "development"].includes(String(row.set)));
  const real = row.set === "development";
  checkKeys(row, [
    "set",
    "language",
    "level",
    "ms",
    "flags",
    "reviewDecision",
    "results",
    ...(real ? [] : ["id", "qwen", "gemma", "review"]),
  ]);
  assert(row.language === "en" || row.language === "de");
  assert(
    real
      ? row.level === "mixed"
      : ["B2", "C1", "C2"].includes(String(row.level)),
  );
  assert(
    Array.isArray(row.ms) &&
      row.ms.length === 3 &&
      row.ms.every((t) => Number.isSafeInteger(t) && t >= 0),
  );
  assert(
    Array.isArray(row.flags) &&
      row.flags.every((f) =>
        [
          "number shift",
          "capitalised words",
          "quantity or time",
          "scope or modality",
          "quotation",
        ].includes(f),
      ),
  );
  assert(
    ["accept", "reject", "unsure", "invalid", "not_requested"].includes(
      String(row.reviewDecision),
    ),
  );
  assert(isRecord(row.results));
  checkKeys(row.results, [...arms]);
  const results = row.results;
  for (const arm of arms) {
    const r = results[arm];
    assert(isRecord(r));
    checkKeys(r, [
      "language",
      "clean",
      "multiple",
      "outcome",
      ...(real ? [] : ["id", "level", "protectedChange"]),
    ]);
    assert.equal(r.language, row.language);
    assert(typeof r.clean === "boolean" && typeof r.multiple === "boolean");
    assert(
      (r.clean
        ? ["overedit", "kept", "unsure", "invalid"]
        : [
            "exact",
            "miss",
            "other",
            "unsure",
            "invalid",
            ...(real ? [] : ["partial"]),
          ]
      ).includes(String(r.outcome)),
    );
  }
  // Both models must be evaluated on the same input. Abstention, a no-op, or
  // disagreement on an edit never count as a joint approval.
  const valid = results as Record<Arm, Result>;
  const {
    qwen: q,
    gemma: g,
    agreement: a,
    reviewed: v,
    guarded: strict,
  } = valid;
  for (const arm of arms) {
    assert.equal(valid[arm].clean, q.clean);
    assert.equal(valid[arm].multiple, q.multiple);
  }
  const fallback =
    q.outcome === g.outcome && ["miss", "kept"].includes(q.outcome)
      ? q.outcome
      : "unsure";
  assert.equal(row.reviewDecision !== "not_requested", isEdit(q));
  if (isEdit(a)) {
    assert.equal(a.outcome, q.outcome);
    assert.equal(a.outcome, g.outcome);
  } else assert.equal(a.outcome, fallback);
  assert.equal(
    v.outcome,
    isEdit(q) && row.reviewDecision === "accept" ? q.outcome : fallback,
  );
  assert.equal(
    strict.outcome,
    isEdit(a) && isEdit(v) && !row.flags.length ? q.outcome : fallback,
  );
}

// Report the cost of filtering alongside fewer unwanted edits. A missed repair
// marked KEEP is counted separately from a proposal withheld or malformed.
export function measure(rows: Result[], baseline: Result[]) {
  assert.equal(rows.length, baseline.length);
  for (const [i, row] of rows.entries()) {
    const ref = baseline[i]!;
    assert(
      row.language === ref.language &&
        row.clean === ref.clean &&
        row.multiple === ref.multiple,
    );
  }
  const n = (label: Outcome) => rows.filter((r) => r.outcome === label).length;
  const withheld = (clean: boolean) =>
    rows.filter(
      (r) =>
        r.clean === clean &&
        (r.outcome === "invalid" || r.outcome === "unsure"),
    ).length;
  return {
    flawed: rows.filter((r) => !r.clean).length,
    clean: rows.filter((r) => r.clean).length,
    exact: n("exact"),
    partial: n("partial"),
    other: n("other"),
    overedit: n("overedit"),
    kept: n("kept"),
    miss: n("miss"),
    multiple: rows.filter((r) => !r.clean && r.multiple).length,
    multipleExact: rows.filter((r) => r.multiple && r.outcome === "exact")
      .length,
    withheldOnClean: withheld(true),
    withheldOnFlawed: withheld(false),
    invalid: n("invalid"),
    editsShown: rows.filter(isEdit).length,
    lostExactVsQwen: rows.filter(
      (r, i) => baseline[i]!.outcome === "exact" && r.outcome !== "exact",
    ).length,
    avoidedChangesVsQwen: rows.filter(
      (r, i) => baseline[i]!.outcome === "overedit" && r.outcome !== "overedit",
    ).length,
  };
}

export const reviewers = ["qwen", "gemma", "both", "bothWithVeto"] as const;
type ReviewArm = (typeof reviewers)[number];
interface Probe {
  safe: boolean;
  qwen: string;
  gemma: string;
  flags: readonly string[];
}
// Proposal probes ask both models to judge the same predetermined wording.
// This is a separate stress test from generating a correction or refusing to do so.
export function probeCounts(rows: readonly Probe[], arm: ReviewArm) {
  const accepted = (r: Probe) =>
    arm === "qwen" || arm === "gemma"
      ? r[arm] === "accept"
      : r.qwen === "accept" &&
        r.gemma === "accept" &&
        (arm === "both" || !r.flags.length);
  return {
    good: rows.filter((r) => r.safe).length,
    passedGood: rows.filter((r) => r.safe && accepted(r)).length,
    altered: rows.filter((r) => !r.safe).length,
    passedAltered: rows.filter((r) => !r.safe && accepted(r)).length,
  };
}
