// Check the local object and its verb before offering a change. Keeping
// a finite list of governing forms avoids guessing from a spelling suffix.
import type { Offer } from "./advanced-writing";

function englishComplements(text: string, offer: Offer) {
  // The object is an explicit person after an *active* causative. Do
  // not delete to in "was made to", "made a plan to" or "paid us to".
  const make =
    /^(?:I|We|You|She|He|They|It|(?:My|Your|Her|His|Our|Their|The) (?:new |old |former |previous |local |strict |long |unexpected )?(?:teacher|manager|coach|director|employer|boss|parent|parents|father|mother|neighbours|family|committee|company|team|police|judge|supervisor|tutor|delay|storm|weather|decision|result|news|change|noise|announcement|rule|law)) (?:always |often |sometimes |even |also |usually |really |finally |never )?(?:made|makes|make) (?:me|you|him|her|us|them) (to (?:wear|run|wait|rewrite|write|do|read|prepare|work|pay|leave|stay|clean|return|think|miss|take|sign|repeat|change|cancel|reconsider|apologise|apologize|study|accept|choose|start|finish|stop|go|come|explain|walk|stand|sit|feel|laugh|cry|realise|realize|understand|believe|practise|practice|check|complete|use|watch|help|speak|answer))(?=$|,| )/du.exec(
      text,
    );
  if (make)
    offer("enCausative", make.indices![1]![0], make[1]!, make[1]!.slice(3));

  // Require a following object for manage, to keep nominal activities
  // (e.g. managed training or managed marketing) out of this rule.
  const success =
    /\b(managed|manage|manages) (finding|completing|giving|reaching|persuading|receiving|obtaining|resolving|solving|finishing|getting|saving|securing|catching|opening|avoiding|passing|helping|recovering|delivering|repairing|closing|preparing|making|winning) (?=(?:an?|the|our|their|his|her|this|these|all|both|enough|some|consistent|clear|convincing|detailed|accurate|useful|reliable|new|correct|my|your) [a-z-])/du.exec(
      text,
    );
  if (
    success &&
    /(?:^| )(?:I|[Yy]ou|[Hh]e|[Ss]he|[Tt]hey|[Ww]e|(?:(?:the|The|our|Our|my|My|his|His|her|Her|their|Their) (?:[a-z-]+ ){0,2}(?:witnesses|students?|officers?|volunteers?|researchers?|teacher|manager|directors?|experts?|team|company|doctor|workers?|committee|children|friends?|neighbours?|author|applicants?|candidates?|engineers?|auditors?|group))) (?:finally |even |just |eventually |still |barely |also )?$/u.test(
      text.slice(0, success.index),
    )
  ) {
    const action = success[2]!;
    const base =
      action === "getting"
        ? "get"
        : action === "winning"
          ? "win"
          : action.slice(0, -3) +
            (/^(?:complet|giv|persuad|receiv|resolv|solv|sav|secur|clos|prepar|mak)ing$/u.test(
              action,
            )
              ? "e"
              : "");
    offer("enManaged", success.indices![2]![0], action, "to " + base);
  }
  // Deny can also take a noun or a that-clause. Only the perfect
  // infinitive here clearly expresses an action prior to the denial.
  const denial =
    // Denying a completed disclosure takes the same perfect gerund as denying a leak.
    /\b(?:deny|denied|denies) (to have) (?:ever |already |previously |personally |deliberately )?(?:seen|met|written|read|signed|sent|taken|known|agreed|received|made|visited|heard|told|spoken|provided|used|broken|done|altered|falsified|accepted|asked|approved|been|leaked|disclosed|revealed|published|released|withheld|shared|worked|had|offered|said|tried|changed|bought|sold|stolen|copied|discussed|paid|chosen|given)\b/du.exec(
      text,
    );
  if (denial)
    offer("enDenyEarlier", denial.indices![1]![0], "to have", "having");

  // A noun before "against what" can itself be the object of compare or
  // weigh. Only a sentence-initial antecedent or an explicit copular
  // presentation establishes a relative here. A stranded preposition
  // or a time adjunct ("what we measured the week before") also blocks it.
  const against =
    /^(?:(?:These|Those) are |(?:This|That|It) is )?(?:The|the|our|Our|these|These|those|Those|their|Their) (?:original |proposed |new |same |current |accepted |existing |relevant |main )?(criteria|criterion|standards?|benchmarks?|principles?|rules?|norms?|findings|observations|measures?|targets?|results|guidelines|requirements) against (what) (?:(?:our|your|their|the|this|that|each|all|these|both) (?:[a-z-]+ ){0,2}[a-z-]+ (?:should be|is|are|has been|have been|will be|was|were|can be|must be|could be|might be) (?:measured|assessed|evaluated|tested|judged|compared|checked)|(?:we|you|they|I) (?:measure|assess|evaluate|test|judge|compare|check)(?:d|ed)? (?:the|each|these|all|our|this|their) (?:[a-z-]+ ){0,2}(?:results?|proposals?|applications?|polic(?:y|ies)|performances?|projects?|progress|success|candidates?|students?|outcomes?|work|claims?|products?|quality|findings|data|theor(?:y|ies)|reports?|costs?|impact|evidence|models?|figures|hypothesis))(?=$|,| (?:is|are|has|have|was|were|will|must|still|remain|remains|seem|seems|may|should|can|need|needs|in|by)\b)/du.exec(
      text,
    );
  if (against)
    offer(
      "enAgainstWhich",
      against.indices![2]![0],
      "what",
      "which",
      against[1],
    );
}
const simplePast = new Map(
  Object.entries({
    agreed: "agree",
    admitted: "admit",
    refused: "refuse",
    declined: "decline",
    offered: "offer",
    asked: "ask",
    denied: "deny",
    accepted: "accept",
    failed: "fail",
    acknowledged: "acknowledge",
    discussed: "discuss",
    addressed: "address",
    mentioned: "mention",
    challenged: "challenge",
    considered: "consider",
    signed: "sign",
    approved: "approve",
    provided: "provide",
    proposed: "propose",
    realised: "realise",
    realized: "realize",
    decided: "decide",
    promised: "promise",
    claimed: "claim",
    said: "say",
    gave: "give",
    knew: "know",
    allowed: "allow",
    damaged: "damage",
    destroyed: "destroy",
    delayed: "delay",
    caused: "cause",
    showed: "show",
    changed: "change",
    revealed: "reveal",
    proved: "prove",
    confirmed: "confirm",
    reduced: "reduce",
    increased: "increase",
    improved: "improve",
    affected: "affect",
    prevented: "prevent",
    led: "lead",
    forced: "force",
    made: "make",
    raised: "raise",
  }),
);

