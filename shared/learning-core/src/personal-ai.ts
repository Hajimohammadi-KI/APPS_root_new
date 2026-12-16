// Only a random proof for this tab goes into sessionStorage, never the API key.
// The other half stays in a restricted HttpOnly cookie on the app's origin.
const slot = "learner-personal-session-v1";
export interface PersonalSession {
  proof: string;
  expires: number;
  remaining: number;
}
function active(): PersonalSession | null {
  if (!globalThis.isSecureContext) return null;
  try {
    const value = JSON.parse(
      sessionStorage.getItem(slot) ?? "null",
    ) as PersonalSession | null;
    if (
      !value ||
      !/^[a-f0-9]{64}$/u.test(value.proof) ||
      !Number.isSafeInteger(value.expires) ||
      !Number.isInteger(value.remaining) ||
      value.remaining < 0 ||
      value.remaining > 3
    )
      return null;
    if (value.expires <= Date.now()) {
      sessionStorage.removeItem(slot);
      return null;
    }
    return value;
  } catch {
    return null;
  }
}
function headers(proof: string) {
  return { "content-type": "application/json", "x-learner-session": proof };
}
function details(s: PersonalSession) {
  return { remaining: s.remaining, expires: s.expires };
}
function forget() {
  sessionStorage.removeItem(slot);
}
async function disconnect() {
  const session = active();
  forget();
  if (session)
    await fetch("/api/ai", {
      method: "DELETE",
      headers: headers(session.proof),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    }).catch(() => undefined);
}
async function connect(apiKey: string) {
  if (!globalThis.isSecureContext) throw Error("secure");
  if (!/^sk-[A-Za-z0-9_-]{20,300}$/u.test(apiKey)) throw Error("format");
  forget();
  const res = await fetch("/api/ai", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ apiKey }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("setup");
  const { proof, remaining, expires } = (await res.json()) as PersonalSession;
  sessionStorage.setItem(slot, JSON.stringify({ proof, remaining, expires }));
  const session = active();
  if (!session) throw Error("setup");
  try {
    const status = await check(session);
    if (!status.connected) throw Error("storage");
    return details(session);
  } catch {
    if (active()?.proof === session.proof) forget();
    throw Error("setup");
  }
}
async function check(session: PersonalSession) {
  const res = await fetch("/api/ai", {
    headers: headers(session.proof),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("unavailable");
  return (await res.json()) as { connected: boolean; remaining: number };
}
function info() {
  const session = active();
  return session ? details(session) : null;
}
async function refresh() {
  const session = active();
  if (!session) return null;
  const status = await check(session);
  if (active()?.proof !== session.proof) return info();
  if (!status.connected) {
    forget();
    return null;
  }
  return {
    expires: session.expires,
    remaining: Math.min(status.remaining, active()?.remaining ?? 0),
  };
}
let busy = false;
async function review(body: Record<string, unknown>, canSend: () => boolean) {
  const session = active();
  if (!session) return { reason: "personal_required" };
  if (!session.remaining) return { reason: "session_limit" };
  if (busy || !canSend()) return { reason: "disabled" };
  busy = true;
  try {
    const status = await check(session);
    if (!status.connected || active()?.proof !== session.proof)
      return { reason: "personal_required" };
    if (!status.remaining) return { reason: "session_limit" };
    if (!canSend()) return { reason: "disabled" };
    // Reserve one attempt before the network call. A timeout may already have incurred cost.
    session.remaining = Math.min(status.remaining, session.remaining) - 1;
    sessionStorage.setItem(slot, JSON.stringify(session));
    const result = await fetch("/api/ai", {
      method: "POST",
      headers: headers(session.proof),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ ...body, consent: true, personalRequest: true }),
    });
    if (active()?.proof !== session.proof || !canSend())
      return { reason: "disabled" };
    const data = (await result.json()) as {
      text?: string;
      model?: string;
      providerLabel?: string;
      reason?: string;
    };
    return result.ok ? data : { reason: data.reason || "unavailable" };
  } finally {
    busy = false;
  }
}
export const personalAI = Object.freeze({
  connect,
  disconnect,
  info,
  refresh,
  review,
});
