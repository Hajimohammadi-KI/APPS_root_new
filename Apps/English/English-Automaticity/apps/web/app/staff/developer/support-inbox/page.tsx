import { SupportInboxDashboard } from "@/components/support-inbox";
import Link from "next/link";
export default function SupportInboxPage(){return <main style={{maxWidth:960,margin:"32px auto",padding:24}}><Link href="/staff/developer">Back to developer tools</Link><h1>Private support inbox</h1><SupportInboxDashboard language="en" /></main>}
