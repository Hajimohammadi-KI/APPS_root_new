"use client";

import * as React from "react";
import { useSupportFragment } from "@/components/use-support-fragment";
import { Copy, Download, Mail } from "lucide-react";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MESSAGE_LIMIT,
  type FeedbackCategory,
  feedbackCategoryLabel,
  feedbackEmail,
  localFeedbackReport,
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
  // Resolve direct and in-page support links after the usage guide loads.
  useSupportFragment();
  function download() {
    const report = localFeedbackReport({
      app: "de",
      category,
      message,
      release,
    });
    if (!report) return setStatus(problems.empty);
    try {
      const href = URL.createObjectURL(
        new Blob(["\uFEFF", report], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = href;
      link.download = "DeutschFlow-feedback.txt";
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 30000);
      }
      setStatus("Prüfe deine Downloads. Es wurde nichts gesendet.");
    } catch {
      setStatus(
        "Download nicht möglich. Du kannst deinen Text weiterhin kopieren.",
      );
    }
  }

  const compose = () =>
    feedbackEmail(
      { app: "de", release, page: previousPage(), category, message },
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
          "Die Textdatei enthält deine Nachricht, Kategorie, App und Version. Es wird nichts gesendet. Lass persönliche Angaben, Passwörter und API-Schlüssel weg."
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
          download();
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
        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            id="download-feedback"
            disabled={!message.trim()}
          >
            <Download aria-hidden className="size-4" />
            Bericht speichern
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
    </section>
  );
}
