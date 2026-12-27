"use client";

import { useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Play,
  RotateCcw,
  Route,
} from "lucide-react";
import {
  resolveLearningPath,
  type Language,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
// Home and Progress share the exact same evidence for each completion.
import { readLessonHistory } from "./lesson-history";

// Keep Home compatible with both app entry points and their loading fallback.
export type Recommendation = {
  level: string;
  unit: { id?: string; title: string };
  href: string;
  optionalDraftHref?: string;
  source?: string;
};

// This is an activity record, separate from assessment or mastery. Use the
// same two end stages as the recap, with a matching authored task and result.
export async function readLessonPath(
  language: Language,
  selection: Recommendation,
  allowAdvance: boolean,
) {
  const history = await readLessonHistory(language);
  if (!history) return null;
  const { pack, at, finished, lastAttemptId } = history;
  const units = pack.units.filter(
    (u) => u.language === language && u.level === selection.level,
  );
  const selected = units.findIndex((u) => u.id === selection.unit.id);
  const selectedUnit = units[selected];
  if (!selectedUnit || units.length < 2) return null;

  // Home can otherwise repeat the topic just completed. Follow the recap's
  // order only for that automatic continuation. Pins, drafts, review and
  // repair links retain their original task IDs and no preference is written.
  let current = selection;
  let index = selected;
  if (
    allowAdvance &&
    selection.source === "continued" &&
    !selection.optionalDraftHref &&
    lastAttemptId &&
    finished.get(selectedUnit.id)?.attemptId === lastAttemptId
  ) {
    const following = units.findIndex(
      (u, i) => i > selected && !finished.has(u.id),
    );
    const unit = units[following];
    if (unit) {
      const step = resolveLearningPath(pack, localStorage, at, {
        level: unit.level,
        constructionId: unit.id,
      });
      if (step?.unit.id === unit.id) {
        current = step;
        index = following;
      }
    }
  }

  // Keep the entire level browsable, including skipped and previously visited
  // lessons. The compact view shows an actual finish, never an inferred one.
  const next = (index + 1) % units.length;
  const lessons = units.map((u, i) => ({
    id: u.id,
    title: u.title,
    number: i + 1,
    complete: finished.has(u.id),
    current: i === index,
    next: i === next,
    review: i === next && next === 0,
    href:
      i === index
        ? current.href
        : "/practice?" +
          new URLSearchParams({ level: u.level, topic: u.title }),
  }));
  // Someone working out of order may have finished a later lesson first.
  // Include a real completed stop without duplicating either active link.
  const here = lessons[index];
  const upcoming = lessons[next];
  if (!here || !upcoming) return null;
  const previous =
    lessons
      .slice(0, index)
      .reverse()
      .find((item) => item.complete && !item.next) ??
    lessons.find((item) => item.complete && !item.current && !item.next);
  const preview = previous
    ? [previous, here, upcoming]
    : upcoming.review
      ? [here, upcoming]
      : lessons.slice(index, index + 3);
  return {
    selection,
    allowAdvance,
    current,
    // The ordinal is independent of the completion count when lessons are skipped.
    position: here.number,
    lessons,
    preview,
    // The path tally belongs to this level even after practice in another one.
    count: lessons.filter((lesson) => lesson.complete).length,
  };
}

export type LessonPathData = NonNullable<
  Awaited<ReturnType<typeof readLessonPath>>
>;

// Translate the directions, while preserving the original language and
// direction of each title (including embedded numerals and punctuation).
const labels = {
  en: {
    title: "Your path",
    lesson: "Lesson",
    complete: "Completed",
    now: "Current lesson",
    next: "Up next",
    later: "Later",
    review: "Review",
    all: "All lessons",
    less: "Show fewer",
    resume: "Continue",
    count: (n: string, total: string) => `${n} of ${total} completed`,
  },
  de: {
    title: "Dein Lernweg",
    lesson: "Lektion",
    complete: "Abgeschlossen",
    now: "Aktuelle Lektion",
    next: "Als Nächstes",
    later: "Danach",
    review: "Wiederholen",
    all: "Alle Lektionen",
    less: "Weniger anzeigen",
    resume: "Fortsetzen",
    count: (n: string, total: string) => `${n} von ${total} geschafft`,
  },
  fa: {
    title: "مسیر یادگیری",
    lesson: "درس",
    complete: "تمام‌شده",
    now: "درس فعلی",
    next: "درس بعدی",
    later: "در ادامه",
    review: "مرور",
    all: "همهٔ درس‌ها",
    less: "نمای کوتاه",
    resume: "ادامهٔ درس",
    count: (n: string, total: string) => `${n} از ${total} درس تمام شده`,
  },
};

export function LessonPath({
  path,
  language,
  support,
  primaryHref,
}: {
  path: LessonPathData;
  language: Language;
  support: SupportLanguage;
  primaryHref: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const t = labels[support];
  const number = (n: number) => n.toLocaleString(support);
  const shown = expanded ? path.lessons : path.preview;
  // One ordered list keeps reading order, keyboard order and the single
  // current marker together across both the compact and expanded views.
  return (
    <section
      className="lh-path"
      lang={support}
      dir={support === "fa" ? "rtl" : "ltr"}
      aria-labelledby="lh-path-heading"
      data-lesson-path=""
      data-completed={path.count}
    >
      <div className="lh-path-summary">
        <div>
          <h2 id="lh-path-heading">
            <Route aria-hidden="true" />
            {t.title} <bdi dir="ltr">{path.current.level}</bdi>
          </h2>
          <p>{t.count(number(path.count), number(path.lessons.length))}</p>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="lh-path-lessons"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? t.less : t.all} <ChevronDown aria-hidden="true" />
        </button>
      </div>
      <ol
        id="lh-path-lessons"
        className={expanded ? "lh-path-list" : "lh-path-preview"}
      >
        {shown.map((lesson) => {
          const Icon = lesson.current
            ? Play
            : lesson.complete
              ? Check
              : lesson.review
                ? RotateCcw
                : BookOpen;
          // A pinned lesson may already be finished. Keep both pieces of
          // information visible, and keep the coach's separate action intact.
          const status = lesson.current
            ? primaryHref === lesson.href
              ? t.now
              : t.resume
            : lesson.review
              ? t.review
              : lesson.next
                ? t.next
                : lesson.complete
                  ? t.complete
                  : expanded
                    ? null
                    : t.later;
          return (
            <li key={lesson.id} value={lesson.number}>
              <a
                href={lesson.href}
                aria-current={lesson.current ? "step" : undefined}
                data-path-complete={lesson.complete || undefined}
                data-path-next={lesson.next || undefined}
              >
                <span className="lh-path-node" aria-hidden="true">
                  <Icon />
                </span>
                <span className="lh-path-text">
                  <span>
                    {/* A skipped lesson still has its original number. Do not
                        call it "later" if it precedes the learner's choice. */}
                    {expanded ? `${t.lesson} ${number(lesson.number)}` : null}
                    {status && expanded ? " · " : null}
                    {status}
                    {lesson.complete && (lesson.current || lesson.next)
                      ? ` · ${t.complete}`
                      : null}
                  </span>
                  <bdi lang={language} dir="ltr">
                    {lesson.title}
                  </bdi>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
