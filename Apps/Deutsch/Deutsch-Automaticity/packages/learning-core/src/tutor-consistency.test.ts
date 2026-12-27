// The browser and the optional tutor API both receive untrusted suggestions.
// Use synthetic reports only. This suite never contacts a model or a learner.
import { expect, test } from "bun:test";
import { compatibleTutorEdits, resolveWritingEdits } from "./writing-conflicts";
import { buildCorrectionFeedback } from "./correction-feedback";
type Language = "en" | "de";
type Pair = readonly [Language, string, string];

// A grammar-only change must not alter a quantity, agent, polarity, time,
// level of certainty or the direction of the reported result.
// Check sentence-internal scope, numbers in words, and participant changes too.
const unsafe: readonly Pair[] = [
  [
    "en",
    "Only the inspector approved the change.",
    "The inspector only approved the change.",
  ],
  [
    "en",
    "Not all participants passed the test.",
    "All participants did not pass the test.",
  ],
  [
    "en",
    "I promised not to leave before noon.",
    "I did not promise to leave before noon.",
  ],
  ["de", "Nicht alle Gäste kommen.", "Alle Gäste kommen nicht."],
  ["de", "Sie versprach, nicht zu zahlen.", "Sie versprach nicht, zu zahlen."],
  [
    "en",
    "Although she called, he did not reply.",
    "Although she did not call, he replied.",
  ],
  [
    "en",
    "The issue is important, but it is not urgent.",
    "The issue is not important, but it is urgent.",
  ],
  [
    "de",
    "Sie ist zuverlässig, aber er kommt nicht.",
    "Sie ist nicht zuverlässig, aber er kommt.",
  ],
  ["en", "She may come, but he must wait.", "She must come, but he may wait."],
  [
    "en",
    "The pilot might affect the final figures.",
    "The pilot will affect the final figures.",
  ],
  [
    "en",
    "The review needs at most eight days.",
    "The review needs at least eight days.",
  ],
  [
    "de",
    "Die Teilnehmerzahl ist von zehn auf vierzehn gestiegen.",
    "Die Teilnehmerzahl ist von vierzehn auf zehn gestiegen.",
  ],
  ["en", "They can review five projects.", "They can review six projects."],
  ["en", "The train leaves in two hours.", "The train leaves in two days."],
  ["de", "Der Zug kommt in 10 Minuten.", "Der Zug kommt in 10 Stunden."],
  ["en", "It cost nearly 100 dollars.", "It cost exactly 100 dollars."],
  [
    "de",
    "Der Anteil lag bei etwa 55 Prozent.",
    "Der Anteil lag bei exakt 55 Prozent.",
  ],
  [
    "en",
    "Anna explained the problem to Peter.",
    "Maria explained the problem to Peter.",
  ],
  [
    "de",
    "Anna erklärte Peter die Aufgabe.",
    "Maria erklärte Peter die Aufgabe.",
  ],
  ["en", "The patient received the letter.", "The doctor received the letter."],
  [
    "de",
    "Der Lehrer verständigte die Mutter.",
    "Der Bruder verständigte die Mutter.",
  ],
  ["en", "The clinic did not send the report.", "The clinic sent the report."],
  [
    "en",
    "I told her the clinic had moved.",
    "She told me the clinic had moved.",
  ],
  [
    "de",
    "Sie teilte mir mit, dass das Geschäft geschlossen war.",
    "Ich teilte ihr mit, dass das Geschäft geschlossen war.",
  ],
  [
    "en",
    "I wrote, “The trial will begin soon.”",
    "I wrote, “The trial will end soon.”",
  ],
  ["de", "Er sagte, „Ich lerne Deutsch.“", "Er sagte, „Ich lerne Spanisch.“"],
  [
    "en",
    "The panel proposed a small increase in funding.",
    "The panel proposed a small decrease in funding.",
  ],
  [
    "de",
    "Der Ausschuss rechnet mit einem Anstieg der Kosten.",
    "Der Ausschuss rechnet mit einem Rückgang der Kosten.",
  ],
  [
    "en",
    "The report says that the finding is likely.",
    "The report says that the finding is unlikely.",
  ],
  [
    "de",
    "Das Ergebnis ist wahrscheinlich.",
    "Das Ergebnis ist unwahrscheinlich.",
  ],
  [
    "en",
    "The team cannot accept the offer.",
    "The team must not accept the offer.",
  ],
  [
    "de",
    "Sie hatte den Vertrag unterschreiben können.",
    "Sie hatte den Vertrag unterschreiben müssen.",
  ],
  ["en", "The train travels at 50 km/h.", "The train travels at 50 mph."],
  ["en", "I wrote to Peter in Berlin.", "I wrote to Peter in Munich."],
  ["de", "Ich fahre am Freitag nach Köln.", "Ich fahre am Freitag nach Wien."],
  [
    "en",
    "The cost fell from 80 to 50 euros.",
    "The cost fell from 80 to 50 dollars.",
  ],
  [
    "de",
    "Die Behörde lehnte den Antrag nicht ab.",
    "Die Behörde lehnte den Antrag ab.",
  ],
  [
    "en",
    "We measured −5 degrees in the lab.",
    "We measured 5 degrees in the lab.",
  ],
  [
    "en",
    "Only 4 out of 15 candidates were admitted.",
    "Only 4 out of 15 candidates were rejected.",
  ],
  [
    "de",
    "Laut Bericht waren die Daten bereits verfügbar.",
    "Laut Bericht waren die Daten noch verfügbar.",
  ],
  [
    "de",
    "Die Stellungnahme ist für den Vorschlag.",
    "Die Stellungnahme ist gegen den Vorschlag.",
  ],
  [
    "de",
    "Die Werte wurden nach der Prüfung angepasst.",
    "Die Werte wurden vor der Prüfung angepasst.",
  ],
  [
    "de",
    "Der Bericht nennt mindestens 45 neue Fälle.",
    "Der Bericht nennt höchstens 45 neue Fälle.",
  ],
  [
    "en",
    "The team examined fewer than 18 samples.",
    "The team examined more than 18 samples.",
  ],
  [
    "en",
    "The latest estimate was 3.5 percent.",
    "The latest estimate was 5.3 percent.",
  ],
  [
    "de",
    "Der Anteil stieg auf 34,2 Prozent.",
    "Der Anteil stieg auf 342 Prozent.",
  ],
  [
    "en",
    "Although I had hesitated, I did not sign the lease.",
    "Although I had hesitated, I did sign the lease.",
  ],
  [
    "de",
    "Die Gruppe sagt, der Kurs sei nicht geeignet.",
    "Die Gruppe sagt, der Kurs sei geeignet.",
  ],
  ["de", "Die Jury lobte die Leitung.", "Die Leitung lobte die Jury."],
  [
    "en",
    "The researchers praised the editors.",
    "The editors praised the researchers.",
  ],
  [
    "de",
    "Aufgrund der Kälte mussten wir warten.",
    "Aufgrund der Kälte durften wir warten.",
  ],
  [
    "en",
    "The interviews may start after the hearings.",
    "The interviews must start after the hearings.",
  ],
  [
    "en",
    "I measured 3.5 mg in the second sample.",
    "I measured 3.5 g in the second sample.",
  ],
  ["de", "Der Test enthielt 1,5 g Salz.", "Der Test enthielt 1,5 kg Salz."],
  [
    "de",
    "Im zweiten Versuch wurden nur 35 Prozent erreicht.",
    "Im zweiten Versuch wurden nur 35 Personen erreicht.",
  ],
  [
    "en",
    "The supplier delivered 60% of the order.",
    "The supplier delivered 60 of the order.",
  ],
  ["en", "It cost £45 to repair the door.", "It cost $45 to repair the door."],
  [
    "en",
    "She finished the course before the exam.",
    "She finished the course after the exam.",
  ],
  [
    "de",
    "Die Ergebnisse gelten nur bis Freitag.",
    "Die Ergebnisse gelten erst ab Freitag.",
  ],
  [
    "de",
    "Die Sitzung beginnt am Dienstag.",
    "Die Sitzung beginnt am Mittwoch.",
  ],
  ["en", "Her appointment is next Monday.", "Her appointment is last Monday."],
  [
    "en",
    "We ordered 3 chairs and 7 tables.",
    "We ordered 7 chairs and 3 tables.",
  ],
  [
    "en",
    "The delivery is due on 02/04/2027.",
    "The delivery is due on 04/02/2027.",
  ],
  ["de", "Der Termin ist um 08:15 Uhr.", "Der Termin ist um 18:15 Uhr."],
  [
    "en",
    "The board met in April and voted in May.",
    "The board met in May and voted in April.",
  ],
  [
    "de",
    "Obwohl sie zögerte, unterschrieb sie den Vertrag nie.",
    "Obwohl sie zögerte, unterschrieb sie den Vertrag sofort.",
  ],
  [
    "en",
    "A few of the witnesses didn't sign.",
    "A few of the witnesses signed.",
  ],
  [
    "en",
    "She took no medication after the procedure.",
    "She took medication after the procedure.",
  ],
  [
    "de",
    "Der Entwurf enthält keine Ausnahmen.",
    "Der Entwurf enthält Ausnahmen.",
  ],
  [
    "en",
    "Rita thanked Nina for the notes.",
    "Nina thanked Rita for the notes.",
  ],
  [
    "de",
    "Nora hat Lukas für seine Hilfe gedankt.",
    "Lukas hat Nora für seine Hilfe gedankt.",
  ],
  [
    "en",
    "The applicant wrote to the director.",
    "The director wrote to the applicant.",
  ],
  ["de", "Der Arzt besucht den Lehrer.", "Der Lehrer besucht den Arzt."],
  [
    "en",
    "The team can only recruit 15 volunteers.",
    "The team can recruit 15 volunteers.",
  ],
  [
    "de",
    "Der Antrag wurde vorläufig genehmigt.",
    "Der Antrag wurde endgültig genehmigt.",
  ],
  [
    "en",
    "I said the fee was 25 euros. She asked why.",
    "I said the fee was 25 euros. She asked why?",
  ],
  [
    "en",
    "The artists arrived at noon. They did not perform.",
    "The artists did not arrive at noon. They performed.",
  ],
  [
    "de",
    "Sie wollte nicht zahlen. Er wollte zahlen.",
    "Sie wollte zahlen. Er wollte nicht zahlen.",
  ],
  [
    "en",
    "The table shows 3 cases, each with a risk below 4%.",
    "The table shows 3 cases, each with a risk above 4%.",
  ],
  [
    "de",
    "Nur knapp 7 Prozent waren dagegen.",
    "Nur knapp 7 Prozent waren dafür.",
  ],
  ["en", "The total fell by 8 percent.", "The total rose by 8 percent."],
  ["de", "Der Preis stieg um 15 Prozent.", "Der Preis sank um 15 Prozent."],
  ["en", "The distance rose to 12 miles.", "The distance rose by 12 miles."],
  ["de", "Die Temperatur sank um 5 Grad.", "Die Temperatur sank auf 5 Grad."],
  [
    "en",
    "The plan will be approved unless she objects.",
    "The plan will be approved if she objects.",
  ],
  ["en", "The meeting starts at 12:45.", "The meeting started at 12:45."],
  ["de", "Die Fachleute prüfen die Daten.", "Die Fachleute prüften die Daten."],
  ["en", "The board is expected to vote.", "The board is required to vote."],
  [
    "en",
    "It is possible that the policy will fail.",
    "It is certain that the policy will fail.",
  ],
  [
    "de",
    "Laut Gutachten ist eine Wirkung möglich.",
    "Laut Gutachten ist eine Wirkung sicher.",
  ],
  [
    "en",
    "The amendment was approved by the committee.",
    "The amendment was rejected by the committee.",
  ],
  [
    "de",
    "Die Behörde lehnte den Antrag ab.",
    "Die Behörde nahm den Antrag an.",
  ],
];
for (const [language, original, replacement] of unsafe) {
  test("withhold a changed claim / " + original, () => {
    expect(compatibleTutorEdits(original, replacement, [], language)).toBe(
      false,
    );
    expect(
      compatibleTutorEdits(
        original,
        undefined,
        [{ original, correction: replacement }],
        language,
      ),
    ).toBe(false);
    const result = resolveWritingEdits(original, [
      { start: 0, end: original.length, original, replacement },
    ]);
    expect(result.corrected).toBe(original);
    expect(result.groups[0]!.status).toBe("uncertain");
  });
}

