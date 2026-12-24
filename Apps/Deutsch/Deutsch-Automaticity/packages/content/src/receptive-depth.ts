import type { ReceptiveCheck, ReceptiveSample } from "./receptive-samples";
import { hearingQuestions } from "./receptive-hearing-questions";

type Feedback = readonly [fa: string, en: string, de: string];

/** تألیف تمرین است، نه حداقل رسمی CEFR؛ دادهٔ نسخهٔ قدیمی برای سابقه حفظ می‌شود. */
function check(
  question: string,
  questionFa: string,
  questionEn: string,
  options: readonly [string, string, string],
  correct: number,
  explanation: Feedback,
): ReceptiveCheck {
  return {
    question,
    questionFa,
    questionEn,
    options: options.map((label, index) => ({ id: String(index), label })),
    correctId: String(correct),
    hintFa:
      "جزئیات و محدودیت‌های همین متن را مقایسه کن؛ گزینه‌ای را انتخاب کن که ادعای اضافه ندارد.",
    hintEn:
      "Compare the details and limits in this text; avoid adding an unsupported claim.",
    hintDe:
      "Vergleiche die Angaben und Grenzen dieses Textes; ergänze keine unbelegte Behauptung.",
    explanationFa: explanation[0],
    explanationEn: explanation[1],
    explanationDe: explanation[2],
  };
}

