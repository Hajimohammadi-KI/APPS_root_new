"use client";

import * as React from "react";
import { ArrowUpCircle, Clock3, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  createUpdateSession,
  parseUpdateRelease,
  shouldOfferUpdate,
  type UpdateRelease,
} from "./app-update-state";

// گرفتن storage تنبل است تا رندر سرور به window وابسته نشود.
const updateSession = createUpdateSession(() => window.sessionStorage);

export function UpdateNotes({
  changes,
}: Readonly<{ changes: readonly string[] }>) {
  return (
    <details className="mt-2 text-sm text-slate-700">
      <summary>What’s new</summary>
      <ul className="mt-2 space-y-1 pl-5">
        {changes.map((change) => (
          <li className="list-disc" key={change}>
            {change}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function AppUpdateNotice() {
  const [registration, setRegistration] =
    React.useState<ServiceWorkerRegistration | null>(null);
  const [release, setRelease] = React.useState<UpdateRelease | null>(null);
  const [ready, setReady] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "updating" | "failed">(
    "idle",
  );
  const updateTimer = React.useRef<number | null>(null);
  const stopWaiting = React.useCallback(() => {
    if (updateTimer.current !== null) window.clearTimeout(updateTimer.current);
    updateTimer.current = null;
  }, []);

  React.useEffect(() => {
    let service: ServiceWorkerContainer;
    try {
      service = navigator.serviceWorker;
      if (!service) return;
    } catch {
      // Storage policy can deny the getter even when the API is present.
      return;
    }
    let active = true;
    const cleanups: (() => void)[] = [];

    void fetch("/release-manifest.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((value: unknown) => {
        if (active) setRelease(parseUpdateRelease(value));
      })
      .catch(() => undefined);

    const onControllerChange = () => {
      if (updateTimer.current !== null) {
        stopWaiting();
        window.location.reload();
      } else {
        // A different tab activated the worker, or this update was deferred.
        // Never reload an editing screen after the user has resumed work.
        setReady(false);
        setStatus("idle");
      }
    };
    service.addEventListener("controllerchange", onControllerChange);

    void Promise.resolve()
      .then(() => service.register("/sw.js"))
      .then((nextRegistration) => {
        if (!active || !nextRegistration) return;
        setRegistration(nextRegistration);
        if (nextRegistration.waiting && service.controller) setReady(true);
        const watched = new WeakSet<ServiceWorker>();
        const onUpdateFound = () => {
          const worker = nextRegistration.installing;
          if (!worker || watched.has(worker)) return;
          watched.add(worker);
          const onStateChange = () => {
            if (active && worker.state === "installed" && service.controller) {
              setReady(true);
            }
          };
          worker.addEventListener("statechange", onStateChange);
          cleanups.push(() =>
            worker.removeEventListener("statechange", onStateChange),
          );
        };
        nextRegistration.addEventListener("updatefound", onUpdateFound);
        cleanups.push(() =>
          nextRegistration.removeEventListener("updatefound", onUpdateFound),
        );
        // The update may have started before register() resolved.
        onUpdateFound();
      })
      .catch(() => {
        // Browser policy or an offline first visit may prevent registration.
        // The learning app remains usable without an update notification.
        if (active) setReady(false);
      });

    return () => {
      active = false;
      stopWaiting();
      for (const cleanup of cleanups) cleanup();
      service.removeEventListener("controllerchange", onControllerChange);
    };
  }, [stopWaiting]);

  if (
    !ready ||
    !release ||
    !shouldOfferUpdate(
      release,
      ready,
      !!registration?.waiting || status === "failed",
      updateSession,
    )
  )
    return null;

  function installUpdate() {
    if (updateTimer.current !== null) return;
    const waitingWorker = registration?.waiting;
    const fail = () => {
      stopWaiting();
      setStatus("failed");
    };
    if (!waitingWorker) return fail();
    setStatus("updating");
    updateTimer.current = window.setTimeout(fail, 10000);
    try {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    } catch {
      fail();
    }
  }

  return (
    <Card
      aria-labelledby="app-update-title"
      aria-live="polite"
      className="app-update-notice"
      role="dialog"
    >
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-worksheet-cyan! text-worksheet-teal">
            <Sparkles aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-worksheet-teal!">
              Version {release.webRelease} is ready
            </p>
            <CardTitle className="mt-1 text-xl" id="app-update-title">
              Update English Automaticity?
            </CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-slate-700">
          Your saved learning data will stay on this device. Nothing changes
          until you choose Update now.
        </p>
        <UpdateNotes changes={release.changes} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={status === "updating"} onClick={installUpdate}>
            <ArrowUpCircle aria-hidden />
            {status === "updating" ? "Updating..." : "Update now"}
          </Button>
          <Button
            onClick={() => {
              stopWaiting();
              setStatus("idle");
              updateSession.defer(release.webRelease);
              setReady(false);
            }}
            variant="outline"
          >
            <Clock3 aria-hidden /> Later
          </Button>
        </div>
        {status === "failed" && (
          <p role="alert" className="mt-2 text-sm">
            The update didn’t finish. Keep this page open until you’ve saved
            your work, then try again.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
