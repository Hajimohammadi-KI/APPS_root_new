import { writingPilotPage } from "@automaticity/learning-core/writing-pilot-server";

// Render only in a local pilot process with an explicit worker key.
export const runtime = "nodejs";
export const GET = (request: Request) => writingPilotPage(request, "de", false);
