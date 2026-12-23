import type { InstallPlatform } from "./device-platform";

// Only fixed choices belong to this optional, local check. Do not copy learner
// answers, account information or device identifiers into a pilot report.
export const devices = ["iPad", "iPhone", "Mac", "Windows", "Android"] as const;
export const pairIds = ["send", "return", "offline", "conflict"];
export const observationIds = [
  "launch",
  "start",
  "focus",
  "tomorrow",
  ...pairIds,
  "recovery",
];
export type Result = "not-tested" | "observed" | "problem";
type Choices = { peer: string; answers: Record<string, Result> };
export type SavedCheck = Choices & { savedAt: number };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function deviceKey(language: "de" | "en", device: InstallPlatform) {
  return "device-check:v1:" + language + ":" + device;
}
function validate(row: SavedCheck) {
  if (
    !row ||
    Object.keys(row).sort().join() !== "answers,peer,savedAt" ||
    !Number.isSafeInteger(row.savedAt) ||
    row.savedAt <= 0 ||
    !["", ...devices].includes(row.peer) ||
    !row.answers ||
    typeof row.answers !== "object" ||
    Array.isArray(row.answers) ||
    !Object.entries(row.answers).every(
      ([id, result]) =>
        observationIds.includes(id) &&
        (row.peer !== "" || !pairIds.includes(id)) &&
        ["not-tested", "observed", "problem"].includes(result),
    )
  )
    throw Error("Invalid observation");
}
// Expose only an explicit recovery action, never the malformed content.
export class InvalidCheck extends Error {
  readonly clear: () => void;
  constructor(clear: () => void) {
    super("Unreadable local check");
    this.clear = clear;
  }
}
export function readCheck(
  db: Store,
  key: string,
  now = Date.now(),
): SavedCheck | null {
  const raw = db.getItem(key);
  if (raw === null) return null;
  let row: SavedCheck;
  try {
    row = JSON.parse(raw) as SavedCheck;
    validate(row);
    if (JSON.stringify(row) !== raw) throw Error("Noncanonical observation");
  } catch {
    throw new InvalidCheck(() => {
      if (db.getItem(key) !== raw) throw Error("Observation changed");
      db.removeItem(key);
    });
  }
  // Expire on access. An absent observation never implies a failed or successful visit.
  if (now - row.savedAt >= 7 * 86400000) {
    clearCheck(db, key, row);
    return null;
  }
  return row;
}
function checkRevision(db: Store, key: string, previous: SavedCheck | null) {
  // A second tab may have saved a different device pair or erased the check.
  if (db.getItem(key) !== (previous ? JSON.stringify(previous) : null))
    throw Error("Observation changed");
}
export function storeCheck(
  db: Store,
  key: string,
  previous: SavedCheck | null,
  choices: Choices,
  now = Date.now(),
): SavedCheck {
  const next = { ...choices, savedAt: now };
  validate(next);
  checkRevision(db, key, previous);
  db.setItem(key, JSON.stringify(next));
  return next;
}
export function clearCheck(db: Store, key: string, previous: SavedCheck) {
  checkRevision(db, key, previous);
  db.removeItem(key);
}
