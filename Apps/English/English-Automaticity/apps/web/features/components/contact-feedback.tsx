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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const problems = {
  empty: "Write your feedback first.",
  too_long: `Please keep your message under ${FEEDBACK_MESSAGE_LIMIT} characters.`,
  unavailable: "Contact is not available right now.",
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
      app: "en",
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
      link.download = "English-Automaticity-feedback.txt";
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 30000);
      }
      setStatus("Check your downloads. Nothing was sent.");
    } catch {
      setStatus("Download unavailable. Your message is still here to copy.");
    }
  }

  const compose = () =>
    feedbackEmail(
      {
        app: "en",
        release,
        page: previousPage(),
        category,
        message,
      },
      address ?? "",
    );

  const openEmail = () => {
    const email = compose();
    if (!email.ok) return setStatus(problems[email.reason]);
    setStatus(
      "Your email app should open with this message. Nothing is sent until you press Send there.",
    );
    location.href = email.href;
  };

  const copyMessage = async () => {
    const email = compose();
    if (!email.ok) return setStatus(problems[email.reason]);
    try {
      await navigator.clipboard.writeText(
        `To: ${email.address}\nSubject: ${email.subject}\n\n${email.body}`,
      );
      setStatus(`Copied. Paste it into an email to ${email.address}.`);
    } catch {
      setStatus(`Copying is blocked here. Please write to ${email.address}.`);
    }
  };

  return (
    <section
      aria-labelledby="contact-title"
      className="legal-card legal-contact"
      id={address ? "contact" : "local-report"}
    >
      {/* Leave room for the sticky app header and focus the heading, never the editor. */}
      <h2
        id="contact-title"
        tabIndex={-1}
        style={{ scrollMarginBlockStart: "6rem" }}
      >
        {address ? "Contact us" : "Save a feedback report"}
      </h2>
      <p>
        {address ? (
          <>
            Found a mistake, a wrong answer key or something confusing? Tell us.
            Your email app opens with your message, so we can reply to you.
            Please do not include passwords or anything you do not want to
            share.
          </>
        ) : (
          "Save a text file with your message, category, app name and version. Nothing is sent. Leave out personal details, passwords and API keys."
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
          <Label htmlFor="contact-category">What is it about?</Label>
          <Select
            id="contact-category"
            onChange={(event) => {
              setCategory(event.target.value as FeedbackCategory);
              setStatus("");
            }}
            value={category}
          >
            {FEEDBACK_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {feedbackCategoryLabel("en", value)}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="contact-message">Your feedback</Label>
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
            Download report
          </Button>
          {address && (
            <>
              <Button type="button" onClick={openEmail}>
                <Mail aria-hidden className="size-4" />
                Write email
              </Button>
              <Button
                onClick={() => void copyMessage()}
                type="button"
                variant="outline"
              >
                <Copy aria-hidden className="size-4" />
                Copy message
              </Button>
            </>
          )}
        </div>
        {address && (
          <p className="text-sm">
            Or write to <a href={`mailto:${address}`}>{address}</a>.
          </p>
        )}
        <p aria-live="polite" className="text-sm font-semibold" role="status">
          {status}
        </p>
      </form>
    </section>
  );
}
