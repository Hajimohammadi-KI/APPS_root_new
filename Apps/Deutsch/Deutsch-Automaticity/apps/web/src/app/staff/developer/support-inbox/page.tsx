import { SupportInboxDashboard } from "@/components/support-inbox";
import Link from "next/link";
export default function SupportInboxPage() {
  return (
    <main style={{ maxWidth: 960, margin: "32px auto", padding: 24 }}>
      <Link href="/staff/developer">Zurück zu Entwicklerwerkzeugen</Link>
      <h1>Privates Support-Postfach</h1>
      <SupportInboxDashboard language="de" />
    </main>
  );
}
