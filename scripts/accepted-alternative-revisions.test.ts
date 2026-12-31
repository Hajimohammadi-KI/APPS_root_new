import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { reviseAcceptedAlternatives } from "./lib/accepted-alternative-revisions";
import { reviseAdditionalAlternatives } from "./lib/accepted-alternative-expansion";
import {
  activePracticeTasks,
  validateCurriculum,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";

const cases = [
  {
    language: "en",
    app: "English/English-Automaticity",
    id: "en.c.048.retrieve.mastery-20261031-0.forms-202611012.errors-202611041.writing",
    answer: "If I'd known, I'd have helped you.",
    wrong: [
      "If I'd known, I'd have help you.",
      "If I hadn't known, I'd have helped you.",
      "If I'd known, I'd not have helped you.",
      "If I know, I'd have helped you.",
    ],
  },
  {
    language: "en",
    app: "English/English-Automaticity",
    id: "en.c.072.retrieve.mastery-20261031-1.errors-202611041.writing",
    answer:
      "Although the study was small, its method, which convinced the reviewers, was transparent.",
    wrong: [
      "Although the study was small, its method, which convinced the reviewers, were transparent.",
      "Although the study was small, its method, which did not convince the reviewers, was transparent.",
      "Although the study was small, its method, which convinced the reviewers, was not transparent.",
      "Although the study was small, its method, which convinced the reviewers, will be transparent.",
    ],
  },
  {
    language: "de",
    app: "Deutsch/Deutsch-Automaticity",
    id: "de.c.071.retrieve.mastery-20261031-0.errors-202611041.writing",
    answer: "Unbeabsichtigte Folgen könnte die Maßnahme haben.",
    wrong: [
      "Unbeabsichtigte Folgen könnten die Maßnahme haben.",
      "Unbeabsichtigte Folgen könnte die Maßnahme hat.",
      "Unbeabsichtigte Folgen wird die Maßnahme haben.",
      "Keine unbeabsichtigten Folgen könnte die Maßnahme haben.",
    ],
  },
] as const;

test("the earlier revision remains idempotent after a later authored version", () => {
  for (const row of [cases[0], cases[2]]) {
    const expanded = reviseAdditionalAlternatives(pack(row.app, row.language));
    expect(reviseAcceptedAlternatives(expanded)).toEqual(expanded);
  }
});
function pack(app: string, language: string) {
  return JSON.parse(
    readFileSync(
      new URL(
        `../Apps/${app}/apps/web/public/learning-core/curriculum-${language}.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  ) as CurriculumPack;
}
for (const [id, singular, plural, wrong] of [
  [
    "de.c.001.retrieve.3.cues-202611013.writing",
    "Sie ist müde.",
    "Sie sind müde.",
    "Sie seid müde.",
  ],
  [
    "de.c.016.retrieve.1.distinct-202611022.writing",
    "Sie ist gestern nach Hause gegangen.",
    "Sie sind gestern nach Hause gegangen.",
    "Sie haben gestern nach Hause gegangen.",
  ],
  [
    "de.c.111.retrieve.content-20261101-3.writing",
    "Sie lässt ihre Haare schneiden.",
    "Sie lassen ihre Haare schneiden.",
    "Sie lässt ihre Haare schneidet.",
  ],
] as const) {
  test(`${id}: an unqualified Sie allows singular and plural without rewriting history`, () => {
    const source = pack("Deutsch/Deutsch-Automaticity", "de");
    const unit = reviseAcceptedAlternatives(source).units.find((row) =>
      id.startsWith(row.id + "."),
    )!;
    const prior = unit.tasks.find((row) => row.id === id)!;
    expect(prior.acceptedAnswers).toEqual([singular]);
    const next = unit.retiredTasks?.find(
      (row) => row.taskId === id,
    )?.replacementTaskId;
    const task = activePracticeTasks(unit).find((row) => row.id === next);
    expect(task?.acceptedAnswers).toEqual([singular, plural]);
    expect(task?.prompt).toEqual(prior.prompt);
    const check = (text: string) =>
      checkClosedAnswer(
        { ...task!, terminalFullStop: task!.normalisation.terminalFullStop },
        text,
        "de",
      ).verdict;
    for (const text of [singular, plural]) expect(check(text)).toBe("pass");
    for (const text of [
      wrong,
      plural.replace("Sie ", "Du "),
      plural.replace("Sie ", "sie "),
    ])
      expect(check(text)).not.toBe("pass");
  });
}
for (const row of cases) {
  test(`${row.id}: the exact valid alternative passes in a new authored version; near errors do not`, () => {
    const source = pack(row.app, row.language);
    const output = reviseAcceptedAlternatives(source);
    const original = output.units
      .flatMap((unit) => unit.tasks)
      .find((task) => task.id === row.id)!;
    const replacement = output.units
      .flatMap((unit) => unit.tasks)
      .find(
        (task) =>
          task.id ===
          row.id.replace(/\.writing$/u, ".alternatives-202611133.writing"),
      )!;
    expect(replacement).toBeDefined();
    expect(replacement.version).toBe("2026-11-13.3");
    expect(replacement.contentReview).toBe("authored");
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
    for (const wrong of row.wrong)
      expect(check(wrong).verdict).not.toBe("pass");
    for (const known of original.acceptedAnswers)
      expect(check(known).verdict).toBe("pass");
    for (const wrong of original.rejectedAnswers ?? [])
      expect(check(wrong.answer).verdict).toBe("needs_repair");
    expect(replacement.prompt).toBe(original.prompt);
    expect(replacement.rejectedAnswers).toEqual(original.rejectedAnswers);
  });
}

for (const language of ["en", "de"] as const)
  test(`${language}: alternative revision preserves all definitions and is idempotent`, () => {
    const source = pack(
      language === "en"
        ? "English/English-Automaticity"
        : "Deutsch/Deutsch-Automaticity",
      language,
    );
    const snapshot = JSON.stringify(source);
    const output = reviseAcceptedAlternatives(source);
    expect(JSON.stringify(source)).toBe(snapshot);
    // Index the revised catalog once, keeping a check for duplicate task IDs.
    const revised = output.units.flatMap((unit) => unit.tasks);
    const byId = new Map(revised.map((task) => [task.id, task] as const));
    expect(byId.size).toBe(revised.length);
    for (const task of source.units.flatMap((unit) => unit.tasks))
      expect(byId.get(task.id)).toEqual(task);
    expect(validateCurriculum(output)).toEqual([]);
    expect(reviseAcceptedAlternatives(output)).toEqual(output);
  });

test("a changed source definition or an altered existing replacement is refused", () => {
  const source = pack(cases[0].app, "en");
  for (const change of [
    { prompt: "Different meaning." },
    { version: "future" },
    { sourceId: "other" },
    { acceptedAnswers: ["If I had not known, I would have helped you."] },
  ]) {
    const altered = structuredClone(source);
    Object.assign(
      altered.units
        .flatMap((unit) => unit.tasks)
        .find((task) => task.id === cases[0].id)!,
      change,
    );
    expect(() => reviseAcceptedAlternatives(altered)).toThrow(
      "Changed accepted-alternative",
    );
  }
  const output = reviseAcceptedAlternatives(source);
  const replacement = output.units
    .flatMap((unit) => unit.tasks)
    .find(
      (task) =>
        task.id ===
        cases[0].id.replace(/\.writing$/u, ".alternatives-202611133.writing"),
    )!;
  replacement.acceptedAnswers.push("A different unsupported claim.");
  expect(() => reviseAcceptedAlternatives(output)).toThrow(
    "Changed accepted-alternative",
  );
});
