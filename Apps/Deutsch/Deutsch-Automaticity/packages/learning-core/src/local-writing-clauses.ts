// Share the same case-checked object between modal statements and indirect
// questions. Keeping each article with its nouns avoids moving the verb
// around an already incorrect object and presenting the result as repaired.
export const academicObject = [
  "(?:die|eine|meine|unsere) (?:Methode|Aufgabe|Frage|Lösung|Idee|Hypothese|Regel|Entscheidung|Arbeit|Analyse)",
  "(?:das|ein|mein|unser) (?:Modell|Problem|Ergebnis|Verfahren|System|Beispiel|Projekt|Experiment|Konzept)",
  "(?:den|einen|meinen|unseren) (?:Algorithmus|Text|Ansatz|Prozess|Bericht|Fehler)",
  "(?:die|meine|unsere) (?:Ergebnisse|Daten|Methoden|Modelle|Fragen|Graphen)",
].join("|");

// Keep the conjugated modal paired with its subject when moving it past
// an infinitive, especially for singular and plural forms of "sie".
export const invertedModal = [
  "(?:sollte|könnte|müsste|dürfte|würde|kann|soll|muss|darf) (?:ich|er|sie|es)",
  "(?:sollten|könnten|müssten|dürften|würden|können|sollen|müssen|dürfen) (?:wir|sie|Sie)",
  "(?:solltest|könntest|müsstest|dürftest|würdest|kannst|sollst|musst|darfst) du",
].join("|");

// Both tense patterns require a singular noun. "die" before plurals
// such as "Professorinnen" would instead require the dative plural.
export const conversationPartner =
  "(?:Professorin|Dozentin|Betreuerin|Lehrerin|Studentin|Kommilitonin|Kollegin|Chefin|Ärztin|Freundin|Nachbarin|Kundin|Mitarbeiterin|Expertin|Wissenschaftlerin|Beraterin)";
