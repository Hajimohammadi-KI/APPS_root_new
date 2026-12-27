import { recordingQuality, recordingAdvice } from "../recording-quality";
import { decodeRecordingSignal } from "../speech";
import { pronunciationPracticePlan } from "../pronunciation-coach";
import {
  localSoundPreview,
  parseLocalPronunciationObservation,
  type LocalPronunciationObservation,
} from "../pronunciation-assessment";

type Language = "de" | "en";
type Options = {
  blob: Blob;
  audio: HTMLAudioElement;
  language: Language;
  support: Language | "fa";
  level: string;
};

/** Local playback and optional waveform-only observations. No target, transcript,
 * progress, grading or storage interface is available to this panel. */
export function mountRecordingReview(
  host: HTMLElement,
  { blob, audio, language, support, level }: Options,
) {
  const tr = (fa: string, en: string, de: string) =>
    support === "fa" ? fa : support === "en" ? en : de;
  const label = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "") => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const action = (text: string, callback: () => void) => {
    const node = label("button", text);
    node.type = "button";
    node.onclick = callback;
    return node;
  };
  const panel = label("details");
  panel.className = "recording-review";
  panel.lang = support;
  panel.dir = support === "fa" ? "rtl" : "ltr";
  const summary = label(
    "summary",
    tr("بررسی صدای من", "Review my pronunciation", "Meine Aussprache prüfen"),
  );
  const status = label("p");
  status.setAttribute("role", "status");
  const details = label("div");
  const observation = label("div");
  const note = label(
    "p",
    tr(
      "صدا روی دستگاه می‌ماند. این بررسی نمرهٔ تلفظ یا روانی نمی‌دهد.",
      "Your audio stays on this device. No pronunciation or fluency grade.",
      "Die Aufnahme bleibt auf diesem Gerät. Keine Bewertung von Aussprache oder Sprechfluss.",
    ),
  );
  panel.append(summary, note, status, details, observation);
  host.append(panel);
  let disposed = false,
    initialized = false,
    run = 0;
  let worker: Worker | null = null,
    deadline: number | undefined;
  let replayEnd: number | null = null;
  const stopWorker = () => {
    run++;
    worker?.terminate();
    worker = null;
    window.clearTimeout(deadline);
  };
  const clearReplay = () => {
    replayEnd = null;
  };
  const endReplay = () => {
    if (replayEnd !== null && audio.currentTime >= replayEnd) {
      audio.pause();
      clearReplay();
    }
  };
  audio.addEventListener("timeupdate", endReplay);
  const clearIfPaused = () => {
    if (audio.paused) clearReplay();
  };
  audio.addEventListener("pause", clearIfPaused);
  const unavailable = tr(
    "تحلیل قابل اتکا در دسترس نیست. ضبط اصلی را گوش کن یا برای بازبینی نگه دار.",
    "No reliable analysis is available. Replay the original or keep it for review.",
    "Keine verlässliche Analyse verfügbar. Höre das Original an oder bewahre es zur Prüfung auf.",
  );
  const replay = (start: number, end: number) => {
    if (disposed) return;
    audio.pause();
    try {
      audio.currentTime = Math.max(0, start);
      replayEnd = end;
      void audio.play().catch((error: unknown) => {
        if (
          !disposed &&
          !(error instanceof DOMException && error.name === "AbortError")
        )
          status.textContent = unavailable;
      });
    } catch {
      clearReplay();
      status.textContent = unavailable;
    }
  };
  const renderPhones = (result: LocalPronunciationObservation) => {
    const heading = label(
      "p",
      tr(
        "این صداها و زمان‌ها تخمینی‌اند. برای مقایسه، بخشی از ضبط خودت را بشنو. از این فهرست نمی‌شود خطای یک واژه را قطعی دانست.",
        "Estimated sounds and approximate timing. Replay part of the recording to compare. This cannot identify word errors reliably.",
        "Geschätzte Laute mit ungefährem Zeitpunkt. Höre den Ausschnitt zum Vergleich an. Wortfehler lassen sich so nicht sicher erkennen.",
      ),
    );
    const list = label("div");
    list.dir = "ltr";
    list.lang = language;
    list.className = "review-sounds";
    let i = 0;
    const more = action(tr("بخش بعدی", "More sounds", "Weitere Laute"), () =>
      draw(),
    );
    const draw = () => {
      // Neighbouring emissions share a replay window. Never label CTC boundaries as exact word boundaries.
      for (let count = 0; count < 6 && i < result.spans.length; count++) {
        const start = result.spans[i]!.startMs;
        const group = [];
        while (
          i < result.spans.length &&
          result.spans[i]!.startMs - start < 750 &&
          group.length < 7
        )
          group.push(result.spans[i++]!);
        const end = group[group.length - 1]!.endMs;
        const replayLabel =
          "▶ " +
          (start / 1000).toFixed(1) +
          " s · /" +
          group.map((s) => s.phoneme).join(" ") +
          "/";
        const button = action(replayLabel, () =>
          replay(start / 1000 - 0.25, end / 1000 + 0.3),
        );
        button.dir = "ltr";
        list.append(button);
      }
      more.hidden = i >= result.spans.length;
    };
    draw();
    observation.replaceChildren(heading, list, more);
  };
  const inspect = async () => {
    initialized = true;
    status.textContent = tr(
      "در حال بررسی ضبط…",
      "Checking the recording…",
      "Aufnahme wird geprüft…",
    );
    const signal = await decodeRecordingSignal(blob, true);
    if (disposed) return;
    const quality =
      signal?.rate === 16000
        ? recordingQuality(signal.samples, signal.rate)
        : null;
    if (!quality || !signal) {
      status.textContent = unavailable;
      panel.dataset.signal = "unavailable";
      return;
    }
    panel.dataset.signal = quality.issue ?? "review";
    if (quality.issue) {
      status.textContent = recordingAdvice(quality.issue, support);
      return;
    }
    const seconds = quality.activeSeconds.toFixed(1),
      total = quality.durationSeconds.toFixed(1);
    status.textContent = tr(
      "حدود " +
        seconds +
        " ثانیه از " +
        total +
        " ثانیه صدا شنیده می‌شود. مکث می‌تواند طبیعی باشد.",
      seconds +
        " of " +
        total +
        " s have audible sound. Pauses can be natural.",
      seconds +
        " von " +
        total +
        " s mit hörbarem Ton. Pausen können natürlich sein.",
    );
    const plan = pronunciationPracticePlan(language, level, "", support);
    details.append(label("p", plan.selfCheck));
    for (const gap of quality.gaps.slice(0, 3)) {
      const time = gap.start.toFixed(1);
      details.append(
        action(
          tr(
            "بازشنوی نزدیک ثانیهٔ " + time,
            "Replay around " + time + " s",
            "Um " + time + " s anhören",
          ),
          () => replay(gap.start - 0.65, gap.end + 0.65),
        ),
      );
    }
    // Keep self-listening, signal quality and pause replay on every origin.
    // Only the local workstation offers the optional model below.
    if (!localSoundPreview(window.location.hostname)) return;
    if (quality.durationSeconds > 30) {
      details.append(
        label(
          "p",
          tr(
            "برای بررسی آواها، یک ضبط جداگانه تا ۳۰ ثانیه بساز. صدای اصلی کوتاه نشده است.",
            "For sound estimates, make a separate recording of up to 30 seconds. Your original is intact.",
            "Nimm für Lautschätzungen separat bis zu 30 Sekunden auf. Das Original bleibt vollständig.",
          ),
        ),
      );
      return;
    }
    const startLabel = tr(
      "بررسی آواها روی دستگاه",
      "Estimate sounds on device",
      "Laute auf dem Gerät schätzen",
    );
    const cancelLabel = tr("لغو بررسی", "Cancel analysis", "Analyse abbrechen");
    const infer = action(startLabel, () => {
      if (worker) {
        stopWorker();
        infer.textContent = startLabel;
        observation.replaceChildren();
        return;
      }
      const id = String(++run);
      const failed = () => {
        if (disposed || String(run) !== id) return;
        stopWorker();
        infer.textContent = startLabel;
        observation.replaceChildren(label("p", unavailable));
      };
      try {
        const active = new Worker(
          "/learning-core/local-pronunciation-worker.js",
          { type: "module" },
        );
        worker = active;
        infer.textContent = cancelLabel;
        observation.replaceChildren(
          label(
            "p",
            tr(
              "در حال تخمین آواها…",
              "Estimating sounds…",
              "Laute werden geschätzt…",
            ),
          ),
        );
        deadline = window.setTimeout(failed, 60000);
        active.onerror = failed;
        active.onmessageerror = failed;
        active.onmessage = (event: MessageEvent<unknown>) => {
          if (
            disposed ||
            worker !== active ||
            !event.data ||
            typeof event.data !== "object"
          )
            return;
          const data = event.data as Record<string, unknown>;
          if (data.requestId !== id || data.type === "progress") return;
          if (data.type !== "result") {
            failed();
            return;
          }
          try {
            const result = parseLocalPronunciationObservation(data.result);
            if (Math.abs(result.durationMs - signal.samples.length / 16) > 1) {
              failed();
              return;
            }
            renderPhones(result);
            stopWorker();
            infer.hidden = true;
          } catch {
            failed();
          }
        };
        active.postMessage({
          type: "analyse",
          requestId: id,
          samples: signal.samples,
          sampleRate: 16000,
        });
      } catch {
        failed();
      }
    });
    infer.dataset.localSounds = "";
    details.append(
      label(
        "p",
        tr(
          "اختیاری است. بار اول حدود ۵ مگابایت برای مدل آزمایشی دریافت می‌شود.",
          "Optional experimental model. About 5 MB on first use.",
          "Optionales experimentelles Modell. Beim ersten Mal etwa 5 MB.",
        ),
      ),
      infer,
    );
  };
  panel.ontoggle = () => {
    if (panel.open && !initialized)
      void inspect().catch(() => {
        if (!disposed) status.textContent = unavailable;
      });
    if (!panel.open && worker) {
      stopWorker();
      details.replaceChildren();
      observation.replaceChildren();
      initialized = false;
    }
  };
  return () => {
    disposed = true;
    stopWorker();
    audio.removeEventListener("timeupdate", endReplay);
    audio.removeEventListener("pause", clearIfPaused);
    panel.remove();
  };
}
