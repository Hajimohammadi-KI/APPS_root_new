import {
  germanArticle,
  lookupVerb,
  modals,
  subjectPerson,
  verbs,
} from "./grammar-lexicon";
import type { Rule } from "./revision-patterns";

// Only verbs with a separable reading in this context. In particular,
// prefixes such as um- and über- may instead be inseparable.
const separable = new Map<string, string>();
const modalBases = new Map<string, string>();
const vowelChange: Readonly<Record<string, string>> = {
  fahren: "fähr",
  nehmen: "nimm",
  geben: "gib",
  laden: "läd",
  sprechen: "sprich",
  helfen: "hilf",
  essen: "iss",
  schlafen: "schläf",
  sehen: "sieh",
  fangen: "fäng",
  laufen: "läuf",
};
for (const [prefix, bases] of Object.entries({
  ab: "holen fahren geben sagen nehmen",
  an: "rufen kommen fangen ziehen sehen melden",
  auf: "stehen machen räumen wachen hören geben passen",
  aus: "gehen machen steigen ziehen füllen sehen",
  ein: "kaufen steigen laden schlafen ziehen packen",
  mit: "kommen nehmen fahren machen bringen gehen spielen arbeiten laufen",
  los: "gehen fahren laufen fliegen",
  zu: "machen hören sehen",
  zurück: "kommen fahren gehen geben rufen",
  vor: "stellen bereiten",
  weg: "gehen fahren bringen",
  "": "fahren kommen gehen bleiben machen helfen arbeiten spielen schreiben laufen lernen warten kaufen rufen schlafen sprechen sehen essen trinken",
})) {
  for (const base of bases.split(" ")) {
    const lemma = prefix + base;
    if (prefix) separable.set(lemma, prefix + "zu" + base);
    const stem = base.slice(0, -2);
    // Keep an irregular vowel in second / third person singular only.
    const short =
      vowelChange[base] ?? (/[td]$/u.test(stem) ? stem + "e" : stem);
    for (const form of [
      stem + "e",
      short + (/[sßzx]$/u.test(short) ? "t" : "st"),
      short + "t",
      stem + (/[td]$/u.test(stem) ? "et" : "t"),
    ]) {
      modalBases.set(prefix + form, lemma);
    }
  }
}

function modalInfinitive(word: string, match: RegExpExecArray) {
  const [modal, subject] = match[0].split(" ");
  const verb = lookupVerb(modals.de, modal!.toLowerCase());
  if (
    !verb ||
    !subjectPerson(subject!, "de")?.some(
      (person) => verb.forms[person] === modal!.toLowerCase(),
    )
  )
    return "";
  return modalBases.get(word) ?? lookupVerb(verbs.de, word)?.lemma ?? "";
}

const comparative: Readonly<Record<string, string>> = {
  kurz: "kürzer",
  lang: "länger",
  groß: "größer",
  hoch: "höher",
  nah: "näher",
  alt: "älter",
  jung: "jünger",
  teuer: "teurer",
  dunkel: "dunkler",
  warm: "wärmer",
  kalt: "kälter",
  gut: "besser",
  stark: "stärker",
  schwach: "schwächer",
  breit: "breiter",
  schmal: "schmaler",
  leise: "leiser",
};

const passiveIrregular: Readonly<Record<string, string>> = {
  schreiben: "geschrieben",
  schließen: "geschlossen",
  waschen: "gewaschen",
  lesen: "gelesen",
  finden: "gefunden",
  bringen: "gebracht",
  streichen: "gestrichen",
  nehmen: "genommen",
  essen: "gegessen",
  schneiden: "geschnitten",
  fahren: "gefahren",
  ändern: "geändert",
  liefern: "geliefert",
  verlieren: "verloren",
  werfen: "geworfen",
};

