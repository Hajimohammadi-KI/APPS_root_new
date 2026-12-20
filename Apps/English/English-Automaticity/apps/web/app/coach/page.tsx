import { DailyCoach } from "@/components/daily-coach";
export const metadata = { title: "Daily coach | English Automaticity" };
export default function CoachPage() {
  return (
    <main id="main-content">
      <DailyCoach language="en" />
    </main>
  );
}
