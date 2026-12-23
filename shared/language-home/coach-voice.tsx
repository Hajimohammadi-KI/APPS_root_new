import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  canRecordVoice,
  CoachRecorder,
  type CaptureState,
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
  onSubmit: (durationMs: number, transcript: string) => boolean;
  onBusy: (busy: boolean) => void;
}

export function CoachVoice({
  purpose,
  language,
  onSubmit,
  onBusy,
  disabled,
}: VoiceProps) {
  const t = copy[language];
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<CaptureState>({ status: "idle" });
  const [transcript, setTranscript] = useState("");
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
              onClick={() => {
                if (onSubmit(state.durationMs, transcript))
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
