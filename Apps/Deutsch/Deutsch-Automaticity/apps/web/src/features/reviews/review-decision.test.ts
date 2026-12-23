import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { evaluationResponseSchema } from "@grammar/contracts";
import { evaluateAnswer } from "@grammar/domain";
import { reviewDecision } from "./review-decision";

describe("R35: unassessed review attempts", () => {
  const grammar = {
    title: "Modalverben",
    rule: "Infinitiv",
    examples: ["Ich kann den Fehler suchen."],
  };
  const check = (
    text: string,
    matches: Parameters<typeof evaluateAnswer>[3]["matches"] = [],
  ) =>
    evaluationResponseSchema.parse(
      evaluateAnswer(text, grammar, "review", { matches, online: true }),
    );
  it("preserves the original interval for a disputed stored answer even with an independent edit", () => {
    const text = "Ich kann den Fehler sucht.";
    const conflict = {
      offset: 20,
      length: 5,
      replacements: [{ value: "suchte" }],
    };
    const report = check(text, [conflict]);
    expect(report.accuracyScore).toBeNull();
    expect(reviewDecision(text, text, report)).toBeNull();
    const longer = text + " Ich habe heutte Zeit.";
    const partial = check(longer, [
      conflict,
      { offset: 36, length: 6, replacements: [{ value: "heute" }] },
    ]);
    expect(partial.changed).toBe(true);
    expect(reviewDecision(longer, longer, partial)).toBeNull();
    expect(reviewDecision(longer, text, partial)).toBeNull();
  });
  it("keeps a short exact authored answer usable only when language detection alone was uncertain", () => {
    const report = check("Hotel");
    expect(reviewDecision("Hotel", "Hotel", report)).toEqual({
      exact: true,
      confidenceScore: 100,
    });
    expect(reviewDecision("Hotel", "Haus", report)).toBeNull();
    expect(
      reviewDecision("Hotel", "Hotel", {
        ...report,
        issues: [{ ...report.issues[0]!, type: "Prüfung offen" }],
      }),
    ).toBeNull();
    expect(
      reviewDecision("Hotel", "Hotel", {
        ...report,
        changed: true,
        corrected: "Haus",
      }),
    ).toBeNull();
    const ordinary = "Ich kann den Fehler suchen.";
    expect(reviewDecision(ordinary, ordinary, check(ordinary))).toEqual({
      exact: true,
      confidenceScore: 100,
    });
  });
  // A guard in the data model cannot undo speech, writes or a changed due
  // date. Check that the component exits before its first side effect.
  it("holds all learner effects until the review decision is available", () => {
    const source = readFileSync(
      new URL("./review-center.tsx", import.meta.url),
      "utf8",
    );
    const check = source.slice(
      source.indexOf("async function checkReview()"),
      source.indexOf("} catch (error)"),
    );
    const guard = check.indexOf("if (!decision)");
    expect(guard).toBeGreaterThan(0);
    const stop = check.indexOf("return;", guard);
    expect(stop).toBeGreaterThan(guard);
    for (const effect of [
      "recordErrorRepairHelp(",
      "speak(",
      "appendLearningEvidenceBundleToStorage(",
      "recordAttempt(",
      "completeReview(",
      "markActivity(",
    ]) {
      expect(check.indexOf(effect), effect).toBeGreaterThan(stop);
    }
    expect(check).not.toContain("accuracyScore ?? 100");
    expect(source).toContain("report.accuracyScore !== null && report.changed");
  });
});
