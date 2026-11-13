"use client";
import { useEffect, useMemo, useState } from "react";
import {
  readReceptivePractice,
  loadReceptiveRecords,
  receptiveQuestionIdentity,
  receptiveOutcome,
  saveReceptiveChoice,
  type ReceptiveQuestion,
} from "@automaticity/learning-core/automaticity";

export function useReceptivePractice(definition: ReceptiveQuestion) {
  const serialized = JSON.stringify(definition);
  const question = useMemo(
    () => JSON.parse(serialized) as ReceptiveQuestion,
    [serialized],
  );
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<ReturnType<
    typeof receptiveOutcome
  > | null>(null);
  const [dueAt, setDueAt] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    const snapshot = loadReceptiveRecords(
      () => window.localStorage,
      question.language,
    );
    if (!snapshot.available) {
      setSaveError(true);
      return;
    }
    const record = snapshot.records.find(
      (r) =>
        receptiveQuestionIdentity(r.question) ===
        receptiveQuestionIdentity(question),
    );
    setSelected(record?.selectedId ?? "");
    const last = record?.attempts.at(-1);
    setResult(
      last && last.selectedId === record?.selectedId
        ? receptiveOutcome(question, last.selectedId)
        : null,
    );
    setDueAt(record?.dueAt ?? null);
    setAttempts(record?.attempts.length ?? 0);
  }, [question]);
  function save(value: string, checked: boolean) {
    try {
      const ok = saveReceptiveChoice(
        window.localStorage,
        question,
        value,
        Date.now(),
        checked,
      );
      setSaveError(!ok);
      if (ok) {
        const record = readReceptivePractice(window.localStorage, question);
        setDueAt(record?.dueAt ?? null);
        setAttempts(record?.attempts.length ?? 0);
        window.dispatchEvent(new Event("automaticity:receptive-change"));
      }
    } catch {
      setSaveError(true);
    }
  }
  return {
    selected,
    result,
    dueAt,
    attempts,
    saveError,
    select(value: string) {
      setSelected(value);
      setResult(null);
      save(value, false);
    },
    check() {
      const outcome = receptiveOutcome(question, selected);
      setResult(outcome);
      if (outcome !== "unanswered") save(selected, true);
    },
  };
}
