import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  canRecordVoice,
  CoachRecorder,
  type CaptureState,
  type SoundTiming,
} from "./coach-recorder";

const copy = {
  en: {
    label: "Spoken answer",
    start: "Record answer",
    stop: "Stop recording",
    cancel: "Cancel",
    discard: "Delete and try again",
    submit: "Log recording time",
    replay: "Replay your answer",
    unsupported: "Microphone unavailable. You can answer in writing.",
    idle: "Up to 3 minutes. Audio stays on this device until you log it, delete it or leave.",
    requesting: "Waiting for microphone permission…",
    recording: "Recording…",
    finishing: "Preparing playback…",
    error: "No recording available. Check your microphone or type your answer.",
    ready: "Recording length including pauses",
  },
  de: {
    label: "Mündliche Antwort",
    start: "Antwort aufnehmen",
    stop: "Aufnahme stoppen",
    cancel: "Abbrechen",
    discard: "Löschen und neu versuchen",
    submit: "Aufnahmedauer eintragen",
    replay: "Eigene Antwort anhören",
    unsupported: "Mikrofon nicht verfügbar. Du kannst schriftlich antworten.",
    idle: "Bis zu 3 Minuten. Die Aufnahme bleibt bis zum Eintragen, Löschen oder Verlassen der Seite auf diesem Gerät.",
    requesting: "Warte auf Mikrofonfreigabe…",
    recording: "Aufnahme läuft…",
    finishing: "Wiedergabe wird vorbereitet…",
    error:
      "Keine Aufnahme verfügbar. Prüfe das Mikrofon oder gib deine Antwort schriftlich ein.",
    ready: "Aufnahmedauer einschließlich Pausen",
  },
};

// A recording can leave a read-only writing box beside its editable transcript.
// Describe the error only on the editor that supplied the rejected text.
export type AnswerError = "written" | "transcript" | null;
export const AnswerErrorContext = createContext<AnswerError>(null);

export function useAnswerError(question?: string) {
  const invalid =
    useContext(AnswerErrorContext) === (question ? "written" : "transcript");
  return {
    attributes: {
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid
        ? [question, "ac-validation"].filter(Boolean).join(" ")
        : question,
    },
    message: invalid ? (
      <p id="ac-validation" role="alert" lang="fa" dir="rtl">
        یک جمله با دست‌کم دو واژهٔ متفاوت بنویس. پاسخت هنوز ثبت نشده است.
      </p>
    ) : null,
  };
}

interface VoiceProps {
  purpose?: "conversation";
  disabled?: boolean;
  language: "de" | "en";
  onSubmit: (
    durationMs: number,
    transcript: string,
    sound: SoundTiming | null,
  ) => boolean;
  allowSoundTiming?: boolean;
  onBusy: (busy: boolean) => void;
}

