import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const review = (response: string, supportLanguage: "de" | "fa" = "fa") =>
  buildCorrectionFeedback({
    language: "de",
    response,
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });
const pairs = [
  // Reporting an opinion with a bare infinitive needs the conditional,
  // while a passive participle keeps the indicative past.
  [
    "Viele Eltern wurde sagen, dass die Fahrt zu teuer ist.",
    "Viele Eltern würden sagen, dass die Fahrt zu teuer ist.",
  ],
  [
    "Die Nachbarn wurde gestern gefragt.",
    "Die Nachbarn wurden gestern gefragt.",
  ],
  // An explicit future auxiliary leaves only the spelling to correct.
  [
    "Ich werde morgen länger warten mussen.",
    "Ich werde morgen länger warten müssen.",
  ],
  // Quantifiers identify the grammatical number even when the predicate
  // follows a longer introductory or subordinate clause.
  ["Viele Studenten hat heute frei.", "Viele Studenten haben heute frei."],
  [
    "Mehrere Familien möchte im Sommer umziehen.",
    "Mehrere Familien möchten im Sommer umziehen.",
  ],
  [
    "Manche Menschen kann ohne Musik nicht arbeiten.",
    "Manche Menschen können ohne Musik nicht arbeiten.",
  ],
  [
    "Einige Frauen muss länger arbeiten.",
    "Einige Frauen müssen länger arbeiten.",
  ],
  ["Viele hätte dort gerne gewohnt.", "Viele hätten dort gerne gewohnt."],
  [
    "Die Ausbildung sind heute besonders wichtig.",
    "Die Ausbildung ist heute besonders wichtig.",
  ],
  [
    "Die Schulen hat im Winter oft geschlossen.",
    "Die Schulen haben im Winter oft geschlossen.",
  ],
  [
    "Wir bleiben hier, weil beide Kinder noch krank ist.",
    "Wir bleiben hier, weil beide Kinder noch krank sind.",
  ],
  [
    "Ich glaube, dass viele Eltern länger arbeiten muss.",
    "Ich glaube, dass viele Eltern länger arbeiten müssen.",
  ],
  [
    "Sie glaubt, dass diese Entscheidung falsch sind.",
    "Sie glaubt, dass diese Entscheidung falsch ist.",
  ],
  // The head remains the subject across the relative clause. If the
  // relative pronoun is itself the subject it also inherits that number.
  [
    "Die Frauen, die in der Stadt wohnt, arbeiten zusammen.",
    "Die Frauen, die in der Stadt wohnen, arbeiten zusammen.",
  ],
  [
    "Viele Leute, die im Ausland arbeiten möchte, lernen Englisch.",
    "Viele Leute, die im Ausland arbeiten möchten, lernen Englisch.",
  ],
  [
    "Die Studentin, die dort arbeiten möchten, spricht Italienisch.",
    "Die Studentin, die dort arbeiten möchte, spricht Italienisch.",
  ],
  [
    "Die Kinder, die dort spielen, lacht.",
    "Die Kinder, die dort spielen, lachen.",
  ],
  [
    "Die Familien, die hier wohnt, hat wenig Zeit.",
    "Die Familien, die hier wohnen, haben wenig Zeit.",
  ],
  // Standard written modal spelling is separate from changing the tense.
  ["Ich muß heute länger bleiben.", "Ich muss heute länger bleiben."],
  ["Er mußte am Montag früh losfahren.", "Er musste am Montag früh losfahren."],
  [
    "Sie sagt, dass man früher gehen muß.",
    "Sie sagt, dass man früher gehen muss.",
  ],
  ["Du mußt die Rechnung prüfen.", "Du musst die Rechnung prüfen."],
  [
    "Wir koennen die Prüfung später wiederholen.",
    "Wir können die Prüfung später wiederholen.",
  ],
  ["Morgen duerfen wir früher gehen.", "Morgen dürfen wir früher gehen."],
  ["Ich müss morgen nach Köln reisen.", "Ich muss morgen nach Köln reisen."],
  [
    "Ich mußte lange warten, weil viele Leute noch im Büro war.",
    "Ich musste lange warten, weil viele Leute noch im Büro waren.",
  ],
  [
    "Sie hat mit dem Bus nach Hause gefahren.",
    "Sie ist mit dem Bus nach Hause gefahren.",
  ],
  [
    "Sie haben mit der Bahn nach Erfurt gefahren.",
    "Sie sind mit der Bahn nach Erfurt gefahren.",
  ],
  ["Der Kurs dauern drei Wochen.", "Der Kurs dauert drei Wochen."],
  ["Kann du den Computer einschalten?", "Kannst du den Computer einschalten?"],
  ["Dürfen ich mein Fahrrad mitnehmen?", "Darf ich mein Fahrrad mitnehmen?"],
  ["Könnt Sie das bitte wiederholen?", "Können Sie das bitte wiederholen?"],
  [
    "Wir weiß schon, wann der Film beginnt.",
    "Wir wissen schon, wann der Film beginnt.",
  ],
  [
    "Ich möchte kommen, aber ich brauchen den Schlüssel.",
    "Ich möchte kommen, aber ich brauche den Schlüssel.",
  ],
  [
    "Meine Mutter wollen heute später kommen.",
    "Meine Mutter will heute später kommen.",
  ],
  [
    "Die Nachbarin, die oben wohnt, arbeiten im Rathaus.",
    "Die Nachbarin, die oben wohnt, arbeitet im Rathaus.",
  ],
  [
    "Der Lehrer, den wir gestern getroffen haben, sprechen drei Sprachen.",
    "Der Lehrer, den wir gestern getroffen haben, spricht drei Sprachen.",
  ],
  ["Der Zug haben heute Verspätung.", "Der Zug hat heute Verspätung."],
  [
    "Das Telefon funktionieren nicht mehr.",
    "Das Telefon funktioniert nicht mehr.",
  ],
  [
    "Die Eltern wohnt in einem kleinen Dorf.",
    "Die Eltern wohnen in einem kleinen Dorf.",
  ],
  [
    "Die beiden Kinder wurde nach Hause gebracht.",
    "Die beiden Kinder wurden nach Hause gebracht.",
  ],
  [
    "Es geben hier viele gute Restaurants.",
    "Es gibt hier viele gute Restaurants.",
  ],
  [
    "Wenn du genug Geld hat, können wir losfahren.",
    "Wenn du genug Geld hast, können wir losfahren.",
  ],
  [
    "Ich warte hier, weil ich noch keinen Termin haben.",
    "Ich warte hier, weil ich noch keinen Termin habe.",
  ],
  [
    "Ich weiß, dass du mehr Zeit braucht.",
    "Ich weiß, dass du mehr Zeit brauchst.",
  ],
  [
    "Wenn ich Urlaub hätten, würde ich reisen.",
    "Wenn ich Urlaub hätte, würde ich reisen.",
  ],
  [
    "Obwohl es lange geregnet haben, sind die Wege trocken.",
    "Obwohl es lange geregnet hat, sind die Wege trocken.",
  ],
  [
    "Ein Mann wartet, weil der Bus noch nicht da sind.",
    "Ein Mann wartet, weil der Bus noch nicht da ist.",
  ],
  [
    "Wir haben heute mit dem Bus nach Prag gefahren.",
    "Wir sind heute mit dem Bus nach Prag gefahren.",
  ],
  [
    "Meine Schwester hat mit dem Auto zur Arbeit gefahren.",
    "Meine Schwester ist mit dem Auto zur Arbeit gefahren.",
  ],
  [
    "Wann habt ihr das letzte Mal nach Hause gekommt?",
    "Wann seid ihr das letzte Mal nach Hause gekommen?",
  ],
  [
    "Gestern habe ich einen Termin vergesst.",
    "Gestern habe ich einen Termin vergessen.",
  ],
  [
    "Ich habe gestern eine Antwort bekommt.",
    "Ich habe gestern eine Antwort bekommen.",
  ],
  ["Hast du eine Nachricht geschreibt?", "Hast du eine Nachricht geschrieben?"],
  [
    "Der Kurs hat nur eine Stunde gedauern.",
    "Der Kurs hat nur eine Stunde gedauert.",
  ],
  ["Wir können unsere Freunde besucht.", "Wir können unsere Freunde besuchen."],
  ["Ich muss morgen früh aufgestanden.", "Ich muss morgen früh aufstehen."],
  ["Die Lehrerin möchte Ärztin wird.", "Die Lehrerin möchte Ärztin werden."],
  [
    "Könnt Sie die Frage bitte beantwortet?",
    "Können Sie die Frage bitte beantworten?",
  ],
  [
    "Wir mussten die Fahrkarten bezahlt, weil die App nicht funktioniert hat.",
    "Wir mussten die Fahrkarten bezahlen, weil die App nicht funktioniert hat.",
  ],
  [
    "Ich bin müde, weil ich wenig geschlafen habe, aber ich möchten bleiben.",
    "Ich bin müde, weil ich wenig geschlafen habe, aber ich möchte bleiben.",
  ],
  [
    "Wir müssen länger arbeiten, wenn der Computer nicht funktionieren.",
    "Wir müssen länger arbeiten, wenn der Computer nicht funktioniert.",
  ],
  [
    "Ich haben eine Nachricht geschreibt, aber du hat nicht geantwortet.",
    "Ich habe eine Nachricht geschrieben, aber du hast nicht geantwortet.",
  ],
  [
    "Heute müssen wir früh gehen, weil es regnen.",
    "Heute müssen wir früh gehen, weil es regnet.",
  ],
] as const;
for (const [draft, expected] of pairs)
  test("German finite agreement / " + draft, () => {
    const result = review(draft);
    expect(result.correction).toBe(expected);
    expect(result.verdict).toBe("not_assessed");
    expect(result.response).toBe(draft);
    expect(
      result.points.some((p) => /\p{Script=Arabic}/u.test(p.explanation)),
    ).toBe(true);
    expect(review(expected).correction).toBeNull();
    expect(review(draft, "de").correction).toBe(expected);
  });
