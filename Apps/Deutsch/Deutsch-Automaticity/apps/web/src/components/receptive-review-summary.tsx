"use client";
import { useEffect, useState } from "react";
import {
  listReceptivePractice,
  readSupportLanguage,
  receptiveDue,
  receptiveOutcome,
  saveReceptiveChoice,
  type ReceptivePractice,
  type ReceptiveQuestion,
} from "@automaticity/learning-core/automaticity";

function RecallQuestion({
  question,
  fa,
}: Readonly<{ question: ReceptiveQuestion; fa: boolean }>) {
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const group = JSON.stringify([
    question.id,
    question.revision,
    question.prompt,
  ]);
  return (
    <details className="mt-2">
      <summary>
        {fa ? "شروع مرور همین سؤال" : "Retrieve this question again"}
      </summary>
      <p>
        {fa
          ? "ابتدا بدون بازکردن متن و پاسخ‌های قبلی انتخاب کن. اگر متن را دیدی، این تلاش مرور با کمک است؛ نمرهٔ یادآوری مستقل ثبت نمی‌شود."
          : "Choose before opening the material or earlier answers. Using them is supported review; no independent-retention score is recorded."}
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
        type="button"
        disabled={!selected}
        className="min-h-11 rounded border px-4"
        onClick={() => {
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
                fa
                  ? "ذخیره انجام نشد؛ پاسخ را کپی کن."
                  : "Could not save; copy your answer.",
              );
              return;
            }
            const correct = receptiveOutcome(question, selected) === "correct";
            setMessage(
              fa
                ? correct
                  ? "پاسخ درست است؛ مرور بعدی برای فردا ثبت شد."
                  : "هنوز درست نیست؛ متن همین نسخه را دوباره بررسی کن."
                : correct
                  ? "Correct. Next review is tomorrow."
                  : "Not yet. Check the material for this version.",
            );
            window.dispatchEvent(new Event("automaticity:receptive-change"));
          } catch {
            setMessage(
              fa
                ? "ذخیره در دسترس نیست؛ پاسخ را کپی کن."
                : "Storage unavailable; copy your answer.",
            );
          }
        }}
      >
        {fa ? "بررسی و ثبت مرور" : "Check and save review"}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}

/** Receptive attempts have their own review queue; they never become a grammar or level score. */
export function ReceptiveReviewSummary({
  language,
}: Readonly<{ language: "en" | "de" }>) {
  const [records, setRecords] = useState<ReceptivePractice[]>([]);
  const [fa, setFa] = useState(language === "de");
  useEffect(() => {
    const refresh = () => {
      setRecords(
        listReceptivePractice(window.localStorage, language).filter(
          (r) => r.attempts.length > 0,
        ),
      );
      setFa(readSupportLanguage(language) === "fa");
    };
    refresh();
    window.addEventListener("automaticity:receptive-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("automaticity:receptive-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [language]);
  const due = records.filter((r) => receptiveDue(r, Date.now()));
  return (
    <details
      className="receptive-review-summary rounded-2xl border p-4"
      dir={fa ? "rtl" : "ltr"}
    >
      <summary className="min-h-11 cursor-pointer font-bold">
        {fa
          ? `مرور خواندن و شنیدن · ${due.length} سؤال در نوبت`
          : `Reading and listening reviews · ${due.length} due`}
      </summary>
      <p>
        {fa
          ? "انتخاب‌ها و بررسی‌ها روی این دستگاه ذخیره می‌شوند. پاسخ غلط برای مرور آماده است؛ پس از پاسخ درست، مرور بعدی فرداست. این‌ها نمرهٔ سطح زبان نیستند."
          : "Choices and checks are saved on this device. Wrong answers are ready for review; a correct answer schedules tomorrow's retrieval. These are not language-level scores."}
      </p>
      {records.length === 0 ? (
        <p>
          {fa
            ? "هنوز پاسخ بررسی‌شده‌ای ثبت نشده است."
            : "No checked responses yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {records.map((r) => (
            <li
              key={JSON.stringify([
                r.question.id,
                r.question.revision,
                r.question.prompt,
              ])}
              className="rounded-xl border p-3"
            >
              <a
                className="font-semibold underline"
                href={r.question.destination}
              >
                {r.question.title}
              </a>
              <p dir="ltr">{r.question.prompt}</p>
              <p>
                {fa
                  ? receptiveDue(r, Date.now())
                    ? "آمادهٔ مرور"
                    : "مرور بعدی: "
                  : receptiveDue(r, Date.now())
                    ? "Ready for review"
                    : "Next review: "}
                {!receptiveDue(r, Date.now()) && r.dueAt !== null
                  ? new Date(r.dueAt).toLocaleDateString(fa ? "fa-IR" : "en-GB")
                  : ""}
              </p>
              <RecallQuestion question={r.question} fa={fa} />
              <details>
                <summary>
                  {fa
                    ? "پاسخ‌ها و متن همین نسخه"
                    : "Responses and material for this version"}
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
                        ? fa
                          ? "درست"
                          : "Correct"
                        : fa
                          ? "نیازمند مرور"
                          : "Needs review"}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
