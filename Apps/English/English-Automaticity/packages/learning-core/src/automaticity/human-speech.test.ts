import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { HUMAN_SPEECH_LESSONS, humanSpeechQuestions } from "./human-speech";
import { receptiveOutcome } from "./receptive-practice";

describe("human recordings for listening and shadowing", () => {
  test("each language offers an attributable recorded A1 dialogue with two questions", () => {
    for (const language of ["en", "de"] as const) {
      const dialogue = HUMAN_SPEECH_LESSONS.find(
        (lesson) =>
          lesson.language === language && lesson.id.includes("dialogue-a1"),
      );
      expect(dialogue).toBeDefined();
      expect(dialogue?.level).toBe("A1");
      expect(dialogue?.kind).toBe("dialogue");
      expect(dialogue?.license).toBe("Public-Domain");
      expect(dialogue?.clips).toHaveLength(1);
      expect(dialogue?.clips[0]?.durationSeconds).toBeGreaterThan(15);
      expect(dialogue?.checks).toHaveLength(2);
      for (const question of humanSpeechQuestions(dialogue!)) {
        expect(receptiveOutcome(question, question.correctId)).toBe("correct");
        for (const option of question.options.filter(
          (o) => o.id !== question.correctId,
        ))
          expect(receptiveOutcome(question, option.id)).toBe("try_again");
      }
    }
  });
  test("each language and level has two human recordings and answerable checks", () => {
    for (const language of ["en", "de"] as const) {
      const lessons = HUMAN_SPEECH_LESSONS.filter(
        (l) => l.language === language,
      );
      expect(lessons.slice(0, 6).map((l) => l.level)).toEqual([
        "A1",
        "A2",
        "B1",
        "B2",
        "C1",
        "C2",
      ]);
      for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"] as const) {
        const levelLessons = lessons.filter((lesson) => lesson.level === level);
        expect(levelLessons.length).toBeGreaterThanOrEqual(2);
        expect(
          new Set(levelLessons.map((lesson) => lesson.transcript)).size,
        ).toBe(levelLessons.length);
        expect(
          levelLessons[1]!.checks.every((check) =>
            levelLessons[1]!.transcript
              .toLocaleLowerCase(language)
              .includes(check.evidence.toLocaleLowerCase(language)),
          ),
        ).toBe(true);
      }
      expect(
        new Set(
          lessons.flatMap((l) =>
            humanSpeechQuestions(l).map((q) =>
              q.options.findIndex((o) => o.id === q.correctId),
            ),
          ),
        ).size,
      ).toBeGreaterThan(1);
      for (const lesson of lessons) {
        if (lesson.kind === "dialogue") {
          expect(lesson.clips).toHaveLength(1);
          expect(lesson.sourceRevision).toMatch(/^[0-9a-f]{40}$/u);
          expect(lesson.license).toBe("Public-Domain");
          for (const check of lesson.checks)
            expect(lesson.transcript.toLocaleLowerCase(language)).toContain(
              check.evidence.toLocaleLowerCase(language),
            );
        } else {
          expect(lesson.clips).toHaveLength(2);
          expect(new Set(lesson.clips.map((c) => c.sourceFile)).size).toBe(2);
          expect(new Set(lesson.clips.map((c) => c.sha256)).size).toBe(2);
          expect(lesson.sourceRevision).toBe(
            "70bb2e84b976b7e960aa89f1c648e09c59f894dd",
          );
          expect(lesson.license).toBe("CC-BY-4.0");
        }
        const questions = humanSpeechQuestions(lesson);
        expect(questions).toHaveLength(2);
        expect(questions[0]?.revision).toContain(
          lesson.kind === "dialogue"
            ? "authored-20261115-dialogue-1"
            : lesson.id.includes("fleurs-1805") ||
                lesson.id.includes("fleurs-1746") ||
                lesson.id.includes("fleurs-1977") ||
                lesson.id.includes("fleurs-1771") ||
                lesson.id.includes("fleurs-1968") ||
                lesson.id.includes("fleurs-1852")
              ? "authored-20261115-1"
              : "authored-20261113-1",
        );
        for (const question of questions) {
          expect(
            question.destination.startsWith(
              language === "en" ? "/integrated-skills?" : "/fertigkeiten?",
            ),
          ).toBe(true);
          expect(question.destination).toContain("human=");
          expect(receptiveOutcome(question, question.correctId)).toBe(
            "correct",
          );
          for (const option of question.options.filter(
            (o) => o.id !== question.correctId,
          ))
            expect(receptiveOutcome(question, option.id)).toBe("try_again");
        }
      }
    }
  });

  test("public bytes are verified PCM audio, not an unavailable LFS pointer or generated voice", () => {
    for (const lesson of HUMAN_SPEECH_LESSONS) {
      for (const clip of lesson.clips) {
        const bytes = readFileSync(
          new URL(
            `../../browser${clip.path.replace("/learning-core", "")}`,
            import.meta.url,
          ),
        );
        expect(bytes.length).toBe(clip.bytes);
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(
          clip.sha256,
        );
        expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
        expect(bytes.readUInt16LE(20)).toBe(1);
        expect(bytes.readUInt16LE(22)).toBe(1);
        expect(bytes.readUInt32LE(24)).toBe(16000);
        expect(bytes.readUInt16LE(34)).toBe(16);
        expect(
          Math.abs((bytes.length - 44) / 32000 - clip.durationSeconds),
        ).toBeLessThan(0.001);
        expect(clip.durationSeconds).toBeGreaterThan(2);
      }
    }
  });

  test("a festival question preserves the conditional rather than asserting an unproven event", () => {
    const lesson = HUMAN_SPEECH_LESSONS.find(
      (item) => item.id === "human-de-b2-fleurs-1771",
    )!;
    const question = lesson.checks[1]!;
    expect(question.promptFa).toContain("اگر");
    expect(
      question.options.find((option) => option.id === question.correctId)
        ?.label,
    ).toContain("Nein");
  });
});
