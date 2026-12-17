import {
  activePracticeTasks,
  type ConstructionUnit,
  type PracticeTask,
} from "./curriculum";

// For units in which every original example is also a recall answer.
// Existing exercises, accepted answers and stored identifiers stay unchanged.
const alternatives: Readonly<Record<string, string>> = {
  "en.c.008": "My uncle doesn't drink coffee.",
  "en.c.009": "Does your sister work on Saturdays?",
  "en.c.022": "The blue bag is lighter than the red one.",
  "en.c.035": "If we had a garden, we would grow tomatoes.",
  "en.c.036": "The nurse who helped us lives nearby.",
  "en.c.040": "Leo said that he was hungry.",
  "en.c.049": "If we had caught the early train, we would be home now.",
  "en.c.056": "Rarely have we received such detailed feedback.",
  "en.c.063": "The assumptions on which the forecast rests are disputed.",
  "en.c.066": "That particular detail, I remember vividly.",
  "en.c.073": "You needn't have booked a taxi. I had already arranged a lift.",
  "en.c.085": "Whose keys are these? They're Ben's keys.",
  "en.c.089": "We went outside to watch the sunset.",
  "en.c.090": "There is a little soup left, but we have few vegetables.",
  "en.c.091": "I'm going to Madrid in May.",
  "en.c.093": "I used to work nights. Now I'm used to getting up early.",
  "en.c.094": "It was such a hot day that we stayed indoors.",
  "en.c.095": "Despite the fog, we managed to find the station.",
  "en.c.098": "Anna has already left, but we haven't finished yet.",
  "en.c.099": "Paul cut himself while cooking.",
  "en.c.100": "I think the team is ready. I'm thinking about the next match.",
  "en.c.101": "He works as a guide and knows the city like a local.",
  "en.c.102": "We often talk about music.",
  "en.c.104": "I've already sent the parcel.",
  "en.c.105": "The second exercise was slightly harder than the first.",
  "en.c.108": "He stopped to drink some water.",
  "en.c.109": "A new bridge is being built near the school.",
  "en.c.110": "The lights are on, so someone must be at home.",
  "en.c.113": "If you heat ice, it melts.",
  "en.c.115": "Everybody brought something, but no one brought plates.",
  "en.c.116": "The two neighbours greet each other every morning.",
  "en.c.119": "Who invited Sam? Who did Sam invite?",
  "en.c.120": "It is easy to forget a password.",
  "en.c.121": "We found an old red leather bag.",
  "en.c.124": "The baby cries at night and is crying now.",
  "de.c.004": "Sie liest ein Buch.",
  "de.c.008": "Hier steht ein Tisch. Dort stehen drei Tische.",
  "de.c.019": "Die Tasche liegt unter dem Stuhl.",
  "de.c.023": "Ich hoffe, dass du bald wieder gesund bist.",
  "de.c.024": "Wenn ich Zeit habe, besuche ich meine Tante.",
  "de.c.027": "Heute gehe ich zu Fuß zur Arbeit.",
  "de.c.038": "Wir sparen Geld, um ein Fahrrad zu kaufen.",
  "de.c.039": "Der Weg war lang. Trotzdem kamen wir pünktlich an.",
  "de.c.040": "Die Farbe des Hauses gefällt mir.",
  "de.c.041": "Sie trägt einen roten Schal.",
  "de.c.042": "Weißt du, wo der Bus hält?",
  "de.c.045": "Die Fenster sind geöffnet.",
  "de.c.046": "Nach der Ankunft des Zuges stiegen wir aus.",
  "de.c.047": "Die Ärztin spricht mit dem Patienten.",
  "de.c.048": "Die spielenden Kinder hören die Klingel nicht.",
  "de.c.054": "Der Vorstand stellt den Entwurf zur Diskussion.",
  "de.c.060": "Die im letzten Winter gesammelten Proben sind unbrauchbar.",
  "de.c.061": "In mehrere Gruppen aufgeteilt, erkundeten die Gäste die Stadt.",
  "de.c.065": "Während die Nachfrage steigt, geht das Angebot zurück.",
  "de.c.066": "Die Beobachtung könnte auf einen Zusammenhang hindeuten.",
  "de.c.070":
    "Wir wollen den Verbrauch senken, die Kosten begrenzen und die Qualität sichern.",
  "de.c.073":
    "Wer weiß, wie das Verfahren abläuft, versteht, weshalb die Prüfung Zeit braucht.",
  "de.c.077":
    "Die Leitung hat Maßnahmen ergriffen, um die Sicherheit zu erhöhen.",
  "de.c.078":
    "Der Ausschuss empfiehlt, den Antrag in der vorliegenden Form anzunehmen.",
  "de.c.079":
    "Die kürzlich sanierte, unter Denkmalschutz stehende Brücke ist wieder befahrbar.",
  "de.c.080":
    "Könnten Sie mir bitte kurz erläutern, wie sich der Preis zusammensetzt?",
  "de.c.081":
    "Die Nachfrage steigt. Zugleich sinkt das Angebot. Daher dürften die Preise anziehen.",
  "de.c.082": "Der Bus kommt um acht, genauer gesagt um zehn nach acht.",
  "de.c.083": "Ich nehme an der Besprechung teil.",
  "de.c.084":
    "Zunächst war ich skeptisch. Inzwischen halte ich den Vorschlag für sinnvoll.",
  "de.c.085": "Lies den Text. Lest den Text. Lesen Sie den Text.",
  "de.c.088": "Im Mai beginnt der Kurs am Montag um neun Uhr.",
  "de.c.089": "Am Wochenende spiele ich manchmal Tennis.",
  "de.c.091": "Hier kann man Brot kaufen.",
  "de.c.092": "Wir trinken Tee und essen Brot.",
  "de.c.094": "Ich kaufe die Birne. Ich esse sie.",
  "de.c.095": "Auf dem kleinen Tisch liegt ein blauer Stift.",
  "de.c.096": "Wir besuchen den Mann, der uns geholfen hat.",
  "de.c.097": "Sie fragt, ob noch Plätze frei sind.",
  "de.c.098": "Es schneit. Darum nehmen wir den Bus.",
  "de.c.102": "Im Sommer werden wir ans Meer fahren.",
  "de.c.104": "Er hat vergessen, das Fenster zu schließen.",
  "de.c.105": "Die freundliche Ärztin hilft einem älteren Patienten.",
  "de.c.106": "Wir warten darauf, dass der Regen aufhört.",
  "de.c.108": "Das Paket wird verpackt. Nun ist es verpackt.",
  "de.c.114": "Während des Gesprächs blieb das Handy ausgeschaltet.",
  "de.c.118":
    "Der Versuch scheiterte. Dennoch gewannen wir wertvolle Erkenntnisse.",
  "de.c.120": "Die vor einem Jahr renovierten Räume sind wieder geöffnet.",
  "de.c.123": "Die Regelung tritt im Herbst in Kraft.",
  "de.c.124": "Den zweiten Vorschlag befürwortet der gesamte Rat.",
  "de.c.130":
    "Sollte die Lieferung ausbleiben, müssten wir den Termin verschieben.",
  "de.c.136": "Darauf hatte sie gehofft, dass alle kommen würden.",
  "de.c.145": "Er wird die Nachricht wohl übersehen haben.",
  "de.c.146": "Ich weiß, dass er früher hat gehen müssen.",
  "de.c.147": "Er ist mit dem Ergebnis zufrieden.",
  "de.c.148": "Dieses Modell ist günstiger als jenes.",
  "de.c.151": "Mein Rad ist älter als deins, aber genauso schnell.",
  "de.c.152": "Es freut mich, dass wir uns wiedersehen.",
  "de.c.156": "Wir möchten morgen einkaufen gehen.",
};

const comparable = (text: string) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

export function examplesForPractice(
  unit: ConstructionUnit,
  task: PracticeTask,
): string[] {
  const protectedTasks = activePracticeTasks(unit).filter(
    (row) =>
      row.partition === "practice" &&
      row.stage === "retrieve" &&
      row.modality === "writing" &&
      row.answerPolicy === "closed",
  );
  const answers = [...protectedTasks, task]
    .flatMap((row) => [...row.acceptedAnswers, row.solution ?? ""])
    .map(comparable)
    .filter(Boolean);
  const distinct = (example: string) => {
    const text = comparable(example);
    return !answers.some((answer) => text.includes(answer));
  };
  const safe = unit.examples.filter(distinct);
  const alternative = alternatives[unit.id];
  return safe.length || !alternative || !distinct(alternative)
    ? safe
    : [alternative];
}
