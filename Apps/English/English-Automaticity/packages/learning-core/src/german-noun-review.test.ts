import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { germanNounReview } from "./german-noun-review";

const review = (response: string, supportLanguage: "fa" | "de" | "en" = "fa") =>
  buildCorrectionFeedback({
    language: "de",
    response,
    verdict: "not_assessed",
    openWriting: true,
    supportLanguage,
  });

const examples = [
  // The passive subject and an explicit transitive verb disambiguate
  // feminine der. Preserve the learner's already correct adjective.
  [
    "Im Seminar wurde der neue Theorie diskutiert.",
    "Im Seminar wurde die neue Theorie diskutiert.",
  ],
  [
    "Wir wechseln uns ab, weil wir der gleiche Arbeit machen.",
    "Wir wechseln uns ab, weil wir die gleiche Arbeit machen.",
  ],
  // In an infinitive clause the verb, not ohne alone, licenses this object.
  [
    "Sie ging, ohne der hohen Preis zu bezahlen.",
    "Sie ging, ohne den hohen Preis zu bezahlen.",
  ],
  // An explicit determiner can settle the adjective ending even when
  // the governing verb is a long way away or in another clause.
  [
    "Obwohl wir einen wichtige Beitrag leisten, fehlt uns die Zeit.",
    "Obwohl wir einen wichtigen Beitrag leisten, fehlt uns die Zeit.",
  ],
  [
    "Die Nachricht kam an einem kalte Abend.",
    "Die Nachricht kam an einem kalten Abend.",
  ],
  [
    "Wir konnten uns trotz einer lange Diskussion einigen.",
    "Wir konnten uns trotz einer langen Diskussion einigen.",
  ],
  [
    "Wir schätzen die Vielfalt der unterschiedliche Berufe.",
    "Wir schätzen die Vielfalt der unterschiedlichen Berufe.",
  ],
  [
    "Der Beginn einer neue Ausbildung ist oft schwierig.",
    "Der Beginn einer neuen Ausbildung ist oft schwierig.",
  ],
  [
    "Man braucht einen klarer Plan für die Sitzung.",
    "Man braucht einen klaren Plan für die Sitzung.",
  ],
  [
    "Er hat einen sehr gutes Eindruck hinterlassen.",
    "Er hat einen sehr guten Eindruck hinterlassen.",
  ],
  [
    "Im Gespräch nannte sie einen anderes Grund.",
    "Im Gespräch nannte sie einen anderen Grund.",
  ],
  [
    "Wir suchen ein passendes Thema für einen kurze Vortrag.",
    "Wir suchen ein passendes Thema für einen kurzen Vortrag.",
  ],
  [
    "Das ist eine guten Möglichkeit, sich zu informieren.",
    "Das ist eine gute Möglichkeit, sich zu informieren.",
  ],
  [
    "Ich finde, dass die ganzen Arbeit umsonst war.",
    "Ich finde, dass die ganze Arbeit umsonst war.",
  ],
  [
    "Das gesamte Team kennt das neue Projekt und das alten System.",
    "Das gesamte Team kennt das neue Projekt und das alte System.",
  ],
  // Definite and negative determiners govern weak plural adjectives.
  // Bare adjectives and unmarked quantifiers have different endings.
  [
    "Am Ende stellten die junge Frauen ihre Projekte vor.",
    "Am Ende stellten die jungen Frauen ihre Projekte vor.",
  ],
  [
    "Ich habe keine weitere Fragen zu diesem Thema.",
    "Ich habe keine weiteren Fragen zu diesem Thema.",
  ],
  [
    "Alle wichtige Entscheidungen wurden im Mai getroffen.",
    "Alle wichtigen Entscheidungen wurden im Mai getroffen.",
  ],
  [
    "Unsere neue Kollegen arbeiten schon sehr selbstständig.",
    "Unsere neuen Kollegen arbeiten schon sehr selbstständig.",
  ],
  [
    "Wer bezahlt die zusätzliche Kosten für das Seminar?",
    "Wer bezahlt die zusätzlichen Kosten für das Seminar?",
  ],
  [
    "Wir konnten die verschiedene Meinungen gut vergleichen.",
    "Wir konnten die verschiedenen Meinungen gut vergleichen.",
  ],
  // A fixed-case preposition or existing dative plural can recover
  // the rest of the noun phrase without guessing a movement direction.
  [
    "Der Erfolg hängt von die wirtschaftliche Situation ab.",
    "Der Erfolg hängt von der wirtschaftlichen Situation ab.",
  ],
  [
    "Das Ergebnis passt zu diesem neuen Theorie.",
    "Das Ergebnis passt zu dieser neuen Theorie.",
  ],
  [
    "Aus diese Gründen haben wir den Antrag zurückgezogen.",
    "Aus diesen Gründen haben wir den Antrag zurückgezogen.",
  ],
  [
    "Der Bericht stammt von der zuständigen Behörden.",
    "Der Bericht stammt von den zuständigen Behörden.",
  ],
  [
    "Wir sprachen von die Vorteile einer frühen Anmeldung.",
    "Wir sprachen von den Vorteilen einer frühen Anmeldung.",
  ],
  [
    "Der Verein setzt sich für der Schutz der Tiere ein.",
    "Der Verein setzt sich für den Schutz der Tiere ein.",
  ],
  [
    "Die Gebühren für das Abschluss sind zu hoch.",
    "Die Gebühren für den Abschluss sind zu hoch.",
  ],
  [
    "Für einem Praktikum brauchen Sie eine Bestätigung.",
    "Für ein Praktikum brauchen Sie eine Bestätigung.",
  ],
  [
    "Die Summe reicht für den weiteren Ausgaben.",
    "Die Summe reicht für die weiteren Ausgaben.",
  ],
  [
    "Wenn wir von die Nachteile sprechen, vergessen wir die positive Aspekte.",
    "Wenn wir von den Nachteilen sprechen, vergessen wir die positiven Aspekte.",
  ],
  [
    "Sie möchte bitte ein Tisch für den Abend reservieren.",
    "Sie möchte bitte einen Tisch für den Abend reservieren.",
  ],
  [
    "Sie wollen im Winter ein Kurs besuchen.",
    "Sie wollen im Winter einen Kurs besuchen.",
  ],
  [
    "Ich habe gestern leider kein Platz gefunden.",
    "Ich habe gestern leider keinen Platz gefunden.",
  ],
  ["Das Paket kommt aus das Ausland.", "Das Paket kommt aus dem Ausland."],
  [
    "Wir buchen nächste Woche ein Flug.",
    "Wir buchen nächste Woche einen Flug.",
  ],
  [
    "Sie schreibt jeden Monat ein Brief.",
    "Sie schreibt jeden Monat einen Brief.",
  ],
  [
    "Heute brauchen wir für die Küche ein Schrank.",
    "Heute brauchen wir für die Küche einen Schrank.",
  ],
  [
    "Sie hat sich gestern ein neuen Rucksack gekauft.",
    "Sie hat sich gestern einen neuen Rucksack gekauft.",
  ],
  [
    "Wir suchen schon seit zwei Wochen ein Kindergarten.",
    "Wir suchen schon seit zwei Wochen einen Kindergarten.",
  ],
  [
    "Ich muss dringend ein Zahnarzt anrufen.",
    "Ich muss dringend einen Zahnarzt anrufen.",
  ],
  [
    "Sie fährt mit die Straßenbahn zum Markt.",
    "Sie fährt mit der Straßenbahn zum Markt.",
  ],
  [
    "Mit die U-Bahn komme ich pünktlich an.",
    "Mit der U-Bahn komme ich pünktlich an.",
  ],
  [
    "Ich bin mit den Zug bis Bremen gefahren.",
    "Ich bin mit dem Zug bis Bremen gefahren.",
  ],
  [
    "Ich reise zuerst mit den Bus und mit die S-Bahn weiter.",
    "Ich reise zuerst mit dem Bus und mit der S-Bahn weiter.",
  ],
  [
    "Wir kommen mit unsere neue Nachbarin.",
    "Wir kommen mit unserer neuen Nachbarin.",
  ],
  [
    "Ich habe von mein älteren Bruder gelernt.",
    "Ich habe von meinem älteren Bruder gelernt.",
  ],
  [
    "Von eure Schwester habe ich lange nichts gehört.",
    "Von eurer Schwester habe ich lange nichts gehört.",
  ],
  [
    "Ich wohne seit mein Geburtstag hier.",
    "Ich wohne seit meinem Geburtstag hier.",
  ],
  [
    "Sie wartet seit fast vier Tage auf die Lieferung.",
    "Sie wartet seit fast vier Tagen auf die Lieferung.",
  ],
  [
    "Wir sind vor ungefähr zwölf Jahre umgezogen.",
    "Wir sind vor ungefähr zwölf Jahren umgezogen.",
  ],
  [
    "Wir fahren mit unsere Freunde zur Arbeit.",
    "Wir fahren mit unseren Freunden zur Arbeit.",
  ],
  [
    "Seit zwei lange Monate ist der Laden geschlossen.",
    "Seit zwei langen Monaten ist der Laden geschlossen.",
  ],
  [
    "Wir hören oft von ihren zwei Kinder.",
    "Wir hören oft von ihren zwei Kindern.",
  ],
  ["Der Ball ist von meine Eltern.", "Der Ball ist von meinen Eltern."],
  [
    "Sie spielt mit ihre Kindern im Park.",
    "Sie spielt mit ihren Kindern im Park.",
  ],
  [
    "Ich habe meiner Tante letzte Woche ein Brief geschickt.",
    "Ich habe meiner Tante letzte Woche einen Brief geschickt.",
  ],
  [
    "Er hat für uns heute Abend ein Tisch reserviert.",
    "Er hat für uns heute Abend einen Tisch reserviert.",
  ],
  [
    "Sie hat ihrem Nachbarn zur Hochzeit ein Blumenstrauß geschenkt.",
    "Sie hat ihrem Nachbarn zur Hochzeit einen Blumenstrauß geschenkt.",
  ],
  [
    "Wir möchten nach dem Essen ein Kaffee bestellen.",
    "Wir möchten nach dem Essen einen Kaffee bestellen.",
  ],
  [
    "Könnten Sie mir bitte ein Stadtplan geben?",
    "Könnten Sie mir bitte einen Stadtplan geben?",
  ],
  [
    "Ich brauche für morgen ein neuen Regenschirm.",
    "Ich brauche für morgen einen neuen Regenschirm.",
  ],
  [
    "Ich habe gestern im Zentrum ein große Tasche gekauft.",
    "Ich habe gestern im Zentrum eine große Tasche gekauft.",
  ],
  [
    "Wir haben in der Innenstadt ein Parkplatz gefunden.",
    "Wir haben in der Innenstadt einen Parkplatz gefunden.",
  ],
  [
    "Ich möchte mit meine Schwester ein Ausflug machen.",
    "Ich möchte mit meiner Schwester einen Ausflug machen.",
  ],
  [
    "Ich brauche ein neue Wohnung in Bonn.",
    "Ich brauche eine neue Wohnung in Bonn.",
  ],
  ["Sie sucht schon lange ein wohnung.", "Sie sucht schon lange eine Wohnung."],
  ["Ein Wohnung ist noch frei.", "Eine Wohnung ist noch frei."],
  [
    "Ich habe eine Problem mit dem Drucker.",
    "Ich habe ein Problem mit dem Drucker.",
  ],
  [
    "Wir haben keine problem mit dem Wetter.",
    "Wir haben kein Problem mit dem Wetter.",
  ],
  [
    "Ich möchte ein Termin für die Beratung.",
    "Ich möchte einen Termin für die Beratung.",
  ],
  [
    "Wir brauchen noch ein Tisch für die Küche.",
    "Wir brauchen noch einen Tisch für die Küche.",
  ],
  [
    "Du hast ein Brief von der Bank bekommen.",
    "Du hast einen Brief von der Bank bekommen.",
  ],
  [
    "Ich schreibe ein Bericht für die Schule.",
    "Ich schreibe einen Bericht für die Schule.",
  ],
  ["Ich brauche eine neues Formular.", "Ich brauche ein neues Formular."],
  [
    "Ich habe eine neues wohnung gefunden.",
    "Ich habe eine neue Wohnung gefunden.",
  ],
  [
    "Wir suchen ein kleines wohnung mit ein Balkon.",
    "Wir suchen eine kleine Wohnung mit einem Balkon.",
  ],
  [
    "Sie wohnt bei ihre Freundin in Dresden.",
    "Sie wohnt bei ihrer Freundin in Dresden.",
  ],
  ["Der Brief ist für mein Vater.", "Der Brief ist für meinen Vater."],
  ["Es geht um ein wichtigen Antrag.", "Es geht um einen wichtigen Antrag."],
  [
    "Ich habe heute keine zeit für den Kurs.",
    "Ich habe heute keine Zeit für den Kurs.",
  ],
  ["Ich gehe jeden tag ins Büro.", "Ich gehe jeden Tag ins Büro."],
  ["Mein tag beginnt früh.", "Mein Tag beginnt früh."],
  [
    "In meiner freizeit zeichne ich gern.",
    "In meiner Freizeit zeichne ich gern.",
  ],
  ["Das bild an der wand ist von dir.", "Das Bild an der Wand ist von dir."],
  [
    "Meine wohnung ist größer als dein zimmer.",
    "Meine Wohnung ist größer als dein Zimmer.",
  ],
  [
    "Vielen Dank für Ihre nachricht und die schnelle antwort.",
    "Vielen Dank für Ihre Nachricht und die schnelle Antwort.",
  ],
  [
    "Ich warte seit drei Tage auf das Ergebnis.",
    "Ich warte seit drei Tagen auf das Ergebnis.",
  ],
  [
    "Seit zwei Monate habe ich ein Job.",
    "Seit zwei Monaten habe ich einen Job.",
  ],
  [
    "Sie fährt mit ihren Freunde ans Meer.",
    "Sie fährt mit ihren Freunden ans Meer.",
  ],
  [
    "Wir spielen mit den Kinder im Garten.",
    "Wir spielen mit den Kindern im Garten.",
  ],
  [
    "Mit zwei Koffer ist die Reise anstrengend.",
    "Mit zwei Koffern ist die Reise anstrengend.",
  ],
  [
    "Ich spreche mit einem freund über eine neues Projekt.",
    "Ich spreche mit einem Freund über ein neues Projekt.",
  ],
  [
    "Wir brauchen einen Termin, weil wir ein problem mit der heizung haben.",
    "Wir brauchen einen Termin, weil wir ein Problem mit der Heizung haben.",
  ],
] as const;
for (const [draft, reference] of examples) {
  test("German noun phrase / " + draft, () => {
    const report = review(draft);
    expect(report.verdict).toBe("not_assessed");
    expect(report.response).toBe(draft);
    expect(report.correction).toBe(reference);
    expect(review(reference).correction).toBeNull();
  });
}
test("explain noun revisions in the learner's support language", () => {
  const draft = "Wir fahren mit den Kinder zum See.";
  for (const [support, script] of [
    ["fa", /\p{Script=Arabic}/u],
    ["de", /Dativ/u],
    ["en", /dative/iu],
  ] as const) {
    const result = review(draft, support);
    expect(result.points[0]?.explanation).toMatch(script);
    expect(result.correction).toBe("Wir fahren mit den Kindern zum See.");
  }
});

