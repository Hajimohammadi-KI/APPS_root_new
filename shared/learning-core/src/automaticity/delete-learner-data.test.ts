import { expect, test } from "bun:test";
import {
  databaseNames,
  captureCompleteBackup,
  deleteCompleteLearnerData,
  keysRemovedByRestore,
} from "./backup";
import { ownsStorageKey, type LocalStore } from "./storage";
import { collectProgress } from "../progress-state";
import { supportReceiptKey } from "../support-receipts";

const memoryStorage = (
  entries: [string, string][],
): LocalStore & {
  keys: () => string[];
} => {
  const map = new Map(entries);
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    keys: () => [...map.keys()].sort(),
  };
};
/** Only deleteDatabase, answered asynchronously like a browser; `blocked`
 * names a database another tab keeps open. */
const fakeIndexedDB = (blocked = "") => {
  const deleted: string[] = [];
  const factory = {
    deleteDatabase(name: string) {
      const request: {
        onsuccess: null | (() => void);
        onerror: null | (() => void);
        onblocked: null | (() => void);
        error: null;
      } = { onsuccess: null, onerror: null, onblocked: null, error: null };
      setTimeout(() => {
        if (name === blocked) request.onblocked?.();
        else {
          deleted.push(name);
          request.onsuccess?.();
        }
      }, 0);
      return request;
    },
  } as unknown as IDBFactory;
  return { factory, deleted };
};

test("the German app's own keys belong to it and to its backups", () => {
  for (const key of [
    "deutschflow:grammar-error-patterns:v1",
    "deutschflow-case-automaticity-v1",
  ]) {
    expect(ownsStorageKey(key, "de")).toBe(true);
    expect(ownsStorageKey(key, "en")).toBe(false);
  }
});

test("deleting all learner data removes exactly what a complete backup covers", async () => {
  const storage = memoryStorage([
    ["grammar-automaticity:v27", "{}"],
    ["english-daily-minutes", "15"],
    ["automaticity:v2:en:event:1", "{}"],
    ["automaticity:v2:de:event:1", "{}"],
    ["deutschflow:grammar-error-patterns:v1", "[]"],
    ["english-oauth-token", "secret"],
    ["unrelated-site-setting", "x"],
  ]);
  const { factory, deleted } = fakeIndexedDB();
  const result = await deleteCompleteLearnerData(
    { storage, indexedDB: factory },
    "en",
  );
  expect(result).toEqual({ keys: 3, databases: 5 });
  expect(storage.keys()).toEqual([
    "automaticity:v2:de:event:1",
    "deutschflow:grammar-error-patterns:v1",
    "english-oauth-token",
    "unrelated-site-setting",
  ]);
  expect(deleted).toEqual([
    ...databaseNames("en"),
    "automaticity-recovery-v2-en",
  ]);
});

test("a database held open elsewhere stops the deletion before progress is removed", async () => {
  const storage = memoryStorage([["deutsch-daily-minutes", "10"]]);
  const { factory } = fakeIndexedDB(databaseNames("de")[0]);
  await expect(
    deleteCompleteLearnerData({ storage, indexedDB: factory }, "de", 20),
  ).rejects.toThrow("Schließe die anderen Tabs");
  expect(storage.keys()).toEqual(["deutsch-daily-minutes"]);
});

test("restoring a backup made before deutschflow keys were included keeps them", () => {
  const existing = [
    "deutsch-daily-minutes",
    "deutschflow:grammar-error-patterns:v1",
    "deutsch-old-setting",
  ];
  expect(keysRemovedByRestore(existing, ["deutsch-daily-minutes"])).toEqual([
    "deutsch-old-setting",
  ]);
  // A backup that carries such keys restores them exactly.
  expect(
    keysRemovedByRestore(existing, [
      "deutsch-daily-minutes",
      "deutschflow-case-automaticity-v1",
    ]),
  ).toEqual(["deutschflow:grammar-error-patterns:v1", "deutsch-old-setting"]);
});

