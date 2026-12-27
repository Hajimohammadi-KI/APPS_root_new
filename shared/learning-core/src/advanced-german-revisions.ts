// German questions, reports and forecasts are reviewed within explicit
// boundaries. Preserve the mood, participants and scope of each verb.
import type { Offer } from "./advanced-writing";

// A counted group followed only by adverbs is the whole subject. Verify
// number before moving the finite verb. A direct question has no governor.
export function germanQuestionOrder(
  question: string,
  begin: number,
  offer: Offer,
) {
  const arrival =
    // Über Nacht functions as a single time expression, not a second predicate.
    // A student job's timing belongs before the final predicate of an indirect question.
    /^viele (?:Besucher|Besucherinnen|Menschen|Leute|Personen|Fahrgäste|Pendler|Reisende|Kunden|Mitglieder|Schüler|Kinder|Studierende|Teilnehmer|Mitarbeiter|Gäste|Familien|Touristen) ((kommen|bleiben|fahren|fehlen|warten|arbeiten|erscheinen|teilnehmen) ((?:(?:noch|wirklich|morgen|heute|gestern|regelmäßig|hier|dort|später|täglich|bereits|dann|tatsächlich|schon|sofort|wieder|auch|erst|jeden Tag) ){0,3}(?:am Abend|am Morgen|am Nachmittag|am Vormittag|am Wochenende|neben dem Studium|in den Ferien|während des Studiums|unter der Woche|über Nacht|heute Abend|morgen früh|pro Tag|täglich|regelmäßig|heute|morgen|abends|morgens|tatsächlich|wirklich|hier|dort)))$/du.exec(
      question,
    );
  if (arrival)
    offer(
      "deEmbedded",
      begin + arrival.indices![1]![0],
      arrival[1]!,
      arrival[3] + " " + arrival[2],
      "wie viele",
    );
  // The singular noun Zahl, not the genitive plural Anträge, governs wächst.
  // Pair plural predicates only with a plural subject, not a trailing object.
  const change =
    /^(schnell|stark|rasch|deutlich|lange|oft) ((steigt|sinkt|wächst|fällt|dauert|steigen|sinken|wachsen|fallen|dauern) (((?:die|unsere|diese) (?:Nachfrage|Bevölkerung|Belastung|Zahl der (?:Anträge|Besucher|Fälle|Bestellungen|Fahrgäste|Teilnehmer|Beschwerden)|Anzahl der (?:Anfragen|Besucher|Teilnehmer)|Arbeitslosigkeit|Temperatur|Inflation|Wartezeit)|(?:das|unser|dieses) (?:Angebot|Interesse|Verkehrsaufkommen|Projekt|Verfahren)|der (?:Bedarf|Anteil|Preis|Verbrauch|Verkehr)|die (?:Mieten|Preise|Kosten|Ausgaben|Einnahmen|Zahlen|Wartezeiten|Umsätze|Anträge))(?: noch| tatsächlich| voraussichtlich| in Zukunft| im nächsten Jahr)?))$/du.exec(
      question,
    );
  if (!change) return;
  const plural =
    /^die (?:Mieten|Preise|Kosten|Ausgaben|Einnahmen|Zahlen|Wartezeiten|Umsätze|Anträge)$/u.test(
      change[5]!,
    );
  if (plural !== change[3]!.endsWith("en")) return;
  offer(
    "deEmbedded",
    begin + change.indices![2]![0],
    change[2]!,
    change[4] + " " + change[3],
    "wie " + change[1],
  );
}

// In an indirect perfect question a single indicative auxiliary follows
// the participle. Exclude modal clusters such as hätte arbeiten müssen,
// direct questions and subject/auxiliary mismatches.
function indirectPerfect(sentence: string, offer: Offer) {
  const match =
    /\b(?:wissen|wusste|weiß|erfahren|sagen|erklären|verstehen|herausfinden|fragte|fragten|fragt|fragen|erklärte|sagte|wollte wissen|wissen wollte|erkundigte sich)(?: mich| sich| ihn| sie| uns| ihn noch| danach)?, (warum|weshalb|wieso|wann|wo|wie lange|ob) (der (?:Zug|Bus|Preis|Wert|Bedarf|Anteil|Umsatz|Verbrauch|Fahrer|Gast)|das (?:Flugzeug|Schiff|Kind|Interesse|Angebot)|die (?:Nachfrage|Temperatur|Belastung|Zahl|Inflation|Miete|Bahn|Fahrerin|Kundin)|(die (?:Preise|Kosten|Werte|Einnahmen|Ausgaben|Mieten|Zahlen|Temperaturen|Umsätze|Züge|Gäste|Besucher|Kinder|Reisenden))) (?:(?:so stark|so deutlich|so spät|so früh|schon|wirklich|erneut|heute|gestern|damals|nicht|plötzlich|wieder|bereits|inzwischen|zuletzt|so schnell|hier|dort|später|früher|genau|durchschnittlich|am Abend|am Morgen) ){0,4}((ist|sind) (gestiegen|gesunken|gefallen|gewachsen|zurückgegangen|angekommen|abgefahren|angereist|gekommen|gegangen|abgereist|geblieben|ausgestiegen|aufgebrochen|verschwunden))(?=$|,)/du.exec(
      sentence,
    );
  if (!match || Boolean(match[3]) !== (match[5] === "sind")) return;
  offer(
    "deEmbedded",
    match.indices![4]![0],
    match[4]!,
    match[6] + " " + match[5],
    match[1],
  );
}

// A reporting clause may itself be indirect. Move habe or sei only after
// the complete participle, including worden. Do not convert it to indicative.
function reportedQuestion(sentence: string, offer: Offer) {
  const m =
    /\b(?:[Ff]rage|[Ff]ragen|fragte|fragten|fragt|wissen|erklären|erklärte|sagen|sagte|wissen wollte|wissen wollten|erkundigte sich)(?: mich| ihn| sie| uns| ihn noch| danach)?, (warum|weshalb|wieso|wann|wo|wie lange|ob) ((habe|sei) ((?:er|sie|man|es|der (?:Zeuge|Fahrer|Mann|Antrag|Zug|Bus|Brief|Termin|Bericht)|die (?:Zeugin|Fahrerin|Frau|Tür|Entscheidung|Brücke|Rechnung)|das (?:Schild|Kind|Gebäude|Dokument|Auto|Treffen|Verfahren)) (?:(?:so lange|so spät|so früh|erst|gestern|heute|am Morgen|am Abend|lange|damals|früher|später|zuvor|hier|dort|allein|noch|nicht|bereits|wieder|wirklich|vorher) ){0,4}(gewartet|gelogen|geschwiegen|gehandelt|angerufen|gearbeitet|gezögert|gefragt|gesprochen|geantwortet|zugestimmt|gekündigt|gefehlt|bezahlt|studiert|abgereist|gegangen|gekommen|geblieben|angekommen|aufgebrochen|verschwunden|(?:entfernt|gesperrt|geöffnet|geschlossen|bezahlt|abgelehnt|geprüft|abgesagt|verschoben|beschädigt|gestohlen|verkauft|untersucht|veröffentlicht|informiert|befragt) worden)))(?=$|,)/du.exec(
      sentence,
    );
  if (!m) return;
  // The agreement and voice must already be consistent in this task.
  const needsSein =
    /(?: worden|^abgereist|^gegangen|^gekommen|^geblieben|^angekommen|^aufgebrochen|^verschwunden)$/u.test(
      m[5]!,
    );
  if ((m[3] === "sei") === needsSein)
    offer("deEmbedded", m.indices![2]![0], m[2]!, m[4] + " " + m[3], m[1]);
}

