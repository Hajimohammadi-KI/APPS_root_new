"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ListChecks } from "lucide-react";
import {
  coachSentence,
  placementKey,
  placementLink,
  placementResult,
  placementStep,
  readPlacement,
  savePlacement,
  readSupportLanguage,
  type Language,
  type PlacementRound,
  type PlacementState,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import "./placement.css";

// A recognition score alone cannot demonstrate production. Offer one short,
// explicitly ungraded sample in the learner's chosen support language.
const words = {
  en: {
    title: "Adaptive placement check",
    note: "24–36 questions · No time limit",
    start: "Start check",
    later: "Later",
    resume: "Resume check",
    result: "View results",
    again: "Try again",
    close: "Close",
    pause: "Pause",
    prompt: "Choose the best answer for the question.",
    estimate: "Estimated practice level (provisional)",
    mixed: "Mixed evidence across levels. No reliable single estimate yet.",
    legacy:
      "This older short check does not provide a level estimate. Try the extended check.",
    full: "Start the full check",
    breakdown: "Evidence by skill",
    levels: "Evidence by level",
    supported: "Supported in this sample",
    notSupported: "Not yet demonstrated",
    domain: {
      grammar: "Grammar",
      vocabulary: "Vocabulary",
      reading: "Reading comprehension",
    },
    step: "Question",
    next: "Continue",
    skip: "Not sure",
    heading: "What to practise next",
    score: "Correct choices",
    unknown: "Not sure",
    errors: "To review",
    band: "Suggested practice range",
    noBand: "Too little consistent evidence for a range.",
    caution:
      "This check samples grammar, vocabulary and reading; its difficulty levels have not yet been independently calibrated. It does not assess listening, speaking or independent writing and cannot certify your CEFR level.",
    review: "Review the answers",
    probe: "Optional · Write one sentence in about 20–30 seconds",
    private:
      "No timer or score. Your draft stays on this page and is not saved.",
    compare: "Compare with an example",
    sample: "One possible answer",
    practice: "Practise this topic",
    chosen: "Your choice",
    answer: "Answer",
    failed:
      "Changes could not be saved. You can finish here and reload to see the stored check.",
  },
  de: {
    title: "Adaptiver Einstufungscheck",
    note: "24–36 Fragen · Ohne Zeitdruck",
    start: "Test starten",
    later: "Später",
    resume: "Test fortsetzen",
    result: "Ergebnis ansehen",
    again: "Erneut testen",
    close: "Schließen",
    pause: "Pausieren",
    prompt: "Wähle die beste Antwort auf die Frage.",
    estimate: "Vorgeschlagenes Übungsniveau (vorläufig)",
    mixed:
      "Uneinheitliche Hinweise über die Stufen. Noch keine verlässliche Einzelschätzung.",
    legacy:
      "Der frühere Kurztest liefert keine Niveauschätzung. Mach den erweiterten Check.",
    full: "Erweiterten Check starten",
    breakdown: "Hinweise nach Fertigkeit",
    levels: "Hinweise nach Niveau",
    supported: "In dieser Stichprobe belegt",
    notSupported: "Noch nicht belegt",
    domain: {
      grammar: "Grammatik",
      vocabulary: "Wortschatz",
      reading: "Leseverstehen",
    },
    step: "Frage",
    next: "Weiter",
    skip: "Nicht sicher",
    heading: "Dein nächstes Übungsthema",
    score: "Richtig gewählt",
    unknown: "Unsicher",
    errors: "Zum Wiederholen",
    band: "Empfohlener Übungsbereich",
    noBand: "Noch zu wenige eindeutige Hinweise für eine Einstufung.",
    caution:
      "Dieser Check prüft eine Stichprobe aus Grammatik, Wortschatz und Lesen; die Schwierigkeit wurde noch nicht unabhängig kalibriert. Hören, Sprechen und freies Schreiben werden nicht bewertet. Kein CEFR-Nachweis.",
    review: "Antworten prüfen",
    probe: "Optional · Ein Satz in etwa 20–30 Sekunden",
    private:
      "Ohne Timer und Bewertung. Dein Entwurf bleibt auf dieser Seite und wird nicht gespeichert.",
    compare: "Mit einem Beispiel vergleichen",
    sample: "Eine mögliche Antwort",
    practice: "Dieses Thema üben",
    chosen: "Deine Wahl",
    answer: "Lösung",
    failed:
      "Speichern nicht möglich. Du kannst hier fortfahren. Nach dem Neuladen siehst du den gespeicherten Test.",
  },
  fa: {
    title: "آزمون تطبیقی تعیین سطح",
    note: "۲۴ تا ۳۶ سؤال · بدون محدودیت زمانی",
    start: "شروع آزمون",
    later: "بعداً",
    resume: "ادامهٔ آزمون",
    result: "مشاهدهٔ نتیجه",
    again: "آزمون دوباره",
    close: "بستن",
    pause: "مکث",
    prompt: "بهترین پاسخ را برای سؤال انتخاب کن.",
    estimate: "سطح پیشنهادی برای تمرین (موقت)",
    mixed: "نتیجهٔ سطح‌ها ناسازگار است؛ هنوز تخمین واحد قابل اعتماد نداریم.",
    legacy:
      "آزمون کوتاه قبلی تعیین سطح قابل اتکا نمی‌دهد. آزمون کامل را شروع کن.",
    full: "شروع آزمون کامل",
    breakdown: "شواهد به تفکیک مهارت",
    levels: "شواهد به تفکیک سطح",
    supported: "در این نمونه پشتیبانی شد",
    notSupported: "هنوز شواهد کافی نیست",
    domain: { grammar: "گرامر", vocabulary: "واژگان", reading: "درک متن" },
    step: "سؤال",
    next: "ادامه",
    skip: "مطمئن نیستم",
    heading: "موضوع پیشنهادی برای تمرین",
    score: "انتخاب درست",
    unknown: "نامطمئن",
    errors: "نیاز به مرور",
    band: "بازهٔ پیشنهادی تمرین",
    noBand: "برای پیشنهاد بازهٔ سطح، پاسخ‌های روشن بیشتری لازم است.",
    caution:
      "این آزمون نمونه‌ای از گرامر، واژگان و خواندن است؛ دشواری سؤال‌ها هنوز کالیبراسیون مستقل نشده است. شنیدن، مکالمه و نوشتن آزاد نمره ندارند و نتیجه گواهی CEFR نیست.",
    review: "بررسی پاسخ‌ها",
    probe: "اختیاری · یک جمله در حدود ۲۰ تا ۳۰ ثانیه",
    private:
      "بدون زمان‌سنج و نمره. نوشته‌ات فقط در این صفحه می‌ماند و ذخیره نمی‌شود.",
    compare: "مقایسه با یک نمونه",
    sample: "یک پاسخ ممکن",
    practice: "تمرین همین موضوع",
    chosen: "انتخاب تو",
    answer: "پاسخ درست",
    failed:
      "ذخیره انجام نشد. می‌توانی اینجا تا پایان ادامه بدهی. با بازکردن دوبارهٔ صفحه، آزمون ذخیره‌شده را می‌بینی.",
  },
} as const;

// Keep the draft outside the synced placement schema. A different question
// remounts this component, so old text cannot unlock the next model answer.
function WritingProbe({
  language,
  support,
  probe,
}: Readonly<{
  language: Language;
  support: SupportLanguage;
  probe: { prompt: string; example: string };
}>) {
  const [draft, setDraft] = useState("");
  const [shown, setShown] = useState(false);
  const t = words[support];
  // Use the coach's minimum writing effort before revealing an example.
  // This checks for placeholders only and never grades the learner's text.
  const canCompare = coachSentence(draft);
  return (
    <details className="qp-probe">
      <summary data-placement-probe-open="">{t.probe}</summary>
      <p>{t.private}</p>
      <label dir="ltr" lang={language}>
        {probe.prompt}
        <textarea
          data-placement-probe=""
          dir="ltr"
          lang={language}
          rows={3}
          maxLength={500}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={draft}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setShown(false);
          }}
        />
      </label>
      <button
        type="button"
        data-placement-probe-compare=""
        disabled={!canCompare}
        onClick={() => setShown(true)}
      >
        {t.compare}
      </button>
      <div role="status">
        {shown ? (
          <>
            <p>{t.sample}</p>
            <p data-placement-probe-example="" dir="ltr" lang={language}>
              {probe.example}
            </p>
          </>
        ) : null}
      </div>
    </details>
  );
}

