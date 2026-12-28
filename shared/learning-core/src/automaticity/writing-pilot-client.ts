import { isRecord, type Language } from "./contracts";
import {
  fields,
  isDecision,
  isWritingCategory,
  isWritingLevel,
  visibleText,
  writingHost,
  type WritingFeedback,
  type WritingLevel,
} from "../writing-pilot-contract";

// An add-on to an open practice task only. No lesson checks, transcripts, stored
// learner choices, assistance flags or answers are touched by this separate action.
export function canRequestWriting(
  language: Language,
  host: string,
  level: string,
  task: { modality: string; answerPolicy: string; partition: string },
): level is WritingLevel {
  return (
    host === writingHost(language) &&
    isWritingLevel(level) &&
    task.modality === "writing" &&
    task.answerPolicy === "open" &&
    task.partition === "practice"
  );
}
export const launchUrl = (level: WritingLevel) =>
  "/writing?level=" + level + "#draft-" + crypto.randomUUID();
export function writingLink(
  level: WritingLevel,
  label: string,
  original: HTMLTextAreaElement,
) {
  const link = document.createElement("a");
  link.href = "/writing?level=" + level;
  link.className = "writing-pilot-link";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  link.addEventListener("click", () => {
    // A one-use same-origin channel keeps drafts out of URLs, history, local
    // storage and the server. No data leaves the tab until the learner clicks.
    link.href = "/writing?level=" + level;
    if (!original.value || typeof BroadcastChannel !== "function") return;
    const path = launchUrl(level),
      channel = new BroadcastChannel(path.split("#")[1]!);
    link.href = path;
    const text = original.value;
    const timer = setTimeout(() => channel.close(), 15000);
    channel.onmessage = (event) => {
      if (event.data !== "ready") return;
      channel.postMessage({ text });
      clearTimeout(timer);
      channel.close();
    };
  });
  return link;
}

// Before the human release, even an accidental extra response field must stay
// hidden. A keep or clarification cannot smuggle an edit into the learner view.
export function approvedFeedback(data: unknown): WritingFeedback | null {
  if (!isRecord(data) || data.stage !== "reviewed" || !isRecord(data.feedback))
    return null;
  const { category, decision, note, suggestion } = data.feedback;
  if (
    !isWritingCategory(category) ||
    !isDecision(decision) ||
    !visibleText(note, 600)
  )
    return null;
  if (
    !fields(data.feedback, [
      "category",
      "decision",
      "note",
      ...(decision === "suggest" ? ["suggestion"] : []),
    ])
  )
    return null;
  if (decision !== "suggest") return { decision, category, note };
  return visibleText(suggestion)
    ? { decision, category, note, suggestion }
    : null;
}
export function writingStep(stage: string): number {
  if (stage === "draft") return 1;
  if (["queued", "qwen", "gemma", "checking"].includes(stage)) return 2;
  return stage === "teacher" ? 3 : stage === "reviewed" ? 4 : 0;
}

// Eligible full-text suggestions have aligned words. Preserve every original
// space and punctuation mark and highlight the edited words using text nodes.
export function changedWords(original: string, revision: string) {
  const tokens = (text: string) =>
    text.match(/\p{L}+(?:['’]\p{L}+)*|\s+|./gu) ?? [];
  const before = tokens(original),
    after = tokens(revision);
  return after.map((value, i) => ({
    value,
    changed: before.length === after.length && value !== before[i],
  }));
}
