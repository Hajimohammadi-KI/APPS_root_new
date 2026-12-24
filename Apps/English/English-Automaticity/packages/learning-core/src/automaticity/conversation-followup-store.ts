type Language = "en" | "de";
type Store = Pick<Storage, "getItem" | "setItem">;
export interface FollowupDraft {
  readonly context: string;
  readonly prompt: string;
  readonly answer: string;
  readonly updatedAt: number;
}
interface Journal {
  version: 1;
  language: Language;
  topicId: string;
  entries: FollowupDraft[];
}
const key = (language: Language, topicId: string) =>
  `automaticity:v3:${language}:followups:${encodeURIComponent(topicId)}`;
// A failed disk write must not discard answers while this page remains open.
const pending = new WeakMap<Store, Map<string, FollowupDraft[]>>();
const entryKey = (entry: Pick<FollowupDraft, "context" | "prompt">) =>
  JSON.stringify([entry.context, entry.prompt]);

/** Exact preceding text binds each answer; a changed context never reuses it. */
export function followupContext(
  transcript: string,
  previous: readonly Pick<FollowupDraft, "prompt" | "answer">[],
): string {
  return JSON.stringify([
    transcript,
    previous.map(({ prompt, answer }) => [prompt, answer]),
  ]);
}

function parse(
  bytes: string | null,
  language: Language,
  topicId: string,
): Journal | null {
  if (bytes === null) return { version: 1, language, topicId, entries: [] };
  try {
    const row: unknown = JSON.parse(bytes);
    if (!row || typeof row !== "object") return null;
    const value = row as Record<string, unknown>;
    if (
      value.version !== 1 ||
      value.language !== language ||
      value.topicId !== topicId ||
      !Array.isArray(value.entries)
    )
      return null;
    if (
      !value.entries.every((entry: unknown) => {
        if (!entry || typeof entry !== "object") return false;
        const e = entry as Record<string, unknown>;
        return (
          typeof e.context === "string" &&
          typeof e.prompt === "string" &&
          typeof e.answer === "string" &&
          typeof e.updatedAt === "number" &&
          Number.isFinite(e.updatedAt)
        );
      })
    )
      return null;
    return value as unknown as Journal;
  } catch {
    return null;
  }
}

export function listFollowupDrafts(
  store: Store,
  language: Language,
  topicId: string,
): FollowupDraft[] {
  let saved: FollowupDraft[] = [];
  try {
    saved =
      parse(store.getItem(key(language, topicId)), language, topicId)
        ?.entries ?? [];
  } catch {
    /* Retain the in-memory copy. */
  }
  const merged = new Map(saved.map((entry) => [entryKey(entry), entry]));
  for (const entry of pending.get(store)?.get(key(language, topicId)) ?? [])
    if (
      !merged.has(entryKey(entry)) ||
      merged.get(entryKey(entry))!.updatedAt <= entry.updatedAt
    )
      merged.set(entryKey(entry), entry);
  return [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function readFollowupDraft(
  store: Store,
  language: Language,
  topicId: string,
  context: string,
  prompt: string,
): string {
  return (
    listFollowupDrafts(store, language, topicId).find(
      (entry) => entry.context === context && entry.prompt === prompt,
    )?.answer ?? ""
  );
}

interface RoundJournal {
  readonly version: 1;
  readonly language: Language;
  readonly topicId: string;
  readonly entries: {
    readonly context: string;
    readonly roundId: string;
    readonly seed: string;
  }[];
}
const roundKey = (language: Language, topicId: string) =>
  `automaticity:v3:${language}:followup-rounds:${encodeURIComponent(topicId)}`;

function parseRounds(
  bytes: string | null,
  language: Language,
  topicId: string,
): RoundJournal | null {
  if (bytes === null) return { version: 1, language, topicId, entries: [] };
  try {
    const value: unknown = JSON.parse(bytes);
    if (!value || typeof value !== "object") return null;
    const row = value as Record<string, unknown>;
    if (
      row.version !== 1 ||
      row.language !== language ||
      row.topicId !== topicId ||
      !Array.isArray(row.entries)
    )
      return null;
    const contexts = new Set<string>();
    for (const entry of row.entries as unknown[]) {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      if (
        typeof item.context !== "string" ||
        !item.context ||
        typeof item.roundId !== "string" ||
        !/^[a-z0-9-]{1,100}$/iu.test(item.roundId) ||
        typeof item.seed !== "string" ||
        item.seed.length > 5000 ||
        contexts.has(item.context)
      )
        return null;
      contexts.add(item.context);
    }
    return row as unknown as RoundJournal;
  } catch {
    return null;
  }
}

/** تنها انتخاب صریح زبان‌آموز دور تازه را برای همان موضوع و متن فعال می‌کند. */
export function readFollowupRound(
  store: Store,
  language: Language,
  topicId: string,
  context: string,
): { roundId: string; seed: string } | null {
  try {
    const entry = parseRounds(
      store.getItem(roundKey(language, topicId)),
      language,
      topicId,
    )?.entries.find((item) => item.context === context);
    return entry ? { roundId: entry.roundId, seed: entry.seed } : null;
  } catch {
    return null;
  }
}

export function saveFollowupRound(
  store: Store,
  language: Language,
  topicId: string,
  context: string,
  roundId: string,
  seed: string,
): boolean {
  if (
    !topicId ||
    !context ||
    context.length > 30000 ||
    !/^[a-z0-9-]{1,100}$/iu.test(roundId) ||
    !seed.trim() ||
    seed.length > 5000
  )
    return false;
  try {
    const storageKey = roundKey(language, topicId);
    const journal = parseRounds(store.getItem(storageKey), language, topicId);
    if (!journal) return false;
    const entries = [
      ...journal.entries.filter((entry) => entry.context !== context),
      { context, roundId, seed },
    ];
    const bytes = JSON.stringify({ ...journal, entries });
    store.setItem(storageKey, bytes);
    return store.getItem(storageKey) === bytes;
  } catch {
    return false;
  }
}

/** Only an explicit edit replaces an answer to the same question in the same context. */
export function saveFollowupDraft(
  store: Store,
  language: Language,
  topicId: string,
  context: string,
  prompt: string,
  answer: string,
  updatedAt: number,
): boolean {
  if (!topicId || !prompt || !Number.isFinite(updatedAt)) return false;
  const storageKey = key(language, topicId);
  const entry = { context, prompt, answer, updatedAt };
  const memory = pending.get(store) ?? new Map<string, FollowupDraft[]>();
  memory.set(storageKey, [
    ...(memory.get(storageKey) ?? []).filter(
      (e) => entryKey(e) !== entryKey(entry),
    ),
    entry,
  ]);
  pending.set(store, memory);
  try {
    const journal = parse(store.getItem(storageKey), language, topicId);
    if (!journal) return false;
    const merged = new Map(
      journal.entries.map((saved) => [entryKey(saved), saved]),
    );
    for (const waiting of memory.get(storageKey) ?? []) {
      const saved = merged.get(entryKey(waiting));
      if (!saved || waiting.updatedAt >= saved.updatedAt)
        merged.set(entryKey(waiting), waiting);
    }
    // This call is an explicit edit; other pending entries respect newer disk choices.
    merged.set(entryKey(entry), entry);
    const entries = [...merged.values()];
    const bytes = JSON.stringify({ ...journal, entries });
    store.setItem(storageKey, bytes);
    const written = store.getItem(storageKey) === bytes;
    if (written) memory.delete(storageKey);
    return written;
  } catch {
    return false;
  }
}
