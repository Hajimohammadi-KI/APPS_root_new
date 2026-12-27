// These authored pairs were checked with the previous release before the rules
// changed. Reusing them here prevents regressions. They are no longer blind tests.
import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

type Course = "en" | "de";
const review = (
  language: Course,
  response: string,
  supportLanguage: Course | "fa" = "fa",
) => {
  const report = buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage,
  });
  // Nothing here grants credit or edits the saved draft, even when the
  // entire suggestion agrees with an authored reference.
  expect(report.response).toBe(response);
  expect(report.verdict).toBe("not_assessed");
  return report;
};

// Match the complete sentence including the original tense, all people,
// negation and adjacent clauses. Do not equate an edit with a correct score.
const pairs: readonly [Course, string, string][] = [
  [
    "en",
    "The receptionist asked us where did we leave our helmets.",
    "The receptionist asked us where we left our helmets.",
  ],
  [
    "en",
    "My cousin suggested to take the footpath behind the church.",
    "My cousin suggested taking the footpath behind the church.",
  ],
  [
    "en",
    "We ought to have spoke to the landlord before changing the lock.",
    "We ought to have spoken to the landlord before changing the lock.",
  ],
  [
    "en",
    "Both of the workshops was cancelled without warning.",
    "Both of the workshops were cancelled without warning.",
  ],
  [
    "en",
    "The tutor persuaded me apply for a scholarship in April.",
    "The tutor persuaded me to apply for a scholarship in April.",
  ],
  [
    "en",
    "You can borrow the bicycle as long as you brings it back by eight.",
    "You can borrow the bicycle as long as you bring it back by eight.",
  ],
  [
    "en",
    "The hall was build by volunteers after the flood.",
    "The hall was built by volunteers after the flood.",
  ],
  [
    "en",
    "I would have been on time if the alarm had rang.",
    "I would have been on time if the alarm had rung.",
  ],
  [
    "en",
    "Our manager made us to wear the badges even during lunch.",
    "Our manager made us wear the badges even during lunch.",
  ],
  [
    "en",
    "The board appears to have withdrew its support for the second proposal.",
    "The board appears to have withdrawn its support for the second proposal.",
  ],
  [
    "en",
    "Not only the leak damaged the floor, but it also ruined the ancient maps.",
    "Not only did the leak damage the floor, but it also ruined the ancient maps.",
  ],
  [
    "en",
    "The transfer of funds between the two departments have been delayed.",
    "The transfer of funds between the two departments has been delayed.",
  ],
  [
    "en",
    "I regret not having spoke to her before she left the company.",
    "I regret not having spoken to her before she left the company.",
  ],
  [
    "en",
    "These are the criteria against what each application will be assessed.",
    "These are the criteria against which each application will be assessed.",
  ],
  [
    "en",
    "Had the roads been cleared, we would have drove all the way to the coast.",
    "Had the roads been cleared, we would have driven all the way to the coast.",
  ],
  [
    "en",
    "In spite of the long delay, the witnesses managed giving consistent accounts.",
    "In spite of the long delay, the witnesses managed to give consistent accounts.",
  ],
  [
    "en",
    "The survey was supposed to have completed by an independent team by Tuesday.",
    "The survey was supposed to have been completed by an independent team by Tuesday.",
  ],
  [
    "en",
    "Neither version of the proposed guidelines contain a clear definition of consent.",
    "Neither version of the proposed guidelines contains a clear definition of consent.",
  ],
  [
    "en",
    "Rarely a single photograph has attracted such widespread criticism.",
    "Rarely has a single photograph attracted such widespread criticism.",
  ],
  [
    "en",
    "The assumption that each of these measures can be evaluated in isolation remain contentious.",
    "The assumption that each of these measures can be evaluated in isolation remains contentious.",
  ],
  [
    "en",
    "The observations on which this interpretation rest are open to dispute.",
    "The observations on which this interpretation rests are open to dispute.",
  ],
  [
    "en",
    "The report offers little insight into how was the original estimate calculated.",
    "The report offers little insight into how the original estimate was calculated.",
  ],
  [
    "en",
    "At no point during the negotiations the union agreed to waive its right to appeal.",
    "At no point during the negotiations did the union agree to waive its right to appeal.",
  ],
  [
    "en",
    "Having been asked to reconsider her position, the chair denied to have seen the revised terms.",
    "Having been asked to reconsider her position, the chair denied having seen the revised terms.",
  ],
  [
    "en",
    "The prevailing account is difficult to reconcile with the evidence to which the authors refers.",
    "The prevailing account is difficult to reconcile with the evidence to which the authors refer.",
  ],
  [
    "en",
    "The interpretation cannot be defended simply by disregard the conflicting evidence.",
    "The interpretation cannot be defended simply by disregarding the conflicting evidence.",
  ],
  [
    "en",
    "The reasons for which the committee declined to intervene has never been disclosed.",
    "The reasons for which the committee declined to intervene have never been disclosed.",
  ],
  [
    "en",
    "Seldom had the court saw such a marked divergence between eyewitness accounts.",
    "Seldom had the court seen such a marked divergence between eyewitness accounts.",
  ],
  [
    "de",
    "Die neuen Nachbarn wollten wissen, wann wird das Wasser abgestellt.",
    "Die neuen Nachbarn wollten wissen, wann das Wasser abgestellt wird.",
  ],
  [
    "de",
    "Wir fahren früher los, um den letzten Zug nicht verpassen.",
    "Wir fahren früher los, um den letzten Zug nicht zu verpassen.",
  ],
  [
    "de",
    "Sie hat sich bei ihrem Kollegin für die Einladung bedankt.",
    "Sie hat sich bei ihrer Kollegin für die Einladung bedankt.",
  ],
  [
    "de",
    "Nach dem Vortrag habe ich der Autorin auf dem Bahnsteig begegnet.",
    "Nach dem Vortrag bin ich der Autorin auf dem Bahnsteig begegnet.",
  ],
  [
    "de",
    "Der Mann, mit den wir gestern gesprochen haben, arbeitet im Rathaus.",
    "Der Mann, mit dem wir gestern gesprochen haben, arbeitet im Rathaus.",
  ],
  [
    "de",
    "Die Anträge sind am Montag von der Behörde bearbeitet geworden.",
    "Die Anträge sind am Montag von der Behörde bearbeitet worden.",
  ],
  [
    "de",
    "Es ist schade, dass wir können die Ausstellung nicht besuchen.",
    "Es ist schade, dass wir die Ausstellung nicht besuchen können.",
  ],
  [
    "de",
    "Ich habe vor, meine Schwester am Wochenende anzurufen zu.",
    "Ich habe vor, meine Schwester am Wochenende anzurufen.",
  ],
  [
    "de",
    "Vor drei Woche hat hier eine neue Bibliothek eröffnet.",
    "Vor drei Wochen hat hier eine neue Bibliothek eröffnet.",
  ],
  [
    "de",
    "Das ist das Fahrrad, dass mein Bruder gestern repariert hat.",
    "Das ist das Fahrrad, das mein Bruder gestern repariert hat.",
  ],
  [
    "de",
    "Die Zahl der verspäteten Flüge haben sich seit März verdoppelt.",
    "Die Zahl der verspäteten Flüge hat sich seit März verdoppelt.",
  ],
  [
    "de",
    "Die Zeugin behauptet, die Unterlagen seien ohne ihr Wissen kopiert geworden.",
    "Die Zeugin behauptet, die Unterlagen seien ohne ihr Wissen kopiert worden.",
  ],
  [
    "de",
    "Der Ausschuss hat beschlossen, den Antrag im Herbst erneut prüfen.",
    "Der Ausschuss hat beschlossen, den Antrag im Herbst erneut zu prüfen.",
  ],
  [
    "de",
    "Der Umgang mit vertraulichen Kundendaten erfordern besondere Sorgfalt.",
    "Der Umgang mit vertraulichen Kundendaten erfordert besondere Sorgfalt.",
  ],
  [
    "de",
    "Die neue Verordnung gilt für Betriebe mit bis zu fünfzig Mitarbeiter.",
    "Die neue Verordnung gilt für Betriebe mit bis zu fünfzig Mitarbeitern.",
  ],
  [
    "de",
    "Es gibt mehrere Gründe, aus dem eine Fristverlängerung sinnvoll wäre.",
    "Es gibt mehrere Gründe, aus denen eine Fristverlängerung sinnvoll wäre.",
  ],
  [
    "de",
    "Es bleibt offen, ob die Sitzung hätte verschieben werden können.",
    "Es bleibt offen, ob die Sitzung hätte verschoben werden können.",
  ],
  [
    "de",
    "Die Firma geht davon aus, dass die Lieferung nächste Woche wird eintreffen.",
    "Die Firma geht davon aus, dass die Lieferung nächste Woche eintreffen wird.",
  ],
  [
    "de",
    "Trotz der erheblich Kosten stimmte der Vorstand dem Umbau zu.",
    "Trotz der erheblichen Kosten stimmte der Vorstand dem Umbau zu.",
  ],
  [
    "de",
    "Der Sprecher erinnerte uns daran, die Anmeldefrist unbedingt einhalten.",
    "Der Sprecher erinnerte uns daran, die Anmeldefrist unbedingt einzuhalten.",
  ],
  [
    "de",
    "Die Tragweite der damals getroffenen Entscheidungen wurden erst später deutlich.",
    "Die Tragweite der damals getroffenen Entscheidungen wurde erst später deutlich.",
  ],
  [
    "de",
    "Offen bleibt allerdings, ob der Betrug rechtzeitig aufgedeckt werden können hätte.",
    "Offen bleibt allerdings, ob der Betrug rechtzeitig hätte aufgedeckt werden können.",
  ],
  [
    "de",
    "Die Prämisse, auf der sich ihr Einwand stützt, ist nicht haltbar.",
    "Die Prämisse, auf die sich ihr Einwand stützt, ist nicht haltbar.",
  ],
  [
    "de",
    "Die Frage, inwiefern beide Studien vergleichbar sind, bleiben vorerst unbeantwortet.",
    "Die Frage, inwiefern beide Studien vergleichbar sind, bleibt vorerst unbeantwortet.",
  ],
  [
    "de",
    "Die vorliegenden Daten bedürfen eine sorgfältige Prüfung durch unabhängige Fachleute.",
    "Die vorliegenden Daten bedürfen einer sorgfältigen Prüfung durch unabhängige Fachleute.",
  ],
  [
    "de",
    "Der Befund steht in einem deutliche Widerspruch zu den früheren Beobachtungen.",
    "Der Befund steht in einem deutlichen Widerspruch zu den früheren Beobachtungen.",
  ],
  [
    "de",
    "Die Kommission räumte ein, dass die Risiken früher hätten erkannt würden müssen.",
    "Die Kommission räumte ein, dass die Risiken früher hätten erkannt werden müssen.",
  ],
  [
    "de",
    "Eine abschließende Bewertung setzt voraus, dass sämtliche Alternativen geprüft worden ist.",
    "Eine abschließende Bewertung setzt voraus, dass sämtliche Alternativen geprüft worden sind.",
  ],
  [
    "de",
    "Die vorgelegten Maßnahmen werden den besonderen Anforderung dieser Region nicht gerecht.",
    "Die vorgelegten Maßnahmen werden den besonderen Anforderungen dieser Region nicht gerecht.",
  ],
  [
    "de",
    "Weder aus dem Wortlaut noch aus der Begründung ergibt sich, inwieweit darf die Vorschrift angewandt werden.",
    "Weder aus dem Wortlaut noch aus der Begründung ergibt sich, inwieweit die Vorschrift angewandt werden darf.",
  ],
  [
    "en",
    "Many of the files has never been opened.",
    "Many of the files have never been opened.",
  ],
  [
    "en",
    "Both of these proposals needs further discussion.",
    "Both of these proposals need further discussion.",
  ],
  [
    "en",
    "The distribution of books to the rural schools have already begun.",
    "The distribution of books to the rural schools has already begun.",
  ],
  [
    "en",
    "The publication of figures for the past two years were postponed.",
    "The publication of figures for the past two years was postponed.",
  ],
  [
    "en",
    "The consequences of the change in local regulations has not been considered.",
    "The consequences of the change in local regulations have not been considered.",
  ],
  [
    "en",
    "The relevance of the arguments put forward by the lawyers remain doubtful.",
    "The relevance of the arguments put forward by the lawyers remains doubtful.",
  ],
  [
    "en",
    "Both of the recordings appears to have been altered.",
    "Both of the recordings appear to have been altered.",
  ],
  [
    "en",
    "The claim that these measures could be introduced immediately seem implausible.",
    "The claim that these measures could be introduced immediately seems implausible.",
  ],
  [
    "en",
    "The suggestion that both proposals should be rejected outright have been questioned.",
    "The suggestion that both proposals should be rejected outright has been questioned.",
  ],
  [
    "en",
    "The assumption that each of the questions can be answered independently are questionable.",
    "The assumption that each of the questions can be answered independently is questionable.",
  ],
  [
    "en",
    "The principles on which this policy rely have never been explained.",
    "The principles on which this policy relies have never been explained.",
  ],
  [
    "en",
    "The criteria to which the report refer are still in force.",
    "The criteria to which the report refers are still in force.",
  ],
  [
    "en",
    "The analysis on which the conclusions depends is no longer available.",
    "The analysis on which the conclusions depend is no longer available.",
  ],
  [
    "en",
    "The data to which the researchers refers have since been published.",
    "The data to which the researchers refer have since been published.",
  ],
  [
    "en",
    "The grounds on which the council rejected the appeal has since been challenged.",
    "The grounds on which the council rejected the appeal have since been challenged.",
  ],
  [
    "en",
    "The conditions under which they refused to work has never been made public.",
    "The conditions under which they refused to work have never been made public.",
  ],
  [
    "en",
    "Never a single student has questioned the result.",
    "Never has a single student questioned the result.",
  ],
  [
    "en",
    "Rarely such a small team has achieved so much.",
    "Rarely has such a small team achieved so much.",
  ],
  [
    "en",
    "Seldom the members of the committee have reached a decision so quickly.",
    "Seldom have the members of the committee reached a decision so quickly.",
  ],
  [
    "en",
    "At no point during the trial the witness admitted to the offence.",
    "At no point during the trial did the witness admit to the offence.",
  ],
  [
    "en",
    "Not only the findings challenged our assumptions, but they also raised new questions.",
    "Not only did the findings challenge our assumptions, but they also raised new questions.",
  ],
  [
    "en",
    "Not only the storm destroyed the roof, it also flooded the entrance.",
    "Not only did the storm destroy the roof, it also flooded the entrance.",
  ],
  [
    "en",
    "The file contains no information about when was the decision taken.",
    "The file contains no information about when the decision was taken.",
  ],
  [
    "en",
    "We need more information about why were the last two applications rejected.",
    "We need more information about why the last two applications were rejected.",
  ],
  [
    "en",
    "There is some uncertainty about how were the figures obtained.",
    "There is some uncertainty about how the figures were obtained.",
  ],
  [
    "en",
    "The report provides no insight into how was the sample selected.",
    "The report provides no insight into how the sample was selected.",
  ],
  [
    "en",
    "Those are the standards against what we measure the results.",
    "Those are the standards against which we measure the results.",
  ],
  [
    "en",
    "The criteria against what the proposals were evaluated remain confidential.",
    "The criteria against which the proposals were evaluated remain confidential.",
  ],
  [
    "en",
    "The findings against what this theory was tested have since been questioned.",
    "The findings against which this theory was tested have since been questioned.",
  ],
  [
    "en",
    "The students would have known if the bell had rang before lunch.",
    "The students would have known if the bell had rung before lunch.",
  ],
  [
    "en",
    "If the phone had rang earlier, I could have answered it.",
    "If the phone had rung earlier, I could have answered it.",
  ],
  [
    "en",
    "Seldom had we knew so little about a patient.",
    "Seldom had we known so little about a patient.",
  ],
  [
    "en",
    "Never had the judges wrote such a long opinion.",
    "Never had the judges written such a long opinion.",
  ],
  [
    "en",
    "I regret having chose that particular course.",
    "I regret having chosen that particular course.",
  ],
  [
    "en",
    "She regretted not having took the earlier train.",
    "She regretted not having taken the earlier train.",
  ],
  [
    "en",
    "The coach made them to run an extra mile.",
    "The coach made them run an extra mile.",
  ],
  [
    "en",
    "They made me to rewrite the first paragraph.",
    "They made me rewrite the first paragraph.",
  ],
  [
    "en",
    "The delay made her to miss the connection.",
    "The delay made her miss the connection.",
  ],
  [
    "en",
    "The volunteers managed finding a home for the abandoned cat.",
    "The volunteers managed to find a home for the abandoned cat.",
  ],
  [
    "en",
    "Despite the power cut, we managed completing the survey before dark.",
    "Despite the power cut, we managed to complete the survey before dark.",
  ],
  [
    "en",
    "She denied to have read the draft before signing it.",
    "She denied having read the draft before signing it.",
  ],
  [
    "en",
    "The witnesses deny to have met the applicant before.",
    "The witnesses deny having met the applicant before.",
  ],
  [
    "en",
    "The assessment was supposed to have carried out by an external consultant.",
    "The assessment was supposed to have been carried out by an external consultant.",
  ],
  [
    "en",
    "The inspection is believed to have completed by a separate team.",
    "The inspection is believed to have been completed by a separate team.",
  ],
  [
    "en",
    "The claim cannot be tested by ignore the measurements.",
    "The claim cannot be tested by ignoring the measurements.",
  ],
  [
    "en",
    "We cannot settle this dispute simply by dismiss the views of others.",
    "We cannot settle this dispute simply by dismissing the views of others.",
  ],
  [
    "de",
    "Er hat sich bei meinem Schwester für die Hilfe bedankt.",
    "Er hat sich bei meiner Schwester für die Hilfe bedankt.",
  ],
  [
    "de",
    "Nach der Sitzung habe ich mich bei unserem Mitarbeiterin entschuldigt.",
    "Nach der Sitzung habe ich mich bei unserer Mitarbeiterin entschuldigt.",
  ],
  [
    "de",
    "Wir haben uns bei seinem Nachbarin nach dem Weg erkundigt.",
    "Wir haben uns bei seiner Nachbarin nach dem Weg erkundigt.",
  ],
  [
    "de",
    "Vor dem Kino haben wir einem Freund aus der Schulzeit begegnet.",
    "Vor dem Kino sind wir einem Freund aus der Schulzeit begegnet.",
  ],
  [
    "de",
    "Auf der Konferenz hat sie einem ehemaligen Lehrer begegnet.",
    "Auf der Konferenz ist sie einem ehemaligen Lehrer begegnet.",
  ],
  [
    "de",
    "Gestern habe ich meiner Tante am Bahnhof begegnet.",
    "Gestern bin ich meiner Tante am Bahnhof begegnet.",
  ],
  [
    "de",
    "Der Student, mit den ich die Wohnung teile, zieht aus.",
    "Der Student, mit dem ich die Wohnung teile, zieht aus.",
  ],
  [
    "de",
    "Das Kind, mit den sie gespielt hat, wohnt nebenan.",
    "Das Kind, mit dem sie gespielt hat, wohnt nebenan.",
  ],
  [
    "de",
    "Die Frau, mit dem wir über das Projekt gesprochen haben, leitet den Verlag.",
    "Die Frau, mit der wir über das Projekt gesprochen haben, leitet den Verlag.",
  ],
  [
    "de",
    "Die Gründe, aus dem wir die Sitzung verschoben haben, sind unterschiedlich.",
    "Die Gründe, aus denen wir die Sitzung verschoben haben, sind unterschiedlich.",
  ],
  [
    "de",
    "Es gibt viele Faktoren, von dem die Entwicklung abhängt.",
    "Es gibt viele Faktoren, von denen die Entwicklung abhängt.",
  ],
  [
    "de",
    "Das ist das Buch, dass du mir im Sommer empfohlen hast.",
    "Das ist das Buch, das du mir im Sommer empfohlen hast.",
  ],
  [
    "de",
    "Sie zeigt uns das Foto, dass ihr Vater damals gemacht hat.",
    "Sie zeigt uns das Foto, das ihr Vater damals gemacht hat.",
  ],
  [
    "de",
    "Wir betreten das Gebäude, dass die Gemeinde gekauft hat.",
    "Wir betreten das Gebäude, das die Gemeinde gekauft hat.",
  ],
  [
    "de",
    "Vor zwei Monat ist die Tochter ausgezogen.",
    "Vor zwei Monaten ist die Tochter ausgezogen.",
  ],
  [
    "de",
    "Vor fünf Jahr lebte ich noch in Wien.",
    "Vor fünf Jahren lebte ich noch in Wien.",
  ],
  [
    "de",
    "Seit vier Tag ist die Brücke gesperrt.",
    "Seit vier Tagen ist die Brücke gesperrt.",
  ],
  [
    "de",
    "In sechs Stunde fährt der nächste Bus.",
    "In sechs Stunden fährt der nächste Bus.",
  ],
  [
    "de",
    "Die Zahl der offenen Stellen sind im April gestiegen.",
    "Die Zahl der offenen Stellen ist im April gestiegen.",
  ],
  [
    "de",
    "Die Zahl der unbesetzten Stellen haben sich innerhalb eines Jahres halbiert.",
    "Die Zahl der unbesetzten Stellen hat sich innerhalb eines Jahres halbiert.",
  ],
  [
    "de",
    "Der Umgang mit sensiblen Daten setzen großes Vertrauen voraus.",
    "Der Umgang mit sensiblen Daten setzt großes Vertrauen voraus.",
  ],
  [
    "de",
    "Der Zugang zu wissenschaftlichen Publikationen bleiben für viele Menschen schwierig.",
    "Der Zugang zu wissenschaftlichen Publikationen bleibt für viele Menschen schwierig.",
  ],
  [
    "de",
    "Die Umsetzung der vorgeschlagenen Maßnahmen erfordern viel Zeit.",
    "Die Umsetzung der vorgeschlagenen Maßnahmen erfordert viel Zeit.",
  ],
  [
    "de",
    "Die Frage, ob diese Zahlen zuverlässig sind, bleiben umstritten.",
    "Die Frage, ob diese Zahlen zuverlässig sind, bleibt umstritten.",
  ],
  [
    "de",
    "Die Frage, wie die Kosten verteilt werden sollen, sind noch offen.",
    "Die Frage, wie die Kosten verteilt werden sollen, ist noch offen.",
  ],
  [
    "de",
    "Die Regierung hat beschlossen, die Regeln im kommenden Jahr ändern.",
    "Die Regierung hat beschlossen, die Regeln im kommenden Jahr zu ändern.",
  ],
  [
    "de",
    "Ich habe beschlossen, meine Eltern im August besuchen.",
    "Ich habe beschlossen, meine Eltern im August zu besuchen.",
  ],
  [
    "de",
    "Wir haben beschlossen, die notwendigen Unterlagen morgen einreichen.",
    "Wir haben beschlossen, die notwendigen Unterlagen morgen einzureichen.",
  ],
  [
    "de",
    "Sie erinnert mich daran, die Unterlagen rechtzeitig abgeben.",
    "Sie erinnert mich daran, die Unterlagen rechtzeitig abzugeben.",
  ],
  [
    "de",
    "Er erinnerte mich daran, den Antrag sofort unterschreiben.",
    "Er erinnerte mich daran, den Antrag sofort zu unterschreiben.",
  ],
  [
    "de",
    "Wir arbeiten mit bis zu dreißig Teilnehmer.",
    "Wir arbeiten mit bis zu dreißig Teilnehmern.",
  ],
  [
    "de",
    "Die Schule plant Klassen mit bis zu zwanzig Schüler.",
    "Die Schule plant Klassen mit bis zu zwanzig Schülern.",
  ],
  [
    "de",
    "Die Gemeinde rechnet mit bis zu hundert Besucher.",
    "Die Gemeinde rechnet mit bis zu hundert Besuchern.",
  ],
  [
    "de",
    "Die Lösung wird den neuen Voraussetzung des Vertrags nicht gerecht.",
    "Die Lösung wird den neuen Voraussetzungen des Vertrags nicht gerecht.",
  ],
  [
    "de",
    "Die Software wird den hohen Erwartung ihrer Nutzer kaum gerecht.",
    "Die Software wird den hohen Erwartungen ihrer Nutzer kaum gerecht.",
  ],
  [
    "de",
    "Der Vorschlag bedarf eine genaue Prüfung.",
    "Der Vorschlag bedarf einer genauen Prüfung.",
  ],
  [
    "de",
    "Die neuen Regeln bedürfen eine ausführliche Begründung.",
    "Die neuen Regeln bedürfen einer ausführlichen Begründung.",
  ],
  [
    "de",
    "Die Aussage steht in einem klare Widerspruch zu den Daten.",
    "Die Aussage steht in einem klaren Widerspruch zu den Daten.",
  ],
  [
    "de",
    "Die Feststellung steht in einem offensichtliche Widerspruch zu den aktuellen Ergebnissen.",
    "Die Feststellung steht in einem offensichtlichen Widerspruch zu den aktuellen Ergebnissen.",
  ],
  [
    "de",
    "Die Annahme, auf der sich ihre Bewertung stützt, ist falsch.",
    "Die Annahme, auf die sich ihre Bewertung stützt, ist falsch.",
  ],
  [
    "de",
    "Die Studie, auf der sich der Vorschlag stützt, ist veraltet.",
    "Die Studie, auf die sich der Vorschlag stützt, ist veraltet.",
  ],
  [
    "de",
    "Der Gutachter räumt ein, dass die Akten hätten prüfen werden müssen.",
    "Der Gutachter räumt ein, dass die Akten hätten geprüft werden müssen.",
  ],
  [
    "de",
    "Die Zeugin erklärte, dass die Briefe früher hätten abgeschickt würden müssen.",
    "Die Zeugin erklärte, dass die Briefe früher hätten abgeschickt werden müssen.",
  ],
  [
    "de",
    "Ob der Fehler rechtzeitig entdeckt werden können hätte, bleibt offen.",
    "Ob der Fehler rechtzeitig hätte entdeckt werden können, bleibt offen.",
  ],
  [
    "de",
    "Sie bezweifelt, dass die Ergebnisse rechtzeitig veröffentlicht werden müssen hätten.",
    "Sie bezweifelt, dass die Ergebnisse rechtzeitig hätten veröffentlicht werden müssen.",
  ],
  [
    "de",
    "Wir wissen nicht, ob die Unterlagen bereits unterschrieben worden ist.",
    "Wir wissen nicht, ob die Unterlagen bereits unterschrieben worden sind.",
  ],
  [
    "de",
    "Er hat bestätigt, dass alle Anträge rechtzeitig bearbeitet worden ist.",
    "Er hat bestätigt, dass alle Anträge rechtzeitig bearbeitet worden sind.",
  ],
  [
    "de",
    "Wir sind sicher, dass der Bus bald wird ankommen.",
    "Wir sind sicher, dass der Bus bald ankommen wird.",
  ],
  [
    "de",
    "Ich nehme an, dass die Gäste erst morgen werden abreisen.",
    "Ich nehme an, dass die Gäste erst morgen abreisen werden.",
  ],
  [
    "de",
    "Wir wissen nicht, ob muss der Vertrag noch einmal geprüft werden.",
    "Wir wissen nicht, ob der Vertrag noch einmal geprüft werden muss.",
  ],
  [
    "de",
    "Es steht noch nicht fest, wann kann die Brücke wieder geöffnet werden.",
    "Es steht noch nicht fest, wann die Brücke wieder geöffnet werden kann.",
  ],
];
for (const [language, draft, target] of pairs) {
  test("cross-clause edit " + language + " / " + draft, () => {
    const explanations = new Set<string>();
    const practice = new Set<string>();
    for (const help of ["fa", "en", "de"] as const) {
      const f = review(language, draft, help);
      expect(f.correction).toBe(target);
      expect(f.draftHint).toBeUndefined();
      expect(f.points.length).toBeGreaterThan(0);
      expect(f.example).toBeTruthy();
      expect(f.example).not.toBe(target);
      expect(f.example).not.toBe(draft);
      expect(f.nextExercise.length).toBeGreaterThan(12);
      expect(renderCorrectionFeedback(f)).toContain(
        'data-correction-section="next"',
      );
      for (const point of f.points) {
        expect(point.explanation).not.toContain("{cue}");
        expect(point.explanation.length).toBeGreaterThan(20);
        expect(/\p{Script=Arabic}/u.test(point.explanation)).toBe(
          help === "fa",
        );
      }
      explanations.add(f.points[0]!.explanation);
      practice.add(f.nextExercise);
      // An example that the tutor immediately changes cannot be a teaching model.
      const model = review(language, f.example!, help);
      expect(model.correction).toBeNull();
      expect(model.draftHint).toBeUndefined();
    }
    expect(explanations.size).toBe(3);
    expect(practice.size).toBe(3);
  });
}