function passiveParticiple(infinitive: string) {
  if (Object.hasOwn(passiveIrregular, infinitive))
    return passiveIrregular[infinitive]!;
  // Regular -ieren verbs and inseparable prefixes take no ge-.
  if (
    /^(?:sortieren|verkünden|reparieren|renovieren|installieren|kontrollieren|organisieren|informieren|diskutieren|reservieren|erklären|verkaufen|bezahlen|besuchen|benutzen|zerstören|bestätigen|beantworten|eröffnen|bestellen)$/u.test(
      infinitive,
    )
  ) {
    return (
      infinitive.slice(0, -2) +
      (/(?:[td]|fn)en$/u.test(infinitive) ? "et" : "t")
    );
  }
  if (
    /^(?:putzen|reinigen|machen|kaufen|kochen|öffnen|bauen|malen|zeigen|holen|planen|lernen|spielen|testen|prüfen|mieten|suchen|packen|starten|filmen)$/u.test(
      infinitive,
    )
  ) {
    return (
      "ge" +
      infinitive.slice(0, -2) +
      (/(?:[td]|fn)en$/u.test(infinitive) ? "et" : "t")
    );
  }
  return "";
}

const personalStart = "^(?:Ich|Du|Er|Sie|Wir|Ihr) ";
const weekday =
  "am (?:Wochenende|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag) ";
const nounPhrase = "(?:[a-zäöüß]+ )?[A-ZÄÖÜ][\\p{L}-]+";
const dativePronoun = "(?:mir|dir|ihm|ihr|uns|euch|ihnen)";
// As for other revision rules, capture only the span the learner can
// change. Lookaheads validate the remaining context without replacing it.
function clause(...parts: string[]) {
  return new RegExp(parts.join(""), "du");
}

