import { SyncRuntime } from "@/components/sync-runtime";
// Capture the first browser offer before the client component tree hydrates.
import { installBootstrap } from "@/components/install-bootstrap";
import { homeStartupBootstrap } from "@/components/home-startup";
import { SupportDisplay } from "@/components/learning-support";
import { LearningRecoveryBoundary } from "@/features/settings/learning-recovery-boundary";
import type { Metadata, Viewport } from "next";

import "./globals.css";

import { AppShell } from "@/components/app-shell";
import { Providers } from "@/components/providers";
import { DeepLSelectionTranslator } from "@/components/deepl-selection-translator";
import { GuardedNudge } from "@/features/adherence/guarded-nudge";
import {
  StaffAccessProvider,
  StaffWorkspaceBar,
} from "@/components/staff-access";

export const metadata: Metadata = {
  title: {
    default: "DeutschFlow",
    template: "%s · DeutschFlow",
  },
  description:
    "Deutsche Grammatik gezielt abrufen, anwenden und automatisieren.",
  applicationName: "DeutschFlow",
  appleWebApp: {
    capable: true,
    title: "DeutschFlow",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      {
        url: "/icons/deutschflow.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#075f54",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Keep the German application LTR at the document boundary; Persian
    // learning aids opt into RTL only on their own scoped containers.
    <html lang="de" dir="ltr">
      <head>
        {/* Only hold the event. The learner explicitly opens the native dialog. */}
        <script id="install-offer">{installBootstrap}</script>
        <script id="home-startup">{homeStartupBootstrap}</script>
      </head>
      <body>
        <LearningRecoveryBoundary>
          <Providers>
            <StaffAccessProvider language="de">
              <SyncRuntime language="de" />
              <SupportDisplay language="de" />
              <StaffWorkspaceBar />
              <AppShell>{children}</AppShell>
              <DeepLSelectionTranslator />
              <GuardedNudge />
            </StaffAccessProvider>
          </Providers>
        </LearningRecoveryBoundary>
      </body>
    </html>
  );
}
