import { expect, test } from "bun:test";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";
import {
  correctionSource,
  optionDistractors,
} from "../shared/learning-core/src/automaticity/curriculum-audit";
import { lessonInstructions } from "../shared/learning-core/src/automaticity/lesson-instructions";
import { freeWritingHints } from "../shared/learning-core/src/free-writing";
// Exercise the idempotent authoring pass and its protection of earlier learner work.
import { reviseA1Practice } from "./lib/a1-practice-revisions";

// Exercise the actual shipped catalogs, including material generated after the source snapshot.
for (const [language, app, n, closedCount] of [
  ["en", "English", 350, 100],
  ["de", "Deutsch", 474, 116],
] as const) {
  const pack = (await Bun.file(
    `Apps/${app}/${app}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`,
  ).json()) as CurriculumPack;
  const tasks = pack.units
    .filter((u) => u.level === "A1")
    .flatMap(activePracticeTasks);
  const closed = tasks.filter((t) => t.answerPolicy === "closed");

  // A learner may reopen a draft by its old identity. No credit or review
  // scope may be copied from an unrelated family when revising a prompt.
  test(
    language +
      " A1: historical tasks, exposure, policy and review status remain available",
    () => {
      const updates = tasks.filter((t) =>
        t.sourceId.startsWith("a1-practice-2026-12-25.1:"),
      );
      expect(updates.length).toBe(language === "en" ? 16 : 52);
      for (const t of updates) {
        const unit = pack.units.find((u) => u.id === t.constructionId)!;
        const priorId = t.sourceId.split(":")[1];
        const prior = unit.tasks.find((r) => r.id === priorId)!;
        expect(prior).toBeDefined();
        expect(t.itemFamily).toBe(prior.itemFamily);
        expect(t.contextId).toBe(prior.contextId);
        expect(t.contentReview).toBe("authored");
        expect(t.answerPolicy).toBe(prior.answerPolicy);
        expect(
          unit.retiredTasks?.find((r) => r.taskId === prior.id)
            ?.replacementTaskId,
        ).toBe(t.id);
      }
      expect(reviseA1Practice(pack)).toEqual(pack);
    },
  );

  test(
    language +
      " A1: every closed model passes, while distractors, source errors and extra text never receive credit",
    () => {
      expect(validateCurriculum(pack)).toEqual([]);
      expect(tasks.length).toBeGreaterThanOrEqual(n);
      expect(closed.length).toBeGreaterThanOrEqual(closedCount);
      for (const t of closed) {
        const check = (input: string) =>
          checkClosedAnswer(
            { ...t, terminalFullStop: t.normalisation.terminalFullStop },
            input,
            language,
          ).verdict;
        for (const answer of t.acceptedAnswers) {
          expect(check(answer), t.id).toBe("pass");
          expect(check(answer + " xyz"), t.id).not.toBe("pass");
          expect(check(answer + " " + answer), t.id).not.toBe("pass");
          expect(
            freeWritingHints(answer, language, "fa")?.correction,
            t.id,
          ).toBeFalsy();
        }
        for (const answer of [
          ...optionDistractors(t),
          ...(t.rejectedAnswers ?? []).map((r) => r.answer),
        ])
          expect(check(answer), t.id).toBe("needs_repair");
        if (t.responseKind === "correction")
          expect(check(correctionSource(t.prompt)!), t.id).toBe("needs_repair");
      }
    },
    30000,
  );

  // A shuffled teacher's note or a correction printed in its own question cannot test recall.
  test(
    language +
      " A1: writing, speaking and word-order prompts give a solvable task without showing a correction",
    () => {
      const defects: string[] = [];
      for (const t of tasks) {
        const { text } = lessonInstructions(language, t);
        if (/(?:Nicht:|Sondern:)/u.test(text + " " + (t.solution ?? "")))
          defects.push(t.id);
        if (t.modality === "speaking" && /\b(?:write|schreibe)\b/iu.test(text))
          defects.push(t.id);
        if (
          t.prompt.startsWith("Schreibe genau einen vollständigen Satz") &&
          t.solution &&
          !/^[^.!?]+[.!?]$/u.test(t.solution)
        )
          defects.push(t.id);
        // An isolated lower-case phrase creates an arbitrary capitalisation penalty.
        if (
          t.responseKind === "correction" &&
          t.solution &&
          /^\p{Ll}/u.test(t.solution)
        )
          defects.push(t.id);
        if (
          t.stage === "vary" &&
          t.id.includes(".vary.pattern-") &&
          !/[.!?]$/u.test(t.prompt.split("\n")[1] ?? "")
        )
          defects.push(t.id);
        if (t.prompt.startsWith("Ordne die Teile") && t.solution) {
          const words = (s: string) =>
            s
              .toLowerCase()
              .match(/[\p{L}]+/gu)
              ?.sort();
          expect(
            words(t.prompt.slice(t.prompt.indexOf(":") + 1)),
            t.id,
          ).toEqual(words(t.solution));
        }
      }
      expect(defects).toEqual([]);
    },
  );
  if (language === "en")
    test("A1: preserve negation in both written forms, and disambiguate surface versus inside", () => {
      const task = closed.find((t) =>
        t.prompt.includes("My friend doesn’t drinks tea."),
      )!;
      const check = (text: string) =>
        checkClosedAnswer({ ...task, terminalFullStop: true }, text, "en")
          .verdict;
      expect(check("My friend does not drink tea.")).toBe("pass");
      for (const bad of [
        "My friend does not drinks tea.",
        "My friend drinks tea.",
        "My friend don’t drink tea.",
      ])
        expect(check(bad)).not.toBe("pass");
      expect(
        closed.find((t) => t.prompt.includes("The bag is ___ the bed."))
          ?.prompt,
      ).toContain("blanket");
    });
  else
    test("A1: distinguish echo questions and emphatic imperatives from genuine grammar errors", () => {
      for (const src of ["Du kommst morgen?", "Du komm bitte herein."]) {
        const task = closed.find((t) => t.prompt.includes(src))!;
        expect(task.responseKind).toBe("transformation");
        expect(
          checkClosedAnswer({ ...task, terminalFullStop: true }, src, "de")
            .verdict,
        ).toBe("not_assessed");
      }
      const sein = closed.filter((t) => t.constructionId === "de.c.001");
      expect(new Set(sein.map((t) => t.prompt)).size).toBe(sein.length);
    });
}

