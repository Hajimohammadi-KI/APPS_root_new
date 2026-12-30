"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cloud, ChevronDown } from "lucide-react";
import {
  progressSync,
  type SyncState,
} from "@automaticity/learning-core/progress-sync";
import "./progress-sync.css";

const copy = {
  en: {
    title: "Sync across devices",
    status: {
      off: "Off",
      busy: "Syncing…",
      // Reloading after an interrupted upload must not imply a successful sync.
      queued: "Saved here · waiting to sync",
      ready: "Connected",
      offline: "Offline · saved on this device",
      pending: "Changes waiting",
      conflict: "Choose which changes to keep",
      invalid: "Check the code",
      missing: "Sync copy not found",
      error: "Sync unavailable · try again",
      limit: "Progress exceeds the sync limit",
      unsupported: "Sync unavailable in this browser",
    },
    privacy:
      "When you connect, the app automatically syncs progress and written drafts. It encrypts them on your device before storing them on a private server. Sync excludes recordings and API keys.",
    source: "1 · Device with your progress",
    setup: "Start once here. When connected, choose Show my code.",
    other: "2 · Other device",
    enter:
      "Use a code created on this site for this language. For an older code, open the recovery guide above.",
    verify: "3 · Check both devices",
    verifyNote:
      "Wait for Connected and check the last sync time on both devices before resuming.",
    guide:
      "On another device, enter your code in this same app. Start sync only once per language.",
    wrongAction:
      "Use Connect with code or clear the field to start a separate copy.",
    backup: "Download a backup",
    backupNote: "A private file for restoring saved progress.",
    report: "Device test report",
    reportNote:
      "Only the checks you choose. This file cannot restore progress.",
    secret:
      "Keep a private copy. Anyone with the code can read, change or delete your synced progress.",
    create: "Start sync on this device",
    join: "Connect with code",
    input: "Code from your other device",
    invalid: "Enter all 32 characters of the code for this language.",
    missing:
      "Check the language and code. The online copy may have been deleted.",
    reveal: "Show my code",
    code: "Private sync code",
    hide: "Hide my code",
    copy: "Copy code",
    copied: "Code copied. Keep it private.",
    manual: "Select the code and copy it manually.",
    now: "Sync now",
    last: "Last sync",
    resume: "Continue practice",
    pending:
      "Another device has changes. Finish or save your work before loading them.",
    apply: "Load changes",
    conflict:
      "Compare the differences before choosing. Both versions will be saved privately on this device.",
    preview: "Compare changes",
    here: "This device",
    there: "Online",
    absent: "Missing",
    kinds: {
      coach: "Daily coach",
      draft: "Written draft",
      setting: "Learning level",
      practice: "Practice",
    },
    recovery: "Download both versions",
    archive:
      "The downloaded JSON contains private text. Keep it safe. Disconnecting or deleting the online copy removes this device’s recovery history.",
    interrupted:
      "Setup has not been confirmed. Select Sync now to retry with the same code.",
    restart: "Start a new copy with a new code",
    local: "Keep this device’s changes",
    remote: "Use synced changes",
    unlink: "Disconnect this device",
    unlinkNote:
      "Disconnecting keeps your local progress. Save the code first if you want to reconnect.",
    erase: "Delete online copy",
    confirm: {
      unlink:
        "Disconnect and remove local recovery history? Save the code and download any recovery copies before disconnecting.",
      local:
        "Replace the conflicting online changes with this device’s version?",
      remote:
        "Replace the conflicting changes on this device with the online version?",
      erase:
        "Permanently delete the synced copy for this language? The code will stop working on all devices. Local progress stays on each device.",
    },
    cancel: "Cancel",
    yes: "Confirm",
  },
  de: {
    title: "Geräte synchronisieren",
    status: {
      off: "Aus",
      busy: "Abgleich läuft…",
      queued: "Lokal gespeichert · Abgleich ausstehend",
      ready: "Verbunden",
      offline: "Offline · lokal gespeichert",
      pending: "Änderungen verfügbar",
      conflict: "Version auswählen",
      invalid: "Code prüfen",
      missing: "Online-Kopie fehlt",
      error: "Abgleich fehlgeschlagen · erneut versuchen",
      limit: "Datenmenge zu groß für den Abgleich",
      unsupported: "In diesem Browser nicht verfügbar",
    },
    privacy:
      "Nach dem Verbinden gleicht die App Fortschritt und Textentwürfe automatisch ab. Sie verschlüsselt die Daten auf deinem Gerät und speichert sie auf einem privaten Server. Aufnahmen und API-Schlüssel sind vom Abgleich ausgenommen.",
    source: "1 · Gerät mit Lernstand",
    setup:
      "Nur einmal hier starten. Nach dem Verbinden auf „Meinen Code anzeigen“ tippen.",
    other: "2 · Weiteres Gerät",
    enter:
      "Hier gilt ein Code von dieser Seite für diese Sprache. Für einen älteren Code nutze die Anleitung oben.",
    verify: "3 · Beide Geräte prüfen",
    verifyNote:
      "Vor dem Weiterüben auf beiden Geräten auf „Verbunden“ warten und den letzten Abgleich prüfen.",
    guide:
      "Gib den Code auf dem anderen Gerät in derselben App ein. Starte den Abgleich nur einmal je Sprache.",
    wrongAction:
      "Wähle „Mit Code verbinden“ oder leere das Feld, um eine getrennte Kopie zu starten.",
    backup: "Sicherung herunterladen",
    backupNote: "Private Datei zum Wiederherstellen des Lernstands.",
    report: "Gerätetest",
    reportNote:
      "Nur deine Beobachtungen. Damit lässt sich kein Lernstand wiederherstellen.",
    secret:
      "Bewahre den Code sicher auf. Wer ihn kennt, kann deinen synchronisierten Fortschritt lesen, ändern oder löschen.",
    create: "Abgleich hier starten",
    join: "Mit Code verbinden",
    input: "Code vom anderen Gerät",
    invalid: "Gib alle 32 Zeichen des Codes für diese Sprache ein.",
    missing:
      "Prüfe Sprache und Code. Die Online-Kopie wurde möglicherweise gelöscht.",
    reveal: "Meinen Code anzeigen",
    code: "Privater Verbindungscode",
    hide: "Code ausblenden",
    copy: "Code kopieren",
    copied: "Code kopiert. Halte ihn geheim.",
    manual: "Markiere den Code und kopiere ihn selbst.",
    now: "Jetzt abgleichen",
    last: "Letzter Abgleich",
    resume: "Weiterüben",
    pending:
      "Auf einem anderen Gerät gibt es Änderungen. Schließe deine Aufgabe ab oder speichere sie, bevor du die Änderungen lädst.",
    apply: "Änderungen laden",
    conflict:
      "Vergleiche die Änderungen vor der Auswahl. Beide Versionen werden auf diesem Gerät gesichert.",
    preview: "Änderungen vergleichen",
    here: "Dieses Gerät",
    there: "Online",
    absent: "Fehlt",
    kinds: {
      coach: "Tagescoach",
      draft: "Textentwurf",
      setting: "Sprachniveau",
      practice: "Übung",
    },
    recovery: "Beide Versionen herunterladen",
    archive:
      "Die JSON-Datei enthält private Texte. Bewahre sie sicher auf. Beim Trennen oder Löschen der Online-Kopie werden die lokalen Sicherungen auf diesem Gerät entfernt.",
    interrupted:
      "Die Einrichtung ist noch nicht bestätigt. Starte den Abgleich erneut mit demselben Code.",
    restart: "Neue Kopie mit neuem Code anlegen",
    local: "Diese Version behalten",
    remote: "Online-Version verwenden",
    unlink: "Dieses Gerät trennen",
    unlinkNote:
      "Dein Fortschritt bleibt beim Trennen lokal erhalten. Bewahre den Code auf, um dich später erneut zu verbinden.",
    erase: "Online-Kopie löschen",
    confirm: {
      unlink:
        "Gerät trennen und lokale Sicherungen entfernen? Sichere den Code und lade vorhandene Sicherungen vorher herunter.",
      local:
        "Die abweichenden Online-Daten durch die Version dieses Geräts ersetzen?",
      remote:
        "Die abweichenden Daten dieses Geräts durch die Online-Version ersetzen?",
      erase:
        "Die Online-Kopie für diese Sprache endgültig löschen? Der Code wird auf allen Geräten ungültig. Der lokale Fortschritt bleibt erhalten.",
    },
    cancel: "Abbrechen",
    yes: "Bestätigen",
  },
};

