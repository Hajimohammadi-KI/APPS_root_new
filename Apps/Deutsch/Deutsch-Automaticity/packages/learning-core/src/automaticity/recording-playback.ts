import type { SupportLanguage } from "./support-language";

// Use a fixed, anonymous name. Restored metadata must never choose a path,
// an executable extension or a label that includes a learner's response.
const audioFiles = new Map([
  ["audio/wav", "recording.wav"],
  ["audio/x-wav", "recording.wav"],
  ["audio/wave", "recording.wav"],
  ["audio/mp4", "recording.m4a"],
  ["audio/x-m4a", "recording.m4a"],
  ["audio/mpeg", "recording.mp3"],
  ["audio/aac", "recording.aac"],
  ["audio/webm", "recording.webm"],
  ["audio/ogg", "recording.ogg"],
]);

export function recordingFileName(mime: string): string | null {
  const type = mime.split(";", 1)[0]?.trim().toLowerCase();
  return type ? (audioFiles.get(type) ?? null) : null;
}

// Reuse the original object URL, never a remote URL or the player's failed
// replacement source. The user must choose to make a copy on this device.
export function recordingCopyLink(
  blob: Blob,
  url: string,
  language: SupportLanguage,
) {
  const filename = recordingFileName(blob.type);
  if (!filename || !blob.size || !url.startsWith("blob:")) return null;
  const link = document.createElement("a");
  link.dataset.localRecordingCopy = "";
  link.lang = language;
  link.dir = language === "fa" ? "rtl" : "ltr";
  link.download = filename;
  link.href = url;
  link.textContent = {
    fa: "ذخیرهٔ یک نسخه برای پخش روی دستگاه",
    en: "Save a copy to play on this device",
    de: "Kopie zum Abspielen auf diesem Gerät speichern",
  }[language];
  return link;
}

// A browser can store a recording but fail to play its local URL. Show
// recovery only for that recording, with no request to a server or microphone.
export function attachPracticeRecording(
  audio: HTMLAudioElement,
  blob: Blob,
  language: SupportLanguage,
) {
  const url = URL.createObjectURL(blob);
  const notice = document.createElement("div");
  notice.lang = language;
  notice.dir = language === "fa" ? "rtl" : "ltr";
  notice.setAttribute("role", "status");
  notice.dataset.recordingUnavailable = "";
  audio.onerror = () => {
    if (audio.getAttribute("src") !== url || notice.isConnected) return;
    notice.textContent = {
      fa: "مرورگر نتوانست این صدا را پخش کند. ضبط اصلی روی دستگاه محفوظ است.",
      en: "This browser cannot play the recording. The original is still on this device.",
      de: "Dieser Browser kann die Aufnahme nicht abspielen. Das Original bleibt auf diesem Gerät.",
    }[language];
    const copy = recordingCopyLink(blob, url, language);
    if (copy) notice.append(" ", copy);
    audio.after(notice);
  };
  audio.src = url;
  // Remove both the playback and download access on a new recording or task.
  return () => {
    if (audio.getAttribute("src") === url) {
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
    }
    notice.remove();
    URL.revokeObjectURL(url);
  };
}
