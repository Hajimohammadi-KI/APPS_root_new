// Narrow, advisory patterns for open drafts. The first capture is always
// the editable span. Keep the surrounding evidence and the original draft.
import type { Rule } from "./revision-patterns";
const duration = String.raw`(?:[1-9]\d?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)`;
const jobs =
  "accountant|architect|artist|actor|engineer|electrician|assistant|author|editor|interpreter|doctor|driver|designer|dentist|teacher|nurse|student|journalist|lawyer|mechanic|musician|programmer|researcher|scientist|translator|waiter|waitress";
const subjects =
  "(?:He|She|I|My (?:mother|father|brother|sister|aunt|uncle|friend|husband|wife|cousin|daughter|son))";
const beAge: Record<string, string> = {
  I: "am",
  He: "is",
  She: "is",
  They: "are",
  We: "are",
  You: "are",
};
const indirectPast: Record<string, string> = {
  go: "went",
  come: "came",
  leave: "left",
  do: "did",
  meet: "met",
  choose: "chose",
  teach: "taught",
  say: "said",
  buy: "bought",
  make: "made",
  take: "took",
  know: "knew",
  send: "sent",
  see: "saw",
  find: "found",
  write: "wrote",
  have: "had",
  pay: "paid",
};
function indirect(phrase: string) {
  const [aux, who, verb] = phrase.split(" ");
  if (!who || !verb || !aux) return phrase;
  if (aux === "does" && !/^(?:she|he|it)$/.test(who)) return phrase;
  if (aux === "do" && /^(?:she|he|it)$/.test(who)) return phrase;
  const inflected =
    aux === "did"
      ? (indirectPast[verb] ?? verb + (/e$/.test(verb) ? "d" : "ed"))
      : aux === "does"
        ? verb === "have"
          ? "has"
          : verb + (/(?:go|do|ch|sh|ss)$/.test(verb) ? "es" : "s")
        : verb;
  return who + " " + inflected;
}
const question = String.raw`(?:^| )(?:ask(?:ed|s)?(?: (?:me|you|us|them|him|her))?|wonder(?:s|ed)?|know(?:s)?|knew|tell (?:me|us)) (?:where|when|why|how|what|whether|if) `;
const wordOrder = "Use normal subject–verb order inside an indirect question.";
export const englishTransfer: Rule[] = [
  [
    new RegExp(
      "^(?:I|He|She|They|We|You) (have|has) (?=" +
        duration +
        " years? old(?: |$))",
      "du",
    ),
    "ageBe",
    "Use be to state someone's age.",
    (s, m) => beAge[m.input.split(" ")[0]!] ?? s,
  ],
  [
    new RegExp(
      "^" +
        subjects +
        " (?:am|is|was) (" +
        jobs +
        ")(?= (?:in|at|from|for|with|who) |$)",
      "du",
    ),
    "occupation",
    "Give a singular job title an indefinite article.",
    (s) => (/^[aeiou]/u.test(s) ? "an " : "a ") + s,
  ],
  [
    /^(?:I |We |They |You |She |He )(am come|are come|is come)(?= from [A-Z])/du,
    "origin",
    "Use the simple present to say where someone comes from.",
    (s) => (s === "is come" ? "comes" : "come"),
  ],
  [
    /\b(?:go|goes|going|went|gone|come|comes|came|coming|return|returns|returned|returning) (to home)(?= (?:at |by |after |before |from |every |last |on |when |late\b|early\b|yesterday\b|today\b|tomorrow\b)|$)/du,
    "home",
    "Home already gives the direction here.",
    () => "home",
  ],
  [
    /^There (is|was)(?= (?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|\d{2,}) (?:books|apples|cars|children|people|chairs|students|houses|windows|rooms|hotels|shops|doctors|buses|letters|trees|tickets|cats|dogs|pencils|tables|bottles)(?: |$))/du,
    "pluralThere",
    "With this plural group, use are or were.",
    (s) => (s === "is" ? "are" : "were"),
  ],
  [
    /\b(?:is|are|was|were|got|am) married (with)(?= (?:an?|the) (?:doctor|engineer|teacher|nurse|lawyer|man|woman|friend|architect|artist|student|writer|driver|musician)\b)/du,
    "married",
    "Introduce a spouse with married to.",
    () => "to",
  ],
  [
    /\b(?:listen|listens|listened|listening) ((?:(?:classical|pop|rock|jazz|traditional|Persian|German) )?music|the radio|my teacher|this song|the news)(?= |$)/du,
    "listen",
    "Use listen to before what you hear.",
    (s) => "to " + s,
  ],
  [
    /\b(?:wait|waits|waited|waiting) (me|him|her|us|you|them)(?= (?:at |in |for |outside |near |by |until |after |before |on |there\b|here\b|yesterday\b)|$)/du,
    "wait",
    "Use wait for before the person you expect.",
    (s) => "for " + s,
  ],
  [
    new RegExp(
      question +
        "((?:did|do|does) (?:I|he|she|it|you|they|we) (?:live|work|start|arrive|postpone|go|come|leave|do|meet|choose|say|buy|make|take|know|send|see|find|write|have|pay|move|finish|teach|watch|visit|decide|change|call|stay|want|need))(?= |$)",
      "du",
    ),
    "indirect",
    wordOrder,
    indirect,
  ],
  [
    new RegExp(
      question +
        "((?:was|were|is|are|can|will|would|could) (?:I|he|she|it|you|they|we))(?= |$)",
      "du",
    ),
    "indirect",
    wordOrder,
    (s) => s.split(" ").reverse().join(" "),
  ],
  [
    new RegExp(
      "^(?:I|We|You|They|He|She) (?:have|has|had) (?:been|known|lived|worked|studied|waited|stayed|owned|had|played|taught)(?: [^,;:]{1,60})? (since)(?= " +
        duration +
        " (?:years?|months?|weeks?|days?|hours?|minutes?)(?: now| already| straight)?$)",
      "du",
    ),
    "durationFor",
    "Use for with a duration and since with a starting point.",
    () => "for",
  ],
  [
    /^(?:He|She|I|We|They|You) (is knowing|am knowing|are knowing)(?= (?:the answer|the reason|the truth|how to |where |that |him\b|her\b|them\b))/du,
    "stative",
    "Use simple present know for this state.",
    (s) => (s.startsWith("is") ? "knows" : "know"),
  ],
  [
    /^(?:Although|Even though|Though) [^,;:]{3,160}, ((?:but )(?:I|we|they|you|he|she|it|there|the|my|our|a|an))(?= )/du,
    "contrastLink",
    "Although already connects the clauses. Start the main clause directly.",
    (s) => s.slice(4),
  ],
  [
    /\b(?:entered|enter|enters|entering) (into the)(?= (?:building|room|hall|classroom|station|museum|office|house|shop|school|stadium|theatre|theater|restaurant|kitchen|library)\b)/du,
    "enter",
    "In this sense, enter takes the place as its direct object.",
    () => "the",
  ],
  [
    /\b(?:more|much|some|any|additional|further|enough|useful|detailed) (informations)(?= |$)/du,
    "information",
    "For facts and details use information as a mass noun.",
    () => "information",
  ],
  [
    /\b(?:insist|insisted|insists|insisting) (in)(?= [a-z]{2,}ing (?:our|the|a|an|this|that|my|her|his|their|your|it|all) )/du,
    "insistOn",
    "Use insist on before an -ing form.",
    () => "on",
  ],
  [
    /^The (?:extent|impact|success|feasibility|outcome|viability|reliability|quality|validity|effectiveness|cost|value|accuracy|future) of (?:the|these|those|our|their|this) (?!(?:[a-z]+ ){0,2}(?:and|or|who|that|which) )(?:[a-z]+ ){1,3}(depend)(?= on )/du,
    "headAgreement",
    "The head of the subject is singular, even with a plural noun after of.",
    () => "depends",
  ],
  [
    /\b(?:contradict|contradicts|contradicted) (with the)(?= (?:claim|view|idea|assumption|evidence|statement|theory|report|argument|hypothesis|results|findings)\b)/du,
    "contradict",
    "Use contradict with a direct object.",
    () => "the",
  ],
  [
    /^Not only (the (?:report|study|paper|article|survey|analysis|proposal|author|committee) (?:identifies|shows|describes|reveals|demonstrates|explains|outlines|highlights|addresses|indicates|suggests))(?= [^,]{1,110}, but (?:it|he|she) also )/du,
    "inversion",
    "After initial not only introducing a clause, invert the auxiliary and subject.",
    (s) => {
      const v = s.slice(s.lastIndexOf(" ") + 1);
      const base =
        v === "identifies"
          ? "identify"
          : v === "addresses"
            ? "address"
            : v.slice(0, -1);
      return "does " + s.slice(0, -v.length) + base;
    },
  ],
];

