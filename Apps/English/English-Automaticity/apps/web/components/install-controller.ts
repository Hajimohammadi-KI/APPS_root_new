// A browser installation offer belongs to the page, not to an individual
// button. Keep it in memory only. Never persist an inferred install or refusal.
export type InstallStatus =
  | "manual"
  | "ready"
  | "waiting"
  | "dismissed"
  | "accepted"
  | "failed"
  | "installed";
export type PromptResult = "accepted" | "dismissed" | "unavailable";
interface BrowserOffer extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ readonly outcome: "accepted" | "dismissed" }>;
}

export function createInstallController() {
  let offer: BrowserOffer | undefined;
  let status: InstallStatus = "manual";
  const listeners = new Set<() => void>();

  // One snapshot feeds Home, Settings and the shell. Skip duplicate events so
  // a screen reader will not repeat an installation announcement.
  function setStatus(next: InstallStatus) {
    if (status === next) return;
    status = next;
    for (const listener of listeners) listener();
  }
  function installed() {
    offer = undefined;
    setStatus("installed");
  }

  // Safari and other browsers without a prompt keep their manual instructions.
  // Never suppress a browser's own UI unless we can actually use its event.
  function capture(event: Event) {
    const candidate = event as Partial<BrowserOffer>;
    if (
      status === "installed" ||
      status === "waiting" ||
      typeof candidate.prompt !== "function" ||
      !candidate.userChoice
    )
      return;
    event.preventDefault();
    offer = event as BrowserOffer;
    setStatus("ready");
  }

  // Consume the event synchronously inside a user gesture. A second tap or a
  // second control must not reuse it. Only appinstalled or app display mode
  // can confirm installation, including if that happens before userChoice.
  async function request(): Promise<PromptResult> {
    if (!offer || status !== "ready") return "unavailable";
    const current = offer;
    offer = undefined;
    setStatus("waiting");
    try {
      await current.prompt();
      const { outcome } = await current.userChoice;
      settle(outcome);
      return outcome;
    } catch {
      // Expired or revoked offers are normal. Let the student use the menu.
      settle("failed");
      return "unavailable";
    }
  }
  function settle(result: "accepted" | "dismissed" | "failed") {
    if (status === "waiting") setStatus(result);
  }

  // The host supplies the browser and display-mode signals so the lifecycle
  // is testable without a real OS install or a global window during SSR.
  function watch(
    // The parser's one-time handoff is optional on pages without a document head.
    target: EventTarget & {
      takeLanguageInstallEvent?: () => Event | undefined;
    },
    standalone: () => boolean,
    modes: readonly EventTarget[] = [],
  ) {
    const updateMode = () => {
      if (standalone()) installed();
      else if (status === "installed") setStatus("manual");
    };
    if (standalone()) installed();
    target.addEventListener("beforeinstallprompt", capture);
    target.addEventListener("appinstalled", installed);
    // Subscribe before draining so a cold page cannot lose the offer. An
    // already installed or standalone session always wins over a stale one.
    const early = target.takeLanguageInstallEvent?.();
    if (early?.type === "appinstalled") installed();
    else if (early?.type === "beforeinstallprompt") capture(early);
    for (const mode of modes) mode.addEventListener("change", updateMode);
    return () => {
      target.removeEventListener("beforeinstallprompt", capture);
      target.removeEventListener("appinstalled", installed);
      for (const mode of modes) mode.removeEventListener("change", updateMode);
    };
  }
  return {
    watch,
    request,
    getSnapshot: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
