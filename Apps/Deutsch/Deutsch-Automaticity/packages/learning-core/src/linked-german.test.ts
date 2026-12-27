// Check agreement, noun inflection and punctuation together, with an
// independently worded control for each case and verb frame.
import { expect, test } from "bun:test";
import { buildCorrectionFeedback as feedback } from "./correction-feedback";

const inspect = (response: string) =>
  feedback({
    language: "de",
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });

// Change the determiner and the adjective as one noun group while the
// verb or punctuation is corrected at its own location in the original.
for (const [source, goal] of [
  [
    "Meine Schwester haben mit eine gute Freundin telefoniert.",
    "Meine Schwester hat mit einer guten Freundin telefoniert.",
  ],
  [
    "Wir sprechen mit die betroffene Personen weil wir ihre Meinung hören möchten.",
    "Wir sprechen mit den betroffenen Personen, weil wir ihre Meinung hören möchten.",
  ],
  [
    "Ich möchte an die neue Fortbildung teilnehmen weil sie für mich wichtig ist.",
    "Ich möchte an der neuen Fortbildung teilnehmen, weil sie für mich wichtig ist.",
  ],
  [
    "Wenn er Zeit hätte würde er an einen zusätzlichen Kurs teilnehmen.",
    "Wenn er Zeit hätte, würde er an einem zusätzlichen Kurs teilnehmen.",
  ],
  [
    "Sie haben mit die neuen Lehrer gesprochen um einen Termin zu vereinbaren.",
    "Sie haben mit den neuen Lehrern gesprochen, um einen Termin zu vereinbaren.",
  ],
  [
    "Die Studien zeigt dass die Methode funktioniert.",
    "Die Studien zeigen, dass die Methode funktioniert.",
  ],
  [
    "Wir hoffen dass sie hat das Paket bekommen.",
    "Wir hoffen, dass sie das Paket bekommen hat.",
  ],
  [
    "Er sagt dass wir haben die Bücher bestellt.",
    "Er sagt, dass wir die Bücher bestellt haben.",
  ],
  [
    "Ich bleibe zu Hause weil ich muss heute noch arbeiten.",
    "Ich bleibe zu Hause, weil ich heute noch arbeiten muss.",
  ],
  [
    "Weil die Preise zu hoch ist wollen wir warten.",
    "Weil die Preise zu hoch sind, wollen wir warten.",
  ],
  [
    "Obwohl die Vorschläge wichtig ist kann die Stadt sie nicht bezahlen.",
    "Obwohl die Vorschläge wichtig sind, kann die Stadt sie nicht bezahlen.",
  ],
  [
    "Die Frage ob die Maßnahmen wirksam sind bleiben offen.",
    "Die Frage, ob die Maßnahmen wirksam sind, bleibt offen.",
  ],
  [
    "Die Bedingungen unter denen wir arbeiten müssen ist schwierig.",
    "Die Bedingungen, unter denen wir arbeiten müssen, sind schwierig.",
  ],
  [
    "Die Theorie auf der sich der Bericht stützt bleiben umstritten.",
    "Die Theorie, auf die sich der Bericht stützt, bleibt umstritten.",
  ],
  [
    "Das Argument auf dem sich der Vorschlag stützt überzeugen mich nicht.",
    "Das Argument, auf das sich der Vorschlag stützt, überzeugt mich nicht.",
  ],
  [
    "Ich habe gehört dass er nach der Reise krank geworden hat.",
    "Ich habe gehört, dass er nach der Reise krank geworden ist.",
  ],
  [
    "Ob die Änderungen den Familien zugutekommen müssen noch geklärt werden.",
    "Ob die Änderungen den Familien zugutekommen, muss noch geklärt werden.",
  ],
  [
    "Hätte man rechtzeitig gehandelt hätte sich die Probleme lösen lassen.",
    "Hätte man rechtzeitig gehandelt, hätten sich die Probleme lösen lassen.",
  ],
  [
    "Die Tatsache dass die Kosten steigen bedeuten nicht dass wir aufgeben müssen.",
    "Die Tatsache, dass die Kosten steigen, bedeutet nicht, dass wir aufgeben müssen.",
  ],
  [
    "Der Sprecher sagte er habe den Zug verpasst und habe am Abend zurückkehren müssen.",
    "Der Sprecher sagte, er habe den Zug verpasst und habe am Abend zurückkehren müssen.",
  ],
] as const)
  test("connected German / " + source, () => {
    const f = inspect(source);
    expect(f.correction).toBe(goal);
    expect(f.verdict).toBe("not_assessed");
    expect(f.points.length).toBeGreaterThan(0);
    expect(inspect(goal).correction).toBeNull();
  });

