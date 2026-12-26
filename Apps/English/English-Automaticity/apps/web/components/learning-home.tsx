"use client";
import { ProgressSync } from "./progress-sync";
// Home exposes the same guide as a shareable shortcut and a full device panel.
import { DeviceGuide, InstallShortcut } from "./device-guide";
import { QuickPlacement } from "./placement";
import { LearningSupport } from "./learning-support";
import { useEffect, useState, type ReactNode } from "react";
import {
  loadCoach,
  coachDraftSlot,
  coachDay,
  practiceDay,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import type { DailyDashboard } from "@automaticity/learning-core/automaticity";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Headphones,
  RotateCcw,
  Settings2,
  Wrench,
} from "lucide-react";

const copy = {
  en: {
    language: "English",
    eyebrow: "Daily practice",
    welcome: "Welcome back,",
    welcomeNew: "Welcome,",
    fallback: "Learner",
    level: "Practice level",
    levelSetup:
      "Change your level at the top. Choose your explanation language in Tools & help.",
    next: "Your next step",
    start: "Make room for a little English.",
    repair: "Turn a mistake into progress.",
    review: "Bring what you learned back to mind.",
    paused: "Your plan is paused.",
    description: "Practise the pattern, then use it in a sentence of your own.",
    repairDescription:
      "Revisit a saved response, make the correction, then try again independently.",
    reviewDescription:
      "Recall earlier learning before moving on to something new.",
    pausedDescription: "Open your plan and resume whenever you are ready.",
    backup: "My saved responses",
    local: "Saved on this device. Sync is optional.",
    today: "Today, at a glance",
    activityNote: "These numbers show practice activity, not language mastery.",
    daily: "Daily response goal",
    responses: "responses saved",
    due: "Reviews due",
    dueNote: "Recall earlier learning",
    repairs: "Responses to repair",
    repairsNote: "Correct, then try independently",
    unavailable: "Unavailable",
    unavailableNote:
      "Some saved data could not be read. Open your plan to check it.",
    loading: "Reading your saved practice…",
    method: "How your learning develops",
    steps: [
      "Recall what you know",
      "Practise in different ways",
      "Respond without help",
      "Use it in a new situation",
    ],
    methodNote: "Your next exercise follows your practice history.",
    week: "Last 7 days",
    weekNote: "Saved practice answers and evaluated conversations each day",
    empty: "No saved responses in these seven days.",
    emptyNote:
      "Submit a practice answer or evaluate a conversation to add activity.",
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    explore: "More ways to practise",
    exploreNote: "Choose a focus when you want extra practice.",
    grammar: "Grammar lab",
    grammarNote: "Explore patterns, then put them to use.",
    speaking: "Conversation studio",
    speakingNote: "Practise speaking in everyday situations.",
    vocabulary: "Words & reading",
    vocabularyNote: "Build a vocabulary you can use.",
    evidence: "Saved responses & learning evidence",
    evidenceNote:
      "Review your work, check assessment limits or transfer your progress.",
  },
  de: {
    language: "Deutsch",
    eyebrow: "Tägliche Übungen",
    welcome: "Willkommen zurück,",
    welcomeNew: "Willkommen,",
    fallback: "Lernende",
    level: "Übungsniveau",
    levelSetup:
      "Das Niveau wählst du oben. Die Sprache für Erklärungen findest du unter Hilfe & Werkzeuge.",
    next: "Dein nächster Schritt",
    start: "Ein kleiner Schritt für dein Deutsch.",
    repair: "Aus einem Fehler wird Fortschritt.",
    review: "Rufe Gelerntes wieder ab.",
    paused: "Dein Lernplan ist pausiert.",
    description: "Übe das Muster und wende es dann in einem eigenen Satz an.",
    repairDescription:
      "Überarbeite eine gespeicherte Antwort und versuche es danach selbstständig erneut.",
    reviewDescription:
      "Erinnere dich an Gelerntes, bevor du mit etwas Neuem weitermachst.",
    pausedDescription:
      "Öffne deinen Plan und setze ihn fort, sobald du bereit bist.",
    backup: "Meine gespeicherten Antworten",
    local: "Auf diesem Gerät gespeichert. Abgleich ist optional.",
    today: "Heute auf einen Blick",
    activityNote:
      "Diese Zahlen zeigen Übungsaktivität, keine Sprachbeherrschung.",
    daily: "Tägliches Antwortziel",
    responses: "Antworten gespeichert",
    due: "Fällige Wiederholungen",
    dueNote: "Gelerntes wieder abrufen",
    repairs: "Antworten zur Korrektur",
    repairsNote: "Verbessern und selbstständig üben",
    unavailable: "Nicht verfügbar",
    unavailableNote:
      "Ein Teil der gespeicherten Daten konnte nicht gelesen werden. Prüfe deinen Lernplan.",
    loading: "Gespeicherte Übungen werden geladen…",
    method: "So entwickelt sich dein Lernen",
    steps: [
      "Bekanntes abrufen",
      "Abwechslungsreich üben",
      "Ohne Hilfe antworten",
      "In neuen Situationen anwenden",
    ],
    methodNote: "Die nächste Übung richtet sich nach deinem bisherigen Lernen.",
    week: "Deine letzten 7 Tage",
    weekNote: "Übungsantworten und ausgewertete Gespräche pro Tag",
    empty: "In diesen sieben Tagen gibt es noch keine gespeicherte Antwort.",
    emptyNote:
      "Beantworte eine Übung oder werte ein Gespräch aus, damit hier Aktivität erscheint.",
    days: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
    explore: "Weitere Übungen",
    exploreNote: "Wähle einen Bereich, wenn du zusätzlich üben möchtest.",
    grammar: "Grammatiklabor",
    grammarNote: "Muster entdecken und direkt anwenden.",
    speaking: "Gesprächsstudio",
    speakingNote: "Sprechen in Alltagssituationen üben.",
    vocabulary: "Wörter & Lesen",
    vocabularyNote: "Wortschatz für deinen Alltag aufbauen.",
    evidence: "Gespeicherte Antworten & Lernnachweise",
    evidenceNote:
      "Arbeit ansehen, Grenzen der Bewertung prüfen oder Fortschritt übertragen.",
  },
} as const;