// Preserve potentially valid purpose infinitives, passive uses and former habits.
// Only the learner can resolve the intended meaning.
const questions: readonly [string, string, string][] = [
  [
    "I am used to share an office with three other people.",
    "I am used to sharing an office with three other people.",
    "sharing",
  ],
  [
    "The councillors objected to be described as opponents of the scheme.",
    "The councillors objected to being described as opponents of the scheme.",
    "being described",
  ],
  [
    "The union objected to be excluded from the discussions.",
    "The union objected to being excluded from the discussions.",
    "being excluded",
  ],
  [
    "The students objected to be recorded during the interview.",
    "The students objected to being recorded during the interview.",
    "being recorded",
  ],
];
for (const [response, , cue] of questions) {
  test("ask before choosing a reading / " + response, () => {
    const texts = new Set<string>();
    for (const help of ["fa", "en", "de"] as const) {
      const f = review("en", response, help);
      expect(f.correction).toBeNull();
      expect(f.draftHint).toContain(cue);
      texts.add(f.draftHint!);
    }
    expect(texts.size).toBe(3);
  });
}

// Nearby valid patterns have to stay quiet as well. This includes genuine
// questions, coordinated subjects, passive infinitives and verb clusters.
const controls: readonly [Course, string][] = [
  ["en", "Both the sender and the recipient have been identified."],
  ["en", "A number of the workshops have been postponed."],
  ["en", "The majority of the audience were standing when she entered."],
  ["en", "None of the evidence has been independently verified."],
  ["en", "The transfer of funds and the sale of shares have been delayed."],
  [
    "en",
    "The distribution of books to the schools and the donation of toys have already begun.",
  ],
  [
    "en",
    "The results of the survey that has just been published look promising.",
  ],
  ["en", "The editor demands that the distribution of books remain free."],
  ["en", "The number of disputed cases would remain high."],
  ["en", "The arguments that the proposal has failed to address remain valid."],
  ["en", "The rumours that each application was lost remain unconfirmed."],
  ["en", "The doctor recommended that the patient rest for two days."],
  [
    "en",
    "The reports to which the manager and her assistants refer have been signed.",
  ],
  ["en", "The official to whom the members refer is not here."],
  ["en", "Their decision depends on what the applicant actually does."],
  ["en", "We have no evidence against what she said."],
  ["en", "They protested against what they considered to be an unjust law."],
  [
    "en",
    "The report offers little insight into how much was really known at the time.",
  ],
  ["en", "Into what was the first copy translated?"],
  ["en", "How was the original estimate calculated?"],
  ["en", "It is far from clear who was invited to the dinner."],
  ["en", "She wondered how large was too large."],
  ["en", "He asked, “How was the sample selected?”"],
  ["en", "He repeated the question: how was the survey conducted?"],
  ["en", "Not only the leak but also the fire damaged the floor."],
  ["en", "Not only the findings but the methods were disputed."],
  ["en", "Rarely seen birds were resting beside the lake."],
  ["en", "Never before has a single photograph attracted so much attention."],
  ["en", "It was only a single photograph that attracted the criticism."],
  [
    "en",
    "At no point during the negotiations did the union agree to withdraw the motion.",
  ],
  ["en", "At one point during the talks the chair agreed to reconsider."],
  ["en", "Hardly any students were late."],
  ["en", "Rarely a day goes by without a call from my mother."],
  ["en", "They had a saw in the garage."],
  ["en", "I regret having spoken so harshly."],
  ["en", "People who made the rules had never seen the building."],
  ["en", "The badges were made to wear at the ceremony."],
  ["en", "We were made to wear our badges even at lunch."],
  ["en", "They made us a cake to celebrate the result."],
  ["en", "The manager paid us to wear the badges."],
  ["en", "We managed training for the entire region."],
  ["en", "We managed bookings for an international tour."],
  ["en", "She managed marketing operations in New York."],
  ["en", "They objected to the plan because it was impossible."],
  ["en", "She denied the charge to have another chance to testify."],
  ["en", "The survey was supposed to have ended by Tuesday."],
  [
    "en",
    "The company was supposed to have completed the inspection by Tuesday.",
  ],
  ["en", "The inspection was supposed to have been completed by Tuesday."],
  ["en", "The inspection seems to have taken too long."],
  ["en", "I am used to sharing an office."],
  ["en", "This account is used to share documents."],
  ["en", "She is used to working at night."],
  ["en", "I used to share an office."],
  ["en", "The argument was rejected by the judge."],
  ["en", "The conclusion is undermined by disregard for the evidence."],
  ["en", "The discrepancy can be explained by changes in temperature."],
  ["en", "It was an unusually hard test for both of the classes."],
  [
    "en",
    "The policy was designed to ensure that the analyst remain impartial.",
  ],
  ["en", "He objected to having been filmed."],
  ["en", "They asked for an account of what had happened."],
  ["de", "Die Zahl der Gäste und der Anteil der Kinder haben sich verdoppelt."],
  [
    "de",
    "Die Zahl der Jugendlichen, die an der Umfrage teilgenommen haben, hat sich erhöht.",
  ],
  ["de", "Die Zahl der Stellen, die noch zu vergeben sind, bleibt hoch."],
  ["de", "Eine Reihe von Fragen ist noch offen."],
  ["de", "Die Zahlen der letzten Jahre sind kaum vergleichbar."],
  [
    "de",
    "Neue Regeln für den Umgang mit vertraulichen Daten erfordern besondere Sorgfalt.",
  ],
  [
    "de",
    "Der Umgang mit sensiblen Daten und die Speicherung privater Nachrichten erfordern klare Regeln.",
  ],
  [
    "de",
    "Dass der Umgang mit solchen Daten besondere Sorgfalt erfordert, ist offensichtlich.",
  ],
  [
    "de",
    "Ich weiß, dass die beiden Fragen, wie wir beginnen und wie wir enden, offen bleiben.",
  ],
  [
    "de",
    "Die Studien, auf denen unser Gutachten beruht, sind veröffentlicht worden.",
  ],
  ["de", "Die Prämisse, auf der ihr Einwand beruht, ist plausibel."],
  ["de", "Die Bank, auf der sich die beiden ausruhen, ist sehr alt."],
  ["de", "Die Leiter, auf der sich der Maler abstützt, ist wackelig."],
  ["de", "Die Kollegin, mit deren Bruder ich arbeite, wohnt hier."],
  ["de", "Das Kind, mit dessen Eltern wir gesprochen haben, heißt Kim."],
  ["de", "Das ist der Mann, mit den besten Absichten und einem klaren Ziel."],
  ["de", "Die Frau, mit dem Kind auf dem Arm, wartete geduldig."],
  ["de", "Das Buch, das du mir geliehen hast, ist spannend."],
  ["de", "Es ist das erste Mal, dass mein Bruder uns besucht."],
  ["de", "Wir freuen uns darüber, dass unser Nachbar geholfen hat."],
  ["de", "Das ist der Grund, aus dem wir umziehen."],
  ["de", "Es gibt viele Faktoren, von denen der Preis abhängt."],
  ["de", "Bei ihrem Kollegen hat sie sich schon bedankt."],
  ["de", "Sie hat sich bei ihrer Kollegin für die Hilfe bedankt."],
  ["de", "Sie hat sich bei ihren Kolleginnen für die Hilfe bedankt."],
  ["de", "Ich arbeite seit einer Woche im Museum."],
  ["de", "Vor einem Jahr ist das Museum eröffnet worden."],
  ["de", "Vor drei Wochen zog er um."],
  ["de", "Wir haben für drei Wochen ein Zimmer gemietet."],
  ["de", "Das Kind ist gerade drei Jahre alt."],
  ["de", "Mit bis zu fünfzig Mitarbeitern ist das möglich."],
  ["de", "Für bis zu zwanzig Schüler sind noch Plätze frei."],
  ["de", "Wir können bis zu fünfzig Mitarbeiter beschäftigen."],
  ["de", "Auch mit fünf Teams ist die Aufgabe lösbar."],
  ["de", "Ich war mit drei Kindern dort."],
  ["de", "Sie hat beschlossen, die Regeln ändern zu lassen."],
  ["de", "Wir haben beschlossen, die Regeln überprüfen zu müssen."],
  ["de", "Es ist beschlossen, dass wir die Regeln ändern."],
  ["de", "Wir wollen die Entscheidung im Mai überprüfen."],
  [
    "de",
    "Unsere Aufgabe ist es, den Antrag zu prüfen und die Unterlagen einzureichen.",
  ],
  ["de", "Er erinnerte mich daran, die Anmeldefrist einhalten zu können."],
  [
    "de",
    "Die Ministerin fragte, ob die Unterlagen hätten geprüft werden müssen.",
  ],
  ["de", "Die Zeugin glaubt, dass die Fragen beantwortet werden würden."],
  ["de", "Es bleibt offen, ob die Frist hätte verlängert werden können."],
  [
    "de",
    "Ich weiß nicht, ob die Regierung die Sitzung hätte verschieben können.",
  ],
  ["de", "Sie sagt, dass sie die Sitzung hätte verschieben müssen."],
  ["de", "Wenn die Voraussetzungen erfüllt würden, wäre der Antrag zulässig."],
  ["de", "Es ist bekannt, dass die Anträge eingegangen sind."],
  ["de", "Die Genehmigung der Anträge ist rechtzeitig erteilt worden."],
  ["de", "Sie weiß, dass der Vorschlag der Mitglieder abgelehnt worden ist."],
  [
    "de",
    "Die Kommission hat mitgeteilt, dass alle Anträge rechtzeitig geprüft wurden.",
  ],
  ["de", "Die einzelnen Anträge sind rechtzeitig geprüft worden."],
  ["de", "Ich vermute, dass sie wird arbeiten müssen."],
  ["de", "Es ist gut möglich, dass sie wird helfen können."],
  ["de", "Sie weiß, dass er bald eintreffen wird."],
  ["de", "Wird der Bus bald kommen?"],
  ["de", "Sie fragt, ob der Vertrag unterzeichnet werden darf."],
  ["de", "Es bedarf keiner weiteren Erklärung."],
  ["de", "In einem deutlichen Widerspruch dazu steht seine spätere Aussage."],
  ["de", "Ich bin ihr am Bahnhof begegnet."],
  ["de", "Sie hat ihm geholfen, den Kindern offen zu begegnen."],
];
for (const [language, response] of [
  ...controls,
  ...pairs.map(([l, , s]) => [l, s] as const),
  ...questions.map(([, s]) => ["en", s] as const),
]) {
  test("keep complete clause " + language + " / " + response, () => {
    for (const help of ["fa", "de", "en"] as const) {
      const r = review(language, response, help);
      expect(r.correction).toBeNull();
      expect(r.draftHint).toBeUndefined();
      expect(r.points).toHaveLength(0);
    }
  });
}

