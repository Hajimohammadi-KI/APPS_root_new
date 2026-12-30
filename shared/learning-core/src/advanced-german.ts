import { examSittingContext } from "./german-participles";
// Check case and verbal phrases that depend on a full sentence.
import { extendedGermanClauses } from "./advanced-german-context";
import type { Offer } from "./advanced-writing";
// Reuse the case checker when another noun needs a clarification.
import { germanNounReview } from "./german-noun-review";
// Clause-level checks keep their own subject and verb boundary.
// Read the report and its subject before any person or word-order edit.
import {
  reportedAndGovernedGerman,
  resultQuestion,
} from "./advanced-reported-german";
import { germanClauses } from "./advanced-german-clauses";
// Keep hypothetical, reported and forecast clauses on the original draft.
import { germanTransferFrames } from "./advanced-german-transfer";

// A past participle alone is not proof of a passive. Avoid descriptive
// predicates (bekannt, beliebt, müde, gespannt, …) and require the verb
// complex that licenses worden or werden in the same clause.
// Use a single checked lexicon for reported statements, modal forms and
// distant auxiliaries. A noun or a regular-looking suffix is insufficient.
const actions = new Set(
  `abgebaut abgebrochen abgedruckt abgegeben abgeholt abgelehnt abgeleitet abgerissen
abgesagt abgeschafft abgeschlossen abgeschnitten abgesendet abgespeichert abgestimmt
abgewiesen abgezeichnet anerkannt angefertigt angefochten angehört angekündigt
angenommen angeordnet angepasst angeregt angewandt angewendet aufbewahrt aufgehoben
aufgenommen aufgeschoben aufgestellt aufgezeichnet ausgearbeitet ausgeführt ausgefüllt
ausgegeben ausgelegt ausgeliefert ausgelöst ausgerichtet ausgeschlossen ausgesetzt
ausgestellt ausgetauscht ausgewertet ausgezahlt ausgezählt beanstandet beantragt
beantwortet bearbeitet befragt beglichen begründet belegt benachrichtigt benannt
beraten berechnet berücksichtigt berufen beschlossen beschrieben besprochen bestätigt
bestellt bestritten beurteilt bewertet bewiesen bewilligt bezahlt dargestellt
definiert diskutiert dokumentiert durchgeführt einbezogen eingefügt eingeführt
eingehalten eingereicht eingerichtet eingesetzt eingestellt eingestuft eingezogen
einkalkuliert empfohlen entfernt entschädigt entschieden erfasst ergänzt erhoben
erklärt erläutert ermittelt eröffnet erörtert ersetzt erstellt erteilt erwähnt
erweitert evaluiert festgestellt finanziert formuliert freigegeben geändert geäußert
gebaut gebraucht gedruckt gefilmt gefordert gegründet gehört gekündigt gekürzt geladen
gelesen geliefert gelöscht gemacht gemeldet genehmigt genutzt geöffnet geparkt geplant
geprüft gerettet geschickt geschlossen geschrieben gesperrt gestohlen gestrichen
gestützt getestet getroffen gewählt gewährt gewarnt hinterfragt informiert
interpretiert kommentiert kontrolliert kopiert korrigiert kritisiert mitgeteilt
modernisiert nachgeholt nachgewiesen offengelegt organisiert präsentiert präzisiert
produziert protokolliert registriert reklamiert renoviert repariert reserviert
sichergestellt stattgegeben überarbeitet übergangen übergeben übermittelt übernommen
überprüft übersetzt übertragen überwiesen umgeschrieben umgesetzt unterschrieben
unterstützt untersucht unterzeichnet verallgemeinert verfasst vergessen verglichen
verhandelt verhindert verkauft verlängert verlegt verloren vernichtet veröffentlicht
versandt verschickt verschlossen verschoben versendet verstanden verteilt verwendet
verworfen vorbereitet vorgelegt vorgeschlagen vorgestellt wahrgenommen weitergegeben
weitergeleitet widerlegt wiedergegeben zitiert zugelassen zugeordnet zugeschickt
zugestellt zugeteilt zurückerstattet zurückgegeben zurückgewiesen zurückgezahlt
zurückgezogen zusammengefasst zusammengesetzt`.split(/\s+/u),
);
const finiteSein =
  /^(?:bin|bist|ist|sind|seid|war|warst|waren|wart|sei|seien|wäre|wärst|wären|wärt)$/iu;
const modal =
  /^(?:muss|musst|müssen|müsst|musste[n]?|müsste[n]?|soll|sollen|sollte[n]?|darf|dürfen|durfte[n]?|dürfte[n]?|kann|können|konnte[n]?|könnte[n]?|mag|mögen)$/iu;

// A change of trait takes geworden even when its adjective is identical
// to a participle. Require independent evidence for a delivery, booking
// or notification. A degree adverb favours the adjective interpretation.
function possibleState(action: string, context: string) {
  if (
    /(?:^|\s)(?:sehr|ziemlich|äußerst|besonders|richtig|zunehmend|immer|recht|ungewöhnlich|weniger|mehr|besser|gut|schlecht|schlechter|unglaublich|relativ|erstaunlich|ausgesprochen|international|weithin|völlig|eher|inzwischen so)\s+$/iu.test(
      context,
    )
  )
    return true;
  if (action === "informiert")
    return !/(?:^|\s)(?:über|davon|darüber|von|durch) /iu.test(context);
  if (action === "reserviert")
    return !/\b(?:Zimmer|Tisch|Flug|Reise|Karten?|Sitz(?:platz|plätze)|Tickets?|Platz|Plätze|Termin|Hotel|Unterkunft|Raum|Saal|von|durch)\b/u.test(
      context,
    );
  if (action === "geschickt")
    return !/\b(?:Brief|Briefe|Nachricht|Dokumente?|Antrag|Rechnung|Paket|Unterlagen|Bestätigung|an|per|nach|zum|zur|von|durch)\b/u.test(
      context,
    );
  return (
    /^(?:verschlossen|angeregt|anerkannt|organisiert|aufgehoben|ausgeschlossen|entschieden|gefordert|geladen|entfernt|eingestellt|berufen|verloren|eingezogen|belegt|geschlossen)$/u.test(
      action,
    ) && !/(?:^|\s)(?:von|durch|wegen|seitens) /iu.test(context)
  );
}

// With "Das sind die Pakete die … verschickt wurden" the finite verb
// after the participle belongs to a relative clause. Diagnose the comma
// only if both number and the local pronoun fit. Never borrow sein from
// the main clause, even if a more complex phrase prevents a suggestion.
function relativePassive(
  clause: string,
  part: number,
  word: string,
  start: number,
  offer: Offer,
) {
  const opening = clause.slice(0, part).trimEnd();
  const head =
    /^(?:(?:Das|Es|Dies) (ist|war|wäre|sei|sind|waren|wären|seien)|(?:Ist|War|Wäre|Sei|Sind|Waren|Wären|Seien) (?:es|das|dies)) (?:\p{Ll}+ ){0,3}(der|dieser|ein|derselbe|einziger|die|eine|diese|dieselbe|dieselben|das|dieses|dasselbe)(?: \p{Ll}+){0,3} (\p{Lu}[\p{L}-]+) (die|der|das)(?= |$)/du.exec(
      opening,
    );
  if (!head) return false;
  // Keep the noun and pronoun together so a spacing-only change cannot
  // disappear from the original side of the learner’s comparison.
  const [nounAt, relativeAt] = [head.indices![3]![0], head.indices![4]![0]];
  const plural = /^(sind|waren|wären|seien)$/iu.test(
    head[1] ?? opening.split(" ")[0]!,
  );
  const marker = head[2]!,
    rel = head[4]!;
  const singular =
    rel === "der"
      ? /^(?:der|dieser|ein|derselbe)$/u
      : rel === "das"
        ? /^(?:das|dieses|ein|dasselbe)$/u
        : /^(?:die|eine|diese|dieselbe)$/u;
  if (
    plural
      ? word === "wurden" &&
        rel === "die" &&
        /^(?:die|diese|dieselben)$/u.test(marker)
      : word === "wurde" && singular.test(marker)
  ) {
    // Do not mistake a second article before a subject for a relative pronoun.
    const rest = opening.slice(relativeAt + rel.length);
    if (
      !/^ \p{Lu}/u.test(rest) &&
      !/\b(?:hat|hatten|haben|ist|war|sind|waren|werden|und|oder)\b/u.test(rest)
    )
      offer(
        "dePassiveRelative",
        start + nounAt,
        opening.slice(nounAt, relativeAt + rel.length),
        head[3]! + ", " + rel,
        rel,
      );
  }
  return true;
}

