import { isRecord, type AssessmentEvent, type AttemptEvent } from "./contracts";
import { compatibleQuestionEdit } from "../conversation-grammar";
import { resolveWritingEdits } from "../writing-conflicts";

export interface GrammarIssue {
  message: string;
  offset: number;
  length: number;
  replacements: string[];
  ruleId: string;
  category: string;
}
export interface GrammarFeedback {
  original: string;
  corrected: string;
  provider: "LanguageTool";
  checkedAt: string;
  issues: GrammarIssue[];
}
const boundedText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

// A repeated word can be at a valid offset in a different draft. Check the
// surrounding excerpt too, allowing the provider's end-of-excerpt ellipses.
function matchesContext(
  context: unknown,
  original: string,
  offset: number,
  length: number,
): boolean {
  if (context === undefined) return true;
  if (!isRecord(context) || !boundedText(context.text, 10000)) return false;
  const start = context.offset;
  if (
    typeof start !== "number" ||
    !Number.isSafeInteger(start) ||
    start < 0 ||
    context.length !== length ||
    start + length > context.text.length
  )
    return false;
  const left = context.text.slice(0, start).replace(/^(?:\.\.\.|…)/u, "");
  const right = context.text
    .slice(start + length)
    .replace(/(?:\.\.\.|…)$/u, "");
  return (
    original.slice(offset, offset + length) ===
      context.text.slice(start, start + length) &&
    original.slice(0, offset).endsWith(left) &&
    original.slice(offset + length).startsWith(right)
  );
}

/** Missing/malformed upstream data must never look like a clean grammar check. */
export function parseGrammarProvider(
  raw: unknown,
  original: string,
): GrammarFeedback {
  if (
    !isRecord(raw) ||
    !Array.isArray(raw.matches) ||
    raw.matches.length > 1000 ||
    (raw.warnings !== undefined &&
      (!isRecord(raw.warnings) ||
        (raw.warnings.incompleteResults !== undefined &&
          raw.warnings.incompleteResults !== false)))
  )
    throw new Error("Invalid grammar provider response");
  const issues: GrammarIssue[] = raw.matches.map((item: unknown) => {
    if (
      !isRecord(item) ||
      !boundedText(item.message, 10000) ||
      !Number.isSafeInteger(item.offset) ||
      !Number.isSafeInteger(item.length) ||
      (item.offset as number) < 0 ||
      (item.length as number) < 0 ||
      (item.offset as number) + (item.length as number) > original.length ||
      !matchesContext(
        item.context,
        original,
        item.offset as number,
        item.length as number,
      ) ||
      !Array.isArray(item.replacements) ||
      item.replacements.length > 1000
    )
      throw new Error("Invalid grammar issue");
    // Validate all candidates before deciding uniqueness. Truncating first
    // can hide a competing reading and turn a guess into a memorized error.
    const replacements = Array.from(
      new Set(
        item.replacements.map((replacement: unknown) => {
          if (!isRecord(replacement) || !boundedText(replacement.value, 10000))
            throw new Error("Invalid grammar replacement");
          return replacement.value;
        }),
      ),
    );
    const rule = isRecord(item.rule) ? item.rule : {};
    const category = isRecord(rule.category) ? rule.category : {};
    return {
      message: item.message,
      offset: item.offset as number,
      length: item.length as number,
      replacements,
      ruleId: boundedText(rule.id, 500) ? rule.id : "unknown",
      category: boundedText(category.name, 500) ? category.name : "Language",
    };
  });
  const { groups, corrected } = resolveWritingEdits(
    original,
    issues.map(({ offset, length, replacements }) => ({
      start: offset,
      end: offset + length,
      replacement: replacements.length === 1 ? replacements[0]! : null,
    })),
  );
  // Studio stores each issue as a mistake. Keep one representative for each
  // agreed outcome and withhold disputed messages as well as their edits.
  const agreed = groups
    .filter((group) => group.status === "agreed")
    .map((group) => issues[group.indices[0]!]!);
  // A conflict must not render as "no suggestions". Even independent edits
  // can combine to produce an invalid question, so check the merged sentence.
  if (
    issues.length &&
    (!agreed.length || !compatibleQuestionEdit(original, corrected))
  )
    throw new Error("Unresolved grammar suggestions");
  return {
    original,
    corrected,
    provider: "LanguageTool",
    checkedAt: new Date().toISOString(),
    issues: agreed,
  };
}

