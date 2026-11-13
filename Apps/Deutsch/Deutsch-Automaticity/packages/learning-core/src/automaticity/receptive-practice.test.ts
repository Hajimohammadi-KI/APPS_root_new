import { expect, test } from "bun:test";
import { ownsStorageKey } from "./storage";
import {
  saveReceptiveChoice,
  listReceptivePractice,
  readReceptivePractice,
  receptiveOutcome,
  receptiveDue,
  loadReceptiveRecords,
  receptiveQuestionIdentity,
} from "./receptive-practice";
const question = {
  language: "en" as const,
  id: "family:listening:1",
  revision: "passage-v1",
  title: "Family",
  destination: "/integrated-skills?unit=a1-family&skill=listening",
  prompt: "When?",
  options: [
    { id: "a", label: "Saturday" },
    { id: "b", label: "Sunday" },
  ],
  correctId: "a",
};
function memory() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v);
    },
  };
}
test("a selected option survives re-opening without being checked or counted as correct", () => {
  const store = memory();
  expect(saveReceptiveChoice(store, question, "b", 100, false)).toBe(true);
  const restored = readReceptivePractice(store, question)!;
  expect(restored.selectedId).toBe("b");
  expect(restored.attempts).toEqual([]);
  expect(receptiveDue(restored, 100)).toBe(false);
  expect(receptiveOutcome(question, "b")).toBe("try_again");
  expect(receptiveOutcome(question, "missing")).toBe("unanswered");
});

test("receptive choices belong to the same language's complete backup", () => {
  const store = memory();
  saveReceptiveChoice(store, question, "b", 100, true);
  const key = [...store.values.keys()][0]!;
  expect(ownsStorageKey(key, "en")).toBe(true);
  expect(ownsStorageKey(key, "de")).toBe(false);
});

test("blocked access to the browser store is reported and changed answer keys have distinct identities", () => {
  const snapshot = loadReceptiveRecords(() => {
    throw Error("SecurityError");
  }, "en");
  expect(snapshot.available).toBe(false);
  expect(snapshot.records).toEqual([]);
  expect(receptiveQuestionIdentity(question)).not.toBe(
    receptiveQuestionIdentity({ ...question, correctId: "b" }),
  );
  expect(receptiveQuestionIdentity(question)).not.toBe(
    receptiveQuestionIdentity({
      ...question,
      options: [
        { id: "a", label: "A changed option" },
        { id: "b", label: "Sunday" },
      ],
    }),
  );
});
test("wrong and corrected choices remain in history and schedule a next-day retrieval", () => {
  const store = memory();
  saveReceptiveChoice(store, question, "b", 100, true);
  let record = readReceptivePractice(store, question)!;
  expect(receptiveDue(record, 100)).toBe(true);
  expect(record.attempts[0]?.selectedId).toBe("b");
  saveReceptiveChoice(store, question, "a", 200, true);
  record = readReceptivePractice(store, question)!;
  expect(record.attempts.map((a) => a.selectedId)).toEqual(["b", "a"]);
  expect(record.selectedId).toBe("a");
  expect(receptiveDue(record, 200)).toBe(false);
  expect(receptiveDue(record, 200 + 86400000)).toBe(true);
});
test("changed passages, questions, languages and explicit choices never inherit older correctness", () => {
  const store = memory();
  saveReceptiveChoice(store, question, "a", 100, true);
  expect(
    readReceptivePractice(store, { ...question, revision: "passage-v2" }),
  ).toBeNull();
  expect(
    readReceptivePractice(store, { ...question, prompt: "A new question?" }),
  ).toBeNull();
  expect(
    readReceptivePractice(store, { ...question, language: "de" }),
  ).toBeNull();
  saveReceptiveChoice(
    store,
    { ...question, revision: "passage-v2" },
    "b",
    200,
    false,
  );
  expect(readReceptivePractice(store, question)?.selectedId).toBe("a");
  expect(listReceptivePractice(store, "en")).toHaveLength(2);
});
test("invalid choices, unsafe links, corrupt storage and quota failures cannot erase learner data", () => {
  const store = memory();
  saveReceptiveChoice(store, question, "b", 100, true);
  const original = [...store.values.entries()][0]!;
  expect(saveReceptiveChoice(store, question, "unknown", 200, true)).toBe(
    false,
  );
  expect(
    saveReceptiveChoice(
      store,
      { ...question, destination: "javascript:alert(1)" },
      "a",
      200,
      true,
    ),
  ).toBe(false);
  expect(store.values.get(original[0])).toBe(original[1]);
  store.values.set(original[0], "corrupt original");
  expect(saveReceptiveChoice(store, question, "a", 200, true)).toBe(false);
  expect(store.values.get(original[0])).toBe("corrupt original");
  expect(
    saveReceptiveChoice(
      {
        getItem: () => null,
        setItem: () => {
          throw Error("quota");
        },
      },
      question,
      "a",
      200,
      true,
    ),
  ).toBe(false);
});
