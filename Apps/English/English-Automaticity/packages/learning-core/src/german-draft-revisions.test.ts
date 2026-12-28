import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const missed = [
  ["Ihr ist heute sehr leise.", "Ihr seid heute sehr leise."],
  ["Ich brauche ein neuen Pass.", "Ich brauche einen neuen Pass."],
  ["Er braucht ein neuen Mantel.", "Er braucht einen neuen Mantel."],
  [
    "Ich habe gestern eine Pizza geesst.",
    "Ich habe gestern eine Pizza gegessen.",
  ],
  ["Sie hat die Suppe gegesst.", "Sie hat die Suppe gegessen."],
  ["Kann er heute mitkommt?", "Kann er heute mitkommen?"],
  ["Ich besuche morgen meine Bruder.", "Ich besuche morgen meinen Bruder."],
  ["Er besucht heute seine Vater.", "Er besucht heute seinen Vater."],
  ["Ich gebe den Kind ein Buch.", "Ich gebe dem Kind ein Buch."],
  [
    "Ich freue mich auf meinen Urlaub und auf das Ferien.",
    "Ich freue mich auf meinen Urlaub und auf die Ferien.",
  ],
  [
    "Wir freuen uns auf die Reise und auf das Feiertage.",
    "Wir freuen uns auf die Reise und auf die Feiertage.",
  ],
  ["Ich trinke gern kaltes Kaffee.", "Ich trinke gern kalten Kaffee."],
  ["Ich trinke gern heiße Tee.", "Ich trinke gern heißen Tee."],
  [
    "Diese Wohnung ist billig als die andere.",
    "Diese Wohnung ist billiger als die andere.",
  ],
  [
    "Dieser Weg ist kurz als der andere.",
    "Dieser Weg ist kürzer als der andere.",
  ],
  [
    "Ich weiß nicht, wann kommt der nächste Bus.",
    "Ich weiß nicht, wann der nächste Bus kommt.",
  ],
  [
    "Ich weiß nicht, wo arbeitet deine Schwester.",
    "Ich weiß nicht, wo deine Schwester arbeitet.",
  ],
  ["Ich versuche, früher zu aufstehen.", "Ich versuche, früher aufzustehen."],
  ["Sie versucht, mich zu anrufen.", "Sie versucht, mich anzurufen."],
  [
    "Wir sind mit dem Zug nach Köln gefahrt.",
    "Wir sind mit dem Zug nach Köln gefahren.",
  ],
  [
    "Er ist mit dem Bus zur Schule gefahrt.",
    "Er ist mit dem Bus zur Schule gefahren.",
  ],
  [
    "Die Frau, der dort steht, ist meine Lehrerin.",
    "Die Frau, die dort steht, ist meine Lehrerin.",
  ],
  [
    "Der Mann, die neben mir sitzt, ist Arzt.",
    "Der Mann, der neben mir sitzt, ist Arzt.",
  ],
  ["Die Tür wurde gestern reparieren.", "Die Tür wurde gestern repariert."],
  ["Das Fenster wurde gestern putzen.", "Das Fenster wurde gestern geputzt."],
] as const;

const variants = [
  ["Kannst du heute länger bleibst?", "Kannst du heute länger bleiben?"],
  ["Könnt ihr noch kurz wartet?", "Könnt ihr noch kurz warten?"],
  [
    "Die Kinder freuen sich auf das Ferien.",
    "Die Kinder freuen sich auf die Ferien.",
  ],
  [
    "Meine Eltern freuen sich auf das Feiertage.",
    "Meine Eltern freuen sich auf die Feiertage.",
  ],
  ["Unser Haus ist groß als eures.", "Unser Haus ist größer als eures."],
  ["Dein Auto ist teuer als meins.", "Dein Auto ist teurer als meins."],
  ["Das Paket wurde gestern liefern.", "Das Paket wurde gestern geliefert."],
  ["Der Plan wurde gestern ändern.", "Der Plan wurde gestern geändert."],
  [
    "Die Rechnung wurde vor einer Woche bezahlen.",
    "Die Rechnung wurde vor einer Woche bezahlt.",
  ],
  [
    "Das Geschäft wurde im Januar eröffnen.",
    "Das Geschäft wurde im Januar eröffnet.",
  ],
  ["Die Tür wurde gerade öffnen.", "Die Tür wurde gerade geöffnet."],
  [
    "Der Brief wurde gestern schreiben.",
    "Der Brief wurde gestern geschrieben.",
  ],
  ["Wollt ihr am Freitag mitspielt?", "Wollt ihr am Freitag mitspielen?"],
  [
    "Wir sehen am Dienstag unsere Bruder.",
    "Wir sehen am Dienstag unseren Bruder.",
  ],
  ["Ihr besucht eure Großvater.", "Ihr besucht euren Großvater."],
  [
    "Ich besuche am Sonntag meine Cousin.",
    "Ich besuche am Sonntag meinen Cousin.",
  ],
  [
    "Wir versuchen, rechtzeitig zu losfahren.",
    "Wir versuchen, rechtzeitig loszufahren.",
  ],
  [
    "Der Mann, die vor uns steht, ist mein Nachbar.",
    "Der Mann, der vor uns steht, ist mein Nachbar.",
  ],
  [
    "Sie besucht am Mittwoch ihre Freund.",
    "Sie besucht am Mittwoch ihren Freund.",
  ],
  ["Er versucht, um fünf zu losgehen.", "Er versucht, um fünf loszugehen."],
  [
    "Die Frau, der hinter dir wartet, ist meine Mutter.",
    "Die Frau, die hinter dir wartet, ist meine Mutter.",
  ],
  ["Ihr ist immer so freundlich!", "Ihr seid immer so freundlich!"],
  ["Wir suchen ein günstigen Drucker.", "Wir suchen einen günstigen Drucker."],
  ["Hast du schon etwas geesst?", "Hast du schon etwas gegessen?"],
  ["Darf sie auch mitfährt?", "Darf sie auch mitfahren?"],
  ["Du besuchst oft deine Sohn.", "Du besuchst oft deinen Sohn."],
  ["Sie schenkt den Baby eine Decke.", "Sie schenkt dem Baby eine Decke."],
  [
    "Du freust dich schon auf das Sommerferien.",
    "Du freust dich schon auf die Sommerferien.",
  ],
  ["Er bestellt frisches Saft.", "Er bestellt frischen Saft."],
  [
    "Dieser Stuhl ist hoch als der andere.",
    "Dieser Stuhl ist höher als der andere.",
  ],
  [
    "Weißt du, wann fährt der letzte Zug?",
    "Weißt du, wann der letzte Zug fährt?",
  ],
  ["Sie fragt, wo wohnt ihr Bruder.", "Sie fragt, wo ihr Bruder wohnt."],
  ["Wir planen, heute zu einkaufen.", "Wir planen, heute einzukaufen."],
  [
    "Du bist gestern nach Hause gefahrt.",
    "Du bist gestern nach Hause gefahren.",
  ],
  [
    "Die Lehrerin, der dort wartet, ist neu.",
    "Die Lehrerin, die dort wartet, ist neu.",
  ],
  [
    "Der Arzt, die hier arbeitet, ist nett.",
    "Der Arzt, der hier arbeitet, ist nett.",
  ],
  [
    "Die Autos wurden letzte Woche verkaufen.",
    "Die Autos wurden letzte Woche verkauft.",
  ],
  [
    "Das Haus wurde vor zwei Jahren bauen.",
    "Das Haus wurde vor zwei Jahren gebaut.",
  ],
] as const;

