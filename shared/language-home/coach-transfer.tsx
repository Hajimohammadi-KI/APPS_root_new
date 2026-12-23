import { useEffect, useMemo, useState } from "react";
import {
  assessCoach,
  buildCorrectionFeedback,
  coachBank,
  coachDraftSlot,
  coachExampleIndex,
  guidedSession,
  reviewedExample,
  type CoachResponse,
  type CoachState,
  type CoachTask,
} from "@automaticity/learning-core/automaticity";
import { WritingAdvice, type Feedback } from "./coach-analysis";
import { CoachConversation } from "./coach-conversation";
import type { SoundTiming } from "./coach-recorder";
import {
  clearMarks,
  readMark,
  soundSummary,
  transferDays,
  transferTurn,
  writeMark,
  type Mark,
} from "./coach-transfer-model";

type Props = {
  state: CoachState;
  day: string;
  task: CoachTask;
  feedback: Feedback | null;
  onNext: () => void;
  onBusy: (busy: boolean) => void;
  onAnswer: (response: CoachResponse) => boolean;
};
type Recall = { attemptId: string; text: string };
type Turn = ReturnType<typeof transferTurn>;

// Keep the comparison wording in memory for one turn only. Ambiguous corrections,
// names and optional style changes must not become required answers.
function recallTarget(feedback: Feedback): Recall | null {
  const { attempt, response, task } = feedback;
  if (response.mode !== "text" || attempt.outcome !== "unrated") return null;
  const advice = buildCorrectionFeedback({
    language: task.language,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "fa",
    response: response.text,
  });
  if (
    advice.source !== "bounded" ||
    !advice.correction ||
    advice.draftHint ||
    advice.meaningQuestion ||
    !advice.points.length ||
    advice.points.some((p) => p.checkName || p.kind === "style")
  )
    return null;
  return { attemptId: attempt.id, text: advice.correction };
}
function compare(
  turn: Turn,
  feedback: Feedback,
  recall: Recall | null,
): Mark["comparison"] {
  const { response, attempt } = feedback;
  if (response.mode !== "text" || attempt.assisted) return "unrated";
  if (turn.step === "retry" && recall) {
    const normalize = (text: string) =>
      text.normalize("NFC").trim().replace(/\s+/gu, " ");
    return normalize(response.text) === normalize(recall.text)
      ? "same"
      : "different";
  }
  // The bank can check exact reviewed transfer forms only. This never updates
  // mastery and never promotes a transcript, a paste or an alternative wording.
  if (turn.step === "transfer" && turn.model) {
    const result = assessCoach(turn.model, response.text);
    if (result === "match" || result === "error") return result;
  }
  return "unrated";
}

export function CoachTransfer({
  state,
  day,
  task,
  feedback,
  onNext,
  onBusy,
  onAnswer,
}: Props) {
  const [recall, setRecall] = useState<Recall | null>(null);
  const [sound, setSound] = useState<SoundTiming | null>(null);
  const { attempts } = guidedSession(state, day);
  const history = state.training?.attempts ?? [];
  // Re-render feedback against the prompt just submitted, never the next prompt.
  const round = Math.max(0, attempts.length - (feedback ? 1 : 0));
  const before = feedback
    ? history.slice(
        0,
        history.findIndex((a) => a.id === feedback.attempt.id),
      )
    : history;
  const turn = transferTurn(task, before, round, coachBank);
  if (!feedback)
    return (
      <CoachConversation
        sequence={turn}
        task={task}
        round={round}
        source={{ state, slot: () => coachDraftSlot(localStorage, state, day) }}
        onBusy={onBusy}
        onAnswer={(response, measurement) => {
          // Associate the optional local timing only with the accepted audio take.
          const saved = onAnswer(response);
          if (saved)
            setSound(response.mode === "speech" ? (measurement ?? null) : null);
          return saved;
        }}
      />
    );
  return (
    <TransferReview
      key={feedback.attempt.id}
      feedback={feedback}
      turn={turn}
      sound={sound}
      recall={recall && before.at(-1)?.id === recall.attemptId ? recall : null}
      proceed={() => {
        setSound(null);
        setRecall(turn.step === "first" ? recallTarget(feedback) : null);
        onNext();
      }}
    />
  );
}

const storageWarning =
  "یادداشت این تمرین روی این دستگاه در دسترس نیست. می‌توانی تمرین را ادامه بدهی.";
