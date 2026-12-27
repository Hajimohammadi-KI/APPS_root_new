import type { CurriculumPack } from "../../shared/learning-core/src/automaticity/curriculum";
import { appendDailyPractice, type PracticeBank } from "./daily-practice";
import { enA1 } from "../../shared/learning-core/content/beginner-practice/en-a1";
import { enA2 } from "../../shared/learning-core/content/beginner-practice/en-a2";
import { deA1 } from "../../shared/learning-core/content/beginner-practice/de-a1";
import { deA2 } from "../../shared/learning-core/content/beginner-practice/de-a2";

// Keep A1–A2 as a separate append-only pass. Every sentence is authored
// in context and carries no teacher approval or assessment evidence.
const banks: PracticeBank<"A1" | "A2"> = {
  en: { A1: enA1, A2: enA2 },
  de: { A1: deA1, A2: deA2 },
};

export function addBeginnerPractice(source: CurriculumPack): CurriculumPack {
  return appendDailyPractice(source, banks[source.language], {
    name: "beginner",
    version: "2026-12-27.1",
  });
}
