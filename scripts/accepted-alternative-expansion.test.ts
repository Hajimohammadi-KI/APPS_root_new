import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { reviseAdditionalAlternatives } from "./lib/accepted-alternative-expansion";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";

const cases = [
  {
    language: "en" as const,
    app: "English/English-Automaticity",
    id: "en.c.048.retrieve.mastery-20261031-0.forms-202611012.errors-202611041.alternatives-202611133.writing",
    answer: "If I had known, I would've helped you.",
    wrong: [
      "If I had not known, I would've helped you.",
      "If I had known, I would've help you.",
      "If I had known, I wouldn't have helped you.",
    ],
  },
  {
    language: "de" as const,
    app: "Deutsch/Deutsch-Automaticity",
    id: "de.c.071.retrieve.mastery-20261031-0.errors-202611041.alternatives-202611133.writing",
    answer: "Die Maßnahme könnte Folgen haben, die unbeabsichtigt sind.",
    wrong: [
      "Die Maßnahme könnte Folgen haben, die beabsichtigt sind.",
      "Die Maßnahme könnte Folgen haben, die unbeabsichtigt ist.",
      "Die Maßnahme wird Folgen haben, die unbeabsichtigt sind.",
    ],
  },
];
for (const row of cases) {
  test(`${row.language} adds an equivalent answer in a new version without passing near errors`, () => {
    const source = JSON.parse(
      readFileSync(
        new URL(
          `../Apps/${row.app}/apps/web/public/learning-core/curriculum-${row.language}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ) as CurriculumPack;
    const original = source.units
      .flatMap((unit) => unit.tasks)
      .find((task) => task.id === row.id)!;
    const snapshot = JSON.stringify(original);
    const result = reviseAdditionalAlternatives(source);
    const replacement = result.units
      .flatMap(activePracticeTasks)
      .find(
        (task) =>
          task.id ===
          row.id.replace(/\.writing$/u, ".further-202611151.writing"),
      )!;
    expect(replacement).toBeDefined();
    expect(
      JSON.stringify(
        result.units
          .flatMap((unit) => unit.tasks)
          .find((task) => task.id === row.id),
      ),
    ).toBe(snapshot);
    const check = (text: string) =>
      checkClosedAnswer(
        {
          ...replacement,
          terminalFullStop: replacement.normalisation.terminalFullStop,
        },
        text,
        row.language,
      );
    expect(check(row.answer).verdict).toBe("pass");
    for (const answer of original.acceptedAnswers)
      expect(check(answer).verdict).toBe("pass");
    for (const wrong of row.wrong)
      expect(check(wrong).verdict).not.toBe("pass");
    expect(validateCurriculum(result)).toEqual([]);
    expect(reviseAdditionalAlternatives(result)).toEqual(result);
  });
}
