"use client";
import { useEffect, useRef, useState } from "react";
import { makeSpeechReviewDocument } from "@automaticity/learning-core/speech";

export function HumanSpeechReview({
  audioUrl,
  intendedWords,
  language,
  supportLanguage,
  disabled,
}: Readonly<{
  audioUrl: string | null;
  intendedWords: string;
  language: "en" | "de";
  supportLanguage: string;
  disabled: boolean;
}>) {
  const [focus, setFocus] = useState("");
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const run = useRef(0);
  const request = useRef<AbortController | null>(null);
  const readerRef = useRef<FileReader | null>(null);
  const fa = supportLanguage === "fa";
  useEffect(() => {
    setExporting(false);
    return () => {
      run.current++;
      request.current?.abort();
      readerRef.current?.abort();
    };
  }, [audioUrl, disabled]);
  async function download() {
    if (!audioUrl || disabled) return;
    const current = ++run.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setExporting(true);
    setMessage("");
    try {
      const url = new URL(audioUrl);
      if (url.protocol !== "blob:" || url.origin !== window.location.origin)
        throw Error("Only this page's recording can be included.");
      const response = await fetch(audioUrl, { signal: controller.signal });
      if (!response.ok) throw Error("The recording is no longer available.");
      const blob = await response.blob();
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
      if (current !== run.current || controller.signal.aborted) return;
      const html = makeSpeechReviewDocument({
        language,
        intendedWords,
        focus,
        audioMime: blob.type,
        audioBase64: encoded,
      });
      if (!html) throw Error("This audio format or note cannot be included.");
      const file = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = file;
      link.download = `${language}-pronunciation-human-review.html`;
      if (current !== run.current || controller.signal.aborted) {
        URL.revokeObjectURL(file);
        return;
      }
      link.click();
      setTimeout(() => URL.revokeObjectURL(file), 10000);
      setMessage(
        fa
          ? "فایل شامل صدای اصلی و یادداشت همین بازبینی دریافت شد. ارسال آن به معلم با انتخاب خودت است."
          : "Downloaded the original audio and this review note. Sharing it with a teacher is your choice.",
      );
    } catch (error) {
      if (current === run.current)
        setMessage(
          fa
            ? "دریافت فایل انجام نشد؛ ضبط را دوباره بررسی کن یا کلیپ کوتاه‌تری بساز."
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
          : "Get specific human feedback on this recording"}
      </summary>
      <p>
        {fa
          ? "واژه‌های هدف را در بخش بالا بنویس. این بسته صدای اصلی، عبارت هدف و پرسش‌های بازبینیِ صدا، تکیه و آهنگ را دارد؛ نمره یا تشخیص خودکار تولید نمی‌کند و صدا را ارسال نمی‌کند."
          : "Enter the intended words above. The packet contains the original audio, your target and prompts about sounds, stress and intonation. It creates no automatic diagnosis or grade and uploads no audio."}
      </p>
      <label>
        {fa
          ? "کدام واژه، صدا یا تکیه را بررسی کنند؟"
          : "Which word, sound or stress should be reviewed?"}
        <textarea
          maxLength={2000}
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
        />
      </label>
      <button
        type="button"
        disabled={disabled || !audioUrl || exporting}
        onClick={() => void download()}
      >
        {fa
          ? "دریافت بستهٔ صوت برای بازبینی معلم"
          : "Download audio review packet"}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
