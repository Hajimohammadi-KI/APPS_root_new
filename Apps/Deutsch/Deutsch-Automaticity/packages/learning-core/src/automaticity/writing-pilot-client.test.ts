import { test, expect } from "bun:test";
import {
  canRequestWriting,
  launchUrl,
  approvedFeedback,
  writingStep,
  changedWords,
} from "./writing-pilot-client";

// Visibility is additional defence. The server independently verifies both the
// local host and the session, even if a browser manually constructs a request.
test("only B2–C2 open writing in practice offers the supervised route", () => {
  const task = {
    modality: "writing",
    answerPolicy: "open",
    partition: "practice",
  };
  for (const [language, port] of [
    ["en", "3202"],
    ["de", "3210"],
  ] as const) {
    const host = "127.0.0.1:" + port;
    for (const level of ["B2", "C1", "C2"]) {
      expect(canRequestWriting(language, host, level, task)).toBeTrue();
      for (const change of [
        { modality: "speaking" },
        { answerPolicy: "closed" },
        { answerPolicy: "reflection" },
        { partition: "test" },
      ])
        expect(
          canRequestWriting(language, host, level, { ...task, ...change }),
        ).toBeFalse();
    }
    expect(canRequestWriting(language, "example.org", "C2", task)).toBeFalse();
    for (const level of ["A1", "A2", "B1", "C3"])
      expect(canRequestWriting(language, host, level, task)).toBeFalse();
  }
  expect(launchUrl("C2")).toMatch(/^\/writing\?level=C2#draft-[\da-f-]{36}$/u);
});
test("no pending, malformed or unreviewed content can be shown as teacher feedback", () => {
  // Keep the accepted fixture's discriminants literal. Invalid values
  // are introduced below, where the runtime boundary must reject them.
  const feedback = {
    decision: "suggest",
    category: "agreement",
    note: "Check the verb.",
    suggestion: "The findings were clear.",
  } as const;
  for (const s of [
    "queued",
    "qwen",
    "gemma",
    "checking",
    "teacher",
    "unavailable",
  ])
    expect(approvedFeedback({ stage: s, feedback })).toBeNull();
  expect(approvedFeedback({ stage: "reviewed", feedback })).toEqual(feedback);
  for (const extra of [
    { decision: "pass" },
    { decision: "clarify" },
    { category: "grade" },
    { note: "" },
    { suggestion: "" },
    { score: 100 },
  ])
    expect(
      approvedFeedback({
        stage: "reviewed",
        feedback: { ...feedback, ...extra },
      }),
    ).toBeNull();
  expect(
    approvedFeedback({
      stage: "reviewed",
      feedback: {
        decision: "keep",
        category: "meaning",
        note: "Keep this version.",
      },
    }),
  ).not.toBeNull();
});
test("progress is workflow only, and the contrast view preserves punctuation, line breaks and quotations", () => {
  expect(
    [
      "draft",
      "queued",
      "qwen",
      "gemma",
      "checking",
      "teacher",
      "reviewed",
      "unavailable",
    ].map(writingStep),
  ).toEqual([1, 2, 2, 2, 2, 3, 4, 0]);
  const source = "The results, which she called ‘preliminary’,\nwas disputed.";
  const revised = source.replace("was", "were");
  const parts = changedWords(source, revised);
  expect(parts.map((p) => p.value).join("")).toBe(revised);
  expect(parts.filter((p) => p.changed).map((p) => p.value)).toEqual(["were"]);
});

// A check is a neutral question for the teacher, never a judgment.
// Only the exact fragments matter. Do not copy model prose into a note.
import { reviewFocus } from "../writing-pilot-contract";
for (const [lang, original, first, second, focus] of [
  ["en", "the", "a", "a", "reference"],
  ["en", "the", "a", "the", "reference"],
  ["de", "dem", "einem", "dem", "reference"],
  ["de", "der", "den", "dem", "case"],
  ["de", "eine", "einer", "eine", "case"],
  ["en", "an", "a", "a", "sound"],
  ["en", "am", "is", "are", "agreement"],
  ["de", "sind", "ist", "sind", "agreement"],
  ["en", "work", "works", "works", "number"],
  ["en", "important", "Important", "important", "capital"],
  ["de", "sprache", "Sprache", "Sprache", "capital"],
  ["de", "", "", ",", "comma"],
  ["en", "not", "", "not", "scope"],
  ["de", "nur", "auch", "auch", "scope"],
  ["en", "might", "must", "might", "scope"],
  ["de", "könnte", "muss", "könnte", "scope"],
  ["en", "13", "31", "13", "quantity"],
  ["de", "fünf", "fünf", "vier", "quantity"],
  ["de", "Hofmann", "Hoffmann", "Hoffmann", "name"],
  ["de", "Müller", "Müller", "Müller", undefined],
  ["en", "the", "the", "the", undefined],
  ["en", "", "", "", undefined],
  ["en", "friend", "reader", "writer", "conflict"],
  ["en", "am ", "", "", "omission"],
  ["en", "very", "", "very", "omission"],
  ["en", "with", "for", "for", "preposition"],
  ["de", "nach", "zu", "nach", "preposition"],
  ["de", "die", "die", "die", undefined],
  ["de", "weil", "weil", "weil", undefined],
  ["en", "news", "different", "different", undefined],
] as const)
  test(
    "private diagnostic question / " +
      lang +
      " / " +
      original +
      " / " +
      first +
      " / " +
      second,
    () => {
      expect(reviewFocus(lang, original, first, second)).toBe(focus);
      expect(reviewFocus(lang, original, second, first)).toBe(focus);
    },
  );
