import { protectedPreposition } from "./preposition-roles";
import { compatibleGrammarEdit, grammarGraph } from "./grammar-graph";
import { compatibleQuestionEdit } from "./conversation-grammar";

// Expose the stable resolver entry point. Its own module does not import
// free writing, so the local recheck cannot recurse into tutor validation.
import { freeWritingHints } from "./free-writing";
import { preservesWritingFacts } from "./writing-claims";
import {
  changesYear,
  resolveWritingEdits,
  type WritingEdit,
} from "./writing-edit-groups";
export {
  resolveWritingEdits,
  type WritingEdit,
  type EditGroup,
} from "./writing-edit-groups";

// The graph covers only some clauses. Use the same offline review as the
// lesson to veto known errors or a question about the writer's intent.
// Stylistic alternatives are not grammar errors and do not imply a grade.
function pendingReview(text: string, language: "en" | "de") {
  const hint = freeWritingHints(text, language, "en");
  const question = Boolean(
    hint &&
    (("draftHint" in hint && hint.draftHint) ||
      ("spellingChoice" in hint && hint.spellingChoice)),
  );
  return {
    question,
    error: Boolean(
      // Some local diagnostics have no style field. Only a declared style hint is optional.
      hint?.correction &&
      hint.points.some((p) => !("kind" in p) || p.kind !== "style"),
    ),
  };
}

// Check adjacent sentences independently when a whole-paragraph reading is
// insufficient. A quote, decimal or URL must not mask a separate grammar
// error. Never split inside the learner's quoted speech or a decimal number.
function issueInAdjacentSentence(text: string, language: "en" | "de") {
  const plain = text.replace(
    /"[^"]*"|„[^“]*“|“[^”]*”|«[^»]*»|»[^«]*«|‹[^›]*›|‘[^’]*’/gu,
    (q) => (/[.!?].$/u.test(q) ? "“”." : "“”"),
  );
  const sentences = plain.split(/(?<=[.!?…])\s+|\r?\n/u);
  if (sentences.length < 2) return false;
  // Avoid unbounded local work on a stream of punctuation. A very long
  // paragraph cannot be certified or fully rechecked as one answer.
  if (sentences.length > 40) return true;
  return sentences.some((raw) => {
    const sentence = raw.trim();
    // Only an independent sentence may veto a result. A direct quotation
    // remains protected by the same guards as in the draft editor.
    if (!sentence || !/\p{L}/u.test(sentence)) return false;
    const check = pendingReview(sentence, language);
    return check.error || check.question;
  });
}

// A repeated word elsewhere in a paragraph cannot validate a contradictory
// error row. If the rows do not account for the entire revision, require
// each change to be visible within the same sentence and the changed region.
function backedBySummary(
  source: string,
  target: string,
  rows: readonly WritingEdit[],
) {
  if (!rows.length) return true;
  if (source === target) return false;
  const assembled = resolveWritingEdits(source, rows);
  if (assembled.groups.some((g) => g.status !== "agreed")) return false;
  if (assembled.corrected === target) return true;
  // Providers sometimes also fix punctuation, or move an adverbial group.
  // Allow extra edits only when the cited replacements are still traceable.
  const sentences = (s: string) => s.split(/(?<=[.!?])\s+|[\r\n]+/u);
  const old = sentences(source),
    next = sentences(target);
  if (old.length !== next.length) return false;
  return rows.every(({ start, original, replacement }) => {
    if (!original || !replacement) return false;
    const i = sentences(source.slice(0, start)).length - 1;
    const before = old[i]!,
      after = next[i]!;
    if (before === after || !after.includes(replacement)) return false;
    // Earlier occurrences and unrelated words (it within edit) cannot
    // support the row. Boundaries matter when the source was a whole word.
    const lexical = /^[\p{L}\p{N}]+$/u;
    const whole =
      lexical.test(original) &&
      lexical.test(replacement) &&
      !/[\p{L}\p{N}]/u.test(source[start - 1] ?? "") &&
      !/[\p{L}\p{N}]/u.test(source[start + original.length] ?? "");
    const count = (text: string, phrase: string) =>
      whole
        ? (text.match(/[\p{L}\p{N}]+/gu) ?? []).filter(
            (word) => word === phrase,
          ).length
        : text.split(phrase).length - 1;
    return (
      count(after, replacement) >
        count(before.replace(original, ""), replacement) &&
      (replacement.includes(original) ||
        count(after, original) < count(before, original))
    );
  });
}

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
  // Bound both the local recheck and table matching before processing
  // any untrusted array. The route has the same twelve-point limit.
  if (
    !source ||
    source.length > 12000 ||
    (target !== undefined && (!target || target.length > 24000)) ||
    changes.length > 12
  )
    return false;
  if (assertsCorrect || (target !== undefined && target !== source)) {
    const local = pendingReview(source, language);
    // The full-draft reviewer deliberately abstains on quoted passages.
    // Abstention cannot count as confirmation of an unrelated sentence.
    if (
      local.question ||
      (assertsCorrect &&
        (local.error || issueInAdjacentSentence(source, language)))
    )
      return false;
    if (target !== undefined && target !== source) {
      // A correct verdict may include a documented style suggestion, but
      // cannot silently change the submitted sentence without explanation.
      if (assertsCorrect && !changes.length) return false;
      const after = pendingReview(target, language);
      // A partial repair must not hide a second, still-observable issue.
      if (
        after.error ||
        after.question ||
        issueInAdjacentSentence(target, language)
      )
        return false;
    }
  }
  const graph = grammarGraph(source, language);
  // An unchanged sentence is still unsafe to label correct if the graph
  // found a conflict or multiple unresolved readings.
  if (assertsCorrect && graph.some((clause) => clause.status !== "compatible"))
    return false;
  const safe = (candidate: string) => {
    if (candidate === source) return true;
    if (
      // Check facts even when the clause lies outside the supported graph.
      !preservesWritingFacts(source, candidate, language) ||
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
  // Keep the original offsets. Check each local suggestion here and the
  // combined rows below, including providers that omit their summary.
  const rows: WritingEdit[] = [];
  const seen = new Map<string, string>();
  for (const change of changes) {
    const fragment = normalize(change.original);
    const replacement = normalize(change.correction);
    // An insertion without an anchor must explain the exact difference.
    if (!fragment) {
      if (!replacement || !target || target === source || changes.length !== 1)
        return false;
      const at = target.indexOf(replacement);
      if (
        at < 0 ||
        at !== target.lastIndexOf(replacement) ||
        normalize(
          target.slice(0, at) + target.slice(at + replacement.length),
        ) !== source
      )
        return false;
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
    rows.push({
      start,
      end: start + fragment.length,
      original: fragment,
      replacement,
    });
    const candidate =
      source.slice(0, start) +
      replacement +
      source.slice(start + fragment.length);
    if (!safe(normalize(candidate))) return false;
  }
  // In the absence of a full summary, groups must still be compatible
  // with one another. Do not select the first or the most frequent row.
  if (target !== undefined) return backedBySummary(source, target, rows);
  return resolveWritingEdits(source, rows).groups.every(
    (g) => g.status === "agreed",
  );
}
