"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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

// Installation completes in the original browser tab. Read the actual
// window separately, including a Safari Home Screen launch or a restored tab.
function subscribeWindow(notify: () => void) {
  const modes = ["standalone", "window-controls-overlay"].map((mode) =>
    window.matchMedia(`(display-mode: ${mode})`),
  );
  for (const mode of modes) mode.addEventListener("change", notify);
  window.addEventListener("pageshow", notify);
  return () => {
    for (const mode of modes) mode.removeEventListener("change", notify);
    window.removeEventListener("pageshow", notify);
  };
}
export function useAppWindow() {
  return useSyncExternalStore(subscribeWindow, launchedAsApp, () => false);
}

// Inspect the cache only when requested. A worker from an older release may
// ignore the new question, so time out without guessing from online status.
type CacheState =
  "checking" | "ready" | "missing" | "unavailable" | "restoring" | "failed";
export function useLessonCache(open: boolean) {
  const [state, setState] = useState<CacheState>("checking");
  // A retry or restore belongs to one user gesture only. Reopening the
  // panel or changing workers must never replay a previous download.
  const request = useRef<((restore: boolean) => void) | null>(null);
  useEffect(() => {
    if (!open) return;
    let service: ServiceWorkerContainer;
    try {
      service = navigator.serviceWorker;
      if (!service || typeof MessageChannel === "undefined") {
        setState("unavailable");
        return;
      }
    } catch {
      // Private or sandboxed windows may deny even the API getter.
      setState("unavailable");
      return;
    }
    let cancel: (() => void) | undefined;
    function inspect(restore = false) {
      cancel?.();
      const worker = service.controller;
      setState(restore ? "restoring" : "checking");
      const channel = new MessageChannel();
      // Ignore late replies from a replaced service worker or a closed panel.
      // Downloading missing files on mobile can take longer than a local read.
      const timeout = window.setTimeout(
        () => finish(restore ? "failed" : "unavailable"),
        restore ? 45000 : 6000,
      );
      let active = true;
      function dispose() {
        active = false;
        window.clearTimeout(timeout);
        channel.port1.close();
        channel.port2.close();
      }
      cancel = dispose;
      function finish(result: CacheState) {
        if (!active) return;
        dispose();
        setState(result);
      }
      // A new installation may take longer. The controllerchange event
      // starts a fresh check as soon as the installed worker takes control.
      if (!worker) return;
      channel.port1.onmessage = ({ data }) => {
        const valid =
          service.controller === worker &&
          worker.state === "activated" &&
          (data === "ready" ||
            (restore ? data === "failed" : data === "missing"));
        finish(valid ? data : "unavailable");
      };
      try {
        // Never send a URL, identity, draft, or learner observation to the worker.
        worker.postMessage(
          { type: restore ? "RESTORE_LESSON_FILES" : "LESSON_CACHE_STATUS" },
          [channel.port2],
        );
      } catch {
        finish("unavailable");
      }
    }
    // Returning from the background can expose a newly evicted cache.
    function resume() {
      if (!document.hidden) inspect();
    }
    request.current = inspect;
    service.addEventListener("controllerchange", resume);
    document.addEventListener("visibilitychange", resume);
    inspect();
    return () => {
      cancel?.();
      request.current = null;
      service.removeEventListener("controllerchange", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [open]);
  return {
    state,
    retry: () => request.current?.(false),
    restore: () => request.current?.(true),
  };
}