export function QuickPlacement({ language }: Readonly<{ language: Language }>) {
  const [state, setState] = useState<PlacementState>({ version: 1, language });
  const [support, setSupport] = useState<SupportLanguage>(language);
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState<number | null>();
  const dialog = useRef<HTMLDialogElement>(null);
  const entryButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const heading = useId();
  const label = useId();

  useEffect(() => {
    const refresh = () => {
      setSupport(readSupportLanguage(language));
      if (dialog.current?.open) return;
      try {
        setState(readPlacement(localStorage, language));
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    const changed = (e: StorageEvent) => {
      if (!e.key || e.key === placementKey(language)) refresh();
    };
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", changed);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", changed);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, [language]);
  useEffect(() => {
    if (location.hash !== "#placement-check") return;
    let stopped = false;
    const align = () => {
      if (stopped || location.hash !== "#placement-check") return;
      const target = document.getElementById("placement-check");
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < 64 || rect.top > innerHeight - 60)
        target.scrollIntoView({ block: "start" });
    };
    const frame = requestAnimationFrame(align);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(align);
    if (observer) observer.observe(document.body);
    const events = ["pointerdown", "wheel", "touchstart", "keydown"];
    const timer = window.setTimeout(stop, 2200);
    function stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer?.disconnect();
      for (const event of events) window.removeEventListener(event, stop, true);
    }
    for (const event of events)
      window.addEventListener(event, stop, { capture: true, passive: true });
    return stop;
  }, []);
  const t = words[support];
  const question = state.pending
    ? placementStep(language, state.pending)
    : null;
  const result =
    !question && state.completed
      ? placementResult(language, state.completed)
      : null;
  const entry = question ? t.resume : result ? t.result : t.start;
  const number = (n: number) => n.toLocaleString(support);
  function write(value: PlacementState) {
    try {
      if (!failed) savePlacement(localStorage, state, value);
    } catch {
      setFailed(true);
    }
    setState(value);
  }
  function focusQuestion() {
    setPick(undefined);
    requestAnimationFrame(() => {
      if (!dialog.current?.open) return;
      dialog.current.scrollTop = 0;
      title.current?.focus({ preventScroll: true });
    });
  }
  function start() {
    const pending: PlacementRound = {
      variant: state.completed?.variant === 0 ? 1 : 0,
      method: "extended-v1",
      answers: [],
    };
    write({ ...state, pending });
    focusQuestion();
  }
  function open() {
    if (!question && !result) start();
    else focusQuestion();
    dialog.current?.showModal();
  }
  function advance() {
    if (!state.pending || pick === undefined) return;
    const pending = {
      ...state.pending,
      answers: [...state.pending.answers, pick],
    };
    if (placementStep(language, pending)) write({ ...state, pending });
    else write({ version: 1, language, completed: pending });
    focusQuestion();
  }
  const compact = Boolean(state.later || state.completed || question);
  return (
    <section
      className="qp"
      data-placement=""
      id="placement-check"
      data-compact={compact}
      lang={support}
      dir={support === "fa" ? "rtl" : "ltr"}
    >
      <div className="qp-strip">
        <div className="qp-name">
          <ListChecks aria-hidden="true" />
          <div>
            <strong>{t.title}</strong>
            {!compact ? <p>{t.note}</p> : null}
          </div>
        </div>
        <div className="qp-buttons">
          <button
            type="button"
            className={compact ? "" : "qp-main"}
            data-placement-start=""
            ref={entryButton}
            aria-haspopup="dialog"
            onClick={open}
          >
            {entry}
          </button>
          {!compact ? (
            <button
              type="button"
              className="qp-plain"
              data-placement-later=""
              onClick={() => {
                // Later disappears when the strip contracts. Preserve keyboard position.
                entryButton.current?.focus();
                write({ ...state, later: true });
              }}
            >
              {t.later}
            </button>
          ) : null}
        </div>
      </div>
      {failed ? <p role="status">{t.failed}</p> : null}
      <dialog className="qp-dialog" aria-labelledby={heading} ref={dialog}>
        <header>
          <h2 tabIndex={-1} ref={title} id={heading}>
            {question && state.pending
              ? `${t.step} ${number(state.pending.answers.length + 1)}`
              : t.heading}
          </h2>
          <button
            type="button"
            className="qp-plain"
            data-placement-close=""
            onClick={() => dialog.current?.close()}
          >
            {question ? t.pause : t.close}
          </button>
        </header>
        {failed ? <p role="status">{t.failed}</p> : null}
        {question && state.pending ? (
          <>
            <p>
              {t.prompt}
              {question.domain ? <> · {t.domain[question.domain]}</> : null}
            </p>
            {state.pending.method ? (
              <progress
                aria-label={t.step}
                max={36}
                value={state.pending.answers.length}
              />
            ) : (
              <>
                <p>{t.legacy}</p>
                <button type="button" onClick={start}>
                  {t.full}
                </button>
              </>
            )}
            <p
              id={label}
              className="qp-question"
              lang={language}
              dir="ltr"
              data-placement-question=""
            >
              {question.prompt}
            </p>
            <fieldset className="qp-answers" aria-labelledby={label}>
              {question.options.map((text, i) => (
                <button
                  type="button"
                  key={text}
                  dir="ltr"
                  lang={language}
                  aria-pressed={pick === i}
                  data-placement-option={i}
                  onClick={() => setPick(i)}
                >
                  {text}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={pick === null}
                data-placement-option="unsure"
                onClick={() => setPick(null)}
              >
                {t.skip}
              </button>
            </fieldset>
            <button
              type="button"
              className="qp-main"
              data-placement-next=""
              disabled={pick === undefined}
              onClick={advance}
            >
              {t.next}
            </button>
          </>
        ) : null}
        {result ? (
          <div data-placement-result="" className="qp-result">
            <p className="qp-question" dir="ltr" lang={language}>
              {result.focus.topic}
            </p>
            <p data-placement-level-estimate="">
              {state.completed?.method !== "extended-v1" ? (
                t.legacy
              ) : result.estimatedLevel ? (
                <>
                  <strong>{t.estimate}</strong>{" "}
                  <bdi dir="ltr">{result.estimatedLevel}</bdi>
                </>
              ) : result.mixed ? (
                t.mixed
              ) : (
                t.noBand
              )}
            </p>
            <p>
              {result.graded ? (
                <>
                  {t.score}{" "}
                  <bdi dir="ltr">
                    {number(result.correct)} / {number(result.graded)}
                  </bdi>{" "}
                  ·{" "}
                </>
              ) : null}
              {t.unknown} {number(result.unknown.length)}
            </p>
            <p>{t.caution}</p>
            {result.domains ? (
              <section data-placement-domains="">
                <strong>{t.breakdown}</strong>
                <ul>
                  {result.domains.map((row) => (
                    <li key={row.domain} data-placement-domain={row.domain}>
                      {t.domain[row.domain]}:{" "}
                      <bdi dir="ltr">
                        {number(row.correct)} / {number(row.asked)}
                      </bdi>{" "}
                      · {t.unknown} {number(row.asked - row.known)}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {result.levels ? (
              <details data-placement-levels="">
                <summary>{t.levels}</summary>
                <ul>
                  {result.levels.map((row) => (
                    <li key={row.level}>
                      <bdi dir="ltr">
                        {row.level} {number(row.correct)} / {number(row.asked)}
                      </bdi>{" "}
                      · {row.supported ? t.supported : t.notSupported}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            {/* The optional production step stays separate from the scored choices and the practice link. */}
            <WritingProbe
              key={result.focus.taskId}
              language={language}
              support={support}
              probe={result.focus.probe}
            />
            {result.errors.length ? (
              <div>
                <strong>{t.errors}</strong>
                <ul>
                  {result.errors.map(({ item }) => (
                    <li key={item.prompt} lang={language} dir="ltr">
                      {!item.domain ? (
                        <a href={placementLink(item)}>{item.topic}</a>
                      ) : (
                        <span>
                          {t.domain[item.domain]}: {item.prompt}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <a
              className="qp-main"
              data-placement-practice=""
              href={placementLink(result.focus)}
            >
              {t.practice}
            </a>
            <details>
              <summary>{t.review}</summary>
              {result.rows.map(({ item, pick: answer, hit }) => (
                <div
                  key={item.prompt}
                  className="qp-review"
                  data-placement-answer={
                    answer === null ? "unknown" : hit ? "correct" : "error"
                  }
                >
                  <p dir="ltr" lang={language}>
                    {item.prompt}
                  </p>
                  <p>
                    {t.chosen} ·{" "}
                    {answer === null ? (
                      t.skip
                    ) : (
                      <bdi dir="ltr" lang={language}>
                        {item.options[answer]}
                      </bdi>
                    )}
                  </p>
                  <p>
                    {t.answer} ·{" "}
                    <strong>
                      <bdi dir="ltr" lang={language}>
                        {item.options[item.correct]}
                      </bdi>
                    </strong>
                  </p>
                  <p dir="ltr" lang={language}>
                    {item.why}
                  </p>
                  {support === "fa" ? (
                    <p dir="rtl" lang="fa">
                      {item.whyFa}
                    </p>
                  ) : null}
                </div>
              ))}
            </details>
            <button type="button" data-placement-retry="" onClick={start}>
              {state.completed?.method === "extended-v1" ? t.again : t.full}
            </button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
