import { expect, test } from "bun:test";
import { makePair, score, modelInput, summarise } from "./advanced-writing";
import { sample } from "./advanced-writing-sample";

// A partially repaired sentence must never count as a full correction or let an extra edit through.
const [bad, good] = makePair(
  "en",
  "B2",
  1,
  "After [Mina] {leave|leaves}, he {write|writes} to her.",
);
test("partial corrections and changed names stay separate from exact corrections", () => {
  expect(
    score(bad, {
      action: "edit",
      replacement: "After Mina leaves, he writes to her.",
    }).outcome,
  ).toBe("exact");
  expect(
    score(bad, {
      action: "edit",
      replacement: "After Mina leaves, he write to her.",
    }).outcome,
  ).toBe("partial");
  expect(
    score(bad, {
      action: "edit",
      replacement: "After Nina leaves, he writes to her.",
    }),
  ).toMatchObject({ outcome: "other", protectedChange: true });
  expect(
    score(good, {
      action: "edit",
      replacement: "After Mina leaves, he texts her.",
    }).outcome,
  ).toBe("overedit");
});

// Silence is not approval. Treat contradictory output, uncertainty and missed errors differently.
test("malformed or unavailable responses never receive credit", () => {
  for (const result of [
    null,
    {},
    { action: "edit", replacement: bad.text },
    { action: "edit", replacement: "  " },
    { action: "keep", replacement: "rewrite" },
    { action: "keep", replacement: "", extra: 1 },
  ]) {
    expect(score(bad, result).outcome).toBe("invalid");
  }
  expect(score(bad, { action: "keep", replacement: "" }).outcome).toBe("miss");
  expect(score(good, { action: "keep", replacement: "" }).outcome).toBe("kept");
  expect(score(good, { action: "unsure", replacement: "" }).outcome).toBe(
    "unsure",
  );
  expect(
    summarise([
      score(bad, null),
      score(good, { action: "unsure", replacement: "" }),
    ]),
  ).toMatchObject({
    flawed: 1,
    clean: 1,
    exact: 0,
    kept: 0,
    unsure: 1,
    invalid: 1,
  });
});

// Only the language and unmarked response may leave the scorer for local inference.
test("hide references and labels, preserve numbers as complete tokens", () => {
  expect(modelInput(bad)).toEqual({ language: "en", response: bad.text });
  const [withNumber] = makePair("de", "C1", 1, "[13] Teams {ist|sind} hier.");
  expect(
    score(withNumber, { action: "edit", replacement: "113 Teams sind hier." })
      .protectedChange,
  ).toBe(true);
  expect(() => makePair("de", "C1", 2, "Das {ist|ist} gut.")).toThrow();
});

// Balanced pairs are a deliberate stress test, not a population error rate.
test("no missing, duplicated or mislabelled responses in the six level/language groups", () => {
  expect(new Set(sample.map((r) => r.text)).size).toBe(120);
  for (const lang of ["en", "de"])
    for (const level of ["B2", "C1", "C2"]) {
      const rows = sample.filter(
        (r) => r.language === lang && r.level === level,
      );
      expect(rows).toHaveLength(20);
      expect(rows.filter((r) => r.clean)).toHaveLength(10);
      expect(rows.filter((r) => !r.clean && r.edits >= 2)).toHaveLength(5);
      for (const row of rows) {
        expect(row.text).not.toMatch(/[\[\]{}|]/);
        expect(row.protected.length).toBeGreaterThan(0);
        if (!row.clean)
          expect(
            score(row, { action: "edit", replacement: row.reference }),
          ).toMatchObject({ outcome: "exact", protectedChange: false });
      }
    }
});
