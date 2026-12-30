// A one-letter distance can reverse a claim. Test both directions, a
// separate grammar edit, and cases where the same stem changes tense.
import { expect, test } from "bun:test";
import { compatibleTutorEdits, resolveWritingEdits } from "./writing-conflicts";
import { preservesWritingFacts } from "./writing-claims";
import { buildCorrectionFeedback as feedback } from "./correction-feedback";

const groups = [
  ["de", "Ich möchte meine Anreise für Freitag planen.", "Anreise", "Abreise"],
  ["de", "Unsere Abfahrt ist für zwölf Uhr geplant.", "Abfahrt", "Anfahrt"],
  ["de", "Wann soll ich mich anmelden?", "anmelden", "abmelden"],
  ["de", "Wir haben uns gestern angemeldet.", "angemeldet", "abgemeldet"],
  ["de", "Er hat das Geld eingezahlt.", "eingezahlt", "ausgezahlt"],
  ["de", "Die Einnahmen sind gestiegen.", "Einnahmen", "Ausgaben"],
  ["de", "Die Tür ist abgeschlossen.", "abgeschlossen", "aufgeschlossen"],
  ["de", "Sie müssen den Computer einschalten.", "einschalten", "ausschalten"],
  ["de", "Hier ist der Eingang.", "Eingang", "Ausgang"],
  [
    "de",
    "Die Abreise und die Anreise kosten gleich viel.",
    "Abreise und die Anreise",
    "Anreise und die Abreise",
  ],
  ["de", "Wir haben die Rechnung bezahlt.", "bezahlt", "bestellt"],
  ["en", "My arrival was scheduled for Friday.", "arrival", "departure"],
  ["en", "The owners have accepted the changes.", "accepted", "rejected"],
  ["en", "The door must stay locked.", "locked", "unlocked"],
  ["en", "The committee permitted the extension.", "permitted", "prohibited"],
  ["en", "We must include this example.", "include", "exclude"],
  ["en", "Please check whether the system is enabled.", "enabled", "disabled"],
  ["en", "She is employed by the company.", "employed", "unemployed"],
  ["en", "They borrowed the money in March.", "borrowed", "lent"],
  ["en", "This treatment is effective.", "effective", "ineffective"],
  ["en", "We decided to renew the lease.", "renew", "cancel"],
  [
    "en",
    "Their costs increased and their revenue fell.",
    "increased",
    "decreased",
  ],
] as const;
for (const [lang, original, from, to] of groups) {
  test("do not swap meanings / " + from + " vs " + to, () => {
    const other = original.replace(from, to);
    for (const [a, b] of [
      [original, other],
      [other, original],
    ] as const) {
      expect(preservesWritingFacts(a, b, lang)).toBeFalse();
      const front =
        lang === "en" ? "The results is clear. " : "Die Ergebnisse ist klar. ";
      const fix =
        lang === "en"
          ? "The results are clear. "
          : "Die Ergebnisse sind klar. ";
      expect(preservesWritingFacts(front + a, fix + b, lang)).toBeFalse();
      // An inflection and a switch in meaning can occur in the same clause.
      const join = lang === "en" ? "and " : "und ";
      expect(
        preservesWritingFacts(
          front.slice(0, -2) + " " + join + a,
          fix.slice(0, -2) + " " + join + b,
          lang,
        ),
      ).toBeFalse();
      expect(preservesWritingFacts(front + a, fix + a, lang)).toBeTrue();
    }
  });
}
// A valid travel word must survive the spell checker as well as a
// simultaneous correction in another independent phrase.
for (const word of [
  "Anreise",
  "Abreise",
  "Anfahrt",
  "Abfahrt",
  "Anmeldung",
  "Abmeldung",
]) {
  test("preserve a journey or registration / " + word, () => {
    const review = (response: string) =>
      feedback({
        language: "de",
        response,
        verdict: "not_assessed",
        openWriting: true,
        supportLanguage: "fa",
      });
    const text = "Wir haben noch eine Frage zur " + word + ".";
    expect(review(text).correction).toBeNull();
    expect(review(text + " Ich komme mit den Zug.").correction).toBe(
      text + " Ich komme mit dem Zug.",
    );
  });
}

