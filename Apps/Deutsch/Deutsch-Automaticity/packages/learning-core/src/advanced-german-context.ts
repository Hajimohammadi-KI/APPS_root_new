// Keep finite clause order distinct from noun case and time phrases.
import { germanFrames } from "./advanced-governors";
// Recognise a completed subject before pairing a distant verb.
import { germanSubjects } from "./advanced-subjects";
import type { Offer } from "./advanced-writing";

// A final infinitive has a licensed frame and a local direct object.
// Do not insert zu before a modal, a finite clause or an existing zu.
// Mark the prefix explicitly: überarbeiten and verstehen do not split.
const separable: Readonly<Record<string, string>> = {
  // This form is already complete with a single infixed zu.
  angeben: "anzugeben",
  abholen: "abzuholen",
  absagen: "abzusagen",
  anbieten: "anzubieten",
  abgeben: "abzugeben",
  anrufen: "anzurufen",
  ansprechen: "anzusprechen",
  abschließen: "abzuschließen",
  ausfüllen: "auszufüllen",
  aufgeben: "aufzugeben",
  einholen: "einzuholen",
  // The prefix vor is separable in the request to present a document.
  einreichen: "einzureichen",
  vorzeigen: "vorzuzeigen",
  einhalten: "einzuhalten",
  einladen: "einzuladen",
  eintragen: "einzutragen",
  mitnehmen: "mitzunehmen",
  mitbringen: "mitzubringen",
  nachholen: "nachzuholen",
  nachreichen: "nachzureichen",
  kennenlernen: "kennenzulernen",
  vorbereiten: "vorzubereiten",
  vorlegen: "vorzulegen",
  vorstellen: "vorzustellen",
  zurückgeben: "zurückzugeben",
  zurückziehen: "zurückzuziehen",
  // A meeting may be written with the full separable verb. Never split an existing wiederzusehen.
  weitergeben: "weiterzugeben",
  wiedersehen: "wiederzusehen",
};
// An explicit etwas can be the object of essen, lesen or trinken in a purpose clause.
const direct = new Set(
  "verpassen erreichen holen informieren warnen benachrichtigen prüfen überarbeiten überprüfen verschieben bestätigen sparen besprechen klären verbessern erhalten besuchen bezahlen lösen verstehen beantworten lesen essen trinken kochen kaufen beenden fördern verhindern schützen reduzieren senken übernehmen beantragen ändern erneuern verlängern veröffentlichen erläutern ergänzen vereinbaren vergleichen erklären nutzen sehen verstärken bringen unterschreiben unterzeichnen bearbeiten besichtigen erledigen reservieren".split(
    " ",
  ),
);

// A time phrase can separate the direct object from its infinitive.
// A reminder with daran or a request with an overt addressee can
// introduce the same non-finite group. The object of the request must
// not be followed by a modal or a second infinitive.
function infinitiveGroup(sentence: string, offer: Offer) {
  // A continuation can stand without an object after um. The verb
  // must close the group. In “weiterfahren zu lassen” it must stay bare.
  const resume =
    /, um (?:(?:erst|noch|sofort|bald|später|morgen|früher|danach|wieder|gemeinsam|heute|am Morgen|am Abend|am Nachmittag|am Vormittag|am nächsten Tag|in Ruhe|nach der Pause|anschließend|dann|pünktlich) ){0,4}(weiterfahren|weiterarbeiten|weitergehen|weiterreisen|weitermachen|weiterlernen|weiterlesen|weiterlaufen|weiterüben)(?=$|,)/du.exec(
      sentence,
    );
  if (resume)
    offer(
      "deSplitTo",
      resume.indices![1]![0],
      resume[1]!,
      resume[1]!.replace(/^weiter/u, "weiterzu"),
      "um",
    );
  // Allow a short location or manner phrase only inside the bounded purpose construction.
  const m =
    // A reflexive freuen ... darauf licenses the infinitive with a direct object. Retain the learner’s spacing of wieder sehen.
    // Schon heute can follow an object in a planned activity.
    // A passive request can license the same infinitive, retaining the object and manner.
    /(?:, (um) | (beschlossen|beabsichtigt|(?:bat|baten|bittet|bitten) (?:mich|dich|ihn|sie|uns|euch|Sie)|(?:mich|dich|ihn|sie|uns|euch|Sie) gebeten|(?:wurde|wurden|wird|werden) gebeten|erinner(?:t|te|ten|n) (?:mich|dich|ihn|sie|uns|euch|Sie) daran|(?:freue mich|freust dich|freut sich|freuen uns|freut euch|freuen sich) (?:schon |sehr |besonders |wirklich )?darauf|versäumt|versäumte es|versäumten es|beschloss|beschlossen wir|versucht|geplant|vorgehabt), )(?:(?:am Bahnhof|am Flughafen|in Ruhe|im Zug|zu Hause|morgens|abends|mittags|nachts|am Morgen|am Abend|am Nachmittag|am Vormittag|rechtzeitig|früher|später|morgen|vorher|erneut|heute|noch|nicht|endlich|pünktlich|die ganze Zeit|selbst|persönlich|auch|besser|gründlich|vollständig|genau|sofort|schnell|gemeinsam|zunächst|ausführlich) ){0,3}(?:(?:den|die|das|eine|einen|ihre|unseren|meinen|deinen|deine|eure|euren|seine|seinen|unsere|meine|diesen|diese|alle|keine|keinen) (?:[\p{Ll}-]+e[nrs]? ){0,2}(?:\p{Lu}[\p{L}-]+|anderen)|etwas|nichts|Zeit|Geld|Kosten|Energie|mich|dich|mich selbst|uns|euch|ihn|sie|es)(?: (?:nicht|zu spät|doch|noch|schon|bereits|einmal|erneut|gründlicher|schneller|selbst|persönlich|pünktlich|rechtzeitig|elektronisch|schriftlich|am Eingang|online|digital|persönlich|früher|besser|sofort|vollständig|genau|vorher|sorgfältig|heute|morgen|gemeinsam|ausführlich|im (?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühjahr|Frühling|Sommer|Herbst|Winter|kommenden Jahr|nächsten Jahr)|am (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Wochenende)|unbedingt|bald|endlich|wieder|frühzeitig|vorab|spätestens|diesmal|so bald wie möglich)){0,3} (\p{Ll}+)(?=$|,)/du.exec(
      sentence,
    );
  if (!m || m.index === 0) return;
  const word = m[3]!;
  const cue = m[1] ?? m[2]!;
  if (Object.hasOwn(separable, word))
    offer("deSplitTo", m.indices![3]![0], word, separable[word]!, cue);
  else if (direct.has(word))
    offer("deGroupTo", m.indices![3]![0], word, "zu " + word, cue);
}

