import {
  pdfReaderTarget,
  pdfReaderAppOrigin,
  copyPdfHandoff,
  safePdfReturn,
} from "../../lib/pdf-reader-target";

export function GET(request: Request) {
  const incoming = new URL(request.url);
  const origin = pdfReaderAppOrigin(request);
  const target = pdfReaderTarget(origin);
  copyPdfHandoff(incoming, target, origin);
  const returnTo = safePdfReturn(incoming.searchParams.get("return"), origin);
  target.searchParams.set("lang", "de");
  target.searchParams.set("source", "german-notebook");
  target.searchParams.set("return", returnTo);
  target.searchParams.set("returnLabel", "Zurück zu DeutschFlow");
  return new Response(null, {
    status: 307,
    headers: {
      Location: target.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
