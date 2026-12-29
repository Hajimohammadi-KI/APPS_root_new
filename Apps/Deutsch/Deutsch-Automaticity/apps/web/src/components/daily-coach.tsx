"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Check,
  ChevronDown,
  Settings2,
} from "lucide-react";
import {
  createCoach,
  initialPlacement,
  personalPreference,
  loadCoach,
  saveCoach,
  coachDay,
  guidedSession,
  canChooseCoachDay,
  setCoachStep,
  practiceDay,
  watchDailyDashboard,
  watchLearningPath,
  weeklyTarget,
  type CoachState,
  type CoachPreferences,
  type DailyDashboard,
  type LearningPathSelection,
  type Language,
} from "@automaticity/learning-core/automaticity";
import { activityInfo, coachText, planName } from "./coach-copy";
import { SentencePractice } from "./sentence-practice";
import {
  CoachCards,
  CoachSnapshots,
  CoachWriting,
  CoachForm,
  displayDay,
} from "./coach-sections";
import { AdaptiveCoach } from "./adaptive-coach";
import { QuickPlacement } from "./placement";
import { OralGrammar } from "./oral-grammar";
import "./daily-coach.css";

const today = () => practiceDay(new Date().toISOString());
function jumpTo(id: string) {
  const target = document.getElementById(id);
  if (target instanceof HTMLDetailsElement) target.open = true;
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
}

