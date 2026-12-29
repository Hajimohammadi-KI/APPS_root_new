"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { practiceDay } from "@automaticity/learning-core/automaticity";
import { oralPatterns, type OralLanguage } from "./oral-grammar-bank";
import {
  beginOralSession,
  duePattern,
  finishOralStage,
  getPattern,
  lastCompleted,
  oralPrefix,
  readOralSessions,
  reportedIndependent,
  reportOralResponse,
  requestOralCue,
  writeOralSession,
  type OralAccuracy,
  type OralEase,
  type OralSession,
  type OralStage,
} from "./oral-grammar-model";
import { OralGrammarVoice } from "./oral-grammar-voice";
import "./oral-grammar.css";

const words = {
  en: {
    title: "Speak with grammar from memory · pilot",
    intro:
      "One pattern, one short answer at a time: speak, compare, repeat, then try a different setting. Return for a later review.",
    choose: "Choose one grammar pattern",
    begin: "Start speaking",
    later: "Next suggested review",
    due: "Review due",
    resume: "Resume practice",
    paused: "Practice paused. You can resume here.",
    first: "1/3 · Independent first response",
    repeat: "2/3 · Repeat the same task from memory",
    transfer: "3/3 · Transfer to a different situation",
    delayed: "Delayed recall · start without help",
    fresh: "New prompt in your local practice history.",
    seen: "Previously shown prompt; this is practice, not novel transfer.",
    speak:
      "Say one or two sentences aloud. No countdown. Do not write or read a prepared answer.",
    cue: "Show a grammar cue (assisted)",
    said: "I spoke aloud",
    couldNot: "I could not produce an answer",
    compare:
      "Compare your own spoken sentence with one possible answer. It is not the only correct wording.",
    accuracy: "Did you use the target grammar correctly?",
    ease: "How did speaking feel?",
    used: "I think I used it correctly",
    repair: "I noticed an error or omitted the pattern",
    unsure: "Not sure",
    easy: "I could retrieve the pattern without much effort",
    effort: "I had to search for the form",
    stopped: "I had long pauses or got stuck",
    finish: "Save self-report and continue",
    done: "Session saved",
    independent: "Independent spoken responses (self-reported)",
    rehearsals: "Assisted or repeated spoken responses (self-reported)",
    newSettings: "New-prompt independent responses (self-reported)",
    notProduced: "Unable to produce a spoken answer",
    correct: "Reported correct use (not verified)",
    easeSummary: "Reported easy retrieval (not measured)",
    complete:
      "This is personal practice, not an oral test or a CEFR certificate. Repeating a model is not independent learning evidence.",
    privacy:
      "Microphone use is optional. A recording stays in memory for this task only; it is deleted when you leave, pause, or switch tasks. Nothing is uploaded, transcribed or scored. Only your choices, dates and prompt IDs stay on this device; this history is not paired or backed up.",
    warning:
      "Unable to save or read practice safely. Nothing is overwritten; reload and try again.",
    damaged:
      "Some saved practice records could not be read; they are preserved, not replaced.",
    recent: "Recent sessions",
    finished: "Finished",
    pending: "Unfinished",
    noDue: "No review is due yet.",
    already:
      "You practised this today. Try another pattern or return on the suggested date.",
    pause: "Pause practice",
    review: "Review first",
    chooseAnother: "Choose another pattern",
  },
  de: {
    title: "Grammatik aus dem Gedächtnis sprechen · Pilot",
    intro:
      "Ein Muster, eine kurze Antwort nach der anderen: sprechen, vergleichen, wiederholen und in einer neuen Situation nutzen. Später erneut abrufen.",
    choose: "Ein Grammatikmuster wählen",
    begin: "Sprechen beginnen",
    later: "Nächste empfohlene Wiederholung",
    due: "Wiederholung fällig",
    resume: "Übung fortsetzen",
    paused: "Die Übung ist pausiert. Du kannst sie hier fortsetzen.",
    first: "1/3 · Selbstständige erste Antwort",
    repeat: "2/3 · Dieselbe Aufgabe aus dem Gedächtnis wiederholen",
    transfer: "3/3 · Transfer in eine andere Situation",
    delayed: "Verzögerter Abruf · ohne Hilfe beginnen",
    fresh: "Neue Aufgabe in deiner lokalen Übungshistorie.",
    seen: "Bereits gezeigte Aufgabe; dies ist Übung, kein neuer Transfer.",
    speak:
      "Sprich ein bis zwei Sätze laut. Ohne Countdown. Schreibe nichts auf und lies keine vorbereitete Antwort ab.",
    cue: "Grammatikhinweis zeigen (mit Hilfe)",
    said: "Ich habe laut gesprochen",
    couldNot: "Ich konnte nicht antworten",
    compare:
      "Vergleiche deinen gesprochenen Satz mit einer möglichen Antwort. Auch andere Formulierungen können richtig sein.",
    accuracy: "Hast du das Zielmuster richtig verwendet?",
    ease: "Wie hat sich das Sprechen angefühlt?",
    used: "Ich habe es vermutlich richtig verwendet",
    repair: "Ich bemerkte einen Fehler oder ließ das Muster aus",
    unsure: "Nicht sicher",
    easy: "Der Abruf gelang ohne große Mühe",
    effort: "Ich musste nach der Form suchen",
    stopped: "Ich hatte lange Pausen oder kam nicht weiter",
    finish: "Selbsteinschätzung speichern und weiter",
    done: "Übung gespeichert",
    independent: "Selbstständige gesprochene Antworten (Selbstauskunft)",
    rehearsals:
      "Gesprochene Wiederholung oder Antwort mit Hilfe (Selbstauskunft)",
    newSettings: "Selbstständige Antworten auf neue Aufgaben (Selbstauskunft)",
    notProduced: "Keine gesprochene Antwort möglich",
    correct: "Als korrekt eingeschätzt (nicht geprüft)",
    easeSummary: "Als mühelos eingeschätzt (nicht gemessen)",
    complete:
      "Dies ist eine persönliche Übung, kein mündlicher Test und kein CEFR-Nachweis. Das Wiederholen eines Musters ist kein selbstständiger Lernnachweis.",
    privacy:
      "Das Mikrofon ist optional. Die Aufnahme bleibt nur für diese Aufgabe im Arbeitsspeicher und wird beim Verlassen, Pausieren oder Aufgabenwechsel gelöscht. Kein Upload, keine Transkription oder Benotung. Nur deine Auswahl, Datum und Aufgaben-ID bleiben auf diesem Gerät; der Verlauf wird nicht gekoppelt oder gesichert.",
    warning:
      "Die Übung konnte nicht sicher gelesen oder gespeichert werden. Nichts wird überschrieben; lade die Seite neu.",
    damaged:
      "Einige Übungsdaten sind nicht lesbar; sie bleiben erhalten und werden nicht ersetzt.",
    recent: "Letzte Übungen",
    finished: "Abgeschlossen",
    pending: "Offen",
    noDue: "Noch keine Wiederholung fällig.",
    already:
      "Du hast dieses Muster heute geübt. Wähle ein anderes Muster oder komm am empfohlenen Tag zurück.",
    pause: "Übung pausieren",
    review: "Zuerst wiederholen",
    chooseAnother: "Anderes Muster wählen",
  },
};
const fa = {
  title: "تمرین خودکارسازی گرامر هنگام صحبت کردن (آزمایشی)",
  intro:
    "هر بار فقط یک ساختار: از حافظه بگو، با نمونه مقایسه کن، دوباره بگو، در موقعیت تازه به کار ببر و بعداً مرور کن.",
  choose: "یک ساختار گرامری انتخاب کن",
  begin: "شروع گفتار",
  later: "مرور پیشنهادی بعدی",
  due: "نوبت مرور",
  resume: "ادامهٔ تمرین",
  paused: "تمرین متوقف شده است؛ همین‌جا ادامه بده.",
  first: "۱ از ۳: پاسخ مستقل اول",
  repeat: "۲ از ۳: همان پاسخ را از حافظه دوباره بساز",
  transfer: "۳ از ۳: استفاده در موقعیت متفاوت",
  delayed: "بازیابی با فاصله: ابتدا بدون کمک",
  fresh: "این پرسش قبلاً در تاریخچهٔ محلی نمایش داده نشده.",
  seen: "این پرسش قبلاً نمایش داده شده؛ تمرین است، نه انتقال به موقعیت کاملاً تازه.",
  speak:
    "یک یا دو جمله با صدای بلند بگو؛ بدون زمان‌شمار اجباری، بدون نوشتن یا خواندن پاسخ آماده.",
  cue: "نمایش سرنخ گرامری (با کمک)",
  said: "با صدای بلند گفتم",
  couldNot: "نتوانستم پاسخ بگویم",
  compare: "جمله‌ات را با یک نمونه مقایسه کن؛ پاسخ‌های درست دیگری هم ممکن‌اند.",
  accuracy: "به نظرت ساختار هدف را درست به کار بردی؟",
  ease: "صحبت کردن برایت چطور بود؟",
  used: "فکر می‌کنم درست استفاده کردم",
  repair: "خطا داشتم یا ساختار را به کار نبردم",
  unsure: "مطمئن نیستم",
  easy: "بدون تلاش زیاد ساختار یادم آمد",
  effort: "برای به‌خاطر آوردن ساختار تلاش کردم",
  stopped: "مکث طولانی داشتم یا نتوانستم ادامه بدهم",
  finish: "ثبت خودارزیابی و ادامه",
  done: "تمرین ذخیره شد",
  independent: "پاسخ گفتاری مستقل (خوداظهاری)",
  rehearsals: "پاسخ گفتاری با کمک یا تکرار (خوداظهاری)",
  newSettings: "پاسخ مستقل به پرسش تازه (خوداظهاری)",
  notProduced: "پاسخ گفتاری تولید نشد",
  correct: "کاربرد درست به نظر زبان‌آموز (تأیید نشده)",
  easeSummary: "بازیابی آسان به نظر زبان‌آموز (اندازه‌گیری نشده)",
  complete:
    "این یک تمرین شخصی است؛ آزمون گفتار یا مدرک CEFR نیست. تکرار نمونه، شاهد یادگیری مستقل نیست.",
  privacy:
    "میکروفون اختیاری است. صدا فقط در حافظهٔ موقت همین تمرین می‌ماند و با ترک، توقف یا تغییر تمرین حذف می‌شود. هیچ ارسال، رونویسی یا نمره‌دهی انجام نمی‌شود. فقط انتخاب‌ها، تاریخ و شناسهٔ پرسش در دستگاه می‌ماند؛ تاریخچه همگام یا پشتیبان‌گیری نمی‌شود.",
  warning:
    "خواندن یا ذخیرهٔ امن ممکن نبود. داده‌ها جایگزین نمی‌شوند؛ صفحه را دوباره بارگذاری کن.",
  damaged:
    "برخی داده‌های قبلی قابل خواندن نیستند؛ محفوظ می‌مانند و جایگزین نمی‌شوند.",
  recent: "تمرین‌های اخیر",
  finished: "پایان‌یافته",
  pending: "ناتمام",
  noDue: "هنوز نوبت مرور نرسیده.",
  already:
    "امروز این ساختار را تمرین کرده‌ای. ساختار دیگری انتخاب کن یا در تاریخ پیشنهادی برگرد.",
  pause: "توقف تمرین",
  review: "ابتدا مرور کن",
  chooseAnother: "انتخاب ساختار دیگر",
};
type Label = keyof typeof fa;
export function OralGrammar({
  language,
  day,
}: {
  language: OralLanguage;
  day: string;
}) {
  const t = words[language];
  const [history, setHistory] = useState<OralSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [damaged, setDamaged] = useState(0);
  const [accuracy, setAccuracy] = useState<OralAccuracy | null>(null);
  const [ease, setEase] = useState<OralEase | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const panel = useRef<HTMLDetailsElement>(null);
  const writing = useRef(false);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => {
    const next = readOralSessions(localStorage, language);
    setHistory(next.sessions);
    setDamaged(next.damaged);
    setReady(true);
    return next.sessions;
  }, [language]);
  useEffect(() => {
    const update = () => {
      try {
        refresh();
        setError(false);
      } catch {
        setError(true);
      }
    };
    update();
    const openFromLink = () => {
      if (location.hash === "#oral-grammar" && panel.current) {
        panel.current.open = true;
        panel.current.scrollIntoView({ block: "start" });
      }
    };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(oralPrefix(language)))
        update();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
      window.removeEventListener("hashchange", openFromLink);
    };
    // Den Browserspeicher erst nach dem Einhängen der Komponente lesen.
  }, [language, refresh]);
  const active = history.find((s) => s.id === activeId) ?? null;
  const due = duePattern(history, language, day);
  const choice = selected || due?.id || oralPatterns[language][0].id;
  const previous = lastCompleted(history, choice);
  const completedToday = previous?.completedDay === day;
  const pending = history.filter((s) => s.current !== null);
  const bi = (label: Label) => (
    <>
      <span>{t[label]}</span>
      <span className="oral-fa" lang="fa" dir="rtl">
        {fa[label]}
      </span>
    </>
  );
  function focus() {
    setFocusRequest((request) => request + 1);
  }
  // Erst nach dem React-Commit auf die neue Überschrift wechseln. Ein
  // früher Animationsframe kann noch auf die vorherige Aufgabe zeigen.
  useEffect(() => {
    if (!focusRequest) return;
    const target = heading.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }, [focusRequest]);
  async function saveOrdered(action: () => void) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      if (navigator.locks?.request)
        await navigator.locks.request(oralPrefix(language), action);
      else action(); // Ältere Browser vergleichen vor dem Schreiben und prüfen danach.
      setError(false);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  function begin() {
    void saveOrdered(() => {
      const current = refresh();
      const same = current.find((s) => s.pattern === choice && s.current);
      if (same) {
        setActiveId(same.id);
        setAccuracy(null);
        setEase(null);
        focus();
        return;
      }
      // Das Datum erst unter der Schreibsperre lesen: der Tageswechsel kann
      // zwischen dem letzten UI-Refresh und dem Klick liegen.
      const savedDay = practiceDay(new Date().toISOString());
      if (lastCompleted(current, choice)?.completedDay === savedDay) return;
      const next = beginOralSession(
        language,
        choice,
        savedDay,
        crypto.randomUUID(),
        current,
      );
      writeOralSession(localStorage, null, next);
      refresh();
      setActiveId(next.id);
      setAccuracy(null);
      setEase(null);
      setError(false);
      focus();
    });
  }
  function change(fn: (s: OralSession, all: OralSession[]) => OralSession) {
    if (!active) return;
    void saveOrdered(() => {
      const all = refresh();
      const next = fn(active, all);
      writeOralSession(localStorage, active, next);
      refresh();
      setError(false);
      setAccuracy(null);
      setEase(null);
      focus();
    });
  }
  function selectResume(s: OralSession) {
    setActiveId(s.id);
    setAccuracy(null);
    setEase(null);
    focus();
  }
  const stage = active?.current;
  // Andere Tabs können die Phase ändern. Selbstauskunft nicht in eine neue Aufgabe übernehmen.
  useEffect(() => {
    setAccuracy(null);
    setEase(null);
  }, [activeId, stage?.stage, stage?.prompt, stage?.spoken]);
  const pattern = active ? getPattern(language, active.pattern) : null;
  const prompt = stage && pattern ? pattern.prompts[stage.prompt] : null;
  const report = active?.attempts ?? [];
  const count = (predicate: (a: (typeof report)[number]) => boolean) =>
    report.filter(predicate).length;
  return (
    <details
      ref={panel}
      className="dc-card oral-grammar"
      data-oral-grammar=""
      id="oral-grammar"
    >
      <summary>
        <span>{bi("title")}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <p>{bi("intro")}</p>
      <p className="oral-note">{bi("privacy")}</p>
      {error ? <p role="alert">{bi("warning")}</p> : null}
      {damaged ? (
        <p role="status">
          {bi("damaged")} ({damaged})
        </p>
      ) : null}
      {!ready ? null : !active ? (
        <div className="oral-body">
          <h3 ref={heading} tabIndex={-1}>
            {bi("choose")}
          </h3>
          {due ? (
            <div className="oral-due">
              <strong>
                {bi("due")}: {due.title}
              </strong>
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelected(due.id)}
              >
                {bi("review")}
              </button>
            </div>
          ) : (
            <p>{bi("noDue")}</p>
          )}
          {pending.map((s) => (
            <div key={s.id} className="oral-row">
              <span>{getPattern(language, s.pattern).title}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => selectResume(s)}
              >
                {bi("resume")}
              </button>
            </div>
          ))}
          <label htmlFor="oral-pattern">{bi("choose")}</label>
          <select
            id="oral-pattern"
            data-oral-pattern=""
            disabled={busy}
            value={choice}
            onChange={(event) => setSelected(event.target.value)}
          >
            {oralPatterns[language].map((p) => (
              <option key={p.id} value={p.id}>
                {p.band} · {p.title} · {p.titleFa}
              </option>
            ))}
          </select>
          {previous?.nextReview ? (
            <p>
              {bi("later")}:{" "}
              <time dateTime={previous.nextReview}>{previous.nextReview}</time>
            </p>
          ) : null}
          {completedToday && !pending.some((s) => s.pattern === choice) ? (
            <p>{bi("already")}</p>
          ) : (
            <button
              className="dc-main"
              type="button"
              data-oral-start=""
              disabled={busy}
              onClick={begin}
            >
              {bi("begin")}
            </button>
          )}
          {history.length ? (
            <details className="oral-history">
              <summary>{bi("recent")}</summary>
              <ul>
                {[...history]
                  .sort((a, b) => b.day.localeCompare(a.day))
                  .slice(0, 12)
                  .map((s) => (
                    <li key={s.id}>
                      <time dateTime={s.day}>{s.day}</time> ·{" "}
                      {getPattern(language, s.pattern).title} ·{" "}
                      {s.completedDay ? t.finished : t.pending}{" "}
                      {s.nextReview ? ` · ${t.later}: ${s.nextReview}` : ""}
                    </li>
                  ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : stage && pattern && prompt ? (
        <section
          className="oral-body"
          data-oral-stage={stage.stage}
          aria-labelledby="oral-stage"
        >
          <div className="oral-row">
            <strong>{pattern.title}</strong>
            <span lang="fa" dir="rtl">
              {pattern.titleFa}
            </span>
          </div>
          <h3 id="oral-stage" data-oral-heading="" ref={heading} tabIndex={-1}>
            {bi(stage.stage as OralStage)}
          </h3>
          <div className="oral-prompt">
            <p>{prompt.prompt}</p>
            <p lang="fa" dir="rtl">
              {prompt.fa}
            </p>
          </div>
          {stage.stage !== "repeat" ? (
            <p className="oral-note">{bi(stage.fresh ? "fresh" : "seen")}</p>
          ) : null}
          <OralGrammarVoice
            key={`${active.id}:${stage.stage}:${stage.prompt}`}
            language={language}
            spoken={stage.spoken}
          />
          {stage.spoken === null ? (
            <>
              <p>{bi("speak")}</p>
              {stage.assisted ? (
                <div className="oral-cue" data-oral-cue-content="">
                  <p>{pattern.cue}</p>
                  <p lang="fa" dir="rtl">
                    {pattern.cueFa}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  data-oral-cue=""
                  disabled={busy}
                  onClick={() => change((s) => requestOralCue(s))}
                >
                  {bi("cue")}
                </button>
              )}
              <div className="oral-actions">
                <button
                  type="button"
                  className="dc-main"
                  data-oral-spoken=""
                  disabled={busy}
                  onClick={() => change((s) => reportOralResponse(s, true))}
                >
                  {bi("said")}
                </button>
                <button
                  type="button"
                  data-oral-unable=""
                  disabled={busy}
                  onClick={() => change((s) => reportOralResponse(s, false))}
                >
                  {bi("couldNot")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>{bi("compare")}</p>
              <div className="oral-cue" data-oral-model="">
                <p>{prompt.model}</p>
                <p>{pattern.cue}</p>
                <p lang="fa" dir="rtl">
                  {pattern.cueFa}
                </p>
              </div>
              {stage.spoken ? (
                <>
                  <fieldset>
                    <legend>{bi("accuracy")}</legend>
                    {(["used", "repair", "unsure"] as const).map((value) => (
                      <label key={value} className="oral-radio">
                        <input
                          type="radio"
                          name="oral-accuracy"
                          value={value}
                          checked={accuracy === value}
                          onChange={() => setAccuracy(value)}
                        />
                        <span>{bi(value)}</span>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend>{bi("ease")}</legend>
                    {(["easy", "effort", "stopped", "unsure"] as const).map(
                      (value) => (
                        <label key={value} className="oral-radio">
                          <input
                            type="radio"
                            name="oral-ease"
                            value={value}
                            checked={ease === value}
                            onChange={() => setEase(value)}
                          />
                          <span>{bi(value)}</span>
                        </label>
                      ),
                    )}
                  </fieldset>
                </>
              ) : (
                <p>{bi("notProduced")}</p>
              )}
              <button
                data-oral-save=""
                type="button"
                className="dc-main"
                disabled={busy || (stage.spoken && (!accuracy || !ease))}
                onClick={() =>
                  change((s, all) =>
                    finishOralStage(
                      s,
                      stage.spoken ? accuracy : null,
                      stage.spoken ? ease : null,
                      // Auch die letzte Antwort kann kurz nach Mitternacht erfolgen.
                      practiceDay(new Date().toISOString()),
                      all,
                    ),
                  )
                }
              >
                {bi("finish")}
              </button>
            </>
          )}
          <button
            type="button"
            data-oral-pause=""
            disabled={busy}
            onClick={() => {
              setActiveId(null);
              setAccuracy(null);
              setEase(null);
              focus();
            }}
          >
            {bi("pause")}
          </button>
        </section>
      ) : (
        <section className="oral-body" data-oral-complete="">
          <h3 ref={heading} tabIndex={-1}>
            {bi("done")}
          </h3>
          <dl className="oral-summary">
            <dt>{bi("independent")}</dt>
            <dd>{count(reportedIndependent)}</dd>
            <dt>{bi("rehearsals")}</dt>
            <dd>{count((a) => a.spoken && !reportedIndependent(a))}</dd>
            <dt>{bi("newSettings")}</dt>
            <dd>
              {count(
                (a) =>
                  reportedIndependent(a) &&
                  a.fresh &&
                  (a.stage === "transfer" || a.stage === "delayed"),
              )}
            </dd>
            <dt>{bi("notProduced")}</dt>
            <dd>{count((a) => !a.spoken)}</dd>
            <dt>{bi("correct")}</dt>
            <dd>
              {count((a) => a.spoken && a.accuracy === "used")} /{" "}
              {count((a) => a.spoken)}
            </dd>
            <dt>{bi("easeSummary")}</dt>
            <dd>
              {count((a) => a.spoken && a.ease === "easy")} /{" "}
              {count((a) => a.spoken)}
            </dd>
          </dl>
          {active.nextReview ? (
            <p>
              <strong>{bi("later")}:</strong>{" "}
              <time dateTime={active.nextReview}>{active.nextReview}</time>
            </p>
          ) : null}
          <p className="oral-note">{bi("complete")}</p>
          <button
            className="dc-main"
            type="button"
            onClick={() => {
              setActiveId(null);
              focus();
            }}
          >
            {bi("chooseAnother")}
          </button>
        </section>
      )}
    </details>
  );
}
