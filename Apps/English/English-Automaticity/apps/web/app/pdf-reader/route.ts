import { redirectToPdfReader } from "../../lib/pdf-reader-redirect";

export function GET(request: Request) {
  return redirectToPdfReader(request, "english-pdf-reader");
}
