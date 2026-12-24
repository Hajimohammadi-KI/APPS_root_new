import { AppShell } from "@/features/app-shell";
import { IntegratedSkillsScreen } from "@/features/screens/integrated-skills-screen";

export default function IntegratedSkillsPage() {
  return (
    <AppShell screen="integrated-skills">
      <IntegratedSkillsScreen />
    </AppShell>
  );
}
