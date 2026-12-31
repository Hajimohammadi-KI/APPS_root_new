import { useEffect, useRef, useState } from "react";
import {
  coachBank,
  coachSentence,
  completedFollowUp,
  personalPrompt,
  reviewedExample,
  coachDay,
  coachDraftSlot,
  canChooseCoachDay,
  guidedSession,
  useGuidedDay as chooseGuidedDay,
  chooseCoachDay,
  currentQuestion,
  hint,
  timed,
  train,
  priorityEvidence,
  coachMemory,
  type CoachState,
  type CoachResponse,
  type CoachDecision,
} from "@automaticity/learning-core/automaticity";
import { CoachSession } from "./coach-session";
import { CoachTransfer, TransferTrend } from "./coach-transfer";
import {
  AnswerErrorContext,
  CoachVoice,
  useAnswerError,
  type AnswerError,
} from "./coach-voice";
import { CoachProgress } from "./coach-progress";
import { CoachAnalysis, type Feedback } from "./coach-analysis";
import { PersonalCheck } from "./personal-check";
import "./adaptive-coach.css";

interface Props {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
}
function revealQuestion(target: HTMLElement) {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start", behavior: "instant" });
  // Late layout and browser scroll anchoring can move an announced
  // question offscreen. Stop as soon as the learner takes control.
  if (typeof ResizeObserver === "undefined") return;
  const inputs = ["pointerdown", "wheel", "touchstart", "keydown"];
  let frame = 0;
  const layout = new ResizeObserver(() => {
    // Measure after the browser has applied its own scroll adjustment.
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!target.isConnected || document.activeElement !== target)
        return stop();
      const { top, bottom } = target.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight)
        target.scrollIntoView({ block: "start", behavior: "instant" });
    });
  });
  const timer = window.setTimeout(stop, 2000);
  function stop() {
    cancelAnimationFrame(frame);
    layout.disconnect();
    window.clearTimeout(timer);
    for (const event of inputs) window.removeEventListener(event, stop, true);
    target.removeEventListener("blur", stop);
  }
  for (const event of inputs)
    window.addEventListener(event, stop, { capture: true, passive: true });
  target.addEventListener("blur", stop);
  layout.observe(target.closest(".daily-coach") ?? target);
}
function focusExercise() {
  const previous = document.activeElement;
  requestAnimationFrame(() => {
    // A fast tap or keyboard navigation can reach the new answer before this frame.
    // Keep that choice and the first keystroke instead of moving focus back to the panel.
    const active = document.activeElement;
    if (active && active !== document.body && active !== previous) return;
    const section = document.getElementById("coach-focus");
    // Announce the changed task or verdict instead of replaying the entire session panel.
    const target =
      section?.querySelector<HTMLElement>(
        '.ac-inputs textarea[aria-invalid="true"]',
      ) ??
      section?.querySelector<HTMLElement>("[data-coach-heading]") ??
      section;
    if (target) revealQuestion(target);
  });
}
const prompts = {
  baseline: "برای سنجش اولیه، بدون نگاه به جدول پاسخ بده.",
  repair: "یک بار دیگر از حافظه بگو. این تکرار برای تمرین است.",
  transfer: "همان ساختار را این بار در موقعیتی تازه به کار ببر.",
  slow: "این بار با خیال راحت همان ساختار را در موقعیتی دیگر امتحان کن.",
  due: "موعد مرور رسیده است. سعی کن بدون کمک پاسخ بدهی.",
  weakness:
    "این ساختار قبلاً دشوار بود. با یک کاربرد تازه دوباره آن را بررسی کنیم.",
  diagnostic: "برای بررسی بهتر، همان ساختار را با مثال دیگری امتحان کن.",
  next: "با یک جملهٔ کامل و بدون کمک پاسخ بده.",
};
function Exercise({
  state,
  day,
  save,
  decision,
  submit,
  onBusy,
  running,
  linkedPlan,
}: {
  decision: CoachDecision;
  onBusy: (value: boolean) => void;
  running: boolean;
  linkedPlan: boolean;
  submit: (value: CoachResponse) => boolean;
} & Props) {
  const { task, reason } = decision,
    en = state.language === "en";
  const session = coachDay(state, day);
  const short = session.plan === "regular10";
  const timer = state.training?.timer ?? false;
  const help = state.training?.help;
  const [slot] = useState(() => {
    try {
      return coachDraftSlot(localStorage, state, day);
    } catch {
      return null;
    }
  });
  const [problem, setProblem] = useState(!slot);
  const restored = slot?.draft;
  const assisted =
    (help?.day === day && help.taskId === task.id) || !!restored?.assisted;
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const pasted = useRef(restored?.pasted ?? false);
  const [text, setText] = useState(restored?.text ?? "");
  const error = useAnswerError("ac-question");
  function writeDraft(value: string, current = state, withHint = assisted) {
    if (!slot) return;
    try {
      slot.write(current, value, pasted.current, withHint);
      setProblem(false);
    } catch {
      setProblem(true);
    }
  }
  function confirm(response: CoachResponse) {
    if (!slot) return submit(response);
    try {
      return slot.confirm(() => submit(response));
    } catch {
      setProblem(true);
      return false;
    }
  }
  const [ready, setReady] = useState(!timer || assisted || !!restored);
  const [started, setStarted] = useState(timer && !!restored?.text);
  const entryLocked = linkedPlan && (started || assisted);
  useEffect(() => {
    // The link's plan button must respect the same first-key timer and draft locks as this editor.
    onBusy(busy || Boolean(text) || entryLocked);
    return () => onBusy(false);
  }, [busy, text, onBusy, entryLocked]);
  const start = useRef<number | null>(null);
  const latency = useRef<number | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const memory = coachMemory(
    coachBank.filter((t) => t.language === state.language),
    state.training?.attempts ?? [],
    day,
  );
  const due = memory.filter((m) => m.due && m.due <= day).length;
  useEffect(() => {
    function interrupt() {
      start.current = null;
      latency.current = null;
    }
    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", interrupt);
    return () => {
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", interrupt);
    };
  }, []);
  const domain = (
    en
      ? { study: "Studies", work: "Work", life: "Daily life", thesis: "Thesis" }
      : {
          study: "Studium",
          work: "Beruf",
          life: "Alltag",
          thesis: "Bachelorarbeit",
        }
  )[task.domain];
  const open = ready || !timer || assisted;
  // A transcript can be checked as text but must never increase the count of unaided written responses.
  const { written, errors, spoken, retest } = priorityEvidence(
    coachBank,
    state.training?.attempts ?? [],
    day,
    task.skill,
  );
  return (
    <>
      <div className="dc-row">
        <span className="ac-kicker">
          {domain} · {task.title}
        </span>
        <div className="ac-actions">
          <label>
            <input
              type="checkbox"
              data-timing=""
              checked={timer}
              disabled={busy || !!text || assisted}
              onChange={(event) => {
                const checked = event.currentTarget.checked;
                if (save(() => timed(state, checked))) {
                  setReady(open);
                  setStarted(false);
                  start.current = null;
                  latency.current = null;
                }
              }}
            />
            {en ? "Time first key" : "Zeit bis zur ersten Taste"}
          </label>
          {!linkedPlan &&
          canChooseCoachDay(state, day) &&
          session.plan !== "guided45" &&
          !short ? (
            <button
              type="button"
              data-full-day=""
              disabled={busy || !!text || started || assisted || running}
              onClick={() => save(() => chooseGuidedDay(state, day))}
            >
              {en ? "45 min today" : "Heute 45 Min."}
            </button>
          ) : null}
          {canChooseCoachDay(state, day) ? (
            <button
              type="button"
              data-short=""
              disabled={busy || !!text || started || assisted || running}
              onClick={() => save(() => chooseCoachDay(state, day, !short))}
            >
              {short
                ? en
                  ? "Full plan"
                  : "Zum Tagesplan"
                : en
                  ? "10 min today"
                  : "Heute 10 Min."}
            </button>
          ) : null}
        </div>
      </div>
      <div className="ac-intro">
        <span>
          {day} · {en ? "Due" : "Fällig"} {due}
        </span>
        <p dir="rtl" lang="fa">
          {prompts[reason]}
        </p>
        <details data-why-task="" lang="fa" dir="rtl">
          <summary>چرا این تمرین؟</summary>
          <p>
            هدف فعلی · <bdi>{task.title}</bdi> · اثر بر مکالمه در طراحی تمرین{" "}
            {task.impact} از ۳
          </p>
          <p>
            در ۱۴ روز اخیر، خطای قطعی در {written} پاسخ نوشتاری این مهارت ·{" "}
            {errors} | نمونهٔ صوتی ثبت‌شده · {spoken} (بدون نمرهٔ تلفظ)
          </p>
          <p>
            آخرین مرور مستقل در این ۱۴ روز ·{" "}
            {retest
              ? retest.outcome === "error"
                ? "نیاز به تمرین"
                : "مطابق الگو"
              : "هنوز ارزیابی نشده"}
          </p>
          <p>
            {short
              ? "برنامهٔ کوتاه فقط روی یک مهارت متمرکز است. برای انتقال، در صورت امکان جملهٔ کوتاه‌تری انتخاب می‌شود."
              : canChooseCoachDay(state, day)
                ? "اگر خسته‌ای، امروز ۱۰ دقیقه را انتخاب کن. برنامهٔ روزهای بعد تغییر نمی‌کند."
                : "پس از تکرار خطا، در صورت امکان موقعیت ساده‌تری پیشنهاد می‌شود."}
          </p>
        </details>
      </div>
      {timer && !started && !assisted ? (
        <div className="ac-actions">
          <button
            data-clock-start=""
            className="dc-main"
            type="button"
            onClick={() => {
              setStarted(true);
              setReady(true);
              if (!open) start.current = performance.now();
              requestAnimationFrame(() => box.current?.focus());
            }}
          >
            {en ? "Start exercise" : "Übung starten"}
          </button>
          <p dir="rtl" lang="fa">
            {open
              ? "زمان‌سنج از پرسش بعدی فعال است."
              : "زمان تا اولین کلید اختیاری است. با آرامش شروع کن."}
          </p>
        </div>
      ) : null}
      {open ? (
        <>
          <div className="ac-prompt">
            <h2 id="ac-question" data-coach-heading="" tabIndex={-1}>
              {task.prompt}
            </h2>
            <p dir="rtl" lang="fa">
              {task.promptFa}
            </p>
          </div>
          <div className="ac-inputs">
            <CoachVoice
              language={state.language}
              onBusy={setBusy}
              disabled={!!text}
              onSubmit={(durationMs, transcript) =>
                confirm(
                  transcript.trim()
                    ? {
                        mode: "text",
                        text: transcript,
                        transcribedMs: durationMs,
                        latencyMs: null,
                      }
                    : { mode: "speech", durationMs },
                )
              }
            />
            <form
              className="ac-stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && text.trim())
                  confirm({
                    mode: "text",
                    text,
                    pasted: pasted.current || !!restored?.assisted,
                    latencyMs: restored ? null : latency.current,
                  });
              }}
            >
              <label htmlFor="ac-response">
                {en ? "Or write your sentence" : "Oder schreib deinen Satz"}
              </label>
              <textarea
                data-response=""
                ref={box}
                id="ac-response"
                {...error.attributes}
                value={text}
                readOnly={busy}
                rows={3}
                maxLength={2000}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                onPaste={() => {
                  pasted.current = true;
                }}
                onDrop={() => {
                  pasted.current = true;
                }}
                onChange={(e) => {
                  if (
                    ["insertFromPaste", "insertFromDrop"].includes(
                      (e.nativeEvent as InputEvent).inputType,
                    )
                  )
                    pasted.current = true;
                  if (start.current !== null) {
                    if (
                      (e.nativeEvent as InputEvent).inputType ===
                        "insertText" &&
                      e.currentTarget.value.length === 1
                    )
                      latency.current = performance.now() - start.current;
                    start.current = null;
                  }
                  if (restored && !e.currentTarget.value) setStarted(false);
                  setText(e.currentTarget.value);
                  writeDraft(e.currentTarget.value);
                }}
              />
              {error.message}
              {problem ? (
                <p role="alert" dir="rtl" lang="fa">
                  ذخیرهٔ پیش‌نویس ممکن نشد. برای حفظ متن، آن را کپی کن و صفحه را
                  دوباره باز کن.
                </p>
              ) : null}
              <div className="ac-actions">
                <button
                  className="dc-main"
                  type="submit"
                  data-send=""
                  disabled={busy || !text.trim()}
                >
                  {en ? "Check answer" : "Antwort prüfen"}
                </button>
                {!assisted ? (
                  <button
                    data-hint=""
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const next = hint(state, day, task);
                      if (save(() => next) && text)
                        writeDraft(text, next, true);
                    }}
                  >
                    {en ? "Hint" : "Hinweis"}
                  </button>
                ) : null}
              </div>
              {assisted ? (
                <div data-assisted="" className="ac-stack">
                  <p dir="rtl" lang="fa">
                    {task.hintFa}
                  </p>
                  {more ? (
                    <strong>{task.chunk}</strong>
                  ) : (
                    <button type="button" onClick={() => setMore(true)}>
                      {en ? "Show phrase" : "Baustein zeigen"}
                    </button>
                  )}
                </div>
              ) : null}
            </form>
          </div>
        </>
      ) : null}
    </>
  );
}
export function AdaptiveCoach({ state, day, save }: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Focus is device-specific. A saved preference always takes precedence over screen width.
  const key = `coach-focus-mode:${state.language}`;
  const [quiet, setQuiet] = useState(false);
  const [invalid, setInvalid] = useState<AnswerError>(null);
  useEffect(() => {
    let choice: string | null = null;
    try {
      choice = localStorage.getItem(key);
    } catch {
      /* Focus still works if browser storage is unavailable. */
    }
    setQuiet(
      choice === null
        ? window.matchMedia("(max-width: 700px)").matches
        : choice === "true",
    );
  }, [key]);
  function changeFocus(value: boolean) {
    setQuiet(value);
    try {
      localStorage.setItem(key, String(value));
    } catch {
      /* Keep the selection for this session only. */
    }
  }
  const [blocked, setBlocked] = useState(false);
  const [running, setRunning] = useState(false);
  const session = guidedSession(state, day);
  // A delayed check may become due while the coach is open. Recheck on return,
  // but never interrupt a recording, live correction or unsaved training draft.
  const [, refreshChecks] = useState(0);
  useEffect(() => {
    if (!state.personal?.enabled) return;
    const wake = () => refreshChecks((n) => n + 1);
    const interval = window.setInterval(wake, 30000);
    window.addEventListener("focus", wake);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", wake);
    };
  }, [state.personal?.enabled]);
  // A returning learner may have a shorter plan and no check history. Opening
  // the link must reveal a destination without changing the saved plan.
  const [checkLink, setCheckLink] = useState(
    () =>
      typeof window !== "undefined" &&
      window.location.hash === "#personal-check",
  );
  useEffect(() => {
    const update = () =>
      setCheckLink(window.location.hash === "#personal-check");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    if (checkLink)
      document
        .getElementById("personal-check")
        ?.scrollIntoView({ block: "start" });
  }, [checkLink]);
  const now = Date.now();
  // A clock refresh must not unmount an unfinished, still eligible response.
  const [issued, setIssued] = useState<string>();
  const presenting = blocked || !!feedback;
  const question = presenting ? null : personalPrompt(state, day, now, issued);
  // Delayed and deferred checks are independent of duration. Leave their
  // usual controls in place, including the ordinary plan selector.
  const linkedPlan =
    checkLink &&
    session.plan.plan !== "guided45" &&
    !question &&
    state.personal?.deferred !== day &&
    !completedFollowUp(state, day);
  const showChecks =
    checkLink || session.plan.plan === "guided45" || !!state.personal;
  // Keep the live exercise first on small screens. History must also follow it in keyboard order.
  const historyBelow =
    !question &&
    state.personal?.enabled &&
    state.personal.deferred !== day &&
    !session.report;
  const checks = showChecks ? (
    <PersonalCheck
      state={state}
      day={day}
      save={save}
      question={question}
      now={now}
      busy={presenting || (linkedPlan && running)}
      entry={
        linkedPlan
          ? canChooseCoachDay(state, day)
            ? "choose"
            : "started"
          : null
      }
    />
  ) : null;
  function proceed() {
    setInvalid(null);
    setFeedback(null);
    setBlocked(false);
    focusExercise();
  }
  const decision = currentQuestion(state, day, coachBank);
  const en = state.language === "en";
  function submit(response: CoachResponse) {
    // Reject a placeholder before draft confirmation so it stays editable instead of showing a storage error.
    if (response.mode === "text" && !coachSentence(response.text)) {
      setInvalid(
        response.transcribedMs === undefined ? "written" : "transcript",
      );
      focusExercise();
      return false;
    }
    setInvalid(null);
    const { task } = decision;
    let result: Feedback | null = null;
    if (
      save(() => {
        const change = train(state, day, coachBank, task.id, response);
        const attempt = change.training?.attempts.at(-1);
        if (!attempt) throw Error("Missing attempt");
        // Render the verified wording that was scored, including optional modifiers.
        result = {
          response,
          task: reviewedExample(task, attempt.example),
          attempt,
        };
        return change;
      })
    ) {
      setFeedback(result);
      focusExercise();
      return true;
    }
    return false;
  }
  return (
    <section
      className="dc-card ac-panel"
      id="coach-focus"
      // Wait until the controlled editor has consumed the keystroke. A capture-phase
      // render can put the old draft back before the input handler reads the new value.
      onChange={(event) => {
        if (invalid && event.target instanceof HTMLTextAreaElement)
          setInvalid(null);
      }}
      onClickCapture={(event) => {
        if (
          invalid === "transcript" &&
          event.target instanceof Element &&
          event.target.closest("[data-voice-discard]")
        )
          setInvalid(null);
      }}
      onFocusCapture={() => {
        if (question?.phase === "pre" && question.index === 0)
          setIssued(question.key);
      }}
      tabIndex={-1}
      data-adaptive-coach=""
      data-quiet={quiet}
      // Time only the visible kind of work; a report or check is not independent production.
      data-effort-screen={
        question || session.report
          ? "other"
          : feedback ||
              decision.phase === "retry" ||
              state.training?.help?.day === day
            ? "feedback"
            : "production"
      }
      data-task={decision.task.id}
      data-phase={decision.phase}
      aria-label={en ? "Daily exercise" : "Tagesübung"}
    >
      <div className="ac-foot">
        <label>
          <input
            type="checkbox"
            data-focus-toggle=""
            checked={quiet}
            onChange={(e) => changeFocus(e.target.checked)}
          />
          {en ? "Focus mode" : "Fokusmodus"}
        </label>
        {/* Small screens show the current step while the full timeline is below the response. */}
        <span dir="auto">
          {quiet && session.guided && !session.report
            ? (en ? "Step " : "Schritt ") +
              (session.progress.index + 1) +
              "/" +
              session.plan.blocks.length +
              " · " +
              (session.plan.plan === "regular10" ? 10 : 45) +
              " min"
            : state.prefs.goal}
        </span>
      </div>
      {!historyBelow ? checks : null}
      {session.guided ? (
        <CoachSession
          state={state}
          day={day}
          save={save}
          // Once submission succeeds, microphone cleanup may still report the old draft as busy.
          // Only a live editor can block navigation, never a saved feedback screen.
          blocked={
            !!question ||
            (!feedback && (blocked || state.training?.help?.day === day))
          }
          onAdvanced={proceed}
          onClock={setRunning}
        />
      ) : null}
      {/* A quiz is the sole question until both responses are saved. Keep the existing clock and stage boundaries. */}
      <AnswerErrorContext.Provider value={invalid}>
        {question || session.report ? null : session.activity ===
          "spontaneous" ? (
          <CoachTransfer
            state={state}
            day={day}
            task={decision.task}
            feedback={feedback}
            onNext={proceed}
            onBusy={setBlocked}
            onAnswer={submit}
          />
        ) : feedback ? (
          <CoachAnalysis
            feedback={feedback}
            decision={decision}
            onNext={proceed}
          />
        ) : (
          <Exercise
            key={`${day}-${session.plan.plan}-${session.progress.index}-${decision.task.id}-${decision.phase}-${state.training?.attempts.length ?? 0}`}
            state={state}
            day={day}
            save={save}
            decision={decision}
            submit={submit}
            onBusy={setBlocked}
            running={running}
            linkedPlan={linkedPlan}
          />
        )}
      </AnswerErrorContext.Provider>
      {historyBelow ? checks : null}
      {session.report && !question ? <TransferTrend state={state} /> : null}
      {!question ? (
        <CoachProgress
          key={state.training?.attempts.length ?? 0}
          finalStage={session.report}
          day={day}
          state={state}
          save={save}
        />
      ) : null}
    </section>
  );
}