for (const clean of [
  // These infinitives name activities. A plural noun with identical
  // spelling must not replace the neuter form.
  "Durch das Arbeiten im Garten komme ich zur Ruhe.",
  "Für das Reisen fehlt mir die Zeit.",
  "Sie hat mit dem Arbeiten aufgehört.",
  "Durch das gemeinsame Arbeiten haben wir viel gelernt.",
  // Check prepositions in participial modifiers and true dative recipients.
  "Die wegen des Umbaus geschlossene Schule öffnet morgen.",
  "Hier wird der alten Frau geholfen.",
  "Er ging, ohne der jungen Frau zu helfen.",
  "Viele Menschen riskieren ihre Leben.",
  "Dieses Buch hat mein ganzes Leben verändert.",
  "Die neuen Zimmer sind groß.",
  // A relative pronoun and an indefinite adjective can both resemble
  // articles or nouns. Keep the following independent phrase intact.
  "Sie spricht mit Familien, die verschiedene Kurse besuchen.",
  "Es gibt Schüler, die junge Kinder betreuen.",
  "Es hat eine gewisse Zeit gedauert.",
  "Wir hören von einer gewissen Entwicklung.",
  "Die Tiere kämpfen um ihre Leben.",
  // Ambiguous forms, relative pronouns and genitive dependents must
  // not be forced into the noun phrase of a preceding preposition.
  "Nach der Wahl einer neuen Regierung änderte sich vieles.",
  "Sie sprach über die Kosten der notwendigen Maßnahmen.",
  "Viele junge Menschen wollen im Ausland studieren.",
  "Zwei gute Gründe reichen mir.",
  "Die folgenden Fragen sind für die Diskussion wichtig.",
  "Eine gute Ausbildung allein reicht nicht aus.",
  "Niemand weiß, was für ein Abschluss nötig ist.",
  "Die Person, für die meine Mutter arbeitet, kommt aus Bonn.",
  "Sie ging, ohne einer Freundin etwas zu sagen.",
  "Das ist wichtig für der Öffentlichkeit zugängliche Räume.",
  "Die Antworten der anderen Studenten waren kürzer.",
  "Die Schüler, die wenig lernen, brauchen Zeit.",
  "Sie arbeitet mit der Frau, die nebenan wohnt.",
  "Diese Arbeit hat auch ihre guten Seiten.",
  "Die neuen Mitarbeiter kennen ihre Rechte.",
  "Wir denken, dass diese Frage eine wichtige Rolle spielt.",
  "In der Gesellschaft treffen verschiedene Meinungen aufeinander.",
  "Die Firma investiert in die Bildung ihrer Mitarbeiter.",
  "Wir sprechen im Seminar über das Leben auf dem Land.",
  "Diese Menschen leben seit vielen Jahren hier.",
  "Wir arbeiten mit einem sehr guten Team.",
  "Einen neuen Lehrer haben wir schon gefunden.",
  "Der Lehrer ist zufrieden, weil die Kinder gern lesen.",
  "Sie denkt, dass ein Flug nach Rom im Winter billig ist.",
  "Mit ihr Auto zu fahren ist kein Problem.",
  "Ich habe gerade erfahren, dass ein Freund von mir anruft.",
  "Unser Nachbar hat mir ein Paket für meine Schwester gegeben.",
  "Ich möchte, dass ein Freund den Tisch für uns reserviert.",
  "Sie möchte als Ärztin ein Jahr im Ausland arbeiten.",
  "Die Freunde ihrer Schwester haben sich vor zwei Tagen getroffen.",
  "Wir haben für den Kindergarten ein Bild gemalt.",
  "Ich habe für morgen ein Zimmer im Hotel reserviert.",
  "Wir brauchen für heute kein Auto.",
  "Mit meinen beiden Freunden nehme ich die Straßenbahn.",
  "Wir hören oft von unseren zwei Kindern.",
  "Ich fahre mit der U-Bahn oder mit dem Zug zur Arbeit.",
  "Er ist mit den Zügen der Bahn zufrieden.",
  "Die Frau, mit der Herr Bauer einkauft, ist meine Mutter.",
  "Der Kollege, mit dem Frau Winter telefoniert, hat Urlaub.",
  "Wir fahren mit zwei Jahre alten Fahrrädern.",
  "Der Laden bleibt für ungefähr drei Monate geschlossen.",
  "Vor einer Woche hat mir ein Freund einen Brief geschickt.",
  "Ich habe gehört, dass ein Freund den Tisch reserviert hat.",
  "Ich frage mich, ob ein Brief angekommen ist.",
  "Er hat mir gestern erklärt, wie ein Regenschirm funktioniert.",
  "Heute habe ich erfahren, dass ein Parkplatz frei ist.",
  "Sie möchte später einmal ein guter Arzt werden.",
  "Bei der Arbeit ist ein Regenschirm überflüssig.",
  "Wir möchten, dass ein Tisch für die Kinder frei bleibt.",
  "Wir haben der Nachbarin zur Hochzeit einen Blumenstrauß geschenkt.",
  "Ich habe der Post den Brief gegeben.",
  "Der Ort, von dem meine Eltern erzählen, liegt am Meer.",
  "Wir warten seit fast zwei Jahren auf eine Wohnung.",
  "Ich möchte nur ein bisschen Kaffee trinken.",
  "Den Brief hat sie gestern geschickt.",
  "Einen Termin hat er noch frei.",
  "Meinen Vater hat die Arbeit müde gemacht.",
  "Den Antrag hat er schon unterschrieben.",
  "Einen Tag ist sie in Berlin.",
  "Ich möchte ihr Zeit geben.",
  "Ich habe ihr Arbeit angeboten.",
  "Ich will ihr Hilfe anbieten.",
  "Wir wollen ihr Urlaub ermöglichen.",
  "Ich habe meiner Tante am Abend geholfen.",
  "Ich möchte meinem Freund die Küche zeigen.",
  "Mein Vater hat der Schule einen Brief geschrieben.",
  "Ich schreibe meiner Freundin eine Nachricht.",
  "Wir haben dem Arzt vertraut.",
  "Ich möchte ein guter Freund sein.",
  "Er will ein guter Arzt werden.",
  "Der Mutter ist kalt.",
  "Ich sehe meinem Vater zu.",
  "Um einem Freund zu helfen, muss ich erst Zeit haben.",
  "Er fragt, was das für ein Tisch ist.",
  "Wir haben einen Tisch, an dem alle sitzen können.",
  "Es hat ein neuer Kurs begonnen.",
  "Heute hat ein Termin gereicht.",
  "Mir ist ein schöner Tag lieber als Regen.",
  "Sie liest die Bild im Zug.",
  "Mein Vater sagt, dass wir die Kinder nicht fragen sollen.",
  "Ich trinke gern Kaffee, während die Kinder lesen.",
  "Ich habe ihr Zimmer nicht betreten.",
  "Der Preis einer Wohnung ist oft zu hoch.",
  "Wir helfen bei die Wohnung betreffenden Fragen.",
  "Sie spielt mit zwei Jahre alten Kindern.",
  "Wir waren bei der Arbeit mit dem Computer beschäftigt.",
  "Wir haben seit vier Wochen Ferien.",
  "Ich bin seit zwei Jahren hier.",
  "Die Arbeit dauert drei Tage.",
  "Wir fahren für zehn Tage nach Italien.",
  "Sie spielt mit den Mädchen.",
  "Er ist mit zwei Autos unterwegs.",
  "Sie lebt bei ihren Eltern.",
  "Die Fenster unserer Wohnung sind neu.",
  "Während der letzten Tage war ich krank.",
  "Meine Zimmer sind hell und freundlich.",
  "Das ist der Schlüssel eines Freundes.",
  "So lange hat mein Freund noch nie gewartet.",
  "Heute kommt ein neuer Brief.",
  "Es ist ein schöner Tag.",
  "Was ist das für ein Termin?",
  "Ich weiß nicht, was für ein Job zu mir passt.",
  "Der Laden, vor dem mein Freund wartet, ist geschlossen.",
  "Das ist die Kollegin, mit der Herr Bauer arbeitet.",
  "Ich weiß, dass mein Bruder eine Wohnung sucht.",
  "Wir haben ein neues Zimmer gebucht.",
  "Die Leute, die arbeiten, haben wenig Zeit.",
  "Er kann sie fragen, wann sie kommen.",
  "Wer möchte die Antworten lesen?",
  "Die Arbeit von Frau Sommer gefällt mir.",
  "Ich möchte meine Freunde besuchen.",
  "Die Tageskarte gilt für den Bus und die Bahn.",
  "Sie haben die Wohnung meiner Mutter verkauft.",
  "Wir suchen eine Wohnung in der Nähe des Bahnhofs.",
  "In der Nähe stehen drei Häuser.",
  "Die Anträge sind bei der Stadt eingegangen.",
  "Wir halten uns an die von der Schule vereinbarten Termine.",
  "Er ist bei der Arbeit sehr konzentriert.",
  "Sie haben mir einen großen Gefallen getan.",
  "Der Arzt, mit dem Frau Winter spricht, ist sehr freundlich.",
  "Im Text steht „ein wohnung“ als Beispiel.",
  "Das ist ihr Problem, nicht meines.",
  "Für uns ist ein Termin am Mittwoch besser.",
  "Am Telefon hat ein Freund nach dir gefragt.",
  "Ich habe meine Zimmer selbst gestrichen.",
]) {
  test("leave German noun context unchanged / " + clean, () => {
    expect(review(clean).correction).toBeNull();
  });
}
// A relative pronoun and an infinitive clause do not license noun edits.
// Check this layer separately from the agreement and spelling detectors.
test("do not treat dependent clause boundaries as article evidence", () => {
  for (const draft of [
    "Ohne dem Leiter zu widersprechen, stellte sie eine Frage.",
    "Der Staat hilft den Menschen, die Arbeit suchen.",
  ])
    expect(germanNounReview(draft, "de")).toEqual([]);
});

// An inconsistent group alone cannot distinguish a singular article
// mistake from a plural adjective mistake. Do not invent a reading.
test("do not infer number or case from a conflicting determiner alone", () => {
  for (const draft of [
    "Er will seine ganze Leben auf dem Land verbringen.",
    "Hier beginnt der neue Woche.",
  ])
    expect(germanNounReview(draft, "de")).toEqual([]);
});

test("von ... aus describes a viewpoint, never a dative object of aus", () => {
  expect(germanNounReview("Man sieht vom Bus aus das Hotel.", "de")).toEqual(
    [],
  );
});
