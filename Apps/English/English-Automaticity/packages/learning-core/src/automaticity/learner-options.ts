import type { Language } from "./contracts";
import type { PreferenceStorage } from "./support-language";

// Store selected tools only. An absent key means no choice has been made.
export const AIDS = [
  "focus",
  "reading",
  "large",
  "contrast",
  "motor",
  "breaks",
  "resume",
  "calm",
  "confidence",
  "guide",
  "voice",
  "text",
  "memory",
  "everyday",
  "offline",
] as const;
export type LearnerAid = (typeof AIDS)[number];
export const MINUTES = [3, 5, 10, 15] as const;
export type SessionMinutes = (typeof MINUTES)[number];
export interface LearnerOptions {
  version: 1;
  aids: LearnerAid[];
  minutes: SessionMinutes;
}
export const optionsKey = (target: Language) =>
  `automaticity:v2:${target}:learning-support`;
export const OPTIONS_CHANGE = "automaticity:learning-support";
export function optionsFor(
  aids: readonly LearnerAid[],
  minutes: SessionMinutes,
): LearnerOptions {
  return { version: 1, aids: AIDS.filter((id) => aids.includes(id)), minutes };
}
function isAid(v: unknown): v is LearnerAid {
  return AIDS.some((id) => id === v);
}
function isDuration(v: unknown): v is SessionMinutes {
  return MINUTES.some((n) => n === v);
}
export function parseOptions(raw: string | null): LearnerOptions | null {
  if (!raw) return null;
  try {
    const obj: unknown = JSON.parse(raw);
    if (
      !obj ||
      typeof obj !== "object" ||
      !("version" in obj) ||
      obj.version !== 1 ||
      !("aids" in obj) ||
      !Array.isArray(obj.aids) ||
      !obj.aids.every(isAid) ||
      !("minutes" in obj) ||
      !isDuration(obj.minutes)
    )
      return null;
    return optionsFor(obj.aids, obj.minutes);
  } catch {
    return null;
  }
}
export function loadOptions(
  target: Language,
  store?: PreferenceStorage,
): LearnerOptions {
  try {
    return (
      parseOptions((store ?? localStorage).getItem(optionsKey(target))) ??
      optionsFor([], 5)
    );
  } catch {
    return optionsFor([], 5);
  }
}
export function saveOptions(
  target: Language,
  value: LearnerOptions,
  store?: PreferenceStorage,
  initial?: string | null,
): boolean {
  try {
    const storage = store ?? localStorage,
      key = optionsKey(target),
      previous = storage.getItem(key);
    if (
      (initial !== undefined && previous !== initial) ||
      (previous !== null && !parseOptions(previous))
    )
      return false;
    const clean = parseOptions(JSON.stringify(value));
    if (!clean) return false;
    const data = JSON.stringify(clean);
    storage.setItem(key, data);
    return storage.getItem(key) === data;
  } catch {
    return false;
  }
}

/** Keep the visual layer independent of the app's stored reading preferences. */
export function watchLearnerOptions(
  target: Language,
  update?: (value: LearnerOptions) => void,
) {
  const apply = () => {
    const options = loadOptions(target);
    const root = document.documentElement;
    if (options.aids.length) root.dataset.learningAids = options.aids.join(" ");
    else delete root.dataset.learningAids;
    update?.(options);
  };
  const storage = (event: StorageEvent) => {
    if (!event.key || event.key === optionsKey(target)) apply();
  };
  apply();
  window.addEventListener("storage", storage);
  window.addEventListener("pageshow", apply);
  window.addEventListener(OPTIONS_CHANGE, apply);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener("pageshow", apply);
    window.removeEventListener(OPTIONS_CHANGE, apply);
  };
}
export interface ActivityTime {
  last: number;
  elapsed: number;
  active: boolean;
}
export function updateActivity(
  state: ActivityTime,
  now: number,
  active: boolean,
): ActivityTime {
  return {
    last: now,
    active,
    elapsed: state.elapsed + (state.active ? Math.max(0, now - state.last) : 0),
  };
}
