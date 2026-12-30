import { germanInterestRole } from "./preposition-roles";
// Narrow, advisory patterns for open drafts. The first capture is always
// the editable span. Keep the surrounding evidence and the original draft.
import type { Rule } from "./revision-patterns";
import { academicObject, invertedModal } from "./local-writing-clauses";
const duration = String.raw`(?:[1-9]\d?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)`;
const countBeforeModifier = new RegExp(
  String.raw`\b(?:${duration}|\d+|an?|zero|thirteen|fourteen|sixteen|seventeen|eighteen|nineteen|hundred|thousand|few|many|several|both|each|every|these|those)(?: (?:very|really|extremely|especially|other|important|new|more|useful|additional|helpful|different|further|detailed)){0,3} $`,
  "iu",
);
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
  mean: "meant",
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
// Make a suggestion only for a complete time expression. A trailing
// "since yesterday" and reported questions require different tenses.
const negativePastBase: Readonly<Record<string, string>> = {
  seen: "see",
  met: "meet",
  written: "write",
  bought: "buy",
  taken: "take",
  eaten: "eat",
  finished: "finish",
  called: "call",
  visited: "visit",
  watched: "watch",
  sent: "send",
  read: "read",
  made: "make",
  received: "receive",
  done: "do",
  gone: "go",
  come: "come",
};
const usedGerund: Readonly<Record<string, string>> = {
  "get up": "getting up",
  "wake up": "waking up",
  "go to bed": "going to bed",
  "go to work": "going to work",
  live: "living",
  work: "working",
  speak: "speaking",
  drive: "driving",
  study: "studying",
};

const pastAfterDid: Readonly<Record<string, string>> = {
  knew: "know",
  thought: "think",
  met: "meet",
  heard: "hear",
  bought: "buy",
  wrote: "write",
  taught: "teach",
  went: "go",
  came: "come",
  made: "make",
  spoke: "speak",
  gave: "give",
  told: "tell",
  forgot: "forget",
};
const suggestedActions: Readonly<Record<string, string>> = {
  go: "going",
  meet: "meeting",
  stay: "staying",
  leave: "leaving",
  wait: "waiting",
  take: "taking",
  visit: "visiting",
  start: "starting",
  call: "calling",
  try: "trying",
};

