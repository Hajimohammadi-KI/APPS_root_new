export type CaptureState =
  | { status: "idle" | "requesting" | "recording" | "finishing" | "error" }
  | { status: "ready"; durationMs: number; url: string };

interface AudioDevice {
  request(): Promise<MediaStream>;
  open(stream: MediaStream): MediaRecorder;
  timestamp(): number;
  url(blob: Blob): string;
  release(url: string): void;
}

export function canRecordVoice() {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder === "function" &&
    typeof URL.createObjectURL === "function" &&
    typeof URL.revokeObjectURL === "function" &&
    typeof performance?.now === "function"
  );
}

const device: AudioDevice = {
  request: () => navigator.mediaDevices.getUserMedia({ audio: true }),
  open: (stream) => new MediaRecorder(stream),
  timestamp: () => performance.now(),
  url: (blob) => URL.createObjectURL(blob),
  release: (url) => URL.revokeObjectURL(url),
};

// Each request owns its stream. A late permission or encoder event cannot
// replace the next take, even if the learner has already changed activities.
export class CoachRecorder {
  private generation = 0;
  private state: CaptureState = { status: "idle" };
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private startedAt = 0;
  private durationMs = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly update: (state: CaptureState) => void,
    private readonly audio: AudioDevice = device,
  ) {}

  private show(state: CaptureState) {
    this.state = state;
    this.update(state);
  }
  private releaseStream() {
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = null;
  }
  dispose() {
    this.generation++;
    clearTimeout(this.timeout);
    if (this.state.status === "ready") this.audio.release(this.state.url);
    this.state = { status: "idle" };
    const recorder = this.recorder;
    this.recorder = null;
    this.releaseStream();
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      // Stopping all tracks also ends an active recorder, without a second
      // stop request after an encoder failure.
    }
  }
  discard() {
    this.dispose();
    this.show({ status: "idle" });
  }
  hide() {
    if (this.state.status === "requesting") this.discard();
    else this.stop();
  }
  fail() {
    this.dispose();
    this.show({ status: "error" });
  }

  async start() {
    if (this.state.status !== "idle" && this.state.status !== "error") return;
    const key = ++this.generation;
    this.show({ status: "requesting" });
    try {
      const stream = await this.audio.request();
      if (this.generation !== key) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      this.stream = stream;
      const recorder = this.audio.open(stream);
      this.recorder = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (this.generation === key && event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (this.generation === key) this.fail();
      };
      recorder.onstop = () => {
        if (this.generation !== key) return;
        if (this.state.status !== "finishing" || !chunks.length)
          return this.fail();
        clearTimeout(this.timeout);
        this.recorder = null;
        try {
          const blob = new Blob(chunks, {
            type: recorder.mimeType || chunks[0]?.type || "",
          });
          this.show({
            status: "ready",
            url: this.audio.url(blob),
            durationMs: this.durationMs,
          });
        } catch {
          this.fail();
        }
      };
      recorder.start();
      this.startedAt = this.audio.timestamp();
      this.show({ status: "recording" });
      this.timeout = setTimeout(() => this.stop(), 180000);
    } catch {
      if (key === this.generation) this.fail();
    }
  }
  stop() {
    if (this.state.status !== "recording" || !this.recorder) return;
    // This is elapsed recording time. It includes silence, and cannot
    // establish speaking time, response latency or the quality of speech.
    const elapsed = Math.round(this.audio.timestamp() - this.startedAt);
    if (
      !Number.isSafeInteger(elapsed) ||
      elapsed <= 0 ||
      this.recorder.state !== "recording"
    )
      return this.fail();
    this.durationMs = elapsed;
    this.show({ status: "finishing" });
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.fail(), 10000);
    try {
      this.recorder.stop();
      this.releaseStream();
    } catch {
      this.fail();
    }
  }
  submit() {
    if (this.state.status !== "ready") return null;
    const value = this.state.durationMs;
    this.discard();
    return value;
  }
}