// A comma delimits the local evidence. In "Es kann sein, dass der Brief
// geprüft wird", the finite modal does not govern the embedded passive.
function passive(clause: string, start: number, offer: Offer) {
  const tail =
    /(?:^|\s)(\p{Ll}+)\s+(geworden|wird|wurde|wurden|werden|wirst|werdet)(?:\s+(zu sein|\p{Ll}+))?$/du.exec(
      clause,
    );
  if (!tail) return;
  // Limit the compound reading to recovering a lost item. Neither a
  // simple past passive nor an adverb elsewhere in the clause is edited.
  const recovered = /(?:^| )(wieder gefunden (?:wurde|wurden))$/du.exec(clause);
  if (
    recovered &&
    /(?:^| )(?:Schlüssel|Ausweis|Reisepass|Fahrrad|Geldbeutel|Tasche|Handy|Uhr|Koffer|Brille|Geldbörse|Rucksack) (?:ist|war|sei|wäre|sind|waren|seien|wären) (?:endlich |gestern |später |inzwischen |erst |heute |doch |nun |zum Glück |vor kurzem ){0,3}wieder gefunden /u.test(
      clause,
    )
  ) {
    offer(
      "deRecovered",
      start + recovered.indices![1]![0],
      recovered[1]!,
      "wiedergefunden worden",
    );
    return;
  }
  const [part, form] = [tail.indices![1]![0], tail.indices![2]![0]];
  // "gerissen" may describe a shrewd person. Require the governed phrase
  // for tearing something out of context. Likewise "gerechtfertigt" can
  // be a state, so only consider it with a double-finite modal below.
  const action = tail[1]!;
  if (
    !actions.has(action) &&
    !(
      action === "gerissen" &&
      /aus dem Zusammenhang\s+$/u.test(clause.slice(0, part))
    ) &&
    // Gefasst can mean calm. Limit its verbal reading to a resolution.
    !(
      action === "gefasst" &&
      /\b(?:Beschluss|Beschlüsse|Entschluss|Entschlüsse)\b/u.test(
        clause.slice(0, part),
      ) &&
      /^(?:wurde|wurden)$/u.test(tail[2]!)
    ) &&
    !(action === "gerechtfertigt" && tail[2] !== "geworden")
  )
    return;
  const before = clause.slice(0, part).trim().split(/\s+/u).slice(-12);
  const after = tail[3],
    word = tail[2]!;
  // A second clause cannot borrow the first one's modal. The particle
  // aber can also stand between the subject and participle after sein.
  if (
    before
      .slice(1)
      .some((w) => /^(?:dass|weil|obwohl|wenn|ob|und|oder)$/iu.test(w))
  )
    return;
  if (before.includes("aber") && !before.some((w) => finiteSein.test(w)))
    return;
  // A finite past passive is correct without another auxiliary. Only
  // recommend worden where the same clause already supplies sein or
  // a complete modal or infinitive frame. Do not change tense or mood.
  if (word === "wurden" || word === "wurde") {
    // Resolve a possible missing relative boundary before matching sein.
    if (!after && relativePassive(clause, part, word, start, offer)) return;
    const complete =
      after === "zu sein"
        ? before.some((w) =>
            /^(?:scheint|schien|scheinen|schienen|schienest)$/iu.test(w),
          )
        : after
          ? finiteSein.test(after) ||
            (after === "sein" && before.some((w) => modal.test(w)))
          : before.some((w) => finiteSein.test(w)) &&
            // "dass die Welt ist nicht für dich gemacht wurde" has one
            // finite verb too many. Which one was meant stays open.
            !/^(?:dass|weil|obwohl|wenn|ob|da|nachdem|bevor|damit)$/iu.test(
              before[0] ?? "",
            );
    if (complete) {
      offer("deCompletedPassive", start + form, word, "worden");
      return;
    }
  }
  if (word === "geworden") {
    // Abstain before touching a potentially adjectival reading.
    if (possibleState(action, clause.slice(0, part))) return;
    // Preserve the tense and the reporting mood, including sei/seien
    // and the counterfactual wäre. A modal perfect ends in worden sein.
    const supported = after
      ? finiteSein.test(after) ||
        (after === "sein" && before.some((w) => modal.test(w)))
      : before.some((w) => finiteSein.test(w));
    if (supported) offer("dePassive", start + form, word, "worden");
    return;
  }
  // Only replace an extra *finite* werden. A state passive with sein
  // or an already complete modal perfect is a different construction.
  const auxiliary = before.find((w) => modal.test(w));
  if (
    auxiliary &&
    !after &&
    word !== "werden" &&
    !before.some(
      (w) =>
        finiteSein.test(w) || /^(?:sein|haben|zu|dass|ob|wenn|weil)$/iu.test(w),
    )
  ) {
    offer("deModal", start + form, word, "werden", auxiliary);
  }
}

// A reporting frame and a conjunction are both required. Do not treat
// a free-standing W-question, an alternative headed by wer/was, or a
// directly quoted question as an embedded clause.
// Darlegen can introduce an embedded question in a formal explanation.
const frame =
  /(?:\b(?:wissen|weiß|weißt|wusste|wussten|sagen|sagt|sagte|fragt|fragte|fragen|fragten|gefragt|erklären|erklärt|erklärte|zeigt|zeigen|feststellen|prüfen|klären|darlegen|dargelegt|untersuchen|verstehen|beurteilen|diskutieren|erfahren|Frage|unklar|offen|fraglich|ungewiss|abzuwarten|dahingestellt|geklärt|strittig|umstritten))(?=\s|$)/iu;
const subject =
  /^(?:ich|du|er|sie|es|wir|ihr|man|(?:der|die|das|mein|meine|dein|deine|sein|seine|ihre|unser|unsere|dieser|diese|dieses)\s+(?:\p{Ll}+e(?:n|s|r)?\s+)?\p{Lu}[\p{L}-]+)(?:\s|$)/u;
const finite =
  /^(ob|wann|wo|wohin|woher|weshalb|warum|wie|inwieweit|inwiefern|wie lange) ((\p{Ll}+) (.+))$/du;
// Weak verbs in -eln and -ern (handeln, ändern) can precede a modal too.
const infinitive = /^(?:[a-zäöüß]{2,}e[lr]?n|sein|tun)$/u;
const adverbs =
  /^(?:heute|morgen|gestern|hier|dort|jetzt|noch|schon|wirklich|nicht|wieder|bereits|eigentlich|genau|tatsächlich)$/u;

function embedded(matrix: string, clause: string, start: number, offer: Offer) {
  const match = finite.exec(clause);
  // "Frage 1: Tom, wie kommt das?": a label in front of a colon governs nothing.
  const governor = matrix.split(/[:;]\s+/u).at(-1)!;
  if (!match || !frame.test(governor) || !/^[\p{L} -]+$/u.test(clause)) return;
  // All four captures are mandatory in the finite-verb pattern.
  const cue = match[1]!,
    original = match[2]!,
    verb = match[3]!,
    body = match[4]!;
  const at = start + match.indices![2]![0];
  const words = body.split(" "),
    last = words.at(-1)!;
  if (
    words.length > 12 ||
    words.includes("") ||
    words.some((w) =>
      /^(?:und|oder|denn|aber|als|weil|dass|wenn|ob|damit|sowie|bzw|falls)$/u.test(
        w,
      ),
    )
  )
    return;
  // "wie wirkt sich X auf Y aus" contains a split verb. Keep sich and
  // rejoin the particle only when the complete construction is present.
  if (
    (verb === "wirkt" || verb === "wirken") &&
    /^sich (?:\p{Lu}[\p{L}-]+|(?:der|die|das) \p{Lu}[\p{L}-]+) auf .+ aus$/u.test(
      body,
    )
  ) {
    offer("deEmbedded", at, original, body + verb, cue);
    return;
  }
  // In "lässt sich der Befund erklären" the reflexive pronoun remains
  // before the full noun phrase, and lässt follows the bare infinitive.
  // A personal pronoun would require a separate ordering decision.
  if (
    /^(?:lässt|lassen)$/u.test(verb) &&
    /^sich (?:der|die|das|dieser|diese|dieses) /u.test(body) &&
    subject.test(body.slice(5)) &&
    infinitive.test(last)
  ) {
    offer("deEmbedded", at, original, body + " " + verb, cue);
    return;
  }
  const noun = subject.exec(body);
  if (!noun) return;
  const tail = body.slice(noun[0].length).split(" ").filter(Boolean);
  const have = /^(?:hat|haben|hatte|hatten|hätte|hätten|habe)$/u.test(verb);
  // A modal with a dependent infinitive uses the Ersatzinfinitiv. In a
  // subordinate clause haben precedes the pair instead of following it.
  if (
    have &&
    tail.length >= 2 &&
    /^(?:können|müssen|dürfen|sollen|wollen)$/u.test(last) &&
    infinitive.test(words.at(-2)!)
  ) {
    offer(
      "deCluster",
      at,
      original,
      [...words.slice(0, -2), verb, ...words.slice(-2)].join(" "),
      cue,
    );
    return;
  }
  // A recognizable predicate must close the entire clause. Moving an
  // auxiliary in an incomplete question could make it look like an answer.
  // Wo with sein can ask for a location without an extra predicate.
  // Require a reporting frame (above) and only the complete noun phrase.
  // A direct "Wo ist …?" never enters this branch.
  if (
    cue === "wo" &&
    /^(?:ist|sind|war|waren)$/u.test(verb) &&
    !tail.length &&
    /^(?:der|die|das|mein|meine|dein|deine|unser|unsere|ihr|ihre|sein|seine) (?:\p{Ll}+e(?:n|s|r)? )?\p{Lu}[\p{L}-]+$/u.test(
      body,
    )
  ) {
    offer("deEmbedded", at, original, body + " " + verb, cue);
    return;
  }
  const passiveEnd = actions.has(last);
  const predicative =
    /^(?:offen|geschlossen|möglich|nötig|bereit|fertig|sicher|gültig|wichtig|richtig|zulässig|wahr|erforderlich|notwendig|vergleichbar|ausgefallen|angekommen|abgefahren|gestiegen|gesunken)$/u.test(
      last,
    );
  const simple =
    /^(?:fährt|fahren|kommt|kommen|wohnt|wohnen|beginnt|beginnen|endet|enden|öffnet|schließt|arbeitet|arbeiten|startet|starten|bleibt|bleiben|gilt|gelten)$/u.test(
      verb,
    );
  const supported = simple
    ? tail.every((w) => adverbs.test(w))
    : finiteSein.test(verb)
      ? passiveEnd || predicative
      : have
        ? passiveEnd ||
          /^(?:stattgefunden|gewonnen|verloren|gesagt|getan|begonnen|geendet|geschwiegen|gehandelt|entschieden)$/u.test(
            last,
          )
        : /^(?:wird|wurde|wurden|werden|würde|würden)$/u.test(verb)
          ? passiveEnd || infinitive.test(last)
          : modal.test(verb) && infinitive.test(last);
  if (supported) offer("deEmbedded", at, original, body + " " + verb, cue);
}

// An explicit die + masculine weak noun points to several people. The
// lower-level gender model must not turn it into the singular dem first.
const pluralPeople =
  /^(?:nachbarn|kollegen|studenten|kunden|beteiligten|betroffenen|experten|zeugen|fachleuten|teilnehmern|patienten|journalisten|lieferanten|dozenten|bewerbern|mitarbeitern|beamten|praktikanten|professoren|schülern|lehrern|arbeitern|assistenten|vertretern|partnern|freunden)$/u;
export function markedPlural(article: string, word: string) {
  return article === "die" && pluralPeople.test(word.toLowerCase());
}

// With an unambiguous plural noun, correct the complete mit phrase together.
// The noun list excludes plurals in -s and words with several dative forms.
// A following participial modifier could make den an embedded accusative.
const dativePlurals = new Set(
  "Kinder Geschwister Freunde Gäste Vereine Nachweise Beweise Belege Berichte Ergebnisse Verträge Projekte Anträge Vorschläge Beschlüsse Pläne Briefe Gespräche Dokumente Einwände Mitglieder Fachleute Leute Probleme Städte Länder Betriebe Unternehmensteile Ärzte Kurse Bücher Häuser Räume Themenbereiche Fälle Punkte Wege Beispiele Beamte".split(
    " ",
  ),
);
const markedDatives = new Set(
  "Experten Partnern Vertretern Kindern Schülern Lehrern Freunden Geschwistern Personen Kollegen Ärzten Gästen Bundesländern Ländern Städten Fachleuten Teilnehmern Beweisen Belegen Beispielen Ergebnissen Verträgen Vorschlägen Projekten Schulen Vereinen Gemeinden Nachbarn Betrieben Mitgliedern Mitarbeitern".split(
    " ",
  ),
);
const adjectiveEnd =
  /^(?:älter|jünger|langjährig|gut|best|klein|groß|bekannt|neu|alt|ehemalig|eng|deutsch|europäisch|international|lokal|örtlich|zuständig|erfahren|unabhängig|verfügbar|vorliegend|betroffen|eingeladen|befragt|genannt|vorgeschlagen|genau|folgend|ander|verschieden|weiter|bisherig|betreffend|relevant|interessiert|anwesend)e[n]?$/u;
