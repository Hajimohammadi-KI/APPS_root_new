import { redTeamResponse } from "@automaticity/learning-core/red-team-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Zugriff und Speicherung werden ausschließlich serverseitig geprüft.
export const GET = (request: Request) => redTeamResponse(request);
export const POST = (request: Request) => redTeamResponse(request);
