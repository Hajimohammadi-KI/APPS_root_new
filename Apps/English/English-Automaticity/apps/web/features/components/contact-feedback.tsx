"use client";
import Image from "next/image";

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
    if (!screenshot) { setPreview(null); return; }
    const url = URL.createObjectURL(screenshot);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [screenshot]);
  React.useEffect(() => () => { selected.current += 1; }, []);
  const canSend = Boolean(message.trim() || screenshot) && !processing;
  async function chooseImage(file: File | undefined) {
    const current = ++selected.current;
    setScreenshot(null); setStatus("");
    if (!file) { setProcessing(false); return; }
    setProcessing(true);
    try {
      const prepared = await prepareFeedbackScreenshot(file);
      if (current === selected.current) setScreenshot(prepared);
    } catch { if (current === selected.current) setStatus("This image could not be prepared. Choose a valid screenshot under 8 MB."); }
    finally { if (current === selected.current) setProcessing(false); }
  }
  function reportText() {
    const text = message.trim() || (screenshot ? "No written message; screenshot only." : "");
    const report = localFeedbackReport({ app: "en", category, message: text, release });
    return report ? feedbackReportWithAttachment(report, !!screenshot, "en") : null;
  }
  // Nur nach bewusstem Klick werden Dateien an das Teilen-Menü übergeben.
  async function shareReport() {
    const report = reportText();
    if (!report || processing) return setStatus(problems.empty);
    const files = [new File(["\uFEFF", report], "English-Automaticity-feedback.txt", { type: "text/plain;charset=utf-8" }), ...(screenshot ? [screenshot] : [])];
    if (!navigator.share || !navigator.canShare?.({ files })) return setStatus("File sharing is not available here. Download the report and attach it yourself.");
    try { await navigator.share({ files }); setStatus("The report was handed to your device’s sharing menu. Choose the recipient yourself."); }
    catch { setStatus("Sharing canceled. Nothing was confirmed as sent."); }
  }

  // Resolve direct and in-page support links after the usage guide loads.
  useSupportFragment();
  async function download() {
    const report = reportText();
    if (!report || processing) return setStatus(problems.empty);
    try {
      const snapshot = screenshot;
      const blob = snapshot
        ? new Blob([makeFeedbackZip(report, new Uint8Array(await snapshot.arrayBuffer()), snapshot.type === "image/png" ? "png" : "jpg").buffer as ArrayBuffer], { type: "application/zip" })
        : new Blob(["\uFEFF", report], { type: "text/plain;charset=utf-8" });
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = "English-Automaticity-feedback." + (snapshot ? "zip" : "txt");
      document.body.append(link);
      try { link.click(); }
      finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(href), 30000); }
      setStatus("Check your downloads. Nothing was sent.");
    } catch { setStatus("Download unavailable. Your message is still here to copy."); }
  }

  const compose = () =>
    feedbackEmail(
      {
        app: "en",
        release,
        page: previousPage(),
        category,
        message: message.trim() || (screenshot ? "No written message; screenshot only." : ""),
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
          "Save or share a text report, screenshot, or both. Nothing is sent automatically. Leave out personal details, passwords and API keys."
        )}
      </p>
      <p dir="rtl" lang="fa" className="mt-2 text-sm">
        فقط متن گزارش، موضوع، نام و نسخهٔ برنامه در فایل ذخیره می‌شود. دانلود
        چیزی ارسال نمی‌کند. مشخصات شخصی، رمز یا کلید API را ننویس.
      </p>
      <form
        className="contact-report-form mt-4 grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void download();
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
        <div className="grid gap-2">
          <label htmlFor="contact-screenshot" className="text-sm font-medium">Optional screenshot (PNG, JPEG or WebP, max. 8 MB)</label>
          <p className="text-xs text-muted-foreground">Choose an image only if you want to share it. Crop out names, emails, passwords and other private information. The image is prepared locally, with metadata removed.</p>
          <p dir="rtl" lang="fa" className="text-xs">می‌توانی متن، عکس یا هر دو را گزارش کنی. پیش از اشتراک‌گذاری، اطلاعات شخصی را از تصویر حذف کن. چیزی خودکار ارسال نمی‌شود.</p>
          <input id="contact-screenshot" type="file" accept="image/png,image/jpeg,image/webp" className="max-w-full text-sm" disabled={processing} onChange={(event) => {const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void chooseImage(file);}} />
          {processing && <p role="status">Preparing screenshot…</p>}
          {preview && <div className="grid gap-2">
            {/* Lokale Objekt-URL; kein externer Bilddienst. */}
            <Image unoptimized width={1024} height={768} style={{width:"auto",height:"auto"}} src={preview} alt="Screenshot preview" className="max-h-64 max-w-full rounded-lg object-contain" />
            <Button type="button" variant="outline" onClick={() => {selected.current++; setScreenshot(null); setStatus("");}}>Remove screenshot</Button>
          </div>}
          {address && screenshot && <p className="text-xs">Attach the downloaded ZIP to your email if you include an image.</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            id="download-feedback"
            disabled={!canSend}
          >
            <Download aria-hidden className="size-4" />
            {screenshot ? "Download report (ZIP)" : "Download report"}
          </Button>
          <Button type="button" variant="outline" disabled={!canSend} onClick={() => void shareReport()}>Share report</Button>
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
      <SupportInboxSubmit language="en" category={category} message={message} screenshot={screenshot} processing={processing} release={release} page={previousPage} />
    </section>
  );
}
