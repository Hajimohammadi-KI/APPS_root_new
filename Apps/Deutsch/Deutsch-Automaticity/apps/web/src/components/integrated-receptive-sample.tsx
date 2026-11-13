"use client";

import { type ReceptiveSample } from "@grammar/content";
import type { SupportLanguage } from "@automaticity/learning-core/automaticity";
import { useId, useState } from "react";
import { useReceptivePractice } from "./use-receptive-practice";

const copy = {
  fa: {
    title: "نمونهٔ خواندن و شنیدن",
    secondTitle: "نمونهٔ دوم خواندن و شنیدن",
    scope:
      "فقط همین سؤال بررسی می‌شود. انتخاب و سابقهٔ بررسی روی دستگاه ذخیره می‌شوند و نتیجه سطح زبان را تعیین نمی‌کند.",
    listen: "شنیدن با صدای محلی دستگاه",
    show: "نمایش متن برای خواندن",
    check: "بررسی پاسخ",
    missing: "ابتدا یک گزینه را انتخاب کن.",
    wrong: "هنوز درست نیست؛ متن را دوباره بررسی کن.",
    correct: "درست است؛ پاسخ از متن به دست می‌آید.",
    noVoice: "صدای محلی آلمانی در دسترس نیست؛ می‌توانی متن را بخوانی.",
  },
  en: {
    title: "Reading and listening sample",
    secondTitle: "Second reading and listening sample",
    scope:
      "Only this question is checked. Choices and checked attempts are saved on this device; they do not establish your language level.",
    listen: "Listen with a local device voice",
    show: "Show the text for reading",
    check: "Check answer",
    missing: "Choose an answer first.",
    wrong: "Not yet; check the text again.",
    correct: "Correct; the answer follows from the text.",
    noVoice:
      "A local German voice is unavailable; you can read the text instead.",
  },
  de: {
    title: "Lese- und Hörbeispiel",
    secondTitle: "Zweites Lese- und Hörbeispiel",
    scope:
      "Nur diese Frage wird geprüft. Auswahl und Prüfversuche bleiben auf diesem Gerät und bestimmen kein Sprachniveau.",
    listen: "Mit lokaler Gerätestimme hören",
    show: "Text zum Lesen anzeigen",
    check: "Antwort prüfen",
    missing: "Wähle zuerst eine Antwort.",
    wrong: "Noch nicht richtig; prüfe den Text erneut.",
    correct: "Richtig; die Antwort ergibt sich aus dem Text.",
    noVoice:
      "Keine lokale deutsche Stimme verfügbar; du kannst den Text lesen.",
  },
} as const;

export function IntegratedReceptiveSample({
  sample,
  language,
  ordinal = 1,
}: Readonly<{
  sample: ReceptiveSample;
  language: SupportLanguage;
  ordinal?: number;
}>) {
  const groupName = `receptive-${sample.level}-${useId()}`;
  const practice = useReceptivePractice({
    language: "de",
    id: `${sample.level}:${ordinal}`,
    revision: sample.passage,
    title: `${sample.level} · ${ordinal}`,
    destination: `/fertigkeiten?level=${sample.level}`,
    prompt: sample.question,
    options: sample.options,
    correctId: sample.correctId,
  });
  const { selected, result } = practice;
  const [audioMessage, setAudioMessage] = useState("");
  const ui = copy[language];

  function playLocally() {
    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      setAudioMessage(ui.noVoice);
      return;
    }
    const voice = window.speechSynthesis
      .getVoices()
      .find(
        (candidate) =>
          candidate.localService && /^de(?:-|$)/i.test(candidate.lang),
      );
    if (!voice) {
      setAudioMessage(ui.noVoice);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(sample.passage);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setAudioMessage("");
  }

  const explanation =
    language === "fa"
      ? sample.explanationFa
      : language === "en"
        ? sample.explanationEn
        : sample.explanationDe;
  const hint =
    language === "fa"
      ? sample.hintFa
      : language === "en"
        ? sample.hintEn
        : sample.hintDe;

  return (
    <details className="mt-4 rounded-2xl border bg-background p-4">
      <summary className="min-h-11 cursor-pointer font-bold">
        {ordinal === 1
          ? ui.title
          : ordinal === 2
            ? ui.secondTitle
            : `${ui.title} · ${ordinal}`}
      </summary>
      <div
        className="space-y-4"
        dir={language === "fa" ? "rtl" : "ltr"}
        lang={language}
      >
        <p className="text-sm leading-6 text-muted-foreground">{ui.scope}</p>
        <button
          className="min-h-11 rounded-xl border px-4 font-semibold"
          onClick={playLocally}
          type="button"
        >
          {ui.listen}
        </button>
        {audioMessage ? <p role="status">{audioMessage}</p> : null}
        <details className="rounded-xl border p-3">
          <summary className="min-h-11 cursor-pointer font-semibold">
            {ui.show}
          </summary>
          <p className="whitespace-pre-line leading-7" dir="ltr" lang="de">
            {sample.passage}
          </p>
        </details>
        <fieldset className="space-y-2">
          <legend className="font-bold leading-7" dir="ltr" lang="de">
            {sample.question}
          </legend>
          {language === "fa" ? <p>{sample.questionFa}</p> : null}
          {language === "en" ? <p>{sample.questionEn}</p> : null}
          {sample.options.map((option) => (
            <label
              className="flex min-h-11 items-center gap-3 rounded-xl border px-3"
              dir="ltr"
              key={option.id}
              lang="de"
            >
              <input
                checked={selected === option.id}
                name={groupName}
                onChange={() => practice.select(option.id)}
                type="radio"
                value={option.id}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        <button
          className="min-h-11 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
          onClick={practice.check}
          type="button"
        >
          {ui.check}
        </button>
        {result ? (
          <div
            aria-live="polite"
            className="rounded-xl border p-3"
            role="status"
          >
            <p>
              {result === "correct"
                ? ui.correct
                : result === "try_again"
                  ? ui.wrong
                  : ui.missing}
            </p>
            {result === "correct" ? (
              <p className="mt-2">{explanation}</p>
            ) : null}
            {result === "try_again" ? <p className="mt-2">{hint}</p> : null}
          </div>
        ) : null}
        {practice.dueAt !== null && (
          <p>
            {language === "fa"
              ? practice.dueAt <= Date.now()
                ? "این سؤال آمادهٔ مرور است؛ بخش مرور خواندن و شنیدن را باز کن."
                : `مرور بعدی: ${new Date(practice.dueAt).toLocaleDateString("fa-IR")}`
              : language === "de"
                ? `Nächste Wiederholung: ${new Date(practice.dueAt).toLocaleDateString("de-DE")}`
                : `Next review: ${new Date(practice.dueAt).toLocaleDateString("en-GB")}`}
          </p>
        )}
        {practice.saveError && (
          <p role="alert">
            {language === "fa"
              ? "ذخیره انجام نشد. پیش از خروج، پاسخ را کپی کن و این صفحه را باز نگه دار."
              : language === "de"
                ? "Die Auswahl konnte nicht gespeichert werden. Kopiere sie vor dem Verlassen dieser Seite."
                : "This choice could not be saved. Copy it before leaving this page."}
          </p>
        )}
      </div>
    </details>
  );
}
