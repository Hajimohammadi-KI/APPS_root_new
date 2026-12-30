import { RedTeamPanel } from "@/components/red-team-panel";
export const dynamic = "force-dynamic";
export default function RedTeamPage() {
  return (
    <main style={{ maxWidth: 960, margin: "32px auto", padding: 24 }}>
      <RedTeamPanel language="de" />
    </main>
  );
}
