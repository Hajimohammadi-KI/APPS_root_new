// Check a complete, bounded grammatical dependency. These are advisory
// suggestions for open writing. Never infer a different person, mood or
// tense from an isolated participle or from a noun over a clause boundary.
import type { Offer } from "./advanced-writing";
// Share the verified governor with indirect time, degree and number questions.
import {
  germanQuestionOrder,
  germanRevisions,
} from "./advanced-german-revisions";

// Handle the long and short forms of wäre. The overt person must
// already agree with the auxiliary, even where "sie" could be plural.
const forms = [
  ["hätte", "wäre", /^(?:ich|er|sie|man)$/u],
  ["hättest", "wärst", /^du$/u],
  ["hätten", "wären", /^(?:wir|sie|Sie)$/u],
  ["hättet", "wärt", /^ihr$/u],
] as const;
// A duration before earlier or later is not a direct object of losfahren.
const changedState =
  // A half or a quarter hour is a duration, so it leaves the intransitive use of the movement verb intact.
  /^(?:(?:eine (?:halbe Stunde|Viertelstunde)|(?:eine|mehrere|zwei|drei|vier|fünf|sechs|zehn|zwanzig|dreißig|ein paar) (?:Minuten?|Stunden?|Tage?)|nicht|mehr|heute|gestern|auch|erst|so|viel|zu|etwas|nur|schon|sehr|immer|wieder|früh|spät|früher|später|eher|rechtzeitig|pünktlich|lange|länger|gleich|sofort|dort|hier|recht|allein|noch|endlich|zur Zeit|am Morgen|am Abend|zu Hause|am Bahnhof|nach Hause) ){0,6}(aufgestanden|aufgewacht|eingeschlafen|aufgebrochen|angekommen|abgereist|zurückgekehrt|eingestiegen|ausgestiegen|losgefahren|losgegangen|gegangen|geblieben|gekommen)$/u;
const objectAction =
  /^(?:ihn|sie|es|dich|mich|euch|uns) (?:(?:nicht|mehr|heute|gestern|auch|erst|nur|schon|morgens|abends|wieder|früher|später|rechtzeitig|gleich|sofort|dort|hier|online|am Morgen|am Abend) ){0,4}(gekauft|bestellt|bezahlt|gesehen|gefragt|informiert|angerufen|besucht|gefunden|abgeholt|eingeladen|gebucht|gelesen|mitgenommen|eingepackt|vergessen)$/u;

// Do not generalise from movement alone. With "die Tür aufgebrochen"
// or a passenger, a direct object can make haben perfectly correct.
function auxiliary(clause: string, start: number, offer: Offer) {
  const final =
    /^[Ww]enn (ich|du|er|sie|man|wir|ihr|Sie) (.+) (hätte|hättest|hätten|hättet|wäre|wärst|wärest|wären|wärt|wäret)$/du.exec(
      clause,
    );
  const inverse =
    /^(?:(?:[Dd]ann|[Ss]onst|[Oo]hne (?:den|die|das|meine|deine|unsere) \p{Lu}\p{L}+|[Mm]it (?:dem|der) \p{Lu}\p{L}+) )?([Hh]ätte(?:st|n|t)?) (ich|du|er|sie|man|wir|ihr|Sie) (.+)$/du.exec(
      clause,
    );
  const direct =
    /^([Ii]ch|[Dd]u|[Ee]r|[Ss]ie|[Mm]an|[Ww]ir|[Ii]hr) (hätte(?:st|n|t)?) (.+)$/du.exec(
      clause,
    );
  const m = final ?? inverse ?? direct;
  if (!m) return;
  const subject = m[inverse ? 2 : 1]!;
  const person = direct ? subject.toLowerCase() : subject;
  const predicate = m[final ? 2 : 3]!;
  const slot = final ? 3 : inverse ? 1 : 2;
  const word = m[slot]!,
    form = word.toLowerCase().replace(/^wäre(st|t)$/u, "wär$1");
  // An explicit device plus aufgeladen points to the action of charging it. A charged battery by itself can be a state.
  const movement = changedState.exec(predicate);
  const action =
    final &&
    (objectAction.exec(predicate) ??
      /^(?:(?:den|meinen|seinen|ihren|deinen|unseren) (?:Akku|Roller|Laptop)|(?:das|mein|sein|ihr|dein|unser) (?:Rad|Fahrrad|Handy|Telefon|Auto|Tablet|E-Bike)|(?:die|meine|seine|ihre|deine|unsere) (?:Batterie|Akkus)) (?:(?:nicht|am Abend|abends|morgens|gestern|heute|vorher|rechtzeitig|schon|noch|vollständig|richtig|früher|zu Hause) ){0,4}(aufgeladen)$/u.exec(
        predicate,
      ));
  if (!movement && !action) return;
  const entry = forms.find(
    ([h, w, subject]) =>
      subject.test(person) && (movement ? form === h : form === w),
  );
  if (!entry) return;
  const replacement = movement ? entry[1] : entry[0];
  const fix =
    word[0] === word[0]!.toLowerCase()
      ? replacement
      : replacement[0]!.toUpperCase() + replacement.slice(1);
  offer(
    movement ? "deHypotheticalState" : "deHypotheticalObject",
    start + m.indices![slot]![0],
    word,
    fix,
    (movement || action)![1],
  );
}

