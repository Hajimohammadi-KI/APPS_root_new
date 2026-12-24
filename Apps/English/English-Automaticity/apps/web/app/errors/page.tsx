import { AppShell } from "@/features/app-shell";
import { ErrorsScreen } from "@/features/screens/errors-screen";

export default function ErrorsPage() {
  return (
    <AppShell screen="errors">
      <ErrorsScreen />
    </AppShell>
  );
}
