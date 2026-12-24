import { expect, test } from "bun:test";
import { coachBank } from "./coach-bank";
import { assessCoach } from "./coach-policy";

const compare = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
test("W04 one free production task for each skill and real-life domain in each language", () => {
  const domains = ["study", "thesis", "work", "life"];
  const skills = [
    "order",
    "subordinate",
    "bracket",
    "case",
    "article",
    "adjective",
    "declension",
    "preposition",
    "separable",
    "modal",
    "connector",
    "relative",
    "indirect",
    "wording",
  ];
  expect(new Set(coachBank.map((t) => t.id)).size).toBe(coachBank.length);
  for (const language of ["en", "de"]) {
    const set = coachBank.filter((t) => t.language === language);
    expect(set[0]?.id).toBe(language + "-order-study");
    for (const skill of skills) {
      const tasks = set.filter((t) => t.skill === skill);
      expect(tasks.map((t) => t.domain)).toEqual(domains);
      expect(new Set(tasks.map((t) => t.prompt)).size).toBe(4);
      expect(new Set(tasks.map((t) => t.answer)).size).toBe(4);
      expect(new Set(tasks.map((t) => t.title)).size).toBe(1);
    }
  }
});
test("W04 prompts and first hints do not reveal an answer or cross-label it as an error", () => {
  const targets = coachBank.flatMap((t) => [t.answer, ...(t.variants ?? [])]);
  // An optional comma is a separate accepted text, never an error.
  expect(new Set(targets).size).toBe(targets.length);
  const accepted = targets.map(compare);
  for (const t of coachBank) {
    expect(accepted, t.id).not.toContain(compare(t.wrong));
    for (const response of [t.answer, ...(t.variants ?? []), t.wrong]) {
      expect(
        compare(t.prompt + " " + t.hintFa + " " + t.promptFa),
        t.id,
      ).not.toContain(compare(response));
    }
    for (const fa of [
      t.promptFa,
      t.answerFa,
      t.wrongFa,
      t.whyFa,
      t.hintFa,
      t.vocabulary.fa,
    ])
      expect(fa, t.id).toMatch(/[آ-ی]/u);
    for (const key of [
      t.title,
      t.rule,
      t.chunk,
      t.prompt,
      ...Object.values(t.vocabulary),
    ])
      expect(key.trim(), t.id).not.toBe("");
    expect(t.id).toBe([t.language, t.skill, t.domain].join("-"));
    expect(t.impact).toBeGreaterThan(0);
  }
});
test("W04 every reviewed example has a single verdict and speech is never auto-graded", () => {
  for (const t of coachBank) {
    for (const answer of [t.answer, ...(t.variants ?? [])])
      expect(assessCoach(t, answer), t.id).toBe("match");
    expect(assessCoach(t, t.wrong), t.id).toBe(
      t.errorType === "style" ? "style" : "error",
    );
    expect(assessCoach(t, t.answer, "speech"), t.id).toBe("unrated");
  }
});
test("W04 possible independent clauses are not diagnosed as broken relative clauses", () => {
  for (const [id, text] of [
    ["de-relative-study", "Das ist der Professor, der unterrichtet Statistik."],
    ["de-relative-work", "Das ist die Kollegin, die hilft mir."],
  ] as const) {
    const task = coachBank.find((t) => t.id === id)!;
    expect(assessCoach(task, text), id).toBe("unrated");
  }
});
test("W04 German noun labels match the observed form, gender and case", () => {
  const articles = {
    m: ["der", "den", "dem", "des"],
    f: ["die", "die", "der", "der"],
    n: ["das", "das", "dem", "des"],
    p: ["die", "die", "den", "der"],
  };
  for (const t of coachBank.filter((x) => x.language === "de")) {
    const { noun } = t;
    if (!noun) {
      expect(t.id).toBe("de-indirect-study");
      continue;
    }
    expect(t.answer, t.id).toContain(noun.phrase);
    if (noun.used !== "—")
      expect(noun.phrase.split(" ")[0], t.id).toBe(noun.used);
    expect(articles[noun.gender][0], t.id).toBe(noun.article);
    if (
      ["der", "die", "das", "den", "dem", "des"].includes(
        noun.used.toLowerCase(),
      )
    ) {
      expect(
        articles[noun.gender][
          ["Nom", "Akk", "Dat", "Gen"].indexOf(noun.grammaticalCase)
        ],
        t.id,
      ).toBe(noun.used.toLowerCase());
    }
    expect(noun.meaningFa.trim(), t.id).toMatch(/[آ-ی]/u);
    if (noun.ending)
      expect(
        noun.phrase
          .split(" ")
          .slice(noun.used === "—" ? 0 : 1)
          .some((w) => w.endsWith(noun.ending!)),
        t.id,
      ).toBeTrue();
  }
});

test("W04 typographic apostrophes inside a word are equivalent, omitted ones are not", () => {
  const task = coachBank.find((t) => t.id === "en-indirect-study")!;
  expect(assessCoach(task, "I don’t know what I should do.")).toBe("match");
  expect(assessCoach(task, "I don’t know what should I do.")).toBe("error");
  expect(assessCoach(task, "I dont know what I should do.")).toBe("unrated");
  expect(coachBank.find((t) => t.id === "en-order-life")?.prompt).not.toContain(
    "we’ll take the bus home",
  );
});