// A complete movement to a named destination excludes the transitive
// sense of fahren. Never change "hat die Kinder nach Hause gefahren".
function travel(sentence: string, offer: Offer) {
  const m =
    /^(Ich|Wir|Du|Er|Sie|Ihr|Meine Eltern|Meine Freunde|Unsere Freunde|Meine Schwester|Mein Bruder) (habe|haben|hast|hat|habt) (?:(?:gestern|heute|morgen|früher|letztes Jahr|letzte Woche|im Sommer|im Winter|letzten Monat|am Wochenende|vor (?:einem Jahr|(?:zwei|drei|vier|fünf|sechs|vielen) Jahren)|zusammen|oft|schon|auch|direkt|allein|nicht) ){0,3}(?:(?:mit (?:dem (?:Bus|Zug|Rad|Auto|Fahrrad|Wagen)|der (?:Bahn|Straßenbahn))|über \p{Lu}[\p{L}-]+|von \p{Lu}[\p{L}-]+|mit (?:unseren|meinen|ihren) (?:beiden )?Kindern) ){1,2}nach (?:\p{Lu}[\p{L}-]+|Hause) gefahren(?=$|,)/du.exec(
      sentence,
    );
  if (!m) return;
  const aux = m[2]!;
  const allowed =
    m[1] === "Ich"
      ? "habe"
      : m[1] === "Du"
        ? "hast"
        : m[1] === "Ihr"
          ? "habt"
          : m[1] === "Sie"
            ? aux
            : m[1] === "Er" ||
                m[1] === "Meine Schwester" ||
                m[1] === "Mein Bruder"
              ? "hat"
              : "haben";
  if (aux === allowed && (m[1] !== "Sie" || /^(?:haben|hat)$/u.test(aux)))
    offer(
      "deTravel",
      m.indices![2]![0],
      aux,
      aux === "habe"
        ? "bin"
        : aux === "hast"
          ? "bist"
          : aux === "hat"
            ? "ist"
            : aux === "habt"
              ? "seid"
              : "sind",
    );
}