// A correct inflection cannot excuse a change to the actors, the
// direction of travel, an amount or a separable verb in another clause.
// Test the actual review boundary as well as the raw-offset editor.
for (const [lang, original, from, to] of [
  ["en", "The women who live here own the houses.", "women", "woman"],
  ["en", "She sent the book to her brother.", "to", "from"],
  ["en", "The train leaves from Leeds.", "from", "for"],
  ["en", "He gave her the keys.", "He gave her", "She gave him"],
  ["de", "Er schaltet den Computer ein.", "ein", "aus"],
  ["de", "Sie meldet sich an.", "an", "ab"],
  ["de", "Wir kommen in Berlin an.", "an", "um"],
  ["de", "Sie steigt in den Zug ein.", "ein", "aus"],
  ["de", "Die Kosten sind um zehn Prozent gestiegen.", "um", "auf"],
  ["de", "Das ist ihr Bruder.", "ihr", "Ihr"],
  ["de", "Wir helfen ihnen sofort.", "ihnen", "Ihnen"],
  ["de", "Wir sehen sie am Freitag.", "sie", "Sie"],
  ["de", "Das ist schon möglich.", "schon", "schön"],
  ["de", "Wir fahren nach Wien.", "nach", "von"],
  [
    "de",
    "Der Arzt besucht den Lehrer.",
    "Der Arzt besucht den Lehrer",
    "Den Arzt besucht der Lehrer",
  ],
  ["en", "Our flight to Madrid was cancelled.", "to", "from"],
  ["en", "We will travel from Rome on Friday.", "from", "to"],
  ["en", "I received a message from my friend.", "from", "for"],
  ["en", "She explained that he wrote the report.", "that he", "that she"],
  ["en", "The children who helped us are here.", "children", "child"],
  ["en", "The men who own the business are joining us.", "men", "man"],
  ["en", "The woman who leads the team lives in Bonn.", "woman", "women"],
  ["en", "My costs rose by five percent.", "by", "to"],
  ["en", "The price has increased to 35 euros.", "to", "by"],
  ["de", "Mia schaltet das Licht an und geht ins Büro.", "an", "aus"],
  ["de", "Die Fahrt von Bremen dauert lange.", "von", "nach"],
  ["de", "Der Zug kommt aus München.", "aus", "nach"],
  ["de", "Ich fahre mit dem Bus nach Mainz.", "nach", "aus"],
  ["de", "Die Einnahmen steigen auf fünfzig Prozent.", "auf", "um"],
  ["de", "Die Kosten sind um 15 % gesunken.", "um", "auf"],
  ["de", "Die Arztpraxis nimmt neue Patienten auf.", "auf.", "an."],
  ["de", "Du machst die Tür auf.", "auf", "zu"],
  ["de", "Das Kind zieht die Jacke an.", "an", "aus"],
  ["de", "Sie meldet sich heute ab.", "ab", "an"],
  ["de", "Er hat ihre Unterlagen erhalten.", "ihre", "Ihre"],
  ["de", "Wir danken Ihnen für Ihre Geduld.", "Ihnen", "ihnen"],
  ["de", "Wir haben Sie noch nie gesehen.", "Sie", "sie"],
  ["de", "Ich denke, dass er die Arbeit erledigt hat.", "dass er", "dass sie"],
  [
    "de",
    "Der Lehrer besucht den Schüler.",
    "Der Lehrer besucht den Schüler",
    "Den Lehrer besucht der Schüler",
  ],
  [
    "de",
    "Der Lehrer hilft dem Schüler.",
    "Der Lehrer hilft dem Schüler",
    "Dem Lehrer hilft der Schüler",
  ],
  [
    "de",
    "Ein Arzt besucht einen Lehrer.",
    "Ein Arzt besucht einen Lehrer",
    "Einen Arzt besucht ein Lehrer",
  ],
  [
    "de",
    "Der neue Lehrer sieht den jungen Schüler.",
    "Der neue Lehrer sieht den jungen Schüler",
    "Den neuen Lehrer sieht der junge Schüler",
  ],
  ["de", "Das war schon gut.", "schon", "schön"],
  // More changing readings for quantity, verb complements and mood.
  ["en", "The workers who protested have returned.", "workers", "worker"],
  ["en", "The reports were published today.", "reports were", "report was"],
  ["en", "I used to work here.", "used to work", "am used to working"],
  ["en", "He stopped smoking.", "stopped smoking", "stopped to smoke"],
  [
    "en",
    "He remembered to call his mother.",
    "remembered to call",
    "remembered calling",
  ],
  ["en", "She forgot to buy a ticket.", "forgot to buy", "forgot buying"],
  ["en", "We regret telling you this.", "regret telling", "regret to tell"],
  ["en", "She has few friends.", "few", "a few"],
  ["en", "Little money was available.", "Little", "A little"],
  [
    "en",
    "A number of teachers were worried.",
    "A number of teachers were",
    "The number of teachers was",
  ],
  [
    "de",
    "Anna bittet den Mann um Hilfe.",
    "Anna bittet den Mann",
    "Anna bittet der Mann",
  ],
  [
    "de",
    "Den Mann besucht seine Schwester.",
    "Den Mann besucht seine Schwester",
    "Der Mann besucht seine Schwester",
  ],
  ["de", "Der Bus fährt nach Leipzig.", "nach", "aus"],
  ["de", "Er fährt zur Schule.", "zur Schule", "von der Schule"],
  [
    "de",
    "Der Lehrer erklärt dem Schüler den Plan.",
    "dem Schüler den Plan",
    "den Schülern den Plan",
  ],
  ["de", "Ich hätte die Reise gern verschoben.", "hätte", "hatte"],
  ["de", "Sie sind gestern angekommen.", "sind", "seien"],
  ["de", "Der Vertrag endet nach drei Monaten.", "nach", "in"],
  ["en", "Our project employs a few engineers.", "a few", "few"],
  ["en", "We had very little time.", "very little", "a little"],
  ["en", "We have a little money left.", "a little", "little"],
  [
    "en",
    "The researchers stopped to discuss the results.",
    "stopped to discuss",
    "stopped discussing",
  ],
  ["en", "She tried calling him twice.", "tried calling", "tried to call"],
  [
    "en",
    "We went on to compare the results.",
    "went on to compare",
    "went on comparing",
  ],
  [
    "en",
    "I am used to driving on the left.",
    "am used to driving",
    "used to drive",
  ],
  ["en", "The teachers are happy.", "teachers are", "teacher is"],
  [
    "en",
    "The report was published last Tuesday.",
    "report was",
    "reports were",
  ],
  ["en", "The books that the author wrote are popular.", "books", "book"],
  ["de", "Mia sieht den Lehrer am Montag.", "den Lehrer", "der Lehrer"],
  ["de", "Die Lehrerin besucht den Schüler.", "den Schüler", "der Schüler"],
  ["de", "Der Mann besucht seine Mutter.", "Der Mann", "Den Mann"],
  ["de", "Die Lehrerin gibt dem Jungen das Heft.", "dem Jungen", "den Jungen"],
  ["de", "Sie erklärt dem Lehrer die Antwort.", "dem Lehrer", "den Lehrern"],
  ["de", "Der Vater spricht mit dem Schüler.", "dem Schüler", "den Schülern"],
  ["de", "Die Kinder gehen zum Bahnhof.", "zum Bahnhof", "vom Bahnhof"],
  ["de", "Wir kommen von der Arbeit.", "von der Arbeit", "zur Arbeit"],
  ["de", "Ich wäre gerne mitgekommen.", "wäre", "war"],
  ["de", "Sie sagte, der Plan sei fertig.", "sei", "ist"],
  ["de", "Das Unternehmen habe die Kosten gesenkt.", "habe", "hat"],
  ["de", "Er kommt in drei Tagen zurück.", "in", "nach"],
] as const)
  test("preserve the relationship / " + original + " / " + to, () => {
    const changed = original.replace(from, to);
    expect(changed).not.toBe(original);
    const head = lang === "en" ? "The results" : "Die Ergebnisse";
    const wrong = head + (lang === "en" ? " is clear" : " ist klar"),
      right = head + (lang === "en" ? " are clear" : " sind klar");
    for (const conjunction of [". ", lang === "en" ? ", and " : ", und "]) {
      const join = (s: string) =>
        conjunction === ". " || s.startsWith("I ")
          ? s
          : s[0]!.toLowerCase() + s.slice(1);
      const source = wrong + conjunction + join(original),
        target = right + conjunction + join(changed);
      expect(preservesWritingFacts(source, target, lang)).toBeFalse();
      expect(compatibleTutorEdits(source, target, [], lang)).toBeFalse();
      expect(
        resolveWritingEdits(source, [
          {
            start: 0,
            end: source.length,
            original: source,
            replacement: target,
          },
        ]).corrected,
      ).not.toBe(target);
      expect(
        preservesWritingFacts(
          source,
          right + conjunction + join(original),
          lang,
        ),
      ).toBeTrue();
    }
  });

