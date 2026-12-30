import { supportInboxNotificationsResponse } from "@automaticity/learning-core/support-inbox-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Dieser Zugang liefert nur Metadaten an den privaten Benachrichtigungsdienst.
export const GET = (request: Request) =>
  supportInboxNotificationsResponse(request, "de");
