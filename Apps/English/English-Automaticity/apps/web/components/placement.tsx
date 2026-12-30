"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ListChecks } from "lucide-react";
import {
  coachSentence,
  placementKey,
  withPlacementLock,
  placementLink,
  placementResult,
  placementStep,
  readPlacement,
  savePlacementWithHistory,
  recoverPlacementCompletion,
  readPlacementHistory,
  placementAttemptPrefix,
  type PlacementAttempt,
  readSupportLanguage,
  type Language,
  type PlacementRound,
  type PlacementState,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import "./placement.css";

// Ein Erkennungsergebnis allein belegt keine Sprachproduktion. Biete eine kurze,
// ausdrücklich unbewertete Aufgabe in der gewählten Hilfssprache an.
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
      "Your answer was not saved. The test has not advanced. Try saving again or pause and reopen it.",
    conflict:
      "Another tab advanced the test. Your previous selection was not counted. The saved question is now open; choose an answer again.",
    recovered:
      "Your previously recorded final result was recovered. It is listed only once in your history.",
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
      "Deine Antwort wurde nicht gespeichert. Der Test ist nicht weitergegangen. Versuche es erneut oder öffne den Test nach einer Pause wieder.",
    conflict:
      "Ein anderer Tab hat den Test fortgesetzt. Deine vorherige Auswahl wurde nicht gewertet. Die gespeicherte Frage ist jetzt geöffnet; wähle erneut eine Antwort.",
    recovered:
      "Dein bereits archiviertes Ergebnis wurde wiederhergestellt. Es erscheint nur einmal im Verlauf.",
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
      "پاسخ ذخیره نشد و آزمون جلو نرفت. دوباره تلاش کن یا آزمون را ببند و باز کن.",
    conflict:
      "آزمون در زبانهٔ دیگری جلو رفته است. انتخاب قبلی تو ثبت نشد. سؤال ذخیره‌شده باز شده؛ دوباره پاسخ را انتخاب کن.",
    recovered:
      "نتیجهٔ نهایی که قبلاً ثبت شده بود بازیابی شد و فقط یک بار در تاریخچه دیده می‌شود.",
  },
} as const;

