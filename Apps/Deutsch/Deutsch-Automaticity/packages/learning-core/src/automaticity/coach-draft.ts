import { isRecord, type Language } from "./contracts";
import { coachBank } from "./coach-bank";
import { currentQuestion, guidedSession } from "./coach-diary";
import {
  addDays,
  coachBlocks,
  loadCoach,
  type CoachState,
} from "./daily-coach";
import type { LocalStore } from "./storage";

function identity(state: CoachState, day: string) {
  const { task, phase } = currentQuestion(state, day, coachBank);
  const session = guidedSession(state, day);
  return {
    version: 1 as const,
    language: state.language,
    day,
    taskId: task.id,
    phase,
    plan: session.plan.plan,
    stage: session.progress.index,
    attempts: state.training?.attempts.length ?? 0,
    ...(session.activity === "spontaneous"
      ? { round: session.attempts.length }
      : {}),
  };
}
type Draft = ReturnType<typeof identity> & {
  sequence?: "recall-v1";
  text: string;
  assisted: boolean;
  pasted: boolean;
  latencyMs: null;
};

export function readCoachDraft(raw: string, language: Language): Draft {
  const d: unknown = JSON.parse(raw);
  if (
    !isRecord(d) ||
    d.version !== 1 ||
    d.language !== language ||
    typeof d.day !== "string" ||
    addDays(d.day, 0) !== d.day ||
    !coachBank.some((t) => t.language === language && t.id === d.taskId) ||
    typeof d.phase !== "string" ||
    !["first", "retry", "transfer", "review", "diagnostic"].includes(d.phase) ||
    typeof d.plan !== "string" ||
    !Object.hasOwn(coachBlocks, d.plan) ||
    typeof d.stage !== "number" ||
    !Number.isSafeInteger(d.stage) ||
    d.stage < 0 ||
    d.stage > coachBlocks[d.plan as keyof typeof coachBlocks].length ||
    typeof d.attempts !== "number" ||
    !Number.isSafeInteger(d.attempts) ||
    d.attempts < 0 ||
    typeof d.text !== "string" ||
    d.text.length > 2000 ||
    typeof d.pasted !== "boolean" ||
    typeof d.assisted !== "boolean" ||
    d.latencyMs !== null
  )
    throw Error("Invalid coach draft");
  // Older ten-minute checklists have no guided turn at the same stage.
  const conversation =
    ((d.plan === "regular10" && d.round !== undefined) ||
      d.plan === "guided45") &&
    coachBlocks[d.plan][d.stage]?.[0] === "spontaneous";
  if (
    conversation
      ? (d.sequence !== undefined && d.sequence !== "recall-v1") ||
        Object.keys(d).length !== (d.sequence === undefined ? 13 : 14) ||
        typeof d.round !== "number" ||
        !Number.isSafeInteger(d.round) ||
        d.round < 0 ||
        d.round > d.attempts ||
        d.assisted
      : d.sequence !== undefined || Object.keys(d).length !== 12
  )
    throw Error("Invalid coach turn");
  return d as Draft;
}

// Keep the bytes this editor actually loaded. A newer tab owns any divergent value.
export function coachDraftSlot(
  store: Pick<LocalStore, "getItem" | "setItem" | "removeItem">,
  state: CoachState,
  day: string,
) {
  const id = identity(state, day),
    key = "automaticity:v2:" + state.language + ":coach-draft";
  let raw = store.getItem(key);
  const saved = raw === null ? null : readCoachDraft(raw, state.language);
  const draft =
    saved &&
    saved.round === id.round &&
    Object.entries(id).every(([k, v]) => saved[k as keyof Draft] === v)
      ? saved
      : null;
  function check() {
    if (store.getItem(key) !== raw) throw Error("Coach draft changed");
  }
  return {
    draft,
    // Preserve legacy drafts through backup and sync but require the learner to
    // decide whether the text belongs to the new three-turn prompt.
    differentPrompt: Boolean(
      draft?.text && draft.round !== undefined && !draft.sequence,
    ),
    write(
      current: CoachState,
      text: string,
      pasted: boolean,
      assisted: boolean,
    ) {
      check();
      if (
        JSON.stringify(loadCoach(store, state.language)) !==
        JSON.stringify(current)
      )
        throw Error("Coach changed");
      const bytes = JSON.stringify({
        ...id,
        ...(id.round === undefined ? {} : { sequence: "recall-v1" }),
        text,
        pasted,
        assisted,
        latencyMs: null,
      });
      readCoachDraft(bytes, state.language);
      store.setItem(key, bytes);
      if (store.getItem(key) !== bytes) throw Error("Coach draft not saved");
      raw = bytes;
    },
    confirm(submit: () => boolean) {
      check();
      if (!submit()) return false;
      if (raw !== null && store.getItem(key) === raw) store.removeItem(key);
      return true;
    },
  };
}
