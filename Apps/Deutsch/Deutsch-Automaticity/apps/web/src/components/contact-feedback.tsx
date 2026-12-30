"use client";

import * as React from "react";
import { SupportInboxSubmit } from "@/components/support-inbox";
import { useSupportFragment } from "@/components/use-support-fragment";
import { Copy, Download, Mail } from "lucide-react";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MESSAGE_LIMIT,
  type FeedbackCategory,
  feedbackCategoryLabel,
  feedbackEmail,
  localFeedbackReport,
  makeFeedbackZip,
  prepareFeedbackScreenshot,
  feedbackReportWithAttachment,
} from "@automaticity/learning-core/feedback";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const problems = {
  empty: "Schreibe zuerst dein Feedback.",
  too_long: `Bitte bleibe unter ${FEEDBACK_MESSAGE_LIMIT} Zeichen.`,
  unavailable: "Kontakt ist gerade nicht verfügbar.",
} as const;

/** The page the learner came from on this site, never another site's address. */
function previousPage(): string {
  if (typeof window === "undefined") return "/support";
  try {
    const from = new URL(document.referrer);
    if (from.origin === location.origin) return from.pathname;
  } catch {
    // No referrer.
  }
  return location.pathname;
}

/** Download works without an account, email client or network access. */
export function ContactFeedback({
  address,
  release,
}: {
  readonly address: string | null;
  readonly release: string;
}) {
  const [category, setCategory] = React.useState<FeedbackCategory>("bug");
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [screenshot, setScreenshot] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [processing, setProcessing] = React.useState(false);
  const selected = React.useRef(0);
  React.useEffect(() => {
    if (!screenshot) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(screenshot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [screenshot]);
  React.useEffect(
    () => () => {
      selected.current += 1;
    },
    [],
  );
  const canSend = Boolean(message.trim() || screenshot) && !processing;
  async function chooseImage(file: File | undefined) {
    const current = ++selected.current;
    setScreenshot(null);
    setStatus("");
    if (!file) {
      setProcessing(false);
      return;
    }
    setProcessing(true);
    try {
      const prepared = await prepareFeedbackScreenshot(file);
      if (current === selected.current) setScreenshot(prepared);
    } catch {
      if (current === selected.current)
        setStatus(
          "Bild konnte nicht vorbereitet werden. Wähle einen gültigen Screenshot unter 8 MB.",
        );
    } finally {
      if (current === selected.current) setProcessing(false);
    }
  }
  function reportText() {
    const text =
      message.trim() ||
      (screenshot ? "Keine Textnachricht; nur Screenshot." : "");
    const report = localFeedbackReport({
      app: "de",
      category,
      message: text,
      release,
    });
    return report
      ? feedbackReportWithAttachment(report, !!screenshot, "de")
      : null;
  }
  // Nur nach bewusstem Klick werden Dateien an das Teilen-Menü übergeben.
  async function shareReport() {
    const report = reportText();
    if (!report || processing) return setStatus(problems.empty);
    const files = [
      new File(["\uFEFF", report], "DeutschFlow-feedback.txt", {
        type: "text/plain;charset=utf-8",
      }),
      ...(screenshot ? [screenshot] : []),
    ];
    if (!navigator.share || !navigator.canShare?.({ files }))
      return setStatus(
        "Dateifreigabe hier nicht verfügbar. Lade den Bericht herunter und hänge ihn selbst an.",
      );
    try {
      await navigator.share({ files });
      setStatus(
        "Der Bericht wurde an das Teilen-Menü des Geräts übergeben. Wähle selbst den Empfänger.",
      );
    } catch {
      setStatus("Teilen abgebrochen. Es wurde kein Versand bestätigt.");
    }
  }

  // Resolve direct and in-page support links after the usage guide loads.
  useSupportFragment();
  async function download() {
    const report = reportText();
    if (!report || processing) return setStatus(problems.empty);
    try {
      const snapshot = screenshot;
      const blob = snapshot
        ? new Blob(
            [
              makeFeedbackZip(
                report,
                new Uint8Array(await snapshot.arrayBuffer()),
                snapshot.type === "image/png" ? "png" : "jpg",
              ).buffer as ArrayBuffer,
            ],
            { type: "application/zip" },
          )
        : new Blob(["\uFEFF", report], { type: "text/plain;charset=utf-8" });
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "DeutschFlow-feedback." + (snapshot ? "zip" : "txt");
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 30000);
      }
      setStatus("Prüfe deine Downloads. Es wurde nichts gesendet.");
    } catch {
      setStatus("Download nicht möglich. Dein Text ist weiterhin da.");
    }
  }

  const compose = () =>
    feedbackEmail(
      {
        app: "de",
        release,
        page: previousPage(),
        category,
        message:
          message.trim() ||
          (screenshot ? "Keine Textnachricht; nur Screenshot." : ""),
      },
      address ?? "",
    );

  const openEmail = () => {
    const email = compose();
    if (!email.ok) {
      setStatus(problems[email.reason]);
      return;
    }
    setStatus(
      "Deine E-Mail-App sollte sich mit dieser Nachricht öffnen. Gesendet wird erst, wenn du dort auf Senden tippst.",
    );
    location.href = email.href;
  };

  const copyMessage = async () => {
    const email = compose();
    if (!email.ok) {
      setStatus(problems[email.reason]);
      return;
    }
    try {
      await navigator.clipboard.writeText(
        `An: ${email.address}\nBetreff: ${email.subject}\n\n${email.body}`,
      );
      setStatus(`Kopiert. Füge es in eine E-Mail an ${email.address} ein.`);
    } catch {
      setStatus(
        `Kopieren ist hier blockiert. Bitte schreibe an ${email.address}.`,
      );
    }
  };

  return (
    <section
      aria-labelledby="contact-title"
      className="mt-4 rounded-2xl border bg-card p-5 shadow-sm"
      id={address ? "contact" : "local-report"}
    >
      {/* Leave room for the sticky app header and focus the heading, never the editor. */}
      <h2
        className="text-lg font-semibold"
        id="contact-title"
        tabIndex={-1}
        style={{ scrollMarginBlockStart: "6rem" }}
      >
        {address ? "Kontakt" : "Rückmeldung als Datei speichern"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {address ? (
          <>
            Hast du einen Fehler, eine falsche Lösung oder etwas Unklares
            gefunden? Schreib uns. Deine E-Mail-App öffnet sich mit deiner
            Nachricht, damit wir dir antworten können. Bitte keine Passwörter
            oder Dinge angeben, die du nicht teilen möchtest.
          </>
        ) : (
          "Speichere oder teile einen Textbericht, einen Screenshot oder beides. Nichts wird automatisch gesendet. Lass persönliche Angaben, Passwörter und API-Schlüssel weg."
        )}
      </p>
      <p dir="rtl" lang="fa" className="mt-2 text-sm">
        فقط متن گزارش، موضوع، نام و نسخهٔ برنامه در فایل ذخیره می‌شود. دانلود
        چیزی ارسال نمی‌کند. مشخصات شخصی، رمز یا کلید API را ننویس.
      </p>
      <form
        className="mt-4 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void download();
        }}
      >
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="contact-category">
            Worum geht es?
          </label>
          {/* Reserve one full text line and a compact arrow. The global
              desktop padding used to clip the chosen category on phones. */}
          <select
            className="w-full rounded-lg border border-input bg-transparent outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            style={{
              minHeight: "3rem",
              height: "auto",
              padding: "0.5rem 1.65rem 0.5rem 0.6rem",
              backgroundPosition: "right 0.6rem center",
              fontSize: "1rem",
            }}
            id="contact-category"
            onChange={(event) => {
              setCategory(event.target.value as FeedbackCategory);
              setStatus("");
            }}
            value={category}
          >
            {FEEDBACK_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {feedbackCategoryLabel("de", value)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium" htmlFor="contact-message">
            Dein Feedback
          </label>
          <Textarea
            id="contact-message"
            dir="auto"
            autoComplete="off"
            maxLength={FEEDBACK_MESSAGE_LIMIT}
            onChange={(event) => {
              setMessage(event.target.value);
              setStatus("");
            }}
            rows={6}
            value={message}
          />
          <span className="text-xs text-muted-foreground">
            {message.length} / {FEEDBACK_MESSAGE_LIMIT}
          </span>
        </div>
        <div className="grid gap-2">
          <label htmlFor="contact-screenshot" className="text-sm font-medium">
            Optionaler Screenshot (PNG, JPEG oder WebP, max. 8 MB)
          </label>
          <p className="text-xs text-muted-foreground">
            Wähle ein Bild nur, wenn du es teilen möchtest. Schneide Namen,
            E-Mail-Adressen, Passwörter und andere private Informationen ab. Das
            Bild wird lokal ohne Metadaten vorbereitet.
          </p>
          <p dir="rtl" lang="fa" className="text-xs">
            می‌توانی متن، عکس یا هر دو را گزارش کنی. پیش از اشتراک‌گذاری،
            اطلاعات شخصی را از تصویر حذف کن. چیزی خودکار ارسال نمی‌شود.
          </p>
          <input
            id="contact-screenshot"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="max-w-full text-sm"
            disabled={processing}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void chooseImage(file);
            }}
          />
          {processing && <p role="status">Screenshot wird vorbereitet…</p>}
          {preview && (
            <div className="grid gap-2">
              {/* Lokale Objekt-URL; kein externer Bilddienst. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Screenshot-Vorschau"
                className="max-h-64 max-w-full rounded-lg object-contain"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  selected.current++;
                  setScreenshot(null);
                  setStatus("");
                }}
              >
                Screenshot entfernen
              </Button>
            </div>
          )}
          {address && screenshot && (
            <p className="text-xs">
              Füge die heruntergeladene ZIP-Datei deiner E-Mail bei, wenn du ein
              Bild teilen möchtest.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" id="download-feedback" disabled={!canSend}>
            <Download aria-hidden className="size-4" />
            {screenshot ? "Bericht speichern (ZIP)" : "Bericht speichern"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canSend}
            onClick={() => void shareReport()}
          >
            Bericht teilen
          </Button>
          {address && (
            <>
              <Button type="button" onClick={openEmail}>
                <Mail aria-hidden className="size-4" />
                E-Mail schreiben
              </Button>
              <Button
                onClick={() => void copyMessage()}
                type="button"
                variant="outline"
              >
                <Copy aria-hidden className="size-4" />
                Nachricht kopieren
              </Button>
            </>
          )}
        </div>
        {address && (
          <p className="text-sm">
            Oder schreibe an{" "}
            <a
              className="text-primary hover:underline"
              href={`mailto:${address}`}
            >
              {address}
            </a>
            .
          </p>
        )}
        <p aria-live="polite" className="text-sm font-medium" role="status">
          {status}
        </p>
      </form>
      <SupportInboxSubmit
        language="de"
        category={category}
        message={message}
        screenshot={screenshot}
        processing={processing}
        release={release}
        page={previousPage}
      />
    </section>
  );
}
