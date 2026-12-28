"use client";

import { useEffect, useState } from "react";
// Home keeps the compact calendar. The detailed week lives on Progress.
import { Check, Medal } from "lucide-react";
import {
  readSupportLanguage,
  type DailyDashboard,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";

// Follow the saved guidance language without ever writing a preference.
export function usePracticeLanguage(language: "en" | "de") {
  const [support, setSupport] = useState<SupportLanguage>(language);
  useEffect(() => {
    const sync = () => setSupport(readSupportLanguage(language));
    sync();
    const events = ["pageshow", "storage", "automaticity:support-language"];
    for (const name of events) window.addEventListener(name, sync);
    return () => {
      for (const name of events) window.removeEventListener(name, sync);
    };
  }, [language]);

  return support;
}

// Home and Progress use the same seven local dates and the same activity ledger.
export const weekCopy = {
  en: {
    period: "Last 7 days",
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    activity: "Saved answers, checked choices and conversations",
    empty: "Your first practice day will appear here.",
    title: (n: number) =>
      n === 0
        ? "Pick up where you left off"
        : n === 7
          ? "All 7 days"
          : n === 1
            ? "1 day of practice"
            : `${n} days of practice`,
    next: (n: number) =>
      n === 1
        ? "One answer gets you going again."
        : `Next goal · ${n} practice days`,
  },
  de: {
    period: "Letzte 7 Tage",
    days: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
    activity: "Antworten, geprüfte Aufgaben und Gespräche",
    empty: "Hier siehst du bald deinen ersten Übungstag.",
    title: (n: number) =>
      n === 0
        ? "Mach weiter, wo du aufgehört hast"
        : n === 7
          ? "Alle 7 Tage geübt"
          : n === 1
            ? "1 Übungstag"
            : `${n} Übungstage`,
    next: (n: number) =>
      n === 1
        ? "Ein Satz reicht für den Wiedereinstieg."
        : `Nächstes Ziel · ${n} Übungstage`,
  },
  fa: {
    period: "۷ روز گذشته",
    days: ["ی", "د", "س", "چ", "پ", "ج", "ش"],
    activity: "پاسخ‌ها، انتخاب‌های بررسی‌شده و گفت‌وگوها",
    empty: "اولین روز تمرینت اینجا ثبت می‌شود.",
    title: (n: number) =>
      n === 0
        ? "از همان‌جا ادامه بده"
        : n === 7
          ? "هر ۷ روز تمرین کردی"
          : `${n.toLocaleString("fa")} روز تمرین`,
    next: (n: number) =>
      n === 1
        ? "برای شروع دوباره یک جمله کافی است."
        : `هدف بعدی · ${n.toLocaleString("fa")} روز تمرین`,
  },
};

export function PracticeWeek({
  daily,
  support,
  preview,
}: {
  daily: DailyDashboard;
  support: SupportLanguage;
  preview: boolean;
}) {
  const t = weekCopy[support];
  const days = daily.week.filter((day) => day.count > 0).length;
  const quietPause = daily.paused && days === 0;
  const goals = [1, 3, 5, 7];
  const achieved = goals.includes(days) ? days : undefined;
  const next =
    preview || daily.paused ? undefined : goals.find((n) => days < n);
  const date = new Intl.DateTimeFormat(support, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return (
    <section
      className="lh-week"
      aria-labelledby="lh-week-title"
      lang={support}
      dir={support === "fa" ? "rtl" : "ltr"}
      data-week-milestone={achieved}
    >
      <div>
        {!preview && !quietPause ? (
          <p className="lh-week-caption">{t.period}</p>
        ) : null}
        <h2 id="lh-week-title">
          {achieved ? <Medal aria-hidden="true" /> : null}
          {preview ? t.empty : quietPause ? t.period : t.title(days)}
        </h2>
        {next ? (
          <p className="lh-week-next" data-next-milestone={next}>
            {t.next(next)}
          </p>
        ) : null}
      </div>
      <div>
        <ol className="lh-days" aria-label={t.activity}>
          {daily.week.map((day, index) => {
            // Read the same local date as the Progress chart in all time zones.
            const label = date.format(new Date(`${day.date}T12:00:00`));
            return (
              <li
                key={day.date}
                data-practised={day.count > 0 || undefined}
                title={label}
              >
                <time
                  dateTime={day.date}
                  aria-current={
                    index === daily.week.length - 1 ? "date" : undefined
                  }
                >
                  <span aria-hidden="true">{t.days[day.weekday]}</span>
                  <span className="lh-sr-only">{label}</span>
                </time>
                <span className="lh-day-mark" aria-hidden="true">
                  {day.count > 0 ? <Check /> : null}
                </span>
                <span className="lh-day-count">
                  {day.count.toLocaleString(support)}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="lh-week-key" aria-hidden="true">
          {t.activity}
        </p>
      </div>
    </section>
  );
}
