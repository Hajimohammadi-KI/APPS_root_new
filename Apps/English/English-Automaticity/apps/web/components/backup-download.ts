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
