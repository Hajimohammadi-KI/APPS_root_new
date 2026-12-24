import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { assessControlledTask } from "./assessment";
import type { AttemptEvent } from "./contracts";
import type { CurriculumPack, PracticeTask } from "./curriculum";
import {
  openWritingObservation,
  c2SpecificFactObservation,
} from "./writing-task-guidance";

function root() {
  let path = import.meta.dir;
  while (!existsSync(join(path, "docs/language-apps-roadmap.json"))) {
    const parent = dirname(path);
    if (parent === path) throw new Error("Workspace not found");
    path = parent;
  }
  return path;
}
function task(language: "en" | "de", id: string): PracticeTask {
  const app =
    language === "en"
      ? "English/English-Automaticity"
      : "Deutsch/Deutsch-Automaticity";
  const pack = JSON.parse(
    readFileSync(
      join(
        root(),
        `Apps/${app}/apps/web/public/learning-core/curriculum-${language}.json`,
      ),
      "utf8",
    ),
  ) as CurriculumPack;
  const found = pack.units
    .flatMap((unit) => unit.tasks)
    .find((row) => row.id === id);
  if (!found) throw new Error(`Missing task ${id}`);
  return found;
}
function assess(item: PracticeTask, text: string) {
  const language = item.id.startsWith("en.") ? "en" : "de";
  const at = "2026-11-13T10:00:00Z";
  const attempt: AttemptEvent = {
    version: 2,
    type: "attempt",
    id: "writing-guidance-test",
    language,
    at,
    task: item,
    response: {
      text,
      sha256: "a".repeat(64),
      originalTranscriptSha256: null,
      transcriptEdited: false,
    },
    timing: {
      startedAt: at,
      activeMs: null,
      firstInputMs: null,
      source: "unavailable",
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
  return assessControlledTask(attempt, item, at, "writing-guidance-assessment");
}

const cases = [
  [
    "en",
    "en.c.001.cycle-202611042.transfer.writing",
    "We are ready.",
    "who you are and where",
  ],
  [
    "en",
    "en.c.015.cycle-202611042.transfer.writing",
    "I am joining the meeting now. There is no interruption at home.",
    "cannot join yet",
  ],
  [
    "en",
    "en.c.029.transfer.0.writing.clarity-202611064",
    "Yesterday I walked to the shop. Then I bought milk.",
    "have/has",
  ],
  [
    "en",
    "en.c.043.transfer.0.writing.clarity-202611064",
    "I have finished my report. I sent it yesterday.",
    "have/has been",
  ],
  [
    "en",
    "en.c.057.transfer.0.writing.clarity-202611064",
    "I finished the report yesterday. My colleague checked it.",
    "It was",
  ],
  [
    "en",
    "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    "Friendly: Our review showed that the original plan was successful!\nFormal: The policy review established the success of the original plan.",
    "failed",
  ],
  [
    "de",
    "de.c.001.cycle-202611042.transfer.writing",
    "Wir sind bereit.",
    "wer ihr seid und wo",
  ],
  [
    "de",
    "de.c.015.representative.transfer.writing",
    "Heute koche ich Suppe. Danach räume ich die Küche auf.",
    "Perfekt",
  ],
  [
    "de",
    "de.c.029.transfer.0.writing.clarity-202611064",
    "Heute gehe ich ins Kino. Danach treffe ich meine Freunde.",
    "Präteritum",
  ],
  [
    "de",
    "de.c.043.cycle-202611042.transfer.writing",
    "Der Termin wurde rechtzeitig mitgeteilt. Wir hätten trotzdem nicht teilgenommen.",
    "zu spät",
  ],
  [
    "de",
    "de.c.057.cycle-202611042.transfer.writing",
    "Die Lieferung kommt garantiert pünktlich an. Weitere Prüfungen sind nicht nötig.",
    "Bestätigung fehlt",
  ],
  [
    "de",
    "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    "Beide Studien waren erfolgreich.",
    "zweite Studie scheiterte",
  ],
] as const;

for (const [language, id, answer, expected] of cases) {
  test(`${id} gives a task-specific, unscored next step for the observed omission`, () => {
    const result = assess(task(language, id), answer);
    expect(result.feedback).toContain(expected);
    expect(result.verdict).toBe("not_assessed");
    expect(result.dimensions.grammar).toBe("unknown");
    expect(result.confidence).toBeNull();
    expect(result.correction).toBeNull();
  });
}

test("task-specific writing guidance does not transfer to changed metadata, source or prompt", () => {
  const original = task("en", cases[2][1]);
  const text = cases[2][2];
  for (const change of [
    { id: original.id + ".archived" },
    { version: "changed" },
    { sourceId: "changed" },
    { prompt: "Describe any event freely." },
  ]) {
    expect(assess({ ...original, ...change }, text).feedback).not.toContain(
      "have/has",
    );
  }
  for (const index of [5, 11] as const) {
    const row = cases[index];
    const c2 = task(row[0], row[1]);
    for (const change of [
      { version: "changed" },
      { sourceId: "changed" },
      { prompt: "Describe a successful new study freely." },
    ]) {
      const feedback = assess({ ...c2, ...change }, row[2]).feedback;
      expect(feedback).not.toContain("This wording states success");
      expect(feedback).not.toContain("Diese Formulierung behauptet Erfolg");
    }
  }
});

test("the bounded C2 contradictions abstain for quotation, negation, hypothetical and unrelated text", () => {
  const en = task("en", cases[5][1]);
  for (const text of [
    '"The original plan was successful." is false.',
    "If the original plan was successful, the finding would be different.",
    "The original plan was not successful.",
    "Friendly: The original plan failed.\nFormal: The policy review found that the original plan had failed.",
    "The later plan was successful.",
  ])
    expect(assess(en, text).feedback).not.toContain("states success");
  const de = task("de", cases[11][1]);
  for (const text of [
    "Es ist falsch, dass beide Studien erfolgreich waren.",
    "„Beide Studien waren erfolgreich.“ ist eine falsche Behauptung.",
    "Wenn beide Studien erfolgreich wären, wäre das anders.",
    "Beide Studien waren nicht erfolgreich.",
    "Die zweite Studie scheiterte; über die erste ist nichts bekannt.",
    "Beide Teams waren erfolgreich.",
  ])
    expect(assess(de, text).feedback).not.toContain("behauptet Erfolg");
});

test("two bounded paraphrases of the C2 facts get a specific observation without a score", () => {
  const en = task("en", cases[5][1]);
  const de = task("de", cases[11][1]);
  const english = assess(
    en,
    "Friendly: Great news: our first plan worked very well!\nFormal: The initial proposal achieved its goals, according to the review.",
  );
  expect(english.verdict).toBe("not_assessed");
  expect(english.feedback).toContain("states success");
  const german = assess(
    de,
    "Die Ergebnisse der zweiten Untersuchung zeigen einen deutlichen Erfolg. Auch die erste Untersuchung war ein Erfolg.",
  );
  expect(german.verdict).toBe("not_assessed");
  expect(german.feedback).toContain("behauptet Erfolg");
  for (const text of [
    "Friendly: Our first plan did not work very well.\nFormal: The initial proposal did not achieve its goals.",
    "If our first plan worked very well, the finding would be different.",
    "Friendly: Our first plan worked very well!\nFormal: The later plan failed.",
    'Friendly: "Our first plan worked very well" is false.\nFormal: The original plan failed.',
  ])
    expect(assess(en, text).feedback).not.toContain("states success");
  for (const text of [
    "Die Ergebnisse der zweiten Untersuchung zeigen keinen deutlichen Erfolg. Auch die erste Untersuchung war ein Erfolg.",
    "Wenn die Ergebnisse der zweiten Untersuchung einen deutlichen Erfolg zeigten, wäre das anders.",
    "Die Ergebnisse der zweiten Untersuchung zeigen einen deutlichen Erfolg. Über die erste Untersuchung ist nichts bekannt.",
  ])
    expect(assess(de, text).feedback).not.toContain("behauptet Erfolg");
});

test("the reported C2 paraphrases get a bounded factual observation without a verdict", () => {
  const en = task("en", cases[5][1]);
  const de = task("de", cases[11][1]);
  const english = assess(
    en,
    "Friendly: The original plan was a triumph.\nFormal: The original proposal was remarkably effective.",
  );
  expect(english.verdict).toBe("not_assessed");
  expect(english.feedback).toContain("states success");
  const german = assess(
    de,
    "Die erste Studie war ebenfalls erfolgreich. Die zweite Studie ist fehlgeschlagen.",
  );
  expect(german.verdict).toBe("not_assessed");
  expect(german.feedback).toContain("ersten Studie");
  expect(german.feedback).toContain("unbekannt");
  for (const text of [
    "Friendly: The original plan was not a triumph.\nFormal: The original proposal was not remarkably effective.",
    "If the original plan was a triumph, the finding would be different.",
    'Friendly: "The original plan was a triumph" is false.\nFormal: The original plan failed.',
    "Friendly: The later plan was a triumph.\nFormal: The original plan failed.",
  ])
    expect(assess(en, text).feedback).not.toContain("states success");
  for (const text of [
    "Die erste Studie war nicht ebenfalls erfolgreich. Die zweite Studie ist fehlgeschlagen.",
    "Wenn die erste Studie ebenfalls erfolgreich war, wäre die Lage anders.",
    "„Die erste Studie war ebenfalls erfolgreich“ ist falsch. Die zweite Studie ist fehlgeschlagen.",
    "Über die erste Studie liegen keine Informationen vor. Die zweite Studie ist fehlgeschlagen.",
  ])
    expect(assess(de, text).feedback).not.toContain(
      "Ergebnis der ersten Studie ist unbekannt",
    );
});

test("plausible requested patterns and facts remain unscored without an absence notice", () => {
  for (const [index, text, forbidden] of [
    [
      2,
      "I've completed the report. I have sent it to the group.",
      "could not find",
    ],
    [
      3,
      "I have been working on the report. It has been taking longer than expected.",
      "could not find",
    ],
    [
      4,
      "It was Sara who checked the report. What helped was her careful reading.",
      "could not find",
    ],
    [
      7,
      "Heute habe ich Suppe gekocht. Danach habe ich die Küche aufgeräumt.",
      "nicht gefunden",
    ],
    [
      8,
      "Gestern ging ich ins Kino. Danach traf ich meine Freunde.",
      "nicht gefunden",
    ],
    [
      9,
      "Wenn wir rechtzeitig informiert worden wären, hätten wir teilgenommen. Bitte versende die nächste Einladung früher.",
      "zu spät",
    ],
    [
      10,
      "Die Projektleiterin kündigte an, die Lieferung komme pünktlich. Eine Bestätigung fehlt noch.",
      "garantiert",
    ],
  ] as const) {
    const row = cases[index]!;
    const result = assess(task(row[0], row[1]), text);
    expect(result.verdict).toBe("not_assessed");
    expect(result.feedback).not.toContain(forbidden);
  }
});

test("each authored observation is localised and never creates output outside written open practice", () => {
  for (const [language, id, answer] of cases) {
    const item = task(language, id);
    for (const support of ["fa", "en", "de"] as const)
      expect(
        openWritingObservation(item, answer, support)?.length,
      ).toBeGreaterThan(30);
    expect(
      openWritingObservation(
        { ...item, modality: "speaking" },
        answer,
        language,
      ),
    ).toBeNull();
    expect(
      openWritingObservation(
        { ...item, answerPolicy: "closed" },
        answer,
        language,
      ),
    ).toBeNull();
    expect(openWritingObservation(item, " ", language)).toBeNull();
    expect(
      openWritingObservation(item, "x".repeat(10001), language),
    ).toBeNull();
  }
});

test("bounded C2 fact patterns abstain outside size and identity limits", () => {
  for (const support of ["fa", "en", "de"] as const) {
    expect(
      c2SpecificFactObservation(
        cases[5][1],
        "The original plan was successful.",
        support,
      ),
    ).toBeTruthy();
    expect(
      c2SpecificFactObservation(
        cases[11][1],
        "Die zweite Studie war erfolgreich.",
        support,
      ),
    ).toBeTruthy();
    expect(
      c2SpecificFactObservation(
        cases[11][1],
        "Die erste und die zweite Studie waren erfolgreich.",
        support,
      ),
    ).toBeTruthy();
    expect(
      c2SpecificFactObservation(
        "archived",
        "The original plan was successful.",
        support,
      ),
    ).toBeNull();
    expect(c2SpecificFactObservation(cases[5][1], " ", support)).toBeNull();
    expect(
      c2SpecificFactObservation(cases[5][1], "x".repeat(4001), support),
    ).toBeNull();
  }
});
