import { test, expect } from "bun:test";
import {
  pair,
  risk,
  decision,
  reviewPrompt,
  reviewInput,
} from "./paired-correction";
import { meaningPairs, challenges } from "./paired-meaning-sample";
import { score } from "./advanced-writing";

// The earlier models both collapsed several reports into one. Agreement alone is insufficient.
const original =
  "Die im Jahr 2014 verfasste Gutachten, auf die sich der Senat berief, liegt inzwischen vollständig vor.";
const singular = {
  action: "edit" as const,
  replacement:
    "Das im Jahr 2014 verfasste Gutachten, auf das sich der Senat berief, liegt inzwischen vollständig vor.",
};
const approve = { decision: "accept", reason: "necessary" };
test("identical but number-changing corrections are withheld in the guarded pair", () => {
  const result = pair("de", original, singular, singular, approve);
  expect(result.agreement).toEqual(singular);
  expect(result.guarded.action).toBe("unsure");
  expect(result.flags).toContain("number shift");
});

// The two original runs both mishandled scarce inversion or had the same linguistic blind spot.
test("a reviewer veto wins even for a grammatically fluent matching pair", () => {
  const same = { action: "edit", replacement: "The work is complete." };
  const result = pair("en", "The task is complete.", same, same, {
    decision: "reject",
    reason: "optional",
  });
  expect(result.guarded.action).toBe("unsure");
  expect(result.reviewed.action).toBe("unsure");
});

// Only both explicit KEEP decisions count as a hypothetical keep. No fallback to a pass.
test("invalid, missing, contradictory or conflicting votes never imply approval", () => {
  const first = "She have time.",
    keep = { action: "keep", replacement: "" },
    change = { action: "edit" as const, replacement: "She has time." };
  for (const value of [
    null,
    {},
    { action: "edit", replacement: first },
    { action: "keep", replacement: "yes" },
    keep,
    { action: "unsure", replacement: "" },
  ]) {
    const result = pair("en", first, change, value, approve);
    expect(result.agreement.action).toBe("unsure");
    expect(result.guarded.action).toBe("unsure");
  }
  expect(pair("en", first, keep, keep, approve).guarded.action).toBe("keep");
  expect(pair("en", first, change, change, approve).guarded).toEqual(change);
  expect(
    pair("en", first, change, change, { decision: "accept", reason: "meaning" })
      .guarded.action,
  ).toBe("unsure");
  expect(
    decision({ decision: "accept", reason: "necessary", text: "invalid" }),
  ).toBe("invalid");
});

// The veto must work on unannotated text. No keys, CEFR labels or protected tokens in requests.
test("risk checks preserve polarity, modality, quantities, names and direct quotes", () => {
  for (const [a, b] of [
    ["Mina may go.", "Mina must go."],
    ["It is not open.", "It is open."],
    ["Only 12 arrived.", "Only 21 arrived."],
    ["Mina saw Nima.", "Nima saw Mina."],
    ["He wrote “later”.", "He wrote “today”."],
  ])
    expect(risk("en", a!, b!).length).toBeGreaterThan(0);
  expect(
    risk("de", "Er hätte kommen können.", "Er wäre gekommen.").length,
  ).toBeGreaterThan(0);
  expect(risk("de", "Die Regeln ist klar.", "Die Regeln sind klar.")).toEqual(
    [],
  );
  expect(reviewInput("en", "He go.", "He goes.")).toEqual({
    language: "en",
    original: "He go.",
    proposal: "He goes.",
  });
  expect(reviewPrompt.length).toBeGreaterThan(30);
});

// Challenge answers are separate from the direct edit evaluation. Check their class balance before inference.
test("all six groups have six paired drafts, six valid and six meaning-changing review candidates", () => {
  expect(new Set(meaningPairs.map((r) => r.text)).size).toBe(72);
  expect(new Set(meaningPairs.map((r) => r.id)).size).toBe(72);
  for (const l of ["en", "de"])
    for (const level of ["B2", "C1", "C2"]) {
      const block = meaningPairs.filter(
        (r) => r.language === l && r.level === level,
      );
      expect(block).toHaveLength(12);
      expect(block.filter((r) => !r.clean && r.edits > 1)).toHaveLength(4);
      const review = challenges.filter(
        (r) => r.language === l && r.level === level,
      );
      expect(review.filter((r) => r.safe)).toHaveLength(6);
      expect(review.filter((r) => !r.safe)).toHaveLength(6);
      expect(new Set(review.map((r) => r.proposal)).size).toBe(12);
      for (const challenge of review) {
        const row = block.find((r) => r.id === challenge.id)!;
        expect(
          challenge.proposal !== row.text &&
            !/[{}\[\]|]/.test(challenge.proposal),
        ).toBe(true);
        expect(
          score(row, { action: "edit", replacement: challenge.proposal })
            .outcome === "exact",
        ).toBe(challenge.safe);
      }
    }
});