// The first clause already fills position one. Keep optional dann/so or a
// new independent sentence intact. Require a matching conditional predicate.
function frontedConditions(sentence: string, offer: Offer) {
  const m =
    /^(Sollte|Sollten) (?:sich )?(?:das (?:Verkehrsaufkommen|Wetter|Ergebnis|Angebot|Projekt|Verfahren|Interesse|Vorhaben)|die (?:Nachfrage|Lage|Situation|Belastung|Zahl der Anträge|Entwicklung|Regelung|Kosten|Zahlen|Preise|Ausgaben|Einnahmen|Werte|Mieten)|der (?:Plan|Preis|Bedarf|Vorschlag|Verbrauch)) (?:weiter |erneut |wieder |tatsächlich |noch |deutlich |stark |unerwartet |nicht ){0,3}(?:steigen|sinken|zunehmen|abnehmen|wachsen|fallen|verdoppeln|halbieren|ändern|verbessern|verschlechtern|scheitern|funktionieren|bleiben|eintreten|stimmen), ((ich|du|er|sie|wir|ihr|Sie|man) (würde|würdest|würden|würdet|müsste|müsstest|müssten|müsstet|könnte|könntest|könnten|könntet|sollte|solltest|sollten|solltet)) (?=(?:[\p{L}-]+ ){0,11}(?:[\p{Ll}-]{3,}en|sein|tun)(?:$|,))/du.exec(
      sentence,
    );
  if (m) {
    const many =
      /^Sollten (?:sich )?die (?:Kosten|Zahlen|Preise|Ausgaben|Einnahmen|Werte|Mieten) /u.test(
        sentence,
      );
    const number =
      (/^(?:ich|er|sie|man)$/u.test(m[3]!) && m[4]!.endsWith("e")) ||
      (/^(?:wir|sie|Sie)$/u.test(m[3]!) && m[4]!.endsWith("en")) ||
      (m[3] === "du" && m[4]!.endsWith("st")) ||
      (m[3] === "ihr" && m[4]!.endsWith("et"));
    if (
      number &&
      many === (m[1] === "Sollten") &&
      !/^Sollte (?:sich )?die (?:Kosten|Zahlen|Preise|Ausgaben|Einnahmen|Werte|Mieten) /u.test(
        sentence,
      )
    )
      offer("deInitial", m.indices![2]![0], m[2]!, m[4] + " " + m[3], m[1]);
  }
  // A past passive condition followed by an explicit plural agent can
  // introduce a modal result. Keep an independent comment headed by das,
  // or an intervening so/dann, out of the inversion.
  const passive =
    /^(Wären|Wäre) ((?:die (?:Daten|Zahlen|Befunde|Berichte|Pläne|Ergebnisse|Vorschläge|Informationen|Unterlagen|Anträge|Dokumente))|(?:der (?:Bericht|Vorschlag|Antrag|Plan)|die (?:Studie|Analyse|Mitteilung|Entscheidung)|das (?:Ergebnis|Dokument|Gutachten))) (?:(?:früher|später|bereits|rechtzeitig|schon|vorher|pünktlich|vollständig|nicht|damals|sofort|noch) ){0,3}(?:veröffentlicht|vorgelegt|geprüft|übermittelt|freigegeben|verschickt|eingereicht|bereitgestellt|ausgewertet|erhoben|angenommen|genehmigt|bekannt gegeben) worden, ((?:die|unsere|ihre|alle) (?:Fachleute|Forscher|Forscherinnen|Verantwortlichen|Experten|Expertinnen|Mitglieder|Beteiligten|Behörden|Unternehmen|Wissenschaftler|Behördenvertreter|Mitarbeiter|Studierenden|Teilnehmer)) (hätten) (?=(?:[\p{L}-]+ ){0,10}(?:können|müssen|sollen)($|,))/du.exec(
      sentence,
    );
  if (passive) {
    // Match Wäre and Wären to the actual subject before moving hätten.
    const plural =
      /^die (?:Daten|Zahlen|Befunde|Berichte|Pläne|Ergebnisse|Vorschläge|Informationen|Unterlagen|Anträge|Dokumente)$/u.test(
        passive[2]!,
      );
    if (plural === (passive[1] === "Wären"))
      offer(
        "deInitial",
        passive.indices![3]![0],
        passive[3] + " " + passive[4],
        passive[4] + " " + passive[3],
        passive[1],
      );
  }
  // A government body or a business may perform an action rather than
  // describe a state after a prepositional opening. Keep any modifier.
  const agency =
    /^((?:Nicht zuletzt |Auch |Gerade )?(?:[Aa]ngesichts|[Tt]rotz|[Ww]egen|[Aa]ufgrund) der (?:[\p{Ll}-]+en )?(?:Probleme|Kosten|Einwände|Fragen|Schwierigkeiten|Verzögerungen|Risiken|Änderungen|Beschwerden|Bedenken|Mängel|Kritik|Nachfrage|Lage)) (((?:die|eine) (?:zuständige |neue |betroffene |örtliche |lokale )?(?:Stadt|Behörde|Regierung|Gemeinde|Firma|Verwaltung|Kommission|Schule|Universität|Leitung)|(?:der|ein) (?:zuständige |neue )?(?:Stadtrat|Minister|Chef|Leiter|Ausschuss)|das (?:Amt|Unternehmen|Ministerium|Team)) (prüft|plant|erwägt|fordert|erwartet|beschließt|unterstützt|sucht|untersucht|entwickelt|beantragt)) (?=(?:weiterhin |nun |noch |derzeit |jetzt )?(?:eine|einen|ein|die|den|das|mehrere|neue|weitere) )/du.exec(
      sentence,
    );
  if (agency)
    offer(
      "deFirstField",
      agency.indices![2]![0],
      agency[2]!,
      agency[4] + " " + agency[3],
      agency[1],
    );
}