// Protect real contrasts. Objects may be fronted and the final verb can
// be an infinitive, a quotation, or a lexical part of a verb bracket.
for (const text of [
  "Der Bericht, auf dem die Tasse steht, ist neu.",
  "Die Annahme, auf der das Modell beruht, ist plausibel.",
  "Die Theorie, auf die sich der Bericht stützt, ist nicht neu.",
  "Der Professor, auf den ich gewartet habe, ist hier.",
  "Ich denke an einen interessanten Kurs und möchte nächstes Jahr teilnehmen.",
  "Ich erinnere mich an die guten Gespräche.",
  "Wir denken an die neue Regelung und nehmen an der Diskussion teil.",
  "Wer an die Tür klopft, muss draußen warten.",
  "Sie will an einen anderen Ort ziehen.",
  "Ich mache mich an die schwierige Arbeit.",
  "Der Mann, mit dem wir gesprochen haben, arbeitet hier.",
  "Die Studien untersucht der neue Mitarbeiter.",
  "Die Ergebnisse der Studie zu sehen, war für uns eine Freude.",
  "Die Probleme löst die Lehrerin.",
  "Die Frage bleibt, ob sich die Investition lohnt.",
  "Die Frage, ob die Ergebnisse stimmen, müssen wir noch klären.",
  "Die Tatsache, dass sie bleibt, bedeutet uns sehr viel.",
  "Hätten wir die Rechnung bekommen, hätten wir längst bezahlt.",
  "An dem Projekt werden auch zwei neue Mitarbeiter teilnehmen.",
  "Jeden Morgen kauft sie eine rote Tasche für ihre Tochter.",
  "Wir haben gestern mit dem neuen Lehrer gesprochen.",
  "Ich muss das Rad selbst reparieren lassen.",
  "Er behauptet, er habe die Stadt schon einmal verlassen müssen.",
  "Sie sagt, dass er das Auto hat reparieren lassen.",
  "Der Minister sagte, er habe die Maschine rechtzeitig zurückgebracht.",
  "Die Richterin erklärte, er sei am Morgen zurückgekehrt.",
  "Die Daten erklären die Abweichung.",
  "Warum aber die alte Regel noch gelten soll, ist unklar.",
  "Der Arzt hat die Patientin gestern untersucht.",
  "Wir wollten heute aber die Kinder zuerst besuchen.",
  "Die Preise sind zwar hoch, aber die Qualität stimmt.",
  "Die Waren sind nicht nur günstiger, sondern auch haltbarer.",
  "Die Forscher stellen fest, dass die Tiere keine Wärme abgeben, sondern speichern.",
  "Diese Pflanzen sondern im Sommer eine Flüssigkeit ab.",
  "Wenn die Preise zu hoch sind, wollen wir lieber warten.",
  "Sobald die Kinder zu Hause sind, können wir gehen.",
  "Das ist der Mann, der uns geholfen hat.",
  "Ich frage mich, ob der Vorschlag auch kleineren Unternehmen hilft.",
  "Die Frage, ob es regnen wird, lässt sich nicht beantworten.",
  "Er hat eine Stunde Zeit und wird mit dem Bus fahren.",
  "Sie hat den Wagen nach Berlin gefahren.",
  "Ich bin mit dem Auto gefahren und habe mein Rad zu Hause gelassen.",
  "Es ist bekannt, dass alle Gäste pünktlich gekommen sind.",
  "Wir müssen das neue Verfahren erst testen, bevor wir es empfehlen.",
  "Ich habe mit bis zu fünf Kindern gearbeitet.",
  "Das war eine Frage, mit der niemand gerechnet hatte.",
])
  test("preserve German contrast / " + text, () => {
    const f = inspect(text);
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
  });

