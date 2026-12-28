export type InstallPlatform =
  "windows" | "mac" | "iphone" | "ipad" | "android" | "other";

/** iPadOS can request desktop pages with the same user agent as macOS. */
export function devicePlatform({
  userAgent,
  platform,
  maxTouchPoints,
  userAgentData,
}: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints"> & {
  readonly userAgentData?: { readonly platform?: string };
}): InstallPlatform {
  // Some retired mobile Windows browsers identify as Android and iPhone.
  // The current Windows instructions apply to desktop and tablet Edge only.
  if (/Windows Phone|Windows CE/i.test(userAgent)) return "other";
  if (/iPhone|iPod/i.test(userAgent)) return "iphone";
  if (
    /iPad/i.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  )
    return "ipad";
  // A tablet in desktop mode may send only the Linux UA. Read a low-entropy
  // platform hint when already available, without fingerprinting touch PCs.
  if (/Android/i.test(userAgent) || userAgentData?.platform === "Android")
    return "android";
  if (/Macintosh/i.test(userAgent) || platform === "MacIntel") return "mac";
  if (/Windows/i.test(userAgent)) return "windows";
  return "other";
}
// A chat web view often has no install menu. This hint only moves the public
// copy action earlier. Never block installation or infer a saved preference.
export function insideMessageBrowser(userAgent: string) {
  return /(?:;\s*wv\b|\b(?:FBAN|FBAV|Instagram|Telegram|Line|MicroMessenger|WhatsApp)\b)/i.test(
    userAgent,
  );
}

export function launchedAsApp() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    ("standalone" in navigator && navigator.standalone === true) ||
    /(?:DeutschFlow|EnglishGrammarAutomaticity)Desktop\//.test(
      navigator.userAgent,
    )
  );
}