// Keep the conditional mood when the clause explicitly describes more
// than one thing. Do not guess which argument is the subject of übersteigen
// if one of two noun phrases could instead be a feminine singular noun.
function forecasts(sentence: string, offer: Offer) {
  const m =
    /(?:^|, |[Ss]elbst )(?:(?:[Ww]enn|[Ff]alls|[Oo]b|[Dd]ass|[Ww]eil) (?:die|diese|unsere|ihre) (?:neuen |erwarteten |bisherigen |jährlichen |zusätzlichen |laufenden )?(Kosten|Preise|Einnahmen|Ausgaben|Anträge|Beschwerden|Krankmeldungen|Probleme|Fehlzeiten|Fehltage|Unfälle|Verkäufe|Zahlen|Aufträge|Anfragen|Werte|Mieten|Wartezeiten|Fallzahlen|Umsätze|Verluste|Mehrkosten|Einsparungen|Risiken|Vorteile|Nachteile) (?:(?:auf Dauer|in Zukunft|langfristig|weiter|weiterhin|wieder|erneut|deutlich|stark|rasch|schnell|unerwartet|dadurch|dagegen|noch|gleichzeitig|auch|dann|tatsächlich|insgesamt|künftig|leicht|allerdings|jedoch|nicht|zu stark|zu schnell) ){0,4}(?:(die (?:Kosten|Ausgaben|Einnahmen|Erlöse|Erträge|Gewinne|Verluste|Vorteile|Nachteile|Risiken|Einsparungen|Mehrkosten)) )?(zunähme|abnähme|stiege|sänke|fiele|wüchse|steigt|sinkt|wächst|fällt|zunimmt|abnimmt|überwiegt|übersteigt|übertrifft))(?=,|$)/du.exec(
      sentence,
    );
  if (!m) return;
  const verb = m[3]!;
  if (m[2] ? !/^über/u.test(verb) : /^(?:übersteigt|übertrifft)$/u.test(verb))
    return;
  const plural: Readonly<Record<string, string>> = {
    zunähme: "zunähmen",
    abnähme: "abnähmen",
    stiege: "stiegen",
    sänke: "sänken",
    fiele: "fielen",
    wüchse: "wüchsen",
    steigt: "steigen",
    sinkt: "sinken",
    wächst: "wachsen",
    fällt: "fallen",
    zunimmt: "zunehmen",
    abnimmt: "abnehmen",
    überwiegt: "überwiegen",
    übersteigt: "übersteigen",
    übertrifft: "übertreffen",
  };
  offer("deForecastNumber", m.indices![3]![0], verb, plural[verb]!, m[1]);
}

// The same plural heads and passive participles can occur with a
// modal or with a finite auxiliary. Keep agents and objects outside
// these bounded frames so an intervening noun cannot drive agreement.
// A document remains a plural subject when it is a required certificate or proof.
const passiveGroup = String.raw`(?:[Dd]ie |[Dd]iese |[Mm]ehrere |[Bb]eide |[Aa]lle |[Vv]iele |[Ee]inige )(?:(?:benötigten?|nötigen?|erforderlichen?|neuen?|offenen?|weiteren?|rechtlichen?|wichtigen?|persönlichen?|zusätzlichen?|technischen?|bisherigen?|wesentlichen?) ){0,2}(?:Daten|Zahlen|Unterlagen|Nachweise|Bescheinigungen|Verträge|Akten|Fragen|Dokumente|Anträge|Ergebnisse|Angaben|Bedingungen|Regeln|Informationen|Entscheidungen|Aussagen|Belege|Berichte|Pläne|Probleme|Anforderungen|Vorschläge|Maßnahmen|Änderungen|Punkte|Kosten|Aufgaben|Geschäfte|Aufträge|Dateien)`;
const passivePredicate = String.raw`(?:(?:bereits|noch|nicht|schon|heute|morgen|gestern|bald|nun|auch|rechtzeitig|zuerst|zunächst|dringend|genau|jetzt|erst|unbedingt|vorab|vollständig|genauer|erneut|schnell|sorgfältig|einzeln|gemeinsam|weiterhin|gründlich|fristgerecht|vor der Veröffentlichung|vor Beginn|vor dem Termin|bis morgen|auf (?:einem|dem) (?:neuen |zweiten |anderen |eigenen |sicheren )?Server|in (?:einer|der) (?:neuen |zweiten |anderen )?Datei) ){0,5}(?:geprüft|gespeichert|gelöscht|veröffentlicht|ausgewertet|erfasst|erledigt|kontrolliert|unterzeichnet|bearbeitet|berücksichtigt|gelöst|besprochen|beantwortet|geklärt|abgelehnt|geändert|überarbeitet|geteilt|verglichen|durchgeführt|bezahlt|umgesetzt|vorgelegt|gesammelt|genehmigt|behandelt|eingereicht|verschickt)`;
const modalTail = new RegExp(`^${passivePredicate} werden(?=$|,)`, "u");
const subordinatePassive = new RegExp(
  `(?:^|, )(?:[Ww]eil|[Dd]ass|[Oo]b|[Oo]bwohl|[Ww]enn|[Nn]achdem) (${passiveGroup}) ${passivePredicate} (wurde|wird)(?=$|,)`,
  "dgu",
);

function passiveNumber(sentence: string, offer: Offer) {
  // In a subordinate passive only the last verb carries tense and number.
  for (const match of sentence.matchAll(subordinatePassive)) {
    const auxiliary = match[2]!;
    offer(
      // Use the agreement explanation, not the separate modal reordering exercise.
      "deFinitePassiveNumber",
      match.indices![2]![0],
      auxiliary,
      auxiliary === "wurde" ? "wurden" : "werden",
      match[1],
    );
  }
  // With a modal, preserve modality and change only its agreement.
  const modal = String.raw`(?:müsste|sollte|könnte|dürfte|muss|soll|kann|darf|musste|konnte)`;
  const subjectFirst = new RegExp(
    String.raw`^(${passiveGroup}) (${modal}) `,
    "du",
  ).exec(sentence);
  const verbFirst = new RegExp(
    String.raw`(?:^|, | )(${modal}) (?:noch |dann |erst |auch |jetzt )?(${passiveGroup}) `,
    "du",
  ).exec(sentence);
  const m = subjectFirst ?? verbFirst;
  if (!m) return;
  const rest = sentence.slice(m.index + m[0].length);
  // The lexical verb must form a full passive with werden.
  if (!modalTail.test(rest)) return;
  const index = subjectFirst ? 2 : 1,
    word = m[index]!;
  const plural: Readonly<Record<string, string>> = {
    müsste: "müssten",
    sollte: "sollten",
    könnte: "könnten",
    dürfte: "dürften",
    muss: "müssen",
    soll: "sollen",
    kann: "können",
    darf: "dürfen",
    musste: "mussten",
    konnte: "konnten",
  };
  offer(
    "deModalPlural",
    m.indices![index]![0],
    word,
    plural[word]!,
    m[subjectFirst ? 1 : 2],
  );
}

