"use client";
import { useEffect, useRef, useState } from "react";
import { auditPacket } from "@automaticity/learning-core/speech";

import { ReviewEvidence } from "./review-evidence";
type Language = "en" | "de";
type Report = Awaited<ReturnType<typeof auditPacket>>;
const labels = {
  en: {
    title: "Compare two teacher reviews",
    intro:
      "Select the original offline form from this version (.html) and the two answers (.json). Add them together or one at a time. Files stay on this device.",
    choose: "Select review files",
    reading: "Comparing…",
    chosen: "files selected",
    invalid:
      "Use one original form from this language and two complete answers from different reviewer codes. Check the recording or example, file version and playback confirmation.",
    clear: "Clear files",
    save: "Save comparison",
    local:
      "The summary omits recordings, text, reviewer details and comments. The comparison cannot establish independence or produce a grade.",
    agreement: "Matching judgments",
    pending: "Still unresolved",
    listen:
      "Compare the exact sound or stress with a teacher before changing your pronunciation.",
    ok: "Both reviewers found the target clear in this recording.",
    unresolved:
      "The reviewers disagree or could not decide. Request another review.",
    useful: "Both found the guidance useful",
    revise: "Review this advice again",
    misleading: "Potentially misleading guidance",
    speech: "Recording",
    discourse: "Written guidance",
  },
  de: {
    title: "Zwei Gutachten vergleichen",
    intro:
      "Wähle das ursprüngliche Offline-Formular dieser Version (.html) und die zwei Antworten (.json) gemeinsam oder einzeln aus. Alle Dateien bleiben auf diesem Gerät.",
    choose: "Dateien auswählen",
    reading: "Vergleich läuft …",
    chosen: "Dateien ausgewählt",
    invalid:
      "Wähle ein Originalformular in dieser Sprache und zwei vollständige Antworten mit unterschiedlichen Kürzeln. Prüfe Beispiel, Dateiversion und Wiedergabebestätigung.",
    clear: "Auswahl leeren",
    save: "Vergleich speichern",
    local:
      "Die Zusammenfassung enthält weder Aufnahme noch Text, Personendaten oder Kommentare. Der Vergleich belegt keine Unabhängigkeit und vergibt keine Note.",
    agreement: "Übereinstimmende Urteile",
    pending: "Noch ungeklärt",
    listen:
      "Prüfe den genauen Laut oder die Betonung mit einer Lehrkraft, bevor du die Aussprache änderst.",
    ok: "Beide fanden das Ziel in dieser Aufnahme klar hörbar.",
    unresolved:
      "Die Urteile weichen ab oder sind unklar. Bitte um eine weitere Beurteilung.",
    useful: "Beide fanden den Hinweis hilfreich",
    revise: "Hinweis erneut prüfen",
    misleading: "Möglicherweise irreführender Hinweis",
    speech: "Aufnahme",
    discourse: "Texthinweis",
  },
  fa: {
    title: "مقایسهٔ نظر دو داور",
    intro:
      "فرم اصلی آفلاین همین نسخه با پسوند HTML و دو پاسخ JSON را با هم یا جداگانه انتخاب کن. فایل‌ها روی همین دستگاه می‌مانند.",
    choose: "انتخاب فایل‌های داوری",
    reading: "در حال مقایسه…",
    chosen: "فایل انتخاب شده",
    invalid:
      "فرم اصلی همین زبان و دو پاسخ کامل با شناسه‌های متفاوت لازم است. نمونه، نسخهٔ فرم و تأیید پخش را بررسی کن.",
    clear: "پاک کردن انتخاب",
    save: "ذخیرهٔ مقایسه",
    local:
      "خلاصه بدون صدا، متن، مشخصات و یادداشت داور ذخیره می‌شود. تطبیق فایل‌ها استقلال داوران را اثبات نمی‌کند و نمره نمی‌دهد.",
    agreement: "توافق داوران",
    pending: "اختلاف یا ابهام در نظرها",
    listen:
      "پیش از تغییر تلفظ، با معلم بررسی کن که کدام صدا یا تکیه نیاز به تمرین دارد.",
    ok: "هر دو داور عبارت هدف را در این ضبط واضح شنیدند.",
    unresolved: "نظرها متفاوت یا نامشخص است. نظر داور دیگری را بگیر.",
    useful: "هر دو داور راهنما را مفید دانستند",
    revise: "راهنما نیاز به بازبینی دارد",
    misleading: "راهنما ممکن است گمراه‌کننده باشد",
    speech: "ضبط صدا",
    discourse: "راهنمای متن",
  },
};