function TransferReview({
  sound,
  feedback,
  turn,
  recall,
  proceed,
}: {
  sound: SoundTiming | null;
  feedback: Feedback;
  turn: Turn;
  recall: Recall | null;
  proceed: () => void;
}) {
  const { task, attempt, response } = feedback;
  const language = task.language;
  const en = language === "en";
  const { step, model } = turn;
  const comparison = compare(turn, feedback, recall);
  const [unscripted, setUnscripted] = useState(false);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    // A repeat render or a second tab must not reset an explicit declaration.
    try {
      const saved = readMark(localStorage, language, attempt.id);
      if (saved) setUnscripted(saved.unscripted);
      else
        writeMark(localStorage, language, attempt.id, {
          step,
          comparison,
          unscripted: false,
        });
    } catch {
      setProblem(true);
    }
  }, [language, attempt.id, step, comparison]);
  function declare(value: boolean) {
    try {
      writeMark(localStorage, language, attempt.id, {
        step,
        comparison,
        unscripted: value,
        ...(value && sound ? { sound } : {}),
      });
      setProblem(false);
      setUnscripted(value);
    } catch {
      setProblem(true);
    }
  }
  const knownError =
    comparison === "error" && model && response.mode === "text"
      ? reviewedExample(model, coachExampleIndex(model, response.text))
      : null;
  const messages = {
    same: "بازگویی با پیشنهاد قبلی یکسان بود. این فقط مقایسهٔ متن است.",
    different:
      "متن بازگویی با پیشنهاد قبلی فرق دارد. تفاوت به‌تنهایی نشانهٔ خطا نیست.",
    match: "متن با یکی از پاسخ‌های بررسی‌شده برای این موقعیت همخوان است.",
    error: "این عبارت با یک خطای شناخته‌شده در تمرین انتقال مطابقت دارد.",
    unrated:
      response.mode === "speech"
        ? "مدت ضبط با مکث‌ها ثبت شد. کلمات و تلفظ ارزیابی نشدند."
        : attempt.assisted
          ? "متن کمکی یا رونویسی صدا در مقایسهٔ مستقل حساب نمی‌شود."
          : "پاسخ آزاد نمره ندارد. برای بازبینی جمله‌ات از قاعدهٔ زیر کمک بگیر.",
  };
  const buttons = en
    ? {
        first: "Try again from memory",
        retry: "Try a new setting",
        transfer: "New conversation",
      }
    : {
        first: "Aus dem Gedächtnis wiederholen",
        retry: "Neue Situation ausprobieren",
        transfer: "Neues Gespräch",
      };
  return (
    <div
      className="ac-stack"
      data-free-review=""
      data-turn-review={step}
      data-comparison={comparison}
      lang={language}
      dir="ltr"
    >
      {/* Replace the removed submit control with the new review heading in reading order. */}
      <h2 data-coach-heading="" tabIndex={-1}>
        {en ? "Reflect on your answer" : "Kurz zurückblicken"}
      </h2>
      {response.mode === "text" ? (
        <p className="ac-quote">{response.text}</p>
      ) : null}
      <p lang="fa" dir="rtl">
        {messages[comparison]}
      </p>
      {comparison === "different" && recall ? (
        <p className="ac-quote">{recall.text}</p>
      ) : null}
      {knownError ? (
        <>
          <p className="ac-quote">{knownError.answer}</p>
          <p lang="fa" dir="rtl">
            {knownError.whyFa}
          </p>
        </>
      ) : comparison !== "match" ? (
        // A transfer can move to a new setting, independent of the original
        // drill. Only the displayed example should follow the current turn.
        <WritingAdvice feedback={feedback} domain={turn.domain} />
      ) : null}
      <p className="ac-quote">{task.rule}</p>
      {sound?.onsetMs === null ? (
        <p lang="fa" dir="rtl">
          زمان ضبط ثبت شد. صدای پیوسته شناسایی نشد، پس این ضبط در مقایسهٔ گفتار
          قرار نمی‌گیرد.
        </p>
      ) : null}
      {step !== "retry" &&
      attempt.mode === "speech" &&
      !attempt.assisted &&
      sound?.onsetMs !== null ? (
        <div className="ac-actions">
          <label>
            <input
              type="checkbox"
              data-no-script=""
              checked={unscripted}
              onChange={(e) => declare(e.currentTarget.checked)}
            />
            {en
              ? "I spoke independently without reading a script"
              : "Ich habe selbstständig und ohne Vorlage gesprochen"}
          </label>
        </div>
      ) : null}
      {problem ? (
        <p role="alert" lang="fa" dir="rtl">
          {storageWarning}
        </p>
      ) : null}
      <button type="button" className="dc-main" data-next="" onClick={proceed}>
        {buttons[step]}
      </button>
    </div>
  );
}

