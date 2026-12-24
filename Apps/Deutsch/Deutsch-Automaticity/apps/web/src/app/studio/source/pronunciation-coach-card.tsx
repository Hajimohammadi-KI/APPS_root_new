"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  canCompareSpeechTakes,
  canKeepSpeechTake,
  pronunciationPracticePlan,
  type SpeechPracticeTake,
} from "@automaticity/learning-core/speech";

type Outcome = "heard" | "unsure" | "repeat";

/** تمرین شنیداری و مقایسهٔ دو ضبط اصلی فقط در حافظهٔ همین صفحه می‌ماند. */
export function PronunciationCoachCard({
  language,
  level,
  target,
  focus,
  transcript,
  audioBlob,
  audioUrl,
  busy,
  supportLanguage,
}: Readonly<{
  language: "en" | "de";
  level: string;
  target: string;
  focus: string;
  transcript: string;
  audioBlob: Blob | null;
  audioUrl: string | null;
  busy: boolean;
  supportLanguage: "en" | "de" | "fa";
}>) {
  const fa = supportLanguage === "fa";
  const en = supportLanguage === "en";
  const label = (persian: string, english: string, german: string) =>
    fa ? persian : en ? english : german;
  const plan = pronunciationPracticePlan(
    language,
    level,
    focus.trim() || target || transcript,
    supportLanguage,
  );
  const context = JSON.stringify([language, level, target, focus]);
  const intended = !!(focus.trim() || target.trim());
  const [first, setFirst] = useState<
    (SpeechPracticeTake & { url: string }) | null
  >(null);
  const ownedUrl = useRef<string | null>(null);
  const firstAudio = useRef<HTMLAudioElement | null>(null);
  const nextAudio = useRef<HTMLAudioElement | null>(null);
  const attachFirstAudio = useCallback((node: HTMLAudioElement | null) => {
    if (firstAudio.current !== node) firstAudio.current?.pause();
    firstAudio.current = node;
  }, []);
  const attachNextAudio = useCallback((node: HTMLAudioElement | null) => {
    if (nextAudio.current !== node) nextAudio.current?.pause();
    nextAudio.current = node;
  }, []);
  const [checks, setChecks] = useState<Record<string, Outcome>>({});
  const [message, setMessage] = useState(false);
  const id = useId();
  // پاسخ خودبازبینی به همین ضبط و هدف وابسته است؛ ضبط تازه پاسخ قبلی را به ارث نمی‌برد.
  const checkKey = JSON.stringify([context, audioUrl]);
  const outcome = checks[checkKey];
  const sameContext = first?.context === context;
  const comparable = canCompareSpeechTakes(
    first,
    audioBlob ? { blob: audioBlob, context } : null,
    busy,
  );
  useEffect(() => {
    // تغییر هدف، ضبط پیشین را برای هدف تازه قابل‌استفاده نمی‌کند.
    firstAudio.current?.pause();
    nextAudio.current?.pause();
    if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
    ownedUrl.current = null;
    setFirst(null);
    setMessage(false);
    return () => {
      firstAudio.current?.pause();
      nextAudio.current?.pause();
      if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
      ownedUrl.current = null;
    };
  }, [context]);
  useEffect(() => {
    if (busy) {
      firstAudio.current?.pause();
      nextAudio.current?.pause();
    }
    return () => {
      firstAudio.current?.pause();
      nextAudio.current?.pause();
    };
  }, [busy, audioBlob]);
  function keep() {
    if (busy || !intended || !canKeepSpeechTake(audioBlob)) return;
    firstAudio.current?.pause();
    nextAudio.current?.pause();
    setMessage(false);
    try {
      const url = URL.createObjectURL(audioBlob);
      if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
      ownedUrl.current = url;
      setFirst({ blob: audioBlob, context, url });
    } catch {
      setMessage(true);
    }
  }
  function release() {
    firstAudio.current?.pause();
    nextAudio.current?.pause();
    if (ownedUrl.current) URL.revokeObjectURL(ownedUrl.current);
    ownedUrl.current = null;
    setFirst(null);
  }
  return (
    <section
      className="pronunciation-coach"
      lang={supportLanguage}
      dir={fa ? "rtl" : "ltr"}
      aria-labelledby={`${id}-title`}
    >
      <h4 id={`${id}-title`}>
        {label(
          "تمرین هدف‌دار تلفظ",
          "Focused pronunciation practice",
          "Gezielte Ausspracheübung",
        )}{" "}
        · {plan.level}
      </h4>
      <p>{plan.goal}</p>
      <p>
        {label(
          "راهنمای تمرین و خودبازبینی؛ نمره یا تشخیص خودکار تلفظ نیست.",
          "Practice guidance and your own listening check; no automatic pronunciation grade or diagnosis.",
          "Übungshilfe und eigene Hörkontrolle; keine automatische Aussprachebewertung oder Diagnose.",
        )}
      </p>
      {plan.focus && (
        <p>
          <bdi lang={language} dir="ltr">
            {plan.focus}
          </bdi>
        </p>
      )}
      {!intended && (
        <p>
          {label(
            "ابتدا واژه یا عبارت مورد نظرت را در هدف یا بخش انتخابی بنویس.",
            "Choose intended words in the target or focus field first.",
            "Trage zuerst die beabsichtigten Wörter als Ziel oder Fokus ein.",
          )}
        </p>
      )}
      <ol>
        {plan.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {plan.soundAdvice.map((item) => (
        <p key={item.words[0]}>
          <bdi dir="ltr" lang={language}>
            {item.words.join(" / ")}
          </bdi>
          : {item.advice}
        </p>
      ))}
      <fieldset disabled={busy || !audioBlob || !intended}>
        <legend>
          {label(
            "خودبازبینی پس از شنیدن ضبط خودت",
            "Your listening check after replaying your recording",
            "Eigene Hörkontrolle nach dem Anhören",
          )}
        </legend>
        <p>{plan.selfCheck}</p>
        {(["heard", "unsure", "repeat"] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name={`${id}-check`}
              checked={outcome === value}
              onChange={() =>
                setChecks((previous) => ({ ...previous, [checkKey]: value }))
              }
            />
            {value === "heard"
              ? label("می‌شنوم", "I can hear it", "Ich höre es")
              : value === "unsure"
                ? label("مطمئن نیستم", "I am unsure", "Ich bin unsicher")
                : label(
                    "دوباره تمرین می‌کنم",
                    "I will repeat it",
                    "Ich übe es noch einmal",
                  )}
          </label>
        ))}
      </fieldset>
      {outcome && (
        <p role="status">
          {outcome === "heard"
            ? label(
                "این برداشت خودت است. همان تمرکز را در جمله‌ای تازه با سرعت عادی امتحان کن.",
                "This is your own observation. Try the same focus in a new sentence at normal speed.",
                "Das ist deine eigene Beobachtung. Erprobe denselben Fokus in einem neuen Satz bei normalem Tempo.",
              )
            : outcome === "unsure"
              ? label(
                  "فقط بخش کوتاه را دوباره بشنو و ضبط کن؛ اگر تفاوت روشن نیست، دو ضبط اصلی را برای معلم نگه دار.",
                  "Replay and record only the short focus. If the difference remains unclear, keep both originals for a teacher.",
                  "Höre und nimm nur den kurzen Fokus erneut auf. Bleibt der Unterschied unklar, behalte beide Originale für eine Lehrkraft.",
                )
              : label(
                  "یکی از نکته‌های همین تمرین را انتخاب کن و همان عبارت را دوباره ضبط کن؛ سپس دو ضبط اصلی را مقایسه کن.",
                  "Choose one cue from this exercise and record the same phrase again, then compare both original recordings.",
                  "Wähle einen Hinweis aus dieser Übung, nimm dieselbe Phrase erneut auf und vergleiche beide Originalaufnahmen.",
                )}
        </p>
      )}
      <button
        type="button"
        disabled={busy || !intended || !canKeepSpeechTake(audioBlob)}
        onClick={keep}
      >
        {first && sameContext
          ? label(
              "جایگزین کردن ضبط مقایسه با این ضبط",
              "Replace the comparison take with this recording",
              "Vergleichsaufnahme durch diese Aufnahme ersetzen",
            )
          : label(
              "نگه‌داشتن این ضبط برای مقایسه",
              "Keep this recording for comparison",
              "Diese Aufnahme zum Vergleichen behalten",
            )}
      </button>
      <p>
        {label(
          "این انتخاب فقط صدای اصلی را تا بسته‌شدن صفحه در حافظه نگه می‌دارد؛ ضبط یا ارسال تازه‌ای شروع نمی‌کند.",
          "This keeps the original audio in memory until this page closes. It does not start recording or upload audio.",
          "Das Original bleibt nur bis zum Schließen der Seite im Speicher. Keine Aufnahme und kein Upload werden gestartet.",
        )}
      </p>
      {first && sameContext && (
        <div>
          <p>
            {label(
              "ضبط نخست برای همین هدف نگه داشته شد. همان عبارت را با کنترل ضبط بالای صفحه دوباره ضبط کن.",
              "The first take is held for this target. Record the same phrase again with the recording controls above.",
              "Die erste Aufnahme ist für dieses Ziel gehalten. Nimm dieselbe Phrase mit den Aufnahmebedienelementen oben erneut auf.",
            )}
          </p>
          {!busy && (
            <label>
              {label(
                "ضبط نخست",
                "First original recording",
                "Erste Originalaufnahme",
              )}
              <audio
                ref={attachFirstAudio}
                controls
                src={first.url}
                aria-label={label(
                  "ضبط نخست",
                  "First original recording",
                  "Erste Originalaufnahme",
                )}
                style={{ maxWidth: "100%" }}
              />
            </label>
          )}
          {comparable && audioUrl && (
            <label>
              {label(
                "ضبط تازه برای همین هدف",
                "New original recording for this target",
                "Neue Originalaufnahme zu diesem Ziel",
              )}
              <audio
                ref={attachNextAudio}
                controls
                src={audioUrl}
                aria-label={label(
                  "ضبط تازه برای همین هدف",
                  "New original recording for this target",
                  "Neue Originalaufnahme zu diesem Ziel",
                )}
                style={{ maxWidth: "100%" }}
              />
            </label>
          )}
          <button type="button" onClick={release}>
            {label(
              "رها کردن ضبط مقایسه",
              "Release comparison recording",
              "Vergleichsaufnahme freigeben",
            )}
          </button>
        </div>
      )}
      {message && (
        <p role="status">
          {label(
            "این ضبط برای مقایسه آماده نشد؛ یک ضبط کوتاه‌تر امتحان کن.",
            "This recording could not be prepared for comparison. Try a shorter recording.",
            "Diese Aufnahme konnte nicht zum Vergleich vorbereitet werden. Versuche eine kürzere Aufnahme.",
          )}
        </p>
      )}
    </section>
  );
}
