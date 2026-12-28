// Writing review is deliberately separate from lesson attempts. These messages
// have no score, verdict, learner ID, answer key or progress mutation.
export const writingLevels = ["B2", "C1", "C2"] as const;
export type WritingLevel = (typeof writingLevels)[number];
export const writingLimit = 1500;
export const writingCategories = [
  "agreement",
  "form",
  "wordOrder",
  "spelling",
  "punctuation",
  "meaning",
  "other",
] as const;
export type WritingCategory = (typeof writingCategories)[number];
export type Reading = "edit" | "keep" | "unclear";
export type Decision = "suggest" | "keep" | "clarify";
export type ModelStep = "qwen" | "gemma" | "checking";
export type WritingStage =
  "queued" | ModelStep | "teacher" | "reviewed" | "unavailable";
export type WritingFeedback = {
  decision: Decision;
  note: string;
  category: WritingCategory;
  suggestion?: string;
};
export type WritingStatus = {
  text: string;
  level: WritingLevel;
  stage: WritingStage;
  expires: number;
  feedback?: WritingFeedback;
};
export type Proposal = {
  action: "edit" | "keep" | "unsure";
  replacement: string;
};
export type Comparison = {
  qwen: Proposal | null;
  gemma: Proposal | null;
  vote: "accept" | "reject" | "unsure" | "invalid" | "skip";
  flags: string[];
  eligible: boolean;
};
// An optional private note can describe one issue for the teacher after
// an independent reading. It is not part of WritingStatus or learner feedback.
export type ReviewGuidance = {
  focus?: string;
  explanation: Readonly<Record<"fa" | "en" | "de", string>>;
};
// A private comparison is anchored only to the initial source. The UI
// never sends these model-derived fragments or the composite to a learner.
export type ReviewSpan = {
  start: number;
  end: number;
  qwen: string;
  gemma: string;
  local?: string;
  // Private rule explanations must be tied to the same original edit.
  lesson?: ReviewGuidance["explanation"];
};
export type LinkedReview = {
  spans: ReviewSpan[];
  // A complete draft must already exist in both outputs or be independently
  // reproducible by the local grammar checker. Neither basis grants release.
  draft?: string;
  basis?: "both" | "local";
  held?: "position" | "coverage" | "conflict" | "context";
};
export type ReviewRow = Pick<WritingStatus, "text" | "level" | "expires"> & {
  id: string;
  initial?: Reading;
  comparison?: Comparison;
  // Only the private queue may attach this after the first reading.
  guidance?: ReviewGuidance;
  // Deliberately absent from WritingStatus, WritingFeedback and Comparison.
  linked?: LinkedReview;
};
// These cues are for the private teacher view only. They are derived from
// visible fragments, never attached to a verdict, a suggestion or a score.
// Use a closed set of topics so a model cannot write the guidance itself.
export function reviewFocus(
  lang: "en" | "de",
  source: string,
  qwen: string,
  gemma: string,
) {
  const before = source.trim(),
    changes = [...new Set([qwen.trim(), gemma.trim()])].filter(
      (s) => s !== before,
    );
  if (!changes.length) return;
  const words = [before, ...changes].map((s) => s.toLowerCase()),
    every = (re: RegExp) => words.every((s) => re.test(s)),
    some = (re: RegExp) => words.some((s) => re.test(s));
  // A changed quantity, negation or modal deserves inspection even when
  // both transformers propose the same fluent replacement.
  if (
    some(
      /\p{N}|^(?:one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|hundert|tausend)$/u,
    )
  )
    return "quantity";
  if (
    some(
      /^(?:not|no|never|only|all|some|none|cannot|can|could|may|might|must|should|will|would|nicht|nie|nur|alle|kein(?:e|en|er|em|es)?|kann|können|könnte|darf|muss|müssen|soll|sollte|würde|wird)$|n['’]t$/u,
    )
  )
    return "scope";
  if (changes.length === 1 && words[0] === words[1] && /\p{L}/u.test(before))
    return "capital";
  if (every(/^(?:,|)$/u)) return "comma";
  if (lang === "en" && every(/^(?:the|an?)$/u))
    return some(/^the$/u) ? "reference" : "sound";
  if (
    lang === "de" &&
    every(/^(?:d(?:er|ie|as|em|en|es)|ein(?:e|em|er|es|en)?)$/u)
  )
    return some(/^d/u) && some(/^ein/u) ? "reference" : "case";
  if (
    [
      /^(?:am|is|are)$/u,
      /^(?:was|were)$/u,
      /^(?:do|does)$/u,
      /^(?:have|has)$/u,
      /^(?:bin|bist|ist|sind|seid)$/u,
      /^(?:habe|hast|hat|haben|habt)$/u,
    ].some(every)
  )
    return "agreement";
  if (
    every(
      lang === "en"
        ? /^(?:at|in|to|on|of|for|with|by|from|about|into)$/u
        : /^(?:auf|nach|an|in|zu|mit|bei|von|für|aus|über)$/u,
    )
  )
    return "preposition";
  if (changes.length > 1) return "conflict";
  if (!changes[0]) return "omission";
  if (
    lang === "en" &&
    /^[a-z]{3,}$/u.test(words[0]!) &&
    (words[0] + "s" === words[1] || words[1] + "s" === words[0])
  )
    return "number";
  if ([before, changes[0]].every((s) => /^\p{Lu}[\p{L}\p{M}]{2,}$/u.test(s)))
    return "name";
  return;
}

// An exact field list prevents accidental forwarding of profiles or grading data.
// Reject unsafe control characters and incomplete text instead of changing it.
export const fields = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k));
export const visibleText = (s: unknown, limit = writingLimit): s is string =>
  typeof s === "string" &&
  s.length <= limit &&
  !!s.trim() &&
  !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(
    s,
  );
export const isWritingLevel = (v: unknown): v is WritingLevel =>
  writingLevels.some((l) => l === v);
export const isWritingCategory = (v: unknown): v is WritingCategory =>
  writingCategories.some((l) => l === v);
export const isReading = (v: unknown): v is Reading =>
  v === "edit" || v === "keep" || v === "unclear";
export const isDecision = (v: unknown): v is Decision =>
  v === "suggest" || v === "keep" || v === "clarify";
// Only the two explicitly opted-in local previews can expose this additional workflow.
export const writingHost = (language: "en" | "de") =>
  language === "en" ? "127.0.0.1:3202" : "127.0.0.1:3210";

// The home page, lesson and teacher menu all discover the same optional
// route. A normal site performs no probe, and no course data is transmitted.
export async function writingPilotAvailable(language: "en" | "de") {
  if (
    typeof location === "undefined" ||
    location.host !== writingHost(language) ||
    location.protocol !== "http:"
  )
    return false;
  try {
    const response = await fetch("/api/writing-pilot", {
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return false;
    const body: unknown = await response.json();
    return (
      typeof body === "object" &&
      body !== null &&
      "available" in body &&
      body.available === true
    );
  } catch {
    return false;
  }
}