export function DailyCoach({ language }: { language: Language }) {
  const t = coachText[language];
  const [day, setDay] = useState("");
  const [state, setState] = useState<CoachState | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [daily, setDaily] = useState<DailyDashboard | null>(null);
  const [path, setPath] = useState<LearningPathSelection | null>(null);
  const settings = useRef<HTMLDetailsElement>(null);
  const warning = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const refresh = () => {
      try {
        const current = loadCoach(localStorage, language);
        const date = today();
        if (current && current.started > date) throw Error("Check device date");
        setState(current);
        setDay(date);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    refresh();
    let localDay = today();
    const tick = () => {
      if (localDay !== today()) {
        localDay = today();
        refresh();
      }
    };
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", tick);
    const id = window.setInterval(tick, 60000);
    return () => {
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", tick);
      clearInterval(id);
    };
  }, [language]);
  useEffect(() => {
    const stopPath = watchLearningPath(language, setPath, () => ({}));
    const stopActivity = watchDailyDashboard(language, setDaily);
    return () => {
      stopPath();
      stopActivity();
    };
  }, [language]);
  function save(change: () => CoachState) {
    try {
      if (day !== today()) throw Error("Day changed");
      const updated = change();
      saveCoach(localStorage, state, updated);
      setState(updated);
      setFailed(false);
      setNotice(t.updated);
      return true;
    } catch {
      setFailed(true);
      requestAnimationFrame(() => warning.current?.focus());
      return false;
    }
  }
  function configure(prefs: CoachPreferences, startChecks = false) {
    // Keep an existing learner's plan. Only a new plan inherits the completed check.
    const placement = state
      ? undefined
      : initialPlacement(localStorage, language);
    if (
      save(() =>
        state
          ? {
              ...state,
              prefs,
              days:
                !state.days[day] && !canChooseCoachDay(state, day)
                  ? {
                      ...state.days,
                      [day]: { plan: coachDay(state, day).plan, done: [] },
                    }
                  : state.days,
            }
          : startChecks
            ? personalPreference(
                createCoach(
                  language,
                  day,
                  prefs,
                  placement?.skill,
                  placement?.band,
                ),
                true,
              )
            : createCoach(
                language,
                day,
                prefs,
                placement?.skill,
                placement?.band,
              ),
      )
    ) {
      if (settings.current) settings.current.open = false;
      requestAnimationFrame(() => jumpTo("coach-focus"));
    }
  }
  const session = state && day ? coachDay(state, day) : null;
  const guided = state && day ? guidedSession(state, day).guided : false;
  const priority = daily?.paused
    ? t.paused
    : daily?.repairs
      ? t.repairLink
      : daily?.dueReviews
        ? t.reviewLink
        : null;
  const priorityHref = daily?.paused
    ? "/practice?options=1#practice-options"
    : daily?.repairs
      ? language === "de"
        ? "/fehler"
        : "/errors"
      : (daily?.receptiveNext?.href ?? path?.href ?? "/practice?review=1");
  const planHref = path?.href ?? "/practice";
  return (
    <div
      className="daily-coach"
      dir="ltr"
      lang={language}
      data-coach-ready={day ? true : undefined}
    >
      <div className="dc-top">
        <a href="/">
          <ArrowLeft aria-hidden="true" />
          {t.home}
        </a>
        <span>
          {language === "en" ? "English Automaticity" : "DeutschFlow"}
        </span>
      </div>
      <header className="dc-heading">
        <div>
          <h1>{t.title}</h1>
          {day ? (
            <p>
              <CalendarDays aria-hidden="true" />
              {displayDay(day, language)}
            </p>
          ) : null}
        </div>
        {state ? (
          <button type="button" onClick={() => jumpTo("coach-settings")}>
            <Settings2 aria-hidden="true" />
            {t.change}
          </button>
        ) : null}
      </header>
      <QuickPlacement language={language} />
      {day ? <OralGrammar language={language} day={day} /> : null}
      {failed ? (
        <div ref={warning} className="dc-alert" role="alert" tabIndex={-1}>
          {t.problem}{" "}
          <button type="button" onClick={() => location.reload()}>
            {t.reload}
          </button>
        </div>
      ) : null}
      <span className="dc-announce" role="status">
        {notice}
      </span>
      {!day ? null : state && session ? (
        <>
          <AdaptiveCoach key={day} state={state} day={day} save={save} />
          {guided ? (
            priority ? (
              <a className="dc-priority" href={priorityHref}>
                {priority}
              </a>
            ) : null
          ) : (
            <div className="dc-columns">
              <section
                id="coach-today"
                tabIndex={-1}
                data-coach-plan={session.plan}
                aria-labelledby="dc-plan"
                className="dc-card dc-today"
              >
                <div className="dc-date">
                  <span>
                    {t.today} · {state.prefs.time}
                  </span>
                  <span data-coach-total>
                    <Clock3 aria-hidden="true" />
                    {session.blocks
                      .map(([, minutes]) => Number(minutes))
                      .reduce((sum, n) => sum + n, 0)}{" "}
                    min
                  </span>
                </div>
                <h2 id="dc-plan">{planName(session.plan, language)}</h2>
                {session.reassess ? <p>{t.restart}</p> : null}
                {priority ? (
                  <a className="dc-priority" href={priorityHref}>
                    {priority}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                ) : null}
                <div className="dc-progress">
                  <progress
                    value={session.done.length}
                    max={session.blocks.length}
                    aria-label={t.progress}
                  />
                  <span>
                    {session.done.length}/{session.blocks.length} {t.done}
                  </span>
                </div>
                <ol className="dc-tasks">
                  {session.blocks.map(([activity, minutes], index) => {
                    const { text, href } = activityInfo(
                      activity,
                      language,
                      planHref,
                    );
                    const checked = session.done.includes(index);
                    return (
                      <li key={activity} data-coach-task data-done={checked}>
                        <label>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                              const value = event.currentTarget.checked;
                              save(() =>
                                setCoachStep(state, day, index, value),
                              );
                            }}
                          />
                          <span>
                            <strong>{minutes} min</strong>
                            {text}
                          </span>
                        </label>
                        {href ? (
                          <a
                            href={href}
                            aria-label={`${t.open} · ${text}`}
                            onClick={(e) => {
                              if (href.startsWith("#")) {
                                e.preventDefault();
                                jumpTo(href.slice(1));
                              }
                            }}
                          >
                            {t.open}
                            <ArrowUpRight aria-hidden="true" />
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
                {session.complete ? (
                  <p data-coach-complete role="status" className="dc-success">
                    <Check aria-hidden="true" />
                    {t.complete}
                  </p>
                ) : null}
              </section>
              <aside className="dc-card dc-aside">
                <h2>{t.plan}</h2>
                <strong dir="auto">{state.prefs.goal}</strong>
                <p>
                  {t.deadline} · {displayDay(state.prefs.deadline, language)}
                </p>
                {path ? (
                  <p>
                    {t.level} · {path.level}
                    <br />
                    <a href={planHref}>{path.unit.title}</a>
                  </p>
                ) : null}
                {state.prefs.starter ? (
                  <p>
                    {session.starterDays}/7 {t.completedDays}
                  </p>
                ) : null}
                <hr />
                <h3>{t.weekly}</h3>
                <div>
                  <strong className="dc-number">
                    {session.weekMinutes} /{" "}
                    {weeklyTarget(state.prefs.available)}
                  </strong>
                  <p>{t.logged}</p>
                </div>
                <p>
                  {session.weekDays} {t.days}
                </p>
                <a href="#coach-cards">
                  {t.review} ·{" "}
                  {state.cards.filter((c) => c.due && c.due <= day).length}{" "}
                  {t.due}
                </a>
                <a href="#coach-snapshot">{t.baseline}</a>
                <a href="#coach-sentences">
                  {language === "en"
                    ? "Sentence building and connectors"
                    : "Satzbau und Konnektoren"}
                </a>
              </aside>
            </div>
          )}
          <details
            className="dc-card"
            id="coach-settings"
            tabIndex={-1}
            ref={settings}
          >
            <summary>
              <span>{t.settings}</span>
              <ChevronDown aria-hidden="true" />
            </summary>
            <CoachForm
              language={language}
              day={day}
              prefs={state.prefs}
              onSave={configure}
            />
          </details>
          <details
            className="dc-card session-tools"
            open={guided ? undefined : true}
          >
            <summary>
              {language === "en"
                ? "Extra practice, flashcards and writing"
                : "Weitere Übungen, Karteikarten und Schreiben"}
              <ChevronDown aria-hidden="true" />
            </summary>
            <SentencePractice
              key={`sentences-${day}`}
              state={state}
              day={day}
              save={save}
            />
            <CoachCards key={day} state={state} day={day} save={save} />
            <CoachSnapshots state={state} day={day} save={save} />
            <CoachWriting state={state} day={day} save={save} />
          </details>
        </>
      ) : (
        // The personal-check link still requires explicit confirmation of a new daily plan.
        <section
          id="personal-check"
          className="dc-card dc-onboard"
          aria-labelledby="dc-new"
        >
          <h2 id="dc-new">{t.planFirst}</h2>
          <p>{t.intro}</p>
          <CoachForm language={language} day={day} onSave={configure} />
        </section>
      )}
      <p className="dc-info">{t.local}</p>
    </div>
  );
}
