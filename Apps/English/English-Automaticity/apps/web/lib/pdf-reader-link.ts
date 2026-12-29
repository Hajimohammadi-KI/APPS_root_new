import { pdfReaderTarget, safeDriveId, safePdfSource, safePdfReturn } from "./pdf-reader-target";

// Resource cards must use the same live PDF Studio as Notebook handoffs;
// the retired Tracker proxy on 4312 can leave learners on an unavailable page.

function isPdfUrl(value: string) {
  try {
    return /\.pdf$/i.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

export function pdfReaderHrefForResource({
  sourceUrl,
  name,
  focus,
  context,
  appOrigin = typeof window === "undefined" ? undefined : window.location.origin,
}: {
  sourceUrl: string;
  name: string;
  focus: string;
  context: string;
  appOrigin?: string;
}) {
  const url = pdfReaderTarget(appOrigin);
  url.search = "";
  url.hash = "";
  const driveId = safeDriveId(sourceUrl);
  const safeSource = isPdfUrl(sourceUrl) ? safePdfSource(sourceUrl, appOrigin, url.origin) : null;
  if (!driveId && !safeSource) return null;
  if (driveId) url.searchParams.set("driveId", driveId);
  else if (safeSource) url.searchParams.set("sourceUrl", safeSource);
  url.searchParams.set("name", name.trim().slice(0, 600));
  url.searchParams.set("focus", focus.trim().slice(0, 600));
  url.searchParams.set("context", context.trim().slice(0, 600));
  // Keep cross-app study flows reversible instead of trapping the learner in the PDF app.
  if (typeof window !== "undefined") {
    url.searchParams.set("return", safePdfReturn(window.location.href, window.location.origin));
    url.searchParams.set("returnLabel", "Back to English Automaticity");
  }
  return url.toString();
}