// A topicalised object can precede a German verb whose subject comes later.
for (const [language, response] of [
  ["de", "Die Veröffentlichung der Daten haben wir verhindert."],
  ["de", "Die Umsetzung der Maßnahmen haben die Minister beschlossen."],
  ["de", "Die Zahl der fehlenden Dokumente werden wir prüfen."],
  ["de", "Die Ursache der Probleme sind die steigenden Kosten."],
  ["de", "Die Einführung der Regelung setzen die Verbände voraus."],
  ["de", "Die Bedeutung der Ergebnisse haben viele Beobachter unterschätzt."],
  ["de", "Die Bedeutung der Befunde scheinen die Teilnehmer nicht zu kennen."],
  ["de", "Die Zahl der Anfragen und die Zahl der Mahnungen sind gestiegen."],
  ["de", "Die Analyse der Kosten erfordern die neuen Richtlinien."],
  ["de", "Die Umsetzung der Pläne sollen die Behörden überwachen."],
  ["de", "Die Verteilung der Mittel übernehmen die Gemeinden."],
  ["de", "Die Anträge der vergangenen Jahre haben wir ausgewertet."],
  [
    "de",
    "Die Prüfung der Dokumente lassen wir von einer Kollegin durchführen.",
  ],
  ["de", "Die Diskussion der Ergebnisse bilden wir in einem Bericht ab."],
  [
    "de",
    "Die Umsetzung der Projekte machen wir von der Finanzierung abhängig.",
  ],
] as const) {
  test("keep German topic / " + response, () => {
    const result = review(language, response);
    expect(result.correction).toBeNull();
    expect(result.draftHint).toBeUndefined();
    expect(result.points).toHaveLength(0);
  });
}