// A single indirect question serves as a clausal subject. Stop at any
// coordination, second question, free object, or ordinary plural noun.
function feasibility(sentence: string, offer: Offer) {
  // Both the head einer and the predicative noun must be singular.
  // “Einer der Gründe sind die Kosten” has a plural complement.
  const reason =
    /^(Einer) der (?:wichtigsten |wesentlichen |häufigsten |zentralen |möglichen )?(?:Gründe|Faktoren|Anlässe)(?:, (?:aus|bei|wegen) (?:denen|derer) (?:ich|wir|er|sie|man|du|ihr) (?:[\p{L}-]+ ){0,7}(?:habe|hast|hat|haben|hatte|hatten|bin|ist|sind|war|waren|kann|können|will|wollen),)? (sind|waren) (?:der (?:[\p{Ll}-]+e )?(?:Preis|Stichprobenumfang|Zeitaufwand|Aufwand|Mangel|Termin|Zeitdruck|Zeitraum|Anteil|Unterschied|Betrag|Bedarf|Umfang|Verlust|Verzug|Abstand|Nutzen|Zustand)|die (?:[\p{Ll}-]+e )?(?:Finanzierung|Dauer|Belastung|Qualität|Zeit|Frist|Distanz|Nachfrage|Verzögerung|Unsicherheit|Lage)|das (?:[\p{Ll}-]+e )?(?:Risiko|Wetter|Ergebnis|Problem|Budget))$/du.exec(
      sentence,
    );
  if (reason)
    offer(
      "deHead",
      reason.indices![2]![0],
      reason[2]!,
      reason[2] === "sind" ? "ist" : "war",
      reason[1],
    );
  const subject =
    // Inwieweit and a plural predicate inside the question still introduce a single subject in the outer clause.
    /^(?:Ob|Wie (?:schnell|stark|lange|oft)|Warum|Wann|Inwiefern|Inwieweit) (?:[\p{L}-]+ ){1,9}(?:ist|sind|war|waren|bleibt|geht|hilft|kommt|kommen|stimmt|wirkt|wirken|funktioniert|funktionieren|genügt|reicht|ausreicht|gelingt|gelten|gilt|steigt|steigen|sinkt|sinken|zutrifft|profitieren|lohnt|lohnen|lässt|lassen|überwiegen|passt|dauert|möglich ist|wird|werden|kann|können|muss|müssen|soll|sollen), (lassen) sich (?:(?:erst|noch|heute|nicht|kaum|bisher|nur|schwer|genau|sicher|abschließend|derzeit|jetzt|ohne Weiteres|im Voraus|mit Sicherheit|später|wirklich|endgültig|nach der \p{Lu}\p{L}+|nach dem \p{Lu}\p{L}+|nach einer \p{Ll}+ \p{Lu}\p{L}+|ohne weitere \p{Lu}\p{L}+) ){0,5}(?:sagen|beantworten|beurteilen|einschätzen|vorhersagen|abschätzen|entscheiden|klären|erklären|feststellen|prüfen|erkennen)(?=$|,)/du.exec(
      sentence,
    );
  if (
    subject &&
    // Do not combine two alternative or coordinated topics into one subject.
    !/\b(?:und|oder|sowie|bzw|ob|wie|wann|warum|inwiefern|inwieweit)\b/u.test(
      subject[0],
    )
  )
    offer("deClauseSubject", subject.indices![1]![0], "lassen", "lässt");
  // Separate the finite lässt from the passive-like infinitive. Keep a
  // genuine participial adjective after another verb untouched.
  const form =
    // An adjective between article and evidence noun stays with its dative group.
    // Clarity modifies the evidence and does not change the infinitive required by lässt sich.
    /(?:^(?:Das|Dies|Es|Die (?:Frage|Behauptung|These|Vermutung|Aussage|Situation|Entwicklung|Entscheidung)|Der (?:Unterschied|Effekt|Anstieg|Vorschlag|Vorgang|Antrag|Fall)) |, )(lässt sich) (?:(?:noch|nicht|abschließend|eindeutig|zuverlässig|zweifelsfrei|kaum|derzeit|bisher|auch|so|leicht|einfach|nur|schwer|ohne Weiteres|mit Sicherheit|im Moment|ohne (?:weitere |zusätzliche |genauere )?(?:Daten|Informationen|Angaben|Belege|Untersuchungen|Zahlen|Nachweise)|mit (?:diesen|den) (?:(?:vorliegenden|verfügbaren|vorhandenen|bisherigen|bekannten|genannten|erhobenen|aktuellen) )?(?:Informationen|Daten|Zahlen|Angaben|Befunden|Ergebnissen)) ){0,5}(beantwortet|beurteilt|erklärt|erreicht|gelöst|geklärt|entschieden|geprüft|vermieden|vorhergesagt|bewiesen|nachgewiesen|festgestellt|abgeschätzt|bestimmt|eingeschätzt|begründet|verhindert|belegt|behandelt)$/du.exec(
      sentence,
    );
  if (!form) return;
  const base: Readonly<Record<string, string>> = {
    beantwortet: "beantworten",
    beurteilt: "beurteilen",
    erklärt: "erklären",
    erreicht: "erreichen",
    gelöst: "lösen",
    geklärt: "klären",
    entschieden: "entscheiden",
    geprüft: "prüfen",
    vermieden: "vermeiden",
    vorhergesagt: "vorhersagen",
    bewiesen: "beweisen",
    nachgewiesen: "nachweisen",
    festgestellt: "feststellen",
    abgeschätzt: "abschätzen",
    bestimmt: "bestimmen",
    eingeschätzt: "einschätzen",
    begründet: "begründen",
    verhindert: "verhindern",
    belegt: "belegen",
    behandelt: "behandeln",
  };
  const part = form[2]!;
  offer("deFeasibility", form.indices![2]![0], part, base[part]!);
}

