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
    if (
      perfect
        ? m[4] !== "hat" ||
          !/^(?:erhalten|gesehen|geprüft|überprüft|gelesen|verstanden|ausgewertet|übermittelt|geschickt|gesagt|bemerkt|verfasst|bestätigt|besprochen|beurteilt|eingereicht|gewusst|anerkannt|vergessen|unterzeichnet|erklärt|beantragt|unterschrieben|getroffen|gehört|gemacht|vorgelegt|veröffentlicht|erkannt|angekündigt)$/u.test(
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

export function germanClauses(sentence: string, offer: Offer) {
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
