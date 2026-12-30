import { expect, test } from "bun:test";
import {
  readSupportReceipts,
  supportReceiptKey,
  supportReceiptSalt,
  supportFingerprint,
  beginSupportReceipt,
  finishSupportAttempt,
  applySupportStatus,
  beginSupportWithdrawal,
  finishSupportWithdrawal,
  clearWithdrawnSupportReceipts,
  RECEIPT_LIMIT,
  type SupportReceipt,
} from "./support-receipts";
const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
  };
};
const payload = { category: "bug" as const, message: "Synthetische Meldung" };
test("Verlorene Antwort und erneuter Start verwenden dieselbe Quittung", async () => {
  const s = memory(),
    salt = supportReceiptSalt(s, "en"),
    hash = await supportFingerprint(salt, payload);
  const a = beginSupportReceipt(s, "en", hash, "/grammar", "v16", 1000);
  expect(a.kind).toBe("send");
  expect(beginSupportReceipt(s, "en", hash, "/support", "v17", 1001).kind).toBe(
    "busy",
  );
  finishSupportAttempt(s, "en", a.receipt);
  const b = beginSupportReceipt(s, "en", hash, "/support", "v17", 2000);
  expect(b.kind).toBe("send");
  expect(b.receipt.id).toBe(a.receipt.id);
  expect([b.receipt.page, b.receipt.release]).toEqual(["/grammar", "v16"]);
  expect(readSupportReceipts(s, "en")).toHaveLength(1);
  expect(s.getItem(supportReceiptKey("en"))).not.toContain(payload.message);
  finishSupportAttempt(s, "en", b.receipt, "new");
  expect(beginSupportReceipt(s, "en", hash, "/support", "v17", 3000).kind).toBe(
    "already",
  );
});
test("Andere Nachricht, Kategorie oder Bild sind getrennte Versuche", async () => {
  const s = memory(),
    salt = supportReceiptSalt(s, "de");
  const hashes = await Promise.all(
    [
      payload,
      { ...payload, message: "Anderer Text" },
      { ...payload, category: "question" as const },
      { ...payload, attachment: { mime: "image/png", base64: "abc" } },
    ].map((p) => supportFingerprint(salt, p)),
  );
  expect(new Set(hashes).size).toBe(4);
  expect(
    await supportFingerprint(supportReceiptSalt(s, "en"), payload),
  ).not.toBe(hashes[0]);
  for (const h of hashes)
    expect(beginSupportReceipt(s, "de", h, "/support", "v16").kind).toBe(
      "send",
    );
  expect(readSupportReceipts(s, "de")).toHaveLength(4);
});
test("Kapazität: nur zurückgezogene Quittungen ausdrücklich entfernen", () => {
  const s = memory(),
    items: SupportReceipt[] = Array.from({ length: RECEIPT_LIMIT }, (_, i) => ({
      id: "13ee534a-1300-4bdb-bc21-" + String(i).padStart(12, "0"),
      token: "A".repeat(43),
      status: i < 2 ? "new" : "withdrawn",
    }));
  s.setItem(supportReceiptKey("en"), JSON.stringify(items));
  expect(() =>
    beginSupportReceipt(s, "en", "a".repeat(64), "/support", "v16"),
  ).toThrow("receipt_capacity");
  expect(readSupportReceipts(s, "en")).toHaveLength(100);
  expect(clearWithdrawnSupportReceipts(s, "en")).toEqual(items.slice(0, 2));
  expect(
    beginSupportReceipt(s, "en", "a".repeat(64), "/support", "v16").kind,
  ).toBe("send");
  expect(readSupportReceipts(s, "en")).toHaveLength(3);
});
test("Alte Antwort und Rückzug können keine Quittung wiederbeleben", () => {
  const s = memory(),
    hash = "b".repeat(64);
  const a = beginSupportReceipt(s, "de", hash, "/support", "v16", 1000);
  expect(() => beginSupportWithdrawal(s, "de", a.receipt.id, 1001)).toThrow(
    "receipt_busy",
  );
  const b = beginSupportReceipt(s, "de", hash, "/support", "v16", 32000);
  expect(b.receipt.id).toBe(a.receipt.id);
  expect(b.receipt.attemptId).not.toBe(a.receipt.attemptId);
  finishSupportAttempt(s, "de", a.receipt, "new");
  expect(readSupportReceipts(s, "de")[0]?.attemptId).toBe(b.receipt.attemptId);
  finishSupportAttempt(s, "de", b.receipt, "new");
  applySupportStatus(s, "de", b.receipt.id, "resolved", "synthetische Antwort");
  const withdrawn = beginSupportWithdrawal(s, "de", b.receipt.id, 33000);
  finishSupportWithdrawal(s, "de", withdrawn.receipt, true);
  applySupportStatus(s, "de", b.receipt.id, "new", "old");
  expect(readSupportReceipts(s, "de")[0]?.status).toBe("withdrawn");
  expect(readSupportReceipts(s, "de")[0]?.reply).toBeUndefined();
  clearWithdrawnSupportReceipts(s, "de");
  finishSupportAttempt(s, "de", b.receipt, "new");
  expect(readSupportReceipts(s, "de")).toHaveLength(0);
});
test("Beschädigte alte Quittungen werden nicht überschrieben", () => {
  const s = memory(),
    key = supportReceiptKey("en");
  s.setItem(key, "{bad");
  expect(() => readSupportReceipts(s, "en")).toThrow();
  expect(() => clearWithdrawnSupportReceipts(s, "en")).toThrow();
  expect(s.getItem(key)).toBe("{bad");
});