function englishOpenings(text: string, offer: Offer) {
  // An auxiliary is present: preserve it. Exclude an attributive participle
  // ("rarely seen photographs") and general time subjects like "a day".
  const inverted =
    /^(Never|Seldom|Rarely|Only then|At no point|Never before|Only once) ((I|he|she|we|you|they|it|(?:(?:such |even )?(?:an?|the|this|these|those|our|their|his|her|my) )(?:(?:single|small|large|simple|short|minor|public|private|local|national|previous|new|recent|different|individual|official|independent|ordinary|important|original|other|final|first|last|similar|same|two|three|few|young|experienced|such|published|unexpected|influential|poor|political|unusual|technical|scientific) ){0,3}(?:photographs?|students?|people|patients?|members|team|panel|committee|board|witnesses|workers|company|government|researchers?|scientists?|judges?|juries|court|readers?|writers?|authors?|experts?|analysts?|residents?|voters|institutions?|organisations?|organizations?|agencies|unions?|authorities|firms?|countries|children|schools?|reports?|studies|study|results|findings|proposals?|ideas?|arguments?|issues?|claims?|decisions?|changes?|policies|policy|problems?|events?|announcements?|cases?|images?|pictures?|statements?|publications?|documents?|books?|articles?|evidence|data|questions?|surveys?|campaigns?|examples?)(?: of (?:the|our|their) (?:committee|team|court|board|jury|staff|public|organisation|organization|government|council|panel|department|group|company|population))?) (has|had|have)) (?:been |ever |before |previously |already |quite )?(?:[a-z]+ed|seen|found|taken|given|received|shown|heard|done|known|made|met|gone|written|had|felt|come|grown|become|drawn|won|been|led|brought|begun)\b/du.exec(
      text,
    );
  if (inverted)
    offer(
      "enFronted",
      inverted.indices![2]![0],
      inverted[2]!,
      inverted[4] + " " + inverted[3],
      inverted[1],
    );

  // With a lexical past tense transfer the tense to did. For not only,
  // a second clause with its own subject disambiguates subject coordination.
  const past =
    /^(Not only|At no point|On no occasion|Under no circumstances|At no time|Only then|Never|Rarely|Seldom) (?:during (?:the|our|these) (?:talks|negotiations|trial|hearing|meeting|debate|interview|discussion|inquiry|investigation|course|journey|process|experiment|campaign|review|conference|project|period|proceedings|visit|consultation) )?((I|we|you|he|she|they|it|(?:the|our|their|his|her|its|this|those|these|my) (?:(?:new|earlier|original|local|main|recent|first|second|unexpected|proposed|initial|final|other|independent) ){0,2}[a-z-]+) ([a-z]+)) (?=to |the |our |their |my |its |his |her |these |this |a |an |that |any |such |whether |how |what )/du.exec(
      text,
    );
  if (
    past &&
    (past[1] !== "Not only" ||
      /, (?:but )?(?:it|she|he|we|they|you|I|this|the [a-z-]+) (?:also |even |further |then )/u.test(
        text,
      ))
  ) {
    const base = simplePast.get(past[4]!);
    if (base)
      offer(
        "enPastFronted",
        past.indices![2]![0],
        past[2]!,
        "did " + past[3] + " " + base,
        past[1],
      );
  }
}
function embeddedPassive(text: string, offer: Offer) {
  // A preceding noun selects an embedded question. Don't invert a direct
  // question or transform a subject question like "what was decided".
  const m =
    /\b(?:insight into|information (?:on|about|as to)|uncertainty about|questions? about|discussion (?:of|about)|evidence (?:of|about)|account of|explanation of|details (?:on|of|about)|doubts? about|understanding of|idea (?:about|of)|debate about|investigation into|clues? (?:about|as to)) (why|how|where|when) ((was|were|is|are) ((?:the|our|these|those|this|that|their|his|her|my) (?:(?:first|last|two|three|original|initial|revised|proposed|new|second|local|final|actual|official|remaining|earlier|main|other|current) ){0,3}[a-z-]+)) (?:actually |originally |initially |first |finally |previously |eventually )?(?:[a-z]+ed|taken|made|written|given|chosen|sent|found|drawn|known|built|seen|done|held|shown|brought|set|read|met|lost|paid|sold|kept|spent|withdrawn|left)\b/du.exec(
      text,
    );
  if (m) offer("enEmbedded", m.indices![2]![0], m[2]!, m[4] + " " + m[3], m[1]);
}
export function englishFrames(text: string, offer: Offer) {
  englishComplements(text, offer);
  englishOpenings(text, offer);
  embeddedPassive(text, offer);
}