const readings = {
  B2: [
    `In einem vierwöchigen Versuch konnten die Beschäftigten einer kleinen Abteilung ihren Arbeitsbeginn innerhalb eines festen Zeitfensters selbst wählen. In der anschließenden Befragung berichteten viele von höherer Zufriedenheit. Eine Kollegin konnte dadurch ihr Kind morgens zur Betreuung bringen, ohne jedes Mal einen Tausch vereinbaren zu müssen. Die Zahl der erledigten Aufträge blieb ungefähr gleich.

Die Auswertung enthält allerdings keine Angaben darüber, ob sich die Belastung auf bestimmte Personen verschoben hat. Außerdem nahm eine Abteilung mit vielen direkten Kundenkontakten nicht teil. Einige Beschäftigte befürchten, dass dort eine ähnliche Regelung schwieriger umzusetzen wäre. Langfristige Auswirkungen auf Zusammenarbeit und Gesundheit wurden nicht untersucht.

Das Team empfiehlt deshalb, den Versuch zu verlängern und feste Zeiten für die gemeinsame Erreichbarkeit zu vereinbaren. Vor einer dauerhaften Entscheidung sollen auch die bisher nicht beteiligten Arbeitsbereiche einbezogen werden. Die Leitung nennt den Versuch ermutigend, hält einen allgemeinen Erfolg aber noch nicht für bewiesen.`,
    `Nach einer Änderung der Öffnungszeiten kamen mehr Menschen in eine städtische Beratungsstelle. Sie war nun an zwei Tagen auch am frühen Abend geöffnet. Gleichzeitig begann eine Werbekampagne in Bussen und sozialen Medien. Mehrere Besucher berichteten, erst durch diese Hinweise von dem kostenlosen Angebot erfahren zu haben.

Im ersten Monatsbericht wird die höhere Besucherzahl als positives Ergebnis beschrieben. Die Daten zeigen jedoch nicht, welche Personen wegen der neuen Zeiten kamen und welche nur auf die Werbung reagierten. Auch wurde nicht erfasst, ob Menschen mit längeren Arbeitswegen weiterhin Schwierigkeiten hatten, einen Termin zu finden. Ein Mitarbeiter warnt deshalb davor, den Anstieg allein den Abendstunden zuzuschreiben.

Für die nächste Auswertung soll bei der Anmeldung freiwillig nach dem Anlass des Besuchs und nach zeitlichen Hindernissen gefragt werden. Die Öffnungszeiten bleiben währenddessen bestehen. Das Team möchte die Wirkung genauer verstehen, bevor es eine dauerhafte Ausweitung auf weitere Beratungsstellen empfiehlt.`,
    `Eine Stadt erprobt kostenlose Abendkurse in zwei Stadtteilen. Im ersten Halbjahr steigt die Zahl der Anmeldungen deutlich. Besonders häufig melden sich Menschen an, die ihre Arbeitszeit flexibel einteilen können. Die Kursleitung bewertet das Interesse positiv, möchte daraus aber noch keinen allgemeinen Zugangserfolg ableiten.

Eine Befragung von Interessierten, die nicht teilnehmen, nennt andere Hindernisse: wechselnde Schichten, fehlende Kinderbetreuung und schlechte Busverbindungen nach Kursende. Eine Teilnehmerin berichtet dagegen, dass gerade der Wegfall der Gebühr ihr die Anmeldung ermöglicht hat. Die Kostenfreiheit hat also einen Nutzen, beseitigt jedoch nicht jede Barriere.

Der Bericht empfiehlt, neben den Anmeldungen auch die tatsächlich erreichten Gruppen und regelmäßige Teilnahme zu untersuchen. Zunächst sollen zwei Kurse zu anderen Zeiten und ein kleines Betreuungsangebot erprobt werden. Ob diese Maßnahmen helfen, wird erst in der nächsten Runde geprüft. Eine weitere Werbekampagne allein hält das Team für keine ausreichende Antwort auf die beschriebenen Probleme.`,
    `Ein Verlag kündigt ein digitales Archiv mit Briefen, Fotografien und Zeitungsartikeln an. Die erste Mitteilung verspricht freien Zugang für Forschungszwecke und wird von mehreren Hochschulen begrüßt. Manche Leser verstehen die Ankündigung so, als dürften sie alle vorhandenen Bilder unmittelbar herunterladen und veröffentlichen.

Die spätere Nutzungsordnung ist genauer. Sie verlangt eine kostenlose Registrierung, erlaubt zunächst die Ansicht der Dokumente und schließt bestimmte Bildbestände aus. Für eine Veröffentlichung können zusätzliche Rechte erforderlich sein. Der Verlag erklärt, dass einige Materialien noch nicht vollständig erschlossen seien und bei anderen die Rechte Dritter berücksichtigt werden müssten.

Eine Rezension lobt die bessere Auffindbarkeit der Quellen. Sie warnt zugleich davor, freien Forschungszugang mit uneingeschränkter Nutzung gleichzusetzen. Die Hochschulbibliothek empfiehlt deshalb, vor der Verwendung eines konkreten Bildes die jeweilige Bestandsangabe und die Rechtehinweise zu lesen. Die positive Rezension ersetzt diese Prüfung nicht; sie bewertet den Nutzen des Projekts und erteilt keine Veröffentlichungserlaubnis.`,
  ],
  C1: [
    `Die Autorin hält die Ergebnisse einer Untersuchung zur digitalen Studienberatung für aufschlussreich. Befragt wurden ausschließlich Studierende zweier Universitäten, die bereits freiwillig einen Beratungstermin vereinbart hatten. Viele beschrieben kürzere Wege und eine bessere Vereinbarkeit mit ihren Lehrveranstaltungen. Die Autorin erkennt darin einen wichtigen Hinweis darauf, unter welchen Bedingungen das Angebot als hilfreich erlebt wird.

Sie warnt jedoch vor einer pauschalen Übertragung auf alle Hochschulen. Studierende ohne verlässlichen Internetzugang sind in der Befragung kaum vertreten; auch Personen, die einen Termin gar nicht erst buchen konnten, erscheinen nicht in der Auswertung. Eine hohe Zufriedenheit der erreichten Gruppe beantwortet deshalb noch nicht die Frage, ob das Angebot den Zugang für alle verbessert. Die Autorin fordert ausdrücklich keine Rückkehr zu ausschließlich persönlichen Terminen.

Für eine weiterführende Untersuchung schlägt sie vor, Hochschulen mit unterschiedlichen Beratungsstrukturen sowie bisher nicht erreichte Gruppen einzubeziehen. Dabei sollten Zugänglichkeit, Zufriedenheit und tatsächliche Nutzung getrennt dokumentiert werden. Ob andere Hochschulen ähnliche Erfahrungen machen, müsse gesondert geprüft werden. Ihre Position verbindet somit die Anerkennung eines begrenzten Befunds mit einer Kritik an dessen vorschneller Verallgemeinerung; sie erklärt die ursprüngliche Untersuchung weder für wertlos noch für abschließend.`,
    `Die Kommission befürwortet einen begrenzten Versuch mit flexiblen Arbeitszeiten in zwei Verwaltungsabteilungen. Anlass sind wiederholte Rückmeldungen von Beschäftigten, die private Verpflichtungen besser mit ihrem Arbeitsalltag vereinbaren möchten. Die Verwaltung erwartet außerdem, dass selbst gewählte Anfangszeiten die Zufriedenheit erhöhen könnten. Im Beschluss wird diese Erwartung jedoch nicht als bereits nachgewiesene Wirkung dargestellt.

Die Kommission empfiehlt, die Auswirkungen auf Erreichbarkeit und Arbeitsbelastung systematisch zu dokumentieren. Dabei soll nicht nur die Sicht der Teilnehmenden zählen: Auch Kolleginnen und Kollegen, die in festen Dienstzeiten arbeiten, sowie die Erfahrungen der Ratsuchenden müssen berücksichtigt werden. Insbesondere ist offen, ob kurzfristige Anfragen häufiger auf dieselben Personen entfallen. Eine insgesamt positive Zufriedenheitszahl würde diesen möglichen Verteilungseffekt nicht sichtbar machen.

Bevor die Regelung auf alle Abteilungen ausgeweitet wird, soll ein Bericht mit getrennten Angaben zu diesen Gruppen vorliegen. Bis dahin bleiben gemeinsame Erreichbarkeitszeiten verbindlich. Die Kommission lehnt flexible Arbeit damit nicht grundsätzlich ab; sie knüpft eine mögliche Ausweitung an überprüfbare Bedingungen. Aus der Zustimmung zum begrenzten Versuch lässt sich weder eine sofortige Einführung für alle noch die Behauptung ableiten, dass mögliche Nachteile bereits ausgeschlossen seien.`,
    `Ein Forschungsbericht beschreibt einen Zusammenhang zwischen dem Besuch freiwilliger Fortbildungen und beruflichem Aufstieg. Die Auswertung vergleicht Beschäftigte, die sich selbst für einen Kurs entschieden haben, mit Personen ohne Kursteilnahme. Angaben zur vorherigen Motivation, zur Unterstützung durch Vorgesetzte und zur bisherigen beruflichen Entwicklung fehlen. Der Bericht bezeichnet die Ergebnisse zunächst als Ausgangspunkt für weitere Fragen.

In der Pressemitteilung wird daraus eine sichere Wirkung der Fortbildung: Der Kursbesuch führe zum Aufstieg. Die Gutachterin akzeptiert den beobachteten Zusammenhang, beanstandet aber diesen Wechsel von einer Beschreibung zu einer kausalen Erklärung. Es sei ebenso denkbar, dass besonders motivierte Personen häufiger Kurse besuchen und zugleich eher neue Aufgaben übernehmen. Diese alternative Erklärung wird von den vorhandenen Daten weder bewiesen noch ausgeschlossen.

Die Gutachterin verlangt deshalb keine Streichung des beobachteten Zusammenhangs. Sie empfiehlt, die Überschrift vorsichtiger zu formulieren und bei einer nächsten Untersuchung mögliche Ausgangsunterschiede zu erfassen. Ein solcher Schritt würde die Unsicherheit verringern, ohne automatisch jede Kausalfrage zu lösen. Der Streit betrifft somit die Reichweite der Schlussfolgerung, nicht das bloße Vorliegen des berichteten Musters oder den grundsätzlichen Wert beruflicher Weiterbildung.`,
    `Ein Ausschuss empfiehlt, ein Pilotprojekt zur Beratung junger Berufstätiger fortzusetzen, jedoch zunächst ohne zusätzliche Standorte. Die bisherige Auswertung sei ermutigend: Die Teilnehmenden beschreiben die Gespräche überwiegend als hilfreich, und die Wartezeiten am beteiligten Standort sind gesunken. Der Ausschuss betont zugleich, dass die Daten von der Projektleitung selbst zusammengestellt wurden und noch nicht unabhängig überprüft sind.

Im Protokoll steht ausdrücklich, dass die Fortsetzung keine Zustimmung zu einer flächendeckenden Einführung bedeutet. Ein Mitglied fordert eine Untersuchung der Personen, die das Angebot abgebrochen haben; diese Gruppe fehlt im bisherigen Bericht. Ein anderes verweist auf die ungewöhnlich gute Personalausstattung des Pilotstandorts. Beide Hinweise betreffen die Aussagekraft der positiven Befunde, ohne diese bereits zu widerlegen.

Eine Überschrift meldet dennoch eine uneingeschränkte Unterstützung des gesamten Programms. Damit verwischt sie die Bedingungen und den begrenzten Gegenstand des Beschlusses. Für die nächste Sitzung soll die Projektleitung einen Plan zur unabhängigen Prüfung und zur Einbeziehung der fehlenden Gruppe vorlegen. Erst anschließend wird über zusätzliche Standorte beraten. Die Entscheidung lässt sich daher als begrenzte, an weitere Prüfung gebundene Unterstützung zusammenfassen; sie ist weder eine Ablehnung noch eine vorweggenommene Genehmigung des Ausbaus.`,
  ],
} as const;

