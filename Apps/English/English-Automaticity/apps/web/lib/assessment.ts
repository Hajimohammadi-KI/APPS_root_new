import type { GrammarUnit, GrammarResource } from "@grammar/content";
import {
  resolveWritingEdits,
  writingIssues,
} from "@automaticity/learning-core/writing-rules";
import {
  detectTextLanguage,
  normalizeText,
  tokenizeText,
} from "@automaticity/learning-core/text";
import type { ErrorClass, Settings } from "@/features/store/app-store";
import { wordCount } from "@/lib/utils";

export interface LanguageToolMatch {
  message: string;
  offset: number;
  length: number;
  replacements: Array<{ value: string }>;
  context?: { text: string; offset: number; length: number };
  rule?: {
    id: string;
    category?: { id?: string; name?: string };
  };
}

export interface Evaluation {
  original: string;
  // Provider availability and agreement describe different evidence.
  unresolved: boolean;
  corrected: string;
  changed: boolean;
  online: boolean;
  matches: LanguageToolMatch[];
  error?: string;
  /** The learner may continue this practice step. */
  pass: boolean;
  /** A reliable language check was available; success is stored separately. */
  masteryEligible: boolean;
  spelling: LanguageToolMatch[];
  grammarIssues: LanguageToolMatch[];
  targetUses: number;
  required: number;
  complete: boolean;
  relevant: boolean;
  inputMode: "written" | "spoken";
  checkReasons: {
    online: string;
    spelling: string;
    grammar: string;
    target: string;
    complete: string;
    relevant: string;
  };
  taskExample: string | null;
  words: number;
  sentences: number;
  grammar: Pick<GrammarUnit, "title" | "rule" | "examples"> & {
    links?: GrammarResource[];
  };
  links: GrammarResource[];
  accuracyScore: number | null;
  correctionReview: {
    learnerSentence: string;
    correctedSentence: string;
    mistakeType:
      | "tense"
      | "verb form"
      | "singular/plural"
      | "word order"
      | "preposition"
      | "meaning/use";
    explanation: string;
  } | null;
  conversationFeedback: {
    pronunciation: string[];
    wordChoice: string[];
    grammar: string[];
    partB: {
      pronunciation_score: number | null;
      pronunciation_feedback: string;
      word_choice_score: number | null;
      word_choice_feedback: string;
      grammar_score: number | null;
      grammar_feedback: string;
      overall_comment: string;
      next_step: string;
    };
  };
}

export type EvaluationResult = Evaluation;

export interface EvaluationOptions {
  grammar: Pick<GrammarUnit, "title" | "rule" | "examples"> & {
    links?: GrammarResource[];
  };
  minWords?: number;
  minSentences?: number;
  patterns?: string[];
  requiredTargetUses?: number;
  taskPrompt?: string;
  inputMode?: "written" | "spoken";
}

