import { afterEach, describe, expect, test } from "bun:test";

import { GET as openNotebook } from "../app/notebook/route";
import { GET as openPdfReader } from "../app/pdf-reader/route";
import { pdfReaderHrefForResource } from "./pdf-reader-link";

function requiredUrl(value: string | null | undefined) {
  if (!value) throw new Error("Missing reader URL");
  return new URL(value);
}

const originalReaderUrl = process.env.NEXT_PUBLIC_PDF_READER_URL;

afterEach(() => {
  if (originalReaderUrl === undefined) {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  } else {
    process.env.NEXT_PUBLIC_PDF_READER_URL = originalReaderUrl;
  }
});

describe("shared PDF reader links", () => {
  test("notebook hands off with a visible return destination", () => {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
    const response = openNotebook(
      new Request("https://english.example/notebook?activity=5"),
    );
    const location = requiredUrl(response.headers.get("location") ?? "");

    expect(location.origin).toBe("https://research-pdf-studio.vercel.app");
    expect(location.searchParams.get("return")).toBe(
      "https://english.example/",
    );
    expect(location.searchParams.get("returnLabel")).toBe(
      "Back to English Automaticity",
    );
  });

  test("sends an exact Drive PDF to the shared reader", () => {
    const href = pdfReaderHrefForResource({
      sourceUrl:
        "https://drive.google.com/file/d/1TV1AAAHkng5USBOeewMc3NpHFk97eMwi/view",
      appOrigin: "http://127.0.0.1:3198",
      name: "A1 reading.pdf",
      focus: "Find the main idea",
      context: "English A1 · Reading",
    });
    expect(href).not.toBeNull();
    const url = requiredUrl(href ?? "");

    expect(url.origin).toBe("http://127.0.0.1:4332");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("driveId")).toBe(
      "1TV1AAAHkng5USBOeewMc3NpHFk97eMwi",
    );
    expect(url.searchParams.get("focus")).toBe("Find the main idea");
  });

  test("leaves non-PDF learning pages outside the PDF reader", () => {
    expect(
      pdfReaderHrefForResource({
        sourceUrl:
          "https://learnenglish.britishcouncil.org/skills/reading/a1-reading",
        name: "A1 Reading",
        focus: "Reading",
        context: "English A1",
      }),
    ).toBeNull();
  });

  test("uses the hosted reader on the web and preserves incoming context", () => {
    process.env.NEXT_PUBLIC_PDF_READER_URL =
      "https://research-pdf-studio.vercel.app/";

    const response = openPdfReader(
      new Request("https://english.example/pdf-reader?topic=present-perfect"),
    );
    const location = requiredUrl(response.headers.get("location") ?? "");

    expect(response.status).toBe(307);
    expect(location.origin).toBe("https://research-pdf-studio.vercel.app");
    expect(location.searchParams.get("lang")).toBe("en");
    expect(location.searchParams.get("topic")).toBe("present-perfect");
  });
});

test("notebook keeps English app context and rejects misleading return destinations", () => {
  const location = requiredUrl(
    openNotebook(
      new Request(
        "https://english.example/notebook?return=https%3A%2F%2Fother.example%2F&returnLabel=Other&lang=de&source=foreign",
      ),
    ).headers.get("location"),
  );
  expect(location.searchParams.get("return")).toBe("https://english.example/");
  expect(location.searchParams.get("returnLabel")).toBe(
    "Back to English Automaticity",
  );
  expect(location.searchParams.get("lang")).toBe("en");
  expect(location.searchParams.get("source")).toBe("english-notebook");
});
test("notebook daily return resolves to the calling app rather than PDF Studio", () => {
  const location = requiredUrl(
    openNotebook(
      new Request(
        "https://english.example/notebook?from=daily&return=%2Fdaily&activity=7",
      ),
    ).headers.get("location"),
  );
  expect(location.searchParams.get("return")).toBe(
    "https://english.example/daily",
  );
  expect(location.searchParams.get("from")).toBe("daily");
  expect(location.searchParams.get("activity")).toBe("7");
});

