"use client";
import { useEffect, useId, useState } from "react";
import {
  loadReceptiveRecords,
  readSupportLanguage,
  receptiveDue,
  receptiveOutcome,
  receptiveQuestionIdentity,
  saveReceptiveChoice,
  type ReceptivePractice,
  type ReceptiveQuestion,
} from "@automaticity/learning-core/automaticity";

const copy =
  (fa: boolean, language: "en" | "de") =>
  (farsi: string, english: string, german: string) =>
    fa ? farsi : language === "en" ? english : german;

export function RecallQuestion({
  question,
  fa,
}: Readonly<{ question: ReceptiveQuestion; fa: boolean }>) {
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const group = useId();
  const t = copy(fa, question.language);
  function check() {
    try {
      if (
        !saveReceptiveChoice(
          window.localStorage,
          question,
          selected,
          Date.now(),
          true,
        )
      ) {
        setMessage(
          t(
            "ذخیره انجام نشد؛ پاسخ را کپی کن.",
            "Could not save; copy your answer.",
            "Speichern fehlgeschlagen; kopiere deine Antwort.",
          ),
        );
        return;
      }
      setMessage(
        receptiveOutcome(question, selected) === "correct"
          ? t(
              "پاسخ درست است؛ زمان مرور بعدی ثبت شد.",
              "Correct. The next review has been scheduled.",
              "Richtig. Die nächste Wiederholung wurde geplant.",
            )
          : t(
              "هنوز درست نیست؛ متن همین نسخه را دوباره بررسی کن.",
              "Not yet. Check the material for this version.",
              "Noch nicht richtig. Prüfe den Text dieser Fassung.",
            ),
      );
      window.dispatchEvent(new Event("automaticity:receptive-change"));
    } catch {
      setMessage(
        t(
          "ذخیره در دسترس نیست؛ پاسخ را کپی کن.",
          "Storage unavailable; copy your answer.",
          "Speicher nicht verfügbar; kopiere deine Antwort.",
        ),
      );
    }
  }
  return (
    <details className="mt-2">
      <summary>
        {t(
          "شروع مرور همین سؤال",
          "Retrieve this question again",
          "Diese Frage erneut abrufen",
        )}
      </summary>
      <p>
        {t(
          "ابتدا بدون بازکردن متن و پاسخ‌های قبلی انتخاب کن. اگر متن را دیدی، این تلاش مرور با کمک است؛ نمرهٔ یادآوری مستقل ثبت نمی‌شود.",
          "Choose before opening the material or earlier answers. Using them is supported review; no independent-retention score is recorded.",
          "Wähle zunächst ohne Text und frühere Antworten. Mit diesen Hilfen ist es unterstütztes Üben; eine eigenständige Behaltensleistung wird nicht bewertet.",
        )}
      </p>
      <fieldset>
        <legend dir="ltr">{question.prompt}</legend>
        {question.options.map((o) => (
          <label
            className="flex min-h-11 items-center gap-3"
            key={o.id}
            dir="ltr"
          >
            <input
              type="radio"
              name={group}
              value={o.id}
              checked={selected === o.id}
              onChange={() => {
                setSelected(o.id);
                setMessage("");
              }}
            />
            {o.label}
          </label>
        ))}
      </fieldset>
      <button
        className="min-h-11 rounded border px-4"
        type="button"
        disabled={!selected}
        onClick={check}
      >
        {t(
          "بررسی و ثبت مرور",
          "Check and save review",
          "Wiederholung prüfen und speichern",
        )}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}

/** Separate checked practice and scheduled review, never a proficiency or retention grade. */
export function ReceptiveReviewSummary({
  language,
}: Readonly<{ language: "en" | "de" }>) {
  const [records, setRecords] = useState<ReceptivePractice[]>([]);
  const [fa, setFa] = useState(language === "de");
  const [unavailable, setUnavailable] = useState(false);
  const t = copy(fa, language);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      const snapshot = loadReceptiveRecords(
        () => window.localStorage,
        language,
      );
      setUnavailable(!snapshot.available);
      if (!snapshot.available) return;
      const checked = snapshot.records.filter((r) => r.attempts.length > 0);
      setRecords(checked);
      setFa(readSupportLanguage(language) === "fa");
      if (timer) clearTimeout(timer);
      const next = Math.min(
        ...checked.flatMap((r) =>
          r.dueAt !== null && r.dueAt > Date.now() ? [r.dueAt] : [],
        ),
      );
      if (Number.isFinite(next))
        timer = setTimeout(
          refresh,
          Math.min(Math.max(50, next - Date.now() + 50), 2147483647),
        );
    };
    refresh();
    window.addEventListener("automaticity:receptive-change", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("automaticity:receptive-change", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      if (timer) clearTimeout(timer);
    };
  }, [language]);
  const due = records.filter((r) => receptiveDue(r, Date.now()));
  return (
    <details
      id="receptive-reviews"
      className="receptive-review-summary rounded-2xl border p-4"
      dir={fa ? "rtl" : "ltr"}
    >
      <summary
        className="min-h-11 cursor-pointer font-bold"
        lang={fa ? "fa" : language}
      >
        {t(
          `مرور خواندن و شنیدن · ${due.length} سؤال در نوبت`,
          `Reading and listening reviews · ${due.length} due`,
          `Lese- und Hörwiederholungen · ${due.length} fällig`,
        )}
      </summary>
      <p>
        {t(
          "انتخاب‌ها و بررسی‌ها روی این دستگاه ذخیره می‌شوند. پاسخ غلط آمادهٔ مرور است؛ با پاسخ درست در موعد، فاصلهٔ مرور می‌تواند بیشتر شود. این‌ها نمرهٔ سطح زبان نیستند.",
          "Choices and checks are saved on this device. Wrong answers are ready for review; after a correct due review, the interval can grow. These are not language-level scores.",
          "Auswahl und Prüfversuche bleiben auf diesem Gerät. Falsche Antworten sind zur Wiederholung bereit; nach einer richtigen fälligen Wiederholung kann der Abstand wachsen. Das sind keine Sprachniveaunoten.",
        )}
      </p>
      {unavailable ? (
        <p role="alert">
          {t(
            "ذخیرهٔ دستگاه در دسترس نیست؛ پاسخ‌های این صفحه را پیش از خروج کپی کن.",
            "Device storage is unavailable. Copy this page's answers before leaving.",
            "Der Gerätespeicher ist nicht verfügbar. Kopiere die Antworten vor dem Verlassen.",
          )}
        </p>
      ) : records.length === 0 ? (
        <p>
          {t(
            "هنوز پاسخ بررسی‌شده‌ای ثبت نشده است.",
            "No checked responses yet.",
            "Noch keine geprüften Antworten.",
          )}
        </p>
      ) : null}
      <ul className="space-y-3">
        {records.map((r) => (
          <li
            className="rounded-xl border p-3"
            key={receptiveQuestionIdentity(r.question)}
          >
            <a
              className="font-semibold underline"
              href={r.question.destination}
            >
              {r.question.title}
            </a>
            <p dir="ltr">{r.question.prompt}</p>
            <p>
              {receptiveDue(r, Date.now())
                ? t(
                    "آمادهٔ مرور",
                    "Ready for review",
                    "Zur Wiederholung bereit",
                  )
                : t("مرور بعدی: ", "Next review: ", "Nächste Wiederholung: ")}
              {!receptiveDue(r, Date.now()) && r.dueAt !== null
                ? new Date(r.dueAt).toLocaleDateString(
                    fa ? "fa-IR" : language === "de" ? "de-DE" : "en-GB",
                  )
                : ""}
            </p>
            <RecallQuestion question={r.question} fa={fa} />
            <details>
              <summary>
                {t(
                  "پاسخ‌ها و متن همین نسخه",
                  "Responses and material for this version",
                  "Antworten und Text dieser Fassung",
                )}
              </summary>
              <p dir="ltr" className="whitespace-pre-line">
                {r.question.revision}
              </p>
              <ul>
                {r.attempts.map((a, i) => (
                  <li key={i} dir="ltr">
                    {
                      r.question.options.find((o) => o.id === a.selectedId)
                        ?.label
                    }{" "}
                    ·{" "}
                    {receptiveOutcome(r.question, a.selectedId) === "correct"
                      ? t("درست", "Correct", "Richtig")
                      : t("نیازمند مرور", "Needs review", "Wiederholung nötig")}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </details>
  );
}