// A non-count noun in its ordinary sense is different from changing
// several correct reports into one report along with its finite verb.
for (const [source, goal] of [
  [
    "The informations are useful but the advices were confusing.",
    "The information is useful but the advice was confusing.",
  ],
  [
    "The equipments were delivered on Monday.",
    "The equipment was delivered on Monday.",
  ],
  ["The furnitures are expensive.", "The furniture is expensive."],
  [
    "The evidences were reviewed by the panel.",
    "The evidence was reviewed by the panel.",
  ],
] as const)
  test("mass-noun agreement is not an actor switch / " + source, () => {
    expect(preservesWritingFacts(source, goal, "en")).toBeTrue();
    expect(compatibleTutorEdits(source, goal, [], "en")).toBeTrue();
    expect(preservesWritingFacts(goal, source, "en")).toBeFalse();
  });

// Independent grammar on a neighbouring sentence must not hide a
// valid local repair or license an unrelated change to its meaning.
for (const [lang, original, edit] of [
  [
    "en",
    "I am interested on learning English because it help me to find an job.",
    "I am interested in learning English because it helps me to find a job.",
  ],
  [
    "en",
    "He dont want to waste time, but he keep making the same mistake.",
    "He doesn't want to waste time, but he keeps making the same mistake.",
  ],
  [
    "de",
    "Obwohl die Ergebnise unsicher ist können die Fachleute dem Bericht nicht zustimmen.",
    "Obwohl die Ergebnisse unsicher sind, können die Fachleute dem Bericht nicht zustimmen.",
  ],
  [
    "en",
    "I am very interested on your offer because I want to improve my english.",
    "I am very interested in your offer because I want to improve my English.",
  ],
  [
    "en",
    "We decided going by train because it was more cheaper than flying.",
    "We decided to go by train because it was cheaper than flying.",
  ],
  [
    "en",
    "Many people thinks that children should spent less time on the internet.",
    "Many people think that children should spend less time on the internet.",
  ],
  [
    "en",
    "If I would have more time I would spent it with my family.",
    "If I had more time, I would spend it with my family.",
  ],
  [
    "en",
    "The author claims that this measures will leads to a reduction in costs.",
    "The author claims that these measures will lead to a reduction in costs.",
  ],
  [
    "en",
    "There has been several attempts to explain why this problems occur.",
    "There have been several attempts to explain why these problems occur.",
  ],
  [
    "en",
    "The evidence suggest that the policy may have lead to higher prices.",
    "The evidence suggests that the policy may have led to higher prices.",
  ],
  [
    "de",
    "Vielen Dank für Ihre Email. Ich möchte mich bei Ihnen für die Verspätung entschuldigen weil mein Zug ausgefallen ist.",
    "Vielen Dank für Ihre E-Mail. Ich möchte mich bei Ihnen für die Verspätung entschuldigen, weil mein Zug ausgefallen ist.",
  ],
  [
    "en",
    "She doesnt think this changes will help.",
    "She doesn't think these changes will help.",
  ],
  [
    "en",
    "I didnt have enough time to finish.",
    "I didn't have enough time to finish.",
  ],
  [
    "en",
    "She should have spend more time on the report.",
    "She should have spent more time on the report.",
  ],
  [
    "de",
    "Ich möchte Ihnen eine Email schreiben.",
    "Ich möchte Ihnen eine E-Mail schreiben.",
  ],
  [
    "en",
    "We are really interested on learning German because our team has moved.",
    "We are really interested in learning German because our team has moved.",
  ],
  [
    "en",
    "He should spent more time at home.",
    "He should spend more time at home.",
  ],
  [
    "en",
    "If she would have enough money she would buy a bike.",
    "If she had enough money, she would buy a bike.",
  ],
  [
    "en",
    "The results shows the cost is more higher than the estimate.",
    "The results show the cost is higher than the estimate.",
  ],
] as const)
  test("allow evidenced compound revision / " + original, () => {
    const tail =
      lang === "en"
        ? " Our meeting will take place on Friday."
        : " Unser Treffen findet am Freitag statt.";
    const source = original + tail,
      target = edit + tail;
    expect(preservesWritingFacts(source, target, lang)).toBeTrue();
    expect(compatibleTutorEdits(source, target, [], lang)).toBeTrue();
    expect(
      resolveWritingEdits(source, [
        { start: 0, end: source.length, original: source, replacement: target },
      ]).corrected,
    ).toBe(target);
  });

