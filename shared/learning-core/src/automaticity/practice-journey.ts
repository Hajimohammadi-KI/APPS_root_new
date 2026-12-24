import type { Modality } from "./contracts";
import {
  activePracticeTasks,
  type ConstructionUnit,
  type PracticeTask,
} from "./curriculum";

/** Open navigation options only on an explicit request or for a paused plan. */
export function shouldOpenPracticeOptions(
  query: URLSearchParams,
  paused: boolean,
): boolean {
  return paused || query.get("options") === "1";
}

/** معرفی فقط پیش از پاسخ نخست پیشنهاد می‌شود؛ پیش‌نویس و انتخاب صریح مقدم‌اند. */
export function needsPatternIntroduction(input: {
  hasAttempt: boolean;
  draft: string;
  submitted: boolean;
  prepared: boolean;
}): boolean {
  return (
    !input.hasAttempt &&
    !input.draft.trim() &&
    !input.submitted &&
    !input.prepared
  );
}

/** تکلیف بازِ واقعی را پیشنهاد می‌کند؛ انتخاب/ذخیره و داوری به اقدام کاربر وابسته‌اند. */
export function nextIndependentTask(
  unit: ConstructionUnit,
  currentId: string,
  modality: Modality,
): PracticeTask | undefined {
  const tasks = activePracticeTasks(unit).filter(
    (task) =>
      task.id !== currentId &&
      task.partition === "practice" &&
      task.modality === modality &&
      task.answerPolicy === "open",
  );
  return (
    tasks.find((task) => task.stage === "transfer") ??
    tasks.find((task) => task.stage === "produce")
  );
}

/** هدف، همان خروجی تکلیف تألیفی است؛ نام سطح یا شاهد تسلط تولید نمی‌کند. */
export function practiceGoal(unit: ConstructionUnit): string {
  return (
    nextIndependentTask(unit, "", "writing")?.prompt ??
    (unit.language === "en"
      ? "Write three original sentences about a real plan. Change one detail and rewrite the affected sentence using this pattern."
      : "Schreibe drei eigene Sätze über einen echten Plan. Ändere ein Detail und formuliere den betroffenen Satz mit diesem Muster neu.")
  );
}
