import { isRecord, type Language } from "./contracts";
import {
  placementResult,
  readPlacement,
  savePlacement,
  type PlacementRound,
  type PlacementState,
} from "./placement";
import type { LocalStore } from "./storage";

// One immutable key per completed check; no free text or personal identity.
// Keep the scoring/bank version with the snapshot. A future scoring revision
// must retain the version-specific validator rather than regrade old records.
export const placementAttemptPrefix = (language: Language) =>
  `automaticity:v2:${language}:placement-attempt:`;
const scoringVersion = (round: PlacementRound) =>
  round.method === "extended-v2"
    ? "extended-v2-2026-12-30"
    : round.method === "extended-v1"
      ? "extended-v1-2026-12-29"
      : "short-v1";
const roundBytes = (round: PlacementRound) =>
  JSON.stringify([round.variant, round.method ?? null, round.answers]);
const legacyId = (round: PlacementRound) =>
  `legacy-${round.variant}-${round.method ?? "short"}-${round.answers.map((x) => (x === null ? "u" : x)).join("")}`;
function snapshot(language: Language, round: PlacementRound) {
  const result = placementResult(language, round);
  if (!result) throw Error("Placement not completed");
  return {
    estimatedLevel: result.estimatedLevel,
    correct: result.correct,
    graded: result.graded,
    asked: result.rows.length,
    unknown: result.unknown.length,
    domains: result.domains ?? [],
  };
}
export interface PlacementAttempt {
  version: 1;
  language: Language;
  id: string;
  completedAt: string | null;
  scoringVersion: ReturnType<typeof scoringVersion> | "legacy-unknown";
  round: PlacementRound;
  summary: ReturnType<typeof snapshot>;
}
export function parsePlacementAttempt(
  key: string,
  raw: string,
  language: Language,
): PlacementAttempt {
  const value: unknown = JSON.parse(raw);
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 7 ||
    value.version !== 1 ||
    value.language !== language ||
    typeof value.id !== "string" ||
    key !== placementAttemptPrefix(language) + value.id ||
    !(
      value.completedAt === null ||
      (typeof value.completedAt === "string" &&
        Number.isFinite(Date.parse(value.completedAt)) &&
        new Date(value.completedAt).toISOString() === value.completedAt)
    )
  )
    throw Error("Invalid placement history");
  // Validate the archived format and numerical invariants, not today's scoring
  // thresholds. A historic snapshot is evidence of what was displayed then;
  // changing a bank must not silently rescore or hide the stored result.
  const round = value.round;
  if (
    !isRecord(round) ||
    Object.keys(round).some(
      (k) => !["variant", "method", "answers"].includes(k),
    ) ||
    (round.variant !== 0 && round.variant !== 1) ||
    (round.method !== undefined &&
      round.method !== "extended-v1" &&
      round.method !== "extended-v2") ||
    !Array.isArray(round.answers) ||
    round.answers.some((x) => x !== null && x !== 0 && x !== 1 && x !== 2)
  )
    throw Error("Invalid placement history round");
  const extended = round.method !== undefined;
  if (
    round.answers.length < (extended ? 24 : 3) ||
    round.answers.length > (extended ? 36 : 5)
  )
    throw Error("Invalid placement history length");
  const savedRound = round as unknown as PlacementRound;
  if (
    value.completedAt === null
      ? value.id !== legacyId(savedRound) ||
        value.scoringVersion !== "legacy-unknown"
      : !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(
          value.id,
        ) || value.scoringVersion !== scoringVersion(savedRound)
  )
    throw Error("Invalid placement history revision");
  const summary = value.summary;
  const count = (n: unknown): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  const asked = round.answers.length,
    unknown = round.answers.filter((x) => x === null).length;
  if (
    !isRecord(summary) ||
    Object.keys(summary).length !== 6 ||
    !count(summary.correct) ||
    summary.asked !== asked ||
    summary.unknown !== unknown ||
    summary.graded !== asked - unknown ||
    summary.correct > asked - unknown ||
    !(
      summary.estimatedLevel === null ||
      (extended &&
        ["A1", "A2", "B1", "B2", "C1", "C2"].includes(
          summary.estimatedLevel as string,
        ))
    ) ||
    !Array.isArray(summary.domains) ||
    summary.domains.length !== (extended ? 3 : 0)
  )
    throw Error("Invalid placement history evidence");
  if (extended) {
    let totalAsked = 0,
      totalKnown = 0,
      totalCorrect = 0;
    const domains = new Set<string>();
    for (const row of summary.domains) {
      if (
        !isRecord(row) ||
        Object.keys(row).length !== 4 ||
        typeof row.domain !== "string" ||
        !["grammar", "vocabulary", "reading"].includes(row.domain) ||
        domains.has(row.domain) ||
        !count(row.asked) ||
        !count(row.known) ||
        !count(row.correct) ||
        row.correct > row.known ||
        row.known > row.asked
      )
        throw Error("Invalid placement history skill evidence");
      domains.add(row.domain);
      totalAsked += row.asked;
      totalKnown += row.known;
      totalCorrect += row.correct;
    }
    if (
      totalAsked !== asked ||
      totalKnown !== asked - unknown ||
      totalCorrect !== summary.correct
    )
      throw Error("Invalid placement history totals");
  }
  return value as unknown as PlacementAttempt;
}
function makeAttempt(
  language: Language,
  round: PlacementRound,
  completedAt: string | null,
  id: string,
): PlacementAttempt {
  return {
    version: 1,
    language,
    id,
    completedAt,
    scoringVersion:
      completedAt === null ? "legacy-unknown" : scoringVersion(round),
    round,
    summary: snapshot(language, round),
  };
}
type HistoryStore = Pick<LocalStore, "getItem" | "length" | "key">;
export function readPlacementHistory(
  store: HistoryStore,
  language: Language,
  completed?: PlacementRound,
) {
  const attempts: PlacementAttempt[] = [];
  let invalid = 0;
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (!key?.startsWith(placementAttemptPrefix(language))) continue;
    try {
      const raw = store.getItem(key);
      if (raw !== null)
        attempts.push(parsePlacementAttempt(key, raw, language));
    } catch {
      invalid++;
    }
  }
  // Older saved results had no date. Show them honestly, even before a retake.
  if (
    completed &&
    !attempts.some((row) => roundBytes(row.round) === roundBytes(completed))
  )
    attempts.push(makeAttempt(language, completed, null, legacyId(completed)));
  attempts.sort(
    (a, b) =>
      (b.completedAt ?? "").localeCompare(a.completedAt ?? "") ||
      a.id.localeCompare(b.id),
  );
  return { attempts, invalid };
}
function append(
  store: Pick<LocalStore, "getItem" | "setItem">,
  attempt: PlacementAttempt,
) {
  const key = placementAttemptPrefix(attempt.language) + attempt.id,
    raw = JSON.stringify(attempt);
  parsePlacementAttempt(key, raw, attempt.language);
  const existing = store.getItem(key);
  if (existing !== null && existing !== raw)
    throw Error("Placement history conflict");
  if (existing === null) store.setItem(key, raw);
  if (store.getItem(key) !== raw) throw Error("Placement history not saved");
}
// Ein Abschluss nach einer teilweisen Speicherung braucht eine stabile
// Identitaet. Der lokale Beleg enthaelt nur die bereits gespeicherten
// Auswahlindizes und die Versuch-ID, keine freien Texte.
const completionKey = (language: Language) =>
  `automaticity:v2:${language}:placement-finalization`;