type Language = keyof typeof copy;
const previousSite = {
  en: "https://english-grammar-automaticity-pwa.vercel.app",
  de: "https://deutschflow-grammar.vercel.app",
};

const recovery = {
  en: {
    title: "Recover progress from the previous website",
    connect: "Open the previous English app",
    find: "Use your original browser. If your progress is missing, enter the old 32-character code there and choose “Connect with code”. Wait for “Connected” and check your answers.",
    export: "Open the previous backup screen",
    save: "When you see your work, choose “Export data”. Keep the JSON file private. If the copy is missing, check your other devices or a backup you saved earlier.",
    import: "Import a backup here",
    finish:
      "Save any work on this site first. Import the English file, check your progress, then start sync here for a new code. Keep the original until you have checked the transfer.",
  },
  de: {
    title: "Lernstand von der bisherigen Website übernehmen",
    connect: "Bisherige Deutsch-App öffnen",
    find: "Nutze den bisherigen Browser. Fehlt dein Lernstand, gib dort deinen alten 32-stelligen Code ein und wähle „Mit Code verbinden“. Warte auf „Verbunden“ und prüfe deine Antworten.",
    export: "Bisherige Datensicherung öffnen",
    save: "Wenn du deine Antworten siehst, wähle „Lerndaten exportieren“. Bewahre die JSON-Datei privat auf. Fehlt die Kopie, prüfe andere Geräte und ältere Sicherungen.",
    import: "Sicherung hier importieren",
    finish:
      "Sichere zuerst neue Antworten auf dieser Seite. Importiere die deutsche Datei und prüfe den Lernstand. Starte dann hier den Abgleich für einen neuen Code. Behalte das Original, bis alles stimmt.",
  },
  fa: {
    title: "بازیابی پیشرفت از سایت قبلی",
    connect: "باز کردن برنامهٔ قبلی",
    find: "از مرورگر قبلی استفاده کن. اگر پیشرفتت را نمی‌بینی، کد ۳۲ نویسه‌ای همان زبان را آنجا وارد کن و اتصال با کد را بزن. پس از اتصال، پاسخ‌هایت را بررسی کن.",
    export: "گرفتن پشتیبان از سایت قبلی",
    save: "وقتی پاسخ‌هایت را دیدی، از داده‌ها خروجی بگیر و فایل JSON را خصوصی نگه دار. اگر نسخه‌ای پیدا نشد، دستگاه‌های دیگر و پشتیبان‌های قبلی را بررسی کن.",
    import: "وارد کردن پشتیبان در این سایت",
    finish:
      "اول از کارهای تازه‌ات در این سایت پشتیبان بگیر. فایل همان زبان را وارد کن و نتیجه را بررسی کن. سپس برای گرفتن کد تازه، همگام‌سازی را اینجا شروع کن. نسخهٔ قبلی را نگه دار.",
  },
};
type Decision = keyof typeof copy.en.confirm;
type Client = ReturnType<typeof progressSync>;

