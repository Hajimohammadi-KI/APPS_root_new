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
  const [updating, setUpdating] = React.useState(false);
  const updatingRef = React.useRef(false);

  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let active = true;
    const cleanups: (() => void)[] = [];

    void fetch("/release-manifest.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((value: unknown) => {
        if (active) setRelease(parseUpdateRelease(value));
      })
      .catch(() => undefined);

    const onControllerChange = () => {
      if (updatingRef.current) window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );

    void navigator.serviceWorker
      .register("/sw.js")
      .then((nextRegistration) => {
        if (!active || !nextRegistration) return;
        setRegistration(nextRegistration);
        if (nextRegistration.waiting && navigator.serviceWorker.controller)
          setReady(true);
        const onUpdateFound = () => {
          const worker = nextRegistration.installing;
          if (!worker) return;
          const onStateChange = () => {
            if (
              active &&
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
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
      })
      .catch(() => {
        // Browser policy or an offline first visit may prevent registration.
        // The learning app remains usable without an update notification.
        if (active) setReady(false);
      });

    return () => {
      active = false;
      for (const cleanup of cleanups) cleanup();
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
    };
  }, []);

  if (
    !ready ||
    !release ||
    !shouldOfferUpdate(
      release,
      !!navigator.serviceWorker.controller,
      !!registration?.waiting,
      updateSession,
    )
  )
    return null;

  function installUpdate() {
    const waitingWorker = registration?.waiting;
    if (!waitingWorker) return;
    updatingRef.current = true;
    setUpdating(true);
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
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
          <Button disabled={updating} onClick={installUpdate}>
            <ArrowUpCircle aria-hidden />
            {updating ? "Updating..." : "Update now"}
          </Button>
          <Button
            onClick={() => {
              updateSession.defer(release.webRelease);
              setReady(false);
            }}
            variant="outline"
          >
            <Clock3 aria-hidden /> Later
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
