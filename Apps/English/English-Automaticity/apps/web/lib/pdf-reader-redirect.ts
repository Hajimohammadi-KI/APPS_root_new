import { pdfReaderTarget, pdfReaderAppOrigin, copyPdfHandoff, safePdfReturn } from "./pdf-reader-target";

export function redirectToPdfReader(
  request: Request,
  source: "english-notebook" | "english-pdf-reader",
) {
  const incoming = new URL(request.url);
  const origin = pdfReaderAppOrigin(request);
  const target = pdfReaderTarget(origin);
  copyPdfHandoff(incoming, target, origin);
  const returnTo = safePdfReturn(incoming.searchParams.get("return"), origin);
  target.searchParams.set("lang", "en");
  target.searchParams.set("source", source);
  target.searchParams.set("return", returnTo);
  target.searchParams.set("returnLabel", "Back to English Automaticity");
  return new Response(null, {
    status: 307,
    headers: { Location: target.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
