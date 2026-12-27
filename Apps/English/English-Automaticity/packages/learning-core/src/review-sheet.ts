import { discourseFeedback } from "./discourse";
import { sha256 } from "./automaticity/backup";
import { reviewFormat, verdicts, type ReviewKind } from "./review-results";
import { saveResponse, sheetStyle } from "./review-template";
import {
  speechAudioSource,
  hasSpeechTarget,
  escapeHtml,
  type SpeechReviewDocumentInput,
} from "./speech-review-document";

type Language = "en" | "de";
// The return notice is part of the ballot. The importer also recognizes
// the previous version, only in this exact location and with unchanged choices.
export function reviewReturnNotice(language: Language) {
  return language === "de"
    ? "<p>Gib nur die JSON-Datei mit deinen Antworten zurück. Sie enthält weder die Aufnahme noch den Originaltext.</p>"
    : "<p>Return only the JSON file with your answers. It contains neither the recording nor the original text.</p>";
}
interface Case {
  id: string;
  content: string;
}
const choices = {
  speech: {
    en: [
      "Target clear",
      "Specific concern in the target",
      "Cannot decide",
      "Audio unusable or target missing",
    ],
    de: [
      "Ziel klar hörbar",
      "Konkrete Auffälligkeit im Ziel",
      "Nicht sicher beurteilbar",
      "Aufnahme unbrauchbar oder Ziel fehlt",
    ],
  },
  discourse: {
    en: [
      "Useful as written",
      "Needs revision",
      "Misleading or changes the intended meaning",
      "Cannot decide",
    ],
    de: [
      "In dieser Form hilfreich",
      "Überarbeitung nötig",
      "Irreführend oder sinnverändernd",
      "Nicht sicher beurteilbar",
    ],
  },
};
async function renderReviewSheet(
  language: Language,
  kind: ReviewKind,
  cases: Case[],
) {
  const de = language === "de",
    audio = kind === "speech";
  const label = (en: string, german: string) => (de ? german : en);
  const title = audio
    ? label("Pronunciation review", "Aussprache beurteilen")
    : label("Review the C1 and C2 guidance", "Hinweise für C1 und C2 prüfen");
  const observe = audio
    ? label(
        "What did you hear? Give the word, time in seconds and sound, stress or intonation. Describe uncertainty.",
        "Was hast du gehört? Nenne Wort, Zeitpunkt in Sekunden und Laut, Betonung oder Intonation. Benenne Unsicherheiten.",
      )
    : label(
        "Which phrase and relationship does the advice address? Is it appropriate and accurate for this level?",
        "Auf welche Formulierung und Beziehung bezieht sich der Hinweis? Ist er korrekt und für dieses Niveau passend?",
      );
  const next = audio
    ? label(
        "Suggest one exercise or say what needs recording again.",
        "Empfiehl eine Übung oder nenne, was neu aufgenommen werden sollte.",
      )
    : label(
        "Suggest clearer wording, or explain why you would keep the advice.",
        "Schlage eine bessere Formulierung vor oder begründe, warum der Hinweis so bleiben kann.",
      );
  const hex = await sha256(saveResponse);
  const digest = btoa(
    String.fromCharCode(
      ...(hex.match(/../gu) ?? []).map((pair) => Number.parseInt(pair, 16)),
    ),
  );
  const sections = cases
    .map(
      ({ id, content }, index) => `
 <article data-id="${id}">
 <small>${index + 1} / ${cases.length} · ${id.slice(0, 12)}</small>
 ${content}
 <fieldset><legend>${label("Your independent judgment", "Dein unabhängiges Urteil")}</legend>
 ${verdicts[kind].map((value, n) => `<label><input type="radio" name="choice-${index}" value="${value}" required>${choices[kind][language][n]}</label>`).join("")}</fieldset>
 <label>${observe}<textarea data-observation dir="auto" required maxlength="800"></textarea></label>
 <label>${next}<textarea data-next dir="auto" required maxlength="800"></textarea></label>
 </article>`,
    )
    .join("");
  // Explain why a filled-in field can still block the offline download.
  return `<!doctype html><html lang="${language}" dir="ltr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; media-src data:; form-action 'none'; base-uri 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${sheetStyle}</style></head>
<body data-required="${label("Give a specific description instead of a placeholder.", "Mache eine konkrete Angabe statt eines Platzhalters.")}" data-saved="${label("Check Downloads for the JSON file. Return only that file to the person who requested the review.", "Prüfe den Download der JSON-Datei. Gib nur diese Datei an die anfragende Person zurück.")}">
 <main><header><small>${de ? "DeutschFlow" : "English Automaticity"} · ${label("Offline review", "Offline-Begutachtung")}</small><h1>${title}</h1>
 <p>${label("Work alone. Use a reviewer code and omit names and personal details. Nothing is sent or saved automatically. Keep this page open until you have downloaded your answers.", "Arbeite unabhängig. Verwende ein Kürzel und keine Namen oder persönlichen Angaben. Es wird nichts automatisch gesendet oder gespeichert. Lass die Seite bis zum Download geöffnet.")}</p>
 ${reviewReturnNotice(language)}
 ${audio ? `<p>${label("No automatic pronunciation grade. Listen before opening the intended words. Accent alone is not an error.", "Keine automatische Aussprachebewertung. Höre zuerst zu und öffne dann den Zieltext. Akzent allein ist kein Fehler.")}</p>` : `<p>${label("Evaluate the guidance, not the learner. Consider meaning, linking, register and certainty. Read each response before opening its advice.", "Beurteile die Hinweise. Achte auf Bedeutung, Verknüpfung, Register und Gewissheit. Lies erst die Antwort und öffne dann den Hinweis.")}</p>`}
 </header>
 <form data-format="${reviewFormat}" data-language="${language}" data-kind="${kind}" autocomplete="off" data-listen="${label("Listen to the complete recording before rating. If it will not play, mark it unusable.", "Höre die Aufnahme vollständig an. Ist sie nicht abspielbar, wähle „unbrauchbar“.")}" data-read="${label("Open this example and read the details before rating it.", "Öffne das Beispiel und lies die Angaben vor der Bewertung.")}">
 <section><label>${label("Reviewer code", "Kürzel")} <small>(T01, T02 …)</small><input type="text" id="reviewer" required maxlength="24" pattern="[A-Za-z0-9_\\-]{2,24}" dir="ltr"></label>
 <label>${label("Role and relevant experience", "Funktion und einschlägige Erfahrung")}<input type="text" id="qualification" maxlength="160" required dir="auto"></label></section>
 ${sections}
 <footer><label class="attest"><input required type="checkbox" id="independent">${audio ? label("I independently listened to the original recording or marked it unusable.", "Ich habe die Originalaufnahme eigenständig angehört oder als unbrauchbar markiert.") : label("I reviewed each response and its advice independently.", "Ich habe jede Antwort und den zugehörigen Hinweis unabhängig geprüft.")}</label>
 <button type="submit">${label("Download answers (JSON)", "Antworten herunterladen (JSON)")}</button><p role="status"></p>
 <noscript>${label("Open this file in a browser with JavaScript to download the answers.", "Öffne diese Datei im Browser mit JavaScript, um die Antworten herunterzuladen.")}</noscript></footer></form></main>
 <script>${saveResponse}</script></body></html>`;
}

