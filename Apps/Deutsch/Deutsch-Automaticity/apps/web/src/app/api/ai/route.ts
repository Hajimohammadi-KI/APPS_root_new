import {
  handleTutorFeedback,
  readTutorStatus,
} from "@automaticity/learning-core/ai-tutor-server";
import {
  centralHeaders,
  centralStudyAppUrl,
  centralStudyConfiguredForRuntime,
} from "@/lib/central-study";
import { rateLimit } from "@/lib/rate-limit";

function options() {
  return {
    language: "de" as const,
    centralUrl: centralStudyAppUrl(),
    configured: centralStudyConfiguredForRuntime(),
    centralHeaders,
  };
}

export async function GET(): Promise<Response> {
  return readTutorStatus(options());
}

export async function POST(request: Request): Promise<Response> {
  const limited = rateLimit(request, {
    scope: "ai",
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;
  return handleTutorFeedback(request, options());
}
