import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const source = readFileSync(
  new URL("../shared/language-web/grammar-drafts.js", import.meta.url),
  "utf8",
);
function setup(store = new Map()) {
  const makeInput = () => ({
    value: "",
    handlers: {},
    addEventListener(type, handler) {
      this.handlers[type] = handler;
    },
  });
  const events=new Map();
  const answer = makeInput(),
    intent = makeInput(),
    window = {addEventListener:(type,fn)=>events.set(type,fn)};
  let errors = 0;
  vm.runInNewContext(source, {
    window,
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  });
  const drafts = window.createGrammarDrafts({
    language: "de",
    answer,
    intent,
    onError: () => errors++,
  });
  return { drafts, answer, intent, store, errors: () => errors, refresh:key=>events.get("storage")?.({key}) };
}
test("question changes and reload retain original text and help use separately", () => {
  const a = setup();
  a.drafts.load("A1:first");
  a.answer.value = "Ich bin müde.";
  a.intent.value = "من خسته‌ام.";
  a.answer.handlers.input();
  a.drafts.markAssisted();
  a.drafts.load("A1:second");
  expect(a.answer.value).toBe("");
  expect(a.drafts.assisted).toBe(false);
  const b = setup(a.store);
  b.drafts.load("A1:first");
  expect(b.answer.value).toBe("Ich bin müde.");
  expect(b.intent.value).toBe("من خسته‌ام.");
  expect(b.drafts.assisted).toBe(true);
});
test("unreadable original drafts are reported and never overwritten", () => {
  const a = setup(
    new Map([["automaticity:v2:de:grammar-draft:broken", "{broken"]]),
  );
  a.drafts.load("broken");
  a.answer.value = "new";
  a.answer.handlers.input();
  expect(a.errors()).toBe(2);
  expect([...a.store.values()]).toEqual(["{broken"]);
});

test("two tabs merge answer and intent edits without reverting the latest draft", () => {
  const a = setup();
  a.drafts.load("A1:shared");
  a.answer.value = "My sister lives in Berlin.";
  a.answer.handlers.input();
  a.intent.value = "original meaning";
  a.intent.handlers.input();
  const b = setup(a.store);
  b.drafts.load("A1:shared");
  a.answer.value = "My sister has lived in Berlin since 2020.";
  a.answer.handlers.input();
  b.intent.value = "new meaning";
  b.intent.handlers.input();
  b.drafts.markAssisted();
  const c = setup(a.store);
  c.drafts.load("A1:shared");
  expect(c.answer.value).toBe("My sister has lived in Berlin since 2020.");
  expect(c.intent.value).toBe("new meaning");
  expect(c.drafts.assisted).toBe(true);
});

test("a stale tab marking assistance never writes its old text", () => {
  const a = setup();
  a.drafts.load("A1:shared");
  const b = setup(a.store);
  b.drafts.load("A1:shared");
  a.answer.value = "newer answer";
  a.answer.handlers.input();
  b.drafts.markAssisted();
  const c = setup(a.store);
  c.drafts.load("A1:shared");
  expect(c.answer.value).toBe("newer answer");
  expect(c.drafts.assisted).toBe(true);
});
test("legacy upgrade: old client changes intent without replacing newer answer", () => {
  const key = "automaticity:v2:de:grammar-draft:old";
  const old = {
    answer: "unfinished old answer",
    intent: "old intent",
    assisted: false,
  };
  const store = new Map([[key, JSON.stringify(old)]]);
  const a = setup(store);
  a.drafts.load("old");
  expect(a.answer.value).toBe(old.answer);
  a.answer.value = "new version answer";
  a.answer.handlers.input();
  // Simulate the pre-release code saving its entire stale snapshot.
  store.set(
    key,
    JSON.stringify({ ...old, intent: "legacy client changed intent" }),
  );
  const b = setup(store);
  b.drafts.load("old");
  expect(b.answer.value).toBe("new version answer");
  expect(b.intent.value).toBe("legacy client changed intent");
  expect(JSON.parse(store.get(key)).answer).toBe(old.answer);
});
test("legacy upgrade: both versions editing the same field preserves candidate", () => {
  const key = "automaticity:v2:de:grammar-draft:old";
  const old = { answer: "old", intent: "intent", assisted: false };
  const store = new Map([[key, JSON.stringify(old)]]);
  const a = setup(store);
  a.drafts.load("old");
  a.answer.value = "candidate answer";
  a.answer.handlers.input();
  store.set(key, JSON.stringify({ ...old, answer: "legacy edit" }));
  const b = setup(store);
  b.drafts.load("old");
  expect(b.answer.value).toBe("legacy edit");
  expect(
    JSON.parse(store.get(key + ":merged")).conflictVersions[0].answer,
  ).toBe("candidate answer");
});

