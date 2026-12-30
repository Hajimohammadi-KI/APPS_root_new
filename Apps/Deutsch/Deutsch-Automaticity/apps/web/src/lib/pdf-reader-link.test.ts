import { afterEach, describe, expect, test } from "bun:test";

import { GET as openNotebook } from "../app/notizbuch/route";
import { GET as openPdfReader } from "../app/pdf-reader/route";
import { pdfReaderHrefForMaterial } from "./pdf-reader-link";

const originalReaderUrl = process.env.NEXT_PUBLIC_PDF_READER_URL;

afterEach(() => {
  if (originalReaderUrl === undefined) {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  } else {
    process.env.NEXT_PUBLIC_PDF_READER_URL = originalReaderUrl;
  }
});

describe("gemeinsame PDF-Reader-Links", () => {
  test("nutzt lokal den gemeinsamen PDF-Studio-Port", () => {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;

    const response = openPdfReader(
      new Request("http://127.0.0.1:3199/pdf-reader"),
    );
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.origin).toBe("http://127.0.0.1:4332");
  });

  test("Notizbuch-Übergabe enthält einen sichtbaren Rückweg", () => {
    delete process.env.NEXT_PUBLIC_PDF_READER_URL;
    const response = openNotebook(
      new Request("https://deutsch.example/notizbuch?activity=7"),
    );
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.searchParams.get("return")).toBe(
      "https://deutsch.example/",
    );
    expect(location.searchParams.get("returnLabel")).toBe(
      "Zurück zu DeutschFlow",
    );
  });

  test("öffnet genau die ausgewählte Drive-Datei mit Lesefokus", () => {
    const href = pdfReaderHrefForMaterial({
      sourceUrl:
        "https://drive.google.com/file/d/1TV1AAAHkng5USBOeewMc3NpHFk97eMwi/view",
      appOrigin: "http://127.0.0.1:3199",
      name: "Begegnungen A1",
      focus: "Lektion 1 · Nominativ erkennen",
      context: "Deutsch A1 · Grammatik",
      isPdf: true,
    });
    expect(href).not.toBeNull();
    const url = new URL(href ?? "");

    expect(url.origin).toBe("http://127.0.0.1:4332");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("driveId")).toBe(
      "1TV1AAAHkng5USBOeewMc3NpHFk97eMwi",
    );
    expect(url.searchParams.get("focus")).toBe(
      "Lektion 1 · Nominativ erkennen",
    );
    expect(url.searchParams.get("context")).toBe("Deutsch A1 · Grammatik");
  });

  test("bevorzugt eine vorhandene lokale Original-PDF und behält Drive als Rückweg", () => {
    const sourceUrl =
      "https://drive.google.com/file/d/1x1TfLy_Az6Ztd0HBO52exAEh2FmptFxZ/view";
    const href = pdfReaderHrefForMaterial({
      sourceUrl,
      appOrigin: "http://127.0.0.1:3199",
      materialId: "idiom-day-1",
      name: "Tag 1 · Redewendungen",
      focus: "Erfolg und Misserfolg",
      context: "Deutsch B2–C2",
      isPdf: true,
    });
    expect(href).not.toBeNull();
    const url = new URL(href ?? "");

    expect(url.searchParams.get("sourceUrl")).toBe(
      "http://127.0.0.1:3199/api/materials/idiom-day-1.pdf",
    );
    expect(url.searchParams.get("originalSourceUrl")).toBe(sourceUrl);
    expect(url.searchParams.get("driveId")).toBeNull();
  });

  test("lässt Ordner und Audiodateien in ihrer ursprünglichen Anwendung", () => {
    expect(
      pdfReaderHrefForMaterial({
        sourceUrl: "https://drive.google.com/drive/folders/folder-id",
        name: "Kursordner",
        focus: "Material wählen",
        context: "Deutsch B2",
      }),
    ).toBeNull();
  });

  test("öffnet PDF und Notizbuch im gehosteten Reader", () => {
    process.env.NEXT_PUBLIC_PDF_READER_URL =
      "https://research-pdf-studio.vercel.app/";

    const pdfResponse = openPdfReader(
      new Request("https://deutsch.example/pdf-reader?topic=nebensatz"),
    );
    const notebookResponse = openNotebook(
      new Request("https://deutsch.example/notizbuch?activity=7"),
    );
    const pdfLocation = new URL(pdfResponse.headers.get("location") ?? "");
    const notebookLocation = new URL(
      notebookResponse.headers.get("location") ?? "",
    );

    expect(pdfResponse.status).toBe(307);
    expect(pdfLocation.origin).toBe("https://research-pdf-studio.vercel.app");
    expect(pdfLocation.searchParams.get("lang")).toBe("de");
    expect(pdfLocation.searchParams.get("topic")).toBe("nebensatz");
    expect(notebookResponse.status).toBe(307);
    expect(notebookLocation.searchParams.get("source")).toBe("german-notebook");
    expect(notebookLocation.searchParams.get("activity")).toBe("7");
  });
});