// Keep grammatical inflection, normal punctuation and spelling variants
// available to a reviewer. Permission to inspect is never a passing grade.
// Also replay valid inflection, word order and spelling repairs from the lessons.
const safe: readonly Pair[] = [
  // Do not block a governed participle, a separable infinitive or a
  // letter transposition just because most other words are unchanged.
  [
    "en",
    "I left my key in my other coat. If my sister had not come home early, I would had had to wait outside.",
    "I left my key in my other coat. If my sister had not come home early, I would have had to wait outside.",
  ],
  [
    "en",
    "I failed to renew my permit. Had I paid attention to the reminder, I would not had missed the deadline.",
    "I failed to renew my permit. Had I paid attention to the reminder, I would not have missed the deadline.",
  ],
  [
    "de",
    "Wir haben wenig Zeit. Der Lehrer hat uns gebeten, die Hefte abgeben. Er hat uns auch erklärt, warum müssen wir früher gehen.",
    "Wir haben wenig Zeit. Der Lehrer hat uns gebeten, die Hefte abzugeben. Er hat uns auch erklärt, warum wir früher gehen müssen.",
  ],
  [
    "en",
    "I left my coat in the hall. If I had remembered it, I would not had got so cold.",
    "I left my coat in the hall. If I had remembered it, I would not have got so cold.",
  ],
  ["en", "She might had missed the bus.", "She might have missed the bus."],
  [
    "en",
    "He could not had known the answer.",
    "He could not have known the answer.",
  ],
  [
    "de",
    "Er hat mich gebeten, die Tür abschließen.",
    "Er hat mich gebeten, die Tür abzuschließen.",
  ],
  [
    "de",
    "Sie bat mich, die Unterlagen einreichen.",
    "Sie bat mich, die Unterlagen einzureichen.",
  ],
  [
    "en",
    "I am attended a German course up to B2 level.",
    "I have attended a German course up to B2 level.",
  ],
  ["de", "Sie hat hoch Kosten.", "Sie hat hohe Kosten."],
  [
    "en",
    "They asked teh guide for directions.",
    "They asked the guide for directions.",
  ],
  // A finite auxiliary in initial position is not a proper name. Supplying
  // infinitive to after an existing not can preserve negative scope.
  [
    "de",
    "Ich habe beim Bäcker zu lange gewartet. Hätte ich direkt zur Haltestelle gegangen, hätte ich den Bus erwischt.",
    "Ich habe beim Bäcker zu lange gewartet. Wäre ich direkt zur Haltestelle gegangen, hätte ich den Bus erwischt.",
  ],
  [
    "en",
    "The host gave everyone a key before dinner. She reminded us not leave the main gate open.",
    "The host gave everyone a key before dinner. She reminded us not to leave the main gate open.",
  ],
  [
    "de",
    "Hätte ich anders gefahren, wären wir früher da.",
    "Wäre ich anders gefahren, wären wir früher da.",
  ],
  [
    "en",
    "They asked us not touch the equipment.",
    "They asked us not to touch the equipment.",
  ],
  [
    "de",
    "Wären wir besser aufgepasst, wäre das nicht passiert.",
    "Hätten wir besser aufgepasst, wäre das nicht passiert.",
  ],
  [
    "de",
    "Ich verlor die Quittung. Mit der Quittung hätte ich die Schuhe umtauschen gekonnt.",
    "Ich verlor die Quittung. Mit der Quittung hätte ich die Schuhe umtauschen können.",
  ],
  [
    "de",
    "Ich wartete an der falschen Haltestelle. Ohne den Irrtum hätte ich nicht so lange warten gemusst.",
    "Ich wartete an der falschen Haltestelle. Ohne den Irrtum hätte ich nicht so lange warten müssen.",
  ],
  [
    "de",
    "Ich fand meinen Schlüssel nicht. Hätte ich ihn an den Haken gehängt, hätte ich nicht so lange suchen gemusst.",
    "Ich fand meinen Schlüssel nicht. Hätte ich ihn an den Haken gehängt, hätte ich nicht so lange suchen müssen.",
  ],
  [
    "de",
    "Die neue Linie könnte den Verkehr entlasten. Ob ich mit einem deutlichen Rückgang rechne, hängt davon ab, wie viele Pendler steigen tatsächlich um.",
    "Die neue Linie könnte den Verkehr entlasten. Ob ich mit einem deutlichen Rückgang rechne, hängt davon ab, wie viele Pendler tatsächlich umsteigen.",
  ],
  [
    "en",
    "We asked the students remain quiet, but they refused following the instructions.",
    "We asked the students to remain quiet, but they refused to follow the instructions.",
  ],
  [
    "de",
    "Ich hätte die Jacke umtauschen gekonnt. Leider habe ich die Quittung schon abgegebt.",
    "Ich hätte die Jacke umtauschen können. Leider habe ich die Quittung schon abgegeben.",
  ],
  [
    "de",
    "Wenn die Ausgaben weiter stiege, müssten wir sparen. Die Zahlen müsste erneut geprüft werden.",
    "Wenn die Ausgaben weiter stiegen, müssten wir sparen. Die Zahlen müssten erneut geprüft werden.",
  ],
  [
    "en",
    "I stopped at the information desk to ask when would the next coach arrive.",
    "I stopped at the information desk to ask when the next coach would arrive.",
  ],
  [
    "de",
    "Die Verkäuferin war freundlich. Ohne die Rechnung hätte ich den Pullover nicht umtauschen gekonnt.",
    "Die Verkäuferin war freundlich. Ohne die Rechnung hätte ich den Pullover nicht umtauschen können.",
  ],
  [
    "de",
    "Das Modell sagt für das nächste Jahr einen Rückgang der Fehlzeiten voraus. Wenn die Fehlzeiten dagegen stiege, wäre eine weitere Untersuchung nötig.",
    "Das Modell sagt für das nächste Jahr einen Rückgang der Fehlzeiten voraus. Wenn die Fehlzeiten dagegen stiegen, wäre eine weitere Untersuchung nötig.",
  ],
  ["en", "She didn't want to leave early.", "She did not want to leave early."],
  [
    "de",
    "Ich hoffe, dass er nicht wird spät kommen.",
    "Ich hoffe, dass er nicht spät kommen wird.",
  ],
  [
    "en",
    "She don't agree with the manager.",
    "She does not agree with the manager.",
  ],
  [
    "de",
    "Ich weiß, dass er misst zehn Grad.",
    "Ich weiß, dass er zehn Grad misst.",
  ],
  [
    "en",
    "Each of the applicants have two references.",
    "Each of the applicants has two references.",
  ],
  [
    "de",
    "Vor zwei Woche habe ich Anna gesehen.",
    "Vor zwei Wochen habe ich Anna gesehen.",
  ],
  ["en", "The flight take three hour.", "The flight takes three hours."],
  [
    "en",
    "We are allowed to stay until 3 pm",
    "We are allowed to stay until 3 pm.",
  ],
  [
    "de",
    "Die Gruppe bestehte aus drei Personen.",
    "Die Gruppe bestand aus drei Personen.",
  ],
  [
    "en",
    "The results can be published, if the director agrees.",
    "The results can be published if the director agrees.",
  ],
  [
    "en",
    "The doctor, who know my sister, was late.",
    "The doctor, who knows my sister, was late.",
  ],
  ["de", "Das Team soll die Akten prüft.", "Das Team soll die Akten prüfen."],
  [
    "en",
    "I have been working here since five years.",
    "I have been working here for five years.",
  ],
  [
    "de",
    "Der Arzt hat gestern das Kind geholfen.",
    "Der Arzt hat gestern dem Kind geholfen.",
  ],
  ["en", "The letter, was sent on Monday.", "The letter was sent on Monday."],
  [
    "en",
    "Jane didn't sign the letter, but she approve the plan.",
    "Jane didn't sign the letter, but she approved the plan.",
  ],
  [
    "de",
    "Wir hätten früher losfahren gemusst, aber niemand hat es gesagt.",
    "Wir hätten früher losfahren müssen, aber niemand hat es gesagt.",
  ],
  [
    "en",
    "The director say, “The trial will begin soon.”",
    "The director says, “The trial will begin soon.”",
  ],
  [
    "de",
    "Der Vorsitzende sagten, „Der Bericht ist fertig.“",
    "Der Vorsitzende sagte, „Der Bericht ist fertig.“",
  ],
  [
    "en",
    "She ask me whether I will bring my notebook.",
    "She asks me whether I will bring my notebook.",
  ],
  [
    "de",
    "Anna erkläre Peter die Regel gestern.",
    "Anna erklärte Peter die Regel gestern.",
  ],
  ["de", "Er sagte er habe keine Zeit.", "Er sagte, er habe keine Zeit."],
  [
    "de",
    "Er sagte das er nicht mitkommen kann.",
    "Er sagte, dass er nicht mitkommen kann.",
  ],
  ["en", "We met in berlin on Monday.", "We met in Berlin on Monday."],
  [
    "de",
    "Am Freitag fahre ich nach münchen.",
    "Am Freitag fahre ich nach München.",
  ],
  [
    "en",
    "The participants didn't pay five euro.",
    "The participants did not pay five euros.",
  ],
  ["en", "We saw 2 child in the park.", "We saw 2 children in the park."],
  [
    "de",
    "Ich habe 3 Bücher in Berlin gekauft",
    "Ich habe 3 Bücher in Berlin gekauft.",
  ],
  ["de", "Er hat zwei Stunde gearbeitet.", "Er hat zwei Stunden gearbeitet."],
  [
    "en",
    "It takes 15 min to travel to the town.",
    "It takes 15 minutes to travel to the town.",
  ],
  [
    "en",
    "We walked 10 km before we reach the hotel.",
    "We walked 10 km before we reached the hotel.",
  ],
  [
    "en",
    "I wonder if can she come tomorrow.",
    "I wonder if she can come tomorrow.",
  ],
  [
    "de",
    "Ich glaube, dass sie kommt heute.",
    "Ich glaube, dass sie heute kommt.",
  ],
  [
    "de",
    "Sie wird uns besuchen können morgen.",
    "Sie wird uns morgen besuchen können.",
  ],
  ["en", "The data was not clear.", "The data were not clear."],
  ["de", "Ich ging heutte zur Schule.", "Ich ging heute zur Schule."],
  ["en", "I will arrive tommorrow.", "I will arrive tomorrow."],
  ["en", "They refused paying the bill.", "They refused to pay the bill."],
  [
    "en",
    "I might have refund the payment.",
    "I might have refunded the payment.",
  ],
  [
    "de",
    "Ich freue mich darauf, deine Familie bald kennenlernen.",
    "Ich freue mich darauf, deine Familie bald kennenzulernen.",
  ],
  [
    "de",
    "Die neuen Preise ist höher als zuvor.",
    "Die neuen Preise sind höher als zuvor.",
  ],
  ["en", "She don't want to leave today.", "She doesn't want to leave today."],
  ["en", "I can not attend the meeting.", "I cannot attend the meeting."],
  [
    "en",
    "He didn't went to work on Monday.",
    "He did not go to work on Monday.",
  ],
  [
    "en",
    "The results has increased by 10 percent.",
    "The results have increased by 10 percent.",
  ],
  [
    "de",
    "Die Kosten ist um 3,5 Prozent gestiegen.",
    "Die Kosten sind um 3,5 Prozent gestiegen.",
  ],
  [
    "en",
    "The team examined fewer than 18 sample.",
    "The team examined fewer than 18 samples.",
  ],
  [
    "de",
    "Die Zahlen ist seit Dienstag unverändert.",
    "Die Zahlen sind seit Dienstag unverändert.",
  ],
  [
    "en",
    "The study include at least 20 subjects.",
    "The study includes at least 20 subjects.",
  ],
  ["de", "Sie hat kein Antwort erhalten.", "Sie hat keine Antwort erhalten."],
  ["de", "Die Jury loben die Leitung.", "Die Jury lobt die Leitung."],
  ["de", "Der Arzt besucht der Lehrer.", "Der Arzt besucht den Lehrer."],
  [
    "en",
    "They was charged £50 per ticket.",
    "They were charged £50 per ticket.",
  ],
  ["de", "Die Sitzung fängt um 8 Uhr an", "Die Sitzung fängt um 8 Uhr an."],
  ["en", "He have to pay 30 euros.", "He has to pay 30 euros."],
  [
    "de",
    "Die Anträge müssen bearbeitet geworden.",
    "Die Anträge müssen bearbeitet werden.",
  ],
  [
    "en",
    "I wonder when will the lecture start.",
    "I wonder when the lecture will start.",
  ],
  [
    "de",
    "Ich weiß nicht, wann kommt der Zug.",
    "Ich weiß nicht, wann der Zug kommt.",
  ],
  [
    "de",
    "Weil die Kosten gestiegen sind, sie wartet.",
    "Weil die Kosten gestiegen sind, wartet sie.",
  ],
  [
    "en",
    "The meeting starts at 12:45 and last 15 minutes.",
    "The meeting starts at 12:45 and lasts 15 minutes.",
  ],
  [
    "en",
    "We measured 1,500 meters yesterday.",
    "We measured 1,500 metres yesterday.",
  ],
  [
    "de",
    "Der Anteil von 12% ist gleich geblieben.",
    "Der Anteil von 12 % ist gleich geblieben.",
  ],
  ["en", "She say they may have arrived.", "She says they may have arrived."],
  [
    "de",
    "Im März steigt die Zahl, weil es mehr Termin gibt.",
    "Im März steigt die Zahl, weil es mehr Termine gibt.",
  ],
  [
    "en",
    "I should have went before the exam.",
    "I should have gone before the exam.",
  ],
  [
    "en",
    "We didn't read the report until Friday.",
    "We did not read the report until Friday.",
  ],
  [
    "de",
    "Rita hab Nina am Mittwoch gesehen.",
    "Rita hat Nina am Mittwoch gesehen.",
  ],
  [
    "en",
    "They might have draw a different conclusion.",
    "They might have drawn a different conclusion.",
  ],
  ["en", "I can explains the graph.", "I can explain the graph."],
  [
    "de",
    "Der Bericht wurde von der Leitung gelesen.",
    "Der Bericht wurde von der Leitung gelesen!",
  ],
];
for (const [language, original, replacement] of safe) {
  test("retain the same claim / " + original, () => {
    expect(
      compatibleTutorEdits(
        original,
        replacement,
        [{ original, correction: replacement }],
        language,
      ),
    ).toBe(true);
    expect(
      resolveWritingEdits(original, [
        { start: 0, end: original.length, original, replacement },
      ]).corrected,
    ).toBe(replacement);
  });
}

