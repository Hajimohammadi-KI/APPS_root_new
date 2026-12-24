import { AppShell } from "@/features/app-shell";
import { AudioScreen } from "@/features/screens/audio-screen";

export default function LibraryPage() {
  return (
    <AppShell screen="library">
      <AudioScreen />
    </AppShell>
  );
}
