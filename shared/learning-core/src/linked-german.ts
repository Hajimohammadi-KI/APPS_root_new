// Read dependencies from the original sentence. Each offer is anchored to
// its own span, so a missing comma never shifts the following verb or case.
import type { Offer } from "./advanced-writing";
import { germanWritingFrames } from "./german-writing-frames";

// These are paired present forms. Never infer number from an ending that
// might belong to an infinitive, a past tense, or reported speech.
const finite = [
  ["ist", "sind"],
  ["war", "waren"],
  ["hat", "haben"],
  ["hatte", "hatten"],
  ["bleibt", "bleiben"],
  ["lässt", "lassen"],
  ["überzeugt", "überzeugen"],
  ["reicht", "reichen"],
  ["bedeutet", "bedeuten"],
  ["steht", "stehen"],
  ["nimmt", "nehmen"],
  ["erklärt", "erklären"],
  ["behauptet", "behaupten"],
  ["zeigt", "zeigen"],
  ["belegt", "belegen"],
  ["bestätigt", "bestätigen"],
  ["weist", "weisen"],
  ["weicht", "weichen"],
  ["abweicht", "abweichen"],
  ["eingeht", "eingehen"],
  ["muss", "müssen"],
  ["hätte", "hätten"],
] as const;

function agree(
  add: Offer,
  subject: string,
  plural: boolean,
  verb: string,
  at: number,
) {
  const pair = finite.find(([one, many]) => verb === (plural ? one : many));
  if (pair) add("deVerbNumber", at, verb, pair[plural ? 1 : 0], subject);
}

// The reporting frame is followed by a content clause. No guessing
// from a fronted object in "Die Studien zeigt der Professor ...".
function reports(s: string, add: Offer) {
  const head =
    /^(Die|Der|Das) (?:[a-zäöüß]+e[nr]? )?(Studie|Ergebnis|Untersuchung|Analyse|Bericht|Autor|Forscherin|Autorin|Text|Beispiel|Fall|Zahl|Tabelle|Studien|Ergebnisse|Untersuchungen|Analysen|Berichte|Autoren|Forscherinnen|Texte|Beispiele|Fälle|Zahlen|Tabellen|Daten) (zeigt|zeigen|belegt|belegen|bestätigt|bestätigen|erklärt|erklären|behauptet|behaupten)(?=,? dass )/du.exec(
      s,
    );
  if (head) {
    // An article alone cannot separate a feminine noun from a plural.
    const plural =
      head[1] === "Die" &&
      !/^(Studie|Untersuchung|Analyse|Forscherin|Autorin|Zahl|Tabelle)$/u.test(
        head[2]!,
      );
    agree(add, head[2]!, plural, head[3]!, head.indices![3]![0]);
  }
  // Require a following clause and a known governing expression. A blank
  // anchors the comma independently of a verb that also needs correction.
  for (const m of s.matchAll(
    /(?:^| )(?:zeigt|zeigen|belegt|belegen|bestätigt|bestätigen|erklärt|erklären|behauptet|behaupten|darauf hin|darüber einig|davon aus|davon ab|bedeutet(?: nicht)?|bedeuten(?: nicht)?|ist (?:sehr |besonders )?(?:wichtig|notwendig|bekannt|entscheidend|klar|möglich|fraglich|unklar|sicher)|hängt davon ab) (dass|ob)(?= [\p{L}]+ [\p{L}-]+)/dgu,
  )) {
    add("deBoundary", m.indices![1]![0] - 1, " " + m[1], ", " + m[1], m[1]);
  }
  // Keep the speaker's subjunctive. The return is an intransitive motion,
  // unlike transitive zurückbringen or a modal plus two infinitives.
  const indirect =
    /^(?:\p{Lu}[\p{L}-]*|(?:Der|Die|Mein|Meine) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]*) (?:sagte|erklärte|berichtete|betonte|behauptete|meinte|versicherte|erwiderte)(,?) (er|sie) (?:habe|sei|werde|könne|wolle|müsse|dürfe|solle) /du.exec(
      s,
    );
  if (indirect) {
    if (!indirect[1])
      add(
        "deIndirectStart",
        indirect.indices![2]![0] - 1,
        " " + indirect[2],
        ", " + indirect[2],
      );
    const returned =
      /(?: (?:er|sie|und) )(habe) (?:(?:erst|schon|später|dann|gestern|heute|wieder|früh|spät|am (?:nächsten |selben )?(?:Morgen|Abend|Tag)|nach Hause|zur Arbeit) ){0,4}zurückgekehrt$/du.exec(
        s,
      );
    if (returned)
      add("deReportedReturn", returned.indices![1]![0], "habe", "sei");
  }
}