// A preceding noun can be the true antecedent in "das Auto der
// Lehrerin, mit dem ...". Accept one initial noun group or one after a
// short presentation frame. Do not select the nearest noun in a chain.
function simpleAntecedent(prefix: string) {
  // A short discourse marker after Es gibt does not insert a new antecedent.
  const phrase = prefix.replace(
    /^(?:(?:Das|Es|Dies) (?:ist|sind|war|waren)|Es (?:gibt|gab)(?: jedoch| auch| noch| aber| allerdings)?|Hier (?:ist|sind)|(?:Ich|Wir|Er|Sie) (?:kenne|kennen|kennt|sehe|sehen|sieht|sah|sahen|trafen|traf)) /u,
    "",
  );
  return /^(?:(?:[Dd]er|[Dd]en|[Dd]em|[Dd]as|[Dd]ie|[Ee]in(?:e|en|em|er)?|[Dd]ies(?:e|er|es)|[Mm]ein(?:e|en)?|[Uu]nser(?:e)?|[Ss]ein(?:e)?|[Ii]hr(?:e)?|[Aa]lle|[Bb]eide|[Vv]iele|[Mm]ehrere|[Ww]enige|[Ee]inige) )?(?:[a-zäöüß-]+e[nrs]? )?$/u.test(
    phrase,
  );
}
// The agreement of a relative pronoun is not the case of the antecedent.
// A masculine/neuter singular relative with mit takes dem; a preceding
// plural selects denen. A determiner introducing a noun is left alone.
function relativeObjects(text: string, offer: Offer) {
  const m =
    /\b(Lehrer|Arzt|Kollege|Schüler|Mann|Student|Chef|Freund|Nachbar|Autor|Kunde|Vermieter|Besucher|Professor|Forscher|Mitarbeiter|Partner|Kind|Mädchen|Frau|Ärztin|Kollegin|Lehrerin|Freundin|Nachbarin|Studentin|Professorin|Mitarbeiterin|Partnerin|Kundin|Autorin|Chefin|Vermieterin), (mit|von|bei|zu) (den|dem|der|denen) (?:ich|wir|er|sie|du|ihr|Sie) (?:[\p{L}-]+ ){0,7}(?:habe|haben|hat|hast|hatte|hatten|habt|bin|ist|sind|war|waren|teile|teilen|teilt|teilte|teilten|arbeite|arbeiten|arbeitet|arbeitete|arbeiteten|wohne|wohnen|wohnt|wohnten|sprechen|sprach|sprachst|sprachen|spricht|spiele|spielen|spielt|lerne|lernen|lernt|fahre|fahren|fuhr|fuhren|will|wollen|möchte|möchten|werde|werden|kann|können), /du.exec(
      text,
    );
  if (m) {
    // A noun like Lehrer may itself be plural. Check the determiner
    // of the antecedent rather than guessing from the noun ending.
    const fem = m[1] === "Frau" || m[1]!.endsWith("in");
    const before = text.slice(0, m.index);
    const one = fem
      ? /(?:^| )(?:[Dd]ie|[Ee]ine|[Mm]eine|[Dd]iese|[Uu]nsere|[Ss]eine|[Ii]hre|[Dd]er|[Ee]iner) (?:[a-zäöüß-]+e[nr]? )?$/u.test(
          before,
        )
      : /(?:^| )(?:[Dd]er|[Dd]en|[Dd]em|[Dd]as|[Ee]in|[Ee]inen|[Ee]inem|[Dd]ieser|[Dd]ieses|[Mm]ein|[Mm]einen|[Uu]nser|[Ss]ein|[Ii]hr) (?:[a-zäöüß-]+e[nrs]? )?$/u.test(
          before,
        );
    // A competing antecedent makes the learner’s choice inconclusive.
    if (one && simpleAntecedent(before) && m[3] !== "denen")
      offer(
        "deSingleRelative",
        m.indices![3]![0],
        m[3]!,
        fem ? "der" : "dem",
        m[2],
      );
  }
  // A completed purpose or judgement also closes a relative introduced by aus.
  const many =
    // Es can be the subject of gefällt inside the relative clause.
    // A struggle with several difficulties has a plural antecedent. Retain the simple-head check for a competing genitive.
    /\b(Gründe|Faktoren|Personen|Gäste|Leute|Annahmen|Schulen|Regeln|Informationen|Entscheidungen|Ergebnisse|Freunde|Beispiele|Fälle|Bedingungen|Voraussetzungen|Argumente|Häuser|Dokumente|Schritte|Kollegen|Themen|Arbeiten|Probleme|Schwierigkeiten|Aufgaben|Herausforderungen|Hindernisse), (aus|mit|von|bei|zu) (dem|der|den) (?:ich|wir|er|sie|es|du|ihr|Sie|der|die|das|eine|ein|unsere|unser|diese|diese[rsm]|ihre|mein|meine) (?:[\p{L}-]+ ){0,8}(?:ist|sind|wäre|wären|war|waren|wird|hat|habe|haben|hatte|hatten|kann|können|muss|müssen|sollte|sollten|würden|abhängt|abhängen|abhängig ist|berichten|gehört|gehören|besteht|bestehen|geht|spreche|sprechen|sprachen|arbeiten|arbeitet|halten|halte|hält|möchte|möchten|gefällt|gefallen|bleibe|bleiben|brauchen|brauche)(?=,|$)/du.exec(
      text,
    );
  // Plural nouns can be genitive modifiers too. Only use an unambiguous
  // head with a preposition that requires the dative in this construction.
  if (many && simpleAntecedent(text.slice(0, many.index)))
    offer("deRelativeWith", many.indices![3]![0], many[3]!, "denen", many[2]);
  // For das/dass require a transitive participle with its object missing.
  // An existing object or a content noun like Gerücht blocks this reading.
  // A birthday or holiday describes when the gift was given, not its object.
  const relative =
    // A named dative recipient leaves the gift or book as the missing object. A second accusative is deliberately excluded.
    /\b(?:das|Das|dieses|Dieses|ein|Ein|mein|Mein|unser|Unser|ihr|Ihr) (?:[a-zäöüß-]+e[s]? )?(Fahrrad|Auto|Buch|Bild|Lied|Foto|Gebäude|Hemd|Haus|Heft|Geschenk|Gemälde|Zimmer|Handy|Paket|Kleid|Video|Formular|Gerät|Werkzeug|Ticket|Spiel|Spielzeug|Möbelstück|Wörterbuch|Motorrad|Fenster|Radio|Dokument|Schloss|Tablet|Plakat|Blatt|Gedicht|Brot|Boot|Papier|Museum|Büro|Hotel), (dass) (?:ich|er|sie|wir|du|ihr|Sie|(?:meine?|seine?|ihr|ihre|unser|unsere|deine?|der|die) (?:Vater|Mutter|Eltern|Bruder|Schwester|Stadt|Gemeinde|Lehrer|Lehrerin|Nachbar|Freundin|Freund|Firma|Verlag)) (?:(?:mir|dir|ihm|ihr|uns|euch|ihnen|(?:meinem|deinem|seinem|ihrem|unserem|eurem|dem) (?:Bruder|Vater|Freund|Sohn|Enkel|Mann|Kind|Kollegen)|(?:meiner|deiner|seiner|ihrer|unserer|eurer|der) (?:Tochter|Freundin|Mutter|Schwester|Kollegin|Frau|Enkelin)|(?:meinen|deinen|seinen|ihren|unseren|euren|den) (?:Freunden|Kindern|Eltern|Großeltern|Gästen|Schülern|Kollegen)|heute|gestern|damals|selbst|letzte Woche|neulich|kürzlich|schon|eben|zum Geburtstag|zu Weihnachten|zur Hochzeit|im Sommer|im Winter|letztes Jahr|vor kurzem|gerade|zusammen|oft|auch|neu) ){0,4}(?:repariert|gemacht|gelesen|gehört|gesehen|gekauft|verkauft|vermietet|ausgesucht|bestellt|gezeichnet|geöffnet|besichtigt|besucht|gebaut|gemietet|geschenkt|vorgelesen|gezeigt|geklaut|genommen|geschrieben|gemalt|erhalten|gefunden|empfohlen|verloren|gesucht|vergessen|mitgebracht|ausgeliehen|geliehen|fotografiert|benutzt|abgeholt|ausgefüllt|unterschrieben|gesungen|gespielt|geschickt|gebucht|veröffentlicht) (?:habe|haben|hast|habt|hat|hatten|hatte)(?=,|$)/du.exec(
      text,
    );
  if (relative)
    offer(
      "deRelativeDas",
      relative.indices![2]![0],
      "dass",
      "das",
      relative[1],
    );
}