function governedGroups(sentence: string, offer: Offer) {
  // The reflexive and final verb establish that bei introduces the
  // person being thanked or addressed. A pronoun on its own is valid.
  const contact =
    /\b(?:mich|dich|sich|uns|euch) (?:heute |gestern |auch |noch |schon |endlich |persönlich )?bei (mein|dein|sein|ihr|Ihr|unser) (?:Bruder|Vater|Onkel|Sohn|Mann|Chef|Lehrer|Arbeitgeber|Direktor|Freund|Trainer|Professor|Betreuer|Vermieter) (?:für|über|wegen) (?:[\p{L}-]+ ){1,8}(?:bedanken|bedankt|entschuldigen|entschuldigt|beschweren|beschwert)(?=$|,)/du.exec(
      sentence,
    );
  if (contact)
    offer(
      "deDatFrame",
      contact.indices![1]![0],
      contact[1]!,
      contact[1]! + "em",
      "bei",
    );
  // End the prepositional phrase at a finite verb. This prevents a noun
  // inside an extended participial modifier from looking like its head.
  // Mängel is also plural after trotz der.
  const adj =
    // Read the missing ending only before the actual plural noun. A following participle can make an apparent stem an adverb.
    /^((?:Wegen|Aufgrund|Angesichts|Trotz|Ungeachtet|Infolge) (?:der|dieser|jener|solcher)) (?:(?:stark|stetig|ständig|weiter|rasch|nach wie vor|immer noch|teilweise|äußerst|besonders) ){0,2}((?:steigend|sinkend|wachsend|fehlend|anhaltend|bestehend|zunehmend|erheblich|deutlich|widersprüchlich|unterschiedlich|zahlreich|schwerwiegend|gewichtig|erwartet|neu|ungeklärt|geändert|offen|zusätzlich|finanziell|politisch|wirtschaftlich|hoh|gering|schwierig|groß|wiederholt)e?|hoch) (?:Kosten|Mängel|Preise|Einnahmen|Ausgaben|Zahlen|Anforderungen|Probleme|Schwierigkeiten|Unterschiede|Fragen|Rückfragen|Nachfragen|Einwände|Bedenken|Beschwerden|Verzögerungen|Spannungen|Änderungen|Angaben|Aussagen|Belege|Hinweise|Ergebnisse|Daten|Risiken|Vorschläge|Maßnahmen|Umstände|Folgen|Einschränkungen|Möglichkeiten) (?=(?:ist|sind|war|waren|bleibt|bleiben|blieb|blieben|wird|werden|wurde|wurden|musste|mussten|muss|müssen|konnte|konnten|hat|haben|hatte|hatten|sollte|sollten|kann|können|hielt|hielten|forderte|forderten|beschloss|beschlossen|entschied|entschieden|verzichtete|verzichteten|lehnte|lehnten|kam|kamen) )/du.exec(
      sentence,
    );
  // Hoch loses its c before an inflectional ending, whereas an existing e supplies the first part of -en.
  if (adj) {
    const stem = adj[2]!.replace(/e$/u, "").replace(/^hoch$/u, "hoh");
    offer("deAdjEn", adj.indices![2]![0], adj[2]!, stem + "en", adj[1]);
  }
  // Den is dative plural in Rechnung tragen. Only listed plural
  // surfaces lack the final -n here. Preserve Regeln, Interessen and PCs.
  // Compare whole function words. The adverb kaum ends in um but does
  // not introduce a second prepositional phrase.
  const account =
    /\b(?:trage|trägt|tragen|trug|trugen) (?:damit |auch |dabei |hier |bereits )?den (?:(?:[\p{Ll}-]+en|besonders|sehr|anderen) ){0,3}(Bedürfnisse|Einwände|Wünsche|Vorschläge|Beschlüsse|Ergebnisse|Unterschiede|Umstände|Ansprüche|Erfordernisse|Probleme|Aspekte|Verhältnisse|Fortschritte) (?:[\p{L}-]+ ){0,6}Rechnung(?=$|,)/du.exec(
      sentence,
    );
  if (
    account &&
    !/(?:^| )(?:und|oder|aber|bei|für|über|durch|in|an|mit|auf|um|ohne) /u.test(
      account[0],
    )
  )
    offer("deAccount", account.indices![1]![0], account[1]!, account[1]! + "n");
  // The raised antecedent is a plural reference, not a location.
  const basis =
    /^(?:Die|Alle|Diese|Beide|Jene|Mehrere) (?:genannten |angeführten |angegebenen |vorliegenden |wichtigsten )?(?:Urteile|Quellen|Daten|Gesichtspunkte|Gründe|Argumente|Gutachten|Grundsätze|Entscheidungen|Vorschriften|Regeln|Artikel|Beispiele|Belege|Zahlen|Fakten|Angaben|Studien|Annahmen|Untersuchungen|Vereinbarungen), auf (denen) sich (?:der|die|das|unser|unsere|ihr|sein) (?:\p{Ll}+e )?\p{Lu}[\p{L}-]+ (?:hier |dabei |ausdrücklich |immer wieder |vor allem )?(beruft|stützt|bezieht), /du.exec(
      sentence,
    );
  if (basis)
    offer(
      "deBasis",
      basis.indices![1]![0],
      "denen",
      "die",
      basis[2] === "beruft"
        ? "sich auf etwas berufen"
        : basis[2] === "stützt"
          ? "sich auf etwas stützen"
          : "sich auf etwas beziehen",
    );
}