async function readFiles(files: File[], language: Language) {
  const packets = files.filter((f) => /\.html$/iu.test(f.name));
  const answers = files.filter((f) => /\.json$/iu.test(f.name));
  const [source] = packets,
    [a, b] = answers;
  if (!source || !a || !b || packets.length !== 1 || answers.length !== 2)
    throw Error("Expected three files");
  const [html, first, second] = await Promise.all([
    source.text(),
    a.text(),
    b.text(),
  ]);
  const kind = html.includes('data-kind="speech"') ? "speech" : "discourse";
  return auditPacket(
    { html, first: JSON.parse(first), second: JSON.parse(second) },
    { language, kind },
  );
}
function download(result: Report) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
  );
  link.href = url;
  link.download = `${result.language}-${result.kind}-comparison.json`;
  try {
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
export function ReviewReturns({
  language,
  locale,
}: {
  language: Language;
  locale: "fa" | Language;
}) {
  const t = labels[locale];
  // A unanimous request for revision is still work, even without disagreement.
  const actions =
    locale === "fa"
      ? "نیازمند اقدام"
      : locale === "de"
        ? "Handlungsbedarf"
        : "Action required";
  const standard =
    locale === "fa"
      ? "۱۲ نمونهٔ استاندارد"
      : locale === "de"
        ? "12 Standardbeispiele"
        : "12 standard examples";
  const [files, setFiles] = useState<File[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [status, setStatus] = useState<"idle" | "reading" | "failed">("idle");
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  function reset() {
    run.current++;
    setFiles([]);
    setReport(null);
    setStatus("idle");
  }
  async function select(added: File[]) {
    if (!added.length) return;
    const generation = ++run.current;
    const next =
      files.length === 3 || added.length === 3 ? added : [...files, ...added];
    setReport(null);
    if (
      next.length > 3 ||
      next.some(
        (f) =>
          !f.size ||
          !(/\.html$/iu.test(f.name)
            ? f.size <= 19000000
            : /\.json$/iu.test(f.name) && f.size <= 524288),
      )
    ) {
      setStatus("failed");
      setFiles([]);
      return;
    }
    setFiles(next);
    if (next.length < 3) {
      setStatus("idle");
      return;
    }
    setStatus("reading");
    try {
      const result = await readFiles(next, language);
      if (generation !== run.current) return;
      setReport(result);
      setStatus("idle");
    } catch {
      if (generation === run.current) setStatus("failed");
    }
  }
  const describe = (row: Report["rows"][number]) => {
    if (row.flagged)
      return row.agreed ? t.misleading : `${t.misleading} · ${t.unresolved}`;
    if (!row.agreed) return t.unresolved;
    switch (row.first) {
      case "clear":
        return t.ok;
      case "concern":
        return t.listen;
      case "useful":
        return t.useful;
      case "misleading":
        return t.misleading;
      case "revise":
        return t.revise;
      default:
        return t.unresolved;
    }
  };
  return (
    <>
      <ReviewEvidence language={language} locale={locale} />
      <details
        data-review-pair=""
        className="review-returns"
        lang={locale}
        dir={locale === "fa" ? "rtl" : "ltr"}
        onToggle={(event) => {
          if (!event.currentTarget.open) reset();
        }}
      >
        <summary>{t.title}</summary>
        <div className="rr-body">
          <p>{t.intro}</p>
          <div className="rr-pickerbar">
            <label className="rr-picker">
              {t.choose}
              <input
                type="file"
                multiple
                accept=".html,.json"
                onChange={(event) => {
                  const added = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = "";
                  void select(added);
                }}
              />
            </label>
            <span role="status">
              {status === "reading"
                ? t.reading
                : `${files.length} / 3 ${t.chosen}`}
            </span>
          </div>
          {status === "failed" ? <p role="alert">{t.invalid}</p> : null}
          {report ? (
            <div
              data-pair-report=""
              data-standard={report.standardPacket}
              data-action-required={report.actionRequired}
              data-kind={report.kind}
              data-unresolved={report.unresolved}
              aria-live="polite"
            >
              <strong>
                {report.kind === "speech" ? t.speech : t.discourse}
              </strong>
              <p>
                {t.agreement} {report.agreed} · {t.pending} {report.unresolved}
              </p>
              <p>
                {report.standardPacket ? standard + " · " : ""}
                <strong>
                  {actions} {report.actionRequired}
                </strong>
              </p>
              {report.levels
                ? Object.entries(report.levels).map(([level, part]) =>
                    part.reviewed ? (
                      <p key={level} data-review-level={level}>
                        <bdi>{level}</bdi>
                        <span>{t.useful}</span>
                        <bdi>
                          {part.useful}/{part.reviewed}
                        </bdi>
                        <span>{actions}</span>
                        <bdi>{part.actionRequired}</bdi>
                        <span>{t.misleading}</span>
                        <bdi>{part.flagged}</bdi>
                      </p>
                    ) : null,
                  )
                : null}
              <ol>
                {report.rows.map((row, index) => (
                  <li
                    key={row.id}
                    data-case-number={index + 1}
                    data-flagged={row.flagged}
                  >
                    <bdi dir="ltr">
                      {index + 1}
                      {row.level ? ` · ${row.level}` : ""}
                    </bdi>
                    <span>{describe(row)}</span>
                  </li>
                ))}
              </ol>
              <p>{t.local}</p>
              <button
                type="button"
                data-pair-download=""
                onClick={() => download(report)}
              >
                {t.save}
              </button>
            </div>
          ) : null}
          {files.length > 0 ? (
            <button type="button" data-pair-clear="" onClick={reset}>
              {t.clear}
            </button>
          ) : null}
        </div>
      </details>
    </>
  );
}
