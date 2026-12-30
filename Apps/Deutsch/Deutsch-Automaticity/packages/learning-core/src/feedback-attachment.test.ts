import { expect, test } from "bun:test";
import {
  stripCanvasPngMetadata,
  feedbackReportWithAttachment,
  makeFeedbackZip,
  screenshotInputAllowed,
  SCREENSHOT_INPUT_LIMIT,
  SCREENSHOT_OUTPUT_LIMIT,
} from "./feedback-attachment";
test("Nur sichere Rasterformate und begrenzte Eingabe", () => {
  expect(screenshotInputAllowed({ type: "image/png", size: 5 })).toBe(true);
  expect(
    screenshotInputAllowed({
      type: "image/jpeg",
      size: SCREENSHOT_INPUT_LIMIT,
    }),
  ).toBe(true);
  for (const type of ["image/svg+xml", "text/html", "application/octet-stream"])
    expect(screenshotInputAllowed({ type, size: 10 })).toBe(false);
  expect(screenshotInputAllowed({ type: "image/png", size: 0 })).toBe(false);
  expect(
    screenshotInputAllowed({
      type: "image/webp",
      size: SCREENSHOT_INPUT_LIMIT + 1,
    }),
  ).toBe(false);
});
test("Bild allein, Text allein und beides bleiben unterscheidbar", () => {
  expect(feedbackReportWithAttachment("synthetic text", false, "en")).toBe(
    "synthetic text",
  );
  expect(feedbackReportWithAttachment(null, false, "en")).toBeNull();
  expect(feedbackReportWithAttachment(null, true, "de")).toContain(
    "Screenshot",
  );
  expect(feedbackReportWithAttachment("synthetic text", true, "en")).toContain(
    "synthetic text",
  );
});
test("Archiv enthält nur zwei feste Dateien und exakte Nutzdaten", () => {
  const img = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const archive = makeFeedbackZip("synthetic text", img, "png");
  const view = new DataView(archive.buffer),
    decoder = new TextDecoder();
  let p = 0;
  const extracted: Record<string, Uint8Array> = {};
  while (view.getUint32(p, true) === 0x04034b50) {
    const size = view.getUint32(p + 18, true),
      length = view.getUint16(p + 26, true),
      name = decoder.decode(archive.slice(p + 30, p + 30 + length));
    const start = p + 30 + length;
    extracted[name] = archive.slice(start, start + size);
    p = start + size;
  }
  expect(Object.keys(extracted)).toEqual(["report.txt", "screenshot.png"]);
  expect(decoder.decode(extracted["report.txt"])).toBe("synthetic text");
  expect(extracted["screenshot.png"]).toEqual(img);
  expect(view.getUint32(p, true)).toBe(0x02014b50);
  expect(view.getUint32(archive.length - 22, true)).toBe(0x06054b50);
  expect(() => makeFeedbackZip("", img, "png")).toThrow();
  expect(() =>
    makeFeedbackZip("text", new Uint8Array(SCREENSHOT_OUTPUT_LIMIT + 1), "jpg"),
  ).toThrow();
});

test("Safari-Zusatzblöcke werden entfernt, Bilddaten bleiben gleich", () => {
  const png = (types: string[]) =>
    new Uint8Array([
      137,
      80,
      78,
      71,
      13,
      10,
      26,
      10,
      ...types.flatMap((t) => [
        0,
        0,
        0,
        0,
        ...Array.from(t, (c) => c.charCodeAt(0)),
        0,
        0,
        0,
        0,
      ]),
    ]);
  expect(
    stripCanvasPngMetadata(png(["IHDR", "iCCP", "eXIf", "IDAT", "IEND"])),
  ).toEqual(png(["IHDR", "IDAT", "IEND"]));
  expect(() =>
    stripCanvasPngMetadata(png(["IHDR", "ABCD", "IDAT", "IEND"])),
  ).toThrow();
  expect(() => stripCanvasPngMetadata(png(["IHDR", "IDAT"]))).toThrow();
});