const listening: Record<"B2" | "C1" | "C2", readonly string[]> = {
  B2: [
    `Moderatorin: Unsere Abteilung hat vier Wochen lang flexible Anfangszeiten erprobt. Was sagen die Beschäftigten?
Kollege: Viele sind zufriedener. Eine Kollegin konnte ihr Kind ohne Tausch zur Betreuung bringen. Die Zahl der Aufträge blieb ungefähr gleich.
Moderatorin: Ist damit ein dauerhafter Erfolg bewiesen?
Kollege: Nein. Wir wissen nicht, ob die Belastung anders verteilt ist. Die Abteilung mit vielen Kundenkontakten war gar nicht beteiligt. Auch langfristige Folgen für Gesundheit und Zusammenarbeit haben wir nicht untersucht.
Moderatorin: Was empfiehlt ihr?
Kollege: Den Versuch verlängern, gemeinsame Erreichbarkeitszeiten festlegen und die fehlenden Arbeitsbereiche einbeziehen. Das ist eine Grundlage für weitere Prüfung, keine fertige Regelung für alle.`,
    `Leiterin: Seit wir an zwei Tagen abends öffnen, kommen mehr Menschen in die Beratungsstelle.
Mitarbeiter: Zur gleichen Zeit begann aber auch die Werbung in Bussen und sozialen Medien. Einige Besucher haben erst dadurch von uns erfahren.
Leiterin: Können wir also sagen, dass nur die Abendstunden geholfen haben?
Mitarbeiter: Das zeigen die Daten nicht. Wir haben die Gründe für den Besuch noch nicht getrennt erfasst. Auch Hindernisse bei langen Arbeitswegen fehlen.
Leiterin: Dann fragen wir bei der Anmeldung freiwillig nach dem Anlass und nach Zeitproblemen. Die neuen Zeiten behalten wir vorerst. Über eine dauerhafte Ausweitung auf weitere Stellen entscheiden wir erst nach der genaueren Auswertung.`,
    `Reporterin: Die kostenlosen Abendkurse haben mehr Anmeldungen. Sind jetzt alle Zugangshürden beseitigt?
Kursleiter: Nein. Vor allem Personen mit flexiblen Arbeitszeiten nehmen teil. Eine Teilnehmerin konnte sich erst ohne die Gebühr anmelden; für sie hilft die Kostenfreiheit wirklich.
Reporterin: Und wer fehlt weiterhin?
Kursleiter: Interessierte mit wechselnden Schichten, ohne Kinderbetreuung oder ohne späten Bus. Mehr Werbung löst diese Probleme allein nicht.
Reporterin: Wie geht es weiter?
Kursleiter: Wir prüfen, welche Gruppen tatsächlich und regelmäßig teilnehmen. Zwei Kurse zu anderen Zeiten und ein kleines Betreuungsangebot werden erprobt. Ob sie helfen, wissen wir erst nach dieser nächsten Runde.`,
    `Bibliothekarin: Das neue Archiv bietet freien Zugang für Forschung. Darf ich deshalb jedes Bild sofort veröffentlichen?
Kollege: Nein. Die Nutzungsordnung verlangt eine kostenlose Registrierung. Bestimmte Bildbestände sind ausgeschlossen. Für eine Veröffentlichung können weitere Rechte nötig sein.
Bibliothekarin: Aber die Rezension lobt das Archiv.
Kollege: Sie lobt, dass Quellen besser auffindbar sind. Das ist keine Erlaubnis für jedes einzelne Bild. Einige Materialien sind noch nicht vollständig erschlossen, andere betreffen Rechte Dritter.
Bibliothekarin: Dann prüfe ich vor der Verwendung die konkrete Bestandsangabe und die Rechtehinweise. Freier Forschungszugang und unbegrenzte Nutzung bedeuten hier also nicht dasselbe.`,
  ],
  C1: [
    `Moderator: Sie finden die Untersuchung zur digitalen Studienberatung aufschlussreich und warnen trotzdem vor einer Verallgemeinerung. Warum?
Autorin: Wir haben nur Studierende zweier Universitäten befragt, die freiwillig einen Termin gebucht hatten. Viele waren mit den kurzen Wegen zufrieden. Das ist ein begrenzter, brauchbarer Befund.
Moderator: Wer fehlt darin?
Autorin: Menschen ohne verlässlichen Internetzugang und solche, die gar keinen Termin buchen konnten. Zufriedenheit unter den Erreichten zeigt noch keinen besseren Zugang für alle.
Moderator: Fordern Sie wieder ausschließlich persönliche Beratung?
Autorin: Nein. Ich möchte Hochschulen mit anderen Strukturen und bisher nicht erreichte Gruppen einbeziehen. Zugänglichkeit, Zufriedenheit und Nutzung sollten getrennt erfasst werden. Für andere Hochschulen bleibt die Übertragbarkeit offen; die ursprüngliche Untersuchung ist deshalb nicht wertlos.`,
    `Vorsitzende: Die Kommission unterstützt einen Versuch mit flexiblen Anfangszeiten in zwei Abteilungen. Die Zufriedenheit könnte steigen; bewiesen ist das noch nicht.
Kollege: Welche Bedingungen gelten für eine Ausweitung?
Vorsitzende: Ein Bericht muss Erreichbarkeit und Arbeitsbelastung getrennt dokumentieren. Dazu gehören die Sicht der Teilnehmenden, der Beschäftigten mit festen Diensten und der Ratsuchenden.
Kollege: Warum reicht eine positive Gesamtzahl nicht?
Vorsitzende: Sie kann verdecken, ob kurzfristige Anfragen immer bei denselben Personen landen. Diesen Verteilungseffekt müssen wir prüfen. Bis dahin gelten gemeinsame Erreichbarkeitszeiten.
Kollege: Die Zustimmung zum Versuch ist also keine Einführung für alle?
Vorsitzende: Genau. Eine mögliche Ausweitung bleibt an überprüfbare Bedingungen gebunden. Nachteile gelten noch nicht als ausgeschlossen.`,
    `Moderatorin: Ein Bericht verbindet freiwillige Fortbildung mit beruflichem Aufstieg. Die Presse nennt das eine sichere Wirkung. Was kritisieren Sie?
Gutachterin: Den Schluss von einem Zusammenhang auf eine Ursache. Die Kursteilnahme war selbst gewählt; Daten zur vorherigen Motivation und Unterstützung fehlen.
Moderatorin: Bestreiten Sie damit das beobachtete Muster?
Gutachterin: Nein. Motivierte Personen könnten sowohl eher Kurse besuchen als auch neue Aufgaben übernehmen. Diese alternative Erklärung ist noch ebenso wenig bewiesen wie ausgeschlossen.
Moderatorin: Was soll geändert werden?
Gutachterin: Die Überschrift sollte vorsichtiger sein. Eine neue Untersuchung sollte Ausgangsunterschiede erfassen. Das verringert Unsicherheit, löst aber nicht automatisch jede Kausalfrage. Meine Kritik betrifft die Reichweite der Schlussfolgerung, nicht den grundsätzlichen Wert von Weiterbildung.`,
    `Reporterin: Ein Ausschuss hat ein Beratungsprojekt fortgesetzt. Eine Überschrift spricht von uneingeschränkter Unterstützung des ganzen Programms.
Ausschussmitglied: Unser Beschluss gilt nur für den bestehenden Pilotstandort. Zusätzliche Standorte sind noch nicht genehmigt. Die positiven Daten stammen von der Projektleitung und wurden noch nicht unabhängig überprüft.
Reporterin: Welche Angaben fehlen?
Ausschussmitglied: Die Erfahrungen der Personen, die abgebrochen haben. Außerdem ist der Pilotstandort ungewöhnlich gut mit Personal ausgestattet. Das widerlegt die positiven Befunde nicht, begrenzt aber ihre Aussagekraft.
Reporterin: Was passiert als Nächstes?
Ausschussmitglied: Zur nächsten Sitzung brauchen wir einen Plan für die unabhängige Prüfung und für die fehlende Gruppe. Erst danach beraten wir den Ausbau. Die Unterstützung ist also begrenzt und an Prüfung gebunden.`,
  ],
  C2: [
    `Moderatorin: Im Gutachten klingt das Beratungsangebot überzeugend. Ist seine Wirksamkeit schon bewiesen?
Gutachterin: Das Konzept beschreibt Zuständigkeiten und Beschwerden klar. Ob die Fristen im Alltag eingehalten werden, lässt sich daraus nicht ableiten. Für Standorte mit wenig Personal fehlen Erfahrungen.
Moderatorin: Ein Standort hat doch bereits etwas erprobt.
Gutachterin: Nur einen Teil des Verfahrens und nur zwei Wochen. Rückfragen wurden als kürzer erlebt; Bearbeitungszeiten und Beschwerden wurden nicht systematisch ausgewertet. Die interne Notiz nennt das eine Vorbereitung einer späteren Prüfung.
Moderatorin: Dann ist die öffentliche Behauptung eines bereits bewiesenen Erfolgs zu weitgehend?
Gutachterin: Ja. Plausibilität und erste Eindrücke rechtfertigen weitere Erprobung. Sie ersetzen keinen Wirksamkeitsnachweis und klären die Übertragbarkeit nicht.`,
    `Redakteurin: Was wissen wir über die verschobene Sitzung?
Rechercheur: Der Zeuge hörte am Montag vor der Pause die Vorsitzende darüber sprechen. Wegen des gleichzeitigen Technikausfalls vermutet er einen Zusammenhang. Er beobachtete keine förmliche Eintragung; Antragsteller und förmlichen Beschlusszeitpunkt kennt er nicht.
Redakteurin: Was ergänzt die E-Mail?
Rechercheur: Am Montagnachmittag nennt sie fehlende Unterlagen als Begründung und Donnerstag als gewünschten Entscheidungstag. Sie prüft technische Gründe nicht unabhängig.
Redakteurin: Und der Protokolleintrag?
Rechercheur: Am Dienstag bestätigt er Donnerstag als neuen Termin, nennt aber weder Antragsteller noch Ursache. Wir können die Verschiebung berichten. Eine einzige bewiesene Ursache oder eine exakte förmliche Beschlusszeit geben die Quellen nicht her.`,
    `Moderator: Die Stadt möchte Fahrtdaten ein Jahr lang speichern, um Buslinien für ungewöhnliche Arbeitszeiten besser zu planen und saisonale Unterschiede zu erkennen. Lehnen die Bewohner dieses Ziel ab?
Bewohnerin: Nein. Wir unterstützen bessere Busangebote. Wir bezweifeln, dass dafür identifizierbare Wege notwendig sind. Bewegungsmuster könnten gefährdete Personen erkennbar machen. Freiwillige Zustimmung ist schwierig, wenn Busfahren praktisch an die Auswertung gekoppelt ist.
Moderator: Welche Alternative steht zur Diskussion?
Bewohnerin: Zunächst weniger identifizierbare Daten und kürzere Aufbewahrung erproben. Gleichzeitig soll offenstehen, welche Planungsfragen damit unbeantwortet bleiben.
Moderator: Also kein Versprechen, dass Datenschutz jeden Zielkonflikt auflöst?
Bewohnerin: Genau. Wir trennen das geteilte Ziel von der Frage nach einem verhältnismäßigen Mittel.`,
    `Moderatorin: Die Verwaltung will Formulare abschaffen. Wie funktioniert das?
Kolumnist: Jede Abteilung muss auf zwölf Seiten erklären, welche Formulare überflüssig sind. Wer das neue Formular kürzen möchte, braucht noch einen Vordruck. Ein neuer Ausschuss prüft den bisherigen, und der bisherige kontrolliert den neuen.
Moderatorin: Sie schreiben dazu, weniger Papier entstehe endlich durch mehr Papier. Ist das ein ernstes Lob?
Kolumnist: Der zustimmende Ton legt den Widerspruch offen. Mehr Kontrolle wird als Vereinfachung gefeiert. Ohne diesen Zusammenhang könnte ein isolierter Satz wie Zustimmung wirken.
Moderatorin: Erklären Sie damit jede Dokumentation für nutzlos?
Kolumnist: Nein. Die Ironie kritisiert dieses Verfahren und sein eigenes Versprechen, nicht jede denkbare Dokumentation.`,
  ],
};