const dativeEnd =
  /^(?:$|[,:;]| (?:und|oder|aber|zusammen|allein|sprechen|gesprochen|gespielt|gemalt|spielen|gelernt|lernen|getanzt|gerechnet|getroffen|besprochen|diskutiert|geplant|verhandelt|über|in|an|im|am|auf|um|ins|ans|nach|für|vor|aus|von|bei|mit|zu|zum|zur|durch|seit|arbeite|arbeiten|arbeitet|bin|ist|sind|war|waren|kann|können|habe|hat|haben|fahre|fahren|will|wollen|werde|werden|lasse|lässt|mussten|wurde|wurden|ging|gingen|kommen|kommt|kam|kamen)(?= |,|$))/u;

// Check the governing verb and a separate subject before assigning an
// accusative object. "Gestern hat mein Arbeitgeber …" begins with the
// subject instead. Gender variants such as der/das Laptop stay untouched.
function germanDeterminers(clause: string, offer: Offer) {
  for (const match of clause.matchAll(
    /\b(ein|kein|mein|dein|sein|ihr|Ihr|unser) (?:(?:neuen|gültigen|wichtigen|dringenden|ersten|zweiten|nächsten|langfristigen|festen|eigenen|gemeinsamen|weiteren|weitreichenden|falschen|alten|persönlichen|konkreten|vollen|kurzen|aktuellen|guten|anderen|besseren|kostenlosen|deutschen) )?(Termin|Regenschirm|Ausweis|Reisepass|Führerschein|Fahrschein|Koffer|Vertrag|Beruf|Vorschlag|Antrag|Plan|Kurs|Platz|Pass|Brief|Bericht|Beitrag|Schluss|Beschluss|Handlungsspielraum|Standpunkt|Kompromiss|Weg|Tag|Entwurf|Job|Auftrag|Zugang|Arbeitsplatz|Nachweis|Eindruck)(?= |$)/dgu,
  )) {
    const lead = clause.slice(0, match.index);
    const rest = clause.slice(match.index! + match[0].length);
    const article = match[1]!,
      noun = match[2]!;
    if (
      article === "ein" &&
      /(?:^| )(?:sich|uns|euch) auf $/u.test(lead) &&
      /^ (?:einigen|geeinigt)(?=$| )/u.test(rest) &&
      /^(?:Standpunkt|Kompromiss|Tag|Termin|Plan|Entwurf|Weg|Vorschlag|Vertrag)$/u.test(
        noun,
      )
    ) {
      offer("deAccGoal", match.index!, article, "einen");
      continue;
    }
    const subject =
      /(?:^| )(?:[Ii]ch|[Dd]u|[Ee]r|[Ss]ie|[Ww]ir|[Ii]hr|[Mm]an|(?:[Dd]er|[Dd]ie|[Dd]as) (?:Verfasser|Behörde|Stadt|Schule|Arzt|Minister|Firma|Gericht|Gemeinderat|Vorsitzende|Partei|Regierung|Verwaltung|Autor|Ausschuss)) (?:habe|hast|hat|haben|habt|hatte|hatten|brauche|brauchen|braucht|benötige|benötigen|benötigt|zieht|ziehe|ziehen|muss|musst|müssen|müsst|will|wollen|kann|können|möchte|möchten|bekomme|bekommen|bekommt|suche|suchen|sucht) $/u;
    // Counterfactual hätte … gewählt has the same accusative object
    // as the perfect. Preserve the mood and every modifying word.
    const inverted =
      /(?:^| )(?:[Hh]abe|[Hh]ast|[Hh]at|[Hh]aben|[Hh]atte|[Hh]atten|[Hh]ätte|[Hh]ättest|[Hh]ätten|[Kk]ann|[Kk]annst|[Kk]önnen|[Mm]uss|[Mm]üssen|[Bb]rauche|[Bb]rauchen|[Bb]raucht|[Mm]öchte|[Mm]öchten) (?:ich|du|er|sie|wir|Sie|man|die (?:Vorsitzende|Regierung|Behörde|Schule|Stadt|Firma)) $/u;
    const frame = lead.replace(
      /(?:(?:immer noch|noch|schon|bereits|gestern|heute|dringend|leider|schließlich|endlich|mir|dir|ihm|ihnen|uns|für die Reise|für den Urlaub|für den Kurs|auf jeden Fall|offenbar|bisher|bislang|bald|nun|auch) ){1,4}$/u,
      "",
    );
    if (!subject.test(frame) && !inverted.test(frame)) continue;
    // A modal can introduce a predicate nominative. Require the lexical
    // verb in that case, just as when haben forms the perfect tense.
    if (
      !/\b(?:brauche|brauchen|braucht|benötige|benötigen|benötigt|zieht|ziehe|ziehen|bekomme|bekommen|bekommt|suche|suchen|sucht) /iu.test(
        frame,
      ) &&
      !/^(?: [\p{L}-]+){0,7} (?:bekommen|finden|gefunden|suchen|gesucht|vereinbart|vereinbaren|unterschrieben|unterschreiben|beantragt|beantragen|gekauft|kaufen|buchen|gebucht|verloren|verlieren|leihen|ausleihen|geliehen|ausgeliehen|mitbringen|mitgebracht|zeigen|gezeigt|vorlegen|vorgelegt|machen|gemacht|überschätzt|unterschätzt|erhalten|geschrieben|schreiben|erstellen|erstellt|gewählt|eingereicht|einreichen|gestellt|stellen|geschickt|schicken|gelesen|lesen|vorgeschlagen|genutzt|nutzen|erweitert|einschränken|eingeschränkt|erzielt|gezogen|bestellt|bestellen)(?= |$)/u.test(
        rest,
      )
    )
      continue;
    offer("deAccObject", match.index!, article, article + "en", noun);
  }

  // A singular example or case governed by aus takes dative. Check
  // the existing adjective ending before modifying the determiner.
  for (const m of clause.matchAll(
    /\b([Aa]us) (ein|kein|mein|dein|sein|ihr|unser) (?:einzigen|einzelnen|isolierten|konkreten|typischen|früheren|anderen|aktuellen|vergangenen|einfachen) (?:Beispiel|Fall|Vorfall|Versuch|Bericht|Dokument|Ereignis|Ergebnis|Verfahren|Gespräch|Vortrag|Vergleich|Experiment|Urteil)(?=$| )/dgu,
  ))
    offer("deDatFrame", m.indices![2]![0], m[2]!, m[2]! + "em", m[1]);
  // Include a fundamental misunderstanding with the same dative evidence.
  // With two-way prepositions a direction cannot be inferred merely
  // from auf or in. Require a known governing phrase and matching noun.
  for (const match of clause.matchAll(
    /\b(beruht auf|beruhte auf|beruhen auf|basiert auf|basierte auf|basieren auf|steht in|stand in|stehen in) (ein|kein|mein|dein|sein|ihr|unser) (?:(?:methodischen|systematischen|auffälligen|einfachen|offenen|offensichtlichen|grundlegenden|grundsätzlichen|direkten|klaren|scheinbaren|deutlichen|einzigen|erheblichen|logischen|schweren|engen|kleinen|großen) )?(Fehler|Irrtum|Missverständnis|Bericht|Gutachten|Modell|Vergleich|Prinzip|Widerspruch|Zusammenhang|Gegensatz)(?= |$)/dgu,
  )) {
    const cue = match[1]!,
      det = match[2]!,
      noun = match[3]!;
    if (
      cue.endsWith(" in") !==
      /^(?:Widerspruch|Zusammenhang|Gegensatz)$/u.test(noun)
    )
      continue;
    offer("deDatFrame", match.indices![2]![0], det, det + "em", cue);
  }
  // An existing genitive noun ending gives independent evidence for
  // the article. Leave "trotz allem" and dative variants as written.
  for (const match of clause.matchAll(
    /\b[Tt]rotz (ein|kein|mein|dein|sein|ihr|unser) (?:(?:erheblichen|hohen|großen|deutlichen|geringen|offensichtlichen|gewissen|erkennbaren|bestehenden|schweren|einzigen|klaren|rechtlichen|erhöhten|beträchtlichen|bekannten|früheren|unvorhergesehenen) )?(?:Risikos|Fehlers|Unfalls|Problems|Erfolgs|Mangels|Verbots|Verlusts|Widerspruchs|Einwands|Hindernisses|Rückschlags|Hinweises|Versprechens|Irrtums|Konflikts|Ausfalls)(?= |$)/dgu,
  ))
    offer(
      "deGenitiveAfterTrotz",
      match.indices![1]![0],
      match[1]!,
      match[1]! + "es",
    );

  // Million and Milliarde are count nouns. A hyphenated compound such
  // as "Zwei-Millionen-Projekt" is outside this rule.
  for (const match of clause.matchAll(
    /(?:^| )(?:[Zz]wei|[Dd]rei|[Vv]ier|[Ff]ünf|[Ss]echs|[Ss]ieben|[Aa]cht|[Nn]eun|[Zz]ehn|[Ee]lf|[Zz]wölf|[Ff]ünfzehn|[Zz]wanzig|[Dd]reißig|[Ff]ünfzig|[Hh]undert|[2-9]|[1-9]\d{1,2}) (Million|Milliarde)(?= |$)/dgu,
  )) {
    const value = match[1]!;
    offer(
      "deLargeNumber",
      match.indices![1]![0],
      value,
      value === "Million" ? "Millionen" : "Milliarden",
      value,
    );
  }
}

// An explicit reflexive verb settles the role of mit. Restrict its
// complement to unambiguous plural terms and a complete phrase so that
// singular die and articles inside a participial modifier are left alone.
function discussionDative(sentence: string) {
  const m =
    // Distinguish a degree adverb before mit from the adjective governed by the plural article.
    // The genitive complement of Folgen or Auswirkungen stays outside the dative edit.
    /(?:^| )(?:(?:befasse|befasst|befasste|befassten|befassen) )?(?:uns|euch|mich|dich|sich) (?:(?:erneut|noch|genauer|wieder|auch|intensiv|ausführlich|zunächst|jetzt|erst|später|weiterhin|heute|bereits|zu wenig|zu selten|zu spät|zu lange|kaum) ){0,3}mit (die ((?:langfristig|kurzfristig|möglich|aktuell|neu|bisherig|wesentlich|wichtig|offen|vorliegend|wirtschaftlich|politisch|sozial|negativ|positiv|bekannt|künftig|finanziell)e[n]? )?(Folgen|Auswirkungen|Kosten|Risiken|Fragen|Änderungen|Maßnahmen|Unterlagen|Informationen|Entscheidungen|Zahlen|Daten|Bedingungen|Anforderungen|Probleme|Ergebnisse|Vorschläge|Argumente|Berichte|Pläne|Einwände|Beschlüsse))(?: (?:der (?:geplanten |neuen |vorgeschlagenen |beschlossenen )?(?:Reform|Regelung|Entscheidung|Maßnahme|Änderung|Schließung|Krise|Entwicklung|Gesetze|Maßnahmen|Änderungen)|des (?:geplanten |neuen |vorgeschlagenen |beschlossenen )?(?:Gesetzes|Projekts|Vorhabens|Plans|Vorschlags|Verfahrens|Beschlusses)))?( befassen| befasst)?$/du.exec(
      sentence,
    );
  // With no final verb, require an explicit form of befassen before the reflexive pronoun.
  if (!m || (!m[4] && !/^ ?befass/u.test(m[0]))) return;
  // Apply adjective and noun endings in a single span. Never add two n endings.
  const adjective = m[2]?.trimEnd();
  const modifier = adjective ? adjective.replace(/en?$/u, "en") + " " : "";
  const noun = m[3]!,
    dative = noun.endsWith("n") ? noun : noun + "n";
  return {
    at: m.indices![1]![0],
    old: m[1]!,
    replacement: "den " + modifier + dative,
  };
}