// Determine case from the role inside the relative. A named person
// following mit is in the dative. Exclude possessive deren/dessen and
// intervening nouns that would introduce a competing referent.
function personalRelative(sentence: string, offer: Offer) {
  const relative =
    /^(?:(?:Ich habe|Er hat|Sie hat|Wir haben|Du hast|Das ist|Hier ist|Sie ist|Er ist|Ich kenne|Wir kennen) )(?:(?:eine|meine|unsere|die) (?:gute |nette |neue |alte |frühere )?(Nachbarin|Freundin|Kollegin|Lehrerin|Mitarbeiterin|Frau|Kundin|Bekannte|Mitbewohnerin|Ärztin)|(?:ein|einen|der|den|mein|meinen|unser|unseren) (?:[a-zäöüß-]+e(?:r|n)? )?(?:Nachbar|Nachbarn|Freund|Kollege|Kollegen|Lehrer|Mitarbeiter|Mann|Kunde|Kunden|Mitbewohner|Arzt)), mit (die|den|dem|der) (?:ich|wir|er|sie|du|ihr|Sie) (?:(?:oft|manchmal|regelmäßig|gern|gerne|jeden Tag|täglich|immer|häufig|ab und zu|noch|schon|sehr|auch|selten|nie|über (?:die|das|den|meine|meinen|unsere|unseren|unser|ihre|ihren) (?:[\p{Ll}-]+e[nrs]? )?\p{Lu}[\p{L}-]+) ){0,4}(?:spreche|spricht|sprichst|sprecht|sprechen|sprach|sprachen|gesprochen (?:habe|hat|haben)|telefoniere|telefonieren|telefoniert|arbeite|arbeiten|arbeitet|rede|redet|reden|spiele|spielen|spielt|diskutiere|diskutiert|diskutieren)(?=$|,)/du.exec(
      sentence,
    );
  if (relative)
    offer(
      "deSingleRelative",
      relative.indices![2]![0],
      relative[2]!,
      relative[1] ? "der" : "dem",
      "mit",
    );
  // A finite passive with no other subject allows das. For a content
  // clause like “das Urteil, dass der Vertrag ...” leave dass untouched.
  const passive =
    /\b(?:das|Das|ein|Ein|dieses|Dieses|unser|Unser) (?:[a-zäöüß-]+es )?(Urteil|Gesetz|Foto|Bild|Video|Buch|Dokument|Gutachten|Protokoll|Formular|Schreiben|Verfahren|Gesuch|Projekt|Ergebnis|Modell), (dass) (?:(?:erst|noch|schon|gerade|kürzlich|neulich|gestern|heute|damals|zuvor|später|bereits|vor (?:wenigen|zwei|drei|einigen) (?:Tagen|Wochen|Monaten|Jahren)|im (?:Sommer|Herbst|Winter|Frühjahr|letzten Jahr|vergangenen Jahr)|letztes Jahr) ){0,4}(?:veröffentlicht|verabschiedet|beschlossen|eingereicht|vorgelegt|genehmigt|vorgestellt|aufgenommen|ausgestellt|gezeigt|entwickelt|geändert|überarbeitet|geprüft|verkündet|aufgehoben|gefällt|abgelehnt|bestätigt|eingeführt) wurde(?=$|,)/du.exec(
      sentence,
    );
  if (passive)
    offer("deSubjectDas", passive.indices![2]![0], "dass", "das", passive[1]);
}

// Read a complete verb group and an explicit subject, rather than a
// nearby noun. Initial dative or accusative objects cannot license these.
function reportedEvents(sentence: string, offer: Offer) {
  const trip =
    /, dass ((?:er|sie|man|das Kind|der (?:Bus|Zug|Gast|Fahrer|Mann)|die (?:Frau|Bahn|Fahrerin))|(?:wir|die (?:Gäste|Kinder|Reisenden|Teilnehmer|Freunde|Besucher|beiden|Fahrgäste))) (?:(?:erst|schon|noch|gestern|heute|am Morgen|am Abend|spät|zu spät|früh|zu früh|rechtzeitig|pünktlich|hier|dort|damals|endlich|wieder|bereits|vor Mitternacht|nach Mitternacht|nach Hause|früher|später|nicht) ){0,4}((ist|sind) (gekommen|angekommen|abgereist|gefahren|abgefahren|zurückgekommen|zurückgekehrt|eingestiegen|losgefahren|zurückgefahren|abgeflogen|geblieben|gegangen))(?=$|,)/du.exec(
      sentence,
    );
  if (trip) {
    const plural =
      /^(?:wir|die (?:Gäste|Kinder|Reisenden|Teilnehmer|Freunde|Besucher|beiden|Fahrgäste))$/u.test(
        trip[1]!,
      );
    if (trip[1] === "sie" || plural === (trip[3] === "sind"))
      offer(
        "deThatPerfect",
        trip.indices![2]![0],
        trip[2]!,
        trip[4] + " " + trip[3],
        trip[3],
      );
  }
  // With haben and an overt object, erkennt is a finite form, not
  // the participle of erkennen. Preserve any time or manner adverb.
  const notice =
    /(?:^| )(?:hat|haben|hast|habt|hatte|hatten) (?:(?:ich|du|wir|er|sie|ihr|man|die (?:Verkäuferin|Ärztin|Fahrerin|Mitarbeiterin|Kundin)|der (?:Fahrer|Arzt|Verkäufer|Kunde|Mitarbeiter)) )?(?:den (?:Fehler|Unterschied|Mann|Kunden|Grund|Zusammenhang)|das (?:Problem|Risiko|Zeichen|Muster)|die (?:Gefahr|Ursache|Lösung|Folgen|Fehler|Unterschiede)) (?:(?:sofort|gleich|noch|rechtzeitig|gestern|wieder|nicht|endlich|zu spät|früh|schnell|erst|später|zum Glück) ){0,3}(erkennt)(?=$|,)/du.exec(
      sentence,
    );
  if (notice)
    offer("dePart", notice.indices![1]![0], "erkennt", "erkannt", "erkannt");
  // A counterfactual failure in this frame always takes sein. Preserve
  // the project and whoever provided assistance in their original roles.
  const failed =
    /^Ohne (?:die|deine|eure|seine|ihre|meine|unsere|Ihre) (?:finanzielle |zusätzliche |rechtzeitige )?(?:Unterstützung|Hilfe|Mitarbeit|Zustimmung|Förderung|Beteiligung|Einwilligung)(?: (?:der|des) (?:[\p{Ll}-]+en )?\p{Lu}[\p{L}-]+)? (hätte) (?:der (?:Versuch|Plan|Vertrag|Antrag|Vorschlag)|das (?:Vorhaben|Projekt|Unternehmen|Programm|Experiment)|die (?:Initiative|Reform|Verhandlung|Veranstaltung)) (?:wohl |wahrscheinlich |sicher |vermutlich |bestimmt |vermutlich schon |bereits |sicherlich |vermutlich nicht |nicht )?(gescheitert|misslungen|ausgefallen)(?=$|,)/du.exec(
      sentence,
    );
  if (failed)
    offer(
      "deHypotheticalState",
      failed.indices![1]![0],
      "hätte",
      "wäre",
      failed[2],
    );
}

