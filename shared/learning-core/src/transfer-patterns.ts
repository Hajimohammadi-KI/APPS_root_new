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
const modalParticiples: Readonly<Record<string, string>> = {
  catch: "caught",
  take: "taken",
  write: "written",
  choose: "chosen",
  give: "given",
  see: "seen",
  buy: "bought",
  finish: "finished",
  forget: "forgotten",
  leave: "left",
  go: "gone",
};
const passiveParticiples: Readonly<Record<string, string>> = {
  discuss: "discussed",
  check: "checked",
  review: "reviewed",
  examine: "examined",
  test: "tested",
  approve: "approved",
  reject: "rejected",
  consider: "considered",
  publish: "published",
  include: "included",
  update: "updated",
  submit: "submitted",
  write: "written",
  choose: "chosen",
  send: "sent",
  take: "taken",
  make: "made",
};
const modalInfinitives: Readonly<Record<string, string>> = {
  reise: "reisen",
  reist: "reisen",
  aufsteht: "aufstehen",
  aufstehe: "aufstehen",
  aufstehst: "aufstehen",
  spricht: "sprechen",
  spreche: "sprechen",
  sprichst: "sprechen",
  arbeite: "arbeiten",
  arbeitest: "arbeiten",
  arbeitet: "arbeiten",
  schwimme: "schwimmen",
  schwimmt: "schwimmen",
  schwimmst: "schwimmen",
  lerne: "lernen",
  lernst: "lernen",
  lernt: "lernen",
  bleibe: "bleiben",
  bleibt: "bleiben",
  bleibst: "bleiben",
  spiele: "spielen",
  spielst: "spielen",
  spielt: "spielen",
  komme: "kommen",
  kommt: "kommen",
  kommst: "kommen",
  gehe: "gehen",
  geht: "gehen",
  gehst: "gehen",
  liest: "lesen",
  lese: "lesen",
  schreibe: "schreiben",
  schreibt: "schreiben",
  schreibst: "schreiben",
};
export const englishTransfer: Rule[] = [
  [
    /^(?:(?:She|He) (?=has )|(?:We|They|You|I) (?=have ))((?:has|have) (?:seen|met|called|visited|helped|asked))(?= (?:him|her|you|us|them|me) (?:yesterday|last (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|night|week|weekend|month|year))$)/du,
    "pastEvent",
    "Use the simple past for an event at this finished time.",
    (s) => s.slice(s.indexOf(" ") + 1).replace(/^seen$/u, "saw"),
  ],
  [
    /^My (?:friend|brother|sister|mother|father|colleague|cousin|partner|husband|wife|son|daughter) and I (?:usually |often |sometimes |always )?(goes|lives|works|plays|speaks|walks|travels|studies|teaches)(?= (?:at|in|to|on|with|for|by|every|near|together)(?: |$)|$)/du,
    "pluralSubject",
    "Two people joined by and take a plural verb here.",
    (s) =>
      s === "studies"
        ? "study"
        : s.slice(0, /^(?:goes|teaches)$/u.test(s) ? -2 : -1),
  ],
  [
    /^(?:I|She|He|We|They|You) (?:usually |often |always |sometimes )?(?:go|goes|went|travel|travels|travelled|traveled) (?:to (?:work|school|college|university|the office)|home) (by a)(?= (?:bus|train|car|bike|plane|tram|taxi)(?: every (?:day|morning|evening))?$)/du,
    "byTransport",
    "Use by without an article for this means of transport.",
    () => "by",
  ],
  [
    /\b(?:know|tell me|wonder|asked|ask|knew) where ((?:is|was) the (?:library|station|bank|school|museum|hospital|hotel|office|airport|entrance|exit|bus stop|train station|post office))$/du,
    "indirect",
    wordOrder,
    finalVerb,
  ],
  [
    /^Did (?:[A-Z][a-z]{2,18}|the (?:teacher|student|doctor|driver|manager)|your (?:brother|sister|friend|teacher)) (called|asked|worked|looked|played|finished|visited|started|helped|watched|opened|talked|wanted|needed|checked)(?= (?:the|a|an|your|my|her|his|our|their|you|him|it|me|us|them|yesterday|last|at|in|on|to|for|with)(?: |$)|$)/du,
    "EN_AUXILIARY_BASE",
    "Did already marks the past. Use the base form of the verb.",
    (s) => s.slice(0, -2),
  ],
  [
    /\b(?:before|after|when) (?:I|you|he|she|they|we) (arrive|leave|call|finish|return|come|start|go|visit|meet|ask)(?= (?:yesterday|last (?:night|week|month|year))$)/du,
    "pastEvent",
    "Use the simple past for this event at a finished time.",
    (s) => indirectPast[s] ?? s + (s.endsWith("e") ? "d" : "ed"),
  ],
  [
    /\b(?:am|is|are|was|were) (?:very |really )?interested (to|about)(?= (?:learning|reading|writing|studying|working|joining|buying|taking|hearing|seeing|attending|playing|travelling|traveling|visiting)(?: |$))/du,
    "interestedIn",
    "Use interested in before an -ing form.",
    () => "in",
  ],
  [
    /^(?:Each|Every one|Each one) of (?:my|our|your|the|these|those|their) (?:colleagues|friends|students|children|teachers|books|questions|reports|proposals|answers) (are|were|have)(?= (?:[a-z]|\d))/du,
    "individual",
    "Each or every one is singular, even with a plural noun after of.",
    (s) => (s === "have" ? "has" : s === "were" ? "was" : "is"),
  ],
  [
    /^(?:The|Our|My|Your|Their|These|Those) (?:students|teachers|friends|children|parents|employees|reports|books|proposals|documents|tickets|questions|answers) (is|was|has)(?= (?:[a-z]|\d))/du,
    "pluralSubject",
    "This subject is plural. Use the corresponding plural verb.",
    (s) => (s === "has" ? "have" : s === "was" ? "were" : "are"),
  ],
  [
    /^(?:I (?=am )|(?:We|You|They) (?=are )|(?:He|She) (?=is ))(am|is|are)(?= (?:living|working|studying|staying|teaching) (?:here|there|abroad|in [A-Z][a-z]+) since (?:19\d\d|20\d\d|last (?:year|summer|month|week))$)/du,
    "since",
    "Use the present perfect continuous to connect this starting point to the present.",
    (s) => (s === "is" ? "has been" : "have been"),
  ],
  [
    /^(?:My|Your|Our|His|Her|Their|The) (?:mother|father|brother|sister|aunt|uncle|friend|husband|wife|cousin|daughter|son|teacher|neighbour|neighbor|colleague|manager|classmate|grandfather|grandmother) (?:usually |often |sometimes |always )?(work|live|study|teach|go|play|stay|travel|arrive|sleep|walk|speak|write)(?= (?:at|in|on|for|from|to|near|with|every|by) \p{L}| (?:too |very )?(?:quickly|slowly|quietly|well|early|late|often|fluently)(?: |$)|$)/du,
    "singularPresent",
    "The subject is one person. Use the third-person singular form in the present simple.",
    (s) =>
      s === "study" ? "studies" : s + (/^(?:teach|go)$/u.test(s) ? "es" : "s"),
  ],
  [
    /\b(?:I|[Ww]e|[Tt]hey|[Hh]e|[Ss]he|[Yy]ou) (?:would|could|might|should|must) (?:not )?have (catch|take|write|choose|give|see|buy|finish|forget|leave|go)(?= (?:the|my|a|an|our|your|their|his|her|it|them|earlier|sooner|later|already|yesterday)(?: |$)|$)/du,
    "modalPerfect",
    "After a modal and have, use the past participle.",
    (s, m) =>
      s === "leave" &&
      !/ leave (?:sooner|earlier|later|the (?:office|building|house|room|city|country))$/u.test(
        m.input,
      )
        ? s
        : (modalParticiples[s] ?? s),
  ],
  [
    /\b(?:has|have|had) (?:already |never |not )?been (discuss|check|review|examine|test|approve|reject|consider|publish|include|update|submit|write|choose|send|take|make)(?= (?:in|on|at|with|for|by|twice|once|again|before|recently|yet|already|today|this|last)(?: |$)|$)/du,
    "passivePerfect",
    "In the perfect passive, been is followed by the past participle.",
    (s) => passiveParticiples[s] ?? s,
  ],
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
    /^There (is|was)(?= (?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|\d{2,}) (?:books|apples|cars|children|people|chairs|students|houses|windows|rooms|hotels|shops|doctors|buses|letters|trees|tickets|cats|dogs|pencils|tables|bottles|cups|glasses|plates|spoons|pens|keys|bags|boxes|desks)(?: |$))/du,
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
const relativeTail = String.raw`(?= (?:ich|wir|er|du|ihr|sie|das Gremium|die Ermittlerin|der Ausschuss|das Team|der Lehrer|die Lehrerin) (?:gestern |damals |kürzlich |lange |bisher |oft |immer |sofort )?(?:(?:geholfen|vertraut) (?:habe|haben|hast|hat|habt|hatte|hatten|hattest)|half|halfen|helfe|helfen|hilft|vertraue|vertraut|vertrauen|vertraute|vertrauten)(?:, |$))`;
function thirdPersonDe(s: string) {
  return s === "arbeiten" ? "arbeitet" : s.slice(0, -2) + "t";
}
export const germanTransfer: Rule[] = [
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Ihr habt|Wir haben|Sie haben) (?:(?:gestern|heute|oft|sehr|gut|laut|leise|schön|zusammen|viel) ){0,4}(gesingt)$/du,
    "singenParticiple",
    "Das Partizip II von singen ist gesungen.",
    () => "gesungen",
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Ihr habt|Wir haben|Sie haben) (?:gestern |heute )?(ein)(?= (?:lange|kurze|schöne|gute|tolle|interessante|schwierige|anstrengende) (?:Reise|Pause|Wanderung|Übung|Aufgabe|Fahrt|Erfahrung) gemacht$)/du,
    "feminineArticle",
    "Dieses feminine Akkusativobjekt braucht den Artikel eine.",
    () => "eine",
  ],
  [
    /^(?:Ich (?=habe )|Du (?=hast )|(?:Er|Sie) (?=hat )|(?:Wir|Sie) (?=haben )|Ihr (?=habt ))((?:habe|hast|hat|haben|habt) (?:gestern |heute |lange |den ganzen Tag )?(?:zu Hause|hier|dort|im Bett|in der Schule|im Büro) bleiben)$/du,
    "bleibenPerfect",
    "Das Perfekt von bleiben bildet man mit sein und geblieben.",
    (s) =>
      s
        .replace(/^habe\b/, "bin")
        .replace(/^hast\b/, "bist")
        .replace(/^hat\b/, "ist")
        .replace(/^haben\b/, "sind")
        .replace(/^habt\b/, "seid")
        .replace(/bleiben$/, "geblieben"),
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben) eine (?:Schwester|Tochter|Freundin|Tante|Cousine|Kollegin|Nachbarin), die in [A-ZÄÖÜ][a-zäöüß]{2,28} (leben|wohnen|arbeiten|studieren)$/du,
    "singlePerson",
    "Das Relativpronomen die bezieht sich hier auf eine Person.",
    thirdPersonDe,
  ],
  [
    /, (?:dass|weil|ob) (?:ich|er|sie|es) (?:heute |morgen |jetzt |hier |dort |zu Hause )((?:muss|kann|soll|darf|will|möchte) (?:lernen|arbeiten|gehen|kommen|lesen|bleiben|spielen|schlafen|schreiben|warten|kochen))$/du,
    "dependentModal",
    "Im Nebensatz kommt das Modalverb hier nach dem Infinitiv.",
    finalVerb,
  ],
  [
    /\b(?:sehe|siehst|sieht|sehen|kaufe|kaufst|kauft|kaufen|habe|hat|haben|suche|sucht|suchen|brauche|braucht|brauchen|möchte|möchten) (?:heute |morgen |gestern )?einen (kleine|große|schöne|gute|neue|alte|junge|rote|blaue|interessante|wichtige)(?= (?:Hund|Mann|Freund|Apfel|Tisch|Stuhl|Wagen|Ball|Termin|Film|Kurs|Text|Brief|Bericht|Mantel)(?: |$))/du,
    "masculineEnding",
    "Nach einen endet das Adjektiv hier auf -en.",
    (s) => s + "n",
  ],
  [
    /,\s+(?:dass|weil|ob) (?:er|sie|es) (hat (?:ein (?:Auto|Fahrrad|Ticket|Buch|Problem|Kind|Haus)|eine (?:Frage|Idee|Wohnung|Schwester)|einen (?:Bruder|Termin|Hund|Plan)|Zeit|Hunger|Angst))$/du,
    "dependentObject",
    "Im Nebensatz steht hat hier hinter dem Objekt.",
    finalVerb,
  ],
  [
    /^(?:(?:Meine|Deine|Seine|Ihre|Unsere|Die) (?:Schwester|Mutter|Tochter|Freundin|Tante|Frau)|(?:Mein|Dein|Sein|Ihr|Unser|Der) (?:Bruder|Vater|Sohn|Freund|Onkel|Mann)) (arbeiten|wohnen|leben|spielen|lernen|studieren|kommen|gehen|bleiben|reisen)(?= (?:in|bei|mit|an|nach|aus|zu|seit|jeden) | (?:heute|morgen|gerne?|oft|immer)(?: |$)|$)/du,
    "singlePerson",
    "Das Subjekt ist eine Person. Verwende die dritte Person Singular.",
    thirdPersonDe,
  ],
  [
    /^(?:Ich|Wir|Du|Er|Sie|Ihr) (?:kaufe|kaufst|kauft|kaufen|brauche|braucht|brauchen|lese|liest|lesen|esse|isst|essen|suche|sucht|suchen|möchte|möchten|habe|hat|haben) (?:heute |morgen |gestern )?(einen)(?= (?:Brot|Buch|Brötchen|Ticket|Auto|Fahrrad|Haus|Heft|Geschenk|Glas|Eis|Zimmer|Wörterbuch)(?: |$))/du,
    "neuterObject",
    "Bei diesem sächlichen Akkusativobjekt steht ein.",
    () => "ein",
  ],
  [
    /\b(?:lese|liest|lesen|kaufe|kauft|kaufen|habe|hat|haben|suche|sucht|suchen|brauche|braucht|brauchen|möchte|möchten) (?:gestern |heute |morgen )?ein (interessante?|spannende?|schöne?|kleine?|gute?|neue?|alte?|große?|günstige?|teure|wichtige?)(?= (?:Buch|Heft|Zimmer|Auto|Fahrrad|Haus|Geschenk|Ticket|Bild|Wörterbuch)(?: |$))/du,
    "neuterEnding",
    "Nach ein bekommt das Adjektiv hier die Endung -es.",
    (s) => s.replace(/e$/u, "") + "es",
  ],
  [
    /^(?:Ich helfe|Du hilfst|Sie hilft|Er hilft|Wir helfen|Sie helfen|Ich half|Sie half|Er half) (meinen|deinen|seinen|ihren|unseren|euren|den|einen)(?= (?:Bruder|Vater|Sohn|Mann|Freund|Onkel|Lehrer)(?:$| (?:beim|bei|mit|in|jeden|heute|morgen|oft|gerne?)\b))/du,
    "helpDe",
    "Die Person nach helfen steht im Dativ.",
    (s) => s.slice(0, -1) + "m",
  ],
  [
    /,\s+(?:dass|weil|ob) (?:er|sie|es) ((?:kommt|geht|arbeitet|bleibt|lernt|spielt|schläft|fährt|liest|reist|beginnt|endet) (?:heute|morgen|übermorgen|hier|dort|später|bald|pünktlich|heute Abend|morgen früh))$/du,
    "dependentTime",
    "In diesem Nebensatz steht das konjugierte Verb nach der Zeit- oder Ortsangabe.",
    finalVerb,
  ],
  [
    /(?:^(?:Ich|Du|Er|Sie|Wir|Ihr) (?:kann|kannst|können|muss|musst|müssen|darf|darfst|dürfen|soll|sollst|sollen|will|willst|wollen|möchte|möchtest|möchten|würde|würdest|würden|könnte|könnten)|, (?:würde|würdest|würden|könnte|könnten) (?:ich|du|er|sie|wir|ihr)) (?:(?:(?:zwei|drei|vier|fünf|mehrere|viele) Sprachen|Deutsch|Englisch|heute|morgen|hier|dort|gerne?|öfter|länger|mehr|besser|gut|früher|später|nicht|oft|immer|wieder|zu Hause) ){0,4}([a-zäöüß]{3,16})$/du,
    "modalStem",
    "Das Modalverb oder würde ist bereits konjugiert. Am Ende steht der Infinitiv.",
    (s) => (Object.hasOwn(modalInfinitives, s) ? modalInfinitives[s]! : s),
  ],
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
    /\bmit (der|den)(?= (?:Bus|Zug|Taxi|Fahrrad|Auto|Flugzeug|Schiff|Rad|Motorrad|Roller)(?: |$))/du,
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
      "^(?:Die|Das ist die|Ich kenne die|Wir kennen die) (?:Frau|Lehrerin|Mutter|Ärztin|Schwester|Kollegin|Studentin|Freundin|Gutachterin|Zeugin|Nachbarin|Kundin|Chefin|Tochter|Tante|Wissenschaftlerin|Expertin|Mitarbeiterin|Dozentin|Richterin|Anwältin|Bewerberin|Beraterin|Professorin), (die)" +
        relativeTail,
      "du",
    ),
    "relativeDatF",
    dativeRelative,
    () => "der",
  ],
  [
    new RegExp(
      "^(?:Der|Das ist der) [A-ZÄÖÜ][a-zäöüß]+, (den)" + relativeTail,
      "du",
    ),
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
