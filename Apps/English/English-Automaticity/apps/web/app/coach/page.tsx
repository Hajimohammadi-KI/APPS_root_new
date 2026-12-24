import { DailyCoach } from "@/components/daily-coach";
import { AppUpdateNotice } from "@/features/components/app-update-notice";
export const metadata = { title: "Daily coach | English Automaticity" };
export default function CoachPage() {
  return (
    <main id="main-content">
      <AppUpdateNotice />
      <DailyCoach language="en" />
    </main>
  );
}
