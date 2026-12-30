"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  feedbackCategoryLabel,
  type FeedbackCategory,
} from "@automaticity/learning-core/feedback";
import {
  RECEIPT_LIMIT,
  type SupportReceipt as Receipt,
  type ReceiptStatus,
  supportReceiptKey,
  readSupportReceipts,
  supportReceiptSalt,
  supportFingerprint,
  supportBase64,
  beginSupportReceipt,
  finishSupportAttempt,
  applySupportStatus,
  beginSupportWithdrawal,
  finishSupportWithdrawal,
  clearWithdrawnSupportReceipts,
  withSupportReceiptLock,
} from "@automaticity/learning-core/support-receipts";
type Lang = "en" | "de";
const endpoint = "/api/support-inbox";
const label = (lang: Lang, en: string, de: string) => (lang === "en" ? en : de);
const readReceipts = (lang: Lang) => readSupportReceipts(localStorage, lang);
const validRemoteState = (status: unknown): status is ReceiptStatus =>
  ["new", "in_progress", "resolved"].includes(String(status));
async function request(path: string, body?: unknown) {
  const res = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(20000),
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(String(result?.error ?? res.status));
  return result;
}
type Snapshot = {
  category: FeedbackCategory;
  message: string;
  release: string;
  page: string;
  screenshot: File | null;
};
function same(a: Snapshot | null, b: Snapshot) {
  return (
    !!a &&
    a.category === b.category &&
    a.message === b.message &&
    a.release === b.release &&
    a.page === b.page &&
    a.screenshot === b.screenshot
  );
}
export function SupportInboxSubmit({
  language,
  category,
  message,
  release,
  screenshot,
  processing,
  page,
}: {
  language: Lang;
  category: FeedbackCategory;
  message: string;
  release: string;
  screenshot: File | null;
  processing: boolean;
  page: () => string;
}) {
  const t = (en: string, de: string) => label(language, en, de);
  const [available, setAvailable] = useState(false),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const [receipts, setReceipts] = useState<Receipt[]>([]),
    [consent, setConsent] = useState<Snapshot | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const current: Snapshot = {
    category,
    message: message.trim(),
    release,
    page: page(),
    screenshot,
  };
  useEffect(() => {
    try {
      setReceipts(readReceipts(language));
    } catch {
      setStatus(
        t(
          "Saved tracking codes cannot be read. They have not been overwritten.",
          "Gespeicherte Quittungen sind nicht lesbar und bleiben unverändert.",
        ),
      );
    }
    let active = true;
    request(endpoint)
      .then((x) => {
        if (active) setAvailable(x.available === true);
      })
      .catch(() => {});
    const refresh = (event: StorageEvent) => {
      if (event.key === supportReceiptKey(language)) {
        try {
          setReceipts(readReceipts(language));
        } catch {
          /* Beschädigte Daten nicht überschreiben. */
        }
      }
    };
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      window.removeEventListener("storage", refresh);
    };
  }, [language]);
  async function send() {
    if (
      inFlight.current ||
      processing ||
      !available ||
      !same(consent, current) ||
      (!current.message && !current.screenshot)
    )
      return;
    inFlight.current = true;
    setBusy(true);
    setStatus("");
    let attempt: Receipt | undefined;
    try {
      const snapshot = current;
      const attachment = snapshot.screenshot
        ? {
            mime: snapshot.screenshot.type,
            base64: supportBase64(
              new Uint8Array(await snapshot.screenshot.arrayBuffer()),
            ),
          }
        : undefined;
      const salt = await withSupportReceiptLock(() =>
        supportReceiptSalt(localStorage, language),
      );
      const fingerprint = await supportFingerprint(salt, {
        category: snapshot.category,
        message: snapshot.message,
        ...(attachment ? { attachment } : {}),
      });
      const prepared = await withSupportReceiptLock(() =>
        beginSupportReceipt(
          localStorage,
          language,
          fingerprint,
          snapshot.page,
          snapshot.release,
        ),
      );
      setReceipts(prepared.items);
      if (prepared.kind === "already") {
        setConsent(null);
        setStatus(
          t(
            "The same report is already saved. Check its receipt: " +
              prepared.receipt.id,
            "Derselbe Bericht ist bereits gespeichert. Prüfe die Quittung: " +
              prepared.receipt.id,
          ),
        );
        return;
      }
      if (prepared.kind === "busy") {
        setStatus(
          t(
            "This report is still being processed in this or another tab. Check its receipt or wait briefly.",
            "Der Bericht wird noch in diesem oder einem anderen Tab bearbeitet. Prüfe die Quittung oder warte kurz.",
          ),
        );
        return;
      }
      const receipt = prepared.receipt;
      attempt = receipt;
      // Originaler Seitenpfad und Version bleiben bei einer Wiederholung gleich.
      const result = await request(endpoint, {
        action: "create",
        id: attempt.id,
        token: attempt.token,
        category: snapshot.category,
        message: snapshot.message,
        page: attempt.page,
        release: attempt.release,
        ...(attachment ? { attachment } : {}),
        consent: true,
      });
      if (result.id !== attempt.id || !validRemoteState(result.status))
        throw Error("unexpected_receipt");
      const saved = await withSupportReceiptLock(() =>
        finishSupportAttempt(localStorage, language, receipt, result.status),
      );
      setReceipts(saved);
      setConsent(null);
      setStatus(
        t(
          "Sent privately. Your report number is " + attempt.id,
          "Privat gesendet. Deine Vorgangsnummer: " + attempt.id,
        ),
      );
    } catch (error) {
      if (attempt) {
        const failedAttempt = attempt;
        try {
          setReceipts(
            await withSupportReceiptLock(() =>
              finishSupportAttempt(localStorage, language, failedAttempt),
            ),
          );
        } catch {
          /* Die vorherige Quittung bleibt erhalten. */
        }
      }
      if (error instanceof Error && error.message === "receipt_capacity")
        setStatus(
          t(
            "Tracking storage is full. Open My reports and remove withdrawn tracking codes before trying again. Active codes are not removed automatically.",
            "Der Quittungsspeicher ist voll. Öffne Meine Berichte und entferne zurückgezogene Quittungen. Aktive Quittungen werden nicht automatisch gelöscht.",
          ),
        );
      else if (error instanceof Error && error.message === "inbox_full")
        setStatus(
          t(
            "The private inbox is full. Your report stays here; download a local copy and try again later.",
            "Das private Postfach ist voll. Dein Bericht bleibt erhalten; lade bei Bedarf eine lokale Kopie herunter und versuche es später erneut.",
          ),
        );
      else if (error instanceof Error && error.message === "receipt_storage")
        setStatus(
          t(
            "The browser could not safely save a tracking code. Nothing new was sent without a saved code; use the local download if needed.",
            "Der Browser konnte keine Quittung sicher speichern. Ohne sichere Quittung wurde nichts neu gesendet; nutze bei Bedarf den lokalen Download.",
          ),
        );
      else
        setStatus(
          t(
            "Delivery could not be confirmed. Your report is not cleared. Check its receipt or retry the same report.",
            "Der Versand konnte nicht bestätigt werden. Dein Bericht bleibt erhalten. Prüfe die Quittung oder versuche denselben Bericht erneut.",
          ),
        );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function checkReceipt(r: Receipt, action: "status" | "withdraw") {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setStatus("");
    let withdrawal: Receipt | undefined;
    try {
      if (action === "withdraw") {
        const started = await withSupportReceiptLock(() =>
          beginSupportWithdrawal(localStorage, language, r.id),
        );
        withdrawal = started.receipt;
        setReceipts(started.items);
      }
      const result = await request(endpoint, {
        action,
        id: r.id,
        token: r.token,
      });
      if (action === "withdraw") {
        const receipt = withdrawal;
        if (!receipt || result.withdrawn !== true)
          throw Error("unexpected_receipt");
        setReceipts(
          await withSupportReceiptLock(() =>
            finishSupportWithdrawal(localStorage, language, receipt, true),
          ),
        );
        setConsent(null);
        setStatus(
          t("Your report was withdrawn.", "Dein Bericht wurde zurückgezogen."),
        );
      } else {
        if (!validRemoteState(result.status)) throw Error("unexpected_receipt");
        setReceipts(
          await withSupportReceiptLock(() =>
            applySupportStatus(
              localStorage,
              language,
              r.id,
              result.status,
              typeof result.reply === "string" ? result.reply : "",
              result.updatedAt,
            ),
          ),
        );
      }
      setConfirmWithdraw(null);
    } catch (error) {
      if (withdrawal) {
        const failedWithdrawal = withdrawal;
        try {
          setReceipts(
            await withSupportReceiptLock(() =>
              finishSupportWithdrawal(
                localStorage,
                language,
                failedWithdrawal,
                false,
              ),
            ),
          );
        } catch {
          /* Keine Quittung verwerfen. */
        }
      }
      setStatus(
        error instanceof Error && error.message === "receipt_busy"
          ? t(
              "This report is still being processed; wait briefly before withdrawing.",
              "Der Bericht wird noch bearbeitet; warte vor dem Rückzug kurz.",
            )
          : t(
              "Could not check the report. It may still be pending; try later.",
              "Status konnte nicht geprüft werden. Der Bericht ist möglicherweise noch offen; versuche es später.",
            ),
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function clearWithdrawn() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      setReceipts(
        await withSupportReceiptLock(() =>
          clearWithdrawnSupportReceipts(localStorage, language),
        ),
      );
      setConfirmClear(false);
      setStatus(
        t(
          "Withdrawn tracking codes were removed from this browser. Active reports were kept.",
          "Zurückgezogene Quittungen wurden aus diesem Browser entfernt. Aktive Berichte bleiben erhalten.",
        ),
      );
    } catch {
      setStatus(
        t(
          "Could not remove the tracking codes. They were not intentionally overwritten.",
          "Quittungen konnten nicht entfernt werden. Sie wurden nicht absichtlich überschrieben.",
        ),
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      className="grid gap-3 rounded-xl border p-3"
      aria-label={t("Private support inbox", "Privates Support-Postfach")}
      data-support-inbox=""
    >
      <h3 className="font-semibold">
        {t("Contact private support", "Privaten Support kontaktieren")}
      </h3>
      {!available ? (
        <p role="status">
          {t(
            "Direct delivery is not currently enabled. You can still download or share your report.",
            "Der direkte Versand ist derzeit nicht aktiviert. Du kannst deinen Bericht dennoch speichern oder teilen.",
          )}
        </p>
      ) : (
        <>
          <p className="text-sm">
            {t(
              "Only your selected message, category, app version, page path and optional image will be stored privately by the app owner. Do not include names, account details or passwords. A retry of the same report keeps the original page and version.",
              "Nur die gewählte Nachricht, Kategorie, App-Version, der Seitenpfad und das optionale Bild werden privat gespeichert. Keine Namen, Kontodetails oder Passwörter angeben. Bei einer Wiederholung bleiben ursprünglicher Seitenpfad und Version erhalten.",
            )}
          </p>
          <p lang="fa" dir="rtl" className="text-sm">
            فقط متن و عکس انتخاب‌شده به همراه اطلاعات فنی لازم، با رضایت تو در
            صندوق خصوصی پشتیبانی ذخیره می‌شود. از همین بخش می‌توانی پیگیری و حذف
            کنی.
          </p>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              data-support-consent=""
              checked={same(consent, current)}
              disabled={busy || processing || (!current.message && !screenshot)}
              onChange={(event) =>
                setConsent(event.target.checked ? current : null)
              }
            />{" "}
            <span>
              {t(
                "I have reviewed the selected information and agree to send it privately to support.",
                "Ich habe die gewählten Angaben geprüft und stimme dem privaten Versand an den Support zu.",
              )}
            </span>
          </label>
          <button
            type="button"
            className="rounded-lg border px-3 py-2 font-semibold"
            data-support-send=""
            disabled={
              busy ||
              processing ||
              !same(consent, current) ||
              (!current.message && !screenshot)
            }
            onClick={() => void send()}
          >
            {busy
              ? t("Working…", "Bitte warten…")
              : t("Send to support", "An Support senden")}
          </button>
        </>
      )}
      <p role="status" aria-live="polite">
        {status}
      </p>
      <details>
        <summary>
          {t("My reports and replies", "Meine Berichte und Antworten")} (
          {receipts.length}/{RECEIPT_LIMIT})
        </summary>
        {receipts.some((r) => r.status === "withdrawn") && (
          <div className="flex flex-wrap gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  data-support-clear-confirm=""
                  onClick={() => void clearWithdrawn()}
                >
                  {t(
                    "Confirm removing withdrawn codes",
                    "Entfernen zurückgezogener Quittungen bestätigen",
                  )}
                </button>
                <button type="button" onClick={() => setConfirmClear(false)}>
                  {t("Cancel", "Abbrechen")}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                data-support-clear-withdrawn=""
                onClick={() => setConfirmClear(true)}
              >
                {t(
                  "Remove withdrawn tracking codes",
                  "Zurückgezogene Quittungen entfernen",
                )}
              </button>
            )}
          </div>
        )}
        {!receipts.length ? (
          <p>
            {t(
              "No tracking codes saved on this browser.",
              "Auf diesem Browser sind keine Quittungen gespeichert.",
            )}
          </p>
        ) : (
          <ul className="grid gap-3">
            {receipts.map((r) => (
              <li key={r.id} className="grid gap-2 rounded-lg border p-2">
                <span className="break-all" dir="ltr">
                  {r.id}
                </span>
                <p>
                  {t("Status: ", "Status: ")}
                  {r.status}
                </p>
                {r.reply && (
                  <p className="whitespace-pre-wrap break-words" dir="auto">
                    {r.reply}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || r.status === "withdrawn"}
                    onClick={() => void checkReceipt(r, "status")}
                  >
                    {t("Check reply", "Antwort prüfen")}
                  </button>
                  {r.status !== "withdrawn" &&
                    (confirmWithdraw === r.id ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void checkReceipt(r, "withdraw")}
                        >
                          {t("Confirm withdrawal", "Rückzug bestätigen")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWithdraw(null)}
                        >
                          {t("Cancel", "Abbrechen")}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmWithdraw(r.id)}
                      >
                        {t("Withdraw report", "Bericht zurückziehen")}
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  );
}
type Ticket = {
  id: string;
  category: FeedbackCategory;
  createdAt: string;
  status: string;
  message?: string;
  page?: string;
  release?: string;
  reply?: string;
  attachment?: { mime: string; base64: string };
  etag?: string;
};
export function SupportInboxDashboard({ language }: { language: Lang }) {
  const t = (en: string, de: string) => label(language, en, de);
  const [items, setItems] = useState<Ticket[]>([]),
    [cursor, setCursor] = useState<string | null>(null),
    [ticket, setTicket] = useState<Ticket | null>(null),
    [status, setStatus] = useState(""),
    [reply, setReply] = useState(""),
    [state, setState] = useState("in_progress"),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState(false);
  const [capacity, setCapacity] = useState<{
    count: number;
    limit: number;
    warning: boolean;
    full: boolean;
    complete: boolean;
    reserved?: number;
  } | null>(null);
  const path = endpoint + "/review";
  async function refresh(more = false) {
    setBusy(true);
    try {
      const result = await request(
        more && cursor ? path + "?cursor=" + encodeURIComponent(cursor) : path,
      );
      const next = Array.isArray(result.items) ? result.items : [];
      setItems((previous) =>
        more
          ? [
              ...previous,
              ...next.filter(
                (item: Ticket) => !previous.some((old) => old.id === item.id),
              ),
            ]
          : next,
      );
      setCursor(typeof result.cursor === "string" ? result.cursor : null);
      if (!more) {
        const c = result.capacity;
        setCapacity(
          c &&
            Number.isInteger(c.count) &&
            c.count >= 0 &&
            Number.isInteger(c.limit) &&
            c.limit > 0 &&
            typeof c.warning === "boolean" &&
            typeof c.full === "boolean" &&
            typeof c.complete === "boolean" &&
            (c.reserved === undefined ||
              (Number.isInteger(c.reserved) &&
                c.reserved >= 0 &&
                c.reserved <= c.limit))
            ? c
            : null,
        );
      }
      setStatus("");
    } catch {
      setCapacity(null);
      setStatus(
        t(
          "Inbox unavailable or access denied.",
          "Postfach nicht verfügbar oder Zugriff verweigert.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function detail(id: string) {
    setBusy(true);
    setConfirm(false);
    try {
      const result = await request(path, { action: "detail", id });
      const item = result.item ?? result;
      setTicket(item);
      setReply(item.reply ?? "");
      setState(item.status === "new" ? "in_progress" : item.status);
      setStatus("");
    } catch {
      setStatus(
        t("Could not open report.", "Bericht konnte nicht geöffnet werden."),
      );
    } finally {
      setBusy(false);
    }
  }
  async function change(action: "update" | "delete") {
    if (!ticket || busy) return;
    setBusy(true);
    try {
      await request(path, {
        action,
        id: ticket.id,
        etag: ticket.etag,
        ...(action === "update" ? { status: state, reply } : {}),
      });
      setStatus(t("Saved.", "Gespeichert."));
      setTicket(null);
      setConfirm(false);
      await refresh(false);
    } catch {
      setStatus(
        t(
          "Change not confirmed; reload the report before retrying.",
          "Änderung nicht bestätigt; Bericht vor erneutem Versuch neu laden.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void refresh(false);
  }, []);
  const image =
    ticket?.attachment &&
    ["image/png", "image/jpeg"].includes(ticket.attachment.mime)
      ? ticket.attachment
      : null;
  return (
    <section
      className="my-4 grid gap-3 rounded-xl border p-4"
      data-support-inbox-dashboard=""
    >
      <h2 className="font-semibold">
        {t("Private support inbox", "Privates Support-Postfach")}
      </h2>
      <button type="button" disabled={busy} onClick={() => void refresh(false)}>
        {t("Refresh reports", "Berichte aktualisieren")}
      </button>
      <p role="status">{status}</p>
      {capacity && (
        <p data-support-capacity="" role="status">
          {t(
            "Report inventory (snapshot): ",
            "Berichtsbestand (Momentaufnahme): ",
          )}
          {capacity.complete ? "" : t("at least ", "mindestens ")}
          {capacity.count}/{capacity.limit}.{" "}
          {typeof capacity.reserved === "number" &&
          capacity.reserved > capacity.count
            ? t("Reserved capacity: ", "Reservierte Kapazität: ") +
              capacity.reserved +
              "/" +
              capacity.limit +
              ". "
            : ""}
          {capacity.full
            ? t(
                "Capacity reached; intake may be unavailable.",
                "Kapazitätsgrenze erreicht; Annahme möglicherweise nicht verfügbar.",
              )
            : capacity.warning
              ? t(
                  "Capacity warning: review the inbox.",
                  "Kapazitätswarnung: Postfach prüfen.",
                )
              : ""}
        </p>
      )}
      <ul className="grid gap-2">
        {items.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              disabled={busy}
              className="break-all underline"
              onClick={() => void detail(r.id)}
            >
              {feedbackCategoryLabel(language, r.category)} · {r.status} ·{" "}
              {r.createdAt} · {r.id}
            </button>
          </li>
        ))}
      </ul>
      {cursor && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void refresh(true)}
        >
          {t("Load more", "Weitere laden")}
        </button>
      )}
      {ticket && (
        <article className="grid gap-2 rounded-xl border p-3">
          <h3 dir="ltr">{ticket.id}</h3>
          <span dir="ltr">
            {ticket.release} · {ticket.page}
          </span>
          <p className="whitespace-pre-wrap break-words" dir="auto">
            {ticket.message}
          </p>
          {image && (
            <>
              <Image
                unoptimized
                width={1024}
                height={768}
                style={{ width: "auto", height: "auto" }}
                alt={t(
                  "Learner-selected screenshot",
                  "Vom Lernenden gewählter Screenshot",
                )}
                className="max-w-full rounded-lg"
                src={"data:" + image.mime + ";base64," + image.base64}
              />
              <a
                download={
                  image.mime === "image/png"
                    ? "screenshot.png"
                    : "screenshot.jpg"
                }
                href={"data:" + image.mime + ";base64," + image.base64}
              >
                {t("Download screenshot", "Screenshot herunterladen")}
              </a>
            </>
          )}
          <label>
            {t("Status", "Status")}{" "}
            <select value={state} onChange={(e) => setState(e.target.value)}>
              <option value="new">{t("Received", "Eingegangen")}</option>
              <option value="in_progress">
                {t("Reviewing", "In Prüfung")}
              </option>
              <option value="resolved">{t("Resolved", "Erledigt")}</option>
            </select>
          </label>
          <label>
            {t("Reply to learner", "Antwort an Lernenden")}
            <textarea
              rows={4}
              maxLength={1500}
              className="w-full rounded border p-2"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => void change("update")}
          >
            {t("Save reply and status", "Antwort und Status speichern")}
          </button>
          {confirm ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void change("delete")}
              >
                {t("Confirm deletion", "Löschen bestätigen")}
              </button>
              <button type="button" onClick={() => setConfirm(false)}>
                {t("Cancel", "Abbrechen")}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirm(true)}>
              {t("Delete report", "Bericht löschen")}
            </button>
          )}
        </article>
      )}
    </section>
  );
}
