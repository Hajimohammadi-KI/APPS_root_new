export type RecordingError =
  "unsupported" | "permission" | "unavailable" | "failed";
export type RecordingState =
  | { phase: "idle" | "starting" | "recording" | "stopping" }
  | { phase: "error"; error: RecordingError };

type RecorderDependencies = {
  getStream: () => Promise<MediaStream>;
  createRecorder: (stream: MediaStream) => MediaRecorder;
  onState: (state: RecordingState) => void;
  onRecorded: (blob: Blob) => void;
};
type Attempt = {
  stream: MediaStream | null;
  recorder: MediaRecorder | null;
  chunks: Blob[];
};

function classify(error: unknown): RecordingError {
  const name =
    error && typeof error === "object" && "name" in error ? error.name : "";
  if (name === "NotSupportedError") return "unsupported";
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  )
    return "permission";
  if (
    name === "NotFoundError" ||
    name === "NotReadableError" ||
    name === "DevicesNotFoundError" ||
    name === "TrackStartError"
  )
    return "unavailable";
  return "failed";
}
function release(stream: MediaStream | null) {
  // Jeder Track wird freigegeben, auch wenn ein einzelner Track einen Fehler wirft.
  for (const track of stream?.getTracks() ?? []) {
    try {
      track.stop();
    } catch {
      /* weitere Tracks trotzdem freigeben */
    }
  }
}

export function createTeacherRecorder(deps: RecorderDependencies) {
  let disposed = false;
  let active: Attempt | null = null;
  let phase: RecordingState["phase"] = "idle";
  const update = (state: RecordingState) => {
    phase = state.phase;
    if (!disposed) deps.onState(state);
  };
  const isCurrent = (attempt: Attempt) => !disposed && active === attempt;
  function releaseAttempt(attempt: Attempt) {
    const stream = attempt.stream;
    attempt.stream = null;
    release(stream);
  }
  function detach(attempt: Attempt, stop: boolean) {
    const recorder = attempt.recorder;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (stop && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          /* Tracks unten freigeben */
        }
      }
    }
    releaseAttempt(attempt);
    attempt.chunks = [];
  }
  function fail(attempt: Attempt, error: unknown) {
    if (!isCurrent(attempt)) return;
    active = null;
    detach(attempt, true);
    update({ phase: "error", error: classify(error) });
  }
  async function start() {
    // Der Versuch wird vor der ersten asynchronen Anfrage reserviert.
    if (disposed || active) return;
    const attempt: Attempt = { stream: null, recorder: null, chunks: [] };
    active = attempt;
    update({ phase: "starting" });
    try {
      const stream = await deps.getStream();
      // Ein verspäteter Browser-Dialog darf nach der Navigation nichts starten.
      if (!isCurrent(attempt)) {
        release(stream);
        return;
      }
      attempt.stream = stream;
      const recorder = deps.createRecorder(stream);
      attempt.recorder = recorder;
      recorder.ondataavailable = (event) => {
        if (isCurrent(attempt) && event.data.size)
          attempt.chunks.push(event.data);
      };
      recorder.onerror = (event) =>
        fail(attempt, (event as Event & { error?: unknown }).error);
      recorder.onstop = () => {
        if (!isCurrent(attempt)) return;
        let blob: Blob;
        try {
          blob = new Blob(attempt.chunks, {
            type: recorder.mimeType || "audio/webm",
          });
        } catch (error) {
          fail(attempt, error);
          return;
        }
        active = null;
        detach(attempt, false);
        if (!blob.size) {
          update({ phase: "error", error: "failed" });
          return;
        }
        update({ phase: "idle" });
        if (!disposed) deps.onRecorded(blob);
      };
      recorder.start(250);
      if (isCurrent(attempt)) update({ phase: "recording" });
    } catch (error) {
      fail(attempt, error);
    }
  }
  function stop() {
    const attempt = active;
    if (!attempt?.recorder || phase !== "recording") return;
    update({ phase: "stopping" });
    try {
      attempt.recorder.stop();
      releaseAttempt(attempt);
    } catch (error) {
      fail(attempt, error);
    }
  }
  function dispose() {
    disposed = true;
    const attempt = active;
    active = null;
    if (attempt) detach(attempt, true);
  }
  return { start, stop, dispose };
}

export type AudioLoadState =
  { phase: "loading" | "missing" | "error" } | { phase: "ready"; url: string };
export function loadTeacherAudio({
  read,
  createUrl,
  revokeUrl,
  onState,
}: {
  read: () => Promise<Blob | null | undefined>;
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  onState: (state: AudioLoadState) => void;
}) {
  let active = true;
  let objectUrl: string | null = null;
  onState({ phase: "loading" });
  // Promise.resolve erfasst auch synchrone Fehler im Speicheradapter.
  void Promise.resolve()
    .then(read)
    .then((blob) => {
      if (!active) return;
      if (!blob) {
        onState({ phase: "missing" });
        return;
      }
      objectUrl = createUrl(blob);
      onState({ phase: "ready", url: objectUrl });
    })
    .catch(() => {
      if (active) onState({ phase: "error" });
    });
  return () => {
    active = false;
    if (objectUrl) {
      revokeUrl(objectUrl);
      objectUrl = null;
    }
  };
}
