// These synthetic examples are development regressions, never a measure of
// accuracy on other learners. Test both sides of each construction in both apps.
import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";
import {
  checkClosedAnswer,
  type ClosedAnswerTask,
} from "./automaticity/closed-answer";

// Replay simulated tutor claims in the same context as the local feedback.
import { compatibleTutorEdits } from "./writing-conflicts";

type Course = "en" | "de";
type Pair = readonly [Course, string, string];
const guides = ["fa", "en", "de"] as const;
function inspect(
  language: Course,
  response: string,
  supportLanguage: Course | "fa",
) {
  const f = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });
  expect(f.verdict).toBe("not_assessed");
  expect(f.response).toBe(response);
  return f;
}
// The draft and its independently written correction must remain distinct.
// A known correction can be taught without grading the learner's prose.
const pairs: readonly Pair[] = [
  // The recorded first pass stays separate. Exercise each new pattern on parallel sentences.
  [
    "en",
    "The meeting finished late. My neighbour suggested to send another message before I left the office.",
    "The meeting finished late. My neighbour suggested sending another message before I left the office.",
  ],
  [
    "en",
    "I needed a receipt, but the assistant didn't gave me one.",
    "I needed a receipt, but the assistant didn't give me one.",
  ],
  [
    "en",
    "Can you tell me what time does the last ferry leave on Saturdays?",
    "Can you tell me what time the last ferry leaves on Saturdays?",
  ],
  [
    "en",
    "I have been working here since almost three years and still enjoy the job.",
    "I have been working here for almost three years and still enjoy the job.",
  ],
  [
    "en",
    "The driver asked the passengers stay in their seats until the bus stopped.",
    "The driver asked the passengers to stay in their seats until the bus stopped.",
  ],
  [
    "en",
    "We would have caught the bus if I had remember to check the timetable.",
    "We would have caught the bus if I had remembered to check the timetable.",
  ],
  [
    "en",
    "The latest figures suggest that fewer households are moving. The cost of renting a flat have risen again.",
    "The latest figures suggest that fewer households are moving. The cost of renting a flat has risen again.",
  ],
  [
    "en",
    "The two researchers who collected the data was unaware of the change in policy.",
    "The two researchers who collected the data were unaware of the change in policy.",
  ],
  [
    "en",
    "If the goods had been deliver before noon, our customers would have received them yesterday.",
    "If the goods had been delivered before noon, our customers would have received them yesterday.",
  ],
  [
    "en",
    "We are still looking forward to hear how the jury reached its decision.",
    "We are still looking forward to hearing how the jury reached its decision.",
  ],
  [
    "en",
    "The director denied to have known about the payment.",
    "The director denied having known about the payment.",
  ],
  [
    "en",
    "Only when the original files were released the extent of the damage became clear.",
    "Only when the original files were released did the extent of the damage become clear.",
  ],
  [
    "en",
    "What surprised me most were that nobody objected to the proposal.",
    "What surprised me most was that nobody objected to the proposal.",
  ],
  [
    "en",
    "I cannot recall where did I leave the application, although I remember signing it.",
    "I cannot recall where I left the application, although I remember signing it.",
  ],
  [
    "en",
    "The extent to which these findings apply beyond the study population remain uncertain.",
    "The extent to which these findings apply beyond the study population remains uncertain.",
  ],
  [
    "en",
    "Had the implications been explain from the outset, I would never have signed the waiver.",
    "Had the implications been explained from the outset, I would never have signed the waiver.",
  ],
  [
    "en",
    "In a paper publishing last year, the authors concede that the sample was unrepresentative.",
    "In a paper published last year, the authors concede that the sample was unrepresentative.",
  ],
  [
    "en",
    "The information on which these projections are based have since been called into question.",
    "The information on which these projections are based has since been called into question.",
  ],
  [
    "en",
    "No sooner had the committee approved the budget when fresh evidence emerged.",
    "No sooner had the committee approved the budget than fresh evidence emerged.",
  ],
  [
    "en",
    "It is the assumptions underlying the estimate that requires closer scrutiny.",
    "It is the assumptions underlying the estimate that require closer scrutiny.",
  ],
  [
    "en",
    "The report stops short of to recommend a ban, despite widespread support for one.",
    "The report stops short of recommending a ban, despite widespread support for one.",
  ],
  [
    "en",
    "The results are inconclusive. The authors should have drew a clearer distinction between association and causation.",
    "The results are inconclusive. The authors should have drawn a clearer distinction between association and causation.",
  ],
  [
    "de",
    "Ich habe einen Platz reserviert, weil ich morgen früh nach Köln fahren muss. Leider hat mich das Reisebüro noch nicht angeruft.",
    "Ich habe einen Platz reserviert, weil ich morgen früh nach Köln fahren muss. Leider hat mich das Reisebüro noch nicht angerufen.",
  ],
  [
    "de",
    "Die Kollegin wollte wissen, wann fängt die Besprechung an.",
    "Die Kollegin wollte wissen, wann die Besprechung anfängt.",
  ],
  [
    "de",
    "Wir warten seit zwei Wochen auf der Bestätigung.",
    "Wir warten seit zwei Wochen auf die Bestätigung.",
  ],
  [
    "de",
    "Als wir am Bahnhof ankamen, hatte der letzte Zug schon abgefahren.",
    "Als wir am Bahnhof ankamen, war der letzte Zug schon abgefahren.",
  ],
  [
    "de",
    "Obwohl es stark hat geregnet, sind wir zu Fuß nach Hause gegangen.",
    "Obwohl es stark geregnet hat, sind wir zu Fuß nach Hause gegangen.",
  ],
  [
    "de",
    "Meine Tochter hat mich gebeten, die Fahrkarten rechtzeitig kaufen.",
    "Meine Tochter hat mich gebeten, die Fahrkarten rechtzeitig zu kaufen.",
  ],
  [
    "de",
    "Ich suche eine Wohnung, das in der Nähe meiner Arbeitsstelle liegt.",
    "Ich suche eine Wohnung, die in der Nähe meiner Arbeitsstelle liegt.",
  ],
  [
    "de",
    "Wir hatten nur wenig Zeit. Trotzdem hätten wir die Nachbarn noch informieren gekonnt.",
    "Wir hatten nur wenig Zeit. Trotzdem hätten wir die Nachbarn noch informieren können.",
  ],
  [
    "de",
    "Die Zahl der offenen Stellen sind im letzten Quartal deutlich gesunken.",
    "Die Zahl der offenen Stellen ist im letzten Quartal deutlich gesunken.",
  ],
  [
    "de",
    "Der Vorsitzende erklärte, er habe die Unterlagen bereits an die Behörde weitergegebt.",
    "Der Vorsitzende erklärte, er habe die Unterlagen bereits an die Behörde weitergegeben.",
  ],
  [
    "de",
    "Die Anwältin bestätigte, dass die erforderlichen Nachweise gestern eingereicht wurde.",
    "Die Anwältin bestätigte, dass die erforderlichen Nachweise gestern eingereicht wurden.",
  ],
  [
    "de",
    "Die Entscheidung hängt davon ab, ob alle Beteiligten dem Entwurf zustimmen. Ich rechne mit eine knappen Mehrheit.",
    "Die Entscheidung hängt davon ab, ob alle Beteiligten dem Entwurf zustimmen. Ich rechne mit einer knappen Mehrheit.",
  ],
  [
    "de",
    "Hätte ich rechtzeitig Bescheid gewusst, werde ich die Reise abgesagt.",
    "Hätte ich rechtzeitig Bescheid gewusst, hätte ich die Reise abgesagt.",
  ],
  [
    "de",
    "Die Verträge hätte vor der Unterzeichnung sorgfältiger geprüft werden müssen.",
    "Die Verträge hätten vor der Unterzeichnung sorgfältiger geprüft werden müssen.",
  ],
  [
    "de",
    "Die Studierenden wurden gebeten, ihre Arbeiten elektronisch einreichen.",
    "Die Studierenden wurden gebeten, ihre Arbeiten elektronisch einzureichen.",
  ],
  [
    "de",
    "Die Annahme, auf der sich die gesamte Argumentation stützt, ist bislang nicht belegt.",
    "Die Annahme, auf die sich die gesamte Argumentation stützt, ist bislang nicht belegt.",
  ],
  [
    "de",
    "Hätte man die Risiken früher erkannt, hätte sich die Verzögerung vermeiden gelassen.",
    "Hätte man die Risiken früher erkannt, hätte sich die Verzögerung vermeiden lassen.",
  ],
  [
    "de",
    "Die Feststellung, dass beide Berichte auf denselben Quellen beruhen, werfen weitere Fragen auf.",
    "Die Feststellung, dass beide Berichte auf denselben Quellen beruhen, wirft weitere Fragen auf.",
  ],
  [
    "de",
    "Der Ausschuss konnte nicht klären, wie viele Personen tatsächlich betroffen war.",
    "Der Ausschuss konnte nicht klären, wie viele Personen tatsächlich betroffen waren.",
  ],
  [
    "de",
    "Der Sprecher betonte, die Entscheidung sei unabhängig von der Wahl getroffen geworden.",
    "Der Sprecher betonte, die Entscheidung sei unabhängig von der Wahl getroffen worden.",
  ],
  [
    "de",
    "Das Gutachten, dessen Schlussfolgerungen heftig umstritten sind, wurden um einen Anhang ergänzt.",
    "Das Gutachten, dessen Schlussfolgerungen heftig umstritten sind, wurde um einen Anhang ergänzt.",
  ],
  [
    "de",
    "In ihrem Beitrag weist die Autorin darauf hin, dass sich die Befunde nur bedingt auf andere Regionen übertragen lässt.",
    "In ihrem Beitrag weist die Autorin darauf hin, dass sich die Befunde nur bedingt auf andere Regionen übertragen lassen.",
  ],
  [
    "en",
    "Could you tell us when does the next train arrive?",
    "Could you tell us when the next train arrives?",
  ],
  [
    "en",
    "Do you know what time does the first bus leave tomorrow morning?",
    "Do you know what time the first bus leaves tomorrow morning?",
  ],
  [
    "en",
    "We have lived in this neighbourhood since nearly ten years.",
    "We have lived in this neighbourhood for nearly ten years.",
  ],
  [
    "en",
    "They have been waiting since two hours.",
    "They have been waiting for two hours.",
  ],
  [
    "en",
    "I have been studying German since more than a year.",
    "I have been studying German for more than a year.",
  ],
  [
    "en",
    "She has been working abroad since about six months.",
    "She has been working abroad for about six months.",
  ],
  [
    "en",
    "The guide asked the visitors wait by the entrance.",
    "The guide asked the visitors to wait by the entrance.",
  ],
  [
    "en",
    "The nurse asked the patients remain in the waiting room.",
    "The nurse asked the patients to remain in the waiting room.",
  ],
  [
    "en",
    "If you had remember to bring the key, we wouldn't be locked out.",
    "If you had remembered to bring the key, we wouldn't be locked out.",
  ],
  [
    "en",
    "They would have arrived much earlier if they had agree to meet at the station.",
    "They would have arrived much earlier if they had agreed to meet at the station.",
  ],
  [
    "en",
    "The cost of maintaining a building have increased significantly.",
    "The cost of maintaining a building has increased significantly.",
  ],
  [
    "en",
    "The price of buying a house have doubled.",
    "The price of buying a house has doubled.",
  ],
  [
    "en",
    "The three journalists who reviewed the files was invited to the hearing.",
    "The three journalists who reviewed the files were invited to the hearing.",
  ],
  [
    "en",
    "The two participants who designed the experiment is available for comment.",
    "The two participants who designed the experiment are available for comment.",
  ],
  [
    "en",
    "I am really looking forward to meet the new team.",
    "I am really looking forward to meeting the new team.",
  ],
  [
    "en",
    "They look forward to work with us again.",
    "They look forward to working with us again.",
  ],
  [
    "en",
    "We look forward to receive your comments.",
    "We look forward to receiving your comments.",
  ],
  [
    "en",
    "Only when the final report was published the scale of the problem became apparent.",
    "Only when the final report was published did the scale of the problem become apparent.",
  ],
  [
    "en",
    "What surprised us most were that everyone agreed.",
    "What surprised us most was that everyone agreed.",
  ],
  [
    "en",
    "What matters are that the data can be verified.",
    "What matters is that the data can be verified.",
  ],
  [
    "en",
    "I can't remember where did she put the keys.",
    "I can't remember where she put the keys.",
  ],
  [
    "en",
    "We cannot recall when did he send the letter.",
    "We cannot recall when he sent the letter.",
  ],
  [
    "en",
    "The extent to which the findings apply to other groups remain unclear.",
    "The extent to which the findings apply to other groups remains unclear.",
  ],
  [
    "en",
    "Had the risks been describe in advance, we would have reconsidered.",
    "Had the risks been described in advance, we would have reconsidered.",
  ],
  [
    "en",
    "Had the consequences been explain more clearly, she might have acted differently.",
    "Had the consequences been explained more clearly, she might have acted differently.",
  ],
  [
    "en",
    "In an article publishing earlier this year, the researchers describe their method.",
    "In an article published earlier this year, the researchers describe their method.",
  ],
  [
    "en",
    "The evidence on which these claims are based have been disputed.",
    "The evidence on which these claims are based has been disputed.",
  ],
  [
    "en",
    "No sooner had we reached the station when the train left.",
    "No sooner had we reached the station than the train left.",
  ],
  [
    "en",
    "No sooner had the ink dried on the contract when a dispute arose.",
    "No sooner had the ink dried on the contract than a dispute arose.",
  ],
  [
    "en",
    "It is the factors underlying the decision that matters most.",
    "It is the factors underlying the decision that matter most.",
  ],
  [
    "en",
    "The committee stopped short of to endorse the proposal.",
    "The committee stopped short of endorsing the proposal.",
  ],
  [
    "en",
    "She stopped short of to accuse him of dishonesty.",
    "She stopped short of accusing him of dishonesty.",
  ],
  [
    "de",
    "Ich möchte wissen, wann fährt der nächste Zug ab.",
    "Ich möchte wissen, wann der nächste Zug abfährt.",
  ],
  [
    "de",
    "Sie fragte mich, wann kommt der Bus an.",
    "Sie fragte mich, wann der Bus ankommt.",
  ],
  [
    "de",
    "Kannst du mir sagen, wann hört der Unterricht auf?",
    "Kannst du mir sagen, wann der Unterricht aufhört?",
  ],
  [
    "de",
    "Sie warten schon lange auf der Antwort.",
    "Sie warten schon lange auf die Antwort.",
  ],
  [
    "de",
    "Ich warte noch auf der Rechnung.",
    "Ich warte noch auf die Rechnung.",
  ],
  [
    "de",
    "Als ich am Bahnsteig ankam, hatte der Zug bereits abgefahren.",
    "Als ich am Bahnsteig ankam, war der Zug bereits abgefahren.",
  ],
  [
    "de",
    "Als wir ankamen, hatte der Bus schon losgefahren.",
    "Als wir ankamen, war der Bus schon losgefahren.",
  ],
  [
    "de",
    "Obwohl es den ganzen Tag hat geschneit, war die Straße frei.",
    "Obwohl es den ganzen Tag geschneit hat, war die Straße frei.",
  ],
  [
    "de",
    "Weil es gestern hat geregnet, sind wir zu Hause geblieben.",
    "Weil es gestern geregnet hat, sind wir zu Hause geblieben.",
  ],
  [
    "de",
    "Wir suchen eine Schule, das in der Nähe des Bahnhofs liegt.",
    "Wir suchen eine Schule, die in der Nähe des Bahnhofs liegt.",
  ],
  [
    "de",
    "Er hat eine Stelle gefunden, das gut zu ihm passt.",
    "Er hat eine Stelle gefunden, die gut zu ihm passt.",
  ],
  [
    "de",
    "Die Anzahl der freien Plätze haben sich verdoppelt.",
    "Die Anzahl der freien Plätze hat sich verdoppelt.",
  ],
  [
    "de",
    "Die Zahl der eingegangenen Bewerbungen sind gestiegen.",
    "Die Zahl der eingegangenen Bewerbungen ist gestiegen.",
  ],
  [
    "de",
    "Wir wissen, dass die benötigten Bescheinigungen rechtzeitig vorgelegt wurde.",
    "Wir wissen, dass die benötigten Bescheinigungen rechtzeitig vorgelegt wurden.",
  ],
  [
    "de",
    "Sie fragte, ob die erforderlichen Nachweise bereits geprüft wird.",
    "Sie fragte, ob die erforderlichen Nachweise bereits geprüft werden.",
  ],
  [
    "de",
    "Wir rechnen mit eine deutlichen Verbesserung.",
    "Wir rechnen mit einer deutlichen Verbesserung.",
  ],
  [
    "de",
    "Ich rechne mit eine längeren Wartezeit.",
    "Ich rechne mit einer längeren Wartezeit.",
  ],
  [
    "de",
    "Hätte ich davon gewusst, werde ich den Antrag zurückgezogen.",
    "Hätte ich davon gewusst, hätte ich den Antrag zurückgezogen.",
  ],
  [
    "de",
    "Hätten wir früher davon erfahren, werden wir die Sitzung verschoben.",
    "Hätten wir früher davon erfahren, hätten wir die Sitzung verschoben.",
  ],
  [
    "de",
    "Die Berichte hätte vor der Sitzung genauer geprüft werden sollen.",
    "Die Berichte hätten vor der Sitzung genauer geprüft werden sollen.",
  ],
  [
    "de",
    "Die Anträge hätte vor der Abstimmung geprüft werden müssen.",
    "Die Anträge hätten vor der Abstimmung geprüft werden müssen.",
  ],
  [
    "de",
    "Die Teilnehmer wurden gebeten, ihre Unterlagen rechtzeitig abgeben.",
    "Die Teilnehmer wurden gebeten, ihre Unterlagen rechtzeitig abzugeben.",
  ],
  [
    "de",
    "Die Gäste wurden gebeten, ihre Ausweise am Eingang vorzeigen.",
    "Die Gäste wurden gebeten, ihre Ausweise am Eingang vorzuzeigen.",
  ],
  [
    "de",
    "Hätte man rechtzeitig gehandelt, hätte sich der Fehler verhindern gelassen.",
    "Hätte man rechtzeitig gehandelt, hätte sich der Fehler verhindern lassen.",
  ],
  [
    "de",
    "Die Feststellung, dass beide Ansätze auf denselben Annahmen beruhen, haben uns überrascht.",
    "Die Feststellung, dass beide Ansätze auf denselben Annahmen beruhen, hat uns überrascht.",
  ],
  [
    "de",
    "Die Tatsache, dass mehrere Staaten die Vereinbarung ablehnen, werfen Fragen auf.",
    "Die Tatsache, dass mehrere Staaten die Vereinbarung ablehnen, wirft Fragen auf.",
  ],
  [
    "de",
    "Es blieb unklar, wie viele Menschen unmittelbar betroffen war.",
    "Es blieb unklar, wie viele Menschen unmittelbar betroffen waren.",
  ],
  [
    "de",
    "Niemand wusste, wie viele Anträge noch offen ist.",
    "Niemand wusste, wie viele Anträge noch offen sind.",
  ],
  [
    "de",
    "Der Bericht, dessen Ergebnisse umstritten sind, wurden zurückgezogen.",
    "Der Bericht, dessen Ergebnisse umstritten sind, wurde zurückgezogen.",
  ],
  [
    "de",
    "Die Studie, deren Ergebnisse noch geprüft werden, wurden zurückgezogen.",
    "Die Studie, deren Ergebnisse noch geprüft werden, wurde zurückgezogen.",
  ],
  [
    "de",
    "Es ist unklar, ob sich die Ergebnisse auf andere Länder übertragen lässt.",
    "Es ist unklar, ob sich die Ergebnisse auf andere Länder übertragen lassen.",
  ],
  [
    "de",
    "Sie betonte, dass sich die Daten nur schwer vergleichen lässt.",
    "Sie betonte, dass sich die Daten nur schwer vergleichen lassen.",
  ],
  // Contrast the real grammar repair with the changed claims in tutor tests.
  ["en", "They didn't payed the bill.", "They didn't pay the bill."],
  ["en", "I didn’t even buyed the ticket.", "I didn’t even buy the ticket."],
  [
    "en",
    "My cousin did not leaved until midnight.",
    "My cousin did not leave until midnight.",
  ],
  ["en", "I didn't eated the last biscuit.", "I didn't eat the last biscuit."],
  ["en", "We didn't maked a reservation.", "We didn't make a reservation."],
  [
    "en",
    "My parents didn't goed to the show.",
    "My parents didn't go to the show.",
  ],
  [
    "en",
    "The editor suggested to remove a paragraph.",
    "The editor suggested removing a paragraph.",
  ],
  [
    "en",
    "My teacher suggested to rewrite the final paragraph.",
    "My teacher suggested rewriting the final paragraph.",
  ],
  [
    "en",
    "They suggested to send another invitation.",
    "They suggested sending another invitation.",
  ],
  ["en", "The customer have lost his bag.", "The customer has lost his bag."],
  [
    "en",
    "The passenger have already paid for the ticket.",
    "The passenger has already paid for the ticket.",
  ],
  [
    "en",
    "A guest have left a jacket in the hall.",
    "A guest has left a jacket in the hall.",
  ],
  [
    "en",
    "My colleague have submitted the report.",
    "My colleague has submitted the report.",
  ],
  [
    "en",
    "The journalist have received our reply.",
    "The journalist has received our reply.",
  ],
  [
    "en",
    "The author have recently written a new introduction.",
    "The author has recently written a new introduction.",
  ],
  ["de", "Mein Vater hat mich angeruft.", "Mein Vater hat mich angerufen."],
  [
    "de",
    "Die Mitarbeiterin hat mich gestern zurückgeruft.",
    "Die Mitarbeiterin hat mich gestern zurückgerufen.",
  ],
  [
    "de",
    "Ich weiß, dass sie mich gestern angeruft hat.",
    "Ich weiß, dass sie mich gestern angerufen hat.",
  ],
  ["de", "Hast du dort schon angeruft?", "Hast du dort schon angerufen?"],
  [
    "de",
    "Wir hatten die Daten am Morgen abgeruft.",
    "Wir hatten die Daten am Morgen abgerufen.",
  ],
  ["de", "Er habe das Geld bezahlte.", "Er habe das Geld bezahlt."],
  [
    "de",
    "Die Kundin erklärte, sie habe die Rechnung schon bezahlte.",
    "Die Kundin erklärte, sie habe die Rechnung schon bezahlt.",
  ],
  [
    "de",
    "Ich habe den Beitrag gestern bezahlte.",
    "Ich habe den Beitrag gestern bezahlt.",
  ],
  [
    "de",
    "Meine Schwester hat die Miete bereits bezahlte.",
    "Meine Schwester hat die Miete bereits bezahlt.",
  ],
  [
    "de",
    "Er sagte, er habe die Bestellung rechtzeitig bezahlte.",
    "Er sagte, er habe die Bestellung rechtzeitig bezahlt.",
  ],
  // A comparative of manner asks how the action should have been performed.
  [
    "de",
    "Die Ergebnisse hätten sorgfältiger geprüft geworden müssen.",
    "Die Ergebnisse hätten sorgfältiger geprüft werden müssen.",
  ],
  // A strong participle can have a different vowel in the tutor summary.
  // Accept its real lexical family without allowing a different action.
  [
    "en",
    "By the time I reached the counter, the last tickets had already been sell to another family.",
    "By the time I reached the counter, the last tickets had already been sold to another family.",
  ],
  [
    "en",
    "I still have a headache. My flatmate says I should have drank more water before the race.",
    "I still have a headache. My flatmate says I should have drunk more water before the race.",
  ],
  // First-run misses and structural variations now serve as regressions.
  // Never reuse them as a new independent estimate of correction accuracy.
  [
    "en",
    "I didn't hear the announcement. If I had ask someone at the gate, I might have take a different flight.",
    "I didn't hear the announcement. If I had asked someone at the gate, I might have taken a different flight.",
  ],
  [
    "en",
    "We arrived at half past six. The receptionist asked me fill in a short form before taking a seat.",
    "We arrived at half past six. The receptionist asked me to fill in a short form before taking a seat.",
  ],
  [
    "en",
    "A neighbour lent us her ladder, so we ended up to repair the roof ourselves.",
    "A neighbour lent us her ladder, so we ended up repairing the roof ourselves.",
  ],
  [
    "en",
    "I have been looking forward to hear about the trip since March.",
    "I have been looking forward to hearing about the trip since March.",
  ],
  [
    "en",
    "When I opened the parcel, I noticed that one of the cups were broken.",
    "When I opened the parcel, I noticed that one of the cups was broken.",
  ],
  [
    "en",
    "Even though the class was crowded, the tutor encouraged everyone ask questions.",
    "Even though the class was crowded, the tutor encouraged everyone to ask questions.",
  ],
  [
    "en",
    "The new timetable saved us half an hour. It also made it easier for meet friends after work.",
    "The new timetable saved us half an hour. It also made it easier to meet friends after work.",
  ],
  [
    "en",
    "The minutes are misleading. The chair never promised that the budget would be increase by 12 percent.",
    "The minutes are misleading. The chair never promised that the budget would be increased by 12 percent.",
  ],
  [
    "en",
    "Whether the grant will be sufficient depend on the cost of equipment.",
    "Whether the grant will be sufficient depends on the cost of equipment.",
  ],
  [
    "en",
    "Her decision to withdraw was unexpected. She denied to have disclosed the names of any witnesses.",
    "Her decision to withdraw was unexpected. She denied having disclosed the names of any witnesses.",
  ],
  [
    "en",
    "The reviewers recommended to remove a chart that could give readers the wrong impression.",
    "The reviewers recommended removing a chart that could give readers the wrong impression.",
  ],
  [
    "en",
    "The dates were confirmed by email. What the organisers failed to mention were that entry would cost an additional £15.",
    "The dates were confirmed by email. What the organisers failed to mention was that entry would cost an additional £15.",
  ],
  [
    "en",
    "The analyst could not say to what extent did the survey represent younger residents.",
    "The analyst could not say to what extent the survey represented younger residents.",
  ],
  [
    "en",
    "Had the committee chose a shorter observation period, it might have draw a substantially different conclusion.",
    "Had the committee chosen a shorter observation period, it might have drawn a substantially different conclusion.",
  ],
  [
    "en",
    "Although the commission published a summary in June, the evidence on which the recommendation rests have never been disclosed.",
    "Although the commission published a summary in June, the evidence on which the recommendation rests has never been disclosed.",
  ],
  [
    "en",
    "Only when the original records were made available the discrepancies became apparent.",
    "Only when the original records were made available did the discrepancies become apparent.",
  ],
  [
    "en",
    "We have no reason to infer causation. The claim that the two effects are independent remain unsubstantiated.",
    "We have no reason to infer causation. The claim that the two effects are independent remains unsubstantiated.",
  ],
  [
    "en",
    "A closer reading suggests that the passages on which both critics rely was written after the first edition appeared.",
    "A closer reading suggests that the passages on which both critics rely were written after the first edition appeared.",
  ],
  [
    "en",
    "The paper relies on a single interview. No sooner had the author began to justify the figures than a second discrepancy emerged.",
    "The paper relies on a single interview. No sooner had the author begun to justify the figures than a second discrepancy emerged.",
  ],
  [
    "de",
    "Wir wollten etwas Geld sparen. Deshalb haben wir beschlossen, die Fahrkarten schon heute kaufen.",
    "Wir wollten etwas Geld sparen. Deshalb haben wir beschlossen, die Fahrkarten schon heute zu kaufen.",
  ],
  [
    "de",
    "Ich habe eine Nachbarin, mit die ich oft über unseren Garten spreche.",
    "Ich habe eine Nachbarin, mit der ich oft über unseren Garten spreche.",
  ],
  [
    "de",
    "Mir wurde der falsche Preis berechnet. Zum Glück hat die Verkäuferin den Fehler gleich erkennt.",
    "Mir wurde der falsche Preis berechnet. Zum Glück hat die Verkäuferin den Fehler gleich erkannt.",
  ],
  [
    "de",
    "Die beiden Gäste sagten, dass sie erst nach Mitternacht sind zurückgekommen.",
    "Die beiden Gäste sagten, dass sie erst nach Mitternacht zurückgekommen sind.",
  ],
  [
    "de",
    "Die Behörde befasste sich zu wenig mit die möglichen Auswirkungen der geplanten Reform.",
    "Die Behörde befasste sich zu wenig mit den möglichen Auswirkungen der geplanten Reform.",
  ],
  [
    "de",
    "Der Anbieter hätte uns früher informieren gemusst. Dann hätten wir die Buchung noch ändern können.",
    "Der Anbieter hätte uns früher informieren müssen. Dann hätten wir die Buchung noch ändern können.",
  ],
  [
    "de",
    "Die Frage lässt sich mit den vorliegenden Informationen nicht eindeutig beantwortet.",
    "Die Frage lässt sich mit den vorliegenden Informationen nicht eindeutig beantworten.",
  ],
  [
    "de",
    "Der Antrag wurde abgelehnt, weil die erforderlichen Unterlagen nicht rechtzeitig eingereicht wurde.",
    "Der Antrag wurde abgelehnt, weil die erforderlichen Unterlagen nicht rechtzeitig eingereicht wurden.",
  ],
  [
    "de",
    "Es wäre hilfreich zu erfahren, wie viele Studierende arbeiten neben dem Studium.",
    "Es wäre hilfreich zu erfahren, wie viele Studierende neben dem Studium arbeiten.",
  ],
  [
    "de",
    "Die Stellungnahme bezieht sich auf ein Urteil, dass erst vor wenigen Tagen veröffentlicht wurde.",
    "Die Stellungnahme bezieht sich auf ein Urteil, das erst vor wenigen Tagen veröffentlicht wurde.",
  ],
  [
    "de",
    "Die Höhe der zusätzlichen Gebühren wurden erst nach der Anmeldung bekannt gegeben.",
    "Die Höhe der zusätzlichen Gebühren wurde erst nach der Anmeldung bekannt gegeben.",
  ],
  [
    "de",
    "Die Daten hätte vor der Veröffentlichung gründlicher geprüft werden müssen.",
    "Die Daten hätten vor der Veröffentlichung gründlicher geprüft werden müssen.",
  ],
  [
    "de",
    "Ohne die Unterstützung der Gemeinden hätte der Versuch vermutlich gescheitert.",
    "Ohne die Unterstützung der Gemeinden wäre der Versuch vermutlich gescheitert.",
  ],
  [
    "de",
    "Die Anzahl der Personen, die an beiden Erhebungen teilnahmen, sind im Bericht nicht angegeben.",
    "Die Anzahl der Personen, die an beiden Erhebungen teilnahmen, ist im Bericht nicht angegeben.",
  ],
  [
    "de",
    "Es ist keineswegs ausgeschlossen, dass sich die Annahmen später als falsch erweist.",
    "Es ist keineswegs ausgeschlossen, dass sich die Annahmen später als falsch erweisen.",
  ],
  [
    "en",
    "The attendant asked us fill out a form before the interview.",
    "The attendant asked us to fill out a form before the interview.",
  ],
  [
    "en",
    "She encouraged the students ask questions after the lecture.",
    "She encouraged the students to ask questions after the lecture.",
  ],
  [
    "en",
    "We ended up to wash the car together.",
    "We ended up washing the car together.",
  ],
  [
    "en",
    "The chef was ill, so they ended up to cook dinner themselves.",
    "The chef was ill, so they ended up cooking dinner themselves.",
  ],
  [
    "en",
    "I look forward to hear from you soon.",
    "I look forward to hearing from you soon.",
  ],
  [
    "en",
    "She is looking forward to meet her new colleagues.",
    "She is looking forward to meeting her new colleagues.",
  ],
  [
    "en",
    "I thought that one of the windows were broken.",
    "I thought that one of the windows was broken.",
  ],
  [
    "en",
    "One of my friends have just moved abroad.",
    "One of my friends has just moved abroad.",
  ],
  [
    "en",
    "I would had asked someone if I had know about the closure.",
    "I would have asked someone if I had known about the closure.",
  ],
  [
    "en",
    "That shortcut made it easier for get home.",
    "That shortcut made it easier to get home.",
  ],
  [
    "en",
    "He denied to have seen the missing documents.",
    "He denied having seen the missing documents.",
  ],
  [
    "en",
    "The instructions said that the price would be reduce by 15 percent.",
    "The instructions said that the price would be reduced by 15 percent.",
  ],
  [
    "en",
    "If she had tell someone about the problem, I could have helped.",
    "If she had told someone about the problem, I could have helped.",
  ],
  [
    "en",
    "The fee will be increase by 5 euros at the start of the year.",
    "The fee will be increased by 5 euros at the start of the year.",
  ],
  [
    "en",
    "Whether the funding will be enough remain unclear.",
    "Whether the funding will be enough remains unclear.",
  ],
  [
    "en",
    "Whether the new rules will work depend on your support.",
    "Whether the new rules will work depends on your support.",
  ],
  [
    "en",
    "The editors recommended to rewrite the introduction.",
    "The editors recommended rewriting the introduction.",
  ],
  [
    "en",
    "The panel recommended to check the figures again.",
    "The panel recommended checking the figures again.",
  ],
  [
    "en",
    "What the speaker failed to mention were that admission was free.",
    "What the speaker failed to mention was that admission was free.",
  ],
  [
    "en",
    "It was unclear to what extent did the review address these concerns.",
    "It was unclear to what extent the review addressed these concerns.",
  ],
  [
    "en",
    "We cannot tell to what extent did the changes affect local residents.",
    "We cannot tell to what extent the changes affected local residents.",
  ],
  [
    "en",
    "Had the board chose a more expensive option, the project would have failed.",
    "Had the board chosen a more expensive option, the project would have failed.",
  ],
  [
    "en",
    "Had I chose a different time, the manager might have agreed.",
    "Had I chosen a different time, the manager might have agreed.",
  ],
  [
    "en",
    "The evidence on which the claim rests have not been published.",
    "The evidence on which the claim rests has not been published.",
  ],
  [
    "en",
    "The reports on which both authors rely was never made public.",
    "The reports on which both authors rely were never made public.",
  ],
  [
    "en",
    "The assertion that these changes are necessary remain unproven.",
    "The assertion that these changes are necessary remains unproven.",
  ],
  [
    "en",
    "It was only a draft. The assumption that the figures are accurate remain untested.",
    "It was only a draft. The assumption that the figures are accurate remains untested.",
  ],
  [
    "en",
    "Only when the results were published the errors became obvious.",
    "Only when the results were published did the errors become obvious.",
  ],
  [
    "en",
    "Only when the documents were released the truth became clear.",
    "Only when the documents were released did the truth become clear.",
  ],
  [
    "en",
    "No sooner had the minister began to answer the question than the lights went out.",
    "No sooner had the minister begun to answer the question than the lights went out.",
  ],
  [
    "en",
    "No sooner had she began to explain the procedure than she was interrupted.",
    "No sooner had she begun to explain the procedure than she was interrupted.",
  ],
  [
    "de",
    "Die Gäste haben beschlossen, das Haus schon morgen besichtigen.",
    "Die Gäste haben beschlossen, das Haus schon morgen zu besichtigen.",
  ],
  [
    "de",
    "Das ist eine Kollegin, mit die ich oft telefoniere.",
    "Das ist eine Kollegin, mit der ich oft telefoniere.",
  ],
  [
    "de",
    "Er hat einen Freund, mit den er täglich spricht.",
    "Er hat einen Freund, mit dem er täglich spricht.",
  ],
  [
    "de",
    "Die Verkäuferin hat das Problem sofort erkennt.",
    "Die Verkäuferin hat das Problem sofort erkannt.",
  ],
  [
    "de",
    "Zum Glück hat der Fahrer die Gefahr noch rechtzeitig erkennt.",
    "Zum Glück hat der Fahrer die Gefahr noch rechtzeitig erkannt.",
  ],
  [
    "de",
    "Sie sagte, dass der Bus zu spät ist angekommen.",
    "Sie sagte, dass der Bus zu spät angekommen ist.",
  ],
  [
    "de",
    "Wir haben gehört, dass die beiden erst gestern sind abgereist.",
    "Wir haben gehört, dass die beiden erst gestern abgereist sind.",
  ],
  [
    "de",
    "Der Fahrer hätte euch rechtzeitig warnen gemusst.",
    "Der Fahrer hätte euch rechtzeitig warnen müssen.",
  ],
  [
    "de",
    "Meine Kollegin hätte uns vorher anrufen gekönnt.",
    "Meine Kollegin hätte uns vorher anrufen können.",
  ],
  [
    "de",
    "Wie schade! Ohne deine Hilfe hätte der Plan gescheitert.",
    "Wie schade! Ohne deine Hilfe wäre der Plan gescheitert.",
  ],
  [
    "de",
    "Der Ausschuss befasste sich mit die langfristigen Folgen der neuen Regelung.",
    "Der Ausschuss befasste sich mit den langfristigen Folgen der neuen Regelung.",
  ],
  [
    "de",
    "Wir müssen uns mit die sozialen Folgen des geplanten Gesetzes befassen.",
    "Wir müssen uns mit den sozialen Folgen des geplanten Gesetzes befassen.",
  ],
  [
    "de",
    "Die Behauptung lässt sich mit den verfügbaren Daten nicht eindeutig belegt.",
    "Die Behauptung lässt sich mit den verfügbaren Daten nicht eindeutig belegen.",
  ],
  [
    "de",
    "Die Frage lässt sich derzeit nicht abschließend beantwortet.",
    "Die Frage lässt sich derzeit nicht abschließend beantworten.",
  ],
  [
    "de",
    "Der Prozess wurde verzögert, weil die Unterlagen erst gestern vorgelegt wurde.",
    "Der Prozess wurde verzögert, weil die Unterlagen erst gestern vorgelegt wurden.",
  ],
  [
    "de",
    "Wir hoffen, dass die nötigen Dokumente bereits geprüft wurde.",
    "Wir hoffen, dass die nötigen Dokumente bereits geprüft wurden.",
  ],
  [
    "de",
    "Ich möchte wissen, wie viele Studierende arbeiten neben dem Studium.",
    "Ich möchte wissen, wie viele Studierende neben dem Studium arbeiten.",
  ],
  [
    "de",
    "Die Untersuchung zeigt, wie viele Studierende arbeiten am Wochenende.",
    "Die Untersuchung zeigt, wie viele Studierende am Wochenende arbeiten.",
  ],
  [
    "de",
    "Wir sprachen über ein Foto, dass im Sommer veröffentlicht wurde.",
    "Wir sprachen über ein Foto, das im Sommer veröffentlicht wurde.",
  ],
  [
    "de",
    "Es geht um das Gesetz, dass im letzten Jahr verabschiedet wurde.",
    "Es geht um das Gesetz, das im letzten Jahr verabschiedet wurde.",
  ],
  [
    "de",
    "Die Höhe der Kosten wurden erst gestern bekannt gegeben.",
    "Die Höhe der Kosten wurde erst gestern bekannt gegeben.",
  ],
  [
    "de",
    "Die Unterlagen hätte vor der Sitzung überprüft werden müssen.",
    "Die Unterlagen hätten vor der Sitzung überprüft werden müssen.",
  ],
  [
    "de",
    "Die Ergebnisse hätte vor der Freigabe genauer untersucht werden sollen.",
    "Die Ergebnisse hätten vor der Freigabe genauer untersucht werden sollen.",
  ],
  [
    "de",
    "Die Zahl der Personen, die an der Umfrage teilnahmen, sind nicht bekannt.",
    "Die Zahl der Personen, die an der Umfrage teilnahmen, ist nicht bekannt.",
  ],
  [
    "de",
    "Die Anzahl der Anträge, die fristgerecht eingereicht wurden, werden später veröffentlicht.",
    "Die Anzahl der Anträge, die fristgerecht eingereicht wurden, wird später veröffentlicht.",
  ],
  [
    "de",
    "Es zeigt sich, dass sich die Vermutungen als richtig erweist.",
    "Es zeigt sich, dass sich die Vermutungen als richtig erweisen.",
  ],
  [
    "de",
    "Der Bericht legt nahe, dass sich die Theorie als falsch erweisen.",
    "Der Bericht legt nahe, dass sich die Theorie als falsch erweist.",
  ],
  [
    "de",
    "Ohne die Hilfe der Behörden hätte das Vorhaben wahrscheinlich gescheitert.",
    "Ohne die Hilfe der Behörden wäre das Vorhaben wahrscheinlich gescheitert.",
  ],
  // The earlier transfer sample is now development material. Repeat the
  // missed patterns with different subjects and intervening phrases.
  [
    "en",
    "We were told the clinic had moved. I asked the receptionist where was the new entrance.",
    "We were told the clinic had moved. I asked the receptionist where the new entrance was.",
  ],
  [
    "en",
    "I found the receipt only yesterday. If I had returned the headphones earlier, the shop might have refund my money.",
    "I found the receipt only yesterday. If I had returned the headphones earlier, the shop might have refunded my money.",
  ],
  [
    "en",
    "My flatmate asked me turn the music down because her exam was the next day.",
    "My flatmate asked me to turn the music down because her exam was the next day.",
  ],
  [
    "en",
    "They cancelled the cycling trip when it began to snow. We ended up to spend the afternoon indoors.",
    "They cancelled the cycling trip when it began to snow. We ended up spending the afternoon indoors.",
  ],
  [
    "en",
    "I will be away on business next month. Would you mind to water the plants while I am away?",
    "I will be away on business next month. Would you mind watering the plants while I am away?",
  ],
  [
    "en",
    "I would have welcomed the chance to revise the budget. Had the extra cost been explain in advance, the board might have approved the plan.",
    "I would have welcomed the chance to revise the budget. Had the extra cost been explained in advance, the board might have approved the plan.",
  ],
  [
    "en",
    "The survey captures opinions rather than actual purchases. We cannot yet tell whether are these results representative of the whole country.",
    "The survey captures opinions rather than actual purchases. We cannot yet tell whether these results are representative of the whole country.",
  ],
  [
    "en",
    "The newsroom withdrew the story after discovering that the figures were believed to have altered by a former employee.",
    "The newsroom withdrew the story after discovering that the figures were believed to have been altered by a former employee.",
  ],
  [
    "en",
    "The summary is difficult to interpret. What the committee has failed to explain are why the first figures were omitted.",
    "The summary is difficult to interpret. What the committee has failed to explain is why the first figures were omitted.",
  ],
  [
    "en",
    "As a compromise, we agreed to postpone the vote. Had we chose to proceed, several members would have refuse to participate.",
    "As a compromise, we agreed to postpone the vote. Had we chosen to proceed, several members would have refused to participate.",
  ],
  [
    "en",
    "The supplier refused to cover the cost of the repairs. I would have keep a copy of the receipt if I had know about the warranty.",
    "The supplier refused to cover the cost of the repairs. I would have kept a copy of the receipt if I had known about the warranty.",
  ],
  [
    "en",
    "She wanted the report to sound less personal. She recommended to replace the first paragraph with a brief description of the method.",
    "She wanted the report to sound less personal. She recommended replacing the first paragraph with a brief description of the method.",
  ],
  [
    "en",
    "The article draws on three urban surveys. The extent to which its conclusions can be extended to remote areas remain open to debate.",
    "The article draws on three urban surveys. The extent to which its conclusions can be extended to remote areas remains open to debate.",
  ],
  [
    "en",
    "The incentives may weaken competition. In our view, the short-term benefits outweighs the potential risks only when the market is small.",
    "The incentives may weaken competition. In our view, the short-term benefits outweigh the potential risks only when the market is small.",
  ],
  [
    "en",
    "Although the testimony is internally consistent, the grounds on which the commission rejected the appeal has never been made public.",
    "Although the testimony is internally consistent, the grounds on which the commission rejected the appeal have never been made public.",
  ],
  [
    "en",
    "I hesitate to generalise. A reduction in waiting times does not necessarily mean that the quality of care have improved.",
    "I hesitate to generalise. A reduction in waiting times does not necessarily mean that the quality of care has improved.",
  ],
  [
    "en",
    "The first analysis was based on incomplete records. Had those records been available, the researchers might have draw a different conclusion.",
    "The first analysis was based on incomplete records. Had those records been available, the researchers might have drawn a different conclusion.",
  ],
  [
    "en",
    "The paper assumes that subsidies encourage innovation. It is not clear to what extent does the evidence support that assumption.",
    "The paper assumes that subsidies encourage innovation. It is not clear to what extent the evidence supports that assumption.",
  ],
  [
    "en",
    "The measures were effective in the short term. Whether they will continue to work depend on the durability of public support.",
    "The measures were effective in the short term. Whether they will continue to work depends on the durability of public support.",
  ],
  [
    "de",
    "Ich habe den Termin verpasst. Wenn ich eine halbe Stunde früher losgefahren hätte, wäre ich rechtzeitig angekommen.",
    "Ich habe den Termin verpasst. Wenn ich eine halbe Stunde früher losgefahren wäre, wäre ich rechtzeitig angekommen.",
  ],
  [
    "de",
    "Wir haben die Rechnung noch einmal kontrolliert. Ich wollte wissen, warum der Preis so stark ist gestiegen.",
    "Wir haben die Rechnung noch einmal kontrolliert. Ich wollte wissen, warum der Preis so stark gestiegen ist.",
  ],
  [
    "de",
    "Die Straßen waren glatt. Wir blieben noch eine Nacht, um erst am Morgen weiterfahren.",
    "Die Straßen waren glatt. Wir blieben noch eine Nacht, um erst am Morgen weiterzufahren.",
  ],
  [
    "de",
    "Ich habe alle Fotos sortiert. Hier ist das Foto, dass ich meinem Bruder geschenkt habe.",
    "Ich habe alle Fotos sortiert. Hier ist das Foto, das ich meinem Bruder geschenkt habe.",
  ],
  [
    "de",
    "Die Veranstaltung war gut besucht. Kannst du mir sagen, wie viele Gäste bleiben heute Abend?",
    "Die Veranstaltung war gut besucht. Kannst du mir sagen, wie viele Gäste heute Abend bleiben?",
  ],
  [
    "de",
    "Ich habe den Schlüssel verlegt. Ohne deine Unterstützung hätte mir das bei der zweiten Reise wieder passiert.",
    "Ich habe den Schlüssel verlegt. Ohne deine Unterstützung wäre mir das bei der zweiten Reise wieder passiert.",
  ],
  [
    "de",
    "Wir möchten am Wochenende Besuch bekommen. Ich freue mich schon darauf, meine Freunde endlich wieder sehen.",
    "Wir möchten am Wochenende Besuch bekommen. Ich freue mich schon darauf, meine Freunde endlich wieder zu sehen.",
  ],
  [
    "de",
    "Ein Umzug wäre durchaus möglich. Ob sich die Mehrkosten lohnen, lassen sich derzeit noch nicht sagen.",
    "Ein Umzug wäre durchaus möglich. Ob sich die Mehrkosten lohnen, lässt sich derzeit noch nicht sagen.",
  ],
  [
    "de",
    "Die Kundin berichtete, sie habe noch am selben Abend nach Hause gegangen.",
    "Die Kundin berichtete, sie sei noch am selben Abend nach Hause gegangen.",
  ],
  [
    "de",
    "Das Ergebnis war überraschend. Obwohl die Mannschaft oft trainiert hatte, sie verlor das letzte Spiel.",
    "Das Ergebnis war überraschend. Obwohl die Mannschaft oft trainiert hatte, verlor sie das letzte Spiel.",
  ],
  [
    "de",
    "Der Bericht ist inzwischen fertig. Die Probleme, mit dem wir zu kämpfen hatten, sind dort ausführlich beschrieben.",
    "Der Bericht ist inzwischen fertig. Die Probleme, mit denen wir zu kämpfen hatten, sind dort ausführlich beschrieben.",
  ],
  [
    "de",
    "Die Prognose beruht auf einer einzigen Messreihe. Inwieweit die Befunde übertragbar sind, lassen sich nur schwer beurteilen.",
    "Die Prognose beruht auf einer einzigen Messreihe. Inwieweit die Befunde übertragbar sind, lässt sich nur schwer beurteilen.",
  ],
  [
    "de",
    "Die Studie blendet entscheidende Unterschiede aus. Einer der Gründe, aus denen ich Bedenken habe, sind der geringe Stichprobenumfang.",
    "Die Studie blendet entscheidende Unterschiede aus. Einer der Gründe, aus denen ich Bedenken habe, ist der geringe Stichprobenumfang.",
  ],
  [
    "de",
    "Wir sollten die Ergebnisse mit Vorsicht behandeln. Der Ausschuss befasste sich zu wenig mit die langfristigen Folgen.",
    "Wir sollten die Ergebnisse mit Vorsicht behandeln. Der Ausschuss befasste sich zu wenig mit den langfristigen Folgen.",
  ],
  [
    "de",
    "Ein zweiter Bericht widerspricht dem ersten. Die These, der zufolge die Belastung sinken werde, lässt sich mit den verfügbaren Daten kaum belegt.",
    "Ein zweiter Bericht widerspricht dem ersten. Die These, der zufolge die Belastung sinken werde, lässt sich mit den verfügbaren Daten kaum belegen.",
  ],
  [
    "de",
    "Die neuen Leitlinien stoßen auf Widerstand. Trotz der erheblich Einwände wurde eine Entscheidung ohne weitere Anhörung getroffen.",
    "Die neuen Leitlinien stoßen auf Widerstand. Trotz der erheblichen Einwände wurde eine Entscheidung ohne weitere Anhörung getroffen.",
  ],
  // Each analogous pair must be explained and retain its original tense.
  [
    "en",
    "I asked the guard where was the exit.",
    "I asked the guard where the exit was.",
  ],
  [
    "en",
    "She asked the doctor when would the results arrive.",
    "She asked the doctor when the results would arrive.",
  ],
  [
    "en",
    "I wondered where were the old offices.",
    "I wondered where the old offices were.",
  ],
  [
    "en",
    "I shouldn't have keep their luggage.",
    "I shouldn't have kept their luggage.",
  ],
  [
    "en",
    "The airline might have refund our tickets if we had ask them in time.",
    "The airline might have refunded our tickets if we had asked them in time.",
  ],
  [
    "en",
    "I asked her turn the radio off.",
    "I asked her to turn the radio off.",
  ],
  [
    "en",
    "We ended up to take the early flight.",
    "We ended up taking the early flight.",
  ],
  [
    "en",
    "She ended up to buy a new phone.",
    "She ended up buying a new phone.",
  ],
  [
    "en",
    "Would you mind to close the door?",
    "Would you mind closing the door?",
  ],
  ["en", "Do you mind to send me a copy?", "Do you mind sending me a copy?"],
  [
    "en",
    "He recommended to check the bill.",
    "He recommended checking the bill.",
  ],
  [
    "en",
    "They recommended to take an earlier bus.",
    "They recommended taking an earlier bus.",
  ],
  [
    "en",
    "Had I chose to stay, my friends would have refuse to go.",
    "Had I chosen to stay, my friends would have refused to go.",
  ],
  [
    "en",
    "If you had know about the road closure, you would have keep the map.",
    "If you had known about the road closure, you would have kept the map.",
  ],
  [
    "en",
    "Had you knew about the storm, you might have stayed at home.",
    "Had you known about the storm, you might have stayed at home.",
  ],
  [
    "en",
    "The company might have draw a different conclusion.",
    "The company might have drawn a different conclusion.",
  ],
  [
    "en",
    "I decided to go. I would have gone earlier if I had know about the strike.",
    "I decided to go. I would have gone earlier if I had known about the strike.",
  ],
  [
    "en",
    "Had the correct price been announce in time, the company might have avoided these complaints.",
    "Had the correct price been announced in time, the company might have avoided these complaints.",
  ],
  [
    "en",
    "If the additional cost had been confirm earlier, the manager would have agreed.",
    "If the additional cost had been confirmed earlier, the manager would have agreed.",
  ],
  [
    "en",
    "It is difficult to tell whether are these figures reliable.",
    "It is difficult to tell whether these figures are reliable.",
  ],
  [
    "en",
    "We later learned that the report was thought to have written by an independent researcher.",
    "We later learned that the report was thought to have been written by an independent researcher.",
  ],
  [
    "en",
    "The figures are believed to have prepared by a former director.",
    "The figures are believed to have been prepared by a former director.",
  ],
  [
    "en",
    "The summary was vague. What he did not explain are why the project failed.",
    "The summary was vague. What he did not explain is why the project failed.",
  ],
  [
    "en",
    "What the authors failed to explain are how they estimated the cost.",
    "What the authors failed to explain is how they estimated the cost.",
  ],
  [
    "en",
    "In my opinion, the long-term risks outweighs the benefits.",
    "In my opinion, the long-term risks outweigh the benefits.",
  ],
  [
    "en",
    "I think their short-term gains exceeds the costs.",
    "I think their short-term gains exceed the costs.",
  ],
  [
    "en",
    "A new audit shows that the quality of the data have improved.",
    "A new audit shows that the quality of the data has improved.",
  ],
  [
    "en",
    "Whether the plans will work depend on the budget.",
    "Whether the plans will work depends on the budget.",
  ],
  [
    "en",
    "Whether it will be enough remain uncertain.",
    "Whether it will be enough remains uncertain.",
  ],
  [
    "en",
    "The degree to which his findings apply to adults remain unclear.",
    "The degree to which his findings apply to adults remains unclear.",
  ],
  [
    "en",
    "It is unclear to what extent does the study reflect current conditions.",
    "It is unclear to what extent the study reflects current conditions.",
  ],
  [
    "en",
    "We cannot tell to what extent do the changes affect our customers.",
    "We cannot tell to what extent the changes affect our customers.",
  ],
  [
    "en",
    "To my surprise, the reasons for which the panel refused to act has since been disclosed.",
    "To my surprise, the reasons for which the panel refused to act have since been disclosed.",
  ],
  [
    "de",
    "Wenn ich eine Viertelstunde früher losgefahren hätte, wäre ich schon da.",
    "Wenn ich eine Viertelstunde früher losgefahren wäre, wäre ich schon da.",
  ],
  [
    "de",
    "Wenn ihr eine halbe Stunde eher losgefahren hättet, hättet ihr es geschafft.",
    "Wenn ihr eine halbe Stunde eher losgefahren wärt, hättet ihr es geschafft.",
  ],
  [
    "de",
    "Sie wollte wissen, warum die Kosten so stark sind gestiegen.",
    "Sie wollte wissen, warum die Kosten so stark gestiegen sind.",
  ],
  [
    "de",
    "Er fragte mich, wann der Zug ist angekommen.",
    "Er fragte mich, wann der Zug angekommen ist.",
  ],
  [
    "de",
    "Kannst du mir erklären, warum die Nachfrage plötzlich ist gesunken?",
    "Kannst du mir erklären, warum die Nachfrage plötzlich gesunken ist?",
  ],
  [
    "de",
    "Sie machten eine Pause, um später weiterarbeiten.",
    "Sie machten eine Pause, um später weiterzuarbeiten.",
  ],
  [
    "de",
    "Wir hielten an, um am Nachmittag weiterfahren.",
    "Wir hielten an, um am Nachmittag weiterzufahren.",
  ],
  [
    "de",
    "Das ist das Buch, dass ich meiner Tochter vorgelesen habe.",
    "Das ist das Buch, das ich meiner Tochter vorgelesen habe.",
  ],
  [
    "de",
    "Hier ist das Bild, dass wir unseren Freunden gezeigt haben.",
    "Hier ist das Bild, das wir unseren Freunden gezeigt haben.",
  ],
  [
    "de",
    "Ich möchte erfahren, wie viele Touristen bleiben über Nacht.",
    "Ich möchte erfahren, wie viele Touristen über Nacht bleiben.",
  ],
  [
    "de",
    "Ohne deine Hilfe hätte mir das auch passiert.",
    "Ohne deine Hilfe wäre mir das auch passiert.",
  ],
  [
    "de",
    "Mit etwas Glück hätte uns das bei der ersten Fahrt nicht passiert.",
    "Mit etwas Glück wäre uns das bei der ersten Fahrt nicht passiert.",
  ],
  [
    "de",
    "Ich freue mich darauf, deine Familie bald kennenlernen.",
    "Ich freue mich darauf, deine Familie bald kennenzulernen.",
  ],
  [
    "de",
    "Wir freuen uns schon darauf, das Haus endlich besichtigen.",
    "Wir freuen uns schon darauf, das Haus endlich zu besichtigen.",
  ],
  [
    "de",
    "Die Zeugin berichtete, sie habe noch am selben Tag nach Wien gefahren.",
    "Die Zeugin berichtete, sie sei noch am selben Tag nach Wien gefahren.",
  ],
  [
    "de",
    "Die Sprecherin meinte, sie habe am nächsten Morgen nach Hause gegangen.",
    "Die Sprecherin meinte, sie sei am nächsten Morgen nach Hause gegangen.",
  ],
  [
    "de",
    "Ob sich das Projekt lohnt, lassen sich heute noch nicht einschätzen.",
    "Ob sich das Projekt lohnt, lässt sich heute noch nicht einschätzen.",
  ],
  [
    "de",
    "Wie lange die Prüfung dauert, lassen sich kaum sagen.",
    "Wie lange die Prüfung dauert, lässt sich kaum sagen.",
  ],
  [
    "de",
    "Inwieweit die Maßnahmen wirken, lassen sich nicht beurteilen.",
    "Inwieweit die Maßnahmen wirken, lässt sich nicht beurteilen.",
  ],
  [
    "de",
    "Obwohl der Zug Verspätung hatte, wir erreichten den Anschluss.",
    "Obwohl der Zug Verspätung hatte, erreichten wir den Anschluss.",
  ],
  [
    "de",
    "Nachdem die Sitzung beendet war, sie ging nach Hause.",
    "Nachdem die Sitzung beendet war, ging sie nach Hause.",
  ],
  [
    "de",
    "Die Schwierigkeiten, mit der wir zu kämpfen hatten, waren erheblich.",
    "Die Schwierigkeiten, mit denen wir zu kämpfen hatten, waren erheblich.",
  ],
  [
    "de",
    "Einer der Gründe, aus denen wir abgesagt haben, sind der hohe Preis.",
    "Einer der Gründe, aus denen wir abgesagt haben, ist der hohe Preis.",
  ],
  [
    "de",
    "Der Ausschuss befasst sich jetzt mit die neuen Vorschläge.",
    "Der Ausschuss befasst sich jetzt mit den neuen Vorschlägen.",
  ],
  [
    "de",
    "Wir müssen uns mit die möglichen Folgen befassen.",
    "Wir müssen uns mit den möglichen Folgen befassen.",
  ],
  [
    "de",
    "Die Behörde befasste sich zu wenig mit die aktuellen Probleme.",
    "Die Behörde befasste sich zu wenig mit den aktuellen Problemen.",
  ],
  [
    "de",
    "Die Behauptung lässt sich mit den vorliegenden Daten nicht bewiesen.",
    "Die Behauptung lässt sich mit den vorliegenden Daten nicht beweisen.",
  ],
  [
    "de",
    "Trotz der groß Unterschiede bleiben wir zuversichtlich.",
    "Trotz der großen Unterschiede bleiben wir zuversichtlich.",
  ],
  [
    "de",
    "Wegen der neu Vorschläge wurde die Sitzung verlängert.",
    "Wegen der neuen Vorschläge wurde die Sitzung verlängert.",
  ],
  [
    "de",
    "Angesichts der hoch Kosten wird das Projekt erneut geprüft.",
    "Angesichts der hohen Kosten wird das Projekt erneut geprüft.",
  ],
  // Earlier lesson drafts with missed verb chains, clause boundaries and noun heads.
  [
    "en",
    "I bought two identical jars. If I had label them at home, I would never have mixed up the spices.",
    "I bought two identical jars. If I had labelled them at home, I would never have mixed up the spices.",
  ],
  [
    "en",
    "We booked a table for the wrong evening. If I had checked the date, we could have avoid the trip.",
    "We booked a table for the wrong evening. If I had checked the date, we could have avoided the trip.",
  ],
  [
    "en",
    "I paid extra for the courier. If I had known that the shop was nearby, I would have collect the parcel myself.",
    "I paid extra for the courier. If I had known that the shop was nearby, I would have collected the parcel myself.",
  ],
  [
    "en",
    "I decided against appealing. Had I understood how did the review system work, I might have requested a second opinion.",
    "I decided against appealing. Had I understood how the review system worked, I might have requested a second opinion.",
  ],
  [
    "en",
    "I missed the rehearsal because I confused two venues. Had the location been specify on the ticket, I would have arrived punctually.",
    "I missed the rehearsal because I confused two venues. Had the location been specified on the ticket, I would have arrived punctually.",
  ],
  [
    "en",
    "I missed the opportunity to meet the director. Had I checked the noticeboard, I would have known when was the reception due to begin.",
    "I missed the opportunity to meet the director. Had I checked the noticeboard, I would have known when the reception was due to begin.",
  ],
  [
    "en",
    "The proposal failed by a single vote. Had we been gave time to address the objections, the result might have been different.",
    "The proposal failed by a single vote. Had we been given time to address the objections, the result might have been different.",
  ],
  [
    "en",
    "The figures are provisional because several clinics have yet to report. Even so, they suggest that there is fewer cancellations when patients receive reminders.",
    "The figures are provisional because several clinics have yet to report. Even so, they suggest that there are fewer cancellations when patients receive reminders.",
  ],
  [
    "en",
    "I support buying a second printer, although it is uncertain whether will the initial savings offset the maintenance fees. Our estimates exclude parts made abroad.",
    "I support buying a second printer, although it is uncertain whether the initial savings will offset the maintenance fees. Our estimates exclude parts made abroad.",
  ],
  [
    "en",
    "I support the repair scheme because the benefits outweighs the costs, even though neither option is entirely free of risk. The original model assumed stable prices.",
    "I support the repair scheme because the benefits outweigh the costs, even though neither option is entirely free of risk. The original model assumed stable prices.",
  ],
  [
    "en",
    "The interviews suggest that long queues discourage applicants. Since those who withdrew was not contacted, I would hesitate to make the new procedure mandatory.",
    "The interviews suggest that long queues discourage applicants. Since those who withdrew were not contacted, I would hesitate to make the new procedure mandatory.",
  ],
  [
    "en",
    "I would keep the pilot open. Although the first survey was limited to volunteers, the number of readers who requested a second session have doubled.",
    "I would keep the pilot open. Although the first survey was limited to volunteers, the number of readers who requested a second session has doubled.",
  ],
  [
    "de",
    "Ich kam erst nach dem Film nach Hause. Wenn ich eine Stunde früher losgefahren hätte, hätte ich den Anfang noch gesehen.",
    "Ich kam erst nach dem Film nach Hause. Wenn ich eine Stunde früher losgefahren wäre, hätte ich den Anfang noch gesehen.",
  ],
  [
    "de",
    "Ich hatte eine leere Batterie und musste schieben. Wenn ich das Rad abends aufgeladen wäre, wäre ich schneller gewesen.",
    "Ich hatte eine leere Batterie und musste schieben. Wenn ich das Rad abends aufgeladen hätte, wäre ich schneller gewesen.",
  ],
  [
    "de",
    "Mir fehlte beim Bezahlen ein Euro. Wenn ich die Flaschen vorher zurückgegebt hätte, hätte das Geld gereicht.",
    "Mir fehlte beim Bezahlen ein Euro. Wenn ich die Flaschen vorher zurückgegeben hätte, hätte das Geld gereicht.",
  ],
  [
    "de",
    "Ich verlor die Quittung. Mit der Quittung hätte ich die Schuhe umtauschen gekonnt.",
    "Ich verlor die Quittung. Mit der Quittung hätte ich die Schuhe umtauschen können.",
  ],
  [
    "de",
    "Mein Kuchen ist verbrannt. Hätte ich den Wecker gestellt, hätte ich ihn früher aus dem Ofen genehmt.",
    "Mein Kuchen ist verbrannt. Hätte ich den Wecker gestellt, hätte ich ihn früher aus dem Ofen genommen.",
  ],
  [
    "de",
    "Meine Kollegin erzählte mir, sie sei im Ausland studiert. Sie wolle sich jetzt um eine neue Stelle bewerben.",
    "Meine Kollegin erzählte mir, sie habe im Ausland studiert. Sie wolle sich jetzt um eine neue Stelle bewerben.",
  ],
  [
    "de",
    "Die neuen Öffnungszeiten könnten den Andrang verringern. Für eine belastbare Prognose möchte ich wissen, wie viele Besucher kommen tatsächlich am Abend.",
    "Die neuen Öffnungszeiten könnten den Andrang verringern. Für eine belastbare Prognose möchte ich wissen, wie viele Besucher tatsächlich am Abend kommen.",
  ],
  [
    "de",
    "Die neue Buslinie dürfte den Schulweg vereinfachen. Ob sie auch günstiger ist, lassen sich erst nach der Tarifentscheidung beurteilen.",
    "Die neue Buslinie dürfte den Schulweg vereinfachen. Ob sie auch günstiger ist, lässt sich erst nach der Tarifentscheidung beurteilen.",
  ],
  [
    "de",
    "Die kürzere Woche könnte die Zufriedenheit erhöhen. Wenn die Krankmeldungen dagegen zunähme, müsste ich meine Einschätzung überdenken.",
    "Die kürzere Woche könnte die Zufriedenheit erhöhen. Wenn die Krankmeldungen dagegen zunähmen, müsste ich meine Einschätzung überdenken.",
  ],
  [
    "en",
    "Her sister lives abroad. She asked me what time did the ferry arrive yesterday.",
    "Her sister lives abroad. She asked me what time the ferry arrived yesterday.",
  ],
  [
    "en",
    "The charity organised a sale on Saturday. Despite the rain, we managed raising enough money to fix the roof.",
    "The charity organised a sale on Saturday. Despite the rain, we managed to raise enough money to fix the roof.",
  ],
  [
    "en",
    "The delay is understandable. The distribution of food to several villages have been interrupted by the storm.",
    "The delay is understandable. The distribution of food to several villages has been interrupted by the storm.",
  ],
  [
    "en",
    "We still have no explanation. The new equipment is thought to have installed by the manufacturer in May.",
    "We still have no explanation. The new equipment is thought to have been installed by the manufacturer in May.",
  ],
  [
    "en",
    "The mayor promised a written response. The chair asked us remain silent, but several residents refused leaving the room.",
    "The mayor promised a written response. The chair asked us to remain silent, but several residents refused to leave the room.",
  ],
  [
    "en",
    "The court initially dismissed the claim. The grounds on which the panel reached its decision has since been disclosed.",
    "The court initially dismissed the claim. The grounds on which the panel reached its decision have since been disclosed.",
  ],
  [
    "en",
    "The financial forecasts vary widely. Little attention have been paid to the uncertainty surrounding input costs.",
    "The financial forecasts vary widely. Little attention has been paid to the uncertainty surrounding input costs.",
  ],
  [
    "en",
    "The findings are tentative. The claim that all these figures can be interpreted independently remain controversial.",
    "The findings are tentative. The claim that all these figures can be interpreted independently remains controversial.",
  ],
  [
    "de",
    "Wir möchten pünktlich ankommen. Deshalb fahren wir jetzt los, um am Bahnhof noch etwas essen.",
    "Wir möchten pünktlich ankommen. Deshalb fahren wir jetzt los, um am Bahnhof noch etwas zu essen.",
  ],
  [
    "de",
    "Das Geschenk hat sie sehr gefreut. Das ist das Bild, dass ich ihr zum Geburtstag geschenkt habe.",
    "Das Geschenk hat sie sehr gefreut. Das ist das Bild, das ich ihr zum Geburtstag geschenkt habe.",
  ],
  [
    "de",
    "Ich kann den Einwand nachvollziehen. Es gibt jedoch mehrere Gründe, aus dem wir die Änderung für notwendig halten.",
    "Ich kann den Einwand nachvollziehen. Es gibt jedoch mehrere Gründe, aus denen wir die Änderung für notwendig halten.",
  ],
  [
    "de",
    "Das Team ist gut vorbereitet. Im Fall eines Ausfalls müsste die Daten auf einem zweiten Server gespeichert werden.",
    "Das Team ist gut vorbereitet. Im Fall eines Ausfalls müssten die Daten auf einem zweiten Server gespeichert werden.",
  ],
  [
    "de",
    "Das Konzept war lückenhaft. Trotz der erhebliche Mängel wurde es angenommen. Manche Details bedürfen noch eine Erklärung.",
    "Das Konzept war lückenhaft. Trotz der erheblichen Mängel wurde es angenommen. Manche Details bedürfen noch einer Erklärung.",
  ],
  [
    "de",
    "Die Berechnungen überzeugen nicht. Die Hypothese, auf der sich ihr Modell stützt, wurde längst widerlegt.",
    "Die Berechnungen überzeugen nicht. Die Hypothese, auf die sich ihr Modell stützt, wurde längst widerlegt.",
  ],
  [
    "de",
    "Die Lage ist komplex. Nicht zuletzt wegen der Kosten die zuständige Behörde prüft eine Alternative.",
    "Die Lage ist komplex. Nicht zuletzt wegen der Kosten prüft die zuständige Behörde eine Alternative.",
  ],
  [
    "en",
    "I am reluctant to generalise. The extent to which the findings apply to rural populations remain uncertain, and too few schools took part.",
    "I am reluctant to generalise. The extent to which the findings apply to rural populations remains uncertain, and too few schools took part.",
  ],
  [
    "de",
    "Die Zeugin behauptete, sie habe den Fahrer nicht gesehen. Auf die Frage, warum habe sie gewartet, gab sie keine Antwort.",
    "Die Zeugin behauptete, sie habe den Fahrer nicht gesehen. Auf die Frage, warum sie gewartet habe, gab sie keine Antwort.",
  ],
  [
    "de",
    "Das Konzept wirkt überzeugend. Die Frage, ob alle Regionen in gleichem Maße profitieren, bleiben dennoch offen.",
    "Das Konzept wirkt überzeugend. Die Frage, ob alle Regionen in gleichem Maße profitieren, bleibt dennoch offen.",
  ],
  [
    "de",
    "Es ist möglich, dass der neue Tarif den Verbrauch senkt. Ob sich die Mehrkosten langfristig ausgleichen lassen, hängt davon ab, wie schnell steigt die Nachfrage.",
    "Es ist möglich, dass der neue Tarif den Verbrauch senkt. Ob sich die Mehrkosten langfristig ausgleichen lassen, hängt davon ab, wie schnell die Nachfrage steigt.",
  ],
  [
    "en",
    "We invited a local expert without asking the organisers. Had I known the policy in advance, I would have sought their advice. I still wonder what prompted them to refused.",
    "We invited a local expert without asking the organisers. Had I known the policy in advance, I would have sought their advice. I still wonder what prompted them to refuse.",
  ],
  [
    "en",
    "I was under the impression that the contract was final. If the adviser had pointed out that it was a draft, I wouldn't have sign it.",
    "I was under the impression that the contract was final. If the adviser had pointed out that it was a draft, I wouldn't have signed it.",
  ],
  [
    "en",
    "I would reserve judgment until the full report is available. The analysis on which the recommendations rests ignores changes in migration.",
    "I would reserve judgment until the full report is available. The analysis on which the recommendations rest ignores changes in migration.",
  ],
  [
    "en",
    "I question the scale of the intervention. The claim that both proposals could be assessed separately remain unproven, even after the second review.",
    "I question the scale of the intervention. The claim that both proposals could be assessed separately remains unproven, even after the second review.",
  ],
  [
    "en",
    "I accept the broad conclusions. The extent to which the results can be generalised, however, depend on the age of the participants.",
    "I accept the broad conclusions. The extent to which the results can be generalised, however, depends on the age of the participants.",
  ],
  [
    "en",
    "An expansion might be justified. The data are promising, although little is known about the extent to which a loss of staff affect the results.",
    "An expansion might be justified. The data are promising, although little is known about the extent to which a loss of staff affects the results.",
  ],
  [
    "en",
    "I would withhold the award until the methods are published. The fact that both reports were prepared by our department make independent scrutiny essential.",
    "I would withhold the award until the methods are published. The fact that both reports were prepared by our department makes independent scrutiny essential.",
  ],
  [
    "de",
    "Ich habe das Glas auf den Boden fallen lassen. Mit beiden Händen hätte mir das nicht passiert.",
    "Ich habe das Glas auf den Boden fallen lassen. Mit beiden Händen wäre mir das nicht passiert.",
  ],
  [
    "de",
    "Die Zeugin berichtete, sie habe gegen Mitternacht das Hotel verlassen. Sie sagte, sie habe danach allein nach Hause gegangen.",
    "Die Zeugin berichtete, sie habe gegen Mitternacht das Hotel verlassen. Sie sagte, sie sei danach allein nach Hause gegangen.",
  ],
  [
    "de",
    "Der Sprecher erklärte, er habe noch nicht gewusst, ob die Brücke gesperrt sei. Er vermied die Frage, warum sei das Schild entfernt worden.",
    "Der Sprecher erklärte, er habe noch nicht gewusst, ob die Brücke gesperrt sei. Er vermied die Frage, warum das Schild entfernt worden sei.",
  ],
  [
    "de",
    "Vieles spricht für eine Übergangsfrist. Die Einführung der neuen Maßnahmen erfordern zusätzliche Mittel, die bisher nicht vorgesehen sind.",
    "Vieles spricht für eine Übergangsfrist. Die Einführung der neuen Maßnahmen erfordert zusätzliche Mittel, die bisher nicht vorgesehen sind.",
  ],
  [
    "de",
    "Die Reform könnte sich lohnen. Ob die Vorteile auf Dauer überwiegt, lässt sich jedoch erst nach einer längeren Beobachtung beurteilen.",
    "Die Reform könnte sich lohnen. Ob die Vorteile auf Dauer überwiegen, lässt sich jedoch erst nach einer längeren Beobachtung beurteilen.",
  ],
  [
    "de",
    "Ein Erfolg ist keineswegs sicher. Selbst wenn die Mehrheit zustimmen würde, müsste noch viele rechtliche Fragen geklärt werden.",
    "Ein Erfolg ist keineswegs sicher. Selbst wenn die Mehrheit zustimmen würde, müssten noch viele rechtliche Fragen geklärt werden.",
  ],
  [
    "en",
    "I turned down the post in May. Had the employer offered me flexible hours, I would have considered to stay.",
    "I turned down the post in May. Had the employer offered me flexible hours, I would have considered staying.",
  ],
  [
    "en",
    "The evidence is too weak to justify an immediate ban. A review of schools in three districts have raised questions about the results.",
    "The evidence is too weak to justify an immediate ban. A review of schools in three districts has raised questions about the results.",
  ],
  [
    "de",
    "Mein Nachbar erklärte, er habe nicht selbst nach dem Hund gesucht. Er erzählte, er habe in der Stadt geblieben.",
    "Mein Nachbar erklärte, er habe nicht selbst nach dem Hund gesucht. Er erzählte, er sei in der Stadt geblieben.",
  ],
  [
    "de",
    "Die Touristin berichtete, sie habe in Dresden übernachtet. Am nächsten Tag sei sie mit dem Zug nach Prag gefahrt.",
    "Die Touristin berichtete, sie habe in Dresden übernachtet. Am nächsten Tag sei sie mit dem Zug nach Prag gefahren.",
  ],
  [
    "de",
    "Es gibt berechtigte Zweifel an der Wirksamkeit der Maßnahme. Die Frage, ob sie den Aufwand rechtfertigt, lässt sich ohne weitere Daten nicht beantwortet.",
    "Es gibt berechtigte Zweifel an der Wirksamkeit der Maßnahme. Die Frage, ob sie den Aufwand rechtfertigt, lässt sich ohne weitere Daten nicht beantworten.",
  ],
  [
    "en",
    "The trial, which involved volunteers from one neighbourhood, suggests that cycling reduces congestion. Whether that finding apply elsewhere remains unclear.",
    "The trial, which involved volunteers from one neighbourhood, suggests that cycling reduces congestion. Whether that finding applies elsewhere remains unclear.",
  ],
  // Vary the actors, vocabulary, polarity and number. Include simultaneous errors.
  [
    "en",
    "Had we known what time did the train leave, we could have caught it.",
    "Had we known what time the train left, we could have caught it.",
  ],
  [
    "en",
    "I wondered how did the voting system operate during the trial.",
    "I wondered how the voting system operated during the trial.",
  ],
  [
    "en",
    "They asked us when did the last bus arrive.",
    "They asked us when the last bus arrived.",
  ],
  [
    "en",
    "I would have known where was the workshop held.",
    "I would have known where the workshop was held.",
  ],
  [
    "en",
    "It remains unclear whether will these savings cover the extra cost.",
    "It remains unclear whether these savings will cover the extra cost.",
  ],
  [
    "en",
    "If you had check the times, you could have avoid the queue.",
    "If you had checked the times, you could have avoided the queue.",
  ],
  [
    "en",
    "We shouldn't have sign the lease before reading it.",
    "We shouldn't have signed the lease before reading it.",
  ],
  [
    "en",
    "Had the deadline been specify in writing, we could have met it.",
    "Had the deadline been specified in writing, we could have met it.",
  ],
  [
    "en",
    "If she had been gave a chance, she would have tried again.",
    "If she had been given a chance, she would have tried again.",
  ],
  [
    "en",
    "They refused paying the extra charge.",
    "They refused to pay the extra charge.",
  ],
  [
    "en",
    "We managed finding a cheaper room.",
    "We managed to find a cheaper room.",
  ],
  [
    "en",
    "The neighbours asked him keep the gate closed.",
    "The neighbours asked him to keep the gate closed.",
  ],
  [
    "en",
    "She considered to leave before the storm.",
    "She considered leaving before the storm.",
  ],
  [
    "en",
    "I wonder what prompted him to accepted the offer.",
    "I wonder what prompted him to accept the offer.",
  ],
  [
    "en",
    "The new system is believed to have designed by a small team.",
    "The new system is believed to have been designed by a small team.",
  ],
  [
    "en",
    "There was fewer bookings in March.",
    "There were fewer bookings in March.",
  ],
  [
    "en",
    "Whether this result hold in other regions is unclear.",
    "Whether this result holds in other regions is unclear.",
  ],
  [
    "en",
    "Those who applied was invited to the interview.",
    "Those who applied were invited to the interview.",
  ],
  [
    "en",
    "The number of students who joined the programme have increased.",
    "The number of students who joined the programme has increased.",
  ],
  [
    "en",
    "I think the risks outweighs the possible gains.",
    "I think the risks outweigh the possible gains.",
  ],
  [
    "en",
    "The distribution of books to local schools have started.",
    "The distribution of books to local schools has started.",
  ],
  [
    "en",
    "A study of students in two schools have raised concerns.",
    "A study of students in two schools has raised concerns.",
  ],
  [
    "en",
    "The extent to which the findings apply to older pupils remain uncertain.",
    "The extent to which the findings apply to older pupils remains uncertain.",
  ],
  [
    "en",
    "The claim that these estimates can be checked independently seem plausible.",
    "The claim that these estimates can be checked independently seems plausible.",
  ],
  [
    "en",
    "Little attention were paid to the costs.",
    "Little attention was paid to the costs.",
  ],
  [
    "en",
    "The method on which the estimates rests needs review.",
    "The method on which the estimates rest needs review.",
  ],
  [
    "en",
    "The figures are preliminary. The number of visitors who stayed overnight have risen. There is fewer delays.",
    "The figures are preliminary. The number of visitors who stayed overnight has risen. There are fewer delays.",
  ],
  [
    "de",
    "Wenn wir zwei Stunden früher losgefahren hätten, wären wir jetzt da.",
    "Wenn wir zwei Stunden früher losgefahren wären, wären wir jetzt da.",
  ],
  [
    "de",
    "Wenn du den Akku aufgeladen wärst, könntest du mich anrufen.",
    "Wenn du den Akku aufgeladen hättest, könntest du mich anrufen.",
  ],
  [
    "de",
    "Wenn wir die Bücher schon abgegebt hätten, wären wir fertig.",
    "Wenn wir die Bücher schon abgegeben hätten, wären wir fertig.",
  ],
  [
    "de",
    "Hätte ich meinen Ausweis dabei gehabt, hätte ich die Karten zurückgeben gekonnt.",
    "Hätte ich meinen Ausweis dabei gehabt, hätte ich die Karten zurückgeben können.",
  ],
  [
    "de",
    "Wir hätten den früheren Zug genehmt.",
    "Wir hätten den früheren Zug genommen.",
  ],
  [
    "de",
    "Die Zeugin sagte, sie sei in Berlin studiert.",
    "Die Zeugin sagte, sie habe in Berlin studiert.",
  ],
  [
    "de",
    "Er berichtete, er habe später allein nach Hause gegangen.",
    "Er berichtete, er sei später allein nach Hause gegangen.",
  ],
  [
    "de",
    "Sie sagte, sie habe in Hamburg geblieben.",
    "Sie sagte, sie sei in Hamburg geblieben.",
  ],
  [
    "de",
    "Der Zeuge sagte, er sei mit dem Bus gefahrt.",
    "Der Zeuge sagte, er sei mit dem Bus gefahren.",
  ],
  [
    "de",
    "Ich möchte wissen, wie viele Fahrgäste kommen am Morgen.",
    "Ich möchte wissen, wie viele Fahrgäste am Morgen kommen.",
  ],
  [
    "de",
    "Es ist unklar, wie schnell wächst die Zahl der Anträge.",
    "Es ist unklar, wie schnell die Zahl der Anträge wächst.",
  ],
  [
    "de",
    "Ob der Plan funktioniert, lassen sich noch nicht sagen.",
    "Ob der Plan funktioniert, lässt sich noch nicht sagen.",
  ],
  [
    "de",
    "Wenn die Kosten weiter zunähme, müsste die Stadt reagieren.",
    "Wenn die Kosten weiter zunähmen, müsste die Stadt reagieren.",
  ],
  [
    "de",
    "Wenn die Preise wieder stiege, würde ich warten.",
    "Wenn die Preise wieder stiegen, würde ich warten.",
  ],
  [
    "de",
    "Die Frage, ob alle teilnehmen, bleiben bisher offen.",
    "Die Frage, ob alle teilnehmen, bleibt bisher offen.",
  ],
  [
    "de",
    "Die Einführung neuer Regeln erfordern Zeit.",
    "Die Einführung neuer Regeln erfordert Zeit.",
  ],
  [
    "de",
    "Ob die Kosten die Einnahmen übersteigt, bleibt offen.",
    "Ob die Kosten die Einnahmen übersteigen, bleibt offen.",
  ],
  ["de", "Das lässt sich kaum erklärt.", "Das lässt sich kaum erklären."],
  [
    "de",
    "Die Unterlagen müsste heute geprüft werden.",
    "Die Unterlagen müssten heute geprüft werden.",
  ],
  [
    "de",
    "Der Plan bedarf noch eine Änderung.",
    "Der Plan bedarf noch einer Änderung.",
  ],
  [
    "de",
    "Es gibt viele Gründe, aus dem ich hier bleiben möchte.",
    "Es gibt viele Gründe, aus denen ich hier bleiben möchte.",
  ],
  [
    "de",
    "Die These, auf der sich ihre Untersuchung stützt, ist falsch.",
    "Die These, auf die sich ihre Untersuchung stützt, ist falsch.",
  ],
  [
    "de",
    "Das ist das Buch, dass ich ihr gestern geschenkt habe.",
    "Das ist das Buch, das ich ihr gestern geschenkt habe.",
  ],
  [
    "de",
    "Sie blieb zu Hause, um in Ruhe etwas lesen.",
    "Sie blieb zu Hause, um in Ruhe etwas zu lesen.",
  ],
  [
    "de",
    "Er fragte, warum habe sie so lange gewartet.",
    "Er fragte, warum sie so lange gewartet habe.",
  ],
  [
    "de",
    "Ohne Hilfe hätte mir das auch passiert.",
    "Ohne Hilfe wäre mir das auch passiert.",
  ],
  [
    "de",
    "Trotz der großen Probleme die Stadt plant eine Änderung.",
    "Trotz der großen Probleme plant die Stadt eine Änderung.",
  ],
  [
    "de",
    "Trotz der hohe Kosten wurde der Plan angenommen.",
    "Trotz der hohen Kosten wurde der Plan angenommen.",
  ],
  [
    "de",
    "Wenn sie die Ware zurückgegebt hätte, hätte sie das Geld genehmt.",
    "Wenn sie die Ware zurückgegeben hätte, hätte sie das Geld genommen.",
  ],
  // Test several independent errors per draft, including changes inside the same clause.
  [
    "en",
    "She asked me when did the train depart. If I had check my ticket, I could have avoid the delay.",
    "She asked me when the train departed. If I had checked my ticket, I could have avoided the delay.",
  ],
  [
    "en",
    "If we had confirm the date, we would have collect the keys earlier.",
    "If we had confirmed the date, we would have collected the keys earlier.",
  ],
  [
    "en",
    "The officer asked them remain calm. They refused showing their passports.",
    "The officer asked them to remain calm. They refused to show their passports.",
  ],
  [
    "en",
    "I considered to leave, but we managed finding a different route.",
    "I considered leaving, but we managed to find a different route.",
  ],
  [
    "en",
    "I wondered what time did the flight land. I shouldn't have sign the form in advance.",
    "I wondered what time the flight landed. I shouldn't have signed the form in advance.",
  ],
  [
    "en",
    "Had the venue been specify earlier, we could have avoid several delays.",
    "Had the venue been specified earlier, we could have avoided several delays.",
  ],
  [
    "en",
    "The distribution of supplies to remote areas have begun. There is fewer requests for help now.",
    "The distribution of supplies to remote areas has begun. There are fewer requests for help now.",
  ],
  [
    "en",
    "The number of participants who registered online have fallen. Those who enrolled was contacted individually.",
    "The number of participants who registered online has fallen. Those who enrolled were contacted individually.",
  ],
  [
    "en",
    "We asked the students remain quiet, but they refused following the instructions.",
    "We asked the students to remain quiet, but they refused to follow the instructions.",
  ],
  [
    "en",
    "The device is believed to have designed by an independent team. Little attention have been paid to repair costs.",
    "The device is believed to have been designed by an independent team. Little attention has been paid to repair costs.",
  ],
  [
    "en",
    "A study of children in four cities have raised concerns. Whether this finding apply to other groups remains uncertain.",
    "A study of children in four cities has raised concerns. Whether this finding applies to other groups remains uncertain.",
  ],
  [
    "en",
    "The extent to which the results apply to younger adults remain unclear. The benefits outweighs the costs only in the short term.",
    "The extent to which the results apply to younger adults remains unclear. The benefits outweigh the costs only in the short term.",
  ],
  [
    "en",
    "The claim that all these measures can be assessed separately remain unproven. The analysis on which the estimates rests ignores inflation.",
    "The claim that all these measures can be assessed separately remains unproven. The analysis on which the estimates rest ignores inflation.",
  ],
  [
    "en",
    "It is uncertain whether will the projected savings cover the costs. Little attention were paid to maintenance.",
    "It is uncertain whether the projected savings will cover the costs. Little attention was paid to maintenance.",
  ],
  [
    "en",
    "The grounds on which the board reached its decision has now been published. The fact that both reports were prepared by the same team make independent scrutiny necessary.",
    "The grounds on which the board reached its decision have now been published. The fact that both reports were prepared by the same team makes independent scrutiny necessary.",
  ],
  [
    "de",
    "Wenn wir eine Stunde früher losgefahren hätten, hätten wir den ersten Zug genehmt.",
    "Wenn wir eine Stunde früher losgefahren wären, hätten wir den ersten Zug genommen.",
  ],
  [
    "de",
    "Ich hätte die Jacke umtauschen gekonnt. Leider habe ich die Quittung schon abgegebt.",
    "Ich hätte die Jacke umtauschen können. Leider habe ich die Quittung schon abgegeben.",
  ],
  [
    "de",
    "Wenn du das Fahrrad aufgeladen wärst, hätten wir die kürzere Strecke genehmt.",
    "Wenn du das Fahrrad aufgeladen hättest, hätten wir die kürzere Strecke genommen.",
  ],
  [
    "de",
    "Ich möchte wissen, wie viele Gäste kommen heute Abend. Wir sind früh losgefahren, um noch etwas essen.",
    "Ich möchte wissen, wie viele Gäste heute Abend kommen. Wir sind früh losgefahren, um noch etwas zu essen.",
  ],
  [
    "de",
    "Das ist das Foto, dass ich ihm geschenkt habe. Es gibt mehrere Gründe, aus dem es mir gefällt.",
    "Das ist das Foto, das ich ihm geschenkt habe. Es gibt mehrere Gründe, aus denen es mir gefällt.",
  ],
  [
    "de",
    "Sie berichtete, sie sei in München studiert. Sie sagte, sie habe in Bayern geblieben.",
    "Sie berichtete, sie habe in München studiert. Sie sagte, sie sei in Bayern geblieben.",
  ],
  [
    "de",
    "Er erzählte, er habe danach nach Hause gegangen. Ich fragte, warum habe er so lange gewartet.",
    "Er erzählte, er sei danach nach Hause gegangen. Ich fragte, warum er so lange gewartet habe.",
  ],
  [
    "de",
    "Sollte die Nachfrage steigen, wir würden mehr Personal einstellen. Ob das ausreicht, lassen sich noch nicht sagen.",
    "Sollte die Nachfrage steigen, wir würden mehr Personal einstellen. Ob das ausreicht, lässt sich noch nicht sagen.",
  ],
  [
    "de",
    "Wenn die Ausgaben weiter stiege, müssten wir sparen. Die Zahlen müsste erneut geprüft werden.",
    "Wenn die Ausgaben weiter stiegen, müssten wir sparen. Die Zahlen müssten erneut geprüft werden.",
  ],
  [
    "de",
    "Die Zeugin sagte, sie sei nach Köln gefahrt. Auf die Frage, warum habe sie gelogen, schwieg sie.",
    "Die Zeugin sagte, sie sei nach Köln gefahren. Auf die Frage, warum sie gelogen habe, schwieg sie.",
  ],
  [
    "de",
    "Die Einführung der neuen Regeln erfordern Zeit. Die Frage, ob alle mitmachen, bleiben offen.",
    "Die Einführung der neuen Regeln erfordert Zeit. Die Frage, ob alle mitmachen, bleibt offen.",
  ],
  [
    "de",
    "Trotz der hohe Kosten wurde der Antrag angenommen. Das Vorhaben bedarf noch eine Genehmigung.",
    "Trotz der hohen Kosten wurde der Antrag angenommen. Das Vorhaben bedarf noch einer Genehmigung.",
  ],
  [
    "de",
    "Die Hypothese, auf der sich das Modell stützt, ist umstritten. Ob sie zutrifft, lassen sich nicht beurteilen.",
    "Die Hypothese, auf die sich das Modell stützt, ist umstritten. Ob sie zutrifft, lässt sich nicht beurteilen.",
  ],
  [
    "de",
    "Die Frage, ob die Vorteile überwiegt, lässt sich noch nicht beantwortet.",
    "Die Frage, ob die Vorteile überwiegen, lässt sich noch nicht beantworten.",
  ],
  [
    "de",
    "Die Daten müsste vor der Veröffentlichung geprüft werden. Wie schnell die Kosten steigen, lassen sich noch nicht sagen.",
    "Die Daten müssten vor der Veröffentlichung geprüft werden. Wie schnell die Kosten steigen, lässt sich noch nicht sagen.",
  ],
];
for (const [lang, original, reference] of pairs) {
  test("review in context / " + original, () => {
    const explanations = new Set<string>(),
      practice = new Set<string>();
    for (const guide of guides) {
      const result = inspect(lang, original, guide);
      expect(result.correction).toBe(reference);
      expect(result.draftHint).toBeUndefined();
      expect(result.points.length).toBeGreaterThan(0);
      expect(result.example).toBeTruthy();
      expect(result.nextExercise).toBeTruthy();
      expect(result.example).not.toBe(reference);
      explanations.add(result.points[0]!.explanation);
      practice.add(result.nextExercise!);
      for (const point of result.points) {
        expect(point.explanation.trim().length).toBeGreaterThan(8);
        expect(point.explanation).not.toContain("{cue}");
        expect(/\p{Script=Arabic}/u.test(point.explanation)).toBe(
          guide === "fa",
        );
      }
      expect(renderCorrectionFeedback(result)).toContain(
        'data-correction-section="next"',
      );
      for (const other of [reference, result.example!]) {
        const clear = inspect(lang, other, guide);
        expect(clear.correction).toBeNull();
        expect(clear.points).toHaveLength(0);
        expect(clear.draftHint).toBeUndefined();
      }
    }
    expect(explanations.size).toBe(3);
    expect(practice.size).toBe(3);
    // The tutor may show this correction, but must never certify the
    // learner's original draft while the same lesson flags an error.
    expect(compatibleTutorEdits(original, original, [], lang, true)).toBe(
      false,
    );
    expect(compatibleTutorEdits(original, reference, [], lang)).toBe(true);
    expect(compatibleTutorEdits(reference, reference, [], lang, true)).toBe(
      true,
    );
    // A negative control in a separate fixed-answer task can never gain credit.
    // Exercise both real sentence task kinds. Checking the unchanged
    // prompt must never pass when it still contains the original error.
    for (const kind of ["correction", "transformation"] as const) {
      const task: ClosedAnswerTask = {
        prompt:
          kind === "correction"
            ? (lang === "en" ? "Correct: " : "Korrigiere: ") + original
            : "Rewrite the sentence.",
        acceptedAnswers: [reference],
        modality: "writing",
        responseKind: kind,
        terminalFullStop: false,
      };
      expect(checkClosedAnswer(task, original, lang).verdict).not.toBe("pass");
      expect(checkClosedAnswer(task, reference, lang).verdict).toBe("pass");
    }
  });
}

