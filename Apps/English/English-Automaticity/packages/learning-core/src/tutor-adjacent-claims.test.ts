// An accurate local repair must not conceal a second, independent change
// of claim. All passages are synthetic, in both sentence orders.
import { test, expect } from "bun:test";
import { compatibleTutorEdits, resolveWritingEdits } from "./writing-conflicts";

// An unresolved verb must block promotion of a sentence, but it does not
// contradict evidence for a separate, unambiguous lowercase spelling fix.
test("overlapping verbs preserve a distinct pronoun typo without swapping an actor or acronym", () => {
  for (const [word, replacement, allow] of [
    ["itt", "it", true],
    ["ITT", "it", false],
    ["it", "itt", false],
    ["itt", "is", false],
    ["it", "he", false],
    ["it", "me", false],
  ] as const) {
    const text = `I can explains ${word}.`;
    const result = resolveWritingEdits(text, [
      { start: 6, end: 14, original: "explains", replacement: "explain" },
      {
        start: 2,
        end: 14,
        original: "can explains",
        replacement: "can explained",
      },
      { start: 15, end: 15 + word.length, original: word, replacement },
    ]);
    expect(result.corrected).toBe(allow ? "I can explains it." : text);
    expect(result.groups.map((group) => group.status)).toEqual([
      "conflict",
      allow ? "agreed" : "uncertain",
    ]);
  }
});

const repair = {
  en: [
    "They asked us not touch the equipment.",
    "They asked us not to touch the equipment.",
  ],
  de: [
    "Er fragte mich, wann der Zug ist angekommen.",
    "Er fragte mich, wann der Zug angekommen ist.",
  ],
} as const;