// Lowercase imperatives and article case after two-way prepositions
// must coexist with the extra noun entries used for adjective endings.
for (const [response, goal] of [
  ["Den Zug? Den buch am Abend!", null],
  ["Das buch lieber schnell!", null],
  ["Das buch gefällt mir.", "Das Buch gefällt mir."],
  [
    "Ich habe gestern ein gutes buch gelesen.",
    "Ich habe gestern ein gutes Buch gelesen.",
  ],
  [
    "Die Studie beruht auf ein bewährten Modell.",
    "Die Studie beruht auf einem bewährten Modell.",
  ],
  [
    "Die Studie basiert auf ein einfachen Modell.",
    "Die Studie basiert auf einem einfachen Modell.",
  ],
  ["Wir warten auf ein einfaches Modell.", null],
  ["Wir sprechen über ein einfaches Modell.", null],
  ["Diese Theorie basiert auf einem neuen Modell.", null],
] as const)
  test("head and governor / " + response, () =>
    expect(inspect(response).correction).toBe(goal),
  );

// Distinguish certain case changes from the question about number.
// A second possible subject or coordinated verb must keep its own reading.
for (const [source, goal] of [
  [
    "Meine Mutter haben mit meiner Schwester gesprochen.",
    "Meine Mutter hat mit meiner Schwester gesprochen.",
  ],
  [
    "Obwohl die Zahlen richtig war blieb er skeptisch.",
    "Obwohl die Zahlen richtig waren, blieb er skeptisch.",
  ],
  [
    "Ob die Studien relevant ist lässt sich kaum beurteilen.",
    "Ob die Studien relevant sind, lässt sich kaum beurteilen.",
  ],
  [
    "Die Ergebnisse, die uns zur Verfügung steht, reicht noch nicht aus.",
    "Die Ergebnisse, die uns zur Verfügung stehen, reichen noch nicht aus.",
  ],
  [
    "Nach der Reise war er wieder gesund geworden.",
    "Nach der Reise war er wieder gesund geworden.",
  ],
  [
    "Heute sollen kleine Unternehmen helfen.",
    "Heute sollen kleine Unternehmen helfen.",
  ],
  ["Helfen uns neue Regeln wirklich?", "Helfen uns neue Regeln wirklich?"],
  [
    "Der Kurs hilft uns, schneller zu lesen.",
    "Der Kurs hilft uns, schneller zu lesen.",
  ],
  [
    "Meine Schwester haben die Freunde besucht.",
    "Meine Schwester haben die Freunde besucht.",
  ],
  [
    "Mein Bruder und ich haben den Arzt besucht.",
    "Mein Bruder und ich haben den Arzt besucht.",
  ],
  [
    "Die Bedingungen, unter denen wir arbeiten müssen, kennt die Regierung.",
    "Die Bedingungen, unter denen wir arbeiten müssen, kennt die Regierung.",
  ],
  [
    "Welche Studien die Gruppe heute zeigen wird, ist unklar.",
    "Welche Studien die Gruppe heute zeigen wird, ist unklar.",
  ],
  [
    "Unter den Bedingungen, die die Regierung festgelegt hat, waren wir erfolgreich.",
    "Unter den Bedingungen, die die Regierung festgelegt hat, waren wir erfolgreich.",
  ],
  [
    "Wir blicken auf die Daten, auf denen die Theorie beruht.",
    "Wir blicken auf die Daten, auf denen die Theorie beruht.",
  ],
  [
    "Ob die Zahlen stimmen, müssen wir überprüfen.",
    "Ob die Zahlen stimmen, müssen wir überprüfen.",
  ],
] as const)
  test("independent dative and subject / " + source, () => {
    const f = inspect(source);
    expect(f.correction).toBe(source === goal ? null : goal);
    expect(f.verdict).toBe("not_assessed");
    expect(inspect(goal).correction).toBeNull();
  });

// Ask about number and keep the unambiguous change in the explanation.
test("a choice about one noun does not erase the other dative plural", () => {
  const f = inspect(
    "Wir rechnen mit die neuen Folgen und mit den bekannten Problem.",
  );
  expect(f.correction).toBeNull();
  expect(f.draftHint).toContain("mit den neuen Folgen");
  expect(f.draftHint).toContain("mit dem bekannten Problem");
  expect(f.draftHint).toContain("mit den bekannten Problemen");
});

