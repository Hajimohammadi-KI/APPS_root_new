import { supportInboxResponse } from "@automaticity/learning-core/support-inbox-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Sprachzuordnung erfolgt serverseitig, nicht aus Nutzereingaben.
export const GET = (request: Request) => supportInboxResponse(request, "en");
export const POST = (request: Request) => supportInboxResponse(request, "en");