export const germanDraftRevisions: Rule[] = [
  // Ihr can be dative singular in "Ihr ist kalt". Only personal
  // descriptions with no experiencer reading support a plural subject.
  [
    clause(
      "^Ihr (ist|sind|bist|bin)",
      "(?= (?:heute |jetzt |hier |immer |oft |manchmal |alle |wieder |wirklich |sehr |so |ganz |schon ){0,4}",
      "(?:leise|laut|ruhig|nett|freundlich|hilfsbereit|pünktlich|müde|fleißig|schnell|langsam|früh",
      "|spät|glücklich|fertig|bereit|krank|traurig|stolz|aufmerksam|lustig|vorsichtig|zu Hause|da",
      "|hier|dort)$)",
    ),
    "pluralIhrSein",
    "Zum Subjekt „ihr“ passt die Verbform „seid“.",
    () => "seid",
    "اینجا ihr فاعل جمع است. فعل sein را به صورت seid بنویس.",
  ],
  [
    clause(
      personalStart,
      "(?:brauch|such|kauf|bestell|möcht|trag|find|nehm|miet|wünsch|hol|wähl)",
      "(?:e|st|t|en|est|et) (?:heute |morgen |jetzt |noch |dringend |gerne? |mir |dir |sich |uns ){0,3}",
      "(ein|kein)(?= (?:neu|alt|groß|klein|günstig|teuer|teur|billig|lang|kurz|warm|schön|gut|gültig",
      "|deutsch|rot|grün|blau|weiß|schwarz|modern|bequem|schnell|stabil|ander|leicht|frisch)en ",
      "(?:Pass|Reisepass|Ausweis|Mantel|Anzug|Schal|Pullover|Hut|Gürtel|Schuh|Wagen|Fahrradhelm|Computer",
      "|Laptop|Drucker|Fernseher|Bildschirm|Rucksack|Koffer|Schlüssel|Kugelschreiber|Stift|Tisch|Schrank",
      "|Stuhl|Sessel|Teppich|Termin|Job|Beruf|Vertrag|Arzt|Hund|Baum|Zug|Bus|Weg|Plan|Kurs|Rock|Ball",
      "|Text|Brief)(?: (?:für|mit|in|am|zum|zur|nach) [\\p{L} -]+| kaufen| haben| mieten| bestellen)?$)",
    ),
    "masculineObjectArticle",
    "Das männliche Objekt steht im Akkusativ. Auch der Artikel braucht die Endung -en.",
    (article) => article + "en",
    "اسم مذکر اینجا مفعول مستقیم است. در حالت آکوزاتیو پسوند en را به حرف تعریف اضافه کن.",
  ],
  [
    /(?:^| )(?:[Hh]abe|[Hh]ast|[Hh]at|[Hh]aben|[Hh]abt|[Hh]atte(?:st|n|t)?) (?:[\p{L}-]+ ){0,12}(geesst|gegesst|geessen|gegesen|geesstet)$/du,
    "essenParticiple",
    "Essen ist unregelmäßig. Im Perfekt mit haben heißt das Partizip gegessen.",
    () => "gegessen",
    "فعل essen بی‌قاعده است. در زمان پرفکت با haben شکل gegessen را بنویس.",
  ],
  [
    /(?:^| )(?:[Bb]in|[Bb]ist|[Ii]st|[Ss]ind|[Ss]eid|[Ww]ar(?:st|en|t)?) (?:[\p{L}-]+ ){0,12}(gefahrt|gefahrtet)$/du,
    "fahrenParticiple",
    "Das Partizip von fahren endet auf -en. Es heißt gefahren.",
    () => "gefahren",
    "اسم مفعول فعل fahren با en تمام می‌شود. در این جمله از gefahren استفاده کن.",
  ],
  [
    clause(
      "^[A-ZÄÖÜ][a-zäöüß]{2,9} (?:ich|du|er|sie|es|wir|ihr) (?:heute |morgen |übermorgen |jetzt |später ",
      "|auch |noch |hier |dort |mir |dir |ihm |ihr |uns |euch |mich |dich |ihn |sie |bitte |gleich ",
      "|wirklich |nicht |mit uns |länger |kürzer |früher |kurz |etwas |",
      weekday,
      "){0,5}([a-zäöüß]{4,24})$",
    ),
    "questionModalInfinitive",
    "In dieser Frage ist das Modalverb bereits gebeugt. Das Vollverb steht am Ende im Infinitiv.",
    modalInfinitive,
    "در این پرسش فعل وجهی صرف شده است. فعل اصلی در پایان جمله به صورت مصدر می‌آید.",
  ],
  // Invariant plurals such as meine Lehrer / meine Onkel are deliberately
  // absent. A visit can have several recipients.
  [
    clause(
      personalStart,
      "(?:besuch(?:e|st|t|en)|treffe|trifft|triffst|treffen|trefft|sehe|siehst|sieht|sehen|seht|kenn",
      "(?:e|st|t|en)|lieb(?:e|st|t|en)|such(?:e|st|t|en)|frag(?:e|st|t|en)|begleit",
      "(?:e|est|et|en)) (?:heute |morgen |oft |bald |immer |manchmal |gern |auch |wieder |",
      weekday,
      "|jetzt |später ){0,3}(meine|deine|seine|ihre|unsere|eure)",
      "(?= (?:(?:älteren|jüngeren|besten|kleinen|großen|lieben|alten) )?",
      "(?:Bruder|Vater|Großvater|Opa|Sohn|Mann|Freund|Ehemann|Arzt|Chef|Cousin|Schwager|Schwiegervater",
      "|Hund)(?: (?:heute|morgen|im Krankenhaus|zu Hause|am Wochenende|in [A-ZÄÖÜ][\\p{L}-]+))?$)",
    ),
    "visitPossessive",
    "Der Possessivartikel vor dem männlichen Objekt braucht im Akkusativ die Endung -en.",
    (article) => germanArticle(article, "m", "acc") ?? "euren",
    "پیش از این مفعول مذکر، صفت ملکی در حالت آکوزاتیو پسوند en می‌گیرد.",
  ],
  // A second object identifies the recipient. Do not edit "den Mädchen"
  // or other forms that can already denote several recipients.
  [
    clause(
      personalStart,
      "(?:gebe|gibst|gibt|geben|gebt|(?:schenk|zeig|bring|schick|kauf|reich|erklär|erzähl|leih|schreib)",
      "(?:e|st|t|en)) (?:heute |morgen |oft |jetzt |gleich |noch |später ){0,3}",
      "(den)(?= (?:Kind|Baby|Kleinkind|Schulkind|Enkelkind|Pferd|Tier|Hund|Mann|Vater|Sohn|Bruder",
      "|Freund|Schüler|Lehrer|Arzt|Gast) (?:heute |morgen |jetzt |noch )?",
      "(?:ein|eine|einen|den|die|das|mein|meine|meinen|sein|seine|seinen|ihr|ihre|ihren) ",
      nounPhrase,
      "$)",
    ),
    "dativeRecipient",
    "Wer hier etwas erhält, steht im Dativ. Der Artikel lautet bei diesem Nomen dem.",
    () => "dem",
    "گیرندهٔ چیزی که داده می‌شود در حالت داتیو می‌آید. برای این اسم از dem استفاده کن.",
  ],
  [
    clause(
      "^(?:Ich freue mich|Du freust dich|Er freut sich|Sie freut sich|Wir freuen uns|Ihr freut euch",
      "|Sie freuen sich|(?:Die|Meine|Deine|Seine|Ihre|Unsere|Eure) ",
      "(?:Kinder|Eltern|Großeltern|Geschwister|Freunde|Freundinnen|Schüler|Schülerinnen|Gäste|Kollegen|Kolleginnen) freuen sich)",
      " (?:schon |sehr |wirklich |besonders |jetzt ){0,3}auf ",
      "(?:[\\p{L}-]+(?: [\\p{L}-]+){0,4} und auf )?(das|den)",
      "(?= (?:nächsten |kommenden |langen |schönen )?(?:(?:Sommer|Herbst|Winter|Oster|Schul|Weihnachts",
      "|Pfingst)ferien|Ferien|Feiertage|Wochenenden|Konzerte|Ausflüge|Urlaubstage|Spiele|Geschenke",
      "|Geburtstage|Gäste|Besuche)(?: (?:im|in|mit|am) [\\p{L} -]+)?$)",
    ),
    "pluralAnticipation",
    "Nach sich freuen auf steht der Akkusativ. Im Plural lautet der bestimmte Artikel die.",
    () => "die",
    "پس از sich freuen auf آکوزاتیو می‌آید. حرف تعریف معین جمع در این حالت die است.",
  ],
  [
    clause(
      personalStart,
      "(?:trink|bestell|kauf|möcht|mag|nehm)(?:e|t|st|en|est|et)? (?:gern |gerne |immer |oft |nur ",
      "|lieber |morgens |abends |manchmal |heute |jetzt |jeden Morgen |am Morgen ){0,3}",
      "((?:kalt|heiß|warm|frisch|schwarz|grün|stark|süß|gut|lecker|rot|weiß|bitter|mild|teur|kühl",
      "|fruchtig)(?:e|es|er|em))",
      "(?= (?:Kaffee|Tee|Saft|Wein|Rotwein|Weißwein|Apfelsaft|Orangensaft|Kakao|Espresso|Cappuccino",
      "|Eistee|Schwarztee|Grüntee|Kräutertee|Pfefferminztee|Früchtetee|Milchkaffee)",
      "(?: (?:mit|ohne|zum|am) [\\p{L} -]+)?$)",
    ),
    "beverageAdjective",
    "Ohne Artikel endet das Adjektiv hier im männlichen Akkusativ auf -en.",
    (word) => word.replace(/e[srm]?$/u, "en"),
    "وقتی این اسم مذکر بدون حرف تعریف مفعول مستقیم است، صفت پیش از آن به en ختم می‌شود.",
  ],
  [
    clause(
      "^(?:(?:Der|Die|Das|Dieser|Diese|Dieses|Mein|Meine|Dein|Deine|Sein|Seine|Ihr|Ihre|Unser|Unsere) ",
      nounPhrase,
      "|Er|Sie|Es|Das) (?:ist|sind|war|waren) (?:viel |deutlich |etwas |noch )?",
      "([a-zäöüß]+)(?= als (?:ich|du|wir|er|sie|ihr|früher|vorher|gestern|heute|sonst|gedacht|erwartet",
      "|(?:mein|dein|sein|ihr|unser|euer|eur)(?:er|e|es|s)",
      "|(?:der|die|das|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|dieser|diese|dieses) ",
      "(?:[a-zäöüß]+ )?(?:Wohnung|Haus|Zimmer|Straße|Weg|Strecke|Fahrt|Reise|Flug|Zug|Auto|Wagen|Fahrrad",
      "|Bus|Brücke|Stadt|Land|Garten|Buch|Text|Film|Kurs|Aufgabe|Schule|Tisch|Stuhl|Computer|Laptop",
      "|Handy|Preis|Angebot|Modell|Kleid|Mantel|Jacke|Bett|Hotel|Schuh|Laden|Berg|Fluss|Baum|Tag|Woche",
      "|Sommer|Winter|Jahr|andere|anderen|alte|alter|altes|alten|neue|neuer|neues|letzte|erste))$)",
    ),
    "predicateComparison",
    "Beim Vergleich mit als braucht dieses Adjektiv den Komparativ.",
    (word) =>
      Object.hasOwn(comparative, word)
        ? comparative[word]!
        : /^(?:billig|günstig|klein|leicht|schwer|einfach|schnell|langsam|schön|hell|laut|ruhig|schwierig|weit|tief|schlecht|interessant|bequem|modern|praktisch|wichtig|freundlich|sicher|sauber|voll|leer|früh|spät)$/u.test(
              word,
            )
          ? word + "er"
          : "",
    "برای مقایسه با als، شکل تفضیلی این صفت را به کار ببر.",
  ],
  // In an embedded W-question only move a whole finite verb. Leave
  // subject questions, split particles and open-ended complements alone.
  [
    clause(
      "^(?:(?:Ich weiß|Du weißt|Er weiß|Sie weiß|Wir wissen|Ihr wisst|Sie wissen|Weißt du|Wissen Sie",
      "|Wisst ihr|Ich frage mich|Wir fragen uns|Sie fragt|Er fragt|Ich frage|Kannst du mir sagen|Können Sie mir sagen)",
      "(?: leider| noch| nicht| genau| auch| schon){0,3}), (?:wann|wo|warum|wohin|woher|wie lange) (",
      "(?:ist|sind|war|waren|kommt|geht|fährt|arbeitet|wohnt|beginnt|endet|startet|öffnet|schließt|lebt|lernt|studiert",
      "|spielt|wartet|steht|sitzt|bleibt|schläft|landet|fliegt|läuft|hält|ankommt|abfährt) ",
      "(?:er|sie|es|(?:der|die|das|mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere|euer|eure",
      "|Ihr|Ihre|dieser|diese|dieses) ",
      nounPhrase,
      ")(?: heute| morgen| jetzt| hier| dort| wieder| am Wochenende| jeden Tag| in [A-ZÄÖÜ][\\p{L}-]+)?)$",
    ),
    "embeddedQuestionVerb",
    "In der indirekten Frage steht das gebeugte Verb am Ende, nach dem Subjekt.",
    (phrase) => {
      const end = phrase.indexOf(" ");
      return phrase.slice(end + 1) + " " + phrase.slice(0, end);
    },
    "در پرسش غیرمستقیم، فعل صرف‌شده را در پایان جملهٔ وابسته و بعد از فاعل قرار بده.",
  ],
  [
    clause(
      personalStart,
      "(?:versuch|plan|hoff|vergess|beginn|wünsch|beschließ|schaff|lern|beabsichtig)",
      "(?:e|st|t|en)?,? (?:[\\p{L}-]+ ){0,9}(zu [a-zäöüß]+)$",
    ),
    "separableInfinitive",
    "Bei trennbaren Verben steht zu zwischen Vorsilbe und Verbstamm. Schreibe alles zusammen.",
    (phrase) => separable.get(phrase.slice(3)) ?? "",
    "در مصدر فعل جداشدنی، zu میان پیشوند و بخش اصلی فعل قرار می‌گیرد و هر سه بخش به هم می‌چسبند.",
  ],
  // A location and an intransitive predicate leave the subject slot
  // open. Never infer case from the antecedent alone ("der ich helfe").
  [
    clause(
      "^(?:Die (?:[a-zäöüß]+ )?(?:Frau|Lehrerin|Schülerin|Ärztin|Mutter|Tochter|Freundin|Schwester",
      "|Nachbarin|Studentin|Kollegin|Chefin|Kundin|Verkäuferin|Professorin|Dame|Tante|Großmutter|Oma",
      "|Katze)|Der (?:[a-zäöüß]+ )?(?:Mann|Lehrer|Schüler|Arzt|Vater|Sohn|Freund|Bruder|Nachbar|Student",
      "|Kollege|Chef|Kunde|Verkäufer|Professor|Junge|Herr|Onkel|Großvater|Opa|Hund)",
      "|Das (?:[a-zäöüß]+ )?(?:Kind|Mädchen|Baby|Tier|Pferd)), (der|die|das|den)",
      "(?= (?:hier |dort |da |drüben |gerade |heute |jetzt |noch |immer |oft |",
      "(?:neben|vor|hinter|bei|mit) ",
      dativePronoun,
      " |am Fenster |am Tisch |an der Tür |auf der Bank |in [A-ZÄÖÜ][\\p{L}-]+ ){0,4}",
      "(?:steht|sitzt|wartet|wohnt|arbeitet|lebt|lernt|spielt|schläft|singt|lacht|läuft|kommt|geht",
      "|bleibt|liest|spricht), (?:ist|war|hat|wird|heißt|kommt|arbeitet|wohnt|trägt|kennt|gehört|lebt",
      "|sieht|gibt|lernt|spielt|kann|will|möchte) )",
    ),
    "relativeSubjectGender",
    "Das Relativpronomen ist hier das Subjekt. Im Nominativ stimmt es mit dem Bezugswort überein.",
    (_, match) => match[0].split(" ")[0]!.toLowerCase(),
    "ضمیر موصولی اینجا فاعل است. در حالت نومیناتیو، جنس آن باید با اسم قبل از ویرگول هماهنگ باشد.",
  ],
  [
    clause(
      "^(?:(?:Der|Die|Das|Ein|Eine|Dieser|Diese|Dieses|Mein|Meine|Dein|Deine|Sein|Seine|Ihr|Ihre|Unser",
      "|Unsere) ",
      nounPhrase,
      "|Es|Er|Sie) wurde(?:n)? (?:gestern |heute |kürzlich |schon |gerade |wieder |endlich |noch ",
      "|nicht |schnell |letzte Woche |letzten Monat |letztes Jahr |",
      "(?:am|im) [A-ZÄÖÜ][\\p{L}-]+ |vor [\\p{L}-]+ (?:Tag|Tagen|Woche|Wochen|Monat|Monaten|Jahr|Jahren) ",
      "|von (?:mir|dir|ihm|ihr|uns|euch|ihnen|(?:dem|der|einem|einer) [A-ZÄÖÜ][\\p{L}-]+) ){0,4}",
      "([a-zäöüß]+er?n)$",
    ),
    "preteritePassive",
    "Im Passiv steht nach wurde oder wurden am Satzende das Partizip II.",
    passiveParticiple,
    "در ساخت مجهول گذشته با wurde یا wurden، اسم مفعول را در پایان جمله بنویس.",
  ],
];
