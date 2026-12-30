"use client";

import type { ReceptiveSample } from "@grammar/content";
import type { SupportLanguage } from "@automaticity/learning-core/automaticity";
import { useEffect, useRef, useState } from "react";
import { ReceptiveQuestionCard } from "./receptive-question-card";
import { ContextVocabulary } from "./context-vocabulary";
import { playLocalSpeechReference } from "@automaticity/learning-core/speech";

/** دو جریان جدا نگه داشته می‌شوند تا تعویض مهارت، انتخاب ذخیره‌نشده را هم دور نریزد. */
export function IntegratedReceptiveSample({
  sample,
  language,
  ordinal = 1,
}: Readonly<{
  sample: ReceptiveSample;
  language: SupportLanguage;
  ordinal?: number;
}>) {
  const [mode, setMode] = useState<"reading" | "listening">("reading");
  const [audioMessage, setAudioMessage] = useState("");
  const [playing, setPlaying] = useState(false);
  const activeSpeech = useRef<AbortController | null>(null);
  const label = (fa: string, en: string, de: string) =>
    language === "fa" ? fa : language === "en" ? en : de;
  const spoken = sample.listeningPassage ?? sample.passage;
  const readingChecks = [sample, ...(sample.additionalChecks ?? [])];
  const listeningChecks = sample.listeningChecks ?? readingChecks;
  const scope = label(
    "پاسخ‌های خواندن و شنیدن جداگانه ذخیره و بررسی می‌شوند. این تمرین‌ها تعیین سطح نیستند؛ صدای شنیدن رایانه‌ای است.",
    "Reading and listening answers are saved and checked separately. These are practice checks, not a level assessment; the audio uses a computer voice.",
    "Antworten zum Lesen und Hören werden getrennt gespeichert und geprüft. Dies sind Übungen, keine Einstufung; die Hörtexte verwenden eine Computerstimme.",
  );
  useEffect(() => {
    return () => {
      if (activeSpeech.current) {
        const controller = activeSpeech.current;
        activeSpeech.current = null;
        controller.abort();
      }
    };
  }, [spoken, mode]);
  function stop() {
    if (activeSpeech.current) {
      const controller = activeSpeech.current;
      activeSpeech.current = null;
      controller.abort();
    }
    setPlaying(false);
  }
  function playLocally() {
    stop();
    const controller = new AbortController();
    activeSpeech.current = controller;
    const unavailable = () => {
      if (activeSpeech.current !== controller) return;
      activeSpeech.current = null;
      setPlaying(false);
      setAudioMessage(
        label(
          "صدای محلی آلمانی در دسترس نیست؛ می‌توانی رونوشت را باز کنی.",
          "A local German voice is unavailable; you can open the transcript.",
          "Keine lokale deutsche Stimme verfügbar; du kannst das Transkript öffnen.",
        ),
      );
    };
    setPlaying(true);
    setAudioMessage("");
    if (
      !playLocalSpeechReference(spoken, "de-DE", unavailable, undefined, {
        signal: controller.signal,
        maxTextLength: 10000,
        onEnd: () => {
          if (activeSpeech.current === controller) {
            activeSpeech.current = null;
            setPlaying(false);
          }
        },
      })
    )
      unavailable();
  }
  const title = label(
    "نمونهٔ خواندن و شنیدن",
    "Reading and listening sample",
    "Lese- und Hörbeispiel",
  );
  return (
    <details
      data-receptive-sample={`${sample.level}:${ordinal}`}
      className="mt-4 rounded-2xl border bg-background p-4"
      onToggle={(event) => {
        if (!event.currentTarget.open) stop();
      }}
    >
      <summary className="min-h-11 cursor-pointer font-bold">
        {ordinal === 1
          ? title
          : ordinal === 2
            ? label(
                "نمونهٔ دوم خواندن و شنیدن",
                "Second reading and listening sample",
                "Zweites Lese- und Hörbeispiel",
              )
            : `${title} · ${ordinal}`}
      </summary>
      <div
        className="space-y-4"
        dir={language === "fa" ? "rtl" : "ltr"}
        lang={language}
      >
        <p className="text-sm leading-6 text-muted-foreground">{scope}</p>
        <fieldset className="flex min-w-0 flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">{label(
            "مهارت تمرین",
            "Practice skill",
            "Übungsfertigkeit",
          )}</legend>
          <button
            type="button"
            aria-pressed={mode === "reading"}
            className="min-h-11 rounded-xl border px-4 font-semibold"
            onClick={() => {
              stop();
              setMode("reading");
            }}
          >
            {label("خواندن", "Reading", "Lesen")}
          </button>
          <button
            type="button"
            aria-pressed={mode === "listening"}
            className="min-h-11 rounded-xl border px-4 font-semibold"
            onClick={() => {
              stop();
              setMode("listening");
            }}
          >
            {label("شنیدن", "Listening", "Hören")}
          </button>
        </fieldset>
        <section
          data-receptive-mode="reading"
          hidden={mode !== "reading"}
          aria-label={label(
            "متن و سؤال‌های خواندن",
            "Reading text and questions",
            "Lesetext und Fragen",
          )}
          className="space-y-4"
        >
          <details className="rounded-xl border p-3">
            <summary className="min-h-11 cursor-pointer font-semibold">
              {label(
                "نمایش متن برای خواندن",
                "Show the text for reading",
                "Text zum Lesen anzeigen",
              )}
            </summary>
            <p className="whitespace-pre-line leading-7" dir="ltr" lang="de">
              {sample.passage}
            </p>
          </details>
          {readingChecks.map((question, index) => (
            <ReceptiveQuestionCard
              key={`reading:${index}`}
              question={question}
              language={language}
              number={index + 1}
              id={
                index === 0
                  ? `${sample.level}:${ordinal}`
                  : `${sample.level}:${ordinal}:reading:${index + 1}`
              }
              revision={sample.passage}
              title={`${sample.level} · ${ordinal} · Lesen · ${index + 1}`}
              destination={`/fertigkeiten?level=${sample.level}`}
            />
          ))}
        </section>
        <section
          data-receptive-mode="listening"
          hidden={mode !== "listening"}
          aria-label={label(
            "صدا و سؤال‌های شنیدن",
            "Listening audio and questions",
            "Hörtext und Fragen",
          )}
          className="space-y-4"
        >
          <p>
            {label(
              "ابتدا گوش کن و پاسخ بده؛ سپس برای بازبینی رونوشت را باز کن.",
              "Listen and answer first; then open the transcript to review.",
              "Höre zuerst und antworte; öffne danach das Transkript zur Kontrolle.",
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-xl border px-4 font-semibold"
              onClick={playLocally}
              type="button"
            >
              {label(
                "شنیدن با صدای محلی دستگاه",
                "Listen with a local device voice",
                "Mit lokaler Gerätestimme hören",
              )}
            </button>
            <button
              className="min-h-11 rounded-xl border px-4"
              onClick={stop}
              disabled={!playing}
              type="button"
            >
              {label("توقف صدا", "Stop audio", "Wiedergabe stoppen")}
            </button>
          </div>
          {audioMessage ? <p role="status">{audioMessage}</p> : null}
          <details className="rounded-xl border p-3">
            <summary className="min-h-11 cursor-pointer font-semibold">
              {label(
                "نمایش رونوشت برای بازبینی",
                "Show transcript for review",
                "Transkript zur Kontrolle anzeigen",
              )}
            </summary>
            <p className="whitespace-pre-line leading-7" dir="ltr" lang="de">
              {spoken}
            </p>
          </details>
          {listeningChecks.map((question, index) => (
            <ReceptiveQuestionCard
              key={`listening:${index}`}
              question={question}
              language={language}
              number={index + 1}
              id={`${sample.level}:${ordinal}:listening:${index + 1}`}
              revision={spoken}
              title={`${sample.level} · ${ordinal} · Hören · ${index + 1}`}
              destination={`/fertigkeiten?level=${sample.level}`}
            />
          ))}
        </section>
        <ContextVocabulary
          language="de"
          supportLanguage={language}
          sourceId={`receptive:${sample.level}:${ordinal}`}
          destination={`/fertigkeiten?level=${sample.level}`}
          text={sample.passage}
        />
      </div>
    </details>
  );
}
