import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import type { AttemptEvent } from "../shared/learning-core/src/automaticity/contracts";
import {
  activePracticeTasks,
  type CurriculumPack,
  type PracticeTask,
} from "../shared/learning-core/src/automaticity/curriculum";
import { isCheckedTask } from "../shared/learning-core/src/automaticity/selector";
import {
  resolveLearningPath,
  saveLearningPathChoice,
} from "../shared/learning-core/src/automaticity/learning-path";
import {
  appendAutomaticityEvent,
  sessionKey,
  type LocalStore,
} from "../shared/learning-core/src/automaticity/storage";
// Exercise the published data shape against the same validators as the live lesson.
import { gapFill, normalizeText } from "../shared/learning-core/src/text";
// Test the real closed-answer policy with synthetic keys and wrong options.
// In particular, a case-sensitive spelling contrast must survive the UI.
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";
// Exercise the actual help picker without changing its fallback examples.
import { examplesForPractice } from "../shared/learning-core/src/automaticity/practice-examples";
import {
  auditGapCue,
  auditClosedTask,
  correctionSource,
  optionDistractors,
} from "../shared/learning-core/src/automaticity/curriculum-audit";
import { addBeginnerPractice } from "./lib/beginner-practice";
// Exercise the later pass independently of any existing approval metadata.
import { addUpperPractice } from "./lib/upper-practice";
// Teaching examples belong to the unit, outside the accepted key set.
import { addDailyExamples } from "./lib/daily-practice";
import { dailyExamples } from "../shared/learning-core/content/daily-examples";

// Replay the same read-only resolver as Home and Continue. A completed
// session is still in storage after submission, unlike a fresh visit.
function history() {
  const bytes = new Map<string, string>();
  const store: LocalStore = {
    get length() {
      return bytes.size;
    },
    key: (index) => Array.from(bytes.keys())[index] ?? null,
    getItem: (key) => bytes.get(key) ?? null,
    setItem: (key, value) => {
      bytes.set(key, value);
    },
    removeItem: (key) => {
      bytes.delete(key);
    },
  };
  return { store, bytes };
}

// Only ungraded fixture attempts are needed to exercise rotation. No
// assessment, reviewer approval or mastery evidence is manufactured.
function remember(
  store: LocalStore,
  pack: CurriculumPack,
  task: PracticeTask,
  at: string,
  session: boolean,
) {
  const text = task.solution!;
  const attempt: AttemptEvent = {
    version: 2,
    type: "attempt",
    language: pack.language,
    id: "trial-" + at,
    at,
    task,
    response: {
      text,
      sha256: createHash("sha256").update(text).digest("hex"),
      originalTranscriptSha256: null,
      transcriptEdited: false,
    },
    timing: {
      startedAt: at,
      source: "unavailable",
      firstInputMs: null,
      activeMs: null,
    },
    assistance: {
      hintCount: 0,
      exampleSeen: false,
      solutionRevealed: false,
      selfReportedAssistance: false,
    },
    audio: null,
    previousAttemptId: null,
  };
  appendAutomaticityEvent(store, attempt);
  if (session)
    store.setItem(
      sessionKey(pack.language),
      JSON.stringify({
        version: 2,
        taskId: task.id,
        taskVersion: task.version,
        draft: text,
        startedAt: at,
        ...attempt.assistance,
        previousAttemptId: null,
        submittedId: attempt.id,
        audioId: null,
      }),
    );
}