// The passive is closed by a modal infinitive. Without this ending an
// initial noun phrase could be the object of a following explicit agent.
function complexAgreement(sentence: string, offer: Offer) {
  const obligation =
    // A signing date is an adjunct of the past obligation, not a second subject.
    /^((?:Die|Diese|Beide|Alle) (?:eingereichten |vorliegenden |neuen |verfügbaren |zuständigen |betroffenen )?(?:Daten|Zahlen|Berichte|Befunde|Unterlagen|Akten|Fragen|Dokumente|Anträge|Informationen|Ergebnisse|Angaben|Bedingungen|Regeln|Rechnungen|Belege|Verträge|Nachweise|Bescheinigungen)) (hätte) (?:(?:noch|nicht|schon|heute|damals|vorher|früher|zuvor|rechtzeitig|erst|eigentlich|genauer|gründlicher|sorgfältiger|genau|vollständig|erneut|dringend|sorgfältig|gründlich|einzeln|vor der (?:Veröffentlichung|Freigabe|Unterzeichnung|Sitzung|Entscheidung|Anmeldung|Prüfung|Abstimmung|Besprechung)) ){0,5}(?:geprüft|überprüft|veröffentlicht|verarbeitet|bearbeitet|gespeichert|kontrolliert|untersucht|bestätigt|berücksichtigt|gelöscht|vorgelegt|ausgewertet|erfasst|eingereicht|verschickt|bewertet|geteilt|verglichen|überarbeitet|vernichtet|aufbewahrt) werden (müssen|sollen|können|dürfen)(?=$|,)/du.exec(
      sentence,
    );
  if (obligation)
    offer(
      "dePastPlural",
      obligation.indices![2]![0],
      "hätte",
      "hätten",
      obligation[1],
    );
  // The head is singular across a plural relative introduced by die.
  const total =
    /^Die (Zahl|Anzahl|Summe) der (?:befragten |eingereichten |betroffenen |neuen |verfügbaren )?(?:Personen|Teilnehmer|Anträge|Studierenden|Gäste|Befragten|Dokumente|Fragen|Fälle|Kunden|Unternehmen|Berichte|Haushalte), die (?:(?:an (?:beiden|den|der|dieser|einer|allen) (?:Studien|Erhebungen|Befragungen|Veranstaltungen|Umfrage|Untersuchung|Studie|Veranstaltung)|rechtzeitig|fristgerecht|bereits|gestern|letzte Woche|anwesend|nicht|korrekt|vollständig|bisher|pünktlich) ){0,4}(?:teilnahmen|teilgenommen haben|waren|sind|(?:eingereicht|vorgelegt|genehmigt|bearbeitet|befragt|geprüft|gestellt|abgelehnt|erfasst|gezählt) (?:wurden|worden sind)), (sind|waren|werden|wurden) (?:(?:im (?:Bericht|Dokument|Anhang)|in der Tabelle|nicht|noch|nie|bisher|erst|später|vollständig|genau|gesondert|hier|dort|bereits) ){0,5}(?:angegeben|bekannt|bekannt gegeben|ausgewiesen|genannt|veröffentlicht|erfasst|dokumentiert|aufgeführt|vermerkt|unklar|unbekannt)(?=$|,)/du.exec(
      sentence,
    );
  if (total) {
    const finite: Readonly<Record<string, string>> = {
      sind: "ist",
      waren: "war",
      werden: "wird",
      wurden: "wurde",
    };
    offer(
      "deTopicHead",
      total.indices![2]![0],
      total[2]!,
      finite[total[2]!]!,
      total[1],
    );
  }
  // The reflexive construction retains its predicate and its uncertainty.
  const finding =
    /, (?:dass|ob|wenn|weil|obwohl) sich (die (?:Annahme|Theorie|Vermutung|Behauptung|These|Hypothese|Prognose|Annahmen|Theorien|Vermutungen|Behauptungen|Thesen|Hypothesen|Prognosen)|das (?:Modell|Ergebnis|Argument)|der (?:Verdacht|Ansatz)) (?:(?:später|letztlich|noch|erneut|schließlich|am Ende|im Nachhinein|doch|tatsächlich) ){0,3}als (?:falsch|richtig|zutreffend|unbegründet|unhaltbar|unwirksam|problematisch|unzutreffend|ungenau|unbrauchbar|unzuverlässig) (erweist|erweisen)(?=$|,)/du.exec(
      sentence,
    );
  if (finding) {
    const many = finding[1]!.startsWith("die ") && finding[1]!.endsWith("n");
    offer(
      "deHead",
      finding.indices![2]![0],
      finding[2]!,
      many ? "erweisen" : "erweist",
      finding[1],
    );
  }
}

// An explicit question governor and a bounded timetable subject make
// the verb-final reading safe. Reattach only the right particle, never
// an unrelated preposition or an object in a direct question.
function separableQuestion(sentence: string, offer: Offer) {
  const request =
    /\b(?:wissen|weiß|weißt|wusste|wissen möchte|sagen|sagst|sagt|sagte|fragte|fragten|frage|fragen|erklären|klären|erfahren|gefragt|herausfinden)(?: mich| dich| ihn| sie| uns| euch| mir| dir| ihm| ihr| Ihnen)?(, (?:wann|um wie viel Uhr|wo|weshalb|warum) )((fängt|hört|fährt|kommt|geht|fliegt|findet) ((?:der|die|das|mein|meine|unser|unsere) (?:(?:erste|letzte|nächste|neue|frühe|späte|heutige|morgige|direkte) ){0,2}(?:Zug|Bus|Bahn|Unterricht|Kurs|Treffen|Spiel|Film|Konzert|Gespräch|Flug|Flugzeug|Vortrag|Abend|Konferenz|Veranstaltung|Prüfung|Sitzung|Besprechung|Arbeit|Sendung|Vorstellung|Reise|Vorlesung|Stunde|Schule|Pause|Runde|Seminar|Workshop|Fähre|Tour|Zugfahrt|Straßenbahn)(?: heute| morgen| hier| dort| wieder| eigentlich| genau| am Montag| am Abend){0,2}) (an|ab|auf|los|statt))(?=$|,)/du.exec(
      sentence,
    );
  if (!request) return;
  const pair = request[3] + " " + request[5];
  if (
    !/^(?:fängt an|hört auf|fährt ab|fährt los|kommt an|geht los|fliegt ab|findet statt)$/u.test(
      pair,
    )
  )
    return;
  offer(
    "deEmbedded",
    request.indices![2]![0],
    request[2]!,
    request[4] + " " + request[5] + request[3],
    request[1]!.slice(2).trim(),
  );
}

