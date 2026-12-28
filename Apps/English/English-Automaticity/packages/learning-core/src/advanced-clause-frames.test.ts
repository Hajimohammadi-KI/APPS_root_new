// The advanced prompts are open practice. Each synthetic minimal pair is
// checked in both directions. A fix may neither score a response nor flag
// the grammatical reference or the worked example it recommends.
import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

type Course = "en" | "de";
type Guide = Course | "fa";
const guides = ["fa", "en", "de"] as const;
function review(language: Course, response: string, supportLanguage: Guide) {
  const result = buildCorrectionFeedback({
    language,
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage,
  });
  expect(result.verdict).toBe("not_assessed");
  expect(result.response).toBe(response);
  return result;
}

// Both the proposed language and the reason must be usable. The follow-up
// task changes the topic instead of writing the learner's response.
const clauses: readonly [Course, string, string][] = [
  // An embedded verb in a later clause still needs its own explanation.
  [
    "en",
    "I was disappointed by the interview. The manager asked me where was I born and how long had I lived there.",
    "I was disappointed by the interview. The manager asked me where I was born and how long I had lived there.",
  ],
  [
    "en",
    "She asked me how long had I stayed in Berlin.",
    "She asked me how long I had stayed in Berlin.",
  ],
  [
    "en",
    "We wondered how long had the school been open.",
    "We wondered how long the school had been open.",
  ],
  [
    "en",
    "He knew how long had we waited outside.",
    "He knew how long we had waited outside.",
  ],
  [
    "en",
    "They asked us where we worked and how long had we lived in the city.",
    "They asked us where we worked and how long we had lived in the city.",
  ],
  [
    "de",
    "Wir haben wenig Zeit. Der Lehrer hat uns gebeten, die Hefte abgeben. Er hat uns auch erklärt, warum müssen wir früher gehen.",
    "Wir haben wenig Zeit. Der Lehrer hat uns gebeten, die Hefte abzugeben. Er hat uns auch erklärt, warum wir früher gehen müssen.",
  ],
  [
    "de",
    "Wir haben ihn gebeten, die Unterlagen einreichen.",
    "Wir haben ihn gebeten, die Unterlagen einzureichen.",
  ],
  [
    "de",
    "Sie bat mich, die Bücher morgen zurückgeben.",
    "Sie bat mich, die Bücher morgen zurückzugeben.",
  ],
  [
    "de",
    "Man hat sie gebeten, den Bericht sorgfältig prüfen.",
    "Man hat sie gebeten, den Bericht sorgfältig zu prüfen.",
  ],
  [
    "de",
    "Das Ergebnis ist überraschend. Die Umsetzung der Beschlüsse erfordern erheblichen Aufwand. Die Vorschläge bedürfen eine grundlegende Überarbeitung.",
    "Das Ergebnis ist überraschend. Die Umsetzung der Beschlüsse erfordert erheblichen Aufwand. Die Vorschläge bedürfen einer grundlegenden Überarbeitung.",
  ],
  [
    "de",
    "Die Einführung der Regelungen erfordern großen Aufwand.",
    "Die Einführung der Regelungen erfordert großen Aufwand.",
  ],
  [
    "de",
    "Die Prüfung der Dokumente verlangen zusätzlichen Aufwand.",
    "Die Prüfung der Dokumente verlangt zusätzlichen Aufwand.",
  ],

  // Two-sentence productions drawn from the six advanced prompt types.
  [
    "en",
    "I took the stairs and missed my bus. If I had took the lift, I would have reached the stop in time.",
    "I took the stairs and missed my bus. If I had taken the lift, I would have reached the stop in time.",
  ],
  [
    "en",
    "I left my coat in the hall. If I had remembered it, I would not had got so cold.",
    "I left my coat in the hall. If I had remembered it, I would not have got so cold.",
  ],
  [
    "en",
    "I paid for the parking twice. If I had read the sign, I would have save three pounds.",
    "I paid for the parking twice. If I had read the sign, I would have saved three pounds.",
  ],
  [
    "en",
    "I chose the blue bus and got lost. If I had went with you, I could have found the studio.",
    "I chose the blue bus and got lost. If I had gone with you, I could have found the studio.",
  ],
  [
    "en",
    "I forgot my glasses. If I had put them in my bag, I would have saw the number on the door.",
    "I forgot my glasses. If I had put them in my bag, I would have seen the number on the door.",
  ],
  [
    "en",
    "I failed to meet the deadline. Had I knew that the office closed at noon, I would have applied online.",
    "I failed to meet the deadline. Had I known that the office closed at noon, I would have applied online.",
  ],
  [
    "en",
    "I cancelled the interview. Had I been tell about the travel grant, I might have reconsidered.",
    "I cancelled the interview. Had I been told about the travel grant, I might have reconsidered.",
  ],
  [
    "en",
    "I declined the fellowship. Had the funding been confirmed earlier, I could have accept it.",
    "I declined the fellowship. Had the funding been confirmed earlier, I could have accepted it.",
  ],
  [
    "en",
    "I had to withdraw my application. Had I understood how did the selection process work, I would have sought advice.",
    "I had to withdraw my application. Had I understood how the selection process worked, I would have sought advice.",
  ],
  [
    "en",
    "I turned down the invitation. Had I realised that two of my colleagues was attending, I would have joined them.",
    "I turned down the invitation. Had I realised that two of my colleagues were attending, I would have joined them.",
  ],
  [
    "en",
    "Although the study covers only two winters, the data suggest that heating costs has fallen since the roofs were insulated. I favour extending the scheme.",
    "Although the study covers only two winters, the data suggest that heating costs have fallen since the roofs were insulated. I favour extending the scheme.",
  ],
  [
    "en",
    "I support the library trial because the survey, which was conducted before the holidays, suggest that readers need later opening hours. Only regular visitors were asked.",
    "I support the library trial because the survey, which was conducted before the holidays, suggests that readers need later opening hours. Only regular visitors were asked.",
  ],
  [
    "en",
    "I support the change, although it is not yet clear whether will the savings last once the grant expires. The first figures cover only March.",
    "I support the change, although it is not yet clear whether the savings will last once the grant expires. The first figures cover only March.",
  ],
  [
    "en",
    "The panel found that children who attended both sessions made greater progress. Because families had chose their own schedules, I would hesitate to extend the scheme.",
    "The panel found that children who attended both sessions made greater progress. Because families had chosen their own schedules, I would hesitate to extend the scheme.",
  ],
  [
    "en",
    "I would retain the evening service. Although the figures are preliminary, they suggest that there is fewer delays on routes where buses run every ten minutes.",
    "I would retain the evening service. Although the figures are preliminary, they suggest that there are fewer delays on routes where buses run every ten minutes.",
  ],
  [
    "de",
    "Ich verpasste die Fähre. Wenn ich früher aufgestanden hätte, hätte ich sie noch erreicht.",
    "Ich verpasste die Fähre. Wenn ich früher aufgestanden wäre, hätte ich sie noch erreicht.",
  ],
  [
    "de",
    "Ich habe beim Bäcker zu lange gewartet. Hätte ich direkt zur Haltestelle gegangen, hätte ich den Bus erwischt.",
    "Ich habe beim Bäcker zu lange gewartet. Wäre ich direkt zur Haltestelle gegangen, hätte ich den Bus erwischt.",
  ],
  [
    "de",
    "Ich kaufte die Karte erst am Abend. Wenn ich sie morgens gekauft wäre, hätte ich fünf Euro gespart.",
    "Ich kaufte die Karte erst am Abend. Wenn ich sie morgens gekauft hätte, hätte ich fünf Euro gespart.",
  ],
  [
    "de",
    "Ich habe das Paket zu Hause vergessen. Wenn ich daran gedacht hätte, hätte ich es auf dem Weg zur Arbeit abgegebt.",
    "Ich habe das Paket zu Hause vergessen. Wenn ich daran gedacht hätte, hätte ich es auf dem Weg zur Arbeit abgegeben.",
  ],
  [
    "de",
    "Ich blieb bis zum Schluss und kam zu spät. Wenn ich früher gegangen wäre, hätte ich rechtzeitig angekommen.",
    "Ich blieb bis zum Schluss und kam zu spät. Wenn ich früher gegangen wäre, wäre ich rechtzeitig angekommen.",
  ],
  [
    "de",
    "Ich fand meinen Schlüssel nicht. Hätte ich ihn an den Haken gehängt, hätte ich nicht so lange suchen gemusst.",
    "Ich fand meinen Schlüssel nicht. Hätte ich ihn an den Haken gehängt, hätte ich nicht so lange suchen müssen.",
  ],
  [
    "de",
    "Die Pressesprecherin teilte mir mit, der Vertrag sei unterschrieben geworden. Der genaue Termin stehe noch nicht fest.",
    "Die Pressesprecherin teilte mir mit, der Vertrag sei unterschrieben worden. Der genaue Termin stehe noch nicht fest.",
  ],
  [
    "de",
    "Meine Nachbarin sagte mir, ihre Schwester habe am Montag aus Bremen zurückgekehrt. Sie habe dort an einer Tagung teilgenommen.",
    "Meine Nachbarin sagte mir, ihre Schwester sei am Montag aus Bremen zurückgekehrt. Sie habe dort an einer Tagung teilgenommen.",
  ],
  [
    "de",
    "Der Hausmeister erklärte mir, die neue Tür schließe von selbst. Er sei den Mechanismus gestern geprüft.",
    "Der Hausmeister erklärte mir, die neue Tür schließe von selbst. Er habe den Mechanismus gestern geprüft.",
  ],
  [
    "de",
    "Die Ärztin sagte mir, es gebe keinen Anlass zur Sorge. Die Untersuchung habe ergeben, dass der Bruch sei gut verheilt.",
    "Die Ärztin sagte mir, es gebe keinen Anlass zur Sorge. Die Untersuchung habe ergeben, dass der Bruch gut verheilt sei.",
  ],
  [
    "de",
    "Lena berichtete, ihr Bruder sei nach Wien gezogen. Er arbeite dort seit drei Monate als Koch.",
    "Lena berichtete, ihr Bruder sei nach Wien gezogen. Er arbeite dort seit drei Monaten als Koch.",
  ],
  [
    "de",
    "Der Leiter erklärte mir, er habe noch nicht entschieden, wie würden die Gelder verteilt. Eine Abstimmung sei vorgesehen.",
    "Der Leiter erklärte mir, er habe noch nicht entschieden, wie die Gelder verteilt würden. Eine Abstimmung sei vorgesehen.",
  ],
  [
    "de",
    "Die neue Linie könnte den Verkehr entlasten. Ob ich mit einem deutlichen Rückgang rechne, hängt davon ab, wie viele Pendler steigen tatsächlich um.",
    "Die neue Linie könnte den Verkehr entlasten. Ob ich mit einem deutlichen Rückgang rechne, hängt davon ab, wie viele Pendler tatsächlich umsteigen.",
  ],
  [
    "de",
    "Die verbindliche Anmeldung könnte die Planung erleichtern. Sollte sich zeigen, dass dadurch weniger Menschen teilnimmt, würde ich den Nutzen anders bewerten.",
    "Die verbindliche Anmeldung könnte die Planung erleichtern. Sollte sich zeigen, dass dadurch weniger Menschen teilnehmen, würde ich den Nutzen anders bewerten.",
  ],
  [
    "de",
    "Die Reform dürfte vor allem kleine Betriebe zugutekommen. Ich würde meine Einschätzung ändern, wenn die Kosten für die Umstellung höher ausfielen als angenommen.",
    "Die Reform dürfte vor allem kleinen Betrieben zugutekommen. Ich würde meine Einschätzung ändern, wenn die Kosten für die Umstellung höher ausfielen als angenommen.",
  ],
  [
    "de",
    "Der neue Tarif könnte die Nachfrage beleben. Für meine Prognose wäre entscheidend, ob die zusätzlichen Einnahmen die Kosten deckt.",
    "Der neue Tarif könnte die Nachfrage beleben. Für meine Prognose wäre entscheidend, ob die zusätzlichen Einnahmen die Kosten decken.",
  ],
  [
    "de",
    "Der spätere Unterrichtsbeginn könnte die Konzentration fördern. Bevor ich mich festlege, würde ich gern wissen, wie verändern sich die Fahrtzeiten.",
    "Der spätere Unterrichtsbeginn könnte die Konzentration fördern. Bevor ich mich festlege, würde ich gern wissen, wie sich die Fahrtzeiten verändern.",
  ],
  // Vary the lexical head, person and context independently of the prompt.
  [
    "en",
    "If we had taken the train, I would never had seen the village.",
    "If we had taken the train, I would never have seen the village.",
  ],
  ["en", "I might not had known in time.", "I might not have known in time."],
  [
    "en",
    "She could have save the files before leaving.",
    "She could have saved the files before leaving.",
  ],
  [
    "en",
    "I should of put my name on the form.",
    "I should have put my name on the form.",
  ],
  [
    "en",
    "We could of brought the projector.",
    "We could have brought the projector.",
  ],
  [
    "en",
    "Had we been consult beforehand, we could have raised objections.",
    "Had we been consulted beforehand, we could have raised objections.",
  ],
  [
    "en",
    "If she had been inform in advance, she might have acted.",
    "If she had been informed in advance, she might have acted.",
  ],
  [
    "en",
    "I finally understood why did the admissions process change.",
    "I finally understood why the admissions process changed.",
  ],
  [
    "en",
    "We knew how did the booking system work.",
    "We knew how the booking system worked.",
  ],
  [
    "en",
    "I wonder whether will the benefits last.",
    "I wonder whether the benefits will last.",
  ],
  [
    "en",
    "It remains unclear whether can the funds cover the cost.",
    "It remains unclear whether the funds can cover the cost.",
  ],
  [
    "en",
    "We knew that both of the results was surprising.",
    "We knew that both of the results were surprising.",
  ],
  [
    "en",
    "She explained that several of her students has failed.",
    "She explained that several of her students have failed.",
  ],
  [
    "en",
    "Our forecast assumes that energy prices has risen.",
    "Our forecast assumes that energy prices have risen.",
  ],
  [
    "en",
    "The chart shows that transport costs has increased.",
    "The chart shows that transport costs have increased.",
  ],
  [
    "en",
    "They expect that rental costs is rising.",
    "They expect that rental costs are rising.",
  ],
  [
    "en",
    "The study, which was published last year, indicate that prices have fallen.",
    "The study, which was published last year, indicates that prices have fallen.",
  ],
  [
    "en",
    "My concern is that the surveys, which were published in May, suggests a different conclusion.",
    "My concern is that the surveys, which were published in May, suggest a different conclusion.",
  ],
  [
    "en",
    "Although the report, which was released yesterday, show a decline, I remain cautious.",
    "Although the report, which was released yesterday, shows a decline, I remain cautious.",
  ],
  [
    "en",
    "The analysis confirms that there was fewer complaints in May.",
    "The analysis confirms that there were fewer complaints in May.",
  ],
  [
    "de",
    "Wenn ich früher aufgebrochen hätte, hätte ich den Termin erreicht.",
    "Wenn ich früher aufgebrochen wäre, hätte ich den Termin erreicht.",
  ],
  [
    "de",
    "Wenn wir pünktlich angekommen hätten, hätten wir den Anfang gesehen.",
    "Wenn wir pünktlich angekommen wären, hätten wir den Anfang gesehen.",
  ],
  [
    "de",
    "Wenn du gleich eingeschlafen hättest, wärst du jetzt fit.",
    "Wenn du gleich eingeschlafen wärst, wärst du jetzt fit.",
  ],
  [
    "de",
    "Ohne den Lärm hätte ich früher eingeschlafen.",
    "Ohne den Lärm wäre ich früher eingeschlafen.",
  ],
  [
    "de",
    "Wenn wir gegangen wären, hätten wir zu spät angekommen.",
    "Wenn wir gegangen wären, wären wir zu spät angekommen.",
  ],
  [
    "de",
    "Wenn ich es gestern gekauft wäre, hätte ich Geld gespart.",
    "Wenn ich es gestern gekauft hätte, hätte ich Geld gespart.",
  ],
  [
    "de",
    "Wenn du ihn schon bezahlt wärst, wäre das kein Problem.",
    "Wenn du ihn schon bezahlt hättest, wäre das kein Problem.",
  ],
  [
    "de",
    "Wir hätten den Antrag früher abgegebt.",
    "Wir hätten den Antrag früher abgegeben.",
  ],
  [
    "de",
    "Ich hätte die Bücher gern zurückgegebt.",
    "Ich hätte die Bücher gern zurückgegeben.",
  ],
  [
    "de",
    "Ich hätte länger arbeiten gemusst.",
    "Ich hätte länger arbeiten müssen.",
  ],
  [
    "de",
    "Ohne die Hilfe hätten wir nicht bleiben gekonnt.",
    "Ohne die Hilfe hätten wir nicht bleiben können.",
  ],
  [
    "de",
    "Sie hat nicht so lange warten gedurft.",
    "Sie hat nicht so lange warten dürfen.",
  ],
  [
    "de",
    "Der Zeuge berichtete mir, der Fahrer habe am Dienstag das Haus verlassen. Er sei den Wagen noch einmal geprüft.",
    "Der Zeuge berichtete mir, der Fahrer habe am Dienstag das Haus verlassen. Er habe den Wagen noch einmal geprüft.",
  ],
  [
    "de",
    "Der Gast sagte mir, er habe am Freitag aus Berlin zurückgekehrt.",
    "Der Gast sagte mir, er sei am Freitag aus Berlin zurückgekehrt.",
  ],
  [
    "de",
    "Er berichtete, sein Bruder habe gestern aus Wien zurückgekehrt.",
    "Er berichtete, sein Bruder sei gestern aus Wien zurückgekehrt.",
  ],
  [
    "de",
    "Sie erzählte, sie habe in Frankfurt geblieben.",
    "Sie erzählte, sie sei in Frankfurt geblieben.",
  ],
  [
    "de",
    "Er erklärte, dass die Wunde sei bereits verheilt.",
    "Er erklärte, dass die Wunde bereits verheilt sei.",
  ],
  [
    "de",
    "Eine Kollegin erzählte, dass das Kind sei schon eingeschlafen.",
    "Eine Kollegin erzählte, dass das Kind schon eingeschlafen sei.",
  ],
  [
    "de",
    "Ich möchte wissen, wie viele Fahrgäste steigen morgen um.",
    "Ich möchte wissen, wie viele Fahrgäste morgen umsteigen.",
  ],
  [
    "de",
    "Es ist unklar, wie viele Personen nehmen wirklich teil.",
    "Es ist unklar, wie viele Personen wirklich teilnehmen.",
  ],
  [
    "de",
    "Die Studie zeigt, dass jetzt mehr Personen teilnimmt.",
    "Die Studie zeigt, dass jetzt mehr Personen teilnehmen.",
  ],
  [
    "de",
    "Entscheidend ist, ob dafür weniger Kinder mitmacht.",
    "Entscheidend ist, ob dafür weniger Kinder mitmachen.",
  ],
  [
    "de",
    "Ich frage mich, ob die erwarteten Erträge die Ausgaben deckt.",
    "Ich frage mich, ob die erwarteten Erträge die Ausgaben decken.",
  ],
  [
    "de",
    "Ob die Einnahmen die laufenden Kosten deckt, bleibt offen.",
    "Ob die Einnahmen die laufenden Kosten decken, bleibt offen.",
  ],
  [
    "de",
    "Der Zuschuss könnte kleine Vereine zugutekommen.",
    "Der Zuschuss könnte kleinen Vereinen zugutekommen.",
  ],
  [
    "de",
    "Die Regelung dürfte insbesondere junge Familien zugutekommen.",
    "Die Regelung dürfte insbesondere jungen Familien zugutekommen.",
  ],
  [
    "de",
    "Davon könnten viele Menschen profitieren. Das Geld könnte größere Projekte zugutekommen.",
    "Davon könnten viele Menschen profitieren. Das Geld könnte größeren Projekten zugutekommen.",
  ],
  [
    "de",
    "Ich möchte wissen, wie entwickeln sich die Preise.",
    "Ich möchte wissen, wie sich die Preise entwickeln.",
  ],
  [
    "de",
    "Wir müssen prüfen, wie ändern sich die Kosten.",
    "Wir müssen prüfen, wie sich die Kosten ändern.",
  ],
];
for (const [lang, draft, reference] of clauses) {
  test("advanced clause / " + draft, () => {
    const reasons = new Set<string>(),
      followups = new Set<string>();
    for (const guide of guides) {
      const f = review(lang, draft, guide);
      expect(f.correction).toBe(reference);
      expect(f.draftHint).toBeUndefined();
      expect(f.points.length).toBeGreaterThan(0);
      expect(f.example).toBeTruthy();
      expect(f.example).not.toBe(f.correction);
      expect(f.nextExercise).toBeTruthy();
      for (const point of f.points) {
        expect(point.explanation).not.toContain("{cue}");
        expect(/\p{Script=Arabic}/u.test(point.explanation)).toBe(
          guide === "fa",
        );
      }
      reasons.add(f.points[0]!.explanation);
      followups.add(f.nextExercise);
      for (const item of [reference, f.example!]) {
        const clean = review(lang, item, guide);
        expect(clean.correction).toBeNull();
        expect(clean.draftHint).toBeUndefined();
        expect(clean.points).toHaveLength(0);
      }
    }
    expect(reasons.size).toBe(3);
    expect(followups.size).toBe(3);
  });
}