// Two distinct people joined by und determine plural number. Avoid
// treating an apposition, an individual with two roles or oder as two.
function familySubjects(sentence: string, offer: Offer) {
  const m =
    /^((?:Mein|Dein|Sein|Ihr|Unser) (?:Bruder|Vater|Onkel|Sohn|Mann|Großvater) und (?:meine|deine|seine|ihre|unsere) (?:Schwester|Frau|Mutter|Tante|Tochter|Großmutter)|(?:Meine|Deine|Seine|Ihre|Unsere) (?:Schwester|Frau|Mutter|Tante|Tochter|Großmutter) und (?:mein|dein|sein|ihr|unser) (?:Bruder|Vater|Onkel|Sohn|Mann|Großvater)) (plant|lebt|wohnt|arbeitet|spielt|wartet|lernt|reist|studiert|kauft|besucht|macht|kommt|geht) (?=(?:in|im|seit|bei|an|am|eine|einen|ein|zusammen|heute|morgen|jetzt|jeden|gemeinsam|oft|beide|immer|auf|nach|schon|regelmäßig) )/du.exec(
      sentence,
    );
  if (m) {
    const verb = m[2]!;
    offer(
      "deFamily",
      m.indices![2]![0],
      verb,
      verb.replace(/t$/u, verb.endsWith("et") ? "n" : "en"),
      m[1],
    );
  }
  const head =
    // An amount remains singular across a genitive group of fees or costs even with a date of publication.
    /^Die (Bedeutung|Tragweite|Auswirkung|Entwicklung|Zahl|Anzahl|Summe|Bewertung|Reichweite|Höhe) der (?:(?:damals|früher|hier|zuvor|erst|später|noch|bereits|unter Vorbehalt|kürzlich|erstmals|gemeinsam|einstimmig|damaligen|verfügbaren|gemeldeten|veröffentlichten|neuen|geänderten|vorgeschlagenen|betroffenen|beiden|jüngsten|angeführten|beschlossenen|getroffenen|genannten|erhobenen|befragten|vorliegenden|vorläufigen|ermittelten|zusätzlichen|tatsächlichen|jährlichen|anfallenden|erwarteten) ){0,6}(?:Zahlen|Daten|Ergebnisse|Fälle|Anträge|Ereignisse|Verträge|Zusagen|Beschlüsse|Veränderungen|Entscheidungen|Maßnahmen|Beobachtungen|Vorschläge|Einwände|Folgen|Angaben|Kosten|Gebühren|Ausgaben|Preise|Beiträge|Einnahmen) (wurden|werden|waren|sind) (?:(?:gestern|mehrfach|im Parlament|in der Sitzung|in der Debatte|in den Medien|in der Presse|erst|bisher|oft|häufig|schon|Monate|Jahre|später|nach der Anmeldung|nach der Buchung|nach dem Kauf|nach dem Abschluss|danach|noch|heute|damals|nie|nicht|wirklich|vollständig|deutlich|allmählich|lange|kaum|zunächst|schließlich|immer|wieder) ){0,5}(?:bekannt gegeben|bekanntgegeben|bekannt|erkennbar|klar|deutlich|sichtbar|offensichtlich|unterschätzt|überschätzt|erkannt|bestätigt|erfasst|erläutert|untersucht|veröffentlicht|hervorgehoben|diskutiert)(?=$|,)/du.exec(
      sentence,
    );
  if (head) {
    const form = head[2]!;
    offer(
      "deHead",
      head.indices![2]![0],
      form,
      form === "wurden"
        ? "wurde"
        : form === "werden"
          ? "wird"
          : form === "waren"
            ? "war"
            : "ist",
      head[1],
    );
  }
}

// The action must belong to this exact verb group. A complete passive
// with worden sein or a description of a change of state is different.
function passiveCluster(sentence: string, offer: Offer) {
  const order =
    /(?:^|, )(?:[Oo]b|[Dd]ass|[Ww]eil|[Oo]bwohl) (?:der|die|das|ein|eine|dieser|diese|dieses) (?:\p{Ll}+e )?\p{Lu}[\p{L}-]+ (?:(?:rechtzeitig|bereits|wohl|noch|überhaupt|vielleicht|nicht|zuvor|damals|schon|wirklich|früher|gestern|auch|schneller|anders|vorher|am Montag|in diesem Fall) ){0,4}((vermieden|verhindert|behoben|festgestellt|entdeckt|gelöst|erkannt|untersucht|gemeldet|geprüft|abgeschlossen|beantwortet|bezahlt|erledigt|überarbeitet|veröffentlicht|verbessert|erreicht|eingereicht|abgegeben|berücksichtigt|aufgeklärt|geändert|genehmigt|getroffen|informiert|zugelassen|entschieden|erhoben|verschickt) werden (hätte|hätten|hat|haben|hatte|hatten) (können|müssen|dürfen|sollen))(?=$|,)/du.exec(
      sentence,
    );
  if (order)
    offer(
      "dePassiveCluster",
      order.indices![1]![0],
      order[1]!,
      order[3] + " " + order[2] + " werden " + order[4],
      order[3],
    );
  const infinitive =
    /(?:^| )(?:hätte|hätten|habe|hat|haben|hatte|hatten) (?:[\p{L}-]+ ){0,10}(?:geprüft|vermieden|erhoben|beantwortet|gemeldet|abgeschlossen|verhindert|bezahlt|eingereicht|erledigt|besprochen|zugelassen|festgestellt|getroffen|entschieden|kontrolliert|beantragt|erreicht|genehmigt|befragt|abgelehnt|veröffentlicht|geändert|überarbeitet|untersucht|bearbeitet) (geworden) (können|müssen|sollen|dürfen)(?=$|,)/du.exec(
      sentence,
    );
  if (infinitive)
    offer(
      "dePassiveOrder",
      infinitive.indices![1]![0],
      "geworden",
      "werden",
      infinitive[2],
    );
}