// Changed participants, conditions, polarity, time, number and ambiguous
// prepositions retain the full veto, also in a legitimate repair context.
for (const [lang, original, edit] of [
  ["en", "She doesn't have the book.", "She does have the book."],
  ["en", "We didnt see the report.", "We did see the report."],
  ["en", "He dont see her every week.", "He sees her every week."],
  ["en", "He spent 50 euros yesterday.", "He spends 50 euros yesterday."],
  [
    "en",
    "She wants to spend more time at the library.",
    "She wants to spend less time at the library.",
  ],
  [
    "en",
    "He was interested on hearing the news.",
    "He was interested in hearing the news.",
  ],
  ["en", "I am interested on weekends.", "I am interested in weekends."],
  ["en", "I would have more time if I left.", "I had more time if I left."],
  ["en", "The price was more than 50 euros.", "The price was 50 euros."],
  ["en", "The article led to a change.", "The article leads to a change."],
  ["en", "This problem is serious.", "These problems are serious."],
  ["en", "These measures cost less.", "Those measures cost less."],
  ["de", "Die Ergebnisse sind nicht sicher.", "Die Ergebnisse sind sicher."],
  ["de", "Das Email ist beschädigt.", "Das E-Mail ist beschädigt."],
  ["de", "Danke für Ihre E-Mail.", "Danke für ihre E-Mail."],
  [
    "de",
    "Wir danken Ihnen für Ihre E-Mail.",
    "Wir danken ihnen für Ihre E-Mail.",
  ],
] as const)
  test("do not relax related veto / " + original, () => {
    const before =
      lang === "en" ? "The results is clear. " : "Die Ergebnisse ist klar. ";
    const after =
      lang === "en" ? "The results are clear. " : "Die Ergebnisse sind klar. ";
    expect(
      compatibleTutorEdits(before + original, after + edit, [], lang),
    ).toBeFalse();
    expect(
      resolveWritingEdits(before + original, [
        {
          start: 0,
          end: (before + original).length,
          original: before + original,
          replacement: after + edit,
        },
      ]).corrected,
    ).not.toBe(after + edit);
  });