const controls = [
  "Der Frau, die hier arbeitet, gehört das Auto.",
  "Der Ärztin, die dort steht, geht es gut.",
  "Die Frau, der das Kleid steht, ist hier.",
  "Ich freue mich auf das Reisen.",
  "Sie freut sich auf das Reisen mit Freunden.",
  "Er ist gut als der König.",
  "Sie ist schön als die Königin.",
  "Ich besuche meine Neffen.",
  "Ich besuche meine Nachbarn.",
  "Ich bestelle ein bisschen Kaffee.",
  "Ich brauche ein bisschen Tee.",
  "Sie möchte ein paar neue Schuhe kaufen.",
  "Sie weiß, wann sie arbeiten muss.",
  "Sie fragt: Wann kommt er und wann geht er?",
  "Ihr ist heute sehr kalt.",
  "Ihr ist so langweilig.",
  "Ihr ist die Prüfung wichtig.",
  "Ihr ist heute etwas passiert.",
  "Ihr ist es hier zu laut.",
  "Sie braucht ein neues Fahrrad.",
  "Ich brauche ein paar neue Schuhe.",
  "Ich habe die Pizza essen müssen.",
  "Kann er sagen, ob sie auch mitkommt?",
  "Wer weiß, ob er heute mitkommt?",
  "Wir besuchen am Wochenende unsere Onkel.",
  "Sie besucht ihre Freunde.",
  "Ich besuche meine Lehrer.",
  "Ich gebe den Kindern ein Geschenk.",
  "Ich gebe den Mädchen ein Heft.",
  "Wir zeigen den Schülern das Foto.",
  "Ich freue mich auf das Ferienhaus.",
  "Wir freuen uns auf das Ferienende und auf das Fest.",
  "Sie trinkt gern heißes Wasser.",
  "Wir trinken kalte Milch.",
  "Das Zimmer ist so billig wie das andere.",
  "Sie ist bekannt als Autorin.",
  "Wann kommt der nächste Bus?",
  "Ich frage mich, wer dort arbeitet.",
  "Ich weiß nicht, wann der nächste Bus ankommt.",
  "Sie versucht, ihn zu besuchen.",
  "Ich versuche, die Frage zu beantworten.",
  "Die Frau, der ich helfe, ist Ärztin.",
  "Die Frau, der das Haus gehört, ist meine Mutter.",
  "Der Mann, den wir gestern trafen, ist Lehrer.",
  "Die Frauen, die dort stehen, sind nett.",
  "Ich würde das Fenster putzen.",
  "Die Tür muss man reparieren.",
  "Wir ließen den Wagen reparieren.",
  "Das Auto wurde repariert.",
  "Der Mann wurde Lehrer.",
];

function review(response: string, supportLanguage: "de" | "fa" = "de") {
  return buildCorrectionFeedback({
    language: "de",
    response,
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });
}
for (const [draft, expected] of [...missed, ...variants]) {
  test("German open writing / " + draft, () => {
    const result = review(draft);
    expect(result.response).toBe(draft);
    expect(result.verdict).toBe("not_assessed");
    expect(result.correction).toBe(expected);
    expect(review(expected).correction).toBeNull();
    const localized = review(draft, "fa");
    expect(localized.correction).toBe(expected);
    expect(localized.points[0]?.explanation).toMatch(/[آ-ی]/u);
  });
}
for (const draft of controls) {
  test("German open writing keeps / " + draft, () => {
    const result = review(draft);
    expect(result.correction).toBeNull();
    expect(result.verdict).toBe("not_assessed");
  });
}
