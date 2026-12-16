/** Signal screening, not a classifier of pronunciation, accent or fluency.
 * Frame thresholds are conservative engineering heuristics, not calibrated
 * learner cutoffs. The original waveform is never edited. */
export type RecordingIssue = "quiet" | "short" | "clipped" | "unclear";
interface RecordingQuality {
  issue: RecordingIssue | null;
  durationSeconds: number;
  activeSeconds: number;
  gapCount: number;
  gaps: { start: number; end: number }[];
  score: null;
}

// Look for short windows with recurring energy at speech-like periods.
// Limit the work for long clips. Neither pitch nor sex is inferred.
function recurring(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
  mean: number,
) {
  const stride = Math.max(1, Math.floor(rate / 4000));
  const max = Math.min(Math.floor((end - start) * 0.55), Math.floor(rate / 75));
  for (let lag = Math.ceil(rate / 450); lag <= max; lag += stride) {
    let aa = 0,
      bb = 0,
      ab = 0;
    for (let i = start + lag; i < end; i += stride) {
      const a = samples[i]! - mean,
        b = samples[i - lag]! - mean;
      aa += a * a;
      bb += b * b;
      ab += a * b;
    }
    if (ab > 0 && ab * ab > 0.52 ** 2 * aa * bb) return true;
  }
  return false;
}

export function recordingQuality(
  samples: Float32Array,
  rate: number,
): RecordingQuality | null {
  if (
    !Number.isInteger(rate) ||
    rate < 8000 ||
    rate > 192000 ||
    samples.length === 0 ||
    samples.length > 600 * rate
  )
    return null;
  const size = Math.round(rate * 0.02);
  let saturated = 0,
    run = 0;
  const frames: { start: number; end: number; rms: number; mean: number }[] =
    [];
  for (let start = 0; start < samples.length; start += size) {
    const end = Math.min(start + size, samples.length);
    let sum = 0,
      power = 0;
    for (let i = start; i < end; i++) {
      const sample = samples[i]!;
      if (!Number.isFinite(sample) || Math.abs(sample) > 1) return null;
      run = Math.abs(sample) >= 0.99 ? run + 1 : 0;
      if (run >= 3) saturated += run === 3 ? 3 : 1;
      sum += sample;
      power += sample * sample;
    }
    // Remove the DC component of each frame before looking for activity.
    const mean = sum / (end - start);
    frames.push({
      start,
      end,
      mean,
      rms: Math.sqrt(Math.max(0, power / (end - start) - mean * mean)),
    });
  }
  const sorted = frames.map((f) => f.rms).sort((a, b) => a - b);
  const loud =
    sorted[
      Math.max(
        0,
        sorted.length -
          Math.max(1, Math.min(6, Math.ceil(sorted.length * 0.05))),
      )
    ]!;
  const floor = sorted[Math.floor(sorted.length * 0.1)]!;
  const threshold = Math.max(
    0.00018,
    0.07 * loud,
    Math.min(floor * 2.5, loud * 0.25),
  );
  let active = 0,
    previousEnd = -1,
    gapCount = 0,
    periodic = 0,
    tries = 0;
  const gaps: RecordingQuality["gaps"] = [];
  const audible = frames.filter((f) => f.rms >= threshold);
  const step = Math.max(1, Math.floor(audible.length / 100));
  for (const [index, frame] of audible.entries()) {
    if (previousEnd >= 0 && frame.start - previousEnd >= rate * 0.3) {
      gapCount++;
      if (gaps.length < 12)
        gaps.push({ start: previousEnd / rate, end: frame.start / rate });
    }
    previousEnd = frame.end;
    active += frame.end - frame.start;
    if (
      index % step === 0 &&
      frame.end - frame.start === size &&
      periodic < 6
    ) {
      tries++;
      if (recurring(samples, rate, frame.start, frame.end, frame.mean))
        periodic++;
    }
  }
  const low = audible[Math.floor(audible.length / 2)]?.rms ?? 0;
  const uniform =
    audible.length > 0 &&
    audible.every((frame) => Math.abs(frame.rms - low) < loud * 0.09);
  const issue: RecordingIssue | null =
    loud < 0.00075 || !active
      ? "quiet"
      : active < rate * 0.16
        ? "short"
        : saturated > Math.max(0.008 * rate, active * 0.02)
          ? "clipped"
          : uniform ||
              periodic < Math.max(3, Math.min(6, Math.ceil(tries * 0.08)))
            ? "unclear"
            : null;
  return {
    issue,
    durationSeconds: samples.length / rate,
    activeSeconds: active / rate,
    gaps,
    gapCount,
    score: null,
  };
}

const guidance = {
  quiet: {
    fa: "صدای کافی نرسید. ورودی میکروفون را بررسی کن و نزدیک‌تر صحبت کن.",
    en: "Too little sound. Check the microphone input and move closer.",
    de: "Zu wenig Ton. Prüfe den Mikrofoneingang und sprich etwas näher am Mikrofon.",
  },
  short: {
    fa: "بخش شنیدنی خیلی کوتاه است. یک جملهٔ کوتاه را کامل ضبط کن.",
    en: "The audible part is too short. Record one complete short sentence.",
    de: "Der hörbare Teil ist zu kurz. Nimm einen ganzen kurzen Satz auf.",
  },
  clipped: {
    fa: "صدا ممکن است به‌خاطر بلندی زیاد خراب شده باشد. کمی دورتر از میکروفون دوباره بگو.",
    en: "The recording may be distorted. Try again a little farther from the microphone.",
    de: "Der Ton könnte übersteuert sein. Sprich mit etwas mehr Abstand erneut.",
  },
  unclear: {
    fa: "گفتار از صدای زمینه به‌خوبی قابل تشخیص نیست. در جای آرام‌تر دوباره ضبط کن.",
    en: "Speech is hard to distinguish from the background. Try recording in a quieter place.",
    de: "Sprache lässt sich schwer vom Hintergrund trennen. Nimm in einer ruhigeren Umgebung erneut auf.",
  },
};
export function recordingAdvice(
  issue: RecordingIssue,
  language: "fa" | "en" | "de",
) {
  return guidance[issue][language];
}
