import {
  configuredAssessmentEndpoint,
  handleAssessmentRequest,
} from "@/lib/assessment-route";

export async function POST(request: Request) {
  return handleAssessmentRequest(
    request,
    configuredAssessmentEndpoint({
      enabled: process.env.ENABLE_WRITING_ASSESSMENT,
      endpoint: process.env.LANGUAGETOOL_URL,
    }),
  );
}
