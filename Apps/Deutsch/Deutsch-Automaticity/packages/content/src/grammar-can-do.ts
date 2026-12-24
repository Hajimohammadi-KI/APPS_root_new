import { grammarCategoriesFor } from "./grammar-taxonomy";

interface GoalUnit {
  readonly title: string;
  readonly rule: string;
}

/** هدف فقط کار قابل مشاهده را توضیح می‌دهد؛ نمونه‌پاسخ و تعریف قدیمی تمرین را افشا یا تغییر نمی‌دهد. */
export function grammarCanDoGoal(unit: GoalUnit): string {
  const title = unit.title.toLocaleLowerCase("de");
  if (title === "personalpronomen und sein")
    return "Stelle dich und eine andere Person in drei Sätzen vor. Nenne dabei Identität, Herkunft oder Befinden.";
  if (/satzklammer|trennbare verben/u.test(title))
    return "Beschreibe deinen Tagesablauf in drei eigenen Sätzen. Setze den zweiten Verbteil jeweils ans Satzende.";
  if (title === "dativ")
    return "Schreibe drei Alltagssätze darüber, wem du hilfst oder etwas gibst. Nenne die Empfänger mit passenden Artikeln und Pronomen.";
  if (title === "akkusativ")
    return "Schreibe drei Sätze darüber, wen oder was du für einen Einkauf brauchst. Nenne die Objekte mit passenden Artikeln.";
  if (/konjunktiv i(?!i)|indirekte rede/u.test(title))
    return `Gib die Aussagen einer anderen Person in drei Sätzen wieder. Lass die Quelle erkennbar. Schwerpunkt: ${unit.title}.`;
  if (/konjunktiv ii|konditional|irreales/u.test(title))
    return `Drücke in drei eigenen Sätzen Wünsche, Bedingungen oder vorgestellte Folgen für eine persönliche Situation aus. Schwerpunkt: ${unit.title}.`;
  if (/passiv/u.test(title))
    return `Beschreibe einen Arbeitsablauf in vier Sätzen. Stelle die Handlung oder das Ergebnis in den Mittelpunkt. Schwerpunkt: ${unit.title}.`;
  if (/futur/u.test(title))
    return `Sprich in drei Sätzen über Pläne oder Vermutungen für die kommende Woche. Verdeutliche den gemeinten Zeitpunkt. Schwerpunkt: ${unit.title}.`;
  if (/perfekt|präteritum|tempusfolge|vergangenheit/u.test(title))
    return `Erzähle in vier Sätzen von einem eigenen Erlebnis. Mache die zeitliche Reihenfolge erkennbar. Schwerpunkt: ${unit.title}.`;
  if (/präsens|häufigkeit/u.test(title))
    return `Beschreibe deinen Alltag in drei eigenen Sätzen. Nenne Gewohnheiten oder regelmäßige Handlungen. Schwerpunkt: ${unit.title}.`;
  if (/imperativ/u.test(title))
    return "Erkläre einer Person in drei kurzen Sätzen, wie sie eine einfache Alltagsaufgabe erledigt. Wähle die passende Anrede.";
  const categories = grammarCategoriesFor(unit);
  const focus = ` Schwerpunkt: ${unit.title}.`;
  if (
    categories.includes("Kasus") ||
    categories.includes("Nomen, Artikel & Plural")
  )
    return (
      "Beschreibe in drei eigenen Sätzen eine Alltagssituation mit Personen und Gegenständen. Bilde die Nomengruppen passend." +
      focus
    );
  if (categories.includes("Pronomen"))
    return (
      "Schreibe eine kurze Nachricht mit vier Sätzen über zwei Personen. Lass nicht unklar, auf wen sich ein Pronomen bezieht." +
      focus
    );
  if (categories.includes("Adjektive & Adverbien"))
    return (
      "Beschreibe oder vergleiche zwei Orte oder Gegenstände in drei eigenen Sätzen. Bilde die Beschreibungen passend." +
      focus
    );
  if (categories.includes("Präpositionen"))
    return (
      "Erkläre in drei Alltagssätzen, wo, wann oder in welcher Beziehung etwas geschieht. Bilde die passenden Wortverbindungen." +
      focus
    );
  if (
    categories.includes("Satzbau & Nebensätze") ||
    categories.includes("Konnektoren & Textverknüpfung")
  )
    return (
      "Erkläre in vier eigenen Sätzen ein Erlebnis oder eine Meinung. Verbinde die Gedanken und ordne die Satzteile passend an." +
      focus
    );
  if (categories.includes("Verben & Verbformen"))
    return (
      "Erzähle in drei eigenen Sätzen von einer persönlichen Alltagssituation. Bilde die benötigten Verben mit ihren Ergänzungen." +
      focus
    );
  return (
    "Verfasse eine eigene Nachricht mit sechs Sätzen zu einem Alltagsthema. Formuliere sie für eine bestimmte Person verständlich und überarbeite sie anschließend gezielt." +
    focus
  );
}