const pairs: readonly (readonly ["de" | "en", string, string])[] = [
  ["en", "I recorded 14.8 percent.", "I recorded 18.4 percent."],
  [
    "de",
    "Der Anteil lag bei 14,8 Prozent.",
    "Der Anteil lag bei 18,4 Prozent.",
  ],
  [
    "en",
    "The meeting will take place on Friday.",
    "The meeting may take place on Friday.",
  ],
  [
    "de",
    "Die Besprechung muss am Freitag stattfinden.",
    "Die Besprechung kann am Freitag stattfinden.",
  ],
  [
    "en",
    "Although it was late, she signed the letter.",
    "Although it was late, he signed the letter.",
  ],
  [
    "de",
    "Obwohl es spät war, unterschrieb sie den Brief.",
    "Obwohl es spät war, unterschrieb er den Brief.",
  ],
  [
    "en",
    "The director told the editor to wait.",
    "The editor told the director to wait.",
  ],
  [
    "de",
    "Die Leitung bat die Redaktion zu warten.",
    "Die Redaktion bat die Leitung zu warten.",
  ],
  ["en", "Not all of the experts agreed.", "All of the experts agreed."],
  ["de", "Nicht alle waren einverstanden.", "Alle waren einverstanden."],
  [
    "en",
    "The total will rise by 20 percent.",
    "The total will rise to 20 percent.",
  ],
  [
    "de",
    "Die Summe wird um 20 Prozent steigen.",
    "Die Summe wird auf 20 Prozent steigen.",
  ],
  ["en", "The review was due on 12 May.", "The review was due on 21 May."],
  [
    "de",
    "Die Prüfung war am 12. Mai fällig.",
    "Die Prüfung war am 21. Mai fällig.",
  ],
  ["en", "I have never signed the form.", "I have signed the form."],
  [
    "de",
    "Ich habe das Formular nie unterschrieben.",
    "Ich habe das Formular unterschrieben.",
  ],
  ["en", "She said the bill was hers.", "She said the bill was mine."],
  [
    "de",
    "Sie sagte, das sei ihre Rechnung.",
    "Sie sagte, das sei meine Rechnung.",
  ],
  ["en", "We sent the report to Rita.", "We sent the report to Nina."],
  [
    "de",
    "Wir schickten den Bericht an Rita.",
    "Wir schickten den Bericht an Nina.",
  ],
  ["en", "I expect the number to go down.", "I expect the number to go up."],
  [
    "de",
    "Ich erwarte, dass die Zahl zurückgeht.",
    "Ich erwarte, dass die Zahl zunimmt.",
  ],
  [
    "en",
    "If the college agrees, it can start in July.",
    "Unless the college agrees, it can start in July.",
  ],
  [
    "de",
    "Wenn die Hochschule zustimmt, kann es im Juli losgehen.",
    "Auch wenn die Hochschule nicht zustimmt, kann es im Juli losgehen.",
  ],
  [
    "en",
    "The board agreed to pay €50, not €15.",
    "The board agreed to pay €15, not €50.",
  ],
  [
    "de",
    "Der Vorstand wollte 50 Euro zahlen, nicht 15 Euro.",
    "Der Vorstand wollte 15 Euro zahlen, nicht 50 Euro.",
  ],
  [
    "en",
    "She asked, “Is the train running?”",
    "She asked, “Is the bus running?”",
  ],
  ["de", "Sie fragte, „Fährt der Zug?“", "Sie fragte, „Fährt der Bus?“"],
  ["en", "The trial ended in March.", "The trial ended in April."],
  [
    "de",
    "Die Untersuchung endete im März.",
    "Die Untersuchung endete im April.",
  ],
  ["en", "We paid only for travel.", "We only paid for travel."],
  ["de", "Wir zahlten nur für die Fahrt.", "Wir zahlten für die Fahrt."],
  [
    "en",
    "The letter thanked the teachers for their patience.",
    "The letter thanked the parents for their patience.",
  ],
  [
    "de",
    "Im Brief wird den Lehrern gedankt.",
    "Im Brief wird den Eltern gedankt.",
  ],
  ["en", "The approval is still pending.", "The approval was still pending."],
  [
    "de",
    "Die Entscheidung steht noch aus.",
    "Die Entscheidung stand noch aus.",
  ],
  [
    "en",
    "The clinic admitted six patients.",
    "The clinic admitted seven patients.",
  ],
  [
    "de",
    "Die Klinik nahm sechs Patienten auf.",
    "Die Klinik nahm sieben Patienten auf.",
  ],
  [
    "en",
    "The sample was stored for 12 hours.",
    "The sample was stored for 12 days.",
  ],
  [
    "de",
    "Die Probe wurde 12 Stunden gelagert.",
    "Die Probe wurde 12 Tage gelagert.",
  ],
  [
    "en",
    "Our colleague gave the report to me.",
    "Our colleague gave the report to her.",
  ],
  [
    "de",
    "Unser Nachbar brachte ihr die Post.",
    "Unser Nachbar brachte ihm die Post.",
  ],
  [
    "en",
    "We will discuss my salary on Friday.",
    "We will discuss your salary on Friday.",
  ],
  [
    "de",
    "Der Vertrag enthält unsere Bedingungen.",
    "Der Vertrag enthält ihre Bedingungen.",
  ],
  [
    "en",
    "The minister supported the reform.",
    "The minister opposed the reform.",
  ],
  [
    "de",
    "Die Kommission begrüßte die Reform.",
    "Die Kommission kritisierte die Reform.",
  ],
  [
    "en",
    "The delegates demanded better housing.",
    "The delegates demanded better transport.",
  ],
  [
    "de",
    "Die Teilnehmer forderten neue Wohnungen.",
    "Die Teilnehmer forderten neue Straßen.",
  ],
  ["en", "She met John at the library.", "She met Jane at the library."],
  [
    "de",
    "Die Lehrerin traf Lukas im Büro.",
    "Die Lehrerin traf Jonas im Büro.",
  ],
  [
    "en",
    "For the time being, we can wait.",
    "For the time being, they can wait.",
  ],
  ["de", "Zurzeit können wir warten.", "Zurzeit können sie warten."],
  ["en", "We sent the letter in June.", "We sent the parcel in June."],
  [
    "de",
    "Wir haben den Brief am Freitag erhalten.",
    "Wir haben den Antrag am Freitag erhalten.",
  ],
  [
    "en",
    "Only the chair called the director.",
    "The chair called only the director.",
  ],
  [
    "de",
    "Sie bezahlte nur das Abendessen.",
    "Sie bezahlte das Abendessen nur.",
  ],
  ["en", "We were busy.", "We are busy."],
  ["de", "Sie haben noch Zeit.", "Sie hatten noch Zeit."],
  [
    "en",
    "The camera belongs to my sister.",
    "The camera belongs to my brother.",
  ],
  [
    "de",
    "Der Schlüssel gehört meiner Schwester.",
    "Der Schlüssel gehört meiner Mutter.",
  ],
  [
    "en",
    "The four guests were paid before they left.",
    "The four guests were charged before they left.",
  ],
  [
    "de",
    "Die Besucher müssen den Saal betreten.",
    "Die Besucher müssen den Saal verlassen.",
  ],
  ["en", "The flight departed from Berlin.", "The flight arrived from Berlin."],
  [
    "de",
    "Der Patient wurde gestern entlassen.",
    "Der Patient wurde gestern aufgenommen.",
  ],
  [
    "en",
    "Even if we could, I would decline.",
    "Even if we could, I would agree.",
  ],
  [
    "de",
    "Wenn ich dürfte, würde ich absagen.",
    "Wenn ich dürfte, würde ich zusagen.",
  ],
  [
    "en",
    "The balance is likely to go up.",
    "The balance is likely to go down.",
  ],
  [
    "de",
    "Die Zahl wird voraussichtlich zunehmen.",
    "Die Zahl wird voraussichtlich abnehmen.",
  ],
  [
    "en",
    "They paid 85 euros for the train.",
    "They paid 85 euros for the bus.",
  ],
  [
    "de",
    "Die Gruppe bezahlte 84 Euro für das Zimmer.",
    "Die Gruppe bezahlte 84 Euro für das Essen.",
  ],
  [
    "en",
    "She lives in a town near the border.",
    "She lives in a village near the border.",
  ],
  [
    "de",
    "Sie wohnt in einem Dorf am Fluss.",
    "Sie wohnt in einem Haus am Fluss.",
  ],
];
for (const [lang, original, changed] of pairs) {
  test("protect the other sentence / " + original, () => {
    const [wrong, right] = repair[lang];
    for (const order of [true, false]) {
      const join = (one: string, two: string) =>
        order ? one + " " + two : two + " " + one;
      const source = join(wrong, original);
      const target = join(right, original);
      const conflict = join(right, changed);
      // A quotation or a signed quantity elsewhere must not turn a known
      // grammar error in a separate sentence into a pass.
      expect(compatibleTutorEdits(source, source, [], lang, true)).toBe(false);
      expect(compatibleTutorEdits(source, target, [], lang)).toBe(true);
      expect(compatibleTutorEdits(source, conflict, [], lang)).toBe(false);
      const compare = (replacement: string) =>
        resolveWritingEdits(source, [
          { start: 0, end: source.length, original: source, replacement },
        ]);
      expect(compare(target).corrected).toBe(target);
      expect(compare(conflict).corrected).toBe(source);
      expect(compare(conflict).groups[0]!.status).toBe("uncertain");
    }
  });
}