function governedCases(sentence: string, offer: Offer) {
  // Use one complete mit group so overlapping article and noun fixes
  // have to agree with the same replacement.
  const topic = discussionDative(sentence);
  if (topic) offer("deMitPlural", topic.at, topic.old, topic.replacement);
  // Restrict object and quantity edits to the same local clause.
  germanDeterminers(sentence, offer);
  for (const m of sentence.matchAll(
    /(?:^| )[Mm]it ((den|meine[n]?|deine[n]?|seine[n]?|ihre[n]?|unsere[n]?|eure[n]?|diese[n]?|keine[n]?|mehreren|allen)(?: (\p{Ll}+))? (\p{Lu}\p{Ll}+))(?= |$)/dgu,
  )) {
    const [, phrase, det, adj, noun] = m;
    if (!phrase || !det || !noun || (adj && !adjectiveEnd.test(adj))) continue;
    if (!dativeEnd.test(sentence.slice(m.indices![1]![1]))) continue;
    // In "sie sind mit meine besten Freunde" mit can mean "among".
    // A journey or activity with friends still takes its ordinary dative.
    if (
      adj === "besten" &&
      /(?:^| )(?:sind|seid|waren|wart)(?: (?:auch|weiterhin|immer|noch|heute|eindeutig|wohl|sicher|damals|zweifellos)){0,4}$/u.test(
        sentence.slice(0, m.index).trim(),
      ) &&
      /^(?:,|$)/u.test(sentence.slice(m.indices![1]![1]))
    )
      continue;
    // Already marked weak nouns can be singular. Only an independent
    // plural determiner licenses an adjective change beside them.
    const addN = dativePlurals.has(noun);
    if (
      !addN &&
      !(markedDatives.has(noun) && /^(?:mehreren|allen)$/u.test(det))
    )
      continue;
    const target = [
      det.endsWith("n") ? det : det + "n",
      adj && (adj.endsWith("n") ? adj : adj + "n"),
      addN ? noun + "n" : noun,
    ]
      .filter(Boolean)
      .join(" ");
    offer("deMitPlural", m.indices![1]![0], phrase, target);
  }
  // An article with a *masculine* head after für. A dative complement
  // inside a participial attribute has a different head and is excluded.
  for (const m of sentence.matchAll(
    /(?:^| )[Ff]ür (einem) (?:kurzen|langen|längeren|weiteren|wichtigen|neuen|anderen|einzigen|nächsten|zweiten|ersten|besonderen|eigenen) (?:Aufenthalt|Besuch|Kurs|Termin|Urlaub|Antrag|Plan|Ausflug|Auftrag|Beruf|Monat|Tag|Moment|Zeitraum|Abend|Versuch|Zweck|Neuanfang)(?=$| (?:in|bei|mit|am|an|auf|für|oder|und|habe|hat|hatte|hätte|fehlt|fehlen|brauche|brauchen|braucht|reicht|reichen|wäre|ist|sind|bleibt|geht|genügt|müssen|muss|wurde|bietet|meldet|entschied|entscheiden)\b)/dgu,
  ))
    offer("deFuer", m.indices![1]![0], "einem", "einen");

  // Ungeachtet der with a plural reference requires weak -en. Keep the
  // original perspective and any modifying adverbs in the source.
  for (const m of sentence.matchAll(
    /(?:^| )[Uu]ngeachtet der (?:(?:wiederholt|zuvor|häufig|bereits|damals|früher|öffentlich|mehrfach|zuletzt|erneut) ){0,2}(geäußerte|vorgebrachte|genannte|erhobene|dargelegte|bekannte|angeführte|bestehende) (?:Bedenken|Einwände|Zweifel|Vorbehalte|Risiken|Warnungen|Kritikpunkte|Argumente|Schwierigkeiten)(?= |$)/dgu,
  ))
    offer("deGenitive", m.indices![1]![0], m[1]!, m[1]! + "n");
}

// The auxiliary has to be present in this clause. A future lexical modal
// such as "sie wird es müssen" gives no evidence for a passive.
function modalOrder(clause: string, start: number, offer: Offer) {
  const m =
    /(?:^| )(?:hätte|hätten|hat|haben|hatte|hatten|habe|hättest|hättet) (?:\p{L}+ ){0,6}(\p{Ll}+) ((müssen|dürfen|können|sollen) werden)$/du.exec(
      clause,
    );
  if (
    !m ||
    !(
      actions.has(m[1]!) ||
      /^(?:eingeräumt|vermieden|gesichert|veranlasst|erledigt|geklärt|vorgenommen|gewonnen|bezweifelt|beantragt|aufgeklärt|überprüft)$/u.test(
        m[1]!,
      )
    )
  )
    return;
  offer(
    "dePassiveOrder",
    start + m.indices![2]![0],
    m[2]!,
    "werden " + m[3],
    m[3],
  );
}

// The location is licensed only by an explicit wohnen/leben frame.
// An adjective takes the dative ending too. A directional verb such as
// ziehen or a separate infinitive has no such licence.
// A bounded duration can intervene without turning a place into a destination.
const residence =
  /\b(wohn(?:e|st|t|en|te|ten|test|tet)|leb(?:e|st|t|en|te|ten|test|tet)) (?:(?:ich|wir|er|sie|du|ihr|(?:meine?|deine?|seine?|ihre?|unsere?|die|das|der) \p{Lu}[\p{L}-]+) )?(?:(?:jetzt|nun|noch|schon|heute|derzeit|allein|inzwischen|wieder|immer|damals) ){0,3}(?:seit (?:dem (?:Sommer|Frühjahr|Herbst|Winter|Umzug|Studium)|(?:zwei|drei|vier|fünf|sechs|sieben|vielen|einigen|mehreren|wenigen|[1-9]\d?) (?:Monaten|Wochen|Jahren)|einem Jahr|einer Woche|Jahren|Kurzem|Langem) )?in ((eine|meine|deine|seine|ihre|unsere|eure|keine) ((?:klein|groß|alt|neu|ruhig|schön|gemütlich|modern|hell|dunkl|zentral|ländlich|benachbart|eigen|geräumig|bezahlbar|teuer|teur|günstig|privat|gemeinsam|ander|abgelegen|fremd|nah|weit|international|europäisch|möbliert|eng|deutsch|wunderbar|lebendig)e)n?) (Wohnung|Stadt|Straße|Gemeinde|Region|Gegend|Unterkunft|Wohngemeinschaft|Siedlung|Nachbarschaft|Familie|WG|Großstadt|Kleinstadt)(?=$| (?:am|an|in|im|mit|bei|neben|auf|über|hinter|nahe|und|seit|von|aus|zusammen|allein)\b)/dgu;
function complements(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(residence)) {
    const use = m[1]!,
      raw = m[2]!,
      target = m[3] + "r " + m[4] + "n";
    offer("dePlace", m.indices![2]![0], raw, target, use);
  }
  // Leave participial modifiers and relative pronouns alone. In "mit die
  // Nachbarn betreffenden Fragen" it is Fragen that depends on mit.
  for (const m of sentence.matchAll(
    /(?:^|[\s,])[Mm]it (die) (\p{Lu}\p{L}+)(?=[,;:]|$| (?:über|abgestimmt|zusammen|gesprochen|gesprecht|erörtert|verhandelt|Kontakt|am|in|an|nach|vor|auf|für|aus|zu|besprochen|ausführlich|im|und|getroffen|diskutiert|arbeitet|sprechen|gearbeitet|unterhalten|telefoniert|vereinbart|durchgeführt|geplant|beraten|abgeschlossen|befasst|ausgetauscht|gelernt|gelesen|von)\b)/dgu,
  )) {
    if (markedPlural(m[1]!, m[2]!))
      offer("dePeople", m.indices![1]![0], "die", "den");
  }
}

// Require a finite auxiliary and an explicit end of the verb group.
// Do not change infinitives before a modal ("ankommen können").
function linkedVerbs(clause: string, start: number, offer: Offer) {
  const m =
    /\b(gesprecht|ankommen)(?: (ist|sind|war|waren|bin|bist|seid|hat|haben|habe|hatte|hatten))?$/du.exec(
      clause,
    );
  if (m) {
    const before = clause.slice(0, m.index).trim().split(/\s+/u).slice(-12);
    const arriving = m[1] === "ankommen";
    const aux = arriving
      ? finiteSein
      : /^(?:habe|hast|hat|haben|habt|hatte|hatten)$/iu;
    const anchored = m[2] ? aux.test(m[2]) : before.some((w) => aux.test(w));
    // A valid infinitive phrase after sein is possible with a colon, a
    // conjunction, or a lexical predicate. Restrict arrival to time/place.
    const event =
      !arriving ||
      /(?:noch nicht|endlich|bereits|gestern|heute|zu spät|pünktlich|am (?:Bahnhof|Flughafen)|in \p{Lu}[\p{L}-]+|angekündigt|gerade|schon|nie|spät|rechtzeitig) $/u.test(
        clause.slice(0, m.index),
      );
    if (
      anchored &&
      event &&
      before.length &&
      !before.some(
        (w) => modal.test(w) || /^(?:zu|würde|werden|und|oder)$/u.test(w),
      )
    ) {
      const part = arriving ? "angekommen" : "gesprochen";
      offer("dePart", start + m.indices![1]![0], m[1]!, part, part);
    }
  }
  // The subject is unambiguously plural in this waiting construction,
  // unlike inverted sentences with a singular subject and plural object.
  const waiting =
    /^(hat|hatte) ((?:die|meine|unsere|seine|ihre|deine) (?:Freunde|Kollegen|Nachbarn|Eltern|Gäste|Kinder|Studierenden|Mitarbeiter|Leute)) (?:(?:schon|lange|bereits|noch|dort|hier|geduldig|gestern) ){0,4}(?:auf (?:mich|ihn|sie|euch|uns|dich) )?gewartet$/du.exec(
      clause,
    );
  if (waiting)
    offer(
      "deFriends",
      start,
      waiting[1]!,
      waiting[1] === "hat" ? "haben" : "hatten",
      waiting[2],
    );
  // In formal writing weil introduces the clause. Preserve the subject,
  // participle, object, negation and time while moving the existing auxiliary.
  const reason =
    /^weil (?:ich|du|er|sie|wir|ihr|man) ((habe|hast|hat|haben|habt|hatte|hattest|hatten|hattet) ((?:den|die|das|mein(?:e|en)?|dein(?:e|en)?|sein(?:e|en)?|ihr(?:e|en)?|unser(?:e|en)?|ein(?:e|en)?) (?:\p{Ll}+ )?\p{Lu}[\p{L}-]+ (?:(?:schon|nicht|noch|selbst|falsch|bereits|leider|erst|vorher) ){0,3}(\p{Ll}+)))$/du.exec(
      clause,
    );
  if (
    reason &&
    (actions.has(reason[4]!) ||
      /^(?:verpasst|bemerkt|gesichert|verwechselt|gefunden|übersehen|verloren|verlegt|gekannt|gelesen|getan)$/u.test(
        reason[4]!,
      ))
  ) {
    offer(
      "deReason",
      start + reason.indices![1]![0],
      reason[1]!,
      reason[3] + " " + reason[2],
      reason[2],
    );
  }
}

