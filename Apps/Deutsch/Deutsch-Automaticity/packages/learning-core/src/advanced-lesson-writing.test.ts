// Synthetic open answers based on the B2–C2 lesson topics, followed by
// contrast cases. These are regressions, not an independent proficiency exam.
import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

import { writingIssues } from "./writing-rules";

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

// Entire revisions must retain the surrounding sentences, tense and negation.
// The reference is also an independent no-change case in all three languages.
const revisions: readonly [Course, string, string][] = [
  [
    "en",
    "I support the proposal. The evidence on which this conclusion rest is incomplete. Only two sites were monitored during the winter.",
    "I support the proposal. The evidence on which this conclusion rests is incomplete. Only two sites were monitored during the winter.",
  ],
  [
    "de",
    "Meine Kollegin sagte, sie habe den Termin verschoben. Sie erklärte mir auch, warum ist der Zug ausgefallen.",
    "Meine Kollegin sagte, sie habe den Termin verschoben. Sie erklärte mir auch, warum der Zug ausgefallen ist.",
  ],
  [
    "de",
    "Ich vermute, dass die Reform helfen könnte. Die Frage, ob alle Schulen genug Geld haben, bleiben offen. Neue Zahlen könnten meine Einschätzung ändern.",
    "Ich vermute, dass die Reform helfen könnte. Die Frage, ob alle Schulen genug Geld haben, bleibt offen. Neue Zahlen könnten meine Einschätzung ändern.",
  ],
  [
    "en",
    "I lost my phone on the way home. If I had took a taxi, I might still have it.",
    "I lost my phone on the way home. If I had taken a taxi, I might still have it.",
  ],
  [
    "en",
    "I left my jacket at home. If I had taken it with me, I wouldn't have froze at the bus stop.",
    "I left my jacket at home. If I had taken it with me, I wouldn't have frozen at the bus stop.",
  ],
  [
    "en",
    "I could not attend the conference. Had I knew about the funding, I might have applied.",
    "I could not attend the conference. Had I known about the funding, I might have applied.",
  ],
  [
    "en",
    "I was unaware of the vacancy. Had the notice reached me earlier, I would have wrote to the director.",
    "I was unaware of the vacancy. Had the notice reached me earlier, I would have written to the director.",
  ],
  [
    "en",
    "I missed the deadline. Had I been inform in time, I would have submitted the application.",
    "I missed the deadline. Had I been informed in time, I would have submitted the application.",
  ],
  [
    "en",
    "I favour the extension. The assumption that both studies can be compared directly remain controversial, although their methods are similar.",
    "I favour the extension. The assumption that both studies can be compared directly remains controversial, although their methods are similar.",
  ],
  [
    "en",
    "I favour a delay. The extent to which these findings can be replicated remain unclear. The sample was small.",
    "I favour a delay. The extent to which these findings can be replicated remains unclear. The sample was small.",
  ],
  [
    "en",
    "I doubt that the figures justify a ban. The evidence on which the authors relies comes from a single district.",
    "I doubt that the figures justify a ban. The evidence on which the authors rely comes from a single district.",
  ],
  [
    "en",
    "The committee relied on an interim report. It is unclear why was the control group excluded, so I would postpone the decision.",
    "The committee relied on an interim report. It is unclear why the control group was excluded, so I would postpone the decision.",
  ],
  [
    "en",
    "The current approach merits further study. The fact that both estimates were produced by the same team make a direct comparison less informative.",
    "The current approach merits further study. The fact that both estimates were produced by the same team makes a direct comparison less informative.",
  ],
  [
    "de",
    "Die Ärztin sagte, sie habe gestern nach Hamburg gefahren. Sie sei inzwischen wieder hier.",
    "Die Ärztin sagte, sie sei gestern nach Hamburg gefahren. Sie sei inzwischen wieder hier.",
  ],
  [
    "de",
    "Der Leiter erklärte, er habe am Vortag in Berlin angekommen. Die Sitzung beginne heute.",
    "Der Leiter erklärte, er sei am Vortag in Berlin angekommen. Die Sitzung beginne heute.",
  ],
  [
    "de",
    "Die Sprecherin teilte mit, das Projekt sei bereits abgeschlossen geworden.",
    "Die Sprecherin teilte mit, das Projekt sei bereits abgeschlossen worden.",
  ],
  [
    "de",
    "Mein Bruder sagte, er habe kurz vor acht aufgestanden. Anschließend sei er zur Schule gegangen.",
    "Mein Bruder sagte, er sei kurz vor acht aufgestanden. Anschließend sei er zur Schule gegangen.",
  ],
  [
    "de",
    "Die Ministerin erklärte, die Pläne seien noch nicht endgültig. Sie sagte nicht, wann werde die Abstimmung stattfinden.",
    "Die Ministerin erklärte, die Pläne seien noch nicht endgültig. Sie sagte nicht, wann die Abstimmung stattfinden werde.",
  ],
  [
    "de",
    "Ich vermute, dass die Preise sinken könnten. Die Frage, ob alle Kunden davon profitieren würden, bleiben allerdings offen.",
    "Ich vermute, dass die Preise sinken könnten. Die Frage, ob alle Kunden davon profitieren würden, bleibt allerdings offen.",
  ],
  [
    "de",
    "Ich wäre vorsichtig mit dieser Prognose. Die Annahme, auf der sich der Vorschlag stützt, ist nicht gut belegt.",
    "Ich wäre vorsichtig mit dieser Prognose. Die Annahme, auf die sich der Vorschlag stützt, ist nicht gut belegt.",
  ],
  [
    "de",
    "Ich rechne mit längeren Wartezeiten. Die Einführung der neuen Regeln erfordern viel Zeit. Mit mehr Personal könnte sich das ändern.",
    "Ich rechne mit längeren Wartezeiten. Die Einführung der neuen Regeln erfordert viel Zeit. Mit mehr Personal könnte sich das ändern.",
  ],
  [
    "de",
    "Die Kosten könnten steigen. Die neuen Maßnahmen bedürfen eine genauen Prüfung.",
    "Die Kosten könnten steigen. Die neuen Maßnahmen bedürfen einer genauen Prüfung.",
  ],
  [
    "de",
    "Eine Senkung dürfte helfen. Es bleibt jedoch unklar, ob die Fehler rechtzeitig werden erkannt können.",
    "Eine Senkung dürfte helfen. Es bleibt jedoch unklar, ob die Fehler rechtzeitig erkannt werden können.",
  ],
  [
    "de",
    "Der Zeuge berichtete, er habe nicht nach Leipzig gefahren.",
    "Der Zeuge berichtete, er sei nicht nach Leipzig gefahren.",
  ],
  [
    "de",
    "Sie meinte, sie habe damals in Köln gewohnt. Später erklärte sie, sie habe dort angekommen.",
    "Sie meinte, sie habe damals in Köln gewohnt. Später erklärte sie, sie sei dort angekommen.",
  ],
  [
    "de",
    "Der Fahrer sagte, er habe gestern zu Fuß nach Hause gegangen.",
    "Der Fahrer sagte, er sei gestern zu Fuß nach Hause gegangen.",
  ],
  [
    "de",
    "Er behauptete, er habe noch nicht eingeschlafen.",
    "Er behauptete, er sei noch nicht eingeschlafen.",
  ],
  [
    "de",
    "Sie erzählte, sie habe sofort den Bus genommen. Sie berichtete, sie habe dort geblieben.",
    "Sie erzählte, sie habe sofort den Bus genommen. Sie berichtete, sie sei dort geblieben.",
  ],
  [
    "de",
    "Die Lehrerin sagte, gestern habe er den ganzen Tag zu Hause geblieben.",
    "Die Lehrerin sagte, gestern sei er den ganzen Tag zu Hause geblieben.",
  ],
  [
    "de",
    "Sie sagte, gestern habe sie nach Wien gefahren.",
    "Sie sagte, gestern sei sie nach Wien gefahren.",
  ],
  [
    "de",
    "Die Zeugin sagte, er habe mit dem Zug nach Zürich gefahren.",
    "Die Zeugin sagte, er sei mit dem Zug nach Zürich gefahren.",
  ],
  [
    "de",
    "Der Fahrer sagte, er habe gestern nach München gereist.",
    "Der Fahrer sagte, er sei gestern nach München gereist.",
  ],
  [
    "de",
    "Sie erklärte, er habe spät zurückgekommen.",
    "Sie erklärte, er sei spät zurückgekommen.",
  ],
  [
    "de",
    "Der Arzt meinte, die Patientin habe schon aufgestanden.",
    "Der Arzt meinte, die Patientin sei schon aufgestanden.",
  ],
  [
    "de",
    "Sie erklärte, der Zug habe pünktlich angekommen.",
    "Sie erklärte, der Zug sei pünktlich angekommen.",
  ],
  [
    "de",
    "Der Zeuge sagte, er habe früh ausgestiegen.",
    "Der Zeuge sagte, er sei früh ausgestiegen.",
  ],
  [
    "de",
    "Es ist unklar, ob die Fehler noch rechtzeitig werden behoben können.",
    "Es ist unklar, ob die Fehler noch rechtzeitig behoben werden können.",
  ],
  [
    "de",
    "Sie bezweifelt, dass die Anträge schon heute werden geprüft können.",
    "Sie bezweifelt, dass die Anträge schon heute geprüft werden können.",
  ],
  [
    "de",
    "Es war offen, ob die Unterlagen erneut werden eingereicht müssen.",
    "Es war offen, ob die Unterlagen erneut eingereicht werden müssen.",
  ],
  [
    "de",
    "Noch ist unklar, ob die Fragen rechtzeitig werden beantwortet können.",
    "Noch ist unklar, ob die Fragen rechtzeitig beantwortet werden können.",
  ],
  [
    "de",
    "Es ist denkbar, dass die Daten nicht werden veröffentlicht dürfen.",
    "Es ist denkbar, dass die Daten nicht veröffentlicht werden dürfen.",
  ],
  [
    "de",
    "Sie will wissen, ob die Probleme bald werden gelöst können.",
    "Sie will wissen, ob die Probleme bald gelöst werden können.",
  ],
  [
    "de",
    "Ich frage mich, ob die Fehler rechtzeitig erkannt werden kann.",
    "Ich frage mich, ob die Fehler rechtzeitig erkannt werden können.",
  ],
  [
    "de",
    "Die Fehler ist noch nicht behoben.",
    "Die Fehler sind noch nicht behoben.",
  ],
  [
    "de",
    "Der Fehler sind leicht zu beheben.",
    "Der Fehler ist leicht zu beheben.",
  ],
  [
    "de",
    "Er erklärte nicht, wann werde die Sitzung beginnen.",
    "Er erklärte nicht, wann die Sitzung beginnen werde.",
  ],
  [
    "de",
    "Sie berichtete, dass der Termin offen sei. Sie sagte nicht, wo werde die Konferenz stattfinden.",
    "Sie berichtete, dass der Termin offen sei. Sie sagte nicht, wo die Konferenz stattfinden werde.",
  ],
  [
    "de",
    "Er sagte nicht, wann werde der Unterricht enden.",
    "Er sagte nicht, wann der Unterricht enden werde.",
  ],
  [
    "de",
    "Das Verfahren bedarf eine sorgfältigen Prüfung.",
    "Das Verfahren bedarf einer sorgfältigen Prüfung.",
  ],
  [
    "de",
    "Die Einzelheiten bedürfen eine weiteren Klärung.",
    "Die Einzelheiten bedürfen einer weiteren Klärung.",
  ],
  [
    "de",
    "Auch dieses Ergebnis bedarf eine genauen Analyse.",
    "Auch dieses Ergebnis bedarf einer genauen Analyse.",
  ],
  [
    "de",
    "Die Situation bedurfte eine ausführlichen Erklärung.",
    "Die Situation bedurfte einer ausführlichen Erklärung.",
  ],
  [
    "en",
    "Had she been inform a day earlier, she might have applied.",
    "Had she been informed a day earlier, she might have applied.",
  ],
  [
    "en",
    "Had they not been invite in time, they would have missed the meeting.",
    "Had they not been invited in time, they would have missed the meeting.",
  ],
  [
    "en",
    "If I had been notify earlier, I could have changed the date.",
    "If I had been notified earlier, I could have changed the date.",
  ],
  [
    "en",
    "Had we been warn about the delay, we could have taken a taxi.",
    "Had we been warned about the delay, we could have taken a taxi.",
  ],
  [
    "en",
    "Had I been tell the truth, I might have stayed.",
    "Had I been told the truth, I might have stayed.",
  ],
  [
    "en",
    "If the weather had been milder, the lake wouldn’t have froze.",
    "If the weather had been milder, the lake wouldn’t have frozen.",
  ],
  [
    "en",
    "If we had acted sooner, she couldn't have went abroad.",
    "If we had acted sooner, she couldn't have gone abroad.",
  ],
  [
    "en",
    "If we had acted earlier, I wouldn't have wrote such a long letter.",
    "If we had acted earlier, I wouldn't have written such a long letter.",
  ],
  [
    "en",
    "He shouldn’t have took my notes.",
    "He shouldn’t have taken my notes.",
  ],
  [
    "en",
    "They mightn’t have chose that route if they had seen the map.",
    "They mightn’t have chosen that route if they had seen the map.",
  ],
  [
    "en",
    "The fact that the figures were collected by our team make a direct comparison difficult.",
    "The fact that the figures were collected by our team makes a direct comparison difficult.",
  ],
  [
    "en",
    "The assumption that the studies can be compared directly seem plausible.",
    "The assumption that the studies can be compared directly seems plausible.",
  ],
  [
    "en",
    "The fact that these findings were reported by two researchers remain important.",
    "The fact that these findings were reported by two researchers remains important.",
  ],
  [
    "en",
    "The figures on which the analyst rely come from our survey.",
    "The figures on which the analyst relies come from our survey.",
  ],
  [
    "en",
    "The evidence to which the witnesses refers comes from that investigation.",
    "The evidence to which the witnesses refer comes from that investigation.",
  ],
  [
    "en",
    "It remains unclear why were the control groups excluded from the trial.",
    "It remains unclear why the control groups were excluded from the trial.",
  ],
  [
    "en",
    "I wonder why is the treatment group smaller than the control group.",
    "I wonder why the treatment group is smaller than the control group.",
  ],
  [
    "en",
    "It is unclear when was the pilot study completed.",
    "It is unclear when the pilot study was completed.",
  ],
  [
    "en",
    "The report explains why was the sample size reduced again.",
    "The report explains why the sample size was reduced again.",
  ],
  // The past condition and its result each have an auxiliary. Repair only the faulty half, including irregular and separable participles.
  [
    "de",
    "Ich hätte dir geholfen, wenn ich das gewusst wäre.",
    "Ich hätte dir geholfen, wenn ich das gewusst hätte.",
  ],
  [
    "de",
    "Ich hätte dir zugehört, wenn ich das früher gewusst wäre.",
    "Ich hätte dir zugehört, wenn ich das früher gewusst hätte.",
  ],
  [
    "de",
    "Wenn ich den Preis vorher gekannt wäre, hätte ich ein anderes Modell gewählt.",
    "Wenn ich den Preis vorher gekannt hätte, hätte ich ein anderes Modell gewählt.",
  ],
  [
    "de",
    "Wenn du das gewusst wärst, hättest du ihn gefragt.",
    "Wenn du das gewusst hättest, hättest du ihn gefragt.",
  ],
  [
    "de",
    "Wenn wir es rechtzeitig gewusst wären, wären wir zu Hause geblieben.",
    "Wenn wir es rechtzeitig gewusst hätten, wären wir zu Hause geblieben.",
  ],
  [
    "de",
    "Wenn sie uns damals schon gekannt wäre, hätte sie uns vielleicht vertraut.",
    "Wenn sie uns damals schon gekannt hätte, hätte sie uns vielleicht vertraut.",
  ],
  [
    "de",
    "Wenn ich mehr geübt hätte, hätte ich weniger Fehler gemachen.",
    "Wenn ich mehr geübt hätte, hätte ich weniger Fehler gemacht.",
  ],
  [
    "de",
    "Ich hätte den Ausflug mit meiner Familie gemachen.",
    "Ich hätte den Ausflug mit meiner Familie gemacht.",
  ],
  [
    "de",
    "Dann hätten wir bestimmt einen Fehler gemachen.",
    "Dann hätten wir bestimmt einen Fehler gemacht.",
  ],
  [
    "de",
    "Wenn ich den letzten Bus nicht verpasst hätte, hätte mir das nie passiert.",
    "Wenn ich den letzten Bus nicht verpasst hätte, wäre mir das nie passiert.",
  ],
  [
    "de",
    "Wenn ich die Anleitung gelesen hätte, hätte das nicht passiert.",
    "Wenn ich die Anleitung gelesen hätte, wäre das nicht passiert.",
  ],
  [
    "de",
    "Wenn wir besser aufgepasst hätten, hätte uns so etwas nicht passiert.",
    "Wenn wir besser aufgepasst hätten, wäre uns so etwas nicht passiert.",
  ],
  [
    "de",
    "Hätte ich den Schlüssel mitgenommen, hätte mir das nicht passiert.",
    "Hätte ich den Schlüssel mitgenommen, wäre mir das nicht passiert.",
  ],
  [
    "de",
    "Das hätte mir ohne deine Hilfe auch passiert.",
    "Das wäre mir ohne deine Hilfe auch passiert.",
  ],
  [
    "de",
    "Das hätte uns gestern fast passiert.",
    "Das wäre uns gestern fast passiert.",
  ],
  [
    "de",
    "Ich habe meine Tochter gestern von der Schule abgeholen.",
    "Ich habe meine Tochter gestern von der Schule abgeholt.",
  ],
  [
    "de",
    "Hätte ich die Nachricht gelesen, hätte ich dich am Bahnhof abgeholen.",
    "Hätte ich die Nachricht gelesen, hätte ich dich am Bahnhof abgeholt.",
  ],
  [
    "de",
    "Wenn ich das Ticket vorher gekaufen hätte, hätte ich in der ersten Reihe gesessen.",
    "Wenn ich das Ticket vorher gekauft hätte, hätte ich in der ersten Reihe gesessen.",
  ],
  [
    "de",
    "Ich hätte diese Karte nicht gekaufen.",
    "Ich hätte diese Karte nicht gekauft.",
  ],
  [
    "en",
    "If he had studied, he would of passed the test.",
    "If he had studied, he would have passed the test.",
  ],
  [
    "en",
    "We could of taken the other ferry if we had known.",
    "We could have taken the other ferry if we had known.",
  ],
  [
    "en",
    "I should of paid more attention.",
    "I should have paid more attention.",
  ],
  [
    "en",
    "She might of forgotten her keys.",
    "She might have forgotten her keys.",
  ],
  [
    "en",
    "You must of heard what happened.",
    "You must have heard what happened.",
  ],
  [
    "en",
    "Had we known, we would not of agreed to the extension.",
    "Had we known, we would not have agreed to the extension.",
  ],
  [
    "en",
    "They wouldn't of lost their luggage if the lockers had worked.",
    "They wouldn't have lost their luggage if the lockers had worked.",
  ],
  [
    "en",
    "She could’ve arrived on time. She should of left earlier.",
    "She could’ve arrived on time. She should have left earlier.",
  ],
  [
    "en",
    "Had we arrived on Friday, we could have rent a car.",
    "Had we arrived on Friday, we could have rented a car.",
  ],
  [
    "en",
    "If the weather had been fine, we would have rent two boats.",
    "If the weather had been fine, we would have rented two boats.",
  ],
  [
    "en",
    "Had she replied earlier, she might have reserve a seat.",
    "Had she replied earlier, she might have reserved a seat.",
  ],
  [
    "en",
    "Had I remembered my password, I could have submit the form.",
    "Had I remembered my password, I could have submitted the form.",
  ],
  [
    "en",
    "If we had agreed, we would have book the hotel.",
    "If we had agreed, we would have booked the hotel.",
  ],
  [
    "en",
    "If the director had read the report, she could have revise her proposal.",
    "If the director had read the report, she could have revised her proposal.",
  ],
  [
    "en",
    "Had I taken the job, I would have earn more money.",
    "Had I taken the job, I would have earned more money.",
  ],
  [
    "en",
    "If I had understood, I would have accept that offer.",
    "If I had understood, I would have accepted that offer.",
  ],
  [
    "en",
    "Had I known about the deadline, I would have prepare my application earlier.",
    "Had I known about the deadline, I would have prepared my application earlier.",
  ],
  // A grammar fix must leave a nearby funder, payer, expansion or appraisal intact, even across a sentence boundary.
  [
    "en",
    "The grant is still open. The funder should of asked for a review.",
    "The grant is still open. The funder should have asked for a review.",
  ],
  [
    "en",
    "The payer might of received the wrong bill.",
    "The payer might have received the wrong bill.",
  ],
  [
    "en",
    "The payer has wrote to the funder twice.",
    "The payer has written to the funder twice.",
  ],
  [
    "en",
    "The funder would have chose a different option.",
    "The funder would have chosen a different option.",
  ],
  [
    "de",
    "Eine Ausweitung wäre riskant. Das neue Konzept bedarf eine umfassenden Bewertung, bevor die Stadt weitere Mittel bereitstellt.",
    "Eine Ausweitung wäre riskant. Das neue Konzept bedarf einer umfassenden Bewertung, bevor die Stadt weitere Mittel bereitstellt.",
  ],
  [
    "de",
    "Die Aufwertung ist umstritten. Die Frage, ob alle Kunden davon profitieren würden, bleiben allerdings offen.",
    "Die Aufwertung ist umstritten. Die Frage, ob alle Kunden davon profitieren würden, bleibt allerdings offen.",
  ],
  [
    "de",
    "Ich halte die Begrünung für sinnvoll. Das Konzept bedarf eine genauen Prüfung.",
    "Ich halte die Begrünung für sinnvoll. Das Konzept bedarf einer genauen Prüfung.",
  ],
  [
    "de",
    "Die Abstellung der Mängel bedarf eine sorgfältigen Prüfung.",
    "Die Abstellung der Mängel bedarf einer sorgfältigen Prüfung.",
  ],
];
for (const [language, response, target] of revisions) {
  test("lesson draft / " + response, () => {
    const explanations = new Set<string>(),
      practice = new Set<string>();
    for (const support of ["fa", "en", "de"] as const) {
      const f = review(language, response, support);
      expect(f.correction).toBe(target);
      expect(f.draftHint).toBeUndefined();
      expect(f.points.length).toBeGreaterThan(0);
      expect(f.example).toBeTruthy();
      expect(f.example).not.toBe(f.correction);
      expect(f.nextExercise).toBeTruthy();
      expect(renderCorrectionFeedback(f)).toContain(
        'data-correction-section="next"',
      );
      for (const p of f.points) {
        expect(p.explanation.length).toBeGreaterThan(20);
        expect(p.explanation).not.toContain("{cue}");
        expect(/\p{Script=Arabic}/u.test(p.explanation)).toBe(support === "fa");
      }
      explanations.add(f.points[0]!.explanation);
      practice.add(f.nextExercise);
      // Do not teach an example that this same engine would change on retry.
      for (const valid of [target, f.example!]) {
        const back = review(language, valid, support);
        expect(back.correction).toBeNull();
        expect(back.points).toHaveLength(0);
        expect(back.draftHint).toBeUndefined();
      }
    }
    expect(explanations.size).toBe(3);
    expect(practice.size).toBe(3);
  });
}

