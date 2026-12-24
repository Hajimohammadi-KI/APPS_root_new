import { recordingQuality, type RecordingIssue } from "./recording-quality";
export { recordingAdvice } from "./recording-quality";
import { normalizeText, tokenizeText } from "./text";
import { alignAnswers } from "./automaticity/answer-alignment";
import { pronunciationContrasts as contrasts } from "./pronunciation-coach";
export {
  pronunciationPracticePlan,
  canKeepSpeechTake,
  canCompareSpeechTakes,
  type SpeechPracticeTake,
} from "./pronunciation-coach";
export { auditPacket } from "./review-audit";
export { makePronunciationSheet, makeDiscourseSheet } from "./review-sheet";
export {
  makeSpeechReviewDocument,
  hasSpeechTarget,
} from "./speech-review-document";
export { describeAnswerEdits } from "./automaticity/answer-alignment";
/** Legacy numeric accuracy is a placeholder on unverified evidence, never a grade. */
export function spokenPracticeEvidence() {
  return {
    targetHit: false,
    accuracyScore: 0,
    fluencyScore: null,
    attemptVerified: false,
  } as const;
}
export function splitSpokenSentences(
  source: string,
): { text: string; start: number; end: number }[] {
  const result: { text: string; start: number; end: number }[] = [];
  const abbreviation = /\b(?:Dr|Mr|Mrs|Ms|Prof|bzw|usw|ca|z\.B)\.$/iu;
  let start = 0;
  const add = (end: number) => {
    while (start < end && /\s/u.test(source[start]!)) start++;
    if (start < end)
      result.push({ text: source.slice(start, end), start, end });
    start = end;
  };
  for (const match of source.matchAll(/[.!?]+(?=\s|$)/gu)) {
    const end = match.index + match[0].length;
    if (abbreviation.test(source.slice(start, end))) continue;
    add(end);
  }
  add(source.trimEnd().length);
  return result;
}
export interface WaveformDescription {
  readonly recordingIssue?: RecordingIssue | null;
  readonly durationSeconds: number;
  readonly activeSeconds: number;
  readonly quietIntervals: number;
  readonly quietSpans?: readonly {
    readonly startSeconds: number;
    readonly endSeconds: number;
  }[];
  readonly clipped: boolean;
  readonly fluencyScore: null;
}
export function describeWaveform(
  samples: Float32Array,
  sampleRate: number,
): WaveformDescription | null {
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate < 1000 ||
    sampleRate > 192000 ||
    !samples.length ||
    samples.length > sampleRate * 600
  )
    return null;
  const windowSize = Math.max(1, Math.round(sampleRate * 0.02));
  const frames: { active: boolean; samples: number; start: number }[] = [];
  let clipped = false,
    active = 0;
  for (let start = 0; start < samples.length; start += windowSize) {
    const end = Math.min(start + windowSize, samples.length);
    let sum = 0;
    for (let i = start; i < end; i++) {
      const sample = samples[i]!;
      if (!Number.isFinite(sample) || Math.abs(sample) > 1) return null;
      clipped ||= Math.abs(sample) >= 0.99;
      sum += sample * sample;
    }
    const audible = Math.sqrt(sum / (end - start)) >= 0.01;
    if (audible) active += end - start;
    frames.push({ active: audible, samples: end - start, start });
  }
  let quiet = 0,
    quietIntervals = 0,
    heard = false;
  const quietSpans: { startSeconds: number; endSeconds: number }[] = [];
  for (const frame of frames) {
    if (frame.active) {
      if (heard && quiet / sampleRate >= 0.3) {
        quietIntervals++;
        // زمان‌ها فقط برای بازشنوی خود ضبط هستند؛ بخش آغاز و پایان و نمره حذف‌اند.
        if (quietSpans.length < 12)
          quietSpans.push({
            startSeconds: (frame.start - quiet) / sampleRate,
            endSeconds: frame.start / sampleRate,
          });
      }
      heard = true;
      quiet = 0;
    } else quiet += frame.samples;
  }
  return {
    durationSeconds: samples.length / sampleRate,
    activeSeconds: active / sampleRate,
    quietIntervals,
    quietSpans,
    clipped,
    fluencyScore: null,
  };
}

