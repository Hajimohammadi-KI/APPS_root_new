"use client";
import { useEffect, useRef, useState } from "react";
import { makeDiscourseSheet } from "@automaticity/learning-core/speech";

export function DiscourseReview({
  language,
  level,
  transcript,
}: {
  language: "en" | "de";
  level: string;
  transcript: string;
}) {
  const en = language === "en";
  const current = useRef(0);
  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle");
  useEffect(() => {
    setStatus("idle");
    return () => {
      current.current += 1;
    };
  }, [transcript, language, level]);
  async function download() {
    const request = ++current.current;
    setStatus("pending");
    try {
      const html = await makeDiscourseSheet(language, [
        { level, text: transcript },
      ]);
      if (request !== current.current) return;
      if (!html) throw Error("Invalid text");
      const a = document.createElement("a");
      const url = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      a.href = url;
      a.download = `guidance-${language}-${level}.html`;
      try {
        a.click();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      setStatus("idle");
    } catch {
      if (request === current.current) setStatus("failed");
    }
  }
  // Keep the downloadable review controls LTR inside a Persian lesson.
  return (
    <div data-discourse-review="" lang={language} dir="ltr">
      <button
        type="button"
        disabled={status === "pending" || transcript.length > 20000}
        onClick={() => void download()}
      >
        {en
          ? "Download teacher review form"
          : "Prüfbogen für Lehrkräfte herunterladen"}
      </button>
      <small>
        {en
          ? "Includes your text and this suggestion. Share only if you choose."
          : "Enthält deinen Text und diesen Hinweis. Du entscheidest, ob du die Datei teilst."}
      </small>
      {transcript.length > 20000 || status === "failed" ? (
        <span role="alert">
          {en
            ? "Unable to export. Use up to 20,000 characters."
            : "Export nicht möglich. Verwende höchstens 20.000 Zeichen."}
        </span>
      ) : null}
    </div>
  );
}
