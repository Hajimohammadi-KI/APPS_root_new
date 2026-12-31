"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  preloadLearningPath,
  recoverBeforeMount,
  preserveLegacyStateDurable,
} from "@automaticity/learning-core/automaticity";
import { STORAGE_KEY } from "@/features/store/app-store";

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
        storage.getItem(STORAGE_KEY);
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
        void preloadLearningPath("en").catch(() => undefined);
      await recoverBeforeMount(persistence, "en");
      await preserveLegacyStateDurable(
        persistence,
        "en",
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
            reason instanceof Error ? reason.message : "Storage unavailable",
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
          This browser blocked access to saved progress
        </h1>
        <p>
          Allow site data for this app in your browser settings, then try again.
          Keep your existing site data so you can recover your progress.
        </p>
        <button
          type="button"
          className="min-h-11 rounded-lg border px-4 py-2"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
        {error.practiceAvailable && (
          <a className="py-2 text-center underline" href="/daily">
            Practice without saving
          </a>
        )}
      </main>
    );
  if (error)
    return (
      <main className="mx-auto max-w-xl p-8" role="alert">
        <h1>Learning data needs recovery</h1>
        <p>{error.message}</p>
        <p>
          Close other app tabs, then reload. Existing records have been kept.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Try recovery again
        </button>
      </main>
    );
  if (!ready)
    return (
      <p role="status" className="p-8">
        Checking saved learning data…
      </p>
    );
  return children;
}
