"use client";

import type { ReceptiveSample } from "@grammar/content";
import type { SupportLanguage } from "@automaticity/learning-core/automaticity";
import { useId } from "react";
import { useReceptivePractice } from "./use-receptive-practice";

type Question = NonNullable<ReceptiveSample["additionalChecks"]>[number];

/** هر سؤال شناسه و نسخهٔ مستقل دارد؛ انتخاب سؤال دیگر یا مهارت دیگر را بازنویسی نمی‌کند. */
export function ReceptiveQuestionCard({
  question,
  language,
  id,
  revision,
  title,
  destination,
  number,
}: Readonly<{
  question: Question;
  language: SupportLanguage;
  id: string;
  revision: string;
  title: string;
  destination: string;
  number: number;
}>) {
  const groupName = `receptive-${useId()}`;
  const practice = useReceptivePractice({
    language: "de",
    id,
    revision,
    title,
    destination,
    prompt: question.question,
    options: question.options,
    correctId: question.correctId,
  });
  const label = (fa: string, en: string, de: string) =>
    language === "fa" ? fa : language === "en" ? en : de;
  const explanation =
    language === "fa"
      ? question.explanationFa
      : language === "en"
        ? question.explanationEn
        : question.explanationDe;
  const hint =
    language === "fa"
      ? question.hintFa
      : language === "en"
        ? question.hintEn
        : question.hintDe;
  return (
    <article
      className="space-y-3 rounded-xl border p-3"
      data-receptive-question={id}
    >
      <p className="text-sm font-semibold">
        {label(`سؤال ${number}`, `Question ${number}`, `Frage ${number}`)}
      </p>
      <fieldset className="space-y-2">
        <legend className="font-bold leading-7" dir="ltr" lang="de">
          {question.question}
        </legend>
        {language === "fa" ? (
          <p>{question.questionFa}</p>
        ) : language === "en" ? (
          <p>{question.questionEn}</p>
        ) : null}
        {question.options.map((option) => (
          <label
            className="flex min-h-11 items-center gap-3 rounded-xl border px-3"
            dir="ltr"
            lang="de"
            key={option.id}
          >
            <input
              checked={practice.selected === option.id}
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
        {label("بررسی پاسخ", "Check answer", "Antwort prüfen")}
      </button>
      {practice.result ? (
        <div aria-live="polite" className="rounded-xl border p-3" role="status">
          <p>
            {practice.result === "correct"
              ? label(
                  "درست است؛ پاسخ از متن به دست می‌آید.",
                  "Correct; the answer follows from the text.",
                  "Richtig; die Antwort ergibt sich aus dem Text.",
                )
              : practice.result === "try_again"
                ? label(
                    "هنوز درست نیست؛ شواهد متن را دوباره بررسی کن.",
                    "Not yet; check the evidence in the text again.",
                    "Noch nicht richtig; prüfe die Belege im Text erneut.",
                  )
                : label(
                    "ابتدا یک گزینه را انتخاب کن.",
                    "Choose an answer first.",
                    "Wähle zuerst eine Antwort.",
                  )}
          </p>
          {practice.result === "correct" ? (
            <p className="mt-2">{explanation}</p>
          ) : practice.result === "try_again" ? (
            <p className="mt-2">{hint}</p>
          ) : null}
        </div>
      ) : null}
      {practice.dueAt !== null ? (
        <p>
          {language === "fa"
            ? practice.dueAt <= Date.now()
              ? "این سؤال آمادهٔ مرور است؛ بخش مرور خواندن و شنیدن را باز کن."
              : `مرور بعدی: ${new Date(practice.dueAt).toLocaleDateString("fa-IR")}`
            : language === "de"
              ? `Nächste Wiederholung: ${new Date(practice.dueAt).toLocaleDateString("de-DE")}`
              : `Next review: ${new Date(practice.dueAt).toLocaleDateString("en-GB")}`}
        </p>
      ) : null}
      {practice.saveError ? (
        <p role="alert">
          {label(
            "ذخیره انجام نشد. پیش از خروج، پاسخ را کپی کن و این صفحه را باز نگه دار.",
            "This choice could not be saved. Copy it before leaving this page.",
            "Die Auswahl konnte nicht gespeichert werden. Kopiere sie vor dem Verlassen dieser Seite.",
          )}
        </p>
      ) : null}
    </article>
  );
}