// An isolated “haben ... gemusst” or “gekonnt” does not license a change.
// Match a known dependent infinitive and require a finite form of haben.
function modalAndParticiple(clause: string, start: number, offer: Offer) {
  if (
    !/(?:^| )(?:[Hh]ätte(?:st|n|t)?|[Hh]abe[n]?|[Hh]abt|[Hh]ast|[Hh]at(?:te(?:st|n|t)?)?) /u.test(
      clause,
    )
  )
    return;
  // Returning or exchanging a purchase is also an infinitive governed by the modal.
  const modal =
    // A warning or message can supply the lexical infinitive governed by the modal.
    // An apparent umlaut on the participle is also a learner form in this double infinitive.
    /(?:^| )(?:arbeiten|lernen|warten|bleiben|kommen|gehen|laufen|fahren|fliegen|suchen|finden|sehen|erreichen|abholen|bezahlen|fragen|erklären|lesen|schreiben|anrufen|helfen|machen|aufstehen|schlafen|planen|umsteigen|öffnen|schließen|sprechen|verlassen|verschieben|teilnehmen|einkaufen|mitfahren|umtauschen|zurückgeben|abgeben|zurückbringen|mitnehmen|verkaufen|zurückschicken|informieren|warnen|benachrichtigen|melden|antworten|reagieren|vorbereiten|einladen) (gemusst|gekonnt|gekönnt|gedurft|gesollt)$/du.exec(
      clause,
    );
  if (modal) {
    const parts: Readonly<Record<string, string>> = {
      gemusst: "müssen",
      // Both spellings return to the same modal after a lexical infinitive.
      gekonnt: "können",
      gekönnt: "können",
      gedurft: "dürfen",
      gesollt: "sollen",
    };
    const base = parts[modal[1]!]!;
    offer(
      "deDependentModal",
      start + modal.indices![1]![0],
      modal[1]!,
      base,
      base,
    );
  }
}

// German participles at the end of a subordinate clause can be immediately
// before the finite auxiliary. Keep prefix, voice, tense and person unchanged.
// Limit an ending in -t to known strong verbs in a real perfect verb group.
function strongParticiples(clause: string, start: number, offer: Offer) {
  const m =
    // Separable prefixes stay in place when geruft is repaired to gerufen.
    /(?:^| )((?:ab|zurück|weiter|aus|an|mit|auf|ein|heraus)?gegebt|(?:ab|an|auf|ein|mit|teil|vor|wahr|weg|zurück)?genehmt|(?:ab|an|aus|ein|hin|los|mit|weg|zurück)?gefahrt|(?:an|ab|auf|zurück|aus|herbei)?geruft)(?: ((?:hätt|hatt|wär|war)(?:e|est|en|et|st|t)?|hab(?:e|en|t)|hat|hast|sei(?:en|d)?|ist|bin|bist|sind))?$/du.exec(
      clause,
    );
  if (!m) return;
  // Without any auxiliary, an isolated form may be a quoted example.
  const before = clause.slice(0, m.indices![1]![0]);
  if (
    !m[2] &&
    !/(?:^| )(?:[Hh]ätte(?:st|n|t)?|[Hh]atte(?:st|n|t)?|[Hh]abe[n]?|[Hh]ab[t]|[Hh]ast|[Hh]at|[Ww]äre[n]?|[Ww]är(?:st|t)|[Ww]ar(?:st|en|t)?|[Ss]ei(?:en|d)?|[Ii]st|[Bb]in|[Bb]ist|[Ss]ind) /u.test(
      before,
    )
  )
    return;
  const word = m[1]!;
  // Nehmen changes its stem. Never infer gefahren over a competing
  // interpretation merely from an isolated noun ending in Fahrt.
  const part = word.endsWith("genehmt")
    ? word.replace(/genehmt$/u, "genommen")
    : word.slice(0, -1) + "en";
  offer(
    word.endsWith("gegebt") && word !== "gegebt" ? "deGivePart" : "dePart",
    start + m.indices![1]![0],
    word,
    part,
    part,
  );
}