// Keep objects of warten and rechnen distinct from a location or time.
// The article changes only when the explicit feminine head licenses it.
function expectations(sentence: string, offer: Offer) {
  const wait =
    /\b(?:warte|warten|wartet|wartete|warteten) (?:(?:schon|immer|noch|lange|gerade|vergeblich|weiterhin|jetzt|erst|bereits|seit (?:einer|einem|zwei|drei|vier|fünf|sechs|sieben|acht|zehn|mehreren|einigen|\d{1,2}) (?:Stunde|Tag|Woche|Monat|Jahr|Minuten|Stunden|Tagen|Wochen|Monaten|Jahren)) ){0,4}auf (der) (Antwort|Bestätigung|Nachricht|Rechnung|Genehmigung|Lieferung|Entscheidung|Zusage|Einladung|Ankunft|Rückmeldung|Überweisung|Bezahlung|Erstattung|Freigabe|Erlaubnis)(?=$|[, ])/du.exec(
      sentence,
    );
  if (wait) offer("deWait", wait.indices![1]![0], "der", "die", wait[2]);
  const forecast =
    /\b(?:rechne|rechnen|rechnest|rechnet|rechnete|rechneten) (?:(?:noch|bereits|fest|heute|derzeit|weiterhin|inzwischen|jetzt|auch|nun|nicht|allerdings|eigentlich) ){0,3}mit (eine) (?:knappen|klaren|deutlichen|längeren|weiteren|erheblichen|geringen|größeren|leichten|starken|schnellen|kurzen|hohen|großen|kleinen|positiven|negativen|unerwarteten) (Mehrheit|Verbesserung|Änderung|Wartezeit|Verspätung|Ablehnung|Zustimmung|Entwicklung|Verzögerung|Reaktion|Steigerung|Erhöhung|Senkung|Zunahme|Abnahme|Entscheidung|Nachfrage|Belastung|Zahl|Unterstützung|Antwort)(?=$|[, ])/du.exec(
      sentence,
    );
  if (forecast)
    offer(
      "deMitFeminine",
      forecast.indices![1]![0],
      "eine",
      "einer",
      forecast[2],
    );
}

// No direct object may intervene between the vehicle and its departure.
// A driver covering a route instead uses haben, as in "die Strecke abgefahren".
function earlierJourney(sentence: string, offer: Offer) {
  const journey =
    /(?:^|, )(hatte|Hatte) (?:der|die|das|unser|unsere|mein|meine) (?:(?:letzte|erste|nächste|frühe|späte|neue|direkte) )?(?:Zug|Bus|Reisebus|Schnellzug|Bahn|Straßenbahn|Fähre|Taxi|Schiff) (?:(?:schon|nicht|gerade|noch|vorher|leider|früher|bereits|längst|pünktlich|inzwischen|wieder|kurz zuvor|vor wenigen Minuten) ){0,4}(abgefahren|losgefahren|angekommen|abgereist)(?=$|,)/du.exec(
      sentence,
    );
  if (journey)
    offer(
      "deDeparted",
      journey.indices![1]![0],
      journey[1]!,
      journey[1] === "Hatte" ? "War" : "war",
      journey[2],
    );
  const weather =
    /(?:^|, )([Ww]eil|[Oo]bwohl|[Ww]enn|[Dd]a|[Nn]achdem|[Ss]eitdem) es (?:(?:heute|gestern|früh|erst|schon|lange|so|sehr|heftig|stark|kaum|auch|immer|wieder|viel|nur|kurz|noch|nicht|leicht|nachts|draußen|den ganzen Tag|die ganze Nacht|am Morgen|am Nachmittag|am Abend) ){0,5}(hat (geregnet|geschneit|gestürmt|gedonnert|geblitzt|gehagelt))(?=$|,)/du.exec(
      sentence,
    );
  if (weather)
    offer(
      "deWeatherClause",
      weather.indices![2]![0],
      weather[2]!,
      weather[3] + " hat",
      weather[1],
    );
  // One immediately preceding feminine noun, one relative subject.
  // Stop before a second noun or a relative object could change the reading.
  const rel =
    /\b(?:eine|die|meine|unsere) (?:neue |kleine |große |schöne |ruhige |passende )?(Wohnung|Schule|Stelle|Unterkunft|Bibliothek|Straße|Firma|Lösung|Aufgabe|Methode|Arbeit|Praxis|Möglichkeit|Hochschule|Universität|Familie)(?: gefunden| gesehen| besucht| gesucht| entdeckt| gewählt| vorgeschlagen)?, (das) (?=(?:in der Nähe (?:meiner|deiner|seiner|ihrer|unserer|der|des|einer|eines) \p{Lu}[\p{L}-]+ (?:liegt|ist)|(?:gut|besser|wirklich|genau|perfekt) zu (?:mir|dir|ihm|ihr|uns|euch|ihnen) passt|in \p{Lu}[\p{L}-]+ liegt|direkt (?:zum|zur) \p{Lu}[\p{L}-]+ führt)(?:$|,))/du.exec(
      sentence,
    );
  if (rel) offer("deRelativeShe", rel.indices![2]![0], "das", "die", rel[1]);
}

// An explicit past condition does not license a future change in the
// result. Require an overt subject, accusative object and final participle.
// Keep an ordinary future perfect ending in haben outside this frame.
function earlierResult(sentence: string, offer: Offer) {
  const result =
    /^Hätte(?:n|st|t)? (?:ich|wir|er|sie|man|du|ihr) (?:(?:rechtzeitig|etwas|nur|schon|früher|genauer|mehr|davon|das|gestern|damals|Bescheid|vorher) ){0,6}(?:gewusst|erfahren|gefragt|verstanden|gehört|bemerkt|gelesen|nachgefragt|gesehen), (werde|werden|wird|wirst|werdet) (ich|wir|er|sie|man|du|ihr) (?:(?:die|den|das|meinen|meine|unsere|unseren|diesen|diese) )(?:(?:nächste|letzte|geplante|gesamte|geplanten) )?(?:Reise|Antrag|Treffen|Termin|Flug|Sitzung|Besprechung|Vertrag|Fahrt|Konferenz|Plan|Veranstaltung|Prüfung|Entscheidung|Anmeldung|Buchung) (?:nicht |sofort |früher |noch |rechtzeitig )?(abgesagt|verschoben|abgelehnt|zurückgezogen|geändert|gebucht|beantragt|bestätigt|unterschrieben|storniert|verlegt|getroffen|abgebrochen)(?=$|,)/du.exec(
      sentence,
    );
  if (result) {
    const future = result[1]!,
      subject = result[2]!;
    if (
      /^(?:werde ich|werden wir|werden sie|wird er|wird sie|wird man|wirst du|werdet ihr)$/u.test(
        future + " " + subject,
      )
    ) {
      const conditional =
        future === "werden"
          ? "hätten"
          : subject === "du"
            ? "hättest"
            : subject === "ihr"
              ? "hättet"
              : "hätte";
      offer("deIfPast", result.indices![1]![0], future, conditional, result[3]);
    }
  }
  // With reflexive lassen and a lexical infinitive there is a second
  // infinitive. Keep an independent past participle such as gelassen
  // in "Sie hat den Schlüssel zu Hause gelassen" outside this check.
  const possible =
    /(?:^|, )(?:[Hh]ätte|[Hh]ätten) sich (?:der|die|das|diese|dieser|ein|eine) (?:ganze |große |größere |bisherige )?(?:Schaden|Verzögerung|Fehler|Problem|Unfall|Ausfall|Konflikt|Kosten|Verluste|Folgen|Streit|Krise|Missverständnis|Risiko|Verlust|Katastrophe|Verfahren|Schwierigkeiten|Aufwand|Situation) (?:(?:noch|nicht|leicht|kaum|vielleicht|wohl|sicher|frühzeitig|vollständig|möglicherweise|vermutlich|weitgehend) ){0,3}(vermeiden|verhindern|begrenzen|lösen|reduzieren|verkürzen|senken|minimieren|mildern|klären|verbessern|beheben) (gelassen)(?=$|,)/du.exec(
      sentence,
    );
  if (possible)
    offer(
      "deLetPast",
      possible.indices![2]![0],
      "gelassen",
      "lassen",
      possible[1],
    );
}

