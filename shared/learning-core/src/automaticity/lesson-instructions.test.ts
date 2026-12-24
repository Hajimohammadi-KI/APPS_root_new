import { expect, test } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { activePracticeTasks, type CurriculumPack } from "./curriculum";
import { lessonInstructions } from "./lesson-instructions";
import { persianTaskSteps, persianTaskSummary } from "./persian-task-guide";
import { nextLessonTask } from "./learning-cycle";

test("spoken instructions change the operation, never the source sentence", () => {
  const ex =
    "Sprich deine Antwort laut und nimm sie auf. Setze die Form ein und schreibe den ganzen Satz: Ich ___ einen Brief. (schreiben)";
  expect(
    lessonInstructions("de", { modality: "speaking", prompt: ex }).text,
  ).toBe(
    "Sprich deine Antwort laut und nimm sie auf. Setze die Form ein und sage den ganzen Satz: Ich ___ einen Brief. (schreiben)",
  );
  const source =
    "Say your answer aloud and record it. Correct the tense, then write the full sentence: I write a letter.";
  expect(
    lessonInstructions("en", { modality: "speaking", prompt: source }).text,
  ).toEndWith("then say the full sentence: I write a letter.");
  expect(
    lessonInstructions("en", { modality: "writing", prompt: source }).text,
  ).toBe(source);
  const quote =
    "Read the sign: ‘Write the full sentence.’ What does the sign mean?";
  expect(
    lessonInstructions("en", { modality: "speaking", prompt: quote }).text,
  ).toBe(quote);
});

test("brief instructions carry the number of outputs and the recall meaning", () => {
  expect(
    persianTaskSummary(
      "en",
      "retrieve",
      "speaking",
      "Record your answer. Say one or two connected English sentences using present simple.",
    ),
  ).toContain("یک یا دو");
  expect(
    persianTaskSummary(
      "de",
      "retrieve",
      "writing",
      "Schreibe 3 zusammenhängende vollständige Sätze auf Deutsch. Formuliere zuerst deine beabsichtigte Bedeutung auf Persisch.",
    ),
  ).toMatch(/فارسی.*سه جمله/);
  expect(
    persianTaskSummary(
      "en",
      "retain",
      "speaking",
      "Say your answer aloud and record it. Without reopening the explanation, give a new example of indirect speech and explain its meaning.",
    ),
  ).toMatch(/مثال.*معنی/);
});

function rootDir() {
  let dir = import.meta.dir;
  while (
    !existsSync(join(dir, "docs", "language-apps-roadmap.json")) &&
    dirname(dir) !== dir
  )
    dir = dirname(dir);
  return dir;
}
for (const [lang, app] of [
  ["en", "English/English-Automaticity"],
  ["de", "Deutsch/Deutsch-Automaticity"],
] as const) {
  test(
    lang +
      " all active paths preserve the task, response language, examples and review boundary",
    () => {
      const pack = JSON.parse(
        readFileSync(
          join(
            rootDir(),
            "Apps",
            app,
            "apps/web/public/learning-core/curriculum-" + lang + ".json",
          ),
          "utf8",
        ),
      ) as CurriculumPack;
      let shortened = 0,
        notes = 0,
        speech = 0,
        rows = 0;
      const levels = new Set<string>();
      for (const unit of pack.units) {
        levels.add(unit.level);
        for (const task of activePracticeTasks(unit)) {
          rows++;
          const original = JSON.stringify(task);
          const view = lessonInstructions(lang, task);
          expect(view.text.trim().length, task.id).toBeGreaterThan(0);
          if (view.expanded) {
            shortened++;
            expect(view.expanded, task.id).toBe(task.prompt);
            expect(view.text.length, task.id).toBeLessThan(task.prompt.length);
          }
          if (view.meaning) notes++;
          if (
            task.prompt.includes("two new versions.") ||
            task.prompt.includes("zwei neue Fassungen.")
          ) {
            expect(view.text).toContain(task.prompt.split("\n")[1]!);
            expect(view.expanded).toBe(task.prompt);
          }
          if (task.modality === "speaking") {
            const guide = persianTaskSteps(
              lang,
              task.stage,
              task.modality,
              task.prompt,
              task.id,
            );
            expect(guide.join(" "), task.id).not.toMatch(/بنویس|نوشتن/u);
            if (view.text !== task.prompt && !view.expanded) speech++;
            expect(view.text, task.id).not.toMatch(
              /\b(?:rewrite|write|schreibe)\b/iu,
            );
          }
          if (task.prompt.includes("Bedeutung auf Persisch"))
            expect(view.meaning).toBe(true);
          const next = nextLessonTask(
            unit,
            task,
            task.answerPolicy === "closed" ? "pass" : "not_assessed",
          );
          if (["transfer", "retain"].includes(task.stage))
            expect(next, task.id).toBeUndefined();
          else {
            expect(next?.modality, task.id).toBe(task.modality);
            expect(next?.partition, task.id).toBe("practice");
            expect(next?.stage, task.id).not.toBe("retain");
          }
          expect(
            nextLessonTask(unit, task, "needs_repair"),
            task.id,
          ).toBeUndefined();
          expect(JSON.stringify(task)).toBe(original);
        }
      }
      expect(levels.size).toBe(6);
      expect(shortened).toBeGreaterThan(400);
      expect(notes).toBe(lang === "de" ? 144 : 0);
      expect(speech).toBeGreaterThan(55);
      console.log(lang, { rows, shortened, notes, speech });
    },
  );
}

test("the English library names both edits but does not reveal the forms", () => {
  expect(
    persianTaskSummary(
      "en",
      "retrieve",
      "writing",
      "Correct both verb forms and write the full sentence:\nYesterday the team finish the analysis and sended the report.",
    ),
  ).toBe("هر دو فعل را اصلاح کن و جمله را کامل بنویس.");
});
