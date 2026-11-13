import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { activePracticeTasks, type CurriculumPack } from "./curriculum";
import {
  c2PersianSelfReview,
  c2TransferGuidance,
  c2WrittenObservation,
  makeC2TeacherReview,
} from "./c2-transfer-guidance";

function workspaceRoot(): string {
  let current = import.meta.dir;
  for (let index = 0; index < 10; index++) {
    if (existsSync(join(current, "docs", "language-apps-roadmap.json")))
      return current;
    current = dirname(current);
  }
  throw new Error("Language app workspace root was not found");
}

test("each active C2 transfer has its own guidance without changing the stored exercise", () => {
  for (const language of ["en", "de"] as const) {
    const app =
      language === "en"
        ? "English/English-Automaticity"
        : "Deutsch/Deutsch-Automaticity";
    const pack = JSON.parse(
      readFileSync(
        join(
          workspaceRoot(),
          `Apps/${app}/apps/web/public/learning-core/curriculum-${language}.json`,
        ),
        "utf8",
      ),
    ) as CurriculumPack;
    const tasks = pack.units
      .flatMap((unit) => activePracticeTasks(unit))
      .filter((task) => task.id.endsWith(".c2-transfer-20261112"));
    expect(tasks.length).toBe(language === "en" ? 28 : 48);
    for (const task of tasks) {
      expect(c2TransferGuidance(task.id)?.fa.length).toBeGreaterThan(30);
      expect(c2TransferGuidance(task.id)?.target.length).toBeGreaterThan(30);
      expect(task.answerPolicy).toBe("open");
    }
  }
  expect(c2TransferGuidance("en.c.079.transfer.0.writing")).toBeNull();
});

test("C2 comparison reports actual differences between two lines without grading them", () => {
  const en =
    "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  const de =
    "de.c.076.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  const first = "1. The researcher approved the report.";
  const second = "2. The supervisor approved the report.";
  const difference = c2WrittenObservation(en, `${first}\n${second}`, "fa");
  expect(difference).toContain("researcher");
  expect(difference).toContain("supervisor");
  expect(difference).toContain("صحت معنی و دستور");
  const german = c2WrittenObservation(
    de,
    "1. Die Forscherin wurde ausgewählt.\n2. Die Teilnehmerin wurde ausgewählt.",
    "fa",
  );
  expect(german).toContain("Forscherin");
  expect(german).toContain("Teilnehmerin");
  expect(c2WrittenObservation(en, "1. I agree.\n2. I agree.", "fa")).toContain(
    "یکسان",
  );
  expect(
    c2WrittenObservation(
      en,
      "Both are possible; each has a different meaning.",
      "fa",
    ),
  ).toContain("هر نسخه را در یک خط جدا");
  expect(
    c2WrittenObservation(
      "en.c.079.transfer.0.writing",
      `${first}\n${second}`,
      "fa",
    ),
  ).toBeNull();
});

test("C2 fact observations are available in the Persian self-review without creating a grade", () => {
  const en =
    "en.c.080.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  const text =
    "Friendly: Our review showed that the original plan was successful!\nFormal: The policy review established the success of the original plan.";
  expect(c2PersianSelfReview(en, text)).toContain("شکست خورده بود");
  const de =
    "de.c.138.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  expect(c2PersianSelfReview(de, "Beide Studien waren erfolgreich.")).toContain(
    "شکست مطالعهٔ دوم",
  );
  expect(
    c2WrittenObservation(en.replace(".c2-transfer-20261112", ""), text, "fa"),
  ).toBeNull();
});

test("a narrow C2 fact contradiction is flagged only for an unqualified direct assertion", () => {
  const id =
    "de.c.137.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  expect(
    c2WrittenObservation(
      id,
      "Alle fünf Ergebnisse waren nicht signifikant.",
      "fa",
    ),
  ).toContain("سه نتیجه");
  expect(
    c2WrittenObservation(
      id,
      "Es ist falsch, dass alle fünf Ergebnisse nicht signifikant waren.",
      "fa",
    ),
  ).toBeNull();
  expect(
    c2WrittenObservation(
      id,
      "Alle fünf Ergebnisse waren nicht signifikant. Das ist falsch.",
      "fa",
    ),
  ).toBeNull();
});

test("C2 fact feedback recognises a bounded qualifier without judging other contexts", () => {
  const id =
    "de.c.137.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  expect(
    c2WrittenObservation(
      id,
      "Insgesamt waren alle fünf Ergebnisse nicht signifikant.",
      "fa",
    ),
  ).toContain("سه نتیجه");
  expect(
    c2WrittenObservation(
      id,
      "Alle fünf Ergebnisse waren nicht signifikant, wie die Studie zeigt.",
      "fa",
    ),
  ).toContain("سه نتیجه");
  expect(
    c2WrittenObservation(
      id,
      "Wenn insgesamt alle fünf Ergebnisse nicht signifikant waren, wäre das falsch.",
      "fa",
    ),
  ).toBeNull();
  expect(
    c2WrittenObservation(
      id,
      "Insgesamt waren alle fünf Ergebnisse nicht signifikant. Das ist falsch.",
      "fa",
    ),
  ).toBeNull();
  expect(
    c2WrittenObservation(
      id,
      "„Insgesamt waren alle fünf Ergebnisse nicht signifikant.“ Das ist falsch.",
      "fa",
    ),
  ).toBeNull();
});

