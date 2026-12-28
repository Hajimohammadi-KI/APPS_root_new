import {
  hasMeaningfulAttempt,
  loadCurriculumPack,
  practiceDay,
  readAutomaticityEvents,
  reduceAutomaticityEvents,
  type Language,
} from "@automaticity/learning-core/automaticity";

// Keep only the identity and date needed to reopen a finished lesson.
// The dashboard must never copy the learner's response into the UI model.
export interface LessonFinish {
  id: string;
  title: string;
  level: string;
  day: string;
  attemptId: string;
}

// Home filters this inventory by level. Progress counts the same finishes
// across the course. Neither screen writes grades, choices or activity.
export async function readLessonHistory(language: Language) {
  const pack = await loadCurriculumPack(language);
  const history = readAutomaticityEvents(localStorage, language);
  if (history.unreadable.length) return null;
  const at = new Date().toISOString();
  const evidence = reduceAutomaticityEvents(history.events, language, at);
  if (evidence.rejected.length) return null;
  const finished = new Map<string, LessonFinish>();
  const byId = new Map(
    pack.units.filter((u) => u.language === language).map((u) => [u.id, u]),
  );
  for (const { attempt, assessment, success } of evidence.attempts) {
    const task = attempt.task;
    if (
      !hasMeaningfulAttempt(attempt) ||
      task.partition !== "practice" ||
      (task.stage !== "transfer" && task.stage !== "retain")
    )
      continue;
    const unit = byId.get(task.constructionId);
    if (!unit) continue;
    const authored = unit.tasks.find(
      (t) =>
        t.id === task.id &&
        t.version === task.version &&
        t.stage === task.stage &&
        t.modality === task.modality &&
        t.partition === task.partition,
    );
    // Match the recap. An unscored open response can finish practice.
    // Unknown closed answers and invalidated or disputed results cannot.
    if (
      authored &&
      (success ||
        (authored.answerPolicy === "open" &&
          assessment?.verdict === "not_assessed"))
    ) {
      // The reducer returns chronological attempts. Move a repeated finish
      // to the latest date without ever awarding a second lesson.
      finished.delete(unit.id);
      finished.set(unit.id, {
        id: unit.id,
        title: unit.title,
        level: unit.level,
        day: practiceDay(attempt.at),
        attemptId: attempt.id,
      });
    }
  }
  return {
    pack,
    at,
    finished,
    lastAttemptId: evidence.attempts.at(-1)?.attempt.id,
  };
}
