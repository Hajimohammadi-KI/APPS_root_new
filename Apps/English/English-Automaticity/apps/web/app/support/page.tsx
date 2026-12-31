import { AppUpdateNotice } from "@/features/components/app-update-notice";
import { DeviceGuide } from "@/components/device-guide";
import marker from "../../public/web-release.json";
import type { Metadata } from "next";
import Link from "next/link";
import { feedbackAddress } from "@automaticity/learning-core/feedback";
import { ContactFeedback } from "@/features/components/contact-feedback";
import { SupportUsageGuide } from "@/features/components/support-usage-guide";

export const metadata: Metadata = {
  description:
    "Installation, offline use, backup, and evaluation help for English Automaticity.",
  title: "Support | English Automaticity",
};

export default function SupportPage() {
  const contact = feedbackAddress();
  return (
    <main className="legal-page">
      <div className="legal-shell">
        <Link className="legal-back" href="/" prefetch={false}>
          ← Back to learning app
        </Link>

        <header className="legal-hero legal-hero-support">
          <span className="legal-kicker">Learn one step at a time</span>
          <h1>Help and support</h1>
          <p>
            Open this web app on your phone, tablet, or computer. Your progress
            is saved in this browser. To continue on another device, use the
            private sync code on the home page.
          </p>
        </header>

        <p className="my-4" dir="rtl" lang="fa">
          آزمایش رایگان برنامه ·{" "}
          <a className="font-semibold underline" href="#local-report">
            دانلود گزارش مشکل
          </a>
        </p>
        <AppUpdateNotice />
        <SupportUsageGuide />
        <div id={contact ? "local-report" : undefined}>
          <ContactFeedback address={contact} release={marker.release} />
        </div>

        <div className="legal-grid">
          <div className="col-span-full min-w-0">
            <DeviceGuide language="en" />
          </div>

          <section className="legal-card">
            <h2>Offline use</h2>
            <p>
              Open the app once with internet access after each update.
              Catalogs, exercises, progress, settings, and supported audio
              recordings work locally. Full LanguageTool evaluation requires a
              configured online service.
            </p>
          </section>

          <section className="legal-card">
            <h2>Keep your progress</h2>
            <p>
              Use <strong>Settings → Export data</strong> before switching
              devices, uninstalling the app, or clearing browser data. Import
              the file on your new device.
            </p>
          </section>

          <section className="legal-card">
            <h2>Evaluation issues</h2>
            <p>
              The public web app supports practice on this device. Online
              assessment needs a separately configured service. Offline
              correction supports practice, but intentionally does not unlock a
              verified checkpoint.
            </p>
            <Link href="/privacy" prefetch={false}>Read privacy notice →</Link>
          </section>
        </div>
      </div>
    </main>
  );
}
