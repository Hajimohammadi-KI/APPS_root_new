import { recordingStorageAllowed } from "@/lib/learner-profile";
import {
  spokenPracticeEvidence,
  describeRecording,
  type WaveformDescription,
  type RecognitionEvidence,
} from "@automaticity/learning-core/speech";
import { useCallback, useEffect, useRef, useState } from "react";
import { StudioEvaluationGate } from "./studio-evaluation-gate";
import {
  studioLocalAdvice,
  type StudioLocalAdvice,
} from "./studio-local-advice";
import { requestMicrophone } from "@automaticity/learning-core/automaticity";
import {
  mayApplyTranscriptionDraft,
  prepareLocalTranscriptionSamples,
} from "./local-transcription-audio";
import {
  appendEvidenceInvalidationToStorage,
  appendLearningEvidenceBundleToStorage,
  buildAttemptVerticalSlice,
  type DailySessionMinutes,
} from "@automaticity/learning-core";
import {
  copy,
  speechLocale,
  type ConversationTopic,
  type StudioLanguage,
} from "./conversation-data";
import { saveConversationSession } from "./conversation-storage";
import {
  readConversationDraft,
  readConversationDraftVersions,
  conversationDraftKey,
  type ConversationDraft,
  saveConversationDraft,
} from "./conversation-draft";
import {
  countWords,
  type EvaluationResponse,
  isEvaluationResponse,
  recognitionConstructor,
  RecognitionSession,
  type RecordingState,
  type SpeechRecognitionLike,
  studioAudioToStore,
} from "./studio-helpers";

interface RecorderOptions {
  readonly language: StudioLanguage;
  readonly selected: ConversationTopic;
  readonly maxSeconds: number;
  readonly minWords: number;
  readonly sessionMinutes: DailySessionMinutes;
  readonly storeAudio: boolean;
  readonly onlineConsent: boolean;
  readonly onRecordingStarted: () => void;
  readonly onRecorded: () => void;
  readonly onEvaluated: () => void;
  readonly onSaved: (
    evaluation: EvaluationResponse,
    audioStored: boolean,
  ) => void;
}

function providerError(payload: unknown): string | null {
  return typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
    ? payload.error
    : null;
}