// A single invented tense or modal would teach a different intended meaning.
// Ask the writer to choose, and offer both forms in every support language.
const decisions: readonly [Course, string, string, string][] = [
  [
    "en",
    "I missed the bus. If I had left earlier, I would caught it.",
    "would have caught",
    "would catch",
  ],
  [
    "en",
    "I decided not to apply for the fellowship. Had I known about the extension, I would submitted an application.",
    "would have submitted",
    "would submit",
  ],
  [
    "de",
    "Ich habe den Zug verpasst. Wenn ich früher losgefahren wäre, hätte ich ihn erreichen.",
    "erreicht",
    "erreichen können",
  ],
  [
    "en",
    "I was late for a meeting yesterday. If I had checked the timetable, I would noticed the change.",
    "would have noticed",
    "would notice",
  ],
  [
    "en",
    "I couldn't get in. I would remembered the code if I had saved it.",
    "would have remembered",
    "would remember",
  ],
  [
    "en",
    "I chose the wrong bus. If I had checked the number, I wouldn't missed the concert.",
    "wouldn't have missed",
    "wouldn't miss",
  ],
  [
    "en",
    "I did not request an extension. Had I understood the rules, I could appealed against the decision.",
    "could have appealed",
    "could appeal",
  ],
  [
    "en",
    "I declined the invitation. Had I been aware of the implications, I would reconsidered my decision.",
    "would have reconsidered",
    "would reconsider",
  ],
  [
    "de",
    "Ich bin zu spät aufgewacht. Wenn ich den Wecker gehört hätte, hätte ich den Bus nehmen.",
    "genommen",
    "nehmen können",
  ],
  [
    "de",
    "Ich war gestern krank. Wenn ich gesund gewesen wäre, hätte ich meine Freundin besuchen.",
    "besucht",
    "besuchen können",
  ],
  [
    "de",
    "Ich habe die Frist verpasst. Ich hätte die Bewerbung abschicken, wenn ich die Anzeige früher gesehen hätte.",
    "abgeschickt",
    "abschicken können",
  ],
  [
    "de",
    "Ich konnte nicht mit. Hätte ich früher angerufen, hätte ich noch einen Tisch reservieren.",
    "reserviert",
    "reservieren können",
  ],
  [
    "de",
    "Ich habe meine Karte vergessen. Wenn ich daran gedacht hätte, hätte ich das Buch ausleihen.",
    "ausgeliehen",
    "ausleihen können",
  ],
  [
    "en",
    "If you had known, you would never agreed to this.",
    "would never have agreed",
    "would never agree",
  ],
  [
    "en",
    "If she had saved the invitation, she might not forgotten the address.",
    "might not have forgotten",
    "might not forget",
  ],
  [
    "en",
    "If he had studied the report, he could still challenged the figures.",
    "could still have challenged",
    "could still challenge",
  ],
  [
    "en",
    "Had we learned about it sooner, we might arranged a visit.",
    "might have arranged",
    "might arrange",
  ],
  [
    "en",
    "I would probably changed my plans if the committee had asked.",
    "would probably have changed",
    "would probably change",
  ],
  [
    "en",
    "If we had read the contract, we would objected to that clause.",
    "would have objected",
    "would object",
  ],
  [
    "en",
    "Had we checked the timetable, we could booked seats online.",
    "could have booked",
    "could book",
  ],
  [
    "de",
    "Wenn ich früher losgefahren wäre, hätte ich den Zug noch erreichen.",
    "erreicht",
    "erreichen können",
  ],
  [
    "de",
    "Wären wir nur pünktlich gewesen, hätten wir den Zug nehmen.",
    "genommen",
    "nehmen können",
  ],
  [
    "de",
    "Wenn du das gewusst hättest, hättest du sie anrufen.",
    "angerufen",
    "anrufen können",
  ],
  [
    "de",
    "Er hätte den Antrag rechtzeitig einreichen, wenn er davon gewusst hätte.",
    "eingereicht",
    "einreichen können",
  ],
  [
    "de",
    "Ich hätte die Karte nicht kaufen, wenn ich den Preis gekannt hätte.",
    "gekauft",
    "kaufen können",
  ],
  [
    "de",
    "Wenn wir das gewusst hätten, hätten wir die Gäste abholen.",
    "abgeholt",
    "abholen können",
  ],
  [
    "de",
    "Sie hätte das Visum beantragen, wenn sie den Brief gelesen hätte.",
    "beantragt",
    "beantragen können",
  ],
  [
    "de",
    "Wenn ihr das gewusst hättet, hättet ihr die Fahrt buchen.",
    "gebucht",
    "buchen können",
  ],
  [
    "de",
    "Wenn er mehr Zeit gehabt hätte, hätte er den Bericht lesen.",
    "gelesen",
    "lesen können",
  ],
  // A longer condition still leaves the result time or the writer’s choice of modal open.
  [
    "de",
    "Wenn ich die Bahn genommen hätte, hätte ich ihn sehen.",
    "gesehen",
    "sehen können",
  ],
  [
    "de",
    "Wenn er den falschen Zug genommen hätte, hätte er mich nicht erreichen.",
    "erreicht",
    "erreichen können",
  ],
  [
    "de",
    "Wenn ihr eine Abkürzung genommen hättet, hättet ihr den Stau vermeiden.",
    "vermieden",
    "vermeiden können",
  ],
  [
    "de",
    "Wenn er den Hinweis gelesen hätte, hätte er den Fehler verhindern.",
    "verhindert",
    "verhindern können",
  ],
  [
    "de",
    "Wenn ich die Wohnung gefunden hätte, hätte ich sie mieten.",
    "gemietet",
    "mieten können",
  ],
  [
    "de",
    "Wenn sie mehr Geld verdient hätte, hätte sie die Reparatur bezahlen.",
    "bezahlt",
    "bezahlen können",
  ],
  [
    "de",
    "Wenn du mich gefragt hättest, hättest du das Problem lösen.",
    "gelöst",
    "lösen können",
  ],
  [
    "de",
    "Wenn ich die Erklärung verstanden hätte, hätte ich die Frist einhalten.",
    "eingehalten",
    "einhalten können",
  ],
  [
    "de",
    "Ich hätte das Hotel finden, wenn ich eine Karte mitgenommen hätte.",
    "gefunden",
    "finden können",
  ],
  [
    "en",
    "If the committee had agreed, I would revised the report.",
    "would have revised",
    "would revise",
  ],
  [
    "en",
    "If we had walked, we might avoided the traffic jam.",
    "might have avoided",
    "might avoid",
  ],
  [
    "en",
    "If I had saved enough, I would rented a bigger room.",
    "would have rented",
    "would rent",
  ],
  [
    "en",
    "Had she forgotten, I could reminded her.",
    "could have reminded",
    "could remind",
  ],
  [
    "en",
    "If we had agreed sooner, we would reserved a table.",
    "would have reserved",
    "would reserve",
  ],
  [
    "en",
    "If we had been ready on time, we would saved some money.",
    "would have saved",
    "would save",
  ],
  [
    "en",
    "Had I known him better, I would warned him.",
    "would have warned",
    "would warn",
  ],
];
for (const [language, response, a, b] of decisions) {
  test("lesson reading / " + response, () => {
    const texts = new Set<string>();
    for (const support of ["fa", "en", "de"] as const) {
      const f = review(language, response, support);
      expect(f.correction).toBeNull();
      expect(f.points).toHaveLength(0);
      expect(f.draftHint).toContain(a);
      expect(f.draftHint).toContain(b);
      texts.add(f.draftHint!);
    }
    expect(texts.size).toBe(3);
  });
}

