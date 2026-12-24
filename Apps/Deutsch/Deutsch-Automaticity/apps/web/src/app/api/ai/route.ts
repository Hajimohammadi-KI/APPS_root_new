import { personalTutor } from "@automaticity/learning-core/personal-tutor";
import { rateLimit } from "@/lib/rate-limit";

function route(request: Request) {
  if (request.method === "POST" || request.method === "PUT") {
    const limited = rateLimit(request, {
      scope: "ai",
      limit: 20,
      windowMs: 60000,
    });
    if (limited) return limited;
  }
  return personalTutor(request, "de");
}
export { route as GET, route as PUT, route as POST, route as DELETE };