const historyCopy = {
  en: {
    title: "Placement history",
    dateUnknown:
      "Earlier check — original date and revision unknown; reconstructed from saved answers",
    provisional: "Provisional practice level",
    noEstimate: "No reliable estimate",
    version: "Scoring version",
    comparison:
      "Adaptive checks may ask different questions. Scores are not directly comparable or a certified CEFR level.",
    unavailable:
      "Some saved history could not be read; those records were left untouched.",
    empty: "No completed check yet.",
  },
  de: {
    title: "Einstufungsverlauf",
    dateUnknown:
      "Früherer Check — ursprüngliches Datum und Testversion unbekannt; aus gespeicherten Antworten rekonstruiert",
    provisional: "Vorläufiges Übungsniveau",
    noEstimate: "Keine verlässliche Schätzung",
    version: "Testversion",
    comparison:
      "Adaptive Checks können unterschiedliche Fragen enthalten. Ergebnisse sind nicht direkt vergleichbar und kein zertifiziertes CEFR-Niveau.",
    unavailable:
      "Einige gespeicherte Ergebnisse sind nicht lesbar; sie wurden nicht verändert.",
    empty: "Noch kein abgeschlossener Check.",
  },
  fa: {
    title: "تاریخچهٔ تعیین سطح",
    dateUnknown:
      "آزمون قبلی — تاریخ و نسخهٔ اصلی نامعلوم؛ بازسازی از پاسخ‌های ذخیره‌شده",
    provisional: "سطح پیشنهادی تمرین (موقت)",
    noEstimate: "تخمین قابل اتکا نیست",
    version: "نسخهٔ آزمون",
    comparison:
      "آزمون‌های تطبیقی ممکن است سؤال‌های متفاوتی داشته باشند. نمره‌ها مستقیماً قابل مقایسه نیستند و مدرک رسمی CEFR محسوب نمی‌شوند.",
    unavailable:
      "بعضی نتیجه‌های ذخیره‌شده خوانده نشدند؛ داده‌ها دست‌نخورده باقی ماندند.",
    empty: "هنوز آزمونی تکمیل نشده است.",
  },
} as const;
function PlacementHistory({
  attempts,
  invalid,
  support,
}: Readonly<{
  attempts: PlacementAttempt[];
  invalid: number;
  support: SupportLanguage;
}>) {
  const t = historyCopy[support],
    w = words[support];
  const n = (value: number) => value.toLocaleString(support);
  return (
    <section data-placement-history="" className="qp-history">
      <p>{t.comparison}</p>
      {invalid > 0 ? <p role="status">{t.unavailable}</p> : null}
      {!attempts.length ? <p>{t.empty}</p> : null}
      <ol>
        {attempts.map((row) => (
          <li data-placement-history-row="" key={row.id}>
            <h3>
              {row.completedAt ? (
                <time dateTime={row.completedAt}>
                  {new Intl.DateTimeFormat(support, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(row.completedAt))}
                </time>
              ) : (
                t.dateUnknown
              )}
            </h3>
            <p>
              {row.summary.estimatedLevel ? (
                <>
                  {t.provisional}:{" "}
                  <bdi dir="ltr">{row.summary.estimatedLevel}</bdi>
                </>
              ) : (
                t.noEstimate
              )}
            </p>
            <p>
              {w.score}:{" "}
              <bdi dir="ltr">
                {n(row.summary.correct)} / {n(row.summary.asked)}
              </bdi>{" "}
              · {w.unknown}: {n(row.summary.unknown)}
            </p>
            {row.summary.domains.length > 0 ? (
              <ul>
                {row.summary.domains.map((domain) => (
                  <li key={domain.domain}>
                    {w.domain[domain.domain]}:{" "}
                    <bdi dir="ltr">
                      {n(domain.correct)} / {n(domain.asked)}
                    </bdi>{" "}
                    · {w.unknown}: {n(domain.asked - domain.known)}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="qp-history-version">
              {t.version}: <bdi dir="ltr">{row.scoringVersion}</bdi>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Freiwillige Selbstauskunft mit festen Antwortoptionen, getrennt von der Bewertung und ohne Übertragung.
const surveyOptions = {
  goal: ["study", "work", "exam", "daily", "other"],
  minutes: ["5", "10", "15", "20", "30"],
  focus: [
    "grammar",
    "vocabulary",
    "reading",
    "writing",
    "listening",
    "speaking",
  ],
  canDo: ["independent", "assisted", "notyet"],
  clarity: ["clear", "partly", "unclear", "notused"],
  difficulty: ["easy", "appropriate", "hard", "notused"],
  meaning: ["yes", "no", "unsure", "notused"],
} as const;
type SurveyField = keyof typeof surveyOptions;
type SurveyAnswers = Partial<Record<SurveyField, string>>;
const surveyCopy = {
  en: {
    title: "Your learning needs & feedback",
    intro:
      "Optional questions to help you plan practice and reflect on its quality. Your choices are saved only on this device and never change your placement result.",
    goal: "Why are you learning?",
    minutes: "How many minutes can you practise each day?",
    focus: "Which skill needs the most help?",
    canDo:
      "Can you describe your day in the target language without a translator?",
    clarity: "Was the app's feedback clear?",
    difficulty: "How difficult were the exercises?",
    meaning: "Has feedback changed the meaning you intended?",
    choose: "Choose or skip",
    save: "Save my answers",
    saved: "Saved on this device.",
    failed: "Could not save your answers.",
    suggest: "Your next step",
    coach: "Continue with a practice plan",
    studio: "Practise in the Studio",
    review:
      "If an exercise or correction is wrong, use the comment form on a checked answer to report it with your explicit consent.",
    labels: {
      study: "Study",
      work: "Work",
      exam: "Exam",
      daily: "Daily life",
      other: "Other",
      grammar: "Grammar",
      vocabulary: "Vocabulary",
      reading: "Reading",
      writing: "Writing",
      listening: "Listening",
      speaking: "Speaking",
      independent: "Independently",
      assisted: "With some help",
      notyet: "Not yet",
      clear: "Clear",
      partly: "Partly clear",
      unclear: "Unclear",
      notused: "Not used yet",
      easy: "Too easy",
      appropriate: "About right",
      hard: "Too hard",
      yes: "Yes",
      no: "No",
      unsure: "Not sure",
    },
  },
  de: {
    title: "Deine Lernziele & Rückmeldung",
    intro:
      "Freiwillige Fragen für deinen Lernplan und zur Qualität der Übungen. Deine Antworten bleiben auf diesem Gerät und ändern dein Einstufungsergebnis nicht.",
    goal: "Warum lernst du?",
    minutes: "Wie viele Minuten kannst du täglich üben?",
    focus: "Welche Fertigkeit braucht am meisten Hilfe?",
    canDo:
      "Kannst du deinen Tag in der Zielsprache ohne Übersetzer beschreiben?",
    clarity: "War die Rückmeldung der App verständlich?",
    difficulty: "Wie schwierig waren die Übungen?",
    meaning: "Hat eine Korrektur deine beabsichtigte Bedeutung verändert?",
    choose: "Auswählen oder überspringen",
    save: "Antworten speichern",
    saved: "Auf diesem Gerät gespeichert.",
    failed: "Speichern nicht möglich.",
    suggest: "Dein nächster Schritt",
    coach: "Mit dem Übungsplan weitermachen",
    studio: "Im Studio üben",
    review:
      "Melde fehlerhafte Aufgaben oder Korrekturen bei einer geprüften Antwort über die Kommentarfunktion mit ausdrücklicher Einwilligung.",
    labels: {
      study: "Studium",
      work: "Beruf",
      exam: "Prüfung",
      daily: "Alltag",
      other: "Sonstiges",
      grammar: "Grammatik",
      vocabulary: "Wortschatz",
      reading: "Lesen",
      writing: "Schreiben",
      listening: "Hören",
      speaking: "Sprechen",
      independent: "Selbstständig",
      assisted: "Mit etwas Hilfe",
      notyet: "Noch nicht",
      clear: "Verständlich",
      partly: "Teilweise verständlich",
      unclear: "Unverständlich",
      notused: "Noch nicht benutzt",
      easy: "Zu leicht",
      appropriate: "Passend",
      hard: "Zu schwierig",
      yes: "Ja",
      no: "Nein",
      unsure: "Nicht sicher",
    },
  },
  fa: {
    title: "نیازهای یادگیری و نظر شما",
    intro:
      "این پرسش‌ها اختیاری‌اند و به انتخاب مسیر تمرین و بررسی کیفیت کمک می‌کنند. پاسخ‌ها فقط روی این دستگاه می‌مانند و نمرهٔ تعیین سطح را تغییر نمی‌دهند.",
    goal: "چرا زبان یاد می‌گیری؟",
    minutes: "روزانه چند دقیقه می‌توانی تمرین کنی؟",
    focus: "در کدام مهارت بیشتر به کمک نیاز داری؟",
    canDo: "آیا می‌توانی روزت را به زبان هدف بدون مترجم توضیح دهی؟",
    clarity: "آیا بازخورد برنامه روشن بود؟",
    difficulty: "تمرین‌ها چقدر دشوار بودند؟",
    meaning: "آیا بازخورد برنامه معنی مورد نظر تو را تغییر داده است؟",
    choose: "انتخاب کن یا رد شو",
    save: "ذخیرهٔ پاسخ‌ها",
    saved: "روی این دستگاه ذخیره شد.",
    failed: "ذخیرهٔ پاسخ‌ها ممکن نبود.",
    suggest: "گام پیشنهادی",
    coach: "ادامهٔ برنامهٔ تمرین",
    studio: "تمرین در استودیو",
    review:
      "اگر تمرین یا تصحیح اشتباه است، در فرم نظرِ پاسخ بررسی‌شده، با رضایت صریح آن را گزارش کن.",
    labels: {
      study: "تحصیل",
      work: "کار",
      exam: "امتحان",
      daily: "زندگی روزمره",
      other: "سایر",
      grammar: "گرامر",
      vocabulary: "واژگان",
      reading: "خواندن",
      writing: "نوشتن",
      listening: "شنیدن",
      speaking: "صحبت کردن",
      independent: "مستقل",
      assisted: "با کمی کمک",
      notyet: "هنوز نه",
      clear: "روشن",
      partly: "تا حدی روشن",
      unclear: "نامفهوم",
      notused: "هنوز استفاده نکرده‌ام",
      easy: "خیلی آسان",
      appropriate: "مناسب",
      hard: "خیلی دشوار",
      yes: "بله",
      no: "خیر",
      unsure: "مطمئن نیستم",
    },
  },
} as const;
function LearningSurvey({
  language,
  support,
}: Readonly<{ language: Language; support: SupportLanguage }>) {
  const t = surveyCopy[support];
  const key = `automaticity:v2:${language}:learning-survey`;
  const [values, setValues] = useState<SurveyAnswers>({});
  const [message, setMessage] = useState<"saved" | "failed" | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = useRef(new Set<SurveyField>());
  const pending = useRef(false);
  function readLatest(): SurveyAnswers {
    const bytes = localStorage.getItem(key);
    if (bytes === null) return {};
    const raw = JSON.parse(bytes);
    if (
      raw?.version !== 1 ||
      raw.language !== language ||
      !raw.answers ||
      typeof raw.answers !== "object" ||
      Array.isArray(raw.answers)
    ) {
      throw Error("Unreadable learning survey");
    }
    const valid: SurveyAnswers = {};
    for (const [field, value] of Object.entries(raw.answers)) {
      if (
        !Object.hasOwn(surveyOptions, field) ||
        typeof value !== "string" ||
        !(surveyOptions[field as SurveyField] as readonly string[]).includes(
          value,
        )
      ) {
        throw Error("Unreadable learning survey answer");
      }
      valid[field as SurveyField] = value;
    }
    return valid;
  }
  useEffect(() => {
    const refresh = () => {
      try {
        const latest = readLatest();
        setValues((old) => {
          const next = { ...latest };
          for (const field of dirty.current) {
            if (old[field]) next[field] = old[field];
            else delete next[field];
          }
          return next;
        });
      } catch {
        setMessage("failed");
      }
    };
    refresh();
    const changed = (event: StorageEvent) => {
      if (event.key === key || event.key === null) refresh();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
    // Der Speicherschlüssel enthält die Sprache. Ungespeicherte Eingaben bleiben bei Änderungen anderer Tabs erhalten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const label = (value: string) =>
    t.labels[value as keyof typeof t.labels] ??
    Number(value).toLocaleString(support);
  const save = async () => {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      const changed = [...dirty.current];
      const snapshot = { ...values };
      const merge = () => {
        const latest = readLatest();
        for (const field of changed) {
          if (snapshot[field]) latest[field] = snapshot[field];
          else delete latest[field];
        }
        if (changed.length) {
          const bytes = JSON.stringify({
            version: 1,
            language,
            at: new Date().toISOString(),
            answers: latest,
          });
          localStorage.setItem(key, bytes);
          if (localStorage.getItem(key) !== bytes) throw Error("not saved");
        }
        return latest;
      };
      const saved = await withPlacementLock(key, merge);
      dirty.current.clear();
      setValues(saved);
      setMessage("saved");
    } catch {
      setMessage("failed");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  return (
    <section data-placement-survey="" className="qp-survey">
      <p>{t.intro}</p>
      {(Object.keys(surveyOptions) as SurveyField[]).map((field) => (
        <label key={field}>
          {t[field]}
          <select
            data-survey-field={field}
            disabled={saving}
            value={values[field] ?? ""}
            onChange={(event) => {
              const value = event.currentTarget.value;
              dirty.current.add(field);
              setValues((old) => {
                const next = { ...old };
                if (value) next[field] = value;
                else delete next[field];
                return next;
              });
              setMessage(null);
            }}
          >
            <option value="">{t.choose}</option>
            {surveyOptions[field].map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button
        className="qp-main"
        type="button"
        data-survey-save=""
        disabled={saving}
        onClick={() => void save()}
      >
        {t.save}
      </button>
      {message ? (
        <p role="status" data-survey-status={message}>
          {t[message]}
        </p>
      ) : null}
      {values.focus || values.goal || values.minutes ? (
        <p>
          {t.suggest}: {values.goal ? label(values.goal) : ""}{" "}
          {values.focus ? `· ${label(values.focus)}` : ""}{" "}
          {values.minutes ? `· ${label(values.minutes)}` : ""}.{" "}
          <a
            href={
              values.focus === "speaking" || values.focus === "writing"
                ? "/studio"
                : "/coach"
            }
          >
            {values.focus === "speaking" || values.focus === "writing"
              ? t.studio
              : t.coach}
          </a>
        </p>
      ) : null}
      <p>{t.review}</p>
    </section>
  );
}
// Den Entwurf nicht in das synchronisierte Einstufungsschema aufnehmen. Eine neue Frage
// erzeugt diese Komponente erneut; alter Text kann die nächste Musterantwort nicht freigeben.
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
  // Vor der Musterantwort den Mindestaufwand des Coaches für Schreibaufgaben prüfen.
  // Die Prüfung erkennt nur Platzhalter und bewertet den Text nicht.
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
  const [conflict, setConflict] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [history, setHistory] = useState<{
    attempts: PlacementAttempt[];
    invalid: number;
  }>({ attempts: [], invalid: 0 });
  const [view, setView] = useState<"test" | "history" | "survey">("test");
  const [pick, setPick] = useState<number | null>();
  const dialog = useRef<HTMLDialogElement>(null);
  const entryButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const heading = useId();
  const label = useId();

  useEffect(() => {
    const refresh = () => {
      setSupport(readSupportLanguage(language));
      try {
        const current = readPlacement(localStorage, language);
        setHistory(
          readPlacementHistory(localStorage, language, current.completed),
        );
        // Ein geöffneter Test behält seinen Entwurf; der unveränderliche Verlauf wird live aktualisiert.
        if (dialog.current?.open) return;
        setState(current);
        setPick(undefined);
        setConflict(false);
        setRecovered(false);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    const changed = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === placementKey(language) ||
        e.key.startsWith(placementAttemptPrefix(language))
      )
        refresh();
    };
    const placementDialog = dialog.current;
    placementDialog?.addEventListener("close", refresh);
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", changed);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      placementDialog?.removeEventListener("close", refresh);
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
  async function write(value: PlacementState, focus = true) {
    // Doppelclick und parallele Tabs duerfen keine ungespeicherten
    // Antworten als Fortschritt anzeigen. Erst speichern, dann weiterschalten.
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    function synchronize(current: PlacementState) {
      setState(current);
      setHistory(
        readPlacementHistory(localStorage, language, current.completed),
      );
      setConflict(true);
      setRecovered(false);
      setFailed(false);
      if (focus) focusQuestion();
      else setPick(undefined);
    }
    const save = () => {
      const current = readPlacement(localStorage, language);
      if (JSON.stringify(current) !== JSON.stringify(state)) {
        synchronize(current);
        return;
      }
      const restored = recoverPlacementCompletion(localStorage, language);
      const persisted =
        restored ?? savePlacementWithHistory(localStorage, state, value);
      setState(persisted);
      setHistory(
        readPlacementHistory(localStorage, language, persisted.completed),
      );
      setConflict(false);
      setRecovered(Boolean(restored));
      setFailed(false);
      if (focus) focusQuestion();
    };
    try {
      await withPlacementLock(placementKey(language), save);
    } catch {
      // Bei einem Speicherausfall keine weitere Frage und kein Ergebnis
      // vortaeuschen. Falls ein anderer Tab geschrieben hat, den Stand laden.
      try {
        const current = readPlacement(localStorage, language);
        if (JSON.stringify(current) !== JSON.stringify(state)) {
          synchronize(current);
          return;
        }
      } catch {
        /* Beschaedigte Daten unveraendert lassen. */
      }
      setConflict(false);
      setRecovered(false);
      setFailed(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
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
    void write({ ...state, pending });
  }
  async function recoverOnOpen() {
    // Nach einem Reload den schon archivierten Abschluss unter demselben
    // Speicherlock wiederherstellen, statt die letzte Frage neu zu bewerten.
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const recover = () => {
      const current = recoverPlacementCompletion(localStorage, language);
      if (!current) return;
      setState(current);
      setHistory(
        readPlacementHistory(localStorage, language, current.completed),
      );
      setConflict(false);
      setRecovered(true);
      setFailed(false);
      focusQuestion();
    };
    try {
      await withPlacementLock(placementKey(language), recover);
    } catch {
      setFailed(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }
  function open() {
    setView("test");
    if (!question && !result) start();
    else {
      focusQuestion();
      if (question) void recoverOnOpen();
    }
    dialog.current?.showModal();
  }
  function openPanel(panel: "history" | "survey") {
    setView(panel);
    focusQuestion();
    if (!dialog.current?.open) dialog.current?.showModal();
  }
  function advance() {
    if (!state.pending || pick === undefined) return;
    const pending = {
      ...state.pending,
      answers: [...state.pending.answers, pick],
    };
    if (placementStep(language, pending)) void write({ ...state, pending });
    else void write({ version: 1, language, completed: pending });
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
          {history.attempts.length || history.invalid ? (
            <button
              type="button"
              className="qp-plain"
              data-placement-history-start=""
              onClick={() => openPanel("history")}
            >
              {historyCopy[support].title}
            </button>
          ) : null}
          <button
            type="button"
            className="qp-plain"
            data-placement-survey-start=""
            onClick={() => openPanel("survey")}
          >
            {surveyCopy[support].title}
          </button>
          {!compact ? (
            <button
              type="button"
              className="qp-plain"
              data-placement-later=""
              onClick={() => {
                // Beim Einklappen verschwindet „Später“. Die Tastaturposition bleibt erhalten.
                entryButton.current?.focus();
                void write({ ...state, later: true }, false);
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
            {view === "history"
              ? historyCopy[support].title
              : view === "survey"
                ? surveyCopy[support].title
                : question && state.pending
                  ? `${t.step} ${number(state.pending.answers.length + 1)}`
                  : t.heading}
          </h2>
          <button
            type="button"
            className="qp-plain"
            data-placement-close=""
            onClick={() => dialog.current?.close()}
          >
            {view === "test" && question ? t.pause : t.close}
          </button>
        </header>
        {failed ? (
          <p role="status" data-placement-save-failed="">
            {t.failed}
          </p>
        ) : null}
        {conflict ? (
          <p role="status" data-placement-conflict="">
            {t.conflict}
          </p>
        ) : null}
        {recovered ? (
          <p role="status" data-placement-recovered="">
            {t.recovered}
          </p>
        ) : null}
        {failed && view === "test" && !question && !result ? (
          <button type="button" disabled={saving} onClick={start}>
            {t.start}
          </button>
        ) : null}
        {view === "history" ? (
          <PlacementHistory {...history} support={support} />
        ) : null}
        {view === "survey" ? (
          <LearningSurvey language={language} support={support} />
        ) : null}
        {view === "test" && question && state.pending ? (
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
                  disabled={saving}
                  onClick={() => setPick(i)}
                >
                  {text}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={pick === null}
                data-placement-option="unsure"
                disabled={saving}
                onClick={() => setPick(null)}
              >
                {t.skip}
              </button>
            </fieldset>
            <button
              type="button"
              className="qp-main"
              data-placement-next=""
              disabled={saving || pick === undefined}
              onClick={advance}
            >
              {t.next}
            </button>
          </>
        ) : null}
        {view === "test" && result ? (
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
            <button
              type="button"
              data-result-history=""
              onClick={() => openPanel("history")}
            >
              {historyCopy[support].title}
            </button>
            <button
              type="button"
              data-result-survey=""
              onClick={() => openPanel("survey")}
            >
              {surveyCopy[support].title}
            </button>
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
