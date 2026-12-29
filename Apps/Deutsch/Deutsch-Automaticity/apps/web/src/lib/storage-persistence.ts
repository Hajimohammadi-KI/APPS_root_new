/**
 * Durable local storage for learner progress (roadmap R91).
 *
 * - Unreadable saved state is moved to a quarantine key instead of being
 *   silently replaced, so later saves succeed and the copy can still be
 *   exported.
 * - State written by a newer app version is snapshotted before the current
 *   version normalizes it, so a downgrade never destroys data.
 * - The browser is asked to mark storage as persistent, which stops eviction
 *   under storage pressure, and the answer can be shown in Settings.
 * - A backup reminder is derived from the last recorded export.
 *
 * Recovery keys live under `automaticity:v2:<language>:recovery:`. The
 * complete backup in learning-core exports every key with that language
 * prefix, while the legacy snapshot and event readers skip it.
 */
export interface KeyValueStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StoredStateRead =
  | { kind: "missing" }
  | {
      kind: "ok";
      value: unknown;
      version: number | null;
      newerSnapshotKey: string | null;
    }
  | { kind: "corrupt"; quarantineKey: string };

export const BACKUP_REMINDER_DAYS = 30;

/** Namespace for the recovery keys that belong to one stored state key. */
export function recoveryNamespace(language: "en" | "de", key: string) {
  return `automaticity:v2:${language}:recovery:${key}`;
}

export function quarantineKey(namespace: string) {
  return `${namespace}:quarantine`;
}

export function newerVersionKey(namespace: string, version: number) {
  return `${namespace}:newer-v${version}`;
}

export function lastBackupKey(namespace: string) {
  return `${namespace}:last-backup`;
}

function storedVersion(value: unknown) {
  return value &&
    typeof value === "object" &&
    typeof (value as { version?: unknown }).version === "number"
    ? (value as { version: number }).version
    : null;
}

// Keep distinct snapshots even when the expected recovery key is occupied.
// Never remove or overwrite the source until the copied bytes read back.
function retainSnapshot(
  storage: KeyValueStorage,
  base: string,
  raw: string,
): string | null {
  try {
    for (let i = 0; i < 1000; i++) {
      const target = i ? `${base}-${i + 1}` : base;
      const previous = storage.getItem(target);
      if (previous === raw) return target;
      if (previous !== null) continue;
      storage.setItem(target, raw);
      return storage.getItem(target) === raw ? target : null;
    }
  } catch {
    // Leave the original bytes untouched.
  }
  return null;
}

export function readStoredState(
  storage: KeyValueStorage,
  key: string,
  currentVersion: number,
  namespace: string,
): StoredStateRead {
  const raw = storage.getItem(key);
  if (raw === null) return { kind: "missing" };
  let value: unknown;
  try {
    value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw Error("Invalid saved state");
  } catch {
    const target = retainSnapshot(storage, quarantineKey(namespace), raw);
    if (target) {
      try {
        if (storage.getItem(key) === raw) storage.removeItem(key);
      } catch {
        // The backup and any original bytes remain available.
      }
    }
    return { kind: "corrupt", quarantineKey: target ?? key };
  }
  const version = storedVersion(value);
  let newerSnapshotKey: string | null = null;
  if (version !== null && version > currentVersion)
    newerSnapshotKey = retainSnapshot(
      storage,
      newerVersionKey(namespace, version),
      raw,
    );
  return { kind: "ok", value, version, newerSnapshotKey };
}

export function writeStoredState(
  storage: KeyValueStorage,
  key: string,
  value: unknown,
  namespace?: string,
  currentVersion?: number,
) {
  try {
    const previous = storage.getItem(key);
    if (previous !== null) {
      const old = JSON.parse(previous);
      if (!old || typeof old !== "object" || Array.isArray(old)) return false;
      const oldVersion = storedVersion(old);
      // German legacy state is unversioned; its caller supplies the schema version.
      const nextVersion = storedVersion(value) ?? currentVersion;
      if (
        oldVersion !== null &&
        (nextVersion === undefined || oldVersion > nextVersion) &&
        (!namespace ||
          !retainSnapshot(
            storage,
            newerVersionKey(namespace, oldVersion),
            previous,
          ))
      )
        return false;
      if (storage.getItem(key) !== previous) return false;
    }
    const bytes = JSON.stringify(value);
    if (typeof bytes !== "string") return false;
    storage.setItem(key, bytes);
    return storage.getItem(key) === bytes;
  } catch {
    return false;
  }
}

export function recoveryEntries(storage: KeyValueStorage, namespace: string) {
  const entries: Array<[string, string]> = [];
  for (let index = 0; index < storage.length; index += 1) {
    const name = storage.key(index);
    if (
      !name ||
      !(
        name === quarantineKey(namespace) ||
        name.startsWith(`${quarantineKey(namespace)}-`) ||
        name.startsWith(`${namespace}:newer-v`)
      )
    )
      continue;
    const raw = storage.getItem(name);
    if (raw !== null) entries.push([name, raw]);
  }
  return entries;
}
export function recordBackup(
  storage: KeyValueStorage,
  namespace: string,
  at: string,
) {
  try {
    storage.setItem(lastBackupKey(namespace), at);
  } catch {
    // A missing reminder timestamp only affects the hint shown in Settings.
  }
}

export function backupReminder(
  storage: KeyValueStorage,
  namespace: string,
  now: Date,
) {
  const raw = storage.getItem(lastBackupKey(namespace));
  const lastBackupAt = raw && !Number.isNaN(Date.parse(raw)) ? raw : null;
  const ageDays = lastBackupAt
    ? (now.getTime() - Date.parse(lastBackupAt)) / 86_400_000
    : Number.POSITIVE_INFINITY;
  return { lastBackupAt, overdue: ageDays >= BACKUP_REMINDER_DAYS };
}

export interface PersistenceStatus {
  supported: boolean;
  persisted: boolean;
}

type StorageNavigator = {
  storage?: {
    persist?: () => Promise<boolean>;
    persisted?: () => Promise<boolean>;
  };
};

export async function persistentStorageStatus(
  nav: StorageNavigator | undefined = globalThis.navigator,
): Promise<PersistenceStatus> {
  const persisted = nav?.storage?.persisted;
  if (!persisted) return { supported: false, persisted: false };
  try {
    return { supported: true, persisted: await persisted.call(nav.storage) };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function requestPersistentStorage(
  nav: StorageNavigator | undefined = globalThis.navigator,
): Promise<PersistenceStatus> {
  const persist = nav?.storage?.persist;
  if (!persist) return { supported: false, persisted: false };
  try {
    return { supported: true, persisted: await persist.call(nav.storage) };
  } catch {
    return { supported: true, persisted: false };
  }
}