const guidance = {
  fa: {
    start: "شروع اولین تمرین",
    continue: "ادامهٔ تمرین",
    draft: "ادامهٔ تمرین نیمه‌کاره",
    resumeNote: "تمرین قبلی‌ات اینجاست. اول صورت سؤال را دوباره بخوان.",
    links: "برای بعد",
    repair: "بازبینی پاسخ",
    review: "شروع مرور",
    paused: "دیدن برنامهٔ متوقف‌شده",
    intro: "امروز یک جمله هم کافی است. اگر مطمئن نیستی، اول مثال را ببین.",
    again: "یک جمله از حافظه بنویس. بعد از بررسی، هر وقت خواستی استراحت کن.",
    repairNote:
      "پاسخت را دوباره بخوان. یک بخش را اصلاح کن و بعد بدون کمک امتحان کن.",
    recall: "اول از حافظه امتحان کن. اگر لازم بود از راهنما کمک بگیر.",
    pause: "هر وقت آماده بودی، می‌توانی برنامه را دوباره فعال کنی.",
    how: "چطور تمرین کنم؟",
    steps: [
      "یک مثال بخوان.",
      "خودت یک جمله بساز.",
      "پاسخت را بررسی کن و دوباره از حافظه بگو.",
    ],
  },
  en: {
    start: "Start one exercise",
    continue: "Continue my plan",
    draft: "Resume this exercise",
    resumeNote:
      "Your exercise is here. Read the question again and pick up where you left off.",
    links: "For later",
    repair: "Review my answer",
    review: "Start a review",
    paused: "Open paused plan",
    intro:
      "One sentence is enough today. If you feel unsure, look at an example first.",
    again:
      "Try one sentence from memory. Check it, then take a break whenever you want.",
    repairNote: copy.en.repairDescription,
    recall: copy.en.reviewDescription,
    pause: copy.en.pausedDescription,
    how: "How do I practise?",
    steps: [
      "Read one example.",
      "Make your own sentence.",
      "Check it, then say it again from memory.",
    ],
  },
  de: {
    start: "Eine Übung starten",
    continue: "Plan fortsetzen",
    draft: "Übung fortsetzen",
    resumeNote:
      "Deine Übung ist noch da. Lies die Aufgabe noch einmal und mach in Ruhe weiter.",
    links: "Für später",
    repair: "Antwort überarbeiten",
    review: "Wiederholung starten",
    paused: "Plan öffnen",
    intro:
      "Ein Satz reicht für heute. Wenn du unsicher bist, schau dir zuerst ein Beispiel an.",
    again:
      "Versuche einen Satz aus dem Gedächtnis. Prüfe ihn und mach Pause, wann du möchtest.",
    repairNote: copy.de.repairDescription,
    recall: copy.de.reviewDescription,
    pause: copy.de.pausedDescription,
    how: "Wie übe ich?",
    steps: [
      "Lies ein Beispiel.",
      "Bilde selbst einen Satz.",
      "Prüfe ihn und sag ihn noch einmal aus dem Gedächtnis.",
    ],
  },
} as const;

