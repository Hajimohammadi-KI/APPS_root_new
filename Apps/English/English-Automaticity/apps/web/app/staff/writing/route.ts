import { writingPilotPage } from "@automaticity/learning-core/writing-pilot-server";

// Render only in a local pilot process and recheck the signed teacher session.
export const runtime = "nodejs";
export const GET = (request: Request) => writingPilotPage(request, "en", true);
