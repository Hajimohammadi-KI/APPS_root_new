import { randomUUID } from "node:crypto";
import {
  isRecord,
  type Language,
} from "../../shared/learning-core/src/automaticity/contracts";
import {
  fields,
  isDecision,
  isReading,
  isWritingCategory,
  isWritingLevel,
  visibleText,
  type Comparison,
  type ModelStep,
  type Reading,
  type ReviewRow,
  type WritingStatus,
} from "../../shared/learning-core/src/writing-pilot-contract";
import { decidePair } from "./guard";
// Compute the optional local note lazily, after the blind reading only.
import { privateGuidance } from "./guidance";
// Align the independent drafts only for a teacher who has committed a reading.
import { linkedReview } from "./linked-edits";
export { decidePair };

// Capability tokens belong only to the requesting tab. Reviewers receive different,
// unguessable IDs, and both namespaces are scoped to one application language.
export type Work = {
  readonly id: string;
  readonly text: string;
  readonly language: Language;
  readonly signal: AbortSignal;
  stage: (step: ModelStep) => void;
  finish: (qwen: unknown, gemma: unknown, review: unknown) => void;
  fail: () => void;
};
type Item = {
  id: string;
  language: Language;
  original: WritingStatus;
  controller: AbortController;
  first?: Reading;
  comparison?: Comparison;
  // Private for this request, in memory only. Never assign to original.
  guidance?: NonNullable<ReviewRow["guidance"]>;
  linked?: NonNullable<ReviewRow["linked"]>;
};
const ttl = 60 * 60 * 1000;
const maxActive = 4,
  maxItems = 24;
const response = (body: unknown, status = 200) => ({ body, status });
const failure = (status: number, error: string) => response({ error }, status);
const invalid = () => failure(400, "invalid");
const conflict = () => failure(409, "conflict");
const missing = () => failure(404, "missing");
const running = (item: Item) =>
  !["teacher", "reviewed", "unavailable"].includes(item.original.stage);
const within = (i: Item, language: Language) => i.language === language;

