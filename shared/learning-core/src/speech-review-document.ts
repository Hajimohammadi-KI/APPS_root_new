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
  // A paper review can travel independently of this app. Put every prompt
  // in the course language and keep notes exactly as the speaker wrote them.
  const de = input.language === "de";
  const label = (english: string, german: string) => (de ? german : english);
  const title = label("Pronunciation review", "Aussprache beurteilen");
  const fields = [
    label(
      "Reviewer code and qualifications",
      "Kürzel und Qualifikation der Prüfperson",
    ),
    label("Review date", "Datum der Beurteilung"),
    label(
      "Which words were clear or hard to understand? Give a time or phrase.",
      "Welche Wörter waren gut oder schwer verständlich? Nenne die Stelle oder den Zeitpunkt.",
    ),
    label(
      "Initial and final sounds. Give an example if a sound needs practice.",
      "Anlaut und Auslaut. Nenne bei Bedarf ein Beispiel zum Üben.",
    ),
    label(
      "Word stress, sentence stress and intonation",
      "Wortakzent, Satzakzent und Intonation",
    ),
    label(
      "One exercise to try next and what to listen for",
      "Eine Übung für den nächsten Versuch und worauf beim Hören zu achten ist",
    ),
  ];
  // Keep the printable packet self-contained, readable on a phone and free
  // of scripts, network submissions and automatic assessment.
  return `<!doctype html><html lang="${de ? "de" : "en"}" dir="ltr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${title}</title><style>
*{box-sizing:border-box}body{margin:0 auto;padding:clamp(16px,4vw,36px);max-width:820px;color:#103746;font:1rem/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
header{border-top:5px solid #006758}h1{font-size:clamp(1.35rem,5vw,1.9rem);margin:.5em 0}
h2,label{font-size:1rem;font-weight:650}h2,p{margin:.5em 0}audio,textarea{width:100%;margin-top:8px}
textarea{display:block;min-height:6rem;field-sizing:content;font:inherit;font-weight:400;padding:10px;border:1px solid #557772;border-radius:8px}
textarea:focus-visible{outline:3px solid #006758;outline-offset:3px}section{break-inside:avoid;margin:18px 0}
.context{background:#f1f8f6;padding:8px 14px;border-inline-start:3px solid #006758}.context p{white-space:pre-wrap}
@media print{body{padding:0;font-size:11pt}audio{display:none}textarea{min-height:5em;border-radius:0}section{margin:12px 0}}
</style></head>
<body><main><header><p>${de ? "DeutschFlow · Deutsch" : "English Automaticity · English"}</p><h1>${title}</h1>
<p>${label("Listen to the original recording. Describe what you hear and mark anything you cannot assess. No automatic pronunciation grade.", "Höre die Originalaufnahme an. Beschreibe, was du hörst, und benenne Unsicherheiten. Keine automatische Aussprachebewertung.")}</p></header>
<audio controls aria-label="${label("Original recording", "Originalaufnahme")}" src="${source}"></audio>
<section class="context"><h2>${label("Intended words", "Zieltext")}</h2><p dir="auto">${escapeHtml(input.intendedWords)}</p>
<h2>${label("Review focus", "Schwerpunkt")}</h2><p dir="auto">${escapeHtml(input.focus)}</p></section>
<p>${label("This file includes the recording and notes. Keep it private. Use Print to save a PDF or print your answers before closing. Nothing is saved or sent automatically.", "Diese Datei enthält die Aufnahme und die Notizen. Bewahre sie vertraulich auf. Drucke deine Antworten vor dem Schließen aus oder speichere sie über Drucken als PDF. Es wird nichts automatisch gespeichert oder versendet.")}</p>
${fields.map((field) => `<section><label>${field}<textarea dir="auto" autocomplete="off"></textarea></label></section>`).join("")}
</main></body></html>`;
}
