type DraftLanguage = "en" | "de";
type DraftStore = Pick<Storage, "getItem" | "setItem">;
export interface ConversationDraft {
  readonly transcript: string;
  readonly reviewRequired: boolean;
}
export const conversationDraftKey = (
  language: DraftLanguage,
  topicId: string,
) => `automaticity:v2:${language}:studio-draft:${encodeURIComponent(topicId)}`;
interface DraftRecord extends ConversationDraft {
  readonly conflictVersions: readonly ConversationDraft[];
}
const sameDraft = (a: ConversationDraft | null, b: ConversationDraft | null) =>
  a === b ||
  Boolean(
    a &&
    b &&
    a.transcript === b.transcript &&
    a.reviewRequired === b.reviewRequired,
  );
function validDraft(value: unknown): value is ConversationDraft {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof (value as ConversationDraft).transcript === "string" &&
    typeof (value as ConversationDraft).reviewRequired === "boolean"
  );
}
function parseDraft(
  bytes: string | null,
  language: DraftLanguage,
  topicId: string,
): DraftRecord | null {
  if (bytes === null) return null;
  try {
    const value: unknown = JSON.parse(bytes);
    if (!value || typeof value !== "object") return null;
    const row = value as Record<string, unknown>;
    if (
      row.version !== 1 ||
      row.language !== language ||
      row.topicId !== topicId ||
      typeof row.transcript !== "string" ||
      typeof row.reviewRequired !== "boolean"
    )
      return null;
    const versions = row.conflictVersions ?? [];
    if (!Array.isArray(versions) || !versions.every(validDraft)) return null;
    return {
      transcript: row.transcript,
      reviewRequired: row.reviewRequired,
      conflictVersions: versions.map((v) => ({
        transcript: v.transcript,
        reviewRequired: v.reviewRequired,
      })),
    };
  } catch {
    return null;
  }
}
/** فقط متن و نیاز به بازبینی بازیابی می‌شوند؛ صدا، تأیید صوت و ارزیابی به ضبط تازه منتقل نمی‌شوند. */
export function readConversationDraft(
  language: DraftLanguage,
  topicId: string,
  store: DraftStore | null,
): ConversationDraft | null {
  try {
    const row = store
      ? parseDraft(
          store.getItem(conversationDraftKey(language, topicId)),
          language,
          topicId,
        )
      : null;
    return row
      ? { transcript: row.transcript, reviewRequired: row.reviewRequired }
      : null;
  } catch {
    return null;
  }
}

export function readConversationDraftVersions(
  language: DraftLanguage,
  topicId: string,
  store: DraftStore | null,
): ConversationDraft[] {
  try {
    return store
      ? [
          ...(parseDraft(
            store.getItem(conversationDraftKey(language, topicId)),
            language,
            topicId,
          )?.conflictVersions ?? []),
        ]
      : [];
  } catch {
    return [];
  }
}
export function saveConversationDraft(
  language: DraftLanguage,
  topicId: string,
  transcript: string,
  reviewRequired: boolean,
  store: DraftStore | null,
  options?: { expected?: ConversationDraft | null; preserveCurrent?: boolean },
): boolean {
  if (!store || !topicId) return false;
  try {
    const key = conversationDraftKey(language, topicId);
    const existing = store.getItem(key);
    const current = parseDraft(existing, language, topicId);
    if (existing !== null && !current) return false;
    const next = { transcript, reviewRequired };
    const conflicts = [...(current?.conflictVersions ?? [])];
    if (
      current &&
      !sameDraft(current, next) &&
      (options?.preserveCurrent ||
        (options &&
          "expected" in options &&
          !sameDraft(current, options.expected ?? null)))
    ) {
      const previous = {
        transcript: current.transcript,
        reviewRequired: current.reviewRequired,
      };
      if (!conflicts.some((v) => sameDraft(v, previous)))
        conflicts.push(previous);
    }
    const retained = conflicts.filter((v) => !sameDraft(v, next));
    const bytes = JSON.stringify({
      version: 1,
      language,
      topicId,
      transcript,
      reviewRequired,
      ...(retained.length ? { conflictVersions: retained } : {}),
    });
    store.setItem(key, bytes);
    return store.getItem(key) === bytes;
  } catch {
    return false;
  }
}
