"use client";
import {
  PracticeWeek,
  usePracticeLanguage,
  weekCopy,
} from "./practice-activity";
import { ProgressSync } from "./progress-sync";
// Home exposes the same guide as a shareable shortcut and a full device panel.
import { DeviceGuide, InstallShortcut } from "./device-guide";
import { QuickPlacement } from "./placement";
import { LearningSupport } from "./learning-support";
// The path uses the same home selection and local catalog in both courses.
import {
  LessonPath,
  readLessonPath,
  type LessonPathData,
  type Recommendation,
} from "./lesson-path";
import { useEffect, useState, type ReactNode } from "react";
import {
  loadCoach,
  coachDraftSlot,
  coachDay,
  practiceDay,
  writingPilotAvailable,
} from "@automaticity/learning-core/automaticity";
import type { DailyDashboard } from "@automaticity/learning-core/automaticity";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Headphones,
  PenLine,
  Layers,
  Route,
  FolderOpen,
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
    firstSentence: "One sentence to start",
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
    firstSentence: "Ein Satz zum Einstieg",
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
    // Keep the familiar Persian action in the route guide and on the path.
    pathContinue: "ادامهٔ تمرین",
    afterLesson: "آفرین! برای درس بعدی با یک جمله شروع کن.",
    continue: "ادامهٔ تمرین",
    draft: "ادامهٔ تمرین نیمه‌کاره",
    resumeNote: "تمرین قبلی‌ات اینجاست. اول صورت سؤال را دوباره بخوان.",
    links: "برای بعد",
    repair: "بازبینی پاسخ",
    review: "شروع مرور",
    paused: "دیدن برنامهٔ متوقف‌شده",
    intro: "یک جمله بنویس و پاسخت را بررسی کن. اگر خواستی، اول مثال را ببین.",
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
    start: "Try one sentence",
    // Name the destination when a specific lesson is shown.
    pathContinue: "Continue lesson",
    afterLesson: "Nice work! Start the next lesson with one sentence.",
    continue: "Continue my plan",
    draft: "Resume this exercise",
    resumeNote:
      "Your exercise is here. Read the question again and pick up where you left off.",
    links: "For later",
    repair: "Review my answer",
    review: "Start a review",
    paused: "Open paused plan",
    intro: "Write a sentence and check it. You can look at an example first.",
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
    start: "Einen Satz üben",
    // Use the same lesson wording as the German recap.
    pathContinue: "Lektion fortsetzen",
    afterLesson: "Gut gemacht! Starte die nächste Lektion mit einem Satz.",
    continue: "Plan fortsetzen",
    draft: "Übung fortsetzen",
    resumeNote:
      "Deine Übung ist noch da. Lies die Aufgabe noch einmal und mach in Ruhe weiter.",
    links: "Für später",
    repair: "Antwort überarbeiten",
    review: "Wiederholung starten",
    paused: "Plan öffnen",
    intro:
      "Schreib einen Satz und prüfe ihn. Du kannst dir vorher ein Beispiel ansehen.",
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