// Clear article, plural, agreement and comma repairs must still pass.
for (const [lang, source, corrected] of [
  [
    "en",
    "The women who live here owns the houses.",
    "The women who live here own the houses.",
  ],
  ["en", "A women called us.", "A woman called us."],
  ["en", "These child need help.", "These children need help."],
  ["en", "Two man work here.", "Two men work here."],
  [
    "en",
    "We are looking forward to meet them.",
    "We are looking forward to meeting them.",
  ],
  [
    "en",
    "My flight to Berlin leave tomorrow.",
    "My flight to Berlin leaves tomorrow.",
  ],
  ["de", "Ich erkläre der Algorithmus.", "Ich erkläre den Algorithmus."],
  ["de", "Er repariert ein Computer.", "Er repariert einen Computer."],
  [
    "de",
    "Ich kann Ihnen die Ergebnisse zeige.",
    "Ich kann Ihnen die Ergebnisse zeigen.",
  ],
  [
    "de",
    "Ich melde mich morgen für die Prüfung an.",
    "Ich melde mich morgen für die Prüfung an.",
  ],
  ["de", "Der Lehrer besucht der Schüler.", "Der Lehrer besucht den Schüler."],
  ["de", "Heute ich besuche den Lehrer.", "Heute besuche ich den Lehrer."],
  ["de", "Der Arzt hilft den Lehrer.", "Der Arzt hilft dem Lehrer."],
  [
    "de",
    "Ich fahre mit mein Bruder nach Wien.",
    "Ich fahre mit meinem Bruder nach Wien.",
  ],
  [
    "de",
    "Mia schaltet das Licht ein weil es dunkel ist.",
    "Mia schaltet das Licht ein, weil es dunkel ist.",
  ],
  ["de", "wir prüfen die Ergebnisse.", "Wir prüfen die Ergebnisse."],
  ["de", "Heute kommen sie später.", "Heute kommen sie später."],
  // Distinguish correctly marked numbers from a broken article or verb.
  ["en", "He is used to get up early.", "He is used to getting up early."],
  ["en", "I used to working there.", "I used to work there."],
  ["en", "We stopped to talked about it.", "We stopped to talk about it."],
  [
    "en",
    "My friend stop smoking last month.",
    "My friend stopped smoking last month.",
  ],
  ["en", "They regret to told you this.", "They regret to tell you this."],
  ["en", "The reports was published.", "The reports were published."],
  ["en", "The teacher are ready.", "The teacher is ready."],
  ["en", "The children needs help.", "The children need help."],
  ["en", "A number of teachers was late.", "A number of teachers were late."],
  ["de", "Ich helfe den Schüler.", "Ich helfe dem Schüler."],
  [
    "de",
    "Die Lehrerin gibt den Schüler das Buch.",
    "Die Lehrerin gibt dem Schüler das Buch.",
  ],
  [
    "de",
    "Sie dankt dem Lehrer für seine Hilfe.",
    "Sie dankt dem Lehrer für seine Hilfe.",
  ],
  [
    "de",
    "Der Vater spricht mit den Schüler.",
    "Der Vater spricht mit dem Schüler.",
  ],
  ["de", "Er spricht mit den Schüler.", "Er spricht mit den Schülern."],
  ["de", "Wir freuen uns auf den Besuch.", "Wir freuen uns auf den Besuch."],
  [
    "de",
    "Hätte er mehr geübt, hätte er die Prüfung bestehen.",
    "Hätte er mehr geübt, hätte er die Prüfung bestanden.",
  ],
  ["de", "Wir treffen uns nach drei Tage.", "Wir treffen uns nach drei Tagen."],
  [
    "de",
    "Er fährt mit dem Zug zu der Schule.",
    "Er fährt mit dem Zug zur Schule.",
  ],
] as const)
  test("allow local grammar without changing a role / " + source, () => {
    expect(preservesWritingFacts(source, corrected, lang)).toBeTrue();
  });