const auxiliary: Record<string, string> = {
  Ich: "bin",
  Du: "bist",
  Er: "ist",
  Es: "ist",
  Wir: "sind",
  Ihr: "seid",
};
function useSein(s: string, m: RegExpExecArray) {
  const who = m.input.split(" ")[0]!;
  return who === "Sie" ? (s === "hat" ? "ist" : "sind") : (auxiliary[who] ?? s);
}
const orderDe = "Im indirekten Fragesatz steht das finite Verb am Ende.";
const embedded = String.raw`(?:wissen|weiß|weisst|weißt|wusste|wussten|wissen möchte|fragt sich|frage mich|fragen uns|fragte sich|fragte mich|fragten sich|fragt|frage|fragte|fragen|fragten|erklären|sagen|sag mir|sagt mir|bleibt|offen|davon ab)(?: nicht)?, (?:wo|wann|woher|wohin|wie|warum|weshalb|ob|inwiefern) `;
const actor = String.raw`(?:ich|wir|er|sie|es|du|ihr|Sie|(?:die|der|das) [A-ZÄÖÜ][a-zäöüß]+)`;
const indirectVerb = String.raw`(?:kann|will|soll|darf|muss|mag|möchte|können|wollen|sollen|dürfen|müssen|möchten|kannst|musst|darfst|willst|hat|hast|habe|haben|hatte|hatten|ist|bin|bist|sind|war|waren|wird|werden|könnte|würde|würden)`;
// Only move an entire finite verb. Prefixes and multi-verb clusters need
// different placement, so do not edit an unknown tail after the subject.
function finalVerb(s: string) {
  const idx = s.indexOf(" ");
  return s.slice(idx + 1) + " " + s.slice(0, idx);
}
const dativeRelative =
  "Das Relativpronomen ist hier das Dativobjekt von helfen oder vertrauen.";
