// Private analysis of two independently generated transformer drafts.
// Never read the learner's history, references, scores or model credentials.
import type { Language } from "../../shared/learning-core/src/automaticity/contracts";
import { buildCorrectionFeedback } from "../../shared/learning-core/src/correction-feedback";
import { compatibleGrammarEdit } from "../../shared/learning-core/src/grammar-graph";
import { preservesWritingFacts } from "../../shared/learning-core/src/writing-claims";
import { resolveWritingEdits } from "../../shared/learning-core/src/writing-edit-groups";
import {
  visibleText,
  type Comparison,
  type LinkedReview,
  type ReviewSpan,
} from "../../shared/learning-core/src/writing-pilot-contract";
import { risk } from "../../research/assessment-benchmark/paired-correction";

type Lane = "qwen" | "gemma" | "local";
type Move = { start: number; end: number; value: string; lane: Lane };
type Token = { value: string; start: number; kind: number };

// Preserve the original UTF-16 indices, including combining marks. Keep
// spaces in the alignment so a missing comma does not consume a word.
function tokens(s: string): Token[] {
  return Array.from(
    s.matchAll(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\p{N}+|\s+|./gu),
    (m) => ({
      value: m[0],
      start: m.index!,
      kind: /^[\p{L}\p{M}]/u.test(m[0])
        ? 1
        : /^\p{N}/u.test(m[0])
          ? 2
          : /^\s/u.test(m[0])
            ? 3
            : 4,
    }),
  );
}

// A bounded suffix-distance matrix avoids a misleading first-to-last word
// diff. A changed verb and a newly inserted following comma remain separate.
function align(source: string, left: Token[], target: string, lane: Lane) {
  const right = tokens(target),
    m = left.length,
    n = right.length;
  if (m > 512 || n > 512 || Math.abs(m - n) > 32) return;
  const cost = new Uint16Array((m + 1) * (n + 1)),
    stride = n + 1;
  const swap = (a: Token, b: Token) =>
    a.value === b.value ? 0 : a.kind === b.kind ? 2 : 5;
  for (let i = 0; i <= m; i++) cost[i * stride + n] = (m - i) * 2;
  for (let j = 0; j <= n; j++) cost[m * stride + j] = (n - j) * 2;
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--) {
      const k = i * stride + j;
      cost[k] = Math.min(
        cost[k + stride + 1]! + swap(left[i]!, right[j]!),
        cost[k + 1]! + 2,
        cost[k + stride]! + 2,
      );
    }
  if (cost[0]! > 64) return;
  const changes: Move[] = [];
  let i = 0,
    j = 0,
    ambiguous = false;
  // A duplicate occurrence may have several equally cheap alignments. Keep
  // the drafts visible but do not claim corroboration for that location.
  while (i < m || j < n) {
    const k = i * stride + j,
      a = left[i],
      b = right[j],
      start = a?.start ?? source.length,
      end = left[i + 1]?.start ?? source.length;
    const diagonal = a && b && cost[k] === cost[k + stride + 1]! + swap(a, b),
      remove = a && cost[k] === cost[k + stride]! + 2,
      insert = b && cost[k] === cost[k + 1]! + 2;
    if (
      (a?.kind === 1 || b?.kind === 1) &&
      Number(!!diagonal) + Number(!!insert) + Number(!!remove) > 1
    )
      ambiguous = true;
    if (diagonal) {
      if (a!.value !== b!.value)
        changes.push({ start, end, value: b!.value, lane });
      i++;
      j++;
    } else if (insert) {
      changes.push({ start, end: start, value: b!.value, lane });
      j++;
    } else if (remove) {
      changes.push({ start, end, value: "", lane });
      i++;
    } else return;
  }
  return { changes, ambiguous };
}

