import { AppShell, ProgressScreen } from "@/features/app-shell";
import { AutomaticityScreen } from "@/features/screens/automaticity-screen";

export default function ProgressPage() {
  return (
    <AppShell screen="progress">
      <ProgressScreen>
        <AutomaticityScreen headingLevel={2} />
      </ProgressScreen>
    </AppShell>
  );
}
