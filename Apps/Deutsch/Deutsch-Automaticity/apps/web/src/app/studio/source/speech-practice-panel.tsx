"use client";
import { discourseFeedback } from "@automaticity/learning-core/discourse";
import {
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { useEffect, useRef, useState } from "react";
import { StaffOnly } from "@/components/staff-access";
import {
  compareSpeechTarget,
  compareSpeechSounds,
  describeAnswerEdits,
  phoneticPractice,
  playLocalSpeechReference,
  type WaveformDescription,
  type RecognitionEvidence,
} from "@automaticity/learning-core/speech";
export function SpeechPracticePanel({
  transcript,
  evidence,
  waveform,
  language,
  level,
  voiceLocale,
  audioUrl = null,
  recordingBusy = false,
}: {
  readonly transcript: string;
  readonly evidence: RecognitionEvidence | null;
  readonly waveform: WaveformDescription | null;
  readonly language: "en" | "de";
  readonly level: string;
  readonly voiceLocale: "en-US" | "en-GB" | "de-DE";
  readonly audioUrl?: string | null;
  readonly recordingBusy?: boolean;
}) {
  const [target, setTarget] = useState("");
  const [support, setSupport] = useState<SupportLanguage | null>(null);
  const [referenceMessage, setReferenceMessage] = useState<string | null>(null);
  const referenceRun = useRef(0);
  const referenceAbort = useRef<AbortController | null>(null);
  const en = language === "en";
  useEffect(() => {
    const refresh = () => setSupport(readSupportLanguage(language));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, [language]);
  useEffect(
    () => () => {
      referenceRun.current++;
      referenceAbort.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (!recordingBusy) return;
    // هنگام درخواست یا ضبط میکروفون، صدای مرجع نباید وارد نمونهٔ کاربر شود.
    referenceRun.current++;
    referenceAbort.current?.abort();
    referenceAbort.current = null;
    window.speechSynthesis?.cancel();
  }, [recordingBusy]);
  function playReference(value: string) {
    if (recordingBusy) return;
    const run = ++referenceRun.current;
    referenceAbort.current?.abort();
    const controller = new AbortController();
    referenceAbort.current = controller;
    setReferenceMessage(null);
    const failed = () => {
      if (referenceRun.current === run)
        setReferenceMessage(
          en
            ? "A matching on-device voice is unavailable. Check your device voice settings and try again."
            : "Eine passende Gerätestimme ist nicht verfügbar. Prüfe die Spracheinstellungen und versuche es erneut.",
        );
    };
    if (
      !playLocalSpeechReference(value, voiceLocale, failed, undefined, {
        signal: controller.signal,
      })
    )
      failed();
  }
  const comparison =
    target.trim() && transcript.trim()
      ? compareSpeechTarget(transcript, target)
      : null;
  const discourse = discourseFeedback(transcript, language, level);
  const soundComparisons = compareSpeechSounds(transcript, target, language);
  const contrasts = phoneticPractice(target || transcript, language);
  return (
    <section
      className="record-card speech-practice"
      aria-label={en ? "Read aloud practice" : "Laut lesen"}
    >
      <div className="record-main">
        <h3>{en ? "Read aloud practice" : "Laut lesen"}</h3>
        <p>
          {en
            ? "Recognition can miss sounds. Review the transcript; these comparisons do not score pronunciation."
            : "Vergleiche den Transkripttext mit dem Ziel und höre die Aufnahme an. Der Textvergleich bewertet keine Aussprache."}
        </p>
        <p>
          {en
            ? "The reference uses a computer voice on your device and may not sound like a human speaker."
            : "Das Hörbeispiel verwendet eine Computerstimme auf deinem Gerät und kann von menschlicher Aussprache abweichen."}
        </p>
        {evidence && (
          <p role="status">
            {evidence.reliable
              ? en
                ? "Recognition is consistent; listen again to check the sounds."
                : "Die Erkennung ist einheitlich; höre die Laute noch einmal an."
              : en
                ? "Recognition is uncertain. Check the alternatives before using text feedback."
                : "Die Erkennung ist unsicher. Prüfe Alternativen vor dem Textfeedback."}
          </p>
        )}
        {evidence?.alternatives.some((a) => a.length > 1) && (
          <details>
            <summary>
              {en ? "Recognition alternatives" : "Erkennungsalternativen"}
            </summary>
            <ul>
              {evidence.alternatives.slice(0, 20).map((choices, i) => (
                <li key={i}>{choices.map((c) => c.transcript).join(" / ")}</li>
              ))}
            </ul>
          </details>
        )}
        {waveform && (
          <StaffOnly>
            <p>
              {en ? "Waveform description" : "Beschreibung der Wellenform"}:{" "}
              {waveform.durationSeconds.toFixed(1)} s;{" "}
              {en ? "active signal" : "aktives Signal"}{" "}
              {waveform.activeSeconds.toFixed(1)} s;{" "}
              {en ? "interior quiet intervals" : "innere ruhige Abschnitte"}:{" "}
              {waveform.quietIntervals}.{" "}
              {en
                ? "Background noise affects these measurements. No fluency score."
                : "Hintergrundgeräusche beeinflussen diese Messwerte. Keine Flüssigkeitsnote."}
            </p>
          </StaffOnly>
        )}
        {transcript.trim() && (
          <StaffOnly>
            <p>{discourse.description}</p>
          </StaffOnly>
        )}
        {discourse.advanced && (
          <>
            <StaffOnly>
              <p>
                {en
                  ? "Connectors / cautious stance cues"
                  : "Konnektoren / vorsichtige Haltung"}
                : {discourse.advanced.connectors.length} /{" "}
                {discourse.advanced.hedges.length}.
              </p>
            </StaffOnly>
            <p>{discourse.advanced.suggestion}</p>
          </>
        )}
        <label>
          {en ? "Target sentence (optional)" : "Zielsatz (optional)"}
          <input
            value={target}
            maxLength={500}
            onChange={(e) => {
              // متن تازه نباید با پخش دیررسِ درخواست متن قبلی اشتباه گرفته شود.
              referenceRun.current++;
              referenceAbort.current?.abort();
              referenceAbort.current = null;
              setReferenceMessage(null);
              setTarget(e.target.value);
            }}
          />
        </label>
        <button
          type="button"
          disabled={recordingBusy || !target.trim()}
          onClick={() => playReference(target)}
        >
          {en ? "Hear target (device voice)" : "Zielsatz hören (Gerätestimme)"}
        </button>
        {referenceMessage && <p role="status">{referenceMessage}</p>}
        {audioUrl && !recordingBusy && (
          <div>
            <p>
              {support === "fa"
                ? "ضبط خودت را بشنو و با صدای نمونه مقایسه کن."
                : en
                  ? "Listen to your recording and compare it with the reference."
                  : "Die eigene Aufnahme anhören und mit dem Hörbeispiel vergleichen."}
            </p>
            <audio
              controls
              src={audioUrl}
              aria-label={
                support === "fa"
                  ? "پخش ضبط اصلی"
                  : en
                    ? "Play original recording"
                    : "Eigene Aufnahme abspielen"
              }
            />
          </div>
        )}
        <details
          lang={support === "fa" ? "fa" : language}
          dir={support === "fa" ? "rtl" : "ltr"}
        >
          <summary>
            {support === "fa"
              ? "چطور تلفظم را بازبینی کنم؟"
              : en
                ? "How can I review pronunciation?"
                : "Wie kann ich meine Aussprache überprüfen?"}
          </summary>
          <ol>
            <li>
              {support === "fa"
                ? "یک عبارت کوتاه را ضبط و به صدای خودت گوش کن."
                : en
                  ? "Record a short phrase and listen to your own voice."
                  : "Nimm eine kurze Phrase auf und höre sie an."}
            </li>
            <li>
              {support === "fa"
                ? "صدای نمونه را بشنو و یک بخش نامطمئن را دوباره مقایسه کن."
                : en
                  ? "Listen to the reference and compare one uncertain sound."
                  : "Höre das Beispiel und vergleiche einen unsicheren Laut."}
            </li>
            <li>
              {support === "fa"
                ? "برای بازخورد انسانی، فایل اصلی را خودت با معلم در میان بگذار. این مقایسه نمرهٔ تلفظ نیست."
                : en
                  ? "For human review, share the original recording with a teacher yourself. This comparison is not a pronunciation score."
                  : "Für menschliche Rückmeldung gib die Originalaufnahme selbst an eine Lehrkraft weiter. Dieser Vergleich ist keine Aussprachebewertung."}
            </li>
          </ol>
        </details>
        {comparison && (
          <p>
            {!comparison.comparable
              ? en
                ? "This transcript is too long for a reliable comparison."
                : "Dieses Transkript ist für einen zuverlässigen Vergleich zu lang."
              : comparison.edits.length
                ? describeAnswerEdits(comparison.edits, language)
                : en
                  ? "The recognized words match the target. Pronunciation still needs listening."
                  : "Der Transkripttext entspricht dem Zieltext. Die Aussprache muss weiter angehört werden."}
          </p>
        )}
        {soundComparisons.length > 0 && (
          <p>
            {en
              ? "Possible lexical sound contrasts in the transcript"
              : "Mögliche lexikalische Lautkontraste im Transkript"}
            :{" "}
            {soundComparisons
              .map(
                (c) =>
                  `${c.recognizedWord} /${c.recognizedPhonemes}/ → ${c.targetWord} /${c.targetPhonemes}/`,
              )
              .join("; ")}
            .{" "}
            {en
              ? "Listen to confirm; this is not an audio diagnosis."
              : "Höre zur Bestätigung nach; dies ist keine Audiodiagnose."}
          </p>
        )}
        {contrasts.length > 0 && (
          <div>
            <p>
              {en
                ? "Optional sound contrasts — no pronunciation error has been diagnosed."
                : "Freiwillige Lautkontraste — es wurde kein Aussprachefehler festgestellt."}
            </p>
            <ul>
              {contrasts.map((pair) => (
                <li key={pair.words[0]}>
                  {pair.words.join(" / ")} ({pair.phonemes.join(" / ")}){" "}
                  <button
                    type="button"
                    disabled={recordingBusy}
                    onClick={() => playReference(pair.words.join(", "))}
                  >
                    {en ? "Listen (device voice)" : "Anhören (Gerätestimme)"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
