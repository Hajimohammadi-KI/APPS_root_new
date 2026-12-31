"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  preloadLearningPath,
  recoverBeforeMount,
  preserveLegacyStateDurable,
} from "@automaticity/learning-core/automaticity";
import { LEGACY_STORAGE_KEY } from "@grammar/domain";

type RecoveryError =
  | { kind: "blocked"; practiceAvailable: boolean }
  | { kind: "recovery"; message: string };

export function LearningRecoveryBoundary({
  children,
}: {
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false),
    [error, setError] = useState<RecoveryError | null>(null);
  useEffect(() => {
    let active = true;
    void (async () => {
      // Check reads even when migration has already saved a snapshot.
      // No store should hydrate defaults over inaccessible progress.
      let storage: Storage | undefined;
      let factory: IDBFactory;
      try {
        storage = window.localStorage;
        storage.getItem(LEGACY_STORAGE_KEY);
        factory = window.indexedDB;
        if (!factory?.open) {
          if (active) setError({ kind: "blocked", practiceAvailable: false });
          return;
        }
      } catch {
        // Only offer the standalone practice page when the entire storage
        // object is inaccessible. Partial failures may leave writes enabled.
        if (active) setError({ kind: "blocked", practiceAvailable: !storage });
        return;
      }
      const persistence = { storage, indexedDB: factory };
      // Fetch both public files while recovery runs. Progress is read later.
      if (
        window.location.pathname === "/" &&
        !window.languageHomeStartup?.pending
      )
        void preloadLearningPath("de").catch(() => undefined);
      await recoverBeforeMount(persistence, "de");
      await preserveLegacyStateDurable(
        persistence,
        "de",
        new Date().toISOString(),
      );
      // Recovery can finish after the browser has already started leaving.
      // Let the next page open without mounting new background requests.
      while (active && window.languageHomeStartup?.pending)
        await window.languageHomeStartup.pending;
      if (active) setReady(true);
    })().catch((reason: unknown) => {
      if (!active) return;
      if (reason instanceof DOMException && reason.name === "SecurityError") {
        setError({ kind: "blocked", practiceAvailable: false });
      } else {
        setError({
          kind: "recovery",
          message:
            reason instanceof Error
              ? reason.message
              : "Speicher nicht verfügbar",
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (ready || error) window.languageHomeStartup?.finish();
  }, [ready, error]);
  if (error?.kind === "blocked")
    return (
      <main className="mx-auto grid max-w-xl gap-4 p-6" role="alert">
        <h1 className="text-xl font-bold">
          Der Browser blockiert den Zugriff auf deinen Lernstand
        </h1>
        <p>
          Erlaube Websitedaten für diese App in deinen Browsereinstellungen und
          versuche es erneut. Behalte die vorhandenen Websitedaten, damit dein
          Lernstand erhalten bleibt.
        </p>
        <button
          type="button"
          className="min-h-11 rounded-lg border px-4 py-2"
          onClick={() => window.location.reload()}
        >
          Erneut versuchen
        </button>
        {error.practiceAvailable && (
          <a className="py-2 text-center underline" href="/heute">
            Ohne Speichern üben
          </a>
        )}
      </main>
    );
  if (error)
    return (
      <main className="mx-auto max-w-xl p-8" role="alert">
        <h1>Lerndaten müssen wiederhergestellt werden</h1>
        <p>{error.message}</p>
        <p>
          Schließe andere App-Tabs und lade diese Seite neu. Vorhandene Daten
          wurden beibehalten.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Wiederherstellung erneut versuchen
        </button>
      </main>
    );
  if (!ready)
    return (
      <p role="status" className="p-8">
        Gespeicherte Lerndaten werden geprüft…
      </p>
    );
  return children;
}
