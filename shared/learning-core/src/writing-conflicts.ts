import { protectedPreposition } from "./preposition-roles";
import { compatibleGrammarEdit, grammarGraph } from "./grammar-graph";
import { compatibleQuestionEdit } from "./conversation-grammar";

// Model summaries carry no offsets. Recover the smallest changed interval
// in the original so the provider and the tutor share the same protections.
function changesProtectedPhrase(source: string, target: string) {
  let start = 0,
    end = source.length,
    limit = target.length;
  while (start < end && start < limit && source[start] === target[start])
    start++;
  while (
    end > start &&
    limit > start &&
    source[end - 1] === target[limit - 1]
  ) {
    end--;
    limit--;
  }
  const replacement = target.slice(start, limit);
  return (
    changesYear(source, start, end, replacement) ||
    protectedPreposition(source, start, end, replacement)
  );
}

// An AI summary and its error rows are separate suggestions in the UI.
// Check each quoted replacement in the learner's own sentence: checking
// only "I" against "we" would discard all evidence about the speaker.
export function compatibleTutorEdits(
  original: string,
  corrected: string | undefined,
  changes: readonly { original: string; correction: string }[],
  language: "en" | "de",
  assertsCorrect = false,
): boolean {
  const normalize = (s: string) =>
    s
      .normalize("NFC")
      .trim()
      .replace(/[^\S\r\n]+/gu, " ");
  const source = normalize(original);
  const target = corrected === undefined ? undefined : normalize(corrected);
  const graph = grammarGraph(source, language);
  // An unchanged sentence is still unsafe to label correct if the graph
  // found a conflict or multiple unresolved readings.
  if (assertsCorrect && graph.some((clause) => clause.status !== "compatible"))
    return false;
  const safe = (candidate: string) => {
    if (candidate === source) return true;
    if (
      changesProtectedPhrase(source, candidate) ||
      !compatibleGrammarEdit(source, candidate, language)
    )
      return false;
    if (compatibleQuestionEdit(source, candidate)) return true;
    // The full graph can support a repair beyond the older question rules.
    // Never let one supported clause approve edits in a neighboring sentence.
    const body = candidate.replace(/[.!?]$/u, "");
    const clause = graph[0];
    return (
      graph.length === 1 &&
      clause?.status === "conflict" &&
      clause.revision === body &&
      !/[.!?;\r\n]/u.test(source.replace(/[.!?]$/u, ""))
    );
  };
  if (target !== undefined && !safe(target)) return false;
  const seen = new Map<string, string>();
  for (const change of changes) {
    const fragment = normalize(change.original);
    const replacement = normalize(change.correction);
    // An insertion lacks an anchor. It must be visible in the checked text.
    if (!fragment) {
      if (!replacement || !target?.includes(replacement)) return false;
      continue;
    }
    if (seen.has(fragment) && seen.get(fragment) !== replacement) return false;
    seen.set(fragment, replacement);
    const start = source.indexOf(fragment);
    if (start < 0) return false;
    if (fragment === replacement) continue;
    // A repeated quote has no reliable position in the provider's table.
    // Require a longer, unique excerpt instead of picking an occurrence.
    if (source.lastIndexOf(fragment) !== start) return false;
    const candidate =
      source.slice(0, start) +
      replacement +
      source.slice(start + fragment.length);
    if (!safe(normalize(candidate))) return false;
  }
  return true;
}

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
    if (first === index || compatibleGrammarEdit(source, proposed)) {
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
  if (parts.length > 1 && !compatibleGrammarEdit(text, corrected)) {
    for (const { group } of accepted) group.status = "uncertain";
    return { corrected: text, groups };
  }
  return { corrected, groups };
}