export function CoachVoice({
  purpose,
  allowSoundTiming,
  language,
  onSubmit,
  onBusy,
  disabled,
}: VoiceProps) {
  const t = copy[language];
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<CaptureState>({ status: "idle" });
  const [transcript, setTranscript] = useState("");
  const [timing, setTiming] = useState<
    SoundTiming | "busy" | "unavailable" | null
  >(null);
  const error = useAnswerError();
  const busy = useRef(onBusy);
  const recorder = useRef<CoachRecorder | null>(null);
  useEffect(() => {
    busy.current = onBusy;
  }, [onBusy]);
  useEffect(() => {
    const available = canRecordVoice();
    setSupported(available);
    if (!available) return;
    const flow = new CoachRecorder((next) => {
      setState(next);
      if (next.status !== "ready") setTiming(null);
      if (next.status === "idle") setTranscript("");
      busy.current(next.status !== "idle" && next.status !== "error");
    });
    recorder.current = flow;
    const clear = () => flow.discard();
    const stopHidden = () => {
      if (document.hidden) flow.hide();
    };
    document.addEventListener("visibilitychange", stopHidden);
    window.addEventListener("pagehide", clear);
    return () => {
      document.removeEventListener("visibilitychange", stopHidden);
      window.removeEventListener("pagehide", clear);
      recorder.current = null;
      flow.dispose();
      busy.current(false);
    };
  }, []);
  if (supported === null) return null;
  const ready = state.status === "ready";
  // Keep the requested inspection visible until it completes. Switching to
  // a transcript or submitting early would silently drop a pending result.
  const inspecting = timing === "busy";
  async function inspect() {
    const flow = recorder.current;
    if (!flow) return;
    setTiming("busy");
    const result = await flow.inspect();
    // Discarding a take while decoding must not attach old timing to its replacement.
    if (recorder.current === flow && flow.isCurrent(state))
      setTiming(result ?? "unavailable");
  }
  return (
    <section
      aria-label={t.label}
      data-coach-voice=""
      data-voice-state={supported ? state.status : "unsupported"}
      className="ac-voice"
      lang={language}
      dir="ltr"
    >
      <p role="status">
        {supported ? t[state.status] : t.unsupported}
        {ready
          ? ` · ${(state.durationMs / 1000).toLocaleString(language, { maximumFractionDigits: 1 })} s`
          : null}
      </p>
      {ready ? (
        <audio
          controls
          preload="metadata"
          src={state.url}
          aria-label={t.replay}
          onError={() => recorder.current?.fail()}
        />
      ) : null}
      {ready && allowSoundTiming && !transcript.trim() ? (
        <div className="ac-stack">
          <button
            type="button"
            data-inspect-sound=""
            onClick={() => void inspect()}
            disabled={timing === "busy"}
          >
            {language === "en"
              ? "Estimate sound and quiet gaps on this device"
              : "Ton und stille Abschnitte lokal schätzen"}
          </button>
          <p role="status" data-sound-result="" lang="fa" dir="rtl">
            {timing === "busy"
              ? "در حال بررسی صدا…"
              : timing === "unavailable"
                ? "بررسی صدا در این مرورگر ممکن نشد. هنوز می‌توانی ضبطت را گوش کنی."
                : timing
                  ? timing.onsetMs === null
                    ? "صدای پیوسته شناسایی نشد. میکروفن را بررسی کن و دوباره ضبط کن."
                    : `صدای قابل تشخیص ${(timing.activeMs / 1000).toFixed(2)} ثانیه از ${(timing.decodedMs / 1000).toFixed(2)} ثانیه · اولین صدا ${(timing.onsetMs / 1000).toFixed(2)} ثانیه پس از شروع ضبط · فاصله‌های آرام حداقل ۰٫۶ ثانیه‌ای ${timing.gaps}`
                  : "این بررسی اختیاری است. با تأیید گفتار بدون متن، فقط اعداد روی این دستگاه می‌مانند."}
          </p>
          {timing && typeof timing === "object" ? (
            <small lang="fa" dir="rtl">
              صدای محیط هم ممکن است حساب شود. زمان شروع پاسخ به سؤال، روانی و
              تلفظ سنجیده نمی‌شوند.
            </small>
          ) : null}
        </div>
      ) : null}
      <p lang="fa" dir="rtl">
        {/* Optional transcripts receive text feedback only. Never imply that audio was evaluated. */}
        {!supported || state.status === "error"
          ? "می‌توانی پاسخ را بنویسی. هیچ صدایی ثبت نشد."
          : ready
            ? purpose === "conversation"
              ? "برای دریافت پیشنهاد نوشتاری، گفته‌ات را پس از شنیدن ضبط بنویس. صدا و متن در سابقه نمی‌مانند. تلفظ نمره نمی‌گیرد."
              : "صدایت را گوش کن. برای بررسی جمله، همان چیزی را که گفتی بنویس. فقط متن بررسی می‌شود. مدت ضبط با مکث‌ها ثبت و صدا پاک می‌شود."
            : "بدون نگاه به متن پاسخ بده. صدا ارسال یا ذخیرهٔ دائمی نمی‌شود."}
      </p>
      {ready ? (
        <>
          <label htmlFor="ac-transcript">
            {language === "en"
              ? "What did you say? (optional)"
              : "Was hast du gesagt? (optional)"}
          </label>
          <textarea
            id="ac-transcript"
            {...error.attributes}
            data-transcript=""
            readOnly={inspecting}
            spellCheck={false}
            autoCorrect="off"
            maxLength={2000}
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.currentTarget.value)}
          />
          {error.message}
        </>
      ) : null}
      {supported ? (
        <div className="ac-voice-actions">
          {state.status === "idle" || state.status === "error" ? (
            <button
              type="button"
              data-voice-start=""
              disabled={disabled}
              onClick={() => void recorder.current?.start()}
            >
              {t.start}
            </button>
          ) : null}
          {state.status === "recording" ? (
            <button
              type="button"
              data-voice-stop=""
              onClick={() => recorder.current?.stop()}
            >
              {t.stop}
            </button>
          ) : null}
          {ready ? (
            <button
              type="button"
              data-voice-submit=""
              disabled={inspecting}
              onClick={() => {
                if (
                  onSubmit(
                    state.durationMs,
                    transcript,
                    !transcript.trim() && typeof timing === "object"
                      ? timing
                      : null,
                  )
                )
                  recorder.current?.submit();
              }}
            >
              {purpose === "conversation"
                ? language === "en"
                  ? "Finish this turn"
                  : "Beitrag abschließen"
                : transcript.trim()
                  ? language === "en"
                    ? "Check wording"
                    : "Text prüfen"
                  : t.submit}
            </button>
          ) : null}
          {ready ? (
            <button
              type="button"
              data-voice-discard=""
              onClick={() => recorder.current?.discard()}
            >
              {t.discard}
            </button>
          ) : null}
          {state.status === "requesting" ||
          state.status === "finishing" ||
          state.status === "recording" ? (
            <button
              type="button"
              data-voice-cancel=""
              onClick={() => recorder.current?.discard()}
            >
              {t.cancel}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