for (const [path, handler] of [
  ["notizbuch", openNotebook],
  ["pdf-reader", openPdfReader],
] as const) {
  test(`${path} preserves selected context but resolves same-origin return and fixed provider identity`, () => {
    process.env.NEXT_PUBLIC_PDF_READER_URL =
      "https://reader.example/?source=unexpected";
    const query = new URLSearchParams({
      return: "/grammatik?topic=haben#practice",
      lang: "en",
      source: "other",
      returnLabel: "Unexpected",
      activity: "7",
    });
    const output = new URL(
      handler(
        new Request(`https://deutsch.example/${path}?${query}`),
      ).headers.get("location")!,
    );
    expect(output.searchParams.get("return")).toBe(
      "https://deutsch.example/grammatik?topic=haben#practice",
    );
    expect(output.searchParams.get("lang")).toBe("de");
    expect(output.searchParams.get("source")).toBe("german-notebook");
    expect(output.searchParams.get("returnLabel")).toBe(
      "Zurück zu DeutschFlow",
    );
    expect(output.searchParams.get("activity")).toBe("7");
  });
  for (const invalidReturn of [
    "//evil.example/",
    "https://evil.example/",
    "javascript:alert(1)",
    "https://user:pass@deutsch.example/",
    "http://deutsch.example/",
    "http://[",
  ]) {
    test(`${path} rejects unsafe return ${invalidReturn}`, () => {
      const query = new URLSearchParams({ return: invalidReturn });
      const output = new URL(
        handler(
          new Request(`https://deutsch.example/${path}?${query}`),
        ).headers.get("location")!,
      );
      expect(output.searchParams.get("return")).toBe(
        "https://deutsch.example/",
      );
    });
  }
}

test("public notebook and PDF aliases never fall back to localhost", () => {
  delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  for (const handler of [openNotebook, openPdfReader]) {
    const response = handler(new Request("https://deutsch.example/notizbuch"));
    expect(new URL(response.headers.get("location")!).origin).toBe(
      "https://research-pdf-studio.vercel.app",
    );
  }
  process.env.NEXT_PUBLIC_PDF_READER_URL = "http://127.0.0.1:4332/";
  const response = openPdfReader(
    new Request("https://deutsch.example/pdf-reader"),
  );
  expect(new URL(response.headers.get("location")!).origin).toBe(
    "https://research-pdf-studio.vercel.app",
  );
  const href = pdfReaderHrefForMaterial({
    sourceUrl: "https://drive.google.com/file/d/syntheticDocument123/view",
    materialId: "idiom-day-1",
    name: "Test.pdf",
    focus: "Lesen",
    context: "A1",
    isPdf: true,
    appOrigin: "https://deutsch.example",
  });
  const url = new URL(href!);
  expect(url.origin).toBe("https://research-pdf-studio.vercel.app");
  expect(url.searchParams.get("driveId")).toBe("syntheticDocument123");
  expect(url.searchParams.get("sourceUrl")).toBeNull();
});

test("local loopback return preserves original validated Host and port", () => {
  delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  const response = openNotebook(
    new Request("http://localhost:3296/notizbuch", {
      headers: { host: "127.0.0.1:3296" },
    }),
  );
  expect(
    new URL(response.headers.get("location")!).searchParams.get("return"),
  ).toBe("http://127.0.0.1:3296/");
  const unsafe = openNotebook(
    new Request("http://localhost:3296/notizbuch", {
      headers: { host: "other.example:3296" },
    }),
  );
  expect(
    new URL(unsafe.headers.get("location")!).searchParams.get("return"),
  ).toBe("http://localhost:3296/");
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
      new Request("https://deutsch.example/pdf-reader?" + query),
    );
    const target = new URL(response.headers.get("location")!);
    expect(target.searchParams.get("token")).toBeNull();
    expect(target.searchParams.get("sourceUrl")).toBeNull();
    expect(target.searchParams.get("return")).toBe(
      "https://deutsch.example/daily?level=B1",
    );
    expect(target.searchParams.get("focus")).toBe("Read the paragraph");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  }
});
test("resource links reject unsafe schemes and signed URLs without rewriting access", () => {
  delete process.env.NEXT_PUBLIC_PDF_READER_URL;
  const href = (sourceUrl: string) =>
    pdfReaderHrefForMaterial({
      sourceUrl,
      appOrigin: "https://deutsch.example",
      name: "Synthetic.pdf",
      focus: "Read",
      context: "Test",
      isPdf: true,
    });
  for (const source of [
    "ftp://example.test/a.pdf",
    "https://user:pass@example.test/a.pdf",
    "https://example.test/a.pdf?signature=SYNTHETIC",
    "https://drive.google.com/file/d/syntheticDocument123/view?resourcekey=SYNTHETIC",
    "https://127.0.0.1/a.pdf",
  ])
    expect(href(source)).toBeNull();
  expect(
    new URL(href("https://example.test/a.pdf")!).searchParams.get("sourceUrl"),
  ).toBe("https://example.test/a.pdf");
  expect(
    new URL(
      href(
        "https://drive.google.com/file/d/syntheticDocument123/view?usp=sharing",
      )!,
    ).searchParams.get("driveId"),
  ).toBe("syntheticDocument123");
});
