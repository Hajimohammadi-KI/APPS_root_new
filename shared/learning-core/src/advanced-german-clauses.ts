import type { Offer } from "./advanced-writing";

// These clauses contain more than one candidate for an agreement or
// position error. Work on the original phrase so an edit cannot create
// a second match or erase the writer's negation or reporting mood.
const pluralForms: Readonly<Record<string, string>> = {
  ist: "sind",
  war: "waren",
  hat: "haben",
  hatte: "hatten",
};

function partitive(sentence: string, offer: Offer) {
  // A plural group starting with von does not make the subject plural.
  // Require an explicit count, an unambiguous predicate and no extra
  // subject. In particular, "einer", "eine Gruppe" and "die Hälfte" differ.
  const m =
    /^Von den (?:(?:bereits|zuvor|ursprünglich|früher|schriftlich|mehrfach|bisher) )?((?:eingeladen|befragt|geladen|angemeldet|anwesend|erwähnt|genannt|gemeldet|vorgeschlagen|eingereicht|betroffen|interessiert|neu|ausgewählt|eingestellt|vorgelegt|aufgeführt)e[n]?) (Gästen|Schülern|Studierenden|Teilnehmern|Anwesenden|Personen|Mitgliedern|Interessenten|Kandidaten|Bewerbern|Bewerberinnen|Anträgen|Vorschlägen|Gründen|Unterlagen|Expertinnen|Experten|Mitarbeitern|Optionen|Argumenten) (ist|war|hat|hatte|sind|waren|haben|hatten) (?:(?:heute|gestern|damals|bislang|bisher|nur|erst|bereits|noch|insgesamt|lediglich|schon) ){0,3}(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|mehrere|viele|wenige|einige|alle|[2-9]|[1-9]\d{1,2}) (?:(?:bereits|pünktlich|rechtzeitig|noch|nicht|überhaupt|tatsächlich) ){0,2}(erschienen|gekommen|angereist|abgereist|anwesend|da|übrig|wichtig|entscheidend|relevant|krank|verfügbar|abwesend|geblieben|eingetroffen|zugelassen|geantwortet|zugestimmt|abgesagt|abgestimmt|teilgenommen|unterschrieben|widersprochen)$/du.exec(
      sentence,
    );
  if (!m) return;
  // Do not repair agreement in a construction that also needs a
  // different auxiliary. A local change could make it look complete.
  const haben =
    /^(?:geantwortet|zugestimmt|abgesagt|abgestimmt|teilgenommen|unterschrieben|widersprochen)$/u.test(
      m[5]!,
    );
  if (haben !== m[3]!.startsWith("h")) return;
  if (m[1]!.endsWith("e"))
    offer("deVon", m.indices![1]![0], m[1]!, m[1]! + "n");
  const plural = pluralForms[m[3]!];
  if (plural) offer("deCount", m.indices![3]![0], m[3]!, plural, m[4]);
}

// Preserve an existing Konjunktiv I, limiting removal to a second copy
// of the *same* finite verb at the end of a complete reported clause.
function reported(sentence: string, offer: Offer) {
  const frame =
    /\b(?:sagte|sagt|sagen|erklärte|erklärt|behauptete|behauptet|betonte|betont|berichtete|berichtet|meinte|meint|teilte mit|räumte ein|gab an), (?:er|sie|man) (?=habe |könne )/u.exec(
      sentence,
    );
  if (!frame) return;
  const offset = frame.index + frame[0].length;
  const clauses = sentence.slice(offset);
  if (!/^[\p{L} ]+$/u.test(clauses)) return;
  for (const m of clauses.matchAll(
    /(?:^| und )(habe|könne) (?:(?!und |oder |aber |denn |dass |ob |wenn |weil |wer |wo |was |wie |warum |damit |falls )\p{L}+ ){0,9}?((\p{Ll}+) (hat|kann))(?= und (?:habe|könne) |$)/dgu,
  )) {
    const perfect = m[1] === "habe",
      word = m[3]!;
    // Bekommen has the same spelling in the infinitive and the
    // participle. Here the finite habe already identifies the perfect.
    if (
      perfect
        ? m[4] !== "hat" ||
          !/^(?:erhalten|bekommen|gesehen|geprüft|überprüft|gelesen|verstanden|ausgewertet|übermittelt|geschickt|gesagt|bemerkt|verfasst|bestätigt|besprochen|beurteilt|eingereicht|gewusst|anerkannt|vergessen|unterzeichnet|erklärt|beantragt|unterschrieben|getroffen|gehört|gemacht|vorgelegt|veröffentlicht|erkannt|angekündigt)$/u.test(
            word,
          )
        : m[4] !== "kann" ||
          !/^(?:sagen|machen|beantworten|beurteilen|einschätzen|bestätigen|nachweisen|kommen|teilnehmen|erklären|helfen|bleiben|garantieren|erinnern|erkennen|äußern|ausschließen|entscheiden|prüfen|erreichen|erwarten|verstehen|beweisen|versprechen|abschätzen)$/u.test(
            word,
          )
    )
      continue;
    offer("deReport", offset + m.indices![2]![0], m[2]!, word, m[1]);
  }
}

