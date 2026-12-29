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
function parseDraft(
  bytes: string | null,
  language: DraftLanguage,
  topicId: string,
): ConversationDraft | null {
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
    return { transcript: row.transcript, reviewRequired: row.reviewRequired };
  } catch {
    return null;
  }
}
function sameDraft(a: ConversationDraft | null, b: ConversationDraft | null) {
  return a === null || b === null
    ? a === b
    : a.transcript === b.transcript && a.reviewRequired === b.reviewRequired;
}
function versionsFrom(bytes: string | null): ConversationDraft[] | null {
  if (bytes === null) return [];
  try {
    const row = JSON.parse(bytes);
    if (row.conflictVersions === undefined) return [];
    if (
      !Array.isArray(row.conflictVersions) ||
      !row.conflictVersions.every(
        (v: unknown) =>
          v &&
          typeof v === "object" &&
          typeof (v as ConversationDraft).transcript === "string" &&
          typeof (v as ConversationDraft).reviewRequired === "boolean",
      )
    )
      return null;
    return row.conflictVersions.map((v: ConversationDraft) => ({
      transcript: v.transcript,
      reviewRequired: v.reviewRequired,
    }));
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
      ? (versionsFrom(store.getItem(conversationDraftKey(language, topicId))) ??
          [])
      : [];
  } catch {
    return [];
  }
}
/** فقط متن و نیاز به بازبینی بازیابی می‌شوند؛ صدا، تأیید صوت و ارزیابی به ضبط تازه منتقل نمی‌شوند. */
export function readConversationDraft(
  language: DraftLanguage,
  topicId: string,
  store: DraftStore | null,
): ConversationDraft | null {
  try {
    return store
      ? parseDraft(
          store.getItem(conversationDraftKey(language, topicId)),
          language,
          topicId,
        )
      : null;
  } catch {
    return null;
  }
}
/** نوشتن هم‌زمان با ویرایش انجام می‌شود تا خروج صفحه پیش‌نویس را از بین نبرد.
 * دادهٔ ناخوانا حفظ می‌شود؛ شکست ذخیره‌سازی با false به رابط گزارش می‌شود. */
export function saveConversationDraft(
  language: DraftLanguage,
  topicId: string,
  transcript: string,
  reviewRequired: boolean,
  store: DraftStore | null,
  options?: { expected: ConversationDraft | null; preserveCurrent?: boolean },
): boolean {
  if (!store || !topicId) return false;
  try {
    const key = conversationDraftKey(language, topicId);
    const existing = store.getItem(key);
    const current = parseDraft(existing, language, topicId);
    const conflicts = versionsFrom(existing);
    if ((existing !== null && !current) || conflicts === null) return false;
    const next = { transcript, reviewRequired };
    if (
      current &&
      options &&
      (options.preserveCurrent || !sameDraft(current, options.expected)) &&
      !sameDraft(current, next) &&
      !conflicts.some((v) => sameDraft(v, current))
    )
      conflicts.push(current);
    const bytes = JSON.stringify({
      version: 1,
      language,
      topicId,
      transcript,
      reviewRequired,
      ...(conflicts.length ? { conflictVersions: conflicts } : {}),
    });
    store.setItem(key, bytes);
    return store.getItem(key) === bytes;
  } catch {
    return false;
  }
}