// There is no disk queue or event ledger. The worker starts only after a bounded,
// explicit request and loses all content on cancellation, expiry or shutdown.
export class WritingDesk {
  private readonly items = new Map<string, Item>();
  private readonly withdrawn = new Map<string, number>();
  constructor(
    private readonly send: (job: Work) => void,
    private readonly now: () => number = Date.now,
  ) {}
  sweep() {
    const time = this.now();
    for (const [key, item] of this.items)
      if (item.original.expires <= time) this.remove(key);
    for (const [key, until] of this.withdrawn)
      if (until <= time) this.withdrawn.delete(key);
  }
  shutdown() {
    for (const key of this.items.keys()) this.remove(key);
    this.withdrawn.clear();
  }
  private remove(key: string) {
    const item = this.items.get(key);
    this.items.delete(key);
    item?.controller.abort();
  }
  handle(language: Language, teacher: boolean, command: unknown) {
    this.sweep();
    if (!isRecord(command)) return invalid();
    const { action, token } = command;
    if (action === "availability" && fields(command, ["action"]))
      return response({ available: true });
    if (action === "queue" || action === "reveal" || action === "decide")
      return teacher
        ? this.review(language, command)
        : failure(403, "teacher_required");
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/u.test(token))
      return invalid();
    const key = language + ":" + token;
    const item = this.items.get(key);
    if (action === "request") return this.request(key, language, item, command);
    if (!fields(command, ["action", "token"])) return invalid();
    if (action === "withdraw") {
      // A cancellation may arrive before a slow submission. Suppress stale retries
      // without retaining the text, and cap tombstones even for unknown handles.
      if (!item && !this.withdrawn.has(key) && this.withdrawn.size >= 256)
        return missing();
      this.remove(key);
      this.withdrawn.set(key, this.now() + ttl);
      return response({ removed: true });
    }
    if (action !== "status") return invalid();
    // Only this narrow object is visible to the learner. No model output or
    // teacher impression is copied into it while a review is pending.
    return item ? response({ ...item.original }) : missing();
  }

  private request(
    key: string,
    language: Language,
    old: Item | undefined,
    data: Record<string, unknown>,
  ) {
    const { level, text, consent } = data;
    if (
      !fields(data, ["action", "text", "level", "consent", "token"]) ||
      consent !== true ||
      !isWritingLevel(level) ||
      !visibleText(text) ||
      !/\p{Script=Latin}/u.test(text)
    )
      return invalid();
    if (this.withdrawn.has(key)) return conflict();
    if (old)
      return old.original.text === text && old.original.level === level
        ? response({ ...old.original }, 202)
        : conflict();
    const existing = [...this.items.values()];
    if (
      existing.length >= maxItems ||
      existing.filter(running).length >= maxActive ||
      this.withdrawn.size >= 256
    )
      return failure(429, "busy");
    const item: Item = {
      id: randomUUID(),
      language,
      original: { level, text, stage: "queued", expires: this.now() + ttl },
      controller: new AbortController(),
    };
    this.items.set(key, item);
    // Ignore late callbacks after a withdrawal or a timeout. No error message
    // from a model server is echoed to the browser or written into a log.
    const live = () =>
      this.items.get(key) === item &&
      running(item) &&
      item.original.expires > this.now();
    const work: Work = {
      id: item.id,
      text,
      language,
      signal: item.controller.signal,
      stage: (step) => {
        if (live()) item.original.stage = step;
      },
      finish: (q, g, v) => {
        if (!live()) return;
        item.comparison = decidePair(language, text, q, g, v);
        item.original.stage = "teacher";
      },
      fail: () => {
        if (live()) item.original.stage = "unavailable";
      },
    };
    try {
      this.send(work);
    } catch {
      work.fail();
    }
    return response({ ...item.original }, 202);
  }

  private review(language: Language, data: Record<string, unknown>) {
    const { action, id, initial, decision, checked, note, category } = data;
    const items = [...this.items.values()].filter((i) => within(i, language));
    if (action === "queue") {
      if (!fields(data, ["action"])) return invalid();
      const rows: ReviewRow[] = items
        .filter((i) => i.original.stage === "teacher")
        .map((i) => ({
          id: i.id,
          text: i.original.text,
          level: i.original.level,
          expires: i.original.expires,
          ...(i.first && i.comparison
            ? {
                initial: i.first,
                comparison: i.comparison,
                // Keep guidance behind the same independent-reading check as the drafts.
                ...(i.guidance ? { guidance: i.guidance } : {}),
                // No learner status or pre-reading response contains this field.
                ...(i.linked ? { linked: i.linked } : {}),
              }
            : {}),
        }));
      return response({ rows, processing: items.filter(running).length });
    }
    const item = items.find((i) => i.id === id);
    if (!item) return missing();
    if (!item.comparison || item.original.stage !== "teacher")
      return conflict();
    if (action === "reveal") {
      // Record a first reading before exposing the two drafts. Do not let a
      // re-submission replace an initial objection after seeing the models.
      if (!fields(data, ["action", "id", "initial"]) || !isReading(initial))
        return invalid();
      if (item.first && item.first !== initial) return conflict();
      // The first click is irreversible and cannot be changed after model
      // disclosure. Do not recalculate notes for subsequent polls/retries.
      if (!item.first) {
        item.first = initial;
        try {
          const note = privateGuidance(
            language,
            item.original.text,
            item.comparison,
          );
          if (note) item.guidance = note;
          // Both drafts stay private even if all the edits agree.
          const linked = linkedReview(
            language,
            item.original.text,
            item.comparison,
          );
          if (linked) item.linked = linked;
        } catch {
          // A technical failure never authorises release or logs private text.
          item.comparison.eligible = false;
          if (!item.comparison.flags.includes("context-unavailable"))
            item.comparison.flags.push("context-unavailable");
        }
      }
      return response({ revealed: true });
    }
    if (
      !fields(data, [
        "action",
        "id",
        "decision",
        "checked",
        "note",
        "category",
      ]) ||
      checked !== true ||
      !isDecision(decision) ||
      !isWritingCategory(category) ||
      !visibleText(note, 600)
    )
      return invalid();
    if (!item.first) return conflict();
    const pair = item.comparison;
    if (
      decision === "suggest" &&
      (!pair.eligible || item.first !== "edit" || pair.qwen?.action !== "edit")
    )
      return conflict();
    // Only the frozen candidate can be released. The browser never supplies a
    // replacement and no decision changes the original, a score or a daily goal.
    item.original.feedback = {
      decision,
      category,
      note,
      ...(decision === "suggest" && pair.qwen
        ? { suggestion: pair.qwen.replacement }
        : {}),
    };
    item.original.stage = "reviewed";
    // Remove the private note with the raw model drafts after a decision.
    delete item.guidance;
    delete item.linked;
    delete item.comparison;
    delete item.first;
    return response({ sent: true });
  }
}