test("PDF reader alias rejects foreign return context while preserving document parameters", () => {
  const location = requiredUrl(
    openPdfReader(
      new Request(
        "https://english.example/pdf-reader?return=//other.example/path&returnLabel=Other&lang=de&source=foreign&driveId=testDocumentId123&focus=Reading",
      ),
    ).headers.get("location"),
  );
  expect(location.searchParams.get("return")).toBe("https://english.example/");
  expect(location.searchParams.get("returnLabel")).toBe(
    "Back to English Automaticity",
  );
  expect(location.searchParams.get("lang")).toBe("en");
  expect(location.searchParams.get("source")).toBe("english-pdf-reader");
  expect(location.searchParams.get("driveId")).toBe("testDocumentId123");
  expect(location.searchParams.get("focus")).toBe("Reading");
});
test("PDF reader alias resolves a same-origin relative return and retains URL fragment", () => {
  const location = requiredUrl(
    openPdfReader(
      new Request(
        "https://english.example/pdf-reader?return=%2Fdaily%3Flevel%3DB1%23notebook",
      ),
    ).headers.get("location"),
  );
  expect(location.searchParams.get("return")).toBe(
    "https://english.example/daily?level=B1#notebook",
  );
});

// Fehlende oder lokale Produktionskonfiguration darf keine lokale URL ausgeben.
test("hosted fallback and explicit local environment", () => {
  delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  expect(requiredUrl(openNotebook(new Request("http://127.0.0.1:3198/notebook")).headers.get("location")).origin).toBe("http://127.0.0.1:4332");
  process.env.NEXT_PUBLIC_PDF_READER_URL="http://127.0.0.1:4332/";
  expect(requiredUrl(openPdfReader(new Request("https://english.example/pdf-reader")).headers.get("location")).origin).toBe("https://research-pdf-studio.vercel.app");
  const href=pdfReaderHrefForResource({sourceUrl:"https://drive.google.com/file/d/syntheticDocument123/view",name:"Test.pdf",focus:"Read",context:"A1",appOrigin:"https://english.example"});
  expect(requiredUrl(href).origin).toBe("https://research-pdf-studio.vercel.app");
  expect(pdfReaderHrefForResource({sourceUrl:"https://notgoogle.com/file/d/syntheticDocument123/view",name:"Test",focus:"Read",context:"A1"})).toBeNull();
});

test("local loopback return preserves original validated Host and port", () => {
  delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  const response=openNotebook(new Request("http://localhost:3296/notebook",{headers:{host:"127.0.0.1:3296"}}));
  expect(requiredUrl(response.headers.get("location")).searchParams.get("return")).toBe("http://127.0.0.1:3296/");
  const unsafe=openNotebook(new Request("http://localhost:3296/notebook",{headers:{host:"other.example:3296"}}));
  expect(requiredUrl(unsafe.headers.get("location")).searchParams.get("return")).toBe("http://localhost:3296/");
});

  test("PDF handoff filters credentials and unknown parameters before leaving the app", () => {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
    const query = new URLSearchParams({
      token: "SYNTHETIC",
      sourceUrl: "https://example.test/a.pdf?access_token=SYNTHETIC",
      return: "/daily?level=B1&token=SYNTHETIC#token=SYNTHETIC",
      focus: "Read the paragraph",
    });
    for (const handler of [openNotebook, openPdfReader]) {
      const response = handler(
        new Request(`https://english.example/pdf-reader?${query}`),
      );
      const target = requiredUrl(response.headers.get("location"));
      expect(target.searchParams.get("token")).toBeNull();
      expect(target.searchParams.get("sourceUrl")).toBeNull();
      expect(target.searchParams.get("return")).toBe("https://english.example/daily?level=B1");
      expect(target.searchParams.get("focus")).toBe("Read the paragraph");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    }
  });
  test("resource links reject unsafe schemes and signed URLs without rewriting access", () => {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
    const href = (sourceUrl: string) => pdfReaderHrefForResource({
      sourceUrl, appOrigin: "https://english.example", name: "Synthetic.pdf", focus: "Read", context: "Test",
    });
    for (const source of [
      "ftp://example.test/a.pdf",
      "https://user:pass@example.test/a.pdf",
      "https://example.test/a.pdf?signature=SYNTHETIC",
      "https://drive.google.com/file/d/syntheticDocument123/view?resourcekey=SYNTHETIC",
      "https://127.0.0.1/a.pdf",
    ]) expect(href(source)).toBeNull();
    expect(requiredUrl(href("https://example.test/a.pdf")).searchParams.get("sourceUrl")).toBe("https://example.test/a.pdf");
    expect(requiredUrl(href("https://drive.google.com/file/d/syntheticDocument123/view?usp=sharing")).searchParams.get("driveId")).toBe("syntheticDocument123");
  });