/** Duplicate microphone channels can be read without mixing distinct signals. */
export function selectMirroredMicrophoneChannel(
  first: Float32Array,
  second: Float32Array,
): Float32Array | null {
  if (!first.length || first.length !== second.length) return null;
  let firstEnergy = 0,
    secondEnergy = 0,
    differenceEnergy = 0;
  for (let i = 0; i < first.length; i++) {
    const a = first[i]!,
      b = second[i]!;
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    firstEnergy += a * a;
    secondEnergy += b * b;
    differenceEnergy += (a - b) ** 2;
  }
  const referenceEnergy = Math.max(firstEnergy, secondEnergy);
  return referenceEnergy > 0 && differenceEnergy <= referenceEnergy * 0.0001
    ? first
    : null;
}
/** Decoded samples are transient and stay on this device. Request 16 kHz
 * from the browser decoder for local speech inference, never drop frames. */
export async function decodeRecordingSignal(blob: Blob, at16k = false) {
  if (
    typeof AudioContext === "undefined" ||
    !blob.size ||
    blob.size > 20_000_000
  )
    return null;
  const context = at16k
    ? new OfflineAudioContext(1, 1, 16000)
    : new AudioContext();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    // کانال‌ها فقط اگر نسخهٔ تقریباً یکسان باشند پذیرفته می‌شوند؛ میانگین‌گیری
    // می‌تواند کانال خاموش یا متفاوت را پنهان و مشاهده را گمراه‌کننده کند.
    const samples =
      audio.numberOfChannels === 1
        ? audio.getChannelData(0)
        : audio.numberOfChannels === 2
          ? selectMirroredMicrophoneChannel(
              audio.getChannelData(0),
              audio.getChannelData(1),
            )
          : null;
    if (!samples) return null;
    // رمزگشایی Opus ممکن است قله‌ای کمی بالاتر از یک بسازد؛ کاهش یکسان
    // کل سیگنال مانع حذف ضبط می‌شود و نسبت دامنه‌ها را نگه می‌دارد.
    let peak = 1;
    for (const sample of samples) {
      if (!Number.isFinite(sample)) return null;
      peak = Math.max(peak, Math.abs(sample));
    }
    const bounded =
      peak > 1
        ? Float32Array.from(samples, (sample) => sample / peak)
        : samples;
    return { samples: bounded, rate: audio.sampleRate };
  } catch {
    return null;
  } finally {
    if ("close" in context) await context.close();
  }
}
export async function describeRecording(
  blob: Blob,
): Promise<WaveformDescription | null> {
  const signal = await decodeRecordingSignal(blob);
  if (!signal) return null;
  const { samples, rate } = signal;
  const quality = recordingQuality(samples, rate);
  if (!quality) return describeWaveform(samples, rate);
  return {
    recordingIssue: quality.issue,
    durationSeconds: quality.durationSeconds,
    activeSeconds: quality.activeSeconds,
    quietIntervals: quality.issue ? 0 : quality.gapCount,
    quietSpans: quality.issue
      ? []
      : quality.gaps.map(({ start, end }) => ({
          startSeconds: start,
          endSeconds: end,
        })),
    clipped: quality.issue === "clipped",
    fluencyScore: null,
  };
}
export interface WarningCalibration {
  readonly threshold: number;
  readonly falseAlerts: number;
  readonly misses: number;
  readonly samples: number;
}
/** Optimizer only. Synthetic unit fixtures do not qualify a deployed audio model. */
export function calibrateWarningThreshold(
  samples: readonly {
    readonly errorProbability: number;
    readonly error: boolean;
  }[],
): WarningCalibration | null {
  if (
    !samples.length ||
    samples.some(
      (s) =>
        !Number.isFinite(s.errorProbability) ||
        s.errorProbability < 0 ||
        s.errorProbability > 1,
    ) ||
    !samples.some((s) => s.error) ||
    !samples.some((s) => !s.error)
  )
    return null;
  const candidates = [
    ...new Set([1.000001, ...samples.map((s) => s.errorProbability)]),
  ].sort((a, b) => b - a);
  let best: WarningCalibration | null = null,
    bestCost = Infinity;
  for (const threshold of candidates) {
    const falseAlerts = samples.filter(
      (s) => !s.error && s.errorProbability >= threshold,
    ).length;
    const misses = samples.filter(
      (s) => s.error && s.errorProbability < threshold,
    ).length;
    const cost = 10 * falseAlerts + misses;
    if (cost < bestCost) {
      bestCost = cost;
      best = { threshold, falseAlerts, misses, samples: samples.length };
    }
  }
  return best;
}
/** No live calibration is approved yet; the installed apps intentionally pass null. */
export function pronunciationWarning(
  _evidence: {
    readonly source: "recognition" | "acoustic";
    readonly errorProbability: number;
  },
  _calibration: WarningCalibration | null,
): "review_audio" | null {
  // A caller-supplied summary is not a qualified model artifact. This gate
  // remains closed until an independently reviewed, model-bound calibration
  // has been published for the target language and speaker population.
  return null;
}

