import { protectedPreposition } from "./preposition-roles";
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
function changesYear(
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
  const parts: string[] = [];
  let cursor = 0;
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
      parts.push(text.slice(cursor, group.start), result);
      cursor = group.end;
    }
  }
  // Keep malformed observations visible to the caller's mastery gate without
  // using their untrusted coordinates for slicing or highlighting.
  if (invalid.length)
    groups.push({ start: 0, end: 0, status: "uncertain", indices: invalid });
  parts.push(text.slice(cursor));
  return { corrected: parts.join(""), groups };
}