/** Microphone, live transcript, LanguageTool evaluation and local saving for one studio session. */
export function useStudioRecorder({
  language,
  selected,
  maxSeconds,
  minWords,
  sessionMinutes,
  storeAudio,
  onlineConsent,
  onRecordingStarted,
  onRecorded,
  onEvaluated,
  onSaved,
}: RecorderOptions) {
  const text = copy[language];
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [requestingMicrophone, setRequestingMicrophone] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const hasAudioBlob = audioBlob !== null;
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [localAdvice, setLocalAdvice] = useState<StudioLocalAdvice | null>(
    null,
  );
  const [baseline, setBaseline] = useState<EvaluationResponse | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [voiceRecoveryAvailable, setVoiceRecoveryAvailable] = useState(false);
  const [consentNeeded, setConsentNeeded] = useState(false);
  const [browserSpeechAllowed, setBrowserSpeechAllowedState] = useState(false);
  const browserSpeechAllowedRef = useRef(false);
  const [localTranscriptPending, setLocalTranscriptPending] = useState(false);
  const localTranscriptPendingRef = useRef(false);
  const [localModelStatus, setLocalModelStatus] = useState<
    "idle" | "preparing" | "loading" | "transcribing" | "cancelled" | "error"
  >("idle");
  const [localModelProgress, setLocalModelProgress] = useState<number | null>(
    null,
  );
  const localModelRequestRef = useRef(0);
  const localModelWorkerRef = useRef<Worker | null>(null);
  const localModelTimerRef = useRef<number | null>(null);
  const manualRevisionRef = useRef(0);
  const transcriptValueRef = useRef("");
  const [recognitionEvidence, setRecognitionEvidence] =
    useState<RecognitionEvidence | null>(null);
  const transcriptEditedRef = useRef(false);
  const recognitionSessionRef = useRef(new RecognitionSession());
  const [waveform, setWaveform] = useState<WaveformDescription | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const evaluationGate = useRef(new StudioEvaluationGate());
  const streamRef = useRef<MediaStream | null>(null);
  const microphoneRequestRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioBlobRef = useRef<Blob | null>(null);
  const transcriptRef = useRef<HTMLTextAreaElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  const savedEvidenceIdRef = useRef<string | null>(null);
  const draftScopeRef = useRef({ language, topicId: selected.id });
  const draftBaselineRef = useRef<ConversationDraft | null>(null);
  const [draftVersions, setDraftVersions] = useState<ConversationDraft[]>([]);

  const cancelEvaluation = useCallback((update = true) => {
    evaluationGate.current.cancel();
    if (update) setEvaluating(false);
  }, []);

  useEffect(() => {
    if (!onlineConsent) cancelEvaluation();
  }, [onlineConsent, cancelEvaluation]);

  const cancelLocalModel = useCallback((update = true) => {
    localModelRequestRef.current += 1;
    localModelWorkerRef.current?.terminate();
    localModelWorkerRef.current = null;
    if (localModelTimerRef.current !== null)
      window.clearTimeout(localModelTimerRef.current);
    localModelTimerRef.current = null;
    if (update) {
      setLocalModelStatus("idle");
      setLocalModelProgress(null);
    }
  }, []);

  function cancelLocalTranscription() {
    cancelLocalModel();
    setLocalModelStatus("cancelled");
  }

  const wordCount = countWords(transcript);
  const wordsPerMinute =
    seconds > 0 ? Math.round(wordCount / (seconds / 60)) : 0;

  useEffect(() => {
    if (recordingState !== "recording") return;
    const timer = window.setInterval(() => {
      setSeconds((current) => Math.min(current + 1, maxSeconds));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [maxSeconds, recordingState]);

  useEffect(() => {
    if (recordingState !== "recording" || seconds < maxSeconds) return;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    try {
      recognitionRef.current?.stop();
    } catch {
      /* already stopped */
    }
  }, [maxSeconds, recordingState, seconds]);

  useEffect(() => {
    const cancelPendingMicrophone = () => {
      microphoneRequestRef.current?.abort();
      microphoneRequestRef.current = null;
    };
    const onPageHide = () => {
      cancelEvaluation();
      cancelLocalModel(false);
      cancelPendingMicrophone();
      setRequestingMicrophone(false);
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try {
        recognition?.stop();
      } catch {
        // The browser may already have stopped recognition.
      }
      const recorder = recorderRef.current;
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } catch {
        // The recorder may already have stopped.
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setRecordingState("idle");
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      cancelEvaluation(false);
      cancelLocalModel(false);
      cancelPendingMicrophone();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      try {
        recognitionRef.current?.stop();
      } catch {
        // The recognition engine can already be stopped by the browser.
      }
      window.speechSynthesis?.cancel();
    };
  }, [cancelLocalModel, cancelEvaluation]);

  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    },
    [audioUrl],
  );

  const resetSession = useCallback(
    (clearBaseline = true) => {
      cancelEvaluation();
      cancelLocalModel();
      manualRevisionRef.current += 1;
      transcriptValueRef.current = "";
      localTranscriptPendingRef.current = false;
      setLocalTranscriptPending(false);
      transcriptEditedRef.current = false;
      recognitionSessionRef.current.reset();
      setRecognitionEvidence(null);
      setWaveform(null);
      setTranscript("");
      setInterimTranscript("");
      setEvaluation(null);
      setLocalAdvice(null);
      if (clearBaseline) setBaseline(null);
      setSavedId(null);
      setSeconds(0);
      setMessage(null);
      audioBlobRef.current = null;
      attemptIdRef.current = null;
      savedEvidenceIdRef.current = null;
      setAudioBlob(null);
      setAudioUrl(null);
      setAudioMimeType("");
      window.speechSynthesis?.cancel();
    },
    [cancelLocalModel, cancelEvaluation],
  );

  // پیش‌نویس فقط متن است؛ وضعیت ضبط، نمره و تأیید صوت بازیابی نمی‌شوند.
  useEffect(() => {
    resetSession();
    draftScopeRef.current = { language, topicId: selected.id };
    let draft = null;
    try {
      draft = readConversationDraft(language, selected.id, window.localStorage);
    } catch {
      /* storage can be blocked */
    }
    draftBaselineRef.current = draft;
    try {
      setDraftVersions(
        readConversationDraftVersions(
          language,
          selected.id,
          window.localStorage,
        ),
      );
    } catch {
      setDraftVersions([]);
    }
    if (!draft) return;
    transcriptEditedRef.current = true;
    transcriptValueRef.current = draft.transcript;
    recognitionSessionRef.current.setManualText(draft.transcript);
    setTranscript(draft.transcript);
    localTranscriptPendingRef.current = draft.reviewRequired;
    setLocalTranscriptPending(draft.reviewRequired);
  }, [language, selected.id, resetSession]);

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (
        event.key !== null &&
        event.key !== conversationDraftKey(language, selected.id)
      )
        return;
      try {
        const versions = readConversationDraftVersions(
          language,
          selected.id,
          window.localStorage,
        );
        const current = readConversationDraft(
          language,
          selected.id,
          window.localStorage,
        );
        if (
          current &&
          (current.transcript !== transcriptValueRef.current ||
            current.reviewRequired !== localTranscriptPendingRef.current) &&
          !versions.some(
            (v) =>
              v.transcript === current.transcript &&
              v.reviewRequired === current.reviewRequired,
          )
        )
          versions.push(current);
        setDraftVersions(versions);
      } catch {
        /* Leave the visible local draft intact. */
      }
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [language, selected.id]);

  function persistTranscriptDraft(
    value: string,
    reviewRequired = localTranscriptPendingRef.current,
    preserveCurrent = false,
  ) {
    const scope = draftScopeRef.current;
    let saved = false;
    try {
      saved = saveConversationDraft(
        scope.language,
        scope.topicId,
        value,
        reviewRequired,
        window.localStorage,
        { expected: draftBaselineRef.current, preserveCurrent },
      );
      if (saved) {
        draftBaselineRef.current = { transcript: value, reviewRequired };
        setDraftVersions(
          readConversationDraftVersions(
            scope.language,
            scope.topicId,
            window.localStorage,
          ),
        );
      }
    } catch {
      /* storage can be blocked */
    }
    if (!saved)
      setMessage(
        "Dein Entwurf konnte auf diesem Gerät nicht gespeichert werden. Lass diesen Tab geöffnet und kopiere deinen Text, bevor du ihn verlässt.",
      );
    return saved;
  }

  function restoreDraft(version: ConversationDraft) {
    if (
      recordingState !== "idle" ||
      requestingMicrophone ||
      evaluating ||
      audioBlobRef.current
    )
      return;
    if (
      !persistTranscriptDraft(
        transcriptValueRef.current,
        localTranscriptPendingRef.current,
        true,
      )
    )
      return;
    if (
      !persistTranscriptDraft(version.transcript, version.reviewRequired, true)
    )
      return;
    resetSession();
    transcriptEditedRef.current = true;
    transcriptValueRef.current = version.transcript;
    recognitionSessionRef.current.setManualText(version.transcript);
    setTranscript(version.transcript);
    localTranscriptPendingRef.current = version.reviewRequired;
    setLocalTranscriptPending(version.reviewRequired);
  }
  function editTranscript(value: string) {
    cancelEvaluation();
    manualRevisionRef.current += 1;
    transcriptValueRef.current = value;
    cancelLocalModel();
    persistTranscriptDraft(value);
    transcriptEditedRef.current = true;
    stopSpeechRecognition();
    recognitionSessionRef.current.setManualText(value);
    setRecognitionEvidence(null);
    setTranscript(value);
    setInterimTranscript("");
    setEvaluation(null);
    setLocalAdvice(null);
    setSavedId(null);
  }

  function stopSpeechRecognition() {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    try {
      recognition?.stop();
    } catch {
      // The browser may already have stopped recognition.
    }
  }

  function startSpeechRecognition() {
    if (!browserSpeechAllowedRef.current || transcriptEditedRef.current)
      return false;
    const Recognition = recognitionConstructor();
    if (!Recognition) return false;
    const recognition = new Recognition();
    recognition.lang = speechLocale[language];
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    const session = recognitionSessionRef.current;
    const run = session.begin();
    recognition.onresult = (event) => {
      if (
        !browserSpeechAllowedRef.current ||
        transcriptEditedRef.current ||
        recognitionRef.current !== recognition
      )
        return;
      const evidence = session.accept(run, event);
      if (!evidence) return;
      cancelEvaluation();
      setEvaluation(null);
      setLocalAdvice(null);
      setRecognitionEvidence(evidence);
      setTranscript(evidence.finalText);
      setInterimTranscript(evidence.interimText);
      transcriptValueRef.current =
        `${evidence.finalText} ${evidence.interimText}`.trim();
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setMessage(`Spracherkennung: ${event.error}`);
      }
    };
    try {
      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch {
      recognitionRef.current = null;
      return false;
    }
  }

  function setBrowserSpeechAllowed(allowed: boolean) {
    browserSpeechAllowedRef.current = allowed;
    setBrowserSpeechAllowedState(allowed);
    if (!allowed) {
      stopSpeechRecognition();
      recognitionSessionRef.current.setManualText(transcript);
      setInterimTranscript("");
    } else if (
      recordingState === "recording" &&
      !transcriptEditedRef.current &&
      !startSpeechRecognition()
    ) {
      setMessage(
        "Live-Transkription ist in diesem Browser nicht verfügbar. Du kannst das Transkript manuell eingeben.",
      );
      setVoiceRecoveryAvailable(true);
    }
  }

  function confirmLocalTranscript() {
    const reviewed = `${transcript} ${interimTranscript}`.trim();
    if (
      !localTranscriptPendingRef.current ||
      !reviewed ||
      recordingState !== "idle"
    )
      return;
    cancelEvaluation();
    setEvaluation(null);
    setLocalAdvice(null);
    stopSpeechRecognition();
    recognitionSessionRef.current.setManualText(reviewed);
    transcriptEditedRef.current = true;
    setTranscript(reviewed);
    transcriptValueRef.current = reviewed;
    setInterimTranscript("");
    persistTranscriptDraft(reviewed, false);
    localTranscriptPendingRef.current = false;
    setLocalTranscriptPending(false);
  }

  async function transcribeWithLocalModel() {
    const blob = audioBlobRef.current;
    if (!blob?.size || recordingState !== "idle") return;
    if (transcriptValueRef.current.trim()) {
      setMessage(
        "Dein vorhandener Text bleibt erhalten. Leere das Transkript selbst, wenn du einen neuen lokalen Vorschlag möchtest.",
      );
      return;
    }
    cancelLocalModel();
    const request = localModelRequestRef.current;
    const revision = manualRevisionRef.current;
    const current = () =>
      request === localModelRequestRef.current && audioBlobRef.current === blob;
    setLocalModelStatus("preparing");
    try {
      const samples = await prepareLocalTranscriptionSamples(blob);
      if (!current()) return;
      const worker = new Worker("/local-transcription/worker.js", {
        type: "module",
      });
      localModelWorkerRef.current = worker;
      const requestId = crypto.randomUUID();
      const finish = () => {
        worker.terminate();
        if (localModelWorkerRef.current === worker)
          localModelWorkerRef.current = null;
        if (localModelTimerRef.current !== null)
          window.clearTimeout(localModelTimerRef.current);
        localModelTimerRef.current = null;
      };
      const fail = () => {
        if (!current()) return;
        finish();
        setLocalModelStatus("error");
        setMessage(
          "Die lokale Transkription konnte nicht abgeschlossen werden. Deine Aufnahme bleibt erhalten; du kannst den Text selbst eingeben.",
        );
      };
      localModelTimerRef.current = window.setTimeout(fail, 180_000);
      worker.onerror = fail;
      worker.onmessage = (event: MessageEvent<unknown>) => {
        if (
          !current() ||
          !event.data ||
          typeof event.data !== "object" ||
          !("requestId" in event.data) ||
          event.data.requestId !== requestId ||
          !("type" in event.data)
        )
          return;
        const data = event.data;
        if (data.type === "progress" && "stage" in data) {
          if (data.stage === "loading") {
            setLocalModelStatus("loading");
            if (
              "loadedBytes" in data &&
              typeof data.loadedBytes === "number" &&
              Number.isFinite(data.loadedBytes) &&
              "totalBytes" in data &&
              typeof data.totalBytes === "number" &&
              Number.isFinite(data.totalBytes) &&
              data.totalBytes > 0 &&
              data.loadedBytes >= 0 &&
              data.loadedBytes <= data.totalBytes
            )
              setLocalModelProgress(
                Math.floor((data.loadedBytes / data.totalBytes) * 100),
              );
          }
          if (data.stage === "transcribing")
            setLocalModelStatus("transcribing");
          return;
        }
        if (data.type === "error") {
          fail();
          return;
        }
        if (
          data.type !== "result" ||
          !("result" in data) ||
          !data.result ||
          typeof data.result !== "object" ||
          !("text" in data.result) ||
          typeof data.result.text !== "string" ||
          !("source" in data.result) ||
          data.result.source !== "local_whisper" ||
          !("verified" in data.result) ||
          data.result.verified !== false
        ) {
          fail();
          return;
        }
        const suggestion = data.result.text.trim();
        if (!suggestion) {
          fail();
          return;
        }
        finish();
        if (
          !mayApplyTranscriptionDraft({
            requestRevision: revision,
            currentRevision: manualRevisionRef.current,
            confirmedTranscript: transcriptValueRef.current,
          })
        ) {
          setLocalModelStatus("idle");
          return;
        }
        cancelEvaluation();
        setEvaluation(null);
        setLocalAdvice(null);
        transcriptValueRef.current = suggestion;
        transcriptEditedRef.current = true;
        recognitionSessionRef.current.setManualText(suggestion);
        setTranscript(suggestion);
        setInterimTranscript("");
        localTranscriptPendingRef.current = true;
        setLocalTranscriptPending(true);
        persistTranscriptDraft(suggestion, true);
        setLocalModelStatus("idle");
      };
      worker.postMessage(
        { type: "transcribe", requestId, sampleRate: 16000, samples },
        [samples.buffer],
      );
    } catch {
      if (!current()) return;
      cancelLocalModel();
      setLocalModelStatus("error");
      setMessage(
        "Die lokale Transkription ist für diese Aufnahme nicht verfügbar. Du kannst sie anhören und den Text selbst eingeben.",
      );
    }
  }

  function cancelMicrophoneRequest() {
    const pending = microphoneRequestRef.current;
    microphoneRequestRef.current = null;
    pending?.abort();
    setRequestingMicrophone(false);
    setMessage("Die Mikrofonanfrage wurde abgebrochen.");
  }

  async function startRecording({
    keepBaseline = false,
  }: { keepBaseline?: boolean } = {}) {
    if (microphoneRequestRef.current) return;
    setMessage(null);
    setVoiceRecoveryAvailable(false);
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMessage("Audioaufnahme wird von diesem Browser nicht unterstützt.");
      setVoiceRecoveryAvailable(true);
      return;
    }
    const pending = new AbortController();
    microphoneRequestRef.current = pending;
    setRequestingMicrophone(true);
    let pendingRecorder: MediaRecorder | null = null;
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const stream = await requestMicrophone(
        () =>
          navigator.mediaDevices.getUserMedia({
            // برای شنیدن دقیق‌تر، پردازش مرورگر را در صورت پشتیبانی خاموش می‌خواهیم.
            audio: {
              channelCount: 1,
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
            },
          }),
        { signal: pending.signal },
      );
      if (pending.signal.aborted || microphoneRequestRef.current !== pending) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      pendingRecorder = recorder;
      const nextAttemptId = crypto.randomUUID();
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recorderRef.current !== recorder) return;
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        audioBlobRef.current = blob;
        void describeRecording(blob)
          .then((description) => {
            if (audioBlobRef.current === blob) setWaveform(description);
          })
          .catch(() => {
            if (audioBlobRef.current === blob) setWaveform(null);
          });
        setAudioBlob(blob.size > 0 ? blob : null);
        setAudioMimeType(blob.size > 0 ? blob.type : "");
        setAudioUrl(blob.size > 0 ? URL.createObjectURL(blob) : null);
        setRecordingState("idle");
        onRecorded();
      };

      recorder.start(250);
      cancelEvaluation();
      cancelLocalModel();
      if (savedEvidenceIdRef.current) {
        appendEvidenceInvalidationToStorage(window.localStorage, {
          evidenceId: savedEvidenceIdRef.current,
          occurredAt: new Date().toISOString(),
          supersedingResponseId: `${nextAttemptId}:response`,
        });
      }
      attemptIdRef.current = nextAttemptId;
      savedEvidenceIdRef.current = null;
      audioBlobRef.current = null;
      // مشخصات ضبط قبلی نباید هنگام ضبط تازه به آن نسبت داده شود.
      setWaveform(null);
      setAudioBlob(null);
      recorderRef.current = recorder;
      // متنِ صریح کاربر با شروع یا نتیجهٔ دیررس تشخیص گفتار جایگزین نمی‌شود.
      const keepManualTranscript = transcriptEditedRef.current;
      if (!keepManualTranscript) {
        setTranscript("");
        transcriptValueRef.current = "";
        localTranscriptPendingRef.current = false;
        setLocalTranscriptPending(false);
      } else if (transcriptValueRef.current.trim()) {
        // متن قبلی حفظ می‌شود، اما نسبت‌دادن آن به ضبط تازه تأیید دوباره می‌خواهد.
        localTranscriptPendingRef.current = true;
        setLocalTranscriptPending(true);
        persistTranscriptDraft(transcriptValueRef.current, true);
        setMessage(
          "Dein bisheriger Text bleibt erhalten. Prüfe und bestätige ihn für die neue Aufnahme erneut.",
        );
      }
      setInterimTranscript("");
      setEvaluation(null);
      setLocalAdvice(null);
      if (!keepBaseline) setBaseline(null);
      setSavedId(null);
      setSeconds(0);
      setAudioUrl(null);
      setAudioMimeType("");

      if (!keepManualTranscript) recognitionSessionRef.current.reset();
      setRecognitionEvidence(null);
      if (
        browserSpeechAllowedRef.current &&
        !keepManualTranscript &&
        !startSpeechRecognition()
      ) {
        setMessage(
          "Audio wird aufgenommen, aber Live-Transkription ist nicht verfügbar. Du kannst das Transkript manuell eingeben.",
        );
        setVoiceRecoveryAvailable(true);
      }
      setRecordingState("recording");
      onRecordingStarted();
    } catch (error) {
      if (microphoneRequestRef.current !== pending) return;
      stopSpeechRecognition();
      if (pendingRecorder) {
        pendingRecorder.ondataavailable = null;
        pendingRecorder.onstop = null;
        try {
          if (pendingRecorder.state !== "inactive") pendingRecorder.stop();
        } catch {
          // The recorder may already have stopped.
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      const blocked =
        error instanceof DOMException &&
        ["NotAllowedError", "SecurityError"].includes(error.name);
      setMessage(
        error instanceof DOMException && error.name === "TimeoutError"
          ? "Die Mikrofonanfrage hat zu lange gedauert. Bitte versuche es erneut."
          : blocked
            ? "Mikrofonzugriff wurde blockiert. Erlaube ihn im Browser und versuche es erneut."
            : "Das Mikrofon konnte nicht gestartet werden.",
      );
      setVoiceRecoveryAvailable(true);
    } finally {
      if (microphoneRequestRef.current === pending) {
        microphoneRequestRef.current = null;
        setRequestingMicrophone(false);
      }
    }
  }

  function pauseOrResume() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    if (recorder.state === "recording") {
      recorder.pause();
      stopSpeechRecognition();
      setRecordingState("paused");
      return;
    }
    recorder.resume();
    const session = recognitionSessionRef.current;
    if (!transcriptEditedRef.current) setTranscript(session.finalText);
    setInterimTranscript("");
    if (browserSpeechAllowedRef.current && !transcriptEditedRef.current)
      startSpeechRecognition();
    setRecordingState("recording");
  }

  function finishRecording() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    stopSpeechRecognition();
    setRecordingState("idle");
  }

  /** `consented` is true only when called from the in-place "allow online checks" action. */
  async function evaluateTranscript({ consented = false } = {}) {
    if (recordingState !== "idle" || requestingMicrophone) return;
    if (localTranscriptPendingRef.current) {
      setMessage("Prüfe und bestätige zuerst den lokal erkannten Text.");
      return;
    }
    const reviewedTranscript = `${transcript} ${interimTranscript}`.trim();
    if (!reviewedTranscript) {
      setMessage("Prüfe oder ergänze zuerst dein Transkript.");
      return;
    }
    const reviewedWordCount = countWords(reviewedTranscript);
    if (reviewedWordCount < minWords) {
      setMessage(
        `${reviewedWordCount}/${minWords} Wörter. Ergänze deine Antwort, bevor sie als Produktionsnachweis ausgewertet wird.`,
      );
      return;
    }
    setTranscript(reviewedTranscript);
    transcriptValueRef.current = reviewedTranscript;
    setInterimTranscript("");
    // The local path never creates an EvaluationResponse, a scored attempt,
    // a pronunciation claim or a saveable session.
    const localFallback = () => {
      try {
        setLocalAdvice(studioLocalAdvice(reviewedTranscript));
      } catch {
        setLocalAdvice(null);
      }
    };
    if (!onlineConsent && !consented) {
      localFallback();
      setConsentNeeded(true);
      setMessage(text.consentNotice);
      return;
    }
    setConsentNeeded(false);
    const controller = evaluationGate.current.start();
    const isCurrent = () =>
      evaluationGate.current.isCurrent(controller) &&
      transcriptValueRef.current.trim() === reviewedTranscript;
    setEvaluating(true);
    setLocalAdvice(null);
    setMessage(null);
    try {
      const response = await fetch("/api/conversation/evaluate", {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: reviewedTranscript,
          language,
          variant: "de-DE",
          consent: true,
        }),
      });
      const payload: unknown = await response.json();
      if (!isCurrent()) return;
      if (response.status === 429 && providerError(payload)) {
        setEvaluation(null);
        localFallback();
        setMessage(providerError(payload));
        return;
      }
      if (
        !response.ok ||
        !isEvaluationResponse(payload) ||
        payload.original !== reviewedTranscript
      )
        throw new Error("Provider response was unavailable or invalid.");
      setEvaluation(payload);
      setAttempts((current) => current + 1);
      onEvaluated();
    } catch {
      if (!isCurrent()) return;
      setEvaluation(null);
      localFallback();
      setMessage(text.providerUnavailable);
    } finally {
      if (evaluationGate.current.finish(controller)) setEvaluating(false);
    }
  }

  async function practiceImprovedVersion() {
    if (!evaluation) return;
    setBaseline(evaluation);
    await startRecording({ keepBaseline: true });
  }

  async function saveSession() {
    if (
      !evaluation ||
      evaluation.original !== transcriptValueRef.current.trim() ||
      !audioBlobRef.current
    ) {
      setMessage(
        "Für das Speichern werden Aufnahme und echte Auswertung benötigt.",
      );
      return;
    }
    const id = attemptIdRef.current ?? crypto.randomUUID();
    const occurredAt = new Date().toISOString();
    const recording = audioBlobRef.current;
    const reviewed = transcriptValueRef.current;
    const allowed = await recordingStorageAllowed(storeAudio);
    if (
      recording !== audioBlobRef.current ||
      reviewed !== transcriptValueRef.current
    )
      return;
    const stored = studioAudioToStore(recording, allowed, id);
    try {
      await saveConversationSession({
        id,
        createdAt: occurredAt,
        language,
        topicId: selected.id,
        transcript: evaluation.original,
        corrected: evaluation.corrected,
        durationSeconds: seconds,
        wordCount,
        wordsPerMinute,
        provider: evaluation.provider,
        checkedAt: evaluation.checkedAt,
        issues: evaluation.issues,
        audio: stored.audio,
      });
      const bundle = buildAttemptVerticalSlice({
        attemptId: id,
        occurredAt,
        language,
        cefrLevel: selected.level,
        contentVersion: selected.contentVersion,
        topic: selected.topic,
        targetForm: selected.targetForm,
        prompt: selected.task,
        mode: "speaking",
        inputText: evaluation.original,
        correctedText: evaluation.corrected,
        ...spokenPracticeEvidence(),
        latencyMs: seconds * 1_000,
        assessedBy: "online",
        sessionMinutes,
        audioCaptured: recording.size > 0,
        ...(stored.audioReferenceId
          ? { audioReferenceId: stored.audioReferenceId }
          : {}),
        sourceId: selected.sourceId,
      });
      appendLearningEvidenceBundleToStorage(window.localStorage, bundle);
      savedEvidenceIdRef.current = bundle.evidence.id;
      setSavedId(id);
      setMessage(stored.audio ? text.saved : text.savedWithoutAudio);
      onSaved(evaluation, Boolean(stored.audio));
    } catch {
      setMessage(
        "Die Sitzung konnte in diesem Browser nicht gespeichert werden.",
      );
    }
  }

  return {
    recordingState,
    requestingMicrophone,
    seconds,
    transcript,
    interimTranscript,
    audioUrl,
    audioBlob,
    audioMimeType,
    hasAudioBlob,
    evaluation,
    localAdvice,
    baseline,
    evaluating,
    savedId,
    message,
    attempts,
    voiceRecoveryAvailable,
    consentNeeded,
    browserSpeechAllowed,
    localTranscriptPending,
    localModelStatus,
    localModelProgress,
    recognitionEvidence,
    waveform,
    wordCount,
    wordsPerMinute,
    transcriptRef,
    audioRef,
    setMessage,
    resetSession,
    editTranscript,
    draftVersions,
    restoreDraft,
    setBrowserSpeechAllowed,
    confirmLocalTranscript,
    transcribeWithLocalModel,
    cancelLocalTranscription,
    cancelMicrophoneRequest,
    startRecording,
    pauseOrResume,
    finishRecording,
    evaluateTranscript,
    practiceImprovedVersion,
    saveSession,
  };
}

export type StudioRecorder = ReturnType<typeof useStudioRecorder>;
