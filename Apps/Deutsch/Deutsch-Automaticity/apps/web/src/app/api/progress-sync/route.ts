import { progressResponse } from "@automaticity/learning-core/progress-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (request: Request) => progressResponse(request, "de");
export const OPTIONS = POST;