// A complete counterfactual condition ending at the comma licenses a
// participle. A bare infinitive before a modal or lassen is left intact.
const past: Readonly<Record<string, string>> = {
  verpassen: "verpasst",
  versäumen: "versäumt",
  einreichen: "eingereicht",
  annehmen: "angenommen",
  ablehnen: "abgelehnt",
  absagen: "abgesagt",
  prüfen: "geprüft",
  überprüfen: "überprüft",
  lesen: "gelesen",
  verschicken: "verschickt",
  schicken: "geschickt",
  bezahlen: "bezahlt",
  // Inseparable prefixes can leave the infinitive and participle identical.
  übersehen: "übersehen",
  erhalten: "erhalten",
  stellen: "gestellt",
  unterschreiben: "unterschrieben",
  erreichen: "erreicht",
  beachten: "beachtet",
  buchen: "gebucht",
  melden: "gemeldet",
};

function counterfactual(sentence: string, offer: Offer) {
  const m =
    /^(?:Hätte (?:man|ich|sie|er)|Hätten (?:wir|sie)|Hättest du|Hättet ihr) (?:den|die|das|mein(?:e|en)?|dein(?:e|en)?|sein(?:e|en)?|ihr(?:e|en)?|unser(?:e|en)?) (?:letzten |letzte |frühen |ersten |erste |frühere |ursprünglichen |richtigen )?(?:Angebot|Antrag|Einspruch|Rechnung|Unterlagen|Bericht|Dokumente|Flug|Bus|Zug|Termin|Frist|Vorschlag|Treffen|Vertrag|Verträge|Brief|Nachricht|Formular|Bewerbung|Beschwerde|Vorgaben|Zahlung) (?:(?:nicht|rechtzeitig|bereits|richtig|sorgfältig|zu spät|früher|später|direkt|selbst|damals|schon|doch) ){0,3}(\p{Ll}+), (?=(?:so )?(?:hätte|hättest|hätten|hättet|wäre|wärst|wären|wärt|würde|würden|würdest|könnte|könnten|müsste|müssten) )/du.exec(
      sentence,
    );
  if (
    !m ||
    !(Object.values(past).includes(m[1]!) || Object.hasOwn(past, m[1]!))
  )
    return;
  if (Object.hasOwn(past, m[1]!))
    offer("deIfPast", m.indices![1]![0], m[1]!, past[m[1]!]!);
  // Only the subject of the consequence controls its own auxiliary.
  const consequence =
    /, (?:so )?(hätten) ((?:der (?:Einspruch|Antrag|Termin|Flug|Auftrag)|die (?:Beschwerde|Bewerbung|Rechnung|Zahlung|Frist|Sitzung|Angelegenheit)|das (?:Verfahren|Projekt|Treffen|Vorhaben|Gesuch))) (?:(?:noch|nicht|früher|rechtzeitig|bereits|sofort|erst|pünktlich) ){0,3}(?:berücksichtigt|geprüft|eingeleitet|bezahlt|angekündigt|verschoben|abgesagt|bearbeitet|abgeschlossen|genehmigt|zugelassen|umgesetzt|eingereicht|abgelehnt|verlängert|erledigt|durchgeführt) werden (?:können|müssen|dürfen|sollen)$/du.exec(
      sentence,
    );
  if (consequence)
    offer(
      "deHead",
      consequence.indices![1]![0],
      "hätten",
      "hätte",
      consequence[2],
    );
}

