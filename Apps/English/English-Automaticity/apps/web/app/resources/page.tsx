import { AppShell } from "@/features/app-shell";
import { ResourcesScreen } from "@/features/screens/resources-screen";

export default function ResourcesPage() {
  return (
    <AppShell screen="resources">
      <ResourcesScreen />
    </AppShell>
  );
}
