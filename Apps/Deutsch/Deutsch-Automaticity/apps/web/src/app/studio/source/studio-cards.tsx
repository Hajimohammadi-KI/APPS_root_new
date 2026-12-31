import { useEffect, useState, type RefObject } from "react";
import { AvaCoachAvatar } from "@/components/ava-coach-avatar";
import type { ConversationTopic, copy } from "./conversation-data";
import {
  formatTime,
  recordingDownloadName,
  type RecordingState,
} from "./studio-helpers";
import {
  persianTaskSteps,
  rehearsal,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";

type StudioCopy = (typeof copy)["de"];

function useStudioSupportLanguage() {
  const [selected, setSelected] = useState<SupportLanguage | null>(null);
  useEffect(() => {
    const refresh = () => setSelected(readSupportLanguage("de"));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, []);
  return selected;
}

export function Icon({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <span className="icon" aria-hidden="true">
      {children}
    </span>
  );
}

export function DailyContextBar({
  activity,
  onPrevious,
  onReturn,
}: Readonly<{
  activity: number;
  onPrevious: () => void;
  onReturn: () => void;
}>) {
  return (
    <section
      className="daily-context-bar"
      aria-label="Navigation des heutigen Trainings"
    >
      <button type="button" onClick={onPrevious}>
        ← Zurück
      </button>
      <strong>Heutige Sprechübung · Aktivität {activity}</strong>
      <button type="button" onClick={onReturn}>
        Zum heutigen Training
      </button>
    </section>
  );
}

export function StepPicker({
  stepLabels,
  active,
  onSelect,
  supportLanguage,
}: Readonly<{
  stepLabels: readonly string[];
  active: number;
  onSelect: (index: number) => void;
  supportLanguage?: SupportLanguage;
}>) {
  const selectedLanguage = useStudioSupportLanguage();
  const persian = (supportLanguage ?? selectedLanguage) === "fa";
  const labels = persian
    ? [
        "بشنو",
        "پاسخ بده",
        "دوباره گوش کن",
        "بررسی کن",
        "اصلاح کن",
        "بهتر کن",
        "ذخیره کن",
      ]
    : stepLabels;
  return (
    <details
      className="studio-step-picker"
      lang={persian ? "fa" : "de"}
      dir={persian ? "rtl" : "ltr"}
    >
      <summary>
        {persian
          ? `گام ${active + 1} از ${labels.length}`
          : `Schritt ${active + 1} / ${stepLabels.length}`}{" "}
        · {labels[active]}
      </summary>
      <nav
        className="steps"
        aria-label={persian ? "گام‌های تمرین" : "Übungsschritte"}
      >
        {labels.map((step, index) => (
          <button
            type="button"
            key={step}
            onClick={() => onSelect(index)}
            aria-current={active === index ? "step" : undefined}
            className={active === index ? "active" : ""}
          >
            <b>{index + 1}</b>
            <Icon>{["♧", "♩", "▷", "▧", "✓", "↗", "▯"][index]}</Icon>
            <span>{step}</span>
          </button>
        ))}
      </nav>
    </details>
  );
}

export function CoachCard({
  selected,
  onSpeak,
  supportLanguage,
  audioDisabled = false,
}: Readonly<{
  selected: ConversationTopic;
  onSpeak: (text: string) => void;
  supportLanguage?: SupportLanguage;
  audioDisabled?: boolean;
}>) {
  const selectedLanguage = useStudioSupportLanguage();
  const persian = (supportLanguage ?? selectedLanguage) === "fa";
  const [progress, setProgress] = useState({ id: selected.id, step: 1 });
  const warm = rehearsal(
    selected.language,
    persian ? "fa" : selected.language,
    selected.topic,
    selected.task,
    progress.id === selected.id ? progress.step : 1,
  );
  const changeStep = (step: number) => setProgress({ id: selected.id, step });
  const promptControls = (
    <>
      <button
        type="button"
        className="prompt-audio"
        disabled={audioDisabled}
        onClick={() => onSpeak(selected.task)}
      >
        {persian
          ? selected.language === "de"
            ? "متن سؤال را به آلمانی بشنو"
            : "متن سؤال را به انگلیسی بشنو"
          : selected.language === "de"
            ? "Aufgabe anhören"
            : "Hear prompt"}
      </button>
      <a className="studio-record-link" href="#studio-recording">
        {persian
          ? "برو به ضبط پاسخ"
          : selected.language === "de"
            ? "Zur Aufnahme"
            : "Go to recording"}
      </a>
    </>
  );
  return (
    <div className="coach-card">
      <div className="coach-topic">
        <h2>{selected.topic}</h2>
        <span>
          {selected.level} · {selected.category}
        </span>
      </div>
      <div className="coach-stage">
        <div className="coach-glow">
          <AvaCoachAvatar className="coach-avatar" />
        </div>
        <div className="coach-dialogue">
          <strong>Ava · Deine Sprechtrainerin</strong>
          <div className="studio-rehearsal" data-rehearsal-step={warm.step}>
            <div aria-live="polite" aria-atomic="true">
              <div
                className="rehearsal-cue"
                dir={persian ? "rtl" : "ltr"}
                lang={warm.lang}
              >
                <span dir="ltr">
                  {persian
                    ? String(warm.step).replace(
                        /\d/g,
                        (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d,
                      ) + " / ۵"
                    : warm.step + " / 5"}
                </span>{" "}
                {warm.cue}
              </div>
              {warm.model ? (
                <p lang={selected.language} dir="ltr">
                  {warm.model}
                </p>
              ) : null}
            </div>
            <div
              className="rehearsal-actions"
              lang={warm.lang}
              dir={persian ? "rtl" : "ltr"}
            >
              {warm.step === 5 ? (
                promptControls
              ) : warm.model ? (
                <button
                  type="button"
                  className="prompt-audio"
                  disabled={audioDisabled}
                  onClick={() => {
                    if (warm.model) onSpeak(warm.model);
                  }}
                >
                  {warm.listen}
                </button>
              ) : null}
              {warm.canRepeat ? (
                <button
                  className="rehearsal-advance"
                  type="button"
                  data-rehearsal-next={warm.step < 5 ? "" : undefined}
                  data-rehearsal-reset={warm.step === 5 ? "" : undefined}
                  onClick={() =>
                    changeStep(warm.step === 5 ? 1 : warm.step + 1)
                  }
                >
                  {warm.step === 5 ? warm.reset : warm.next}
                </button>
              ) : null}
            </div>
            {warm.step < 5 ? (
              <details
                key={selected.id}
                className="rehearsal-skip"
                lang={warm.lang}
                dir={persian ? "rtl" : "ltr"}
              >
                <summary>{warm.skip}</summary>
                <p dir="ltr" lang={selected.language}>
                  {selected.task}
                </p>
                <div className="rehearsal-actions">{promptControls}</div>
              </details>
            ) : null}
          </div>
        </div>
      </div>
      {persian ? (
        <details className="studio-persian-task-guide" lang="fa" dir="rtl">
          <summary>این گفت‌وگو را چگونه انجام دهم؟</summary>
          <ol>
            {persianTaskSteps("de", "produce", "speaking", selected.task).map(
              (step) => (
                <li key={step}>{step}</li>
              ),
            )}
          </ol>
        </details>
      ) : null}
    </div>
  );
}

export function RecordCard({
  text,
  recordingState,
  requestingMicrophone,
  audioUrl,
  audioMimeType,
  seconds,
  maxSeconds,
  message,
  voiceRecoveryAvailable,
  transcript,
  interimTranscript,
  evaluating,
  audioRef,
  transcriptRef,
  onContinueTyping,
  onReplay,
  onRecord,
  onPauseOrResume,
  onStop,
  onEvaluate,
  consentNeeded,
  onAllowOnline,
  onTranscriptChange,
  browserSpeechAllowed,
  onBrowserSpeechAllowedChange,
  localTranscriptPending,
  localModelStatus,
  localModelProgress = null,
  onTranscribeWithLocalModel,
  onCancelLocalModel,
  onConfirmLocalTranscript,
  onCancelMicrophoneRequest,
  supportLanguage,
}: Readonly<{
  text: StudioCopy;
  recordingState: RecordingState;
  requestingMicrophone: boolean;
  audioUrl: string | null;
  audioMimeType: string;
  seconds: number;
  maxSeconds: number;
  message: string | null;
  voiceRecoveryAvailable: boolean;
  transcript: string;
  interimTranscript: string;
  evaluating: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  transcriptRef: RefObject<HTMLTextAreaElement | null>;
  onContinueTyping: () => void;
  onReplay: () => void;
  onRecord: () => void;
  onPauseOrResume: () => void;
  onStop: () => void;
  onEvaluate: () => void;
  consentNeeded: boolean;
  onAllowOnline: () => void;
  onTranscriptChange: (value: string) => void;
  browserSpeechAllowed: boolean;
  onBrowserSpeechAllowedChange: (allowed: boolean) => void;
  localTranscriptPending: boolean;
  localModelStatus:
    "idle" | "preparing" | "loading" | "transcribing" | "cancelled" | "error";
  localModelProgress?: number | null;
  onTranscribeWithLocalModel: () => void;
  onCancelLocalModel?: () => void;
  onConfirmLocalTranscript: () => void;
  onCancelMicrophoneRequest: () => void;
  supportLanguage?: SupportLanguage;
}>) {
  const selectedLanguage = useStudioSupportLanguage();
  const persian = (supportLanguage ?? selectedLanguage) === "fa";
  const english = (supportLanguage ?? selectedLanguage) === "en";
  return (
    <div className="record-card" id="studio-recording" tabIndex={-1}>
      <div
        className={`mic ${recordingState === "recording" ? "recording" : ""}`}
        aria-hidden="true"
      >
        ♩
      </div>
      <div className="record-main">
        <h3 lang={persian ? "fa" : "de"} dir={persian ? "rtl" : "ltr"}>
          {persian
            ? recordingState === "recording"
              ? "در حال ضبط پاسخ"
              : audioUrl
                ? "پاسخ ضبط شد"
                : "ضبط پاسخ"
            : recordingState === "recording"
              ? text.recording
              : audioUrl
                ? text.recorded
                : text.record}
        </h3>
        <strong>
          {formatTime(seconds)} / {formatTime(maxSeconds)}
        </strong>
        <span
          className="ready"
          lang={persian ? "fa" : "de"}
          dir={persian ? "rtl" : "ltr"}
        >
          {persian
            ? recordingState === "paused"
              ? "ضبط موقتاً متوقف است"
              : recordingState === "recording"
                ? "ضبط در حال انجام است"
                : "آماده"
            : recordingState === "paused"
              ? "Pausiert"
              : recordingState === "recording"
                ? "Aufnahme läuft"
                : text.ready}
        </span>
        <div
          className={`wave ${recordingState === "recording" ? "live" : ""}`}
          aria-hidden="true"
        >
          {Array.from({ length: 58 }, (_, index) => (
            <i key={index} style={{ height: `${8 + ((index * 17) % 30)}px` }} />
          ))}
        </div>
        {message && (
          <p className="mic-error" role="status">
            {message}
          </p>
        )}
        {voiceRecoveryAvailable && (
          <button
            className="prompt-audio"
            onClick={onContinueTyping}
            type="button"
          >
            {persian ? "ادامه با تایپ" : "Durch Tippen fortfahren"}
          </button>
        )}
        {audioUrl && (
          <>
            <audio
              ref={audioRef}
              className="audio-player"
              src={audioUrl}
              controls
              aria-label={
                persian ? "پخش پاسخ ضبط‌شده" : "Aufgezeichnete Antwort"
              }
            />
            <a
              href={audioUrl}
              data-recording-download=""
              download={recordingDownloadName(audioMimeType)}
              lang={persian ? "fa" : english ? "en" : "de"}
              dir={persian ? "rtl" : "ltr"}
            >
              {persian
                ? "دریافت فایل اصلی ضبط برای بازبینی"
                : english
                  ? "Download the original recording for review"
                  : "Originalaufnahme zur Überprüfung herunterladen"}
            </a>
            <p
              lang={persian ? "fa" : english ? "en" : "de"}
              dir={persian ? "rtl" : "ltr"}
            >
              {persian
                ? "فایل روی دستگاه شما دریافت می‌شود؛ برای بازبینی می‌توانید خودتان آن را با داور به اشتراک بگذارید."
                : english
                  ? "The file is saved on your device; you decide whether to share it with a reviewer."
                  : "Die Datei wird auf deinem Gerät gespeichert; du entscheidest, ob du sie zur Prüfung weitergibst."}
            </p>
          </>
        )}
        {(audioUrl || localTranscriptPending) && (
          <div
            className="browser-speech-choice"
            lang={persian ? "fa" : english ? "en" : "de"}
            dir={persian ? "rtl" : "ltr"}
          >
            {audioUrl && (
              <>
                <button
                  type="button"
                  disabled={
                    recordingState !== "idle" ||
                    ["preparing", "loading", "transcribing"].includes(
                      localModelStatus,
                    )
                  }
                  onClick={onTranscribeWithLocalModel}
                >
                  {persian
                    ? "رونویسی ضبط با مدل محلی"
                    : english
                      ? "Transcribe recording on this device"
                      : "Aufnahme mit lokalem Modell transkribieren"}
                </button>
                <small>
                  {persian
                    ? "بار اول حدود ۱۰۶ مگابایت فایل مدل دریافت می‌شود. صوت به سرویس گفتار فرستاده نمی‌شود؛ پس از ذخیرهٔ فایل‌ها، پردازش آفلاین هم ممکن است."
                    : english
                      ? "The first use downloads about 106 MB of model files. Audio is not sent to a speech service; after caching, transcription can work offline."
                      : "Beim ersten Mal werden etwa 106 MB Modelldateien heruntergeladen. Das Audio wird nicht an einen Sprachdienst gesendet; nach dem Speichern ist die Transkription auch offline möglich."}
                </small>
                {localModelStatus !== "idle" && (
                  <small role="status">
                    {localModelStatus === "error"
                      ? persian
                        ? "رونویسی محلی انجام نشد؛ می‌توانی متن را تایپ کنی."
                        : english
                          ? "Local transcription failed; you can type the text."
                          : "Lokale Transkription fehlgeschlagen; du kannst den Text tippen."
                      : localModelStatus === "cancelled"
                        ? persian
                          ? "رونویسی لغو شد؛ ضبط اصلی حفظ شد."
                          : english
                            ? "Transcription cancelled; the recording is kept."
                            : "Transkription abgebrochen; die Aufnahme bleibt erhalten."
                        : localModelStatus === "loading"
                          ? persian
                            ? "فایل‌های مدل در حال دریافت یا خواندن‌اند…"
                            : english
                              ? "Loading model files…"
                              : "Modelldateien werden geladen…"
                          : localModelStatus === "transcribing"
                            ? persian
                              ? "مدل در حال رونویسی ضبط است…"
                              : english
                                ? "Transcribing the recording…"
                                : "Die Aufnahme wird transkribiert…"
                            : persian
                              ? "ضبط برای رونویسی آماده می‌شود…"
                              : english
                                ? "Preparing the recording…"
                                : "Aufnahme wird vorbereitet…"}
                  </small>
                )}
                {localModelStatus === "loading" &&
                  localModelProgress !== null && (
                    <label>
                      {persian
                        ? "پیشرفت فایل‌های مدل"
                        : english
                          ? "Model-file progress"
                          : "Fortschritt der Modelldateien"}
                      : {localModelProgress}%
                      <progress max={100} value={localModelProgress} />
                    </label>
                  )}
                {onCancelLocalModel &&
                  ["preparing", "loading", "transcribing"].includes(
                    localModelStatus,
                  ) && (
                    <button type="button" onClick={onCancelLocalModel}>
                      {persian
                        ? "لغو رونویسی"
                        : english
                          ? "Cancel transcription"
                          : "Transkription abbrechen"}
                    </button>
                  )}
              </>
            )}
            {localTranscriptPending && (
              <button
                type="button"
                disabled={recordingState !== "idle"}
                onClick={onConfirmLocalTranscript}
              >
                {persian
                  ? "متن را بررسی و تأیید کردم"
                  : english
                    ? "I checked and confirm the transcript"
                    : "Transkript geprüft und bestätigt"}
              </button>
            )}
          </div>
        )}
        <label
          className="browser-speech-choice"
          lang={persian ? "fa" : english ? "en" : "de"}
          dir={persian ? "rtl" : "ltr"}
        >
          <input
            type="checkbox"
            data-browser-speech-consent=""
            checked={browserSpeechAllowed}
            onChange={(event) =>
              onBrowserSpeechAllowedChange(event.target.checked)
            }
          />
          <span>
            <b>
              {persian
                ? "تبدیل گفتار به متن با مرورگر"
                : english
                  ? "Enable browser speech transcription"
                  : "Browser-Transkription aktivieren"}
            </b>
            <small>
              {persian
                ? "مرورگر ممکن است صدای شما را برای تبدیل به متن به سرویس سازندهٔ مرورگر بفرستد. ضبط و تایپ بدون این گزینه هم کار می‌کند. این انتخاب فقط در این صفحه می‌ماند؛ ویرایش دستی متن، تبدیل گفتار را متوقف می‌کند."
                : english
                  ? "Your browser may send audio to its speech service. Recording and typing also work without this option. The choice lasts only on this page; editing the transcript stops recognition."
                  : "Der Browser kann Audio an seinen Spracherkennungsdienst senden. Aufnahme und Tippen funktionieren auch ohne diese Option. Die Auswahl gilt nur auf dieser Seite; manuelles Bearbeiten stoppt die Erkennung."}
            </small>
          </span>
        </label>
        <div
          className="record-controls"
          lang={persian ? "fa" : undefined}
          dir={persian ? "rtl" : undefined}
        >
          <button type="button" onClick={onReplay} disabled={!audioUrl}>
            ♧ {persian ? "پخش ضبط" : "Abspielen"}
          </button>
          <button
            type="button"
            onClick={onRecord}
            disabled={requestingMicrophone || recordingState !== "idle"}
          >
            <em /> {persian ? "شروع ضبط" : "Aufnehmen"}
          </button>
          {requestingMicrophone && (
            <button
              type="button"
              data-cancel-microphone-request=""
              onClick={onCancelMicrophoneRequest}
            >
              {persian
                ? "لغو درخواست میکروفون"
                : english
                  ? "Cancel microphone request"
                  : "Mikrofonanfrage abbrechen"}
            </button>
          )}
          <button
            type="button"
            onClick={onPauseOrResume}
            disabled={recordingState === "idle"}
          >
            Ⅱ{" "}
            {persian
              ? recordingState === "paused"
                ? "ادامهٔ ضبط"
                : "مکث"
              : recordingState === "paused"
                ? "Fortsetzen"
                : "Pause"}
          </button>
          <button
            type="button"
            onClick={onStop}
            disabled={recordingState === "idle"}
          >
            ■ {persian ? "توقف ضبط" : "Stoppen"}
          </button>
          <button
            type="button"
            className="primary"
            disabled={
              evaluating ||
              requestingMicrophone ||
              recordingState !== "idle" ||
              localTranscriptPending ||
              (!transcript.trim() && !interimTranscript.trim())
            }
            onClick={onEvaluate}
          >
            ✣{" "}
            {persian
              ? evaluating
                ? "در حال بررسی متن"
                : "بررسی دستور متن"
              : evaluating
                ? text.evaluating
                : text.evaluate}
          </button>
        </div>
        {consentNeeded && (
          <button
            className="primary online-consent"
            onClick={onAllowOnline}
            type="button"
          >
            {persian ? "اجازه و بررسی آنلاین متن" : text.allowOnline}
          </button>
        )}
      </div>
      <div className="levels" aria-hidden="true">
        ▂▄▆█
      </div>
      <label className="transcript">
        <b lang={persian ? "fa" : undefined}>
          {persian ? "متن گفتار" : text.transcript}
        </b>
        <textarea
          ref={transcriptRef}
          data-no-context-help=""
          value={`${transcript}${interimTranscript ? ` ${interimTranscript}` : ""}`}
          placeholder={
            persian
              ? "پس از ضبط، متن پیشنهادی اینجا می‌آید؛ می‌توانی آن را ویرایش یا تایپ کنی."
              : text.transcriptPlaceholder
          }
          lang="de"
          dir="ltr"
          onChange={(event) => onTranscriptChange(event.target.value)}
        />
      </label>
    </div>
  );
}

export function DailyCompleteDialog({
  audioStored,
  onReturn,
  onPractiseAgain,
  onReviewMistakes,
}: Readonly<{
  audioStored: boolean;
  onReturn: () => void;
  onPractiseAgain: () => void;
  onReviewMistakes: () => void;
}>) {
  return (
    <div
      className="daily-complete-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-complete-title"
    >
      <section className="daily-complete-card">
        <h2 id="daily-complete-title">
          Die heutige Sprechübung ist abgeschlossen.
        </h2>
        <p>
          {audioStored
            ? "Aufnahme, Transkript, Korrekturen und Ergebnis wurden gespeichert."
            : "Transkript, Korrekturen und Ergebnis wurden gespeichert. Die Aufnahme wurde nicht gespeichert."}
        </p>
        <button type="button" className="primary" onClick={onReturn}>
          OK · Zum heutigen Training
        </button>
        <button type="button" onClick={onPractiseAgain}>
          Noch einmal üben
        </button>
        <button type="button" onClick={onReviewMistakes}>
          Meine Fehler ansehen
        </button>
      </section>
    </div>
  );
}
