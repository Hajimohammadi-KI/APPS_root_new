import type { CurriculumPack } from "../../shared/learning-core/src/automaticity/curriculum";
import { appendDailyPractice, type PracticeBank } from "./daily-practice";
import { enB1 } from "../../shared/learning-core/content/upper-practice/en-b1";
import { enB2 } from "../../shared/learning-core/content/upper-practice/en-b2";
import { enC1 } from "../../shared/learning-core/content/upper-practice/en-c1";
import { enC2 } from "../../shared/learning-core/content/upper-practice/en-c2";
import { deB1 } from "../../shared/learning-core/content/upper-practice/de-b1";
import { deB2 } from "../../shared/learning-core/content/upper-practice/de-b2";
import { deC1 } from "../../shared/learning-core/content/upper-practice/de-c1";
import { deC2 } from "../../shared/learning-core/content/upper-practice/de-c2";

// Keep B1–C2 as a separate append-only pass. Every sentence is authored
// in context and carries no teacher approval or assessment evidence.
const banks: PracticeBank<"B1" | "B2" | "C1" | "C2"> = {
  en: { B1: enB1, B2: enB2, C1: enC1, C2: enC2 },
  de: { B1: deB1, B2: deB2, C1: deC1, C2: deC2 },
};

export function addUpperPractice(source: CurriculumPack): CurriculumPack {
  return appendDailyPractice(source, banks[source.language], {
    name: "upper",
    version: "2026-12-27.2",
  });
}