// Include both completed readings, legitimate direct questions and quotes,
// objects before the auxiliary, mixed times and ambiguous subject positions.
const unchanged: readonly [Course, string][] = [
  ["de", "Dr. Keller sagte, er habe das Auto nach Berlin gefahren."],
  ["de", "Die Ärztin sagte, sie habe eine Patientin nach Köln gefahren."],
  ["de", "Der Fahrer berichtete, er habe ihn gestern nach Hamburg gefahren."],
  ["de", "Die Ärztin sagte, sie habe ihn nicht zum Bahnhof gefahren."],
  ["de", "Er behauptete, er habe das Flugzeug nach Madrid geflogen."],
  ["de", "Er meinte, sie habe einen Marathon gelaufen."],
  [
    "de",
    "Sie erklärte, man habe erst gestern eingesehen, dass die Zahlen nicht stimmen.",
  ],
  ["de", "Der Mitarbeiter sagte, er habe die Nachricht gestern erhalten."],
  ["de", "Sie erklärte, er habe den Brief bereits abgeschickt."],
  ["de", "Die Lehrerin sagte, er habe den Bus noch erreicht."],
  ["de", "Sie meinte, sie habe in Wien gearbeitet."],
  ["de", "Die Zeugin sagte, er habe die Straße nicht gesehen."],
  ["de", "Er erklärte, sie habe den Zug nehmen können."],
  ["de", "Sie sagte, ich habe den Bus verpasst."],
  ["de", "Ich habe meine Tochter zur Schule gefahren."],
  ["de", "Ich habe ihn nach Hamburg gefahren."],
  ["de", "Den Wagen habe ich gestern nach Hamburg gefahren."],
  ["de", "Den Wagen habe er gestern nach Hamburg gefahren."],
  ["de", "Er habe den Bus nach Hamburg gefahren."],
  ["de", "Ich hoffe, er sei heil angekommen."],
  ["de", "Sie erklärte, er sei noch nicht aufgestanden."],
  ["de", "Der Arzt sagte, der Patient sei erst gestern angekommen."],
  ["de", "Sie berichteten, sie seien gestern nach Hamburg gefahren."],
  ["de", "Ich bin gestern nach Hause gefahren."],
  ["de", "Gestern bin ich nach Hamburg gefahren."],
  ["de", "Wir sind gestern nach Hamburg gefahren."],
  ["de", "Es bleibt unklar, ob der Fehler heute behoben werden kann."],
  ["de", "Es bleibt unklar, ob die Fehler heute behoben werden können."],
  ["de", "Es ist unklar, ob diese Fehler rechtzeitig erkannt werden können."],
  ["de", "Die Fehler sind nicht schwer zu beheben."],
  ["de", "Der Fehler ist mir passiert."],
  ["de", "Die Fehler werden morgen behoben werden."],
  ["de", "Die Fehler hätten vermieden werden können."],
  ["de", "Es ist ungewiss, ob die Fehler morgen behoben werden."],
  [
    "de",
    "Ich weiß nicht, ob die Fehler und die Ursachen erkannt werden können.",
  ],
  [
    "de",
    "Es bleibt offen, ob die Fehler der Ministerin erkannt werden können.",
  ],
  ["de", "Es ist unklar, ob die Fehler die Ursache des Problems sind."],
  ["de", "Ich frage mich, ob die Fehler nur die Lehrerin erkennen kann."],
  ["de", "Ich weiß nicht, ob die Fehler der Lehrer erkennt."],
  ["de", "Die Zahl der Fehler ist gesunken."],
  ["de", "Die Ursache der Fehler kann bis heute nicht ermittelt werden."],
  ["de", "Ich weiß nicht, wann die Abstimmung stattfinden wird."],
  ["de", "Er fragte sich, wann er wieder eine solche Gelegenheit haben werde."],
  ["de", "Sie fragte: „Wann wird die Sitzung beginnen?“"],
  ["de", "Sie fragte, wann die Besprechung stattfinde."],
  ["de", "Wann werde ich von dir hören?"],
  ["de", "Seiner Meinung nach bedürfe es keiner weiteren Prüfung."],
  ["de", "Eine genaue Prüfung ist notwendig."],
  ["de", "Die Maßnahmen erfordern eine genaue Prüfung."],
  ["de", "Die Vorschläge bedürfen genauer Prüfung."],
  ["de", "Sie bedürfen einer Prüfung und einer Bestätigung."],
  ["de", "Wenn ich ihn gesehen hätte, hätte ich ihn kommen sehen."],
  ["de", "Wenn ich ihn gesehen hätte, hätte ich ihn gehen lassen."],
  ["de", "Hätte ich das gewusst, hätte ich mich anmelden müssen."],
  ["de", "Wenn ich früher gekommen wäre, hätte ich alles verstanden."],
  ["de", "Wenn ich es gewusst hätte, hätte ich das Buch bekommen."],
  ["de", "Wenn ich ihn erreicht hätte, hätte ich das Treffen vergessen."],
  ["de", "Wenn ich mehr Zeit gehabt hätte, hätte ich das Buch lesen wollen."],
  ["de", "Wenn ich es gewusst hätte, hätte ich ihn anrufen und fragen können."],
  [
    "de",
    "Ich hätte den Antrag abschicken sollen, wenn er vollständig gewesen wäre.",
  ],
  ["de", "Wenn ich gestern angekommen wäre, könnte ich heute mitkommen."],
  ["de", "Wenn ich Zeit hätte, würde ich euch besuchen."],
  ["de", "Ich hätte gerne ein Buch zum Lesen."],
  ["de", "Er sagte: „Wenn ich ihn gesehen hätte, hätte ich ihn besuchen.“"],
  [
    "de",
    "Die Formulierung „er habe gestern nach Hamburg gefahren“ steht im Text.",
  ],
  ["en", "If I had known, I would still remember the code."],
  ["en", "Had we been told in time, we would be ready now."],
  ["en", "Had he been more careful, he might have been invited."],
  ["en", "Had she been an informant, she would have known the rules."],
  ["en", "Had we been informed or merely warned?"],
  ["en", "If he had called earlier, he wouldn't have been so cold."],
  ["en", "If I had seen the report, I wouldn't be broke now."],
  ["en", "You shouldn't have spoke tension this high."],
  ["en", "He shouldn’t have saw blades in his luggage."],
  ["en", "She wouldn’t have rose petals in her bag."],
  ["en", "I couldn't have been more surprised."],
  ["en", "Had he been a member, he might have objected."],
  ["en", "If I had read the contract, I would object to that clause now."],
  ["en", "Had they read more, they would read faster now."],
  ["en", "If he had been here, he could put that away."],
  ["en", "I still wonder whether he would do that."],
  ["en", "Had I been informed in time, I would have reconsidered."],
  ["en", "We should ask why the control group was excluded."],
  ["en", "Why was the control group excluded?"],
  ["en", "The report asks, “Why was the control group excluded?”"],
  ["en", "We don't know which samples were excluded."],
  ["en", "It is unclear why the control group was smaller than expected."],
  ["en", "It is unclear who was excluded from the control group."],
  ["en", "It remains unclear when the pilot study was completed."],
  ["en", "Can you tell us when the sample size was reduced?"],
  [
    "en",
    "The evidence on which the authors rely comes from two independent sources.",
  ],
  [
    "en",
    "The studies on which the report relies come from three different regions.",
  ],
  [
    "en",
    "The assumption that both studies can be compared directly remains controversial.",
  ],
  [
    "en",
    "The assumption that both studies can be compared and the claim that they use the same methods remain controversial.",
  ],
  [
    "en",
    "The facts that were reported by both teams make the comparison less useful.",
  ],
  [
    "en",
    "The fact that both estimates were produced by the same team and the uncertainty about costs make a comparison difficult.",
  ],
  [
    "en",
    "The fact that both estimates were produced by the same team makes no difference.",
  ],
  ["en", "The author claims that both reports were prepared by the same team."],
  ["en", "The assumption that results remain stable is questionable."],
  [
    "en",
    "These studies directly contradict the assumption that both methods are equivalent.",
  ],
  [
    "en",
    "The report uses the phrase “I would noticed the delay” as an example.",
  ],
  ["en", "I missed the bus. If I had left earlier, I would have caught it."],
  ["en", "I missed the bus. If I had left earlier, I would catch it."],
  [
    "en",
    "I decided not to apply for the fellowship. Had I known about the extension, I would have submitted an application.",
  ],
  [
    "en",
    "I decided not to apply for the fellowship. Had I known about the extension, I would submit an application.",
  ],
  [
    "de",
    "Ich habe den Zug verpasst. Wenn ich früher losgefahren wäre, hätte ich ihn erreicht.",
  ],
  [
    "de",
    "Ich habe den Zug verpasst. Wenn ich früher losgefahren wäre, hätte ich ihn erreichen können.",
  ],
  [
    "en",
    "I was late for a meeting yesterday. If I had checked the timetable, I would have noticed the change.",
  ],
  [
    "en",
    "I was late for a meeting yesterday. If I had checked the timetable, I would notice the change.",
  ],
  [
    "en",
    "I couldn't get in. I would have remembered the code if I had saved it.",
  ],
  ["en", "I couldn't get in. I would remember the code if I had saved it."],
  [
    "en",
    "I chose the wrong bus. If I had checked the number, I wouldn't have missed the concert.",
  ],
  [
    "en",
    "I chose the wrong bus. If I had checked the number, I wouldn't miss the concert.",
  ],
  [
    "en",
    "I did not request an extension. Had I understood the rules, I could have appealed against the decision.",
  ],
  [
    "en",
    "I did not request an extension. Had I understood the rules, I could appeal against the decision.",
  ],
  [
    "en",
    "I declined the invitation. Had I been aware of the implications, I would have reconsidered my decision.",
  ],
  [
    "en",
    "I declined the invitation. Had I been aware of the implications, I would reconsider my decision.",
  ],
  [
    "de",
    "Ich bin zu spät aufgewacht. Wenn ich den Wecker gehört hätte, hätte ich den Bus genommen.",
  ],
  [
    "de",
    "Ich bin zu spät aufgewacht. Wenn ich den Wecker gehört hätte, hätte ich den Bus nehmen können.",
  ],
  [
    "de",
    "Ich war gestern krank. Wenn ich gesund gewesen wäre, hätte ich meine Freundin besucht.",
  ],
  [
    "de",
    "Ich war gestern krank. Wenn ich gesund gewesen wäre, hätte ich meine Freundin besuchen können.",
  ],
  [
    "de",
    "Ich habe die Frist verpasst. Ich hätte die Bewerbung abgeschickt, wenn ich die Anzeige früher gesehen hätte.",
  ],
  [
    "de",
    "Ich habe die Frist verpasst. Ich hätte die Bewerbung abschicken können, wenn ich die Anzeige früher gesehen hätte.",
  ],
  [
    "de",
    "Ich konnte nicht mit. Hätte ich früher angerufen, hätte ich noch einen Tisch reserviert.",
  ],
  [
    "de",
    "Ich konnte nicht mit. Hätte ich früher angerufen, hätte ich noch einen Tisch reservieren können.",
  ],
  [
    "de",
    "Ich habe meine Karte vergessen. Wenn ich daran gedacht hätte, hätte ich das Buch ausgeliehen.",
  ],
  [
    "de",
    "Ich habe meine Karte vergessen. Wenn ich daran gedacht hätte, hätte ich das Buch ausleihen können.",
  ],
  ["en", "If you had known, you would never have agreed to this."],
  ["en", "If you had known, you would never agree to this."],
  [
    "en",
    "If she had saved the invitation, she might not have forgotten the address.",
  ],
  ["en", "If she had saved the invitation, she might not forget the address."],
  [
    "en",
    "If he had studied the report, he could still have challenged the figures.",
  ],
  ["en", "If he had studied the report, he could still challenge the figures."],
  ["en", "Had we learned about it sooner, we might have arranged a visit."],
  ["en", "Had we learned about it sooner, we might arrange a visit."],
  ["en", "I would probably have changed my plans if the committee had asked."],
  ["en", "I would probably change my plans if the committee had asked."],
  ["en", "If we had read the contract, we would have objected to that clause."],
  ["en", "If we had read the contract, we would object to that clause."],
  ["en", "Had we checked the timetable, we could have booked seats online."],
  ["en", "Had we checked the timetable, we could book seats online."],
  ["de", "Wenn ich früher losgefahren wäre, hätte ich den Zug noch erreicht."],
  [
    "de",
    "Wenn ich früher losgefahren wäre, hätte ich den Zug noch erreichen können.",
  ],
  ["de", "Wären wir nur pünktlich gewesen, hätten wir den Zug genommen."],
  ["de", "Wären wir nur pünktlich gewesen, hätten wir den Zug nehmen können."],
  ["de", "Wenn du das gewusst hättest, hättest du sie angerufen."],
  ["de", "Wenn du das gewusst hättest, hättest du sie anrufen können."],
  [
    "de",
    "Er hätte den Antrag rechtzeitig eingereicht, wenn er davon gewusst hätte.",
  ],
  [
    "de",
    "Er hätte den Antrag rechtzeitig einreichen können, wenn er davon gewusst hätte.",
  ],
  [
    "de",
    "Ich hätte die Karte nicht gekauft, wenn ich den Preis gekannt hätte.",
  ],
  [
    "de",
    "Ich hätte die Karte nicht kaufen können, wenn ich den Preis gekannt hätte.",
  ],
  ["de", "Wenn wir das gewusst hätten, hätten wir die Gäste abgeholt."],
  ["de", "Wenn wir das gewusst hätten, hätten wir die Gäste abholen können."],
  ["de", "Sie hätte das Visum beantragt, wenn sie den Brief gelesen hätte."],
  [
    "de",
    "Sie hätte das Visum beantragen können, wenn sie den Brief gelesen hätte.",
  ],
  ["de", "Wenn ihr das gewusst hättet, hättet ihr die Fahrt gebucht."],
  ["de", "Wenn ihr das gewusst hättet, hättet ihr die Fahrt buchen können."],
  ["de", "Wenn er mehr Zeit gehabt hätte, hätte er den Bericht gelesen."],
  ["de", "Wenn er mehr Zeit gehabt hätte, hätte er den Bericht lesen können."],
  // Preserve objects of have, fronted noun phrases and the transitive meanings of passieren, even in a counterfactual.
  ["de", "Wenn ich dort bekannt wäre, würde ich viele Leute treffen."],
  ["de", "Wenn du es gewesen wärst, hätte ich dich gesehen."],
  ["de", "Wenn ich das gewusst hätte, wäre ich früher gekommen."],
  ["de", "Wenn die Zahl bekannt gewesen wäre, hätte ich anders entschieden."],
  ["de", "Hätte ich das gewusst, wäre mir dieser Fehler nicht passiert."],
  ["de", "Das hätte mir auch passieren können."],
  ["de", "So etwas hätte mir nie passieren dürfen."],
  ["de", "Das hätte auch anders passieren können."],
  ["de", "Was wäre passiert, wenn ich sie nicht abgeholt hätte?"],
  ["de", "Wenn ich die Suppe passiert hätte, wäre sie feiner geworden."],
  [
    "de",
    "Die Köchin hätte die Tomaten passiert, wenn sie ein Sieb gehabt hätte.",
  ],
  ["de", "Der Bus hätte die Grenze um acht Uhr passiert."],
  ["de", "Das hätte ich mir auch vorstellen können."],
  [
    "de",
    "Wenn ich eine frühere Bahn genommen hätte, wäre ich rechtzeitig angekommen.",
  ],
  ["de", "Wenn ich den Zug genommen hätte, hätte ich die Stadt sehen können."],
  ["de", "Er behauptet, die Reisenden seien bereits abgeholt worden."],
  ["de", "Wenn ich es mir leisten könnte, würde ich ein Auto mieten."],
  ["de", "Die Aufgabe war, kleinere Fehler zu vermeiden."],
  ["de", "Sie hat die Einkäufe abholen lassen."],
  ["de", "Er sagte: „Ich hätte den Fehler gemachen.“"],
  ["en", "He would of course have rented the car."],
  ["en", "I would of course have accepted the offer."],
  ["en", "You could of course do that tomorrow."],
  ["en", "I could have rent paid for a month in advance."],
  ["en", "Without my parents, I would have rent to pay every month."],
  ["en", "If we moved, I would still have rent and bills to pay."],
  ["en", "She would have book reviews to write every day."],
  ["en", "They would have reserve funds for emergencies."],
  ["en", "If they had asked, I could have had my brother rent a car."],
  ["en", "I would have had an assistant prepare the documents."],
  ["en", "Had they declined, I might have needed another plan."],
  ["en", "It would have been better to attend the conference."],
  ["en", "I could have revised the proposal if I had known."],
  ["en", "She could have been asked to leave."],
  ["en", "The contract was signed of necessity."],
  ["en", "The words “would of taken” are a quotation."],
  ["en", "Had her report arrived earlier, he would revise his position now."],
  ["en", "Had I saved enough, I could rent a larger flat now."],
  ["en", "He should've arrived by noon."],
  ["en", "She wouldn’t have said that if she had known."],
  ["en", "We could have pressure on the regulator by tomorrow."],
  ["en", "If we had more time, we would have much more work to do."],
  ["de", "Wenn ich die Bahn genommen hätte, hätte ich ihn gesehen."],
  ["de", "Wenn ich die Bahn genommen hätte, hätte ich ihn sehen können."],
  [
    "de",
    "Wenn er den falschen Zug genommen hätte, hätte er mich nicht erreicht.",
  ],
  [
    "de",
    "Wenn er den falschen Zug genommen hätte, hätte er mich nicht erreichen können.",
  ],
  [
    "de",
    "Wenn ihr eine Abkürzung genommen hättet, hättet ihr den Stau vermieden.",
  ],
  [
    "de",
    "Wenn ihr eine Abkürzung genommen hättet, hättet ihr den Stau vermeiden können.",
  ],
  ["de", "Wenn er den Hinweis gelesen hätte, hätte er den Fehler verhindert."],
  [
    "de",
    "Wenn er den Hinweis gelesen hätte, hätte er den Fehler verhindern können.",
  ],
  ["de", "Wenn ich die Wohnung gefunden hätte, hätte ich sie gemietet."],
  ["de", "Wenn ich die Wohnung gefunden hätte, hätte ich sie mieten können."],
  ["de", "Wenn sie mehr Geld verdient hätte, hätte sie die Reparatur bezahlt."],
  [
    "de",
    "Wenn sie mehr Geld verdient hätte, hätte sie die Reparatur bezahlen können.",
  ],
  ["de", "Wenn du mich gefragt hättest, hättest du das Problem gelöst."],
  ["de", "Wenn du mich gefragt hättest, hättest du das Problem lösen können."],
  [
    "de",
    "Wenn ich die Erklärung verstanden hätte, hätte ich die Frist eingehalten.",
  ],
  [
    "de",
    "Wenn ich die Erklärung verstanden hätte, hätte ich die Frist einhalten können.",
  ],
  [
    "de",
    "Ich hätte das Hotel gefunden, wenn ich eine Karte mitgenommen hätte.",
  ],
  [
    "de",
    "Ich hätte das Hotel finden können, wenn ich eine Karte mitgenommen hätte.",
  ],
  ["en", "If the committee had agreed, I would have revised the report."],
  ["en", "If the committee had agreed, I would revise the report."],
  ["en", "If we had walked, we might have avoided the traffic jam."],
  ["en", "If we had walked, we might avoid the traffic jam."],
  ["en", "If I had saved enough, I would have rented a bigger room."],
  ["en", "If I had saved enough, I would rent a bigger room."],
  ["en", "Had she forgotten, I could have reminded her."],
  ["en", "Had she forgotten, I could remind her."],
  ["en", "If we had agreed sooner, we would have reserved a table."],
  ["en", "If we had agreed sooner, we would reserve a table."],
  ["en", "If we had been ready on time, we would have saved some money."],
  ["en", "If we had been ready on time, we would save some money."],
  ["en", "Had I known him better, I would have warned him."],
  ["en", "Had I known him better, I would warn him."],
  // Might can be a noun, and German plural objects can precede their
  // acting subject. Guard both contexts, including intervening modifiers.
  ["en", "The might of lost empires is often exaggerated."],
  ["en", "The might of armed forces has long been disputed."],
  ["en", "The might of forgotten civilisations still fascinates us."],
  ["en", "The might of paid lobbyists surprised the committee."],
  ["en", "Historians often overstate the might of fallen empires."],
  ["en", "I would of course have spoken more slowly."],
  ["en", "She would of necessity have had to leave."],
  ["en", "One couldn't have saw blades in one's carry-on luggage."],
  ["en", "I would have book titles ready for the class."],
  ["en", "They would have reserve powers if the policy were adopted."],
  ["en", "They would have change that the cashier could use."],
  ["en", "Events could have been better organised."],
  ["en", "If I had known, I would have revised the report."],
  ["en", "Can you explain why the control group was excluded?"],
  ["en", "Who could have informed him?"],
  ["en", "Should the treatment group be smaller than the control group?"],
  ["en", "I wonder what might have happened if they had left earlier."],
  ["en", "Had I been warned, I would have taken the necessary precautions."],
  [
    "en",
    "The idea that both options can be considered independently and the argument for urgency remain unconvincing.",
  ],
  ["en", "Would a student have written this independently?"],
  ["en", "The terms on which they insisted seem reasonable."],
  ["en", "If he had objected, the committee might still have reconsidered."],
  ["en", "It is unclear why the comparison group was not included."],
  ["en", "Neither the methods nor the figures were reported separately."],
  ["en", "I don't know how large the sample size was."],
  ["en", "Had we been invited in time, we would have been able to join."],
  ["en", "Why were the intervention groups excluded?"],
  ["en", "It was the political might of paid lobbyists that worried her."],
  ["en", "They underestimated the combined might of lost empires."],
  ["en", "We discussed the might of forgotten civilisations."],
  ["en", "The military might of united kingdoms was well known."],
  ["en", "The strength and might of lost cities still inspire him."],
  ["de", "Ich aber habe den Fahrer nach Köln gefahren."],
  ["de", "Wäre das mir passiert, hätte ich protestiert."],
  ["de", "Diese Fehler hat die Lehrerin selbst gemacht."],
  ["de", "Die Fehler sind mir erst gestern aufgefallen."],
  ["de", "Die Fehler hätte ich selbst beheben können."],
  ["de", "Ich weiß nicht, ob die Fehler jemand erkannt hat."],
  ["de", "Sie erklärte, der Zug habe genügend Wagen."],
  ["de", "Der Arzt meinte, die Patientin habe die Nachricht nicht bekommen."],
  ["de", "Der Mann sagte, er habe sie nach Wien gefahren."],
  ["de", "Anna sagte, sie habe der Ärztin sofort geschrieben."],
  [
    "de",
    "Die Mutter sagte, ich habe meine Tochter gestern nach Hause gefahren.",
  ],
  ["de", "Der Schüler sagte, er sei gestern pünktlich aufgestanden."],
  ["de", "Wenn ich ihn gestern gesehen hätte, hätte ich ihn sprechen hören."],
  ["de", "Wenn er geblieben wäre, hätte ich ihn gehen lassen."],
  ["de", "Wenn ich mehr geübt hätte, hätte ich weniger Fehler gemacht."],
  ["de", "Wenn er den Ball gefangen hätte, wäre uns das nicht passiert."],
  ["de", "Das hätte mir auch passieren sollen."],
  ["de", "Das hätte mir überhaupt nicht gefallen."],
  ["de", "Ich hoffe, der Zug fährt jetzt ab."],
  ["de", "Er behauptete, er habe den Zug früher nehmen wollen."],
  ["de", "Sie fragte, wann die Sitzung endlich beginnen werde."],
  ["de", "Er sagt, er habe das Gebäude durch den Hintereingang verlassen."],
  ["de", "Hätte sie eine Karte gehabt, hätte sie das Museum finden können."],
  ["de", "Die Polizei teilte mit, das Fahrzeug habe die Grenze passiert."],
  ["de", "Die Erklärung bedarf einer Ergänzung."],
  [
    "de",
    "Ich hätte viele Fehler vermeiden können, wenn ich länger geübt hätte.",
  ],
  ["de", "Der Zug der Reisenden ist rechtzeitig eingetroffen."],
  ["de", "Die Fehler werden rechtzeitig behoben werden können."],
  ["de", "Ich möchte wissen, ob die Fehler noch jemand erkannt hat."],
  ["de", "Es bleibt offen, ob die Fehler niemand bemerkt hat."],
  ["de", "Die Fehler hat jemand übersehen."],
  ["de", "Diese Fehler kann nicht jeder erkennen."],
  ["de", "Ich weiß nicht, ob die Fehler wirklich jeder erkennt."],
  ["de", "Es ist unklar, ob die Fehler hier überhaupt jemand beheben kann."],
  ["de", "Die Fehler hat keiner von uns bemerkt."],
  // A rare but valid noun is not an invitation to select its higher-frequency neighbour. Cover singular, plural and nearby grammar.
  ["de", "Eine Ausweitung wäre riskant."],
  ["de", "Er schlug eine Ausweitung des Angebots vor."],
  ["de", "Die Ausweitung der Studie ist für das kommende Jahr geplant."],
  ["de", "Wir haben die Ausweitung des Projekts geprüft."],
  [
    "de",
    "Eine Ausweitung wäre riskant. Das neue Konzept bedarf einer umfassenden Bewertung, bevor die Stadt weitere Mittel bereitstellt.",
  ],
  ["de", "Eine Auswertung wäre hilfreich."],
  ["de", "Die Auswertung der Ergebnisse hat viel Zeit gekostet."],
  ["de", "Ausweitungen des Angebots sind nicht geplant."],
  ["de", "Eine Ausweitung ist etwas anderes als eine Auswertung."],
  [
    "de",
    "Die Ausweitung der Messungen und die Auswertung der Daten sind verschiedene Aufgaben.",
  ],
  ["de", "Eine Abwertung der Währung wäre riskant."],
  ["de", "Die Aufwertung der Währung könnte die Exporte bremsen."],
  ["de", "Die Ausleitung des Wassers ist notwendig."],
  ["de", "Die Anweisung ist eindeutig."],
  ["de", "Die Abweisung des Antrags war überraschend."],
  ["de", "Die Anwerbung neuer Mitarbeiter erfordert Zeit."],
  ["de", "Eine Bewerbung wäre möglich."],
  ["de", "Eine Bewährung ist noch möglich."],
  ["de", "Die Bewehrung des Betons ist zu prüfen."],
  ["de", "Die Verwertung der Ergebnisse ist erlaubt."],
  ["de", "Die Bewertung der Risiken steht noch aus."],
  ["de", "Die Bewahrung der Natur ist unser Ziel."],
  ["de", "Die Bezahlung der Rechnung ist fällig."],
  ["de", "Die Betreuung der Kinder ist gewährleistet."],
  ["de", "Eine Erhöhung der Preise wäre riskant."],
  ["de", "Die Auswirkung der Reform ist noch unklar."],
  ["de", "Die Auslegung des Gesetzes ist umstritten."],
  ["de", "Die Aufweitung des Tunnels ist abgeschlossen."],
  ["de", "Die Ausdehnung des Gebiets ist unklar."],
  ["de", "Die Ausweisung neuer Flächen ist geplant."],
  ["de", "Die Ausrüstung ist veraltet."],
  ["de", "Die Zuweisung der Mittel ist geregelt."],
  ["de", "Die Ausleihung des Buchs ist kostenlos."],
  ["de", "Die Ableitung der Formel ist korrekt."],
  ["de", "Die Anleitung ist verständlich."],
  ["de", "Die Abholung der Ware ist möglich."],
  ["de", "Die Erholung der Wirtschaft ist unsicher."],
  ["de", "Die Anhebung der Gebühr wurde verschoben."],
  ["de", "Die Begründung fehlt."],
  ["de", "Die Begrünung der Dächer wäre sinnvoll."],
  ["de", "Die Schätzung war zu hoch."],
  ["de", "Die Bildung ist kostenlos."],
  ["de", "Die Zulassung wurde verlängert."],
  ["de", "Eine Umsetzung wäre riskant."],
  ["de", "Die Öffnung wurde verschoben."],
  ["de", "Die Prüfung ist beendet."],
  ["de", "Die Führung des Betriebs ist schwierig."],
  ["de", "Die Ausfertigung des Vertrags liegt bei."],
  ["de", "Die Ausführung des Plans ist schwierig."],
  ["de", "Eine Ausweitung gibt es nur mit Zustimmung der Eltern."],
  ["en", "The funding is secure."],
  ["en", "The finding is surprising."],
  ["en", "The founding of the college was controversial."],
  ["en", "The funding for the expansion depends on the findings."],
  ["en", "The shortage of teachers is serious."],
  ["en", "The storage of records is restricted."],
  ["en", "The issue concerns permission to visit."],
  ["en", "The visitor needed a permit."],
  ["en", "The sentence is too long."],
  ["en", "The pension is modest."],
  ["en", "The tension in the room was noticeable."],
  ["en", "The shelter was closed."],
  ["en", "The shortage is not an excuse."],
  ["en", "The board expressed contempt for the plan."],
  ["en", "The context is important."],
  ["en", "Her assistance made a difference."],
  ["en", "The committee requested clarifications."],
  ["en", "A single nuance can change the meaning."],
  ["en", "The tiger was asleep."],
  ["en", "The funder was not consulted."],
  ["en", "The founder was not consulted."],
  ["en", "The funder and the founder disagreed about the cost."],
  ["en", "Our main funder has asked for a review."],
  ["en", "The funders of the research wish to remain anonymous."],
  ["en", "The founders of the school lived here."],
  ["en", "The founders thanked the funders for their support."],
  ["en", "The plan requires more funding."],
  ["en", "Public funding should be disclosed."],
  ["en", "The findings were submitted to the funder."],
  ["en", "We still need an independent funder for the next stage."],
  ["en", "The buyer called the seller."],
  ["en", "The borrower called the lender."],
  ["en", "The renter paid the owner."],
  ["en", "The tenant needed a guarantor."],
  ["en", "The insurer contacted the reinsurer."],
  ["en", "The beneficiary is also an investor."],
  ["en", "The designer and the reviewer work together."],
  ["en", "The assessor was not present."],
  ["en", "The listener is not the speaker."],
  ["en", "The adviser spoke to the applicant."],
  ["en", "The principal investigator was not consulted."],
  ["en", "The appraiser submitted a report yesterday."],
  ["en", "The payer is not the recipient."],
  ["en", "The grantee reported an error."],
  ["en", "The payee was not notified."],
  ["en", "The respondent declined to answer."],
  ["en", "The presenter was unable to attend."],
  ["en", "The complainant has withdrawn the complaint."],
  ["en", "The employer denied the allegation."],
  ["en", "The app owner is not a co-founder."],
  ["en", "The reviewer noted that the funder had not responded."],
  ["en", "She asked about the suitability of the site."],
  ["en", "The success of the proposal depends on the funder's decision."],
  ["en", "The funder's name is confidential."],
  ["en", "The discovery was accidental."],
  ["en", "The funder denied that the company had asked for any changes."],
  ["en", "The responsibilities of the founder and the funder differ."],
  ["de", "Eine Aufwertung wäre sinnvoll."],
  ["de", "Die Ausweitung wurde bereits beschlossen."],
  ["de", "Die Aufweitung der Straße würde viel kosten."],
  ["de", "Die Aufwertung ist nicht mit der Auswertung zu verwechseln."],
  ["de", "Die Ausweitung des Förderprogramms ist umstritten."],
  ["de", "Die Aufwertung des Viertels könnte zu höheren Mieten führen."],
  [
    "de",
    "Die Auswertung der Daten spricht gegen eine Ausweitung der Maßnahme.",
  ],
  ["de", "Die Begrünung ist teuer."],
  ["de", "Eine Begrünung der Fassade ist sinnvoll."],
  ["de", "Wir empfehlen eine Begrünung des Dachs."],
  ["de", "Zur Begrünung gibt es mehrere Vorschläge."],
  ["de", "Die Begrüßung war herzlich."],
  ["de", "Die Begründung war nachvollziehbar."],
  ["de", "Die Begrüßung folgte auf die Preisverleihung."],
  ["de", "Die Begrünung der Innenhöfe ist noch nicht abgeschlossen."],
  ["de", "Die Ausweitung der Produktion setzt eine Genehmigung voraus."],
  ["de", "Die Bürger fordern eine Begrünung der Dächer."],
  ["de", "Ein Verbot der Dachbegrünung wäre hier kaum zu begründen."],
  ["de", "Die Ausweitungen waren politisch umstritten."],
  ["de", "Die Aufwertungen der letzten Jahre blieben ohne Wirkung."],
  ["de", "Die nächsten Auswertungen sind für Januar geplant."],
  ["de", "Die Begrünungen sind unterschiedlich gestaltet."],
  ["de", "Die Bewässerung der Felder ist teuer."],
  ["de", "Die Bewilligung des Antrags ist noch offen."],
  ["de", "Eine Beschränkung wäre unverhältnismäßig."],
  ["de", "Die Einleitung ist zu lang."],
  ["de", "Die Einstellung ist wichtig."],
  ["de", "Die Aufstellung ist wichtig."],
  ["de", "Die Bestellung ist abgeschlossen."],
  ["de", "Die Abstellung der Fahrzeuge ist geregelt."],
  ["de", "Die Einschätzung war angemessen."],
  ["de", "Eine Aussetzung der Zahlungen wäre riskant."],
  ["de", "Die Aufhebung des Verbots wurde beschlossen."],
  ["de", "Die Verbreitung des Virus ist unklar."],
  ["de", "Eine Verbreiterung der Straße wäre teuer."],
  ["de", "Die Erweiterung der Studie ist geplant."],
  ["de", "Die Überprüfung ist abgeschlossen."],
  ["de", "Die Ausweitung der Untersuchung ist möglich."],
  ["de", "Ich habe der Ausweitung des Projekts zugestimmt."],
  ["de", "Die Bewahrung der Artenvielfalt ist ein wichtiges Ziel."],
  ["en", "The payer was notified yesterday."],
  ["en", "The payers have to approve the transfer."],
  ["en", "The payer's identity is unknown."],
  ["en", "Our funders and our founders will hold a joint meeting."],
  ["en", "One funder and one founder joined the panel."],
  ["en", "We thanked the funder for her support."],
  ["en", "She is a player on the team."],
  ["en", "I contacted the founder of the clinic."],
  ["en", "Can you explain why the payer declined the request?"],
  ["en", "The payer and the payee have signed."],
  ["en", "These documents are confidential."],
  ["en", "The funder and the founder were invited to the same event."],
  ["de", "Eine Abstellung wäre möglich."],
  ["de", "Die Abstellungen wurden bereits dokumentiert."],
  ["de", "Die Bestellung der Ware ist abgeschlossen."],
  ["de", "Die Anstellung erfolgt im Sommer."],
  ["de", "Die Ausstellung ist gut besucht."],
  ["de", "Die Abstellung der Mängel ist noch nicht erfolgt."],
  ["de", "Für die Ausweitung des Projekts fehlt Geld."],
  ["de", "Über die Aufwertung entscheiden die Banken."],
  ["de", "Wir brauchen eine schlüssige Begründung."],
  ["de", "Es war eine herzliche Begrüßung."],
  ["de", "Die Dachbegrünung schützt vor Hitze."],
];
for (const [language, response] of unchanged) {
  test("lesson control / " + response, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const f = review(language, response, support);
      expect(f.correction).toBeNull();
      // A spelling choice between two unrelated nouns is itself misleading.
      expect(f.spellingChoice).toBeUndefined();
      expect(f.draftHint).toBeUndefined();
      expect(f.points).toHaveLength(0);
    }
  });
}

// The lower-level rule also feeds other feedback surfaces. It may never turn
// a third-person reporting verb into a first-person indicative, even if a
// separate high-level check catches that mistake in the complete draft.
for (const clause of [
  "Sie sagte, sie habe gestern nach Hamburg gefahren.",
  "Er behauptete, er habe davor in Köln gewohnt und sei später umgezogen.",
  "Der Fahrer berichtete, der Bus habe gestern in Köln gehalten.",
  "Die Lehrerin sagte, der Schüler habe spät aufgestanden.",
  "Er habe schon gestern in der Stadt angekommen.",
  "Gestern habe er mit dem Zug nach Bremen gefahren.",
  "Sie habe gestern nach Köln gefahren.",
]) {
  test("no invented first person / " + clause, () => {
    expect(
      writingIssues(clause, "de").some((i) => i.replacement === "bin"),
    ).toBe(false);
  });
}