// The verb of the opening clause is already final. Move only a matching
// main-clause pair. Direct speech and a parenthetical comma are excluded.
function afterOpening(sentence: string, offer: Offer) {
  // With erst als the whole preceding time clause fills position one.
  // Change only the order of the finite verb and its local pronoun.
  const m =
    // The subject follows the finite verb after a complete time or concession clause, including past wins and losses.
    /^(Obwohl|Obgleich|Nachdem|Obschon|Sobald|Erst als|Als|Während|Solange|Bevor) [^,:;]{1,125} (?:hatte|hatten|hat|haben|war|waren|ist|sind|dauerten?|vorlag|vorlagen|kam|kamen|wurde|wurden|musste|mussten), ((wir|sie|er|ich) (erreichten?|verzichteten?|kamen|kam|gingen|ging|entschied|entschieden|erkannten|erkannte|bemerkten|bemerkte|blieben|blieb|fuhren|fuhr|fanden|fand|konnten|konnte|schrieben|schrieb|nahmen|nahm|schafften|schaffte|meldeten|meldete|verloren|verlor|gewannen|gewann|spielten|spielte|verpassten|verpasste|trafen|traf))(?= |$)/du.exec(
      sentence,
    );
  if (!m) return;
  const plural = m[4]!.endsWith("en");
  if (m[3] !== "sie" && (m[3] === "wir") !== plural) return;
  offer("deInitial", m.indices![2]![0], m[2]!, m[4] + " " + m[3], m[1]);
}

// Distinguish the governed topic from an independent place. An adjunct
// such as "an der Universität" remains possible beside a separate für.
function germanLinks(sentence: string, offer: Offer) {
  const interest =
    /\binteressier(?:e|st|t|en) (?:mich|dich|sich|uns|euch) (?:schon lange |(?:schon )?seit (?:Jahren|Monaten|Wochen|Langem) |besonders |sehr |immer mehr )(an) (?=(?:(?:die|das|den) (?:Geschichte|Entwicklung|Politik|Kunst|Literatur|Kultur|Musik|Sprache|Forschung|Thema|Bereich|Technik|Architektur)|(?:moderne|klassische|zeitgenössische) (?:Architektur|Musik|Kunst|Literatur))(?: |$))/du.exec(
      sentence,
    );
  if (interest && !/\bfür\b/u.test(sentence))
    offer("deInterest", interest.indices![1]![0], "an", "für");

  // A waiting preposition immediately before an infinitive clause has no
  // nominal object. Preserve the full infinitive and the original addressee.
  const forward =
    /\bfreu(?:e|st|t|en|te|ten) (?:mich|dich|sich|uns|euch) (auf)(?=, [^,;:]{1,140}(?: zu \p{Ll}+| (?:wieder|kennen|mit|an|ab|ein|aus|zurück)zu\p{Ll}+)n$)/du.exec(
      sentence,
    );
  if (forward) offer("deForward", forward.indices![1]![0], "auf", "darauf");
  // Ein Akkusativpronomen gehoert zum folgenden zu-Infinitiv.
  const forwardMissingComma =
    /^(?:Ich|Wir|Du|Er|Sie) freu(?:e|en|st|t) (?:mich|uns|dich|sich) (auf) (?:dich|euch|ihn|sie|uns|mich) (?:wiederzusehen|kennenzulernen|zu besuchen|zu treffen|zu sehen)$/du.exec(
      sentence,
    );
  if (forwardMissingComma)
    offer("deForward", forwardMissingComma.indices![1]![0], "auf", "darauf,");
  const visit =
    /\bin ((sein|ihr|mein|dein|unser)en (?:neuen|alten|eigenen|kleinen|großen|schönen)) (?:Wohnung|Unterkunft|Stadt|Gemeinde|Schule|Klinik) (?:zu )?besuchen$/du.exec(
      sentence,
    );
  if (visit)
    offer(
      "deVisit",
      visit.indices![1]![0],
      visit[1]!,
      visit[1]!.replace("en ", "er "),
    );

  // Match one overt owner. Never guess whether dessen refers to another
  // person inside a genitive, as in "die Schwester des Arztes, dessen …".
  // The head determines deren, regardless of the following work or course.
  const relative =
    /^(?:Die|Eine|Meine|Seine|Ihre|Unsere) (Autorin|Lehrerin|Ärztin|Frau|Professorin|Wissenschaftlerin|Forscherin|Journalistin|Dozentin|Kollegin|Nachbarin|Studentin|Schriftstellerin|Direktorin|Journalisten|Schülerinnen|Studierenden|Lehrerinnen|Mitarbeiterinnen|Experten|Autoren|Kollegen), (dessen) (?=(?:Buch|Bericht|Artikel|Arbeit|Forschung|Vorschlag|Beitrag|Rat|Idee|These|Vortrag|Projekt|Studie|Empfehlung|Stimme|Hinweis|Ergebnisse|Aufsatz|Aufsätze|Untersuchung|Untersuchungen|Unterricht|Entwurf|Leistung|Bücher|Antwort|Vorlesung|Veröffentlichung|Erklärung|Analyse|Rede|Roman|Gedicht|Entdeckung) [^,:;]{1,100}, )/du.exec(
      sentence,
    );
  if (relative)
    offer(
      "deRelative",
      relative.indices![2]![0],
      "dessen",
      "deren",
      relative[1],
    );

  // Require a genuine infinitive. With ohne followed by a nominal object,
  // a finite clause, a separable verb or another modal the word order differs.
  const absent =
    /, ohne (?:die|das|den|meine|seine|ihre|unsere) (?:\p{Ll}+ )?\p{Lu}[\p{L}-]+ (?:(?:zuvor|vorher|davon|ausreichend|rechtzeitig|schriftlich|eingehend|genau|vollständig|darüber|sorgfältig|ausdrücklich) ){0,2}(informieren|fragen|benachrichtigen|prüfen|erwähnen|beachten|beantworten|erklären|bezahlen|berücksichtigen|unterrichten|verständigen|lesen|konsultieren|überprüfen|vergleichen|untersuchen|verstehen|besprechen|kontaktieren|hören|veröffentlichen|zitieren|nennen|begründen|ändern)$/du.exec(
      sentence,
    );
  if (absent)
    offer("deWithout", absent.indices![1]![0], absent[1]!, "zu " + absent[1]);
  const earlier =
    /\b(?:behauptet|behauptete|behaupteten|bestritt|bestreitet|bestritten|versicherte|versichert|gab zu|gaben zu|gab an|gaben an|behaupten|glaubte|erklärte), (?!(?:dass|ob|weil|wenn|wie|als|was|wer|wann|wo) )(?:[\p{L}-]+ ){1,9}(?:geprüft|erfüllt|gesehen|gelesen|gehört|übersehen|gewusst|vergessen|verstanden|veröffentlicht|erhalten|verloren|gesagt|getan|überprüft|kenntlich gemacht|genommen|geschrieben|berechnet|gekannt|gebilligt|bemerkt|abgelehnt|bestätigt|eingereicht) (haben)$/du.exec(
      sentence,
    );
  if (earlier) offer("deEarlier", earlier.indices![1]![0], "haben", "zu haben");
}

// A complete bounded subject must be present. Do not select the noun
// nearest the verb across a relative clause or a participial attribute.
function germanHeads(sentence: string, offer: Offer) {
  // Von markiert die nachgestellte Dativgruppe; sie ist nicht das Subjekt.
  const owner =
    /^(Die (?:Mutter|Frau|Lehrerin|Schwester)|Der (?:Vater|Mann|Lehrer|Bruder)) von (?:zwei|drei|vier|fünf|mehreren|vielen) (?:Kindern|Schülern|Studierenden|Söhnen|Töchtern|Menschen|Personen|Freunden) (arbeiten|wohnen|lernen|warten|kommen|leben) (?:heute|morgen|jetzt|hier|dort|zu Hause|seit Jahren)$/du.exec(
      sentence,
    );
  if (owner)
    offer(
      "deHead",
      owner.indices![2]![0],
      owner[2]!,
      owner[2]!.slice(0, -2) +
        (/^(?:arbeit|wart)$/u.test(owner[2]!.slice(0, -2)) ? "et" : "t"),
      owner[1],
    );

  const time =
    /\bwie viel (Zeit|Geld|Platz|Raum|Energie|Personal|Material) (?:(?:uns|dir|mir|ihnen|euch|dafür|noch|insgesamt|tatsächlich|wirklich|derzeit) ){0,3}zur Verfügung (stehen)$/du.exec(
      sentence,
    );
  if (time) offer("deHead", time.indices![2]![0], "stehen", "steht", time[1]);
  const comparison =
    /^Je länger (?:die|der|das) (Prüfung|Untersuchung|Analyse|Beratung|Verhandlung|Diskussion|Debatte|Besprechung|Verfahren|Gespräch|Prozess|Sitzung|Suche|Reise) (dauern|dauert), (?:desto|umso) (?:schwieriger|einfacher|teurer|kritischer|komplizierter|wichtiger|dringender|wahrscheinlicher|unwahrscheinlicher|schwerer) (es wird|wird es)(?=$|[, ])/du.exec(
      sentence,
    );
  if (comparison) {
    offer(
      "deHead",
      comparison.indices![2]![0],
      comparison[2]!,
      "dauert",
      comparison[1],
    );
    offer("deDegree", comparison.indices![3]![0], comparison[3]!, "wird es");
  }
  // Keep the modal, its reporting force and its tense. Only the singular
  // outer head determines agreement, irrespective of the intervening names.
  const scope =
    /^Die (Bedeutung|Tragweite|Auswirkung|Relevanz|Wirksamkeit|Zuverlässigkeit|Zahl|Gültigkeit|Qualität|Genauigkeit|Aussagekraft) der von (?:\p{Lu}\p{Ll}+|(?:dem|der|den) \p{Lu}[\p{L}-]+) \p{Ll}+en \p{Lu}[\p{L}-]+ (dürften|könnten|müssten|sollten|würden) (?=[^,:;]{1,98}(?:sein|werden|bleiben|haben)$)/du.exec(
      sentence,
    );
  if (scope)
    offer(
      "deHead",
      scope.indices![2]![0],
      scope[2]!,
      scope[2]!.slice(0, -1),
      scope[1],
    );
  const rel =
    /^Die (Urkunde|Methode|Aussage|Annahme|Idee|Lösung|Entscheidung|Studie|These|Vermutung|Theorie|Anträge|Angaben|Berichte|Belege|Dokumente|Einwände|Studien|Ergebnisse|Daten), deren [^,:;]{2,100}, (erwies|erwiesen) sich (?:schließlich |später |letztlich |jedoch )?als /du.exec(
      sentence,
    );
  if (rel) {
    const plural =
      /^(?:Anträge|Angaben|Berichte|Belege|Dokumente|Einwände|Studien|Ergebnisse|Daten)$/u.test(
        rel[1]!,
      );
    offer(
      "deHead",
      rel.indices![2]![0],
      rel[2]!,
      plural ? "erwiesen" : "erwies",
      rel[1],
    );
  }
  const lack =
    /^Für (?:diese|seine|ihre|unsere|die) (?:These|Behauptung|Annahme|Schlussfolgerung|Vermutung|Theorie|Aussage|Darstellung|Hypothese) (fehlte|fehlt) (?:(?:bisher|bislang|jedoch|allerdings|noch|damals) ){0,2}die (Belege|Beweise|Daten|Quellen|Nachweise|Argumente|Grundlagen)$/du.exec(
      sentence,
    );
  if (lack)
    offer(
      "deHead",
      lack.indices![1]![0],
      lack[1]!,
      lack[1] === "fehlte" ? "fehlten" : "fehlen",
      lack[2],
    );
}

