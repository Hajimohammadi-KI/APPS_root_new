"use client";
import { useEffect, useRef, useState } from "react";
import {
  makeStandardReview,
  reviewDates,
} from "@automaticity/learning-core/speech";
import { ReviewCohort, saveLocal } from "./review-cohort";

type Language = "en" | "de";
// Use the course language for dates, instructions and validation errors.
const translate = (locale: Language) => (en: string, de: string) =>
  locale === "de" ? de : en;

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
  const stamp = value.length === 16 ? `${value}:00` : value;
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
function Schedule({ locale }: { locale: Language }) {
  const t = translate(locale);
  const [value, setValue] = useState("");
  const dates = compute(value);
  const format = new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, {
    dateStyle: "medium",
    timeStyle: "long",
  });
  return (
    <div data-review-dates="">
      <p>
        {t(
          "With consent and a teacher, collect unaided writing before training. Use different, previously vetted tasks immediately after training and on days 7 and 30.",
          "Erhebe mit Einwilligung und einer Lehrkraft vor dem Training eine freie Schreibprobe ohne Hilfe. Nutze direkt danach und an Tag 7 und 30 jeweils andere, vorab geprüfte Aufgaben.",
        )}
      </p>
      <label>
        {t(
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
                  {t("Earliest start for day", "Frühester Beginn an Tag")}{" "}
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
              "Choose a valid, unambiguous time in the past.",
              "Wähle eine gültige, eindeutige Zeit in der Vergangenheit.",
            )}
          </p>
        ) : null}
      </div>
      <p>
        {t(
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
const sections: readonly string[] = [
  "review-speech",
  "review-writing",
  "review-days",
];
// Deep links can open this section before the learner interface hydrates.
export function ReviewEvidence({ language }: { language: Language }) {
  const t = translate(language);
  const titles = [
    t("Pronunciation", "Aussprache"),
    "C1 / C2",
    t("Days 7 and 30", "Tag 7 und 30"),
  ];
  const panel = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");
  useEffect(() => {
    // Direct links land on the requested instructions even after Studio hydrates.
    const navigate = () => {
      const id = window.location.hash.slice(1);
      const pos = sections.indexOf(id);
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
        `${language === "en" ? "English" : "German"}-C1-C2.html`,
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
      lang={language}
      dir="ltr"
    >
      <summary>
        {t("Teacher forms and follow-up dates", "Prüfbögen und Folgetermine")}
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
              "1. Obtain permission for research and private listening before recording. Enter the target sentence in read-aloud practice and record it.",
              "1. Hole vor der Aufnahme die Einwilligung für Forschung und privates Anhören ein. Trage im Lautlesetraining den Zielsatz ein und nimm ihn auf.",
            )}
          </p>
          <p>
            {t(
              "2. In teacher feedback, select “Offline form with JSON answers”. The HTML includes the actual voice. Give the same file privately to two qualified teachers. Each listens independently and returns only their JSON.",
              "2. Wähle im Lehrkraft-Feedback „Offline-Formular mit JSON-Antworten“. Die HTML-Datei enthält die Stimme. Gib sie zwei qualifizierten Lehrkräften getrennt. Beide hören sie unabhängig an und geben nur ihr eigenes JSON zurück.",
            )}
          </p>
          <button
            type="button"
            className="re-primary"
            onClick={() => reveal(".speech-practice-disclosure")}
          >
            {t("Open read-aloud practice", "Lautlesetraining öffnen")}
          </button>
          <ReviewCohort language={language} t={t} />
        </div>
        <div id="review-writing" hidden={active !== 1}>
          <p>
            {t(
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
            {t("Download 12 examples", "Bogen mit 12 Beispielen laden")} ·{" "}
            {language.toUpperCase()}
          </button>
          {status === "failed" ? (
            <p role="alert">
              {t(
                "Could not create the form. Try again.",
                "Der Bogen konnte nicht erstellt werden. Versuche es erneut.",
              )}
            </p>
          ) : null}
          <p>
            {t(
              "Keep the original HTML. Give each teacher the same file to open in a browser. Each uses a different code and returns only their JSON. Compare all three files together.",
              "Bewahre die HTML-Datei auf. Beide öffnen dieselbe Datei im Browser, nutzen verschiedene Kürzel und geben nur ihr eigenes JSON zurück. Wähle alle drei Dateien zum Vergleich aus.",
            )}
          </p>
        </div>
        <div id="review-days" hidden={active !== 2}>
          <Schedule locale={language} />
        </div>
        {active !== 2 ? (
          <button
            type="button"
            data-open-pair=""
            onClick={() => reveal("[data-review-pair]")}
          >
            {t("Compare both returns", "Beide Antworten vergleichen")}
          </button>
        ) : null}
      </div>
    </details>
  );
}