// Ambiguity is explicit. In particular, completing a modal with a simple
// infinitive rather than a perfect one would decide the timing for the writer.
const alternatives: readonly [Course, string, string, string][] = [
  [
    "en",
    "I missed the final briefing. Had I read the revised timetable, I would have known where was the group meeting.",
    "where the group was meeting",
    "where the group meeting was",
  ],
  [
    "en",
    "I did not know where was the staff meeting.",
    "where the staff was meeting",
    "where the staff meeting was",
  ],
  [
    "de",
    "Der Umbau dürfte die Wartezeiten verkürzen. Sollten mehr Anträge eingehen als bisher erwartet, müsste ich diese Einschätzung revidiert.",
    "revidieren",
    "revidiert haben",
  ],
  [
    "de",
    "Unter diesen Umständen müsste ich meine Einschätzung geändert.",
    "ändern",
    "geändert haben",
  ],
  [
    "de",
    "Dann müssten wir unsere Prognose angepasst.",
    "anpassen",
    "angepasst haben",
  ],
  [
    "de",
    "Wir müssten unseren Plan überarbeitet.",
    "überarbeiten",
    "überarbeitet haben",
  ],
];
for (const [lang, draft, left, right] of alternatives) {
  test("ask before choosing / " + draft, () => {
    const texts = new Set<string>();
    for (const guide of guides) {
      const f = review(lang, draft, guide);
      expect(f.correction).toBeNull();
      expect(f.points).toHaveLength(0);
      expect(f.draftHint).toContain(left);
      expect(f.draftHint).toContain(right);
      expect(renderCorrectionFeedback(f)).toContain("data-draft-hint");
      texts.add(f.draftHint!);
    }
    expect(texts.size).toBe(3);
  });
}

