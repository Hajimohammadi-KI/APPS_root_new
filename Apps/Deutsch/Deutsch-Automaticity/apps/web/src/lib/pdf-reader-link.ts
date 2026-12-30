import {
  localApp,
  pdfReaderTarget,
  safeDriveId,
  safePdfSource,
  safePdfReturn,
} from "./pdf-reader-target";
import localMaterialManifest from "./local-material-manifest.json";

// Material links share the canonical PDF Studio with Notizbuch handoffs;
// the former Tracker proxy on 4312 is not the reader runtime.
const DEFAULT_LOCAL_MATERIAL_URL = "http://127.0.0.1:3199/api/materials";
const localMaterialIds = new Set(Object.keys(localMaterialManifest));

function isPdfUrl(value: string) {
  try {
    return /\.pdf$/i.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

export function pdfReaderHrefForMaterial({
  sourceUrl,
  name,
  focus,
  context,
  isPdf = false,
  materialId,
  appOrigin = typeof window === "undefined"
    ? undefined
    : window.location.origin,
}: {
  sourceUrl: string;
  name: string;
  focus: string;
  context: string;
  isPdf?: boolean;
  materialId?: string;
  appOrigin?: string;
}) {
  const url = pdfReaderTarget(appOrigin);
  url.search = "";
  url.hash = "";
  const localSourceUrl =
    localApp(appOrigin) &&
    localApp(url.origin) &&
    isPdf &&
    materialId &&
    localMaterialIds.has(materialId)
      ? safePdfSource(
          (process.env.NEXT_PUBLIC_LOCAL_MATERIAL_URL?.trim() ||
            DEFAULT_LOCAL_MATERIAL_URL) +
            "/" +
            encodeURIComponent(materialId) +
            ".pdf",
          appOrigin,
          url.origin,
        )
      : null;
  const driveId = safeDriveId(sourceUrl);
  const safeSource =
    isPdf || isPdfUrl(sourceUrl)
      ? safePdfSource(sourceUrl, appOrigin, url.origin)
      : null;
  if (!isPdf && !isPdfUrl(sourceUrl)) return null;
  if (localSourceUrl) {
    url.searchParams.set("sourceUrl", localSourceUrl);
    if (driveId || safeSource)
      url.searchParams.set("originalSourceUrl", sourceUrl);
  } else if (driveId) url.searchParams.set("driveId", driveId);
  else if (safeSource) url.searchParams.set("sourceUrl", safeSource);
  else return null;
  url.searchParams.set("name", name.trim().slice(0, 600));
  url.searchParams.set("focus", focus.trim().slice(0, 600));
  url.searchParams.set("context", context.trim().slice(0, 600));
  // Keep cross-app study flows reversible instead of trapping the learner in the PDF app.
  if (typeof window !== "undefined") {
    url.searchParams.set(
      "return",
      safePdfReturn(window.location.href, window.location.origin),
    );
    url.searchParams.set("returnLabel", "Zurück zu DeutschFlow");
  }
  return url.toString();
}