// Compare fused relatives, ordinary complements, real questions and intact cases before allowing wider coverage.
for (const [language, response] of [
  [
    "en",
    "We compared the latest results against what we measured the previous year.",
  ],
  ["en", "Compare our findings against what we observed in France."],
  ["en", "The agency checked the figures against what it had received in May."],
  [
    "en",
    "They tested their standards against what each candidate was asked to do.",
  ],
  ["en", "I checked the results against what we measured the week before."],
  [
    "en",
    "The laboratory weighed the results against what we judged the minimum acceptable value to be.",
  ],
  [
    "en",
    "They measured their results against what we expected at the start of the year.",
  ],
  ["en", "We compared our results against what each model was tested on."],
  ["en", "He weighed the findings against what the authors had said earlier."],
  ["en", "She set the figures against what she had heard."],
  [
    "en",
    "The relevant documents must be checked against what the applicant actually submitted.",
  ],
  [
    "en",
    "What they wrote is consistent with the figures we actually obtained.",
  ],
  [
    "en",
    "The review contains no information about how much was taken from the fund.",
  ],
  [
    "en",
    "The transfer of funds to schools that have been affected by the cuts was welcomed.",
  ],
  ["en", "Both of the officers who had seen the accident gave evidence."],
  ["en", "The costs of the changes are difficult to calculate."],
  ["en", "The number of students who have moved to the city is growing."],
  ["en", "The transfer of records to those departments was delayed by a week."],
  [
    "en",
    "The findings that the author has cited have been independently confirmed.",
  ],
  [
    "en",
    "The chair proposed that each version of the contract contain a summary.",
  ],
  ["en", "We insist that each copy of the report have a cover page."],
  ["en", "They asked that both of the reviews be made public."],
  [
    "en",
    "Neither the original proposal nor the recent changes have convinced the public.",
  ],
  ["en", "Each member of the team has been allocated a seat."],
  ["en", "The policy, on which the group relies, has already changed."],
  ["en", "It is an approach on which the authors rely heavily."],
  ["en", "The agreement on which the entire settlement rests has expired."],
  [
    "en",
    "She asked the court to ensure that the researcher refer to the public record.",
  ],
  ["en", "The authors, to whom the letter refers, deny any involvement."],
  ["en", "Whether the decision on which the appeal rests is valid is unclear."],
  ["en", "No one was made to stay in the building."],
  ["en", "The manager had the workers sign the register."],
  ["en", "I had a saw in the garage, but I never used it."],
  ["en", "I regret having saw blades in the kitchen."],
  ["en", "I regret having spoke repairs done at that shop."],
  ["en", "I regret having given up before the end of the course."],
  ["en", "She is used to being asked to share an office."],
  ["en", "This folder is used to share an office calendar with the team."],
  ["en", "This channel is used to share an apartment listing with the public."],
  ["en", "The proposal was to have been discussed by Monday."],
  ["en", "The study is expected to have concluded by the end of next month."],
  ["en", "The team is believed to have completed the survey by June."],
  [
    "en",
    "A firm that was supposed to have completed the work by May has disappeared.",
  ],
  ["en", "The students did not object to being assessed."],
  ["en", "Most people objected to the proposal."],
  ["en", "They objected to being described as beginners."],
  ["en", "Not only the teacher but also the children wanted to leave."],
  ["en", "Rarely seen animals have returned to the area."],
  ["en", "Only then did the managers agree to withdraw the motion."],
  ["en", "Users managed access to their own data."],
  ["en", "The authorities managed to prevent anyone from entering."],
  ["en", "The library was managed by volunteers."],
  ["en", "Their accounts were verified by comparing the records."],
  ["en", "The evidence was weakened by disregard for local conditions."],
  ["en", "We never objected to a public hearing."],
  ["en", "I would prefer not to have seen the report."],
  ["en", "The title reads “How was the estimate calculated?”"],
  ["en", "They indicated that the rate of exchange might remain stable."],
  ["en", "Only the changes to the report were questioned."],
  ["en", "Rarely would a nation reach agreement that quickly."],
  ["de", "Ein Grund, aus dem wir die Veranstaltung absagen, ist die Hitze."],
  ["de", "Die Gründe, aus denen wir uns zurückziehen, sind bekannt."],
  ["de", "Der Mensch, auf den wir uns verlassen, ist sehr verlässlich."],
  [
    "de",
    "Ich habe den Mann, mit dem sich meine Tochter getroffen hat, gestern gesehen.",
  ],
  ["de", "Wir trafen die Lehrer, mit denen wir die Reise geplant hatten."],
  ["de", "Der Lehrer, mit dessen Frau ich arbeite, wohnt hier."],
  ["de", "Es ist die Regel, auf der diese Entscheidung beruht."],
  ["de", "Die Mauer, auf der sich das Kind abstützt, ist niedrig."],
  ["de", "Die Annahme, auf die sich der Einwand stützt, ist falsch."],
  ["de", "Sie bestritt das Gerücht, dass er die Unterlagen gekauft hat."],
  ["de", "Sie mochte das Foto, das ihr Bruder auf der Reise gemacht hatte."],
  ["de", "Die Tatsache, dass sie das Buch gelesen hat, ist wichtig."],
  ["de", "Es ist das erste Mal, dass mein Bruder ein Haus gekauft hat."],
  [
    "de",
    "Die Vorstellung, dass die Nachbarin umgezogen ist, macht mich traurig.",
  ],
  ["de", "Ich weiß, dass das Kind geweint hat."],
  ["de", "Das Hotel, in dem wir übernachtet haben, ist ausgebucht."],
  ["de", "Bei ihrem Mann bedankt sie sich jeden Tag."],
  ["de", "Sie hat sich bei ihrer Kollegin für die Einladung bedankt."],
  ["de", "Bei ihren Kolleginnen hat sich die Chefin herzlich bedankt."],
  ["de", "Wir sind uns nach der Sitzung wieder begegnet."],
  ["de", "Ich habe vor, meiner Lehrerin morgen persönlich zu begegnen."],
  ["de", "Im Park sind wir unserem alten Nachbarn begegnet."],
  ["de", "Wir arbeiten mit bis zu sieben Teams gleichzeitig."],
  ["de", "Wir arbeiten mit bis zu vierzig Personen."],
  ["de", "Die Einladung gilt für bis zu sechzig Mitarbeiter."],
  ["de", "Eine Klasse für bis zu zehn Kinder ist geplant."],
  ["de", "Das Projekt begann vor einem Monat."],
  ["de", "Seit fünf Tagen spielt das Wetter nicht mit."],
  ["de", "Seit drei Jahren gilt das Gesetz in unserem Land."],
  ["de", "Wir möchten für zwei Wochen verreisen."],
  ["de", "Die Vorschriften werden den Anforderungen der Behörde gerecht."],
  ["de", "Die Stadt kann den Anforderungen nicht gerecht werden."],
  ["de", "Die neuen Regeln bedürfen der Zustimmung der Mitglieder."],
  ["de", "Die Frist bedarf einer erneuten Prüfung."],
  ["de", "Es bedarf eines genauen Vergleichs der beiden Versionen."],
  ["de", "Der Präsident hat beschlossen, die Akten nicht zu veröffentlichen."],
  ["de", "Wir haben beschlossen, die Frist einhalten zu wollen."],
  ["de", "Sie hat uns gebeten, die Frist nicht verstreichen zu lassen."],
  ["de", "Der Ausschuss hat beschlossen, die Berichte prüfen zu lassen."],
  [
    "de",
    "Die Lehrer haben entschieden, die Klasse zu teilen und später wieder zusammenzuführen.",
  ],
  [
    "de",
    "Sie teilte uns mit, dass die Sitzungen im Herbst stattfinden würden.",
  ],
  [
    "de",
    "Die Untersuchung der Befunde hat gezeigt, dass die Messungen wiederholt werden müssen.",
  ],
  ["de", "Die Autorin fragt, wie die Studie heute beurteilt werden würde."],
  ["de", "Sie fragt, ob die Akten noch geprüft werden müssen."],
  ["de", "Es ist unklar, ob die Lage hätte vermieden werden können."],
  [
    "de",
    "Die Leiterin möchte wissen, ob die Mitarbeiter die Sitzung hätten verschieben können.",
  ],
  [
    "de",
    "Es ist denkbar, dass die neuen Regeln im Herbst geändert werden müssen.",
  ],
  [
    "de",
    "Wir wissen nicht, ob die Befunde hätten veröffentlicht werden dürfen.",
  ],
  [
    "de",
    "Die Unterlagen, die gestern geprüft worden sind, liegen inzwischen vor.",
  ],
  ["de", "Diese Frage ist noch nie gestellt worden."],
  [
    "de",
    "Es ist offen, ob die Prüfung aller Unterlagen bereits abgeschlossen worden ist.",
  ],
  [
    "de",
    "Die Hinweise darauf, dass die Sitzung verschoben worden ist, sind eindeutig.",
  ],
  [
    "de",
    "Weder der Antrag noch die dazugehörigen Unterlagen sind eingereicht worden.",
  ],
  [
    "de",
    "Wir bezweifeln, dass die Teilnehmer so schnell werden eintreffen können.",
  ],
  ["de", "Sie hofft, dass der Gast noch heute anreisen wird."],
  ["de", "Er glaubt, dass er es wird verhindern können."],
  ["de", "Das bedeutet, dass es so bleiben wird."],
  [
    "de",
    "Die Frage, ob wir dort bleiben dürfen, stellen wir uns immer wieder.",
  ],
  ["de", "Die Zahl der Unternehmen, die dazu bereit sind, ist gesunken."],
  ["de", "Die Errichtung der beiden Schulen finanziert die Stadt."],
] as const) {
  test("protect alternative reading / " + response, () => {
    const result = review(language, response);
    expect(result.correction).toBeNull();
    expect(result.draftHint).toBeUndefined();
    expect(result.points).toHaveLength(0);
  });
}