export function reviewGermanAuxiliaries(sentence: string, offer: Offer) {
  // A sentence-initial clause governs inversion only in the main clause.
  afterOpening(sentence, offer);
  // Review cross-clause links before splitting at a comma.
  germanLinks(sentence, offer);
  germanHeads(sentence, offer);
  // These dependencies must be examined before a comma splits the draft.
  // The reporting verb can be on the other side of a comma.
  reportedAndGovernedGerman(sentence, offer);
  // Read the complete indirect question before splitting at a comma.
  germanTransferFrames(sentence, offer);
  germanClauses(sentence, offer);
  extendedGermanClauses(sentence, offer);
  // Work at original offsets so punctuation around a relative clause and
  // repeated spellings in neighbouring sentences stay exactly as supplied.
  for (const m of sentence.matchAll(/[^,:]+/gu)) {
    const clause = m[0].trim();
    if (!clause) continue;
    const start = m.index! + m[0].indexOf(clause);
    // Each new edit stays within the current clause of the original draft.
    complements(clause, (rule, at, raw, target, cue) =>
      offer(rule, start + at, raw, target, cue),
    );
    // Case and modal checks use only the words in the same clause.
    governedCases(clause, (rule, at, raw, target, cue) =>
      offer(rule, start + at, raw, target, cue),
    );
    modalOrder(clause, start, offer);
    linkedVerbs(clause, start, offer);
    passive(clause, start, offer);
    if (m.index! > 0 && sentence[m.index! - 1] === ",")
      embedded(sentence.slice(0, m.index! - 1).trimEnd(), clause, start, offer);
  }
}