// The relative pronoun and an explicit personal subject have distinct
// roles. A modal at the end lets us check the transitive infinitive;
// der as the subject of its own relative must remain untouched.
function relativeObjects(sentence: string, offer: Offer) {
  const m =
    /(?:^| )(?:[Dd]er|[Ee]in|[Dd]en|[Ee]inen|[Dd]iesen|[Uu]nseren|[Mm]einen) (?:[a-zäöüß-]+e[nr]? )?(?:Film|Kurs|Bericht|Roman|Vortrag|Text|Vertrag|Termin|Beitrag|Artikel|Antrag|Plan|Brief|Vorschlag|Anbieter|Bescheid|Mitarbeiter|Lehrer|Nachbarn|Professor|Entwurf|Workshop|Nachweis|Fragebogen)(?: an)?[,] (der) (?:ich|wir|er|sie|du|ihr|Sie) (?:(?:heute|morgen|gestern|bald|nie|noch|nicht|schon|wirklich|auch|selbst|gemeinsam|unbedingt|gerne|gern|später|spätestens|rechtzeitig|persönlich|nächste Woche|wieder|am Wochenende|neben der Arbeit|heute Abend|seit Jahren) ){0,5}(besuchen|einreichen|abgeben|sehen|prüfen|lesen|abholen|vorlegen|überarbeiten|ausfüllen|kennenlernen|unterschreiben|verstehen|empfehlen|vereinbaren|wählen|buchen|anrufen|behalten|absagen|treffen|schreiben|abschließen|annehmen|erreichen|schicken|erhalten|veröffentlichen|vorstellen|besprechen) (?:muss|musste|müssen|mussten|musst|kann|können|konnte|konnten|kannst|möchte|möchten|möchtest|will|wollte|wollen|wollten|soll|sollen|sollte|sollten|darf|dürfen|werde|werden|wird)(?=$|,)/du.exec(
      sentence,
    );
  if (m) offer("deObjectRelative", m.indices![1]![0], "der", "den", m[2]);
  // Use only an abstract feminine referent and one of three accusative
  // governors. Basieren, beruhen and physical locations are different.
  // A feminine abstract source is different from the physical place
  // where someone is supporting themselves. Keep local dative readings.
  // Hypothese is a feminine head, subject to the same verb and case constraints.
  const source =
    /^(?:Die|Diese|Eine|Jene) (?:[a-zäöüß-]+e )?(?:Hypothese|Prämisse|Erkenntnis|Prüfung|Grundannahme|Beobachtung|Messung|Darstellung|Einschätzung|Annahme|Studie|Quelle|Aussage|These|Vorschrift|Regel|Entscheidung|Vereinbarung|Theorie|Untersuchung|Analyse|Statistik|Bestimmung|Grundlage|Behauptung|Auffassung|Erhebung|Prognose|Empfehlung|Methode), auf (der) sich (?:der|die|das|ihre|seine|unsere|meine|unser|mein|ihr|sein) (?:[a-zäöüß-]+e )?(?:Einwand|Vorschlag|Bewertung|Behauptung|These|Argument|Einschätzung|Antrag|Plan|Forderung|Erklärung|Argumentation|Analyse|Untersuchung|Autorin|Autor|Forscher|Forscherin|Bericht|Artikel|Gutachten|Modell|Kritik|Entscheidung|Ansicht|Text|Begründung|Schlussfolgerung|Experte|Expertin|Gericht|Urteil|Studie|Prognose|Aussage|Theorie) (?:hier |dabei |wiederholt |vor allem |ausdrücklich )?(beruft|stützt|bezieht), /du.exec(
      sentence,
    );
  if (source)
    offer(
      "deBasisFeminine",
      source.indices![1]![0],
      "der",
      "die",
      source[2] === "beruft"
        ? "sich auf etwas berufen"
        : source[2] === "stützt"
          ? "sich auf etwas stützen"
          : "sich auf etwas beziehen",
    );
}