// A noun can modify an earlier noun. Both readings are grammatical.
// Changing just the pronoun here can change who travelled or spoke.
for (const response of [
  "Die Mutter der Lehrer, mit der ich gesprochen habe, wohnt hier.",
  "Der Sohn der Frau, mit dem wir gesprochen haben, arbeitet hier.",
  "Das Auto der Lehrerin, mit dem wir gefahren sind, ist alt.",
  "Die Tochter von dem Arzt, mit der ich gesprochen habe, ist hier.",
  "Der Vater einer Kollegin, mit dem ich gesprochen habe, kommt aus Wien.",
  "Das Foto der Gäste, von dem ich gesprochen habe, ist alt.",
  "Die Zahl der Fälle, von der wir gesprochen haben, stimmt.",
  "Das Haus der Freunde, bei dem ich gewartet habe, steht leer.",
  "Die Liste der Dokumente, von der wir gesprochen haben, enthält nur Namen.",
  "Der Umfang der Arbeiten, von dem wir sprechen, nimmt zu.",
  "Der Unterschied zwischen den Schulen, von dem wir sprechen, ist groß.",
  "Das Team der Kollegen, mit dem wir gearbeitet haben, ist heute nicht da.",
  "Der Umfang der Informationen, von dem ich spreche, wird unterschätzt.",
  "Der Bericht zu den Entscheidungen, von dem ich spreche, ist weg.",
  "Die Liste aller Beispiele, von der ich spreche, fehlt.",
  "Die Liste der Beispiele, mit der wir arbeiten, ist alt.",
  "Die Kollegen der Ärztin, mit der wir gesprochen haben, warten draußen.",
  "Die Mutter der Lehrer, mit denen ich gesprochen habe, wohnt hier.",
  "Der Sohn der Frau, mit der wir gesprochen haben, arbeitet hier.",
  "Die Tochter von dem Arzt, mit dem ich gesprochen habe, ist hier.",
  "Das Foto der Gäste, von denen ich gesprochen habe, ist alt.",
  "Die Liste der Dokumente, von denen wir gesprochen haben, enthält nur Namen.",
  "Der Umfang der Arbeiten, von denen wir sprechen, nimmt zu.",
  "Die Leiterin der beiden Schulen, von der wir sprechen, ist im Urlaub.",
  "Die Leiterin der beiden Schulen, von denen wir sprechen, ist im Urlaub.",
  "Das Team der Kollegen, mit denen wir gearbeitet haben, ist heute nicht da.",
  "Die Liste aller Beispiele, von denen ich spreche, fehlt.",
  "Die Liste der Beispiele, mit denen wir arbeiten, ist alt.",
  "Das Bild der neuen Lehrerin, von dem ich gesprochen habe, hängt an der Wand.",
  "Das Bild der neuen Lehrerin, von der ich gesprochen habe, hängt an der Wand.",
  "Eine Sammlung von Dokumenten, von der wir gesprochen haben, ist verloren gegangen.",
  "Die Frau und der Mann, mit denen wir gearbeitet haben, fahren nach Berlin.",
] as const) {
  test("keep the chosen antecedent / " + response, () => {
    for (const support of ["fa", "de", "en"] as const) {
      const f = review("de", response, support);
      expect(f.correction).toBeNull();
      expect(f.draftHint).toBeUndefined();
      expect(f.points).toHaveLength(0);
    }
  });
}

