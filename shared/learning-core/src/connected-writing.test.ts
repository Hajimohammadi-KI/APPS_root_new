// Author-created stress cases, separate from the licensed real-text evaluation.
// Exercise the same public correction path for all three interface languages.
import { expect, test } from "bun:test";
import { buildCorrectionFeedback as feedback } from "./correction-feedback";
import { compatibleTutorEdits } from "./writing-conflicts";

const cases = [
  [
    "enB2-1",
    "en",
    "My friend don't likes his new job, but he want to stay.",
    "My friend doesn't like his new job, but he wants to stay.",
  ],
  [
    "enB2-2",
    "en",
    "My sister have bought two ticket and she want to invite a friend.",
    "My sister has bought two tickets and she wants to invite a friend.",
  ],
  [
    "enB2-3",
    "en",
    "We didn't knew that the library close at six and that it open late on Mondays.",
    "We didn't know that the library closes at six and that it opens late on Mondays.",
  ],
  [
    "enB2-4",
    "en",
    "She has wrote four email this week, but nobody have replied.",
    "She has written four emails this week, but nobody has replied.",
  ],
  [
    "enB2-5",
    "en",
    "My brother doesn't knows how much does the ticket cost.",
    "My brother doesn't know how much the ticket costs.",
  ],
  [
    "enB2-6",
    "en",
    "I am looking forward to meet you and I hope we can discusses the details.",
    "I am looking forward to meeting you and I hope we can discuss the details.",
  ],
  [
    "enB2-7",
    "en",
    "I am interested on learning English because it help me to find an job.",
    "I am interested in learning English because it helps me to find a job.",
  ],
  [
    "enB2-8",
    "en",
    "He suggested to take the bus because the trains was late.",
    "He suggested taking the bus because the trains were late.",
  ],
  [
    "enB2-9",
    "en",
    "I received two message yesterday but I didn't had time to answer them.",
    "I received two messages yesterday but I didn't have time to answer them.",
  ],
  [
    "enB2-10",
    "en",
    "She asked where was the office and when did the course start.",
    "She asked where the office was and when the course started.",
  ],
  [
    "enB2-11",
    "en",
    "They have already chose an useful book and a interesting article.",
    "They have already chosen a useful book and an interesting article.",
  ],
  [
    "enB2-12",
    "en",
    "He dont want to waste time, but he keep making the same mistake.",
    "He doesn't want to waste time, but he keeps making the same mistake.",
  ],
  [
    "enC1-1",
    "en",
    "Although the report contain several mistake it provide an useful summary.",
    "Although the report contains several mistakes, it provides a useful summary.",
  ],
  [
    "enC1-2",
    "en",
    "The result of these two studies suggest that further tests is needed.",
    "The result of these two studies suggests that further tests are needed.",
  ],
  [
    "enC1-3",
    "en",
    "Each of the three proposals have an advantage, but neither of the two reports explain the risks.",
    "Each of the three proposals has an advantage, but neither of the two reports explains the risks.",
  ],
  [
    "enC1-4",
    "en",
    "The researchers has collected enough evidence, but they has not yet published their findings.",
    "The researchers have collected enough evidence, but they have not yet published their findings.",
  ],
  [
    "enC1-5",
    "en",
    "The results shows that we should considers a different approach.",
    "The results show that we should consider a different approach.",
  ],
  [
    "enC1-6",
    "en",
    "Despite of the delay, the company managed to deliver the goods in less than three day.",
    "Despite the delay, the company managed to deliver the goods in less than three days.",
  ],
  [
    "enC1-7",
    "en",
    "She explained me the problem and asked where was the office.",
    "She explained the problem to me and asked where the office was.",
  ],
  [
    "enC1-8",
    "en",
    "The informations are useful but the advices were confusing.",
    "The information is useful but the advice was confusing.",
  ],
  [
    "enC1-9",
    "en",
    "One of the main problem is that the current system depend on a single server.",
    "One of the main problems is that the current system depends on a single server.",
  ],
  [
    "enC1-10",
    "en",
    "The new rules applies to all employees and the manager need to explain them.",
    "The new rules apply to all employees and the manager needs to explain them.",
  ],
  [
    "enC1-11",
    "en",
    "The report include three example of how the policy affect small businesses.",
    "The report includes three examples of how the policy affects small businesses.",
  ],
  [
    "enC1-12",
    "en",
    "Although the team has agreed to proceed the director still insist on reviewing both proposal.",
    "Although the team has agreed to proceed, the director still insists on reviewing both proposals.",
  ],
  [
    "enC2-1",
    "en",
    "The extent to which these measures improves access remain unclear, despite of the additional funding.",
    "The extent to which these measures improve access remains unclear, despite the additional funding.",
  ],
  [
    "enC2-2",
    "en",
    "Not only did the study revealed several flaw, but it also raised questions about validity.",
    "Not only did the study reveal several flaws, but it also raised questions about validity.",
  ],
  [
    "enC2-3",
    "en",
    "The evidence on which these claims rests have been challenged by several independent researcher.",
    "The evidence on which these claims rest has been challenged by several independent researchers.",
  ],
  [
    "enC2-4",
    "en",
    "Were the committee to reconsider its decision, the policy would needs to address two issue.",
    "Were the committee to reconsider its decision, the policy would need to address two issues.",
  ],
  [
    "enC2-5",
    "en",
    "The findings, which has been replicated twice, suggests that the effect may persists.",
    "The findings, which have been replicated twice, suggest that the effect may persist.",
  ],
  [
    "enC2-6",
    "en",
    "The authors fail to distinguish between two concept that is often confused.",
    "The authors fail to distinguish between two concepts that are often confused.",
  ],
  [
    "enC2-7",
    "en",
    "Had the evidence been available, the researchers would have draw a different conclusion and might have chose a different method.",
    "Had the evidence been available, the researchers would have drawn a different conclusion and might have chosen a different method.",
  ],
  [
    "enC2-8",
    "en",
    "The fact that these findings contradicts the theory do not invalidate the entire argument.",
    "The fact that these findings contradict the theory does not invalidate the entire argument.",
  ],
  [
    "enC2-9",
    "en",
    "The researchers are committed to reduce bias and to improve the quality of the data.",
    "The researchers are committed to reducing bias and to improving the quality of the data.",
  ],
  [
    "enC2-10",
    "en",
    "Neither the report nor the summary provide a clear account of how does the system work.",
    "Neither the report nor the summary provides a clear account of how the system works.",
  ],
  [
    "enC2-11",
    "en",
    "The proportion of applicants who meets the criteria have declined over the past three year.",
    "The proportion of applicants who meet the criteria has declined over the past three years.",
  ],
  [
    "enC2-12",
    "en",
    "Under no circumstances should the results be interpretted as proof that the policy have succeeded.",
    "Under no circumstances should the results be interpreted as proof that the policy has succeeded.",
  ],
  [
    "deB2-1",
    "de",
    "Ich bin mit meine kleinen Tochter in die Stadt gefahren und habe ein rote Tasche gekauft.",
    "Ich bin mit meiner kleinen Tochter in die Stadt gefahren und habe eine rote Tasche gekauft.",
  ],
  [
    "deB2-2",
    "de",
    "Er hat mir gesagt dass er hat ein neues Auto gekauft.",
    "Er hat mir gesagt, dass er ein neues Auto gekauft hat.",
  ],
  [
    "deB2-3",
    "de",
    "Ich habe gestern ein interessante Buch gekauft. Mein Bruder haben es schon gelesen.",
    "Ich habe gestern ein interessantes Buch gekauft. Mein Bruder hat es schon gelesen.",
  ],
  [
    "deB2-4",
    "de",
    "Ich weiß dass er heute nicht kommen kann weil er gestern krank geworden hat.",
    "Ich weiß, dass er heute nicht kommen kann, weil er gestern krank geworden ist.",
  ],
  [
    "deB2-5",
    "de",
    "Wenn ich mehr Zeit hätte würde ich an ein neuen Projekt teilnehmen.",
    "Wenn ich mehr Zeit hätte, würde ich an einem neuen Projekt teilnehmen.",
  ],
  [
    "deB2-6",
    "de",
    "Wir haben gestern mit eine nette Frau gesprochen weil sie uns geholfen hat.",
    "Wir haben gestern mit einer netten Frau gesprochen, weil sie uns geholfen hat.",
  ],
  [
    "deB2-7",
    "de",
    "Meine Schwester hat gestern nach Berlin gefahren und hat dort eine alten Freund besucht.",
    "Meine Schwester ist gestern nach Berlin gefahren und hat dort einen alten Freund besucht.",
  ],
  [
    "deB2-8",
    "de",
    "Nach dem Unterricht ich gehe mit mein Freund ins Kino.",
    "Nach dem Unterricht gehe ich mit meinem Freund ins Kino.",
  ],
  [
    "deB2-9",
    "de",
    "Ich möchte an einen Deutschkurs teilnehmen weil ich meine Deutschkenntnisse verbessern will.",
    "Ich möchte an einem Deutschkurs teilnehmen, weil ich meine Deutschkenntnisse verbessern will.",
  ],
  [
    "deB2-10",
    "de",
    "Ich habe mich für ein neue Wohnung entschieden aber mein Bruder ist dagegen.",
    "Ich habe mich für eine neue Wohnung entschieden, aber mein Bruder ist dagegen.",
  ],
  [
    "deB2-11",
    "de",
    "Ich freue mich auf das Wochenende weil ich kann endlich meine Freunde besuchen.",
    "Ich freue mich auf das Wochenende, weil ich endlich meine Freunde besuchen kann.",
  ],
  [
    "deB2-12",
    "de",
    "Meine Eltern ist gestern mit den Zug angekommen und haben mich angerufen.",
    "Meine Eltern sind gestern mit dem Zug angekommen und haben mich angerufen.",
  ],
  [
    "deC1-1",
    "de",
    "Obwohl die Ergebnisse unklar ist müssen wir eine Entscheidung treffen.",
    "Obwohl die Ergebnisse unklar sind, müssen wir eine Entscheidung treffen.",
  ],
  [
    "deC1-2",
    "de",
    "Die Studie zeigt dass die Ergebnisse von der bisherigen Annahmen abweicht.",
    "Die Studie zeigt, dass die Ergebnisse von den bisherigen Annahmen abweichen.",
  ],
  [
    "deC1-3",
    "de",
    "Die Autoren behauptet dass die neue Methode zuverlässiger ist.",
    "Die Autoren behaupten, dass die neue Methode zuverlässiger ist.",
  ],
  [
    "deC1-4",
    "de",
    "Die Nachfrage nach bezahlbaren Wohnraum haben in den letzten Jahren zugenommen.",
    "Die Nachfrage nach bezahlbarem Wohnraum hat in den letzten Jahren zugenommen.",
  ],
  [
    "deC1-5",
    "de",
    "Die Behörden haben mit die betroffene Familien gesprochen um eine Lösung zu finden.",
    "Die Behörden haben mit den betroffenen Familien gesprochen, um eine Lösung zu finden.",
  ],
  [
    "deC1-6",
    "de",
    "Viele Menschen nimmt an die öffentlichen Diskussion teil obwohl sie wenig Zeit haben.",
    "Viele Menschen nehmen an der öffentlichen Diskussion teil, obwohl sie wenig Zeit haben.",
  ],
  [
    "deC1-7",
    "de",
    "Die neue Regelung soll kleine Unternehmen helfen sich besser auf die Veränderungen vorzubereiten.",
    "Die neue Regelung soll kleinen Unternehmen helfen, sich besser auf die Veränderungen vorzubereiten.",
  ],
  [
    "deC1-8",
    "de",
    "Die Entscheidung hängt davon ab ob genügend Mittel zur Verfügung steht.",
    "Die Entscheidung hängt davon ab, ob genügend Mittel zur Verfügung stehen.",
  ],
  [
    "deC1-9",
    "de",
    "Obwohl die Ergebnise unsicher ist können die Fachleute dem Bericht nicht zustimmen.",
    "Obwohl die Ergebnisse unsicher sind, können die Fachleute dem Bericht nicht zustimmen.",
  ],
  [
    "deC1-10",
    "de",
    "Der Bericht befasst sich mit die wirtschaftliche Folgen der Reform und mit den sozialen Problem.",
    "Der Bericht befasst sich mit den wirtschaftlichen Folgen der Reform und mit dem sozialen Problem.",
  ],
  [
    "deC1-11",
    "de",
    "Die Untersuchung zeigt das die meisten Befragten mit die neue Regelung zufrieden sind.",
    "Die Untersuchung zeigt, dass die meisten Befragten mit der neuen Regelung zufrieden sind.",
  ],
  [
    "deC1-12",
    "de",
    "Es ist wichtig dass die Regierung auf die Bedürfnisse der Bevölkerung eingehen.",
    "Es ist wichtig, dass die Regierung auf die Bedürfnisse der Bevölkerung eingeht.",
  ],
  [
    "deC2-1",
    "de",
    "Der Bericht, auf der sich die Studie stützt, lassen mehrere Fragen offen.",
    "Der Bericht, auf den sich die Studie stützt, lässt mehrere Fragen offen.",
  ],
  [
    "deC2-2",
    "de",
    "Inwieweit die Maßnahmen tatsächlich wirksam ist lässt sich derzeit kaum beurteilen.",
    "Inwieweit die Maßnahmen tatsächlich wirksam sind, lässt sich derzeit kaum beurteilen.",
  ],
  [
    "deC2-3",
    "de",
    "Die Voraussetzungen unter denen das Verfahren angewandt werden darf ist noch unklar.",
    "Die Voraussetzungen, unter denen das Verfahren angewandt werden darf, sind noch unklar.",
  ],
  [
    "deC2-4",
    "de",
    "Hätte man die Risiken früher erkannt hätte sich mehrere Fehler vermeiden lassen.",
    "Hätte man die Risiken früher erkannt, hätten sich mehrere Fehler vermeiden lassen.",
  ],
  [
    "deC2-5",
    "de",
    "Die Frage ob die Ergebnisse übertragbar sind bleiben trotz der neuen Daten offen.",
    "Die Frage, ob die Ergebnisse übertragbar sind, bleibt trotz der neuen Daten offen.",
  ],
  [
    "deC2-6",
    "de",
    "Die Annahme auf der sich das Modell stützt lässt sich durch die Daten nicht bestätigen.",
    "Die Annahme, auf die sich das Modell stützt, lässt sich durch die Daten nicht bestätigen.",
  ],
  [
    "deC2-7",
    "de",
    "Der Minister erklärte er habe das Land verlassen und habe am nächsten Tag zurückgekehrt.",
    "Der Minister erklärte, er habe das Land verlassen und sei am nächsten Tag zurückgekehrt.",
  ],
  [
    "deC2-8",
    "de",
    "Die Daten deuten darauf hin dass sich die Unterschiede nicht allein durch den sozialen Faktoren erklären lassen.",
    "Die Daten deuten darauf hin, dass sich die Unterschiede nicht allein durch die sozialen Faktoren erklären lassen.",
  ],
  [
    "deC2-9",
    "de",
    "Die Tatsache dass die Ergebnisse voneinander abweichen bedeuten nicht dass das Verfahren ungeeignet ist.",
    "Die Tatsache, dass die Ergebnisse voneinander abweichen, bedeutet nicht, dass das Verfahren ungeeignet ist.",
  ],
  [
    "deC2-10",
    "de",
    "Wäre die Regelung früher eingeführt worden hätten sich die Kosten deutlich senken gelassen.",
    "Wäre die Regelung früher eingeführt worden, hätten sich die Kosten deutlich senken lassen.",
  ],
  [
    "deC2-11",
    "de",
    "Die Mittel die dem Projekt zur Verfügung steht reichen für eine umfassende Prüfung nicht aus.",
    "Die Mittel, die dem Projekt zur Verfügung stehen, reichen für eine umfassende Prüfung nicht aus.",
  ],
  [
    "deC2-12",
    "de",
    "Ob die Reform tatsächlich die kleinen Betrieben zugutekommt müssen noch geprüft werden.",
    "Ob die Reform tatsächlich den kleinen Betrieben zugutekommt, muss noch geprüft werden.",
  ],
] as const;
for (const [id, language, source, target] of cases) {
  // Several grammatical readings remain possible in these groups. Require an
  // explicit question before choosing number, register or a verb complement.
  const ambiguous = ["enC1-3", "enC2-9", "deC1-10"].includes(id);
  const inspect = (response: string, supportLanguage: "fa" | "en" | "de") =>
    feedback({
      language,
      response,
      openWriting: true,
      verdict: "not_assessed",
      supportLanguage,
    });
  test("several interacting errors / " + id, () => {
    for (const support of ["fa", "en", "de"] as const) {
      const value = inspect(source, support);
      expect(value.response).toBe(source);
      expect(value.verdict).toBe("not_assessed");
      if (ambiguous) {
        expect(value.draftHint).toBeTruthy();
        expect(value.correction).toBeNull();
      } else {
        expect(value.correction).toBe(target);
        expect(value.points.length).toBeGreaterThan(0);
        expect(
          value.points.every(
            (p) => p.explanation.trim() && !p.explanation.includes("{cue}"),
          ),
        ).toBe(true);
      }
    }
    expect(compatibleTutorEdits(source, undefined, [], language, true)).toBe(
      false,
    );
  });
  // A reference is never an input to inference. Feeding it back separately
  // catches broken agreement chains and unnecessary second-pass edits.
  test("stable reference / " + id, () => {
    for (const support of ["en", "de", "fa"] as const) {
      const clean = inspect(target, support);
      expect(clean.response).toBe(target);
      expect(clean.verdict).toBe("not_assessed");
      expect(clean.correction).toBeNull();
      expect(clean.draftHint).toBeUndefined();
      expect(clean.points).toHaveLength(0);
    }
  });
}