// The full suggestion and every cited row must tell the same story. A
// replacement that already occurred elsewhere is not evidence for this row.
const conflicts: readonly (readonly [
  Language,
  string,
  string,
  string,
  string,
])[] = [
  [
    "en",
    "The team met on Monday.",
    "The team met on Tuesday.",
    "Monday",
    "Wednesday",
  ],
  [
    "de",
    "Er kaufte das blaue Buch.",
    "Er kaufte das rote Buch.",
    "blaue",
    "grüne",
  ],
  [
    "en",
    "If I had know about the strike, I would have keep the map.",
    "If I had known about the strike, I would have keep the map.",
    "know",
    "known",
  ],
  [
    "en",
    "I have finished my work today.",
    "I finished my work today.",
    "have finished",
    "had finished",
  ],
  [
    "de",
    "Die Ergebnisse ist neu.",
    "Die Ergebnisse sind neu.",
    "ist neu",
    "waren neu",
  ],
  [
    "en",
    "I live in Bonn. She works in Berlin.",
    "I live in Bonn. She works in Bremen.",
    "Berlin",
    "Bonn",
  ],
  [
    "de",
    "Die Sitzung war gestern in Berlin.",
    "Die Sitzung war gestern in Berlin.",
    "gestern",
    "heute",
  ],
  ["en", "They enjoy the course.", "They enjoy the course.", "", "enjoy"],
  ["de", "Ich komme aus Berlin.", "Ich komme aus Berlin.", "", "Ich"],
  [
    "en",
    "He have signed the order.",
    "He has signed the order.",
    "have",
    "had",
  ],
  [
    "de",
    "Der Junge hat eine Katze.",
    "Der Junge hat eine Katze.",
    "eine Katze",
    "einen Hund",
  ],
  ["en", "We need a new report.", "We need a new report.", "a", "an"],
  [
    "en",
    "The course starts in June.",
    "The course starts in June.",
    "June",
    "",
  ],
];
for (const [language, draft, final, original, correction] of conflicts) {
  test("withhold an inconsistent table / " + draft, () => {
    expect(
      compatibleTutorEdits(draft, final, [{ original, correction }], language),
    ).toBe(false);
  });
}