// Derive the plural from the unit rather than appending -n to a
// singular. Count boundaries exclude a year such as "vor 2020" and
// other measurements. No numeral or temporal preposition is changed.
const dativeUnits = new Map(
  Object.entries({
    Sekunde: "Sekunden",
    Minute: "Minuten",
    Stunde: "Stunden",
    Tag: "Tagen",
    Tage: "Tagen",
    Woche: "Wochen",
    Monat: "Monaten",
    Monate: "Monaten",
    Jahr: "Jahren",
    Jahre: "Jahren",
    Jahrzehnt: "Jahrzehnten",
    Jahrzehnte: "Jahrzehnten",
  }),
);
function countedDatives(text: string, offer: Offer) {
  const when =
    /(?:^| )([Vv]or|[Ii]n|[Ss]eit|[Nn]ach) (?:etwa |knapp |fast |gut |über |rund |ungefähr |mehr als |weniger als )?(?:[2-9]|[1-9]\d{1,2}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn|sechzehn|siebzehn|achtzehn|neunzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig|hundert|einigen|wenigen|mehreren|vielen) (\p{Lu}\p{Ll}+)(?=[ ,]|$)/du.exec(
      text,
    );
  if (when) {
    const unit = when[2]!,
      changed = dativeUnits.get(unit);
    if (changed)
      offer("deDativeTime", when.indices![2]![0], unit, changed, when[1]);
  }
  const group =
    /(?:^| )[Mm]it (?:insgesamt |jeweils )?bis zu (?:[2-9]|[1-9]\d{1,3}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn|sechzehn|siebzehn|achtzehn|neunzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend) (?:[a-zäöüß-]+en )?(Mitarbeiter|Teilnehmer|Spieler|Leser|Zuschauer|Besucher|Schüler|Lehrer|Forscher|Bewerber|Arbeiter|Fahrer|Manager|Nutzer|Anwender|Anbieter|Betreiber|Einwohner|Pendler|Haushalte|Geräte|Kinder|Mitglieder|Anträge|Fälle|Angebote|Beiträge|Gäste|Anrufe|Unterstützer|Ärzte)(?= |,|$)/du.exec(
      text,
    );
  if (group)
    offer(
      "dePluralDative",
      group.indices![1]![0],
      group[1]!,
      group[1]! + "n",
      group[1],
    );
}

