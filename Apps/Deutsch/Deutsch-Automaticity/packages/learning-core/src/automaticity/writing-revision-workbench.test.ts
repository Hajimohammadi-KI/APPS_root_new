import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import c2Prompts from "./c2-writing-revision-prompts.json";
import {
  buildWritingRevisionPlan,
  emptyWritingRevision,
  quotePresence,
  WritingRevisionJournal,
  writingRevisionContext,
  writingRevisionPacket,
  type WritingRevisionSource,
} from "./writing-revision-workbench";

const source = (
  language: "en" | "de" = "en",
  level = "A1",
): WritingRevisionSource => ({
  language,
  level,
  topic: "Past events",
  rule: "Use the requested past form.",
  task: {
    modality: "writing",
    answerPolicy: "open",
    prompt: "Describe what you did yesterday.",
    sourceId: "authored-example",
  },
  response:
    language === "en"
      ? "Yesterday I go to school."
      : "Gestern gehe ich zur Schule.",
  attemptId: `attempt-${language}-${level}`,
  taskId: `${language}.test.${level}`,
  taskVersion: "1",
  rubricVersion: "1",
  responseSha256: "response-hash",
});
const memoryStore = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
};

describe("active free-writing revision", () => {
  test("the C2 prompt allowlist matches the 38 exact authored written task definitions", () => {
    let root = import.meta.dir;
    for (
      let depth = 0;
      depth < 10 &&
      !existsSync(join(root, "docs", "language-apps-roadmap.json"));
      depth++
    )
      root = dirname(root);
    const authored: Record<string, string> = {};
    for (const [language, folder] of [
      ["en", "English/English-Automaticity"],
      ["de", "Deutsch/Deutsch-Automaticity"],
    ]) {
      const pack = JSON.parse(
        readFileSync(
          join(
            root,
            `Apps/${folder}/apps/web/public/learning-core/curriculum-${language}.json`,
          ),
          "utf8",
        ),
      ) as {
        units: {
          tasks: {
            id: string;
            modality: string;
            answerPolicy: string;
            prompt: string;
          }[];
        }[];
      };
      for (const unit of pack.units)
        for (const task of unit.tasks)
          if (
            task.id.endsWith(".c2-transfer-20261112") &&
            task.modality === "writing" &&
            task.answerPolicy === "open"
          )
            authored[task.id] = task.prompt;
    }
    expect(Object.keys(authored)).toHaveLength(38);
    expect(c2Prompts).toEqual(authored);
  });
  test("every language and level gets three concrete authored prompts without assessment", () => {
    const goals = new Set<string>();
    for (const language of ["en", "de"] as const)
      for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
        const original = source(language, level);
        const before = JSON.stringify(original);
        const plan = buildWritingRevisionPlan(original, "fa");
        expect(plan?.criteria).toHaveLength(3);
        expect(plan?.taskPrompt).toBe(original.task.prompt);
        expect(plan?.rule).toBe(original.rule);
        expect(plan?.original).toBe(original.response);
        expect(plan?.kind).toBe("learner_revision");
        expect(plan).not.toHaveProperty("verdict");
        expect(plan).not.toHaveProperty("score");
        expect(JSON.stringify(original)).toBe(before);
        goals.add(plan!.criteria[2]!.prompt);
      }
    expect(goals.size).toBe(6);
  });

  test("closed, reflection, spoken, empty and unsupported-level inputs have no workbench", () => {
    for (const value of [
      null,
      undefined,
      {},
      { ...source(), response: " " },
      { ...source(), level: "C3" },
      { ...source(), task: { ...source().task, answerPolicy: "closed" } },
      { ...source(), task: { ...source().task, answerPolicy: "reflection" } },
      { ...source(), task: { ...source().task, modality: "speaking" } },
    ])
      expect(
        buildWritingRevisionPlan(value as WritingRevisionSource, "en"),
      ).toBeNull();
  });

  test("task-specific C2 guidance belongs only to its authored task version and context", () => {
    const c2 = {
      ...source("en", "C2"),
      taskId:
        "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
      taskVersion: "2026-11-12.4",
      task: {
        ...source().task,
        prompt:
          c2Prompts[
            "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112"
          ],
        sourceId:
          "authored-c2-transfer-2026-11-12.4:en.c.080.transfer.0.writing.clarity-202611064",
      },
    };
    expect(buildWritingRevisionPlan(c2, "en")?.criteria[0]?.prompt).toContain(
      "friendly",
    );
    expect(
      buildWritingRevisionPlan({ ...c2, taskVersion: "changed" }, "en")
        ?.criteria[0]?.prompt,
    ).not.toContain("friendly");
    expect(
      buildWritingRevisionPlan(
        { ...c2, task: { ...c2.task, sourceId: "different" } },
        "en",
      )?.criteria[0]?.prompt,
    ).not.toContain("friendly");
    expect(
      buildWritingRevisionPlan(
        { ...c2, task: { ...c2.task, prompt: source().task.prompt } },
        "en",
      )?.criteria[0]?.prompt,
    ).not.toContain("friendly");
    expect(writingRevisionContext(c2)).not.toBe(
      writingRevisionContext({
        ...c2,
        task: { ...c2.task, prompt: "Changed prompt." },
      }),
    );
    expect(writingRevisionContext(c2)).not.toBe(
      writingRevisionContext({ ...c2, response: c2.response + " " }),
    );
  });

  test("finding an exact quotation proves presence only, including a grammatically wrong sentence", () => {
    expect(quotePresence("I go", source().response)).toBe("present");
    expect(quotePresence("I went", source().response)).toBe("missing");
    expect(quotePresence(" ", source().response)).toBe("empty");
    expect(quotePresence("zur Schule", source("de").response)).toBe("present");
    expect(quotePresence("🙂", "🙂 <script> & فارسی")).toBe("present");
  });

  test("a revision resumes independently of the original attempt and keeps changed-task branches", () => {
    const store = memoryStore();
    const journal = new WritingRevisionJournal(() => store);
    const original = source();
    const draft = {
      ...emptyWritingRevision(),
      revision: "Yesterday I went to school.",
      taskQuote: "yesterday",
      evidence: {
        task: {
          source: "revision" as const,
          quote: "I went",
          note: "Past event.",
        },
      },
    };
    expect(journal.write(original, draft, 1)).toBe(true);
    expect(journal.read(original).state).toEqual(draft);
    expect(
      new WritingRevisionJournal(() => store).read(original).state,
    ).toEqual(draft);
    expect(journal.read({ ...original, taskVersion: "2" }).state.revision).toBe(
      "",
    );
    expect(journal.read(original).state.revision).toBe(draft.revision);
    expect(original.response).toBe("Yesterday I go to school.");
    expect(
      [...store.data.keys()].every((key) =>
        key.startsWith("automaticity:v3:en:followups:"),
      ),
    ).toBe(true);
  });

  test("blocked Storage getter and quota errors keep independent in-memory revisions across remounts", () => {
    for (const access of [
      () => {
        throw new Error("blocked");
      },
      () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error("quota");
        },
      }),
    ]) {
      const original = {
        ...source(),
        attemptId: `unavailable-${Math.random()}`,
      };
      const journal = new WritingRevisionJournal(access);
      const draft = {
        ...emptyWritingRevision(),
        revision: "A draft that must remain visible.",
      };
      expect(journal.write(original, draft, 2)).toBe(false);
      expect(new WritingRevisionJournal(access).read(original)).toMatchObject({
        state: draft,
        saved: false,
      });
      expect(
        new WritingRevisionJournal(access).read({
          ...original,
          responseSha256: "changed",
        }).state.revision,
      ).toBe("");
    }
  });

  test("a stale tab cannot erase another tab's explicit revision when it edits only evidence", () => {
    const store = memoryStore();
    const original = { ...source(), attemptId: "two-tabs" };
    const firstTab = new WritingRevisionJournal(() => store);
    const secondTab = new WritingRevisionJournal(() => store);
    const firstState = firstTab.read(original).state;
    const staleState = secondTab.read(original).state;
    expect(
      firstTab.write(
        original,
        { ...firstState, revision: "First tab's explicit revision." },
        100,
      ),
    ).toBe(true);
    const secondDraft = {
      ...staleState,
      evidence: {
        task: {
          source: "original" as const,
          quote: "Yesterday",
          note: "Second tab's own note.",
        },
      },
    };
    const durableBefore = [...store.data.values()][0];
    expect(secondTab.write(original, secondDraft, 101)).toBe(false);
    expect([...store.data.values()][0]).toBe(durableBefore);
    const remounted = new WritingRevisionJournal(() => store);
    expect(remounted.read(original)).toMatchObject({
      state: secondDraft,
      saved: false,
    });
    expect(
      remounted.write(
        original,
        { ...secondDraft, note: "A later local note." },
        102,
      ),
    ).toBe(false);
    expect([...store.data.values()][0]).toBe(durableBefore);
  });

  test("malformed stored revisions cannot replace an explicit learner draft", () => {
    const store = memoryStore();
    const journal = new WritingRevisionJournal(() => store);
    const original = { ...source(), attemptId: "malformed" };
    const draft = { ...emptyWritingRevision(), revision: "Keep me." };
    journal.write(original, draft, 3);
    const key = [...store.data.keys()][0]!;
    store.data.set(key, "not JSON");
    expect(journal.read(original).state.revision).toBe("Keep me.");
    expect(journal.read(original).saved).toBe(false);
    expect(
      journal.write(original, { ...draft, revision: "" }, Number.NaN),
    ).toBe(false);
    expect(journal.read(original).state.revision).toBe("Keep me.");
  });

  test("download packet contains only this response and unverified notes, never a grade", () => {
    const original = source();
    const draft = {
      ...emptyWritingRevision(),
      revision: "Yesterday I went to school.",
      note: "A learner's own note.",
    };
    const packet = JSON.parse(writingRevisionPacket(original, draft));
    expect(packet.original).toBe(original.response);
    expect(packet.revision).toBe(draft.revision);
    expect(packet.task.prompt).toBe(original.task.prompt);
    expect(packet.status).toBe("unverified_learner_revision");
    expect(packet.criteria).toHaveLength(3);
    expect(packet).not.toHaveProperty("assessment");
    expect(packet).not.toHaveProperty("score");
    expect(packet).not.toHaveProperty("profile");
    expect(packet).not.toHaveProperty("history");
  });

  test("invalid revision payloads and excessive input never erase the current learner draft", () => {
    const store = memoryStore();
    const journal = new WritingRevisionJournal(() => store);
    const original = { ...source(), attemptId: "invalid-revisions" };
    const state = {
      ...emptyWritingRevision(),
      revision: "Keep this explicit choice.",
    };
    journal.write(original, state, 20);
    for (const invalid of [
      null,
      {},
      { ...state, score: 10 },
      { ...state, revision: "x".repeat(100001) },
      { ...state, taskQuote: "x".repeat(6001) },
      {
        ...state,
        evidence: { task: { source: "server", quote: "I go", note: "" } },
      },
      {
        ...state,
        evidence: { alien: { source: "original", quote: "I go", note: "" } },
      },
    ]) {
      expect(journal.write(original, invalid as never, 21)).toBe(false);
      expect(journal.read(original).state.revision).toBe(state.revision);
    }
    expect(() => writingRevisionPacket(original, {} as never)).toThrow();
    expect(
      buildWritingRevisionPlan({ ...original, response: "x".repeat(100001) }),
    ).toBeNull();
    const long = {
      ...original,
      attemptId: "long-state",
      response: "Long Unicode 🙂 paragraph. ".repeat(3000),
    };
    expect(buildWritingRevisionPlan(long)?.original).toBe(long.response);
    expect(
      journal.write(
        long,
        { ...emptyWritingRevision(), revision: long.response },
        22,
      ),
    ).toBe(true);
    expect(journal.read(long).state.revision).toBe(long.response);
  });
});
