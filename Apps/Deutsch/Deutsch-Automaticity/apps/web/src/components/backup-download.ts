/** A save prompt can outlive the click on Safari. Keep the URL valid while it opens. */
export function requestBackupDownload(contents: string, fileName: string) {
  const blob = new Blob([contents], { type: "application/json" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = fileName;
    link.hidden = true;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

// A successful restore reloads the app to hydrate every store. Keep only a
// one-use flag in this tab, never the file contents, filename, or sync code.
export function reloadAfterRestore() {
  try {
    sessionStorage.setItem("automaticity:backup-restored", "1");
  } catch {
    // The import succeeded even if session storage is disabled.
  }
  window.location.reload();
}

export function restoredInThisTab() {
  try {
    if (sessionStorage.getItem("automaticity:backup-restored") !== "1")
      return false;
    sessionStorage.removeItem("automaticity:backup-restored");
    return true;
  } catch {
    return false;
  }
}

/** The controls can mount after browser fragment navigation on first load. */
export function focusBackupAction() {
  let frame = 0;
  const reveal = () => {
    window.cancelAnimationFrame(frame);
    const target = window.location.hash;
    if (target !== "#backup" && target !== "#import-backup") return;
    const active = document.activeElement;
    frame = window.requestAnimationFrame(() => {
      const button = document.getElementById(target.slice(1));
      if (
        !button ||
        (document.activeElement !== active &&
          document.activeElement !== document.body &&
          document.activeElement !== button)
      )
        return;
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: "center" });
    });
  };
  reveal();
  window.addEventListener("hashchange", reveal);
  return () => {
    window.cancelAnimationFrame(frame);
    window.removeEventListener("hashchange", reveal);
  };
}

// JSON parsers can quote private file contents. Never render an exception from an import.
export function backupImportError(error: unknown, language: "en" | "de") {
  const de = language === "de";
  const reason = error instanceof Error ? error.message : "";
  if (error instanceof SyntaxError)
    return de
      ? "Die Datei ist kein gültiges JSON. Wähle die ursprüngliche Deutsch-Sicherung."
      : "This file is not valid JSON. Choose the original English backup.";
  if (reason === "This is not a compatible backup for this language.")
    return de
      ? "Diese Datei passt nicht zu DeutschFlow. Wähle eine Deutsch-Sicherung. Es wurde nichts geändert."
      : "Choose a compatible English backup. Nothing was changed.";
  if (reason.includes("checksum mismatch"))
    return de
      ? "Die Sicherung ist beschädigt oder verändert. Wähle die unveränderte Datei. Es wurde nichts geändert."
      : "This backup is damaged or has changed. Choose the original file. Nothing was changed.";
  if (reason.startsWith("Restore was interrupted."))
    return de
      ? "Die Wiederherstellung wurde unterbrochen. Öffne diese Seite erneut, um die gespeicherte Wiederherstellungskopie zu laden."
      : "Restore was interrupted. Reopen this page to load the saved recovery copy.";
  if (reason.startsWith("Placement history conflict"))
    return de
      ? "Die Einstufungen widersprechen sich. Es wurde nichts geändert. Bewahre beide Sicherungen auf."
      : "Placement histories conflict. Nothing was restored. Keep both backups.";
  if (error instanceof Error && error.name === "QuotaExceededError")
    return de
      ? "Es fehlt Speicherplatz. Behalte deine App-Daten, schaffe Platz auf dem Gerät und versuche es erneut."
      : "Storage is full. Keep your app data, free up space on the device and try again.";
  return de
    ? "Import fehlgeschlagen. Behalte die Sicherung und öffne die App erneut, um eine unterbrochene Wiederherstellung fortzusetzen."
    : "Import failed. Keep the backup and reopen the app to recover an interrupted restore.";
}