// Limit noun/verb agreement to phrases with evidence for a subject.
// A bare object with the same spelling can have a different subject later.
function subjects(s: string, add: Offer) {
  const family =
    /^((?:(?:Mein|Dein|Sein|Ihr|Unser|Der) (?:Bruder|Vater|Sohn|Onkel|Mann|Freund|Kollege|Großvater)|(?:Meine|Deine|Seine|Ihre|Unsere|Die) (?:Schwester|Mutter|Tochter|Tante|Frau|Freundin|Kollegin|Großmutter))) (haben|hatten)(?= (?:(?:mit|von|bei|nach|für|über|ohne|zu|aus|vor|in|an) (?:(?:ein|mein|dein|sein|ihr|unser|kein)(?:e|er|em|en|es)?|der|die|dem|den|das) (?:[\p{Ll}]+ )?[\p{Lu}][\p{L}-]* |(?:mir|ihm|ihnen|uns|euch|dir|es|mich|dich|morgens|gestern|heute|schon|hier|dort|immer|wieder|oft|auch|noch|nicht|endlich|vorher|lange|später) ){0,6}(?:ge[\p{Ll}]+|telefoniert|besucht|bezahlt|bestellt|erklärt|verkauft|versucht)$)/du.exec(
      s,
    );
  if (family) agree(add, family[1]!, false, family[2]!, family.indices![2]![0]);
  const change =
    /^((?:Die|Unsere) (?:Nachfrage|Suche|Frage|Forderung|Sehnsucht)|Der (?:Bedarf|Wunsch)) nach (?:[\p{Ll}]+ )?[\p{Lu}][\p{L}-]* (haben|hatten|sind|waren)(?= [^,]{0,80}(?:genommen|gestiegen|gesunken|gewachsen|gefallen|zurückgegangen|geblieben)$)/du.exec(
      s,
    );
  if (change) agree(add, change[1]!, false, change[2]!, change.indices![2]![0]);
  const participation =
    /^((?:Viele|Einige|Alle|Mehrere|Zahlreiche|Wenige) (?:Menschen|Personen|Kinder|Studierende|Gäste|Leute|Schüler|Teilnehmer|Familien|Mitglieder)) (nimmt)(?= an [^,]{1,90} teil(?: |,|$))/du.exec(
      s,
    );
  if (participation)
    agree(
      add,
      participation[1]!,
      true,
      participation[2]!,
      participation.indices![2]![0],
    );
  // One subject in each of these verb-final clauses. Exclude coordination
  // and avoid a substitution across any nested boundary.
  for (const m of s.matchAll(
    /(?:^| )(?:[Dd]ass|[Ww]eil|[Oo]b|[Oo]bwohl|[Ww]enn) (die (?:Ergebnisse|Daten|Zahlen|Berichte|Werte|Ansichten|Meinungen)) (?:deutlich |stark |erheblich |leicht )?(?:voneinander|von (?:der|den|dem|dieser|diesen|diesem) (?:[\p{Ll}]+ )?[\p{Lu}][\p{L}-]*) (abweicht)(?=,|$)/dgu,
  ))
    agree(add, m[1]!, true, m[2]!, m.indices![2]![0]);
  for (const m of s.matchAll(
    /(?:^| )(?:[Dd]ass|[Ww]eil|[Oo]b|[Oo]bwohl|[Ww]enn) ((?:die (?:Regierung|Stadt|Behörde|Schule|Leitung|Kommission)|der (?:Staat|Verein|Minister|Autor)|das (?:Land|Unternehmen|Team))) (?:auch |stärker |mehr |näher )?auf (?:den|die|das|diese|diesen|alle) (?:[\p{Ll}]+ )?[\p{Lu}][\p{L}-]*(?: (?:der|des|dieser) [\p{Lu}][\p{L}-]*)? (eingehen)(?=,|$)/dgu,
  ))
    agree(add, m[1]!, false, m[2]!, m.indices![2]![0]);
  for (const m of s.matchAll(
    /(?:^| )(?:[Dd]ass|[Ww]eil|[Oo]b|[Oo]bwohl|[Ww]enn) ((?:genügend|ausreichend|alle|mehrere|die|viele|weitere|zusätzliche) (?:Mittel|Ressourcen|Personen|Fachkräfte|Daten|Plätze|Zimmer|Informationen|Unterlagen|Gelder)) (?:noch |nicht |weiterhin )?zur Verfügung (steht)(?=,|$)/dgu,
  ))
    agree(add, m[1]!, true, m[2]!, m.indices![2]![0]);
}

