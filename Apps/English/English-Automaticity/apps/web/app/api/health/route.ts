import { configuredAssessmentEndpoint } from "@/lib/assessment-route";
// Keine Netzwerkanfrage und keine Aussage über die Erreichbarkeit des Anbieters.
export function GET() {
  const enabled = Boolean(
    configuredAssessmentEndpoint({
      enabled: process.env.ENABLE_WRITING_ASSESSMENT,
      endpoint: process.env.LANGUAGETOOL_URL,
    }),
  );
  return Response.json(
    {
      status: "ok",
      assessmentRoute: enabled ? "configured" : "disabled",
      provider: "not_checked",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
