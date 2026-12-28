import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
import { referenceLabel, type Sentence } from "./core";
import type { Language } from "./advanced-writing";

// All 128 development items use a single annotator each. Refuse ambiguous alignment
// rather than mixing edits from multiple annotators into a made-up correction.
export function referenceText(reference: Sentence) {
  const tokens = reference.text.split(" ");
  if (new Set(reference.edits.map((e) => e.annotator)).size !== 1)
    throw Error("Expected one annotation path");
  const words: string[] = [];
  let position = 0;
  for (const edit of reference.edits
    .filter((e) => e.type !== "noop")
    .sort((a, b) => a.start - b.start || a.end - b.end)) {
    if (
      !Number.isInteger(edit.start) ||
      !Number.isInteger(edit.end) ||
      edit.start < position ||
      edit.end < edit.start ||
      edit.end > tokens.length
    )
      throw Error("Overlapping or invalid token offsets");
    words.push(...tokens.slice(position, edit.start));
    if (edit.replacement) words.push(edit.replacement);
    position = edit.end;
  }
  return [...words, ...tokens.slice(position)].join(" ");
}

// Source M2 files put punctuation and English contracted negatives in separate tokens.
// Keep lexical boundaries, letter case, accents, polarity and punctuation marks.
const tokens = (text: string) =>
  text
    .normalize("NFC")
    .replace(/[’‘]/gu, "'")
    .replace(/\b([a-zA-Z]+) n('t)\b/gu, "$1n$2")
    .match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) ?? [];
export const sameTokens = (a: string, b: string) =>
  JSON.stringify(tokens(a)) === JSON.stringify(tokens(b));

export interface DevelopmentTarget {
  language: Language;
  label: "clean" | "error";
  text: string;
  reference: Sentence;
}
type Outcome =
  "invalid" | "kept" | "miss" | "unsure" | "exact" | "overedit" | "other";
// Retain only outcomes for the licensed set. In particular, keep the original
// edited/clean label even when an editorial choice might be debatable.
export function compareResponse(row: DevelopmentTarget, proposal: unknown) {
  if (referenceLabel(row.reference) !== row.label)
    throw Error("Inconsistent source label");
  const clean = row.label === "clean";
  const result = (outcome: Outcome) => ({
    language: row.language,
    clean,
    multiple:
      !clean && row.reference.edits.filter((e) => e.type !== "noop").length > 1,
    outcome,
  });
  if (
    !isRecord(proposal) ||
    Object.keys(proposal).sort().join() !== "action,replacement" ||
    typeof proposal.replacement !== "string"
  )
    return result("invalid");
  const { action, replacement } = proposal;
  if (action === "keep" || action === "unsure") {
    if (replacement !== "") return result("invalid");
    return result(action === "unsure" ? "unsure" : clean ? "kept" : "miss");
  }
  const norm = (x: string) => x.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (
    action !== "edit" ||
    !norm(replacement) ||
    norm(row.text) === norm(replacement) ||
    replacement.length > 1500
  )
    return result("invalid");
  if (clean) return result("overedit");
  return result(
    sameTokens(replacement, referenceText(row.reference)) ? "exact" : "other",
  );
}

// An attempt to edit a sentence does not prove that the correct error was identified.
// Always show complete-reference matches separately from the detection gate.
export function corpusStats(rows: ReturnType<typeof compareResponse>[]) {
  const count = (label: Outcome) =>
    rows.filter((r) => r.outcome === label).length;
  return {
    flawed: rows.filter((r) => !r.clean).length,
    clean: rows.filter((r) => r.clean).length,
    exact: count("exact"),
    miss: count("miss"),
    kept: count("kept"),
    overedit: count("overedit"),
    other: count("other"),
    unsure: count("unsure"),
    invalid: count("invalid"),
    multiple: rows.filter((r) => r.multiple).length,
    multipleExact: rows.filter((r) => r.multiple && r.outcome === "exact")
      .length,
    invalidOnClean: rows.filter((r) => r.clean && r.outcome === "invalid")
      .length,
    unsureOnClean: rows.filter((r) => r.clean && r.outcome === "unsure").length,
  };
}
