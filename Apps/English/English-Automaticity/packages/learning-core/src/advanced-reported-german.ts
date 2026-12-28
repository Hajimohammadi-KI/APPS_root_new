// Read bounded pairs of clauses before inferring person, mood or time.
// All edits address the original sentence, never a previous proposal.
import type { Offer } from "./advanced-writing";

// Habe is not evidence of first person on its own. Require an overt
// reporter plus a single third-person subject. Limit inversion to time
// phrases so a fronted passenger or vehicle cannot become the traveller.
function reportedTravel(sentence: string, offer: Offer) {
  // The speaker can follow the verb. A recipient such as mir belongs to
  // the report, never to the subject of the following journey.
  const frame =
    /\b(?:sagte|sagt|sagen|meinte|meint|erzählte|erzählt|erklärte|erklärt|behauptete|behauptet|berichtete|berichtet|gab an|führte aus|teilte mit|betonte|betont)(?: er| sie| man)?(?: mir| uns| ihm| ihr| ihnen| Ihnen)?, /u.exec(
      sentence,
    );
  if (!frame) return;
  const start = frame.index + frame[0].length;
  const clause = sentence.slice(start);
  const study =
    /^(?:er|sie|man) (sei) (?:(?:vorher|früher|schon|auch|damals|selbst|zunächst|noch|lange) ){0,3}(?:im (?:Ausland|Inland)|in (?!Bedrängnis\b|Gefahr\b|Wirklichkeit\b)\p{Lu}[\p{L}-]+|an (?:der|einer) (?:Universität|Hochschule|Fachhochschule)) (?:damals |früher |auch |lange |selbst |schon )?studiert$/du.exec(
      clause,
    );
  if (study)
    offer("deReportStudy", start + study.indices![1]![0], "sei", "habe");
  // Study with a location and a reported speaker is an activity. Do not edit sei studiert used as an adjective.
  // A singular possessive plus a known relative names one traveller.
  const head =
    /^(?:(?:er|sie|es|man|der (?:Zug|Bus|Fahrer|Patient|Reisende|Zeuge|Sprecher|Lehrer|Schüler)|die (?:Bahn|Fahrerin|Patientin|Reisende|Zeugin|Sprecherin|Lehrerin|Schülerin)|das (?:Kind|Schiff|Flugzeug)|(?:sein|ihr) (?:Bruder|Vater|Sohn|Freund|Kollege|Mann)|(?:seine|ihre) (?:Schwester|Mutter|Tochter|Freundin|Kollegin|Frau)) (habe)|(?:gestern|heute|am Vortag|damals|später|dann|danach|daraufhin|inzwischen) (habe) (?:er|sie|es|man)) /du.exec(
      clause,
    );
  if (!head) return;
  // A direction alone is insufficient for fahren or fliegen. Whitelist
  // modifiers so "sie habe ihn nach Berlin gefahren" remains untouched.
  const phrase = clause.slice(head[0].length);
  // Time and travelling alone do not introduce a direct object.
  const trip =
    // An explicit day of travel leaves the traveller as the subject. A passenger as direct object still blocks this offer.
    /^(?:(?:vorher|danach|später|dann|daraufhin|anschließend|erst|allein|gestern|heute|früh|spät|damals|bereits|schon|nicht|am Vortag|am (?:selben|gleichen|nächsten|darauffolgenden|folgenden) (?:Tag|Abend|Morgen|Nachmittag|Vormittag)|letzte Woche|abends|morgens|noch|wieder|direkt|mit dem (?:Rad|Zug|Bus|Auto)|mit der Bahn|zu Fuß) ){0,5}(?:nach \p{Lu}[\p{L}-]+|zum Bahnhof|zur Schule|ins Büro) (?:gefahren|geflogen|gegangen|gereist|gelaufen|gekommen)$/u;
  // A place with an article can describe where the person stayed.
  const state =
    /^(?:(?:dort|hier|vorher|erst|heute|gestern|inzwischen|morgens|wieder|früh|spät|noch|schon|rechtzeitig|pünktlich|bereits|sofort|nicht|gar|immer|allein|auch|gerade|endlich|am Vortag|den ganzen Tag|zu Hause|am Bahnhof|in der Stadt|in der Schule|im Haus|im Hotel|im Büro|im Ausland|in \p{Lu}[\p{L}-]+|am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|(?:kurz )?(?:um|vor|nach) (?:eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|\d{1,2})(?: Uhr)?) ){0,6}(?:gekommen|angekommen|aufgestanden|eingeschlafen|zurückgekommen|eingestiegen|ausgestiegen|geblieben|gegangen|abgereist|losgefahren|aufgewacht|gestorben)$/u;

  // A source with aus is sufficient for a return journey only with
  // an intransitive motion predicate. Zurückgebracht takes haben.
  const returning =
    /^(?:(?:am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|gestern|heute|morgen|damals|früh|spät|schon|erst|allein|nicht|wieder|am Vortag|letzte Woche) ){0,4}(?:aus \p{Lu}[\p{L}-]+ |von der Arbeit )?(?:zurückgekehrt|zurückgekommen|heimgekehrt)$/u;
  if (!trip.test(phrase) && !state.test(phrase) && !returning.test(phrase))
    return;
  const aux = head.indices![1] ?? head.indices![2]!;
  offer(
    "deReportSein",
    start + aux[0],
    "habe",
    "sei",
    phrase.slice(phrase.lastIndexOf(" ") + 1),
  );
}

