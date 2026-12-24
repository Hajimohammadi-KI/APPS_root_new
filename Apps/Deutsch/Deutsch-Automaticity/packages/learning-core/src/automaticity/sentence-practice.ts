import type { CoachState } from "./daily-coach";
import { sentenceTopics, type SentenceItem } from "./sentence-lessons";
export {
  sentenceTopics,
  type SentenceTopic,
  type SentenceItem,
} from "./sentence-lessons";

const byId = (lang: "de" | "en") =>
  new Map(
    sentenceTopics(lang).flatMap((group) =>
      group.items.map((item) => [item.id, item] as const),
    ),
  );
const tasks = { en: byId("en"), de: byId("de") };
export function sentencePick(
  state: CoachState,
  day: string,
  connectors: boolean,
): SentenceItem {
  const groups = sentenceTopics(state.language).filter(
    (t) => t.basic !== connectors,
  );
  const days = Math.max(
    0,
    Math.floor((Date.parse(day) - Date.parse(state.started)) / 86400000),
  );
  const group = groups[days % groups.length]!;
  const start = Math.floor(days / groups.length) % group.items.length;
  for (let offset = 0; offset < group.items.length; offset++) {
    const item = group.items[(start + offset) % group.items.length]!;
    if (!state.sentenceWins?.[item.id]) return item;
  }
  return group.items[start]!;
}
export function sentenceOptions(item: SentenceItem, day: string) {
  // Stable on reload. Vary the position by exercise and practice date.
  const n = Array.from(item.id).reduce(
    (sum, c) => sum + c.charCodeAt(0),
    Math.floor(Date.parse(day) / 86400000),
  );
  return n % 2 ? [item.correct, item.other] : [item.other, item.correct];
}
export function trySentence(
  state: CoachState,
  day: string,
  id: string,
  value: string,
): CoachState | null {
  const item = tasks[state.language].get(id);
  if (
    !item ||
    value !== item.correct ||
    day < state.started ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(day) ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return null;
  if (state.sentenceWins?.[id]) return state;
  return { ...state, sentenceWins: { ...state.sentenceWins, [id]: day } };
}
