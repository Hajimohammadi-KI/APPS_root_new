import { makeDiscourseSheet } from "./review-sheet";
type Language = "de" | "en";

// Parallel cases for an independent teaching review. They are not learner evidence.
const cases = {
  en: [
    "The evening course was shorter. However, more people finished it.",
    "I think the library should open on Sundays because many parents work on Saturdays.",
    "Our pilot included two towns. Furthermore, it covered a rural area. Furthermore, we interviewed commuters.",
    "The buses ran more often. For example, we had three evening departures instead of one.",
    "Dr. Lee revised the timetable. Therefore, costs may fall.",
    "The first group took the train. The second group went by bus.",
    "Fares fell during a mild winter. Consequently, cheaper tickets alone explain the rise in train use.",
    "I believe this approach always works because the two volunteers improved.",
    "The sample was small. Nevertheless, the findings support our proposal to some extent.",
    "Attendance did not always rise. In contrast, waiting times fell in both trials.",
    "Although the data cover a full year, the pattern could be local. For instance, both towns have a university.",
    "In May we added a bus. However hard we tried, we could not shorten the route. Unless demand grows, the service may end.",
  ],
  de: [
    "Der Abendkurs war kürzer. Dennoch haben ihn mehr Menschen abgeschlossen.",
    "Ich denke, die Bibliothek sollte sonntags öffnen, weil viele Eltern samstags arbeiten.",
    "Unser Versuch umfasste zwei Städte. Darüber hinaus bezogen wir eine ländliche Region ein. Darüber hinaus befragten wir Pendler.",
    "Die Busse fuhren öfter. Zum Beispiel gab es abends drei Abfahrten statt einer.",
    "Dr. Lang änderte den Fahrplan. Deshalb könnten die Kosten sinken.",
    "Die erste Gruppe fuhr mit dem Zug. Die zweite Gruppe nahm den Bus.",
    "In einem milden Winter sanken die Fahrpreise. Folglich lässt sich der Anstieg der Bahnfahrten allein durch günstigere Fahrkarten erklären.",
    "Ich glaube, dieser Ansatz funktioniert immer, weil die beiden Freiwilligen Fortschritte gemacht haben.",
    "Die Stichprobe war klein. Dennoch stützen die Ergebnisse unseren Vorschlag bis zu einem gewissen Grad.",
    "Die Teilnehmerzahl stieg nicht immer. Im Gegensatz dazu sanken die Wartezeiten in beiden Versuchen.",
    "Obwohl die Daten ein ganzes Jahr abdecken, könnte das Muster lokal begrenzt sein. Beispielsweise haben beide Städte eine Universität.",
    "Im Mai kam ein Bus hinzu. Die Strecke ist immer noch lang. Falls die Nachfrage gering bleibt, könnte die Linie eingestellt werden.",
  ],
};
// The browser and the CLI must issue the same 12 examples and current advice.
// Never substitute private learner writing for the fixed teacher review set.
export async function makeStandardReview(language: Language): Promise<string> {
  const html = await makeDiscourseSheet(
    language,
    cases[language].map((text, index) => ({
      text,
      level: index < 6 ? "C1" : "C2",
    })),
  );
  if (!html) throw Error("Invalid example set.");
  return html;
}

// The case IDs bind text and advice, but not the labels beside each choice.
// Compare all instructions, articles and controls as inert text. Changes to
// the offline save program alone should not invalidate older teacher returns.
export function teacherForm(html: string) {
  const start = html.indexOf("<main>");
  const end = html.lastIndexOf("</main>");
  if (start < 0 || end < start) return null;
  return html.slice(start, end).replaceAll("\r\n", "\n");
}

export async function isStandardReview(language: Language, html: string) {
  const form = teacherForm(html);
  return (
    form !== null && form === teacherForm(await makeStandardReview(language))
  );
}