type Recommendation = {
  level: string;
  unit: { title: string };
  href: string;
  optionalDraftHref?: string;
  source?: string;
};

export function LearningHome({
  language,
  name,
  level,
  daily,
  ready,
  learningPath,
  nextStep = learningPath,
  children,
}: {
  language: "en" | "de";
  name: string;
  level: string;
  daily: DailyDashboard | null;
  ready: boolean;
  nextStep?: Recommendation | null;
  learningPath?: Recommendation | null;
  children: ReactNode;
}) {
  const t = copy[language];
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

  // A configured coach is today's default only when no paused exercise, draft or due repair takes precedence.
  const [coach, setCoach] = useState<"start" | "resume" | null>(null);
  useEffect(() => {
    function refresh() {
      try {
        const profile = loadCoach(localStorage, language);
        const day = practiceDay(new Date().toISOString());
        if (
          !profile ||
          profile.started > day ||
          coachDay(profile, day).complete
        ) {
          setCoach(null);
          return;
        }
        const ongoing =
          profile.days[day] ||
          profile.training?.attempts.some((a) => a.day === day) ||
          profile.personal?.cycles[day] ||
          coachDraftSlot(localStorage, profile, day).draft?.text;
        setCoach(ongoing ? "resume" : "start");
      } catch {
        // Leave the normal practice route usable when the coach cannot be read.
        setCoach(null);
      }
    }
    refresh();
    const events = [
      "pageshow",
      "focus",
      "storage",
      "automaticity:progress-restored",
    ];
    events.forEach((name) => window.addEventListener(name, refresh));
    return () =>
      events.forEach((name) => window.removeEventListener(name, refresh));
  }, [language]);
  const guide = guidance[support];
  const direction = support === "fa" ? "rtl" : "ltr";
  const usable = daily !== null && daily.percentage !== null;
  // مرور موعدرسیده به صف همان نسخه می‌رود؛ انتخاب گرامر در پیوند مستقل محفوظ است.
  const receptive =
    usable && !daily.paused && daily.repairs === 0 ? daily.receptiveNext : null;
  const practiceHref =
    language === "en" ? (nextStep?.href ?? "/practice") : "/practice";
  const mainHref = receptive?.href ?? nextStep?.href ?? "/practice";
  // A learner with no saved practice has nothing to come "back" to; a wrong
  // "Welcome back" on the first visit reads as a bug, so greet them plainly.
  const firstVisit =
    usable &&
    daily.responses === 0 &&
    daily.dueReviews === 0 &&
    daily.repairs === 0 &&
    daily.streak === 0 &&
    daily.week.every((day) => day.count === 0);
  const displayName = name.trim();
  // Avoid flashing a returning-learner greeting before local history is available.
  const welcome = !ready || firstVisit ? t.welcomeNew : t.welcome;
  const priority = daily?.paused
    ? "paused"
    : usable && daily.repairs > 0
      ? "repair"
      : usable && (daily.dueReviews > 0 || receptive)
        ? "review"
        : "start";
  const resuming = priority === "start" && nextStep?.source === "draft";
  const starting = firstVisit && priority === "start" && !resuming;
  const toCoach =
    (coach === "start" || coach === "resume") &&
    priority === "start" &&
    !resuming &&
    !nextStep?.optionalDraftHref;
  const coachTitle = language === "en" ? "Daily coach" : "Tagescoach";
  const coachAction =
    support === "fa"
      ? coach === "resume"
        ? "ادامهٔ تمرین امروز"
        : "شروع تمرین امروز"
      : support === "de"
        ? coach === "resume"
          ? "Heute weiterüben"
          : "Heute starten"
        : coach === "resume"
          ? "Resume today’s session"
          : "Start today’s session";
  const reason = {
    paused: guide.pause,
    repair: guide.repairNote,
    review: guide.recall,
    start: resuming ? guide.resumeNote : starting ? guide.intro : guide.again,
  }[priority];
  const action =
    !ready && !resuming && priority === "start"
      ? support === "fa"
        ? "باز کردن تمرین"
        : support === "de"
          ? "Übung öffnen"
          : "Open practice"
      : resuming
        ? guide.draft
        : priority === "start"
          ? starting
            ? guide.start
            : guide.continue
          : guide[priority];
  const maximum = Math.max(
    1,
    ...((usable && daily?.week.map((day) => day.count)) || []),
  );
  const courses = [
    {
      title: t.grammar,
      description: t.grammarNote,
      href: language === "en" ? "/grammar" : "/grammatik",
      icon: BookOpen,
    },
    {
      title: t.speaking,
      description: t.speakingNote,
      href: "/studio",
      icon: Headphones,
    },
    {
      title: t.vocabulary,
      description: t.vocabularyNote,
      href: language === "en" ? "/flashcards" : "/ressourcen",
      icon: RotateCcw,
    },
  ];
  return (
    <div
      className="learning-home"
      data-first-visit={firstVisit ? "true" : undefined}
      lang={language}
      dir="ltr"
    >
      <header className="lh-heading">
        <div>
          <p className="lh-eyebrow">
            {/* Keep the course identity visible when space is shared with Install. */}
            <span>
              {t.language}
              <span className="lh-heading-subtitle"> · {t.eyebrow}</span>
            </span>
          </p>
          <h1>
            {displayName && displayName !== t.fallback ? (
              <>
                {welcome} <bdi>{displayName}</bdi>
              </>
            ) : (
              welcome.replace(/,$/, "!")
            )}
          </h1>
        </div>
        {/* Treat installation as an optional utility, separate from starting a lesson. */}
        <div className="lh-device-actions">
          <InstallShortcut support={support} />
          <a
            className="lh-settings"
            href="/practice?options=1#practice-options"
          >
            <Settings2 aria-hidden="true" />
            <span>
              {t.level} <strong>{nextStep?.level ?? level}</strong>
            </span>
            <span className="lh-sr-only">
              {" "}
              · {language === "en" ? "Change your level" : "Niveau ändern"}
            </span>
          </a>
        </div>
      </header>

      <section className="lh-hero" aria-labelledby="lh-next-title">
        <div className="lh-city" aria-hidden="true" />
        <div className="lh-hero-copy">
          <p className="lh-eyebrow">
            <BookOpen aria-hidden="true" />
            {t.next}
          </p>
          <h2 id="lh-next-title">
            {toCoach ? (
              coachTitle
            ) : priority === "start" && nextStep ? (
              <span data-learning-path-focus>{nextStep.unit.title}</span>
            ) : (
              t[priority]
            )}
          </h2>
          {priority !== "start" && (receptive || nextStep) ? (
            <p data-learning-path-focus>
              <strong>{receptive?.title ?? nextStep?.unit.title}</strong>
            </p>
          ) : null}
          <p className="lh-description" lang={support} dir={direction}>
            {toCoach
              ? support === "fa"
                ? "برنامهٔ امروز با تنظیمات خودت آماده است."
                : support === "de"
                  ? "Dein persönlicher Tagesplan ist bereit."
                  : "Your plan for today is ready."
              : reason}
          </p>
          {/* Keep the alternative reachable as a text link, without a second full-width task. */}
          <div className="lh-actions">
            <a
              className="lh-primary"
              data-learning-path-primary
              data-resume-coach={toCoach ? coach : undefined}
              href={toCoach ? "/coach" : mainHref}
              lang={support}
              dir={direction}
            >
              {toCoach ? coachAction : action}
              <ArrowRight aria-hidden="true" />
            </a>
            <a
              className="lh-coach-link"
              href={toCoach ? mainHref : "/coach"}
              lang={support}
              dir={direction}
            >
              {toCoach ? (
                <BookOpen aria-hidden="true" />
              ) : (
                <CalendarDays aria-hidden="true" />
              )}
              <span>
                {toCoach
                  ? support === "fa"
                    ? "تمرین جداگانه"
                    : support === "de"
                      ? "Einzelübung"
                      : "Single exercise"
                  : support === "fa"
                    ? "مربی روزانه · ۴۵ یا ۱۰ دقیقه"
                    : support === "de"
                      ? "Tagescoach · 45 oder 10 Min."
                      : "Daily coach · 45 or 10 min"}
              </span>
            </a>
          </div>
          {nextStep?.optionalDraftHref ? (
            <p lang={support} dir={direction}>
              <a
                data-optional-draft
                href={nextStep.optionalDraftHref}
                className="inline-block py-3 font-semibold underline"
              >
                {support === "fa"
                  ? "ادامهٔ تمرین آزاد نیمه‌کاره"
                  : support === "de"
                    ? "Freie Übung fortsetzen"
                    : "Resume my free practice"}
              </a>
            </p>
          ) : null}
          {receptive && nextStep ? (
            <p>
              <a href={nextStep.href}>
                {language === "en"
                  ? "Continue my selected grammar practice"
                  : "Gewählte Grammatikübung fortsetzen"}
              </a>
            </p>
          ) : null}
        </div>
      </section>

      {/* A conflict or interrupted sync must remain visible even below a long lesson. */}
      <a
        className="lh-sync-attention"
        href="#progress-sync"
        lang={support}
        dir={direction}
        onClick={() => {
          // Selecting the same fragment twice does not trigger a hashchange event.
          const panel = document.querySelector<HTMLDetailsElement>(
            "#progress-sync details",
          );
          if (panel) {
            panel.open = true;
            panel
              .querySelector<HTMLElement>("summary")
              ?.focus({ preventScroll: true });
          }
        }}
      >
        {support === "fa"
          ? "بررسی وضعیت همگام‌سازی"
          : support === "de"
            ? "Abgleich prüfen"
            : "Check sync status"}
      </a>
      <QuickPlacement language={language} />
      {starting ? (
        <details className="lh-first-steps" lang={support} dir={direction}>
          <summary>{guide.how}</summary>
          <ol>
            {guide.steps.map((step, i) => (
              <li key={step}>
                <span aria-hidden="true">
                  {support === "fa" ? "۱۲۳"[i] : i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      <section className="lh-today" aria-labelledby="lh-today-title">
        <div className="lh-section-heading">
          {firstVisit ? (
            <h2 id="lh-today-title" lang={support} dir={direction}>
              {guide.links}
            </h2>
          ) : (
            <>
              <h2 id="lh-today-title">{t.today}</h2>
              <p id="lh-activity-note">{t.activityNote}</p>
            </>
          )}
        </div>
        {!usable ? (
          <p className="lh-data-notice" role="status">
            {ready ? t.unavailableNote : t.loading}
          </p>
        ) : null}
        <div
          className="lh-metrics"
          aria-describedby={firstVisit ? undefined : "lh-activity-note"}
        >
          <a className="lh-metric lh-goal" href={practiceHref}>
            <span className="lh-metric-label">
              <span className="lh-goal-icon" aria-hidden="true" />
              {firstVisit ? t.eyebrow : t.daily}
            </span>
            <strong>
              {usable ? (
                <>
                  {daily.responses}
                  <span> / {daily.goal}</span>
                </>
              ) : (
                "—"
              )}
            </strong>
            <span className="lh-metric-description">
              {usable ? t.responses : ready ? t.unavailable : t.loading}
            </span>
            {usable ? (
              <progress
                aria-label={t.daily}
                value={Math.min(daily.responses, daily.goal)}
                max={daily.goal}
              />
            ) : null}
          </a>
          <a
            className="lh-metric"
            href={
              daily?.receptiveNext?.href ??
              (daily?.dueReviews
                ? (nextStep?.href ?? "/practice")
                : language === "en"
                  ? "/practice?review=1"
                  : "/wiederholungen")
            }
          >
            <span className="lh-metric-label">
              <CalendarDays aria-hidden="true" />
              {firstVisit ? t.backup : t.due}
            </span>
            <strong>{usable ? daily.dueReviews : "—"}</strong>
            <span className="lh-metric-description">
              {daily?.dueReviews
                ? t.dueNote
                : language === "en"
                  ? "Review saved answers"
                  : "Wiederholungsplan öffnen"}
              <ChevronRight aria-hidden="true" />
            </span>
          </a>
          <a
            className="lh-metric"
            href={
              daily?.repairs
                ? practiceHref
                : language === "en"
                  ? "/errors"
                  : "/fehler"
            }
          >
            <span className="lh-metric-label">
              <Wrench aria-hidden="true" />
              {firstVisit
                ? language === "en"
                  ? "Error workshop"
                  : "Fehlerwerkstatt"
                : t.repairs}
            </span>
            <strong>{usable ? daily.repairs : "—"}</strong>
            <span className="lh-metric-description">
              {daily?.repairs
                ? t.repairsNote
                : language === "en"
                  ? "Open the error workshop"
                  : "Fehlerwerkstatt öffnen"}
              <ChevronRight aria-hidden="true" />
            </span>
          </a>
        </div>
      </section>

      {/* Group setup after the learning actions. Existing deep links and short routes stay visible. */}
      <section
        data-home-tools=""
        className="lh-tools"
        aria-labelledby="lh-tools-heading"
      >
        <h2 id="lh-tools-heading" lang={support} dir={direction}>
          {support === "fa"
            ? "دستگاه‌ها و تنظیمات تمرین"
            : support === "de"
              ? "Geräte und Lernhilfen"
              : "Devices and learning tools"}
        </h2>
        <ProgressSync language={language} support={support} />
        {/* A Safari visit to #install must resume the same lesson or coach as Home. */}
        <DeviceGuide
          language={language}
          support={support}
          surface="home"
          browserHref={toCoach ? "/coach" : mainHref}
        />
        <LearningSupport language={language} />
      </section>
      <div className="lh-bottom-grid">
        <section className="lh-week" aria-labelledby="lh-week-title">
          <details key={firstVisit ? "empty" : "history"} open={!firstVisit}>
            <summary>
              <h2 id="lh-week-title">{t.week}</h2>
            </summary>
            <p className="lh-week-caption">{t.weekNote}</p>
            {firstVisit ? (
              <p className="lh-week-caption">{t.activityNote}</p>
            ) : null}
            {usable ? (
              <>
                <ol className="lh-days">
                  {daily.week.map((day) => (
                    <li key={day.date}>
                      <span className="lh-day-count">{day.count}</span>
                      <span className="lh-bar" aria-hidden="true">
                        <span
                          style={{ height: `${(day.count / maximum) * 100}%` }}
                        />
                      </span>
                      <time dateTime={day.date}>
                        <span>{t.days[day.weekday]}</span>
                        <span className="lh-date">
                          {day.date.slice(8)}.{day.date.slice(5, 7)}
                        </span>
                      </time>
                    </li>
                  ))}
                </ol>
                {daily.week.every((day) => day.count === 0) ? (
                  <p className="lh-week-empty-note">
                    {t.empty} {t.emptyNote}
                  </p>
                ) : null}
              </>
            ) : (
              <div className="lh-empty">
                <CalendarDays aria-hidden="true" />
                <strong>{ready ? t.unavailable : t.loading}</strong>
                <p>{ready ? t.unavailableNote : t.local}</p>
              </div>
            )}
          </details>
        </section>
        <section className="lh-explore" aria-labelledby="lh-explore-title">
          {/* Keep optional routes one tap away without competing with the main action. */}
          <details className="lh-more">
            <summary id="lh-explore-title">{t.explore}</summary>
            <p>{t.exploreNote}</p>
            <div className="lh-course-list">
              {courses.map(({ title, description, href, icon: Icon }) => (
                <a key={title} href={href}>
                  <span className="lh-course-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <span>{description}</span>
                  </span>
                  <ArrowRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </details>
        </section>
      </div>

      <details className="lh-method">
        <summary>
          {t.method}
          <ChevronRight aria-hidden="true" />
        </summary>
        <ol>
          {t.steps.map((step, index) => (
            <li key={step}>
              <span aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p>{t.methodNote}</p>
        {firstVisit ? <p>{t.levelSetup}</p> : null}
      </details>

      <details className="lh-evidence">
        <summary>
          <span>
            <strong>{t.evidence}</strong>
            <span>{t.evidenceNote}</span>
          </span>
          <ChevronRight aria-hidden="true" />
        </summary>
        <div>{children}</div>
      </details>
      <footer className="lh-footer">
        <p className="lh-local">
          <Check aria-hidden="true" />
          {t.local}
        </p>
        <a href="/practice?review=1">
          {t.backup}
          <ArrowRight aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
