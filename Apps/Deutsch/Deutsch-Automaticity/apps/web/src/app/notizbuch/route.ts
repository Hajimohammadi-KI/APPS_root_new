// Port 4332 is the shared PDF Studio readiness contract; the retired 4322 port breaks local handoffs.
const DEFAULT_PDF_READER_URL = "http://127.0.0.1:4332/";

export function GET(request: Request) {
  const incoming = new URL(request.url);
  const target = new URL(
    process.env.NEXT_PUBLIC_PDF_READER_URL ?? DEFAULT_PDF_READER_URL,
  );
  incoming.searchParams.forEach((value, key) => {
    if (!["lang", "source", "return", "returnLabel"].includes(key))
      target.searchParams.set(key, value);
  });

  // Preserve a legitimate app-relative return as an absolute reader link.
  // Never allow a caller to change the return origin or product identity.
  let returnTo = new URL("/", incoming.origin);
  const requestedReturn = incoming.searchParams.get("return");
  if (requestedReturn) {
    try {
      const candidate = new URL(requestedReturn, incoming.origin);
      if (
        candidate.origin === incoming.origin &&
        !candidate.username &&
        !candidate.password
      )
        returnTo = candidate;
    } catch {
      /* Invalid return link: use the app home. */
    }
  }
  target.searchParams.set("lang", "de");
  target.searchParams.set("source", "german-notebook");
  target.searchParams.set("return", returnTo.href);
  target.searchParams.set("returnLabel", "Zurück zu DeutschFlow");
  return Response.redirect(target, 307);
}