// The explicit accusative is a participant, not a duration ("den ganzen
// Tag"). A result state without that object can legitimately take sei.
function reportedParts(clause: string, start: number, offer: Offer) {
  // A complete payment object separates this verb from the attributive
  // adjective in "eine bezahlte Rechnung". Keep habe in reported speech.
  const payment =
    /^(?:(?:[Ee]r|[Ss]ie|[Ii]ch|[Ww]ir|[Dd]u|[Ii]hr|[Mm]an)|(?:[Dd]er|[Dd]ie|[Mm]ein|[Mm]eine|[Uu]nser|[Uu]nsere) (?:Kunde|Kundin|Gast|Frau|Mann|Schwester|Bruder|Vater|Mutter|Freund|Freundin)) (?:habe|hast|hat|haben|habt|hatte|hatten|hätte|hätten) (?:die (?:Miete|Rechnung|Gebühr|Bestellung|Fahrt|Rate|Karte|Unterkunft|Kosten)|den (?:Beitrag|Betrag|Preis|Rest|Eintritt|Einkauf)|das (?:Geld|Essen|Ticket|Zimmer)) (?:(?:schon|bereits|noch|nicht|gestern|heute|immer|rechtzeitig|selbst|online|sofort|vollständig|bar|pünktlich) ){0,4}(bezahlte)$/du.exec(
      clause,
    );
  if (payment)
    offer(
      "dePart",
      start + payment.indices![1]![0],
      "bezahlte",
      "bezahlt",
      "bezahlt",
    );
  const agent =
    /^(?:[Ee]r|[Ss]ie|[Mm]an) (sei) den (?:Antrag|Plan|Vertrag|Wagen|Motor|Mechanismus|Bericht|Vorschlag|Entwurf|Auftrag|Brief|Fall|Fehler|Befund|Aufbau) (?:(?:gründlich|sorgfältig|heute|gestern|zuvor|selbst|bereits|schon|nicht|noch|einmal|erneut|persönlich) ){0,5}(geprüft|überprüft|gelesen|untersucht|kontrolliert|bearbeitet|unterzeichnet|unterschrieben|genehmigt|abgelehnt|gesehen|korrigiert|geändert)$/du.exec(
      clause,
    );
  if (agent)
    offer(
      "deReportObject",
      start + agent.indices![1]![0],
      "sei",
      "habe",
      agent[2],
    );

  // "Das Kind sei eingeschlafen" is normal reported speech. Moving sei
  // requires an actual dass-clause with a complete single participle.
  const final =
    /^dass (?:(?:der|die|das|mein|sein|ihr|unser|seine|ihre|unsere) \p{Lu}[\p{L}-]+|er|sie|man|es) (sei ((?:(?:nicht|noch|schon|wieder|bereits|gut|völlig|vollständig|inzwischen|gestern|heute|pünktlich|endlich|längst|früher|später) ){1,4}(?:verheilt|geheilt|angekommen|eingeschlafen|aufgewacht|gestiegen|gesunken|gegangen|gekommen|abgereist|eingetroffen|zurückgekehrt|geblieben)))$/du.exec(
      clause,
    );
  if (final)
    offer(
      "deThatReport",
      start + final.indices![1]![0],
      final[1]!,
      final[2] + " sei",
    );
}

