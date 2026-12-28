// Keep the low-level offset resolver independent of the tutor. Local writing
// rules use these spans while the tutor can separately recheck a full draft.
import { protectedPreposition } from "./preposition-roles";
import { compatibleGrammarEdit } from "./grammar-graph";
import { preservesWritingFacts } from "./writing-claims";

// Offsets are UTF-16 indices in the unchanged draft, including whitespace.
// Null records a diagnostic without a unique replacement. An empty string deletes.
export interface WritingEdit {
  readonly start: number;
  readonly end: number;
  readonly replacement: string | null;
  readonly original?: string;
}

export interface EditGroup {
  status: "agreed" | "conflict" | "uncertain";
  start: number;
  end: number;
  indices: number[];
}

function boundary(text: string, pos: number) {
  return (
    Number.isSafeInteger(pos) &&
    pos >= 0 &&
    pos <= text.length &&
    !(
      text.charCodeAt(pos) >= 0xdc00 &&
      text.charCodeAt(pos) <= 0xdfff &&
      text.charCodeAt(pos - 1) >= 0xd800 &&
      text.charCodeAt(pos - 1) <= 0xdbff
    )
  );
}

// A provider may cite only the last digit of a year. Include its neighbors
// so a grammatical repair cannot replace or remove the learner's dates.
export function changesYear(
  text: string,
  start: number,
  end: number,
  replacement: string,
) {
  const left = text.slice(Math.max(0, start - 5), start);
  const right = text.slice(end, end + 5);
  const years = (fragment: string) =>
    (left + fragment + right)
      .match(/(?<!\d)(?:18|19|20|21)\d{2}(?!\d)/gu)
      ?.join(",");
  return years(text.slice(start, end)) !== years(replacement);
}

// Compare the actual outcome over a common interval rather than rule IDs,
// lengths or a majority vote. A clause and a single word can express one edit.
function outcome(text: string, edit: WritingEdit, group: EditGroup) {
  const { start, end, original, replacement } = edit;
  const source = text.slice(start, end);
  if (
    typeof replacement !== "string" ||
    replacement === source ||
    changesYear(text, start, end, replacement) ||
    protectedPreposition(text, start, end, replacement) ||
    (original !== undefined && source !== original)
  )
    return null;
  return (
    text.slice(group.start, start) + replacement + text.slice(end, group.end)
  );
}

export function resolveWritingEdits(
  text: string,
  edits: readonly WritingEdit[],
) {
  // Raw editor operations can describe an incomplete word. Any quoted
  // observation makes the whole batch accountable as language feedback.
  const rawOffsets = edits.every((edit) => edit.original === undefined);
  const groups: EditGroup[] = [];
  const spans: { start: number; end: number; i: number }[] = [];
  const invalid: number[] = [];
  edits.forEach(({ start, end }, i) => {
    if (start > end || !boundary(text, start) || !boundary(text, end))
      invalid.push(i);
    else spans.push({ start, end, i });
  });
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  // Connected overlaps must be handled together, even if a longer observation
  // joins two shorter ones. Adjacent words use independent half-open intervals.
  for (const { start, end, i } of spans) {
    const group = groups.at(-1);
    if (group && (start < group.end || start === group.start)) {
      group.end = Math.max(group.end, end);
      group.indices.push(i);
    } else groups.push({ status: "agreed", start, end, indices: [i] });
  }
  const accepted: { group: EditGroup; result: string }[] = [];
  for (const group of groups) {
    group.indices.sort((a, b) => a - b);
    let result: string | undefined;
    for (const i of group.indices) {
      const proposed = outcome(text, edits[i]!, group);
      if (proposed === null) {
        group.status = "uncertain";
        break;
      }
      if (result !== undefined && result !== proposed)
        group.status = "conflict";
      result = proposed;
    }
    if (group.status === "agreed" && result !== undefined) {
      accepted.push({ group, result });
    }
  }
  // Keep malformed observations visible to the caller's mastery gate without
  // using their untrusted coordinates for slicing or highlighting.
  if (invalid.length)
    groups.push({ start: 0, end: 0, status: "uncertain", indices: invalid });
  if (!accepted.length) return { corrected: text, groups };
  // A subject and its verb may be edited at different offsets. Validate
  // their combined meaning before publishing *any* of that sentence's rows.
  // Separate sentences keep their own source offsets even after insertions.
  const parts: string[] = [];
  let start = 0,
    index = 0;
  const flush = (end: number) => {
    const first = index;
    let cursor = start;
    const candidate: string[] = [];
    while (index < accepted.length) {
      const { group, result } = accepted[index]!;
      if (group.start >= end && end < text.length) break;
      candidate.push(text.slice(cursor, group.start), result);
      cursor = group.end;
      index++;
    }
    candidate.push(text.slice(cursor, end));
    const source = text.slice(start, end);
    const proposed = candidate.join("");
    // Compare the combined claim. Two individually small replacements can
    // reverse the roles or remove the scope of a negation.
    if (
      first === index ||
      // The short-fragment policy must match the final combined check.
      (preservesWritingFacts(source, proposed, undefined, rawOffsets) &&
        compatibleGrammarEdit(source, proposed))
    ) {
      parts.push(proposed);
    } else {
      parts.push(source);
      for (let i = first; i < index; i++)
        accepted[i]!.group.status = "uncertain";
    }
    start = end;
  };
  let boundaryIndex = 0;
  for (const match of text.matchAll(/[.?!](?=\s)|[\n\r]/gu)) {
    const end = match.index! + 1;
    // The groups are sorted and disjoint. Only the most recent one can
    // cross this boundary, so each edit is visited once in this scan.
    while (
      boundaryIndex < accepted.length &&
      accepted[boundaryIndex]!.group.start < end
    )
      boundaryIndex++;
    if (!boundaryIndex || accepted[boundaryIndex - 1]!.group.end <= end)
      flush(end);
  }
  flush(text.length);
  const corrected = parts.join("");
  // A punctuation edit can join sentences. Do not retain apparently safe
  // fragments if the resulting sentence has a different interpretation.
  if (
    parts.length > 1 &&
    // Recheck the same input mode across sentence boundaries.
    (!preservesWritingFacts(text, corrected, undefined, rawOffsets) ||
      !compatibleGrammarEdit(text, corrected))
  ) {
    for (const { group } of accepted) group.status = "uncertain";
    return { corrected: text, groups };
  }
  return { corrected, groups };
}
