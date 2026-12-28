import {
  writingAvailability,
  writingPilotResponse,
} from "@automaticity/learning-core/writing-pilot-server";

// The app fixes the language here, independently of any browser input.
export const runtime = "nodejs";
// Anonymous navigation only learns whether the local pilot is switched on.
export const GET = (request: Request) => writingAvailability(request, "de");
export const POST = (request: Request) => writingPilotResponse(request, "de");
