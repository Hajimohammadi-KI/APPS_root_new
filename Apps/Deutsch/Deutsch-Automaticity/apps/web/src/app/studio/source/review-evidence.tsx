"use client";
import { useEffect, useRef, useState } from "react";
import {
  makeStandardReview,
  reviewDates,
} from "@automaticity/learning-core/speech";
import { ReviewCohort, saveLocal } from "./review-cohort";

type Language = "en" | "de";
type Locale = Language | "fa";
const translate = (locale: Locale) => (fa: string, en: string, de: string) =>
  locale === "fa" ? fa : locale === "de" ? de : en;

// Local time can skip an hour or repeat one at the daylight saving transition.
// Reject ambiguous or normalized input instead of silently shifting a follow-up.
function compute(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/u.test(value)) return null;
  const end = new Date(value);
  if (!Number.isFinite(end.getTime())) return null;
  const local = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19);
  const stamp = value.length === 16 ? value + ":00" : value;
  const tomorrow = new Date(end.getTime() + 86400000);
  const offset =
    (tomorrow.getTimezoneOffset() - end.getTimezoneOffset()) * 60000;
  if (
    local(end) !== stamp ||
    (offset > 0 && local(new Date(end.getTime() + offset)) === stamp)
  )
    return null;
  return reviewDates(end.toISOString(), new Date().toISOString());
}
function Schedule({ locale }: { locale: Locale }) {
  const t = translate(locale);
  const [value, setValue] = useState("");
  const dates = compute(value);
  const format = new Intl.DateTimeFormat(locale + "-u-ca-gregory", {
    dateStyle: "medium",
    timeStyle: "long",
  });
  return (
    <div data-review-dates="">
      <p>
        {t(
          "قبل از تمرین، با رضایت شرکت‌کننده و همکاری معلم، یک نمونهٔ نوشتاری بدون کمک بگیر. بلافاصله بعد از آموزش و در روزهای ۷ و ۳۰ از پرسش‌های متفاوت و از قبل بررسی‌شده استفاده کن.",
          "With consent and a teacher, collect unaided writing before training. Use different, previously vetted tasks immediately after training and on days 7 and 30.",
          "Erhebe mit Einwilligung und einer Lehrkraft vor dem Training eine freie Schreibprobe ohne Hilfe. Nutze direkt danach und an Tag 7 und 30 jeweils andere, vorab geprüfte Aufgaben.",
        )}
      </p>
      <label>
        {t(
          "پایان واقعی آموزش به وقت این دستگاه",
          "Actual end of training in device time",
          "Tatsächliches Trainingsende in Gerätezeit",
        )}
        <input
          type="datetime-local"
          step="1"
          dir="ltr"
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
        />
      </label>
      <div role="status">
        {dates ? (
          <div className="re-progress">
            {dates.map((instant, i) => (
              <div key={instant}>
                <strong>
                  {t(
                    "زودترین زمان برای روز",
                    "Earliest start for day",
                    "Frühester Beginn an Tag",
                  )}{" "}
                  {i ? 30 : 7}
                </strong>{" "}
                <time dateTime={instant}>
                  {format.format(new Date(instant))}
                </time>
              </div>
            ))}
          </div>
        ) : value ? (
          <p>
            {t(
              "یک زمان گذشتهٔ معتبر و بدون ابهام انتخاب کن.",
              "Choose a valid, unambiguous time in the past.",
              "Wähle eine gültige, eindeutige Zeit in der Vergangenheit.",
            )}
          </p>
        ) : null}
      </div>
      <p>
        {t(
          "این تاریخ‌ها فقط برای برنامه‌ریزی‌اند. زمان واقعی، تمرین‌های بین آزمون‌ها و نظر جداگانهٔ دو داور را در فرم هر مرحله ثبت کن. از کد پاسخ استفاده کن و متن شخصی را در فرم ننویس.",
          "These dates only help you plan. Record actual times, intervening practice and two independent judgments on each phase’s forms. Use response codes and keep the writing separate.",
          "Die Termine helfen nur bei der Planung. Halte tatsächliche Zeiten, Übungen dazwischen und zwei unabhängige Urteile in den Phasenbögen fest. Nutze Antwortcodes und bewahre die Texte getrennt auf.",
        )}
      </p>
    </div>
  );
}
// Navigation may reveal a tool but must never trigger the microphone or change a learner's selection.
function reveal(selector: string) {
  const target = document.querySelector<HTMLDetailsElement>(selector);
  if (!target) return;
  target.open = true;
  target.querySelector("summary")?.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}