// Only recognize governed dative objects and article-less mass nouns.
// An infinitive clause and its noun ending are separate teachable edits.
function complements(s: string, add: Offer) {
  for (const m of s.matchAll(
    /(?:^| )([Nn]ach|[Mm]it|[Vv]on|[Bb]ei|[Aa]us) ((?:bezahlbar|günstig|teur|öffentlich|knapp|sicher|neu|sauber|frisch|hoch|gut|ausreichend|verfügbar|modern|qualifiziert|finanziell)en) (?:Wohnraum|Wasser|Personal|Geld|Material|Verkehr|Schutz|Strom|Platz|Zugang|Angebot|Essen|Brot|Milchpulver|Papier|Unterricht|Holz|Licht|Bedarf)(?= |,|$)/dgu,
  )) {
    if (/^ (?:und|oder|sowie) /u.test(s.slice(m.index! + m[0].length)))
      continue;
    add(
      "deCaseSuffix",
      m.indices![2]![0],
      m[2]!,
      m[2]!.slice(0, -1) + "m",
      m[1],
    );
  }
  for (const m of s.matchAll(
    /^(?:Ich|Er|Sie|Wir|Es|(?:Der|Die|Das|Ein|Eine|Diese|Dieses|Dieser) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]*) (?:soll|sollen|will|wollen|kann|können|möchte|möchten|muss|müssen|wird|werden) ((?:klein|groß|jung|neu|viel|ander|betroffen|lokal|arm|hilfsbedürftig)e) (?:Unternehmen|Familien|Menschen|Eltern|Firmen|Personen|Gruppen|Frauen|Gemeinden|Schulen|Teams) (helfen)(?=,|$| (?:sich|ihre|ihren|ihnen|die|den|das|besser|mehr) )/dgu,
  )) {
    add("deDativePeople", m.indices![1]![0], m[1]!, m[1] + "n", m[2]);
  }
  for (const m of s.matchAll(
    /(?:^| )(die) (?:[\p{Ll}]+en )?(?:Betrieben|Kindern|Schülern|Lehrern|Mitarbeitern|Arbeitnehmern|Vereinen|Bewohnern|Ländern|Städten|Mitgliedern) (zugutekommt|zugutekommen)(?= |,|$)/dgu,
  )) {
    add("deDativePeople", m.indices![1]![0], "die", "den", m[2]);
  }
  // For versuchen and erlauben a complex predicate is also valid.
  // A following reflexive alone cannot settle the intended reading.
  for (const m of s.matchAll(
    /(?:^| )(helfen|hilft|half|geholfen|ermöglicht) (sich)(?= (?:[\p{L}-]+ ){1,10}(?:zu [\p{Ll}]+n|(?:vor|ab|an|mit|um|aus|auf|ein|zurück|weiter)zu[\p{Ll}]+n)(?:$|,))/dgu,
  )) {
    add(
      "deInfinitiveGroup",
      m.indices![2]![0] - 1,
      " " + m[2],
      ", " + m[2],
      m[1],
    );
  }
  // Perfect of a change of state. Never change a following auxiliary
  // in "geworden hat er ..." or change the participle of a passive.
  for (const m of s.matchAll(
    /(?:^| )(?:(?:krank|gesund|müde|alt|größer|kleiner|teurer|billiger|stärker|schwächer|klar|besser|schlechter|wichtig|schwierig|bekannt|dunkel|kalt|warm) geworden) (hat|haben|hast|habt|hatte|hatten|hattest|hattet)(?=,|$)/dgu,
  )) {
    const aux: Record<string, string> = {
      hat: "ist",
      haben: "sind",
      hast: "bist",
      habt: "seid",
      hatte: "war",
      hatten: "waren",
      hattest: "warst",
      hattet: "wart",
    };
    add("deBecome", m.indices![1]![0], m[1]!, aux[m[1]!]!);
  }
}

