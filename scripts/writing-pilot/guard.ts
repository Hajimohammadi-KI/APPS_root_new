import type { Language } from "../../shared/learning-core/src/automaticity/contracts";
// Two models can agree on the wrong side of an otherwise valid verb pair.
import { supportsNumberEdit } from "../../shared/learning-core/src/complex-agreement";
// The pilot runs the same ungraded grammar check as the two writing screens.
import { buildCorrectionFeedback } from "../../shared/learning-core/src/correction-feedback";
// The same claim-level veto must apply offline and on the private desk.
import { preservesWritingFacts } from "../../shared/learning-core/src/writing-claims";
import { compatibleGrammarEdit } from "../../shared/learning-core/src/grammar-graph";
import {
  visibleText,
  type Comparison,
} from "../../shared/learning-core/src/writing-pilot-contract";
import { validateProposal } from "../../research/assessment-benchmark/paired-correction";
import {
  pairWithVote,
  readVote,
} from "../../research/assessment-benchmark/paired-verdict";

// Additional conservative pilot veto. Only small, position-preserving inflections
// may be offered as a full model suggestion. A teacher can still explain any other
// issue in their own words. This is intentionally narrower than general correction.
const forms = {
  en: [
    ["are", "is"],
    ["were", "was"],
    ["have", "has"],
    ["do", "does"],
    ["remain", "remains"],
    ["depend", "depends"],
    ["seem", "seems"],
    ["require", "requires"],
    ["appear", "appears"],
    ["suggest", "suggests"],
  ],
  de: [
    ["ist", "sind"],
    ["war", "waren"],
    ["haben", "hat"],
    ["hatte", "hatten"],
    ["wird", "werden"],
    ["bleibt", "bleiben"],
    ["scheint", "scheinen"],
    ["betrifft", "betreffen"],
    ["überzeugt", "überzeugen"],
    ["gilt", "gelten"],
    ["spricht", "sprechen"],
  ],
};
// Endings alone conflate nouns with verbs, German reported speech with the
// indicative, and formal Sie with a singular person. Permit only listed pairs
// and leave ambiguous contexts to the teacher's own question or explanation.
function inflection(lang: Language, tokens: string[], at: number, to: string) {
  const from = tokens[at]!;
  if (!forms[lang].some((pair) => pair.includes(from) && pair.includes(to)))
    return false;
  const before = tokens.slice(0, at).join("").trimEnd();
  if (!before) return false;
  if (lang === "de")
    return !/(?:^|[^\p{L}])(?:ich|wir|ihr|du|sie|man|zu)$/iu.test(before);
  if (
    /(?:^|[^\p{L}])(?:i|we|you|they|he|she|it|children|people|men|women|the|no|some|all|any|these|those|to|a|an|must|might|may|should|can|could|will|would|shall)$/iu.test(
      before,
    )
  )
    return false;
  // An irrealis "were" often carries a material distinction, even if "was"
  // is possible in informal speech. Do not offer this as a mandatory change.
  return !(
    (from === "were" || to === "were") &&
    /\b(?:if|wish(?:es|ed)?|though|suppose|whether|rather)\b/iu.test(before)
  );
}
// Keep literal speech intact even when the quoted words contain curly or
// straight contractions. Resolve German closing marks against the current
// opener first, since the same character can start an English quotation.
const closeQuote = new Map([
  ['"', '"'],
  ["'", "'"],
  ["‘", "’"],
  ["“", "”"],
  ["„", "“"],
  ["‚", "‘"],
  ["«", "»"],
  ["»", "«"],
  ["‹", "›"],
  ["›", "‹"],
]);
function quotations(text: string) {
  const end: string[] = [],
    protectedText: string[] = [];
  let start = 0;
  for (const match of text.matchAll(
    /(?<![\p{L}\p{M}])['’]|['’](?![\p{L}\p{M}])|["«»‚‘“”„‹›]/gu,
  )) {
    const mark = match[0],
      at = match.index;
    if (end.at(-1) === mark) {
      end.pop();
      if (!end.length) protectedText.push(text.slice(start, at + 1));
      continue;
    }
    const close = closeQuote.get(mark);
    if (!close) {
      // An excerpt might begin partway through quoted speech.
      protectedText.push(text.slice(0, at + 1));
      continue;
    }
    if (!end.length) start = at;
    end.push(close);
  }
  // An incomplete quotation still protects everything after its opener.
  if (end.length) protectedText.push(text.slice(start));
  return protectedText;
}
function extraRisks(
  lang: Language,
  original: string,
  replacement: string,
): string[] {
  if (!visibleText(replacement)) return ["unsafe-text"];
  if (
    JSON.stringify(quotations(original)) !==
    JSON.stringify(quotations(replacement))
  )
    return ["quotation"];
  // An empty match list is still a string list under strict TypeScript.
  const tokens = (s: string): string[] =>
    s.normalize("NFC").match(/\p{L}+(?:['’]\p{L}+)*|\s+|./gu) ?? [];
  const a = tokens(original),
    b = tokens(replacement);
  if (a.length !== b.length) return ["structure"];
  const changed = a.flatMap((w, i) => (w === b[i] ? [] : [i]));
  // A pair of otherwise allowed verb edits can still swap the actors in a
  // complex clause. Never forward a multi-word rewrite as a single correction.
  if (changed.length !== 1) return ["structure"];
  const at = changed[0]!;
  if (!inflection(lang, a, at, b[at]!)) return ["wording"];
  // Require independent evidence for the changed occurrence and direction.
  // Holding a suggestion back never prevents a teacher from giving a note.
  return supportsNumberEdit(lang, original, replacement) ? [] : ["subject"];
}

// Compare spellings only for review labelling, never for awarding credit.
// Match complete lowercase words. Names, tense, punctuation, numbers and
// every other token have to remain byte-for-byte identical in the pair.
const regional = new Map([
  ["enrol", "enroll"],
  ["enrolment", "enrollment"],
  ["labelled", "labeled"],
  ["labelling", "labeling"],
  ["cancelled", "canceled"],
  ["cancelling", "canceling"],
  ["travelled", "traveled"],
  ["travelling", "traveling"],
  ["centre", "center"],
  ["centres", "centers"],
  ["theatre", "theater"],
  ["theatres", "theaters"],
  ["neighbour", "neighbor"],
  ["neighbours", "neighbors"],
  ["neighbourhood", "neighborhood"],
  ["colour", "color"],
  ["colours", "colors"],
  ["favourite", "favorite"],
  ["favourites", "favorites"],
  ["behaviour", "behavior"],
  ["honour", "honor"],
  ["labour", "labor"],
  ["organise", "organize"],
  ["organised", "organized"],
  ["organisation", "organization"],
  ["organisations", "organizations"],
  ["generalise", "generalize"],
  ["generalised", "generalized"],
  ["generalisation", "generalization"],
  ["analyse", "analyze"],
  ["analysed", "analyzed"],
  ["realise", "realize"],
  ["realised", "realized"],
  ["recognise", "recognize"],
  ["recognised", "recognized"],
  ["apologise", "apologize"],
  ["apologised", "apologized"],
]);
function sameRegionalSpelling(left: string, right: string) {
  const key = (value: string) =>
    value.replace(/[\p{L}\p{M}\d_]+/gu, (word) => regional.get(word) ?? word);
  return left !== right && key(left) === key(right);
}

// Check the resulting passage as well as a proposed span. A genuine local
// observation can veto disclosure of a whole draft, never authorise it.
// Store only stable reason codes on the private desk, not a third draft.
function grammarVetoes(
  language: Language,
  text: string,
  proposal: ReturnType<typeof validateProposal>,
  flags: Set<string>,
) {
  if (!proposal || proposal.action === "unsure") return;
  const inspect = (response: string) =>
    buildCorrectionFeedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage: "en",
    });
  const uncertain = (r: ReturnType<typeof inspect>) =>
    Boolean(r.draftHint || r.meaningQuestion || r.spellingChoice);
  const original = inspect(text);
  if (uncertain(original)) flags.add("context-unclear");
  if (proposal.action === "keep") {
    if (original.correction) flags.add("grammar-omitted");
    return;
  }
  // An overlap or a changed participant can be grammatical at word
  // level. Check the original question, modality and actor in context.
  const next = proposal.replacement;
  // A UK/US spelling preference is itself a reason to hold the proposal.
  // Never relax the subject, meaning, number or quotation vetoes.
  const variant =
    language === "en" &&
    sameRegionalSpelling(original.correction ?? text, next);
  if (variant) flags.add("regional-spelling");
  // Match protected facts even when neither clause has a complete parse.
  if (
    !preservesWritingFacts(text, next, language) ||
    !compatibleGrammarEdit(text, next, language)
  )
    flags.add("grammar-conflict");
  const after = inspect(next);
  if (uncertain(after)) flags.add("context-unclear");
  if (after.correction || after.points.length) flags.add("residual-grammar");
  if (
    !variant &&
    original.correction &&
    original.correction !== next &&
    original.correction !== after.correction
  )
    flags.add("grammar-conflict");
}

// Keep the measured independent-pair and single-vote policy intact. The pilot may
// veto additional edits, but it can never promote a blocked evaluation result.
export function decidePair(
  language: Language,
  text: string,
  rawQwen: unknown,
  rawGemma: unknown,
  review: unknown,
): Comparison {
  const q = validateProposal(text, rawQwen),
    g = validateProposal(text, rawGemma);
  const vote = q?.action === "edit" ? readVote(review) : "skip";
  const paired = pairWithVote(language, text, rawQwen, rawGemma, review);
  const flags = new Set(paired.flags);
  const safe = (p: typeof q) =>
    p?.action === "edit" && !visibleText(p.replacement) ? null : p;
  const qwen = safe(q),
    gemma = safe(g);
  if (!qwen || !gemma || vote === "invalid") flags.add("invalid");
  if (qwen?.action === "unsure" || gemma?.action === "unsure")
    flags.add("uncertain");
  if (
    qwen?.action !== gemma?.action ||
    qwen?.replacement !== gemma?.replacement
  )
    flags.add("disagree");
  if (q?.action === "edit") {
    if (vote !== "accept") flags.add("review");
    for (const flag of extraRisks(language, text, q.replacement))
      flags.add(flag);
  }
  // A local failure must leave the teacher able to ask a question without
  // forwarding the model rewrite. No raw text or exception is logged.
  try {
    grammarVetoes(language, text, qwen, flags);
    // A different second edit may leave an error even if it is a plausible
    // inflection. Keep its diagnostics separate from the first proposal.
    if (gemma?.action === "edit" && gemma.replacement !== qwen?.replacement) {
      const second = new Set(extraRisks(language, text, gemma.replacement));
      grammarVetoes(language, text, gemma, second);
      if (second.size) flags.add("alternative-risk");
    }
  } catch {
    flags.add("context-unavailable");
  }
  return {
    qwen,
    gemma,
    vote,
    flags: [...flags],
    eligible: paired.guarded.action === "edit" && flags.size === 0,
  };
}