// Check the actual teaching text, not just the corrected sentence. A
// finite passive and a modal passive must never share a lesson id.
for (const guide of guides) {
  test(
    "passive number and modal word order have distinct explanations / " + guide,
    () => {
      const finite = inspect(
        "de",
        "Wir hoffen, dass die nötigen Dokumente bereits geprüft wurde.",
        guide,
      );
      const modal = inspect(
        "de",
        "Sie fragt, ob die Briefe heute werden verschickt müssen.",
        guide,
      );
      expect(finite.correction).toBe(
        "Wir hoffen, dass die nötigen Dokumente bereits geprüft wurden.",
      );
      expect(modal.correction).toBe(
        "Sie fragt, ob die Briefe heute verschickt werden müssen.",
      );
      expect(finite.points[0]?.explanation).toContain("wurden");
      expect(finite.points[0]?.explanation).not.toContain("müssen");
      expect(modal.points[0]?.explanation).toContain("müssen");
      expect(finite.example).not.toBe(modal.example);
      // The feedback API exposes the practice prompt as nextExercise.
      expect(finite.nextExercise).toBeTruthy();
      expect(modal.nextExercise).toBeTruthy();
      expect(finite.nextExercise).not.toBe(modal.nextExercise);
    },
  );
}

// When a fluent reading would change the claim, compare readings without
// proposing an edit or certifying that one of them is the learner's intent.
// A plural after neither ... nor can vary by register. A personal used to
// may describe a habit, a previous routine or a passive assignment.
const readings: readonly [Course, string, string, string][] = [
  // Distinguish a register choice from an error and do not infer the intended time or participant.
  [
    "en",
    "At first I believed her. It turned out that I have left my wallet in a taxi the previous evening.",
    "left",
    "had left",
  ],
  [
    "en",
    "I regret to tell the children what happened last night. I wish I had kept quiet.",
    "regret to tell",
    "regret telling",
  ],
  [
    "de",
    "Er hat den Zug verpasst, trotzdem er früh genug aufgestanden ist.",
    "trotzdem",
    "obwohl",
  ],
  [
    "de",
    "Die Reform wäre wirksamer gewesen, wenn die Mittel rechtzeitig bereitgestellt hätten.",
    "bereitgestellt hätten",
    "bereitgestellt worden wären",
  ],
  // An explicit completion cue must keep both readings even with a manner adverb.
  [
    "de",
    "Der Bericht hätte bis dahin gründlicher geprüft geworden sein müssen.",
    "geprüft werden",
    "geprüft worden sein",
  ],
  [
    "de",
    "Der Bericht hätte bis dahin gründlicher geprüft geworden müssen.",
    "geprüft werden",
    "geprüft worden sein",
  ],
  // Register, reported perspective and completion of an action matter.
  [
    "en",
    "The numbers are still provisional. A series of smaller trials have since been completed in rural districts.",
    "A series",
    "has",
  ],
  [
    "en",
    "I am not persuaded that either estimate is reliable. Neither of the two models explaining the late surge in demand.",
    "explains",
    "explain",
  ],
  [
    "de",
    "Der Ausschuss kam zu dem Schluss, die Regelung müssen grundlegend überarbeitet werden.",
    "muss",
    "müsse",
  ],
  [
    "de",
    "Die Akten hätten vernichtet geworden müssen, sofern kein Einspruch eingelegt worden wäre.",
    "vernichtet werden",
    "vernichtet worden sein",
  ],
  [
    "en",
    "A series of experiments have already been carried out.",
    "A series",
    "has",
  ],
  [
    "en",
    "Neither of the two studies accounting for the difference.",
    "accounts",
    "account",
  ],
  [
    "de",
    "Die Expertin erklärte, die Regelung müssen dringend geändert werden.",
    "müsse",
    "muss",
  ],
  [
    "de",
    "Die Dokumente hätten früher veröffentlicht geworden müssen.",
    "veröffentlicht werden",
    "veröffentlicht worden sein",
  ],
  // Neither can vary by register and a habitual past is not a present state.
  [
    "en",
    "Living by a motorway was strange at first. I am used to sleep with the window shut now.",
    "used to sleeping",
    "used to sleep",
  ],
  [
    "en",
    "I would prefer to reserve judgment. Neither of the two trials provide enough evidence to rule out a placebo effect.",
    "provides",
    "Neither",
  ],
  ["en", "Neither of the two studies suggest a link.", "suggests", "Neither"],
  [
    "en",
    "I am used to sleep in a noisy room.",
    "used to sleeping",
    "used to sleep",
  ],
  [
    "en",
    "I was so busy at the end of term that I forgot calling the dentist to make an appointment. I still haven't called.",
    "forgot to call",
    "forgot calling",
  ],
  [
    "en",
    "I did not see the notice on the door. If I would have seen it, I would have waited outside.",
    "If I had seen",
    "would",
  ],
  [
    "en",
    "My application arrived after the deadline. Had I submitted it electronically, the committee might considered it.",
    "might have considered",
    "might consider",
  ],
  [
    "de",
    "Leider habe ich meinen Geburtstag allein gefeiert. Wenn du Zeit gehabt hättest, hätten wir zusammen backen.",
    "gebacken",
    "backen können",
  ],
  [
    "en",
    "I followed an old map. If I knew that the bridge was closed yesterday, I would have gone the other way.",
    "If I had known",
    "If I knew",
  ],
  [
    "de",
    "Mein Fahrrad wurde gestohlen. Wenn ich mein Schloss dabei gehabt hätte, hätte ich das Rad abschließen.",
    "abgeschlossen",
    "abschließen können",
  ],
  [
    "en",
    "This policy may prove expensive. Neither the distribution of supplies nor the projected rise in costs have been examined in detail.",
    "has been",
    "neither",
  ],
  ["en", "I am used to work at night.", "used to working", "used to work"],
  [
    "en",
    "I have lived on this street since 2018. I am used to hear traffic outside the window.",
    "used to hearing",
    "used to hear",
  ],
];
for (const [lang, original, left, right] of readings) {
  test("clarify in context / " + original, () => {
    // Defer a choice about meaning or register to the author even if a
    // provider has issued a confident answer without changing the text.
    expect(compatibleTutorEdits(original, original, [], lang, true)).toBe(
      false,
    );
    const questions = new Set<string>();
    for (const guide of guides) {
      const f = inspect(lang, original, guide);
      expect(f.correction).toBeNull();
      expect(f.points.length).toBe(0);
      expect(f.draftHint).toContain(left);
      expect(f.draftHint).toContain(right);
      expect(renderCorrectionFeedback(f)).toContain("data-draft-hint");
      questions.add(f.draftHint!);
    }
    expect(questions.size).toBe(3);
  });
}
// Protect direct questions, quotations, genuinely different senses, different
// subjects, optional word orders, regional spelling, modals and passive voice.
const preserve: readonly [Course, string][] = [
  // Near neighbours share words but have different subjects, readings, time or clause boundaries.
  ["en", "What time does the last train leave?"],
  ["en", "Can you tell us what time the last train leaves?"],
  ["en", "I know the woman who asked the driver to stop."],
  ["en", "She has been out of work since last November."],
  ["en", "We have been waiting since three o'clock."],
  ["en", "She has worked here since two years before the merger."],
  ["en", "I've lived here since a year after the fire."],
  ["en", "They have been waiting since the start of the week."],
  ["en", "They have known each other since they were three years old."],
  ["en", "We have lived here since five years ago."],
  ["en", "We regret to tell you that we cannot offer you a place."],
  ["en", "I regret to inform you that your application was unsuccessful."],
  ["en", "We asked the passengers staying in the hotel to wait."],
  ["en", "They asked the visitors how long they would stay."],
  ["en", "The guide asked the visitors where the tour should begin."],
  ["en", "The costs of maintaining a building have risen."],
  ["en", "The cost of renting a flat and the fees have gone up."],
  ["en", "What surprised us most were the differences between the towns."],
  ["en", "What matters are the people who live there."],
  ["en", "The researchers who collected the data found an inconsistency."],
  ["en", "I look forward to the meeting."],
  ["en", "We look forward to your reply."],
  ["en", "She leaned forward to hear him better."],
  ["en", "She looked forward to see who was calling her name."],
  ["en", "He was looking forward to the next chapter."],
  ["en", "The report stopped short of the target."],
  ["en", "They stopped short to avoid a collision."],
  ["en", "I cannot recall who did the work."],
  ["en", "Where did she put the letter?"],
  ["en", "We cannot recall where he did send the documents."],
  ["en", "No sooner than Tuesday would be convenient."],
  [
    "en",
    "We had no sooner asked when the meeting was due than the phone rang.",
  ],
  ["en", "No sooner had we decided when to start than the venue changed."],
  ["en", "The assumption underlying the findings requires closer scrutiny."],
  ["en", "It is the context of these assumptions that matters."],
  ["en", "The papers on which the claim is based have disappeared."],
  ["en", "The information on which these claims are based has changed."],
  [
    "en",
    "In a newspaper publishing local reports, the editor has the final say.",
  ],
  ["en", "I gave a paper on publishing last year."],
  ["en", "The publisher has been publishing research for years."],
  [
    "en",
    "If you remember to check the timetable, we can still catch the train.",
  ],
  ["en", "I had the specialist explain the risks to me."],
  ["de", "Wann kommt der Zug an?"],
  ["de", "Wann fängt die Besprechung an?"],
  ["de", "Sie fragte mich, wann der Zug ankommt."],
  ["de", "Wir warten auf der anderen Seite der Straße."],
  ["de", "Wir warten seit einer Stunde auf der Brücke."],
  ["de", "Ich warte auf der Terrasse auf meinen Besuch."],
  ["de", "Ich warte auf der Bank vor der Schule."],
  [
    "de",
    "Als der Bus ankam, hatte der Fahrer die Strecke schon zweimal abgefahren.",
  ],
  ["de", "Der Zug hatte den Bahnhof schon verlassen."],
  ["de", "Der Bus war schon abgefahren, als wir ankamen."],
  ["de", "Sie hat gesagt, dass es stark geregnet hat."],
  ["de", "Obwohl er die Arbeit hat erledigen müssen, kam er pünktlich."],
  ["de", "Er hat das Buch, das du mir empfohlen hast, bereits gelesen."],
  ["de", "Ich suche eine Wohnung für mein Kind, das in Berlin studiert."],
  [
    "de",
    "Die Zahl der offenen Stellen und die Zahl der Bewerber sind gestiegen.",
  ],
  [
    "de",
    "Die Zahl der Berichte, die noch geprüft werden müssen, ist gestiegen.",
  ],
  ["de", "Die Nachweise wurden eingereicht, obwohl die Frist abgelaufen war."],
  ["de", "Wir rechnen mit einem knappen Ergebnis."],
  ["de", "Der Vorstand rechnet mit einer knappen Mehrheit."],
  ["de", "Hätte ich nur rechtzeitig Bescheid gewusst!"],
  ["de", "Wenn ich Zeit habe, werde ich die Reise buchen."],
  ["de", "Ich werde die Reise abgesagt haben, bevor er antwortet."],
  ["de", "Die Bernsteine müssen vor der Ausstellung geprüft werden."],
  ["de", "Die Teilnehmer wurden gebeten, die Bewerbungen einzureichen."],
  ["de", "Er wurde gebeten, die Zeichen zu erklären."],
  ["de", "Er hat verschlafen, trotzdem ist er pünktlich angekommen."],
  ["de", "Trotzdem kam er zu spät."],
  ["de", "Sie hat den Schlüssel im Auto gelassen."],
  ["de", "Ich habe den Hund zu Hause gelassen."],
  [
    "de",
    "Die Tatsache, dass sie hier wohnen, und die Kosten werfen Fragen auf.",
  ],
  ["de", "Es ist unklar, wie viel Geld betroffen war."],
  ["de", "Sie konnte nicht sagen, wie vielen Menschen geholfen wurde."],
  ["de", "Die Gutachten, deren Inhalt umstritten ist, wurden überarbeitet."],
  [
    "de",
    "Das Gutachten, dessen Ergebnisse bekannt sind, und der Bericht wurden ergänzt.",
  ],
  [
    "de",
    "Die Reform wäre besser gewesen, wenn sie die Mittel rechtzeitig bereitgestellt hätten.",
  ],
  ["de", "Das Ergebnis lässt sich auf andere Fälle übertragen."],
  [
    "de",
    "Es ist klar, dass sich die Methode auf alle Bereiche übertragen lässt.",
  ],
  [
    "de",
    "Es ist unklar, ob sich die Befunde auf andere Fälle übertragen lassen.",
  ],
  // Do not change a recipient, a mandative clause or a legitimate German preterite.
  ["en", "We didn't pay for the meal."],
  ["en", "He did not pay out the rope until I was ready."],
  ["en", "The editor suggested to the author that she remove a paragraph."],
  ["en", "I suggested to my colleague that we rewrite the introduction."],
  ["en", "She suggested the changes to improve readability."],
  ["en", "The customer and his daughter have lost their bags."],
  ["en", "The customer may have lost his bag."],
  ["en", "It is essential that the customer have access to the report."],
  ["en", "Several relatives of the journalist have received our reply."],
  ["en", "The journalist will have received our reply by then."],
  ["de", "Meine Mutter kaufe ein Buch, erklärte mein Bruder."],
  ["de", "Mein Vater hat mich anrufen wollen."],
  ["de", "Ich habe eine bezahlte Rechnung gefunden."],
  ["de", "Die Kundin bezahlte die Rechnung sofort."],
  ["de", "Als sie die letzte Rate bezahlte, war ich dabei."],
  ["de", "Sie sagt, sie habe die Rechnung nicht bezahlt."],
  ["de", "Ich weiß, dass mein Vater sie gestern anrief."],
  ["de", "Er habe das Geld, bezahlte aber die Rechnung nicht."],
  // Constructions with similar surface forms can express different roles.
  [
    "en",
    "The attendant asked me to fill in for my colleague while she was away.",
  ],
  ["en", "The pharmacy agreed to fill my prescription."],
  ["en", "People who ask questions learn more."],
  ["en", "They invited everyone to ask a question."],
  ["en", "I asked the teacher questions after the class."],
  ["en", "I heard the students ask questions."],
  ["en", "His friends helped him meet the deadline."],
  ["en", "The children went to the farm to feed the animals."],
  ["en", "I went up to check the roof for damage."],
  ["en", "Tina suggested that the reviewers remove the diagram."],
  ["en", "The director recommended the book to the committee."],
  ["en", "The author was recommended to lead the working group."],
  ["en", "I enjoy reading reviews of new films."],
  ["en", "I look forward to the holiday."],
  ["en", "My family has been looking forward to your visit."],
  ["en", "Looking forward, we plan to hear from all sides."],
  ["en", "I would like to hear your opinion."],
  ["en", "She raised the volume to hear the announcement."],
  ["en", "Only one of my colleagues has been to the conference."],
  ["en", "She is one of the authors who have written about housing."],
  ["en", "One of the people who were interviewed was a doctor."],
  ["en", "One of my friends and two of my cousins have applied."],
  ["en", "I asked whether one of the documents was missing."],
  ["en", "For one of the projects, the figures were incomplete."],
  ["en", "A series of smaller studies has been completed."],
  ["en", "The series of measures, which have been approved, starts today."],
  ["en", "The series of lectures and the workshop have been cancelled."],
  ["en", "One of the cup holders was broken."],
  ["en", "What the organisers failed to mention were the additional costs."],
  ["en", "What they needed were two people with experience."],
  [
    "en",
    "The requested documents were the reports that the director mentioned.",
  ],
  ["en", "It made things easier for working parents."],
  ["en", "The new timetable made it easier for us to meet our friends."],
  ["en", "The new system made it easier for people with little experience."],
  ["en", "He denied having seen the letter."],
  ["en", "She denied the allegation to everyone who asked."],
  ["en", "He is reported to have denied the accusation."],
  ["en", "The results may increase by 20 percent."],
  ["en", "There would be an increase in cost."],
  ["en", "The price might have been increased by ten percent."],
  ["en", "The note asked who would be in charge."],
  ["en", "To what extent did the review represent buyers?"],
  ["en", "Did the study show whether the changes affected costs?"],
  ["en", "Only when the results were published did we know the answer."],
  ["en", "Only a few of the documents were released."],
  ["en", "It was only when the door opened that we realised the truth."],
  ["en", "I noticed the error only when the chart became available."],
  ["en", "The evidence on which the recommendations rest has been published."],
  ["en", "The evidence and the evidence log have been published."],
  ["en", "The studies on which they rely appear to support the claim."],
  ["en", "Neither of the two models explaining the effect is convincing."],
  ["en", "Neither of the two researchers examining the data could confirm it."],
  [
    "en",
    "The report and the statement that our charges are reasonable remain unconvincing.",
  ],
  ["en", "If I had someone ask her for directions, would she help?"],
  [
    "en",
    "Had the committee chosen a shorter route, the walk would have been easier.",
  ],
  ["en", "Had the committee members been told?"],
  ["en", "No sooner had we begun than the bell rang."],
  ["en", "She has begun to explain what happened."],
  ["de", "Ich habe eine Nachbarin, mit der ich oft spreche."],
  ["de", "Das ist eine Frau, mit deren Tochter ich früher gearbeitet habe."],
  ["de", "Das ist die Kollegin, mit der die Chefin gestern sprach."],
  ["de", "Das sind die Lehrer, mit denen wir zusammenarbeiten."],
  [
    "de",
    "Die Freundin meiner Schwester, mit der ich oft telefoniere, kommt später.",
  ],
  ["de", "Ich habe von einer Kollegin gehört, die ich noch nicht kenne."],
  ["de", "Er hat einen Freund, den er jeden Abend trifft."],
  ["de", "Die Frau, mit der ich gerade gesprochen habe, erklärt uns den Weg."],
  ["de", "Sie hat die Kundin gestern sofort erkannt."],
  ["de", "Ich hoffe, dass er die Gefahr früh genug erkennt."],
  ["de", "Erkennt die Verkäuferin den Kunden wieder?"],
  ["de", "Der Plan, die Bühne am Morgen aufzubauen, war vernünftig."],
  ["de", "Wir haben beschlossen, die Unterlagen morgen einreichen zu lassen."],
  ["de", "Die Gäste hätten auch mit dem Bus fahren können."],
  ["de", "Er erklärte, dass sie früher hätte anrufen müssen."],
  ["de", "Sie sagte, dass der Bus am Bahnhof angekommen ist."],
  ["de", "Er fragte mich, ob ich gemerkt habe, dass die Preise gesunken sind."],
  [
    "de",
    "Zu erfahren, wie viele Studierende nebenbei arbeiten, ist schwierig.",
  ],
  ["de", "Wie viele Studierende arbeiten neben dem Studium?"],
  [
    "de",
    "Ich möchte wissen, wie viele Studierende neben dem Studium arbeiten.",
  ],
  ["de", "Es handelt sich um die langfristigen Folgen der Reform."],
  ["de", "Die Behörde befasste sich mit den möglichen Folgen des Gesetzes."],
  ["de", "Er beschäftigt sich mit der Wirkung der neuen Regelung."],
  ["de", "Ich schätze, dass die Unterlagen vorliegen."],
  ["de", "Die Unterlagen wurden gestern geprüft."],
  [
    "de",
    "Wir hoffen, dass die Sammlung der Dokumente gestern vorgelegt wurde.",
  ],
  ["de", "Auf die Unterlagen wurde nicht näher eingegangen."],
  ["de", "Über die vorgelegten Unterlagen wurde lange diskutiert."],
  ["de", "Das Urteil, dass der Vertrag unwirksam sei, stieß auf Kritik."],
  ["de", "Die Behauptung, dass alles falsch sei, wurde zurückgewiesen."],
  ["de", "Das Gesetz, das vor einem Jahr beschlossen wurde, gilt weiterhin."],
  [
    "de",
    "Die Höhe der Kosten und die Frist wurden erst gestern bekannt gegeben.",
  ],
  [
    "de",
    "Die Zahl der Fragen, die bereits gestellt wurden, ist nicht bekannt.",
  ],
  ["de", "Die Anzahl der Personen, die anwesend waren, ist umstritten."],
  ["de", "Die Ergebnisse hätte ich früher prüfen lassen müssen."],
  ["de", "Die Unterlagen hätte man auch morgen noch einreichen können."],
  ["de", "Die Daten hätte der Gutachter früher prüfen müssen."],
  ["de", "Die Unterlagen hätten schon gestern verschickt werden müssen."],
  [
    "de",
    "Die Expertin erklärte, die Regelung müsse sorgfältig geprüft werden.",
  ],
  ["de", "Die neuen Regeln müssen vor der Abstimmung geprüft werden."],
  [
    "de",
    "Der Ausschuss kam zu dem Schluss, die Regeln müssten überarbeitet werden.",
  ],
  ["de", "Ohne die Unterstützung der Stadt hätte der Veranstalter aufgegeben."],
  ["de", "Ohne die Hilfe der Gemeinde wäre das Vorhaben gescheitert."],
  ["de", "Ich bin sicher, dass sich diese Annahme als richtig erweist."],
  ["de", "Die Studie zeigt, dass sich die Behauptungen als falsch erweisen."],
  [
    "de",
    "Die Unterlagen hätten inzwischen schon vernichtet worden sein müssen.",
  ],
  ["de", "Sie meinten, die Akten hätten vernichtet werden müssen."],
  // Check direct questions, embedded noun phrases, quoted statements,
  // active readings and grammatically valid plural predicates.
  ["en", "Would you mind my staying here?"],
  ["en", "I don't mind paying the bill."],
  ["en", "I have a good mind to write to the manager."],
  ["en", "I changed my mind to avoid another argument."],
  ["en", "A hotel is recommended to guests who need a late check-in."],
  ["en", "The train is recommended to arrive at the airport on time."],
  ["en", "I recommended the book to my neighbour."],
  ["en", "I recommended that the teacher replace the first paragraph."],
  ["en", "He was considered to be an expert in the field."],
  ["en", "Our team is used to working together."],
  ["en", "These beds are used to sleep eight people in one room."],
  ["en", "We were used to sleeping with the window open."],
  ["en", "I used to sleep on the train."],
  ["en", "She asked the nurse, “Where is the waiting room?”"],
  ["en", "Where was the nearest bus stop?"],
  ["en", "Can you tell whether these figures are representative?"],
  ["en", "Do you know how many workers were dismissed?"],
  ["en", "She asked me how I did it."],
  ["en", "I will ask the doctor when the next appointment is."],
  ["en", "If I had to keep the car, I would sell the bike."],
  ["en", "I might have to refund the delivery charge."],
  ["en", "I chose to return the goods."],
  ["en", "The company would have to draw up a new contract."],
  [
    "en",
    "If I had it labelled at the office, I would have no trouble finding it.",
  ],
  ["en", "The agency has a refund policy."],
  ["en", "They were thought to have prepared the figures by the end of May."],
  ["en", "The committee is believed to have prepared its report by Friday."],
  ["en", "The new software is believed to have altered the report by mistake."],
  [
    "en",
    "He explained that the figures were thought to have improved by six per cent.",
  ],
  ["en", "A report is said to have changed my mind."],
  ["en", "The number of participants who dropped out has fallen."],
  ["en", "A number of participants who dropped out have complained."],
  ["en", "Neither trial provides enough information to reach a conclusion."],
  ["en", "The proposal was to ensure that the quality of care remain high."],
  ["en", "The committee recommended that the quality of training be improved."],
  ["en", "The report demands that the quality of care improve."],
  ["en", "What he did not explain are the reasons for the delay."],
  ["en", "What the investigators need are reliable estimates."],
  [
    "en",
    "Whether prices will rise and how fast they will rise depend on demand.",
  ],
  ["en", "Whether the changes affect our customers remains unclear."],
  ["en", "Whether or not the exemptions apply depends on the date."],
  ["en", "The extent of the benefits outweighs the risk."],
  ["en", "The risk of the proposed changes outweighs the savings."],
  [
    "en",
    "We disagree about whether the short-term benefits outweigh the costs.",
  ],
  ["en", "A decline in sales is one of the risks the company faces."],
  ["en", "To what extent does this research support the proposal?"],
  ["en", "To what extent do the new findings challenge the theory?"],
  ["en", "The figures on which this estimate rests have been revised."],
  [
    "en",
    "The students whom the teachers asked remain quiet during their examinations.",
  ],
  ["en", "The student I asked turned the radio off."],
  ["en", "It was my turn to switch off the lights."],
  [
    "de",
    "Wenn wir früher losgefahren wären, hätten wir den Zug noch erreicht.",
  ],
  ["de", "Ich hätte den Wagen gern selbst gefahren."],
  [
    "de",
    "Wenn ich das Kind in die Schule gefahren hätte, wäre ich jetzt zu Hause.",
  ],
  ["de", "Er hat den Motor eine halbe Stunde laufen lassen."],
  [
    "de",
    "Sie berichtete, sie habe den Bus am selben Tag nach Hamburg gefahren.",
  ],
  ["de", "Meine Kollegin berichtete, sie habe in Wien ein Auto gemietet."],
  ["de", "Er sagte, er sei an der Universität eingeschrieben."],
  ["de", "Er fragte mich, ob ich hätte warten sollen."],
  ["de", "Wie lange ist er geblieben?"],
  ["de", "Sie meinte, es sei spät geworden."],
  ["de", "Wann ist der Zug angekommen?"],
  ["de", "Warum sind die Preise so stark gestiegen?"],
  ["de", "Ich wollte wissen, wie sich die Lage entwickelt hat."],
  ["de", "Es wurde gefragt, wie viele Jugendliche die Prüfung bestehen."],
  ["de", "Wie viele Leute bleiben über Nacht?"],
  ["de", "Ich kann nur sagen, wie viele Leute am Abend kommen."],
  ["de", "Der Hund hat versucht, über die Straße zu laufen."],
  ["de", "Ich freue mich auf das Wochenende."],
  ["de", "Wir freuen uns darauf, die Gäste bald wiedersehen zu können."],
  ["de", "Wir hielten an, um den Zug weiterfahren zu lassen."],
  ["de", "Wir hoffen, am Morgen weiterfahren zu können."],
  ["de", "Ich kenne das Gerücht, dass mein Bruder geheiratet hat."],
  ["de", "Das Foto, das sie mir geschenkt hat, hängt an der Wand."],
  ["de", "Es ist ein Zeichen, dass der Vertrag unterschrieben wurde."],
  ["de", "Die Probleme, mit denen wir zu kämpfen hatten, sind gelöst."],
  [
    "de",
    "Der Kern der Probleme, mit dem sich die Studie befasst, ist die Finanzierung.",
  ],
  ["de", "Das ist eines der Probleme, mit denen wir täglich zu tun haben."],
  ["de", "Einer der Gründe sind die hohen Gebühren."],
  [
    "de",
    "Einer der Gründe, aus denen wir abgesagt haben, sind die hohen Kosten.",
  ],
  ["de", "Der Grund, aus dem ich absagte, war die fehlende Zeit."],
  ["de", "Mit der langfristigen Wirkung befasst sich das Amt."],
  [
    "de",
    "Die neuen Regeln lassen sich mit den vorliegenden Daten kaum begründen.",
  ],
  ["de", "Sie hat sich mit den neuen Regeln befasst."],
  ["de", "Der Ausschuss befasste sich mit dem neuen Vorschlag."],
  ["de", "Die Stadt beschäftigt sich mit der Idee."],
  ["de", "Das ist mit die beste Lösung für die Stadt."],
  ["de", "Es handelt sich um die aktuellen Probleme."],
  [
    "de",
    "Trotz der nach wie vor erheblichen Schwierigkeiten wird weitergearbeitet.",
  ],
  ["de", "Trotz der erheblich gestiegenen Kosten war der Plan sinnvoll."],
  ["de", "Wegen der neu entwickelten Verfahren sinken die Kosten."],
  [
    "de",
    "Die angesichts der großen Schwierigkeiten notwendige Entscheidung wurde verschoben.",
  ],
  ["de", "Angesichts der hohen Preise müssen wir sparen."],
  [
    "de",
    "Ob die Berichte stimmen und wann die Zeugen kommen, lassen sich nur schwer klären.",
  ],
  [
    "de",
    "Die Fragen, ob die Ergebnisse stimmen und wer dafür verantwortlich ist, lassen sich nicht klären.",
  ],
  ["de", "Die Ziele lassen sich mit den vorhandenen Mitteln erreichen."],
  ["de", "Wie hoch die Kosten sind, wissen wir noch nicht."],
  ["de", "Obwohl der Zug zu spät kam, erreichte sie den Anschluss."],
  ["de", "Wären die Voraussetzungen erfüllt, dann hätten wir die Genehmigung."],
  ["de", "Die Sprecherin sagte, die Daten seien veröffentlicht worden."],
  [
    "de",
    "Wäre die Bank geöffnet gewesen, so hätten wir noch Geld abheben können.",
  ],
  ["de", "Wäre sie früher angekommen, das hätte mich gewundert."],
  [
    "de",
    "Die Stadt plant eine Änderung, obwohl der Ausschuss anderer Meinung ist.",
  ],
  ["en", "I had them label the bags before I left."],
  ["en", "I had the students collect their papers."],
  ["en", "We would have to collect the tickets ourselves."],
  ["en", "You might have had the same problem."],
  ["en", "I shouldn't have to sign this twice."],
  ["en", "We have label printers at work."],
  ["en", "They might have sign language classes on Mondays."],
  ["en", "She would have given the same answer."],
  ["en", "Had the name been specified, we could have checked it."],
  ["en", "Had we been free to leave, we would have gone."],
  ["en", "Had we been given time, we would have finished."],
  ["en", "If I had labeled them earlier, I could have found them."],
  ["en", "If the weather were better, we might have gone out."],
  ["en", "If I knew her, I would tell you."],
  ["en", "If you would like to join us, please reply."],
  ["en", "If you would have a seat, the manager will be with you shortly."],
  ["en", "I forgot calling her, but my phone shows that I did."],
  ["en", "They used to hear the bells at noon."],
  ["en", "The device is used to hear faint sounds."],
  ["en", "The signs are used to warn drivers."],
  ["en", "He manages the advertising budget."],
  ["en", "She refused the invitation."],
  ["en", "I managed two teams before moving abroad."],
  ["en", "The application is considered to meet the requirements."],
  ["en", "They were considered to have left early."],
  ["en", "She was asked to remain silent."],
  ["en", "It is thought to have installed the update automatically."],
  ["en", "The new system is thought to have been installed in May."],
  ["en", "What time did the ferry arrive yesterday?"],
  ["en", "I asked, “When did the train leave?”"],
  ["en", "Do you know who was there?"],
  ["en", "How did the review system work?"],
  ["en", "I know that the reception was due to begin."],
  ["en", "I had known the answer for years."],
  ["en", "Whether the results hold elsewhere is unclear."],
  ["en", "Whether these findings apply to adults remains unclear."],
  ["en", "The number of students who have applied has risen."],
  ["en", "A number of students who applied have withdrawn."],
  ["en", "The number of those who applied was small."],
  ["en", "One of those who withdrew was never contacted."],
  ["en", "Everyone except those who withdrew was contacted."],
  ["en", "The first of those who applied was interviewed."],
  ["en", "The cost of the benefits outweighs the savings."],
  ["en", "The effect of the risks outweighs the likely gains."],
  ["en", "The study and the review have been published."],
  ["en", "The distribution of books and the delivery of meals have stopped."],
  ["en", "Little attention was paid to the final recommendation."],
  [
    "en",
    "The fact that many applications remain incomplete makes comparisons difficult.",
  ],
  ["en", "The claim that the charges remain unpaid is disputed."],
  ["en", "The fact that several concerns remain is not disputed."],
  ["en", "The reports on which this analysis rests have been released."],
  [
    "en",
    "The report recommends that the number of readers have no bearing on the outcome.",
  ],
  ["en", "I would prefer that the committee remain independent."],
  ["en", "It is important that the review remain independent."],
  ["en", "The evidence indicates that there is less traffic."],
  ["en", "The data is still being processed."],
  ["en", "The data are still being processed."],
  ["en", "There are fewer cancellations when people are reminded."],
  ["en", "There is less than one error per page on average."],
  ["de", "Wenn ich die Tür aufgebrochen hätte, wäre er aufgewacht."],
  ["de", "Wenn er das Rad selbst gefahren hätte, wäre er schneller gewesen."],
  [
    "de",
    "Wenn ich die Ware zurückgegeben hätte, hätte ich mein Geld zurückbekommen.",
  ],
  ["de", "Wenn das Rad bereits aufgeladen wäre, könnten wir losfahren."],
  ["de", "Wenn mein Handy aufgeladen wäre, könnte ich dich anrufen."],
  ["de", "Wenn ich allein losgefahren wäre, hätte ich dich nicht getroffen."],
  ["de", "Ich habe das früher gekonnt."],
  ["de", "Die Übung hätte ich auch gekonnt."],
  ["de", "Ich hätte den Mantel umtauschen können."],
  ["de", "Er soll mit dem Zug gefahren sein."],
  ["de", "Sie sagte, sie sei gut ausgebildet."],
  ["de", "Sie behauptete, der Antrag sei gestern geprüft worden."],
  ["de", "Die Studentin erklärte, sie habe in Berlin studiert."],
  ["de", "Sie sagte, sie sei in Berlin immatrikuliert."],
  ["de", "Er erklärte, er habe die Besucher zum Hotel gefahren."],
  ["de", "Er ist mit dem Auto zur Arbeit gefahren."],
  ["de", "Die Sprecherin sagte, die Pläne seien geändert worden."],
  ["de", "Wie viele Besucher kommen tatsächlich am Abend?"],
  ["de", "Wie schnell wächst die Zahl der Anträge?"],
  ["de", "Ich möchte wissen, wie viele Fahrgäste am Abend kommen."],
  ["de", "Wir wissen, wie schnell die Nachfrage steigt."],
  ["de", "Warum habe ich so lange gewartet?"],
  ["de", "Er fragte mich, ob ich helfen könne."],
  ["de", "Er fragte, warum sie so lange gewartet habe."],
  ["de", "Sollte das stimmen, dann würde ich zustimmen."],
  ["de", "Sollte die Nachfrage steigen, würden wir das Angebot erweitern."],
  ["de", "Sollte die Frage noch offen sein, so würde ich warten."],
  ["de", "Er fragte, ob ich würde helfen können."],
  ["de", "Wenn die Zahl der Krankmeldungen zunähme, müsste ich reagieren."],
  ["de", "Die Kosten könnten steigen, wenn die Nachfrage zunähme."],
  ["de", "Wenn die Mehrheit der Teilnehmer zustimmen würde, wäre ich dafür."],
  ["de", "Die Kosten, falls sie überhaupt steigen, lassen sich abschätzen."],
  ["de", "Ob sie kommen, die Ergebnisse lassen sich nur schwer vorhersagen."],
  ["de", "Die Fragen lassen sich nicht beantworten."],
  ["de", "Das lässt sich nicht ohne Weiteres beantworten."],
  ["de", "Die Daten müssten auf einem eigenen Server gespeichert werden."],
  ["de", "Der Zugriff auf die Daten müsste eingeschränkt werden."],
  ["de", "Sie müsste die Daten auf einem zweiten Server speichern."],
  ["de", "Die Frage, ob alle profitieren, bleibt weiterhin offen."],
  [
    "de",
    "Die Einführung der Regeln und die Schulung der Mitarbeiter erfordern Zeit.",
  ],
  ["de", "Es gibt einen Grund, aus dem wir uns hier treffen."],
  ["de", "Das Bild, das ich ihr geschenkt habe, ist sehr alt."],
  ["de", "Das ist das Zeichen, dass der Zug kommt."],
  ["de", "Die Annahme, auf der ihr Modell beruht, trifft zu."],
  ["de", "Die These, auf die sich das Modell stützt, ist falsch."],
  ["de", "Trotz der hohen Kosten wurde der Plan angenommen."],
  ["de", "Er hat den Antrag trotz der Mängel genehmigt."],
  ["de", "Der Plan bedarf einer eingehenden Prüfung."],
  ["de", "Sie braucht noch eine Änderung."],
  ["de", "Wir treffen uns um sieben und essen zusammen."],
  ["de", "Sie blieb zu Hause, um in Ruhe lesen zu können."],
  ["de", "Er musste früh gehen, um den Bus zu erreichen."],
  ["de", "Sie sind früh aufgestanden, um noch etwas zu essen."],
  ["de", "Die Polizei hat die Grenze passiert."],
  ["de", "Wenn er die Grenze passiert hätte, wäre er in Sicherheit gewesen."],
  ["de", "Es heißt, die Eingabe sei nicht ausführbar."],
  ["de", "Das Ergebnis lässt sich so erklären."],
  ["de", "Für diese Reise hätten wir mehr Zeit gebraucht."],
  ["en", "I refused paying customers entry to the hall."],
  ["en", "They refused paying guests a refund."],
  ["en", "We managed advertising campaigns for several charities."],
  ["en", "She was considered to leave too early every day."],
  ["en", "A number of teachers who stayed overnight have already left."],
  ["en", "The number of students who registered online has fallen."],
  ["en", "Those who joined were told to remain silent."],
  ["en", "If I had time, I would have dinner at home."],
  ["en", "If you would have a little patience, I could explain my decision."],
  ["en", "We might have sign language lessons soon."],
  ["en", "Do you know if she asked, “When did the ferry arrive?”"],
  ["en", "He asked us whether we had to remain silent."],
  ["en", "I consider it important to stay."],
  ["en", "I forgot calling her, but my diary shows I did."],
  ["en", "I asked why the trains did arrive on time."],
  [
    "en",
    "They suggested that the distribution of books to local schools be suspended.",
  ],
  ["en", "It is vital that the number of volunteers who apply remain stable."],
  ["en", "Whether this result holds elsewhere remains unclear."],
  ["en", "Had she been given permission, she might have signed it."],
  ["en", "The number of children who study in two schools has risen."],
  ["en", "All the students she asked remain silent in class."],
  ["en", "The benefits of the proposal outweigh the costs."],
  [
    "en",
    "A study of children in four cities and an analysis of school records have raised concerns.",
  ],
  ["en", "The list of risks outweighs the possible gains."],
  ["en", "I am used to work of this kind."],
  ["en", "They discussed what prompted her to change her mind."],
  ["en", "The assignment is used to hear the students perform."],
  ["en", "A few results suggest that the findings apply elsewhere."],
  ["de", "Sie fragte, warum er gelogen habe."],
  ["de", "Die Daten müsste ich vor der Veröffentlichung prüfen."],
  ["de", "Die Daten müsste man vor der Veröffentlichung prüfen lassen."],
  ["de", "Die Zahl der Fälle müsste jetzt geprüft werden."],
  ["de", "Die Zahl der Anträge und die Dauer der Prüfung nehmen zu."],
  ["de", "Ob das stimmt und wie es weitergeht, lassen sich nur schwer sagen."],
  [
    "de",
    "Die Frage, ob sie allein bleiben wollte, und die Frage nach ihrer Arbeit bleiben offen.",
  ],
  ["de", "Für die Beantwortung der Fragen müsste das Amt mehr Zeit haben."],
  ["de", "Die Schüler sind zur Schule gefahren."],
  ["de", "Sie ist nicht studiert, aber sehr belesen."],
  ["de", "Er behauptete, sein Vater sei ein studierter Arzt."],
  ["de", "Sie sagte, die Unterlagen seien bereits geprüft worden."],
  ["de", "Sollte das nicht klappen, ich weiß auch nicht weiter."],
  // A condition that starts with its verb allows both orders afterwards.
  ["de", "Wäre der Bericht vorgelegt worden, wir hätten reagieren können."],
  ["de", "Wäre der Bericht vorgelegt worden, hätten wir reagieren können."],
  ["de", "Hätten wir früher davon erfahren, wir hätten sofort reagiert."],
  ["de", "Hätten wir früher davon erfahren, hätten wir sofort reagiert."],
  [
    "de",
    "Der Umbau könnte die Zahl der Unfälle senken. Sollte sich das Verkehrsaufkommen verdoppeln, ich würde meine Prognose noch einmal prüfen.",
  ],
  [
    "de",
    "Der Umbau könnte die Zahl der Unfälle senken. Sollte sich das Verkehrsaufkommen verdoppeln, würde ich meine Prognose noch einmal prüfen.",
  ],
  ["de", "Sollte die Nachfrage sinken, wir würden den Preis anpassen."],
  ["de", "Sollte die Nachfrage sinken, würden wir den Preis anpassen."],
  [
    "de",
    "Sollten die Kosten steigen, ich müsste meine Entscheidung überdenken.",
  ],
  [
    "de",
    "Sollten die Kosten steigen, müsste ich meine Entscheidung überdenken.",
  ],
  [
    "de",
    "Es fehlt an verlässlichen Angaben. Wären die Daten früher veröffentlicht worden, die Fachleute hätten rechtzeitig reagieren können.",
  ],
  [
    "de",
    "Es fehlt an verlässlichen Angaben. Wären die Daten früher veröffentlicht worden, hätten die Fachleute rechtzeitig reagieren können.",
  ],
  ["de", "Sie sagte, sie habe ihr Kind nach Hause gefahren."],
  ["de", "Er erklärte, sie habe die Unterlagen in der Stadt abgegeben."],
  ["de", "Das Foto, das ich ihr gestern gezeigt habe, ist sehr alt."],
  [
    "de",
    "Die Vermutung, dass sich die Zahl der Anfragen verdoppelt, ist plausibel.",
  ],
  ["de", "Es gibt einen Grund, aus dem wir warten müssen."],
  ["de", "Ob der Erlös die Ausgaben übersteigt, ist unklar."],
  ["de", "Ich weiß, dass die Einführung neuer Regeln Zeit erfordert."],
  ["de", "Der Plan bedarf keiner weiteren Änderung."],
  ["de", "Die Regelung, auf der ihr Anspruch beruht, ist weiterhin gültig."],
  ["de", "Das lässt sich leicht erklären."],
  ["de", "Der Antrag müsste wegen der hohen Kosten abgelehnt werden."],
  ["de", "Die mündlichen Prüfungen lassen sich im Mai abschließen."],
  ["de", "Die Gäste kommen heute Abend, um mit uns zu kochen."],
  ["de", "Die Kinder helfen uns beim Backen."],
  ["de", "Sie wollte beim Umtauschen der Ware helfen."],
];
for (const [lang, original] of preserve) {
  test("unchanged reading / " + original, () => {
    for (const guide of guides) {
      const f = inspect(lang, original, guide);
      expect(f.correction).toBeNull();
      expect(f.points).toHaveLength(0);
      expect(f.draftHint).toBeUndefined();
      expect(f.spellingChoice).toBeUndefined();
    }
  });
}