test("an older backup keeps round selections even when it contains other newer key kinds", () => {
  const round = "automaticity:v3:de:followup-rounds:intro";
  const olderBackup = ["deutschflow-case-automaticity-v1"];
  expect(keysRemovedByRestore([round], olderBackup)).toEqual([]);
  expect(
    keysRemovedByRestore(
      [round],
      [...olderBackup, "automaticity:v3:de:followup-rounds:travel"],
    ),
  ).toEqual([round]);
});

test("erasure removes orphaned speech annotations for this language only, never exporting them", async () => {
  const storage = memoryStorage([
    ["coach-transfer:v1:en:old", "{}"],
    ["coach-transfer:v1:de:stay", "{}"],
  ]);
  const { factory } = fakeIndexedDB();
  expect(ownsStorageKey("coach-transfer:v1:en:old", "en")).toBeFalse();
  await deleteCompleteLearnerData({ storage, indexedDB: factory }, "en");
  expect(storage.keys()).toEqual(["coach-transfer:v1:de:stay"]);
});

// A check on one browser says nothing about another installation.
for (const language of ["en", "de"] as const) {
  test(
    language +
      " device checks are local, excluded from backup and sync, and erased with learner data",
    async () => {
      const own = "device-check:v1:" + language + ":launch";
      const other =
        "device-check:v1:" + (language === "en" ? "de" : "en") + ":launch";
      const storage = memoryStorage([
        [own, "true"],
        [other, "true"],
      ]);
      expect(ownsStorageKey(own, language)).toBeFalse();
      expect(collectProgress(storage, language).has(own)).toBeFalse();
      const { factory } = fakeIndexedDB();
      await deleteCompleteLearnerData(
        { storage, indexedDB: factory },
        language,
      );
      expect(storage.keys()).toEqual([other]);
    },
  );
}

// Red Team E20: Quittung und Salz nur bei expliziter lokaler Löschung entfernen.
// Kein Token und keine Antwort gelangen in Fortschrittssynchronisierung/Backup.
for (const language of ["en", "de"] as const) {
  test(
    language +
      " local erasure removes support tracking codes but never exports them",
    async () => {
      const key = supportReceiptKey(language);
      const other = supportReceiptKey(language === "en" ? "de" : "en");
      const sample = JSON.stringify([
        {
          id: "11111111-1111-4111-8111-111111111111",
          token: "A".repeat(43),
          status: "resolved",
          reply: "synthetische Antwort",
        },
      ]);
      const storage = memoryStorage([
        [key, sample],
        [key + ":salt", "B".repeat(43)],
        [other, sample],
        [other + ":salt", "C".repeat(43)],
        ["automaticity:v2:" + language + ":level", "B1"],
      ]);
      const { factory } = fakeIndexedDB();
      // Alle vier Datenbanken sind leer; kein echter Datenbankzugriff erfolgt.
      (factory as any).open = () => {
        const req: any = {
          result: { version: 1, objectStoreNames: [], close() {} },
        };
        queueMicrotask(() => req.onsuccess());
        return req;
      };
      expect(ownsStorageKey(key, language)).toBeFalse();
      expect(ownsStorageKey(key + ":salt", language)).toBeFalse();
      expect(collectProgress(storage, language).has(key)).toBeFalse();
      expect(collectProgress(storage, language).has(key + ":salt")).toBeFalse();
      const backup = await captureCompleteBackup(
        { storage, indexedDB: factory },
        language,
      );
      expect(backup.localStorage).toEqual([
        ["automaticity:v2:" + language + ":level", "B1"],
      ]);
      expect(JSON.stringify(backup)).not.toContain("synthetische Antwort");
      await deleteCompleteLearnerData(
        { storage, indexedDB: factory },
        language,
      );
      expect(storage.keys()).toEqual([other, other + ":salt"]);
    },
  );
}