// Coalesce a single deleted word with its separating space only if
// every available reading deletes both or retains both. Keep punctuation,
// newlines, disagreeing boundaries and unrelated verb repairs separate.
function deletionRows(text: string, rows: ReviewSpan[]) {
  const result: ReviewSpan[] = [];
  for (const current of rows) {
    const previous = result.at(-1);
    if (previous && previous.end === current.start) {
      const a = text.slice(previous.start, previous.end),
        b = text.slice(current.start, current.end);
      const space = /^[ \t]+$/u,
        word = /^[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*$/u;
      const sameCut = (lane: Lane) =>
        (previous[lane] === undefined && current[lane] === undefined) ||
        (previous[lane] === "" && current[lane] === "") ||
        (previous[lane] === a && current[lane] === b);
      if (
        ((space.test(a) && word.test(b)) || (word.test(a) && space.test(b))) &&
        sameCut("qwen") &&
        sameCut("gemma") &&
        sameCut("local")
      ) {
        // The unchanged lane must still contain the original space.
        previous.end = current.end;
        previous.qwen += current.qwen;
        previous.gemma += current.gemma;
        if (previous.local !== undefined && current.local !== undefined)
          previous.local += current.local;
        continue;
      }
    }
    result.push(current);
  }
  return result;
}

// Join only edits touching the same original occurrence. For a lane
// with no edit in this group, show the original instead of an inferred vote.
function project(
  text: string,
  changes: Move[],
  source: { qwen: string; gemma: string; local?: string },
) {
  const rows: ReviewSpan[] = [];
  let at = 0;
  changes.sort((a, b) => a.start - b.start || a.end - b.end);
  while (at < changes.length) {
    const { start, end } = changes[at]!;
    // An insertion before a word has a zero-width interval. A replacement
    // of that word follows the insertion and cannot count as a matching edit.
    const first = at++;
    while (
      at < changes.length &&
      changes[at]!.start === start &&
      changes[at]!.end === end
    )
      at++;
    const slice = changes.slice(first, at),
      unchanged = text.slice(start, end);
    const piece = (lane: Lane) => {
      const entries = slice.filter((row) => row.lane === lane);
      return entries.length ? entries.map((e) => e.value).join("") : unchanged;
    };
    rows.push({
      start,
      end,
      qwen: piece("qwen"),
      gemma: piece("gemma"),
      ...(source.local ? { local: piece("local") } : {}),
    });
  }
  // Verify exact round trips including spaces. Never pass on a clipped
  // candidate, or assume two offsets from different revisions coincide.
  if (!rows.length || rows.length > 16) return;
  const spans = deletionRows(text, rows);
  for (const lane of ["qwen", "gemma", "local"] as const) {
    if (source[lane] === undefined) continue;
    let previous = 0,
      result = "";
    for (const s of spans) {
      if (s.start < previous || s[lane] === undefined) return;
      result += text.slice(previous, s.start) + s[lane];
      previous = s.end;
    }
    if (result + text.slice(previous) !== source[lane]) return;
  }
  return spans;
}

// Explanations come only from the same untouched, ungraded input in
// all three guides. Never turn a transformer paraphrase, a changed fact
// or a second model's forgotten word into a grammatical rule.
function explainSpans(
  language: Language,
  text: string,
  spans: ReviewSpan[],
  base: ReturnType<typeof buildCorrectionFeedback>,
) {
  const localized = (supportLanguage: "fa" | "de") =>
    buildCorrectionFeedback({
      language,
      response: text,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  const fa = localized("fa"),
    de = localized("de");
  if (fa.correction !== base.correction || de.correction !== base.correction)
    return spans;
  function lesson(span: ReviewSpan, feedback: typeof base) {
    const { start, end, local } = span;
    const source = text.slice(start, end);
    if (local === undefined || local === source) return;
    const notes = new Set<string>();
    for (const p of feedback.points) {
      if (p.kind || !p.original.trim()) continue;
      // A comma inserted before a space can be anchored to either of
      // its neighbours. Do not assign the adjacent verb's explanation.
      const exact = source === p.original && local === p.corrected;
      const comma =
        start === end &&
        local === "," &&
        ((p.corrected === ", " + p.original &&
          text.startsWith(" " + p.original, start)) ||
          (p.corrected === p.original + "," &&
            text.slice(0, start).endsWith(p.original)));
      // Some word deletions quote the surviving complement ("am agree"
      // becomes "agree"). Only attach that explanation when the unchanged
      // neighbour is at this exact boundary and the phrase is unique.
      const deletion =
        local === "" &&
        p.corrected.trim() !== "" &&
        text.indexOf(p.original) === text.lastIndexOf(p.original) &&
        ((p.original === source + p.corrected &&
          text.startsWith(p.original, start)) ||
          (p.original === p.corrected + source &&
            text.slice(0, end).endsWith(p.original)));
      if (exact || comma || deletion) notes.add(p.explanation);
    }
    const note = [...notes][0];
    if (
      notes.size === 1 &&
      visibleText(note, 600) &&
      !/[<>]|\{cue\}/u.test(note)
    )
      return note;
  }
  return spans.map((span) => {
    const en = lesson(span, base),
      german = lesson(span, de),
      persian = lesson(span, fa);
    return en && german && persian
      ? { ...span, lesson: { en, de: german, fa: persian } }
      : span;
  });
}

// The teacher may inspect the evidence behind multiple edits. This routine
// cannot change the gate in decidePair or the learner's response.
export function linkedReview(
  language: Language,
  text: string,
  pair: Comparison,
): LinkedReview | undefined {
  const { qwen: q, gemma: g } = pair;
  if (
    !visibleText(text) ||
    !q ||
    !g ||
    q.action === "unsure" ||
    g.action === "unsure" ||
    (q.action !== "edit" && g.action !== "edit") ||
    pair.flags.some(
      (flag) => flag === "invalid" || flag === "context-unavailable",
    )
  )
    return;
  const qwen = q.action === "edit" ? q.replacement : text,
    gemma = g.action === "edit" ? g.replacement : text;
  if (!visibleText(qwen) || !visibleText(gemma)) return;
  const inspect = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "en",
    });
  const original = inspect(text),
    local = original.correction;
  const left = tokens(text),
    outputs = {
      qwen,
      gemma,
      ...(local && visibleText(local) ? { local } : {}),
    };
  const moves: Move[] = [];
  let ambiguous = false;
  for (const lane of ["qwen", "gemma", "local"] as const) {
    const next = outputs[lane];
    if (!next || next === text) continue;
    const branch = align(text, left, next, lane);
    if (!branch) return;
    moves.push(...branch.changes);
    ambiguous ||= branch.ambiguous;
  }
  const spans = project(text, moves, outputs);
  // A single agreed change already has the original pilot's review card.
  if (!spans || (spans.length === 1 && qwen === gemma)) return;
  if (ambiguous) return { spans, held: "position" };
  // Count support separately at each occurrence. Two omissions do not
  // make a correction, and different replacements never cancel each other.
  let byQwen = false,
    byGemma = false,
    missing = false;
  const proposals = [];
  for (const span of spans) {
    const { start, end } = span,
      source = text.slice(start, end);
    const choices = new Set(
      [span.qwen, span.gemma, span.local].filter(
        (v): v is string => v !== undefined && v !== source,
      ),
    );
    if (choices.size !== 1) return { spans, held: "conflict" };
    const change = [...choices][0]!;
    const qMatch = span.qwen === change,
      gMatch = span.gemma === change;
    byQwen ||= qMatch;
    byGemma ||= gMatch;
    if (Number(qMatch) + Number(gMatch) + Number(span.local === change) < 2)
      missing = true;
    proposals.push({ start, end, original: source, replacement: change });
  }
  if (missing || !byQwen || !byGemma) {
    // One missing correction must not erase a separate explanation.
    // Show only three-way matches at the very same occurrence, and only
    // after checking both full proposals for a change of meaning. A note
    // cannot complete an unfinished draft or alter the teacher's decision.
    const shared = (s: ReviewSpan) =>
      s.local !== undefined &&
      s.qwen === s.gemma &&
      s.local === s.qwen &&
      s.local !== text.slice(s.start, s.end);
    if (
      local &&
      pair.vote === "accept" &&
      spans.some(shared) &&
      !original.draftHint &&
      !original.meaningQuestion &&
      !original.spellingChoice &&
      !pair.flags.includes("regional-spelling") &&
      compatibleGrammarEdit(text, local, language) &&
      [local, qwen, gemma].every(
        (value) =>
          preservesWritingFacts(text, value, language) &&
          !risk(language, text, value).some(
            (w) =>
              value !== local || w === "quantity or time" || w === "quotation",
          ),
      )
    ) {
      const taught = explainSpans(language, text, spans, original);
      return {
        held: "coverage",
        spans: spans.map((s, i) => (shared(s) ? taught[i]! : s)),
      };
    }
    return { spans, held: "coverage" };
  }
  // Even complementary agreement must reproduce a full draft generated
  // independently on the original. Never splice a novel model-only rewrite.
  const basis = qwen === gemma ? "both" : "local",
    draft = basis === "both" ? qwen : local;
  if (
    !draft ||
    !visibleText(draft) ||
    pair.vote !== "accept" ||
    original.draftHint ||
    original.meaningQuestion ||
    original.spellingChoice ||
    pair.flags.includes("regional-spelling")
  )
    return { spans, held: "context" };
  const checked = resolveWritingEdits(text, proposals);
  if (
    checked.corrected !== draft ||
    checked.groups.some((row) => row.status !== "agreed") ||
    !preservesWritingFacts(text, draft, language) ||
    !compatibleGrammarEdit(text, draft, language)
  )
    return { spans, held: "context" };
  // No model alone can explain a shift in case, number, modality or names.
  // A complete, byte-identical rule reading is still only private evidence.
  const warnings = risk(language, text, draft);
  if (
    warnings.some(
      (flag) =>
        flag === "quantity or time" || flag === "quotation" || draft !== local,
    )
  )
    return { spans, held: "context" };
  // Hold grammatical residue or a new interpretation question even when
  // the suggested sentence appeared in both independent model outputs.
  const after = inspect(draft);
  if (
    after.correction ||
    after.points.length ||
    after.draftHint ||
    after.meaningQuestion ||
    after.spellingChoice
  )
    return { spans, held: "context" };
  // Attach explanations after every veto has run and only when the
  // local review reproduced the entire draft, including punctuation.
  return {
    spans:
      draft === local ? explainSpans(language, text, spans, original) : spans,
    draft,
    basis,
  };
}
