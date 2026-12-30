// Nur lokale Berichte: Bilder werden vor jeder Freigabe dekodiert und neu
// kodiert. EXIF, Originaldateiname und sonstige Metadaten werden nicht übernommen.
export const SCREENSHOT_INPUT_LIMIT = 8 * 1024 * 1024;
export const SCREENSHOT_OUTPUT_LIMIT = 2 * 1024 * 1024;
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp"]);

export function screenshotInputAllowed(
  file: Pick<File, "type" | "size">,
): boolean {
  return (
    ALLOWED.has(file.type) &&
    file.size > 0 &&
    file.size <= SCREENSHOT_INPUT_LIMIT
  );
}

// Safari kann beim Canvas-Export ICC-Profile oder andere Zusatzblöcke erzeugen.
// Nur bildrelevante PNG-Blöcke bleiben erhalten; CRC und Bilddaten bleiben unverändert.
export function stripCanvasPngMetadata(bytes: Uint8Array): Uint8Array {
  const magic = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!magic.every((n, i) => bytes[i] === n)) throw Error("invalid_image");
  const keep = new Set([
    "IHDR",
    "IDAT",
    "IEND",
    "PLTE",
    "tRNS",
    "sRGB",
    "gAMA",
    "cHRM",
    "sBIT",
  ]);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Uint8Array(bytes.length);
  out.set(bytes.subarray(0, 8));
  let p = 8,
    q = 8,
    ended = false;
  while (p + 12 <= bytes.length) {
    const n = view.getUint32(p),
      type = String.fromCharCode(...bytes.subarray(p + 4, p + 8)),
      end = p + 12 + n;
    if (end > bytes.length) throw Error("invalid_image");
    if (keep.has(type)) {
      out.set(bytes.subarray(p, end), q);
      q += end - p;
    } else if ((bytes[p + 4]! & 32) === 0) throw Error("invalid_image");
    p = end;
    if (type === "IEND") {
      ended = n === 0 && p === bytes.length;
      break;
    }
  }
  if (!ended) throw Error("invalid_image");
  return out.slice(0, q);
}
export async function prepareFeedbackScreenshot(file: File): Promise<File> {
  if (!screenshotInputAllowed(file)) throw Error("invalid_image");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const w = image.naturalWidth,
      h = image.naturalHeight;
    if (!w || !h || w * h > 25_000_000) throw Error("invalid_image");
    const scale = Math.min(1, 2000 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("invalid_image");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const encode = (type: string, quality?: number) =>
      new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(Error("invalid_image"))),
          type,
          quality,
        ),
      );
    let imageFile = await encode("image/png");
    imageFile = new Blob(
      [
        stripCanvasPngMetadata(new Uint8Array(await imageFile.arrayBuffer()))
          .buffer as ArrayBuffer,
      ],
      { type: "image/png" },
    );
    if (imageFile.size > SCREENSHOT_OUTPUT_LIMIT)
      imageFile = await encode("image/jpeg", 0.88);
    if (!imageFile.size || imageFile.size > SCREENSHOT_OUTPUT_LIMIT)
      throw Error("invalid_image");
    return new File(
      [imageFile],
      imageFile.type === "image/png" ? "screenshot.png" : "screenshot.jpg",
      {
        type: imageFile.type,
        lastModified: 0,
      },
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function feedbackReportWithAttachment(
  report: string | null,
  hasScreenshot: boolean,
  language: "en" | "de",
): string | null {
  if (!hasScreenshot) return report;
  const note =
    language === "en"
      ? "Screenshot attached by the learner."
      : "Screenshot vom Lernenden beigefügt.";
  return report ? report + "\r\n\r\n" + note : note;
}

// ZIP (STORE) für zwei feste, lokale Dateien; kein Dateiname aus Nutzereingaben,
// keine Pfadsegmente und kein Netzwerk. Standard-CRC32 für die Entpackprüfung.
export function makeFeedbackZip(
  report: string,
  screenshot: Uint8Array,
  extension: "png" | "jpg",
): Uint8Array {
  if (
    !report ||
    report.length > 10_000 ||
    !screenshot.byteLength ||
    screenshot.byteLength > SCREENSHOT_OUTPUT_LIMIT ||
    !["png", "jpg"].includes(extension)
  )
    throw Error("invalid_feedback_package");
  const encoder = new TextEncoder();
  const entries = [
    {
      name: encoder.encode("report.txt"),
      data: encoder.encode("\uFEFF" + report),
    },
    { name: encoder.encode("screenshot." + extension), data: screenshot },
  ];
  const crc32 = (data: Uint8Array): number => {
    let c = 0xffffffff;
    for (const byte of data) {
      c ^= byte;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const localSize = entries.reduce(
    (sum, e) => sum + 30 + e.name.length + e.data.length,
    0,
  );
  const centralSize = entries.reduce((sum, e) => sum + 46 + e.name.length, 0);
  const zip = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(zip.buffer);
  const u16 = (p: number, n: number) => view.setUint16(p, n, true);
  const u32 = (p: number, n: number) => view.setUint32(p, n, true);
  let p = 0,
    center = localSize;
  for (const e of entries) {
    const crc = crc32(e.data),
      size = e.data.length;
    u32(p, 0x04034b50);
    u16(p + 4, 20);
    u16(p + 12, 0x21);
    u32(p + 14, crc);
    u32(p + 18, size);
    u32(p + 22, size);
    u16(p + 26, e.name.length);
    zip.set(e.name, p + 30);
    zip.set(e.data, p + 30 + e.name.length);
    u32(center, 0x02014b50);
    u16(center + 4, 20);
    u16(center + 6, 20);
    u16(center + 14, 0x21);
    u32(center + 16, crc);
    u32(center + 20, size);
    u32(center + 24, size);
    u16(center + 28, e.name.length);
    u32(center + 42, p);
    zip.set(e.name, center + 46);
    p += 30 + e.name.length + size;
    center += 46 + e.name.length;
  }
  u32(center, 0x06054b50);
  u16(center + 8, entries.length);
  u16(center + 10, entries.length);
  u32(center + 12, centralSize);
  u32(center + 16, localSize);
  return zip;
}
