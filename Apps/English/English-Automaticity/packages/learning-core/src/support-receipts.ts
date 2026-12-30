import type { FeedbackCategory } from "./feedback";
export type ReceiptLang = "en" | "de";
export type ReceiptStatus =
  "pending" | "new" | "in_progress" | "resolved" | "withdrawn";
export type SupportReceipt = {
  id: string;
  token: string;
  status: ReceiptStatus;
  reply?: string;
  updatedAt?: string;
  fingerprint?: string;
  page?: string;
  release?: string;
  attemptId?: string;
  attemptUntil?: number;
};
type StorageLike = Pick<Storage, "getItem" | "setItem">;
type Payload = {
  category: FeedbackCategory;
  message: string;
  attachment?: { mime: string; base64: string };
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/u,
  hashPattern = /^[0-9a-f]{64}$/u;
const states = new Set<ReceiptStatus>([
  "pending",
  "new",
  "in_progress",
  "resolved",
  "withdrawn",
]);
const leaseMs = 30_000;
export const RECEIPT_LIMIT = 100;
export const supportReceiptKey = (lang: ReceiptLang) =>
  "automaticity:support-inbox:v1:" + lang;
export function supportBase64(bytes: Uint8Array) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x4000)
    out += String.fromCharCode(...bytes.subarray(i, i + 0x4000));
  return btoa(out);
}
export function createSupportToken() {
  return supportBase64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}