// Recognize both edges of an embedded clause before looking back to
// its head. Exclude an inverted matrix with its own subject after the verb.
function embedded(s: string, add: Offer) {
  const head =
    /^((?:Die (?:Frage|Tatsache|Hoffnung|Annahme|Vermutung|Theorie|Studie|Analyse|Untersuchung|Grundlage|Aussage|These|Idee|Methode|Entscheidung)|Der (?:Bericht|Vorschlag|Plan|Ansatz|Entwurf|Artikel|Text|Vertrag)|Das (?:Argument|Modell|Ergebnis|Verfahren|Gesetz|Konzept|Projekt)|Die (?:Voraussetzungen|Bedingungen|Umstände|Regeln|Kriterien|Mittel|Ressourcen|Gelder|Daten|Informationen|Ergebnisse|Vorschläge|Argumente)))(,?) (ob|dass|unter denen|auf (?:den|dem|der|das|die|denen)|die) /du.exec(
      s,
    );
  if (!head) return;
  const noun = head[1]!,
    start = head[3]!,
    inner = s.slice(head[0].length);
  const plural =
    /^Die (?:Voraussetzungen|Bedingungen|Umstände|Regeln|Kriterien|Mittel|Ressourcen|Gelder|Daten|Informationen|Ergebnisse|Vorschläge|Argumente)$/u.test(
      noun,
    );
  // A noun before a clause may itself be an object. Accept only a narrow
  // set of content, prepositional and relative frames with an explicit end.
  const end =
    /^((?:[\p{L}-]+ ){1,14}(steht|stehen|sind|ist|werden|wird|bleiben|bleibt|können|kann|darf|dürfen|muss|müssen|stimmen|stimmt|hat|haben|lässt|lassen|abweichen|abweicht|steigen|steigt|sinken|sinkt|stützt|stützen|kostet|kosten|lohnt|gelingt|ausreicht|ausreichen|funktioniert|funktionieren|gilt|gelten))(,?) (ist|sind|war|waren|bleibt|bleiben|bedeutet|bedeuten|lässt|lassen|reicht|reichen|überzeugt|überzeugen)(?: |$)/du.exec(
      inner,
    );
  if (!end) return;
  const content = end[1]!,
    last = end[2]!,
    verb = end[4]!;
  const base = head[0].length,
    at = base + end.indices![4]![0];
  if (start.startsWith("auf ")) {
    if (
      !/^(?:sich (?:die|der|das|ein|eine|dieser|diese|dieses|unser|unsere) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]*|(?:er|sie|es|man|wir|ich) (?:sich|uns|mich)) (?:noch |heute |dabei |hier |vor allem )?stütz(?:t|en)$/u.test(
        content,
      )
    )
      return;
    const pronoun = noun.startsWith("Der ")
      ? "den"
      : noun.startsWith("Das ")
        ? "das"
        : "die";
    add("deRely", head.indices![3]![0] + 4, start.slice(4), pronoun, noun);
  } else if (start === "die") {
    if (
      !plural ||
      !/^(?:(?:dem|der|den|diesem|dieser|diesen) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]* |uns |ihm |ihr |ihnen )?(?:noch |jetzt |heute )?zur Verfügung steh(?:t|en)$/u.test(
        content,
      )
    )
      return;
    agree(add, noun, true, last, base + end.indices![2]![0]);
  } else if (start === "unter denen") {
    if (!plural) return;
  } else if (
    !/^Die (?:Frage|Tatsache|Annahme|Vermutung|Hoffnung|Aussage|These|Idee|Entscheidung)$/u.test(
      noun,
    )
  )
    return;
  // A missing comma on either side gets its own anchored feedback.
  if (!head[2]) add("deParenthesis", noun.length, " ", ", ", start);
  if (!end[3]) add("deParenthesis", at - 1, " ", ", ", start);
  const tail = s.slice(at + verb.length).trim();
  if (
    /^(?:ich|du|er|sie|wir|ihr|Sie|man|der|die|das|dieser|diese|dieses|mein|sein|unser|viele|alle|ein|eine|auch die|auch der|auch das) /u.test(
      tail + " ",
    )
  )
    return;
  if (
    /^(?:bleibt|bleiben|ist|sind|war|waren|reicht|reichen|bedeutet|bedeuten)$/u.test(
      verb,
    ) ||
    /^(?:sich |mehrere |viele |weitere |mich |uns )/u.test(tail)
  )
    agree(add, noun, plural, verb, at);
}

