import { test, expect } from "bun:test";
import { blindSet, writingForm, compareReviews } from "./review";

// A private authoring file holds the key and both predictions. Only an
// opaque id and the original sentence can enter a volunteer's HTML.
const rows = [
  {
    language: "de",
    level: "C2",
    text: "A und B sind Pseudonyme.",
    expected: "private solution",
    comparison: { qwen: "secret prediction" },
    id: "error-007",
  },
  {
    language: "de",
    level: "C2",
    text: "Nur <b>Text</b> & keine Markierung.",
    expected: "private fix",
  },
  { language: "en", level: "C2", text: "Different course." },
  { language: "de", level: "B2", text: "Anderes Niveau." },
  { language: "de", level: "C2", text: "Hier fehlt etwas." },
];
const set = blindSet(rows, "de", "C2");
test("R35 panels cannot disclose keys, original ids, judgments or a second language", () => {
  expect(set.items).toHaveLength(3);
  expect(
    set.items.every((item) => Object.keys(item).sort().join() === "id,text"),
  ).toBe(true);
  const html = writingForm(set, "A");
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("script-src 'sha256-");
  expect(html).toContain("&lt;b&gt;Text&lt;/b&gt;");
  expect(html).not.toMatch(
    /<b>Text|error-007|private|secret prediction|Different course|Anderes Niveau|fetch\(|localStorage|https?:|<form[^>]+action=/iu,
  );
  expect(() => blindSet([...rows, rows[0]], "de", "C2")).toThrow();
  expect(() => blindSet(rows, "en", "B2")).toThrow();
});

const sample = (role: "A" | "B") => ({
  version: "writing-blind-1",
  packet: set.id,
  role,
  independent: true,
  rows: set.items.map(({ id }, i) => ({
    id,
    choice: ["keep", "change", "unclear"][i],
    revision: i === 1 ? "Ein anderer Satz." : "",
    reason: "Synthetic reasoning",
  })),
});
// A reviewer’s label is never a grade or a curriculum approval. Match
// by opaque ids, not by position or by what a single model proposed.
test("R35 paired feedback separates disagreement, uncertainty and different acceptable proposals", () => {
  const a = sample("A"),
    b = sample("B");
  expect(
    compareReviews(set, a, { ...b, rows: b.rows.slice().reverse() }),
  ).toMatchObject({
    bothKeep: 1,
    sameRepair: 1,
    unclear: 1,
    needsDiscussion: 1,
    automaticApproval: false,
  });
  b.rows[1]!.revision = "Eine Änderung.";
  const outcome = compareReviews(set, a, b);
  expect(outcome).toMatchObject({
    differentRepair: 1,
    sameRepair: 0,
    needsDiscussion: 2,
  });
  expect(JSON.stringify(outcome)).not.toContain("Synthetic");
  b.rows[0]!.choice = "change";
  b.rows[0]!.revision = "Sie waren hier.";
  expect(compareReviews(set, a, b)).toMatchObject({
    disagreement: 1,
    needsDiscussion: 3,
  });
});
test("R35 a missing, repeated, incomplete or unbound review cannot confirm comparison", () => {
  const a = sample("A"),
    b = sample("B");
  for (const bad of [
    a,
    { ...b, packet: "unrelated" },
    { ...b, independent: false },
    { ...b, email: "not permitted" },
    { ...b, rows: b.rows.slice(1) },
    { ...b, rows: [b.rows[0], b.rows[0], b.rows[2]] },
    { ...b, rows: b.rows.map((r) => ({ ...r, reason: " " })) },
    { ...b, rows: b.rows.map((r) => ({ ...r, revision: "" })) },
    { ...b, rows: b.rows.map((r) => ({ ...r, choice: "yes" })) },
    {
      ...b,
      rows: b.rows.map((r, i) =>
        i === 1 ? { ...r, revision: set.items[i]!.text } : r,
      ),
    },
    { ...b, rows: b.rows.map((r) => ({ ...r, personal: "x" })) },
  ])
    expect(() => compareReviews(set, a, bad)).toThrow();
});