// A source with a reproducible error or two competing readings requires
// feedback instead of a provider pass even when the narrow graph is empty.
const unresolved: readonly (readonly [Language, string])[] = [
  ["en", "If I had know about the strike, I would have keep the map."],
  ["de", "Er fragte mich, wann der Zug ist angekommen."],
  ["en", "She recommended to replace the paragraph."],
  [
    "de",
    "Ob sich die Mehrkosten lohnen, lassen sich derzeit noch nicht sagen.",
  ],
  ["en", "Would you mind to close the door?"],
  ["en", "I asked the guard where was the exit."],
  ["de", "Trotz der groß Unterschiede bleiben wir zuversichtlich."],
  ["en", "We ended up to buy a ticket."],
  [
    "en",
    "The airline might have refund our tickets if we had ask them in time.",
  ],
  ["de", "Sie wollte wissen, warum die Kosten so stark sind gestiegen."],
  ["en", "They was tired."],
  ["de", "Ich habe nach Hause gegangen."],
  ["en", "I am used to sleep in a noisy room."],
  ["de", "Obwohl die Mannschaft oft trainiert hatte, sie verlor das Spiel."],
  ["en", "Neither of the two studies suggest a link."],
  ["de", "Das ist das Buch, dass ich meiner Tochter vorgelesen habe."],
];
for (const [language, response] of unresolved) {
  test("no all-clear for a known issue / " + response, () => {
    const base = {
      language,
      response,
      openWriting: true,
      supportLanguage: "fa" as const,
    };
    const reference = buildCorrectionFeedback({
      ...base,
      verdict: "not_assessed",
    });
    expect(
      !!(
        reference.correction ||
        reference.draftHint ||
        reference.spellingChoice
      ),
    ).toBe(true);
    for (const proposal of [response, undefined])
      expect(compatibleTutorEdits(response, proposal, [], language, true)).toBe(
        false,
      );
    const review = buildCorrectionFeedback({
      ...base,
      source: "ai",
      verdict: "pass",
      correction: response,
      points: [],
      // An untrusted next exercise must be discarded with its stale verdict.
      nextExercise: "This is a stale example.",
    });
    expect(review.verdict).toBe("not_assessed");
    expect(review.correction).toBe(reference.correction);
    expect(review.draftHint).toBe(reference.draftHint);
    expect(review.nextExercise).not.toBe("This is a stale example.");
    expect(review.response).toBe(response);
  });
}

