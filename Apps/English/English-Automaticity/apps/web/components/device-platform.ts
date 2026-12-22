export type InstallPlatform =
  "windows" | "mac" | "iphone" | "ipad" | "android" | "other";

/** iPadOS can request desktop pages with the same user agent as macOS. */
export function devicePlatform({
  userAgent,
  platform,
  maxTouchPoints,
}: Pick<
  Navigator,
  "userAgent" | "platform" | "maxTouchPoints"
>): InstallPlatform {
  if (/iPhone|iPod/i.test(userAgent)) return "iphone";
  if (
    /iPad/i.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  )
    return "ipad";
  if (/Android/i.test(userAgent)) return "android";
  if (/Macintosh/i.test(userAgent) || platform === "MacIntel") return "mac";
  if (/Windows/i.test(userAgent)) return "windows";
  return "other";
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