export function parseGrammarFeedback(
  raw: unknown,
  original: string,
): GrammarFeedback {
  if (
    !isRecord(raw) ||
    raw.original !== original ||
    raw.provider !== "LanguageTool" ||
    !boundedText(raw.corrected, 100000) ||
    typeof raw.checkedAt !== "string" ||
    !Number.isFinite(Date.parse(raw.checkedAt)) ||
    !Array.isArray(raw.issues) ||
    raw.issues.length > 1000
  )
    throw new Error("Grammar feedback does not match the saved response");
  const checked = parseGrammarProvider(
    {
      warnings: raw.warnings,
      matches: raw.issues.map((item: unknown) => {
        if (!isRecord(item) || !Array.isArray(item.replacements))
          throw new Error("Invalid grammar feedback");
        return {
          ...item,
          replacements: item.replacements.map((value) => ({ value })),
          rule: { id: item.ruleId, category: { name: item.category } },
        };
      }),
    },
    original,
  );
  if (checked.corrected !== raw.corrected)
    throw new Error("Inconsistent grammar correction");
  return { ...checked, checkedAt: raw.checkedAt };
}

/** Text-only suggestions also help with transcripts, but never assess the recording. */
export function grammarFeedbackAssessment(
  attempt: AttemptEvent,
  result: GrammarFeedback,
  at: string,
  id: string,
  supersedes: string | null,
): AssessmentEvent {
  if (result.original !== attempt.response.text)
    throw new Error("Only the original response can receive text feedback");
  const en = attempt.language === "en";
  const spoken = attempt.task.modality === "speaking";
  const heading = spoken
    ? en
      ? "Suggestions for the typed transcript only. The recording was not sent or assessed; spoken grammar, pronunciation and fluency still need an audio review."
      : "Vorschläge nur zum getippten Transkript. Die Aufnahme wurde weder gesendet noch bewertet; gesprochene Grammatik, Aussprache und Flüssigkeit benötigen eine Audioprüfung."
    : en
      ? "Online proofreading suggestions; target use and meaning still need review."
      : "Online-Korrekturvorschläge; Zielstruktur und Bedeutung müssen noch geprüft werden.";
  return {
    version: 2,
    type: "assessment",
    id,
    language: attempt.language,
    at,
    attemptId: attempt.id,
    responseSha256: attempt.response.sha256,
    taskVersion: attempt.task.version,
    rubricVersion: attempt.task.rubricVersion,
    verdict: "not_assessed",
    dimensions: {
      grammar: "unknown",
      target: "unknown",
      relevance: "unknown",
      opportunities: null,
    },
    evaluator: {
      id: spoken ? "languagetool-transcript" : "languagetool-proofreading",
      version: "1",
      kind: "rule",
      scopeApproved: false,
      reviewId: null,
    },
    uncertainty: true,
    confidence: null,
    feedback:
      heading +
      " " +
      (result.issues.length
        ? result.issues.map((issue) => issue.message).join("\n")
        : en
          ? "The checker found no suggestions. This is not a verified pass."
          : "Das Prüfprogramm hat keine Vorschläge gefunden. Das ist kein bestätigtes Bestehen."),
    correction: result.corrected === result.original ? null : result.corrected,
    spans: result.issues.map((issue) => ({
      start: issue.offset,
      end: issue.offset + issue.length,
      explanation: issue.message,
    })),
    supersedes,
  };
}