// A correct edit does not teach the construction if the follow-up jumps
// from a basic plural to an unrelated structure or changes the head noun.
for (const [language, response, target, model, transfer] of [
  [
    "en",
    "Both of the workshops was cancelled without warning.",
    "Both of the workshops were cancelled without warning.",
    "Both of",
    "Both of",
  ],
  [
    "en",
    "Many of the files has never been opened.",
    "Many of the files have never been opened.",
    "Both of",
    "Many of",
  ],
  [
    "en",
    "Neither version of the proposed guidelines contain a clear definition of consent.",
    "Neither version of the proposed guidelines contains a clear definition of consent.",
    "Neither",
    "Neither",
  ],
  [
    "en",
    "The transfer of funds between the two departments have been delayed.",
    "The transfer of funds between the two departments has been delayed.",
    "of the",
    "of",
  ],
  [
    "en",
    "The consequences of the change in local regulations has not been considered.",
    "The consequences of the change in local regulations have not been considered.",
    "of the",
    "of",
  ],
  [
    "en",
    "The assumption that each of these measures can be evaluated in isolation remain contentious.",
    "The assumption that each of these measures can be evaluated in isolation remains contentious.",
    "that",
    "that",
  ],
  [
    "en",
    "The observations on which this interpretation rest are open to dispute.",
    "The observations on which this interpretation rests are open to dispute.",
    "on which",
    "which",
  ],
  [
    "en",
    "The prevailing account is difficult to reconcile with the evidence to which the authors refers.",
    "The prevailing account is difficult to reconcile with the evidence to which the authors refer.",
    "to which the writers refer",
    "which",
  ],
  [
    "en",
    "The reasons for which the committee declined to intervene has never been disclosed.",
    "The reasons for which the committee declined to intervene have never been disclosed.",
    "for which",
    "which",
  ],
  [
    "de",
    "Der Mann, mit den wir gestern gesprochen haben, arbeitet im Rathaus.",
    "Der Mann, mit dem wir gestern gesprochen haben, arbeitet im Rathaus.",
    "mit dem",
    "mit",
  ],
  [
    "de",
    "Die Frau, mit dem wir über das Projekt gesprochen haben, leitet den Verlag.",
    "Die Frau, mit der wir über das Projekt gesprochen haben, leitet den Verlag.",
    "mit der",
    "mit",
  ],
  [
    "de",
    "Es gibt mehrere Gründe, aus dem eine Fristverlängerung sinnvoll wäre.",
    "Es gibt mehrere Gründe, aus denen eine Fristverlängerung sinnvoll wäre.",
    "aus denen",
    "aus",
  ],
  [
    "de",
    "Die Frage, inwiefern beide Studien vergleichbar sind, bleiben vorerst unbeantwortet.",
    "Die Frage, inwiefern beide Studien vergleichbar sind, bleibt vorerst unbeantwortet.",
    "ob",
    "ob",
  ],
  [
    "de",
    "Der Umgang mit vertraulichen Kundendaten erfordern besondere Sorgfalt.",
    "Der Umgang mit vertraulichen Kundendaten erfordert besondere Sorgfalt.",
    "mit",
    "mit",
  ],
  [
    "de",
    "Er hat sich bei meinem Schwester für die Hilfe bedankt.",
    "Er hat sich bei meiner Schwester für die Hilfe bedankt.",
    "bei",
    "bei",
  ],
  [
    "de",
    "Wir haben uns bei seinem Nachbarin nach dem Weg erkundigt.",
    "Wir haben uns bei seiner Nachbarin nach dem Weg erkundigt.",
    "bei",
    "bei",
  ],
] as const) {
  test("teach the same construction / " + response, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const f = review(language, response, support);
      expect(f.correction).toBe(target);
      expect(f.example?.toLowerCase()).toContain(model.toLowerCase());
      expect(f.nextExercise.toLowerCase()).toContain(transfer.toLowerCase());
      // When the same token also triggers a generic article rule, the
      // learner still needs the dative governed by bei, not a second point.
      if (transfer === "bei") {
        expect(f.points).toHaveLength(1);
        expect(f.points[0]?.explanation).toMatch(/bei/iu);
      }
      expect(f.example).not.toBe(f.correction);
      const example = review(language, f.example!, support);
      expect(example.correction).toBeNull();
      expect(example.draftHint).toBeUndefined();
    }
  });
}

