import { pdfReaderTarget, pdfReaderAppOrigin } from "../../lib/pdf-reader-target";

export function GET(request: Request) {
  const incoming = new URL(request.url);
  const origin = pdfReaderAppOrigin(request);
  const target = pdfReaderTarget(origin);
  incoming.searchParams.forEach((value, key) => {
    if (!["lang", "source", "return", "returnLabel"].includes(key))
      target.searchParams.set(key, value);
  });

  // Preserve a legitimate app-relative return as an absolute reader link.
  // Never allow a caller to change the return origin or product identity.
  let returnTo = new URL("/", origin);
  const requestedReturn = incoming.searchParams.get("return");
  if (requestedReturn) {
    try {
      const candidate = new URL(requestedReturn, origin);
      if (
        candidate.origin === origin &&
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
