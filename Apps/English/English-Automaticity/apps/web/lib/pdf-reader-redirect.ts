import { pdfReaderTarget, pdfReaderAppOrigin } from "./pdf-reader-target";

export function redirectToPdfReader(
  request: Request,
  source: "english-notebook" | "english-pdf-reader",
) {
  const incoming = new URL(request.url);
  const origin = pdfReaderAppOrigin(request);
  const target = pdfReaderTarget(origin);
  incoming.searchParams.forEach((value, key) => {
    if (!["lang", "source", "return", "returnLabel"].includes(key))
      target.searchParams.set(key, value);
  });
  // The reader accepts absolute http(s) links. Resolve legitimate relative
  // English-app paths, but never forward a return link to another origin.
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
  target.searchParams.set("lang", "en");
  target.searchParams.set("source", source);
  target.searchParams.set("return", returnTo.href);
  target.searchParams.set("returnLabel", "Back to English Automaticity");
  return Response.redirect(target, 307);
}
