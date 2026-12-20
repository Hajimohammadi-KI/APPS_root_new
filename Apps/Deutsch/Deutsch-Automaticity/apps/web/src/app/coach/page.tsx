import { DailyCoach } from "@/components/daily-coach";
export const metadata = { title: "Tagescoach | DeutschFlow" };
export default function CoachPage() {
  return (
    <div>
      <DailyCoach language="de" />
    </div>
  );
}
