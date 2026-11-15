import { expect, test } from "bun:test";
import { ownsStorageKey } from "./storage";
import {
  followupContext,
  readFollowupDraft,
  saveFollowupDraft,
  listFollowupDrafts,
  readFollowupRound,
  saveFollowupRound,
} from "./conversation-followup-store";

function memory() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

test("an explicit new round is scoped to its conversation and is included in backups", () => {
  const store = memory();
  expect(readFollowupRound(store, "en", "intro", "root-one")).toBeNull();
  expect(
    saveFollowupRound(
      store,
      "en",
      "intro",
      "root-one",
      "round-one",
      "last answer",
    ),
  ).toBe(true);
  expect(
    saveFollowupRound(
      store,
      "en",
      "intro",
      "root-two",
      "round-two",
      "other answer",
    ),
  ).toBe(true);
  expect(readFollowupRound(store, "en", "intro", "root-one")).toEqual({
    roundId: "round-one",
    seed: "last answer",
  });
  expect(readFollowupRound(store, "en", "intro", "root-two")).toEqual({
    roundId: "round-two",
    seed: "other answer",
  });
  expect(readFollowupRound(store, "de", "intro", "root-one")).toBeNull();
  const key = [...store.values.keys()].find((k) =>
    k.includes("followup-rounds"),
  )!;
  expect(ownsStorageKey(key, "en")).toBe(true);
  expect(ownsStorageKey(key, "de")).toBe(false);
  store.values.set(key, "unreadable original");
  expect(
    saveFollowupRound(
      store,
      "en",
      "intro",
      "root-one",
      "round-three",
      "third answer",
    ),
  ).toBe(false);
  expect(store.values.get(key)).toBe("unreadable original");
});
test("a saved follow-up stays attached to its exact question and preceding context", () => {
  const store = memory();
  const work = followupContext("I am a nurse.", []);
  const place = followupContext("I live in Berlin.", []);
  expect(
    saveFollowupDraft(
      store,
      "en",
      "intro",
      work,
      "What is your work?",
      "I care for patients.",
      10,
    ),
  ).toBe(true);
  expect(
    readFollowupDraft(
      store,
      "en",
      "intro",
      place,
      "What is your neighborhood like?",
    ),
  ).toBe("");
  expect(
    readFollowupDraft(store, "en", "intro", work, "What is your work?"),
  ).toBe("I care for patients.");
  expect(
    readFollowupDraft(store, "en", "intro", work, "A different question?"),
  ).toBe("");
  expect(listFollowupDrafts(store, "en", "intro")).toHaveLength(1);
  expect(listFollowupDrafts(store, "de", "intro")).toEqual([]);
});
test("editing an earlier answer creates a separate later-turn context and preserves both drafts", () => {
  const store = memory();
  const one = followupContext("Root", [
    { prompt: "Question", answer: "First answer" },
  ]);
  const two = followupContext("Root", [
    { prompt: "Question", answer: "Changed answer" },
  ]);
  saveFollowupDraft(store, "de", "topic", one, "Example?", "Old response", 1);
  expect(readFollowupDraft(store, "de", "topic", two, "Example?")).toBe("");
  saveFollowupDraft(store, "de", "topic", two, "Example?", "New response", 2);
  expect(listFollowupDrafts(store, "de", "topic").map((x) => x.answer)).toEqual(
    ["New response", "Old response"],
  );
  expect(readFollowupDraft(store, "de", "topic", one, "Example?")).toBe(
    "Old response",
  );
});
test("failed storage and unreadable journals are reported without rewriting existing learner data", () => {
  const store = memory();
  saveFollowupDraft(store, "en", "intro", "context", "prompt", "answer", 1);
  const key = [...store.values.keys()][0]!;
  store.values.set(key, "unreadable original");
  expect(
    saveFollowupDraft(store, "en", "intro", "context", "prompt", "edited", 2),
  ).toBe(false);
  expect(store.values.get(key)).toBe("unreadable original");
  expect(
    saveFollowupDraft(
      {
        getItem: () => null,
        setItem: () => {
          throw Error("quota");
        },
      },
      "en",
      "intro",
      "context",
      "prompt",
      "answer",
      1,
    ),
  ).toBe(false);
});

test("unsaved later answers stay recoverable on the current page after context changes", () => {
  const store = {
    getItem: () => null,
    setItem: () => {
      throw Error("quota");
    },
  };
  expect(
    saveFollowupDraft(
      store,
      "en",
      "intro",
      "earlier-context",
      "Later question?",
      "My unsaved later answer",
      1,
    ),
  ).toBe(false);
  expect(
    saveFollowupDraft(
      store,
      "en",
      "intro",
      "changed-context",
      "New question?",
      "Changed earlier answer",
      2,
    ),
  ).toBe(false);
  expect(
    listFollowupDrafts(store, "en", "intro").map((entry) => entry.answer),
  ).toEqual(["Changed earlier answer", "My unsaved later answer"]);
});

test("follow-up journals belong to exactly one language backup", () => {
  const store = memory();
  saveFollowupDraft(store, "en", "intro", "context", "prompt", "answer", 1);
  const key = [...store.values.keys()][0]!;
  expect(ownsStorageKey(key, "en")).toBe(true);
  expect(ownsStorageKey(key, "de")).toBe(false);
});
test("storage recovery flushes pending drafts and a successful write does not mask another tab's newer choice", () => {
  const backing = memory();
  let fail = true;
  const store = {
    getItem: backing.getItem,
    setItem: (key: string, value: string) => {
      if (fail) throw Error("quota");
      backing.setItem(key, value);
    },
  };
  saveFollowupDraft(store, "en", "intro", "one", "question1", "pending", 1);
  fail = false;
  expect(
    saveFollowupDraft(store, "en", "intro", "two", "question2", "saved", 2),
  ).toBe(true);
  const fresh = { getItem: backing.getItem, setItem: backing.setItem };
  expect(readFollowupDraft(fresh, "en", "intro", "one", "question1")).toBe(
    "pending",
  );
  saveFollowupDraft(
    fresh,
    "en",
    "intro",
    "two",
    "question2",
    "newer explicit choice",
    3,
  );
  expect(readFollowupDraft(store, "en", "intro", "two", "question2")).toBe(
    "newer explicit choice",
  );
});
