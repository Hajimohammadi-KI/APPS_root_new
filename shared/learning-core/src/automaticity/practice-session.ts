import { isRecord, type Language } from "./contracts";
import { sessionKey, type LocalStore } from "./storage";

export interface PracticeSession {
  version: 2;
  taskId: string;
  taskVersion: string;
  draft: string;
  /** Optional planning note, kept outside the submitted answer and assessment. */
  meaningFa?: string;
  startedAt: string;
  hintCount: number;
  solutionRevealed: boolean;
  exampleSeen: boolean;
  selfReportedAssistance: boolean;
  previousAttemptId: string | null;
  submittedId: string | null;
  audioId: string | null;
}

/** A failed task switch must not leave the resume entry on the new question. */
export function persistPracticeSession(
  storage: Pick<LocalStore, "getItem" | "setItem" | "removeItem">,
  language: Language,
  session: PracticeSession,
): void {
  const key = sessionKey(language);
  const taskKey = `${key}:task:${encodeURIComponent(session.taskId)}`;
  const bytes = JSON.stringify(session);
  const previous = storage.getItem(key);
  if (previous !== bytes) storage.setItem(key, bytes);
  if (storage.getItem(key) !== bytes) throw new Error("Draft was not saved");
  try {
    if (storage.getItem(taskKey) !== bytes) storage.setItem(taskKey, bytes);
    if (storage.getItem(taskKey) !== bytes)
      throw new Error("Draft was not saved");
  } catch (error) {
    // localStorage has no multi-key transaction. Only undo our own write,
    // never a more recent change received from another tab.
    if (previous !== bytes && storage.getItem(key) === bytes) {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    }
    throw error;
  }
}

type SessionState = Pick<PracticeSession, "draft" | "submittedId" | "audioId"> &
  Partial<
    Pick<
      PracticeSession,
      | "meaningFa"
      | "hintCount"
      | "solutionRevealed"
      | "exampleSeen"
      | "selfReportedAssistance"
    >
  >;

/** True only for text containing at least one letter or number; format controls are not answers. */
export const hasMeaningfulPracticeResponse = (value: string): boolean =>
  /[\p{L}\p{N}]/u.test(value);

/** Help is part of an attempt even before the learner starts writing. */
export function hasUnfinishedPractice(session: SessionState): boolean {
  return (
    !session.submittedId &&
    !!(
      session.draft.trim() ||
      session.meaningFa?.trim() ||
      session.audioId ||
      (session.hintCount ?? 0) > 0 ||
      session.solutionRevealed ||
      session.exampleSeen ||
      session.selfReportedAssistance
    )
  );
}

/** Describe only the evidence actually restored; timing remains unavailable. */
export function practiceResumeNotice(
  session: SessionState,
  language: "fa" | "en" | "de",
): string {
  const kind = session.draft.trim()
    ? "draft"
    : hasUnfinishedPractice(session)
      ? "attempt"
      : "empty";
  const messages = {
    fa: {
      draft:
        "پیش‌نویس پاسخ بازگردانده شد. زمان‌سنجی این تلاش قطع‌شده در دسترس نیست.",
      attempt:
        "اطلاعات تلاش قبلی بازگردانده شد. زمان‌سنجی این تلاش قطع‌شده در دسترس نیست.",
      empty:
        "این سؤال قبلاً باز شده بود؛ پاسخ نوشتاری برای بازیابی وجود نداشت. زمان‌سنجی این تلاش در دسترس نیست.",
    },
    en: {
      draft:
        "Your draft was restored. Timing is unavailable for this interrupted attempt.",
      attempt:
        "The previous attempt information was restored. Timing is unavailable for this interrupted attempt.",
      empty:
        "You opened this question before. No written draft was restored; timing is unavailable for this attempt.",
    },
    de: {
      draft:
        "Dein Entwurf wurde wiederhergestellt. Für diesen unterbrochenen Versuch ist keine Zeitmessung verfügbar.",
      attempt:
        "Die Angaben zum vorherigen Versuch wurden wiederhergestellt. Für diesen unterbrochenen Versuch ist keine Zeitmessung verfügbar.",
      empty:
        "Diese Frage war bereits geöffnet. Es wurde kein schriftlicher Entwurf wiederhergestellt; eine Zeitmessung ist nicht verfügbar.",
    },
  } as const;
  return messages[language][kind];
}

export function shouldResumeSavedPractice(
  session: SessionState,
  context: "general" | "explicit_task" | "review",
  paused = false,
): boolean {
  return context !== "general" || paused || hasUnfinishedPractice(session);
}

/** Invalid stored data is reported, never silently replaced with an empty answer. */
export function parseSavedPracticeSession(
  raw: string | null,
): PracticeSession | null {
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("unreadable_session");
  }
  if (
    !isRecord(parsed) ||
    parsed.version !== 2 ||
    typeof parsed.taskId !== "string" ||
    !parsed.taskId ||
    typeof parsed.taskVersion !== "string" ||
    !parsed.taskVersion ||
    typeof parsed.draft !== "string" ||
    ("meaningFa" in parsed && typeof parsed.meaningFa !== "string") ||
    typeof parsed.startedAt !== "string" ||
    !Number.isFinite(Date.parse(parsed.startedAt)) ||
    !Number.isSafeInteger(parsed.hintCount) ||
    (parsed.hintCount as number) < 0 ||
    ["solutionRevealed", "exampleSeen", "selfReportedAssistance"].some(
      (key) => typeof parsed[key] !== "boolean",
    ) ||
    ["submittedId", "previousAttemptId", "audioId"].some(
      (key) => parsed[key] !== null && typeof parsed[key] !== "string",
    )
  )
    throw new Error("invalid_session");
  return parsed as unknown as PracticeSession;
}

/** A task switch resumes unfinished work; an explicit different repair starts separately. */
export function preparePracticeSession(
  task: { id: string; version: string },
  saved: PracticeSession | null,
  startedAt: string,
  previousAttemptId: string | null = null,
): {
  session: PracticeSession;
  resumed: boolean;
  archive: PracticeSession | null;
} {
  if (
    saved &&
    hasUnfinishedPractice(saved) &&
    saved.taskId === task.id &&
    saved.taskVersion === task.version &&
    (previousAttemptId === null ||
      previousAttemptId === saved.previousAttemptId)
  )
    return { session: { ...saved }, resumed: true, archive: null };
  return {
    session: {
      version: 2,
      taskId: task.id,
      taskVersion: task.version,
      draft: "",
      startedAt,
      hintCount: 0,
      solutionRevealed: false,
      exampleSeen: false,
      selfReportedAssistance: false,
      previousAttemptId,
      submittedId: null,
      audioId: null,
    },
    resumed: false,
    archive: saved && hasUnfinishedPractice(saved) ? saved : null,
  };
}