// Require a reporting or knowledge frame ending directly before the
// comma. Standalone questions use verb-second order and stay untouched.
function embeddedQuestion(sentence: string, offer: Offer) {
  const matrix =
    // Requests to tell, learn or explain can introduce the same indirect question after a comma.
    // A report can introduce an embedded count even after a finite reporting verb.
    /(?:^| )(?:[Ww]issen|[Ww]eiß|[Ww]usste|[Pp]rüfen|[Ff]ragen|[Ff]ragte|[Ff]rage mich|[Uu]nklar|[Oo]ffen|[Ee]ntscheidend|[Uu]ngewiss|[Ee]ntscheidend ist|[Uu]nklar ist|[Ff]eststellen|[Hh]ängt davon ab|[Kk]ommt darauf an|[Uu]ntersuchen|[Bb]eurteilen|[Hh]erausfinden|[Ss]agen|[Ee]rfahren|[Ee]rklären|[Zz]eigt|[Zz]eigen|[Zz]eigte|[Zz]eigten|[Bb]erichtet), wie /gu;
  for (const mark of sentence.matchAll(matrix)) {
    const begin = mark.index! + mark[0].length;
    const question = sentence.slice(begin).split(",")[0]!;
    // Only the text before the next comma belongs to this question.
    germanQuestionOrder(question, begin, offer);
    // The reflexive pronoun precedes this full noun phrase. Change
    // only word order, never the number of the subject or the verb.
    const reflexive =
      /^((?:ver)?ändern|entwickeln|erhöhen|verringern|verbessern|verschlechtern|unterscheiden|verteilen|verschieben) (sich (?:die|unsere|ihre|diese) (?:neuen |alten |aktuellen |bisherigen |durchschnittlichen )?(?:Preise|Kosten|Zeiten|Fahrtzeiten|Fahrzeiten|Wartezeiten|Zahlen|Ergebnisse|Umsätze|Einnahmen|Ausgaben|Werte|Chancen|Bedingungen|Folgen|Daten|Pläne|Ansichten|Gewohnheiten|Leistungen)(?: (?:dadurch|wirklich|künftig|tatsächlich|dann|in Zukunft|im Vergleich))?)$/u.exec(
        question,
      );
    if (reflexive)
      offer(
        "deEmbedded",
        begin,
        question,
        reflexive[2] + " " + reflexive[1],
        "wie",
      );

    // If the counted noun is the subject, it already precedes the
    // finite verb. Reattach only a verified particle after an adverb.
    const particle =
      /^viele (?:Menschen|Leute|Personen|Fahrgäste|Pendler|Reisende|Kunden|Mitglieder|Schüler|Kinder|Studierende|Teilnehmer|Mitarbeiter|Gäste) ((steigen|nehmen|machen|kommen|fahren) ((?:(?:noch|wirklich|morgen|heute|regelmäßig|hier|dort|später|täglich|bereits|dann|tatsächlich|schon|sofort|wieder|auch|erst|jeden Tag) ){1,4})(ein|aus|um|teil|mit|an|ab))$/du.exec(
        question,
      );
    if (particle) {
      const combined = particle[4]! + particle[2];
      if (
        /^(?:einsteigen|aussteigen|umsteigen|teilnehmen|mitmachen|mitkommen|ankommen|abfahren|mitfahren)$/u.test(
          combined,
        )
      )
        offer(
          "deEmbedded",
          begin + particle.indices![1]![0],
          particle[1]!,
          particle[3] + combined,
          "wie viele",
        );
    }
  }
}