// Jede Zusatzfrage hat eine eigene Definition; die erste Frage und ihre Antwort-IDs bleiben erhalten.
const extra: Record<string, readonly (readonly ReceptiveCheck[])[]> = {
  A1: [
    [
      check(
        "Wann bleibt die Bibliothek geschlossen?",
        "کتابخانه چه روزی بسته می‌ماند؟",
        "When is the library closed?",
        ["Am Samstag.", "Heute um zehn Uhr.", "Jeden Vormittag."],
        0,
        [
          "شنبه روز تعطیلی است؛ ساعت ده زمان بازشدن امروز است.",
          "Saturday is the closed day; ten is today's opening time.",
          "Am Samstag bleibt sie geschlossen; zehn Uhr ist die heutige Öffnungszeit.",
        ],
      ),
    ],
    [
      check(
        "Wie fährt Mina zum Termin?",
        "مینا با چه وسیله‌ای به قرار می‌رود؟",
        "How does Mina get to the appointment?",
        ["Mit dem Auto.", "Mit dem Bus.", "Zu Fuß."],
        1,
        [
          "متن برای رفتن به قرار، اتوبوس را نام می‌برد.",
          "The text names the bus for her journey to the appointment.",
          "Im Text fährt Mina mit dem Bus zum Termin.",
        ],
      ),
    ],
    [
      check(
        "Was macht Sara nach dem Lernen?",
        "سارا بعد از یادگیری چه می‌کند؟",
        "What does Sara do after studying?",
        [
          "Sie öffnet die Bäckerei.",
          "Sie beginnt die Arbeit.",
          "Sie besucht ihre Schwester.",
        ],
        2,
        [
          "بازدید از خواهر بعد از یادگیری است.",
          "She visits her sister after studying.",
          "Nach dem Lernen besucht sie ihre Schwester.",
        ],
      ),
    ],
    [
      check(
        "Warum geht Amir zu einem anderen Laden?",
        "چرا امیر به فروشگاه دیگری می‌رود؟",
        "Why does Amir go to another shop?",
        [
          "Im ersten Laden fehlt Milch.",
          "Er braucht noch Äpfel.",
          "Brot gibt es nur zu Hause.",
        ],
        0,
        [
          "شیر در فروشگاه اول نیست؛ سیب در خانه دارد و نان را خریده است.",
          "Milk is unavailable in the first shop; he already has apples and buys bread.",
          "Im ersten Laden gibt es keine Milch; Äpfel hat er und Brot kauft er dort.",
        ],
      ),
    ],
  ],
  A2: [
    [
      check(
        "Was ändert Nora außer dem Verkehrsmittel?",
        "نورا علاوه بر وسیلهٔ سفر چه چیزی را تغییر می‌دهد؟",
        "What else does Nora change besides the transport?",
        [
          "Sie fährt einen Tag später.",
          "Sie fährt eine Stunde früher los.",
          "Sie fährt gar nicht mehr.",
        ],
        1,
        [
          "متن می‌گوید یک ساعت زودتر راه می‌افتد، نه یک روز دیرتر.",
          "She leaves one hour earlier, not a day later.",
          "Sie fährt eine Stunde früher los und nicht einen Tag später.",
        ],
      ),
    ],
    [
      check(
        "Wo ist der neue Treffpunkt?",
        "محل قرار تازه کجاست؟",
        "Where is the new meeting place?",
        [
          "Bei der Freundin zu Hause.",
          "Im Büro am Donnerstag.",
          "Im Café am Bahnhof.",
        ],
        2,
        [
          "قرار جمعه در کافهٔ نزدیک ایستگاه است.",
          "The Friday meeting is at the café by the station.",
          "Der neue Treffpunkt ist das Café am Bahnhof.",
        ],
      ),
    ],
    [
      check(
        "Welche Angabe bleibt gleich?",
        "کدام اطلاعات ثابت می‌ماند؟",
        "Which detail stays the same?",
        [
          "Der Unterrichtsraum.",
          "Die Uhrzeit acht Uhr.",
          "Leas Kenntnis der neuen Zeit.",
        ],
        0,
        [
          "اتاق همان است؛ زمان از هشت به نه تغییر کرده است.",
          "The room stays the same; the start moves from eight to nine.",
          "Der Raum bleibt gleich; der Beginn verschiebt sich von acht auf neun.",
        ],
      ),
    ],
    [
      check(
        "Was machen beide am Samstag?",
        "این دو شنبه چه می‌کنند؟",
        "What do both do on Saturday?",
        [
          "Sie wandern trotz Regen.",
          "Sie bleiben zu Hause.",
          "Sie besuchen das Museum.",
        ],
        1,
        [
          "شنبه در خانه می‌مانند؛ موزه را یکشنبه می‌بینند.",
          "They stay home on Saturday and visit the museum on Sunday.",
          "Am Samstag bleiben sie zu Hause; am Sonntag gehen sie ins Museum.",
        ],
      ),
    ],
  ],
  B1: [
    [
      check(
        "Was plant die Stadt als nächsten Schritt?",
        "گام بعدی شهر چیست؟",
        "What does the city plan to do next?",
        [
          "Den Park sofort bauen.",
          "Alle Parkplätze schließen.",
          "Den Plan nächste Woche erneut prüfen.",
        ],
        2,
        [
          "بررسی دوباره برای هفتهٔ بعد اعلام شده؛ ساخت فوری تصمیم متن نیست.",
          "A new review is planned for next week; immediate building is not stated.",
          "Die Stadt will den Plan nächste Woche erneut prüfen; ein sofortiger Bau ist nicht beschlossen.",
        ],
      ),
    ],
    [
      check(
        "Warum ist noch keine Nutzung ausgewählt?",
        "چرا هنوز یک کاربرد انتخاب نشده است؟",
        "Why has a use not been chosen yet?",
        [
          "Die Bewohner sollen zuerst befragt werden.",
          "Der Raum wurde verkauft.",
          "Alle wünschen ausschließlich einen Leseraum.",
        ],
        0,
        [
          "دو پیشنهاد وجود دارد و نظرخواهی باید پیش از انتخاب انجام شود.",
          "There are two proposals and consultation must precede the choice.",
          "Es gibt zwei Vorschläge; vor der Auswahl sollen die Bewohner befragt werden.",
        ],
      ),
    ],
    [
      check(
        "Welche Frage ist noch offen?",
        "کدام پرسش هنوز باز است؟",
        "Which question remains open?",
        [
          "Ob alle eine eigene Küche haben.",
          "Ob der Raum am gewünschten Tag frei ist.",
          "Ob die Kosten geteilt werden sollen.",
        ],
        1,
        [
          "تقسیم هزینه تصویب شده؛ آزادبودن اتاق در روز موردنظر هنوز بررسی نشده است.",
          "Sharing costs is decided; availability on the desired day is still unknown.",
          "Die Kostenteilung ist beschlossen; ob der Raum am gewünschten Tag frei ist, bleibt offen.",
        ],
      ),
    ],
    [
      check(
        "Was möchte die Leitung vor einer dauerhaften Änderung zusätzlich berücksichtigen?",
        "مدیریت پیش از تغییر دائمی چه چیزی را هم می‌خواهد در نظر بگیرد؟",
        "What else does management want to consider before a permanent change?",
        [
          "Nur die Busfahrzeiten.",
          "Nur die erste Versuchswoche.",
          "Die Erfahrungen der Frühschicht.",
        ],
        2,
        [
          "تجربهٔ شیفت صبح باید پیش از تغییر دائمی لحاظ شود.",
          "The early shift's experience must be considered before a permanent change.",
          "Vor einer dauerhaften Änderung sollen auch die Erfahrungen der Frühschicht berücksichtigt werden.",
        ],
      ),
    ],
  ],
  B2: [
    [
      check(
        "Was geschah mit der Zahl der erledigten Aufträge?",
        "تعداد سفارش‌های انجام‌شده چه تغییری کرد؟",
        "What happened to the number of completed orders?",
        [
          "Sie blieb ungefähr gleich.",
          "Sie wurde nicht mehr gezählt.",
          "Sie stieg langfristig nachweislich an.",
        ],
        0,
        [
          "تعداد تقریباً ثابت ماند؛ افزایش بلندمدت اثبات نشده است.",
          "The number stayed roughly unchanged; a long-term rise is not established.",
          "Die Zahl blieb ungefähr gleich; ein langfristiger Anstieg wurde nicht belegt.",
        ],
      ),
      check(
        "Warum sollen weitere Arbeitsbereiche einbezogen werden?",
        "چرا بخش‌های کاری دیگری باید وارد بررسی شوند؟",
        "Why should other work areas be included?",
        [
          "Alle Bereiche hatten bereits dieselben Bedingungen.",
          "Die bisher fehlende Abteilung mit Kundenkontakten könnte andere Bedingungen haben.",
          "Die Beschäftigten waren ausnahmslos unzufrieden.",
        ],
        1,
        [
          "بخش دارای تماس زیاد با مشتری شرکت نکرده و شرایطش ممکن است متفاوت باشد.",
          "The customer-facing department did not participate and may face different conditions.",
          "Die Abteilung mit vielen Kundenkontakten nahm nicht teil und kann andere Bedingungen haben.",
        ],
      ),
    ],
    [
      check(
        "Welche Änderung fand gleichzeitig mit den längeren Öffnungszeiten statt?",
        "چه تغییری هم‌زمان با ساعات طولانی‌تر رخ داد؟",
        "What changed at the same time as the longer hours?",
        [
          "Das Angebot wurde kostenpflichtig.",
          "Alle anderen Stellen schlossen.",
          "Eine Werbekampagne begann.",
        ],
        2,
        [
          "تبلیغات در اتوبوس‌ها و شبکه‌های اجتماعی هم‌زمان آغاز شد.",
          "Advertising in buses and social media began at the same time.",
          "Gleichzeitig begann Werbung in Bussen und sozialen Medien.",
        ],
      ),
      check(
        "Was soll die nächste Auswertung verbessern?",
        "بررسی بعدی قرار است چه چیزی را بهتر روشن کند؟",
        "What should the next evaluation clarify?",
        [
          "Besuchsanlässe und zeitliche Hindernisse sollen freiwillig erfragt werden.",
          "Die Öffnungszeiten sollen ohne weitere Daten überall gelten.",
          "Alle Besucher sollen zur Werbewirkung dieselbe Antwort geben.",
        ],
        0,
        [
          "پرسش اختیاری دربارهٔ علت مراجعه و مانع زمانی، کمبود دادهٔ کنونی را هدف می‌گیرد.",
          "Optional questions about visit reasons and time barriers address the current missing data.",
          "Freiwillige Fragen zu Besuchsanlässen und zeitlichen Hindernissen sollen die Datenlücken verkleinern.",
        ],
      ),
    ],
    [
      check(
        "Welche Hindernisse bestehen trotz Kostenfreiheit weiter?",
        "با وجود رایگان‌بودن چه موانعی باقی مانده‌اند؟",
        "Which barriers remain despite free tuition?",
        [
          "Ausschließlich die Kursgebühr.",
          "Schichtarbeit, Kinderbetreuung und schlechte Busverbindungen nach Kursende.",
          "Nur fehlende Werbung bei bereits Teilnehmenden.",
        ],
        1,
        [
          "شیفت کاری، مراقبت کودک و مسیر برگشت از موانع نام‌برده هستند.",
          "Shift work, childcare and the journey home are named barriers.",
          "Schichtarbeit, Kinderbetreuung und Busverbindungen nach Kursende werden als Hindernisse genannt.",
        ],
      ),
      check(
        "Welche Aussage über die neuen Maßnahmen ist gedeckt?",
        "کدام گزاره دربارهٔ اقدام‌های تازه پشتیبانی می‌شود؟",
        "Which statement about the new measures is supported?",
        [
          "Ihre Wirkung ist bereits sicher nachgewiesen.",
          "Sie ersetzen jede weitere Befragung.",
          "Andere Kurszeiten und Betreuung werden erst erprobt.",
        ],
        2,
        [
          "زمان‌بندی متفاوت و مراقبت کودک برنامهٔ آزمایشی بعدی‌اند؛ اثر هنوز معلوم نیست.",
          "Different times and childcare are the next trial; their effect is not yet known.",
          "Andere Kurszeiten und Betreuung sind die nächste Erprobung; ihre Wirkung steht noch nicht fest.",
        ],
      ),
    ],
    [
      check(
        "Was verlangt die Nutzungsordnung für den Zugang?",
        "مقررات برای دسترسی چه می‌خواهد؟",
        "What do the rules require for access?",
        [
          "Eine kostenlose Registrierung.",
          "Eine Rezension als persönliche Erlaubnis.",
          "Eine Veröffentlichung aller Bilder.",
        ],
        0,
        [
          "ثبت‌نام رایگان شرط دسترسی است؛ این شرط مجوز انتشار همهٔ تصاویر نیست.",
          "Free registration is required; it is not permission to publish every image.",
          "Eine kostenlose Registrierung ist nötig; sie erlaubt nicht die Veröffentlichung aller Bilder.",
        ],
      ),
      check(
        "Warum ersetzt die positive Rezension keine Rechteprüfung?",
        "چرا نقد مثبت جای بررسی حقوق استفاده را نمی‌گیرد؟",
        "Why does the positive review not replace a rights check?",
        [
          "Sie beweist, dass kein Dritter Rechte besitzt.",
          "Sie bewertet den Nutzen des Archivs und erteilt keine Bildrechte.",
          "Sie hebt die Ausnahmen der Ordnung auf.",
        ],
        1,
        [
          "نقد دربارهٔ سودمندی و یافتن منابع است؛ اجازهٔ انتشار تصویر صادر نمی‌کند.",
          "The review judges usefulness and discoverability; it does not grant publication rights.",
          "Die Rezension bewertet Nutzen und Auffindbarkeit; sie erteilt keine Veröffentlichungserlaubnis.",
        ],
      ),
    ],
  ],
  C1: [
    [
      check(
        "Welche Gruppe ist in der Auswertung kaum oder nicht sichtbar?",
        "کدام گروه در بررسی کم‌رنگ یا غایب است؟",
        "Which group is poorly represented or absent?",
        [
          "Studierende mit bereits gebuchten Terminen.",
          "Alle Befragten beider Universitäten.",
          "Menschen ohne verlässlichen Internetzugang oder ohne gebuchten Termin.",
        ],
        2,
        [
          "نمونه از افرادی است که توانسته‌اند وقت بگیرند؛ مشکلات دسترسی و رزرو کم‌نماینده‌اند.",
          "The sample contains people who booked; internet and booking barriers are underrepresented.",
          "Erfasst sind Buchende; fehlender Internetzugang und Buchungshindernisse sind kaum vertreten.",
        ],
      ),
      check(
        "Welche nächste Untersuchung entspricht der Position der Autorin?",
        "کدام بررسی بعدی با موضع نویسنده هماهنگ است؟",
        "Which next study fits the author's position?",
        [
          "Andere Hochschulen und bisher nicht erreichte Gruppen einbeziehen; Zugang und Zufriedenheit getrennt erfassen.",
          "Nur dieselben zufriedenen Personen erneut zählen und auf alle schließen.",
          "Jede digitale Beratung ohne weitere Prüfung abschaffen.",
        ],
        0,
        [
          "پیشنهاد، گسترش نمونه و تفکیک دسترسی از رضایت است؛ حذف کامل پیشنهاد نشده است.",
          "She proposes broader sampling and separating access from satisfaction, not abolishing the service.",
          "Sie schlägt eine breitere Stichprobe und die Trennung von Zugang und Zufriedenheit vor, keine Abschaffung.",
        ],
      ),
    ],
    [
      check(
        "Was könnte eine positive Gesamtzufriedenheit verdecken?",
        "رضایت کلی مثبت چه چیزی را ممکن است پنهان کند؟",
        "What might positive overall satisfaction conceal?",
        [
          "Dass überhaupt jemand teilnimmt.",
          "Dass kurzfristige Anfragen immer dieselben Personen belasten.",
          "Dass bereits alle Nachteile ausgeschlossen sind.",
        ],
        1,
        [
          "میانگین رضایت ممکن است انتقال بار درخواست‌ها به افراد ثابت را نشان ندهد.",
          "An overall satisfaction figure may hide repeated requests falling on the same people.",
          "Eine Gesamtzahl kann verdecken, dass kurzfristige Anfragen immer dieselben Personen treffen.",
        ],
      ),
      check(
        "Wessen Erfahrungen sollen zusätzlich zu denen der Teilnehmenden erfasst werden?",
        "تجربهٔ چه کسانی علاوه بر شرکت‌کنندگان باید ثبت شود؟",
        "Whose experience should be recorded in addition to participants'?",
        [
          "Nur die der Kommissionsleitung.",
          "Nur die bereits zufriedener Personen.",
          "Die Erfahrungen der Beschäftigten mit festen Diensten und die der Ratsuchenden.",
        ],
        2,
        [
          "کارکنان دارای ساعت ثابت و مراجعه‌کنندگان هم باید در بررسی باشند.",
          "Staff working fixed hours and service users must also be included.",
          "Beschäftigte mit festen Diensten und Ratsuchende sollen ebenfalls berücksichtigt werden.",
        ],
      ),
    ],
    [
      check(
        "Welche alternative Erklärung bleibt offen?",
        "کدام تبیین جایگزین همچنان باز است؟",
        "Which alternative explanation remains possible?",
        [
          "Motivierte Personen besuchen eher Kurse und übernehmen eher neue Aufgaben.",
          "Die Fortbildung ist sicher wirkungslos.",
          "Die Kursteilnahme wurde zufällig zugeteilt.",
        ],
        0,
        [
          "خودانتخابی و انگیزهٔ پیشین می‌توانند هر دو رفتار را همراه کنند؛ این تبیین هم اثبات نشده است.",
          "Self-selection and prior motivation may relate to both outcomes; this explanation is not itself proved.",
          "Selbstauswahl und vorherige Motivation können mit beidem zusammenhängen; auch diese Erklärung ist nicht bewiesen.",
        ],
      ),
      check(
        "Welche Änderung verlangt die Gutachterin ausdrücklich nicht?",
        "کارشناس صریحاً خواهان کدام تغییر نیست؟",
        "Which change does the reviewer explicitly not demand?",
        [
          "Eine vorsichtigere Überschrift.",
          "Die Streichung des beobachteten Zusammenhangs.",
          "Die Erfassung möglicher Ausgangsunterschiede.",
        ],
        1,
        [
          "او رابطهٔ مشاهده‌شده را حفظ می‌کند و دربارهٔ تفسیر علت‌ومعلولی احتیاط می‌خواهد.",
          "She retains the observed association and calls for caution about causality.",
          "Sie behält den beobachteten Zusammenhang bei und fordert Vorsicht bei der kausalen Deutung.",
        ],
      ),
    ],
    [
      check(
        "Welche Angaben fehlen im bisherigen Bericht?",
        "چه اطلاعاتی در گزارش فعلی وجود ندارد؟",
        "Which information is missing from the current report?",
        [
          "Dass es einen Pilotstandort gibt.",
          "Dass Teilnehmende Gespräche hilfreich fanden.",
          "Die Erfahrungen der Personen, die abgebrochen haben.",
        ],
        2,
        [
          "تجربهٔ افرادی که انصراف داده‌اند در گزارش نیست.",
          "The experiences of people who dropped out are absent.",
          "Die Erfahrungen der Personen mit Abbruch fehlen im bisherigen Bericht.",
        ],
      ),
      check(
        "Warum ist die Überschrift über uneingeschränkte Unterstützung irreführend?",
        "چرا عنوان حمایت بی‌قیدوشرط گمراه‌کننده است؟",
        "Why is the headline about unconditional support misleading?",
        [
          "Sie lässt Begrenzung, Bedingungen und ausstehende unabhängige Prüfung verschwinden.",
          "Sie berichtet korrekt eine bereits genehmigte Ausweitung.",
          "Sie bezeichnet die positiven Ergebnisse als endgültig widerlegt.",
        ],
        0,
        [
          "تصمیم به ادامهٔ محدود و بررسی بیشتر وابسته است؛ گسترش هنوز تصویب نشده است.",
          "The decision is limited and conditional on further review; expansion is not approved.",
          "Der Beschluss ist begrenzt und an weitere Prüfung gebunden; der Ausbau ist noch nicht genehmigt.",
        ],
      ),
    ],
  ],
  C2: [
    [
      check(
        "Welche Messungen fehlen im kurzen Standortversuch?",
        "کدام سنجش‌ها در آزمایش کوتاه محل انجام نشده است؟",
        "Which measurements are absent from the short site trial?",
        [
          "Die Beschreibung von Zuständigkeiten im Konzept.",
          "Systematische Bearbeitungszeiten und Auswertung von Beschwerden.",
          "Der ausdrückliche Hinweis auf eine spätere Prüfung.",
        ],
        1,
        [
          "زمان پردازش و شکایت‌ها منظم ارزیابی نشده‌اند؛ توصیف طرح جای آن‌ها نیست.",
          "Processing times and complaints were not systematically evaluated; a concept description does not replace them.",
          "Bearbeitungszeiten und Beschwerden wurden nicht systematisch ausgewertet; die Konzeptbeschreibung ersetzt das nicht.",
        ],
      ),
      check(
        "Welche Übertragung bleibt besonders unbegründet?",
        "کدام تعمیم به‌ویژه بدون پشتوانه است؟",
        "Which transfer is particularly unsupported?",
        [
          "Dass weitere Erprobung sinnvoll sein könnte.",
          "Dass das Konzept Zuständigkeiten beschreibt.",
          "Dass der Erfolg auch an schwach besetzten Standorten feststeht.",
        ],
        2,
        [
          "دربارهٔ محل‌های کم‌کارمند تجربه‌ای نداریم؛ موفقیت آن‌ها ثابت نیست.",
          "There is no experience from understaffed sites; their success is not established.",
          "Für Standorte mit wenig Personal fehlen Erfahrungen; ihr Erfolg steht nicht fest.",
        ],
      ),
    ],
    [
      check(
        "Was bestätigt der Protokolleintrag unabhängig von den berichteten Gründen?",
        "صورت‌جلسه مستقل از علت‌های گزارش‌شده چه چیزی را تأیید می‌کند؟",
        "What does the record confirm apart from reported reasons?",
        [
          "Donnerstag als neuen Entscheidungstermin.",
          "Den technischen Ausfall als alleinige Ursache.",
          "Die Identität des ursprünglichen Antragstellers.",
        ],
        0,
        [
          "صورت‌جلسه فقط روز پنج‌شنبه را به‌عنوان زمان تازه تأیید می‌کند.",
          "The record confirms Thursday as the new decision date only.",
          "Der Eintrag bestätigt Donnerstag als neuen Entscheidungstermin, nicht Ursache oder Antragsteller.",
        ],
      ),
      check(
        "Warum ist die Erwähnung vor der Pause kein exakter förmlicher Beschlusszeitpunkt?",
        "چرا اشارهٔ پیش از استراحت زمان دقیق تصمیم رسمی نیست؟",
        "Why is the mention before the break not an exact formal decision time?",
        [
          "Die E-Mail legt den Beschluss bereits genau auf Montagvormittag fest.",
          "Der Zeuge hörte eine Erwähnung, beobachtete aber keine förmliche Eintragung.",
          "Die Bestätigung am Dienstag beweist den ursprünglichen Beschlusszeitpunkt.",
        ],
        1,
        [
          "شنیدن اشاره با مشاهدهٔ ثبت رسمی فرق دارد؛ شاهد دومی را ندیده است.",
          "Hearing a mention differs from observing a formal entry; the witness did not see the latter.",
          "Eine Erwähnung zu hören ist keine Beobachtung der förmlichen Eintragung; Letztere hat der Zeuge nicht gesehen.",
        ],
      ),
    ],
    [
      check(
        "Warum schlägt die Stadt ursprünglich eine Aufbewahrung von einem Jahr vor?",
        "چرا شهر در ابتدا نگهداری یک‌ساله را پیشنهاد می‌کند؟",
        "Why does the city initially propose one year's retention?",
        [
          "Damit jede Zustimmung automatisch freiwillig wird.",
          "Weil die Bewohner jede Busplanung ablehnen.",
          "Damit saisonale Unterschiede sichtbar werden.",
        ],
        2,
        [
          "توجیه ذکرشده دیدن تفاوت‌های فصلی است؛ این توجیه ضرورت همهٔ شیوه‌ها را ثابت نمی‌کند.",
          "The stated aim is to see seasonal differences; it does not prove every proposed method necessary.",
          "Genannt werden saisonale Unterschiede; das belegt nicht die Notwendigkeit jedes Mittels.",
        ],
      ),
      check(
        "Was verlangt die überarbeitete Empfehlung zusätzlich zur sparsameren Datennutzung?",
        "توصیهٔ اصلاح‌شده علاوه بر دادهٔ کمتر چه می‌خواهد؟",
        "What does the revised recommendation require besides less identifying data?",
        [
          "Offenzulegen, welche Planungsfragen unbeantwortet bleiben.",
          "Zu behaupten, dass keinerlei Zielkonflikt mehr besteht.",
          "Den anerkannten Nutzen vollständig zu bestreiten.",
        ],
        0,
        [
          "محدودیت اطلاعات برنامه‌ریزی باید آشکار بماند؛ حل کامل تعارض ادعا نشده است.",
          "Remaining planning limitations must be disclosed; a complete removal of tradeoffs is not claimed.",
          "Offene Planungsfragen sollen benannt werden; die vollständige Auflösung des Zielkonflikts wird nicht behauptet.",
        ],
      ),
    ],
    [
      check(
        "Wovon hängt das Verständnis der übertriebenen Zustimmung ab?",
        "فهم موافقت اغراق‌آمیز به چه وابسته است؟",
        "What makes the exaggerated approval understandable?",
        [
          "Von einem unabhängigen Nachweis höherer Effizienz.",
          "Vom Bezug auf das Vereinfachungsversprechen und die zusätzlichen Kontrollen.",
          "Von der Annahme, jede Dokumentation sei wertlos.",
        ],
        1,
        [
          "لحن موافق در کنار کنترل اضافی و وعدهٔ ساده‌سازی معنای انتقادی پیدا می‌کند.",
          "The approving tone becomes critical beside extra controls and the promise of simplification.",
          "Der zustimmende Ton wird durch zusätzliche Kontrollen und das Vereinfachungsversprechen als Kritik erkennbar.",
        ],
      ),
      check(
        "Welche neue Regel veranschaulicht den Widerspruch besonders direkt?",
        "کدام قاعدهٔ تازه تناقض را مستقیم‌تر نشان می‌دهد؟",
        "Which new rule most directly illustrates the contradiction?",
        [
          "Ein Formular wird ohne Antrag gekürzt.",
          "Alle Ausschüsse werden ersatzlos abgeschafft.",
          "Für die Kürzung des neuen Vordrucks ist ein weiterer Vordruck nötig.",
        ],
        2,
        [
          "برای کم‌کردن فرم جدید، فرم دیگری لازم است؛ همان ابزار اضافی با هدف کاهش کاغذ تناقض دارد.",
          "Shortening the new form requires another form, directly conflicting with the paper-reduction aim.",
          "Für die Kürzung braucht es einen weiteren Vordruck; dieses zusätzliche Mittel widerspricht dem Ziel der Papierreduktion.",
        ],
      ),
    ],
  ],
};

export function deepenReceptiveSample(
  sample: ReceptiveSample,
  index: number,
): ReceptiveSample {
  const level = sample.level;
  const additionalChecks =
    extra[level]?.[index] ?? sample.additionalChecks ?? [];
  const passage =
    level === "B2" || level === "C1"
      ? (readings[level][index] ?? sample.passage)
      : sample.passage;
  const spoken =
    (level === "B2" || level === "C1" || level === "C2"
      ? listening[level][index]
      : undefined) ?? sample.listeningPassage;
  const listeningChecks =
    sample.listeningChecks ??
    [sample, ...additionalChecks].map((row, questionIndex) => {
      const wording =
        level === "B2" || level === "C1" || level === "C2"
          ? hearingQuestions[level][index]?.[questionIndex]
          : undefined;
      return {
        ...row,
        question: wording?.[0] ?? `Im Hörtext: ${row.question}`,
        questionFa: wording?.[1] ?? row.questionFa,
        questionEn: wording?.[2] ?? row.questionEn,
      };
    });
  return {
    ...sample,
    passage,
    additionalChecks,
    listeningChecks,
    ...(spoken ? { listeningPassage: spoken } : {}),
  };
}
