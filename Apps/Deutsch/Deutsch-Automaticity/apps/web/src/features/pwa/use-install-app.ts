"use client";

import { useCallback, useMemo } from "react";

import { usePwa } from "@/features/pwa/pwa-provider";

export type InstallActionResult =
  "accepted" | "dismissed" | "guidance" | "installed";

export function useInstallApp() {
  const { platform, installed, canPrompt, promptInstall } = usePwa();

  const label = useMemo(() => {
    if (installed) {
      return "App ist installiert";
    }
    if (platform === "windows") {
      return "Windows-App installieren";
    }
    if (platform === "android") {
      return "Android-App installieren";
    }
    return "App installieren";
  }, [installed, platform]);

  const install = useCallback(async (): Promise<InstallActionResult> => {
    if (installed) {
      return "installed";
    }
    if (canPrompt) {
      const result = await promptInstall();
      if (result !== "unavailable") return result;
    }
    // On Home, open the existing device panel instead of leaving the lesson
    // path for Settings when the browser has no native installation offer.
    const guide =
      document.getElementById("installationsschritte") ??
      document.querySelector("details#install");
    if (guide instanceof HTMLDetailsElement) {
      guide.open = true;
      guide.scrollIntoView({ block: "start" });
      guide.querySelector("summary")?.focus({ preventScroll: true });
    } else {
      window.location.assign("/einstellungen#installationsschritte");
    }
    return "guidance";
  }, [canPrompt, installed, promptInstall]);

  return {
    install,
    installed,
    label,
    platform,
  } as const;
}