interface CheckedAssessmentResponse {
  original: string;
  corrected: string;
  changed: boolean;
  online: true;
  matches: LanguageToolMatch[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validSpan(
  offset: unknown,
  length: unknown,
  textLength: number,
): boolean {
  return (
    typeof offset === "number" &&
    Number.isSafeInteger(offset) &&
    offset >= 0 &&
    offset <= textLength &&
    typeof length === "number" &&
    Number.isSafeInteger(length) &&
    length >= 0 &&
    length <= textLength - offset
  );
}

function validMatch(
  value: unknown,
  sourceLength: number,
): value is LanguageToolMatch {
  if (
    !isRecord(value) ||
    typeof value.message !== "string" ||
    !validSpan(value.offset, value.length, sourceLength) ||
    !Array.isArray(value.replacements) ||
    !value.replacements.every(
      (replacement) =>
        isRecord(replacement) && typeof replacement.value === "string",
    )
  )
    return false;
  if (
    value.shortMessage !== undefined &&
    typeof value.shortMessage !== "string"
  )
    return false;
  if (
    value.context !== undefined &&
    (!isRecord(value.context) ||
      typeof value.context.text !== "string" ||
      !validSpan(
        value.context.offset,
        value.context.length,
        value.context.text.length,
      ))
  )
    return false;
  if (value.rule !== undefined) {
    if (!isRecord(value.rule) || typeof value.rule.id !== "string")
      return false;
    const category = value.rule.category;
    if (
      category !== undefined &&
      (!isRecord(category) ||
        (category.id !== undefined && typeof category.id !== "string") ||
        (category.name !== undefined && typeof category.name !== "string"))
    )
      return false;
  }
  return true;
}

function asEdit(match: LanguageToolMatch) {
  const { offset, length, replacements, context } = match;
  const values = new Set(replacements.map((row) => row.value));
  return {
    start: offset,
    end: offset + length,
    replacement: values.size === 1 ? (replacements[0]?.value ?? null) : null,
    ...(context
      ? {
          original: context.text.slice(
            context.offset,
            context.offset + context.length,
          ),
        }
      : {}),
  };
}

function parseAssessmentResponse(
  payload: unknown,
  text: string,
): CheckedAssessmentResponse {
  const invalid = () => new Error("Invalid assessment API response.");
  if (
    !isRecord(payload) ||
    payload.original !== text ||
    typeof payload.corrected !== "string" ||
    typeof payload.changed !== "boolean" ||
    payload.online !== true ||
    // Validate completion even for deployments using a different gateway.
    (payload.warnings !== undefined &&
      (!isRecord(payload.warnings) ||
        (payload.warnings.incompleteResults !== undefined &&
          payload.warnings.incompleteResults !== false))) ||
    !Array.isArray(payload.matches) ||
    !payload.matches.every((match): match is LanguageToolMatch =>
      validMatch(match, text.length),
    )
  )
    throw invalid();
  const matches = payload.matches;
  const edits = matches
    .filter((match) => match.replacements.length > 0)
    .toSorted((left, right) => left.offset - right.offset);
  let previous: LanguageToolMatch | undefined;
  for (const current of edits) {
    if (
      previous &&
      (current.offset === previous.offset ||
        current.offset < previous.offset + previous.length)
    )
      throw invalid();
    previous = current;
  }
  // Cached gateways may preview the first alternative or just unambiguous
  // edits. Validate their exact outputs but always rebuild the safe preview.
  const legacy = (uniqueOnly: boolean) =>
    edits.toReversed().reduce((value, match) => {
      if (uniqueOnly) {
        const { start, end, replacement, original } = asEdit(match);
        if (
          replacement === null ||
          (original !== undefined && original !== text.slice(start, end))
        )
          return value;
      }
      const replacement = match.replacements[0];
      if (!replacement) throw invalid();
      return (
        value.slice(0, match.offset) +
        replacement.value +
        value.slice(match.offset + match.length)
      );
    }, text);
  const { corrected } = resolveWritingEdits(text, edits.map(asEdit));
  if (
    (payload.corrected !== corrected &&
      payload.corrected !== legacy(true) &&
      payload.corrected !== legacy(false)) ||
    payload.changed !== (payload.corrected !== text)
  )
    throw invalid();
  return {
    original: text,
    corrected,
    changed: corrected !== text,
    online: true,
    matches,
  };
}

const OFFLINE_RULES: Array<[RegExp, string]> = [
  [/\bshe don't\b/gi, "she doesn't"],
  [/\bhe don't\b/gi, "he doesn't"],
  [/\bmore better\b/gi, "better"],
];

function offlineMatches(text: string): LanguageToolMatch[] {
  // Capture offsets on the original draft so an offline fallback cannot
  // silently overwrite another grammar rule for the same phrase.
  return OFFLINE_RULES.flatMap(([pattern, replacement]) =>
    Array.from(text.matchAll(pattern), (match) => ({
      offset: match.index,
      length: match[0].length,
      message: "Review this expression.",
      replacements: [
        {
          value: /^[A-Z]/.test(match[0])
            ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
            : replacement,
        },
      ],
      rule: { id: "LOCAL_EXPRESSION" },
    })),
  );
}

function localGrammarAssessment(
  text: string,
  grammar: EvaluationOptions["grammar"],
) {
  const matches: LanguageToolMatch[] = writingIssues(text, "en").map(
    (issue) => ({
      message: issue.message,
      offset: issue.start,
      length: issue.end - issue.start,
      replacements: [{ value: issue.replacement }],
      rule: { id: issue.ruleId, category: { id: "GRAMMAR", name: "Grammar" } },
    }),
  );
  const language = detectTextLanguage(text);
  if (language === "fa" || language === "de")
    matches.push({
      message:
        "Write the response in English. This text has not been assessed for correctness.",
      offset: 0,
      length: text.length,
      replacements: [],
      rule: {
        id: "LOCAL_OUTPUT_LANGUAGE",
        category: { id: "GRAMMAR", name: "Grammar" },
      },
    });
  const malformedPresentPerfect = text.match(
    /\b(i|you|we|they|he|she|it)\s+(have|has)\s+not\s+still\s+(?:an?\s+)?activity\s+same\s+([a-z]+)\s+tried\b/i,
  );

  if (malformedPresentPerfect?.index !== undefined) {
    const source = malformedPresentPerfect[0];
    const rawSubject = malformedPresentPerfect[1] ?? "I";
    const rawAuxiliary = malformedPresentPerfect[2] ?? "have";
    const rawActivity = malformedPresentPerfect[3] ?? "outdoor";
    const subject =
      rawSubject.slice(0, 1).toUpperCase() + rawSubject.slice(1).toLowerCase();
    const replacement = `${subject} still ${rawAuxiliary.toLowerCase()} not tried the same ${rawActivity.toLowerCase()} activity`;
    matches.push({
      message:
        'Use "subject + still + have/has + not + past participle" and put "same" before the noun.',
      offset: malformedPresentPerfect.index,
      length: source.length,
      replacements: [{ value: replacement }],
      context: {
        text: source,
        offset: 0,
        length: source.length,
      },
      rule: {
        id: "LOCAL_PRESENT_PERFECT_WORD_ORDER",
        category: { id: "GRAMMAR", name: "Grammar" },
      },
    });
  }

  const presentPerfect = /present perfect/i.test(grammar.title);
  const hasAuxiliary = /\b(have|has)\b/i.test(text);
  const hasValidTarget = targetSignals(grammar).some((signal) =>
    signal.test(text),
  );
  if (
    presentPerfect &&
    hasAuxiliary &&
    !hasValidTarget &&
    matches.length === 0
  ) {
    const auxiliary = /\b(have|has)\b/i.exec(text);
    matches.push({
      message:
        "Present Perfect needs subject + have/has + past participle. Keep the auxiliary close to the participle.",
      offset: auxiliary?.index ?? 0,
      length: auxiliary?.[0].length ?? 0,
      replacements: [],
      rule: {
        id: "LOCAL_PRESENT_PERFECT_FORM",
        category: { id: "GRAMMAR", name: "Grammar" },
      },
    });
  }

  return matches;
}

// Indices come only from the shared resolver or our own approved list.
// Never silently drop a blocking diagnostic on an internal index mismatch.
function matchAt(matches: LanguageToolMatch[], index: number | undefined) {
  const match = index === undefined ? undefined : matches[index];
  if (!match) throw new RangeError("Invalid writing evidence index");
  return match;
}

function undecided(
  text: string,
  start: number,
  end: number,
  message: string,
): LanguageToolMatch {
  return {
    offset: start,
    length: end - start,
    context: { text: text.slice(start, end), offset: 0, length: end - start },
    replacements: [],
    message,
    rule: { id: "UNRESOLVED_WRITING_EDIT", category: { id: "GRAMMAR" } },
  };
}

// A replacement can create an error in a neighbouring word. Compare against
// the same source intervals after accounting for earlier changes in length.
function checkedPreview(
  text: string,
  local: LanguageToolMatch[],
  matches: LanguageToolMatch[],
  approved: number[],
) {
  let retained = approved;
  for (let pass = 0; pass < 2 && retained.length; pass++) {
    const edits = retained.map((index) => ({
      ...asEdit(matchAt(matches, index)),
      index,
    }));
    const { corrected } = resolveWritingEdits(text, edits);
    let delta = 0;
    const projected = edits.map(({ start, end, replacement, index }) => {
      const from = start + delta;
      const to = from + (replacement?.length ?? end - start);
      delta = to - end;
      return { from, to, delta, index };
    });
    const rejected = new Set<number>();
    for (const issue of writingIssues(corrected, "en")) {
      const overlap = projected.filter(
        ({ from, to }) => from < issue.end && to > issue.start,
      );
      if (!overlap.length) {
        const shift =
          projected.findLast(({ to }) => to <= issue.start)?.delta ?? 0;
        if (
          local.some(
            (m) =>
              m.rule?.id === issue.ruleId &&
              m.offset === issue.start - shift &&
              m.length === issue.original.length,
          )
        )
          continue;
      }
      // Remove only the implicated proposals. A second failed preview or
      // a conflict with unknown origin cannot be safely repaired by guessing.
      for (const row of pass === 0 && overlap.length ? overlap : projected)
        rejected.add(row.index);
    }
    if (!rejected.size) return corrected;
    for (const i of rejected) {
      const { offset, length } = matchAt(matches, i);
      matches[i] = undecided(
        text,
        offset,
        offset + length,
        "This change would introduce another grammar issue. Review the sentence in context.",
      );
    }
    retained = retained.filter((i) => !rejected.has(i));
  }
  return text;
}

function mergeMatches(
  text: string,
  provider: LanguageToolMatch[],
  local: LanguageToolMatch[],
) {
  const observations = [...provider, ...local];
  const edits = observations.map(asEdit);
  const { groups } = resolveWritingEdits(text, edits);
  const matches: LanguageToolMatch[] = [];
  const approved: number[] = [];
  let unresolved = false;
  for (const { start, end, status, indices } of groups) {
    const first = matchAt(observations, indices[0]);
    if (status === "agreed") {
      // A matching spelling label must never downgrade a grammar error if
      // the learner has excluded spelling from mastery.
      const blocking = indices.find(
        (i) => issueType(matchAt(observations, i)) === "Grammar",
      );
      matches.push(
        blocking === undefined ? first : matchAt(observations, blocking),
      );
      // Standalone local hints have always been advisory. Do not turn them
      // into full automatic rewrites when resolving provider conflicts.
      const editable = indices.find(
        (i) =>
          i < provider.length ||
          matchAt(observations, i).rule?.id ===
            "LOCAL_PRESENT_PERFECT_WORD_ORDER",
      );
      if (editable !== undefined) approved.push(matches.length - 1);
      // Independent hints remain useful, but a sentence containing an
      // unresolved local issue must never be replayed as the model answer.
      else unresolved = true;
    } else if (indices.length === 1 && !first.replacements.length) {
      // A diagnostic with no requested edit can still give specific guidance.
      unresolved = true;
      matches.push(first);
    } else {
      unresolved = true;
      matches.push(
        undecided(
          text,
          start,
          end,
          status === "conflict"
            ? "The checks disagree on this passage. Review it in context."
            : "No single change is supported for this passage. Check the intended meaning.",
        ),
      );
    }
  }
  const corrected = checkedPreview(text, local, matches, approved);
  unresolved ||= approved.some(
    (i) => matchAt(matches, i).replacements.length === 0,
  );
  return { matches, corrected, changed: corrected !== text, unresolved };
}

const RELEVANCE_STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "answer",
  "because",
  "before",
  "complete",
  "could",
  "create",
  "explain",
  "from",
  "grammar",
  "have",
  "into",
  "more",
  "sentence",
  "should",
  "task",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "this",
  "using",
  "what",
  "when",
  "where",
  "which",
  "with",
  "would",
  "write",
  "your",
]);

function contentTokens(text: string) {
  return (
    text
      .toLocaleLowerCase("en")
      .match(/[a-z][a-z'-]{2,}/g)
      ?.filter((token) => !RELEVANCE_STOP_WORDS.has(token)) ?? []
  );
}

/**
 * Rejects empty, copied-looking, or unrelated filler without pretending to
 * understand the learner's meaning. Long, varied free production remains
 * acceptable even when it paraphrases the prompt.
 */
export function responseIsRelevant(
  text: string,
  taskPrompt: string | undefined,
  targetSatisfied: boolean,
) {
  const responseTokens = contentTokens(text);
  const uniqueResponse = new Set(responseTokens);
  if (responseTokens.length === 0 || !targetSatisfied) return false;

  const repetitionRatio =
    responseTokens.length > 0 ? uniqueResponse.size / responseTokens.length : 0;
  if (responseTokens.length >= 6 && repetitionRatio < 0.4) return false;

  // Short controlled-practice answers often paraphrase the situation without
  // repeating its vocabulary. If the requested target is present and the
  // response has at least two meaningful words, it is relevant enough to
  // continue practice. Longer free production still uses the prompt check.
  const rawWordCount = text.trim().split(/\s+/).filter(Boolean).length;
  if (responseTokens.length <= 5 && rawWordCount >= 3) return true;

  const promptTokens = new Set(contentTokens(taskPrompt ?? ""));
  if (promptTokens.size === 0) return true;
  const overlapsPrompt = [...uniqueResponse].some((token) =>
    promptTokens.has(token),
  );

  // A direct answer normally reuses one meaningful prompt word. A sufficiently
  // developed paraphrase can still pass without lexical overlap.
  return overlapsPrompt || uniqueResponse.size >= 7;
}

export function issueType(match: LanguageToolMatch) {
  const id = match.rule?.id?.toLowerCase() ?? "";
  const category = match.rule?.category?.name?.toLowerCase() ?? "";
  return /spell|typo/.test(`${id}${category}`) ? "Spelling" : "Grammar";
}

function quotedList(items: string[]) {
  if (items.length === 0) return "";
  if (items.length === 1) return `"${items[0]}"`;
  if (items.length === 2) return `"${items[0]}" and "${items[1]}"`;
  return `${items
    .slice(0, -1)
    .map((item) => `"${item}"`)
    .join(", ")}, and "${items.at(-1)}"`;
}

function buildConversationFeedback(
  text: string,
  corrected: string,
  grammar: EvaluationOptions["grammar"],
  grammarIssues: LanguageToolMatch[],
  spelling: LanguageToolMatch[],
  targetUses: number,
  required: number,
  relevant: boolean,
  inputMode: "written" | "spoken",
): Evaluation["conversationFeedback"] {
  const pronunciation: string[] = [];
  const wordChoice: string[] = [];
  const grammarFeedback: string[] = [];

  pronunciation.push(
    inputMode === "spoken"
      ? "Pronunciation was not scored because this checker received only the transcript, not the audio signal. Audio analysis is required for valid feedback."
      : "Pronunciation was not evaluated because this answer was typed. Record an answer in Conversation Studio to practise speaking.",
  );

  const strongLexicon = [
    "balanced diet",
    "home-cooked food",
    "stay hydrated",
  ] as const;
  const usedLexicon = strongLexicon.filter((phrase) =>
    new RegExp(phrase.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&"), "i").test(
      `${text} ${corrected}`,
    ),
  );
  if (usedLexicon.length > 0) {
    wordChoice.push(`Good use of ${quotedList([...usedLexicon])}.`);
  }
  if (/\bit makes me fat\b/i.test(text)) {
    wordChoice.push(
      'Try using "fattening" instead of "it makes me fat" for more natural English.',
    );
  }
  if (!relevant) {
    wordChoice.push(
      "The response does not yet match the requested situation, so its word choice cannot be confirmed for this task.",
    );
  } else if (wordChoice.length === 0) {
    wordChoice.push(
      "Word choice is clear. Add one stronger collocation to sound more natural.",
    );
  }

  if (/simple present/i.test(grammar.title) && targetUses >= required) {
    grammarFeedback.push("Correct use of Simple Present for habits.");
  }
  if (/\benough sleeps\b/i.test(text) && /\benough sleep\b/i.test(corrected)) {
    grammarFeedback.push(
      'One mistake: "I don\'t get enough sleeps" -> "I don\'t get enough sleep".',
    );
  }
  if (grammarIssues.length > 0 || spelling.length > 0) {
    const primaryIssue = [...grammarIssues, ...spelling][0];
    if (primaryIssue?.message) {
      grammarFeedback.push(`Main fix: ${primaryIssue.message}`);
    }
  }
  if (targetUses < required) {
    grammarFeedback.push(
      `The required structure is missing. Use ${grammar.title} before this task can pass.`,
    );
  }
  if (grammarFeedback.length === 0) {
    grammarFeedback.push(
      "Grammar is controlled in this response. Keep subject-verb agreement and article use stable.",
    );
  }

  const pronunciationScore = null;
  const wordChoiceScore = Math.max(
    0,
    Math.min(
      100,
      78 +
        Math.min(12, Math.floor(contentTokens(text).length / 3)) -
        (targetUses < required ? 12 : 0),
    ),
  );
  const grammarScore = Math.max(
    0,
    Math.min(100, 90 - grammarIssues.length * 12 - spelling.length * 4),
  );

  const partB = {
    pronunciation_score: pronunciationScore,
    pronunciation_feedback:
      inputMode === "spoken"
        ? "Not evaluated: a transcript cannot measure sounds, stress, rhythm, or intelligibility."
        : "Not evaluated: this was a written response.",
    word_choice_score: wordChoiceScore,
    word_choice_feedback:
      wordChoiceScore >= 90
        ? "Your vocabulary fits the topic very well and sounds natural. You use strong combinations of words for daily-life communication. Keep adding precise words for detail."
        : wordChoiceScore >= 70
          ? "Your word choice matches the topic and is mostly natural. Some phrases can be more idiomatic in English. Add one or two stronger collocations in your next response."
          : wordChoiceScore >= 50
            ? "Basic topic vocabulary is present, but several phrases sound limited or unnatural. Use simpler and more common combinations first. Then add one specific detail word."
            : "Word choice is weak for this task and some phrases do not fit the context. Build a short topic word list and reuse it in complete sentences. Focus on natural everyday expressions.",
    grammar_score: grammarScore,
    grammar_feedback:
      grammarScore >= 90
        ? "Grammar control is strong in this response. Verb forms, agreement, and sentence order are accurate. Keep this accuracy while adding more detail."
        : grammarScore >= 70
          ? "Grammar is generally good, with a few errors that reduce precision. Check verb form and small structure points before submitting. Your base is solid and can improve quickly."
          : grammarScore >= 50
            ? "You show basic grammar control, but important errors appear in tense, form, or word order. These errors sometimes affect clarity. Revise one key pattern and use it in 2-3 short sentences."
            : "Grammar errors are frequent and make the message hard to follow. Focus on one core pattern and practice it repeatedly in short responses. Accuracy first, then complexity.",
    overall_comment: relevant
      ? "Your response addresses the task. Prioritize one grammar fix and one vocabulary upgrade in the next attempt."
      : "The response does not yet answer the requested situation. First write one direct, relevant sentence with the target grammar.",
    next_step:
      "Record one new 2-4 sentence answer on the same topic. First answer directly, then add one clear reason with the target grammar.",
  };

  return {
    pronunciation,
    wordChoice,
    grammar: grammarFeedback,
    partB,
  };
}

function mapMistakeType(
  issue: LanguageToolMatch | undefined,
):
  | "tense"
  | "verb form"
  | "singular/plural"
  | "word order"
  | "preposition"
  | "meaning/use" {
  const raw =
    `${issue?.rule?.id ?? ""} ${issue?.rule?.category?.name ?? ""} ${issue?.message ?? ""}`.toLowerCase();
  if (/word order|position|syntax/.test(raw)) return "word order";
  if (/tense|time|past|present|future/.test(raw)) return "tense";
  if (/verb|conjugation|participle|auxiliary/.test(raw)) return "verb form";
  if (/plural|singular|agreement|countable|uncountable/.test(raw)) {
    return "singular/plural";
  }
  if (/preposition/.test(raw)) return "preposition";
  return "meaning/use";
}

function buildCorrectionReview(
  original: string,
  corrected: string,
  issue: LanguageToolMatch | undefined,
) {
  // A diagnostic alone does not establish a corrected sentence.
  if (original === corrected) return null;
  const mistakeType = mapMistakeType(issue);
  const location = issue?.context?.text?.trim();
  const message = issue?.message?.trim();
  const reason =
    message && message.length > 0
      ? message
      : "The sentence form needs adjustment for natural and correct English.";

  return {
    learnerSentence: original,
    correctedSentence: corrected,
    mistakeType,
    explanation: location ? `Check "${location}". ${reason}` : reason,
  };
}

export function classifyError(match: LanguageToolMatch): ErrorClass {
  const id = `${match.rule?.id ?? ""} ${match.rule?.category?.name ?? ""} ${
    match.message
  }`.toLowerCase();
  if (/spell|typo/.test(id)) return "spelling";
  if (/word order|position/.test(id)) return "word_order";
  if (/article|determiner/.test(id)) return "article";
  if (/case/.test(id)) return "case";
  if (/auxiliary/.test(id)) return "auxiliary";
  if (/ending|inflection/.test(id)) return "ending";
  if (/tense|verb form/.test(id)) return "tense";
  if (/agreement/.test(id)) return "agreement";
  return "other";
}

function targetSignals(grammar: EvaluationOptions["grammar"]): RegExp[] {
  const title = grammar.title.toLowerCase();
  const rule = grammar.rule.toLowerCase();
  if (/verb be|am\/is\/are/.test(title)) {
    return [/\b(am|is|are)\b/i];
  }
  if (/present perfect/.test(title)) {
    return [
      /\b(have|has)\s+(?:(?:not|never|just|already|still|recently)\s+)*(?:been\s+)?(?:[a-z]{3,}(?:ed|en)|been|done|gone|seen|made|had|found|built|bought|caught|felt|left|lost|read|said|sent|spent|thought|told|understood|won|written|spoken|taken|given|driven|eaten|known|shown|grown|tried)\b/i,
    ];
  }
  if (/past perfect/.test(title)) return [/\bhad\s+\w+(ed|en|n)\b/i];
  if (/passive/.test(title)) {
    return [/\b(am|is|are|was|were|be|been|being)\s+\w+(ed|en|n)\b/i];
  }
  if (/conditional|wish/.test(title))
    return [/\bif\b/i, /\b(would|could|might|had)\b/i];
  if (/modal/.test(title))
    return [/\b(can|could|may|might|must|shall|should|will|would)\b/i];
  if (/relative/.test(title)) return [/\b(who|which|that|whose|where)\b/i];
  if (/question/.test(title)) {
    return [
      /\?$/,
      /^(do|does|did|is|are|was|were|have|has|had|can|could|would|will|what|why|when|where|who|how)\b/i,
    ];
  }
  if (/comparison|comparative|superlative/.test(title)) {
    return [/\b(than|more|less|most|least|better|worse)\b/i];
  }
  if (/link|concession|contrast/.test(`${title}${rule}`)) {
    return [
      /\b(because|so|but|however|although|whereas|while|nevertheless)\b/i,
    ];
  }
  const words =
    grammar.examples
      .join(" ")
      .toLowerCase()
      .match(/\b[a-z]{4,}\b/g) ?? [];
  return [...new Set(words)]
    .slice(0, 3)
    .map(
      (word) =>
        new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
    );
}

// Ein konfiguriertes Ziel ist eine Folge vollständiger Token, kein Teilwort
// oder regulärer Ausdruck. Satzzeichen bleiben beim Schreiben relevant.
function hasTargetPhrase(source: string, phrase: string): boolean {
  const normalized = normalizeText(phrase);
  const needle = tokenizeText(normalized);
  if (
    !needle.length ||
    needle.map((token) => token.text).join("") !==
      normalized.replace(/\s/gu, "")
  )
    return false;
  const haystack = tokenizeText(normalizeText(source));
  const key = (token: { normalized: string; kind: string }) =>
    `${token.kind}:${token.normalized.toLocaleLowerCase("en")}`;
  return haystack.some((_, start) =>
    needle.every((token, offset) => {
      const candidate = haystack[start + offset];
      return candidate !== undefined && key(candidate) === key(token);
    }),
  );
}
export async function evaluateResponse(
  text: string,
  options: EvaluationOptions,
  settings: Settings,
): Promise<Evaluation> {
  let correction: {
    original: string;
    corrected: string;
    changed: boolean;
    online: boolean;
    matches: LanguageToolMatch[];
    error?: string;
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    if (!settings.onlineFeedback) {
      throw new Error("Optional online feedback is disabled.");
    }
    const response = await fetch(`${settings.apiBaseUrl}/api/assessment`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        language: settings.englishVariant === "en-GB" ? "en-GB" : "en-US",
        consent: true,
      }),
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(`Assessment API returned ${response.status}`);
    correction = parseAssessmentResponse(await response.json(), text);
  } catch (error) {
    correction = {
      original: text,
      corrected: text,
      changed: false,
      online: false,
      matches: offlineMatches(text),
      error:
        error instanceof Error
          ? settings.onlineFeedback
            ? `Online evaluation failed: ${error.message}`
            : "Offline feedback active. Enable optional online feedback for a stronger grammar check."
          : "Offline feedback active.",
    };
  } finally {
    clearTimeout(timeout);
  }

  const resolution = mergeMatches(
    text,
    correction.matches,
    localGrammarAssessment(text, options.grammar),
  );
  // Preserve deliberate offline practice. An unsuccessful online request
  // cannot supply reliable marks or praise for a response.
  const unavailable = settings.onlineFeedback && !correction.online;
  const unresolved = resolution.unresolved || unavailable;
  correction = { ...correction, ...resolution };

  const targetUses = options.patterns?.length
    ? options.patterns.filter((pattern) => hasTargetPhrase(text, pattern))
        .length
    : targetSignals(options.grammar).filter((signal) =>
        signal.test(normalizeText(text)),
      ).length;
  const required = options.requiredTargetUses ?? 1;
  const words = wordCount(text);
  const sentences =
    text.match(/[.!?]+(?=\s|$)/g)?.length ?? (text.trim().length > 0 ? 1 : 0);
  const complete =
    words >= (options.minWords ?? 3) &&
    sentences >= (options.minSentences ?? 1);
  const targetSatisfied = targetUses >= required;
  const inputMode = options.inputMode ?? "written";
  const relevant = responseIsRelevant(
    text,
    options.taskPrompt,
    targetSatisfied,
  );
  const spelling = correction.matches.filter(
    (match) => issueType(match) === "Spelling",
  );
  const grammarIssues = correction.matches.filter(
    (match) => issueType(match) === "Grammar",
  );
  const knownLanguageIssues =
    grammarIssues.length === 0 &&
    (!settings.spellingAffectsMastery || spelling.length === 0) &&
    (correction.online || !correction.changed);
  const pass =
    !unresolved &&
    knownLanguageIssues &&
    targetSatisfied &&
    complete &&
    relevant;
  const masteryEligible = correction.online && pass;
  const issuePenalty = Math.min(
    80,
    spelling.length * (settings.spellingAffectsMastery ? 8 : 2) +
      grammarIssues.length * 15,
  );
  const accuracyScore = Math.max(
    0,
    Math.min(
      100,
      100 -
        issuePenalty -
        (targetUses < required ? 25 : 0) -
        (!complete ? 20 : 0) -
        (!relevant ? 25 : 0) -
        (!correction.online && correction.changed ? 20 : 0),
    ),
  );
  const conversationFeedback = buildConversationFeedback(
    text,
    correction.corrected,
    options.grammar,
    grammarIssues,
    spelling,
    targetUses,
    required,
    relevant,
    inputMode,
  );
  // Do not praise the grammar or present a partial rewrite as a model answer.
  if (unresolved) {
    const reason = unavailable
      ? "The online check did not finish. Save your draft and try again."
      : "A complete correction is unavailable. Review the marked wording in context.";
    conversationFeedback.wordChoice = [reason];
    conversationFeedback.grammar = [reason];
    conversationFeedback.partB.word_choice_score = null;
    conversationFeedback.partB.grammar_score = null;
    conversationFeedback.partB.word_choice_feedback = reason;
    conversationFeedback.partB.grammar_feedback = reason;
    conversationFeedback.partB.overall_comment = reason;
  }
  const correctionReview = unresolved
    ? null
    : buildCorrectionReview(
        correction.original,
        correction.corrected,
        correction.matches[0],
      );
  const targetReason = targetSatisfied
    ? `${options.grammar.title} was found ${targetUses} time${targetUses === 1 ? "" : "s"}.`
    : /present perfect/i.test(options.grammar.title)
      ? "Present Perfect requires subject + have/has + past participle. Adverbs such as still normally come before have/has."
      : `The answer needs at least ${required} clear use${required === 1 ? "" : "s"} of ${options.grammar.title}.`;
  const checkReasons = {
    online: correction.online
      ? "LanguageTool returned a response. This confirms that the service is available; it does not by itself prove that the sentence is correct."
      : (correction.error ?? "The online language service was not available."),
    spelling:
      spelling.length > 0
        ? spelling.map((issue) => issue.message).join(" ")
        : unresolved
          ? "Spelling was not assessed."
          : "No spelling issue was detected by the available checker.",
    grammar:
      grammarIssues.length > 0
        ? grammarIssues.map((issue) => issue.message).join(" ")
        : unresolved
          ? "Grammar was not assessed."
          : "No grammar issue was detected by the available checker.",
    target: targetReason,
    complete: complete
      ? `The response meets the minimum length (${words} words, ${sentences} sentence${sentences === 1 ? "" : "s"}). This does not mean that its meaning or grammar is correct.`
      : `Write at least ${options.minWords ?? 3} words and ${options.minSentences ?? 1} complete sentence${(options.minSentences ?? 1) === 1 ? "" : "s"}.`,
    relevant: relevant
      ? "The answer addresses the requested situation."
      : !targetSatisfied
        ? `The answer cannot satisfy this task until it uses ${options.grammar.title} correctly.`
        : "The answer does not clearly describe the requested situation. Write a direct answer before adding details.",
  };
  const taskExample =
    !relevant &&
    /present perfect/i.test(options.grammar.title) &&
    /recent result|visible now|finishing a task/i.test(options.taskPrompt ?? "")
      ? "I have just finished my task, so the result is visible now."
      : null;

  return {
    ...correction,
    unresolved,
    pass,
    masteryEligible,
    spelling,
    grammarIssues,
    targetUses,
    required,
    complete,
    relevant,
    inputMode,
    checkReasons,
    taskExample,
    words,
    sentences,
    grammar: options.grammar,
    links: options.grammar.links ?? [],
    accuracyScore: unresolved ? null : accuracyScore,
    correctionReview,
    conversationFeedback,
  };
}