// Only change the finite verb if the entire clause supplies a clear
// plural. With decken both possible arguments must be plural because
// a feminine singular noun can also be introduced by die.
function pluralForecast(clause: string, start: number, offer: Offer) {
  const participants =
    /^(?:[Dd]ass|[Oo]b|[Ww]enn|[Ww]eil|[Oo]bwohl) (?:(?:dadurch|dann|dafür|jetzt|morgen|künftig|noch|deutlich|tatsächlich|hier|dort|in Zukunft|wieder|auch) ){0,3}(?:weniger|mehr|viele|wenige|einige|mehrere|zwei|drei) (Personen|Menschen|Teilnehmer|Kinder|Jugendliche|Schüler|Kunden|Fahrgäste|Pendler|Mitglieder|Eltern|Gäste|Leute|Studierende|Mitarbeiter) (?:(?:regelmäßig|wirklich|daran|tatsächlich|am Kurs|am Unterricht|am Projekt|an der Studie) )?(teilnimmt|mitmacht|kommt|bleibt|umsteigt|anreist|einsteigt|aussteigt|mitkommt|mitfährt)$/du.exec(
      clause,
    );
  if (participants) {
    const plural: Readonly<Record<string, string>> = {
      teilnimmt: "teilnehmen",
      mitmacht: "mitmachen",
      kommt: "kommen",
      bleibt: "bleiben",
      umsteigt: "umsteigen",
      anreist: "anreisen",
      einsteigt: "einsteigen",
      aussteigt: "aussteigen",
      mitkommt: "mitkommen",
      mitfährt: "mitfahren",
    };
    offer(
      "deForecastNumber",
      start + participants.indices![2]![0],
      participants[2]!,
      plural[participants[2]!]!,
      participants[1],
    );
  }
  const budget =
    /^(?:[Dd]ass|[Oo]b|[Ww]enn|[Ww]eil|[Oo]bwohl) (?:die|unsere|ihre|diese) (?:zusätzlichen |neuen |erwarteten |bisherigen |höheren |jährlichen |monatlichen )?(Einnahmen|Erträge|Zuschüsse|Beiträge|Spenden|Mittel|Einsparungen|Erlöse) (?:die|unsere|alle|sämtliche) (?:laufenden |zusätzlichen |neuen |gesamten |erwarteten |gestiegenen |höheren |jährlichen |monatlichen )?(?:Ausgaben|Kosten|Mehrkosten|Betriebskosten|Fahrtkosten|Verluste|Investitionen) (?:noch |nicht |tatsächlich |vollständig |wirklich )?(deckt)$/du.exec(
      clause,
    );
  if (budget)
    offer(
      "deForecastNumber",
      start + budget.indices![2]![0],
      "deckt",
      "decken",
      budget[1],
    );
}

// With an overt singular thing as subject, the people or organisations
// benefiting from it are dative. Exclude feminine singular names and
// verbs like entlasten, even if the rest of the clause looks familiar.
function beneficiary(clause: string, start: number, offer: Offer) {
  const m =
    /^(?:[Dd](?:er|ie|as) (?:neue |geplante |zusätzliche )?(?:Reform|Regelung|Änderung|Einführung|Entscheidung|Hilfe|Unterstützung|Maßnahme|Förderung|Investition|Zuschuss|Tarif|Umbau|Beitrag|Vorschlag|Geld|Angebot|Projekt|Programm|Modell)|[Dd]as|[Dd]ies|[Ee]s) (?:könnte|dürfte|sollte|würde|kann|soll|wird) (?:insbesondere |vor allem |besonders |in erster Linie |auch |nur )?((kleine|kleinere|große|größere|neue|junge|ältere|lokale|regionale|öffentliche|betroffene|private|soziale|viele|weitere) (Betriebe|Vereine|Projekte|Kinder|Mitglieder|Haushalte|Städte|Menschen|Familien|Schulen|Firmen|Organisationen|Einrichtungen|Gruppen|Gemeinden|Eltern|Regionen|Personen|Kunden|Mitarbeiter|Jugendliche)) zugutekommen$/du.exec(
      clause,
    );
  if (!m) return;
  const noun = m[3]!,
    dative = noun.endsWith("n") ? noun : noun + "n";
  offer("deBenefit", start + m.indices![1]![0], m[1]!, m[2] + "n " + dative);
}

export function germanTransferFrames(sentence: string, offer: Offer) {
  embeddedQuestion(sentence, offer);
  // Check multi-clause word order before splitting into local predicates.
  germanRevisions(sentence, offer);
  // Only an unbroken local predicate can license a suggestion. The
  // offset always indexes the original submitted sentence.
  for (const item of sentence.matchAll(/[^,:]+/gu)) {
    const clause = item[0].trim();
    if (!clause) continue;
    const start = item.index! + item[0].indexOf(clause);
    auxiliary(clause, start, offer);
    // Participles can precede a final auxiliary, unlike the modal frame above.
    strongParticiples(clause, start, offer);
    modalAndParticiple(clause, start, offer);
    reportedParts(clause, start, offer);
    pluralForecast(clause, start, offer);
    beneficiary(clause, start, offer);
  }
}