// The second A1 pass now uses these probes as regression cases. They are
// not learner measurements or claims of human evaluation.
const en = [
  [
    "We have four apple and five bag. That is hers phone.",
    "We have four apples and five bags. That is her phone.",
  ],
  [
    "I have three book. My father work at home.",
    "I have three books. My father works at home.",
  ],
  [
    "My teacher are at school. She go there every day.",
    "My teacher is at school. She goes there every day.",
  ],
  ["We can to ski. Do they can sing?", "We can ski. Can they sing?"],
  [
    "Those book are new. This is theirs car.",
    "Those books are new. This is their car.",
  ],
  [
    "I don't likes milk. He doesn't eats fish.",
    "I don't like milk. He doesn't eat fish.",
  ],
  [
    "My brother have two sister. They goes to school.",
    "My brother has two sisters. They go to school.",
  ],
  [
    "Are you a teacher? My brother are a doctor.",
    "Are you a teacher? My brother is a doctor.",
  ],
  [
    "I am at school and he are here. He can to swim.",
    "I am at school and he is here. He can swim.",
  ],
  [
    "I has three cousin. My family live in Leeds.",
    "I have three cousins. My family live in Leeds.",
  ],
  [
    "There are a dog in my room. There is three cats.",
    "There is a dog in my room. There are three cats.",
  ],
  [
    "He study French. His father play tennis every day.",
    "He studies French. His father plays tennis every day.",
  ],
  [
    "It is an big house. She have a orange.",
    "It is a big house. She has an orange.",
  ],
  [
    "On Monday I goes to school. At night I watches TV.",
    "On Monday I go to school. At night I watch TV.",
  ],
  [
    "I no like eggs. She do not like tea.",
    "I do not like eggs. She does not like tea.",
  ],
];
const de = [
  [
    "Meine Schwester hat ein Auto. Sie hat ein Wohnung.",
    "Meine Schwester hat ein Auto. Sie hat eine Wohnung.",
  ],
  [
    "Ich habe vier Buch und zwei Heft. Wir haben sechs Tisch.",
    "Ich habe vier Bücher und zwei Hefte. Wir haben sechs Tische.",
  ],
  [
    "Ich habe ein Apfel. Sie hat ein Frage.",
    "Ich habe einen Apfel. Sie hat eine Frage.",
  ],
  [
    "Mein Vater haben einen Termin. Ich kann gut koche.",
    "Mein Vater hat einen Termin. Ich kann gut kochen.",
  ],
  [
    "Wir beginnen am neun Uhr. Ich gehe in Dienstag zur Arbeit.",
    "Wir beginnen um neun Uhr. Ich gehe am Dienstag zur Arbeit.",
  ],
  [
    "Das ist sein Flasche. Er hat zwei Hund.",
    "Das ist seine Flasche. Er hat zwei Hunde.",
  ],
  [
    "Er ist müde und du sind bereit. Ich bin hier.",
    "Er ist müde und du bist bereit. Ich bin hier.",
  ],
  [
    "Ich aufstehe jeden Tag um acht Uhr. Du kannst sehr gut spielst.",
    "Ich stehe jeden Tag um acht Uhr auf. Du kannst sehr gut spielen.",
  ],
  [
    "Wo du wohnst? Ich komme aus Spanien.",
    "Wo wohnst du? Ich komme aus Spanien.",
  ],
  [
    "Morgen wir gehen zum Markt. Ich kaufe zwei Brot.",
    "Morgen gehen wir zum Markt. Ich kaufe zwei Brote.",
  ],
  ["Ich sehen ihn. Er spielen Tennis.", "Ich sehe ihn. Er spielt Tennis."],
  [
    "Ich hab ein Fahrrad. Das Fahrrad ist blau.",
    "Ich habe ein Fahrrad. Das Fahrrad ist blau.",
  ],
  [
    "Sie hat eine tasche. Die tasche ist rot.",
    "Sie hat eine Tasche. Die Tasche ist rot.",
  ],
  [
    "Ihr ist müde. Wir geht nach Hause.",
    "Ihr seid müde. Wir gehen nach Hause.",
  ],
  [
    "Ich lerne Deutsch weil ich in Bonn wohne. Er wohne in Köln.",
    "Ich lerne Deutsch, weil ich in Bonn wohne. Er wohnt in Köln.",
  ],
];
const safe = {
  en: [
    "We have two apple trees.",
    "My father and I work from home.",
    "Our friends are ready.",
    "Can they come tomorrow?",
    "She takes the bus as often as she can to save money.",
    "Is it hers?",
    "I saw him play tennis.",
    "It is important that she study English.",
    "She used the can to carry water.",
    "My sister studies French on Tuesday.",
  ],
  de: [
    "Die Schwester meines Freundes ist zu Hause.",
    "Wir haben drei Euro.",
    "Mein Freund habe einen Termin.",
    "Das ist seine neue Wohnung.",
    "Ich habe ein kleines Buch.",
    "Es ist gut, dass ich früh aufstehe.",
    "Ich sehe zwei Kinder spielen.",
    "Wie machen sie das?",
    "Das ist am Montag um zwei Uhr.",
    "Ich kann sehr gut Klavier spielen.",
  ],
};
for (const language of ["en", "de"] as const) {
  test(
    language +
      " A1: stable corrections and clean controls on additional drafts",
    () => {
      const pairs = language === "en" ? en : de;
      const controls = [...pairs.map((t) => t[1]!), ...safe[language]];
      for (const text of controls)
        expect(
          freeWritingHints(text, language, "fa")?.correction,
          text,
        ).toBeFalsy();
      const matches = pairs.filter(
        ([text, reference]) =>
          freeWritingHints(text!, language, "fa")?.correction === reference,
      ).length;
      console.log(
        language,
        "A1 synthetic writing",
        matches,
        "/",
        pairs.length,
        "unchanged controls",
        controls.length,
      );
      // Three German forms still need context, including indirect speech.
      expect(matches).toBeGreaterThanOrEqual(language === "en" ? 15 : 12);
    },
  );
}
