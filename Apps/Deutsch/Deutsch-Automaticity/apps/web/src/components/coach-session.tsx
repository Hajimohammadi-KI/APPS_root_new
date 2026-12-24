import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Play, Pause, ArrowRight } from "lucide-react";
import {
  coachBlocks,
  beginCoachStage,
  needsCoachRetry,
  guidedSession,
  finishCoachStage,
  trackCoachTime,
  coachEffort,
  type EffortSeconds,
  type CoachState,
  type Language,
} from "@automaticity/learning-core/automaticity";
import "./coach-session.css";
const stages = {
  retrieve: [
    "Recall",
    "Abruf",
    "بدون راهنمایی جواب بده. اگر مروری سررسیده باشد از همان شروع می‌کنیم.",
  ],
  automate: [
    "Grammar",
    "Grammatik",
    "با الگوی هدف چند جمله بساز. بعد از هر اصلاح، دوباره از حافظه بگو.",
  ],
  spontaneous: [
    "Conversation",
    "Gespräch",
    "آزاد صحبت کن. برای هر نوبت تا دو دقیقه فرصت بگذار.",
  ],
  revisePattern: [
    "Feedback",
    "Korrektur",
    "جمله‌ای را که به تمرین نیاز دارد از حافظه بساز و در موقعیتی تازه به کار ببر.",
  ],
  dailyReport: [
    "Review",
    "Bilanz",
    "نتیجهٔ امروز و موعد مرور را ببین و هدف فردا را مشخص کن.",
  ],
};
function stageCopy(name: string) {
  return stages[name as keyof typeof stages] ?? stages.retrieve;
}
function clock(value: number) {
  return [Math.floor(value / 60), value % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function SessionPath({
  language,
  short = false,
  current = 0,
}: {
  language: Language;
  short?: boolean;
  current?: number;
}) {
  const en = language === "en";
  const steps = short ? coachBlocks.regular10 : coachBlocks.guided45;
  return (
    <ol className="session-path" aria-label={en ? "Session plan" : "Ablauf"}>
      {steps.map(([name, minutes], i) => (
        <li
          data-stage-minutes={minutes}
          key={name}
          data-completed={i < current}
          aria-current={i === current ? "step" : undefined}
        >
          <div>
            {i < current ? (
              <Check aria-label={en ? "Finished" : "Erledigt"} />
            ) : (
              <span>{i + 1}</span>
            )}
            <strong>{stageCopy(name)[en ? 0 : 1]}</strong>
          </div>
          <small>{minutes} min</small>
        </li>
      ))}
    </ol>
  );
}

interface SessionProps {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
  blocked: boolean;
  onAdvanced: () => void;
  onClock: (running: boolean) => void;
}
export function CoachSession({
  state,
  day,
  save,
  blocked,
  onAdvanced,
  onClock,
}: SessionProps) {
  const { plan, progress, activity, attempts } = guidedSession(state, day);
  const en = state.language === "en";
  const { index, seconds, total } = progress;
  const short = plan.plan === "regular10";
  const length = (plan.blocks[index]?.[1] ?? 0) * 60;
  const [running, setRunning] = useState(false);
  const [pending, setPending] = useState(0);
  const since = useRef<number | null>(null);
  const panel = useRef<HTMLElement>(null);
  const observed = useRef<EffortSeconds>([0, 0, 0]);
  const sampled = useRef(0);
  const effort = coachEffort(state, day);
  // Sample whole seconds on the visible screen. A delayed or suspended tab cannot
  // retroactively turn a long stall into a measured answer or study interval.
  function sample(elapsed: number) {
    if (elapsed <= sampled.current) return;
    const frame = panel.current?.closest<HTMLElement>("[data-effort-screen]");
    const mode = frame?.dataset.effortScreen;
    if (
      elapsed - sampled.current === 1 &&
      mode &&
      mode !== "other" &&
      !(
        frame?.querySelector("[data-clock-start]") &&
        !frame.querySelector("#ac-question")
      ) &&
      !frame?.querySelector("[data-recover-turn]") &&
      !document.hidden
    ) {
      const rule = frame?.querySelector("[data-analysis][open]");
      const reviewing =
        mode === "feedback" || frame?.querySelector('[data-turn="retry"]');
      const bucket = rule ? 2 : reviewing ? 1 : 0;
      observed.current[bucket]++;
    }
    sampled.current = elapsed;
  }
  function consume(elapsed: number) {
    sample(elapsed);
    const part = observed.current;
    observed.current = [0, 0, 0];
    sampled.current = 0;
    return part;
  }
  const activeSeconds = seconds[index] ?? 0;
  const remaining = Math.max(0, length - activeSeconds - pending);
  const latest = useRef({ state, save, onClock });
  useLayoutEffect(() => {
    latest.current = { state, save, onClock };
  }, [state, save, onClock]);
  // Use elapsed monotonic time. Never count the period between page loads.
  function delta() {
    return since.current === null
      ? 0
      : Math.max(0, Math.floor((performance.now() - since.current) / 1000));
  }
  useEffect(() => {
    if (!running) return;
    let active = true;
    function tick(stop = false) {
      if (!active) return;
      const elapsed = delta();
      const { state: stored, save: commit, onClock: notify } = latest.current;
      const recorded = guidedSession(stored, day).progress.seconds[index] ?? 0;
      sample(elapsed);
      const timedOut = recorded + elapsed >= length;
      if (!stop && !timedOut && elapsed < 5) {
        setPending(elapsed);
        return;
      }
      let ok = true;
      if (elapsed > 0) {
        ok = commit(() =>
          trackCoachTime(stored, day, index, elapsed, consume(elapsed)),
        );
        if (since.current !== null) since.current += elapsed * 1000;
      }
      setPending(0);
      if (!ok || stop || timedOut) {
        active = false;
        since.current = null;
        setRunning(false);
        notify(false);
      }
    }
    const hide = () => {
      if (document.hidden) tick(true);
    };
    const pause = () => tick(true);
    const interval = window.setInterval(() => tick(), 250);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", hide);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [day, index, length, running]);
  function toggle() {
    if (running) {
      const elapsed = delta();
      if (elapsed > 0)
        save(() =>
          trackCoachTime(state, day, index, elapsed, consume(elapsed)),
        );
      since.current = null;
      setPending(0);
      setRunning(false);
      onClock(false);
    } else {
      if (!save(() => beginCoachStage(state, day, index))) return;
      since.current = performance.now();
      setRunning(true);
      onClock(true);
    }
  }
  const next = plan.blocks[index + 1]?.[0];
  const needsRepair = activity === "revisePattern" && needsCoachRetry(attempts);
  const canAdvance =
    !needsRepair &&
    !blocked &&
    (activity === "dailyReport" || attempts.length > 0);
  function advance() {
    if (!canAdvance) return;
    const elapsed = delta();
    const ok = save(() => {
      const tracked =
        elapsed > 0
          ? trackCoachTime(state, day, index, elapsed, consume(elapsed))
          : state;
      return finishCoachStage(tracked, day, index);
    });
    since.current = null;
    setPending(0);
    setRunning(false);
    onClock(false);
    if (ok) onAdvanced();
  }
  const target = short ? 10 : 45;
  const step = stageCopy(activity ?? "retrieve");
  return (
    <section
      ref={panel}
      className="session-head"
      data-guided={plan.complete ? "complete" : activity}
      data-coach-plan={plan.plan}
      aria-label={en ? "Today's session" : "Heutige Einheit"}
    >
      <div className="session-top">
        <span data-coach-total>
          {target} min ·{" "}
          {plan.complete
            ? en
              ? "Finished"
              : "Abgeschlossen"
            : en
              ? `Step ${index + 1} of ${plan.blocks.length}`
              : `Schritt ${index + 1} von ${plan.blocks.length}`}
        </span>
        <span data-session-time="">
          {en ? "Timer" : "Zeit erfasst"} ·{" "}
          {clock(total + Math.min(pending, length - activeSeconds))}
        </span>
      </div>
      <SessionPath language={state.language} short={short} current={index} />
      {plan.complete ? (
        <div data-session-finished="" role="status">
          {/* Finishing steps does not prove that the planned duration or a skill target was reached. */}
          <h2>{en ? "Steps complete" : "Schritte abgeschlossen"}</h2>
          <p dir="rtl" lang="fa">
            مرحله‌ها تمام شدند. زمان برنامه هدف پیشنهادی است. زمان ثبت‌شده و
            پاسخ‌های ارزیابی‌شده را در گزارش ببین.
          </p>
        </div>
      ) : (
        <>
          <div className="session-control">
            <div className="session-clock">
              <strong
                role="timer"
                aria-label={
                  en ? "Time left in this step" : "Restzeit für diesen Schritt"
                }
              >
                {clock(remaining)}
              </strong>
              <span>{step[en ? 0 : 1]}</span>
            </div>
            {remaining > 0 ? (
              <button
                type="button"
                className={running ? "" : "dc-main"}
                data-run-clock={!running ? "" : undefined}
                data-pause-clock={running ? "" : undefined}
                onClick={toggle}
              >
                {running ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
                {running
                  ? "Pause"
                  : activeSeconds
                    ? en
                      ? "Resume"
                      : "Fortsetzen"
                    : en
                      ? "Start timer"
                      : "Timer starten"}
              </button>
            ) : (
              <span role="status">
                {en ? "Time to move on" : "Zeit für den nächsten Schritt"}
              </span>
            )}
            <button
              type="button"
              data-advance=""
              disabled={!canAdvance}
              onClick={advance}
            >
              {activity === "spontaneous" && attempts.length % 3 !== 0
                ? en
                  ? "Leave this sequence unfinished"
                  : "Folge unvollständig beenden"
                : next
                  ? (en ? "Next · " : "Weiter · ") + stageCopy(next)[en ? 0 : 1]
                  : en
                    ? "Finish session"
                    : "Einheit abschließen"}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <p lang="fa" dir="rtl">
            {step[2]}
          </p>
          <small>
            {needsRepair
              ? en
                ? "Try the correction from memory before you finish."
                : "Wiederhole die Korrektur vor dem Abschluss aus dem Gedächtnis."
              : activity === "dailyReport"
                ? en
                  ? "Review your results, then finish when ready."
                  : "Sieh dir die Ergebnisse an und schließe die Einheit ab."
                : !attempts.length
                  ? en
                    ? "Answer once to unlock the next step. The timer is optional."
                    : "Nach einer Antwort kannst du weitergehen. Der Timer ist freiwillig."
                  : en
                    ? "Keep practising or move on at your own pace."
                    : "Übe weiter oder gehe im eigenen Tempo zum nächsten Schritt."}
          </small>
        </>
      )}
      <details data-effort="" lang="fa" dir="rtl">
        <summary>زمان واقعی تمرین امروز</summary>
        <p>
          با شروع زمان‌سنج، مدت نمایش هر بخش ثبت می‌شود. این زمان نشان نمی‌دهد
          که تمام مدت صحبت کرده‌ای. هدف پیشنهادی برای تولید، بازخورد و قواعد
          به‌ترتیب ۷۰، ۲۰ و ۱۰ درصد است.
        </p>
        {effort.measured ? (
          <ul>
            {["تولید مستقل", "بازخورد و تکرار", "قاعده و تحلیل"].map(
              (label, i) => (
                <li key={label}>
                  {label} · <bdi dir="ltr">{clock(effort.seconds[i] ?? 0)}</bdi>{" "}
                  ·{" "}
                  {Math.round(
                    ((effort.seconds[i] ?? 0) * 100) / effort.measured,
                  )}
                  ٪
                </li>
              ),
            )}
          </ul>
        ) : (
          <p>هنوز زمانی برای این سه بخش ثبت نشده است.</p>
        )}
        {effort.unclassified ? (
          <p>
            زمان گزارش، آزمون یا نامشخص، خارج از درصدها ·{" "}
            <bdi>{clock(effort.unclassified)}</bdi>
          </p>
        ) : null}
      </details>
    </section>
  );
}
