type DraftLanguage = "en" | "de";
type DraftStore = Pick<Storage, "getItem" | "setItem">;
interface ConversationDraft {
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
): boolean {
  if (!store || !topicId) return false;
  try {
    const key = conversationDraftKey(language, topicId);
    const existing = store.getItem(key);
    if (existing !== null && !parseDraft(existing, language, topicId))
      return false;
    const bytes = JSON.stringify({
      version: 1,
      language,
      topicId,
      transcript,
      reviewRequired,
    });
    store.setItem(key, bytes);
    return store.getItem(key) === bytes;
  } catch {
    return false;
  }
}