const sections = ["review-speech", "review-writing", "review-days"] as const;
export function ReviewEvidence({
  language,
  locale,
}: {
  language: Language;
  locale: Locale;
}) {
  const t = translate(locale);
  const titles = [
    t("تلفظ", "Pronunciation", "Aussprache"),
    "C1 / C2",
    t("روزهای ۷ و ۳۰", "Days 7 and 30", "Tag 7 und 30"),
  ];
  const panel = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");
  useEffect(() => {
    // Direct links land on the requested instructions even after Studio hydrates.
    const navigate = () => {
      const id = window.location.hash.slice(1);
      const pos = sections.findIndex((s) => s === id);
      if (!panel.current || (pos < 0 && id !== "review-evidence")) return;
      setActive(Math.max(0, pos));
      reveal("#review-evidence");
    };
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  async function download() {
    setStatus("busy");
    try {
      const html = await makeStandardReview(language);
      saveLocal(
        (language === "en" ? "English" : "German") + "-C1-C2.html",
        html,
        "text/html;charset=utf-8",
      );
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <details
      ref={panel}
      className="review-returns"
      id="review-evidence"
      lang={locale}
      dir={locale === "fa" ? "rtl" : "ltr"}
    >
      <summary>
        {t(
          "فرم‌های داوری و زمان‌بندی آزمون",
          "Teacher forms and follow-up dates",
          "Prüfbögen und Folgetermine",
        )}
      </summary>
      <div className="rr-body">
        <div className="re-nav">
          {sections.map((key, i) => (
            <button
              type="button"
              key={key}
              aria-pressed={i === active}
              aria-controls={key}
              onClick={() => setActive(i)}
            >
              {titles[i]}
            </button>
          ))}
        </div>
        {/* Keep the selected files while switching between instructions. */}
        <div id="review-speech" hidden={active !== 0}>
          <p>
            {t(
              "۱. پیش از ضبط برای پژوهش، رضایت گوینده را برای استفاده و بازبینی خصوصی صدا بگیر. جملهٔ هدف را در تمرین بلندخوانی وارد کن و صدا را ضبط کن.",
              "1. Obtain permission for research and private listening before recording. Enter the target sentence in read-aloud practice and record it.",
              "1. Hole vor der Aufnahme die Einwilligung für Forschung und privates Anhören ein. Trage im Lautlesetraining den Zielsatz ein und nimm ihn auf.",
            )}
          </p>
          <p>
            {t(
              "۲. در بخش بازخورد معلم، «فرم آفلاین با پاسخ JSON» را انتخاب کن. فایل HTML شامل صدای واقعی است. همان فایل را جداگانه به دو مدرس واجد شرایط بده تا پس از شنیدن، هر کدام فقط پاسخ JSON خود را برگردانند.",
              "2. In teacher feedback, select “Offline form with JSON answers”. The HTML includes the actual voice. Give the same file privately to two qualified teachers. Each listens independently and returns only their JSON.",
              "2. Wähle im Lehrkraft-Feedback „Offline-Formular mit JSON-Antworten“. Die HTML-Datei enthält die Stimme. Gib sie zwei qualifizierten Lehrkräften getrennt. Beide hören sie unabhängig an und geben nur ihr eigenes JSON zurück.",
            )}
          </p>
          <button
            type="button"
            className="re-primary"
            onClick={() => reveal(".speech-practice-disclosure")}
          >
            {t(
              "باز کردن تمرین بلندخوانی",
              "Open read-aloud practice",
              "Lautlesetraining öffnen",
            )}
          </button>
          <ReviewCohort language={language} t={t} />
        </div>
        <div id="review-writing" hidden={active !== 1}>
          <p>
            {t(
              "این فرم شامل ۶ نمونهٔ C1 و ۶ نمونهٔ C2 است. دو مدرس واجد شرایط باید جداگانه مفید بودن راهنمای هر متن را بررسی کنند.",
              "This form contains six C1 and six C2 examples. Ask two qualified teachers to independently assess the advice on each text.",
              "Der Bogen enthält sechs C1- und sechs C2-Beispiele. Zwei qualifizierte Lehrkräfte prüfen unabhängig die Hinweise zu jedem Text.",
            )}
          </p>
          <button
            type="button"
            className="re-primary"
            data-standard-download=""
            disabled={status === "busy"}
            onClick={() => void download()}
          >
            {t(
              "دریافت فرم ۱۲ نمونه",
              "Download 12 examples",
              "Bogen mit 12 Beispielen laden",
            )}{" "}
            · {language.toUpperCase()}
          </button>
          {status === "failed" ? (
            <p role="alert">
              {t(
                "فرم آماده نشد. دوباره تلاش کن.",
                "Could not create the form. Try again.",
                "Der Bogen konnte nicht erstellt werden. Versuche es erneut.",
              )}
            </p>
          ) : null}
          <p>
            {t(
              "اصل HTML را نگه دار. همان فایل را به هر دو داور بده. هر کدام فایل را در مرورگر باز کند و با کد جداگانه فقط JSON خودش را برگرداند. برای مقایسه هر سه فایل را انتخاب کن.",
              "Keep the original HTML. Give each teacher the same file to open in a browser. Each uses a different code and returns only their JSON. Compare all three files together.",
              "Bewahre die HTML-Datei auf. Beide öffnen dieselbe Datei im Browser, nutzen verschiedene Kürzel und geben nur ihr eigenes JSON zurück. Wähle alle drei Dateien zum Vergleich aus.",
            )}
          </p>
        </div>
        <div id="review-days" hidden={active !== 2}>
          <Schedule locale={locale} />
        </div>
        {active !== 2 ? (
          <button
            type="button"
            data-open-pair=""
            onClick={() => reveal("[data-review-pair]")}
          >
            {t(
              "مقایسهٔ دو پاسخ",
              "Compare both returns",
              "Beide Antworten vergleichen",
            )}
          </button>
        ) : null}
      </div>
    </details>
  );
}
