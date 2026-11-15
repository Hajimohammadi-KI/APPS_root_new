import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  activePracticeTasks,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";
import { validateCurriculum } from "../shared/learning-core/src/automaticity/curriculum";
import {
  reviseReportedAlternatives,
  reviseAdditionalAlternatives,
} from "./lib/accepted-alternative-expansion";
import { reviseAcceptedAlternatives } from "./lib/accepted-alternative-revisions";

const cases = [
  {
    language: "en" as const,
    app: "English/English-Automaticity",
    unit: "en.c.048",
    answer: "If I'd known, I would've helped you.",
    wrong: [
      "If I had not known, I would've helped you.",
      "If I'd known, I wouldn't have helped you.",
      "If I'd known, I would've help you.",
    ],
  },
  {
    language: "de" as const,
    app: "Deutsch/Deutsch-Automaticity",
    unit: "de.c.071",
    answer: "Es könnte sein, dass die Maßnahme unbeabsichtigte Folgen hat.",
    wrong: [
      "Es könnte sein, dass die Maßnahme beabsichtigte Folgen hat.",
      "Es ist sicher, dass die Maßnahme unbeabsichtigte Folgen hat.",
      "Es könnte sein, dass die Maßnahme keine unbeabsichtigten Folgen hat.",
    ],
  },
];

for (const row of cases) {
  test(`${row.language}: reported correct answer passes while nearby wrong answers do not`, () => {
    const source = JSON.parse(
      readFileSync(
        new URL(
          `../Apps/${row.app}/apps/web/public/learning-core/curriculum-${row.language}.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    ) as CurriculumPack;
    const before = JSON.stringify(source);
    const result = reviseReportedAlternatives(source);
    const unit = result.units.find((item) => item.id === row.unit)!;
    const task = activePracticeTasks(unit).find((item) =>
      item.id.includes(".reported-202611153."),
    )!;
    expect(task).toBeDefined();
    const check = (text: string) =>
      checkClosedAnswer(
        { ...task, terminalFullStop: task.normalisation.terminalFullStop },
        text,
        row.language,
      );
    expect(check(row.answer).verdict).toBe("pass");
    const oldTask = source.units
      .find((item) => item.id === row.unit)!
      .tasks.find((item) => item.id.includes(".further-202611151."))!;
    for (const answer of oldTask.acceptedAnswers)
      expect(check(answer).verdict).toBe("pass");
    for (const wrong of row.wrong)
      expect(check(wrong).verdict).not.toBe("pass");
    expect(JSON.stringify(source)).toBe(before);
    for (const prior of source.units.flatMap((item) => item.tasks))
      expect(
        result.units
          .flatMap((item) => item.tasks)
          .find((item) => item.id === prior.id),
      ).toEqual(prior);
    expect(validateCurriculum(result)).toEqual([]);
    expect(reviseReportedAlternatives(result)).toEqual(result);
    expect(reviseAdditionalAlternatives(result)).toEqual(result);
    expect(reviseAcceptedAlternatives(result)).toEqual(result);
  });
}

test("an altered authored successor cannot be silently accepted", () => {
  const row = cases[0];
  const source = JSON.parse(
    readFileSync(
      new URL(
        `../Apps/${row.app}/apps/web/public/learning-core/curriculum-${row.language}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as CurriculumPack;
  const result = reviseReportedAlternatives(source);
  const changed = result.units
    .flatMap((unit) => unit.tasks)
    .find((task) => task.id.includes(".reported-202611153."))!;
  changed.acceptedAnswers.push(
    "If I had not known, I would not have helped you.",
  );
  expect(() => reviseReportedAlternatives(result)).toThrow(
    "Changed reported-alternative replacement",
  );
  expect(() => reviseAcceptedAlternatives(result)).toThrow(
    "Changed reported-alternative replacement",
  );
});
