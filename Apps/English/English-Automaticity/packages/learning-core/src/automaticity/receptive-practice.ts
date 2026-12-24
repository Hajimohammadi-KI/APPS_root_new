type Store = Pick<Storage, "getItem" | "setItem">;
type Language = "en" | "de";
export interface ReceptiveQuestion {
  readonly language: Language;
  readonly id: string;
  readonly revision: string;
  readonly title: string;
  readonly destination: string;
  readonly prompt: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly correctId: string;
}
export interface ReceptivePractice {
  readonly question: ReceptiveQuestion;
  readonly selectedId: string;
  readonly attempts: readonly {
    readonly selectedId: string;
    readonly at: number;
  }[];
  readonly dueAt: number | null;
  /** اختیاری است تا دفترهای قدیمی بدون تغییر خوانده شوند. */
  readonly reviewStage?: number;
}
const key = (language: Language) =>
  `automaticity:v1:${language}:receptive-practice`;
const identity = (q: ReceptiveQuestion) =>
  JSON.stringify([q.id, q.revision, q.prompt, q.options, q.correctId]);
export const receptiveQuestionIdentity = identity;

export function loadReceptiveRecords(
  access: () => Store,
  language: Language,
): { available: boolean; records: ReceptivePractice[] } {
  try {
    const records = parse(access().getItem(key(language)), language);
    return records
      ? { available: true, records }
      : { available: false, records: [] };
  } catch {
    return { available: false, records: [] };
  }
}

function validQuestion(value: unknown): value is ReceptiveQuestion {
  if (!value || typeof value !== "object") return false;
  const q = value as Record<string, unknown>;
  return (
    (q.language === "en" || q.language === "de") &&
    ["id", "revision", "title", "destination", "prompt", "correctId"].every(
      (k) => typeof q[k] === "string" && (q[k] as string).length > 0,
    ) &&
    /^\/(?!\/)/u.test(String(q.destination)) &&
    !/[\\\u0000-\u001f]/u.test(String(q.destination)) &&
    Array.isArray(q.options) &&
    q.options.length >= 2 &&
    q.options.every(
      (o: unknown) =>
        !!o &&
        typeof o === "object" &&
        typeof (o as Record<string, unknown>).id === "string" &&
        typeof (o as Record<string, unknown>).label === "string",
    ) &&
    new Set(q.options.map((o) => o.id)).size === q.options.length &&
    q.options.some((o) => o.id === q.correctId)
  );
}
export function receptiveOutcome(
  question: ReceptiveQuestion,
  selectedId: string,
): "unanswered" | "try_again" | "correct" {
  if (!question.options.some((o) => o.id === selectedId)) return "unanswered";
  return selectedId === question.correctId ? "correct" : "try_again";
}
function parse(
  bytes: string | null,
  language: Language,
): ReceptivePractice[] | null {
  if (bytes === null) return [];
  try {
    const value: unknown = JSON.parse(bytes);
    if (!value || typeof value !== "object") return null;
    const journal = value as Record<string, unknown>;
    if (journal.version !== 1 || !Array.isArray(journal.records)) return null;
    if (
      !journal.records.every((value: unknown) => {
        if (!value || typeof value !== "object") return false;
        const row = value as Record<string, unknown>;
        if (
          !validQuestion(row.question) ||
          row.question.language !== language ||
          typeof row.selectedId !== "string" ||
          receptiveOutcome(row.question, row.selectedId) === "unanswered" ||
          !Array.isArray(row.attempts) ||
          (row.reviewStage !== undefined &&
            (!Number.isInteger(row.reviewStage) ||
              (row.reviewStage as number) < 0 ||
              (row.reviewStage as number) > 5 ||
              row.attempts.length === 0 ||
              row.dueAt === null)) ||
          (row.dueAt !== null &&
            (typeof row.dueAt !== "number" || !Number.isFinite(row.dueAt)))
        )
          return false;
        const q = row.question;
        return row.attempts.every((value: unknown) => {
          if (!value || typeof value !== "object") return false;
          const a = value as Record<string, unknown>;
          return (
            typeof a.selectedId === "string" &&
            receptiveOutcome(q, a.selectedId) !== "unanswered" &&
            typeof a.at === "number" &&
            Number.isFinite(a.at)
          );
        });
      })
    )
      return null;
    return journal.records as ReceptivePractice[];
  } catch {
    return null;
  }
}
export function listReceptivePractice(
  store: Store,
  language: Language,
): ReceptivePractice[] {
  try {
    return parse(store.getItem(key(language)), language) ?? [];
  } catch {
    return [];
  }
}
export function readReceptivePractice(
  store: Store,
  question: ReceptiveQuestion,
): ReceptivePractice | null {
  return (
    listReceptivePractice(store, question.language).find(
      (r) => identity(r.question) === identity(question),
    ) ?? null
  );
}
export function receptiveDue(record: ReceptivePractice, now: number): boolean {
  return (
    record.attempts.length > 0 && record.dueAt !== null && record.dueAt <= now
  );
}
/** Choice changes are explicit; checked attempts remain append-only and never imply mastery. */
export function saveReceptiveChoice(
  store: Store,
  question: ReceptiveQuestion,
  selectedId: string,
  now: number,
  checked: boolean,
): boolean {
  if (
    !validQuestion(question) ||
    !Number.isFinite(now) ||
    receptiveOutcome(question, selectedId) === "unanswered"
  )
    return false;
  try {
    const records = parse(
      store.getItem(key(question.language)),
      question.language,
    );
    if (!records) return false;
    const previous = records.find(
      (r) => identity(r.question) === identity(question),
    );
    const attempts = checked
      ? [...(previous?.attempts ?? []), { selectedId, at: now }]
      : (previous?.attempts ?? []);
    let dueAt = previous?.dueAt ?? null;
    let reviewStage = previous?.reviewStage;
    if (checked) {
      if (receptiveOutcome(question, selectedId) !== "correct") {
        reviewStage = 0;
        dueAt = now;
      } else if (
        reviewStage !== undefined &&
        reviewStage > 0 &&
        dueAt !== null &&
        now < dueAt
      ) {
        // تکرار زودهنگام، فاصلهٔ بعدی را جلو نمی‌اندازد و موعد قبلی را تغییر نمی‌دهد.
      } else {
        reviewStage = reviewStage ? Math.min(reviewStage + 1, 5) : 1;
        const days = [0, 1, 3, 7, 14, 30][reviewStage]!;
        dueAt = now + days * 86400000;
      }
    }
    const record: ReceptivePractice = {
      question,
      selectedId,
      attempts,
      dueAt,
      ...(reviewStage === undefined ? {} : { reviewStage }),
    };
    const bytes = JSON.stringify({
      version: 1,
      records: [
        ...records.filter((r) => identity(r.question) !== identity(question)),
        record,
      ],
    });
    store.setItem(key(question.language), bytes);
    return store.getItem(key(question.language)) === bytes;
  } catch {
    return false;
  }
}
