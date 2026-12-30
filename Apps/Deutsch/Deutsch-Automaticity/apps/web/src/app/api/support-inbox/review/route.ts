import { supportInboxReviewResponse } from "@automaticity/learning-core/support-inbox-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Sprachzuordnung erfolgt serverseitig, nicht aus Nutzereingaben.
export const GET = (request: Request) =>
  supportInboxReviewResponse(request, "de");
export const POST = (request: Request) =>
  supportInboxReviewResponse(request, "de");