// In the subordinate passive the finite plural modal is already right.
// Reorder only the adjacent infinitive and participle. A future auxiliary
// with its own subject, or a modal perfect, is outside this construction.
function pluralPassive(sentence: string, offer: Offer) {
  const m =
    /(?:^|, )(?:[Oo]b|[Dd]ass|[Ww]eil|[Oo]bwohl|[Ww]arum|[Ww]ann|[Ww]ie) (?:die|diese|alle|beide|mehrere|unsere|ihre) (?:neuen |alten |beiden |einzelnen |offenen |bekannten )?(?:Fehler|Probleme|Fragen|Unterlagen|Anträge|Angaben|Bedingungen|Ergebnisse|Daten|Vorschläge|Änderungen|Dokumente|Entscheidungen|Maßnahmen|Aufgaben|Briefe|Rechnungen) (?:(?:noch|rechtzeitig|nicht|heute|gestern|morgen|bald|bereits|auch|erneut|jetzt|erst|schon|vollständig|wieder|später|früher|genauer|sofort|fristgerecht|wirklich) ){0,4}(werden (erkannt|behoben|festgestellt|vermieden|entdeckt|gelöst|überprüft|geprüft|untersucht|beantwortet|eingereicht|abgegeben|veröffentlicht|erhoben|vorgelegt|genehmigt|umgesetzt|bearbeitet|abgeschlossen|bezahlt|erfüllt|getroffen|verschickt|erledigt)) (können|dürfen|sollen|müssen|konnten|mussten|sollten|durften|könnten|müssten|dürften)(?=$|,)/du.exec(
      sentence,
    );
  if (m)
    offer("dePluralPassive", m.indices![1]![0], m[1]!, m[2] + " werden", m[3]);
}

// Keep werde, the original reporting mood, and the separated infinitive.
// No direct questions, first-person subjects or extra clauses are moved.
function indirectFuture(sentence: string, offer: Offer) {
  const m =
    /\b(?:sagte|erklärte|erwähnte|berichtete|wusste|fragte|verriet|wisse|erklärt|sagt|weiß) (?:noch |allerdings |jedoch )?(?:nicht|niemandem|uns|mir|ihnen), (wann|wo|warum|wie) (werde ((?:die (?:Abstimmung|Sitzung|Versammlung|Konferenz|Tagung|Prüfung|Aussprache|Debatte|Besprechung|Veranstaltung|Verhandlung|Reise)|der (?:Kurs|Termin|Unterricht|Vortrag|Prozess|Zug|Flug)|das (?:Treffen|Verfahren|Gespräch|Konzert)) (?:nun |genau |voraussichtlich |wirklich )?(?:stattfinden|beginnen|enden|anfangen|eintreffen|ankommen|abfahren|starten|weitergehen)))$/du.exec(
      sentence,
    );
  if (m)
    offer("deReportedFuture", m.indices![2]![0], m[2]!, m[3] + " werde", m[1]);
}

