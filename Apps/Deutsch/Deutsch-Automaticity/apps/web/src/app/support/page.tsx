import { DeviceGuide } from "@/components/device-guide";
import marker from "../../../public/web-release.json";
import type { Metadata } from "next";
import Link from "next/link";

import { feedbackAddress } from "@automaticity/learning-core/feedback";

import { ContactFeedback } from "@/components/contact-feedback";
import { PageHeader } from "@/components/page-header";
import { SectionBox } from "@/components/ui/section-box";
import { SupportUsageGuide } from "@/components/support-usage-guide";

export const metadata: Metadata = {
  description:
    "Installations-, Offline-, Backup- und Auswertungshilfe für DeutschFlow.",
  title: "Support",
};

export default function SupportPage() {
  const contact = feedbackAddress();
  return (
    // AppShell stellt bereits das main-Landmark mit Sprunglink bereit.
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-8">
      <div className="mb-8">
        <Link
          className="text-sm text-primary hover:underline"
          href="/"
          prefetch={false}
        >
          ← Zurück zur Lern-App
        </Link>
      </div>

      <PageHeader
        description="Öffne diese Web-App auf Handy, Tablet oder Computer. Mit dem privaten Code auf der Startseite kannst du auf einem anderen Gerät weiterlernen."
        framed
        kicker="Schritt für Schritt lernen"
        title="Hilfe und Support"
      />

      <p className="my-4" dir="rtl" lang="fa">
        آزمایش رایگان برنامه ·{" "}
        <a className="font-semibold underline" href="#local-report">
          دانلود گزارش مشکل
        </a>
      </p>
      <SupportUsageGuide />
      <div id={contact ? "local-report" : undefined}>
        <ContactFeedback address={contact} release={marker.release} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <DeviceGuide language="de" />
        </div>

        <SectionBox title="Offline-Nutzung">
          Öffne die App nach jedem Update einmal online. Katalog, Übungen,
          Fortschritt und Einstellungen funktionieren lokal.
        </SectionBox>

        <SectionBox title="Fortschritt sichern">
          Nutze „Einstellungen → Lerndaten exportieren“, bevor du das Gerät
          wechselst, deinstallierst oder Browserdaten löschst.
        </SectionBox>

        <SectionBox
          footer={
            <Link
              className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
              href="/privacy"
              prefetch={false}
            >
              Datenschutzhinweis lesen →
            </Link>
          }
          title="Auswertungsprobleme"
        >
          Die öffentliche Web-App ermöglicht Übungen auf diesem Gerät.
          Online-Auswertungen benötigen einen separat eingerichteten Dienst.
        </SectionBox>
      </div>
    </div>
  );
}