// A genitive supplement cannot make the singular head of a lassen
// construction plural. A conjunction or a second head rules it out.
function distantSubjects(sentence: string, offer: Offer) {
  const quality =
    /^Die (Qualität|Herkunft|Bedeutung|Genauigkeit|Wirksamkeit|Richtigkeit|Stabilität|Zuverlässigkeit|Wirkung|Höhe|Gültigkeit|Aussagekraft|Sicherheit) der (?:(?:verwendeten|eingesetzten|verfügbaren|angegebenen|vorliegenden|bekannten|vorgelegten|gesammelten|vorgeschlagenen|betroffenen|untersuchten|erhobenen|genannten|genutzten|ausgewählten) )?(?:Materialien|Unterlagen|Maßnahmen|Rohstoffe|Daten|Quellen|Ergebnisse|Angaben|Argumente|Belege|Methoden|Dokumente|Produkte|Verfahren|Zahlen|Kosten|Studien|Nachweise|Schätzungen|Informationen) (lassen) sich (?:(?:im Nachhinein|derzeit|heute|noch|nicht|mehr|kaum|bisher|nur|schwer|einfach|rückblickend|jetzt|erst|bedingt|eindeutig|zuverlässig|genau|leicht) ){0,5}(?:beurteilen|einschätzen|bewerten|überprüfen|nachweisen|belegen|bestimmen|feststellen|erklären|prüfen|berechnen|erkennen|einschränken|ermitteln|beziffern|vergleichen|messen|verbessern)(?=$|,)/du.exec(
      sentence,
    );
  if (quality)
    offer("deHead", quality.indices![2]![0], "lassen", "lässt", quality[1]);
  // A singular condition can introduce a plural consequence. Confirm
  // both the plural noun and the complete hypothetical state predicate.
  const state =
    /^Wäre [\p{L} -]{3,110} (?:gewesen|worden|aufgefallen|bekannt|erfolgt|eingetroffen|gelungen|gescheitert|ausgeblieben|gekommen), (?:so )?(wäre) (?:weitere|zusätzliche|solche|andere|viele|einige|umfangreiche|erneute|neue|zahlreiche|spätere|diese) (Untersuchungen|Kosten|Schritte|Missverständnisse|Maßnahmen|Gespräche|Änderungen|Rückfragen|Probleme|Prüfungen|Diskussionen|Verzögerungen|Entscheidungen|Korrekturen|Eingriffe|Schäden|Verhandlungen|Einschränkungen|Anpassungen) (?:nicht |kaum |wohl |vermutlich |auch |nicht mehr )?(?:entbehrlich|vermeidbar|nötig|möglich|überflüssig|erforderlich|unnötig|sinnvoll|notwendig|unvermeidlich|ausgeschlossen|denkbar|angebracht) gewesen$/du.exec(
      sentence,
    );
  if (state) offer("deHead", state.indices![1]![0], "wäre", "wären", state[2]);
}