const relativeTail = String.raw`(?= (?:ich|wir|er|du|ihr|sie|das Gremium|die Ermittlerin|der Ausschuss|das Team|der Lehrer|die Lehrerin) (?:gestern |damals |kürzlich |lange |bisher |oft |immer |sofort )?(?:(?:geholfen|vertraut) (?:habe|haben|hast|hat|habt|hatte|hatten|hattest)|half|halfen|helfe|helfen|hilft|vertraue|vertraut|vertrauen|vertraute|vertrauten), )`;
export const germanTransfer: Rule[] = [
  [
    /^(?:Ich komme|Er kommt|Sie kommt|Wir kommen|Sie kommen|Du kommst) (von)(?= (?:Iran|Irak|Jemen|Sudan)(?:$| und ))/du,
    "originDe",
    "Für die Herkunft steht hier aus mit Dativ.",
    () => "aus dem",
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (habe|hast|hat|haben|habt) (?=(?:[1-9]\d?|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[a-zäöüß]+(?:zehn|zig|ßig)) Jahre alt(?: |$))/du,
    "ageDe",
    "Eine Altersangabe mit alt braucht sein.",
    useSein,
  ],
  [
    /^(?:Ich wohne|Er wohnt|Sie wohnt|Wir wohnen|Sie wohnen|Ich lebe|Wir leben) (in der)(?= (?:Berlin|Köln|Hamburg|München|Stuttgart|Frankfurt|Dresden|Leipzig|Bonn|Wien|Teheran|Paris|London)$)/du,
    "city",
    "Diese Städtenamen stehen hier ohne Artikel.",
    () => "in",
  ],
  [
    /^(?:Das|Es(?! ist ein Uhr)|Dies) ist (ein)(?= (?:Lampe|Tasche|Uhr|Flasche|Gabel|Katze|Schule|Frau|Tür|Wohnung|Küche|Zeitung|Blume|Frage|Tasse|Idee)(?: |$))/du,
    "feminine",
    "Hier steht ein feminines Nomen im Nominativ.",
    () => "eine",
  ],
  [
    /\bmit (der)(?= (?:Bus|Zug|Taxi|Fahrrad|Auto|Flugzeug|Schiff|Rad|Motorrad|Roller)(?: |$))/du,
    "transport",
    "Nach mit steht bei diesem Verkehrsmittel dem.",
    () => "dem",
  ],
  [
    /\b(?:trinke|trinkst|trinkt|trinken) (?:gerne? |oft |immer |morgens |viel |keinen |keine |nur )?(kaffee|tee|milch|wasser|saft|bier|wein)(?= |$)/du,
    "drinkNoun",
    "Schreibe den Namen des Getränks groß.",
    (s) => s[0]!.toUpperCase() + s.slice(1),
  ],
  [
    /^(?:Ich|Du|Er|Sie|Wir|Ihr) (habe|hast|hat|haben|habt)(?= (?:gestern |heute |letzte Woche |letzten Sommer )?(?:mit (?:dem (?:Zug|Bus|Auto|Rad|Fahrrad)|der Bahn) )?(?:(?:nach [A-ZÄÖÜ][a-zäöüß]+|zur (?:Schule|Arbeit)|zum (?:Bahnhof|Markt)|nach Hause) (?:gefahren|geflogen|gegangen)|(?:zu spät |früh |erst |rechtzeitig |pünktlich )?angekommen)$)/du,
    "motion",
    "Bei dieser Bewegung ohne direktes Objekt steht im Perfekt sein.",
    useSein,
  ],
  [
    /\b(?:warte|wartest|wartet|warten|wartete|warteten) (für)(?= (?:den (?:Zug|Bus|Arzt|Termin|Flug)|die (?:Bahn|Antwort|Straßenbahn)|das (?:Taxi|Ergebnis)|dich|mich|euch|uns)(?: |$))/du,
    "waitDe",
    "Warten auf verlangt hier den Akkusativ.",
    () => "auf",
  ],
  [
    /^(?:Ich helfe|Du hilfst|Sie hilft|Er hilft|Wir helfen|Sie helfen|Ich half|Sie half|Er half) (die)(?= (?:Frau|Mutter|Freundin|Tochter|Schwester|Kollegin|Lehrerin|Nachbarin)(?: |$))/du,
    "helpDe",
    "Die Person nach helfen steht im Dativ.",
    () => "der",
  ],
  [
    /^(?:Ich interessiere mich|Er interessiert sich|Sie interessiert sich|Wir interessieren uns|Sie interessieren sich|Du interessierst dich) (an)(?= (?:[a-zäöüß]+(?:e|en|es) )?[A-ZÄÖÜ])/du,
    "interest",
    "Es heißt sich für etwas interessieren.",
    () => "für",
  ],
  [
    /\bmit (meine|deine|seine|ihre|unsere|eure)(?= (?:Mutter|Schwester|Frau|Tochter|Familie|Tante|Freundin|Kollegin|Nachbarin|Lehrerin|Chefin)(?: |$))/du,
    "possessive",
    "Das Possessivwort vor diesem femininen Nomen bekommt im Dativ die Endung -er.",
    (s) => s + "r",
  ],
  [
    /\b(?:mich|dich|sich|uns|euch) (an)(?= (?:die|eine|diese) (?:Stelle|Position|Ausbildung) (?:als [A-ZÄÖÜ][a-zäöüß]+ )?beworben$)/du,
    "apply",
    "Man bewirbt sich um eine Stelle.",
    () => "um",
  ],
  [
    /^(?:Wir|Sie|Ich|Du|Er|Ihr) (?:müssen|mussten|musst|musste|muss|können|konnten|konnte|kann|kannst|darf|dürfen|sollen|soll|möchte|möchten|wollen|will) (?:auf (?:den |die |das )?[A-Za-zÄÖÜäöüß]+ |nach (?:Hause|[A-ZÄÖÜ][a-zäöüß]+) |zu Hause |heute |morgen )?(zu (?:warten|fahren|gehen|bleiben|arbeiten|lernen|schlafen|kommen|sprechen|reisen|helfen|bezahlen|lesen|kochen|schreiben))$/du,
    "modalDe",
    "Nach dem Modalverb steht der Infinitiv ohne zu.",
    (s) => s.slice(3),
  ],
  [
    new RegExp(
      embedded +
        "((?:wohnt|wohnen|lebst|lebt|leben|arbeitet|arbeiten|fährt|fahren|kommt|kommen|geht|gehen|beginnt|endet|wartet|bleibt|kostet|schläft|startet|spricht) " +
        actor +
        ")$",
      "du",
    ),
    "indirectDe",
    orderDe,
    finalVerb,
  ],
  [
    new RegExp(
      embedded +
        "(" +
        indirectVerb +
        " " +
        actor +
        " (?:[a-zäöüß]{2,}(?:en|ern|eln|t)|da|hier|müde|krank|fertig|zuverlässig|verlässlich|pünktlich|gültig|richtig|wichtig|möglich|sinnvoll))$",
      "du",
    ),
    "indirectDe",
    orderDe,
    finalVerb,
  ],
  [
    new RegExp(
      embedded +
        "((?:lässt|lassen|ließen|ließ) sich (?:der|die|das) [A-ZÄÖÜ][a-zäöüß]+ (?:übertragen|begründen|vergleichen|erklären|anwenden|vermeiden|prüfen|nachweisen|belegen))$",
      "du",
    ),
    "indirectDe",
    orderDe,
    finalVerb,
  ],
  [
    /\b(?:hängt|hängen|hing|hingen) (auf)(?= (?:der|den|dem|einem|einer|unserer|seiner|ihrer|vielen) (?:[a-zäöüß]+ ){0,3}[A-ZÄÖÜ][^,;:]{1,60} ab$)/du,
    "dependDe",
    "Eine Abhängigkeit drückst du mit von etwas abhängen aus.",
    () => "von",
  ],
  [
    new RegExp(
      "^Die (?:Frau|Lehrerin|Mutter|Ärztin|Schwester|Kollegin|Studentin|Freundin|Gutachterin|Zeugin|Nachbarin|Kundin|Chefin|Tochter|Tante|Wissenschaftlerin|Expertin|Mitarbeiterin|Dozentin|Richterin|Anwältin|Bewerberin|Beraterin|Professorin), (die)" +
        relativeTail,
      "du",
    ),
    "relativeDatF",
    dativeRelative,
    () => "der",
  ],
  [
    new RegExp("^Der [A-ZÄÖÜ][a-zäöüß]+, (den)" + relativeTail, "du"),
    "relativeDatM",
    dativeRelative,
    () => "dem",
  ],
  [
    /\b(?:erinnere mich|erinnert sich|erinnern uns|erinnern sich|erinnerst dich) (über)(?= (?:den|die|das|einen|eine|ein) (?:Tag|Moment|Zeit|Reise|Abend|Begegnung|Ereignis|Gespräch|Besuch|Nacht|Sommer|Geschichte|Treffen)\b)/du,
    "recall",
    "Man erinnert sich an etwas.",
    () => "an",
  ],
  [
    /\b(?:bestehe|bestehst|bestehen|besteht|bestand|bestanden) (an)(?= (?:einer|der) (?:[a-zäöüß]+ )?(?:Überprüfung|Erklärung|Entschuldigung|Kontrolle|Antwort|Untersuchung|Klärung|Bestätigung)(?: |$))/du,
    "insistDe",
    "Eine Forderung drückst du mit auf etwas bestehen aus.",
    () => "auf",
  ],
  [
    /\b(?:Im|im) Gegensatz (mit)(?= (?:dem|der|den|einem|einer|früheren|anderen|bisherigen|unseren|vielen) )/du,
    "contrastDe",
    "Die Verbindung lautet im Gegensatz zu mit Dativ.",
    () => "zu",
  ],
];
