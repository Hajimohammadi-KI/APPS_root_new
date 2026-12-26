"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  devicePlatform,
  type InstallPlatform,
} from "@/components/device-platform";
export type { InstallPlatform } from "@/components/device-platform";

// The guide and all German buttons use the same one-shot browser event.
import { useDeviceInstall } from "@/components/use-device-install";
import type { PromptResult } from "@/components/install-controller";
export type InstallPromptResult = PromptResult;

interface PwaContextValue {
  readonly platform: InstallPlatform;
  readonly installed: boolean;
  readonly canPrompt: boolean;
  readonly serviceWorkerReady: boolean;
  promptInstall(): Promise<InstallPromptResult>;
}

const PwaContext = createContext<PwaContextValue | undefined>(undefined);

export function PwaProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [platform, setPlatform] = useState<InstallPlatform>("other");
  // Track actual installation independently of service-worker readiness.
  const { installed, canPrompt, promptInstall } = useDeviceInstall();
  const [serviceWorkerReady, setServiceWorkerReady] = useState(false);

  useEffect(() => {
    // Defer reading device hints until after server hydration.
    const initialStateTimer = window.setTimeout(() => {
      setPlatform(devicePlatform(navigator));
    }, 0);
    return () => window.clearTimeout(initialStateTimer);
  }, []);

  useEffect(() => {
    if (
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    let cancelled = false;

    async function registerWorker() {
      try {
        // Only the activating worker retires its own older caches. A page load
        // must not delete the active worker's offline resources.
        await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        await navigator.serviceWorker.ready;
        if (!cancelled) {
          setServiceWorkerReady(true);
        }
      } catch {
        if (!cancelled) {
          setServiceWorkerReady(false);
        }
      }
    }

    void registerWorker();
    return () => {
      cancelled = true;
    };
  }, []);

  // Forward a stable request function. Never retain a consumed event here.
  const value = useMemo<PwaContextValue>(
    () => ({
      platform,
      installed,
      canPrompt,
      serviceWorkerReady,
      promptInstall,
    }),
    [canPrompt, installed, platform, promptInstall, serviceWorkerReady],
  );

  return <PwaContext value={value}>{children}</PwaContext>;
}

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa must be used inside PwaProvider.");
  }
  return context;
}