// Article choice identifies a particular referent. The model cannot infer
// a different person or object from a neighbouring agreement mistake.
for (const [lang, original, proposed] of [
  [
    "en",
    "I filed the report and signed the document.",
    "I filed a report and signed a document.",
  ],
  [
    "en",
    "I left a package for the manager.",
    "I left the package for a manager.",
  ],
  ["en", "An engineer met the engineer.", "The engineer met an engineer."],
  ["en", "The student have a ticket.", "A student has a ticket."],
  ["en", "She spoke to the new director.", "She spoke to a new director."],
  [
    "de",
    "Ich fahre mit dem Auto zur Arbeit und sie kommt mit der Bahn.",
    "Ich fahre mit einem Auto zur Arbeit und sie kommt mit einer Bahn.",
  ],
  [
    "de",
    "Sie traf die Kollegin im Büro und las den Bericht.",
    "Sie traf eine Kollegin im Büro und las einen Bericht.",
  ],
  ["de", "Ein Arzt traf den Arzt.", "Der Arzt traf einen Arzt."],
  ["de", "Ich gehe zum Arzt.", "Ich gehe zu einem Arzt."],
  ["de", "Wir sitzen in einem Café.", "Wir sitzen im Café."],
  [
    "de",
    "Der Mann hat den Brief geschrieben.",
    "Ein Mann hat den Brief geschrieben.",
  ],
  [
    "de",
    "Er besucht das Museum und liest die Zeitung.",
    "Er besucht ein Museum und liest eine Zeitung.",
  ],
] as const) {
  test("do not choose a different referent / " + original, () => {
    expect(preservesWritingFacts(original, proposed, lang)).toBeFalse();
    expect(preservesWritingFacts(proposed, original, lang)).toBeFalse();
    expect(preservesWritingFacts(original, proposed)).toBeFalse();
  });
}
// Number-independent spelling, case and ordinary contractions still
// identify the same object. Supplying a missing article is not a swap.
for (const [lang, source, goal] of [
  ["en", "It is a apple.", "It is an apple."],
  ["en", "She is teacher.", "She is a teacher."],
  ["en", "The teacher have a book.", "The teacher has a book."],
  ["de", "Ich fahre mit den Auto.", "Ich fahre mit dem Auto."],
  ["de", "Wir fahren mit ein Auto.", "Wir fahren mit einem Auto."],
  ["de", "Sie geht zu der Ärztin.", "Sie geht zur Ärztin."],
  ["de", "Ich gehe in das Museum.", "Ich gehe ins Museum."],
] as const)
  test("allow an article form repair / " + source, () => {
    expect(preservesWritingFacts(source, goal, lang)).toBeTrue();
  });

