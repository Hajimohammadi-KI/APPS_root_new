export type CaptureState =
  | { status: "idle" | "requesting" | "recording" | "finishing" | "error" }
  | { status: "ready"; durationMs: number; url: string };

// Diese Angaben beschreiben nur die Mikrofonenergie, nicht Wortzeitpunkte, Sprache oder Sprechflüssigkeit.
export type SoundTiming = {
  decodedMs: number;
  activeMs: number;
  onsetMs: number | null;
  gaps: number;
};

// Codecs können kurze Aufnahmen auffüllen. Verkürzte Aufnahmen vor der Vorschau
// ablehnen, damit angezeigte und zulässige Verlaufswerte übereinstimmen.
export function durationMatches(decodedMs: number, elapsedMs: number) {
  return (
    Number.isSafeInteger(elapsedMs) &&
    elapsedMs > 0 &&
    Math.abs(decodedMs - elapsedMs) <= 500
  );
}

// Nur vollständige 20-ms-Fenster messen. Sechs aufeinanderfolgende Fenster
// über der Amplitudenschwelle filtern einzelne Klicks. Nur Pausen zwischen anhaltenden Läufen zählen.
export function measureSound(
  samples: Float32Array,
  rate: number,
  elapsedMs?: number,
): SoundTiming | null {
  if (!Number.isSafeInteger(rate) || rate < 8000 || rate > 192000) return null;
  const frame = Math.round(rate / 50);
  const frames = Math.floor(samples.length / frame);
  if (frames < 6 || frames > 9100) return null;
  const ms = (n: number) => Math.round((n * frame * 1000) / rate);
  if (elapsedMs !== undefined && !durationMatches(ms(frames), elapsedMs))
    return null;
  let start = -1,
    quietFrames = 0,
    hasQuietGap = false,
    active = 0,
    gaps = 0,
    run = 0;
  for (let i = 0; i <= frames; i++) {
    let energy = 0;
    if (i < frames) {
      for (let j = i * frame; j < (i + 1) * frame; j++) {
        const x = samples[j];
        if (x === undefined) return null;
        energy += x * x;
      }
      if (!Number.isFinite(energy)) return null;
    }
    if (energy / frame >= 0.015 ** 2) {
      // Kurze Impulse zählen nicht als anhaltender Ton, unterbrechen aber die
      // Stille und müssen den Zähler zusammenhängender stiller Fenster zurücksetzen.
      quietFrames = 0;
      run++;
      continue;
    }
    if (run >= 6) {
      if (start < 0) start = i - run;
      if (hasQuietGap) gaps++;
      hasQuietGap = false;
      active += run;
    }
    run = 0;
    if (start >= 0 && ++quietFrames >= 30) hasQuietGap = true;
  }
  return {
    decodedMs: ms(frames),
    onsetMs: start < 0 ? null : ms(start),
    activeMs: ms(active),
    gaps,
  };
}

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

// Jede Anfrage besitzt ihren eigenen Stream. Eine verspätete Freigabe oder ein
// Encoder-Ereignis darf eine spätere Aufnahme nicht ersetzen, auch nach Aufgabenwechsel.
export class CoachRecorder {
  private generation = 0;
  private state: CaptureState = { status: "idle" };
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private startedAt = 0;
  private durationMs = 0;
  private take: Blob | null = null;
  private timeout: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly update: (state: CaptureState) => void,
    private readonly audio: AudioDevice = device,
    private readonly maximumMs = 180_000,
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
    this.take = null;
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
      // Das Beenden aller Spuren stoppt auch eine laufende Aufnahme, ohne eine
      // zweite Stop-Anfrage nach einem Encoder-Fehler zu senden.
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
          this.take = blob;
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
      this.timeout = setTimeout(() => this.stop(), this.maximumMs);
    } catch {
      if (key === this.generation) this.fail();
    }
  }
  stop() {
    if (this.state.status !== "recording" || !this.recorder) return;
    // Hier wird nur die verstrichene Aufnahmedauer einschließlich Stille erfasst.
    // Daraus lassen sich weder Sprechzeit, Antwortlatenz noch Sprachqualität ableiten.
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
  // Die aktuelle Aufnahme nur auf Anfrage dekodieren, ohne URL-Abruf oder
  // Speicherung. Nicht unterstützte Codecs dürfen die Wiedergabe nicht blockieren.
  isCurrent(state: CaptureState) {
    return this.state === state;
  }
  async inspect(): Promise<SoundTiming | null> {
    const blob = this.take;
    if (
      !blob ||
      this.state.status !== "ready" ||
      typeof OfflineAudioContext !== "function"
    )
      return null;
    try {
      const context = new OfflineAudioContext(1, 1, 16000);
      const audio = await context.decodeAudioData(await blob.arrayBuffer());
      if (blob !== this.take) return null;
      return measureSound(
        audio.getChannelData(0),
        audio.sampleRate,
        this.state.durationMs,
      );
    } catch {
      return null;
    }
  }
  submit() {
    if (this.state.status !== "ready") return null;
    const value = this.state.durationMs;
    this.discard();
    return value;
  }
}
