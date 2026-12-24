export interface SpeechReviewDocumentInput {
  readonly language: "en" | "de";
  readonly intendedWords: string;
  readonly focus: string;
  readonly audioMime: string;
  readonly audioBase64: string;
}
export const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/gu,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export function hasSpeechTarget(text: string) {
  return /[\p{L}\p{N}]/u.test(text);
}

export function speechAudioSource(
  input: SpeechReviewDocumentInput,
): string | null {
  const mime = input.audioMime.split(";", 1)[0]?.trim();
  if (
    !mime ||
    ![
      "audio/webm",
      "audio/ogg",
      "audio/mp4",
      "audio/wav",
      "audio/mpeg",
    ].includes(mime) ||
    input.audioBase64.length === 0 ||
    input.audioBase64.length > 17000000 ||
    input.audioBase64.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/u.test(input.audioBase64) ||
    // Recording identity uses the encoded bytes. Require zero unused bits so
    // changing only the padding bits cannot turn one recording into two.
    (input.audioBase64.endsWith("==")
      ? !/[AQgw]/u.test(input.audioBase64.at(-3)!)
      : input.audioBase64.endsWith("=") &&
        !/[AEIMQUYcgkosw048]/u.test(input.audioBase64.at(-2)!))
  )
    return null;
  if (input.intendedWords.length > 500 || input.focus.length > 2000)
    return null;
  return `data:${mime};base64,${input.audioBase64}`;
}

/** The printable version remains script-free. Empty fields are never assessment evidence. */
export function makeSpeechReviewDocument(
  input: SpeechReviewDocumentInput,
): string | null {
  const source = speechAudioSource(input);
  if (!source) return null;
  const fields = [
    "نام و صلاحیت داور انسانی / Reviewer and qualification",
    "تاریخ بررسی / Review date",
    "کدام بخش قابل فهم یا نامفهوم بود؟ / Intelligibility and exact span",
    "صداهای آغاز و پایان؛ نمونهٔ اصلاحی / Beginning and final sounds; correction",
    "تکیهٔ واژه، تأکید جمله و آهنگ / Word stress, sentence focus and intonation",
    "یک تمرین مشخص و معیار شنیداری برای تلاش بعدی / One next exercise and what to listen for",
  ];
  return `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><title>بازبینی انسانی تلفظ</title><style>body{font:18px/1.7 sans-serif;max-width:850px;margin:30px auto;padding:20px}audio,textarea{width:100%}textarea{min-height:85px;font:inherit}section{break-inside:avoid;border:1px solid #aaa;padding:14px;margin:16px 0}p{white-space:pre-wrap}</style><h1>بازبینی انسانی تلفظ / Human pronunciation review</h1><p>این فایل فقط صدای انتخاب‌شده و یادداشت‌های همین بازبینی را دارد. نمرهٔ خودکار تلفظ ندارد. / No automatic pronunciation grade.</p><p>زبان تمرین / Practice language: ${input.language === "en" ? "English" : "German"}</p><audio controls src="${source}"></audio><section><h2>عبارت هدف؛ نوشتهٔ زبان‌آموز / Intended words</h2><p dir="ltr">${escapeHtml(input.intendedWords)}</p><h2>بخش مورد توجه / Review focus</h2><p>${escapeHtml(input.focus)}</p></section><p>داور با شنیدن صدای اصلی این قسمت‌ها را پر کند. سپس از چاپ مرورگر برای ذخیرهٔ PDF یا چاپ استفاده کند؛ نوشتن در این صفحه به‌تنهایی فایل را ذخیره نمی‌کند. این فایل به معنی داوری انجام‌شده یا شاهد اعتبار علمی مدل نیست.</p>${fields.map((field) => `<section><label>${field}<textarea></textarea></label></section>`).join("")}</html>`;
}
