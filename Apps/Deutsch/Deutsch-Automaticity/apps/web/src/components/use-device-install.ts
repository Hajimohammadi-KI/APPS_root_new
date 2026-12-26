"use client";

import { useSyncExternalStore } from "react";
import { launchedAsApp } from "./device-platform";
import {
  createInstallController,
  type InstallStatus,
} from "./install-controller";

// Subscribe once per browser page. Multiple mounted guides share a single
// prompt. On the server only an inert initial snapshot is ever read.
const controller = createInstallController();
let subscribers = 0;
let detach: (() => void) | undefined;

function subscribe(listener: () => void) {
  const remove = controller.subscribe(listener);
  if (++subscribers === 1) {
    const modes = ["standalone", "window-controls-overlay"].map((mode) =>
      window.matchMedia(`(display-mode: ${mode})`),
    );
    detach = controller.watch(window, launchedAsApp, modes);
  }
  return () => {
    remove();
    if (--subscribers === 0) {
      detach?.();
      detach = undefined;
    }
  };
}

// A manual guide works before hydration and remains available on iOS, iPadOS,
// and browsers that have declined to offer a native install button.
const serverStatus = (): InstallStatus => "manual";
export function useDeviceInstall() {
  const status = useSyncExternalStore(
    subscribe,
    controller.getSnapshot,
    serverStatus,
  );
  return {
    status,
    installed: status === "installed",
    canPrompt: status === "ready",
    promptInstall: controller.request,
  };
}
