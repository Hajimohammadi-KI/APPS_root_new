"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Flame,
  Medal,
  Pause,
  Target,
  CalendarDays,
} from "lucide-react";
import {
  watchDailyDashboard,
  type DailyDashboard,
  type Language,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { usePracticeLanguage, weekCopy } from "./practice-activity";
import { readLessonHistory, type LessonFinish } from "./lesson-history";

// Undefined means loading. An unreadable history must never turn into an
// empty week or a streak of zero. A missing catalog affects only the lessons.
interface ProgressData {
  daily?: DailyDashboard | null;
  lessons?: LessonFinish[] | null;
}

export function useProgressDashboard(language: Language) {
  const [data, setData] = useState<ProgressData>({});
  useEffect(() => {
    // Both apps receive the same local dates, pauses and goal changes as Home.
    // Ignore a late catalog read after navigation or a more recent update.
    let revision = 0;
    const stop = watchDailyDashboard(language, (daily) => {
      const request = ++revision;
      if (!daily || daily.percentage === null) {
        setData({ daily: null });
        return;
      }
      setData((previous) => ({ ...previous, daily }));
      const update = (lessons: LessonFinish[] | null) => {
        if (request === revision) setData({ daily, lessons });
      };
      void readLessonHistory(language).then(
        (history) =>
          update(history ? [...history.finished.values()].reverse() : null),
        () => update(null),
      );
    });
    return () => {
      revision++;
      stop();
    };
  }, [language]);
  return data;
}

// Keep encouragement specific to saved activity, including a single
// remaining answer. The separate results panel explains answer verdicts.
const copy = {
  en: {
    summary: "My practice",
    goal: "Daily goal",
    answers: "Answers saved today",
    oneLeft: "One answer to go",
    done: "Daily goal reached!",
    paused: "Plan paused",
    loading: "Reading your progress…",
    unavailable:
      "Your practice history couldn’t be read. Your saved work is unchanged.",
    streak: "Practice streak",
    days: (n: number) => (n === 1 ? "1 day" : `${n} days`),
    untilToday: "Including today",
    yesterday: "Through yesterday",
    atEase: "Go at your own pace",
    lessons: "Lessons completed",
    allLevels: "Across all levels",
    show: "View lessons",
    hide: "Hide lessons",
    noList: "Lesson history unavailable",
    note: "Across all levels, newest first. Unscored practice counts. Each lesson appears once.",
    today: "Today",
    total: (n: number) => (n === 1 ? "1 activity" : `${n} activities`),
    active: (n: number) => `${n} of 7 days active`,
    full: "All 7 days active!",
  },
  de: {
    summary: "Meine Übungen",
    goal: "Tagesziel",
    answers: "Antworten heute",
    oneLeft: "Noch eine Antwort",
    done: "Tagesziel erreicht!",
    paused: "Plan pausiert",
    loading: "Fortschritt wird geladen…",
    unavailable:
      "Deine Übungsdaten konnten nicht gelesen werden. Sie bleiben unverändert.",
    streak: "Lernserie",
    days: (n: number) => (n === 1 ? "1 Tag" : `${n} Tage`),
    untilToday: "Heute mitgezählt",
    yesterday: "Bis gestern",
    atEase: "In deinem Tempo",
    lessons: "Lektionen geschafft",
    allLevels: "Alle Niveaus",
    // The short list toggle has room for a full touch target at 320px.
    show: "Zur Liste",
    hide: "Schließen",
    noList: "Lektionsverlauf nicht verfügbar",
    note: "Alle Niveaus, neueste zuerst. Auch Übungen ohne Bewertung zählen. Jede Lektion erscheint nur einmal.",
    today: "Heute",
    total: (n: number) => (n === 1 ? "1 Aktivität" : `${n} Aktivitäten`),
    active: (n: number) => `An ${n} von 7 Tagen aktiv`,
    full: "Alle 7 Tage aktiv!",
  },
  fa: {
    summary: "تمرین من",
    goal: "هدف روزانه",
    answers: "پاسخ‌های ثبت‌شدهٔ امروز",
    oneLeft: "یک پاسخ تا هدف امروز",
    done: "به هدف امروزت رسیدی!",
    paused: "برنامه در حالت مکث است",
    loading: "در حال خواندن پیشرفتت…",
    unavailable:
      "خواندن سابقهٔ تمرین ممکن نشد. پاسخ‌های ذخیره‌شده‌ات تغییری نکرده‌اند.",
    streak: "تمرین پیاپی",
    days: (n: number) => `${n.toLocaleString("fa")} روز`,
    untilToday: "با احتساب امروز",
    yesterday: "تا دیروز",
    atEase: "با ریتم خودت",
    lessons: "درس‌های تمام‌شده",
    allLevels: "در همهٔ سطح‌ها",
    show: "دیدن درس‌ها",
    hide: "بستن فهرست",
    noList: "سابقهٔ درس‌ها در دسترس نیست",
    note: "درس‌های همهٔ سطح‌ها از تازه‌ترین تمرین به ترتیب آمده‌اند. هر درس فقط یک بار شمرده می‌شود، حتی اگر تمرین بدون نمره باشد.",
    today: "امروز",
    total: (n: number) => `${n.toLocaleString("fa")} فعالیت`,
    active: (n: number) => `${n.toLocaleString("fa")} روز از ۷ روز تمرین کردی`,
    full: "هر ۷ روز تمرین کردی!",
  },
};

// The daily goal counts saved responses, not every activity shown in the
// chart. Display the real count above goal, capping only the ring itself.
function Today({
  daily,
  support,
}: {
  daily: DailyDashboard;
  support: SupportLanguage;
}) {
  const t = copy[support];
  const { responses, goal, paused } = daily;
  const value = Math.min(responses, goal);
  const reached = !paused && responses >= goal;
  return (
    <div className="activity-today" data-goal-reached={reached || undefined}>
      <div className="activity-ring">
        {paused ? (
          <Pause aria-hidden="true" />
        ) : (
          <>
            <svg
              viewBox="0 0 64 64"
              aria-hidden="true"
              className="activity-arc"
            >
              <circle cx="32" cy="32" r="28" />
              {value > 0 ? (
                <circle
                  pathLength="100"
                  cx="32"
                  cy="32"
                  r="28"
                  strokeDasharray={`${(100 * value) / goal} 100`}
                />
              ) : null}
            </svg>
            {reached ? (
              <Medal aria-hidden="true" />
            ) : (
              <Target aria-hidden="true" />
            )}
            <progress
              className="lh-sr-only"
              value={value}
              max={goal}
              aria-label={t.answers}
            />
          </>
        )}
      </div>
      <div className="activity-copy">
        <h2>{paused ? t.paused : t.goal}</h2>
        <strong>
          <bdi dir="ltr">
            {responses.toLocaleString(support)}
            {!paused ? ` / ${goal.toLocaleString(support)}` : null}
          </bdi>
        </strong>
        {/* Paused days show the saved count without a goal reminder. */}
        <span>
          {reached
            ? t.done
            : !paused && goal - responses === 1
              ? t.oneLeft
              : t.answers}
        </span>
      </div>
    </div>
  );
}

// Give the current streak a time anchor. The existing counter includes
// yesterday's run until the current local day ends, even before practising.
function Streak({
  daily,
  support,
}: {
  daily: DailyDashboard;
  support: SupportLanguage;
}) {
  const t = copy[support];
  return (
    <div className="activity-streak" data-streak={daily.streak}>
      <span className="activity-fire" aria-hidden="true">
        <Flame />
      </span>
      <div className="activity-copy">
        <span className="activity-label">{t.streak}</span>
        <strong>{t.days(daily.streak)}</strong>
        <span>
          {!daily.streak
            ? t.atEase
            : daily.week.at(-1)?.count
              ? t.untilToday
              : t.yesterday}
        </span>
      </div>
    </div>
  );
}

// A learner can revisit the actual topic without changing the saved level or
// choice. Only authored titles and local completion dates leave the reader.
function FinishedLessons({
  lessons,
  language,
  support,
}: {
  lessons: LessonFinish[];
  language: Language;
  support: SupportLanguage;
}) {
  const date = new Intl.DateTimeFormat(support, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return (
    <div className="activity-history" id="completed-practice">
      <p>{copy[support].note}</p>
      <ul>
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <a
              href={
                "/practice?" +
                new URLSearchParams({
                  level: lesson.level,
                  topic: lesson.title,
                })
              }
            >
              <span dir="ltr">{lesson.level}</span>
              <bdi dir="ltr" lang={language}>
                {lesson.title}
              </bdi>
              <time dateTime={lesson.day}>
                {/* Local noon avoids showing yesterday in time zones west of UTC. */}
                {date.format(new Date(`${lesson.day}T12:00:00`))}
              </time>
              <ArrowRight aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The bars compare actual activity counts for seven local days. Today is
// labeled in text, and a zero day never receives a filled bar or medal.
function ActivityChart({
  daily,
  support,
}: {
  daily: DailyDashboard;
  support: SupportLanguage;
}) {
  const t = copy[support],
    week = weekCopy[support];
  const days = daily.week.filter((d) => d.count > 0).length;
  const total = daily.week.reduce((sum, d) => sum + d.count, 0);
  const peak = Math.max(1, ...daily.week.map((d) => d.count));
  const date = new Intl.DateTimeFormat(support, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  // Give Persian readers full weekday names when there is enough room.
  // On compact screens the accessible name still includes the whole date.
  const weekday = new Intl.DateTimeFormat(support, { weekday: "long" });
  return (
    <section
      className="activity-chart"
      data-week-days={days}
      aria-labelledby="activity-week-title"
    >
      <div className="activity-week-copy">
        <h2 id="activity-week-title">
          <CalendarDays aria-hidden="true" />
          {week.period}
        </h2>
        {/* A first visit and a returning learner's quiet week are different. */}
        <strong>
          {!daily.hasHistory && !daily.paused
            ? week.empty
            : days === 7
              ? t.full
              : t.active(days)}
        </strong>
        <span>{t.total(total)}</span>
        <p>{week.activity}</p>
      </div>
      <ol aria-labelledby="activity-week-title">
        {daily.week.map((day, index) => {
          // Use the same local calendar boundary as the completion dates.
          const localDay = new Date(`${day.date}T12:00:00`);
          const label = date.format(localDay);
          const today = index === daily.week.length - 1;
          return (
            <li
              key={day.date}
              title={label}
              data-practised={day.count > 0 || undefined}
            >
              <time
                dateTime={day.date}
                aria-current={today ? "date" : undefined}
              >
                <span className="lh-sr-only">{label}</span>
                <span aria-hidden="true">
                  {today ? (
                    t.today
                  ) : support === "fa" ? (
                    <>
                      <span className="activity-short-day">
                        {week.days[day.weekday]}
                      </span>
                      <span className="activity-full-day">
                        {weekday.format(localDay)}
                      </span>
                    </>
                  ) : (
                    week.days[day.weekday]
                  )}
                </span>
              </time>
              <span className="activity-column" aria-hidden="true">
                {day.count > 0 ? (
                  <span style={{ height: `${(100 * day.count) / peak}%` }} />
                ) : null}
              </span>
              <span className="activity-value">
                {day.count.toLocaleString(support)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function ProgressActivity({
  language,
  data,
}: {
  language: Language;
  data: ProgressData;
}) {
  const support = usePracticeLanguage(language),
    t = copy[support];
  const [expanded, setExpanded] = useState(false);
  const { daily, lessons } = data;
  const dir = support === "fa" ? "rtl" : "ltr";
  // Keep the unavailable state explicit without changing stored data.
  if (!daily)
    return (
      <p
        role="status"
        lang={support}
        dir={dir}
        data-progress-unavailable={daily === null || undefined}
      >
        {daily === null ? t.unavailable : t.loading}
      </p>
    );
  const open = expanded && !!lessons?.length;
  return (
    <section
      className="practice-activity"
      lang={support}
      dir={dir}
      aria-label={t.summary}
    >
      <div className="activity-stats">
        <Today daily={daily} support={support} />
        <Streak daily={daily} support={support} />
        {/* Pair the app's original book with the completion mark from Home. */}
        <div
          className="activity-lessons"
          data-completed-lessons={lessons?.length}
        >
          <span
            className="activity-book"
            aria-hidden="true"
            data-book={language}
          >
            {lessons?.length ? <Check /> : null}
          </span>
          <div className="activity-copy">
            <span className="activity-label">{t.lessons}</span>
            <strong>{lessons?.length.toLocaleString(support) ?? "—"}</strong>
            {lessons?.length ? (
              <button
                type="button"
                // Include the subject of the short German toggle in the button name.
                aria-label={`${open ? t.hide : t.show} · ${t.lessons}`}
                aria-expanded={open}
                aria-controls={open ? "completed-practice" : undefined}
                onClick={() => setExpanded(!expanded)}
              >
                {open ? t.hide : t.show}
                <ChevronDown aria-hidden="true" />
              </button>
            ) : (
              <span>
                {lessons === null
                  ? t.noList
                  : lessons
                    ? t.allLevels
                    : t.loading}
              </span>
            )}
          </div>
        </div>
      </div>
      {/* Keep this list adjacent to its opener for sequential keyboard navigation. */}
      {open && lessons ? (
        <FinishedLessons
          lessons={lessons}
          language={language}
          support={support}
        />
      ) : null}
      <ActivityChart daily={daily} support={support} />
    </section>
  );
}
