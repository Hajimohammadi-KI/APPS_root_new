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
    setup:
      "Start on the device with your progress. Show the code and enter it in this same app on each other device. Set up each language separately.",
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
      "Two devices changed the same progress. Back up your work before choosing a version.",
    local: "Keep this device’s changes",
    remote: "Use synced changes",
    unlink: "Disconnect this device",
    unlinkNote:
      "Disconnecting keeps your local progress. Save the code first if you want to reconnect.",
    erase: "Delete online copy",
    confirm: {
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
    setup:
      "Beginne auf dem Gerät mit deinem Fortschritt. Zeige den Code an und gib ihn in derselben App auf jedem weiteren Gerät ein. Richte jede Sprache separat ein.",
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
      "Zwei Geräte haben denselben Fortschritt geändert. Erstelle vor der Auswahl eine Sicherung.",
    local: "Diese Version behalten",
    remote: "Online-Version verwenden",
    unlink: "Dieses Gerät trennen",
    unlinkNote:
      "Dein Fortschritt bleibt beim Trennen lokal erhalten. Bewahre den Code auf, um dich später erneut zu verbinden.",
    erase: "Online-Kopie löschen",
    confirm: {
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
type Decision = keyof typeof copy.en.confirm;
type Client = ReturnType<typeof progressSync>;

const initial: SyncState = {
  connected: false,
  status: "off",
  resume: null,
  lastSync: null,
};

export function ProgressSync({ language }: Readonly<{ language: Language }>) {
  const t = copy[language];
  const client = useRef<Client | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState(initial);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [shown, setShown] = useState("");
  const [notice, setNotice] = useState("");

  const conceal = useCallback(() => {
    if (input.current) input.current.value = "";
    setShown("");
    setNotice("");
    setDecision(null);
  }, []);

  useEffect(() => {
    if (window.location?.hash === "#progress-sync") {
      const panel = document.querySelector<HTMLDetailsElement>(
        "#progress-sync details",
      );
      if (panel) panel.open = true;
    }
    const bridge = progressSync(language);
    client.current = bridge;
    const refresh = () => {
      const current = bridge.state();
      setView({ ...current });
      if (!current.connected) setShown("");
      if (current.connected && input.current) input.current.value = "";
    };
    const unsubscribe = bridge.subscribe(refresh);
    refresh();
    const hide = () => {
      if (document.hidden) conceal();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", conceal);
    return () => {
      unsubscribe();
      client.current = null;
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", conceal);
    };
  }, [language, conceal]);

  const { connected, status, lastSync, resume } = view;
  const busy = status === "busy" || status === "unsupported";
  const conflict = status === "conflict";
  const active = decision === "erase" || conflict ? decision : null;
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
          <p>{t.privacy}</p>
          <p lang="fa" dir="rtl">
            برای هر زبان، از دستگاهی که پیشرفتت روی آن است شروع کن. کد را در
            همان برنامه روی دستگاه‌های دیگر وارد کن. پیشرفت و پیش‌نویس‌ها
            رمزگذاری و خودکار همگام می‌شوند. کد را خصوصی نگه دار.
          </p>
          <p className="sync-warning">{t.secret}</p>
          {status === "missing" && <p>{t.missing}</p>}
          {status === "invalid" && <p>{t.invalid}</p>}
          {!connected ? (
            <>
              <p>{t.setup}</p>
              <div className="sync-row">
                <button
                  type="button"
                  className="sync-primary"
                  disabled={busy}
                  data-sync-create=""
                  onClick={() => void run((api) => api.create())}
                >
                  {t.create}
                </button>
              </div>
              <div className="sync-row">
                <label>
                  {t.input}
                  <input
                    ref={input}
                    data-sync-input=""
                    type="password"
                    aria-invalid={notice === t.invalid}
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
            </>
          ) : (
            <>
              {lastSync !== null && (
                <p>
                  {t.last} · {new Date(lastSync).toLocaleString(language)}
                </p>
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
                        conceal();
                        client.current?.disconnect();
                      }}
                    >
                      {t.unlink}
                    </button>
                    <button
                      type="button"
                      data-sync-erase=""
                      className="sync-danger"
                      disabled={busy}
                      onClick={() => ask("erase")}
                    >
                      {t.erase}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
          <p role="status">{notice || t.status[status]}</p>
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
