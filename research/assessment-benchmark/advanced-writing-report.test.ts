import { test, expect } from "bun:test";
import { sample } from "./advanced-writing-sample";
import { score, summarise } from "./advanced-writing";
import { replay } from "./advanced-writing-report";

// Report completeness must be checked before computing language or level denominators.
const silent = sample.map((row) => ({
  id: row.id,
  proposal: { action: "unsure", replacement: "" },
}));

// Missing aggregate fields and conflicting language totals must block a comparison.
test("replay rejects incomplete or incompatible recorded counts", () => {
  const counts = { total: {}, byLanguage: { en: {}, de: {} } };
  expect(() => replay(silent, counts)).toThrow();
  const rows = sample.map((row, i) => score(row, silent[i]!.proposal));
  const total = summarise(rows);
  const en = summarise(rows.filter((row) => row.language === "en"));
  const de = summarise(rows.filter((row) => row.language === "de"));
  expect(replay(silent, { total, byLanguage: { en, de } }).total.unsure).toBe(
    120,
  );
  expect(() =>
    replay(silent, { total, byLanguage: { en, de: { ...de, miss: 1 } } }),
  ).toThrow();
});
test("missing cases, reused IDs and unknown examples are not silently dropped", () => {
  expect(() => replay(silent.slice(1))).toThrow();
  expect(() => replay([...silent.slice(1), silent[1]!])).toThrow();
  expect(() =>
    replay([...silent.slice(1), { id: "alien", proposal: null }]),
  ).toThrow();
});

// Recompute from the original proposals. Stored aggregates are never accepted as labels.
test("unanswered controls and false keeps cannot masquerade as accurate edits", () => {
  const misleading = silent.map((row) => ({
    ...row,
    proposal: { action: "keep", replacement: "" },
    outcome: "exact",
  }));
  const result = replay(misleading);
  expect(result.total).toMatchObject({
    exact: 0,
    miss: 60,
    kept: 60,
    flawed: 60,
    clean: 60,
  });
  expect(result.languages.de.levels.C1).toMatchObject({
    exact: 0,
    miss: 10,
    kept: 10,
  });
  expect(replay(silent).total).toMatchObject({ kept: 0, unsure: 120 });
});

// The clean counterpart of every incorrect example is needed for conservative paired scoring.
test("correcting a flawed response and rewriting its good counterpart reduces paired success", () => {
  const proposals = sample.map((row) => ({
    id: row.id,
    proposal: row.clean
      ? { action: "keep", replacement: "" }
      : { action: "edit", replacement: row.reference },
  }));
  expect(replay(proposals).total.pairsBothRight).toEqual(60);
  const index = sample.findIndex((x) => x.clean);
  proposals[index]!.proposal = {
    action: "edit",
    replacement: "A different statement.",
  };
  expect(score(sample[index]!, proposals[index]!.proposal).outcome).toBe(
    "overedit",
  );
  expect(replay(proposals).total).toMatchObject({
    exact: 60,
    kept: 59,
    overedit: 1,
    pairsBothRight: 59,
  });
});