// These combinations have more than one defensible repair. A targeted
// question keeps both readings available and must pre-empt word-level
// corrections. Only complete local verb groups trigger these prompts.
// Short alternatives are isolated in the renderer. Avoid separate quote
// characters that WebKit could strand above a wrapped Latin example.
export function germanReadingQuestion(
  text: string,
  support: "fa" | "en" | "de",
) {
  if (text.length > 2400) return;
  // Bei Prüfungen ist die gemeinte Tätigkeit entscheidend: schreiben oder
  // ablegen. Das Partizip von sitzen ist hier keine sichere Korrektur.
  if (examSittingContext(text))
    return {
      de: "Meinst du das Ablegen einer Prüfung? Dann passt eine Prüfung ablegen (abgelegt). Für eine schriftliche Prüfung ist eine Prüfung schreiben (geschrieben) üblich. Gesessen gehört zu sitzen und bezeichnet hier nicht das Ablegen einer Prüfung.",
      en: "Do you mean taking an exam? Use eine Prüfung ablegen (abgelegt), or eine Prüfung schreiben (geschrieben) for a written exam. Gesessen is the participle of sitzen, not taking an exam.",
      fa: "آیا منظورت شرکت در امتحان است؟ در این صورت eine Prüfung ablegen (abgelegt) مناسب است و برای امتحان کتبی eine Prüfung schreiben (geschrieben). واژهٔ gesessen مربوط به نشستن است، نه شرکت در امتحان.",
    }[support];
  // Theme ist als Fachwort für eine grafische Gestaltung korrekt. Nur bei
  // einem unklaren Themenbezug fragen; technische Kontexte bleiben unberührt.
  if (
    /\b(?:ein|kein|mein|dein|sein|ihr|unser|das) (?:interessante[s]?|spannende[s]?|wichtige[s]?|relevante[s]?) Theme\b/u.test(
      text,
    ) &&
    !/\b(?:Software|Website|Webseite|WordPress|App|Design|Layout|Oberfläche|Editor|Blog|Plugin|Farbschema|installier\p{L}*|aktivier\p{L}*)\b/iu.test(
      text,
    )
  )
    return {
      de: "Meinst du ein Gesprächsthema oder eine grafische Gestaltung? Für einen Inhalt heißt es ein interessantes Thema. Theme kann ein Fachwort für eine grafische Vorlage sein.",
      en: "Do you mean a discussion topic or a visual design? For a topic, use ein interessantes Thema. Theme can be a technical term for a visual template.",
      fa: "منظورت موضوع گفتگو است یا قالب ظاهری؟ برای موضوع از ein interessantes Thema استفاده کن. واژهٔ Theme می‌تواند اصطلاح فنی قالب ظاهری باشد.",
    }[support];
  // Ein schwaches Nomen nach "den" kann als fehlerhafter Singular oder
  // fehlerhafter Dativ Plural gemeint sein. Keine Anzahl erraten.
  const weakHelpNumber =
    /^(?:Ich helfe|Du hilfst|Er hilft|Sie hilft|Wir helfen|Ihr helft|Sie helfen) (?:heute |gerade |schon )?den (Kollege|Student|Kunde|Patient|Junge|Experte|Zeuge)[.!?]?$/u.exec(
      text,
    ) ??
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:gestern |heute |schon |damals |kürzlich )?den (Kollege|Student|Kunde|Patient|Junge|Experte|Zeuge) geholfen[.!?]?$/u.exec(
      text,
    );
  if (weakHelpNumber) {
    const noun = weakHelpNumber[1]!;
    const changed = noun + (/e$/u.test(noun) ? "n" : "en");
    return {
      en:
        "Do you mean one person or several? Helping takes the dative: dem " +
        changed +
        " (one), den " +
        changed +
        " (several).",
      de:
        "Meinst du eine Person oder mehrere? Helfen verlangt den Dativ: dem " +
        changed +
        " (eine Person), den " +
        changed +
        " (mehrere).",
      fa:
        "منظورت یک نفر است یا چند نفر؟ فعل helfen داتیو می‌خواهد: dem " +
        changed +
        " (یک نفر)، den " +
        changed +
        " (چند نفر).",
    }[support];
  }
  // Article and noun point to different numbers. Teach the certain case
  // separately without silently deciding how many things the writer meant.
  const mixedProblem =
    /(?:^| )[Mm]it den ((?:sozial|wirtschaftlich|neu|alt|aktuell|bekannt|geschildert|genannt|groß|klein)en) Problem(?=[.,!?;]|$)/u.exec(
      text,
    );
  if (mixedProblem) {
    const adjective = mixedProblem[1]!;
    // Only quote a phrase if the independent noun checker resolves the
    // article to den without changing the learner's choice of noun.
    const group =
      /(?:^| )(mit die (?:\p{Ll}+ )?\p{Lu}[\p{L}-]*)(?= |,|$)/u.exec(
        text.slice(0, mixedProblem.index),
      );
    let clear = "";
    if (group) {
      const issues = germanNounReview(group[1]!, support);
      if (
        issues.some(
          (i) =>
            i.start === 4 && i.original === "die" && i.replacement === "den",
        )
      ) {
        clear = group[1]!;
        for (const issue of issues.reverse())
          clear =
            clear.slice(0, issue.start) +
            issue.replacement +
            clear.slice(issue.end);
      }
    }
    return {
      en:
        (clear ? "Use the dative plural " + clear + ". " : "") +
        "How many problems do you mean? Compare mit dem " +
        adjective +
        " Problem (one) with mit den " +
        adjective +
        " Problemen (several). The article and noun must agree.",
      de:
        (clear ? "Nach mit steht der Dativ Plural " + clear + ". " : "") +
        "Wie viele Probleme meinst du? Vergleiche mit dem " +
        adjective +
        " Problem (eins) und mit den " +
        adjective +
        " Problemen (mehrere). Artikel und Nomen müssen zusammenpassen.",
      fa:
        (clear ? "پس از mit، عبارت جمع را به صورت " + clear + " بنویس. " : "") +
        "منظورت یک مشکل است یا چند مشکل؟ برای یکی بنویس mit dem " +
        adjective +
        " Problem و برای چند تا mit den " +
        adjective +
        " Problemen. حرف تعریف و اسم باید از نظر شمار هماهنگ باشند.",
    }[support];
  }
  // Subordinating trotzdem occurs regionally. Offer a neutral written
  // option only with a final verb and leave normal V2 trotzdem alone.
  if (
    /, trotzdem (?:ich|du|er|sie|es|wir|ihr|man) (?:[\p{L}-]+ ){1,9}(?:ist|bin|war|sind|waren|hat|habe|haben|hatte|konnten|konnte|kann|wollte|musste)(?=[.,!?;]|$)/u.test(
      text,
    )
  )
    return {
      fa: "متن رسمی است یا گفتاری؟ در متن معیار برای این جملهٔ وابسته معمولاً از obwohl و فعل پایانی استفاده می‌شود. trotzdem به این شکل هم شنیده می‌شود. اگر جملهٔ مستقل می‌سازی، فعل صرف‌شده را درست بعد از trotzdem بیاور.",
      en: "What register do you want? With the verb at the end, obwohl is the neutral written choice. Subordinating trotzdem also occurs. In a separate main clause use trotzdem followed by the finite verb.",
      de: "Wie formell soll der Text sein? Im Standardschriftlichen ist obwohl mit Verb am Ende üblich. Auch trotzdem kommt als unterordnende Konjunktion vor. Als Adverb am Satzanfang steht trotzdem vor dem finiten Verb.",
    }[support];
  // They might have provided funding or the funds might have been
  // provided. Do not silently add an agent, or remove one by changing voice.
  if (
    /, wenn die (?:Mittel|Ressourcen|Gelder|Unterlagen|Informationen|Daten|Dokumente) (?:(?:rechtzeitig|früher|schon|wirklich|noch|vollständig|damals|frühzeitig) ){0,3}bereitgestellt hätten(?=[.!?;,]|$)/u.test(
      text,
    )
  )
    return {
      fa: "چه کسی منابع را فراهم کرده بود؟ اگر منظور اشخاص‌اند، فاعل را روشن کن و bereitgestellt hätten را نگه دار. اگر خودِ منابع فاعلِ جملهٔ مجهول‌اند، bereitgestellt worden wären را مقایسه کن.",
      en: "Who would have provided them? Name the people before the object for active bereitgestellt hätten. If the resources are the passive subject, compare bereitgestellt worden wären.",
      de: "Wer hätte etwas bereitgestellt? Für die aktive Form bereitgestellt hätten braucht die Aussage einen klaren Handelnden. Sind die Mittel das Passivsubjekt, passt bereitgestellt worden wären.",
    }[support];
  // A singular obligation can be stated directly or attributed to a
  // source. Do not select the reported mood on the writer's behalf.
  if (
    /\b(?:kam(?:en)? zu dem Schluss|erklärte|erklärten|erklärte dazu|sagte|meinte|berichtete|gab an|führte aus|stellte fest), (?:die (?:neue |bisherige |aktuelle )?(?:Regelung|Vorschrift|Bestimmung|Richtlinie|Reform|Entscheidung|Maßnahme|Frage)|der (?:Bericht|Antrag|Plan|Vertrag)|das (?:Gesetz|Modell|Projekt|Verfahren)) müssen (?:(?:gründlich|grundlegend|sofort|bald|dringend|noch|schnell|erneut|genauer|neu|unbedingt|zeitnah) ){0,3}(?:überarbeitet|geprüft|erläutert|verabschiedet|überprüft|geändert|ersetzt|angepasst|genehmigt|reformiert|beschlossen|begründet|veröffentlicht) werden(?=[,.?!;]|$)/u.test(
      text,
    )
  )
    return {
      de: "Wessen Einschätzung gibst du wieder? Das Subjekt steht im Singular. Vergleiche müsse für ausdrücklich indirekte Rede mit muss als Indikativ. Behalte das Passiv bei.",
      en: "Whose assessment are you reporting? With this singular subject, compare müsse for explicitly reported speech with the indicative muss. Keep the passive.",
      fa: "داری نظر چه کسی را نقل می‌کنی؟ فاعل مفرد است. برای نشان دادن نقل‌قول غیرمستقیم، müsse را با شکل خبری muss مقایسه کن. ساختار مجهول را حفظ کن.",
    }[support];
  // A past outcome and an opportunity are different claims. Ask first.
  const result = resultQuestion(text, support);
  if (result) return result;
  // A weak noun ends in -n in both the dative singular and plural.
  // Choosing one determiner would also choose how many people there are.
  const weak =
    /(?:^| )(?:[Bb]ei|[Mm]it|[Vv]on|[Zz]u) (mein|dein|sein|ihr|Ihr|unser) (Nachbarn|Kollegen|Kunden|Patienten|Studenten|Assistenten|Praktikanten)(?=[.,!?;]|$| (?:über|für|nach|vor|von|wegen|gesprochen|diskutiert|getroffen|gearbeitet|telefoniert|bedankt|entschuldigt) )/u.exec(
      text,
    );
  if (weak) {
    const noun = weak[2]!,
      one = weak[1] + "em " + noun,
      many = weak[1] + "en " + noun;
    return {
      fa: `منظورت یک نفر است یا چند نفر؟ صورت داتیو این اسم در هر دو حالت یکسان است. برای یک نفر ${one} و برای چند نفر ${many} را مقایسه کن.`,
      de: `Geht es um eine Person oder um mehrere? Das Nomen sieht im Dativ gleich aus. Vergleiche „${one}“ für eine Person und „${many}“ für mehrere.`,
      en: `One person or several? This noun looks the same in both dative forms. Compare “${one}” for one person and “${many}” for several.`,
    }[support];
  }
  // With a modal a final participle may lack the ordinary infinitive
  // or express a need for prior completion. Do not decide the time.

  // A forecast can refer to an action still needed or one expected to be
  // complete. Require an overt agent and object. Leave a passive alone.
  const forecast =
    /(?:^| )(?:[Mm]üsste(?:st|n|t)? (?:ich|du|er|sie|man|wir|ihr|Sie)|(?:Ich|Du|Er|Sie|Man|Wir|Ihr) müsste(?:st|n|t)?) (?:meine|meinen|seine|seinen|ihre|ihren|unsere|unseren|diese|diesen|die|den) (?:Einschätzung|Prognose|Plan|Bewertung|Annahme|Vorhersage|Schätzung|Entscheidung|Strategie) (?:erneut |deutlich |bereits |noch |schon |zuvor )?(revidiert|geändert|überarbeitet|angepasst|korrigiert|überprüft)[.!?]?$/u.exec(
      text,
    );
  const completed =
    forecast ??
    /(?:^| )(?:musste|mussten|musstest|musstet|muss|müssen|musst|müsst|soll|sollen|sollte|sollten) (?:ich |du |er |sie |wir |ihr |Sie )?(?:noch |schon |zuerst |unbedingt |bereits )?(?:einen|den|eine|die|das|ein|meinen|seinen|unsere) (?:[\p{Ll}-]+e[nrs]? )?(?:Termin|Vertrag|Rechnung|Antrag|Dokument|Paket|Formular|Bericht|Brief|Kurs|Arbeit|Aufgabe|Ticket|Prüfung|Fahrkarte|Gebühr|Zahlung) (?:bereits |schon |zuvor |zuerst |noch |gestern )?(vereinbart|unterschrieben|bezahlt|abgegeben|eingereicht|verschickt|erledigt|ausgefüllt|bestätigt|geprüft|abgeschlossen|gebucht|gekauft|geschrieben|gelesen|beendet)[.!?]?$/u.exec(
      text,
    );
  if (completed) {
    const part = completed[1]!;
    const bases: Readonly<Record<string, string>> = {
      // Use the writer's verb for both time readings of the forecast.
      revidiert: "revidieren",
      geändert: "ändern",
      überarbeitet: "überarbeiten",
      angepasst: "anpassen",
      korrigiert: "korrigieren",
      überprüft: "überprüfen",
      vereinbart: "vereinbaren",
      unterschrieben: "unterschreiben",
      bezahlt: "bezahlen",
      abgegeben: "abgeben",
      eingereicht: "einreichen",
      verschickt: "verschicken",
      erledigt: "erledigen",
      ausgefüllt: "ausfüllen",
      bestätigt: "bestätigen",
      geprüft: "prüfen",
      abgeschlossen: "abschließen",
      gebucht: "buchen",
      gekauft: "kaufen",
      geschrieben: "schreiben",
      gelesen: "lesen",
      beendet: "beenden",
    };
    const base = bases[part]!;
    return {
      fa: `منظورت انجام کار است یا اینکه باید قبلاً انجام شده باشد؟ برای خودِ کار پس از فعل وجهی از مصدر ${base} و برای انجامِ پیشین از ${part} haben استفاده کن.`,
      en: `Do you mean the action itself or its earlier completion? Compare the infinitive “${base}” after the modal with the perfect infinitive “${part} haben”.`,
      de: `Meinst du die Handlung selbst oder ihren früheren Abschluss? Vergleiche nach dem Modalverb den Infinitiv „${base}“ mit dem Infinitiv Perfekt „${part} haben“.`,
    }[support];
  }
  // Number and, for the dative, gender change the meaning. The same
  // written noun can represent either object. Ask before inflecting it
  // and keep the original possessive and any existing modifier.
  const owner =
    /\b(?:(?:[Hh]at|habe|haben|hast|[Mm]öchte|[Mm]öchten|will|wollen|[Kk]ann|[Kk]önnen)(?: (?:ich|du|er|sie|man|wir|Sie|heute|gestern|leider|schon|auch|noch|endlich|erst|offenbar|vermutlich|damals)){0,3}) (mein|dein|sein|ihr|Ihr|unser) (Schlüssel|Nachbarn|(?:bisherigen |früheren |ehemaligen |neuen )?Arbeitgeber)(?: [\p{L}-]+){0,10} (?:verloren|verlieren|gefunden|finden|besuchen|besucht|eingeladen|einladen|gefragt|fragen|bitten|gebeten|informiert|informieren|kontaktiert|kontaktieren|anrufen|angerufen)(?= |[.,!?;]|$)/u.exec(
      text,
    );
  if (owner) {
    const determiner = owner[1]!,
      noun = owner[2]!;
    const one = determiner + "en " + noun,
      many = determiner + "e " + noun;
    return {
      fa: `منظورت یکی است یا چند تا؟ در این جمله مفعول مستقیم به آکوزاتیو نیاز دارد. برای مفرد ${one} و برای جمع ${many} را مقایسه کن.`,
      de: `Geht es um eine Person oder Sache oder um mehrere? Vergleiche für das Akkusativobjekt den Singular „${one}“ mit dem Plural „${many}“.`,
      en: `Do you mean one or several? Compare the accusative forms “${one}” for one and “${many}” for several.`,
    }[support];
  }
  const supervisor =
    /(?:^| )(?:bei|mit|von|zu|[Bb]ei|[Mm]it|[Vv]on|[Zz]u) (mein|dein|sein|ihr|Ihr|unser) Vorgesetzten(?= |[.,!?;]|$)/u.exec(
      text,
    );
  if (supervisor) {
    const det = supervisor[1]!;
    const masc = det + "em Vorgesetzten",
      fem = det + "er Vorgesetzten",
      plural = det + "en Vorgesetzten";
    return {
      fa: `به کدام مدیر یا مدیران اشاره می‌کنی؟ در داتیو برای یک مرد ${masc}، برای یک زن ${fem} و برای چند نفر ${plural} به کار می‌رود.`,
      de: `Wen meinst du? Im Dativ steht „${masc}“ für einen Mann, „${fem}“ für eine Frau und „${plural}“ für mehrere Personen.`,
      en: `Who do you mean? The dative forms are “${masc}” for one man, “${fem}” for one woman and “${plural}” for several people.`,
    }[support];
  }
  // A noun like Lehrer has identical singular and plural forms. Choosing
  // dem or adding -n after den would otherwise silently decide the number.
  const recipient =
    /(?:^| )[Mm]it den ((?:(?:örtlichen|zuständigen|betroffenen|jungen|neuen|älteren|erfahrenen|beteiligten|ehemaligen|anderen|anwesenden) )?(?:Schüler|Lehrer|Mitarbeiter|Vertreter|Partner|Teilnehmer|Forscher|Wissenschaftler|Bewerber|Besucher|Vermieter|Berater))(?=[.,!?;]|$| (?:nach|über|gesprochen|getroffen|diskutiert|zusammen|von|ins|im|am|auf|in|an|zur|zum|verhandelt|Kontakt|telefoniert|gearbeitet)\b)/u.exec(
      text,
    );
  if (recipient) {
    const who = recipient[1]!;
    return {
      fa: `منظورت یک نفر است یا چند نفر؟ بعد از mit برای یک نفر dem ${who} و برای چند نفر den ${who}n را به کار ببر.`,
      de: `Geht es um eine Person oder um mehrere? Nach mit steht hier „dem ${who}“ für eine und „den ${who}n“ für mehrere Personen.`,
      en: `Do you mean one person or several? After mit, compare “dem ${who}” for one with “den ${who}n” for several people.`,
    }[support];
  }
  // A destination and the workplace from which material is sent are
  // different. Preserve both readings and explain the plural separately.
  const destination =
    /^Die (?:(?:von (?:Herrn |Frau )?\p{Lu}\p{Ll}+|gestern|heute|bereits|zuvor|rechtzeitig) )?(?:(?:eingereichten|geprüften|bearbeiteten|vorgelegten|eingegangenen|eingesandten|angeforderten) )?(Unterlagen|Anträge|Dokumente|Nachweise|Belege|Berichte) (?:wurde|wurden) an der zuständige (Behörde|Stelle|Abteilung|Verwaltung) (weitergeleitet|geschickt|übermittelt|verschickt|gesandt)(?:[.!?])?$/u.exec(
      text,
    );
  if (destination) {
    const group = destination[1]!,
      office = destination[2]!;
    return {
      fa: `این اداره گیرنده است یا محل ارسال؟ برای گیرنده از an die zuständige ${office} و برای محل انجام کار از bei der zuständigen ${office} استفاده کن. فاعل ${group} در این جمله جمع است و با wurden می‌آید.`,
      en: `Is the office the recipient or the place of dispatch? Use “an die zuständige ${office}” for the recipient and “bei der zuständigen ${office}” for a location. The plural subject ${group} takes wurden.`,
      de: `Geht es um den Empfänger oder den Ort des Versands? Vergleiche „an die zuständige ${office}“ für den Empfänger und „bei der zuständigen ${office}“ für den Ort. Zu „${group}“ im Plural gehört wurden.`,
    }[support];
  }
  // With was and an accusative identical to the nominative, both roles
  // are possible, even before a following dass clause. Ask about the
  // subject and still show an independent word-order issue, if verified.
  const who =
    /^Was die (Autoren|Gerichte|Verfasser|Forscher|Forschenden|Gutachter|Richter|Schüler|Fachleute|Experten) (?:(?:bisher|bislang|bisher noch|bisher völlig|offenbar|dabei|hier|anscheinend) )?übersehen hat, ist (?:die Möglichkeit|der Umstand|die Tatsache|der Einfluss|der Unterschied|die Frage|der Zusammenhang)(?= |, dass )/u.exec(
      text,
    );
  // Use the existing verb-order check rather than guessing from the last word alone.
  if (who) {
    let order = "";
    const last =
      text
        .replace(/[.!?]$/u, "")
        .split(",")
        .at(-1)
        ?.trim() ?? "";
    modalOrder(last, 0, (rule, _at, _from, to) => {
      if (rule === "dePassiveOrder")
        order = {
          fa:
            " در بخش آخر، بدون تغییر دادن معنی، ترتیب دو مصدر را به صورت " +
            to +
            " بنویس.",
          en:
            " In the last clause, keep the same meaning and put the two infinitives in the order " +
            to +
            ".",
          de:
            " Stelle im letzten Teilsatz die beiden Infinitive in die Reihenfolge " +
            to +
            ".",
        }[support];
    });
    const people = who[1]!;
    return (
      {
        fa: `چه کسی چیزی را از قلم انداخته است؟ اگر die ${people} فاعل جمع است، übersehen haben بنویس. اگر was فاعل است و آن گروه دیده نشده‌اند، übersehen hat را نگه دار.`,
        en: `Who overlooked something? If “die ${people}” is the plural subject, use “übersehen haben”. Keep “übersehen hat” if “was” is the subject and the group was overlooked.`,
        de: `Wer hat etwas übersehen? Ist „die ${people}“ das Subjekt, passt „übersehen haben“. Steht „was“ als Subjekt und wurde die Gruppe übersehen, bleibt „übersehen hat“.`,
        // Keep the subject choice separate from the verified verb order.
      }[support] + order
    );
  }

  // A deadline still leaves a choice between present and explicit future
  // passive. Never resolve it by dropping either auxiliary automatically.
  const future =
    /\b(?:[Ff]alls|[Ww]enn|ob|dass) (?:der|die|das|ein|eine) \p{Lu}[\p{L}-]+ (?:(?:später|morgen|bald|noch|nicht|rechtzeitig|bereits|erst|voraussichtlich|bis (?:zum (?:Wochenende|Monatsende|Jahresende|Sommer|Herbst|Winter|Frühjahr|Ende (?:der Woche|des Monats|des Jahres))|Ende (?:der Woche|des Monats|des Jahres)|heute|morgen|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)) ){0,3}(\p{Ll}+) wird werden(?=[,.?!;]|$)/u.exec(
      text,
    );
  if (future && actions.has(future[1]!)) {
    // A question about time must not conceal a separate, unambiguous dative in the following clause.
    const part = future[1]!;
    const later = text
      .slice(future.index + future[0].length)
      .match(/^, ([^,;.?!]+)[.?!]?$/u)?.[1];
    const topic = later ? discussionDative(later) : undefined;
    const hint = topic
      ? {
          fa:
            " در بخش دوم، mit به داتیو نیاز دارد. برای این جمع بنویس mit " +
            topic.replacement +
            ".",
          en:
            " In the second clause, mit takes the dative. Use mit " +
            topic.replacement +
            " for this plural.",
          de:
            " Im zweiten Teilsatz verlangt mit den Dativ. Im Plural heißt es hier mit " +
            topic.replacement +
            ".",
        }[support]
      : "";
    return (
      {
        fa: `می‌خواهی آینده را صریح نشان بدهی؟ ${part} wird حالِ مجهول است و با توجه به بافت می‌تواند به آینده هم اشاره کند. ${part} werden wird آینده را صریح نشان می‌دهد.`,
        de: `Willst du die Zukunft ausdrücklich markieren? „${part} wird“ steht im Präsens und kann auch Zukünftiges meinen. „${part} werden wird“ ist Futur.`,
        en: `Do you want an explicit future? “${part} wird” is present passive and can also refer to the future. “${part} werden wird” marks the future explicitly.`,
      }[support] + hint
    );
  }
  // A required action and an action required to be complete by a given
  // point differ in aspect. Dropping sein would silently make that choice.
  // A space, rather than the ASCII word boundary, also protects umlauts
  // in geprüft and at the start of überarbeitet.
  // A missing sein can leave the same ambiguity between event and completion.
  const earlier =
    /\b(?:[Hh]ätte|[Hh]ätten)\b[^.!?;]{0,132} (\p{Ll}+) geworden (?:sein )?müssen(?=[,.?!;]|$)/u.exec(
      text,
    );
  // A comparative of manner describes how the action was to be done.
  // Leave the existing passive repair available only with that cue and
  // without a deadline or an explicit perfect infinitive.
  const mannerOnly =
    earlier &&
    / (?:gründlicher|sorgfältiger|genauer|eingehender|umfassender) \p{Ll}+ geworden müssen$/u.test(
      earlier[0],
    ) &&
    !/(?:^| )(?:bis|längst|bereits|schon|spätestens|zuvor|früher|vorher|rechtzeitig|damals|inzwischen)(?: |,)/u.test(
      earlier[0],
    );
  if (earlier && !mannerOnly && actions.has(earlier[1]!)) {
    const part = earlier[1]!;
    return {
      fa: `تأکیدت بر انجام کار است یا کامل شدنش تا آن زمان؟ برای خودِ عمل ${part} werden و برای انجام شدن آن تا آن موقع ${part} worden sein را پیش از müssen مقایسه کن.`,
      de: `Geht es um die Handlung oder um ihren Abschluss bis dahin? Vergleiche „${part} werden“ mit „${part} worden sein“ vor müssen.`,
      en: `Do you mean the action itself or its completion by then? Compare “${part} werden” and “${part} worden sein” before müssen.`,
    }[support];
  }
  // In the plural the indicative and Konjunktiv I often coincide. Give the
  // learner the explicit reporting option without imposing a stronger claim.
  if (
    /, (?:der|dem|denen) zufolge die (?:Preise|Kosten|Zahlen|Ausgaben|Einnahmen|Löhne|Werte|Gebühren|Mieten|Zinsen) (?:weiter |deutlich |zwangsläufig |noch )?(?:steigen|sinken|fallen|wachsen|zunehmen|abnehmen) müsse(?=[,.!?;]|$)/u.test(
      text,
    )
  )
    return {
      fa: "می‌خواهی نقل‌قول غیرمستقیم را صریح نشان بدهی؟ فاعل جمع است. müssen در حالت خبری و Konjunktiv I یکسان است. برای مشخص کردن نقل‌قول می‌توانی از müssten استفاده کنی.",
      de: "Soll die indirekte Rede erkennbar sein? Beim Plural ist müssen im Indikativ und Konjunktiv I gleich. Als Ersatzform ist müssten möglich.",
      en: "Do you want to mark reported speech explicitly? For this plural subject müssen is identical in the indicative and Konjunktiv I. The substitute form müssten can mark the report.",
    }[support];
  // A neuter noun with identical singular and plural forms cannot settle
  // the conflict between the definite article and the finite verb.
  const number =
    /(?:^|[.!?] )Die im (?:Jahr \d{4}|Frühjahr|Sommer|Herbst|Winter|[A-ZÄÖÜ][a-zäöüß]+) (?:verfasste|erstellte|veröffentlichte|vorgelegte|angefertigte|angeforderte|überarbeitete|verschickte) (Gutachten|Schreiben|Verfahren|Abkommen|Protokollschreiben)(?:, [^,;.!?]{2,96},)? (?:liegt|ist|war|wurde|bleibt) /u.exec(
      text,
    );
  if (number) {
    const noun = number[1]!;
    return {
      fa: `منظورت یکی است یا چند تا؟ شکل اسم یکسان است. برای مفرد das ${noun} و برای جمع die ${noun} را در نظر بگیر و صفت و فعل را با انتخابت هماهنگ کن.`,
      de: `Geht es um eines oder mehrere? Vergleiche „das ${noun}“ und „die ${noun}“. Passe die Adjektivendung und die Verbform an diese Wahl an.`,
      en: `Do you mean one or several? Compare “das ${noun}” with “die ${noun}”. Match the adjective ending and the verb to your choice.`,
    }[support];
  }
}