// Both the governing verb and the ending on this feminine singular
// adjective disambiguate the missing genitive ending on the article.
function needCase(sentence: string, offer: Offer) {
  const m =
    /\b(bedarf|bedürfen|bedurfte|bedurften|bedürfte|bedürften|bedürfe) (eine) (?:genauen|gründlichen|sorgfältigen|weiteren|erneuten|ausführlichen|näheren|eingehenden|umfassenden|detaillierten|zusätzlichen|besonderen|schriftlichen) (?:Prüfung|Analyse|Klärung|Bestätigung|Untersuchung|Erklärung|Erläuterung|Überprüfung|Beratung|Begründung|Genehmigung|Regelung|Änderung|Bewertung|Betrachtung|Zustimmung|Behandlung|Diskussion)(?=$|,| )/du.exec(
      sentence,
    );
  if (m) offer("deNeedGenitive", m.indices![2]![0], "eine", "einer", m[1]);
}

// An event happening to someone takes sein. A cook straining soup or
// a passenger crossing a border takes haben. Require the event pronoun
// (das, es, so etwas) and allow a dative, never a competing agent.
function pastConditionVerbs(sentence: string, offer: Offer) {
  // A short opening circumstance can precede the dative. Passieren with a border is transitive and excluded.
  const event =
    // Possessive modifiers can describe help and a journey can date the event. Require the complete happened-to-someone frame.
    /(?:^|, )(?:(?:[Dd]as|[Ss]o etwas|[Ee]s) (hätte) (?:mir|dir|ihm|ihr|uns|euch|ihnen|Ihnen)|(?:(?:[Dd]ann|[Ss]onst|[Oo]hne (?:(?:(?:deine|eure|seine|ihre|unsere|meine|Ihre) )?(?:Hilfe|Unterstützung|Warnung)|dich|ihn|sie|euch|uns)|[Mm]it (?:beiden Händen|etwas Glück|mehr Zeit|deiner Hilfe)) )?(hätte) (?:(?:mir|dir|ihm|ihr|uns|euch|ihnen|Ihnen) )?(?:das|es|so etwas))(?: (?:ohne (?:deine|eure|seine|ihre|unsere) Hilfe|bei der (?:ersten|zweiten|dritten|letzten|nächsten) (?:Reise|Fahrt|Prüfung|Gelegenheit)|auch|fast|beinahe|nicht|nie|wohl|bestimmt|sicher|vielleicht|gestern|heute|damals|sonst|wieder|schon|wirklich|noch|so|genauso|ebenfalls)){0,5} passiert(?=$|,)/du.exec(
      sentence,
    );
  if (event)
    offer(
      "deHappen",
      (event.indices![1] ?? event.indices![2]!)[0],
      "hätte",
      "wäre",
    );
  // Wissen and kennen form the perfect with haben. Recover only the
  // auxiliary that matches the person, even with a final wenn-clause.
  const state =
    /(?:^|, )[Ww]enn (ich|du|er|sie|man|wir|ihr|Sie) (?:[\p{L}-]+ ){0,7}(gewusst|gekannt) (wäre|wärst|wärest|wären|wärt|wäret)(?=$|,)/du.exec(
      sentence,
    );
  if (state) {
    const person = state[1]!,
      word = state[3]!;
    const forms: Readonly<Record<string, readonly [RegExp, string]>> = {
      wäre: [/^(?:ich|er|sie|man)$/u, "hätte"],
      wärst: [/^du$/u, "hättest"],
      wärest: [/^du$/u, "hättest"],
      wären: [/^(?:wir|sie|Sie)$/u, "hätten"],
      wärt: [/^ihr$/u, "hättet"],
      wäret: [/^ihr$/u, "hättet"],
    };
    const [subject, aux] = forms[word]!;
    if (subject.test(person))
      offer("deKnowCondition", state.indices![3]![0], word, aux, state[2]);
  }
  // Only attested learner confusions with no valid matching infinitive.
  // A verb-specific list avoids incorrectly changing e.g. gelesen to gelest.
  const weak: Readonly<Record<string, string>> = {
    gemachen: "gemacht",
    abgeholen: "abgeholt",
    gekaufen: "gekauft",
    eingekaufen: "eingekauft",
    gebuchen: "gebucht",
    gesagen: "gesagt",
    geglauben: "geglaubt",
    gearbeiten: "gearbeitet",
    gefragen: "gefragt",
    gelernen: "gelernt",
  };
  for (const clause of sentence.matchAll(/[^,:]+/gu)) {
    const source = clause[0];
    const m =
      /(?:^| )(\p{Ll}+)(?=(?: (?:hätte|hättest|hätten|hättet|habe|hast|hat|haben|habt|hatte|hattest|hatten|hattet))?$)/du.exec(
        source,
      );
    if (!m || !Object.hasOwn(weak, m[1]!)) continue;
    if (
      !/(?:^| )(?:[Hh]ätte|[Hh]ättest|[Hh]ätten|[Hh]ättet|[Hh]abe|[Hh]ast|[Hh]at|[Hh]aben|[Hh]abt|[Hh]atte|[Hh]attest|[Hh]atten|[Hh]attet)(?= |$)/u.test(
        source,
      )
    )
      continue;
    const word = m[1]!;
    offer(
      "deWeakParticiple",
      clause.index! + m.indices![1]![0],
      word,
      weak[word]!,
      weak[word]!,
    );
  }
}

