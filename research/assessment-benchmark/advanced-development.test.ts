import { test, expect } from "bun:test";
import {
  referenceText,
  sameTokens,
  compareResponse,
  corpusStats,
} from "./advanced-development";
import type { Sentence } from "./core";

// M2 uses offsets in the original token stream. Deleting, replacing and inserting
// at adjacent offsets must not shift the remaining edits.
const sentence: Sentence = {
  text: "She do not works .",
  edits: [
    { start: 1, end: 2, replacement: "does", type: "R:VERB", annotator: "0" },
    { start: 3, end: 4, replacement: "work", type: "R:VERB", annotator: "0" },
    { start: 4, end: 4, replacement: "here", type: "M:ADV", annotator: "0" },
  ],
};
test("token anchors and insertion order survive reference reconstruction", () => {
  expect(referenceText(sentence)).toEqual("She does not work here .");
  const sameStart = sentence.edits[1]!;
  expect(
    referenceText({
      ...sentence,
      edits: [sameStart, { ...sameStart, end: 3, replacement: "usually" }],
    }),
  ).toEqual("She do not usually work .");
  expect(() =>
    referenceText({ ...sentence, edits: [sameStart, sameStart] }),
  ).toThrow();
  expect(() =>
    referenceText({
      ...sentence,
      edits: [sameStart, { ...sameStart, annotator: "1" }],
    }),
  ).toThrow();
});

// Relax M2 punctuation token spacing, but a change in polarity, number, word boundary
// or case cannot receive a full match under that normalisation.
test("token matching remains conservative", () => {
  expect(sameTokens("She does n't work here .", "She doesn’t work here.")).toBe(
    true,
  );
  expect(sameTokens("nicht nur", "nur")).toBe(false);
  expect(sameTokens("zumachen", "zu machen")).toBe(false);
  expect(sameTokens("Rat", "rat")).toBe(false);
  expect(sameTokens("13", "31")).toBe(false);
});

// Reject contradictory no-op edits. Keep the two kinds of mistakes in separate denominators.
test("a missed corpus edit, needless edit, imprecise fix and invalid output remain visible", () => {
  const issue = {
    language: "en" as const,
    label: "error" as const,
    text: "She do not works.",
    reference: sentence,
  };
  const control = {
    language: "en" as const,
    label: "clean" as const,
    text: "He works.",
    reference: {
      text: "He works .",
      edits: [
        { annotator: "0", start: -1, end: -1, replacement: "", type: "noop" },
      ],
    },
  };
  const rows = [
    compareResponse(issue, {
      action: "edit",
      replacement: "She does not work here.",
    }),
    compareResponse(issue, {
      action: "edit",
      replacement: "She does not works.",
    }),
    compareResponse(issue, { action: "keep", replacement: "" }),
    compareResponse(issue, { action: "edit", replacement: issue.text }),
    compareResponse(control, { action: "edit", replacement: "They work." }),
    compareResponse(control, { action: "keep", replacement: "" }),
    compareResponse(control, null),
  ];
  expect(corpusStats(rows)).toMatchObject({
    flawed: 4,
    clean: 3,
    exact: 1,
    miss: 1,
    other: 1,
    invalid: 2,
    overedit: 1,
    kept: 1,
  });
  expect(JSON.stringify(rows)).not.toContain("works");
});