export function readSupportReceipts(
  storage: StorageLike,
  lang: ReceiptLang,
): SupportReceipt[] {
  const raw = storage.getItem(supportReceiptKey(lang));
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    parsed.length > RECEIPT_LIMIT ||
    parsed.some(
      (r) =>
        !r ||
        !uuid.test(r.id) ||
        !tokenPattern.test(r.token) ||
        !states.has(r.status) ||
        (r.reply !== undefined &&
          (typeof r.reply !== "string" || r.reply.length > 1500)) ||
        (r.updatedAt !== undefined && typeof r.updatedAt !== "string") ||
        (r.fingerprint !== undefined &&
          (!hashPattern.test(r.fingerprint) ||
            typeof r.page !== "string" ||
            typeof r.release !== "string")) ||
        (r.attemptId !== undefined &&
          (!uuid.test(r.attemptId) || !Number.isFinite(r.attemptUntil))),
    ) ||
    new Set(parsed.map((r) => r.id)).size !== parsed.length
  )
    throw Error("receipt_storage");
  return parsed;
}
function persist(
  storage: StorageLike,
  lang: ReceiptLang,
  items: SupportReceipt[],
) {
  const bytes = JSON.stringify(items);
  storage.setItem(supportReceiptKey(lang), bytes);
  if (storage.getItem(supportReceiptKey(lang)) !== bytes)
    throw Error("receipt_storage");
  return items;
}
export function supportReceiptSalt(
  storage: StorageLike,
  lang: ReceiptLang,
): string {
  const key = supportReceiptKey(lang) + ":salt";
  const old = storage.getItem(key);
  if (old && tokenPattern.test(old)) return old;
  if (old !== null) throw Error("receipt_storage");
  const salt = createSupportToken();
  storage.setItem(key, salt);
  if (storage.getItem(key) !== salt) throw Error("receipt_storage");
  return salt;
}
// Nur ein gesalzener Fingerabdruck wird lokal gespeichert, niemals Nachricht oder Bild.
// Für einen Wiederholungsversuch bleiben ursprünglicher Seitenpfad und Version erhalten.
export async function supportFingerprint(
  salt: string,
  payload: Payload,
): Promise<string> {
  if (!tokenPattern.test(salt)) throw Error("receipt_storage");
  const bytes = new TextEncoder().encode(
    JSON.stringify([
      salt,
      payload.category,
      payload.message.trim(),
      payload.attachment?.mime ?? "",
      payload.attachment?.base64 ?? "",
    ]),
  );
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export function beginSupportReceipt(
  storage: StorageLike,
  lang: ReceiptLang,
  fingerprint: string,
  page: string,
  release: string,
  now = Date.now(),
) {
  if (!hashPattern.test(fingerprint)) throw Error("receipt_storage");
  const items = readSupportReceipts(storage, lang);
  let receipt = items.find(
    (r) => r.fingerprint === fingerprint && r.status !== "withdrawn",
  );
  if (receipt && receipt.attemptUntil && receipt.attemptUntil > now)
    return { kind: "busy" as const, receipt, items };
  if (receipt && receipt.status !== "pending")
    return { kind: "already" as const, receipt, items };
  if (!receipt) {
    if (items.length >= RECEIPT_LIMIT) throw Error("receipt_capacity");
    receipt = {
      id: crypto.randomUUID(),
      token: createSupportToken(),
      status: "pending",
      fingerprint,
      page,
      release,
    };
  }
  receipt = {
    ...receipt,
    attemptId: crypto.randomUUID(),
    attemptUntil: now + leaseMs,
  };
  return {
    kind: "send" as const,
    receipt,
    items: persist(storage, lang, [
      receipt,
      ...items.filter((r) => r.id !== receipt!.id),
    ]),
  };
}
// Eine Antwort aus einem alten Tab darf weder eine aktuelle Antwort überschreiben noch eine
// inzwischen zurückgezogene oder lokal entfernte Quittung wieder anlegen.
export function finishSupportAttempt(
  storage: StorageLike,
  lang: ReceiptLang,
  r: SupportReceipt,
  successStatus?: ReceiptStatus,
) {
  const items = readSupportReceipts(storage, lang),
    old = items.find((x) => x.id === r.id);
  if (!old || old.attemptId !== r.attemptId) return items;
  const { attemptId: _, attemptUntil: __, ...rest } = old;
  const next = {
    ...rest,
    status:
      successStatus && old.status === "pending" ? successStatus : old.status,
  };
  return persist(
    storage,
    lang,
    items.map((x) => (x.id === r.id ? next : x)),
  );
}
export function applySupportStatus(
  storage: StorageLike,
  lang: ReceiptLang,
  id: string,
  status: ReceiptStatus,
  reply?: string,
  updatedAt?: string,
) {
  const items = readSupportReceipts(storage, lang),
    old = items.find((x) => x.id === id);
  if (!old || old.status === "withdrawn" || !states.has(status)) return items;
  if (
    updatedAt &&
    old.updatedAt &&
    Date.parse(updatedAt) < Date.parse(old.updatedAt)
  )
    return items;
  const next: SupportReceipt = {
    ...old,
    status,
    ...(reply !== undefined ? { reply } : {}),
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
  return persist(
    storage,
    lang,
    items.map((r) => (r.id === id ? next : r)),
  );
}
export function beginSupportWithdrawal(
  storage: StorageLike,
  lang: ReceiptLang,
  id: string,
  now = Date.now(),
) {
  const items = readSupportReceipts(storage, lang),
    receipt = items.find((r) => r.id === id);
  if (
    !receipt ||
    receipt.status === "withdrawn" ||
    (receipt.attemptUntil ?? 0) > now
  )
    throw Error("receipt_busy");
  const next = {
    ...receipt,
    attemptId: crypto.randomUUID(),
    attemptUntil: now + leaseMs,
  };
  return {
    receipt: next,
    items: persist(
      storage,
      lang,
      items.map((r) => (r.id === id ? next : r)),
    ),
  };
}
export function finishSupportWithdrawal(
  storage: StorageLike,
  lang: ReceiptLang,
  r: SupportReceipt,
  success: boolean,
) {
  const items = readSupportReceipts(storage, lang),
    old = items.find((x) => x.id === r.id);
  if (!old || old.attemptId !== r.attemptId) return items;
  const { attemptId: _, attemptUntil: __, ...rest } = old;
  const next = success
    ? { id: rest.id, token: rest.token, status: "withdrawn" as const }
    : rest;
  return persist(
    storage,
    lang,
    items.map((x) => (x.id === r.id ? next : x)),
  );
}
export function clearWithdrawnSupportReceipts(
  storage: StorageLike,
  lang: ReceiptLang,
) {
  return persist(
    storage,
    lang,
    readSupportReceipts(storage, lang).filter((r) => r.status !== "withdrawn"),
  );
}
// Eine gemeinsame IDB-Transaktion in allen Tabs (auch ohne Web Locks); nur
// synchroner LocalStorage-Mutex, kein Berichtstext in der Datenbank.
export async function withSupportReceiptLock<T>(
  operation: () => T,
): Promise<T> {
  if (typeof indexedDB === "undefined") throw Error("receipt_storage");
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(
      "automaticity-support-receipt-coordination-v1",
      1,
    );
    let failed = false;
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("mutex"))
        req.result.createObjectStore("mutex");
    };
    req.onerror = () => {
      failed = true;
      reject(Error("receipt_storage"));
    };
    req.onblocked = () => {
      failed = true;
      reject(Error("receipt_storage"));
    };
    req.onsuccess = () => {
      if (failed) req.result.close();
      else resolve(req.result);
    };
  });
  db.onversionchange = () => db.close();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("mutex", "readwrite");
      let result: T;
      tx.objectStore("mutex").get("receipts").onsuccess = () => {
        try {
          result = operation();
        } catch (error) {
          reject(error);
          try {
            tx.abort();
          } catch {
            /* Bereits abgeschlossen. */
          }
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(Error("receipt_storage"));
      tx.onabort = () => reject(Error("receipt_storage"));
    });
  } finally {
    db.close();
  }
}