// Count people, not a dative recipient after wie vielen. In the
// reflexive construction, identify both the plural head and infinitive.
function dependentNumber(sentence: string, offer: Offer) {
  const count =
    /, wie viele (Menschen|Personen|Leute|Anträge|Fragen|Stellen|Teilnehmer|Teilnehmerinnen|Arbeitsplätze|Unternehmen|Kunden|Mitglieder|Haushalte|Familien|Mitarbeiter|Studierende|Zeugen|Rechnungen|Fälle|Bewerbungen|Betroffene|Meldungen|Dokumente) (?:(?:jetzt|damals|ursprünglich|inzwischen|noch|bereits|heute|derzeit|davon|wirklich|tatsächlich|unmittelbar|direkt|indirekt|insgesamt|besonders|stark|konkret|akut) ){0,5}(?:betroffen|offen|anwesend|bereit|verfügbar|beteiligt|zuständig|gefährdet|angemeldet|ungeklärt|erforderlich|notwendig|unbesetzt|frei|verletzt|arbeitslos|eingegangen|eingereicht|abgelehnt|angenommen) (war|ist)(?=$|,)/du.exec(
      sentence,
    );
  if (count)
    offer(
      "deForecastNumber",
      count.indices![2]![0],
      count[2]!,
      count[2] === "war" ? "waren" : "sind",
      "wie viele " + count[1],
    );
  const reflexive =
    /, (?:dass|ob|weil|inwiefern|inwieweit|wie|warum|wenn) sich ((?:die|diese|beide|unsere|ihre) (?:neuen |bisherigen |vorliegenden |verfügbaren |beiden )?(?:Befunde|Daten|Ergebnisse|Erkenntnisse|Beobachtungen|Methoden|Modelle|Studien|Zahlen|Berichte|Ansätze|Folgen|Ursachen|Kosten|Maßnahmen|Aussagen|Beispiele|Vorschläge|Unterschiede|Probleme|Fragen|Fehler|Versuche)) (?:(?:nicht|nur|kaum|schwer|leicht|bedingt|direkt|gut|ohne Weiteres|miteinander|auch|noch|bisher|weiterhin|zuverlässig|uneingeschränkt|auf (?:andere|weitere|neue|ähnliche|alle|verschiedene) (?:Regionen|Gebiete|Gruppen|Länder|Fälle|Bereiche|Situationen|Kontexte|Studien|Branchen|Beispiele)) ){0,5}(?:übertragen|verallgemeinern|vergleichen|anwenden|prüfen|erklären|bestätigen|lösen|überprüfen|vermeiden|feststellen|umsetzen|beheben|auswerten|wiederholen|beantworten|erkennen|reproduzieren|einschätzen|belegen|begründen|unterscheiden|nachweisen) (lässt)(?=$|,)/du.exec(
      sentence,
    );
  if (reflexive)
    offer(
      "dePluralPossibility",
      reflexive.indices![2]![0],
      "lässt",
      "lassen",
      reflexive[1],
    );
  // The plural belongs to the relative clause, not the surrounding
  // passive. An additional coordinated subject after the comma is excluded.
  const relative =
    /^(?:(?:Das|Dieses) (?:Gutachten|Modell|Projekt|Verfahren|Ergebnis|Gesetz|Konzept)|(?:Der|Dieser) (?:Bericht|Vorschlag|Antrag|Entwurf|Plan|Beschluss)|(?:Die|Diese) (?:Studie|Analyse|Untersuchung|Reform|Regelung|Entscheidung)), (?:dessen|deren) (?:Ergebnisse|Schlussfolgerungen|Folgen|Aussagen|Empfehlungen|Grundlagen|Auswirkungen|Annahmen|Methoden|Daten|Zahlen|Argumente) (?:(?:noch|heftig|sehr|bereits|teilweise|lange|stark|derzeit|inzwischen|weiterhin) ){0,3}(?:umstritten sind|umstritten waren|geprüft werden|diskutiert werden|unbekannt sind|bekannt sind|veröffentlicht wurden|noch ausstehen), (wurden|werden) (?:(?:später|heute|gestern|erst|erneut|einstimmig|um einen Anhang|um weitere Daten) ){0,3}(?:geändert|ergänzt|überarbeitet|veröffentlicht|zurückgezogen|geprüft|abgelehnt|angenommen|beschlossen|eingestellt|vorgelegt|genehmigt)(?=$|,)/du.exec(
      sentence,
    );
  if (relative)
    offer(
      "deTopicHead",
      relative.indices![1]![0],
      relative[1]!,
      relative[1] === "wurden" ? "wurde" : "wird",
      relative[0].split(",")[0],
    );
}

// These dependencies cross at most one known clause boundary. Each change
// is still checked against the full learner response by the shared resolver.
export function germanRevisions(sentence: string, offer: Offer) {
  // Compare indicative and reported contexts before changing the verb position.
  indirectPerfect(sentence, offer);
  reportedQuestion(sentence, offer);
  frontedConditions(sentence, offer);
  forecasts(sentence, offer);
  passiveNumber(sentence, offer);
  feasibility(sentence, offer);
  // Read only complete frames. Each proposed replacement keeps its source span.
  personalRelative(sentence, offer);
  reportedEvents(sentence, offer);
  complexAgreement(sentence, offer);
  // Keep the surrounding clauses when applying the local finite-verb checks.
  separableQuestion(sentence, offer);
  expectations(sentence, offer);
  earlierJourney(sentence, offer);
  earlierResult(sentence, offer);
  dependentNumber(sentence, offer);
}
