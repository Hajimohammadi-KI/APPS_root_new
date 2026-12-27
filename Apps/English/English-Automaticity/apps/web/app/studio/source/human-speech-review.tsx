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
  disabled,
}: Readonly<{
  audioBlob: Blob | null;
  intendedWords: string;
  language: "en" | "de";
  disabled: boolean;
}>) {
  const [structured, setStructured] = useState(false);
  const [focus, setFocus] = useState("");
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const run = useRef(0);
  const readerRef = useRef<FileReader | null>(null);
  // Match the packet to its reviewer even if the participant uses Persian.
  const de = language === "de";
  const t = (english: string, german: string) => (de ? german : english);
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
        de
          ? "Die Datei enthält die Originalaufnahme. Du entscheidest, wem du sie gibst."
          : "Downloaded the original audio and this review note. Sharing it with a teacher is your choice.",
      );
    } catch {
      // A low-level browser error can be in a different system language.
      if (current === run.current)
        setMessage(
          de
            ? "Prüfe die Aufnahme oder verwende einen kürzeren Ausschnitt."
            : "Check the recording or use a shorter clip, then try again.",
        );
    } finally {
      if (current === run.current) setExporting(false);
    }
  }
  return (
    <details className="human-speech-review" lang={language} dir="ltr">
      <summary>
        {de
          ? "Diese Aufnahme beurteilen lassen"
          : "Get specific human feedback on this recording"}
      </summary>
      <p>
        {de
          ? "Trage oben den Zieltext ein. Die Datei enthält die Originalaufnahme und deine Angaben. Sie wird nur lokal gespeichert. Teile sie nur mit Einwilligung der aufgenommenen Person."
          : "Enter the intended words above. The packet contains the original audio, your target and prompts about sounds, stress and intonation. It creates no automatic diagnosis or grade and uploads no audio."}
      </p>
      <label>
        {de
          ? "Welches Wort, welcher Laut oder welche Betonung soll geprüft werden?"
          : "Which word, sound or stress should be reviewed?"}
        <textarea
          dir="auto"
          maxLength={2000}
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
        />
      </label>
      <label>
        {t("Review format", "Art der Begutachtung")}
        <select
          data-review-format=""
          value={structured ? "form" : "print"}
          onChange={(event) => setStructured(event.target.value === "form")}
        >
          <option value="print">{t("Printable sheet", "Druckvorlage")}</option>
          <option value="form">
            {t(
              "Offline form with JSON answers",
              "Offline-Formular mit JSON-Antworten",
            )}
          </option>
        </select>
      </label>
      {structured && (
        <p role="status">
          {t(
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
        {de
          ? "Paket für die Lehrkraft herunterladen"
          : "Download audio review packet"}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