// مالکیت پخش جلوی قطع‌شدن صدای تازه توسط لغوِ درخواست قدیمی را می‌گیرد.
const activeLocalReferences = new WeakMap<object, { release: () => void }>();

/** Only a voice explicitly marked local can read an entered reference aloud.
 * This is a listening aid, not a pronunciation assessment. */
export function playLocalSpeechReference(
  text: string,
  locale: string,
  onError: () => void,
  environment: {
    readonly speechSynthesis?: Pick<
      SpeechSynthesis,
      "getVoices" | "speak" | "cancel"
    > &
      Partial<
        Pick<SpeechSynthesis, "addEventListener" | "removeEventListener">
      >;
    readonly SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance;
  } | null = typeof window === "undefined" ? null : window,
  options: {
    readonly signal?: AbortSignal;
    readonly waitForVoicesMs?: number;
    readonly rate?: number;
    readonly maxTextLength?: number;
    readonly onEnd?: () => void;
  } = {},
): boolean {
  const maxTextLength =
    options.maxTextLength === undefined ? 500 : options.maxTextLength;
  if (
    !text.trim() ||
    !Number.isInteger(maxTextLength) ||
    maxTextLength < 1 ||
    maxTextLength > 10000 ||
    text.length > maxTextLength ||
    !environment ||
    options.signal?.aborted ||
    (options.rate !== undefined &&
      (!Number.isFinite(options.rate) ||
        options.rate < 0.5 ||
        options.rate > 2))
  )
    return false;
  const synthesis = environment.speechSynthesis;
  const Utterance = environment.SpeechSynthesisUtterance;
  if (!synthesis || !Utterance) return false;
  const matchingVoice = (voices: SpeechSynthesisVoice[]) =>
    voices.find(
      (candidate) =>
        candidate.localService === true &&
        candidate.lang.toLowerCase() === locale.toLowerCase(),
    );
  const speak = (voice: SpeechSynthesisVoice) => {
    const utterance = new Utterance(text);
    utterance.lang = locale;
    utterance.voice = voice;
    utterance.rate = options.rate ?? 1;
    const release = () => {
      options.signal?.removeEventListener("abort", abortPlayback);
      if (activeLocalReferences.get(synthesis) === owner)
        activeLocalReferences.delete(synthesis);
    };
    const abortPlayback = () => {
      const ownsPlayback = activeLocalReferences.get(synthesis) === owner;
      release();
      if (ownsPlayback) synthesis.cancel();
    };
    const owner = { release };
    utterance.onend = () => {
      const ownsPlayback = activeLocalReferences.get(synthesis) === owner;
      release();
      if (ownsPlayback && !options.signal?.aborted) options.onEnd?.();
    };
    utterance.onerror = (event) => {
      const ownsPlayback = activeLocalReferences.get(synthesis) === owner;
      release();
      if (
        ownsPlayback &&
        !options.signal?.aborted &&
        event.error !== "canceled" &&
        event.error !== "interrupted"
      )
        onError();
    };
    activeLocalReferences.get(synthesis)?.release();
    synthesis.cancel();
    activeLocalReferences.set(synthesis, owner);
    options.signal?.addEventListener("abort", abortPlayback, { once: true });
    if (options.signal?.aborted) {
      abortPlayback();
      return;
    }
    try {
      synthesis.speak(utterance);
    } catch (error) {
      release();
      throw error;
    }
  };
  try {
    const voices = synthesis.getVoices();
    const voice = matchingVoice(voices);
    if (voice) {
      speak(voice);
      return true;
    }
    // فهرست ممکن است از پیش دارای صداهای دیگر باشد و صدای هدف دیرتر برسد.
    if (!synthesis.addEventListener || !synthesis.removeEventListener)
      return false;

    let done = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      synthesis.removeEventListener?.("voiceschanged", onVoicesChanged);
      options.signal?.removeEventListener("abort", onAbort);
      if (timeout !== undefined) clearTimeout(timeout);
    };
    const onAbort = () => {
      if (done) return;
      done = true;
      cleanup();
    };
    const onVoicesChanged = () => {
      if (done) return;
      if (options.signal?.aborted) {
        onAbort();
        return;
      }
      try {
        const available = matchingVoice(synthesis.getVoices());
        if (!available) return;
        done = true;
        cleanup();
        speak(available);
      } catch {
        done = true;
        cleanup();
        if (!options.signal?.aborted) onError();
      }
    };
    synthesis.addEventListener("voiceschanged", onVoicesChanged);
    options.signal?.addEventListener("abort", onAbort, { once: true });
    timeout = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      if (!options.signal?.aborted) onError();
    }, options.waitForVoicesMs ?? 1500);
    // A voice may arrive between the first read and registering the listener.
    onVoicesChanged();
    return true;
  } catch {
    return false;
  }
}

