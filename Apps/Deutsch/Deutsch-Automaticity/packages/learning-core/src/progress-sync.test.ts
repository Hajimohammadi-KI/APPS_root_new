import { test, expect } from "bun:test";
import { pairKeys, sealProgress, openProgress } from "./progress-crypto";
import {
  collectProgress,
  planChanges,
  writeChanges,
  readRows,
  hashes,
  resumeLink,
} from "./progress-state";
import { createCoach } from "./automaticity/daily-coach";
import { ownsStorageKey } from "./automaticity/storage";
import { connectionKey } from "./progress-sync";

const code = "AbCdEfGhIjKlMnOpQrStUvWxYz012345";
const pref = "automaticity:v2:de:",
  coach = pref + "daily-coach",
  draft = pref + "grammar-draft:1";
function store() {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
    key: (i: number) => [...m.keys()][i] ?? null,
  };
}
const sample = (goal = "Ziel") =>
  JSON.stringify(
    createCoach("de", "2026-12-22", {
      minutes: 45,
      goal,
      deadline: "2027-01-19",
      time: "16:00",
      available: 250,
      starter: false,
    }),
  );
const write = (text: string) =>
  JSON.stringify({ answer: text, intent: "", assisted: false });
test("the private code and server capability are independent, per language, with authenticated encryption", async () => {
  const de = await pairKeys(code, "de"),
    en = await pairKeys(code, "en");
  expect(de.bearer).not.toContain(code);
  expect(de.bearer).toHaveLength(43);
  expect(de.bearer).not.toBe(en.bearer);
  const message = sample("privat فارسی"),
    a = await sealProgress(de, message);
  expect(a).not.toContain("privat");
  expect(await sealProgress(de, message)).not.toBe(a);
  expect(await openProgress(de, a)).toBe(message);
  await expect(openProgress(en, a)).rejects.toThrow();
  await expect(
    openProgress(de, (a[0] === "A" ? "B" : "A") + a.slice(1)),
  ).rejects.toThrow();
  await expect(pairKeys("1234", "de")).rejects.toThrow();
});
test("only selected language progress, no credentials, profile, audio stores, consent or feedback", () => {
  const db = store();
  db.setItem(coach, sample());
  db.setItem(pref + "level", "B1");
  for (const k of [
    "automaticity:v2:en:level",
    connectionKey("de"),
    "study-suite:learner-profile:v1",
    pref + "legacy-snapshot",
    pref + "learner-feedback:1",
    "staff:secret",
    "GrammarAutomaticityV11_de",
  ])
    db.setItem(k, JSON.stringify({ settings: { apiKey: "private" } }));
  const snapshot = collectProgress(db, "de");
  expect(ownsStorageKey(connectionKey("de"), "de")).toBe(false);
  expect([...snapshot.keys()].sort()).toEqual([coach, pref + "level"].sort());
  expect(() => readRows([["automaticity:v2:en:level", "B1"]], "de")).toThrow();
  expect(() => readRows([[coach, "{}"]], "de")).toThrow();
  expect(() =>
    readRows([[pref + "event:1", '{"passed":true}']], "de"),
  ).toThrow();
});
test("three-way merge restores a draft after roaming and never silently replaces conflicting edits", async () => {
  const base = new Map([
    [draft, write("alt")],
    [coach, sample()],
  ]);
  const local = new Map(base),
    remote = new Map(base);
  remote.set(draft, write("Tablet"));
  local.set(coach, sample("Windows"));
  const changes = await planChanges(local, remote, await hashes(base), "de");
  expect(changes.conflicts).toEqual([]);
  expect(changes.rows.get(draft)).toBe(write("Tablet"));
  expect(changes.rows.get(coach)).toBe(sample("Windows"));
  local.set(draft, write("phone"));
  expect(
    (await planChanges(local, remote, await hashes(base), "de")).conflicts,
  ).toContain(draft);
  expect(
    (
      await planChanges(local, remote, await hashes(base), "de", "local")
    ).rows.get(draft),
  ).toBe(write("phone"));
  expect(
    (
      await planChanges(local, remote, await hashes(base), "de", "remote")
    ).rows.get(draft),
  ).toBe(write("Tablet"));
});
test("an explicit local choice cannot be replaced silently even if the other device changed later", async () => {
  const a = new Map([[pref + "level", "A1"]]),
    b = new Map([[pref + "level", "B2"]]);
  expect((await planChanges(a, b, await hashes(a), "de")).conflicts).toContain(
    pref + "level",
  );
});
test("independent lab completions are combined, never inferred", async () => {
  const k = "deutsch-automaticity:grammar-progress:v3";
  const { rows } = await planChanges(
    new Map([[k, '{"A1:sein":[0]}']]),
    new Map([[k, '{"A1:sein":[2]}']]),
    {},
    "de",
  );
  expect(JSON.parse(rows.get(k)!)).toEqual({ "A1:sein": [0, 2] });
});
test("quota failure rolls back the complete remote batch", () => {
  const db = store();
  db.setItem(draft, write("old"));
  const original = db.setItem;
  db.setItem = (key, value) => {
    if (key === coach) throw Error("quota");
    original(key, value);
  };
  const local = collectProgress(db, "de");
  expect(() =>
    writeChanges(
      db,
      local,
      new Map([
        [draft, write("new")],
        [coach, sample()],
      ]),
      "de",
    ),
  ).toThrow();
  expect(db.getItem(draft)).toBe(write("old"));
});
test("resume uses the task ID only, and the receiving device does not try to open an unavailable recording", () => {
  const session = {
    version: 2,
    taskId: "de.c.001.x",
    taskVersion: "v1",
    draft: "unfertig",
    startedAt: "2026-12-22T11:00:00Z",
    hintCount: 1,
    solutionRevealed: false,
    exampleSeen: false,
    selfReportedAssistance: false,
    audioId: "other-device",
    submittedId: null,
    previousAttemptId: null,
  };
  const db = store();
  db.setItem(pref + "session", JSON.stringify(session));
  const view = collectProgress(db, "de");
  expect(JSON.parse(view.get(pref + "session")!).audioId).toBeNull();
  const copy = new Map(view);
  copy.set(
    pref + "session",
    JSON.stringify({ ...session, draft: "updated", audioId: null }),
  );
  writeChanges(db, view, copy, "de");
  expect(JSON.parse(db.getItem(pref + "session")!).audioId).toBe(
    "other-device",
  );
  writeChanges(db, copy, new Map(), "de");
  expect(db.key(0)).toContain("archived-session:");
  expect(JSON.parse(db.getItem(db.key(0)!)!).audioId).toBe("other-device");
  expect(resumeLink(view, "de", "/practice")).toBe("/practice?task=de.c.001.x");
  expect(resumeLink(new Map(), "de", "//untrusted.com")).toBeNull();
});