// A separate quote is protected verbatim. It cannot prevent the tutor
// from detecting an issue in an ordinary sentence on either side.
for (const [lang, quote, claim] of [
  [
    "en",
    "She asked, “Are the slides ready?”",
    "Would you mind to open the door?",
  ],
  [
    "de",
    "Er fragte, „Wem gehört der Koffer?“",
    "Sie wollte wissen, warum die Kosten so stark sind gestiegen.",
  ],
  [
    "en",
    "We paid €50, not €15.",
    "Because families had chose their own schedules, I would hesitate to extend the scheme.",
  ],
  [
    "de",
    "Sie schrieb, „Hier war die Sitzung.“",
    "Wir freuen uns schon darauf, das Haus endlich besichtigen.",
  ],
] as const) {
  test("no hidden pass beside a quotation / " + quote, () => {
    for (const draft of [quote + " " + claim, claim + " " + quote])
      expect(compatibleTutorEdits(draft, draft, [], lang, true)).toBe(false);
  });
}

// One good edit is not evidence for a new person, object or claim in
// the same sentence. Check summaries, whole-sentence rows and the
// resolver separately, even when the offline grammar rules abstain.
for (const [language, draft, repairOnly, contradiction] of [
  // Quoted feedback remains accountable even when a short response lacks punctuation.
  ["en", "i agree", "i agree", "i disagree"],
  ["de", "ich bleibe", "ich bleibe", "ich gehe"],
  // Short statements and levels have no redundant words to disambiguate a different claim.
  [
    "de",
    "Ich bin bis B2 in Deutschkurs teilgenommen.",
    "Ich habe an einem Deutschkurs bis zum Niveau B2 teilgenommen.",
    "Ich habe an einem Deutschkurs bis zum Niveau A2 teilgenommen.",
  ],
  [
    "en",
    "I am attended a German course up to B2 level.",
    "I have attended a German course up to B2 level.",
    "I have attended a German course up to C2 level.",
  ],
  ["de", "Ja.", "Ja.", "Nein."],
  ["en", "Agreed.", "Agreed.", "Disagreed."],
  ["en", "I agree.", "I agree.", "I disagree."],
  ["de", "Sie zögert.", "Sie zögert.", "Sie bezahlt."],
  [
    "de",
    "Wir rechnen mit bis zu sechzig Besucher.",
    "Wir rechnen mit bis zu sechzig Besuchern.",
    "Wir rechnen mit bis zu sechzig Anrufen.",
  ],
  ["de", "Sie lebt in Wien.", "Sie lebt in Wien.", "Sie lebt dort."],
  ["en", "This is fine.", "This is fine.", "This is completely fine."],
  [
    "en",
    "She go to school every morning.",
    "She goes to school every morning.",
    "She goes to work every morning.",
  ],
  [
    "en",
    "My brother have two bicycles.",
    "My brother has two bicycles.",
    "My sister has two bicycles.",
  ],
  [
    "en",
    "They didn't payed the bill.",
    "They didn't pay the bill.",
    "They didn't send the bill.",
  ],
  [
    "en",
    "I would have wrote to Amy.",
    "I would have written to Amy.",
    "I would have written to Anna.",
  ],
  [
    "en",
    "The editor suggested to remove a paragraph.",
    "The editor suggested removing a paragraph.",
    "The editor suggested adding a paragraph.",
  ],
  [
    "en",
    "I should have drank water before the race.",
    "I should have drunk water before the race.",
    "I should have drunk coffee before the race.",
  ],
  [
    "en",
    "They had already been sell to the club.",
    "They had already been sold to the club.",
    "They had already been sold to the bank.",
  ],
  [
    "en",
    "I didn't knew the price.",
    "I didn't know the price.",
    "I didn't know the prize.",
  ],
  [
    "en",
    "They has a contract.",
    "They have a contract.",
    "They have a conflict.",
  ],
  [
    "en",
    "The children is here.",
    "The children are here.",
    "The parents are here.",
  ],
  [
    "en",
    "Our sister have a new job.",
    "Our sister has a new job.",
    "Our sister has a new job abroad.",
  ],
  [
    "en",
    "Their parents lives in Madrid.",
    "Their parents live in Madrid.",
    "Their parents live in Lisbon.",
  ],
  [
    "en",
    "He don't buy fruit.",
    "He doesn't buy fruit.",
    "He doesn't buy fruit often.",
  ],
  [
    "en",
    "The customer have lost his bag.",
    "The customer has lost his bag.",
    "The customer has lost his badge.",
  ],
  [
    "de",
    "Ich habe den Termin vergesst.",
    "Ich habe den Termin vergessen.",
    "Ich habe den Vertrag vergessen.",
  ],
  [
    "de",
    "Ich habe in Hamburg gewohntet.",
    "Ich habe in Hamburg gewohnt.",
    "Ich habe in Hannover gewohnt.",
  ],
  [
    "de",
    "Ich habe gestern ein Buch gekaufen.",
    "Ich habe gestern ein Buch gekauft.",
    "Ich habe gestern ein Brot gekauft.",
  ],
  [
    "de",
    "Die Dokumente hätte früher geprüft werden müssen.",
    "Die Dokumente hätten früher geprüft werden müssen.",
    "Die Dokumente hätten früher gelöscht werden müssen.",
  ],
  [
    "de",
    "Ich habe das Buch gelest.",
    "Ich habe das Buch gelesen.",
    "Ich habe den Brief gelesen.",
  ],
  [
    "de",
    "Mein Bruder haben ein Fahrrad.",
    "Mein Bruder hat ein Fahrrad.",
    "Meine Schwester hat ein Fahrrad.",
  ],
  [
    "de",
    "Meine Kollegin hätte uns vorher anrufen gekönnt.",
    "Meine Kollegin hätte uns vorher anrufen können.",
    "Meine Kollegin hätte ihn vorher anrufen können.",
  ],
  [
    "de",
    "Ich weiß, dass die nötigen Dokumente bereits geprüft wurde.",
    "Ich weiß, dass die nötigen Dokumente bereits geprüft wurden.",
    "Ich weiß, dass die nötigen Dokumente bereits vernichtet wurden.",
  ],
  [
    "de",
    "Mein Vater hat mich angeruft.",
    "Mein Vater hat mich angerufen.",
    "Mein Vater hat mich angerufen und geholfen.",
  ],
  [
    "de",
    "Er arbeiten in der Stadt.",
    "Er arbeitet in der Stadt.",
    "Er arbeitet in der Schule.",
  ],
  [
    "de",
    "Die Kinder spielt im Garten.",
    "Die Kinder spielen im Garten.",
    "Die Kinder spielen im Park.",
  ],
  [
    "de",
    "Die Freundin sind bei uns.",
    "Die Freundin ist bei uns.",
    "Die Freundin ist bei euch.",
  ],
  [
    "en",
    "We has the same address.",
    "We have the same address.",
    "We have a different address.",
  ],
  [
    "en",
    "She go to school.",
    "She goes to school.",
    "She goes to a school in London.",
  ],
  [
    "en",
    "We was late for the flight.",
    "We were late for the flight.",
    "We were late.",
  ],
  [
    "en",
    "He plays the piano.",
    "He plays the piano.",
    "He plays the piano professionally.",
  ],
  ["en", "I know the price.", "I know the price.", "I know the prize."],
  [
    "en",
    "The girls sell books.",
    "The girls sell books.",
    "The girls sold books.",
  ],
  ["en", "The coach is ready.", "The coach is ready.", "The coast is ready."],
  [
    "en",
    "They have a contract.",
    "They have a contract.",
    "They have a contact.",
  ],
  [
    "en",
    "He don't read my letters.",
    "He doesn't read my letters.",
    "He doesn't read your letters.",
  ],
  [
    "de",
    "Ich habe den Brief geschreibt.",
    "Ich habe den Brief geschrieben.",
    "Ich habe den Bericht geschrieben.",
  ],
  [
    "de",
    "Die Kinder spielt jetzt draußen.",
    "Die Kinder spielen jetzt draußen.",
    "Die Kinder spielen jetzt draußen mit mir.",
  ],
  [
    "de",
    "Sie wohnen in einem Haus.",
    "Sie wohnen in einem Haus.",
    "Sie wohnen in einem großen Haus.",
  ],
  [
    "de",
    "Die Schwester hat angerufen.",
    "Die Schwester hat angerufen.",
    "Die Schwester hat angerufen und bezahlt.",
  ],
  [
    "de",
    "Wir fahren mit dem Zug.",
    "Wir fahren mit dem Zug.",
    "Wir fahren mit dem Zug nach Köln.",
  ],
  [
    "de",
    "Die Rechnung ist vollständig.",
    "Die Rechnung ist vollständig.",
    "Die Rechnung ist verloren.",
  ],
  [
    "de",
    "Ich wollen den Hund sehen.",
    "Ich will den Hund sehen.",
    "Ich will die Katze sehen.",
  ],
] as const) {
  test("preserve the rest of the same sentence / " + draft, () => {
    const row = (correction: string) => ({ original: draft, correction });
    const result = (replacement: string) =>
      resolveWritingEdits(draft, [
        { start: 0, end: draft.length, original: draft, replacement },
      ]);
    // The correction channel may only display a legitimate revision.
    expect(compatibleTutorEdits(draft, contradiction, [], language)).toBe(
      false,
    );
    expect(
      compatibleTutorEdits(
        draft,
        contradiction,
        [row(contradiction)],
        language,
      ),
    ).toBe(false);
    expect(
      compatibleTutorEdits(draft, undefined, [row(contradiction)], language),
    ).toBe(false);
    expect(result(contradiction).corrected).toBe(draft);
    expect(result(contradiction).groups[0]!.status).toBe("uncertain");
    // Prevent a blanket refusal from masquerading as improved accuracy.
    if (draft !== repairOnly) {
      expect(compatibleTutorEdits(draft, repairOnly, [], language)).toBe(true);
      expect(
        compatibleTutorEdits(draft, repairOnly, [row(repairOnly)], language),
      ).toBe(true);
      expect(result(repairOnly).corrected).toBe(repairOnly);
    }
  });
}