// Self-report and timing are separate observations. Do not infer word rate,
// silence or pronunciation scores from microphone-on time.
export function TransferTrend({ state }: { state: CoachState }) {
  const { language, training } = state;
  const en = language === "en";
  const [refresh, setRefresh] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [failed, setFailed] = useState(false);
  const days = useMemo(() => {
    if (typeof window === "undefined") return [];
    try {
      return transferDays(training?.attempts ?? [], localStorage, language);
    } catch {
      return null;
    }
  }, [training?.attempts, language, refresh]);
  // Compare only the two latest days with measurements in the same phase.
  const measured =
    days?.filter((d) => d.measuredTransfers.length).slice(0, 2) ?? [];
  function clear() {
    try {
      clearMarks(localStorage, language, training?.attempts ?? []);
      setRefresh((n) => n + 1);
      setConfirm(false);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <details
      className="ac-stack"
      data-transfer-trend=""
      dir="ltr"
      lang={language}
    >
      <summary>
        {en
          ? "Speaking and transfer · session history"
          : "Sprechen und Transfer · Sitzungsverlauf"}
      </summary>
      <p lang="fa" dir="rtl">
        فقط در این دستگاه. نمونه‌های گفتار بدون متن با تأیید خودت ثبت می‌شوند.
        مدت ضبط شامل سکوت است. بررسی اختیاری فقط شدت صدا را می‌سنجد و ممکن است
        نویز را هم حساب کند. روانی، تلفظ و سرعت پاسخ به سؤال سنجیده نمی‌شوند.
      </p>
      {failed || !days ? (
        <p lang="fa" dir="rtl" role="alert">
          {storageWarning}
        </p>
      ) : null}
      {days?.length === 0 ? (
        <p lang="fa" dir="rtl">
          هنوز یادداشتی برای مقایسهٔ جلسه‌ها نیست.
        </p>
      ) : null}
      {measured.length ? (
        <div data-sound-trend="" lang="fa" dir="rtl">
          <strong>مقایسهٔ ضبط‌های انتقال بدون متن · میانهٔ هر روز</strong>
          {measured.map((d) => (
            <SoundRow key={d.day} label={d.day} samples={d.measuredTransfers} />
          ))}
          {measured.length === 1 ? (
            <p>
              برای مقایسه، در روز دیگری هم چرخه را کامل کن و در موقعیت تازه از
              بررسی صدا استفاده کن.
            </p>
          ) : (
            <p>
              بلندتر بودن ضبط یا کوتاه‌تر بودن فاصلهٔ آرام به‌تنهایی نشانهٔ
              پیشرفت نیست.
            </p>
          )}
        </div>
      ) : null}
      {days?.slice(0, 7).map((d) => (
        <div key={d.day} className="ac-prompt" data-transfer-day={d.day}>
          <strong>{d.day}</strong>
          <SoundRow label="میانهٔ پاسخ نخست" samples={d.measuredFirst} />
          <p lang="fa" dir="rtl">
            نمونهٔ گفتار مستقل {d.samples} · از این تعداد در موقعیت تازه{" "}
            {d.spokenTransfers}
            {d.samples
              ? ` · مجموع زمان ضبط ${(d.recordedMs / 1000).toLocaleString(
                  "fa",
                  {
                    maximumFractionDigits: 3,
                  },
                )} ثانیه`
              : ""}
          </p>
          <p lang="fa" dir="rtl">
            بازگویی {d.retries} · تمرین انتقال {d.transfers} · چرخهٔ ناتمام{" "}
            {d.unfinished}
          </p>
          <p lang="fa" dir="rtl">
            بازگویی یکسان با پیشنهاد{" "}
            {d.checked ? `${d.recalled} از ${d.checked}` : "سنجیده نشد"} · تطابق
            کتبی در انتقال{" "}
            {d.compared ? `${d.matches} از ${d.compared}` : "سنجیده نشد"}
          </p>
        </div>
      ))}
      {/* A damaged local annotation must not prevent the learner from clearing these notes. */}
      {days === null || days.length > 0 ? (
        <div className="ac-actions">
          <button
            type="button"
            onClick={() => (confirm ? clear() : setConfirm(true))}
          >
            {confirm
              ? en
                ? "Confirm deletion of local notes"
                : "Löschen lokaler Notizen bestätigen"
              : en
                ? "Clear local transfer notes"
                : "Lokale Transfernotizen löschen"}
          </button>
          {confirm ? (
            <button type="button" onClick={() => setConfirm(false)}>
              {en ? "Cancel" : "Abbrechen"}
            </button>
          ) : null}
        </div>
      ) : null}
    </details>
  );
}

function SoundRow({
  label,
  samples,
}: {
  label: string;
  samples: SoundTiming[];
}) {
  const stats = soundSummary(samples);
  if (!stats) return null;
  return (
    <p lang="fa" dir="rtl" data-sound-day="">
      <bdi>{label}</bdi> · {stats.count} ضبط · صدای قابل تشخیص{" "}
      {(stats.activeMs / 1000).toFixed(2)} ثانیه · اولین صدا{" "}
      {(stats.onsetMs / 1000).toFixed(2)} ثانیه پس از شروع ضبط · فاصله‌های آرام
      حداقل ۰٫۶ ثانیه‌ای {stats.gaps}
    </p>
  );
}