import { createProgressSync } from "./progress-sync";
test("pair, pull, work offline, resume, confirm a conflict at the reviewed revision only, unlink and erase", async () => {
  let revision = 0,
    payload = "",
    token = "",
    offline = false;
  function device() {
    const db = store();
    let active = false;
    const client = createProgressSync("de", {
      db,
      path: () => "/coach",
      editing: () => active,
      refresh: () => {},
      send: async (secret, body) => {
        if (offline) throw new TypeError("offline");
        if (body.action === "create") {
          token = secret;
          payload = body.payload;
          revision++;
        }
        expect(secret).toBe(token);
        if (body.action === "write" || body.action === "delete") {
          expect(body.etag).toBe(String(revision));
          payload = body.action === "write" ? body.payload : "";
          revision++;
        }
        return { etag: String(revision), payload };
      },
    });
    return {
      client,
      db,
      editing: (flag: boolean) => {
        active = flag;
      },
    };
  }
  const a = device(),
    b = device();
  a.db.setItem(draft, write("first"));
  await a.client.create();
  expect(a.client.state().status).toBe("ready");
  expect(payload).not.toContain("first");
  await b.client.join(a.client.code());
  expect(b.db.getItem(draft)).toEqual(write("first"));
  b.db.setItem(draft, write("ipad"));
  offline = true;
  await b.client.sync();
  expect(b.client.state().status).toBe("offline");
  offline = false;
  await b.client.sync();
  a.editing(true);
  await a.client.sync();
  expect(a.client.state().status).toBe("pending");
  expect(a.db.getItem(draft)).toBe(write("first"));
  await a.client.apply();
  expect(a.db.getItem(draft)).toBe(write("ipad"));
  a.editing(false);
  a.db.setItem(draft, write("mac"));
  b.db.setItem(draft, write("phone"));
  await b.client.sync();
  await a.client.sync();
  expect(a.client.state().status).toBe("conflict");
  b.db.setItem(draft, write("phone2"));
  await b.client.sync();
  await a.client.resolve("remote");
  expect(a.db.getItem(draft)).toBe(write("mac"));
  await a.client.resolve("remote");
  expect(a.db.getItem(draft)).toBe(write("phone2"));
  a.client.disconnect();
  expect(a.client.code()).toBe("");
  expect(a.db.getItem(draft)).toBe(write("phone2"));
  b.db.setItem(coach, "bad");
  b.client.restore();
  expect(b.client.state().connected).toBe(true);
  await b.client.erase();
  expect(payload).toEqual("");
  expect(b.client.code()).toBe("");
});
test("a missing remote level never clears an explicit choice", async () => {
  const a = new Map([[pref + "level", "B1"]]);
  expect(
    (await planChanges(a, new Map(), await hashes(a), "de")).conflicts.length,
  ).toBe(1);
});