// Keep the dative object of begegnen and change only the auxiliary.
// Require an explicit pronoun with a matching form and a final participle.
// A place between the dative person and the participle is not a new verb.
function encounter(sentence: string, offer: Offer) {
  const m =
    /(?:^| )(?:(Ich|Wir|Du|Er|Sie|Ihr) (habe|haben|hast|hat|habt)|(habe|haben|hast|hat|habt) (ich|wir|du|er|sie|ihr|Sie)) (?:(?:schon|auch|gestern|heute|früher|zufällig|plötzlich|wieder|einmal|nie|dort|hier|oft|noch|zum ersten Mal|auf dem Heimweg|am Bahnhof|im Park|in der Stadt) ){0,4}(?:(?:einem|einer|meinem|meiner|meinen|seinem|seiner|seinen|ihrem|ihrer|ihren|unserem|unserer|unseren|dem|der|den) (?:[\p{Ll}-]+en )?(?:\p{Lu}[\p{L}-]+)|ihm|ihr|ihnen|uns|dir|mir|euch|einander) (?:(?:wieder|zufällig|dort|schon|heute|gestern|damals|früher|neulich|kurz|unerwartet|plötzlich|am (?:Bahnhof|Flughafen|Eingang|Rathaus|Markt|Wochenende)|auf (?:dem (?:Bahnsteig|Markt|Heimweg|Weg)|der (?:Straße|Konferenz|Tagung|Reise))|im (?:Park|Bus|Zug|Kino|Flur|Museum|Supermarkt)|in der (?:Stadt|Schule|Bibliothek)|aus der (?:Schulzeit|Schule|Nachbarschaft)) ){0,3}begegnet(?=$|,)/du.exec(
      sentence,
    );
  if (!m) return;
  const subject = (m[1] ?? m[4]!).toLowerCase(),
    aux = m[2] ?? m[3]!;
  const allowed =
    subject === "sie"
      ? aux === "haben" || aux === "hat"
      : subject === "ich"
        ? aux === "habe"
        : subject === "du"
          ? aux === "hast"
          : subject === "wir"
            ? aux === "haben"
            : subject === "ihr"
              ? aux === "habt"
              : aux === "hat";
  if (allowed)
    offer(
      "deEncounter",
      (m.indices![2] ?? m.indices![3]!)[0],
      aux,
      aux === "habe"
        ? "bin"
        : aux === "hast"
          ? "bist"
          : aux === "hat"
            ? "ist"
            : aux === "habt"
              ? "seid"
              : "sind",
    );
}

// In a finite modal passive only the modal moves. A passive perfect
// with an Ersatzinfinitiv instead moves a form of haben, and the same
// internal order must not be proposed as two separate edits.
function subordinatePassives(sentence: string, offer: Offer) {
  // A past investigation can also have uncovered or demonstrated an issue.
  // Match these as participles only within the passive modal frame.
  const group =
    /(?:^|, )(?:[Oo]b|[Dd]ass|[Ww]eil|[Oo]bwohl|[Ww]enn) (?:der|das|die|dieser|diese|dieses|ein|eine|unser|unsere) (?:[\p{Ll}-]+e )?\p{Lu}[\p{L}-]+ (?:(?:rechtzeitig|tatsächlich|dann|erst|sofort|noch|einmal|nicht|schon|wieder|zuvor|morgen|heute|wohl|früher|später|wirklich|auch|damals|gestern|schneller|anders|endlich|unter diesen Umständen|in diesem Fall|bis morgen|am Freitag) ){0,4}(((?:soll|muss|kann|darf|sollte|musste|konnte|durfte|könnte|müsste|dürfte|sollen|müssen|dürfen|können|sollten|mussten|konnten|durften|könnten|müssten|dürften) )?(aufgedeckt|eröffnet|unterzeichnet|bewiesen|nachgewiesen|vermieden|verhindert|behoben|festgestellt|entdeckt|gelöst|erkannt|untersucht|gemeldet|geprüft|abgeschlossen|beantwortet|bezahlt|erledigt|überarbeitet|veröffentlicht|verbessert|erreicht|eingereicht|abgegeben|berücksichtigt|aufgeklärt|geändert|genehmigt|getroffen|informiert|zugelassen|entschieden|erhoben|verschickt|eingehalten|diskutiert|besprochen|unterschrieben|gesperrt|bewilligt|abgelehnt|bestätigt|eingeführt|behandelt|umgesetzt|verschoben|abgesagt) werden(?: (können|müssen|dürfen|sollen) (hätte|hätten|hat|haben|hatte|hatten))?)(?=$|,)/du.exec(
      sentence,
    );
  if (group) {
    const modal = group[2]?.trim(),
      action = group[3]!,
      other = group[4],
      aux = group[5];
    if (modal && !other)
      offer(
        "deFinitePassiveModal",
        group.indices![1]![0],
        group[1]!,
        action + " werden " + modal,
        modal,
      );
    if (!modal && other && aux)
      offer(
        "dePassiveCluster",
        group.indices![1]![0],
        group[1]!,
        aux + " " + action + " werden " + other,
        aux,
      );
  }
  // Without the final infinitive, wären ... vermieden worden can instead
  // be a complete passive. Restrict the replacement to a modal reading.
  const past =
    /(?:^| )([Ww]ären?) (?:(?:der|die|das|ein|eine|dieser|diese|dieses|viele|mehrere|alle|einige|solche|zwei|drei|unsere|unser|beide|zahlreiche) (?:\p{Ll}+e[nrs]? )?\p{Lu}[\p{L}-]+|er|sie|es) (?:(?:auch|schon|noch|immer|früher|rechtzeitig|nie|nicht|wohl|damals|bereits|längst|leicht|sofort|anders|unter diesen Umständen) ){0,3}(?:vermieden|verhindert|behoben|gelöst|entdeckt|erkannt|informiert|verschickt|benachrichtigt|geschützt|gerettet|gestoppt|abgeschlossen|geprüft|verschoben|bezahlt|erledigt|geändert|gesperrt|veröffentlicht|geklärt|geräumt|beantwortet|eingehalten|bewilligt|entschieden|vorbereitet|getroffen|abgesagt|getestet|reduziert) werden (?:können|müssen|dürfen|sollen)(?=$|,| wenn )/du.exec(
      sentence,
    );
  if (past)
    offer(
      "deConditionalPassiveModal",
      past.indices![1]![0],
      past[1]!,
      past[1]!.startsWith("W")
        ? past[1] === "Wäre"
          ? "Hätte"
          : "Hätten"
        : past[1] === "wäre"
          ? "hätte"
          : "hätten",
    );
}