// Zwei bereits gespeicherte lokale Antworten dürfen bei der nächsten
// Storage-Benachrichtigung nicht zu derselben Antwort werden.
test("same question in two tabs preserves the local answer and archives both versions",()=>{
 const a=setup(),key="automaticity:v2:de:grammar-draft:"+encodeURIComponent("A1:shared")+":merged";
 const b=setup(a.store);
 a.drafts.load("A1:shared");b.drafts.load("A1:shared");
 a.answer.value="Antwort aus Tab A.";a.answer.handlers.input();
 b.answer.value="Antwort aus Tab B.";b.answer.handlers.input();
 a.refresh(key);b.refresh(key);
 expect(a.answer.value).toBe("Antwort aus Tab A.");
 expect(b.answer.value).toBe("Antwort aus Tab B.");
 const stored=JSON.parse(a.store.get(key));
 expect(stored.answer).toBe("Antwort aus Tab B.");
 expect(stored.conflictVersions.some(v=>v.answer==="Antwort aus Tab A.")).toBe(true);
 const c=setup(a.store);c.drafts.load("A1:shared");
 expect(c.answer.value).toBe("Antwort aus Tab B.");
});

// Im Browser kann das Storage-Ereignis nach Fokus, aber vor dem ersten
// Input eintreffen. Der fremde Text darf dabei nicht in die Eingabe geraten.
test("remote draft cannot replace a focused field before its first input", () => {
  const a=setup(),b=setup(a.store),key="automaticity:v2:de:grammar-draft:"+encodeURIComponent("A1:focus-race")+":merged";
  a.drafts.load("A1:focus-race");b.drafts.load("A1:focus-race");
  b.answer.handlers.focus?.();
  a.answer.value="Antwort aus A.";a.answer.handlers.input();
  b.refresh(key);
  expect(b.answer.value).toBe("");
  expect(JSON.parse(a.store.get(key)).conflictVersions??[]).toEqual([]);
  b.answer.value="Antwort aus B.";b.answer.handlers.input();a.refresh(key);
  expect(a.answer.value).toBe("Antwort aus A.");
  expect(b.answer.value).toBe("Antwort aus B.");
  expect(JSON.parse(a.store.get(key)).conflictVersions.some(v=>v.answer==="Antwort aus A.")).toBe(true);
});
test("unmodified focus defers remote adoption only until blur", () => {
  const a=setup(),b=setup(a.store),key="automaticity:v2:de:grammar-draft:"+encodeURIComponent("A1:focus-only")+":merged";
  a.drafts.load("A1:focus-only");b.drafts.load("A1:focus-only");b.answer.handlers.focus?.();
  a.answer.value="Neue Antwort.";a.answer.handlers.input();b.refresh(key);
  expect(b.answer.value).toBe("");
  b.answer.handlers.blur?.();
  expect(b.answer.value).toBe("Neue Antwort.");
  expect(JSON.parse(a.store.get(key)).conflictVersions??[]).toEqual([]);
});