// A complete ob/inwieweit question can itself be the singular subject.
// The embedded and the main verb require separate number decisions.
function initial(s: string, add: Offer) {
  // A predicative adjective closes this plural subject. Requiring a
  // following matrix verb prevents comma guesses in coordinated predicates.
  const opener =
    /^(Obwohl|Weil|Wenn|Da|Solange|Während|Falls) (die (?:Ergebnisse|Vorschläge|Zahlen|Daten|Preise|Kosten|Maßnahmen|Regelungen|Bedingungen|Studien|Änderungen|Berichte|Beispiele|Aufgaben|Probleme|Informationen|Entscheidungen|Fragen|Folgen)) (?:(?:nicht|zu|noch|sehr|bereits|wirklich|heute|damals|immer|auch|so|relativ|eher) ){0,4}(?:wichtig|richtig|falsch|hoch|teuer|klar|unklar|unsicher|sicher|relevant|wirksam|bekannt|günstig|gut|sinnvoll|hilfreich|neu|schwierig|unterschiedlich|ähnlich|problematisch) (ist|war|sind|waren)(,?) (?:ist|sind|war|waren|bleibt|bleiben|blieb|blieben|wird|werden|kann|können|konnten|konnte|muss|müssen|müsste|musste|wollen|will|soll|sollen|sollte|sollten|hat|haben|hatte|hatten|darf|dürfen|braucht|brauchen|geht|gehen|lässt|lassen|würde|würden) /du.exec(
      s,
    );
  if (opener) {
    agree(add, opener[2]!, true, opener[3]!, opener.indices![3]![0]);
    if (!opener[4])
      add("deIntroBoundary", opener.indices![3]![1], " ", ", ", opener[1]);
  }
  const question =
    /^(Ob|Inwieweit) ((?:[\p{L}-]+ ){1,14}(ist|sind|war|waren|stimmt|stimmen|bleibt|bleiben|hilft|helfen|zugutekommt|zugutekommen|lohnt|gelingt|funktioniert|funktionieren|genügt|genügen|reicht|reichen|kann|können|wird|werden))(,?) (lässt|lassen|muss|müssen) (?=(?:sich (?:[\p{Ll}]+ ){0,5}[\p{Ll}]+n|(?:[\p{Ll}]+ ){0,4}(?:geprüft|untersucht|bestätigt|geklärt|gezeigt|entschieden|festgestellt|beurteilt|bewertet|überprüft) werden)$)/du.exec(
      s,
    );
  if (question) {
    const at = question.indices![5]![0];
    if (!question[4]) add("deIntroBoundary", at - 1, " ", ", ", question[1]);
    // Lassen sich die Preise ... can introduce a new plural subject. The
    // tail check above only permits a lowercase evaluative predicate.
    agree(add, question[1] + " …", false, question[5]!, at);
    const subject =
      /^(die (?:Ergebnisse|Maßnahmen|Regelungen|Studien|Zahlen|Kosten|Daten|Vorschläge|Regeln|Bedingungen|Probleme|Preise|Änderungen)) (?:(?:tatsächlich|wirklich|noch|nicht|bereits|sehr|zu|überhaupt|heute|immer|ausreichend|so|auch|nochmal) ){0,4}(?:wirksam|richtig|klar|sinnvoll|wichtig|günstig|hoch|teuer|gültig|möglich|nötig|erforderlich|hilfreich|notwendig|geeignet|übertragbar) (?:ist|war)$/u.exec(
        question[2]!,
      );
    if (subject)
      agree(add, subject[1]!, true, question[3]!, question.indices![3]![0]);
  }
  // In a verb-first counterfactual, locate the second auxiliary only when
  // the first half ends in a participle and the second contains lassen.
  const conditional =
    /^(Hätte|Hätten|Wäre|Wären) (?:[\p{L}-]+ ){1,12}(?:worden|erkannt|gemacht|gesagt|gehandelt|gesehen|reagiert|gewusst|geprüft|entschieden|begonnen|geplant|eingegriffen|aufgepasst|getroffen|bekommen|umgesetzt)(,?) (hätte|hätten) sich ((?:mehrere|einige|viele|diese|die|alle) (?:Fehler|Probleme|Kosten|Fragen|Schäden|Verluste|Folgen|Risiken|Konflikte|Unfälle|Verzögerungen|Schwierigkeiten|Nachteile|Ausgaben|Preise)) (?:(?:noch|nicht|leicht|kaum|vielleicht|deutlich|sicher|frühzeitig|vollständig|vermutlich|erheblich|besser|weitgehend) ){0,3}(vermeiden|verhindern|begrenzen|lösen|reduzieren|verkürzen|senken|minimieren|mildern|klären|verbessern|beheben) (lassen|gelassen)$/du.exec(
      s,
    );
  if (conditional) {
    const at = conditional.indices![3]![0];
    if (!conditional[2])
      add("deConditionalEdge", at - 1, " ", ", ", conditional[1]);
    agree(add, conditional[4]!, true, conditional[3]!, at);
    if (conditional[6] === "gelassen")
      add(
        "deLetPast",
        conditional.indices![6]![0],
        "gelassen",
        "lassen",
        conditional[5],
      );
  }
}

// Leave overlapping/contradictory edits to the common conflict resolver.
export function linkedGerman(s: string, add: Offer) {
  // Both reviews use the same offsets, so only compatible edits combine.
  germanWritingFrames(s, add);
  reports(s, add);
  subjects(s, add);
  complements(s, add);
  embedded(s, add);
  initial(s, add);
}