// Distinguish the object of warten from its location. A physical place
// or a second auf phrase could describe where the waiting takes place.
function caseFrames(sentence: string, offer: Offer) {
  const wait =
    /\bwarte(?:st|t|n)? (?:[^\s,;]+ ){0,6}auf (einem) (?:neuen |freien |früheren |späteren |anderen |passenden |besseren |weiteren |geeigneten )?(Termin|Bescheid|Anruf|Rückruf|Vorschlag|Vertrag|Arzttermin|Brief|Bericht|Hinweis)(?=$| (?:bei|vom|von|aus|für|mit|meiner|unserer|zum|zur) )/du.exec(
      sentence,
    );
  if (
    wait &&
    !/\bauf\b.*\bauf\b/u.test(sentence) &&
    !/,? (?:den|dessen|an dem|auf dem)\b/u.test(
      sentence.slice(wait.index + wait[0].length),
    )
  )
    offer("deWait", wait.indices![1]![0], "einem", "einen", wait[2]);
  // The granted object is governed by um. The institution with bei
  // stays in the dative even when it occurs between the verb and um.
  const application =
    /\b(?:mich|dich|sich|uns|euch) (?:[\p{L}-]+ ){0,8}um (einem) (?:neuen |weiteren |öffentlichen |finanziellen |befristeten |festen )?(?:Zuschuss|Platz|Antrag|Job|Studienplatz|Ausbildungsplatz|Kredit|Praktikumsplatz|Arbeitsplatz|Preis|Auftrag|Posten|Vertrag|Sitz) (?=(?:[\p{L}-]+ ){0,8}beworben(?:$|[ ,]))/du.exec(
      sentence,
    );
  if (application)
    offer("deApply", application.indices![1]![0], "einem", "einen");
  // An article immediately before an unmodified masculine singular noun
  // needs the same case as the longer adjective construction.
  for (const m of sentence.matchAll(
    /\b[Ff]ür (einem) (?:Aufenthalt|Besuch|Kurs|Termin|Urlaub|Antrag|Plan|Ausflug|Auftrag|Beruf|Monat|Tag|Moment|Zeitraum|Abend|Versuch|Zweck|Neuanfang|Arbeitsplatz|Job|Posten|Platz|Vorschlag|Zuschuss|Vertrag|Studienplatz)(?=$|[ ,])/dgu,
  ))
    offer("deFuer", m.indices![1]![0], "einem", "einen");
  // Exclude the bare infinitive geben. After lassen or a perception
  // verb the accusative person may give the notice rather than receive it.
  // The recipient is dative. Restrict the pronoun to unambiguous forms,
  // since sie may mean one person or more than one person.
  for (const m of sentence.matchAll(
    /\b(ihn|mich|dich) (?:(?:gestern|heute|schon|bereits|noch|nicht|rechtzeitig|sofort|einmal|zweimal|mehrmals|erneut|persönlich|direkt|telefonisch|schriftlich) ){0,4}Bescheid (?:gegeben|gibt|gab|gebe|gebt|gaben)(?=[ ,]|$)/dgu,
  )) {
    if (
      /(?:über|für|ohne|gegen|an|durch|auf|um) $/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    offer(
      "deBescheid",
      m.indices![1]![0],
      m[1]!,
      m[1] === "ihn" ? "ihm" : m[1] === "mich" ? "mir" : "dir",
    );
  }
  // With a definite article and a known plural noun, -e is insufficient.
  // Limit each cue to a frame that actually fixes the case.
  for (const m of sentence.matchAll(
    /\b((?:Zahl|Anzahl|Anteil|Gruppe|Mehrheit|Summe|Menge|Hälfte) der|[Zz]u den|[Mm]it den|[Vv]on den|[Bb]ei den|[Aa]us den|[Nn]ach den) (?:davon |bisher |besonders |am stärksten )?(betroffene|bisherige|verfügbare|genannte|offene|geltende|veröffentlichte|vorliegende|neue|befragte|vorgeschlagene|ausgewählte|ausgewertete|untersuchte|eingegangene|bestehende) (?:Haushalte|Haushalten|Personen|Menschen|Familien|Kindern|Kinder|Anträge|Anträgen|Bewerbungen|Vorschläge|Vorschlägen|Maßnahmen|Regelungen|Untersuchungen|Studien|Ergebnisse|Ergebnissen|Berichte|Berichten|Nachweise|Nachweisen|Schulen|Unterlagen|Akten|Veröffentlichungen|Projekte|Projekten|Aussagen|Beispiele|Beispielen|Aufgaben|Fragen|Daten)(?=$|[ ,])/dgu,
  )) {
    // Do not suggest a single adjective change if the plural noun would
    // also need (or lose) the dative -n. That would leave a known error.
    const noun = m[0].split(" ").at(-1)!;
    if (
      m[1]!.endsWith(" den")
        ? !noun.endsWith("n")
        : /^(?:Haushalten|Kindern|Anträgen|Vorschlägen|Ergebnissen|Berichten|Nachweisen|Projekten|Beispielen)$/u.test(
            noun,
          )
    )
      continue;
    offer("deAdjEn", m.indices![2]![0], m[2]!, m[2]! + "n", m[1]);
  }
  // Entgegen plus a feminine singular noun requires the dative.
  const contrary =
    /^(Entgegen der) (?:(?:weit|allgemein|häufig|früher|oft|noch|bislang|bisweilen|mehrfach|immer wieder) ){0,3}(verbreitete|vertretene|geäußerte|geplante|ursprüngliche|gängige|öffentliche|herrschende|vorherrschende|übliche|allgemeine|zuvorige) (?:Annahme|Meinung|Auffassung|Erwartung|Ansicht|Vermutung|These|Behauptung|Einschätzung|Prognose|Befürchtung) /du.exec(
      sentence,
    );
  if (contrary)
    offer(
      "deAdjEn",
      contrary.indices![2]![0],
      contrary[2]!,
      contrary[2]! + "n",
      contrary[1],
    );
}

// Check the clause boundary before a case or word-level suggestion.
// The relative antecedent gives number, the local verb gives case.
function relativeObjects(sentence: string, offer: Offer) {
  const asked =
    /^(?:Die|Alle|Viele|Einige|Diese|Mehrere|Beide|Unsere) (?:Personen|Leute|Kollegen|Kolleginnen|Experten|Expertinnen|Gäste|Freunde|Freundinnen|Teilnehmer|Teilnehmerinnen|Eltern|Nachbarn|Zeugen|Fachleute|Lehrer|Lehrerinnen|Mitarbeiter|Mitarbeiterinnen), (denen) (?:ich|wir|er|sie|du|ihr|man|(?:der|die|das) \p{Lu}\p{Ll}+) (?:gestern |zuvor |direkt |bereits |schriftlich )?um (?:eine |einen |ihre |deren |eine kurze |ein |einen kurzen |einen persönlichen )?(?:Einschätzung|Rat|Stellungnahme|Antwort|Meinung|Hilfe|Unterstützung|Rückmeldung|Beitrag|Auskunft|Kommentar|Erlaubnis|Gespräch|Bewertung|Erklärung) (?:gebeten (?:habe|hast|hat|haben|habt|hatten|hatte)|bat|baten|bittet|bitten|bitte),/du.exec(
      sentence,
    );
  if (asked)
    offer(
      "deObjectRelative",
      asked.indices![1]![0],
      "denen",
      "die",
      "jemanden um etwas bitten",
    );
  const disagreement =
    /^(?:Die|Alle|Viele|Einige|Diese|Mehrere|Beide|Unsere) (?:Prämissen|Behauptungen|Aussagen|Thesen|Annahmen|Vorschläge|Argumente|Positionen|Ansichten|Überlegungen|Empfehlungen|Schlüsse|Ergebnisse|Anträge|Vorwürfe|Personen|Autoren|Autorinnen), (deren) (?:ich|wir|er|sie|du|ihr|man|(?:der|die|das) \p{Lu}[\p{L}-]+) (?:(?:ausdrücklich|entschieden|klar|deutlich|nicht|bereits|wiederholt|heftig|grundsätzlich|heute|immer|wieder|öffentlich|vehement) ){0,3}(?:widerspreche|widersprechen|widerspricht|widersprochen (?:habe|hat|haben|hatte|hatten)|widersprach|widersprachen),/du.exec(
      sentence,
    );
  if (disagreement)
    offer(
      "deObjectDative",
      disagreement.indices![1]![0],
      "deren",
      "denen",
      "widersprechen",
    );
  // Stützen auf with a reflexive subject governs the accusative.
  // Auf etwas beruhen and auf etwas aufbauen require separate analysis.
  const basis =
    /^Die (These|Behauptung|Annahme|Theorie|Quelle|Studie|Grundlage|Untersuchung|Analyse|Aussage|Prämisse|Regel|Entscheidung|Vermutung), auf (der|die) (?:sich (?:der|die|das) \p{Lu}[\p{L}-]+|(?:ich|wir|sie|er) (?:mich|uns|sich)) (?:hier |dabei |vor allem |ausdrücklich |in erster Linie )?(?:stützen|stützt|stütze|stützten|stützte), (wurde|wurden|ist|sind|war|waren) /du.exec(
      sentence,
    );
  if (basis) {
    if (basis[2] === "der")
      offer(
        "deObjectRelative",
        basis.indices![2]![0],
        "der",
        "die",
        "sich auf etwas stützen",
      );
    if (
      basis[3] === "wurden" &&
      /^(?:(?:inzwischen|bereits|längst|mehrfach|wiederholt|nun|offen|endgültig) ){0,3}(?:widerlegt|bestätigt|zurückgewiesen|kritisiert|überprüft|aufgegeben|verworfen|angezweifelt|diskutiert|veröffentlicht|korrigiert|geändert)(?=$|[, ])/u.test(
        sentence.slice(basis[0].length),
      )
    )
      offer("deHead", basis.indices![3]![0], "wurden", "wurde", basis[1]);
  }
}

// Require an explicit boundary and a known simple infinitive. Exclude
// separable verbs, modals, coordinated infinitives and complete clauses.
function dependentVerbs(sentence: string, offer: Offer) {
  const subjectless =
    /(?:^|, )([Oo]hne|[Ss]tatt|[Aa]nstatt) (?:die|den|das|einen|eine|seine|ihre|unsere) (?:[\p{L}-]+ ){1,6}(prüfen|erklären|hinterfragen|benennen|beschreiben|nennen|beachten|belegen|beantworten|begründen|beurteilen|erwähnen|erläutern|besprechen|berücksichtigen|vergleichen|bewerten|lesen|veröffentlichen|kritisieren|informieren|fragen|erkennen|lösen|nutzen|zeigen|analysieren|verstehen|diskutieren)(?=$|,)/du.exec(
      sentence,
    );
  if (
    subjectless &&
    !/\b(?:zu|und|oder|dass|wäre|kann|können|wollen|sollten|würden|hätten|müssen|dürfen|sollen|sich)\b/u.test(
      subjectless[0],
    ) &&
    !(subjectless.index === 0 && subjectless[0] === sentence)
  )
    offer(
      "deInfinitiveLink",
      subjectless.indices![2]![0],
      subjectless[2]!,
      "zu " + subjectless[2],
      subjectless[1],
    );
  const decide =
    /\b(?:habe mich|haben uns|habt euch|hat sich|haben sich|hast dich|hatte mich|hatten uns) (?:dazu |schließlich |fest |bewusst )?(?:entschieden|entschlossen), (?:nächstes Jahr |ab Herbst |im Herbst |im Sommer |künftig |bald |ab sofort |später |weiterhin |wieder |nicht mehr )?(?:(?:in|bei|an) (?:einer |einem |der |dem |den |meiner |unserer |seiner |dieser |diesem )?(?:anderen |neuen |großen |kleinen )?\p{Lu}[\p{L}-]+ )?(studieren|arbeiten|wohnen|leben|bleiben|promovieren|lernen|unterrichten|forschen)(?=$|,)/du.exec(
      sentence,
    );
  if (decide)
    offer(
      "deInfinitiveLink",
      decide.indices![1]![0],
      decide[1]!,
      "zu " + decide[1],
      decide[0].includes("entschlossen")
        ? "sich entschließen"
        : "sich entscheiden",
    );
  // The missing comma must precede a genuine finite content clause.
  // Optional ob phrases like "egal ob..." aren't covered by this frame.
  const boundary =
    /\b(?:(?:ist|bleibt|war|sei|wäre|scheint) (?:noch |dabei |hier |letztlich |zunächst )?(entscheidend|unklar|offen|fraglich|wichtig|maßgeblich|unerheblich|ungewiss|unbestritten|unbekannt|erwiesen|klar)|(?:folgt|ergibt sich|bedeutet|heißt|zeigt|beweist) (?:aber |jedoch |noch |daraus |deshalb |damit |längst )?(keineswegs|nicht|auch|vielmehr|wohl|bereits|nur|eindeutig)) (ob|dass) (?:[\p{L}-]+ ){1,15}(?:hat|haben|hast|habe|ist|sind|sei|wird|werden|kann|können|könnte|könnten|gilt|gelten|bleibt|war|waren|wäre|wären|wurde|wurden|muss|müssen|sollte|sollten|lässt|lassen|geht|kommt|kommen|steht|feststeht|stimmt|gelingt)(?=$|,)/du.exec(
      sentence,
    );
  if (boundary) {
    const [index] = boundary.indices![3]!;
    offer(
      "deBoundary",
      index - 1,
      " " + boundary[3],
      ", " + boundary[3],
      boundary[3],
    );
  }
}

// German participles and infinitive groups require the correct auxiliary
// even when another sentence or a prepositional object intervenes.
function connectedPredicates(sentence: string, offer: Offer) {
  const found =
    /^(?:Ich (bin)|Wir (sind)) (?:[A-Za-zäöüßÄÖÜ-]+ ){0,5}(?:ein|eine|einen|den|meine|unsere) (?:(?:gute|neue|passende|richtige|bessere|günstige|geeignete|andere)n? )?(?:Wohnung|Lösung|Antwort|Unterkunft|Arbeit|Stelle|Weg|Job|Schlüssel|Platz|Termin|Lehrer|Schule|Arzt|Ausweg|Kurs|Möglichkeit|Karte|Tasche) gefunden(?=$|,)/du.exec(
      sentence,
    );
  if (found)
    offer(
      "deFind",
      (found.indices![1] ?? found.indices![2])![0],
      (found[1] ?? found[2])!,
      found[1] ? "habe" : "haben",
    );
  // A named singular subject possesses the object. A plural ending on
  // haben cannot be licensed by a nearby adjective or locative adverb.
  const have =
    /(?:^|, )(?:[Ww]eil|[Oo]bwohl|[Dd]ass|[Ww]enn|[Ff]alls|[Ss]obald|[Oo]b) (?:meine|unsere|seine|ihre|deine|die|mein|unser|sein|ihr|dein|der) (Schwester|Tochter|Freundin|Frau|Mutter|Kollegin|Lehrerin|Familie|Firma|Sohn|Freund|Mann|Chef|Kollege|Lehrer|Vater|Bruder) (?:(?:inzwischen|seit Kurzem|jetzt|dort|hier|heute|noch|schon|bereits|wieder|bald|endlich|auch|gerade|keineswegs) ){0,3}(?:eine|einen|keine|keinen) (?:neue|neuen|feste|festen|bessere|besseren|andere|anderen|kleine|kleinen|große|großen) (?:Arbeit|Stelle|Aufgabe|Wohnung|Idee|Frage|Chance|Job|Vertrag|Arbeitgeber|Kurs|Termin|Plan|Auftrag) (haben)(?=$|,)/du.exec(
      sentence,
    );
  if (have) offer("deHead", have.indices![2]![0], "haben", "hat", have[1]);
  // The repeated predicate is a duplicate only if the sentence has a
  // plural subject and no intervening coordinate or subordinate clause.
  const arrived =
    /^Die (Beschwerden|Unterlagen|Bestellungen|Nachrichten|Briefe|Gäste|Teilnehmer|Anträge|Bewerbungen|Dokumente|Zahlungen|Rückmeldungen|Lieferungen|Fragen) ((?:ist|sind) ((?:(?:erst|schon|gerade|heute|gestern|damals|bei uns|bei mir|am Montag|am Abend|rechtzeitig|letzte Woche|verspätet|hier|endlich|noch nicht|noch|nicht|bereits) ){0,5}(?:eingegangen|eingetroffen|angekommen)) sind)(?=,|$)/du.exec(
      sentence,
    );
  if (arrived)
    offer(
      "deAuxiliaryOnce",
      arrived.indices![2]![0],
      arrived[2]!,
      "sind " + arrived[3],
      arrived[1],
    );
  const subject =
    /^Die (?:neuen |geltenden |geplanten |bisherigen |geänderten )?(Regelungen|Maßnahmen|Änderungen|Gesetze|Vorschriften|Reformen|Richtlinien|Bestimmungen|Beschlüsse|Pläne|Kürzungen|Entscheidungen|Kriterien) (betrifft) (?:alle|viele|auch|vor allem|insbesondere|hauptsächlich|sowohl|nur|mehrere|sämtliche|einige)(?:,|$| (?:die|jene|diese|Menschen|Personen|Kinder|Studierenden|Familien|Haushalte|Eltern|Unternehmen|Anträge|Schulen|Länder|Bewerber|Arbeitnehmer|Beschäftigten)\b)/du.exec(
      sentence,
    );
  // A definite plural object can come first. Require an overt plural
  // argument or the relative "alle, die" to rule out singular agents.
  if (
    subject &&
    / betrifft (?:alle|viele|mehrere|einige|sämtliche)(?:,|$| (?:Menschen|Personen|Kinder|Studierenden|Familien|Haushalte|Eltern|Unternehmen|Anträge|Schulen|Länder|Bewerber|Arbeitnehmer|Beschäftigten)\b)/u.test(
      subject[0],
    )
  )
    offer(
      "deHead",
      subject.indices![2]![0],
      "betrifft",
      "betreffen",
      subject[1],
    );
  // The verb following this nonrestrictive relative clause belongs to
  // the singular matrix head, not the plural antecedent inside the clause.
  const scope =
    /^Das (Ausmaß|Ergebnis|Gewicht|Risiko|Volumen) der (?:Schäden|Verluste|Kosten|Veränderungen|Maßnahmen|Untersuchungen|Probleme|Folgen|Auswirkungen|Einschränkungen|Beobachtungen), die (?:[\p{L}-]+ ){1,9}(?:hatte|hatten|haben|hat|waren|wurden|sind), (wurden|waren|sind|werden) (?:(?:erst|schon|damals|später|heute|jetzt|Monate|Jahre|Wochen|Tage|danach|allmählich|lange|nicht|schließlich|wirklich|vollständig|deutlich|zunächst|noch|nie) ){0,5}(?:deutlich|klar|sichtbar|erkennbar|bekannt|errechnet|ermittelt|veröffentlicht|festgestellt|abgeschätzt|erfasst|unterschätzt)(?=$|,)/du.exec(
      sentence,
    );
  if (scope)
    offer(
      "deHead",
      scope.indices![2]![0],
      scope[2]!,
      scope[2] === "wurden"
        ? "wurde"
        : scope[2] === "werden"
          ? "wird"
          : scope[2] === "waren"
            ? "war"
            : "ist",
      scope[1],
    );
  // Where a modal governs werden, it is the second infinitive. With no
  // dependent infinitive, "gemusst" can be the correct participle.
  const modal =
    /\b(?:hätte|hättest|hätten|hättet|habe|hast|hat|haben|hatte|hatten) (?:[\p{L}-]+ ){0,10}(?:getroffen|beschlossen|beantwortet|beendet|begonnen|geändert|überarbeitet|geprüft|erledigt|geschrieben|versandt|bezahlt|erklärt|geklärt|geliefert|verhindert|behandelt|gelesen|abgeschlossen|veröffentlicht|gemeldet|vorgelegt|genehmigt|abgesagt|verschickt|berücksichtigt|überprüft) werden (gemusst|gekonnt|gesollt|gedurft)(?=$|,)/du.exec(
      sentence,
    );
  if (modal) {
    const infinitive =
      modal[1] === "gemusst"
        ? "müssen"
        : modal[1] === "gekonnt"
          ? "können"
          : modal[1] === "gesollt"
            ? "sollen"
            : "dürfen";
    offer(
      "deModalTwo",
      modal.indices![1]![0],
      modal[1]!,
      infinitive,
      infinitive,
    );
  }
}

// A word before an article need not govern that article. Both spelling
// and noun review use the same local evidence before inferring dative.
export function startsGermanGroup(prep: string, before: string, group: string) {
  if (prep === "mit")
    return (
      /\b(?:helfe|hilfst|hilft|helfen|helft|half|halfen|halft|halfst) mit\s*$/iu.test(
        before,
      ) &&
      /^(?:das|den|die|ein|eine|einen|ihre|unseren|meine) (?:[\p{L}-]+ ){1,6}(?:zu [\p{Ll}]+(?:en|ern|eln)|(?:vor|ein|auf|ab|aus|um|her|zusammen|weg|rein|hinein|zurück)zu\p{Ll}+(?:en|ern|eln))(?=[, .;!?]|$)/u.test(
        group,
      )
    );
  // A finite predicate after the noun can make seit a conjunction.
  // Never change a possible clause subject into a dative object.
  return (
    prep === "seit" &&
    /^(?:der|die|das|ein|eine|meine|unsere) (?:\p{Ll}+ )?\p{Lu}[\p{L}-]+ (?:[\p{L}-]+ ){0,6}(?:steht|besteht|ist|sind|war|wurde|wird|hat|haben|arbeitet|wohnt|läuft|gilt|fehlt|endet|begann|feststeht)(?=[,.!?; ]|$)/u.test(
      group,
    )
  );
}

// A complete was-clause is the subject of ist. A person inside that
// clause cannot take control of the following main verb.
export function freeRelativeEnd(clause: string) {
  return /^Was (?:ich|wir|du|ihr|er|sie|man|(?:der|die|das) \p{Lu}[\p{L}-]+) (?:[\p{L}-]+ ){0,12}(?:brauche|brauchen|mache|machen|esse|essen|verstehe|verstehen|mag|mögen|schätze|schätzen|sehe|siehst|sehen|beobachten|hoffe|hoffen|fürchte|befürchte|denken|denke|meine|glaube|halte|hältst|wissen|weiß|möchte|möchten|willst|will|wollen|kann|können|könnte|sollte|habe|hat|hast|haben|hatte|war|ist|gefällt|fehlt|hilft) ist(?=[ ,]|$)/u.exec(
    clause,
  );
}

// Check each side of the missing boundary. A lone infinitive, an
// introductory preposition or direct question cannot justify a comma.
function introductoryBoundaries(sentence: string, offer: Offer) {
  const was = freeRelativeEnd(sentence);
  if (was && was[0].length < sentence.length)
    offer("deIntroBoundary", was[0].length - 4, " ist", ", ist", "Was");
  // A concession or a temporal clause can close before a main modal.
  // Requiring the following main subject excludes a final auxiliary pair.
  const temporal =
    /^(Seitdem|Seit|Obwohl|Obgleich|Obschon|Sobald|Nachdem|Solange|Während|Bevor|Weil|Falls|Wenn) (?:ich|wir|du|ihr|er|sie|man|(?:der|die|das) \p{Lu}[\p{L}-]+) (?:[\p{L}-]+ ){0,8}(?:arbeite|arbeiten|arbeitet|wohnst|wohne|wohnt|wohnen|lebe|lebst|lebt|leben|lerne|lernst|lernen|lernt|studiere|studieren|schreibt|schreibe|schreiben|besteht|feststeht|steht|läuft|gilt|sind|ist|hat|haben|war|waren|hatte|hatten|wurde|wurden|musste|mussten|bleibt|bleiben) (habe|hast|hat|haben|bin|bist|ist|sind|wird|werden|kann|kannst|können|muss|musst|müssen|soll|sollen|sollte|sollten|müsste|müssten|darf|dürfen|lässt|geht|weiß|verstehe|verstehen|kenne|kennt|kennen|fällt|sehe|sehen|fühle|fühlen) (?:ich|wir|du|er|sie|es|sich|ihr|mir|dir|uns|man|der|die|das|mein|meine|unser|unsere)(?=$| )/du.exec(
      sentence,
    );
  if (temporal)
    offer(
      "deIntroBoundary",
      temporal.indices![2]![0] - 1,
      " " + temporal[2],
      ", " + temporal[2],
      temporal[1],
    );
  // The infinitive is expanded by an object of its own. Preserve every
  // word in the group instead of treating mit as its preposition.
  for (const m of sentence.matchAll(
    /\b(?:helfe|hilfst|hilft|helfen|helft|half|halfen|halft|halfst) (mit) /dgu,
  )) {
    if (startsGermanGroup("mit", m[0], sentence.slice(m.index + m[0].length)))
      offer("deHelpBoundary", m.indices![1]![0], "mit", "mit,");
  }
}

export function germanClauses(sentence: string, offer: Offer) {
  // Punctuation can separate two correct predicates.
  introductoryBoundaries(sentence, offer);
  // Work on complete dependencies before the general clause scan.
  caseFrames(sentence, offer);
  relativeObjects(sentence, offer);
  dependentVerbs(sentence, offer);
  connectedPredicates(sentence, offer);
  // Subject phrases can occur on either side of the finite verb.
  distantSubjects(sentence, offer);
  partitive(sentence, offer);
  reported(sentence, offer);
  counterfactual(sentence, offer);
  // An opening concession cannot be the subject of festhalten. Exclude
  // coordinated institutions and plural heads even after long modifiers.
  const institution =
    /^(?:Trotz|Ungeachtet|Angesichts|Wegen) (?:\p{L}+ ){1,9}(hielten) (?:der|die|das) (Ministerium|Regierung|Senat|Kommission|Ausschuss|Gremium|Behörde|Gericht|Stadt|Universität|Verwaltung|Parlament|Rat|Leitung|Vorstand|Ministerin|Stiftung|Amt) (?:dennoch |allerdings |weiterhin |zunächst )?an (?:ihrer|seiner|ihrem|seinem|dem|der) (?:bisherigen |ursprünglichen |ersten )?(?:Entwurf|Plan|Zeitplan|Konzept|Entscheidung|Haltung|Empfehlung|Standpunkt|Position|Vorschlag|Vorgehen|Regelung|Einschätzung|Ziel|Forderung) fest$/du.exec(
      sentence,
    );
  if (institution)
    offer(
      "deHead",
      institution.indices![1]![0],
      "hielten",
      "hielt",
      institution[2],
    );
}