// Examine complete dependencies before a comma is discarded.
export function reportedAndGovernedGerman(sentence: string, offer: Offer) {
  // Compare auxiliary choice locally in the condition and result.
  pastConditionVerbs(sentence, offer);
  reportedTravel(sentence, offer);
  pluralPassive(sentence, offer);
  indirectFuture(sentence, offer);
  needCase(sentence, offer);
}

// With an unfinished result, completing the participle asserts the
// hypothetical event. Adding können describes an opportunity instead.
// Restrict the choices to verbs with distinct, known participles.
// For a missing result, compare the action and the unreal possibility without silently selecting one.
const resultForms = new Map(
  "erreichen:erreicht abschließen:abgeschlossen backen:gebacken kochen:gekocht spielen:gespielt essen:gegessen nehmen:genommen besuchen:besucht abschicken:abgeschickt reservieren:reserviert ausleihen:ausgeliehen anrufen:angerufen kaufen:gekauft abholen:abgeholt beantragen:beantragt einreichen:eingereicht buchen:gebucht fragen:gefragt lesen:gelesen sehen:gesehen treffen:getroffen ändern:geändert schützen:geschützt prüfen:geprüft absagen:abgesagt bestellen:bestellt bezahlen:bezahlt verschieben:verschoben schreiben:geschrieben wählen:gewählt informieren:informiert abgeben:abgegeben melden:gemeldet verwenden:verwendet erledigen:erledigt vermeiden:vermieden verhindern:verhindert mieten:gemietet lösen:gelöst einhalten:eingehalten finden:gefunden sparen:gespart nutzen:genutzt beginnen:begonnen verpassen:verpasst gewinnen:gewonnen verdienen:verdient schaffen:geschafft"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
// Require a real past-condition ending. Present conditions such as
// "wenn ich genug Geld hätte" alone do not establish this reading.
const pastPart =
  /^(?:gewesen|gehabt|gehört|gekannt|gelesen|genommen|gemietet|vermieden|verdient|gefunden|genutzt|geschafft|gewonnen|bezahlt|erreicht|eingereicht|verloren|eingekauft|gelöst|gekommen|gefahren|gegangen|gesehen|gewusst|gedacht|gefragt|gesagt|gemacht|gelernt|verstanden|geschrieben|getroffen|bekommen|geglaubt|erfahren|erhalten|verpasst|erkannt|angekommen|aufgewacht|aufgestanden|aufgepasst|losgefahren|losgegangen|abgefahren|angefangen|angerufen|nachgefragt|mitgenommen|eingeladen|entschieden|geprüft|gespeichert|geschlafen|gebucht|reagiert|informiert|geplant|aufgehört|gehandelt|genannt|gearbeitet|gewartet|beeilt|gespart|geholfen|geändert)$/u;
function pastCondition(clause: string) {
  const ordinary =
    /^[Ww]enn (?:ich|du|er|sie|man|wir|ihr|Sie) (?:[\p{L}-]+ ){0,8}(\p{Ll}+) (?:hätte|hättest|hätten|hättet|wäre|wärst|wärest|wären|wärt|wäret)$/u.exec(
      clause,
    );
  const part =
    ordinary?.[1] ??
    /^(?:Hätte|Hättest|Hätten|Hättet|Wäre|Wärst|Wärest|Wären|Wärt|Wäret) (?:ich|du|er|sie|man|wir|ihr|Sie) (?:[\p{L}-]+ ){0,8}(\p{Ll}+)$/u.exec(
      clause,
    )?.[1];
  return !!part && pastPart.test(part);
}

// Verify an explicit object and a single main verb. Do not treat
// "hätte ihn kommen sehen", an existing modal, or a name as incomplete.
function incompleteResult(text: string) {
  // A shared activity such as zusammen backen can stand without an object. Keep the person check below.
  const m =
    /^(?:(hätte|hättest|hätten|hättet) (ich|du|er|sie|man|wir|ihr|Sie)|([Ii]ch|[Dd]u|[Ee]r|[Ss]ie|[Mm]an|[Ww]ir|[Ii]hr) (hätte|hättest|hätten|hättet)) (?:(?:noch|damals|bestimmt|nicht|wohl|auch|gerne|nur|sofort|rechtzeitig|schon|früher|vielleicht|gestern|lieber) ){0,3}(?:(?:ihn|sie|es|dich|mich|uns|euch|Sie|(?:den|die|das|ein|eine|einen|diesen|diese|dieses|mein|meine|meinen|seinen|seine|sein|ihre|ihren|unser|unsere|unseren|deinen|deine|dein|kein|keine|keinen) (?:[\p{Ll}-]+e[nrs]? )?\p{Lu}[\p{L}-]+) (?:(?:noch|nicht|rechtzeitig|auch|lieber|früher|gestern|sofort|vorher|selbst|gerne|pünktlich|zusammen|wieder) ){0,3}|(?:zusammen|gemeinsam) (?=(?:kochen|essen|backen|spielen|lesen)$))(\p{Ll}+)$/u.exec(
      text,
    );
  if (!m) return;
  // Agreement errors are separate. The question must not endorse them.
  const person = (m[2] ?? m[3]!).toLowerCase();
  const aux = m[1] ?? m[4]!;
  if (
    aux === "hätte"
      ? !/^(?:ich|er|sie|man)$/u.test(person)
      : aux === "hättest"
        ? person !== "du"
        : aux === "hättet"
          ? person !== "ihr"
          : !/^(?:wir|sie)$/u.test(person)
  )
    return;
  const verb = m[5]!,
    part = resultForms.get(verb);
  if (part) return { verb, part };
}

// Ask at most once and keep both alternatives short for RTL rendering.
// No names, object text or proposed rewritten sentence enter the prompt.
export function resultQuestion(text: string, support: "de" | "fa" | "en") {
  for (const sentence of text.split(/[.!?;]/u)) {
    const clauses = sentence.trim().split(/,\s+/u);
    if (clauses.length !== 2) continue;
    const left = clauses[0]!,
      right = clauses[1]!;
    const pair = pastCondition(left)
      ? incompleteResult(right)
      : right.startsWith("wenn ") && pastCondition(right)
        ? incompleteResult(left)
        : undefined;
    if (!pair) continue;
    const { verb, part } = pair;
    return {
      fa: `می‌خواهی بگویی در آن شرایط چه اتفاقی می‌افتاد یا چه کاری امکان داشت؟ برای خودِ نتیجه، آخر جمله شکل سوم فعل یعنی ${part} را بیاور. برای بیان امکان انجام کار، دو مصدر ${verb} können را بیاور.`,
      en: `What would have happened, or what could have happened? For the result, end with the participle “${part}”. For a possibility, use the two infinitives “${verb} können”.`,
      de: `Was wäre passiert und was wäre nur möglich gewesen? Für das Ergebnis steht am Ende das Partizip „${part}“. Für die Möglichkeit stehen dort die beiden Infinitive „${verb} können“.`,
    }[support];
  }
}
