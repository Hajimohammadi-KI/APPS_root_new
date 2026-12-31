import { SyncRuntime } from "@/components/sync-runtime";
// Capture the first browser offer before the client component tree hydrates.
import { installBootstrap } from "@/components/install-bootstrap";
import { homeStartupBootstrap } from "@/components/home-startup";
import { SupportDisplay } from "@/components/learning-support";
import { LearningRecoveryBoundary } from "@/features/components/learning-recovery-boundary";
import type { Metadata, Viewport } from "next";
import { AppStoreProvider } from "@/features/store/app-store";
import { StandaloneLearningHeader } from "@/components/standalone-learning-header";
import { ContextualHoverHelp } from "@/features/components/contextual-hover-help";
import { GlobalReadingRuler } from "@/features/components/global-reading-ruler";
import { DeepLSelectionTranslator } from "@/features/components/deepl-selection-translator";
import { PersianStandaloneGuide } from "@/features/components/persian-standalone-guide";
import { GuardedNudge } from "@/features/adherence/guarded-nudge";
import "./globals.css";
import {
  StaffAccessProvider,
  StaffWorkspaceBar,
} from "@/components/staff-access";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ??
      "https://english-automaticity-learn.vercel.app",
  ),
  applicationName: "English Automaticity",
  description:
    "Offline-capable English training for grammar, speaking, correction, transfer, and spaced review.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "English Automaticity",
  },
  formatDetection: {
    telephone: false,
  },
  manifest: "/manifest.webmanifest",
  title: "English Automaticity",
  openGraph: {
    description:
      "Build automatic English grammar through guided production, correction, repair, transfer, and spaced review.",
    title: "English Grammar Automaticity",
    type: "website",
  },
  icons: {
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    icon: "/icons/automaticity.svg",
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#075f54",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // Keep the English application LTR at the document boundary; Persian
    // learning aids opt into RTL only on their own scoped containers.
    <html lang="en" dir="ltr">
      <head>
        {/* Only hold the event. The learner explicitly opens the native dialog. */}
        <script id="install-offer">{installBootstrap}</script>
        <script id="home-startup">{homeStartupBootstrap}</script>
      </head>
      <body>
        <LearningRecoveryBoundary>
          <AppStoreProvider>
            <StaffAccessProvider language="en">
              <SyncRuntime language="en" />
              <SupportDisplay language="en" />
              <StaffWorkspaceBar />
              <StandaloneLearningHeader />
              {children}
              <PersianStandaloneGuide />
              <GlobalReadingRuler />
              <ContextualHoverHelp />
              <DeepLSelectionTranslator />
              <GuardedNudge />
            </StaffAccessProvider>
          </AppStoreProvider>
        </LearningRecoveryBoundary>
      </body>
    </html>
  );
}