// Separate the plural object governed by gerecht werden from a free
// accusative and leave existing -n and -s endings intact.
function fullCaseFrames(sentence: string, offer: Offer) {
  const m =
    /\b(?:werde|wirst|wird|werden|werdet|wurde|wurden|würde|würden) (?:damit |auch |dabei |hier |bereits )?den (?:[\p{Ll}-]+en ){0,3}(Bedürfnisse|Einwände|Wünsche|Vorschläge|Ergebnisse|Unterschiede|Umstände|Ansprüche|Erfordernisse|Probleme|Aspekte|Verhältnisse|Ziele|Belange|Grundsätze|Zwecke) (?:de[rs] (?:[\p{Ll}-]+en ){0,2}\p{Lu}[\p{L}-]+ )?(?:(?:nicht|kaum|völlig|vollständig|nur|teilweise|mehr|immer|ganz|wirklich|noch|ausreichend|hinreichend|besser|zugleich|gleichermaßen|in vollem Umfang) ){0,3}gerecht(?=$|,)/du.exec(
      sentence,
    );
  if (m) offer("deGerecht", m.indices![1]![0], m[1]!, m[1]! + "n");
  // In bedürfen, the same visible noun can be either an argument or
  // the subject. Require a separate overt subject and a confirmed gender.
  // A plural subject also licenses a singular genitive object after bedürfen.
  // A quantified plural like manche Details also governs bedürfen. Keep the finite verb and the genitive together.
  const need =
    /^(?:(?:Die|Diese|Beide|Alle|Manche|Mehrere|Einige|Unsere) (?:[a-zäöüß-]+en )?(?:Daten|Details|Regeln|Argumente|Entscheidungen|Verfahren|Pläne|Konzepte|Projekte|Entwürfe|Begriffe|Einwände|Fragen|Angaben|Bedingungen|Anträge|Vorschläge|Ergebnisse|Maßnahmen|Aussagen|Modelle|Abweichungen|Vorgänge|Fälle|Beobachtungen|Änderungen|Richtlinien|Formulierungen) (?:bedürfen|bedurften)|(?:Es|Dies|Das|Sie|Er|Diese (?:Regelung|Frage|Entscheidung|Maßnahme|Änderung|Angelegenheit)|Die (?:Frage|Entscheidung|Umsetzung|Angelegenheit|Änderung|Maßnahme|Regelung|Prüfung)|Der (?:Entwurf|Vorschlag|Antrag|Plan|Fall)|Das (?:Vorhaben|Gesetz|Projekt|Verfahren)) (?:bedarf|bedurfte)) (?:noch |auch |hier |daher |allerdings )?((einen|eine) ((?:[\p{Ll}-]+e[n]? )?)(?:(Vergleich|Plan|Hinweis|Überblick|Beschluss|Schritt|Vorschlag|Antrag|Nachweis|Vertrag|Bericht|Grund)|(Prüfung|Klärung|Erklärung|Genehmigung|Zustimmung|Begründung|Bestätigung|Untersuchung|Analyse|Änderung|Lösung|Vereinbarung|Überarbeitung|Entscheidung|Erlaubnis|Absprache|Erläuterung)))(?=$|,| (?:der|des|durch|von|für|über|mit|zu|zwischen|damit) )/du.exec(
      sentence,
    );
  if (need) {
    const determiner = need[2]!,
      adj = need[3]!,
      noun = need[4] ?? need[5]!;
    if (determiner === "eine" && need[5] && (!adj || adj.endsWith("e ")))
      offer(
        "deBedarf",
        need.indices![1]![0],
        need[1]!,
        "einer " + adj.replace(/e $/u, "en ") + noun,
      );
    if (determiner === "einen" && need[4] && (!adj || adj.endsWith("en ")))
      offer(
        "deBedarf",
        need.indices![1]![0],
        need[1]!,
        "eines " +
          adj +
          noun +
          (noun.endsWith("s") || noun === "Grund" ? "es" : "s"),
      );
  }
}