// Feminine person nouns cannot take a possessive dative ending in -em.
// A masculine Kolleg-en or a plural Kolleg-innen never matches this rule.
function governedCases(text: string, offer: Offer) {
  // The writer can apologise without spelling out what happened.
  // Require the reflexive construction even if the reason is omitted.
  const person =
    /\b(?:mich|dich|sich|uns|euch) (?:auch |noch |gestern |heute |schon |persönlich |endlich )?bei ((?:mein|dein|sein|ihr|Ihr|unser|eur)em) (?:[a-zäöüß-]+en )?(Kollegin|Schwester|Nachbarin|Chefin|Lehrerin|Ärztin|Freundin|Mitarbeiterin|Professorin|Betreuerin|Trainerin|Studentin|Tante|Mutter|Tochter|Vermieterin|Kundin|Beraterin|Anwältin|Direktorin|Autorin) (?:(?:für|wegen|über|nach|zu) (?:[\p{L}-]+ ){1,9})?(?:bedanken|bedankt|entschuldigen|entschuldigt|erkundigen|erkundigt|beschweren|beschwert)(?=,|$)/du.exec(
      text,
    );
  if (person)
    offer(
      "dePersonDative",
      person.indices![1]![0],
      person[1]!,
      person[1]!.slice(0, -1) + "r",
      person[2],
    );
  const plural =
    /\b(?:wird|werden|wurde|wurden|würde|würden) (?:auch |damit |hier |allerdings )?den (?:[\p{Ll}-]+en ){0,2}(Anforderung|Voraussetzung|Erwartung|Forderung|Bestimmung|Regelung|Bedingung|Verpflichtung|Entwicklung|Herausforderung|Vorstellung) (?:(?:der|des|ihrer|seiner|unserer|dieser|dieses) (?:[\p{Ll}-]+en )?\p{Lu}[\p{L}-]+ )?(?:nicht |kaum |ganz |vollständig |nur teilweise |nur bedingt |auch |noch |völlig |hinreichend ){0,2}gerecht(?=$|,)/du.exec(
      text,
    );
  // The closed set contains feminine nouns ending in -ung. They need -en.
  if (plural)
    offer(
      "deGerechtPlural",
      plural.indices![1]![0],
      plural[1]!,
      plural[1]! + "en",
      plural[1],
    );
  const adjective =
    /\b(?:steht|stehen|stand|standen|liegt|liegen|lag|lagen|ist|sind|war|waren) (?:hier |aber |damit |allerdings |dabei |offenbar |somit )?in einem (klare|deutliche|offensichtliche|enge|offene|direkte|unmittelbare|erhebliche|starke|auffällige|scharfe|gewisse|erkennbare|große|unauflösliche|scheinbare|krasse) (?:Gegensatz|Widerspruch|Zusammenhang|Verhältnis|Konflikt|Kontrast|Spannungsverhältnis) (?:zu|mit|zwischen)\b/du.exec(
      text,
    );
  if (adjective)
    offer(
      "deAdjEn",
      adjective.indices![1]![0],
      adjective[1]!,
      adjective[1]! + "n",
      "in einem",
    );
}

