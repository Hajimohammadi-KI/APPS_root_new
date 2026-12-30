"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  canRecordVoice,
  CoachRecorder,
  type CaptureState,
} from "./coach-recorder";
import type { OralLanguage } from "./oral-grammar-bank";

const limitMs = 60_000;
const labels = {
  en: {
    title: "Optional recording for your own listening",
    idle: "Up to 60 seconds. Record only if you want to hear your answer.",
    start: "Record locally",
    requesting: "Waiting for microphone permission.",
    recording: "Recording locally (stops automatically after 60 seconds).",
    stop: "Stop recording",
    finishing: "Preparing playback.",
    ready: "Listen to your answer, then compare with the sample.",
    replay: "Listen to your recorded answer",
    cancel: "Cancel and delete recording",
    discard: "Delete recording",
    error: "Recording unavailable. Continue speaking without the microphone.",
    unsupported:
      "This browser cannot record. You can practise without a microphone.",
  },
  de: {
    title: "Optionale Aufnahme zum eigenen Anhören",
    idle: "Bis zu 60 Sekunden. Nimm nur auf, wenn du deine Antwort anhören möchtest.",
    start: "Lokal aufnehmen",
    requesting: "Warte auf Mikrofonfreigabe.",
    recording: "Lokale Aufnahme läuft (endet automatisch nach 60 Sekunden).",
    stop: "Aufnahme stoppen",
    finishing: "Wiedergabe wird vorbereitet.",
    ready:
      "Höre deine Antwort an und vergleiche sie anschließend mit dem Beispiel.",
    replay: "Deine aufgezeichnete Antwort anhören",
    cancel: "Abbrechen und Aufnahme löschen",
    discard: "Aufnahme löschen",
    error: "Aufnahme nicht verfügbar. Übe ohne Mikrofon weiter.",
    unsupported:
      "Dieser Browser kann nicht aufnehmen. Du kannst ohne Mikrofon üben.",
  },
  fa: {
    title: "ضبط اختیاری برای شنیدن صدای خودت",
    idle: "حداکثر ۶۰ ثانیه. فقط اگر می‌خواهی پاسخ خودت را بشنوی، آن را ضبط کن.",
    start: "ضبط روی همین دستگاه",
    requesting: "در انتظار اجازهٔ دسترسی به میکروفون.",
    recording: "ضبط محلی در جریان است (پس از ۶۰ ثانیه خودکار متوقف می‌شود).",
    stop: "توقف ضبط",
    finishing: "آماده‌سازی پخش صدا.",
    ready: "پاسخ خودت را بشنو و سپس با نمونه مقایسه کن.",
    replay: "شنیدن پاسخ ضبط‌شدهٔ خودت",
    cancel: "لغو و حذف ضبط",
    discard: "حذف ضبط",
    error: "ضبط ممکن نیست. بدون میکروفون به تمرین ادامه بده.",
    unsupported:
      "این مرورگر امکان ضبط ندارد. می‌توانی بدون میکروفون تمرین کنی.",
  },
} as const;

type Label = keyof typeof labels.fa;

export function OralGrammarVoice({
  language,
  spoken,
}: {
  language: OralLanguage;
  spoken: boolean | null;
}) {
  const t = labels[language];
  const [available, setAvailable] = useState<boolean | null>(null);
  const [state, setState] = useState<CaptureState>({ status: "idle" });
  const capture = useRef<CoachRecorder | null>(null);
  const container = useRef<HTMLElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  const setPlayer = useCallback((element: HTMLAudioElement | null) => {
    if (!element) player.current?.pause();
    player.current = element;
  }, []);
  const bi = (label: Label) => (
    <>
      <span>{t[label]}</span>
      <span className="oral-fa" lang="fa" dir="rtl">
        {labels.fa[label]}
      </span>
    </>
  );
  useEffect(() => {
    const supported = canRecordVoice();
    setAvailable(supported);
    if (!supported) return;
    const flow = new CoachRecorder(setState, undefined, limitMs);
    capture.current = flow;
    const clear = () => {
      player.current?.pause();
      flow.discard();
    };
    const onVisibility = () => {
      if (document.hidden) clear();
    };
    const panel = container.current?.closest("details");
    const onToggle = () => {
      if (panel && !panel.open) clear();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", clear);
    panel?.addEventListener("toggle", onToggle);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", clear);
      panel?.removeEventListener("toggle", onToggle);
      player.current?.pause();
      capture.current = null;
      flow.dispose();
    };
    // Die Aufnahme bleibt nur während dieser Aufgabe im Arbeitsspeicher.
  }, []);
  useEffect(() => {
    // Beim Vergleich darf keine neue Aufnahme beginnen. Eine laufende Aufnahme
    // wird beendet; eine verspätete Mikrofonfreigabe wird verworfen.
    if (spoken === true) capture.current?.hide();
    else if (spoken === false) capture.current?.discard();
  }, [spoken]);
  if (available === null) return <section ref={container} hidden />;
  if (
    spoken !== null &&
    (state.status === "idle" || spoken === false || !available)
  )
    return null;
  return (
    <section
      ref={container}
      className="oral-voice"
      aria-label={t.title}
      data-oral-voice=""
      data-oral-voice-state={available ? state.status : "unsupported"}
    >
      <strong>{bi("title")}</strong>
      <p role="status">{bi(available ? state.status : "unsupported")}</p>
      {state.status === "ready" ? (
        // biome-ignore lint/a11y/useMediaCaption: Eigene freiwillige Aufnahme ohne Transkription; die vollständige Übung bleibt auch ohne Audio nutzbar.
        <audio
          ref={setPlayer}
          controls
          preload="metadata"
          src={state.url}
          aria-label={t.replay}
          onError={() => capture.current?.fail()}
        />
      ) : null}
      {available ? (
        <div className="oral-actions">
          {(state.status === "idle" || state.status === "error") &&
          spoken === null ? (
            <button
              type="button"
              data-oral-record=""
              onClick={() => void capture.current?.start()}
            >
              {bi("start")}
            </button>
          ) : null}
          {state.status === "recording" ? (
            <button
              type="button"
              data-oral-record-stop=""
              onClick={() => capture.current?.stop()}
            >
              {bi("stop")}
            </button>
          ) : null}
          {state.status !== "idle" && state.status !== "error" ? (
            <button
              type="button"
              data-oral-record-discard=""
              onClick={() => {
                player.current?.pause();
                capture.current?.discard();
              }}
            >
              {bi(state.status === "ready" ? "discard" : "cancel")}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
