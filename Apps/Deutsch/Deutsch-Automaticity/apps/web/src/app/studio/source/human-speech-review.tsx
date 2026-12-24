"use client";
import { useEffect, useRef, useState } from "react";
import {
  makeSpeechReviewDocument,
  makePronunciationSheet,
  hasSpeechTarget,
} from "@automaticity/learning-core/speech";

// Use the same non-identifying prefix as the returned JSON files so downloads
// from different recordings stay paired without a browser's "(1)" suffix.
function speechReviewFilename(
  language: string,
  html: string,
  structured: boolean,
) {
  if (!structured) return language + "-pronunciation-human-review.html";
  const id = /<article data-id="([a-f0-9]{12})/u.exec(html)?.[1];
  if (!id) throw Error("Missing sample ID");
  return language + "-speech-" + id + ".html";
}

export function HumanSpeechReview({
  audioBlob,
  intendedWords,
  language,
  supportLanguage,
  disabled,
}: Readonly<{
  audioBlob: Blob | null;
  intendedWords: string;
  language: "en" | "de";
  supportLanguage: string;
  disabled: boolean;
}>) {
  const [structured, setStructured] = useState(false);
  const [focus, setFocus] = useState("");
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const run = useRef(0);
  const readerRef = useRef<FileReader | null>(null);
  const fa = supportLanguage === "fa";
  const de = supportLanguage === "de";
  const t = (persian: string, english: string, german: string) =>
    fa ? persian : de ? german : english;
  useEffect(() => {
    setExporting(false);
    setMessage("");
    return () => {
      run.current++;
      readerRef.current?.abort();
    };
  }, [audioBlob, disabled, intendedWords, focus, structured]);
  async function download() {
    if (
      !audioBlob ||
      disabled ||
      exporting ||
      (structured && !hasSpeechTarget(intendedWords))
    )
      return;
    const current = ++run.current;
    setExporting(true);
    setMessage("");
    try {
      const blob = audioBlob;
      if (blob.size === 0 || blob.size > 12000000)
        throw Error("Use a shorter recording (under 12 MB).");
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        readerRef.current = reader;
        reader.onerror = () => reject(Error("Could not read recording"));
        reader.onabort = () => reject(Error("Review cancelled"));
        reader.onload = () =>
          resolve(String(reader.result).split(",", 2)[1] ?? "");
        reader.readAsDataURL(blob);
      });
      if (current !== run.current) return;
      const sample = {
        language,
        intendedWords,
        focus,
        audioMime: blob.type,
        audioBase64: encoded,
      };
      const html = structured
        ? await makePronunciationSheet(sample)
        : makeSpeechReviewDocument(sample);
      if (current !== run.current) return;
      if (!html) throw Error("This audio format or note cannot be included.");
      const filename = speechReviewFilename(language, html, structured);
      const file = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = file;
      link.download = filename;
      if (current !== run.current) {
        URL.revokeObjectURL(file);
        return;
      }
      link.click();
      setTimeout(() => URL.revokeObjectURL(file), 10000);
      setMessage(
        fa
          ? "فایل شامل صدای اصلی و یادداشت همین بازبینی دریافت شد. ارسال آن به معلم با انتخاب خودت است."
          : de
            ? "Die Datei enthält die Originalaufnahme. Du entscheidest, wem du sie gibst."
            : "Downloaded the original audio and this review note. Sharing it with a teacher is your choice.",
      );
    } catch (error) {
      if (current === run.current)
        setMessage(
          fa
            ? "دریافت فایل انجام نشد؛ ضبط را دوباره بررسی کن یا کلیپ کوتاه‌تری بساز."
            : de
              ? "Prüfe die Aufnahme oder verwende einen kürzeren Ausschnitt."
              : error instanceof Error
                ? error.message
                : "Could not prepare the review.",
        );
    } finally {
      if (current === run.current) setExporting(false);
    }
  }
  return (
    <details className="human-speech-review" dir={fa ? "rtl" : "ltr"}>
      <summary>
        {fa
          ? "بازخورد مشخص از معلم برای همین ضبط"
          : de
            ? "Diese Aufnahme beurteilen lassen"
            : "Get specific human feedback on this recording"}
      </summary>
      <p>
        {fa
          ? "واژه‌های هدف را در بخش بالا بنویس. این بسته صدای اصلی، عبارت هدف و پرسش‌های بازبینیِ صدا، تکیه و آهنگ را دارد؛ نمره یا تشخیص خودکار تولید نمی‌کند و صدا را ارسال نمی‌کند."
          : de
            ? "Trage oben den Zieltext ein. Die Datei enthält die Originalaufnahme und deine Angaben. Sie wird nur lokal gespeichert. Teile sie nur mit Einwilligung der aufgenommenen Person."
            : "Enter the intended words above. The packet contains the original audio, your target and prompts about sounds, stress and intonation. It creates no automatic diagnosis or grade and uploads no audio."}
      </p>
      <label>
        {fa
          ? "کدام واژه، صدا یا تکیه را بررسی کنند؟"
          : de
            ? "Welches Wort, welcher Laut oder welche Betonung soll geprüft werden?"
            : "Which word, sound or stress should be reviewed?"}
        <textarea
          maxLength={2000}
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
        />
      </label>
      <label>
        {t("نوع بستهٔ بازبینی", "Review format", "Art der Begutachtung")}
        <select
          data-review-format=""
          value={structured ? "form" : "print"}
          onChange={(event) => setStructured(event.target.value === "form")}
        >
          <option value="print">
            {t("فرم چاپی", "Printable sheet", "Druckvorlage")}
          </option>
          <option value="form">
            {t(
              "فرم آفلاین با پاسخ JSON",
              "Offline form with JSON answers",
              "Offline-Formular mit JSON-Antworten",
            )}
          </option>
        </select>
      </label>
      {structured && (
        <p role="status">
          {t(
            "عبارت هدف را بالا وارد و صدای خودت را ضبط کن. فایل HTML حاوی صدای اصلی را فقط با رضایت گوینده، جداگانه به هر داور بده. داور فقط فایل JSON پاسخ را برگرداند.",
            "Record and enter your target above. Share the same HTML file privately with each reviewer only with the speaker’s consent. Each reviewer returns only their JSON answers.",
            "Nimm deine Stimme auf und trage oben den Zieltext ein. Gib dieselbe HTML-Datei nur mit Einwilligung der sprechenden Person einzeln weiter. Jede Prüfperson gibt nur ihre JSON-Antworten zurück.",
          )}
        </p>
      )}
      <button
        type="button"
        disabled={
          disabled ||
          !audioBlob ||
          exporting ||
          (structured && !hasSpeechTarget(intendedWords))
        }
        onClick={() => void download()}
      >
        {fa
          ? "دریافت بستهٔ صوت برای بازبینی معلم"
          : de
            ? "Paket für die Lehrkraft herunterladen"
            : "Download audio review packet"}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