// A move should point to the exact group, even when the new order
// already appears in a different sentence. All three guides use the same
// target-language span. The learner's original is never decorated.
for (const [language, response, ...blocks] of [
  ["en", "Could you tell me where is the station?", "the station is"],
  ["en", "I wonder why has the train stopped here.", "the train has"],
  [
    "en",
    "It is unclear why was the decision reversed at such short notice.",
    "the decision was",
  ],
  [
    "en",
    "The report does not explain how were the figures obtained.",
    "the figures were",
  ],
  [
    "en",
    "There is little agreement as to why has the policy proved so divisive.",
    "the policy has",
  ],
  [
    "de",
    "Ich weiß nicht, ob ist das Büro heute geöffnet.",
    "das Büro heute geöffnet ist",
  ],
  [
    "de",
    "Er hat gefragt, warum ist der Bus ausgefallen.",
    "der Bus ausgefallen ist",
  ],
  [
    "de",
    "Es ist unklar, ob hat die Behörde die Frist eingehalten.",
    "die Behörde die Frist eingehalten hat",
  ],
  [
    "de",
    "Wir wissen nicht, warum wurden die Daten gelöscht.",
    "die Daten gelöscht wurden",
  ],
  [
    "en",
    "Rarely a single photograph has attracted such widespread criticism.",
    "has a single photograph",
  ],
  [
    "en",
    "The train has stopped here. I wonder why has the train stopped here.",
    "the train has",
  ],
  [
    "de",
    "Der Bus ist ausgefallen. Er hat gefragt, warum ist der Bus ausgefallen.",
    "der Bus ausgefallen ist",
  ],
  ["en", "We asked where was I born. I was born in Oslo.", "I was"],
  [
    "en",
    "I wonder why has the train stopped here. The report does not explain how were the figures obtained.",
    "the train has",
    "the figures were",
  ],
  [
    "de",
    "Wir wissen nicht, warum wurden die Daten gelöscht. Er hat gefragt, warum ist der Bus ausgefallen.",
    "die Daten gelöscht wurden",
    "der Bus ausgefallen ist",
  ],
] as const) {
  test("show the moved group, not the paragraph / " + response, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const f = review(language, response, support);
      expect(f.correction).toBeTruthy();
      const html = renderCorrectionFeedback(f);
      const p = html.match(
        /<p class="correction-sentence"[^>]*><span[^>]*>(.*?)<\/span><\/p>/u,
      )?.[1];
      expect(p?.replace(/<\/?mark>/gu, "")).toBe(f.correction!);
      expect(
        [...(p ?? "").matchAll(/<mark>(.*?)<\/mark>/gu)].map((m) => m[1]),
      ).toEqual(blocks);
      expect((html.match(/<mark>/gu) ?? []).length).toBe(blocks.length);
      if (response.includes("I was born in Oslo"))
        expect(p).toEndWith("I was born in Oslo.");
      if (response.startsWith("Der Bus ist"))
        expect(p).toStartWith("Der Bus ist ausgefallen.");
      expect(f.response).toBe(response);
    }
  });
}
// Do not guess the location of an edit if the card is partial, mixed
// direction, stale, from a teacher, from a model or outside open writing.
test("order marks require exact bounded evidence and preserve escaping", () => {
  const f = review("en", "Could you tell me where is the station?");
  const safe = {
    ...f,
    response: "A & B < C. " + f.response,
    correction: "A & B < C. " + f.correction,
  };
  const html = renderCorrectionFeedback(safe);
  expect(html).toContain(
    "A &amp; B &lt; C. Could you tell me where <mark>the station is</mark>?",
  );
  expect(html).not.toContain("A & B < C");
  for (const altered of [
    { ...f, source: "human" as const },
    { ...f, source: "ai" as const },
    { ...f, verdict: "needs_repair" as const },
    { ...f, offlineModel: true },
    { ...f, points: [] },
    { ...f, correction: f.correction + " Other words." },
    {
      ...f,
      response: "تهران " + f.response,
      correction: "تهران " + f.correction,
    },
    {
      ...f,
      points: f.points.map((p) => ({
        ...p,
        corrected: "<script>new order</script>",
      })),
    },
  ]) {
    const view = renderCorrectionFeedback(altered);
    expect(view).not.toContain("<mark>");
    expect(view).not.toContain("<script>");
  }
});