export const englishTransfer: Rule[] = [
  [
    /^(?:My|Your|Our|His|Her|Their) (?:friend|neighbour|neighbor|teacher|aunt|uncle|cousin|brother|sister|mother|father|daughter|son) (play)(?= (?:tennis|football|basketball|volleyball|chess|golf|the piano|the guitar)(?: on (?:Mondays|Tuesdays|Wednesdays|Thursdays|Fridays|Saturdays|Sundays|weekends)| every (?:day|morning|evening|week|weekend)| after school| at school)?$)/du,
    "playAgreement",
    "With this single person as the subject, use plays in the present simple.",
    () => "plays",
  ],
  [
    /^(?:He|She|My (?:friend|brother|sister|mother|father|aunt|uncle|son|daughter|neighbour|teacher|colleague)) (have)(?=(?:n['’]t| not) (?:seen|met|called|read|finished|done|eaten|visited|written|bought|heard|sent)(?: (?:the|my|a|an|our) (?:film|movie|book|report|letter|message|ticket|project|job|homework|news)| (?:him|her|it|us|them|you|me))?(?: yet| today| recently)?$)/du,
    "perfectAgreement",
    "With this singular subject, use has in the present perfect.",
    () => "has",
  ],
  [
    /^(?:I|He|She|We|They|You) did(?:n['’]t| not) (knew|thought|met|heard|bought|wrote|taught|went|came|made|spoke|gave|told|forgot)(?= |$)/du,
    "negativePast",
    "Use the base form of the verb after didn't or did not.",
    (s) => pastAfterDid[s] ?? s,
  ],
  [
    /^(?:I|We|They|He|She|You) suggested (to (?:go|meet|stay|leave|wait|take|visit|start|call|try))(?= (?:home|early|later|outside|tomorrow|together|there|here|at (?:home|noon|the station)|the (?:bus|train|museum|park)|again|for (?:me|her|them|him|us|you))$)/du,
    "suggestAction",
    "When you suggest an activity directly, use the -ing form.",
    (s) => suggestedActions[s.slice(3)] ?? s,
  ],
  [
    /^There (?:are|were) (?:too |so )?(much)(?= (?:cars|people|books|questions|students|houses|mistakes|jobs|problems|shops|tickets|children|visitors|opportunities|reasons|trains)(?: here| there| today| left| outside| in (?:the|this) (?:room|city|street|class|town|area|shop))?$)/du,
    "manyPlural",
    "Use many for these countable plural nouns.",
    () => "many",
  ],
  [
    /^(?:(?:She|He) (?=has)|(?:I|We|They|You) (?=have))((?:has|have)(?:n['’]t| not) (?:seen|met|written|bought|taken|eaten|finished|called|visited|watched|sent|read|made|received|done|gone|come))(?= (?:him |her |us |them |you |it |me |home |any (?:bread|milk|food|fruit|tickets|books|eggs|coffee|vegetables) |(?:the |my |our |a )(?:work|course|job|test|report|letter|film|movie|tickets?|book|train|bus|project|message|homework|doctor|museum) )?(?:yesterday(?: morning| afternoon| evening)?|last (?:week|weekend|month|year|night|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))$)/du,
    "negativePast",
    "With this finished time, use did not or didn't and the base verb.",
    (s) => {
      const verb = negativePastBase[s.slice(s.lastIndexOf(" ") + 1)];
      return verb
        ? (s.includes(" not ")
            ? "did not "
            : s.includes("’")
              ? "didn’t "
              : "didn't ") + verb
        : s;
    },
  ],
  [
    /^(?:(?:I|[Hh]e|[Ss]he|[Ww]e|[Yy]ou|[Tt]hey) (?:am|is|are|was|were)(?: not)?|I['’]m|(?:She|He)['’]s|(?:We|They|You)['’]re) (?:already |still |not )?used to (get up|wake up|go to bed|go to work|live|work|speak|drive|study)(?= (?:early|late|alone|abroad|here|at (?:night|home|six|seven|eight)|in the morning|on the left|on my own|every day|English|German|in [A-Z][a-z]+)$)/du,
    "accustomed",
    "For an activity you are accustomed to, use be used to followed by the -ing form.",
    (s) => usedGerund[s] ?? s,
  ],
  [
    /^(?:(?:I|We|They|He|She)(?: will|['’]ll) (?:call|phone|text|visit|meet|join|help) (?:me|you|us|them|him|her) (?:when|as soon as|after|before)|(?:Please wait|Wait) until) (?:I|we|you|they|he|she) (will (?:arrive|return|leave|finish|get home|come back))$/du,
    "timeClause",
    "Use the present simple in the time clause for this future event.",
    (s, m) => {
      const verb = s.slice(5);
      if (!/ (?:he|she) will [a-z]+(?: [a-z]+)?$/u.test(m.input)) return verb;
      if (verb === "get home") return "gets home";
      if (verb === "come back") return "comes back";
      return verb + (verb === "finish" ? "es" : "s");
    },
  ],
  [
    /^(?:Yesterday(?: morning| afternoon| evening)?|Last (?:week|month|year|weekend|night|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)),? (?:I|we|they|you|he|she) (go|come|meet|see|buy|take|write|pay|leave|make|visit|call|arrive|finish|watch|walk|play|work)(?= (?:to|from|at|in|a|an|the|my|our|your|their|his|her|him|them|us|you|home|back|early|late|with|for|by|on)(?: |$))/du,
    "pastEvent",
    "The sentence starts with a finished time. Use the simple past.",
    (s) => indirectPast[s] ?? s + (s.endsWith("e") ? "d" : "ed"),
  ],
  [
    /^(?:I (?=am )|(?:We|They|You) (?=are )|(?:He|She) (?=is ))(am|are|is)(?= (?:learning|studying|teaching|speaking|practising|practicing) (?:English|German|French|Spanish|Italian|Portuguese|Arabic|Persian|Dutch|Chinese|Japanese) since (?:19\d\d|20\d\d|last (?:week|month|year|summer|winter)|(?:last )?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?: (?:19|20)\d\d)?)$)/du,
    "since",
    "Use the present perfect continuous to link this starting point to the present.",
    (s) => (s === "is" ? "has been" : "have been"),
  ],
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
    /^Did (?:I|you|he|she|it|we|they|[A-Z][a-z]{2,18}|the (?:teacher|student|doctor|driver|manager)|your (?:brother|sister|friend|teacher)) (arrived|lived|moved|closed|changed|called|asked|worked|looked|played|finished|visited|started|helped|watched|opened|talked|wanted|needed|checked)(?= (?:the|a|an|your|my|her|his|our|their|you|him|it|me|us|them|yesterday|last|at|in|on|to|for|with)(?: |$)|$)/du,
    "EN_AUXILIARY_BASE",
    "Did already marks the past. Use the base form of the verb.",
    (s) =>
      s.slice(0, /^(?:arrived|lived|moved|closed|changed)$/.test(s) ? -1 : -2),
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
        "((?:did|do|does) (?:I|he|she|it|you|they|we) (?:live|work|start|arrive|postpone|go|come|leave|do|meet|choose|say|buy|make|take|know|send|see|find|write|have|pay|move|finish|teach|watch|visit|decide|change|call|stay|want|mean|need))(?= |$)",
      "du",
    ),
    "indirect",
    wordOrder,
    indirect,
  ],
  [
    new RegExp(
      question +
        // An explicit subject separates inverted modals from correct
        // subject questions such as "what should be done".
        "((?:was|were|is|are|can|will|would|could|should|might|must|may) (?:I|he|she|it|you|they|we))(?= |$)",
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
    // A word like "useful" can follow a number. Only a separate rule
    // that supplies a unit can fix that phrase without losing the count.
    (noun, match) =>
      countBeforeModifier.test(match.input.slice(0, match.index))
        ? noun
        : "information",
  ],
  [
    // "insisted in writing that ..." ist eine gültige Art-und-Weise-Angabe.
    /\b(?:insist|insisted|insists|insisting) (in)(?= (?!writing that\b)[a-z]{2,}ing (?:our|the|a|an|this|that|my|her|his|their|your|it|all) )/du,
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
// Keep the reporting phrase separate so object questions with "was" can
// require a known infinitive without loosening the other question rules.
const reporting = String.raw`(?:wissen|weiß|weisst|weißt|wusste|wussten|wissen möchte|fragt sich|frage mich|fragen uns|fragte sich|fragte mich|fragten sich|fragt|frage|fragte|fragen|fragten|erklären|sagen|sag mir|sagt mir|bleibt|offen|davon ab)(?: nicht)?, `;
const embedded =
  reporting + "(?:wo|wann|woher|wohin|wie|warum|weshalb|ob|inwiefern) ";
// Share the object and infinitive constraint for both kinds of misplaced
// modal. Only the finite verb moves in an otherwise complete embedded clause.
const modalAcademicTail =
  " (?:" +
  academicObject +
  ") (?:erklären|analysieren|beschreiben|überprüfen|beantworten|vergleichen|lösen|formulieren|präsentieren|verwenden|auswerten|veröffentlichen|abgeben|einreichen|speichern|hochladen)";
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
const relativeTail = String.raw`(?= (?:ich|wir|er|du|ihr(?! (?:[a-zäöüß]+ )?(?:(?:geholfen|vertraut) (?:hat|haben|hatte|hatten)|half|halfen|hilft|helfen|vertraute|vertrauten|vertrauen|vertraut(?=, |$))(?![a-zäöüß]))|sie|das Gremium|die Ermittlerin|der Ausschuss|das Team|der Lehrer|die Lehrerin) (?:gestern |damals |kürzlich |lange |bisher |oft |immer |sofort )?(?:(?:geholfen|vertraut) (?:habe|haben|hast|hat|habt|hatte|hatten|hattest)|half|halfen|helfe|helfen|hilft|vertraue|vertraut|vertrauen|vertraute|vertrauten)(?:, |$))`;
function thirdPersonDe(s: string) {
  return s === "arbeiten" ? "arbeitet" : s.slice(0, -2) + "t";
}
const pastModalBase: Readonly<Record<string, string>> = {
  gekommen: "kommen",
  gegangen: "gehen",
  gearbeitet: "arbeiten",
  geschlafen: "schlafen",
  gefahren: "fahren",
  gelernt: "lernen",
  gelesen: "lesen",
  gesprochen: "sprechen",
  geblieben: "bleiben",
  geschrieben: "schreiben",
  gegessen: "essen",
  getrunken: "trinken",
  geholfen: "helfen",
  aufgestanden: "aufstehen",
};
export const germanTransfer: Rule[] = [
  [
    /^(?:Ich spreche|Du sprichst|Er spricht|Sie spricht|Wir sprechen|Sie sprechen|Ich telefoniere|Sie telefoniert|Er telefoniert|Wir telefonieren|Ich rede|Er redet|Sie redet|Wir reden) (?:gerade |oft |heute |morgen )?mit (dem)(?= (?:Lehrerin|Ärztin|Chefin|Kollegin|Freundin|Nachbarin|Studentin|Schülerin|Verkäuferin|Kundin|Professorin|Mutter|Tochter|Schwester)(?: über (?:den Kurs|die Prüfung|die Arbeit|das Problem))?$)/du,
    "femaleDative",
    "Nach mit steht der Dativ. Bei diesem femininen Nomen lautet der Artikel der.",
    () => "der",
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:früher |lange |ein Jahr |zwei Jahre |immer |dort |hier )?(?:in [A-ZÄÖÜ][a-zA-Zäöüß-]{1,28} )?(gewohntet)$/du,
    "regularPerfect",
    "Das Partizip II von wohnen lautet gewohnt.",
    () => "gewohnt",
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:gestern |heute |schon |gerade )?(?:(?:das|ein|mein|dein|dieses) (?:Buch|Heft|Gedicht|Märchen)|(?:eine|die|meine|deine|diese) (?:Zeitung|Zeitschrift|Nachricht|Geschichte)|(?:den|einen|diesen) (?:Artikel|Text|Brief)) (gelest)$/du,
    "lesenPerfect",
    "Das Partizip II von lesen lautet gelesen.",
    () => "gelesen",
  ],
  [
    /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:mir|dir|ihm|ihr|uns|euch|ihnen) (?:gestern |heute |leider |nicht |damals |oft ){0,3}(geholfen)(?= (?:können|wollen|sollen|müssen|dürfen)$)/du,
    "doubleInfinitive",
    "Im Perfekt mit Modalverb stehen hier zwei Infinitive, zum Beispiel helfen können.",
    () => "helfen",
  ],
  [
    /^(?:Ich|Er|Sie|Wir|Du|Ihr) (?:möchte|möchten|möchtest|will|wollen|willst|wollt|brauche|brauchen|braucht|brauchst|kaufe|kauft|kaufen|suche|sucht|suchen) (?:heute |morgen )?(eine|einen)(?= (?:rotes|neues|altes|blaues|schönes|kleines|großes|günstiges|gutes|schwarzes|weißes|gelbes|teures) (?:Auto|Fahrrad|Haus|Heft|Zimmer|Handy|Buch|Geschenk|Kleid|Bild)(?: kaufen| haben| finden| mieten| bestellen| verkaufen)?$)/du,
    "neuterObject",
    "Hier steht ein vor dem sächlichen Nomen mit der Adjektivendung -es.",
    () => "ein",
  ],
  [
    /^(?:Ich lese|Du liest|Er liest|Sie liest|Wir lesen|Sie lesen|Ihr lest) (?:gerade |heute |jetzt )?(?:(?:ein|mein|dein|sein|ihr|unser) (?:interessantes |spannendes |schönes |gutes |neues |altes |tolles |kurzes |langes )?|das )(buch|heft|wörterbuch|märchen|gedicht|magazin)(?=(?: auf Deutsch| auf Englisch| in der Schule| im Zug)?$)/du,
    "readingNoun",
    "Das gelesene Werk ist hier ein Nomen. Schreibe es groß.",
    (s) => s.charAt(0).toUpperCase() + s.slice(1),
  ],
  [
    /^(?:Ich freue mich|Du freust dich|Er freut sich|Sie freut sich|Wir freuen uns|Ihr freut euch|Sie freuen sich) (?:schon |sehr |schon sehr )?auf (die|das)(?= (?:Urlaub|Besuch|Abend|Ausflug|Film|Kurs|Geburtstag|Feiertag|Unterricht|Frühling|Herbst)(?: mit (?:euch|dir|ihm|ihnen|uns)| in (?:Italien|Berlin|Spanien|Deutschland))?$)/du,
    "anticipation",
    "Nach sich freuen auf steht hier ein maskulines Nomen im Akkusativ. Verwende den.",
    () => "den",
  ],
  [
    /^(?:Ich|Er|Sie|Wir|Du|Ihr) (?:konnte|konntest|konnten|konntet|musste|musstest|mussten|musstet|durfte|durftest|durften|durftet|wollte|wolltest|wollten|wolltet|sollte|solltest|sollten|solltet) (?:(?:heute|gestern|gestern Abend|heute Morgen|damals|früher|dort|hier|leider|gut|länger|nicht|mehr|zu Hause|am Abend) ){0,4}(gekommen|gegangen|gearbeitet|geschlafen|gefahren|gelernt|gelesen|gesprochen|geblieben|geschrieben|gegessen|getrunken|geholfen|aufgestanden)$/du,
    "modalStem",
    "Nach diesem Modalverb im Präteritum steht der Infinitiv.",
    (s) => pastModalBase[s] ?? s,
  ],
  [
    /^(?:Wir (?:bleiben|warten|arbeiten)|Ich (?:bleibe|warte|arbeite)|(?:Er|Sie) (?:bleibt|wartet|arbeitet))(?: hier| dort| zu Hause| am Bahnhof)?( bis)(?= (?:ich|du|er|sie|es|wir|ihr|der Regen|der Zug|der Bus|die Bahn|das Kind) (?:wieder |endlich |nach Hause |zurück |da )?(?:komm(?:e|st|t|en)|zurückkomm(?:e|st|t|en)|ankomm(?:e|st|t|en)|bin|bist|ist|sind|seid|öffnet|endet|beginnt|anruft|aufhört)$)/du,
    "untilClause",
    "Trenne den vollständigen Nebensatz mit bis durch ein Komma ab.",
    () => ", bis",
  ],
  [
    /^(?:Ich (?:gebe|schenke|zeige|bringe|schicke|kaufe)|(?:Er|Sie) (?:gibt|schenkt|zeigt|bringt|schickt|kauft)|Wir (?:geben|schenken|zeigen|bringen|schicken|kaufen)) (?:heute |morgen )?(?:mir|dir|ihm|ihr|uns|euch|(?:dem|meinem|deinem|seinem|ihrem) (?:Kind|Sohn|Vater|Mann|Bruder|Freund|Lehrer)|(?:der|meiner|deiner|seiner|ihrer) (?:Frau|Tochter|Freundin|Schwester|Mutter|Lehrerin)) (einen|den)(?= (?:Geschenk|Buch|Auto|Spielzeug|Fahrrad|Ticket|Heft|Bild|Wörterbuch|Foto|Glas|Brötchen|Handy|Paket)$)/du,
    "neuterSecondObject",
    "Das zweite Objekt ist sächlich und steht im Akkusativ. Der Artikel lautet ein oder das.",
    (s) => (s === "den" ? "das" : "ein"),
  ],
  [
    /^(?:Ich (?:brauche|suche|finde|nehme|sehe|kaufe)|(?:Sie|Er) (?:braucht|sucht|findet|nimmt|sieht|kauft)|Wir (?:brauchen|suchen|finden|nehmen|sehen|kaufen)|(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben)(?= .+ (?:vergessen|gekauft|gefunden|verloren|gesucht|getragen)$)) (?:heute |morgen )?((?:meine|deine|seine|ihre|unsere|eure) (?:neue|alte|rote|gelbe|blaue|schwarze|kleine|große|schöne|gute|warme|gültige))(?= (?:Pass|Ausweis|Mantel|Hut|Tisch|Stuhl|Hund|Ball|Brief|Koffer|Rucksack|Schal|Reisepass)(?: |$))/du,
    "masculinePossessive",
    "Vor diesem maskulinen Akkusativobjekt enden Possessivartikel und Adjektiv auf -en.",
    (s) => s.replace(" ", "n ") + "n",
  ],
  [
    /, (?:weil|dass|ob) (?:ich|er|sie|es|wir) ((?:muss|kann|will|soll|darf|möchte|müssen|können|wollen|sollen|dürfen|möchten) (?:heute|morgen|bald|später|hier|dort|nicht|zu Hause|morgen früh) (?:kommen|bleiben|spielen|arbeiten|lernen|schlafen|gehen|lesen|fahren|helfen|warten))$/du,
    "dependentModal",
    "Im Nebensatz steht das konjugierte Modalverb hier nach dem Infinitiv.",
    finalVerb,
  ],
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
    /^(?:(?:Meine|Deine|Seine|Ihre|Unsere|Die) (?:Schwester|Mutter|Tochter|Freundin|Tante|Frau)|(?:Mein|Dein|Sein|Ihr|Unser|Der) (?:Bruder|Vater|Sohn|Freund|Onkel|Mann)) (arbeiten|wohnen|leben|spielen|lernen|studieren|kommen|gehen|bleiben|reisen)(?![^,]*\bzu (?:sehen|hören|lassen|wissen)\b)(?= (?:in|bei|mit|an|nach|aus|zu|seit|jeden) | im (?:Krankenhaus|Büro|Labor|Ausland|Hotel|Homeoffice|Supermarkt)$| (?:heute|morgen|gerne?|oft|immer)(?: |$)|$)/du,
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
    /\b(?:warte|wartest|wartet|warten|wartete|warteten) (für)(?= (?:den (?:Zug|Bus|Arzt|Termin|Flug)|die (?:Bahn|Antwort|Straßenbahn)|das (?:Taxi|Ergebnis))$)/du,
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
    (word, match) =>
      germanInterestRole(match.input.slice(match.indices![1]![1])) === "topic"
        ? "für"
        : word,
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
  // With two verbs, move the finite modal past the infinitive. Requiring
  // a reporting phrase leaves independent "Was sollte ich machen?" alone.
  [
    new RegExp(
      reporting +
        "(?:was|wie|wann|wo|warum|weshalb|ob) ((?:" +
        invertedModal +
        ") (?:jetzt |noch |heute |morgen |zuerst |als Nächstes )?(?:tun|machen|sagen|fragen|schreiben|lesen|lernen|erklären|ändern|prüfen|überprüfen|analysieren|vergleichen|beachten|verwenden|wählen|beginnen|anfangen))$",
      "du",
    ),
    "indirectDe",
    orderDe,
    finalVerb,
  ],
  // With "was" the question word itself can be the object. Only accept
  // a separate accusative object after an adverbial question or "ob".
  [
    new RegExp(
      reporting +
        "(?:wie|wann|wo|warum|weshalb|ob) ((?:" +
        invertedModal +
        ")" +
        modalAcademicTail +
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
        "(?:ich (?=(?:muss|kann|darf|soll) )|wir (?=(?:müssen|können|dürfen|sollen) ))((?:muss|kann|darf|soll|müssen|können|dürfen|sollen)" +
        modalAcademicTail +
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