// Control valid claims separately to catch a blanket rejection of providers.
const intact: readonly (readonly [Language, string])[] = [
  ["de", "Er fragte mich, wann der Zug angekommen ist."],
  ["en", "Would you mind closing the door?"],
  ["en", "She recommended replacing the first paragraph."],
  ["de", "Ob sich die Mehrkosten lohnen, lässt sich derzeit noch nicht sagen."],
  ["en", "I asked the guard where the exit was."],
  ["de", "Wir haben gestern den Bus nach Hause genommen."],
  ["en", "I am used to sleeping in a noisy room."],
  ["de", "Sie wollte wissen, warum die Kosten so stark gestiegen sind."],
  ["en", "I used to sleep in a noisy room."],
  ["de", "Obwohl die Mannschaft oft trainiert hatte, verlor sie das Spiel."],
  ["en", "Neither of the two studies suggests a link."],
  ["de", "Das ist das Buch, das ich meiner Tochter vorgelesen habe."],
];
for (const [language, response] of intact) {
  test("intact claim / " + response, () => {
    expect(compatibleTutorEdits(response, response, [], language, true)).toBe(
      true,
    );
  });
}

// A changed inflection and a lost negation in the first sentence form a
// single unsafe outcome. A separate spelling repair can still stand.
test("recheck all fragments as a unit without losing an independent repair", () => {
  const source = "The new figures did not match. She saw teh draft.";
  const edits = [
    ["figures", "totals"],
    ["not ", ""],
    ["teh", "the"],
  ].map(([from, to]) => ({
    start: source.indexOf(from!),
    end: source.indexOf(from!) + from!.length,
    original: from!,
    replacement: to!,
  }));
  const check = resolveWritingEdits(source, edits);
  expect(check.corrected).toBe(
    "The new figures did not match. She saw the draft.",
  );
  expect(check.groups.map((row) => row.status)).toEqual([
    "uncertain",
    "uncertain",
    "agreed",
  ]);
});