export function LearningHome({
  language,
  name,
  level,
  daily,
  ready,
  learningPath,
  // Both entry points provide the recommendation from watchLearningPath.
  nextStep: selection = learningPath,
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
  const support = usePracticeLanguage(language);
  // Only a preview with the supervised worker gets the extra writing link.
  // Discovering the tool never changes the learner's current lesson or level.
  const [pilot, setPilot] = useState(false);
  useEffect(() => {
    let active = true;
    void writingPilotAvailable(language).then((enabled) => {
      if (active) setPilot(enabled);
    });
    return () => {
      active = false;
    };
  }, [language]);
  // A configured coach is today's default only when no paused exercise, draft or due repair takes precedence.
  const [coach, setCoach] = useState<"start" | "resume" | null>(null);
  useEffect(() => {
    let observedDay: string | null = null;
    function refresh() {
      try {
        const day = practiceDay(new Date().toISOString());
        observedDay = day;
        const profile = loadCoach(localStorage, language);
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
    // The dashboard refreshes its calendar every minute. Keep the primary
    // coach action on that same local day even in a tab left open overnight.
    const tick = () => {
      if (practiceDay(new Date().toISOString()) !== observedDay) refresh();
    };
    const timer = window.setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      events.forEach((name) => window.removeEventListener(name, refresh));
      document.removeEventListener("visibilitychange", tick);
      window.clearInterval(timer);
    };
  }, [language]);
  const guide = guidance[support];
  const direction = support === "fa" ? "rtl" : "ltr";
  // The calendar counts practice. Its explanation follows the chosen
  // guidance language even when the exercise is in a different language.
  const activityNote =
    support === "fa"
      ? "این عددها فقط میزان تمرین را نشان می‌دهند."
      : copy[support].activityNote;
  const usable = daily !== null && daily.percentage !== null;
  // The existing watcher refreshes the selection on history, focus and choice
  // changes. Ignore a late catalog read after switching level or leaving Home.
  const [snapshot, setSnapshot] = useState<LessonPathData | null>(null);
  const allowAdvance =
    usable && !daily.paused && !daily.repairs && !daily.dueReviews && !coach;
  useEffect(() => {
    if (!selection || !usable) return;
    let active = true;
    void readLessonPath(language, selection, allowAdvance).then(
      (data) => {
        if (active) setSnapshot(data);
      },
      // The original recommendation remains usable when history is unavailable.
      () => {
        if (active) setSnapshot(null);
      },
    );
    return () => {
      active = false;
    };
  }, [selection, language, usable, allowAdvance]);
  // Loading the lesson map moves the links below it. Keep the same
  // recommendation under a pressed pointer until the click has finished.
  const [press, setPress] = useState<{
    id: number;
    step: typeof selection;
  } | null>(null);
  useEffect(() => {
    if (!press) return;
    let frame = 0;
    const clear = () => setPress(null);
    const release = (event: PointerEvent) => {
      if (event.pointerId === press.id) frame = requestAnimationFrame(clear);
    };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    window.addEventListener("blur", clear);
    window.addEventListener("pagehide", clear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      window.removeEventListener("blur", clear);
      window.removeEventListener("pagehide", clear);
    };
  }, [press]);
  // Avoid relabeling another selection or resetting a keyboard user's expanded
  // list when a focus event refreshes the same recommendation.
  const path =
    !press &&
    usable &&
    snapshot &&
    snapshot.selection.href === selection?.href &&
    snapshot.selection.source === selection.source &&
    snapshot.selection.optionalDraftHref === selection.optionalDraftHref &&
    snapshot.allowAdvance === allowAdvance
      ? snapshot
      : null;
  const nextStep = press ? press.step : (path?.current ?? selection);
  // مرور موعدرسیده به صف همان نسخه می‌رود؛ انتخاب گرامر در پیوند مستقل محفوظ است.
  const receptive =
    usable && !daily.paused && daily.repairs === 0 ? daily.receptiveNext : null;
  const practiceHref =
    language === "en" ? (nextStep?.href ?? "/practice") : "/practice";
  const mainHref = receptive?.href ?? nextStep?.href ?? "/practice";
  const hasActivity =
    usable && (daily.hasHistory || daily.week.some((day) => day.count > 0));
  // A learner with no saved practice has nothing to come "back" to; a wrong
  // "Welcome back" on the first visit reads as a bug, so greet them plainly.
  const firstVisit =
    usable &&
    !hasActivity &&
    nextStep?.source !== "draft" &&
    !nextStep?.optionalDraftHref &&
    daily.responses === 0 &&
    daily.dueReviews === 0 &&
    daily.repairs === 0 &&
    daily.streak === 0;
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
    // Celebrate the transition only after a real finish, never just a visit.
    start: resuming
      ? guide.resumeNote
      : starting
        ? guide.intro
        : path && path.current !== path.selection
          ? guide.afterLesson
          : guide.again,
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
            : path
              ? guide.pathContinue
              : guide.continue
          : guide[priority];
  // Show the actual curriculum position beside the lesson title. Keep all
  // first-time prompts, urgent reviews and coach headings in their own context.
  const heading =
    starting && !toCoach
      ? t.firstSentence
      : path && priority === "start" && !toCoach
        ? language === "en"
          ? `Lesson ${path.position} of ${path.lessons.length}`
          : `Lektion ${path.position} von ${path.lessons.length}`
        : t.next;
  const courses = [
    // Keep the pilot inside optional practice, away from the daily goal button.
    ...(pilot
      ? [
          {
            title:
              language === "en"
                ? "Writing with a teacher"
                : "Schreiben mit Feedback",
            description:
              language === "en"
                ? "B2–C2 · Local review, no grade"
                : "B2–C2 · Lokal und ohne Note",
            href: ["B2", "C1", "C2"].includes(level)
              ? "/writing?level=" + level
              : "/writing",
            icon: PenLine,
          },
        ]
      : []),
    {
      title: t.grammar,
      description: t.grammarNote,
      href: language === "en" ? "/grammar" : "/grammatik",
      icon: BookOpen,
    },
    {
      title:
        support === "fa"
          ? "خودکارسازی گرامر در گفتار"
          : support === "de"
            ? "Grammatik frei sprechen"
            : "Speak grammar from memory",
      description:
        support === "fa"
          ? "تمرین آزمایشی · پاسخ مستقل و مرور"
          : support === "de"
            ? "Pilot · Abruf und Transfer"
            : "Pilot · recall and transfer",
      href: "/coach#oral-grammar",
      icon: RotateCcw,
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
      onPointerDownCapture={(event) => {
        if (
          !path &&
          event.isPrimary &&
          event.button === 0 &&
          event.target instanceof Element &&
          event.target.closest("a, button, summary, select, input")
        )
          setPress({ id: event.pointerId, step: nextStep });
      }}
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
            {heading}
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
          <div className="lh-actions" dir={direction}>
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

      <p className="mb-2 mt-1" lang={support} dir={direction}>
        <a
          data-user-guide-link
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
          href={
            "/support?lang=" +
            (support === "fa" ? "fa" : language) +
            "#user-guide"
          }
        >
          {support === "fa"
            ? "راهنمای کامل برنامه (فارسی و زبان اصلی)"
            : language === "en"
              ? "Help (English · فارسی)"
              : "Hilfe (Deutsch · فارسی)"}
        </a>
      </p>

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
      {/* Keep the current lesson and the level map together, ahead of the
          activity calendar. Changing levels closes the previous list. */}
      {path ? (
        <LessonPath
          key={path.current.level}
          path={path}
          language={language}
          support={support}
          primaryHref={toCoach ? "/coach" : mainHref}
        />
      ) : null}
      {ready && usable && hasActivity ? (
        <PracticeWeek daily={daily} support={support} preview={false} />
      ) : null}
      {/* Returning learners see their actual activity before the optional placement check. */}
      {firstVisit ? <QuickPlacement language={language} /> : null}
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
              <p id="lh-activity-note" lang={support} dir={direction}>
                {activityNote}
              </p>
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
          {!starting || practiceHref !== mainHref ? (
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
          ) : null}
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

      {!firstVisit ? <QuickPlacement language={language} /> : null}
      {/* Group setup after the learning actions. Existing deep links and short routes stay visible. */}
      <div className="lh-extras">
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
          <ProgressSync
            language={language}
            support={support}
            layoutReady={ready}
          />
          {/* A Safari visit to #install must resume the same lesson or coach as Home. */}
          <DeviceGuide
            language={language}
            support={support}
            surface="home"
            browserHref={toCoach ? "/coach" : mainHref}
          />
          <LearningSupport language={language} />
        </section>
        <section className="lh-library" aria-labelledby="lh-library-heading">
          <h2 id="lh-library-heading" lang={support} dir={direction}>
            {support === "fa"
              ? "تمرین و پیشرفت"
              : support === "de"
                ? "Üben und Fortschritt"
                : "Practice and progress"}
          </h2>
          <section className="lh-explore" aria-labelledby="lh-explore-title">
            {/* Keep optional routes one tap away without competing with the main action. */}
            <details className="lh-more">
              <summary id="lh-explore-title">
                <Layers aria-hidden="true" />
                <span>{t.explore}</span>
                <ChevronRight aria-hidden="true" />
              </summary>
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
          {ready && usable && !hasActivity ? (
            <details className="lh-week-preview" lang={support} dir={direction}>
              <summary>{weekCopy[support].period}</summary>
              <PracticeWeek daily={daily} support={support} preview />
              {/* Only first visits lack the activity note by Today's metrics. */}
              {firstVisit ? <p id="lh-activity-note">{activityNote}</p> : null}
            </details>
          ) : null}
          <details className="lh-method">
            <summary>
              <Route aria-hidden="true" />
              <span>{t.method}</span>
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
              <FolderOpen aria-hidden="true" />
              <span>
                <strong>{t.evidence}</strong>
                <span>{t.evidenceNote}</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </summary>
            <div>{children}</div>
          </details>
        </section>
      </div>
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