// An independent dative pronoun is not the article of the following
// object. Inserting a clause comma must not change who receives what.
for (const [source, goal] of [
  [
    "Je mehr man übt desto einfacher fällt es einem die Sprache zu verstehen.",
    "Je mehr man übt, desto einfacher fällt es einem, die Sprache zu verstehen.",
  ],
  [
    "Es hilft einem die Regeln zu verstehen.",
    "Es hilft einem, die Regeln zu verstehen.",
  ],
  [
    "Es hilft einem den Text zu verstehen.",
    "Es hilft einem, den Text zu verstehen.",
  ],
] as const)
  test("allow punctuation after an independent pronoun / " + source, () => {
    expect(preservesWritingFacts(source, goal, "de")).toBeTrue();
    expect(preservesWritingFacts(source, goal)).toBeTrue();
  });

// An article swap after this pronoun is still a change of meaning,
// even when the candidate also repairs the missing comma.
test("keep the specific object of the following infinitive", () => {
  expect(
    preservesWritingFacts(
      "Es hilft einem die Sprache zu verstehen.",
      "Es hilft einem, eine Sprache zu verstehen.",
      "de",
    ),
  ).toBeFalse();
});

// The same intention can move to the end of a subordinate clause. Check
// the language-neutral row resolver as well as the German tutor summary.
for (const [source, goal] of [
  [
    "Ich habe mich für ein Sprachkurs angemeldet weil ich will in Deutschland arbeiten.",
    "Ich habe mich für einen Sprachkurs angemeldet, weil ich in Deutschland arbeiten will.",
  ],
  [
    "Sie hat sich für ein Seminar angemeldet weil sie will in England arbeiten.",
    "Sie hat sich für ein Seminar angemeldet, weil sie in England arbeiten will.",
  ],
  [
    "Er bleibt zu Hause weil er will heute lesen.",
    "Er bleibt zu Hause, weil er heute lesen will.",
  ],
] as const)
  test("keep the same German intention in final position / " + source, () => {
    for (const [a, b] of [
      [source, goal],
      ["Heute ist Mittwoch. " + source, "Heute ist Mittwoch. " + goal],
    ] as const) {
      expect(preservesWritingFacts(a, b, "de")).toBeTrue();
      expect(preservesWritingFacts(a, b)).toBeTrue();
      expect(compatibleTutorEdits(a, b, [], "de")).toBeTrue();
      expect(
        resolveWritingEdits(a, [
          { start: 0, end: a.length, original: a, replacement: b },
        ]).groups[0]?.status,
      ).toBe("agreed");
    }
  });

