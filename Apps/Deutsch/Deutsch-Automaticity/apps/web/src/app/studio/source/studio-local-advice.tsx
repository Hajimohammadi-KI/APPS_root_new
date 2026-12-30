import { buildCorrectionFeedback } from "@automaticity/learning-core/automaticity";

export function studioLocalAdvice(text: string) {
  return buildCorrectionFeedback({
    language: "de",
    supportLanguage: "de",
    response: text,
    verdict: "not_assessed",
    openWriting: true,
  });
}
export type StudioLocalAdvice = ReturnType<typeof studioLocalAdvice>;

export function LocalStudioAdvice({ advice }: { advice: StudioLocalAdvice }) {
  return (
    <section
      className="record-card"
      data-local-studio-advice
      lang="de"
      dir="ltr"
    >
      <div className="record-main">
        <h3>Lokale Texthinweise · ohne Bewertung</h3>
        <p>
          Nur Hinweise zum geschriebenen Transkript. Keine Online-Auswertung,
          kein Aussprache- oder Lernnachweis. Auch ohne Hinweis ist der Satz
          nicht als richtig bestätigt.
        </p>
        <p lang="fa" dir="rtl">
          این فقط راهنمای آفلاین متن است؛ امتیاز، تأیید درستی جمله یا ارزیابی
          تلفظ نیست.
        </p>
        {advice.draftHint && <p>{advice.draftHint}</p>}
        {advice.correction && (
          <p>
            <strong>Mögliche Überarbeitung:</strong> {advice.correction}
          </p>
        )}
        {advice.points.length > 0 && (
          <ul>
            {advice.points.map((point, index) => (
              <li key={index}>
                {point.original} → {point.corrected}: {point.explanation}
              </li>
            ))}
          </ul>
        )}
        {!advice.correction && !advice.points.length && !advice.draftHint && (
          <p>
            Keine sichere lokale Korrektur. Prüfe deinen Text selbst noch
            einmal.
          </p>
        )}
      </div>
    </section>
  );
}
