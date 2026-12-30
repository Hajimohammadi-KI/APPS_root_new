"use client";

import * as React from "react";
import { CircleStop, Mic } from "lucide-react";
import { getTeacherAudio } from "@/lib/teacher-content";
import {
  createTeacherRecorder,
  loadTeacherAudio,
  type AudioLoadState,
  type RecordingState,
} from "./teacher-audio-lifecycle";

type Language = "en" | "de";
const copy = {
  en: {
    loading: "Loading human audio.",
    missing: "Human recording not available.",
    readError: "Could not load the recording.",
    retry: "Retry",
    audio: "Human-recorded lesson audio",
    start: "Record human voice",
    stop: "Stop recording",
    starting: "Requesting microphone…",
    stopping: "Finishing recording…",
    preview: "New recording preview",
    previewError:
      "The recording was saved to the draft, but the preview could not be opened.",
    errors: {
      unsupported: "This browser does not support microphone recording.",
      permission:
        "Microphone permission was denied. Allow microphone access in browser settings and retry.",
      unavailable: "No microphone is available. Check the device and retry.",
      failed: "Could not record audio. Please retry.",
    },
  },
  de: {
    loading: "Menschliche Aufnahme wird geladen.",
    missing: "Keine menschliche Aufnahme vorhanden.",
    readError: "Die Aufnahme konnte nicht geladen werden.",
    retry: "Erneut versuchen",
    audio: "Von einer Lehrkraft aufgenommene Audiodatei",
    start: "Stimme aufnehmen",
    stop: "Aufnahme beenden",
    starting: "Mikrofonzugriff wird angefragt…",
    stopping: "Aufnahme wird abgeschlossen…",
    preview: "Vorschau der neuen Aufnahme",
    previewError:
      "Die Aufnahme wurde im Entwurf gespeichert, aber die Vorschau konnte nicht geöffnet werden.",
    errors: {
      unsupported: "Dieser Browser unterstützt keine Mikrofonaufnahmen.",
      permission:
        "Der Mikrofonzugriff wurde verweigert. Erlaube den Zugriff in den Browsereinstellungen und versuche es erneut.",
      unavailable:
        "Kein Mikrofon verfügbar. Überprüfe das Gerät und versuche es erneut.",
      failed: "Die Audioaufnahme ist fehlgeschlagen. Bitte versuche es erneut.",
    },
  },
};

export function TeacherAudioPlayer({
  contentId,
  compact = false,
  language,
}: {
  contentId: string;
  compact?: boolean;
  language: Language;
}) {
  const t = copy[language];
  const [attempt, setAttempt] = React.useState(0);
  const [result, setResult] = React.useState<{
    contentId: string;
    attempt: number;
    state: AudioLoadState;
  }>({ contentId, attempt, state: { phase: "loading" } });
  // Bei einem neuen Inhalt darf selbst vor dem Ausführen des Effekts keine alte URL erscheinen.
  const state: AudioLoadState =
    result.contentId === contentId && result.attempt === attempt
      ? result.state
      : { phase: "loading" };
  React.useEffect(
    () =>
      loadTeacherAudio({
        read: () => getTeacherAudio(contentId),
        createUrl: (blob) => URL.createObjectURL(blob),
        revokeUrl: (url) => URL.revokeObjectURL(url),
        onState: (state) => setResult({ contentId, attempt, state }),
      }),
    [contentId, attempt],
  );
  if (state.phase === "loading")
    return (
      <span role="status" className="text-xs text-muted-foreground">
        {t.loading}
      </span>
    );
  if (state.phase === "missing")
    return <span className="text-xs text-muted-foreground">{t.missing}</span>;
  if (state.phase === "error")
    return (
      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span role="alert">{t.readError}</span>
        <button
          type="button"
          className="teacher-secondary-button"
          onClick={() => setAttempt((value) => value + 1)}
        >
          {t.retry}
        </button>
      </span>
    );
  if (state.phase !== "ready") return null;
  return (
    <audio
      aria-label={t.audio}
      className={compact ? "h-9 max-w-full" : "w-full"}
      controls
      preload="metadata"
      src={state.url}
    />
  );
}

export function TeacherAudioRecorder({
  onRecorded,
  language,
}: {
  onRecorded: (blob: Blob) => void;
  language: Language;
}) {
  const t = copy[language];
  const [state, setState] = React.useState<RecordingState>({ phase: "idle" });
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [previewError, setPreviewError] = React.useState(false);
  const previewRef = React.useRef<string | null>(null);
  const controller = React.useRef<ReturnType<
    typeof createTeacherRecorder
  > | null>(null);
  const recordedRef = React.useRef(onRecorded);
  recordedRef.current = onRecorded;
  React.useEffect(() => {
    const next = createTeacherRecorder({
      getStream: () => {
        if (
          typeof MediaRecorder === "undefined" ||
          !navigator.mediaDevices?.getUserMedia
        )
          throw new DOMException(
            "Microphone API unsupported",
            "NotSupportedError",
          );
        return navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
      },
      createRecorder: (stream) => new MediaRecorder(stream),
      onState: setState,
      onRecorded: (blob) => {
        if (previewRef.current) {
          URL.revokeObjectURL(previewRef.current);
          previewRef.current = null;
        }
        setPreviewUrl(null);
        setPreviewError(false);
        try {
          previewRef.current = URL.createObjectURL(blob);
          setPreviewUrl(previewRef.current);
        } catch {
          setPreviewError(true);
        }
        recordedRef.current(blob);
      },
    });
    controller.current = next;
    return () => {
      next.dispose();
      controller.current = null;
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
        previewRef.current = null;
      }
    };
  }, []);
  const recording = state.phase === "recording";
  const pending = state.phase === "starting" || state.phase === "stopping";
  const label = recording
    ? t.stop
    : state.phase === "starting"
      ? t.starting
      : state.phase === "stopping"
        ? t.stopping
        : t.start;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className="teacher-secondary-button"
        disabled={pending}
        onClick={() => {
          if (recording) controller.current?.stop();
          else void controller.current?.start();
        }}
        type="button"
      >
        {recording ? <CircleStop aria-hidden /> : <Mic aria-hidden />} {label}
      </button>
      {pending ? (
        <span role="status" className="sr-only">
          {label}
        </span>
      ) : null}
      {state.phase === "error" ? (
        <span role="alert" className="text-xs text-muted-foreground">
          {t.errors[state.error]}
        </span>
      ) : null}
      {previewError ? (
        <span role="alert" className="text-xs text-muted-foreground">
          {t.previewError}
        </span>
      ) : null}
      {previewUrl ? (
        <audio
          aria-label={t.preview}
          className="h-10 max-w-full"
          controls
          src={previewUrl}
        />
      ) : null}
    </div>
  );
}