// Reordering a modal never licenses changing its tense, the speaker,
// destination or polarity, even when the rest is a grammatical repair.
for (const suffix of [
  "in Deutschland arbeiten wollte",
  "in Italien arbeiten will",
  "in Deutschland arbeiten muss",
  "nicht in Deutschland arbeiten will",
  "in Deutschland arbeiten würde",
])
  test("hold the changed intention / " + suffix, () => {
    const a = "Ich lerne Deutsch weil ich will in Deutschland arbeiten.";
    const b = "Ich lerne Deutsch, weil ich " + suffix + ".";
    expect(preservesWritingFacts(a, b, "de")).toBeFalse();
    expect(preservesWritingFacts(a, b)).toBeFalse();
    expect(compatibleTutorEdits(a, b, [], "de")).toBeFalse();
  });

// The English future, German reported speech and the German past are
// separate readings. A common verb stem is not a tense correction.
for (const [lang, a, b] of [
  ["en", "I will work in Germany.", "I would work in Germany."],
  [
    "de",
    "Ich will in Deutschland arbeiten.",
    "Ich wollte in Deutschland arbeiten.",
  ],
  ["de", "Er will das Projekt leiten.", "Er wolle das Projekt leiten."],
  ["de", "Wir wollen bald verreisen.", "Wir wollten bald verreisen."],
] as const)
  test("respect modality / " + b, () => {
    expect(preservesWritingFacts(a, b, lang)).toBeFalse();
    expect(preservesWritingFacts(b, a, lang)).toBeFalse();
  });

// Changing ability, permission or obligation into a condition (or moving
// it into the past) rewrites a fact. Test both directions even when the
// unrelated first sentence gives the tutor a legitimate reason to edit.
for (const [language, forms] of [
  [
    "de",
    [
      "kann",
      "konnte",
      "könnte",
      "muss",
      "musste",
      "müsste",
      "soll",
      "sollte",
      "darf",
      "durfte",
      "dürfte",
      "will",
      "wollte",
      "wolle",
    ],
  ],
  ["en", ["can", "could", "will", "would", "must", "should", "may", "might"]],
] as const)
  for (const a of forms)
    test(
      "hold modality in an otherwise valid multi-sentence repair / " +
        language +
        " / " +
        a,
      () => {
        const text = (m: string) =>
          language === "de"
            ? "Sie " + m + " das Büro verlassen."
            : "She " + m + " leave the office.";
        const before =
          language === "de"
            ? "Die Ergebnisse ist klar. "
            : "The results is clear. ";
        const after =
          language === "de"
            ? "Die Ergebnisse sind klar. "
            : "The results are clear. ";
        expect(
          compatibleTutorEdits(before + text(a), after + text(a), [], language),
        ).toBeTrue();
        for (const b of forms) {
          if (a === b) continue;
          expect(preservesWritingFacts(text(a), text(b), language)).toBeFalse();
          expect(
            preservesWritingFacts(before + text(a), after + text(b)),
          ).toBeFalse();
          expect(
            compatibleTutorEdits(
              before + text(a),
              after + text(b),
              [],
              language,
            ),
          ).toBeFalse();
        }
      },
    );

// Within a single tense, preserve supported subject agreement and the
// standard perfect construction even when the verb moves.
for (const [a, b] of [
  ["Die Kinder muss lesen.", "Die Kinder müssen lesen."],
  ["Die Kinder musste lesen.", "Die Kinder mussten lesen."],
  ["Die Kinder könnte lesen.", "Die Kinder könnten lesen."],
  ["Ich habe arbeiten gemusst.", "Ich habe arbeiten müssen."],
] as const)
  test("keep German modal agreement distinct from tense / " + a, () => {
    expect(preservesWritingFacts(a, b, "de")).toBeTrue();
    expect(preservesWritingFacts(a, b)).toBeTrue();
  });
