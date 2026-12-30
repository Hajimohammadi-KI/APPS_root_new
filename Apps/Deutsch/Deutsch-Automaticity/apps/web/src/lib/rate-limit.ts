/**
 * Small fixed-window request limiter for the server routes that call paid or
 * public services (roadmap R90). State lives in process memory, so on a
 * serverless host each instance counts separately; the limiter bounds abuse
 * per instance and is not a billing guarantee.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;
let earliestReset = Infinity;

export interface RateLimitRule {
  scope: string;
  limit: number;
  windowMs: number;
}

export function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return (first || request.headers.get("x-real-ip")?.trim() || "local").slice(
    0,
    128,
  );
}

// Bei Kapazitaetsgrenze nur abgelaufene Fenster entfernen; aktive
// Zaehler nie verdraengen. Vor Ablauf des fruehesten Fensters kein Scan.
function sweep(now: number) {
  if (buckets.size < MAX_BUCKETS || now < earliestReset) return;
  earliestReset = Infinity;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
    else earliestReset = Math.min(earliestReset, bucket.resetAt);
  }
}

function tooMany(retryAfter: number) {
  return Response.json(
    {
      message:
        "Zu viele Anfragen. Bitte warte einen Moment und versuche es erneut.",
    },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(retryAfter),
      },
    },
  );
}

/** Returns a 429 response when the client exceeded the rule, otherwise null. */
export function rateLimit(
  request: Request,
  rule: RateLimitRule,
  now = Date.now(),
) {
  sweep(now);
  const key = `${rule.scope}:${clientKey(request)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && buckets.size >= MAX_BUCKETS)
      return tooMany(Math.max(1, Math.ceil((earliestReset - now) / 1000)));
    const resetAt = now + rule.windowMs;
    earliestReset = Math.min(earliestReset, resetAt);
    buckets.set(key, { count: 1, resetAt });
    return null;
  }
  bucket.count += 1;
  if (bucket.count <= rule.limit) return null;
  return tooMany(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)));
}

export function resetRateLimits() {
  buckets.clear();
  earliestReset = Infinity;
}