/** A small reviewed pronunciation lexicon; no G2P guess for unknown words. */
export function phoneticPractice(text: string, language: "en" | "de") {
  const words = new Set(
    tokenizeText(text)
      .filter((t) => t.kind === "word")
      .map((t) => t.normalized.toLocaleLowerCase(language)),
  );
  return contrasts[language]
    .filter((pair) => pair.words.some((word) => words.has(word)))
    .map((pair) => ({ ...pair, diagnosis: null }));
}
/** Lexical phone comparison explains a possible contrast, not what was pronounced. */
export function compareSpeechSounds(
  transcript: string,
  target: string,
  language: "en" | "de",
) {
  return compareSpeechTarget(transcript, target).edits.flatMap((edit) => {
    if (edit.type !== "replace") return [];
    const pair = contrasts[language].find(
      (candidate) =>
        candidate.words.some((word) => word === edit.original) &&
        candidate.words.some((word) => word === edit.expected),
    );
    if (!pair) return [];
    return [
      {
        recognizedWord: edit.original,
        targetWord: edit.expected,
        recognizedPhonemes:
          pair.phonemes[
            pair.words.findIndex((word) => word === edit.original)
          ]!,
        targetPhonemes:
          pair.phonemes[
            pair.words.findIndex((word) => word === edit.expected)
          ]!,
        source: "transcript-only" as const,
        pronunciationScore: null,
      },
    ];
  });
}

export function compareSpeechTarget(transcript: string, target: string) {
  const words = (s: string) =>
    tokenizeText(s.slice(0, 10000))
      .filter((t) => t.kind === "word")
      .map((t) => t.normalized.toLocaleLowerCase())
      .join(" ");
  const actual = words(transcript),
    expected = words(target);
  const comparable =
    !!actual &&
    !!expected &&
    actual.split(" ").length <= 200 &&
    expected.split(" ").length <= 200 &&
    transcript.length <= 10000 &&
    target.length <= 10000;
  return {
    comparable,
    edits: comparable ? alignAnswers(actual, expected) : [],
    pronunciationScore: null,
  } as const;
}
export interface RecognitionAlternative {
  readonly transcript: string;
  readonly confidence?: number;
}
export interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length?: number;
  readonly [index: number]: RecognitionAlternative | undefined;
}
export interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<RecognitionResult>;
}
export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  start(): void;
  stop(): void;
}
export interface RecognitionEvidence {
  readonly finalText: string;
  readonly interimText: string;
  readonly alternatives: readonly (readonly RecognitionAlternative[])[];
  readonly reliable: boolean;
  readonly pronunciationScore: null;
}
/** Browser confidence describes recognition, never the quality of pronunciation. */
export class RecognitionCollector {
  constructor(private readonly initialText = "") {}
  update(event: RecognitionEvent): RecognitionEvidence {
    const final: string[] = [this.initialText],
      interim: string[] = [];
    const alternatives: RecognitionAlternative[][] = [];
    let reliable = true;
    for (let i = 0; i < Math.min(event.results.length, 500); i++) {
      const result = event.results[i];
      if (!result) continue;
      const choices: RecognitionAlternative[] = [];
      for (let j = 0; j < Math.min(result.length ?? 1, 3); j++) {
        const candidate = result[j];
        if (candidate && typeof candidate.transcript === "string")
          choices.push({
            transcript: candidate.transcript,
            ...(typeof candidate.confidence === "number"
              ? { confidence: candidate.confidence }
              : {}),
          });
      }
      const text = choices[0]?.transcript ?? "";
      (result.isFinal ? final : interim).push(text);
      if (result.isFinal) alternatives.push(choices);
      if (
        !result.isFinal ||
        !text.trim() ||
        !choices.length ||
        choices.some(
          (choice) =>
            !Number.isFinite(choice.confidence) ||
            (choice.confidence ?? 0) < 0.9 ||
            (choice.confidence ?? 0) > 1 ||
            normalizeText(choice.transcript).toLocaleLowerCase() !==
              normalizeText(text).toLocaleLowerCase(),
        )
      )
        reliable = false;
    }
    return {
      finalText: final.filter(Boolean).join(" ").trim(),
      interimText: interim.join(" ").trim(),
      alternatives,
      reliable: reliable && alternatives.length > 0,
      pronunciationScore: null,
    };
  }
}

// Share the offline validation and teacher forms with both browsers and the CLI.
export * from "./review-intake";
export { makeStandardReview } from "./standard-review";
export { reviewDates } from "./review-calendar";
