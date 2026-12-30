"use client";
import { useEffect, useState } from "react";
import type {
  RedTeamSnapshot,
  WorkflowStatus,
} from "@automaticity/learning-core/red-team-registry";
type Lang = "en" | "de" | "fa";
const statuses: WorkflowStatus[] = [
  "open",
  "in_progress",
  "fix_pending_verification",
  "resolved",
];
const wording = {
  en: {
    likelihood: "Estimated frequency (not statistical)",
    suggestion: "Suggested fix",
    heading: "Private Red Team • Error tracking",
    notice:
      "Manual workflow status is not test evidence. Manual resolution does not mean independently verified.",
    team: "Review roles: English grammar • German grammar • Safety • Release gate",
    release: "QA baseline: release 2026.12.30.21 / .22",
    inbox: "Private learner support inbox",
    back: "Staff workspace",
    language: "Panel language",
    priority: "Priority",
    app: "Application",
    status: "Workflow status",
    current: "Saved status",
    all: "All",
    en: "English",
    de: "German",
    both: "Both",
    open: "Open",
    in_progress: "In progress",
    fix_pending_verification: "Fixed, verification pending",
    resolved: "Resolved (manual)",
    code_inspected: "Code inspected",
    synthetic_reproduced: "Synthetic reproduction",
    live_reproduced: "Live reproduced",
    candidate_fixed: "Candidate fixed",
    live_verified: "Live verified",
    source: "Evidence state",
    evidence: "Evidence",
    expected: "Expected behavior",
    acceptance: "Acceptance test",
    save: "Save status",
    retry: "Refresh",
    loading: "Loading private QA registry…",
    unavailable:
      "Private QA registry unavailable. Sign in as owner and check storage setup.",
    conflict:
      "Another session changed the registry. Refresh before trying again.",
    saved: "Status saved.",
    none: "No matching errors.",
  },
  de: {
    likelihood: "Geschätzte Häufigkeit (nicht statistisch)",
    suggestion: "Lösungsvorschlag",
    heading: "Privates Red Team • Fehlerübersicht",
    notice:
      "Der manuelle Bearbeitungsstatus ist kein Testnachweis. Manuell erledigt bedeutet nicht unabhängig verifiziert.",
    team: "Prüfrollen: Englisch-Grammatik • Deutsch-Grammatik • Sicherheit • Freigabeprüfung",
    release: "QA-Basis: Version 2026.12.30.21 / .22",
    inbox: "Privates Support-Postfach",
    back: "Personalbereich",
    language: "Sprache der Übersicht",
    priority: "Priorität",
    app: "Anwendung",
    status: "Bearbeitungsstatus",
    current: "Gespeichert",
    all: "Alle",
    en: "Englisch",
    de: "Deutsch",
    both: "Beide",
    open: "Offen",
    in_progress: "In Bearbeitung",
    fix_pending_verification: "Korrigiert, Prüfung offen",
    resolved: "Erledigt (manuell)",
    code_inspected: "Quellcode geprüft",
    synthetic_reproduced: "Synthetisch reproduziert",
    live_reproduced: "Live reproduziert",
    candidate_fixed: "Kandidat korrigiert",
    live_verified: "Live verifiziert",
    source: "Nachweisstatus",
    evidence: "Nachweis",
    expected: "Erwartetes Verhalten",
    acceptance: "Abnahmetest",
    save: "Status speichern",
    retry: "Aktualisieren",
    loading: "Private Fehlerliste wird geladen…",
    unavailable:
      "Private Fehlerliste nicht verfügbar. Als Inhaber anmelden und Speicher prüfen.",
    conflict:
      "Eine andere Sitzung hat die Liste geändert. Bitte zuerst aktualisieren.",
    saved: "Status gespeichert.",
    none: "Keine passenden Fehler.",
  },
  fa: {
    likelihood: "برآورد کیفی احتمال (غیر آماری)",
    suggestion: "پیشنهاد رفع",
    heading: "تیم قرمز خصوصی • پیگیری خطاها",
    notice:
      "وضعیت دستی کار، مدرک آزمون نیست. رفع‌شده به معنی تأیید مستقل نیست.",
    team: "نقش‌های بررسی: گرامر انگلیسی • گرامر آلمانی • امنیت • کنترل انتشار",
    release: "نسخهٔ پایهٔ بررسی: 2026.12.30.21 / .22",
    inbox: "صندوق خصوصی پشتیبانی",
    back: "بخش کارکنان",
    language: "زبان پنل",
    priority: "اولویت",
    app: "برنامه",
    status: "وضعیت پیگیری",
    current: "وضعیت ذخیره‌شده",
    all: "همه",
    en: "انگلیسی",
    de: "آلمانی",
    both: "هر دو",
    open: "باز",
    in_progress: "در حال رفع",
    fix_pending_verification: "اصلاح‌شده، در انتظار آزمون",
    resolved: "رفع‌شده (دستی)",
    code_inspected: "بررسی کد",
    synthetic_reproduced: "بازتولید در آزمون مصنوعی",
    live_reproduced: "بازتولید در نسخهٔ زنده",
    candidate_fixed: "اصلاح در نسخهٔ آزمایشی",
    live_verified: "تأیید در نسخهٔ زنده",
    source: "نوع مدرک",
    evidence: "شواهد",
    expected: "رفتار مورد انتظار",
    acceptance: "آزمون پذیرش",
    save: "ذخیرهٔ وضعیت",
    retry: "تازه‌سازی",
    loading: "در حال دریافت فهرست خصوصی خطاها…",
    unavailable:
      "فهرست خصوصی در دسترس نیست. با حساب مالک وارد شوید و ذخیره‌سازی را بررسی کنید.",
    conflict: "جلسهٔ دیگری فهرست را تغییر داده است. ابتدا تازه‌سازی کنید.",
    saved: "وضعیت ذخیره شد.",
    none: "خطایی با این فیلترها یافت نشد.",
  },
} as const;
export function RedTeamPanel({ language }: { language: "en" | "de" }) {
  const [lang, setLang] = useState<Lang>(language);
  const w = wording[lang];
  const [data, setData] = useState<RedTeamSnapshot | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState<
    "unavailable" | "conflict" | "saved" | null
  >(null);
  const [priority, setPriority] = useState("all");
  const [app, setApp] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<Record<string, WorkflowStatus>>({});
  async function load(signal?: AbortSignal) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/red-team", {
        cache: "no-store",
        ...(signal ? { signal } : {}),
      });
      if (!response.ok) throw Error();
      const snapshot: RedTeamSnapshot = await response.json();
      if (!signal?.aborted) {
        setData(snapshot);
        // Offene lokale Auswahl bleibt nach dem erneuten Laden sichtbar.
        setDraft((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(([id, value]) =>
              snapshot.items.some(
                (item) => item.id === id && item.workflowStatus !== value,
              ),
            ),
          ),
        );
      }
    } catch {
      if (!signal?.aborted) {
        setData(null);
        setMessage("unavailable");
      }
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);
  async function save(id: string, value: WorkflowStatus) {
    if (!data || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/red-team", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: value, etag: data.etag }),
      });
      if (response.status === 409) {
        setData(null);
        setMessage("conflict");
        return;
      }
      if (!response.ok) throw Error();
      setData(await response.json());
      // Das Speichern eines Fehlers verwirft nicht die Auswahl bei anderen Fehlern.
      setDraft((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
      setMessage("saved");
    } catch {
      setData(null);
      setMessage("unavailable");
    } finally {
      setBusy(false);
    }
  }
  const items = data?.items ?? [];
  const filtered = items
    .filter(
      (i) =>
        (priority === "all" || i.priority === priority) &&
        (app === "all" ||
          i.app === app ||
          (i.app === "both" && app !== "both")) &&
        (status === "all" || i.workflowStatus === status),
    )
    .sort(
      (a, b) =>
        a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id),
    );
  return (
    <div dir={lang === "fa" ? "rtl" : "ltr"} lang={lang}>
      <p>
        <a href="/staff">{w.back}</a> ·{" "}
        <a href="/staff/developer/support-inbox">{w.inbox}</a>
      </p>
      <h1>{w.heading}</h1>
      <p>{w.release}</p>
      <p>{w.team}</p>
      <p>
        <strong>{w.notice}</strong>
      </p>
      <label>
        {w.language}{" "}
        <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="en">English</option>
          <option value="de">Deutsch</option>
          <option value="fa">فارسی</option>
        </select>
      </label>{" "}
      <button type="button" disabled={busy} onClick={() => void load()}>
        {w.retry}
      </button>
      <p role="status" aria-live="polite">
        {busy ? w.loading : message ? w[message] : null}
      </p>
      {data && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
            {statuses.map((s) => (
              <span key={s}>
                {w[s]}:{" "}
                <strong>
                  {items.filter((i) => i.workflowStatus === s).length}
                </strong>
              </span>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              marginBlock: "1rem",
            }}
          >
            <label>
              {w.priority}{" "}
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="all">{w.all}</option>
                {["P0", "P1", "P2", "P3"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              {w.app}{" "}
              <select value={app} onChange={(e) => setApp(e.target.value)}>
                <option value="all">{w.all}</option>
                {(["en", "de", "both"] as const).map((a) => (
                  <option key={a} value={a}>
                    {w[a]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {w.status}{" "}
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">{w.all}</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {w[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!filtered.length ? (
            <p>{w.none}</p>
          ) : (
            <div style={{ display: "grid", gap: "1rem" }}>
              {filtered.map((i) => (
                <article
                  key={i.id}
                  data-qa-id={i.id}
                  style={{
                    border: "1px solid currentColor",
                    borderRadius: 12,
                    padding: "1rem",
                    overflowWrap: "anywhere",
                  }}
                >
                  <h2>
                    <bdi
                      style={{
                        borderRadius: 999,
                        padding: "0.15rem 0.6rem",
                        background:
                          i.priority === "P0"
                            ? "#fee4e2"
                            : i.priority === "P1"
                              ? "#fff0d4"
                              : "#dcecff",
                        color:
                          i.priority === "P0"
                            ? "#8f1b1b"
                            : i.priority === "P1"
                              ? "#744600"
                              : "#194673",
                      }}
                    >
                      {i.id} · {i.priority}
                    </bdi>{" "}
                    ·{" "}
                    {lang === "fa"
                      ? (i.titleFa ?? i.title)
                      : lang === "en"
                        ? (i.titleEn ?? i.title)
                        : i.title}
                  </h2>
                  <p>
                    {w.app}: {w[i.app]} · {w.source}:{" "}
                    <strong>{w[i.evidenceKind]}</strong>
                  </p>
                  <dl>
                    <dt>{w.evidence}</dt>
                    <dd dir="auto">
                      {lang === "fa"
                        ? (i.evidenceFa ?? i.evidence)
                        : i.evidence}
                    </dd>
                    <dt>{w.expected}</dt>
                    <dd dir="auto">
                      {lang === "fa"
                        ? (i.expectedFa ?? i.expected)
                        : i.expected}
                    </dd>
                    {i.likelihood && (
                      <>
                        <dt>{w.likelihood}</dt>
                        <dd dir="auto">
                          {lang === "fa"
                            ? (i.likelihoodFa ?? i.likelihood)
                            : i.likelihood}
                        </dd>
                      </>
                    )}
                    {i.suggestion && (
                      <>
                        <dt>{w.suggestion}</dt>
                        <dd dir="auto">
                          {lang === "fa"
                            ? (i.suggestionFa ?? i.suggestion)
                            : i.suggestion}
                        </dd>
                      </>
                    )}
                    <dt>{w.acceptance}</dt>
                    <dd dir="auto">
                      {lang === "fa"
                        ? (i.acceptanceFa ?? i.acceptance)
                        : i.acceptance}
                    </dd>
                  </dl>
                  <p>
                    {w.current}: <strong>{w[i.workflowStatus]}</strong>
                  </p>
                  <label>
                    {w.status}{" "}
                    <select
                      disabled={busy}
                      value={draft[i.id] ?? i.workflowStatus}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          [i.id]: e.target.value as WorkflowStatus,
                        }))
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {w[s]}
                        </option>
                      ))}
                    </select>
                  </label>{" "}
                  <button
                    type="button"
                    disabled={
                      busy || !draft[i.id] || draft[i.id] === i.workflowStatus
                    }
                    onClick={() => {
                      const status = draft[i.id];
                      if (status && status !== i.workflowStatus)
                        void save(i.id, status);
                    }}
                  >
                    {w.save}
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
