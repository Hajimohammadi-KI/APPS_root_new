"use client";

import { useEffect, useId, useState } from "react";
import {
  contextualWords,
  vocabularyEntry,
  vocabularyQuestion,
  followupContext,
  readFollowupDraft,
  saveFollowupDraft,
  readSupportLanguage,
  type ContextVocabularyEntry,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { useReceptivePractice } from "./use-receptive-practice";

type Language = "en" | "de";
const copy =
  (support: SupportLanguage) => (fa: string, en: string, de: string) =>
    support === "fa" ? fa : support === "en" ? en : de;

/** معنیِ تألیفی فقط برای همین ترکیب بررسی می‌شود؛ جملهٔ شخصی هرگز خودکار قبول نمی‌شود. */
function MeaningCheck({
  entry,
  sourceId,
  destination,
  support,
}: Readonly<{
  entry: ContextVocabularyEntry;
  sourceId: string;
  destination: string;
  support: SupportLanguage;
}>) {
  const practice = useReceptivePractice(
    vocabularyQuestion(entry, sourceId, destination, support),
  );
  const question = vocabularyQuestion(entry, sourceId, destination, support);
  const group = useId();
  const t = copy(support);
  return (
    <div>
      <p>
        {t(
          "ترکیب واژگانی",
          "Meaning and collocation",
          "Bedeutung und Wortverbindung",
        )}
        :{" "}
        <span lang={entry.language} dir="ltr">
          {entry.collocation}
        </span>
      </p>
      <p lang={entry.language} dir="ltr">
        {entry.example}
      </p>
      <fieldset>
        <legend>{question.prompt}</legend>
        {question.options.map((o) => (
          <label className="flex min-h-11 items-center gap-2" key={o.id}>
            <input
              type="radio"
              name={group}
              checked={practice.selected === o.id}
              value={o.id}
              onChange={() => practice.select(o.id)}
            />
            {o.label}
          </label>
        ))}
      </fieldset>
      <button
        className="min-h-11 rounded-xl border px-3"
        type="button"
        onClick={practice.check}
      >
        {t("بررسی معنی", "Check meaning", "Bedeutung prüfen")}
      </button>
      {practice.result && (
        <p role="status">
          {practice.result === "correct"
            ? t(
                "معنی این ترکیب درست انتخاب شد.",
                "Correct for this collocation.",
                "Die Bedeutung dieser Wortverbindung stimmt.",
              )
            : practice.result === "try_again"
              ? t(
                  "این معنی با ترکیب سازگار نیست؛ مثال و راهنمای معنی را بررسی کن.",
                  "That meaning does not fit this collocation. Check the example and meaning help.",
                  "Diese Bedeutung passt nicht zur Wortverbindung. Prüfe Beispiel und Hilfe.",
                )
              : t(
                  "ابتدا یک معنی انتخاب کن.",
                  "Choose a meaning first.",
                  "Wähle zuerst eine Bedeutung.",
                )}
        </p>
      )}
      <details>
        <summary>
          {t(
            "دیدن معنی برای کمک",
            "Show meaning for help",
            "Bedeutung als Hilfe anzeigen",
          )}
        </summary>
        <p>{support === "fa" ? entry.meaningFa : entry.meaning}</p>
        <p>
          {t(
            "اگر کمک را دیدی، این تلاش را مرور با کمک در نظر بگیر؛ سطح یا تسلط ثبت نمی‌شود.",
            "Opening this help makes this an assisted review; no mastery or level is recorded.",
            "Mit dieser Hilfe ist es eine unterstützte Wiederholung; Niveau und Beherrschung werden nicht bewertet.",
          )}
        </p>
      </details>
      {practice.saveError && (
        <p role="alert">
          {t(
            "ذخیره انجام نشد؛ پیش از خروج پاسخ را کپی کن.",
            "Could not save. Copy your answer before leaving.",
            "Speichern fehlgeschlagen. Kopiere deine Antwort vor dem Verlassen.",
          )}
        </p>
      )}
    </div>
  );
}

function WordCard({
  word,
  language,
  text,
  sourceId,
  destination,
  support,
}: Readonly<{
  word: string;
  language: Language;
  text: string;
  sourceId: string;
  destination: string;
  support: SupportLanguage;
}>) {
  const [note, setNote] = useState("");
  const [saveError, setSaveError] = useState(false);
  const entry = vocabularyEntry(word, language);
  const t = copy(support);
  const topic = `vocabulary:${sourceId}:${word}`;
  const prompt = `Vocabulary note: ${word}`;
  const context = followupContext(text, [{ prompt: sourceId, answer: word }]);
  useEffect(() => {
    try {
      setNote(
        readFollowupDraft(localStorage, language, topic, context, prompt),
      );
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [language, topic, context, prompt]);
  function save(value: string) {
    setNote(value);
    try {
      setSaveError(
        !saveFollowupDraft(
          localStorage,
          language,
          topic,
          context,
          prompt,
          value,
          Date.now(),
        ),
      );
    } catch {
      setSaveError(true);
    }
  }
  return (
    <details className="rounded-xl border p-3" data-vocabulary-word={word}>
      <summary className="min-h-11 cursor-pointer font-semibold">
        <span lang={language} dir="ltr">
          {word}
        </span>
      </summary>
      {entry ? (
        <MeaningCheck
          entry={entry}
          sourceId={sourceId}
          destination={destination}
          support={support}
        />
      ) : (
        <p>
          {t(
            "برای این واژه معنیِ بررسی‌شده در بانک کوچک اپ نیست. برداشت خودت را از بافت بنویس و با معلم یا فرهنگ معتبر بررسی کن.",
            "This word has no reviewed meaning in the app's small bank. Write your interpretation from context and check it with a teacher or dictionary.",
            "Für dieses Wort enthält die kleine Wortbank keine geprüfte Bedeutung. Notiere deine Deutung aus dem Kontext und prüfe sie mit einer Lehrkraft oder einem Wörterbuch.",
          )}
        </p>
      )}
      <details>
        <summary>
          {t(
            "بازکردن بافت همین درس",
            "Open this lesson's context",
            "Kontext dieser Lektion öffnen",
          )}
        </summary>
        <p className="whitespace-pre-line" lang={language} dir="ltr">
          {text}
        </p>
      </details>
      <label className="block">
        {t(
          "معنی و مثال شخصی من — بدون نمره",
          "My meaning and example — unscored",
          "Meine Bedeutung und mein Beispiel — ohne Bewertung",
        )}
        <textarea
          className="block w-full rounded-xl border p-2"
          rows={3}
          maxLength={4000}
          value={note}
          onChange={(e) => save(e.target.value)}
        />
      </label>
      {saveError && (
        <p role="alert">
          {t(
            "یادداشت ذخیره نشد؛ متن در این صفحه مانده است. پیش از خروج کپی کن.",
            "This note could not be saved; it remains on this page. Copy it before leaving.",
            "Die Notiz konnte nicht gespeichert werden und bleibt auf dieser Seite. Kopiere sie vor dem Verlassen.",
          )}
        </p>
      )}
    </details>
  );
}

/** همان واژه از درس به بافت، بازیابی معنی، یادداشت و صف مرور می‌رسد؛ ارسال خارجی ندارد. */
export function ContextVocabulary({
  language,
  text,
  sourceId,
  destination,
  words,
  supportLanguage,
}: Readonly<{
  language: Language;
  text: string;
  sourceId: string;
  destination: string;
  words?: readonly string[];
  supportLanguage?: SupportLanguage;
}>) {
  const [savedSupport, setSavedSupport] = useState<SupportLanguage>(language);
  useEffect(() => {
    const refresh = () =>
      setSavedSupport(readSupportLanguage(language) ?? language);
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, [language]);
  const support = supportLanguage ?? savedSupport;
  const t = copy(support);
  const selected = [
    ...new Set(words ?? contextualWords(text, language).map((e) => e.word)),
  ].slice(0, 12);
  if (!selected.length) return null;
  return (
    <section
      className="space-y-3"
      data-context-vocabulary
      lang={support}
      dir={support === "fa" ? "rtl" : "ltr"}
    >
      <h4>
        {t(
          "واژگان در بافت و مرور",
          "Vocabulary in context and review",
          "Wortschatz im Kontext und Wiederholung",
        )}
      </h4>
      <p>
        {t(
          "واژه را باز کن، معنی را از بافت بازیابی کن و مثال خودت را بنویس. پاسخ‌های بررسی‌شده به صف مرور خواندن و شنیدن می‌روند.",
          "Open a word, retrieve its meaning in context, and write your own example. Checked meaning questions join your reading and listening review queue.",
          "Öffne ein Wort, rufe seine Bedeutung im Kontext ab und schreibe ein eigenes Beispiel. Geprüfte Bedeutungsfragen kommen in die Lese- und Hörwiederholung.",
        )}
      </p>
      {selected.map((word) => (
        <WordCard
          key={JSON.stringify([sourceId, text, word])}
          language={language}
          sourceId={sourceId}
          text={text}
          word={word}
          destination={destination}
          support={support}
        />
      ))}
    </section>
  );
}