const initial: SyncState = {
  connected: false,
  status: "off",
  resume: null,
  lastSync: null,
};

export function ProgressSync({
  language,
  support,
  layoutReady = true,
}: Readonly<{
  language: Language;
  support?: "de" | "en" | "fa";
  layoutReady?: boolean;
}>) {
  const fa = support === "fa";
  const t = copy[language];
  const steps = recovery[fa ? "fa" : language];
  const settings = language === "en" ? "/settings" : "/einstellungen";
  const [recovering, setRecovering] = useState(false);
  const recoveryButton = useRef<HTMLButtonElement>(null);
  const wrongAction = fa
    ? "برای اتصال، دکمهٔ زیر کد را بزن. برای شروع جداگانه ابتدا کد را پاک کن."
    : t.wrongAction;
  const client = useRef<Client | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState(initial);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [shown, setShown] = useState("");
  const [notice, setNotice] = useState("");
  // Hide private comparisons whenever the app leaves the foreground.
  const [comparing, setComparing] = useState(false);

  const conceal = useCallback(() => {
    if (input.current) input.current.value = "";
    setShown("");
    setNotice("");
    setComparing(false);
    setDecision(null);
  }, []);

  useEffect(() => {
    // A same-page shortcut must open the panel after hydration as well as on arrival.
    const revealPanel = () => {
      const recover = window.location?.hash === "#recover-progress";
      if (!recover && window.location?.hash !== "#progress-sync") return;
      const panel = document.querySelector<HTMLDetailsElement>(
        "#progress-sync details",
      );
      if (panel) {
        panel.open = true;
        if (recover && recoveryButton.current) {
          setRecovering(true);
          recoveryButton.current.focus({ preventScroll: true });
          recoveryButton.current.scrollIntoView({ block: "start" });
          return;
        }
        panel
          .querySelector<HTMLElement>("summary")
          ?.focus({ preventScroll: true });
        panel.parentElement?.scrollIntoView({ block: "start" });
      }
    };
    revealPanel();
    window.addEventListener("hashchange", revealPanel);
    const bridge = progressSync(language);
    client.current = bridge;
    const refresh = () => {
      const current = bridge.state();
      setView({ ...current });
      if (current.connected && input.current) input.current.value = "";
    };
    // A replacement pairing or a new revision invalidates the displayed
    // code, draft preview and any destructive approval from the prior view.
    const unsubscribe = bridge.subscribe(() => {
      conceal();
      refresh();
    });
    refresh();
    const hide = () => {
      if (document.hidden) conceal();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", conceal);
    return () => {
      window.removeEventListener("hashchange", revealPanel);
      unsubscribe();
      client.current = null;
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", conceal);
    };
  }, [language, conceal]);

  // The home summary can shrink by several hundred pixels when local data
  // arrives. Align the deep link after that render, only while it has focus.
  useEffect(() => {
    if (!layoutReady) return;
    const target = window.location.hash;
    if (
      target !== "#progress-sync" &&
      !(target === "#recover-progress" && recovering)
    )
      return;
    const panel = document.getElementById("progress-sync");
    const focus =
      target === "#recover-progress"
        ? recoveryButton.current
        : panel?.querySelector("summary");
    if (!focus || document.activeElement !== focus) return;
    const frame = window.requestAnimationFrame(() => {
      if (document.activeElement === focus && window.location.hash === target) {
        const anchor = target === "#recover-progress" ? focus : panel;
        anchor?.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [layoutReady, recovering]);

  const { connected, status, lastSync, resume } = view;
  useEffect(() => {
    if (status === "missing" && !connected) setRecovering(true);
  }, [status, connected]);
  const busy = status === "busy" || status === "unsupported";
  const conflict = status === "conflict";
  const active =
    decision === "erase" || decision === "unlink" || conflict ? decision : null;
  useEffect(() => {
    if (active) cancel.current?.focus();
  }, [active]);
  const canResume =
    connected &&
    resume &&
    /^\/(?:practice|coach|daily|heute|grammar|grammatik|studio|integrated-skills)(?:\?[^#\s\\]*)?$/.test(
      resume,
    );

  async function run(action: (controller: Client) => void | Promise<void>) {
    const bridge = client.current;
    if (!bridge || busy) return;
    conceal();
    try {
      await action(bridge);
    } catch {
      setNotice(t.status.error);
    }
  }

  function create() {
    // A pasted code signals an existing pairing. Never replace that intent with a new copy.
    if (input.current?.value.trim()) {
      setNotice(wrongAction);
      input.current.focus();
      return;
    }
    void run((api) => api.create());
  }

  function join() {
    const value = input.current?.value.trim();
    if (!value || !/^[A-Za-z0-9_-]{32}$/.test(value)) {
      setNotice(t.invalid);
      input.current?.focus();
      return;
    }
    void run((api) => api.join(value));
  }

  function reveal() {
    conceal();
    if (!shown) setShown(client.current?.code() ?? "");
  }

  function ask(choice: Decision) {
    conceal();
    setDecision(choice);
  }

  // Decrypt only on request and use a local download so recovery never needs a server.
  async function download(api: Client) {
    const data = await api.recovery();
    const url = URL.createObjectURL(
      new Blob([data], { type: "application/json" }),
    );
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = `progress-${language}-recovery.json`;
      link.click();
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(shown);
      setNotice(t.copied);
    } catch {
      setNotice(t.manual);
    }
  }

  return (
    <section
      id="progress-sync"
      className="progress-sync"
      data-progress-sync=""
      data-status={status}
      data-connected={connected}
      lang={language}
      dir="ltr"
      data-no-context-help=""
      data-deepl-tool=""
    >
      <details
        onToggle={(event) => {
          if (!event.currentTarget.open) conceal();
        }}
      >
        <summary data-sync-toggle="">
          <Cloud aria-hidden="true" />
          <span>{t.title}</span>
          <small>{t.status[status]}</small>
          <ChevronDown aria-hidden="true" />
        </summary>
        <div className="sync-body">
          {/* Keep the privacy boundary visible before either action. */}
          <p lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
            {fa
              ? "پیشرفت و پیش‌نویس‌ها پس از اتصال، رمزگذاری و خودکار روی سرور ذخیره می‌شوند. صدا و کلیدهای API منتقل نمی‌شوند."
              : t.privacy}
          </p>
          <p
            className="sync-warning"
            lang={fa ? "fa" : language}
            dir={fa ? "rtl" : "ltr"}
          >
            {fa
              ? "کد را خصوصی نگه دار. هرکس آن را داشته باشد می‌تواند پیشرفت همگام‌شده را بخواند، تغییر دهد یا پاک کند."
              : t.secret}
          </p>
          {status === "missing" && <p>{t.missing}</p>}
          {status === "invalid" && <p>{t.invalid}</p>}
          <div
            className="sync-recovery"
            lang={fa ? "fa" : language}
            dir={fa ? "rtl" : "ltr"}
          >
            <button
              id="recover-progress"
              ref={recoveryButton}
              type="button"
              aria-controls="recovery-steps"
              aria-expanded={recovering}
              onClick={() => setRecovering((open) => !open)}
            >
              {steps.title}
              <ChevronDown aria-hidden="true" />
            </button>
            <ol id="recovery-steps" hidden={!recovering}>
              <li>
                <a
                  href={`${previousSite[language]}/#progress-sync`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={conceal}
                >
                  {steps.connect}
                </a>
                <p>{steps.find}</p>
              </li>
              <li>
                <a
                  href={`${previousSite[language]}${settings}#backup`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={conceal}
                >
                  {steps.export}
                </a>
                <p>{steps.save}</p>
              </li>
              <li>
                <a href={`${settings}#import-backup`} onClick={conceal}>
                  {steps.import}
                </a>
                <p>{steps.finish}</p>
              </li>
            </ol>
          </div>
          {!connected ? (
            <>
              <div className="sync-step" data-sync-step="source">
                <strong lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
                  {fa ? "۱ · دستگاهی که پیشرفتت روی آن است" : t.source}
                </strong>
                <p lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
                  {fa
                    ? "فقط روی این دستگاه شروع کن. پس از اتصال، نمایش کد را بزن."
                    : t.setup}
                </p>
                <div className="sync-row">
                  <button
                    type="button"
                    className="sync-primary"
                    disabled={busy}
                    data-sync-create=""
                    onClick={create}
                  >
                    {t.create}
                  </button>
                </div>
              </div>
              <div className="sync-step" data-sync-step="join">
                <strong lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
                  {fa ? "۲ · دستگاه دوم" : t.other}
                </strong>
                <p lang={fa ? "fa" : language} dir={fa ? "rtl" : "ltr"}>
                  {fa
                    ? "کد همین سایت و همین زبان را وارد کن. برای کد قدیمی، راهنمای بازیابی بالا را باز کن."
                    : t.enter}
                </p>
                <div className="sync-row">
                  <label>
                    {t.input}
                    <input
                      ref={input}
                      data-sync-input=""
                      type="password"
                      aria-invalid={notice === t.invalid}
                      aria-describedby="sync-feedback"
                      onInput={() => setNotice("")}
                      dir="ltr"
                      disabled={busy}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      autoCorrect="off"
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          join();
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    data-sync-join=""
                    disabled={busy}
                    onClick={join}
                  >
                    {t.join}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div
                className="sync-step"
                data-sync-step="verify"
                lang={fa ? "fa" : language}
                dir={fa ? "rtl" : "ltr"}
              >
                <strong>{fa ? "۳ · بررسی هر دو دستگاه" : t.verify}</strong>
                <p>
                  {fa
                    ? "در دستگاه دیگر، کد را در همین برنامه وارد کن. برای هر زبان فقط یک بار اتصال را بساز."
                    : t.guide}
                </p>
                <p>
                  {fa
                    ? "پیش از ادامه، وضعیت اتصال و زمان آخرین همگام‌سازی را در هر دو دستگاه بررسی کن."
                    : t.verifyNote}
                </p>
              </div>
              {lastSync !== null && (
                <p>
                  {t.last} · {new Date(lastSync).toLocaleString(language)}
                </p>
              )}
              {lastSync === null &&
                ["queued", "error", "offline"].includes(status) && (
                  <p>{t.interrupted}</p>
                )}
              {/* A missing copy may have been deliberately deleted on another device. */}
              {view.enrolling && status === "missing" && (
                <div className="sync-row">
                  <button
                    type="button"
                    data-sync-restart=""
                    onClick={() => void run((api) => api.create())}
                  >
                    {t.restart}
                  </button>
                </div>
              )}
              {view.recovery && (
                <>
                  <p>{t.archive}</p>
                  <div className="sync-row">
                    <button
                      type="button"
                      disabled={busy}
                      data-sync-recovery=""
                      onClick={() => void run(download)}
                    >
                      {t.recovery}
                    </button>
                  </div>
                </>
              )}
              {active ? (
                <div className="sync-choice">
                  <p role="alert">{t.confirm[active]}</p>
                  <div className="sync-row">
                    <button
                      type="button"
                      data-sync-cancel=""
                      ref={cancel}
                      onClick={() => setDecision(null)}
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      className="sync-danger"
                      data-sync-confirm=""
                      disabled={busy}
                      onClick={() =>
                        void run((api) =>
                          active === "erase"
                            ? api.erase()
                            : active === "unlink"
                              ? api.disconnect()
                              : api.resolve(active),
                        )
                      }
                    >
                      {t.yes} · {t[active]}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {conflict && (
                    <div className="sync-choice">
                      <p>{t.conflict}</p>
                      {/* Give the learner evidence before either copy can be overwritten. */}
                      {!!view.conflicts?.length && (
                        <>
                          <div className="sync-row">
                            <button
                              type="button"
                              data-sync-preview=""
                              aria-expanded={comparing}
                              onClick={() => setComparing(!comparing)}
                            >
                              {t.preview} ({view.conflicts.length})
                            </button>
                          </div>
                          {comparing && (
                            <div className="sync-preview">
                              {view.conflicts.map((item, i) => (
                                <div key={i}>
                                  <strong>{t.kinds[item.kind]}</strong>
                                  <p>
                                    {t.here} ·{" "}
                                    <bdi>{item.local ?? t.absent}</bdi>
                                  </p>
                                  <p>
                                    {t.there} ·{" "}
                                    <bdi>{item.remote ?? t.absent}</bdi>
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                      <div className="sync-row">
                        <button
                          type="button"
                          data-sync-local=""
                          onClick={() => ask("local")}
                        >
                          {t.local}
                        </button>
                        <button
                          type="button"
                          data-sync-remote=""
                          onClick={() => ask("remote")}
                        >
                          {t.remote}
                        </button>
                      </div>
                    </div>
                  )}
                  {status === "pending" && <p>{t.pending}</p>}
                  <div className="sync-row">
                    {status === "pending" ? (
                      <button
                        type="button"
                        data-sync-apply=""
                        className="sync-primary"
                        onClick={() => void run((api) => api.apply())}
                      >
                        {t.apply}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-sync-now=""
                        className="sync-primary"
                        disabled={busy}
                        onClick={() => void run((api) => api.sync())}
                      >
                        {t.now}
                      </button>
                    )}
                    <button
                      type="button"
                      data-sync-reveal=""
                      aria-expanded={Boolean(shown)}
                      onClick={reveal}
                    >
                      {shown ? t.hide : t.reveal}
                    </button>
                  </div>
                  {shown && (
                    <div className="sync-row">
                      <label>
                        {t.code}
                        <input
                          data-sync-code=""
                          value={shown}
                          readOnly
                          dir="ltr"
                          autoComplete="off"
                          spellCheck={false}
                          onFocus={(event) => event.currentTarget.select()}
                        />
                      </label>
                      <button
                        type="button"
                        data-sync-copy=""
                        onClick={() => void copyCode()}
                      >
                        {t.copy}
                      </button>
                    </div>
                  )}
                  <p>{t.unlinkNote}</p>
                  <div className="sync-row">
                    <button
                      type="button"
                      data-sync-unlink=""
                      disabled={status === "busy"}
                      onClick={() => {
                        // Unlinking removes the encryption key for local recovery copies.
                        if (view.recovery || lastSync === null) {
                          ask("unlink");
                          return;
                        }
                        conceal();
                        client.current?.disconnect();
                      }}
                    >
                      {t.unlink}
                    </button>
                    {!view.enrolling && (
                      <button
                        type="button"
                        data-sync-erase=""
                        className="sync-danger"
                        disabled={busy}
                        onClick={() => ask("erase")}
                      >
                        {t.erase}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
          <p
            role="status"
            id="sync-feedback"
            data-sync-guard=""
            dir="auto"
            lang={fa && notice === wrongAction ? "fa" : language}
          >
            {notice || t.status[status]}
          </p>
          {/* A test report contains observations only. Keep the actual backup route distinct. */}
          <div
            className="sync-files"
            lang={fa ? "fa" : language}
            dir={fa ? "rtl" : "ltr"}
          >
            <p>
              <a
                onClick={conceal}
                href={
                  language === "en"
                    ? "/settings#backup"
                    : "/einstellungen#backup"
                }
              >
                {fa ? "دریافت پشتیبان" : t.backup}
              </a>{" "}
              <span>
                {fa
                  ? "فایل خصوصی برای بازیابی پیشرفت ذخیره‌شده."
                  : t.backupNote}
              </span>
            </p>
            <p>
              <a
                href="/#device-report"
                onClick={() => {
                  conceal();
                  // A second visit to the same fragment does not raise hashchange.
                  if (window.location.hash === "#device-report")
                    window.dispatchEvent(
                      new Event("automaticity:device-report"),
                    );
                }}
              >
                {fa ? "گزارش آزمایش دستگاه" : t.report}
              </a>{" "}
              <span>
                {fa
                  ? "فقط نتیجهٔ آزمایش‌ها را نگه می‌دارد. با آن نمی‌شود پیشرفت را بازیابی کرد."
                  : t.reportNote}
              </span>
            </p>
          </div>
        </div>
      </details>
      {canResume && resume && (
        <a className="sync-resume" data-sync-resume="" href={resume}>
          {t.resume} →
        </a>
      )}
    </section>
  );
}