test("imported coach state with private fields cannot enter sync", () => {
  const db = store();
  db.setItem(
    coach,
    JSON.stringify({ ...JSON.parse(sample()), apiKey: "private" }),
  );
  expect(() => collectProgress(db, "de")).toThrow();
  db.setItem(
    coach,
    JSON.stringify({
      ...JSON.parse(sample()),
      extra: { audioBase64: "private" },
    }),
  );
  expect(() => collectProgress(db, "de")).toThrow();
});

test("studio transcripts resume with their review flag", () => {
  const db = store();
  const key = pref + "studio-draft:topic";
  const doc = JSON.stringify({
    version: 1,
    language: "de",
    topicId: "topic",
    transcript: "Hallo",
    reviewRequired: true,
  });
  db.setItem(key, doc);
  expect(readRows([...collectProgress(db, "de")], "de").get(key)).toBe(doc);
  expect(() => readRows([[key, doc.replace('"de"', '"en"')]], "de")).toThrow();
});
test("stale legacy tabs cannot erase immutable attempts", async () => {
  const key = "legacy:de:attempts:1",
    existing = new Map([[key, "answer"]]);
  expect(
    (await planChanges(new Map(), existing, await hashes(existing), "de")).rows,
  ).toEqual(existing);
});
test("a locally selected English lab topic needs consent before being switched", async () => {
  const key = "english-automaticity:grammar-progress:v2",
    a = new Map([[key, '{"activeTopic":"First","completed":["a"]}']]),
    b = new Map([[key, '{"activeTopic":"Next","completed":["b"]}']]);
  expect((await planChanges(a, b, await hashes(a), "en")).conflicts).toContain(
    key,
  );
  expect(
    JSON.parse(
      (await planChanges(a, b, await hashes(a), "en", "local")).rows.get(key)!,
    ),
  ).toEqual({ activeTopic: "First", completed: ["a", "b"] });
});

test("typing during an upload never conflicts with the acknowledged update", async () => {
  const db = store();
  let payload = "",
    i = 0;
  const client = createProgressSync("de", {
    db,
    path: () => "/coach",
    editing: () => false,
    refresh: () => {},
    send: async (_, body) => {
      if (body.action === "create" || body.action === "write") {
        payload = body.payload;
        i++;
        if (i === 2) db.setItem(draft, write("ab"));
      }
      return { etag: String(i), payload };
    },
  });
  await client.create();
  db.setItem(draft, write("a"));
  await client.sync();
  await client.sync();
  expect(client.state().status).toBe("ready");
  expect(i).toBe(3);
  expect(db.getItem(draft)).toBe(write("ab"));
});
test("resume links keep only a matching Studio draft topic, never external URLs", () => {
  const rows = new Map([
    [
      pref + "studio-draft:topic",
      JSON.stringify({
        version: 1,
        language: "de",
        topicId: "topic",
        transcript: "Hallo",
        reviewRequired: true,
      }),
    ],
  ]);
  expect(
    resumeLink(rows, "de", "/studio?resume=topic&return=https://example.com"),
  ).toBe("/studio?resume=topic");
  expect(resumeLink(rows, "de", "/studio?resume=missing")).toBe("/studio");
  expect(resumeLink(new Map(), "en", "/integrated-skills")).toBe(
    "/integrated-skills",
  );
});

test("German grammar resume allows bounded lesson and exercise coordinates only", () => {
  const path = "/grammatik?unit=41&exercise=2";
  expect(
    resumeLink(new Map(), "de", path + "&return=https://example.com"),
  ).toBe(path);
  expect(resumeLink(new Map(), "de", "/grammatik?unit=-1&exercise=2")).toBe(
    "/grammatik",
  );
  expect(resumeLink(new Map(), "en", path)).toBeNull();
});

test("integrated skills advances automatically only with evidence for the current step", async () => {
  const k = "legacy:en:integratedSkills:active";
  const step =
    "legacy:en:integratedSkills:a1-introductions%3Alistening%3Aunderstand%3Acontent-20261222";
  const old = {
    activeLevel: "A1",
    activeUnitId: "a1-introductions",
    activeSkill: "listening",
    activeStep: 0,
  };
  const local = new Map([[k, JSON.stringify(old)]]);
  const cloud = new Map([[k, JSON.stringify({ ...old, activeStep: 1 })]]);
  expect(
    (await planChanges(local, cloud, await hashes(local), "en")).conflicts,
  ).toContain(k);
  cloud.set(step, JSON.stringify({ completedAt: "2026-12-22T11:00:00Z" }));
  const result = await planChanges(local, cloud, await hashes(local), "en");
  expect(result.conflicts).toEqual([]);
  expect(result.rows).toEqual(cloud);
});