for (const draft of [
  "Sie ist heute krank.",
  // Quantified objects and relative objects must never override the real
  // subject, even when they precede a verb that looks singular.
  "Viele Menschen kennt der neue Bürgermeister noch nicht.",
  // Arbeit is the object of suchen, not the subject of the relative clause.
  "Der Staat hilft den Menschen, die Arbeit suchen.",
  // A relative clause can interrupt a fronted object. The subject can
  // still follow the verb, with or without an intervening adverb.
  "Die Kosten, die der Staat tragen muss, bezahlt die Firma.",
  "Die Kosten, die wir nicht tragen können, bezahlt heute mein Vater.",
  "Die Kinder, die hier spielen, kennt er gut.",
  "Das Buch, das du mir empfohlen hast, lesen meine Eltern.",
  "Die Lehrerin, die dort wohnt, besuchen wir morgen.",
  "Das Fahrrad, das im Keller steht, kaufen die Nachbarn.",
  // The plural complement can determine agreement with sein, even
  // when a singular noun phrase comes first in an embedded clause.
  "Sie glaubt, dass ein Problem die hohen Kosten sein könnten.",
  "Wir denken, dass ein Problem für uns die Kosten sein könnten.",
  "Der Arbeitgeber hat heute geschlossen.",
  "Mein Mitarbeiter arbeitet gerade.",
  "Das Unternehmen ist erfolgreich.",
  "Die Unternehmen sind erfolgreich.",
  "Die Frauen, die ich gestern getroffen habe, wohnen hier.",
  "Die Leute, die das Mädchen besucht, leben in der Stadt.",
  "Die Studentin, die wir heute besuchen wollen, ist krank.",
  "Die Eltern, die ihre Tochter besucht, freuen sich.",
  "Viele Kinder hat sie noch nie gesehen.",
  "Die Schulen und die Universität arbeiten zusammen.",
  "Viele von uns möchten hier bleiben.",
  "Die Wohnung, die ich mieten möchte, ist schön.",
  "Die Kinder, die der Lehrer kennt, lesen viel.",
  "Die Schulen sind in den Ferien geschlossen.",
  "Mehrere haben von der Sitzung erfahren.",
  "Viele kleine Kinder gehen schon früh ins Bett.",
  "Alle Kinder sind zu Hause.",
  "Die Gesellschaft ist im Wandel.",
  // Preserve deliberate plain-ASCII input and references to spellings.
  "Wir koennen die Arbeit gemeinsam erledigen.",
  "Sie duerfen nicht in die Kueche gehen.",
  "Ich habe das Wort „muß“ gelesen.",
  "Wir müssen die Fahrräder prüfen.",
  "Sie musste für das Konzert üben.",
  "Die Mädchen wohnen hier.",
  "Meine Lehrer sprechen Spanisch.",
  "Die Schlüssel liegen auf dem Tisch.",
  "Die Computer funktionieren wieder.",
  "Die Fenster sind offen.",
  "Unsere Zimmer liegen nebeneinander.",
  "Das Mädchen wohnt bei seiner Tante.",
  "Meine Tante und mein Onkel arbeiten hier.",
  "Wir haben uns gefreut und er ist sofort gekommen.",
  "Sie haben einen Termin.",
  "Sie erhalten Ihre Unterlagen morgen.",
  "Ihr ist mittlerweile wieder warm.",
  "Ihr war nicht gut.",
  "Sie sagte, er habe sie gesehen.",
  "Er sei schon im Büro.",
  "Ich hoffe, dass er recht habe.",
  "Sie sagt, dass er das Geld habe.",
  "Die Lehrerin kennen wir schon.",
  "Die Kinder sieht er jeden Tag.",
  "Das Auto haben wir gekauft.",
  "Die Wohnung hat meine Schwester gemietet.",
  "Die Eltern und der Sohn fahren gemeinsam.",
  "Mein Vater und meine Mutter wohnen in Köln.",
  "Es sind drei freie Plätze im Bus.",
  "Es kommen viele Leute.",
  "Es waren einmal zwei Kinder.",
  "Es wurden Briefe verschickt.",
  "Ich habe das Auto nach Berlin gefahren.",
  "Sie hat ihren Vater zum Arzt gefahren.",
  "Ich habe ihn mit dem Taxi nach Hause gefahren.",
  "Ich habe den Zug kommen sehen.",
  "Wir haben gestern lange arbeiten müssen.",
  // Preserve the full infinitive cluster and avoid guessing the tense
  // when the learner may have omitted its finite auxiliary.
  "Ich weiß, was ich morgen erledigen mussen.",
  "Ich weiß, was ich habe erledigen müssen.",
  // A second auxiliary after sein cannot be repaired by infinitivizing it.
  "Heute kann man im Büro sein wird.",
  "Heute kann man im Büro sein.",
  "Ich weiß, dass wir haben warten müssen.",
  "Ihr habt bestimmt schon davon gehört.",
  "Morgen kann die Frage beantwortet werden.",
  "Ich möchte für diese Arbeit bezahlt werden.",
  "Sie muss bis sechs Uhr aufgestanden sein.",
  "Mein Bruder will in wenigen Stunden angekommen sein.",
  "Ich habe die Rechnung bezahlt und er bekommt die Quittung.",
  "Ich muss los, weil sie auf mich wartet.",
  "Wir haben gegessen und sie ist zu spät gekommen.",
  "Haben ihr die Blumen gefallen?",
  "Der Bus hat sie nach Hause gefahren.",
  "Ich will, dass du bleibst.",
  "Die Freunde trifft eine Kollegin.",
  "Die Lehrerin arbeiten zu sehen, macht mir Freude.",
  "Ich schlafe, wenn er mir sagt, dass es spät ist.",
  "Kommen Sie morgen mit?",
  "Wie können wir Ihnen helfen?",
  "Sie können mich jederzeit anrufen.",
  "Wenn ich Zeit habe, helfe ich dir.",
  "Die Frau, der das Haus gehört, arbeitet nebenan.",
  "Der Nachbar, den ich kenne, spricht Französisch.",
  "Weil wir gehen müssen, lernen wir später weiter.",
  "Wenn die Leute kommen, machen wir eine Pause.",
  "Der Bus ist schon abgefahren.",
  "Ihr sind mehrere Fehler aufgefallen.",
  "Es gibt heute keine Karten mehr.",
  "Wir haben morgen frei und können ausschlafen.",
  "Ich würde gerne helfen, wenn ich wüsste, wie.",
  "Ich möchte wissen, wann der Film beginnt.",
  "Die Kinder möchten lange schlafen, weil sie müde sind.",
  "Ich werde morgen zu Hause bleiben.",
  "Wir sollten pünktlich sein.",
  "Sie hat versprochen, dass sie kommt.",
  "Ich bin gegen sieben Uhr zurückgekommen.",
  "Die Lehrerin erklärt, wie man das Problem löst.",
])
  test("preserve German agreement / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );
