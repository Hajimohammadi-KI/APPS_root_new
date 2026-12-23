import { test, expect } from "bun:test";
import { resolveWritingEdits } from "./writing-rules";

test("one phrase, one result even if the providers cite different source spans", () => {
  const input = "I can explains it.";
  const result = resolveWritingEdits(input, [
    { start: 6, end: 14, original: "explains", replacement: "explain" },
    { start: 2, end: 14, original: "can explains", replacement: "can explain" },
  ]);
  expect(result.corrected).toBe("I can explain it.");
  expect(result.groups).toEqual([
    { start: 2, end: 14, status: "agreed", indices: [0, 1] },
  ]);
});
test("conflicting modal forms never win by order, count, or span size", () => {
  const input = "Ich kann den Fehler sucht.";
  const local = { start: 20, end: 25, replacement: "suchen" };
  const remote = { start: 20, end: 25, replacement: "suchte" };
  for (const edits of [
    [local, remote],
    [remote, local],
    [local, local, remote],
  ]) {
    const report = resolveWritingEdits(input, edits);
    expect(report.corrected).toBe(input);
    expect(report.groups.map((g) => g.status)).toEqual(["conflict"]);
  }
});
test("uncertain evidence is distinct from disagreement; a separate repair survives", () => {
  const original = "I can explains teh answer.";
  for (const weak of [
    { replacement: null },
    { original: "explained", replacement: "explain" },
    { replacement: "explains" },
  ]) {
    const result = resolveWritingEdits(original, [
      { start: 15, end: 18, replacement: "the" },
      { start: 6, end: 14, replacement: "explain" },
      { start: 6, end: 14, ...weak },
    ]);
    expect(result.corrected).toBe("I can explains the answer.");
    expect(result.groups.map((g) => g.status)).toEqual(["uncertain", "agreed"]);
  }
});
test("overlap is transitive, edits use original offsets and separate occurrences are independent", () => {
  const result = resolveWritingEdits("abcde fgh", [
    { start: 3, end: 5, replacement: "X" },
    { start: 0, end: 2, replacement: "P" },
    { start: 1, end: 4, replacement: "W" },
    { start: 6, end: 9, replacement: "Hi" },
  ]);
  expect(result.groups.map((g) => g.status)).toEqual(["conflict", "agreed"]);
  expect(result.corrected).toBe("abcde Hi");
  expect(
    resolveWritingEdits("Ich geht heutte.", [
      { start: 9, end: 15, replacement: "heute" },
      { start: 4, end: 8, replacement: "gehe" },
    ]).corrected,
  ).toBe("Ich gehe heute.");
});
test("malformed evidence cannot edit outside the original text or split surrogate pairs", () => {
  for (const [start, end] of [
    [-1, 2],
    [0, 20],
    [2, 1],
    [0.2, 2],
    [0, 1],
    [1, 2],
    [NaN, 1],
  ] as const) {
    const result = resolveWritingEdits("💬 Hallo", [
      { start, end, replacement: "?" },
    ]);
    expect(result.groups[0]?.status).toBe("uncertain");
    expect(result.corrected).toBe("💬 Hallo");
  }
});
test("insertions at one location may disagree; deletion is not missing evidence", () => {
  expect(
    resolveWritingEdits("abc", [
      { start: 1, end: 1, replacement: "X" },
      { start: 1, end: 1, replacement: "y" },
    ]).groups[0]?.status,
  ).toBe("conflict");
  expect(
    resolveWritingEdits("aabc", [{ start: 0, end: 1, replacement: "" }])
      .corrected,
  ).toBe("abc");
  expect(
    resolveWritingEdits("abc", [
      { start: 0, end: 1, replacement: "A" },
      { start: 1, end: 2, replacement: "B" },
    ]).corrected,
  ).toBe("ABc");
});

test("a grammar edit may not silently change a stated year", () => {
  for (const draft of [
    "Das Projekt begann 2020.",
    "The project started in 2020.",
  ]) {
    const i = draft.indexOf("2020");
    for (const edit of [
      { start: i, end: i + 4, replacement: "2021" },
      { start: i + 3, end: i + 4, replacement: "1" },
      {
        start: 0,
        end: draft.length,
        replacement: draft.replace("2020", "2021"),
      },
    ]) {
      const report = resolveWritingEdits(draft, [edit]);
      expect(report.corrected).toBe(draft);
      expect(report.groups[0]?.status).toBe("uncertain");
    }
    expect(
      resolveWritingEdits(draft, [
        { start: i + 4, end: i + 4, replacement: "!" },
      ]).groups[0]?.status,
    ).toBe("agreed");
  }
});