// Minimal near misses include a genuine direct question, a passive state,
// nominal uses, a subjunctive and transitive motion with a passenger.
const unchanged: readonly [Course, string][] = [
  // A valid request can use a bare subjunctive. Preserve direct speech, modals and coordinated subjects.
  [
    "en",
    "My recommendation is that the survey, which was released yesterday, indicate both sources.",
  ],
  [
    "en",
    "Their requirement is that the report, which was published last year, show both figures.",
  ],
  [
    "en",
    "His preference is that the review, which was conducted last week, reveal no names.",
  ],
  [
    "en",
    "The proposal is that the study, which was published last month, include more figures.",
  ],
  [
    "en",
    "She recommended that the report, which was revised in June, confirm both estimates.",
  ],
  ["en", "I asked a question. How long had I been there?"],
  ["en", "How long had you lived there?"],
  ["en", "I wondered how long the show had been running."],
  ["en", "We wondered where they were and how long they had been waiting."],
  ["en", "They asked us whether we had left the station."],
  ["en", "They asked me, “How long had you worked there?”"],
  ["en", "Only then did they ask how long I had lived in the city."],
  ["en", "How long had the school been open?"],
  ["en", "I asked how long the seminar lasted."],
  ["en", "Would you please tell me how long you have been waiting?"],
  ["en", "I now know where the team meeting was."],
  ["en", "I did not know where the team was meeting."],
  ["de", "Der Lehrer hat uns gebeten, die Hefte abzugeben."],
  ["de", "Ich habe ihn gebeten, die Unterlagen einreichen zu dürfen."],
  ["de", "Wir baten darum, die Unterlagen noch abgeben zu können."],
  ["de", "Sie hat mich gefragt, ob die Kinder die Hefte abgeben."],
  ["de", "Er sagte, dass wir die Bücher abgeben müssten."],
  ["de", "Die Umsetzung der Maßnahmen haben wir bereits besprochen."],
  ["de", "Die Umsetzung der Beschlüsse erachten wir als sinnvoll."],
  ["de", "Die Umsetzung der Pläne erfordert einen erheblichen Aufwand."],
  ["de", "Die Beschlüsse erfordern erheblichen Aufwand."],
  ["de", "Die Beschlüsse der Kommission erfordern großen Aufwand."],
  ["de", "Die Umsetzung der Maßnahmen und die spätere Prüfung erfordern Zeit."],
  ["de", "Wir wollten wissen, wie lange die Prüfung gedauert hatte."],
  ["de", "Die Idee, die Anträge sofort abzugeben, fand ich sinnvoll."],

  ["en", "I would have had enough time if I had left earlier."],
  ["en", "They might not have had the same opportunity."],
  ["en", "Had we been consulted beforehand, we could have raised objections."],
  ["en", "The school would of course have saved money."],
  ["en", "They would have to save the files manually."],
  ["en", "They should have put the books back."],
  ["en", "The might of ancient empires was legendary."],
  ["en", "I thought that one of my colleagues was leaving."],
  ["en", "I asked whether either of the proposals was viable."],
  ["en", "The fact that two of my colleagues were ill was worrying."],
  ["en", "The number of students who were attending was small."],
  ["en", "One of the people who were interviewed was my neighbour."],
  ["en", "The rise in heating costs has affected tenants."],
  ["en", "The cost of heating has risen."],
  ["en", "The analysis of transport costs is nearly complete."],
  ["en", "Rising energy prices have become a serious concern."],
  ["en", "The report recommends that the survey show both figures."],
  [
    "en",
    "She insisted that the study, which was released yesterday, show both figures.",
  ],
  [
    "en",
    "It is essential that the report, which was published yesterday, indicate both sources.",
  ],
  ["en", "I suggest that the findings be reviewed."],
  ["en", "Why did the admissions process change?"],
  ["en", "I would have asked, “How did the selection process work?”"],
  ["en", "How did the booking system work?"],
  ["en", "Where was the group meeting?"],
  ["en", "Whether the data will last is unclear."],
  ["en", "Whether the savings last or not, we should proceed."],
  ["en", "What I knew was that the group was meeting elsewhere."],
  ["en", "We will have fewer delays."],
  ["en", "She was unsure whether there was less traffic."],
  ["en", "There is less than one litre left."],
  ["en", "The surveys, which were published last week, are available online."],
  ["en", "This is the report that the surveys suggest we should read."],
  ["en", "He said that the answer was not known."],
  ["en", "The question is whether he can cover the cost."],
  ["en", "Not only did the team win, but the players also set a record."],
  ["de", "Ich habe das nicht gemusst."],
  ["de", "Ich habe das schon als Kind gekonnt."],
  ["de", "Sie hat das nie gedurft."],
  ["de", "Er hätte das gekonnt."],
  ["de", "Das hätte ich nicht gewollt."],
  ["de", "Das hätte ich besser wissen müssen."],
  ["de", "Wenn ich früher losgefahren wäre, hätte ich länger bleiben dürfen."],
  ["de", "Wenn ich die Tür aufgebrochen hätte, wäre ich jetzt im Zimmer."],
  ["de", "Wenn ich die Tür früher geöffnet hätte, wäre das nicht passiert."],
  ["de", "Wenn ich ihn zum Bahnhof gefahren hätte, wäre er pünktlich gewesen."],
  ["de", "Wenn ich das Rennen gelaufen hätte, wäre ich stolz auf mich."],
  ["de", "Wenn die Jacke schon bezahlt wäre, könnte ich sie mitnehmen."],
  [
    "de",
    "Wenn ich gestern zu Hause geblieben wäre, hätte ich den Anruf gehört.",
  ],
  ["de", "Die Tickets wären damals schon gekauft gewesen."],
  [
    "de",
    "Hätte ich das Geschenk rechtzeitig bekommen, hätte ich mich gefreut.",
  ],
  ["de", "Er sagte mir, er habe sie am Montag aus Bremen zurückgebracht."],
  ["de", "Der Fahrer erklärte, er habe den Gast nach Berlin gefahren."],
  [
    "de",
    "Meine Nachbarin sagte mir, ihre Schwester habe am Montag in Bremen gearbeitet.",
  ],
  ["de", "Die Zeugin sagte, er sei gestern geprüft worden."],
  ["de", "Er sei gestern gründlich geprüft worden."],
  ["de", "Der Vertrag sei schon geprüft."],
  ["de", "Sie sagte, die Tür sei bereits geöffnet."],
  ["de", "Die Ärztin sagte, dass der Bruch gut verheilt sei."],
  [
    "de",
    "Sie berichtete, dass der Arzt den Patienten sorgfältig untersucht habe.",
  ],
  ["de", "Wie viele Pendler steigen tatsächlich um?"],
  ["de", "Wie verändern sich die Fahrtzeiten?"],
  ["de", "Sie fragte mich, wie sich die Fahrtzeiten verändern."],
  ["de", "Ich möchte wissen, wie sich die Lage entwickelt."],
  ["de", "Ich möchte wissen, wie viele Fahrgäste morgen umsteigen."],
  ["de", "Wir wissen, dass die Zahl der Menschen zunimmt."],
  ["de", "Es ist unklar, ob die Anzahl der Teilnehmer steigt."],
  ["de", "Ich frage mich, ob der Zuschuss die Kosten deckt."],
  ["de", "Ob die Einnahme die laufenden Kosten deckt, bleibt offen."],
  ["de", "Ob die Einnahmen der Firma die Kosten decken, bleibt offen."],
  ["de", "Die Reform dürfte vor allem kleinen Betrieben zugutekommen."],
  ["de", "Die Hilfe dürfte vor allem der Familie zugutekommen."],
  ["de", "Die Reform dürfte kleine Betriebe entlasten."],
  ["de", "Die neue Regelung könnte viele Unternehmen betreffen."],
  [
    "de",
    "Die zusätzlichen Mittel würden vor allem neuen Projekten zugutekommen.",
  ],
  ["de", "Nach der Reform könnten kleine Betriebe davon profitieren."],
  ["de", "Die Werkstatt könnte mehr Menschen zugutekommen."],
  ["de", "Die Zuschüsse dürften größeren Gruppen zugutekommen."],
  [
    "de",
    "Sollte die Nachfrage sinken, müsste ich meine Einschätzung revidieren.",
  ],
  ["de", "Bis dahin müsste ich meine Einschätzung revidiert haben."],
  ["de", "Die Einschätzung müsste inzwischen revidiert worden sein."],
  ["de", "Die Einnahmen decken die Ausgaben."],
  ["de", "Die Leute waren pünktlich. Die Gruppe nimmt am Versuch teil."],
  ["de", "Ich bin sicher, dass eine Person teilnimmt."],
  ["de", "Er sagt, sie habe mit dem Bericht viel zu tun gehabt."],
];
for (const [lang, text] of unchanged) {
  test("keep the alternative / " + text, () => {
    for (const guide of guides) {
      const f = review(lang, text, guide);
      expect(f.correction).toBeNull();
      expect(f.points).toHaveLength(0);
      expect(f.draftHint).toBeUndefined();
      expect(f.spellingChoice).toBeUndefined();
    }
  });
}