// Check each predicate against its own subject in a connected response.
// A second pass must not find another repair in the proposed answer.
for (const [response, goal] of [
  [
    "Ich freue mich auf deinen Brief weil wir haben viel zu besprechen.",
    "Ich freue mich auf deinen Brief, weil wir viel zu besprechen haben.",
  ],
  [
    "Ich komme heute nicht weil ich habe viel zu tun.",
    "Ich komme heute nicht, weil ich viel zu tun habe.",
  ],
  [
    "Er geht nach Hause weil er hat keine Zeit.",
    "Er geht nach Hause, weil er keine Zeit hat.",
  ],
  [
    "Ich bleibe heute zu Hause weil ich bin krank.",
    "Ich bleibe heute zu Hause, weil ich krank bin.",
  ],
  [
    "Ich konnte nicht kommen weil ich musste lange arbeiten.",
    "Ich konnte nicht kommen, weil ich lange arbeiten musste.",
  ],
  [
    "Wir sind zufrieden obwohl es war sehr teuer.",
    "Wir sind zufrieden, obwohl es sehr teuer war.",
  ],
  [
    "Wenn ich habe Zeit besuche ich meine Eltern.",
    "Wenn ich Zeit habe, besuche ich meine Eltern.",
  ],
  [
    "Die Studien zeigt dass wir müssen mehr tun.",
    "Die Studien zeigen, dass wir mehr tun müssen.",
  ],
  [
    "Ich glaube dass du hast recht und dass er braucht mehr Zeit.",
    "Ich glaube, dass du recht hast und dass er mehr Zeit braucht.",
  ],
  [
    "Weil ich bin krank ich bleibe heute zu Hause.",
    "Weil ich krank bin, bleibe ich heute zu Hause.",
  ],
  [
    "Ich freue mich weil du hast heute Geburtstag.",
    "Ich freue mich, weil du heute Geburtstag hast.",
  ],
  [
    "Obwohl wir waren müde wir haben weitergearbeitet.",
    "Obwohl wir müde waren, haben wir weitergearbeitet.",
  ],
  [
    "Ich habe ihm gesagt dass wir haben keine Zeit mehr.",
    "Ich habe ihm gesagt, dass wir keine Zeit mehr haben.",
  ],
] as const) {
  test("connected predicates / " + response, () => {
    const f = inspect(response);
    expect(f.response).toBe(response);
    expect(f.correction).toBe(goal);
    expect(f.verdict).toBe("not_assessed");
    expect(f.points.length).toBeGreaterThanOrEqual(2);
    expect(inspect(goal).correction).toBeNull();
  });
}

// Preserve possessives, reported words and already final verbs.
for (const response of [
  "Wenn ich Zeit habe, besuche ich meine Eltern.",
  "Wenn ich Zeit habe, meine ich etwas anderes.",
  "Wenn ich meine Eltern besuche, freue ich mich.",
  "Wenn ich meine, dass ich Zeit habe, besuche ich sie.",
  "Wenn ich Zeit habe, besuche ich meine Mutter.",
  "Wenn ich Zeit habe, kommen meine Eltern zu mir.",
  "Ich komme, weil ich noch viel zu tun habe.",
  "Ich glaube, dass du recht hast und dass er Zeit braucht.",
  "Ich weiß, dass er das Buch hat lesen müssen.",
  "Er sagt, dass wir viel zu wenig Zeit haben.",
  "Ich kann gehen, weil ich meine Arbeit beendet habe.",
  "Wir wissen, dass wir mehr tun müssen.",
  "Ich komme, weil ich morgen arbeiten muss.",
  "Weil ich krank bin, bleibe ich heute zu Hause.",
  "Ich bleibe heute zu Hause, weil ich krank bin.",
  "Wir sind zufrieden, obwohl es sehr teuer war.",
  "Ich bin froh, dass sie hier ist und dass er hier bleibt.",
  "Er sagt, dass sie zu Hause ist und morgen zur Arbeit geht.",
  "Ich komme, weil ich nicht nur Zeit habe, sondern auch helfen möchte.",
  "Obwohl wir müde waren, haben wir weitergearbeitet.",
  "Sie schreibt: „Weil ich bin krank.“",
  "Sie sagt, dass er Geburtstag hat.",
]) {
  test("preserve embedded reading / " + response, () => {
    const f = inspect(response);
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
    expect(f.verdict).toBe("not_assessed");
  });
}
