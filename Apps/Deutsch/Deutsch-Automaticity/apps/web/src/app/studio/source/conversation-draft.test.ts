import { expect, test } from "bun:test";
import {
  readConversationDraft,
  readConversationDraftVersions,
  saveConversationDraft,
  conversationDraftKey,
} from "./conversation-draft";
const storage = () => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};
test("typed drafts survive remount byte-for-byte and stay scoped by topic and language", () => {
  const store = storage();
  const value = "  My own words.\nKeep whitespace.  ";
  expect(saveConversationDraft("en", "topic/1", value, false, store)).toBe(
    true,
  );
  expect(readConversationDraft("en", "topic/1", store)).toEqual({
    transcript: value,
    reviewRequired: false,
  });
  expect(readConversationDraft("en", "topic/2", store)).toBeNull();
  expect(readConversationDraft("de", "topic/1", store)).toBeNull();
  expect(conversationDraftKey("en", "topic/1")).toStartWith(
    "automaticity:v2:en:studio-draft:",
  );
  expect(
    saveConversationDraft("de", "topic/1", "Mein eigener Text", false, store),
  ).toBe(true);
  expect(readConversationDraft("en", "topic/1", store)?.transcript).toBe(value);
});
test("an unconfirmed edited suggestion stays unconfirmed and clearing text is explicit", () => {
  const store = storage();
  saveConversationDraft("en", "topic", "Edited draft", true, store);
  expect(readConversationDraft("en", "topic", store)).toEqual({
    transcript: "Edited draft",
    reviewRequired: true,
  });
  saveConversationDraft("en", "topic", "", false, store);
  expect(readConversationDraft("en", "topic", store)).toEqual({
    transcript: "",
    reviewRequired: false,
  });
});
test("corrupt data and denied storage are preserved without crashing input", () => {
  const store = storage();
  const key = conversationDraftKey("de", "topic");
  store.values.set(key, "{broken");
  expect(readConversationDraft("de", "topic", store)).toBeNull();
  expect(saveConversationDraft("de", "topic", "New text", false, store)).toBe(
    false,
  );
  expect(store.values.get(key)).toBe("{broken");
  const denied = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  };
  expect(readConversationDraft("de", "topic", denied)).toBeNull();
  expect(saveConversationDraft("de", "topic", "Text", false, denied)).toBe(
    false,
  );
  expect(saveConversationDraft("de", "topic", "Text", false, null)).toBe(false);
});
test("restoration returns only text/review state, never recording evidence or confirmation", () => {
  const store = storage();
  const key = conversationDraftKey("en", "topic");
  store.values.set(
    key,
    JSON.stringify({
      version: 1,
      language: "en",
      topicId: "topic",
      transcript: "Typed",
      reviewRequired: false,
      audio: "old",
      confirmed: true,
      evaluation: { verdict: "pass" },
    }),
  );
  expect(readConversationDraft("en", "topic", store)).toEqual({
    transcript: "Typed",
    reviewRequired: false,
  });
  store.values.set(
    key,
    JSON.stringify({
      version: 1,
      language: "de",
      topicId: "topic",
      transcript: "Wrong language",
      reviewRequired: false,
    }),
  );
  expect(readConversationDraft("en", "topic", store)).toBeNull();
});

test("two same-topic stale drafts preserve both alternatives and a deliberate restore", () => {
  const store = storage();
  const first = readConversationDraft("de", "topic", store);
  const second = readConversationDraft("de", "topic", store);
  expect(
    saveConversationDraft("de", "topic", "Erster Entwurf", false, store, {
      expected: first,
    }),
  ).toBe(true);
  expect(
    saveConversationDraft("de", "topic", "Zweiter Entwurf", false, store, {
      expected: second,
    }),
  ).toBe(true);
  expect(readConversationDraft("de", "topic", store)?.transcript).toBe(
    "Zweiter Entwurf",
  );
  expect(readConversationDraftVersions("de", "topic", store)).toContainEqual({
    transcript: "Erster Entwurf",
    reviewRequired: false,
  });
  expect(
    saveConversationDraft("de", "topic", "Erster Entwurf", false, store, {
      preserveCurrent: true,
    }),
  ).toBe(true);
  expect(readConversationDraft("de", "topic", store)?.transcript).toBe(
    "Erster Entwurf",
  );
  expect(readConversationDraftVersions("de", "topic", store)).toContainEqual({
    transcript: "Zweiter Entwurf",
    reviewRequired: false,
  });
});

test("same-tab editing does not create recovery copies; archived review state is retained", () => {
  const store = storage();
  saveConversationDraft("de", "topic", "Ein", true, store, { expected: null });
  const baseline = readConversationDraft("de", "topic", store);
  saveConversationDraft("de", "topic", "Ein Satz", true, store, {
    expected: baseline,
  });
  expect(readConversationDraftVersions("de", "topic", store)).toEqual([]);
  saveConversationDraft("de", "topic", "Anderer Satz", false, store, {
    expected: null,
  });
  expect(readConversationDraftVersions("de", "topic", store)).toEqual([
    { transcript: "Ein Satz", reviewRequired: true },
  ]);
});

test("malformed conflict history is not overwritten", () => {
  const store = storage(),
    key = conversationDraftKey("de", "topic");
  const raw = JSON.stringify({
    version: 1,
    language: "de",
    topicId: "topic",
    transcript: "safe",
    reviewRequired: false,
    conflictVersions: [{ transcript: "lost" }],
  });
  store.setItem(key, raw);
  expect(
    saveConversationDraft("de", "topic", "new", false, store, {
      expected: null,
    }),
  ).toBe(false);
  expect(store.getItem(key)).toBe(raw);
});
