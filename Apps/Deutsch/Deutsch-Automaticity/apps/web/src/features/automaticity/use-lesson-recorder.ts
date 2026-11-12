import {
  RecognitionCollector,
  type SpeechRecognitionLike,
} from "@automaticity/learning-core/speech";
import { useEffect, useRef, useState } from "react";

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionConstructor | undefined {
  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

/** Mikrofonaufnahme mit Live-Transkript und abspielbarer Aufnahme für den Sprechschritt. */
export function useLessonRecorder({
  transcript,
  setTranscript,
  onStart,
}: {
  transcript: string;
  setTranscript: (value: string) => void;
  onStart: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [hasAudioBlob, setHasAudioBlob] = useState(false);
  const [browserSpeechAllowed, setBrowserSpeechAllowedState] = useState(false);
  const browserSpeechAllowedRef = useRef(false);
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<Blob | null>(null);
  const startedAtRef = useRef(0);

  function stopBrowserSpeech() {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    try {
      recognition?.stop();
    } catch {
      // The browser may already have stopped recognition.
    }
  }

  function setBrowserSpeechAllowed(allowed: boolean) {
    browserSpeechAllowedRef.current = allowed;
    setBrowserSpeechAllowedState(allowed);
    if (!allowed) stopBrowserSpeech();
  }

  function editTranscript(value: string) {
    stopBrowserSpeech();
    transcriptRef.current = value;
    setTranscript(value);
  }

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(
      () =>
        setSeconds(
          Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1_000)),
        ),
      500,
    );
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try {
        recognition?.stop();
      } catch {
        /* bereits gestoppt */
      }
    },
    [],
  );

  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    },
    [audioUrl],
  );

  /** Liefert die Fehlermeldung, wenn das Mikrofon nicht gestartet werden konnte. */
  async function startRecording(): Promise<string | null> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      audioRef.current = null;
      setHasAudioBlob(false);
      onStart();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        audioRef.current = blob;
        setHasAudioBlob(blob.size > 0);
        if (blob.size > 0) setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start(250);
      startedAtRef.current = Date.now();
      setSeconds(0);
      setRecording(true);

      const Recognition = browserSpeechAllowedRef.current
        ? getSpeechRecognition()
        : undefined;
      // A learner's existing text is never replaced by a new recognition run.
      if (Recognition && !transcriptRef.current.trim()) {
        const recognition = new Recognition();
        recognition.lang = "de-DE";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 3;
        const collector = new RecognitionCollector("");
        let recognitionText = "";
        recognition.onresult = (event) => {
          if (
            recognitionRef.current !== recognition ||
            !browserSpeechAllowedRef.current ||
            transcriptRef.current !== recognitionText
          )
            return;
          const result = collector.update(event);
          const value = [result.finalText, result.interimText]
            .filter(Boolean)
            .join(" ");
          recognitionText = value;
          transcriptRef.current = value;
          setTranscript(value);
        };
        recognitionRef.current = recognition;
        try {
          recognition.start();
        } catch {
          recognitionRef.current = null;
        }
      }
      return null;
    } catch (error) {
      return error instanceof Error
        ? error.message
        : "Mikrofon nicht verfügbar.";
    }
  }

  async function stopRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return false;
    stopBrowserSpeech();
    await new Promise<void>((resolve) => {
      recorder.addEventListener("stop", () => resolve(), { once: true });
      recorder.stop();
    });
    setRecording(false);
    return true;
  }

  return {
    recording,
    seconds,
    browserSpeechAllowed,
    setBrowserSpeechAllowed,
    editTranscript,
    audioUrl,
    hasAudioBlob,
    audioBlob: () => audioRef.current,
    startRecording,
    stopRecording,
  };
}