export const placementQuarantinePrefix = (language: Language) =>
  completionKey(language) + ":quarantine:";
type CompletionReceipt = {
  version: 1;
  previous: string;
  at: string;
  id: string;
};
function parseCompletionReceipt(raw: string) {
  const value: unknown = JSON.parse(raw);
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 4 ||
    value.version !== 1 ||
    typeof value.previous !== "string" ||
    typeof value.at !== "string" ||
    !Number.isFinite(Date.parse(value.at)) ||
    new Date(value.at).toISOString() !== value.at ||
    typeof value.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(
      value.id,
    )
  )
    throw Error("Invalid placement completion receipt");
  return { raw, value: value as unknown as CompletionReceipt };
}
// Beschaedigte Belege nur isolieren, wenn kein Archivabschluss zu der
// offenen Runde passen koennte. Alte und mehrdeutige Ergebnisse nie erraten.
function readCompletionReceipt(store: LocalStore, language: Language) {
  const raw = store.getItem(completionKey(language));
  if (raw === null) return null;
  try {
    return parseCompletionReceipt(raw);
  } catch {
    const current = readPlacement(store, language);
    const history = readPlacementHistory(store, language);
    const pending = current.pending;
    if (
      history.invalid ||
      (pending &&
        history.attempts.some(
          ({ round }) =>
            round.variant === pending.variant &&
            round.method === pending.method &&
            round.answers.length === pending.answers.length + 1 &&
            pending.answers.every((answer, i) => answer === round.answers[i]),
        ))
    )
      throw Error("Ambiguous damaged placement completion receipt");
    const prefix = placementQuarantinePrefix(language);
    let backup: string | null = null;
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key?.startsWith(prefix) && store.getItem(key) === raw) {
        backup = key;
        break;
      }
    }
    if (!backup) {
      backup = prefix + crypto.randomUUID();
      if (store.getItem(backup) !== null)
        throw Error("Placement quarantine collision");
      store.setItem(backup, raw);
    }
    if (
      store.getItem(backup) !== raw ||
      store.getItem(completionKey(language)) !== raw ||
      JSON.stringify(readPlacement(store, language)) !== JSON.stringify(current)
    )
      throw Error("Placement quarantine not verified");
    store.removeItem(completionKey(language));
    if (store.getItem(completionKey(language)) !== null)
      throw Error("Placement quarantine not cleared");
    return null;
  }
}
function clearCompletionReceipt(
  store: LocalStore,
  language: Language,
  raw: string,
) {
  // Der Ergebnisdatensatz ist bereits gespeichert. Eine fehlgeschlagene
  // Bereinigung darf einen erfolgreichen Abschluss nicht als Fehler melden.
  try {
    if (store.getItem(completionKey(language)) === raw)
      store.removeItem(completionKey(language));
  } catch {
    /* Beleg bleibt fuer den naechsten Zugriff erhalten. */
  }
}
export function recoverPlacementCompletion(
  store: LocalStore,
  language: Language,
): PlacementState | null {
  const current = readPlacement(store, language);
  const receipt = readCompletionReceipt(store, language);
  if (!receipt || !current.pending) return null;
  if (receipt.value.previous !== JSON.stringify(current)) return null;
  const archiveKey = placementAttemptPrefix(language) + receipt.value.id;
  const archive = store.getItem(archiveKey);
  if (archive === null) return null;
  const attempt = parsePlacementAttempt(archiveKey, archive, language);
  const { pending } = current;
  // Nur exakt diese Runde und genau ihre naechste Antwort wiederherstellen.
  if (
    attempt.completedAt !== receipt.value.at ||
    attempt.round.variant !== pending.variant ||
    attempt.round.method !== pending.method ||
    attempt.round.answers.length !== pending.answers.length + 1 ||
    pending.answers.some((answer, i) => answer !== attempt.round.answers[i])
  )
    throw Error("Placement completion receipt mismatch");
  const next: PlacementState = {
    version: 1,
    language,
    completed: attempt.round,
  };
  savePlacement(store, current, next);
  clearCompletionReceipt(store, language, receipt.raw);
  return next;
}
export function savePlacementWithHistory(
  store: LocalStore,
  previous: PlacementState,
  next: PlacementState,
  options?: { at: string; id: string },
) {
  const language = previous.language;
  if (
    JSON.stringify(previous) !== JSON.stringify(readPlacement(store, language))
  )
    throw Error("Placement changed");
  // Validate the full new state before appending any record.
  readPlacement({ getItem: () => JSON.stringify(next) }, language);
  const recovered = recoverPlacementCompletion(store, language);
  if (recovered) return recovered;
  const oldReceipt = readCompletionReceipt(store, language);
  let receiptRaw: string | null = oldReceipt?.raw ?? null;
  if (previous.completed) {
    const old = readPlacementHistory(store, language).attempts;
    if (
      !old.some(
        (row) => roundBytes(row.round) === roundBytes(previous.completed!),
      )
    )
      append(
        store,
        makeAttempt(
          language,
          previous.completed,
          null,
          legacyId(previous.completed),
        ),
      );
  }
  if (
    next.completed &&
    !next.pending &&
    (previous.pending ||
      !previous.completed ||
      roundBytes(previous.completed) !== roundBytes(next.completed))
  ) {
    let identity = options ?? {
      at: new Date().toISOString(),
      id: crypto.randomUUID(),
    };
    if (!options && previous.pending) {
      // Vor dem Archivieren sichern; auch nach Reload wird derselbe
      // Versuch fortgesetzt und nicht als zweite Historienzeile gespeichert.
      const prior = oldReceipt?.value;
      if (prior?.previous === JSON.stringify(previous)) {
        identity = { at: prior.at, id: prior.id };
      } else {
        const receipt: CompletionReceipt = {
          version: 1,
          previous: JSON.stringify(previous),
          ...identity,
        };
        receiptRaw = JSON.stringify(receipt);
        const key = completionKey(language);
        store.setItem(key, receiptRaw);
        if (store.getItem(key) !== receiptRaw)
          throw Error("Placement completion receipt not saved");
      }
    }
    append(
      store,
      makeAttempt(language, next.completed, identity.at, identity.id),
    );
  }
  // Write verified archive before replacing the current result. The history
  // survives even if storage fills before the current-state write succeeds.
  savePlacement(store, previous, next);
  if (receiptRaw) clearCompletionReceipt(store, language, receiptRaw);
  return next;
}