// Move only the finite verb. Ordinary future infinitives and passive
// modals follow different orders from an Ersatzinfinitiv construction.
function embeddedVerbs(text: string, offer: Offer) {
  const future =
    /(?:^|, )(?:[Dd]ass|[Oo]b|[Ww]eil|[Oo]bwohl|[Ww]ann|[Ww]arum|[Ww]ie|[Ww]o) (?:der|die|das|ein|eine|unser|unsere|dieser|diese|dieses|alle|beide|einige) (?:[a-zäöüß-]+e[nrs]? )?\p{Lu}[\p{L}-]+ (?:(?:erst|noch|schon|sehr|morgen|bald|heute|wohl|bereits|heute Abend|nächste Woche|nächsten Monat|im Sommer|im Herbst|nächstes Jahr|am Montag|am Freitag|im Laufe der Woche|in Kürze|vielleicht|nicht|rechtzeitig|wahrscheinlich|tatsächlich|endlich|auch|pünktlich|hier|dort|später|früher|zusammen|wieder) ){0,4}((wird|werden) (eintreffen|ankommen|kommen|zurückkommen|zurückkehren|fahren|abfahren|abreisen|anreisen|landen|stattfinden|beginnen|starten|erscheinen|steigen|sinken|enden|ausfallen|eintreten|arbeiten|verschwinden|zurücktreten|verreisen|umziehen|bleiben))(?=$|,)/du.exec(
      text,
    );
  if (future)
    offer(
      "deFutureEnd",
      future.indices![1]![0],
      future[1]!,
      future[3] + " " + future[2],
      future[2],
    );

  // Require an explicit embedding introducer and a complete passive.
  // This rules out direct questions such as "Wann darf ...?".
  const question =
    /, (?:ob|wann|wo|warum|weshalb|inwiefern|inwieweit|wie|wie oft|unter welchen Bedingungen|unter welchen Umständen|bis wann) ((muss|musste|darf|durfte|soll|sollte|kann|konnte|könnte|müsste|dürfte|müssen|mussten|sollen|sollten|können|konnten|könnten|dürfen|durften|dürften|müssten) ((?:der|die|das|eine?|diese[rsm]?|unser|unsere|alle|beide|einige|sämtliche) (?:[a-zäöüß-]+e[nrs]? )?\p{Lu}[\p{L}-]+ (?:(?:morgen|heute|wieder|noch|einmal|neu|bald|sofort|rechtzeitig|überhaupt|bereits|endlich|hier|beim ersten Mal|in diesem Fall|in Zukunft|künftig|auf diese Weise|jetzt|erst|auch|nochmals|erneut|tatsächlich|genau) ){0,4}(?:angewandt|angewendet|geöffnet|geschlossen|genutzt|geprüft|erlaubt|berücksichtigt|gelöst|getroffen|abgeschlossen|gebaut|ersetzt|besprochen|abgegeben|unterschrieben|unterzeichnet|vorgelegt|veröffentlicht|beantwortet|gemeldet|eingereicht|verschoben|abgesagt|geändert|umgesetzt|bearbeitet|bestätigt|wiederholt|bezahlt|erreicht|eingesetzt|aufgehoben|durchgeführt|eröffnet|eingehalten|bewilligt|genehmigt|abgelehnt|abgestellt) werden))(?=$|,)/du.exec(
      text,
    );
  if (question)
    offer(
      "deFinitePassiveModal",
      question.indices![1]![0],
      question[1]!,
      question[3] + " " + question[2],
      question[2],
    );

  // In this perfect passive the noun is the whole subject. A genitive
  // plural in a larger singular phrase does not establish agreement.
  const full =
    /(?:^|, )(?:[Oo]b|[Dd]ass|[Ww]eil|[Ww]ann|[Oo]bwohl|[Ww]ie|[Ww]arum) (?:die|diese|beide|alle|einige|sämtliche|mehrere|unsere|ihre|seine) (?:[a-zäöüß-]+e[n]? ){0,2}(Anträge|Alternativen|Unterlagen|Akten|Briefe|Dokumente|Vorschläge|Einsprüche|Rechnungen|Angaben|Bedingungen|Informationen|Voraussetzungen|Fragen|Termine|Einladungen|Projekte|Entwürfe|Dateien|Belege|Berichte|Bewerbungen|Nachrichten|Beschlüsse|Probleme|Beweise|Ergebnisse|Daten|Fehler|Maßnahmen|Aufträge|Texte|Regeln|Zeugen|Gäste) (?:(?:bereits|heute|gestern|damals|schon|noch|eben|nicht|erneut|rechtzeitig|nie|immer|vollständig|tatsächlich|sorgfältig|gründlich|erst|wirklich|auch|endlich|inzwischen|bisher) ){0,3}(?:berücksichtigt|geprüft|untersucht|beantwortet|kontrolliert|erstellt|bearbeitet|überarbeitet|abgelehnt|bewilligt|genehmigt|verschickt|versendet|unterschrieben|unterzeichnet|gemeldet|besprochen|überprüft|bestätigt|abgeschlossen|eingereicht|angekündigt|eingeladen|vernommen|informiert|befragt|aufgehoben|umgesetzt|akzeptiert|bezahlt|abgesagt|erledigt|behoben|vorgelegt|geklärt|gefunden|erfüllt|getroffen|eingehalten|genannt|veröffentlicht|aufgenommen|geändert|angefordert) worden (ist)(?=$|,)/du.exec(
      text,
    );
  if (full)
    offer(
      "dePassiveAgreement",
      full.indices![2]![0],
      full[2]!,
      "sind",
      full[1],
    );
}
const passiveForms = new Map(
  Object.entries({
    verschieben: "verschoben",
    prüfen: "geprüft",
    überprüfen: "überprüft",
    lösen: "gelöst",
    untersuchen: "untersucht",
    bearbeiten: "bearbeitet",
    vermeiden: "vermieden",
    verhindern: "verhindert",
    abschließen: "abgeschlossen",
    erkennen: "erkannt",
    entdecken: "entdeckt",
    finden: "gefunden",
    verbessern: "verbessert",
    erledigen: "erledigt",
    bezahlen: "bezahlt",
    erreichen: "erreicht",
    informieren: "informiert",
    einreichen: "eingereicht",
    absagen: "abgesagt",
    verschicken: "verschickt",
    abschicken: "abgeschickt",
    veröffentlichen: "veröffentlicht",
    einhalten: "eingehalten",
    ändern: "geändert",
    entscheiden: "entschieden",
    beantworten: "beantwortet",
    genehmigen: "genehmigt",
    bestätigen: "bestätigt",
  }),
);
// A fronted auxiliary already carries the conditional. Refuse to alter
// a pair of finite verbs in separate clauses or a simple passive in würden.
function passiveInfinitives(text: string, offer: Offer) {
  const m =
    /(?:^|, )(?:[Dd]ass|[Oo]b|[Ww]eil|[Oo]bwohl|[Ww]enn|[Ww]ie|[Ww]arum|[Ww]ann) (?:der|die|das|diese[rsm]?|eine?|alle|beide|sämtliche|mehrere|einige|viele) (?:[a-zäöüß-]+e[nrs]? )?\p{Lu}[\p{L}-]+ (?:(?:rechtzeitig|bereits|vorher|etwas|deutlich|auch|viel|früher|sofort|noch|eher|unbedingt|schneller|leichter|besser|erst|später|damals|gestern|anders|vorab|zuvor|genauer|sorgfältiger|nicht) ){0,3}(?:hätte|hätten|hat|haben|hatte|hatten|habe) ([a-zäöüß]+) (werden|würden|würde) (dürfen|müssen|sollen|können)(?=$|,)/du.exec(
      text,
    );
  if (!m) return;
  const part = passiveForms.get(m[1]!);
  if (part && m[2] === "werden")
    offer("dePassiveInfinitives", m.indices![1]![0], m[1]!, part, m[3]);
  if (m[2] !== "werden" && [...passiveForms.values()].includes(m[1]!))
    offer("dePassiveInfinitives", m.indices![2]![0], m[2]!, "werden", m[3]);
}

export function germanFrames(text: string, offer: Offer) {
  relativeObjects(text, offer);
  countedDatives(text, offer);
  governedCases(text, offer);
  embeddedVerbs(text, offer);
  passiveInfinitives(text, offer);
}