// Count the sentence itself so duplicates with different IDs, apostrophes
// or punctuation cannot inflate the number of exercises available.
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, "");
for (const [language, app] of [
  ["en", "English"],
  ["de", "Deutsch"],
] as const) {
  const pack = (await Bun.file(
    `Apps/${app}/${app}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`,
  ).json()) as CurriculumPack;
  // Pin the append-only migration. Existing content, lesson cycles, evidence
  // identities and retirement records must survive an idempotent rebuild.
  // Keep the earlier A1–A2 migration independently reproducible, while the
  // safety checks below apply to both generations of writing exercises.
  const beginner = (t: PracticeTask) =>
    t.sourceId.startsWith("beginner-2026-12-27.1:");
  const upper = (t: PracticeTask) =>
    t.sourceId.startsWith("upper-2026-12-27.2:");
  const issued = (t: PracticeTask) => beginner(t) || upper(t);

  // Replay the B1–C2 append with the original pack version. Neither a
  // rebuild nor a subsequent edit may silently replace an issued task.
  test(
    language + " keeps old tasks and rejects changed upper-level rows",
    () => {
      const previous = {
        ...pack,
        version: "2026-12-27.1",
        units: pack.units.map((unit) => ({
          ...unit,
          tasks: unit.tasks.filter((task) => !upper(task)),
        })),
      };
      const snapshot = JSON.stringify(previous);
      expect(addUpperPractice(previous)).toEqual(pack);
      expect(JSON.stringify(previous)).toBe(snapshot);
      expect(addUpperPractice(pack)).toEqual(pack);
      const conflict = structuredClone(pack);
      const old = conflict.units.flatMap((unit) => unit.tasks).find(upper)!;
      old.hints = ["Edited after issue"];
      expect(() => addUpperPractice(conflict)).toThrow(
        "Changed upper definition",
      );
    },
  );

  // These readings are grammatical with a different meaning. An exercise
  // must never present them as errors just because the key says something else.
  test(
    language + " keeps valid alternative readings out of wrong options",
    () => {
      const valid =
        language === "en"
          ? [
              "His is at the door.",
              "We didn't saw the sign.",
              "We often call one other after school.",
              "The players thanked one other.",
              "It was the better day of our trip.",
              "Very little people know this song.",
              "That was an annoyed sound.",
              // Collective agreement and the number of the omitted noun
              // depend on the intended reading, not the first noun alone.
              "How long have the council been repairing this road?",
              "The small vase cracked, but the large ones survived.",
              "I prefer the blue mugs to the green one.",
              "The first proposal failed, but the revised ones passed.",
              "Our first attempt took twice as long as the second ones.",
              "She is used to work with children.",
              "No one has called for lunchtime.",
            ]
          : [
              "Wie geht es ihr heute?",
              "Eva frage den Lehrer.",
              "Tom werde uns anrufen.",
              "Ich schiebe den Koffer unter dem Bett.",
              "Nora denkt oft für ihre Familie in Bremen.",
              // A temporal or spatial adjunct can be grammatical where
              // the exercise intended an object, and an absolute phrase
              // can give a participle a different subject.
              "Ich erinnere mich an diesem besonderen Abend.",
              "Die Kosten berücksichtigt, entschied er sich für den Zug.",
              "Die Brücke, über der wir jeden Morgen gehen, wird saniert.",
              "Der Sturm, den die Küste erreichte, verlor an Kraft.",
            ];
      const mistakes = new Set(
        pack.units.flatMap((unit) =>
          unit.tasks
            .filter(issued)
            .flatMap((t) =>
              t.responseKind === "correction"
                ? [correctionSource(t.prompt)]
                : optionDistractors(t),
            ),
        ),
      );
      expect(valid.filter((sentence) => mistakes.has(sentence))).toEqual([]);
    },
  );

  test(
    language +
      " only adds the two beginner levels without rewriting existing tasks",
    () => {
      const previous = {
        ...pack,
        units: pack.units.map((u) => ({
          ...u,
          tasks: u.tasks.filter((t) => !beginner(t)),
        })),
      };
      const before = JSON.stringify(previous);
      expect(addBeginnerPractice(previous)).toEqual(pack);
      expect(JSON.stringify(previous)).toBe(before);
      expect(addBeginnerPractice(pack)).toEqual(pack);
      const conflict = structuredClone(pack);
      const old = conflict.units.flatMap((u) => u.tasks).find(beginner)!;
      old.hints = ["Changed after release"];
      expect(() => addBeginnerPractice(conflict)).toThrow(
        "Changed beginner definition",
      );
    },
  );

  // A new key can consume a topic's last fallback example, leaving even
  // older tasks without help. Cover retrieval, variation and repair.
  test(
    language +
      " keeps a distinct help example for every closed writing exercise",
    () => {
      const missing = new Set<string>();
      for (const unit of pack.units) {
        for (const task of activePracticeTasks(unit).filter(
          (task) =>
            task.partition === "practice" &&
            task.modality === "writing" &&
            task.answerPolicy === "closed" &&
            task.solution,
        )) {
          const examples = examplesForPractice(unit, task);
          if (!examples.length) missing.add(unit.id);
          for (const example of examples) {
            expect(key(example), task.id).not.toContain(key(task.solution!));
          }
        }
      }
      expect([...missing]).toEqual([]);
    },
  );

  // Replay only the added examples. Neither old examples nor answer lists
  // may change, and no example can serve as its own practice key.
  test(language + " appends independent teaching examples exactly once", () => {
    const before = {
      ...pack,
      units: pack.units.map((unit) => ({
        ...unit,
        examples: unit.examples.filter(
          (example) => example !== dailyExamples[unit.id],
        ),
      })),
    };
    const snapshot = JSON.stringify(before);
    expect(addDailyExamples(before)).toEqual(pack);
    expect(JSON.stringify(before)).toBe(snapshot);
    expect(addDailyExamples(pack)).toEqual(pack);
    for (const [id, example] of Object.entries(dailyExamples)) {
      if (!id.startsWith(language + ".")) continue;
      const unit = pack.units.find((row) => row.id === id)!;
      expect(
        unit.examples.filter((s) => s === example),
        id,
      ).toHaveLength(1);
      for (const task of activePracticeTasks(unit).filter(
        (row) => row.answerPolicy === "closed",
      )) {
        for (const answer of task.acceptedAnswers) {
          expect(key(example), task.id).not.toContain(key(answer));
        }
      }
    }
  });

  // Look for repeated keys across levels and historical answers too. For a
  // distractor, spaces and apostrophes matter (its and it's are different).
  test(
    language +
      " fresh sentences stay solvable, distinct and pending teacher review",
    () => {
      const all = pack.units.flatMap((u) => u.tasks);
      const known = new Set(
        all
          .filter((t) => !issued(t))
          .flatMap((t) => t.acceptedAnswers)
          .map(key),
      );
      const right = new Set(
        all.flatMap((t) => t.acceptedAnswers).map((a) => normalizeText(a)),
      );
      for (const unit of pack.units) {
        const extra = unit.tasks.filter(issued);
        // A later expansion must never leak across the two level ranges.
        const fromThisBank = ["A1", "A2"].includes(unit.level)
          ? beginner
          : upper;
        expect(extra.every(fromThisBank), unit.id).toBe(true);
        const active = new Set(activePracticeTasks(unit).map((t) => t.id));
        for (const stage of ["retrieve", "vary"])
          expect(
            extra.filter((t) => t.stage === stage),
            unit.id,
          ).toHaveLength(16);
        for (const t of extra) {
          const answer = t.solution!;
          expect(active.has(t.id), t.id).toBe(true);
          expect(isCheckedTask(t), t.id).toBe(true);
          expect(t.contentReview, t.id).toBe("authored");
          expect(t.partition).toBe("practice");
          expect(t.transferCondition).toBe("none");
          expect(t.constructionAssessment).toBeUndefined();
          expect(t.acceptedAnswers).toEqual([answer]);
          // A task's own key must work through the actual lesson contract,
          // including capitalisation and its optional terminal full stop.
          const closed = {
            ...t,
            terminalFullStop: t.normalisation.terminalFullStop,
          };
          expect(
            checkClosedAnswer(closed, answer, language).verdict,
            t.id,
          ).toBe("pass");
          expect(t.prompt, t.id).not.toContain(answer);
          expect(known.has(key(answer)), t.id).toBe(false);
          known.add(key(answer));
          expect(
            [...auditClosedTask(t), ...auditGapCue(t, language)],
            t.id,
          ).toEqual([]);
          const other = optionDistractors(t);
          if (t.responseKind === "correction")
            other.push(correctionSource(t.prompt)!);
          else expect(gapFill(t.prompt, answer), t.id).toBeTruthy();
          if (t.prompt.includes(" / ") || t.responseKind === "correction")
            expect(other, t.id).toHaveLength(1);
          for (const example of other) {
            expect(right.has(normalizeText(example)), t.id).toBe(false);
            // Text equality alone misses alternate acceptance paths. A
            // supplied distractor must yield a repair, never a pass.
            expect(
              checkClosedAnswer(closed, example, language).verdict,
              t.id,
            ).toBe("needs_repair");
          }
        }
      }
    },
    30000,
  );
  // Direct entrants can start at any of the six levels. A receipt left
  // after submitting must not masquerade as an explicit subject choice.
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"] as const) {
    const label = language + " " + level;
    const units = pack.units.filter((u) => u.level === level);
    const start = "2026-12-27T09:00:00.000Z";
    for (const session of [true, false]) {
      test(
        label +
          (session ? " Continue" : " Home") +
          " reaches fresh topics with a level-only choice",
        () => {
          const { store } = history();
          saveLearningPathChoice(store, language, { level }, start);
          const topics = new Set<string>(),
            answers = new Set<string>();
          // Several English B1–C1 topics refer to a C2 construction. A
          // level-only learner must be able to reach them without visiting C2.
          for (let i = 0; i < units.length; i++) {
            const at = new Date(Date.parse(start) + i * 60_000).toISOString();
            const next = resolveLearningPath(pack, store, at)!;
            expect(next.level).toBe(level);
            expect(isCheckedTask(next.task)).toBe(true);
            // German A1 has a deliberate introductory sequence that takes
            // precedence over the generic ordering of prerequisite links.
            if (language !== "de" || level !== "A1")
              for (const id of next.unit.prerequisites) {
                if (units.some((unit) => unit.id === id))
                  expect(topics.has(id), next.unit.id).toBe(true);
              }
            topics.add(next.unit.id);
            answers.add(key(next.task.solution!));
            remember(store, pack, next.task, at, session);
          }
          expect(topics.size).toBe(units.length);
          expect(answers.size).toBe(units.length);
        },
      );
    }

    // At twelve answers per day, run through both sides of the 24-hour
    // review boundary. Distinct content, not a different time or task ID,
    // is what the learner should see on this uninterrupted practice path.
    test(
      label + " has a month of fresh daily recommendations at twelve per day",
      () => {
        const { store } = history();
        saveLearningPathChoice(store, language, { level }, start);
        const offsets = [0, -75, 90, -30, 45, -80, 120];
        const seen = new Set<string>();
        let reviews = 0;
        for (let day = 0; day < 30; day++) {
          const minutes = day * 1440 + offsets[day % offsets.length]!;
          for (let i = 0; i < 12; i++) {
            const at = new Date(
              Date.parse(start) + (minutes + i) * 60_000,
            ).toISOString();
            const next = resolveLearningPath(pack, store, at)!;
            expect(next.level).toBe(level);
            if (next.reason === "due_review") reviews++;
            const answer = key(next.task.solution!);
            expect(seen.has(answer), next.task.id).toBe(false);
            seen.add(answer);
            remember(store, pack, next.task, at, true);
          }
        }
        expect(reviews).toBeGreaterThan(0);
        expect(seen.size).toBe(360);
      },
      60_000,
    );

    // Explicitly choosing a topic is different from continuing an automatic
    // suggestion. Preserve that intent, even with a submitted session on disk.
    test(
      label +
        " keeps a pinned topic, the exact draft bytes and the original prerequisites",
      () => {
        const { store, bytes } = history();
        const unit = units[0]!;
        const prior = structuredClone(unit.prerequisites);
        saveLearningPathChoice(
          store,
          language,
          { level, constructionId: unit.id },
          start,
        );
        const first = resolveLearningPath(pack, store, start)!;
        remember(store, pack, first.task, start, true);
        const previous = [...bytes];
        const next = resolveLearningPath(
          pack,
          store,
          "2026-12-27T09:01:00.000Z",
        )!;
        expect(next.unit.id).toBe(unit.id);
        expect(next.task.id).not.toBe(first.task.id);
        expect([...bytes]).toEqual(previous);
        expect(unit.prerequisites).toEqual(prior);
      },
    );

    // A learner can practise the same topic every day. Reserve a month of
    // fresh sentences per topic, excluding optional speech, repairs and tests.
    test(
      label + " every topic has at least 32 different daily sentences",
      () => {
        expect(units.length).toBeGreaterThan(0);
        const short: string[] = [];
        for (const unit of units) {
          const pool = activePracticeTasks(unit).filter(
            (t) =>
              t.partition === "practice" &&
              isCheckedTask(t) &&
              ["retrieve", "vary"].includes(t.stage),
          );
          const count = new Set(pool.map((t) => key(t.solution!))).size;
          if (count < 32) short.push(unit.id + "=" + count);
        }
        expect(short).toEqual([]);
      },
    );

    // Test the learner-facing route for every topic. A large catalog alone
    // cannot show whether a fixed topic actually reaches its later exercises.
    test(
      label + " all pinned topics deliver 32 distinct daily sentences",
      () => {
        for (const unit of units) {
          const { store } = history();
          saveLearningPathChoice(
            store,
            language,
            { level, constructionId: unit.id },
            start,
          );
          const preference = `automaticity:v2:${language}:choice`;
          const original = store.getItem(preference);
          const seen = new Set<string>();
          for (let day = 0; day < 32; day++) {
            const at = new Date(
              Date.parse(start) + day * 86_400_000,
            ).toISOString();
            const next = resolveLearningPath(pack, store, at)!;
            expect(next.unit.id).toBe(unit.id);
            expect(next.source).toBe("saved_choice");
            seen.add(key(next.task.solution!));
            remember(store, pack, next.task, at, true);
          }
          expect(seen.size, unit.id).toBe(32);
          expect(store.getItem(preference)).toBe(original);
        }
      },
      30_000,
    );

    // A due review must still use the same topic. Reuse an untried sentence
    // until a month's daily visits have passed, even with no approved grades.
    test(
      label +
        " due practice retains its topic with a different sentence for 30 days",
      () => {
        const { store } = history();
        const seen = new Set<string>();
        const first = resolveLearningPath(pack, store, start, { level })!;
        for (let day = 0; day < 30; day++) {
          const at = new Date(
            Date.parse(start) + day * 86_400_000,
          ).toISOString();
          const next = resolveLearningPath(pack, store, at, { level })!;
          if (day > 0) expect(next.reason).toBe("due_review");
          expect(next.unit.id).toBe(first.unit.id);
          expect(next.unit.prerequisites).toEqual(
            units.find((u) => u.id === next.unit.id)!.prerequisites,
          );
          seen.add(key(next.task.solution!));
          remember(store, pack, next.task, at, true);
        }
        expect(seen.size).toBe(30);
      },
    );
  }
}
