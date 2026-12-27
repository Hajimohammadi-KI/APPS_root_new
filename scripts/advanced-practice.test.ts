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
import { promptTextParts } from "../shared/learning-core/src/automaticity/prompt-text";
import { freeWritingHints } from "../shared/learning-core/src/free-writing";
// Exercise the exact transformation used by the curriculum generator twice.
import { reviseAdvancedPractice } from "./lib/advanced-practice-revisions";

// Check each shipped level independently so a large pool cannot hide a missing one.
for (const [language, app] of [
  ["en", "English"],
  ["de", "Deutsch"],
] as const) {
  const pack = (await Bun.file(
    `Apps/${app}/${app}-Automaticity/apps/web/public/learning-core/curriculum-${language}.json`,
  ).json()) as CurriculumPack;
  // The actual generated frame must match before a malformed word earns
  // repair guidance. Different surrounding words remain unscored.
  const mistakes =
    language === "en"
      ? ([
          ["A2", "They visited the museum on Sunday.", "visited", "visitted"],
          ["B1", "I have seen this film before.", "have seen", "have saw"],
          [
            "B2",
            "When we arrived, the film had started.",
            "had started",
            "had start",
          ],
          [
            "C1",
            "The analysis of the data took a week.",
            "analysis",
            "analyse",
          ],
          ["C2", "Then they sent the report to the client.", "sent", "sended"],
        ] as const)
      : ([
          ["A2", "Wir haben gestern Pizza gegessen.", "gegessen", "geesst"],
          [
            "B1",
            "Nachdem wir den Film gesehen hatten, gingen wir nach Hause.",
            "gesehen",
            "geseht",
          ],
          [
            "B2",
            "Die Rechnung muss bis Freitag bezahlt werden.",
            "bezahlt",
            "gebezahlt",
          ],
          [
            "C1",
            "Die Forscher betonen, die Methode sei zuverlässig.",
            "sei",
            "seien",
          ],
          [
            "C2",
            "Es wäre möglich, dass sich der Termin verschiebt.",
            "wäre",
            "wären",
          ],
        ] as const);
  for (const [level, key, form, bad] of mistakes)
    test(
      language + " " + level + " diagnose " + bad + " only inside its frame",
      () => {
        const t = pack.units
          .filter((u) => u.level === level)
          .flatMap(activePracticeTasks)
          .find(
            (t) => t.acceptedAnswers.includes(key) && t.prompt.includes("___"),
          )!;
        expect(t).toBeDefined();
        const run = (answer: string) =>
          checkClosedAnswer({ ...t, terminalFullStop: true }, answer, language);
        expect(run(key).verdict).toBe("pass");
        const wrong = key.replace(form, bad);
        expect(run(wrong).verdict).toBe("needs_repair");
        expect(run(wrong).spans.length).toBeGreaterThan(0);
        expect(run("Test " + wrong).verdict).toBe("not_assessed");
      },
    );
  if (language === "de")
    test("legacy sie and indirect speech have alternative grammatical readings", () => {
      // Historical records remain openable. Old ambiguous prompts must not
      // acquire an agreement diagnosis just because a third-person form changed.
      for (const [part, other] of [
        [
          "Gestern ___ sie einen wichtigen Fehler gefunden.",
          "Gestern haben sie einen wichtigen Fehler gefunden.",
        ],
        [
          "Der Minister erklärte, er ___ nichts davon gewusst.",
          "Der Minister erklärte, er hat nichts davon gewusst.",
        ],
      ] as const) {
        const old = pack.units
          .flatMap((u) => u.tasks)
          .find(
            (t) =>
              t.prompt.includes(part) &&
              t.answerPolicy === "closed" &&
              !t.id.includes("level-"),
          )!;
        expect(
          checkClosedAnswer({ ...old, terminalFullStop: true }, other, "de")
            .verdict,
        ).toBe("not_assessed");
        const fresh = pack.units
          .flatMap(activePracticeTasks)
          .find((t) => t.prompt.includes(part) && t.answerPolicy === "closed")!;
        expect(fresh.prompt).toMatch(/eine Frau|Konjunktiv I/u);
      }
    });
  for (const level of ["A2", "B1", "B2", "C1", "C2"] as const) {
    const tasks = pack.units
      .filter((u) => u.level === level)
      .flatMap(activePracticeTasks);
    const closed = tasks.filter((t) => t.answerPolicy === "closed");
    const label = language + " " + level;
    // Validate the actual displayed task. A grammar note, fully revealed
    // correction or incomplete example is not an exercise with a solution.
    test(
      label + " complete prompts, private models and usable word banks",
      () => {
        const failures: string[] = [];
        for (const t of tasks) {
          const { text } = lessonInstructions(language, t);
          // The bold work area is the text to revise. The final instruction
          // asking for an explanation belongs to the prompt above it.
          if (language === "de" && /\.repair\.99\./u.test(t.id)) {
            expect(text, t.id).toContain("Erkläre deine Änderung kurz");
            const sample = promptTextParts(text, language).find(
              (part) => part.breakBefore,
            );
            expect(sample?.text, t.id).toBe(
              t.prompt
                .slice(t.prompt.indexOf(": ") + 2)
                .replace(/ Erkläre deine Änderung kurz\.$/u, ""),
            );
          }
          const sample = t.solution ?? "";
          if (
            t.modality === "speaking" &&
            /\b(write|rewrite|schreibe|tippe)\b/iu.test(text)
          )
            failures.push(t.id);
          if (t.answerPolicy === "open")
            expect(t.acceptedAnswers).toHaveLength(0);
          if (t.id.includes(".vary.pattern-")) {
            const example = t.prompt.split("\n")[1] ?? "";
            if (
              !/[.!?]$/u.test(example) ||
              /\.{3}|→|Zwei-Minuten-Antwort/u.test(example)
            )
              failures.push(t.id);
          }
          if (
            t.responseKind === "correction" &&
            sample &&
            (/^\p{Ll}/u.test(sample) || text.includes(sample))
          )
            failures.push(t.id);
          if (t.prompt.startsWith("Ordne die Teile")) {
            const words = (s: string) =>
              s
                .toLowerCase()
                .match(/\p{L}+/gu)
                ?.sort();
            expect(
              words(t.prompt.slice(t.prompt.indexOf(":") + 1)),
              t.id,
            ).toEqual(words(sample));
            if (
              /Nicht:|Sondern:|Besser:|Direkt:|Indirekt:/u.test(text + sample)
            )
              failures.push(t.id);
          }
          if (
            language === "de" &&
            /\.repair\.99\./u.test(t.id) &&
            (!sample ||
              text.includes(sample) ||
              text.includes("Korrigiere den typischen Fehler"))
          )
            failures.push(t.id);
          // The example unlocked after submitting must meet the learner's own length requirement.
          const required = t.prompt.match(
            /^Schreibe (genau einen|2|3) (?:zusammenhängende )?vollständige/u,
          );
          if (
            required &&
            sample &&
            sample.split(/(?<=[.!?])\s+/u).length !==
              (required[1] === "genau einen" ? 1 : Number(required[1]))
          )
            failures.push(t.id);
        }
        expect(failures).toEqual([]);
      },
    );
    // No answer is inferred from a near match. A known distraction, source
    // error, repetition or extra word must never earn a successful verdict.
    test(
      label + " keys, distractors, source mistakes and altered answers",
      () => {
        expect(closed.length).toBeGreaterThan(0);
        for (const t of closed) {
          const check = (input: string) =>
            checkClosedAnswer(
              { ...t, terminalFullStop: t.normalisation.terminalFullStop },
              input,
              language,
            ).verdict;
          for (const key of t.acceptedAnswers) {
            expect(check(key), t.id).toBe("pass");
            expect(check(key + " xyz"), t.id).not.toBe("pass");
            expect(check(key + " " + key), t.id).not.toBe("pass");
            expect(
              freeWritingHints(key, language, "fa")?.correction,
              t.id,
            ).toBeFalsy();
          }
          for (const bad of [
            ...optionDistractors(t),
            ...(t.rejectedAnswers ?? []).map((r) => r.answer),
          ])
            expect(check(bad), t.id).toBe("needs_repair");
          if (t.responseKind === "correction")
            expect(check(correctionSource(t.prompt)!), t.id).toBe(
              "needs_repair",
            );
        }
      },
      30000,
    );
  }
  // Rewording a task must preserve its former record and its scope.
  test(
    language + " revisions preserve earlier practice and every permission",
    () => {
      expect(validateCurriculum(pack)).toEqual([]);
      expect(reviseAdvancedPractice(pack)).toEqual(pack);
      const coverage = new Set();
      for (const unit of pack.units)
        for (const t of activePracticeTasks(unit).filter((t) =>
          t.sourceId.startsWith("level-practice-"),
        )) {
          coverage.add(unit.level);
          const prior = unit.tasks.find(
            (r) => r.id === t.sourceId.split(":")[1],
          )!;
          expect(prior).toBeDefined();
          expect(t.partition).toBe("practice");
          expect(t.answerPolicy).toBe(prior.answerPolicy);
          expect(t.itemFamily).toBe(prior.itemFamily);
          expect(t.contextId).toBe(prior.contextId);
          expect(t.modality).toBe(prior.modality);
          expect(t.contentReview).toBe("authored");
          expect(
            unit.retiredTasks?.find((r) => r.taskId === prior.id)
              ?.replacementTaskId,
          ).toBe(t.id);
          if (t.solution)
            expect(
              freeWritingHints(t.solution, language, "fa")?.correction,
              t.id,
            ).toBeFalsy();
        }
      expect(coverage).toEqual(new Set(["A2", "B1", "B2", "C1", "C2"]));
    },
    30000,
  );
}
// A change of meaning needs a target. Merely repeating the original is
// neither evidence of ungrammatical writing nor an answer to the new task.
test("valid alternatives are framed as transformations", async () => {
  const pack = (await Bun.file(
    "Apps/English/English-Automaticity/apps/web/public/learning-core/curriculum-en.json",
  ).json()) as CurriculumPack;
  const tasks = pack.units.flatMap(activePracticeTasks);
  for (const src of [
    "I stopped to smoke last year.",
    "I was boring during the lecture.",
    "We would live in Madrid.",
    "I am liking this song.",
  ]) {
    const t = tasks.find(
      (t) => t.answerPolicy === "closed" && t.prompt.endsWith(src),
    )!;
    expect(t.responseKind, src).toBe("transformation");
    expect(
      checkClosedAnswer({ ...t, terminalFullStop: true }, src, "en").verdict,
    ).toBe("not_assessed");
    expect(freeWritingHints(src, "en", "fa")?.correction).toBeFalsy();
  }
});