test("C2 event-order feedback points to a direct reversal but not a negation or hypothetical", () => {
  const id =
    "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  const reversed =
    "The researcher met the supervisor before the researcher approved the report.\nThe researcher met the supervisor before the supervisor approved the report.";
  expect(c2WrittenObservation(id, reversed, "en")).toContain(
    "before the report was approved",
  );
  const correct =
    "The researcher met the supervisor after the researcher had approved the report.\nThe researcher met the supervisor after the supervisor had approved the report.";
  expect(c2WrittenObservation(id, correct, "en")).not.toContain(
    "before the report was approved",
  );
  const negated =
    "It is false that the researcher met the supervisor before the researcher approved the report.\nThe researcher met the supervisor after the supervisor approved the report.";
  expect(c2WrittenObservation(id, negated, "en")).not.toContain(
    "before the report was approved",
  );
  const hypothetical =
    "If the researcher met the supervisor before the researcher approved the report, the order would change.\nThe researcher met the supervisor after the supervisor approved the report.";
  expect(c2WrittenObservation(id, hypothetical, "en")).not.toContain(
    "before the report was approved",
  );
});

test("the optional teacher handoff contains only the selected C2 task, response and review criteria", () => {
  const task = {
    id: "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112",
    prompt: "Rewrite the ambiguous report in two versions.",
    modality: "writing" as const,
    answerPolicy: "open" as const,
  };
  const response = "My exact first version.\nMy exact second version.";
  const packet = makeC2TeacherReview(task, response);
  expect(packet).toContain(task.prompt);
  expect(packet).toContain(response);
  expect(packet).toContain("different person");
  expect(packet).toContain("not automatically assessed");
  expect(
    makeC2TeacherReview({ ...task, modality: "speaking" }, response),
  ).toBeNull();
  expect(
    makeC2TeacherReview({ ...task, answerPolicy: "closed" }, response),
  ).toBeNull();
  expect(
    makeC2TeacherReview(
      { ...task, id: "en.c.079.transfer.0.writing" },
      response,
    ),
  ).toBeNull();
  expect(makeC2TeacherReview(task, "   ")).toBeNull();
});

test("C2 temporal feedback recognises direct passive reversals and keeps correct or qualified statements unjudged", () => {
  const id =
    "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  for (const first of [
    "The report was approved by the researcher after the meeting.",
    "After the meeting, the supervisor approved the report.",
    "The researcher approved the report after meeting the supervisor.",
  ]) {
    expect(
      c2WrittenObservation(
        id,
        `${first}\nThe supervisor approved the report before the meeting.`,
        "fa",
      ),
    ).toContain("ملاقات پیش از تأیید گزارش");
  }
  for (const first of [
    "The report was approved by the researcher before the meeting.",
    "It is false that the report was approved by the researcher after the meeting.",
    "If the report was approved after the meeting, the chronology would change.",
    "“The report was approved by the researcher after the meeting.” is incorrect.",
    "The report was not approved by the researcher after the meeting.",
  ]) {
    expect(
      c2WrittenObservation(
        id,
        `${first}\nThe supervisor approved the report before the meeting.`,
        "fa",
      ),
    ).not.toContain("ملاقات پیش از تأیید گزارش");
  }
});

test("C2 quantity feedback recognises none of five without mistaking a correction or question for an assertion", () => {
  const id =
    "de.c.137.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  for (const text of [
    "Keines der fünf Ergebnisse war signifikant.",
    "Keines der 5 Ergebnisse ist signifikant.",
    "Kein einziges der fünf Ergebnisse war signifikant.",
  ])
    expect(c2WrittenObservation(id, text, "fa")).toContain("سه نتیجه");
  for (const text of [
    "Keines der fünf Ergebnisse war nicht signifikant.",
    "War keines der fünf Ergebnisse signifikant?",
    "Es ist falsch, dass keines der fünf Ergebnisse signifikant war.",
    "Keines der fünf Ergebnisse war signifikant. Diese Aussage ist falsch.",
    "Drei der fünf Ergebnisse waren signifikant, zwei nicht.",
  ])
    expect(c2WrittenObservation(id, text, "fa")).toBeNull();
});

test("C2 chronology abstains when a different line rejects or qualifies the statement", () => {
  const id =
    "en.c.079.transfer.0.writing.clarity-202611064.c2-transfer-20261112";
  const statement =
    "The report was approved by the researcher after the meeting.";
  for (const text of [
    `${statement}\nThat statement is false.`,
    `If the following were true, the chronology would change:\n${statement}`,
    `This is an incorrect version:\n${statement}`,
  ])
    expect(c2WrittenObservation(id, text, "fa")).not.toContain(
      "ملاقات پیش از تأیید گزارش",
    );
});

test("Persian C2 self-review names the two versions without claiming a score", () => {
  const message = c2PersianSelfReview(
    "en.c.079.transfer.0.writing.c2-transfer-20261112",
    "I agree.",
  );
  expect(message).toContain("دو نسخه");
  expect(message).toMatch(/یک جمله/);
  expect(message).toContain("بدون نمره");
  expect(
    c2PersianSelfReview("en.c.079.transfer.0.writing", "I agree."),
  ).toBeNull();
});
