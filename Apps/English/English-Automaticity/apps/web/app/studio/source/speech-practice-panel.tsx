"use client";
import { ReviewReturns } from "./review-returns";
import { DiscourseReview } from "./discourse-review";
import { HumanSpeechReview } from "./human-speech-review";
import { PronunciationCoachCard } from "./pronunciation-coach-card";
import type { PracticeMode } from "./studio-helpers";
import { discourseFeedback } from "@automaticity/learning-core/discourse";
import {
  mountRecordingReview,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { useCallback, useEffect, useRef, useState } from "react";
import { StaffOnly } from "@/components/staff-access";
import {
  recordingAdvice,
  compareSpeechTarget,
  compareSpeechSounds,
  describeAnswerEdits,
  phoneticPractice,
  playLocalSpeechReference,
  type WaveformDescription,
  type RecognitionEvidence,
} from "@automaticity/learning-core/speech";
type SpeechProps = {
  readonly transcript: string;
  readonly evidence: RecognitionEvidence | null;
  readonly waveform: WaveformDescription | null;
  readonly language: "en" | "de";
  readonly level: string;
  readonly voiceLocale: "en-US" | "en-GB" | "de-DE";
  readonly audioUrl?: string | null;
  readonly audioBlob?: Blob | null;
  readonly textReady?: boolean;
  readonly recordingBusy?: boolean;
  readonly practiceMode?: PracticeMode;
};

// Keep the private draft at language scope. Only recording state belongs to a topic.
export function SpeechPracticePanel({
  topicId,
  ...props
}: SpeechProps & { readonly topicId?: string }) {
  const { language } = props;
  const [support, setSupport] = useState<SupportLanguage | null>(null);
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
  return (
    <>
      <TopicPractice key={topicId} {...props} support={support} />
      {/* A reviewer works in the course language on shared devices. */}
      <ReviewReturns key={language} language={language} />
    </>
  );
}
function TopicPractice({
  transcript,
  evidence,
  waveform,
  language,
  level,
  voiceLocale,
  audioUrl = null,
  audioBlob = null,
  textReady = true,
  recordingBusy = false,
  practiceMode = "guided",
  support,
}: SpeechProps & { readonly support: SupportLanguage | null }) {
  const [target, setTarget] = useState("");
  const [focus, setFocus] = useState("");
  const [playbackRate, setPlaybackRate] = useState(1);
  const originalAudio = useRef<HTMLAudioElement | null>(null);
  const attachOriginalAudio = useCallback((node: HTMLAudioElement | null) => {
    if (originalAudio.current !== node) originalAudio.current?.pause();
    originalAudio.current = node;
  }, []);
  const panel = useRef<HTMLElement | null>(null);
  const disclosure = useRef<HTMLDetailsElement | null>(null);

  const recordingReview = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const host = recordingReview.current,
      audio = originalAudio.current;
    if (host && audio && audioBlob && audioUrl && !recordingBusy && support)
      return mountRecordingReview(host, {
        blob: audioBlob,
        audio,
        level,
        language,
        support,
      });
  }, [audioBlob, audioUrl, recordingBusy, language, level, support]);
  const [referenceMessage, setReferenceMessage] = useState<string | null>(null);
  const [segmentMessage, setSegmentMessage] = useState<string | null>(null);
  const segmentRun = useRef(0);
  const referenceRun = useRef(0);
  const referenceAbort = useRef<AbortController | null>(null);
  const en = language === "en";
  useEffect(() => {
    if (practiceMode === "pronunciation" && disclosure.current)
      disclosure.current.open = true;
  }, [practiceMode]);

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
    panel.current?.querySelectorAll("audio").forEach((audio) => audio.pause());
  }, [recordingBusy]);
  useEffect(() => {
    if (originalAudio.current)
      originalAudio.current.playbackRate = playbackRate;
  }, [audioUrl, recordingBusy, playbackRate]);
  useEffect(() => {
    segmentRun.current++;
    setSegmentMessage(null);
    return () => {
      segmentRun.current++;
    };
  }, [audioUrl, recordingBusy]);
  function listenNear(startSeconds: number) {
    const audio = originalAudio.current;
    if (!audio || recordingBusy || !Number.isFinite(startSeconds)) return;
    const run = ++segmentRun.current;
    setSegmentMessage(null);
    const failed = () => {
      if (segmentRun.current === run)
        setSegmentMessage(
          support === "fa"
            ? "بازشنوی آماده نشد؛ ضبط اصلی را با کنترل پخش بشنو."
            : en
              ? "Could not replay this section; use the original recording control."
              : "Dieser Abschnitt konnte nicht abgespielt werden; nutze die Originalaufnahme.",
        );
    };
    try {
      audio.currentTime = Math.max(0, startSeconds - 0.15);
      void audio.play().catch(failed);
    } catch {
      failed();
    }
  }
  function playReference(value: string, rate = 1) {
    if (recordingBusy) return;
    panel.current?.querySelectorAll("audio").forEach((audio) => audio.pause());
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
        rate,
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
  const contrasts = phoneticPractice(
    focus.trim() || target || transcript,
    language,
  );
  const quietSpans = (waveform?.quietSpans ?? [])
    .filter(
      (span) =>
        Number.isFinite(span.startSeconds) &&
        Number.isFinite(span.endSeconds) &&
        span.startSeconds >= 0 &&
        span.endSeconds > span.startSeconds &&
        span.endSeconds <= (waveform?.durationSeconds ?? 0),
    )
    .slice(0, 5);
  const panelContents = (
    <section
      ref={panel}
      className="record-card speech-practice"
      aria-label={en ? "Read aloud practice" : "Laut lesen"}
      onPlayCapture={(event) => {
        // هر بار فقط همان صوت انتخابی پخش می‌شود؛ صدای مرجع نباید روی ضبط بیفتد.
        referenceRun.current++;
        referenceAbort.current?.abort();
        referenceAbort.current = null;
        panel.current?.querySelectorAll("audio").forEach((audio) => {
          if (audio !== event.target) audio.pause();
        });
      }}
    >
      <div className="record-main">
        <h3>{en ? "Read aloud practice" : "Laut lesen"}</h3>
        <p>
          {en
            ? "Compare your words with the target and listen to both. A text match does not give a pronunciation grade."
            : "Die Erkennung kann Laute übersehen. Prüfe das Transkript; dieser Vergleich bewertet keine Aussprache."}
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
        <StaffOnly>
          {waveform && (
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
          )}
          {transcript.trim() && <p>{discourse.description}</p>}
          {discourse.advanced && (
            <p>
              {en
                ? "Connectors / cautious stance cues"
                : "Konnektoren / vorsichtige Haltung"}
              : {discourse.advanced.connectors.length} /{" "}
              {discourse.advanced.hedges.length}.{" "}
            </p>
          )}
        </StaffOnly>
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
              panel.current
                ?.querySelectorAll("audio")
                .forEach((audio) => audio.pause());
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
        <label>
          {support === "fa"
            ? "واژه یا عبارت کوتاه برای مقایسه"
            : en
              ? "Focus word or phrase"
              : "Fokuswort oder kurze Phrase"}
          <input
            value={focus}
            maxLength={120}
            onChange={(event) => {
              referenceRun.current++;
              referenceAbort.current?.abort();
              referenceAbort.current = null;
              setReferenceMessage(null);
              panel.current
                ?.querySelectorAll("audio")
                .forEach((audio) => audio.pause());
              setFocus(event.target.value);
            }}
          />
        </label>
        <button
          type="button"
          disabled={recordingBusy || !focus.trim()}
          onClick={() => playReference(focus, 0.75)}
        >
          {support === "fa"
            ? "شنیدن آرام بخش انتخابی"
            : en
              ? "Hear focus slowly"
              : "Fokus langsam anhören"}
        </button>
        {referenceMessage && <p role="status">{referenceMessage}</p>}
        {audioUrl && !recordingBusy && waveform?.recordingIssue && (
          <p
            role="status"
            lang={support ?? language}
            dir={support === "fa" ? "rtl" : "ltr"}
          >
            {recordingAdvice(waveform.recordingIssue, support ?? language)}
          </p>
        )}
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
              ref={attachOriginalAudio}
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
            <div ref={recordingReview} />
            <label>
              {support === "fa"
                ? "سرعت ضبط اصلی"
                : en
                  ? "Original recording speed"
                  : "Geschwindigkeit der Originalaufnahme"}
              <select
                aria-label={
                  support === "fa"
                    ? "سرعت ضبط اصلی"
                    : en
                      ? "Original recording speed"
                      : "Geschwindigkeit der Originalaufnahme"
                }
                value={playbackRate}
                onChange={(event) =>
                  setPlaybackRate(Number(event.target.value))
                }
              >
                <option value={1}>
                  {support === "fa" ? "عادی" : en ? "Normal" : "Normal"}
                </option>
                <option value={0.75}>
                  {support === "fa"
                    ? "آهسته، ۰٫۷۵ برابر"
                    : en
                      ? "Slow, 0.75×"
                      : "Langsam, 0,75×"}
                </option>
              </select>
            </label>
            {quietSpans.length > 0 && (
              <section
                aria-label={
                  support === "fa"
                    ? "بازشنوی بخش‌های کم‌صدا"
                    : en
                      ? "Replay quiet sections"
                      : "Leise Abschnitte erneut anhören"
                }
                lang={support === "fa" ? "fa" : language}
                dir={support === "fa" ? "rtl" : "ltr"}
              >
                <p>
                  {support === "fa"
                    ? "این بخش‌ها ممکن است گفتار آرام یا تحت تأثیر نویز باشند. خودت گوش کن و مرز عبارت را بررسی کن؛ این تشخیص تلفظ نیست."
                    : en
                      ? "These sections may be quiet speech or affected by background noise. Listen and check the phrase boundary yourself; this is not a pronunciation diagnosis."
                      : "Diese Abschnitte können leise Sprache sein oder durch Hintergrundgeräusche beeinflusst werden. Höre selbst und prüfe die Phrasengrenze; dies ist keine Aussprachediagnose."}
                </p>
                {quietSpans.map((span, index) => (
                  <button
                    key={`${span.startSeconds}:${span.endSeconds}`}
                    type="button"
                    disabled={recordingBusy}
                    onClick={() => listenNear(span.startSeconds)}
                  >
                    {support === "fa"
                      ? `شنیدن حوالی ثانیهٔ ${span.startSeconds.toFixed(1)}`
                      : en
                        ? `Listen near ${span.startSeconds.toFixed(1)} seconds`
                        : `Bei etwa ${span.startSeconds.toFixed(1)} Sekunden anhören`}
                    {quietSpans.length > 1 ? ` (${index + 1})` : ""}
                  </button>
                ))}
                {segmentMessage && <p role="status">{segmentMessage}</p>}
              </section>
            )}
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
                ? "یک واژه یا عبارت را انتخاب کن، نمونه و ضبط خودت را آرام بشنو و به صداهای آغاز، پایان و تکیه گوش بده."
                : en
                  ? "Choose a short phrase, replay both slowly and listen to its beginning, ending and stress."
                  : "Wähle eine kurze Phrase, höre beide langsam und achte auf Anfang, Ende und Betonung."}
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
            {!comparison.comparable ? (
              en ? (
                "Enter words in both fields. Use up to 200 words and 10,000 characters per text."
              ) : (
                "Gib in beiden Feldern Wörter ein. Verwende höchstens 200 Wörter und 10.000 Zeichen pro Text."
              )
            ) : comparison.edits.length ? (
              describeAnswerEdits(comparison.edits, language)
            ) : (
              <span data-transcript-match="">
                {en
                  ? "The transcript matches the target text. Listen to the recording to check pronunciation."
                  : "Der Transkripttext entspricht dem Zieltext. Höre die Aufnahme an, um die Aussprache zu prüfen."}
              </span>
            )}
          </p>
        )}
        {soundComparisons.length > 0 && (
          <p>
            {support === "fa"
              ? "تفاوت احتمالی واژه‌ها در متن تایپ‌شده یا رونوشت، نه تشخیص از صدا"
              : en
                ? "Possible lexical sound contrasts in the entered transcript, not an audio diagnosis"
                : "Mögliche Wortkontraste im eingegebenen Transkript, keine Audiodiagnose"}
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
              {support === "fa"
                ? "تمرین اختیاری تفاوت آواها؛ خطای تلفظی تشخیص داده نشده است."
                : en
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
                  {pair.words.map((word) => (
                    <button
                      key={word}
                      type="button"
                      disabled={recordingBusy}
                      aria-label={
                        support === "fa"
                          ? `شنیدن آرام ${word} با صدای دستگاه`
                          : support === "en" || (support === null && en)
                            ? `Hear ${word} slowly (device voice)`
                            : `${word} langsam anhören (Gerätestimme)`
                      }
                      onClick={() => playReference(word, 0.75)}
                    >
                      <span lang={language} dir="ltr">
                        {word}
                      </span>{" "}
                      {support === "fa"
                        ? "آهسته"
                        : support === "en" || (support === null && en)
                          ? "slowly"
                          : "langsam"}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}
        <PronunciationCoachCard
          language={language}
          level={level}
          target={target}
          focus={focus}
          transcript={transcript}
          audioBlob={audioBlob}
          audioUrl={audioUrl}
          busy={recordingBusy}
          supportLanguage={support ?? language}
        />
        {/* Only the learner's practice tools inherit their support choice. */}
        <HumanSpeechReview
          key={audioUrl ?? "empty"}
          audioBlob={audioBlob}
          intendedWords={target}
          language={language}
          disabled={recordingBusy}
        />
      </div>
    </section>
  );
  return (
    <>
      {discourse.advanced &&
        textReady &&
        practiceMode === "guided" &&
        !recordingBusy &&
        evidence?.reliable !== false && (
          <details
            className="discourse-feedback"
            data-discourse-tip=""
            lang={language}
            dir="ltr"
          >
            <summary>
              {en
                ? "Link ideas and qualify claims (optional)"
                : "Gedanken verbinden und Aussagen abwägen (freiwillig)"}
            </summary>
            <p className="discourse-questions">
              {discourse.advanced.suggestion}
            </p>
            {support === "fa" && (
              <div data-discourse-fa="" dir="rtl" lang="fa">
                <p>این پرسش‌ها برای بازخوانی متن هستند. نمره‌ای ثبت نمی‌شود.</p>
                {discourse.advanced.featured.length ? (
                  <ul>
                    {discourse.advanced.featured.map(
                      ({ sentence, cue, fa }) => (
                        <li key={cue.start}>
                          جملهٔ {sentence} ·{" "}
                          <bdi lang={language}>{cue.text}</bdi> — {fa}
                        </li>
                      ),
                    )}
                  </ul>
                ) : null}
              </div>
            )}
            <DiscourseReview
              language={language}
              level={level}
              transcript={transcript}
            />
          </details>
        )}
      <details
        className="speech-practice-disclosure"
        ref={disclosure}
        onToggle={(event) => {
          if (event.currentTarget.open) return;
          referenceRun.current++;
          referenceAbort.current?.abort();
          referenceAbort.current = null;
          segmentRun.current++;
          panel.current
            ?.querySelectorAll("audio")
            .forEach((audio) => audio.pause());
        }}
      >
        <summary
          lang={support === "fa" ? "fa" : language}
          dir={support === "fa" ? "rtl" : "ltr"}
        >
          {support === "fa"
            ? "تمرین اختیاری بلندخوانی و بازشنوی"
            : en
              ? "Optional read-aloud practice"
              : "Freiwilliges Lautlesetraining"}
        </summary>
        {panelContents}
      </details>
    </>
  );
}
