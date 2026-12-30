import { staffPasswordResponse } from "@automaticity/learning-core/staff-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Passwortänderung ausschließlich für das angemeldete persönliche Konto.
export const POST = (request: Request) => staffPasswordResponse(request);
