/** Two standard regional forms are acceptable; exercises may explicitly ask for one form. */
export const DE_REGIONAL_COMMON_NOTE =
  "Bei sitzen sind beide Perfektformen regional gebräuchlich: haben ist überregional, sein besonders im Süden, in Österreich und der Schweiz.";
export const DE_REGIONAL_REPAIR_PROMPT =
  "Beide regionalen Perfektformen sind richtig. Verwende hier ausdrücklich haben und schreibe den ganzen Satz: Gestern bin ich lange im Büro gesessen.";
export const DE_REGIONAL_CHOICE_PROMPT =
  "Wähle für den Bericht ausdrücklich das Präteritum und schreibe die vollständige Form auf Deutsch: A: Die Gruppe ist eine Stunde vor dem Gebäude gestanden. / B: Die Gruppe stand eine Stunde vor dem Gebäude.";
export const DE_REGIONAL_EXAMPLES = [
  "Gestern habe ich lange im Büro gesessen.",
  "Gestern bin ich lange im Büro gesessen.",
  "Die Teilnehmenden saßen zwei Stunden im Labor.",
] as const;