// Once the initial prepositional phrase is closed, put the finite
// verb before the subject. Do not apply V2 inside a subordinate clause.
function longerSubjects(sentence: string, offer: Offer) {
  const first =
    /^((?:Nicht zuletzt |Auch |Gerade )?(?:[Aa]ngesichts|[Tt]rotz|[Ww]egen|[Aa]ufgrund|[Uu]ngeachtet) der (?:[\p{Ll}-]+en )?(?:Widersprüche|Verzögerungen|Bedenken|Probleme|Einwände|Kosten|Umstände|Kritik|Lage|Risiken|Ereignisse|Schwierigkeiten|Unterschiede|Ergebnisse|Entwicklung|Änderungen|Beweislage|Fragen|Unsicherheit|Nachfrage|Beschwerden)) (((?:ein|eine|der|das|die) (?:[\p{Ll}-]+e[rs]? )?(?:Anhörung|Überprüfung|Prüfung|Untersuchung|Entscheidung|Klärung|Vereinbarung|Änderung|Überarbeitung|Diskussion|Kompromiss|Vergleich|Lösung|Vorgehen|Rücktritt|Erfolg|Abschluss|Neuanfang|Gespräch|Reaktion|Einigung|Verhandlung|Korrektur|Verschiebung|Anpassung)) (ist|war|erscheint|bleibt|schien|wird|wurde)) (?=(?:(?:sehr|immer|noch|weiterhin|dringend|kaum|nicht|mehr|absolut|unbedingt|zwingend|durchaus|jedoch|nach wie vor|wirklich|heute|politisch|rechtlich) ){0,3}(?:erforderlich|notwendig|unumgänglich|unvermeidlich|unwahrscheinlich|wahrscheinlich|möglich|unmöglich|wichtig|denkbar|sinnvoll|schwierig|unrealistisch|ausgeschlossen|ratsam|unerlässlich|wünschenswert|offen|angemessen|realistisch|fraglich)\b)/du.exec(
      sentence,
    );
  if (first)
    offer(
      "deFirstField",
      first.indices![2]![0],
      first[2]!,
      first[4] + " " + first[3],
      first[1],
    );
  // The second comma closes an embedded question. Never apply the
  // singular head inside the question or across a coordinated subject.
  // The main-clause adverb dennoch does not change the subject Frage.
  const topic =
    /^Die (Frage|Entscheidung|Überlegung|Ungewissheit|Sorge|Vermutung|Annahme), (?:ob|wie|warum|wann|weshalb|inwieweit|inwiefern|unter welchen Bedingungen|dass) (?:[\p{L}-]+ ){1,15}(?:[a-zäöüß-]{3,}(?:t|en)|war|ist|sind|kann|soll|muss|wird|darf|hat|sei), (bleiben|sind|waren|werden|wurden) (?:(?:zunächst|noch|weiterhin|dennoch|bislang|bisher|nicht|bis heute|immer|lange) ){0,3}(?:offen|ungeklärt|umstritten|unbeantwortet|unbegründet|unklar|unentschieden|unbewiesen|berechtigt|entscheidend|zentral|wichtig|aktuell|unverändert|unbehandelt|problematisch|relevant|unbeachtet|unwidersprochen|beantwortet|geklärt|diskutiert|bestätigt|widerlegt)(?=$|,)/du.exec(
      sentence,
    );
  if (topic) {
    const finite = topic[2]!;
    offer(
      // This agreement belongs to the matrix clause after the second comma.
      "deTopicHead",
      topic.indices![2]![0],
      finite,
      finite === "bleiben"
        ? "bleibt"
        : finite === "sind"
          ? "ist"
          : finite === "waren"
            ? "war"
            : finite === "wurden"
              ? "wurde"
              : "wird",
      topic[1],
    );
  }
}

// Inspect only a complete zu-infinitive in a licensed complement.
// A second infinitive elsewhere can legitimately need its own zu.
function repeatedZu(sentence: string, offer: Offer) {
  const m =
    /(?: beschlossen| beabsichtigt| versäumt| beschloss| versucht| geplant| vorgehabt| angekündigt| versprach| versprochen| gebeten| entschieden| zugesagt| vor), (?:[\p{L}-]+ ){1,9}(\p{Ll}+zu\p{Ll}+ zu)$/du.exec(
      sentence,
    );
  if (!m) return;
  const word = m[1]!.slice(0, -3);
  if (Object.values(separable).includes(word))
    offer("deOnceZu", m.indices![1]![0], m[1]!, word, word);
}

export function extendedGermanClauses(sentence: string, offer: Offer) {
  // Agreement and the local edits below refer to the unchanged draft.
  germanSubjects(sentence, offer);
  germanFrames(sentence, offer);
  infinitiveGroup(sentence, offer);
  travel(sentence, offer);
  governedGroups(sentence, offer);
  familySubjects(sentence, offer);
  passiveCluster(sentence, offer);
  // Distinguish the role of each noun and the local verb group
  // before making any change to a word, ending or position.
  relativeObjects(sentence, offer);
  encounter(sentence, offer);
  subordinatePassives(sentence, offer);
  fullCaseFrames(sentence, offer);
  longerSubjects(sentence, offer);
  repeatedZu(sentence, offer);
}