export async function makePronunciationSheet(input: SpeechReviewDocumentInput) {
  const source = speechAudioSource(input);
  if (!source || !hasSpeechTarget(input.intendedWords)) return null;
  const de = input.language === "de";
  const id = await sha256(
    JSON.stringify([
      reviewFormat,
      "speech",
      input.language,
      source,
      input.intendedWords,
      input.focus,
    ]),
  );
  const content = `<h2>${de ? "Originalaufnahme" : "Original recording"}</h2><audio controls preload="metadata" src="${source}"></audio>
 <details><summary>${de ? "Zieltext und Frage zeigen" : "Reveal target and question"}</summary>
 <p dir="auto">${escapeHtml(input.intendedWords)}</p><p dir="auto">${escapeHtml(input.focus)}</p></details>`;
  return renderReviewSheet(input.language, "speech", [{ id, content }]);
}

export async function makeDiscourseSheet(
  language: Language,
  samples: readonly { level: string; text: string }[],
) {
  if (!samples.length || samples.length > 32) return null;
  const cases: Case[] = [];
  const seen = new Set<string>();
  for (const { text, level } of samples) {
    if (text.length > 20000 || seen.has(text.trim())) return null;
    const tip = discourseFeedback(text, language, level).advanced?.suggestion;
    if (!tip) return null;
    seen.add(text.trim());
    const id = await sha256(
      JSON.stringify([reviewFormat, "discourse", language, level, text, tip]),
    );
    const content = `<h2>${cases.length + 1} · ${escapeHtml(level)}</h2><p dir="auto">${escapeHtml(text)}</p>
     <details><summary>${language === "de" ? "Hinweis anzeigen" : "Reveal advice"}</summary><p>${escapeHtml(tip)}</p></details>`;
    cases.push({ id, content });
  }
  return renderReviewSheet(language, "discourse", cases);
}
