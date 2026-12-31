import { matchesOf } from "./rule-matches";
import { pluralThing } from "./counted-nouns";
import { englishReading, irregularVerb } from "./english-verb-table";
import {
  everydayNote,
  type EverydayError,
} from "./english-everyday-explanations";
import type { WritingIssue } from "./writing-rules";

// Frequent errors of learners, each in a frame that leaves one reading. Where
// two readings are possible, the note under the text asks (writing-guidance).
// Only ungraded writing advice uses these rules.
type Support = "fa" | "de" | "en";
type Match = RegExpExecArray & {
  groups: Record<string, string>;
  indices: { groups: Record<string, [number, number]> };
};
type Put = (group: string, replacement: string, id: EverydayError) => void;
type Rule = readonly [RegExp, (m: Match, put: Put, s: string) => void];

const person =
  "(?:mother|father|brother|sister|friend|teacher|boss|son|daughter|wife|husband|uncle|aunt|cousin|neighbour|neighbor|colleague|boyfriend|girlfriend|grandmother|grandfather|mum|mom|dad|doctor|classmate|roommate|flatmate)";
const own = "(?:my|your|his|her|our|their)";
// Share the existing family and occupation vocabulary for people after angry.
const angryRecipient = new RegExp(
  "^(?:the|" +
    own +
    ") (?:" +
    person +
    "|coach|student|driver|manager|children|parents|friends)\\b",
  "iu",
);
const one = `(?:he|she|${own} ${person}|(?:the|this|that) (?:man|woman|boy|girl|teacher|student))`;
const subject = `(?:I|you|we|they|it|${one}|${own} (?:parents|friends|children))`;
const adverb = "(?:(?:also|still|just|only|really|always|never|often|now) )?";
/** Nothing that could make the word before it part of a longer name. */
const end =
  "(?=\\s*(?:$|[.,;:!?)])| (?:and|or|but|because|so|in|at|on|with|for|from|that|who|which|when|if|near|to|yesterday|today|tomorrow|now|here|there|every|last|next|since|of|too|as|about|again)\\b)";
const stop = "(?=\\s*(?:$|[.,;:!?)])| (?:and|or|but|because|so)\\b)";
const start =
  "(?:^|[,;:] (?:and |but |so )?|\\b(?:because|that|and|but|so|if|when|think|believe|says|said|know) )";
const quality =
  "(?:nice|good|bad|great|beautiful|big|small|new|old|young|interesting|boring|long|short|lovely|wonderful|terrible|funny|popular|famous|expensive|cheap|quiet|modern|friendly|kind|clever|important|different|difficult|easy|hard|hot|cold|sunny|rainy|perfect|amazing|fantastic|special|strange|busy|happy|rich|poor|strong|little|large|tall|red|blue|green|black|white|horrible|excellent|typical|normal|simple|serious|dangerous|useful)";
const job =
  "(?:teacher|doctor|student|engineer|nurse|waiter|waitress|driver|lawyer|journalist|singer|actor|actress|artist|writer|dentist|farmer|pilot|scientist|programmer|developer|designer|accountant|architect|electrician|mechanic|hairdresser|translator|musician|policeman|policewoman|police officer|firefighter|soldier|tourist|beginner|housewife|shop assistant|businessman|businesswoman|photographer|painter|baker|butcher|cleaner|receptionist|psychologist|vet|pharmacist|chef|librarian|researcher|taxi driver|bus driver|cashier|babysitter)";
const owned =
  "(?:dog|cat|brother|sister|son|daughter|car|bike|bicycle|motorbike|house|flat(?! or\\b)|apartment|garden|phone|mobile phone|computer|laptop|umbrella|ticket|problem|question|idea|job|friend|boyfriend|girlfriend|husband|wife|meeting|appointment|exam|pet|horse|balcony|pen|pencil|book|bag|camera|bed|table|chair|sofa|dream|headache|swimming pool|passport|visa|party|baby|child|teacher|dictionary|hobby|knife|jacket|coat|dress|shirt)";
const described =
  "(?:day|evening|night|weekend|trip|film|movie|book|party|holiday|place|city|town|village|country|idea|game|story|song|restaurant|hotel|house|flat|problem|question|man|woman|person|teacher|friend|boy|girl|player|student|job|car|dog|cat|garden|river|shop|street|building|park|beach|museum|school|teacher|singer|actor|doctor|lesson|meeting|concert|match|animal|phone|computer)";
const place =
  "(?:park|supermarket|shop|restaurant|hotel|river|lake|museum|library|station|bakery|cinema|theatre|hospital|swimming pool|playground|market|castle|bridge|garden|cafe|bank|beach|forest|table|chair|bed|sofa|problem|tree|dog|cat|house|building|factory|stadium|mosque|bus stop|car park|pharmacy|gym|zoo)";
const an = (next: string) =>
  /^(?:uni(?!n|m)|use|user|euro|one)/iu.test(next)
    ? "a"
    : /^(?:[aeiou]|hour|honest|honou?r)/iu.test(next)
      ? "an"
      : "a";
const cap = (from: string, to: string) =>
  /^\p{Lu}/u.test(from) && from !== "I"
    ? to[0]!.toUpperCase() + to.slice(1)
    : to;
const rx = (source: string) => new RegExp(source, "diu");

const double =
  /^(?:stop|plan|shop|drop|chat|jog|rob|rub|slip|step|trip|clap|hug|grab|knit|pat|tap|wrap|prefer|admit|permit|travel|cancel|control|occur|refer|regret|swim|run|sit|get|put|cut|win|begin|forget|hit|let|set|shut|dig|bet)$/u;
export const ingOf = (verb: string) =>
  /ie$/u.test(verb)
    ? verb.slice(0, -2) + "ying"
    : /[^eoy]e$/u.test(verb) && verb !== "be"
      ? verb.slice(0, -1) + "ing"
      : double.test(verb)
        ? verb + verb.at(-1)! + "ing"
        : verb + "ing";
const regularPast = (verb: string) =>
  /e$/u.test(verb)
    ? verb + "d"
    : /[^aeiou]y$/u.test(verb)
      ? verb.slice(0, -1) + "ied"
      : double.test(verb)
        ? verb + verb.at(-1)! + "ed"
        : verb + "ed";
const either = /^(?:learn|burn|dream|spell|smell|spill|spoil|leap)$/u;
const pastOf = (verb: string) =>
  either.test(verb)
    ? regularPast(verb)
    : (irregularVerb(verb)?.past ?? regularPast(verb));
const participleOf = (verb: string) =>
  either.test(verb)
    ? regularPast(verb)
    : (irregularVerb(verb)?.participle ?? regularPast(verb));
const thirdOf = (verb: string) =>
  verb === "have"
    ? "has"
    : verb === "be"
      ? "is"
      : /(?:s|x|z|ch|sh|o)$/u.test(verb)
        ? verb + "es"
        : /[^aeiou]y$/u.test(verb)
          ? verb.slice(0, -1) + "ies"
          : verb + "s";
const singular = (who: string) =>
  !/^(?:i|you|we|they)$/iu.test(who) &&
  !/(?:parents|friends|children)$/iu.test(who) &&
  !/ and /iu.test(who);
/** The dictionary form of a verb that stands in another form. */
const baseOf = (word: string, ...forms: string[]) => {
  const reading = englishReading(word);
  return reading &&
    !reading.forms.has("base") &&
    forms.some((f) => reading.forms.has(f as "ing"))
    ? reading.verb
    : undefined;
};

// Verbs that are no nouns: "before go home", "it is important learn".
const plain =
  "(?:go|eat|say|leave|do|make|see|come|take|get|buy|write|read|speak|give|learn|become|meet|tell|find|know|have|choose|understand|remember|keep|bring|wear|send|sell|teach|lose|forget|protect|improve|reduce|live|sleep|explain|listen|begin|decide|earn|pay|ask|enjoy)";
const active =
  "(?:eat|write|read|watch|sleep|learn|listen|wait|sit|speak|drive|swim|study|prepare|wear|buy|sing|go|do|make|have|take|get|come|leave|live|stay|try|wash|draw|carry|bring|think|write|cook|play|work|talk|clean|run|walk|look|dance|rain|snow|read|travel|use|shop)";
const passive =
  "(?:speak|write|build|make|take|give|know|eat|sell|find|steal|break|choose|wear|grow|drive|see|do|teach|tell|send|bring|keep|call|locate|paint|produce|repair|invite|use|decide|cancel|invent|discover|organise|organize|include|publish|destroy|finish|cook|serve)";

const adjectives: Readonly<Record<string, string>> = {
  beauty: "beautiful",
  success: "successful",
  danger: "dangerous",
  importance: "important",
  difference: "different",
  luck: "lucky",
  noise: "noisy",
  health: "healthy",
  happiness: "happy",
  sadness: "sad",
  patience: "patient",
  sun: "sunny",
  wind: "windy",
  cloud: "cloudy",
  rain: "rainy",
  difficulty: "difficult",
  safety: "safe",
  politeness: "polite",
  comfort: "comfortable",
  anger: "angry",
  hunger: "hungry",
  thirst: "thirsty",
};
const feeling =
  "(?:interested|bored|excited|disappointed|confused|shocked|amazed|fascinated|surprised|relaxed|frightened)";
const lifeless =
  "(?:film|movie|book|story|lesson|game|trip|city|topic|job|lecture|article|idea|museum|concert|match|holiday|news|result|show|party|subject|exam|text|weekend|journey)";
const comparatives: Readonly<Record<string, readonly [string, string]>> =
  Object.fromEntries(
    "tall cheap small fast old young short long high low cold warm rich poor strong weak hard light dark clean quick slow near cool deep loud soft smart kind great sweet thick bright"
      .split(" ")
      .map((w): [string, [string, string]] => [w, [w + "er", w + "est"]])
      .concat(
        "big hot thin fat sad wet"
          .split(" ")
          .map((w): [string, [string, string]] => [
            w,
            [w + w.at(-1)! + "er", w + w.at(-1)! + "est"],
          ]),
        "nice large safe late wide"
          .split(" ")
          .map((w): [string, [string, string]] => [w, [w + "r", w + "st"]]),
        "easy early"
          .split(" ")
          .map((w): [string, [string, string]] => [
            w,
            [w.slice(0, -1) + "ier", w.slice(0, -1) + "iest"],
          ]),
        [
          ["good", ["better", "best"]],
          ["bad", ["worse", "worst"]],
          ["far", ["farther", "farthest"]],
        ],
      ),
  );
const short = Object.keys(comparatives).join("|");
const superlatives: Readonly<Record<string, string>> = Object.fromEntries(
  Object.values(comparatives).map(([a, b]) => [a, b]),
);
const weekday =
  "(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)s?";
const month =
  "(?:January|February|March|April|May|June|July|August|September|October|November|December)";
const objectOf: Readonly<Record<string, string>> = {
  she: "her",
  he: "him",
  they: "them",
  we: "us",
  i: "me",
};
const ownerOf: Readonly<Record<string, string>> = {
  she: "her",
  he: "his",
  they: "their",
  we: "our",
  i: "my",
};
const subjectOf: Readonly<Record<string, string>> = {
  her: "She",
  him: "He",
  them: "They",
  us: "We",
  me: "I",
};
const mass =
  "(?:money|traffic|water|homework|information|advice|furniture|luggage|stress|snow|music|sugar|milk|rice|bread|knowledge|pollution|equipment)";
const group =
  "(?:tourist|place|visitor|park|museum|hospital|customer|employee|worker|member|player|club|gift|toy|festival|village|town|river|mountain|lake|beach|island|castle|church|bridge|market|supermarket|vegetable|thing|animal|car|book|student|friend|teacher|shop|restaurant|hotel|flower|tree|photo|picture|song|film|movie|game|mistake|problem|question|word|country|city|house|person|child|dog|cat|bird|bus|job|idea|computer|phone|shoe|dress|shirt|toy)";
const people =
  "(?:student|teacher|child|friend|player|tourist|visitor|guest|employee|worker|customer|colleague|neighbour|member|classmate|girl|boy)";
const pluralOf = (noun: string) =>
  pluralThing(noun) ??
  (/(?:s|x|ch|sh)$/u.test(noun)
    ? noun + "es"
    : /[^aeiou]y$/u.test(noun)
      ? noun.slice(0, -1) + "ies"
      : noun + "s");
const plurals = new Map(
  (group + "|" + people)
    .replace(/[()?:]/gu, "")
    .split("|")
    .map((n) => [pluralOf(n), n]),
);

/** More things to count, for how many and too many. */
const countable = new Set(
  "apples bananas oranges eggs potatoes tomatoes cups glasses bottles rooms windows doors chairs tables brothers sisters sons daughters friends hours minutes days weeks months years euros dollars tickets lessons classes exams letters emails messages pages bags hats coats dresses shoes kilometres kilometers miles steps points goals teams players languages subjects teachers pupils cakes biscuits sandwiches pizzas pens pencils cities towns villages".split(
    " ",
  ),
);

// "the changes they suggested to save time", "the answers we need come from":
// the clause describes a noun, so its verb already has an object.
const describesNoun = (head: string) => {
  const m =
    /\b(?:the|an?|this|that|these|those|which|any|every|all|no|some|my|your|our|his|her|their) (?:[\p{L}’'-]+,? ){0,4}?(?<n>[\p{L}’'-]+),? (?:(?:which|that)(?:, [^,]+,)? )?(?:(?:I|you|he|she|we|they|people|everyone|everybody|\p{Lu}\p{Ll}+|(?:my|our|his|her|their|your|the) (?:[a-z]+ )?[a-z]+|[a-z]+s|children)(?: and (?:I|\p{Lu}\p{Ll}+))? )(?:(?:all|both|now|also|really|always|often|[a-z]+ly) )*$/u.exec(
      head.replace(/^\p{Lu}/u, (c) => c.toLowerCase()),
    );
  return (
    !!m &&
    !new RegExp(
      "^(?:" + quality + "|best|older|younger|elder|whole|own|other)$",
      "iu",
    ).test(m.groups!.n!)
  );
};
// "from time to time", "for the first time", "from Monday until Friday"
const spanAhead =
  /^ (?:(?:the|my|her|his|our|their|this|that|an?|some|many|several|most|much|part|half|all|about|over|almost|nearly|at least|\d+|one|two|three|four|five|six|seven|ten|last|next|first|whole|entire|rest|entirety|duration|course|better|best|greater|of|very|same|long|short|few|couple|good) )*(?:time|times|while|moment|point|minutes?|hours?|days?|nights?|weeks?|weekend|months?|years?|decades?|century|centuries|morning|afternoon|evening|beginning|start|end|entirety|duration|rest|sake|purposes?|reasons?|start|season|summer|winter|spring|autumn|age|childhood|birth|\p{Lu}\p{Ll}+day)\b/iu;

const topicAhead =
  /^ (?:(?:the|a|an|your|this|that|these|those|my|his|her|their|our) )?(?:(?:new|other|many|modern|old|foreign|different|local|good|free|online|English|German|French) ){0,2}(?:music|sports?|art|history|sciences?|languages?|politics|books?|films?|movies|jobs?|positions?|courses?|topics?|subjects?|projects?|offers?|computers?|games?|cars?|football|cooking|dancing|fashion|technology|medicine|nature|animals?|cultures?|literature|maths?|mathematics|physics|chemistry|biology|economics|photography|painting|flat|apartment|house|(?:it|this|that|them|him|her|you|me|us)(?=\s*(?:$|[.,;!?]))|learning|working|studying|buying|reading|doing|becoming)(?!\p{L}|['’-])/iu;

// Geschlossene, eindeutig zählbare Pluralgruppen. Maßeinheiten, Massennomen,
// Sammelnamen und Titel können dagegen ein singularisches Prädikat zulassen.
const quantifiedCountHeads = new Set(
  "students teachers pupils friends neighbours neighbors colleagues children parents brothers sisters workers employees doctors nurses guests visitors customers participants candidates applicants boxes bags books keys letters papers reports documents chairs tables windows doors cars bicycles cups bottles apples oranges houses rooms tickets dogs cats birds".split(
    " ",
  ),
);
const complementBases =
  "pay|leave|go|come|stay|return|enter|join|attend|visit|wait|stop|start|begin|run|walk|swim|sit|stand|speak|talk|tell|say|ask|make|take|give|get|put|keep|look|watch|help|finish|complete|write|read|send|bring|buy|sell|drive|travel|study|work|play|meet|see|hear|listen|use|share|sign|accept|refuse|be|have|do|try|call|learn|teach|cancel|check|cover|review|continue|repeat|prepare|submit|deliver|open|close|reach|arrive";

// Compare parallel noun phrases or activities. A real comparative, a
// quantity or an infinitive can license a different construction.
const preferenceNoun =
  "(?:(?:action|horror|comedy|adventure|romantic) (?:films?|movies?)|(?:classical|pop|rock|jazz|country|live) music|ice cream|(?:apple|orange|fruit) juice|mineral water|(?:milk|dark|white) chocolate|(?:train|air|rail) travel|(?:online|evening|morning) classes|(?:team|individual) sports)";
const preferenceItem = String.raw`(?:(?:the|an?|this|that|my|your|our|their) )?(?:(?:cup|glass|bowl|slice|piece|bottle|plate) of )?(?:${preferenceNoun}|(?:(?:${quality}|green|black|white|blue|iced|fresh|public|private|dark|classical|science|living in|going by|travell?ing by|reading|watching|playing|drinking|eating|learning|studying) )?(?!(?:more|less|fewer|rather|other|sooner|to|not|than)\b)[\p{L}]+(?:-[\p{L}]+)?)`;

const rules: readonly Rule[] = [
  [
    // Präposition und Verbform gemeinsam ändern; niemals "insisted on pay".
    // "insisted to me that ..." ist eine gültige Adressatenkonstruktion.
    rx(
      String.raw`\b(?:insist|insists|insisted|insisting) (?<x>to (?<v>${complementBases}))\b`,
    ),
    (m, put) => {
      const verb = m.groups.v!.toLowerCase();
      if (!englishReading(verb)?.forms.has("base")) return;
      put("x", "on " + ingOf(verb), "enInsistGerund");
    },
  ],
  [
    // Die betroffene Person bleibt unverändert; allow/enable und die britische
    // Variante ohne from sind andere Konstruktionen und bleiben unberührt.
    rx(
      String.raw`\b(?:prevent|prevents|prevented|preventing) (?:me|you|him|her|us|them|(?:the|my|your|his|her|our|their) (?:child|children|student|students|friend|friends|person|people|visitor|visitors|employee|employees|worker|workers|patient|patients)) (?<x>to (?<v>${complementBases}))\b`,
    ),
    (m, put) => {
      const verb = m.groups.v!.toLowerCase();
      if (!englishReading(verb)?.forms.has("base")) return;
      put("x", "from " + ingOf(verb), "enPreventGerund");
    },
  ],
  [
    // Expliziter Quantifikator plus eindeutig pluralisches Nomen. Bei
    // Maßangaben ("two years is enough") und Eigennamen ist kein Schluss möglich.
    rx(
      String.raw`^(?:(?:all|both) (?:(?:the|my|your|our|their|his|her|these|those) )?|(?:(?:the|my|your|our|their|his|her|these|those) )?(?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|[1-9]\d+) )(?<n>[a-z]+) (?<v>has|is|was)\b`,
    ),
    (m, put, sentence) => {
      const noun = m.groups.n!;
      const verb = m.groups.v!.toLowerCase();
      if (noun !== noun.toLowerCase() || !quantifiedCountHeads.has(noun))
        return;
      const after = sentence.slice(m.index + m[0].length);
      // Kein Titel oder metasprachlicher Gebrauch, kein zusammengesetztes Maß.
      if (
        verb === "has"
          ? !/^ (?:already |just |not |never |now )?(?:been|finished|completed|arrived|left|gone|started|passed|received|submitted|paid|returned|worked|studied|learned|learnt|a|an|the|some|no|enough)\b/iu.test(
              after,
            )
          : !/^ (?:not |very |really |quite |too |still |already |all |both )*(?:heavy|light|large|small|big|tall|short|long|new|old|young|ready|late|early|here|there|present|absent|available|missing|open|closed|full|empty|tired|happy|sad|hungry|thirsty|working|waiting|finished|broken|damaged|occupied|important|useful|interesting|expensive|cheap|at|in|on|under|near|behind|beside)\b/iu.test(
              after,
            )
      )
        return;
      put(
        "v",
        ({ has: "have", is: "are", was: "were" } as Record<string, string>)[
          verb
        ]!,
        "enQuantifiedAgreement",
      );
    },
  ],

  // Red-Team: nur abgegrenzte Subjekte, bei denen Numerus und Verbrolle eindeutig sind.
  [
    rx(
      String.raw`^(?:(?:my|your|our|their|his|her|these|those|the) (?:neighbours|neighbors|colleagues|friends|parents|children|students|teachers|siblings|brothers|sisters)|(?:most|many|both|all|several) of (?:my|your|our|their|his|her|the|these|those) (?:neighbours|neighbors|colleagues|friends|parents|children|students|teachers|siblings|brothers|sisters)) (?<v>has|is|was|enjoys|likes|loves|wants|needs|knows|lives|works|studies|plays|speaks)\b`,
    ),
    (m, put, sentence) => {
      const verb = m.groups.v!.toLowerCase();
      const after = sentence.slice(m.index + m[0].length);
      // Keine nominellen Zusammensetzungen oder offenen Zeitentscheidungen aendern.
      if (
        !/^ (?:a|an|the|my|your|our|their|his|her|some|at|in|on|with|for|to|here|there|near|very|really|always|usually|often|gardening|reading|swimming|cooking|football|lunch|dinner|English|German|music|home|together)\b/iu.test(
          after,
        )
      )
        return;
      const fixed = (
        {
          has: "have",
          is: "are",
          was: "were",
          enjoys: "enjoy",
          likes: "like",
          loves: "love",
          wants: "want",
          needs: "need",
          knows: "know",
          lives: "live",
          works: "work",
          studies: "study",
          plays: "play",
          speaks: "speak",
        } as Record<string, string>
      )[verb];
      if (fixed) put("v", fixed, "enFarSubject");
    },
  ],
  [
    rx(
      String.raw`\b(?:bought|buy|purchased|purchase|ordered|order|own|owns|owned|need|needs) (?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|[1-9]\d+) (?<n>furniture|equipment|luggage)\b(?=\s*(?:$|[.,;!?])| (?:from|for|at|in|on|with|yesterday|today|last|this)\b)`,
    ),
    (_, put) => put("n", "pieces of " + _.groups.n!, "enMassPieces"),
  ],
  [
    rx(
      String.raw`^(?:the|a|an|my|your|his|her|our|their) (?:person|man|woman|boy|girl|student|teacher|doctor|friend|neighbour|neighbor|colleague) who (?<v>live|work|teach|study|play|speak|want|need|enjoy|love|know|have)\b(?= (?:next door|in|at|near|with|here|there|to|a|an|the|my|his|her|English|German|music|football)\b)`,
    ),
    (m, put) => put("v", thirdOf(m.groups.v!), "enRelativeVerb"),
  ],
  [
    rx(
      String.raw`^(?:the|a|an|my|your|his|her|our|their) (?:people|students|teachers|doctors|friends|neighbours|neighbors|colleagues|children) who (?<v>lives|works|teaches|studies|plays|speaks|wants|needs|enjoys|loves|knows|has)\b(?= (?:next door|in|at|near|with|here|there|to|a|an|the|my|his|her|English|German|music|football)\b)`,
    ),
    (m, put) => {
      const verb = m.groups.v!;
      const fix =
        (
          { has: "have", teaches: "teach", studies: "study" } as Record<
            string,
            string
          >
        )[verb] ?? verb.slice(0, -1);
      put("v", fix, "enRelativeVerb");
    },
  ],
  [
    rx(
      String.raw`^(?:the|these|those|my|your|our|their|his|her) (?:books|reports|letters|articles|papers|documents|stories|films|movies|pictures|photos) (?:that|which) (?:I|you|he|she|we|they) (?:read|reads|wrote|writes|bought|buys|saw|sees|made|makes|sent|sends|published|publishes)(?: yesterday| last week)? (?<v>is|was|has) (?=(?:interesting|important|useful|new|old|good|bad|long|short|available|missing|beautiful|expensive|very|already|been|to be)\b)`,
    ),
    (m, put) =>
      put(
        "v",
        ({ is: "are", was: "were", has: "have" } as Record<string, string>)[
          m.groups.v!.toLowerCase()
        ]!,
        "enFarSubject",
      ),
  ],
  [
    // Der Zeitpunkt im when-Satz ist abgeschlossen; ein bereits beendetes
    // Ereignis im Hauptsatz behaelt die vollendete Zeitform.
    rx(
      String.raw`^when (?:I|you|he|she|we|they) (?:arrived|returned|came|got home|woke up|reached (?:home|the (?:office|station|airport))),? (?:I|you|he|she|we|they) (?<v>have|has) (?=(?:already |just )?(?:left|gone|departed|finished|fallen asleep|started|closed)\b)`,
    ),
    (m, put, sentence) => {
      // Ein ausdruecklicher Bezug zur Gegenwart oder ein nachfolgendes Objekt
      // kann eine andere Zeitperspektive festlegen (z.B. "left three messages").
      if (
        /\b(?:since|so far|by now|up to now|today|ever since)\b/iu.test(
          sentence,
        )
      )
        return;
      if (
        !/^(?:(?:already|just) )?(?:left|gone|departed|finished|fallen asleep|started|closed)(?:\s*[.!?]?$| (?:for|before|by)\b)/iu.test(
          sentence.slice(m.index + m[0].length),
        )
      )
        return;
      put("v", "had", "enPastReference");
    },
  ],
  [
    // Keine will-Entscheidung bei Bitten, Bereitschaft oder indirekten Fragen.
    rx(
      String.raw`^if (?<s>I|you|he|she|we|they) (?<v>will (?:see|meet|find|arrive|reach|receive|discover|notice|hear))\b[^,;!?]{0,80}, (?:I|you|he|she|we|they) will\b`,
    ),
    (m, put) => {
      const verb = m.groups.v!.slice(5);
      put(
        "v",
        /^(?:he|she)$/iu.test(m.groups.s!) ? thirdOf(verb) : verb,
        "enFirstConditional",
      );
    },
  ],
  [
    // Bei indirekten Fragen mit eindeutigem Einleitungsverb bleibt das Hilfsverb
    // erhalten; nur die Reihenfolge von Subjekt und Hilfsverb wechselt.
    rx(
      String.raw`\b(?:I (?:do not|don['’]t) know|I wonder|I (?:cannot|can['’]t) remember|(?:can|could) you tell me|(?:do|did) you know|she asked me|he asked me) (?:how long|how often|how much|where|when|why|what) (?<x>(?<a>has|have|had|is|are|was|were|can|could|will|would|should|may|might) (?<s>I|you|he|she|we|they|it)) (?=(?:be|been|being|going|living|working|studying|waiting|doing|staying|coming|leaving|finished|left|gone|[a-z]+ing)\b)`,
    ),
    (m, put) => put("x", m.groups.s! + " " + m.groups.a!, "enEmbeddedOrder"),
  ],
  [
    rx(
      String.raw`\bthe (?<x>most (?:easiest|hardest|biggest|smallest|tallest|shortest|longest|fastest|slowest|cheapest|youngest|oldest|richest|poorest|best|worst)) (?=(?:question|task|problem|solution|answer|person|student|player|runner|way|method|book|film|car|option|choice|house|building|day|trip|part|example|exam|test)\b)`,
    ),
    (m, put) => put("x", m.groups.x!.slice(5), "enDoubleSuperlative"),
  ],

  [
    rx(
      String.raw`\b(?:is|are|am|was|were|looks?|seems?) (?:not )?as (?:tall|short|old|young|fast|slow|strong|weak|big|small|good|bad|beautiful|expensive|interesting|important|difficult) (?<t>like) (?=(?:me|him|her|us|them|mine|yours|theirs|(?:my|your|his|her|our|their) [a-z]+)\b)`,
    ),
    (_, put) => put("t", "as", "enAsAs"),
  ],
  // --- Articles -----------------------------------------------------------
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|when|if|think) )(?:I|he|she|${one}) (?:is|am|was|'m|became|becomes) ${adverb}(?<n>(?:${quality} )?${job})(?! of\\b)${end}`,
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n, "enArticleJob"),
  ],
  [
    rx(
      `\\b(?:(?:work|works|worked|working) as|(?:want|wants|wanted|would like|hope|hopes|plan|plans|going) to (?:be|become)) (?<n>(?:${quality} )?${job})(?! of\\b)${end}`,
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n, "enArticleJob"),
  ],
  [
    rx(
      `(?:\\b(?:I|you|he|she|it|who|${one}|every ?(?:person|one|body)|a (?:man|woman|person|boy|girl|family)|to|and|don['’]t|doesn['’]t|didn['’]t|never|also|will|can) )(?:have|has|had|need|needs|needed|want|wants|wanted|buy|bought|rent|rented|found|find) (?<a>(?:${quality} )?${owned})(?: and (?<b>(?:${quality} )?${owned}))?${end}`,
    ),
    (m, put, s) => {
      const { a, b } = m.groups;
      // "I want book three", "had child after child"
      const rest = s.slice(m.index + m[0].length);
      if (/^ (?:after|by|of|or) /u.test(rest)) return;
      // "She has amazing friend and they …": several friends
      if (/^ (?:and|who|that) (?:they|are|were|have)\b/u.test(rest)) return;
      if (
        /^(?:they|we)\b|\b(?:they|we|people|friends|parents|children|students|men|women) (?:\w+ )?(?:to|and|also|don['’]t|didn['’]t|never|will|can) \w+ $/iu.test(
          s.slice(0, m.indices.groups.a![0]),
        )
      )
        return;
      put("a", an(a!) + " " + a, "enArticleThing");
      if (b) put("b", an(b) + " " + b, "enArticleThing");
    },
  ],
  [
    rx(
      `\\bthere (?:is|was|'s) (?:also |only |always )?(?<n>(?:(?:very |really )?${quality} )${place}|(?:park|supermarket|restaurant|hotel|museum|library|bakery|cinema|swimming pool|playground|castle|bus stop|pharmacy|gym|zoo|dog|cat|problem))${end}`,
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n, "enArticleThing"),
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|think) )(?:it|this|that|he|she|${one}) (?:is|was|'s) (?<n>(?:very |really )?${quality} ${described})${end}`,
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n, "enArticleThing"),
  ],
  [
    rx(
      `^What (?<n>${quality} (?:day|evening|house|city|place|garden|dog|cat|film|idea|car|dress|picture|view|song|story|surprise|girl|boy|baby|flower|room|village|trip))(?=!|$| (?:it is|this is|you have)\\b)`,
    ),
    (m, put, s) => {
      if (!s.includes("?"))
        put("n", an(m.groups.n!) + " " + m.groups.n, "enWhatA");
    },
  ],
  [
    rx(
      `\\b(?:live|lives|lived|living|stay|stays|stayed|grew up|was born) in (?<n>(?:very |really )?${quality} (?:village|town|city|house|flat|apartment|hotel|room|country))${end}`,
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n, "enArticleThing"),
  ],
  [
    rx(
      `\\b(?<a>an? (?:(?:very|really) )?(?:(?:good|bad|great|new|old|interesting|important|useful|terrible|nice) )?)(?<n>news|homework|furniture|luggage|traffic|weather|equipment)${end}`,
    ),
    (m, put) => {
      const rest = m.groups.a!.replace(/^an? /iu, "");
      put(
        "a",
        m.groups.n === "news" && !rest ? "some " : rest,
        "enNoArticleMass",
      );
    },
  ],
  // --- One and many -------------------------------------------------------
  [
    rx(
      `\\b(?:like|likes|love|loves|enjoy|enjoys|hate|hates|prefer|prefers|liked|loved|enjoyed|hobby is|hobbies are|interested in|(?:reading|watching|playing|cooking|swimming|dancing|singing|travelling|writing|running|shopping|drawing|painting|,) (?:and )?)(?:.{0,40}, | )?(?:(?:reading (?<r>book|novel|magazine|comic|story|poem))|(?:watching (?<w>film|movie|cartoon|video|football match))|(?:playing (?<p>game|computer game|video game|board game))|(?:taking (?<t>photo|picture))|(?:writing (?<l>letter|story|poem|song))|(?:collecting (?<c>stamp|coin))|(?:visiting (?<v>museum|castle)))${stop}`,
    ),
    (m, put) => {
      for (const g of "rwptlcv") {
        const noun = m.groups[g];
        if (!noun) continue;
        const last = noun.split(" ").at(-1)!;
        put(
          g,
          noun.slice(0, noun.length - last.length) + pluralOf(last),
          "enKindPlural",
        );
      }
    },
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that) )(?:(?:I|you|we|they|people|(?:my|his|her) (?:friends|parents)) (?:don['’]t |do not |really |also )?(?:like|love|hate)|(?:he|she|${one}) (?:doesn['’]t like|does not like|(?:really |also )?(?:likes|loves|hates))) (?<n>dog|cat|horse|animal|flower|apple|banana|child|car|computer game|cartoon|big city|small child|vegetable|potato|tomato)${stop}`,
    ),
    (m, put) => {
      const words = m.groups.n!.split(" ");
      put(
        "n",
        [...words.slice(0, -1), pluralOf(words.at(-1)!)].join(" "),
        "enKindPlural",
      );
    },
  ],
  [
    rx(
      `\\b(?:a lot of|lots of|many|a few|few|both|so many|too many|how many|all these|all those|one of (?:these|those)|these|those|all the other|the other two) (?<q>(?:${quality}|different|other) )?(?<n>${group})(?<z>${end}|(?= (?:are|were|have|had|can|like|come|came|live|lived|work|visit|speak)\\b))`,
    ),
    (m, put, s) => {
      const before = s.slice(0, m.index + m[0].length);
      // "many a man", "all these car keys": the noun has to close the group.
      if (/\bthan (?:a few|many)\b/iu.test(before)) return;
      // "a lot of country": much of it. "for these job": this one or several?
      if (
        /\blots? of (?:country|city|town|village|house|film|movie|park)$/iu.test(
          before,
        )
      )
        return;
      if (
        /^(?:these|those)\b/iu.test(m[0]) &&
        !/^ (?:are|were|have|had|come|came|live|lived|work|visit|speak)\b/u.test(
          s.slice(m.index + m[0].length),
        ) &&
        !/^(?:shoe)$/iu.test(m.groups.n!)
      )
        return;
      put("n", pluralOf(m.groups.n!), "enSeveral");
    },
  ],
  [
    rx(
      `\\b(?:most|some|many|all|both|several|few|none) of (?:the|my|your|our|his|her|their|these|those) (?:${quality} )?(?<n>${people})(?=\\s*(?:$|[.,;!?)])| (?:in|at|from|are|were|have|had|like|liked|love|come|came|live|speak|study|work|play|want|know|think|who)\\b)`,
    ),
    (m, put) => put("n", pluralOf(m.groups.n!), "enSeveral"),
  ],
  [
    rx(
      `\\b(?:too|so|very|how) (?<m>much) (?<n>people|friends|books|cars|students|children|things|problems|shops|tourists|questions|mistakes|words|countries|languages|animals|houses|games|films|movies|clothes|places|hours|days|years|times)\\b(?!['’])`,
    ),
    (m, put, s) => {
      // "how much things have changed"
      const rest = s.slice(m.index + m[0].length);
      if (
        /^how/iu.test(m[0]) &&
        /^ (?:have|has|had|change|changed|cost|mean|love|like|need|want|care|can|will)\b/iu.test(
          rest,
        )
      )
        return;
      put("m", cap(m.groups.m!, "many"), "enMany");
    },
  ],
  [
    rx(
      `\\b(?:have|has|had|don['’]t have|doesn['’]t have|haven['’]t got|know|need|see|buy|bought|make|made|with|there are|there were|are there|were there|there weren['’]t|there aren['’]t) (?<m>much) (?<n>people|friends|books|cars|students|children|things|problems|shops|tourists|questions|mistakes|words|countries|languages|animals|houses|games|films|movies|clothes|places)\\b(?!['’])`,
    ),
    (m, put) => put("m", "many", "enMany"),
  ],
  [
    rx(
      `\\b(?<q>(?:too|so|how|as) |(?:n['’]t|not) (?:\\w+ )?)?(?<m>many) (?:new |good |fresh |cold )?(?<n>${mass})(?=\\s*(?:$|[.,;:!?)])| (?:and|or|but|because|so|in|on|at|for|from|with|to|about|that|which|is|are|was|were|this|every|today|yesterday|here|there|when|if|of)\\b)`,
    ),
    (m, put, s) => {
      // "many advice, information and support services": many counts services.
      if (
        /^, (?:[\p{L}-]+, )*[\p{L}-]+,? (?:and|or) [\p{L}-]+ [\p{L}-]+s\b/u.test(
          s.slice(m.index + m[0].length),
        )
      )
        return;
      const near =
        m.groups.q ||
        /\bto $/iu.test(s.slice(0, m.indices.groups.m![0])) ||
        /\b(?:is|are|was|were|do|does|did) there\b|\?/iu.test(s);
      put("m", cap(m.groups.m!, near ? "much" : "a lot of"), "enMuch");
    },
  ],
  [
    rx(
      `\\b(?:a lot of|lots of|much|so much|too much|some|any|no|more|less|have|has) (?<n>works) to do\\b`,
    ),
    (_, put) => put("n", "work", "enWorkMass"),
  ],
  // --- Subject and verb ---------------------------------------------------
  [
    rx(
      `${start}(?:the |some |many |most |young |old |other |these |those |all |a lot of |lots of )?people (?<v>is|was|has|isn['’]t|wasn['’]t|hasn['’]t|doesn['’]t|does)\\b(?! (?:an?|the|available|published|printed|sold|owned|out|one)\\b)`,
    ),
    (m, put) =>
      put(
        "v",
        m.groups
          .v!.replace(/^is/iu, "are")
          .replace(/^was/iu, "were")
          .replace(/^has/iu, "have")
          .replace(/^does/iu, "do"),
        "enPeopleAre",
      ),
  ],
  [
    rx(
      `(?:^|, |\\b(?:because|that|but|think|when|if|yesterday|today|now) )(?:(?:my|his|her|our|your|their) ${person} and (?:I|(?:my|his|her|our|your|their) ${person})|\\p{Lu}\\p{Ll}+ and (?:I|(?:my|his|her) ${person})) (?<v>is|am|was|has)\\b`,
    ),
    (m, put) =>
      put(
        "v",
        { is: "are", am: "are", was: "were", has: "have" }[m.groups.v!]!,
        "enTwoSubjects",
      ),
  ],
  [
    /^(?:(?:Yesterday|Today|Now|Tomorrow),? )?\p{Lu}\p{Ll}+ and \p{Lu}\p{Ll}+ (?<v>is|was|has) (?=(?:not |very |really |both |still |always )?(?:here|there|late|tired|happy|sad|angry|married|ill|sick|hungry|thirsty|ready|friends|students|teachers|neighbours|colleagues|from \p{Lu}|at (?:home|school|work)|two (?:children|dogs|cats|brothers|sisters)|\p{Ll}{2,}ing (?:in|at|to|a|the|for|their|now|football|tennis|together))\b)/du,
    (m, put) => {
      if (!/^(?:Romeo|Hansel|Tristan|Adam|Bonnie|Tom and Jerry)\b/u.test(m[0]))
        put(
          "v",
          { is: "are", was: "were", has: "have" }[m.groups.v!]!,
          "enTwoSubjects",
        );
    },
  ],
  [
    rx(
      `(?:^|, |\\b(?:when|where|why|how|what|who|how often|what time) )(?<d>do) (?:he|she|it|${own} ${person}) (?<v>[a-z]+)\\b`,
    ),
    (m, put) => {
      if (englishReading(m.groups.v!)?.forms.has("base"))
        put("d", cap(m.groups.d!, "does"), "enDoes");
    },
  ],
  [
    rx(
      `\\b(?<p>[a-z]+ [a-z]+ |[a-z]+ |)(?:the|this|that|my|your|his|her|our|their|an?) (?:${quality} )?(?<n>${group}|man|woman|boy|girl) (?:which|that|who) (?<v>are|were|have)\\b`,
    ),
    (m, put) => {
      if (
        /\b(?:one|some|and|or|of|in|on|at|for|from|with|to|about|by|near)\b/iu.test(
          m.groups.p!,
        )
      )
        return;
      put(
        "v",
        { are: "is", were: "was", have: "has" }[m.groups.v!]!,
        "enRelativeVerb",
      );
    },
  ],
  [
    rx(
      `(?:^|, |\\b(?:because|and|but|like|love|see|saw|know|need|with|about) )(?:the|these|those|my|your|his|her|our|their|some|many|two|three) (?:${quality} )?(?<n>[a-z]+) (?:which|that|who) (?<v>is|was|has)\\b`,
    ),
    (m, put) => {
      const n = m.groups.n!;
      if (plurals.has(n) || /^(?:people|men|women|children)$/u.test(n))
        put(
          "v",
          { is: "are", was: "were", has: "have" }[m.groups.v!]!,
          "enRelativeVerb",
        );
    },
  ],
  [
    rx(
      `^(?:Each|Every one|One) of (?:the|my|your|our|his|her|their|these|those) (?:${quality} )?[a-z]+(?:s|children|people|men|women) (?<v>have|are|were)\\b`,
    ),
    (m, put) =>
      put(
        "v",
        { are: "is", were: "was", have: "has" }[m.groups.v!]!,
        "enEachOf",
      ),
  ],
  // --- Verb forms and tenses ----------------------------------------------
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|so) )(?<s>${subject}) (?:is|am|are|was|were|'m|'s|'re) (?:not )?(?<v>${active})(?![\\p{L}'’-])`,
    ),
    (m, put, s) => {
      const { v } = m.groups;
      const after = s.slice(m.index + m[0].length);
      const rains = /^(?:rain|snow)$/iu.test(v!);
      const nounToo =
        /^(?:cook|play|work|talk|clean|run|walk|look|dance|travel|use|shop|try|watch|study|drive)$/iu;
      const present =
        / (?:now|at the moment|right now|at this moment|currently)\b/iu;
      const past = /\b(?:when|while) (?:I|he|she|we|they|you|it|my|the)\b/iu;
      const was = /\b(?:was|were)\b/iu.test(m[0]);
      if (
        (rains && /^(?: |$|[.,!])/u.test(after) && /\bit\b/iu.test(m[0])) ||
        (!was && present.test(after)) ||
        (was && past.test(s)) ||
        // I am read a book: a noun with its article after it is an object.
        (!nounToo.test(v!) &&
          /^ (?:an?|the|my|to the|to my|for my|in the) [a-z]/iu.test(after) &&
          !/^(?:have|get|leave|do|make|take)$/iu.test(v!) &&
          (present.test(after) ||
            was ||
            /\b(?:read|eat|write|wait|listen|wear)\b/iu.test(v!)))
      )
        if (!/^(?:read)$/iu.test(v!) || !was || past.test(s))
          put("v", ingOf(v!.toLowerCase()), "enProgressive");
    },
  ],
  [
    rx(
      `\\b(?:is|are|was|were|been|be) (?:not |also |often |usually |already |just )?(?<v>[a-z]+)(?=\\s*(?:$|[.,;!?])| (?:by|in|on|at|from|with|for|to|yesterday|last|every|here|there|and|because|when|many|all|again|ago)\\b)`,
    ),
    (m, put) => {
      const verb = englishReading(m.groups.v!);
      // was wrote, were took: the past form in place of the participle
      if (
        verb?.forms.has("past") &&
        !verb.forms.has("participle") &&
        !verb.forms.has("base") &&
        /^(?:write|take|give|eat|steal|speak|drive|choose|wear|know|do|draw|throw|grow|forget|hide|bite|tear|shake|freeze|forbid|break|sing|begin)$/u.test(
          verb.verb,
        ) &&
        !/^(?:broke|began)$/iu.test(m.groups.v!)
      )
        put("v", participleOf(verb.verb), "enPassive");
    },
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that) )(?:(?:the|this|that|these|those|my|our|your|his|her|their) (?!(?:next|first|last|main|final)\\b)(?:[a-z]+ )?[a-z]+|English|German|French|Spanish|Persian|Arabic|it) (?:is|are|was|were|has been|have been|had been) (?:not |also |often |usually |already |just )?(?<v>${passive})(?=\\s*[.!]?$| (?:by|here|there|in (?:many|all|the|this|\\d|\\p{Lu})|every|yesterday|last|from|at)\\b)`,
    ),
    (m, put, s) => {
      const v = m.groups.v!.toLowerCase();
      if (
        /\b(?:step|stage|option|task|job|goal|solution|plan|hobby|problem|idea|answer|advice|wish|dream|rule|choice|aim|method|purpose|thing|way|only) (?:is|was)\b/iu.test(
          m[0],
        )
      )
        return;
      // open, close, clean, finish can describe a state.
      if (
        /^(?:close|open|clean|cook|use|call|paint|drive|keep|find|repair|finish)$/u.test(
          v,
        ) &&
        !/^ by\b/u.test(s.slice(m.index + m[0].length))
      )
        return;
      const to = participleOf(v);
      if (to !== v) put("v", to, "enPassive");
    },
  ],
  [
    rx(
      `\\b(?:am|is|are|was|were) (?<v>borned|birth|borne)(?= (?:in|on|at)\\b)`,
    ),
    (_, put) => put("v", "born", "enBorn"),
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|where) )(?<s>I|he|she|we|they|you|${one}) (?<v>borned|born)(?= (?:in|on|at)\\b)`,
    ),
    (m, put) =>
      put(
        "v",
        (/^(?:we|they|you)$/iu.test(m.groups.s!) ? "were" : "was") + " born",
        "enBorn",
      ),
  ],
  [
    rx(
      `\\b(?:(?:am|is|are|was|were|'m|'re|'s) going|want|wants|wanted|have|has|had|need|needs|needed|would like|'d like|able|try|tried|decided|decide|hope|hopes|plan|plans|planned|easy|difficult|hard|important|necessary|possible|impossible|nice|ready|happy|how|learn|learned|started|began|forgot) to (?<v>[a-z]+)(?![\\p{L}'’-])`,
    ),
    (m, put, s) => {
      const v = m.groups.v!;
      // "I am used to getting up early" is right, and "I used to playing" has
      // two readings.
      if (/\bused to\b/iu.test(m[0]) && /ing$/iu.test(v)) return;
      const verb = baseOf(v, "ing", "past", "present");
      if (
        !verb ||
        /^(?:left|found|felt|wound|saw|ground|married|united|developed|beings?|things?|clothing|housing|evening|morning|building|meeting|training|parking|spring|string|bed|bore)$/iu.test(
          v,
        )
      )
        return;
      if (
        /ing$/iu.test(v) &&
        /\b(?:have|has|had|how|happy|ready|plan|plans|hard) to\b/iu.test(
          m[0],
        ) &&
        /^(?:swim|shop|teach|farm|cook|read|write|paint|hunt|fish)ing$/iu.test(
          v,
        )
      )
        return;
      // "The trains need to improved": to be improved
      if (
        /\b(?:need|needs|needed|have|has|had) to\b/iu.test(m[0]) &&
        !/ing$/iu.test(v) &&
        !/\b(?:I|he|she|we|they|you|people)(?: (?:don['’]t|also|really|will))? $/u.test(
          s.slice(0, m.index),
        )
      )
        return;
      // "Doing what you want to makes you strong"
      if (
        /s$/iu.test(v) &&
        /\b(?:what|that|all|everything|whatever|where|who|which|place|thing)\b/iu.test(
          s.slice(0, m.index),
        )
      )
        return;
      // "important to testing": to can be a preposition here
      if (
        /ing$/iu.test(v) &&
        /\b(?:important|necessary) to\b/iu.test(m[0]) &&
        !/\bit(?: is|['’]s) (?:\w+ )?$/iu.test(s.slice(0, m.index))
      )
        return;
      if (
        /s$/iu.test(v) &&
        !/^(?:goes|does|has|gets|takes|makes|comes|speaks|eats|learns|sees|buys|finds|writes|gives|becomes|says|knows)$/iu.test(
          v,
        )
      )
        return;
      put("v", verb, "enToBase");
    },
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|so|if|when|think|hope) )(?:I|you|he|she|we|they|it|${one}|${own} (?:parents|friends|children)) (?:will|must|can|could|should|would|might|may|won['’]t|can['’]t|cannot|couldn['’]t|shouldn['’]t|mustn['’]t)(?: not| never| always| also)? (?<v>[a-z]+ing)(?![\\p{L}'’-])`,
    ),
    (m, put, s) => {
      // "This time tomorrow I will working": will be working is meant.
      if (
        /\b(?:this time|at (?:[a-z]+|\d[\d:.]*)(?: o['’]clock)?(?: [ap]\.?m\.?)?) (?:tomorrow|tonight|today|next|on)\b/iu.test(
          s,
        )
      )
        return;
      const v = m.groups.v!.toLowerCase();
      const verb = baseOf(v, "ing");
      if (
        !verb ||
        /^(?:evening|morning|nothing|anything|something|everything|packing)$/u.test(
          v,
        )
      )
        return;
      // "They will going to build a school": they are going to
      const next = /^ to ([a-z]+)\b/u.exec(s.slice(m.index + m[0].length));
      if (
        v === "going" &&
        next &&
        englishReading(next[1]!)?.forms.has("base") &&
        !/^(?:work|school|bed|church|town|shop|market)$/u.test(next[1]!)
      )
        return;
      put(
        "v",
        /^(?:shopping|fishing|hiking|camping|skiing|sightseeing|jogging)$/u.test(
          v,
        )
          ? "go " + v
          : verb,
        "enModalBase",
      );
    },
  ],
  [
    rx(
      `(?<![\\p{L}] )\\b[Ii]f (?<s>I|you|he|she|it|we|they|${one}) (?<v>would (?:have|be|know|win|live|see|find|lose))\\b(?! so (?:kind|good)\\b)`,
    ),
    (m, put, s) => {
      if (
        !/\b(?:would|could|might|wouldn['’]t|couldn['’]t)\b|['’]d\b/u.test(
          s.replace(m[0], ""),
        )
      )
        return;
      const verb = m.groups.v!.slice(6).toLowerCase();
      put("v", verb === "be" ? "were" : pastOf(verb), "enIfPast");
    },
  ],
  [
    rx(
      `^(?:When|After|Before|As soon as|Until|Once|While) (?<s>I|you|he|she|it|we|they|${one}|${own} (?:parents|friends)) (?<v>will ${"[a-z]+"})\\b[^,?]*, `,
    ),
    (m, put) => {
      const verb = m.groups.v!.slice(5);
      if (!englishReading(verb)?.forms.has("base")) return;
      put(
        "v",
        singular(m.groups.s!)
          ? thirdOf(verb)
          : verb === "be"
            ? /^i$/iu.test(m.groups.s!)
              ? "am"
              : "are"
            : verb,
        "enTimeClause",
      );
    },
  ],
  [
    rx(
      `\\b(?:as soon as|until) (?<s>I|you|he|she|it|we|they|${one}) (?<v>will [a-z]+)\\b`,
    ),
    (m, put) => {
      const verb = m.groups.v!.slice(5);
      if (!englishReading(verb)?.forms.has("base")) return;
      put(
        "v",
        singular(m.groups.s!)
          ? thirdOf(verb)
          : verb === "be"
            ? /^i$/iu.test(m.groups.s!)
              ? "am"
              : "are"
            : verb,
        "enTimeClause",
      );
    },
  ],
  [
    rx(
      `\\bI wish (?:that )?(?:I|you|he|she|it|we|they) (?<v>can|have|has|am|is|are|know|knows|live|lives)\\b`,
    ),
    (m, put) => {
      const v = m.groups.v!.toLowerCase();
      put(
        "v",
        v === "can"
          ? "could"
          : /^(?:am|is|are)$/u.test(v)
            ? "were"
            : pastOf(englishReading(v)!.verb),
        "enWish",
      );
    },
  ],
  [
    rx(
      `^When (?:I|he|she|we|they|you|my [a-z]+) (?:was|were) (?:young|younger|a (?:child|kid|boy|girl|student|baby|teenager)|children|kids|little|small|at school|(?:\\d+|[a-z]+) years old|\\d+)(?: years old)?,? (?<s>I|he|she|we|they|you|${own} (?:${person}|parents|friends|family)) ${adverb}(?<v>[a-z]+)(?![\\p{L}'’])`,
    ),
    (m, put) => {
      const v = m.groups.v!.toLowerCase();
      const verb = englishReading(v);
      if (
        !verb ||
        verb.forms.has("past") ||
        !(verb.forms.has("base") || verb.forms.has("present")) ||
        /^(?:remember|think|guess|believe|know|mean|suppose|can|will|must|may|would)$/u.test(
          verb.verb,
        )
      )
        return;
      put(
        "v",
        verb.verb === "be"
          ? /^(?:we|they|you)$/iu.test(m.groups.s!)
            ? "were"
            : "was"
          : pastOf(verb.verb),
        "enThenPast",
      );
    },
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that) )(?<s>${subject}) (?<v>live|lives|work|works|study|studies|learn|learns|know|knows|play|plays|teach|teaches|am|is|are|have|has)(?<r>(?: [^\\s,.;!?]+){0,6}?) (?<p>since) (?:\\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|many|several|some|a few|a long) (?:years?|months?|weeks?|days?|hours?|minutes?|time)\\b(?! (?:ago|before|after|earlier|prior)\\b)`,
    ),
    (m, put) => {
      const v = m.groups.v!.toLowerCase();
      const has = singular(m.groups.s!) ? "has" : "have";
      if (/^(?:have|has)$/u.test(v)) {
        // "I have worked here since two years": only the preposition is wrong.
        const next = m.groups.r!.trim().split(" ")[0]!;
        if (!englishReading(next)?.forms.has("participle"))
          put("v", has + " had", "enPerfectSince");
      } else if (/^(?:am|is|are)$/u.test(v)) {
        put("v", has + " been", "enPerfectSince");
      } else
        put(
          "v",
          has + " " + participleOf(englishReading(v)!.verb),
          "enPerfectSince",
        );
      put("p", "for", "enForSpan");
    },
  ],
  // --- Verb patterns ------------------------------------------------------
  [
    rx(
      `\\b(?:suggest|suggests|suggested|avoid|avoids|avoided|finish|finishes|finished|enjoy|enjoys|enjoyed|practise|practises|practised|deny|denies|denied|keep|keeps|kept|give up|gave up|gives up|(?:don['’]t|doesn['’]t|didn['’]t|wouldn['’]t|would you) mind|can['’]t stand|can['’]t help|admits|admitted|risked|imagine) (?<v>to (?:[a-z]+))(?![\\p{L}'’-])`,
    ),
    (m, put, s) => {
      if (describesNoun(s.slice(0, m.index))) return;
      const verb = m.groups.v!.slice(3);
      if (
        !englishReading(verb)?.forms.has("base") ||
        /^(?:be|date|work)$/iu.test(verb)
      )
        return;
      // "kept to help the poor", "finished to applause"
      if (
        /\b(?:keep|keeps|kept|finish|finishes|finished|admits|admitted)\b/iu.test(
          m[0],
        ) &&
        !/^(?:eat|read|write|do|cook|clean|study|talk|play|watch|speak)$/iu.test(
          verb,
        )
      )
        return;
      put("v", ingOf(verb.toLowerCase()), "enVerbIng");
    },
  ],
  [
    rx(
      `\\b(?:before|after|without|instead of|interested in|good at|bad at|tired of|afraid of|fond of|think of|thinking of|thinking about|think about|dream of|dreamed of|sorry for|responsible for|looking forward to|look forward to|by|used for) (?<v>(?!sleep)${plain})(?! up\\b)(?= (?:to|the|my|your|his|her|our|their|an?|it|me|him|them|us|you|home|out|up|in|at|English|German|books?|food|breakfast|lunch|dinner|anything|something|music|money|new|more|goodbye|hello|bed|there)\\b)`,
    ),
    (m, put) => put("v", ingOf(m.groups.v!.toLowerCase()), "enPrepositionIng"),
  ],
  [
    rx(
      `\\b(?:it|this) (?:is|was|'s|isn['’]t|will be|can be)(?: not| very| really| so| too| also){0,2} (?:important|difficult|easy|hard|possible|impossible|necessary|nice|good|bad|better|dangerous|useful|interesting|expensive|great|fun)(?: for (?:me|you|him|her|us|them|people|children|students|everyone))? (?<v>${plain})(?= (?:to|the|my|your|his|her|our|their|an?|it|me|him|them|us|you|home|out|up|English|German|languages?|new|more|good|enough|water|money|in|at|with|and|every|about|time|friends|books?|there|here)\\b|\\s*[.!?,]|$)`,
    ),
    (m, put) => put("v", "to " + m.groups.v, "enItIsTo"),
  ],
  // --- Prepositions -------------------------------------------------------
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>in|at) (?=(?:next |last )?${weekday}(?: (?:morning|afternoon|evening|night))?(?=\\s*(?:$|[.,;:!?)])| (?:I|he|she|we|they|you|it|my|the|there|at|from|because|when|after|before|but|to)\\b| (?:and|or) (?!${weekday})))`,
    ),
    (m, put, s) => {
      // "interested in Monday", "looks at Monday": the verb owns it.
      const before = s.slice(0, m.index);
      if (
        /\b(?:interested|look|looks|looked|looking|believe|change|changes|difference|play|title|word)\s$/iu.test(
          before,
        )
      )
        return;
      const next = s.slice(m.index + m[0].length);
      if (/^(?:next|last) /iu.test(next)) return;
      put("p", cap(m.groups.p!, "on"), "enOnDay");
    },
  ],
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>in|at) (?=(?:the )?(?:(?:\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${month})|(?:${month} (?:the )?\\d{1,2}(?:st|nd|rd|th)?(?![\\d\\p{L}])))|(?:my|his|her|your) birthday(?=\\s*(?:$|[.,;!?])| (?:I|we|he|she|and|because|my)\\b)|New Year['’]s Eve|Christmas Eve|Christmas Day)(?! (?:party|parties|dinner|cake|present|presents|card|cards|celebration|speech|list|suit|week|book)\\b)`,
    ),
    (m, put, s) => {
      if (
        /\b(?:arrive|look|looking|looked|born|published)\b[^,]* at $/iu.test(
          s.slice(0, m.index),
        )
      )
        return;
      put("p", cap(m.groups.p!, "on"), "enOnDay");
    },
  ],
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>on|at) (?=(?:the )?(?:morning|afternoon|evening)(?=\\s*(?:$|[.,;!?])| (?:I|he|she|we|they|you|it|and|or|but|my|because)\\b))`,
    ),
    (m, put, s) => {
      const rest = s.slice(m.index + m[0].length);
      if (!/^the /iu.test(rest)) return;
      // "on the morning he died"
      if (
        m.index > 0 &&
        / (?:I|he|she|we|they|you|it|my)\b/u.test(rest.slice(0, 24)) &&
        !/^the \w+,/u.test(rest)
      )
        return;
      put("p", cap(m.groups.p!, "in"), "enInPart");
    },
  ],
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>on|at) (?=(?:the )?(?:summer|winter|spring|autumn)(?=\\s*(?:$|[.,;!?])| (?:I|he|she|we|they|you|it|and|or|but|my|because|people|the|there)\\b)|(?:${month})(?!,? \\d)(?=\\s*(?:$|[.,;!?])| (?:I|he|she|we|they|you|it|and|or|but|my|because|there)\\b)|(?:19|20)\\d\\d(?=\\s*(?:$|[.,;!?])))`,
    ),
    (m, put, s) => {
      if (
        /\b(?:look|looks|looked|depend|depends|based|focus|book|report|happy|angry)\s$/iu.test(
          s.slice(0, m.index),
        )
      )
        return;
      if (
        /\bat $/iu.test(m[0]) &&
        /^(?:19|20)\d\d/u.test(s.slice(m.index + m[0].length))
      )
        return;
      put("p", cap(m.groups.p!, "in"), "enInPart");
    },
  ],
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>in|on) (?=(?:about |around )?(?:\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) o['’]?clock\\b|half past\\b|midnight\\b)`,
    ),
    (m, put) => put("p", cap(m.groups.p!, "at"), "enAtClock"),
  ],
  [
    rx(
      `\\b(?<p>(?:(?:in|on) (?:the )?|at the )(?<t>(?:last|next) (?:week|month|year|weekend|night|summer|winter|spring|autumn|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)))(?=\\s*(?:$|[.,;!?])| (?:I|he|she|we|they|you|it|my|and|but|because|with)\\b)`,
    ),
    (m, put, s) => {
      // "in the last week" can be a span: I have read a lot in the last week.
      if (
        /^in the /iu.test(m.groups.p!) &&
        /\b(?:have|has|had|been|['’]ve|['’]s)\b/iu.test(s)
      )
        return;
      if (
        /^(?:in|at|on) the (?:last|next) (?:night|year|month|week)/iu.test(
          m.groups.p!,
        ) &&
        /\bof\b/iu.test(s.slice(m.index))
      )
        return;
      put("p", cap(m.groups.p!, m.groups.t!), "enNoPreposition");
    },
  ],
  [
    rx(
      `(?<![\\p{L}'’-])(?<p>in the same time)(?= (?:as|when|I|he|she|we|they|you|it)\\b|\\s*[.,!?]|$)`,
    ),
    (m, put, s) => {
      if (!/\b(?:run|ran|finished|done|did|cover|covered|distance)\b/iu.test(s))
        put("p", cap(m.groups.p!, "at the same time"), "enFixedPreposition");
    },
  ],
  [
    rx(
      `\\b(?<p>(?:in|on|at) (?:the )?(?:internet)|(?:in|at) (?:the )?(?:radio|TV|television)|on internet|(?:in|at) the phone|in (?:holidays?|vacation)|in the contrary|(?<![\\p{L}]\\s)(?:on|to|for|after) my opinion|in the age of (?=\\d|\\w+teen|ten|six|five|seven|eight|nine|twenty|thirty|forty)|in (?:the )?(?:first|second|third|fourth|fifth|ground|top) floor|on (?:the|this|my) (?:photo|picture)(?= (?:you|we|I|there|above|below)\\b)|in the weekends?|in Christmas|in Easter|at the end from)(?=\\s*(?:$|[.,;:!?)])| (?:and|or|but|because|so|I|we|you|they|he|she|it|is|are|was|were|to|for|about|every|when|with|at|in|that|the|my|of|if|now|today|yesterday|last|there)\\b|(?<=age of )[\\d\\w])`,
    ),
    (m, put, s) => {
      const p = m.groups.p!,
        low = p.toLowerCase().trim();
      const fixed: string | undefined = /internet$/u.test(low)
        ? "on the internet"
        : /radio$/u.test(low)
          ? "on the radio"
          : /(?:tv|television)$/u.test(low)
            ? /\b(?:watch|watched|see|saw|seen|heard|shown|show|programme|film|on)\b/iu.test(
                s.slice(0, m.index),
              )
              ? "on " + p.split(" ").at(-1)
              : undefined
            : /phone$/u.test(low)
              ? /\b(?:talk|talked|talking|speak|spoke|speaking|call|chat)\b/iu.test(
                  s.slice(0, m.index),
                )
                ? "on the phone"
                : undefined
              : /holidays?$/u.test(low)
                ? /\b(?:am|is|are|was|were|go|goes|went|going|be|been) $/iu.test(
                    s.slice(0, m.index),
                  )
                  ? "on holiday"
                  : undefined
                : /vacation$/u.test(low)
                  ? "on vacation"
                  : /contrary$/u.test(low)
                    ? "on the contrary"
                    : /opinion$/u.test(low)
                      ? /^for my/u.test(low) &&
                        /\b(?:ask|asked|asks|asking)\b/iu.test(s)
                        ? undefined
                        : "in my opinion"
                      : /age of$/u.test(low)
                        ? "at the age of "
                        : /foot$/u.test(low)
                          ? "on foot"
                          : /floor$/u.test(low)
                            ? low.replace(/^in (?:the )?/u, "on the ")
                            : /(?:photo|picture)$/u.test(low)
                              ? low.replace(/^on/u, "in")
                              : /weekends?$/u.test(low)
                                ? low.replace(/^in/u, "at")
                                : /christmas$/u.test(low)
                                  ? "at Christmas"
                                  : /easter$/u.test(low)
                                    ? "at Easter"
                                    : /end from$/u.test(low)
                                      ? "at the end of"
                                      : undefined;
      if (fixed && fixed.trim() !== low)
        put("p", cap(p, fixed), "enFixedPreposition");
    },
  ],
  [
    rx(
      `\\b(?<p>(?<k>enter|enters|entered|entering) (?:in|into|to|in to)) (?=(?:the|a|my|his|her|our|their|this) (?:[a-z]+ )?(?:room|house|building|kitchen|school|shop|classroom|office|bathroom|bedroom|hotel|restaurant|church|museum|bank)\\b)`,
    ),
    (m, put) => put("p", m.groups.k!, "enNoPreposition"),
  ],
  [
    rx(
      `\\b(?<p>(?<k>asked|asks|told|tells|phoned|contacted|visited|thanked|(?<=\\b(?:I|you|we|they|to|can|will|must|please|could) )(?:ask|tell|phone|marry|contact|visit)) to) (?=(?:me|him|her|us|them)\\b(?! (?:room|house|office|side|face)\\b))`,
    ),
    (m, put) => put("p", m.groups.k!, "enNoPreposition"),
  ],
  [
    rx(
      `\\b(?<p>(?<k>about) of) (?=(?:the|my|your|his|her|our|their|this|that|me|you|him|us|them)\\b)`,
    ),
    (m, put, s) => {
      if (
        /\b(?:talk|talks|talked|talking|speak|spoke|think|thought|know|knew|story|book|film|text|write|wrote|read|heard|discussion|information|question|questions) about$/iu.test(
          s.slice(0, m.indices.groups.k![1]),
        )
      )
        put("p", m.groups.k!, "enNoPreposition");
    },
  ],
  [
    rx(
      `\\b(?:spend|spends|spent|spending) (?:(?:so |too )?(?:much|a lot of|all (?:my|his|her|our|their)|(?:my|his|her)|more|less|some|lots of|\\d+) )?(?:money|euros|dollars|pounds)(?: \\w+)? (?<p>for) (?!(?:me|you|him|her|us|them|my (?:mother|father|sister|brother|friend|family|children|son|daughter|wife|husband|parents)|nothing|a (?:day|week|month|year)|\\d|\\w+ing)\\b)`,
    ),
    (_, put) => put("p", "on", "enVerbPreposition"),
  ],
  [
    rx(
      `\\b(?:go|goes|went|going|come|comes|came|return|returned|get|got|drive|drove|walk|walked) (?<p>to (?:home|here|there|abroad|downtown|upstairs|downstairs))(?=\\s*(?:$|[.,;!?])| (?:and|but|because|at|in|by|with|after|before|every|yesterday|when|for|on|now|again|from|early|late)\\b)`,
    ),
    (m, put) => put("p", m.groups.p!.slice(3), "enNoPreposition"),
  ],
  [
    rx(
      `\\b(?:go|goes|went|going|gone) (?<p>to (?:the )?(?:shopping|swimming|fishing|dancing|skiing|hiking|jogging|running|cycling|camping|climbing|surfing|skating|sightseeing))${end}`,
    ),
    (m, put) =>
      put("p", m.groups.p!.replace(/^to (?:the )?/iu, ""), "enGoSwimming"),
  ],
  [
    rx(
      `\\b(?:go|goes|went|going|gone|come|comes|came|travel|travels|travelled|travelling|get|got) (?:[^,.;!?]{1,30} )?(?<p>with (?:(?:the )?(?:bus|train|plane|taxi|tram|subway|metro|underground)|car|bike|bicycle|ship))(?=\\s*(?:$|[.,;!?])| (?:and|but|because|to|every|from|or)\\b)`,
    ),
    (m, put) =>
      put("p", "by " + m.groups.p!.split(" ").at(-1), "enByTransport"),
  ],
  [
    rx(
      `\\b(?:(?:afraid|scared|jealous|proud|full|capable|tired|fond) (?<of>from|on|with|for|about)|different (?<from>of)|similar (?<to>with|like|as)|responsible (?<fo>of|about)|famous (?<ff>of|with)|angry (?<w>on|to|from)|(?:worried|excited|nervous|happy|sad|serious) (?<ab>of|on|from)|(?:interested|disappointed) (?<i>on|about|for|at|of)|(?:bored) (?<bw>from|about|on)) (?=(?:the|my|your|his|her|our|their|this|that|these|those|me|you|him|us|them|it|dogs|spiders|cats|music|sport|sports|films|books|history|art|languages|water|people|snakes|English|German|football|everything|everyone|(?<other>\\p{L}{2,}))\\b)`,
    ),
    (m, put, s) => {
      const g = m.groups;
      if (
        / (?:for|from|on|at)$/iu.test(m[0].trimEnd()) &&
        spanAhead.test(" " + s.slice(m.index + m[0].length).trimStart())
      )
        return;
      const word = m[0].split(" ")[0]!.toLowerCase();
      // Lowercase arrival, graduation and other circumstances are not names.
      // Check case outside /iu and require separate evidence of the object.
      const object = s.slice(m.index + m[0].length).trimStart();
      if (
        g.other &&
        !/^\p{Lu}\p{Ll}+$/u.test(g.other) &&
        !(g.w && /^each other\b/iu.test(object)) &&
        !(
          word === "proud" && /^what (?:I|you|we|they|he|she)\b/iu.test(object)
        ) &&
        // "On learning that ..." and "on reading the report" can mark
        // when interest started. Require a clear work topic in this branch.
        !(
          word === "interested" &&
          g.i === "on" &&
          /^working (?:with|for|as|on|in)\b/iu.test(object) &&
          !/\b(?:became|become|becomes|grew|got) (?:very |really )?$/iu.test(
            s.slice(0, m.index),
          )
        )
      )
        return;
      // On the bus describes a location. Treat on as a mistaken choice
      // after angry only for a clear person or reciprocal pronoun.
      if (
        g.w === "on" &&
        !/^(?:me|you|him|her|us|them|each other)\b/iu.test(object) &&
        !/^\p{Lu}\p{Ll}+(?:\s*(?:$|[.,;!?])| (?:for|because)\b)/u.test(
          object,
        ) &&
        !angryRecipient.test(object)
      )
        return;
      if (g.of) {
        if (word === "full" && g.of !== "with" && g.of !== "from") return;
        if (word === "tired" && g.of !== "about") return;
        if (word === "scared" && g.of !== "from") return;
        if (word === "afraid" && g.of !== "from" && g.of !== "about") return;
        if (word === "proud" && g.of !== "on" && g.of !== "for") return;
        put("of", "of", "enAdjectivePreposition");
      } else if (g.from) put("from", "from", "enAdjectivePreposition");
      else if (g.to) {
        if (g.to === "with") put("to", "to", "enAdjectivePreposition");
      } else if (g.fo) put("fo", "for", "enAdjectivePreposition");
      else if (g.ff) put("ff", "for", "enAdjectivePreposition");
      else if (g.w) {
        if (
          g.w !== "to" &&
          !/ (?:the|my) (?:tele)?phone\b/iu.test(s.slice(m.index))
        )
          put("w", "with", "enAdjectivePreposition");
      } else if (g.ab) {
        if (/^(?:happy|sad|serious)$/u.test(word) || g.ab === "from") return;
        put("ab", "about", "enAdjectivePreposition");
      } else if (g.i) {
        // "interested for years", "on my first visit": only a topic follows in.
        if (
          word === "interested" &&
          topicAhead.test(" " + s.slice(m.index + m[0].length).trimStart())
        )
          put("i", "in", "enAdjectivePreposition");
      } else if (g.bw && g.bw === "from")
        put("bw", "with", "enAdjectivePreposition");
    },
  ],
  [
    rx(
      `\\b(?:(?:depend|depends|depended|rely|relies|relied|insist|insisted) (?<on>of|from|in|at|to|by)|(?:participate|participates|participated|participating|take part|took part|taking part|takes part|succeed|succeeded) (?<in>at(?<!succe\\w+ at)|on|to)|(?:consist|consists|consisted) (?<of>from|in|by|with)|(?<!the )(?:suffer|suffers|suffered) (?<from>of|under|by)|(?:belong|belongs|belonged) (?<to>for|with|of)|(?:apologise|apologize|apologised|apologized) (?<for>about|because of)|(?:complain|complained|complains|worry|worries|worried) (?<about>for|over|on)|(?:wait|waits|waited|waiting) (?<wf>on|to|of|at) (?=(?:me|him|her|us|them|you|my friend|the bus|the train|an answer|your answer|a reply)\\b)|(?:listen|listens|listened|listening) (?<lt>at|on|for) (?=(?:music|the radio|me|him|her|songs|the teacher)\\b)|(?:laughed|laughing) (?<at>on|over|of)|(?:translate|translated|divide|divided) [^,.;!?]{1,25} (?<into>in) (?=(?:English|German|French|Spanish|Persian|two|three|four|groups)\\b)|congratulate[sd]? (?:me|him|her|us|them|you) (?<con>for|to|with|about)) `,
    ),
    (m, put, s) => {
      for (const [g, to] of [
        ["on", "on"],
        ["in", "in"],
        ["of", "of"],
        ["from", "from"],
        ["to", "to"],
        ["for", "for"],
        ["about", "about"],
        ["wf", "for"],
        ["lt", "to"],
        ["at", "at"],
        ["into", "into"],
        ["con", "on"],
      ] as const) {
        const given = m.groups[g];
        if (!given || given.toLowerCase() === to) continue;
        const verb = m[0].toLowerCase();
        const rest = " " + s.slice(m.index + m[0].length).trimStart();
        if (spanAhead.test(rest)) return;
        // Bei insist ist die ganze Komplementgruppe zu prüfen: to kann einen
        // Adressaten, in/at/by/from eine Art, einen Ort oder Grund einleiten.
        // Ein isoliertes on ersetzt niemals eine ganze Infinitivkonstruktion.
        if (g === "on" && /^insist/u.test(verb)) return;
        // to succeed to a title, a post or an estate
        if (
          g === "in" &&
          /^succeed/u.test(verb) &&
          !/^ (?:[a-z]+ing|exams?|tests?|(?:the|my|his|her|this|that|your|our|their) (?:exams?|tests?|jobs?|interview|competition|project))\b/u.test(
            rest,
          )
        )
          return;
        // "depend in part on", "consist in" (formal), "rely to some extent on"
        if (
          g === "on" &&
          /^(?:insist|rel(?:y|ie))/u.test(verb) &&
          given === "by"
        )
          return;
        if (g === "of" && given === "in") return;
        if (
          g === "on" &&
          (given === "in" ||
            given === "to" ||
            given === "at" ||
            given === "by") &&
          /^depend/u.test(verb)
        )
          return;
        if (
          g === "about" &&
          /^(?:worry|worries|worried) over|^complain\w* on/u.test(verb)
        )
          return;
        put(g, to, "enVerbPreposition");
        return;
      }
    },
  ],
  [
    rx(
      `\\b(?:apply|applied|applying|applies) (?<p>on|at) (?=(?:a|the|this|that|any|another) (?:new |better |good |part-time |summer )?(?:job|position|visa|scholarship|loan)\\b)`,
    ),
    (_, put) => put("p", "for", "enVerbPreposition"),
  ],
  // --- Pronouns -----------------------------------------------------------
  [
    /^(?<p>Me|Him|Her|Us|Them) (?<v>is|am|are|was|were) /du,
    (m, put) => {
      const p = m.groups.p!.toLowerCase();
      put("p", subjectOf[p]!, "enSubjectPronoun");
      const v = m.groups.v!;
      const past = /^was|were$/u.test(v);
      const right = /^(?:us|them)$/u.test(p)
        ? past
          ? "were"
          : "are"
        : past
          ? "was"
          : p === "me"
            ? "am"
            : "is";
      if (right !== v) put("v", right, "enSubjectPronoun");
    },
  ],
  [
    rx(
      `\\b(?:(?:I|you|we|they|he|she|people|to|don['’]t|doesn['’]t|didn['’]t|can|will|really) (?:like|likes|love|loves|loved|liked|know|knows|knew|saw|see|sees|met|meet|help|helps|helped|call|calls|called|visit|visited|miss|missed|hate|asked|ask|invited|gave|give|married|remember)|(?:with|for|to|from|about|behind|near|without|of|at|after|next to)) (?<p>she|he|they|we|I)(?=\\s*$|[.!?;](?:\\s|$)| (?:very much|a lot|every day|yesterday|last|often|because|so much|too)\\b)`,
    ),
    (m, put, s) => {
      const p = m.groups.p!;
      if (p !== "I" && /^\p{Lu}/u.test(p)) return;
      const before = s.slice(0, m.indices.groups.p![0]);
      // "taller than he", "What do they know?", "the man I gave … to. He"
      if (
        /\b(?:than|as|what|who|whom|which|how|why|where|when)\b/iu.test(before)
      )
        return;
      if (/\bof I\s*$/u.test(before + p) && /\b(?:Vol|Part|Book)\b/u.test(s))
        return;
      put("p", objectOf[p.toLowerCase()]!, "enObjectPronoun");
    },
  ],
  [
    rx(
      `\\b(?:this is|that is|these are|those are|with|in|at|from|about|near|love|loves|like|likes|meet|met|and) (?<p>she|he|they|we|I) (?<n>brother|sister|mother|father|parents|house|room|car|dog|cat|school|teacher|family|job|birthday|bag|children|son|daughter|friends|wife|husband|computer|city|country|book|phone|bike|hobby|name)${end}`,
    ),
    (m, put) => put("p", ownerOf[m.groups.p!.toLowerCase()]!, "enOwner"),
  ],
  [
    /^(?<p>He|She|They|We|I|It) (?=(?:name|names|father|mother|brother|sister|parents|job|birthday|hobby|hobbies|family) (?:is|are|was|were|has|have|lives|live|works|work)\b)/du,
    (m, put) =>
      put(
        "p",
        cap("X", { it: "its", ...ownerOf }[m.groups.p!.toLowerCase()]!),
        "enOwner",
      ),
  ],
  [
    /\b(?<p>ourself|ourselfs|theirself|theirselves|theirselfs|hisself|themselfs|yourselfs|meself|myselfs)\b/diu,
    (m, put) => {
      const p = m.groups.p!.toLowerCase();
      put(
        "p",
        cap(
          m.groups.p!,
          p.startsWith("our")
            ? "ourselves"
            : p.startsWith("the")
              ? "themselves"
              : p.startsWith("his")
                ? "himself"
                : p.startsWith("your")
                  ? "yourselves"
                  : "myself",
        ),
        "enReflexive",
      );
    },
  ],
  [
    /^(?<v>Is|Was) (?=(?:very |really |so |too |not |quite |also )*(?:cold|hot|warm|sunny|rainy|windy|cloudy|foggy|raining|snowing|late|early|important|difficult|easy|necessary|possible|impossible|nice|good|bad|interesting|expensive|beautiful|better|a (?:nice|good|beautiful|big|great|small|very) )\b)/du,
    (m, put, s) => {
      if (/\?/u.test(s) || !/[.!]$/u.test(s.trim())) return;
      put("v", "It " + m.groups.v!.toLowerCase(), "enDummyIt");
    },
  ],
  [
    rx(
      `(?:(?:^|, |\\b(?:but|and|so) )(?:I|we|they|people|he|she) (?:also |really |personally )?(?:think|thinks|thought|believe|believes|believed)|\\bbecause) (?<v>is|was|isn['’]t|wasn['’]t) (?=(?:very |really |so |too |not |quite |also )*(?:cold|hot|warm|sunny|rainy|windy|raining|snowing|late|early|important|difficult|easy|necessary|possible|impossible|nice|good|bad|interesting|expensive|beautiful|better|cheap|big|small|a|an|the best)\\b)`,
    ),
    (m, put, s) => {
      const before = s.slice(0, m.index);
      if (
        /\b(?:what|who|which|that|whom|whatever|all|everything|thing|one|man|woman|person)\s*$/iu.test(
          before,
        ) ||
        /\bwhat\b/iu.test(before)
      )
        return;
      if (
        /^because/iu.test(m[0]) &&
        /\b(?:word|conjunction|just)\s*$/iu.test(before)
      )
        return;
      put("v", "it " + m.groups.v, "enDummyIt");
    },
  ],
  // --- Word order ---------------------------------------------------------
  [
    rx(
      `\\b(?:I|you|we|they|he|she|${one}|${own} (?:parents|friends|children)) (?:also |really )?(?:like|likes|love|loves|enjoy|enjoys|enjoyed|liked|loved|speak|speaks|play|plays|know|knows) (?<x>(?<a>very much|very well|a lot|so much) (?<o>(?:(?:the|my|your|his|her|our|their|this|these|that) )?(?:(?!to\\b|when\\b|if\\b|that\\b|because\\b|about\\b|of\\b|for\\b|in\\b|at\\b|with\\b|and\\b|but\\b|more\\b|better\\b|by\\b|on\\b|as\\b)[\\p{L}]+)(?: (?!to\\b|when\\b|if\\b|that\\b|because\\b|about\\b|of\\b|for\\b|in\\b|at\\b|with\\b|and\\b|but\\b)(?:food|music|books|films|games|football|songs|weather|piano|guitar))?))${stop}`,
    ),
    (m, put) => {
      const { a, o } = m.groups;
      put("x", o + " " + a, "enObjectFirst");
    },
  ],
  [
    /^(?<x>(?:What|How much) (?<v>means|costs|cost|mean) (?<s>(?:this|that|the|these|those|a|an|your|my) (?:\p{L}+ )?\p{L}+|it|this|that|["“„'‘]?\p{L}+["”“'’]?))(?=\s*\?|$)/du,
    (m, put) => {
      const { v, s } = m.groups;
      const q = /^What/u.test(m[0]) ? "What" : "How much";
      if (q === "What" && /^cost/u.test(v!)) return;
      if (/^(?:something|everything|nothing|anything|most|more)$/iu.test(s!))
        return;
      const several =
        /(?:s|children|people)$/u.test(s!) &&
        !/^(?:this)$/iu.test(s!) &&
        !/^(?:this|that|a) /iu.test(s!) &&
        !/(?:ss|us)$/u.test(s!);
      put(
        "x",
        `${q} ${several ? "do" : "does"} ${s} ${/^mean/u.test(v!) ? "mean" : "cost"}`,
        "enQuestionDo",
      );
    },
  ],
  [
    /^(?<x>(?<q>Where|When|What time|How often|Why|How) (?<v>\p{Ll}+) (?<s>he|she|it|they|we|you|I|(?:the|my|your|his|her|our|their|this) (?:\p{Ll}+ )?\p{Ll}+|\p{Lu}\p{Ll}+))(?<r>(?: [^?]*)?)\?/du,
    (m, put) => {
      const { q, v, s } = m.groups;
      const verb = englishReading(v!);
      if (
        !verb ||
        /^(?:be|have|do|can|will|may|must|come about|go)$/u.test(verb.verb) ||
        /^(?:can|could|will|would|shall|should|must|may|might|about|much|many|long|far|old|to|not|come)$/iu.test(
          v!,
        )
      )
        return;
      const third = verb.forms.has("present") && !verb.forms.has("base");
      const past = verb.forms.has("past") && !verb.forms.has("base");
      if (!third && !past && !/^(?:they|we|I|you)$/u.test(s!)) return;
      if (
        /^(?:how|why)$/iu.test(q!) &&
        !/^(?:he|she|it|they|we|you|I)$/u.test(s!)
      )
        return;
      const help = past
        ? "did"
        : singular(s!) && !/(?:[^s]s|children|people)$/u.test(s!)
          ? "does"
          : "do";
      put("x", `${q} ${help} ${s} ${verb.verb}`, "enQuestionDo");
    },
  ],
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that) )(?:I|you|we|they|he|she|${one}|${own} (?:parents|friends|children)) (?<x>(?<v>[a-z]+) (?<a>always|usually|never|often)) (?=(?:to|the|a|an|my|his|her|our|their|at|in|on|with|tea|coffee|water|breakfast|lunch|dinner|English|German|books?|TV|music|football|tennis|bread|meat|fish|home|late|early|by)\\b)`,
    ),
    (m, put, s) => {
      const { v, a } = m.groups;
      const verb = englishReading(v!);
      if (!verb || /^(?:be|have|do)$/u.test(verb.verb) || verb.forms.has("ing"))
        return;
      // "I go there often with my friends" is fine, "I drink often coffee" is not.
      if (
        /^often$/iu.test(a!) &&
        /^(?:in|on|with|by|at|late|early)\b/iu.test(
          s.slice(m.index + m[0].length),
        )
      )
        return;
      put("x", a + " " + v, "enAdverbPlace");
    },
  ],
  [
    /^(?<x>(?<a>Always) (?<s>I|you|we|they|he|she|my \p{Ll}+|people)) (?<v>\p{Ll}+)\b/du,
    (m, put) => {
      const { s, v } = m.groups;
      const verb = englishReading(v!);
      if (!verb || verb.verb === "be" || /^(?:can|will|must)$/u.test(v!))
        return;
      put("x", cap("X", s!) + " always", "enAdverbPlace");
    },
  ],
  [
    rx(
      `\\b(?:have|has|had|bought|buy|want|wants|saw|see|need|found|wear|wears|wearing) (?<x>(?<d>an?) (?<n>car|dress|house|shirt|bag|jacket|coat|hat|skirt|flower|bike|dog|cat|garden|room|flat|phone|t-shirt|sweater) (?<a>red|blue|green|black|white|yellow|brown|grey|pink|big|small|new|old|beautiful|expensive|cheap|large|nice))(?=\\s*(?:$|[.!?]))`,
    ),
    (m, put) => {
      const { n, a } = m.groups;
      put("x", `${an(a!)} ${a} ${n}`, "enAdjectiveFirst");
    },
  ],
  // --- Comparison ---------------------------------------------------------
  [
    rx(
      String.raw`${start}(?:(?:do|does|did|would) )?${subject}(?:['’]d| would)? (?:(?:usually|really|generally|always|often) )?prefer(?:s|red)? (?<left>${preferenceItem}) (?<x>than) (?<right>${preferenceItem})${end}`,
    ),
    (m, put, sentence) => {
      // "I prefer smaller than usual" compares sizes. "More students
      // said they prefer tea than coffee" can compare group counts.
      const last = m.groups.left!.split(" ").at(-1)!.toLowerCase();
      if (
        Object.hasOwn(superlatives, last) ||
        /^(?:usual|normal|average|before|ever|expected)$/iu.test(
          m.groups.right!,
        ) ||
        /\b(?:more|fewer|less|rather)\b/iu.test(sentence.slice(0, m.index))
      )
        return;
      put("x", "to", "enPreferTo");
    },
  ],
  [
    rx(
      `\\b(?<x>more (?<a>${short})) (?=than (?:me|you|him|her|us|them|my|your|his|our|their|the|an?|in|last|yesterday|before|I|it|this|that|other|others|ever|mine|yours|(?<name>\\p{L}+))\\b)`,
    ),
    (m, put) => {
      // Under /i, Chromium also matches lowercase words against Unicode
      // uppercase properties. Preserve contrasts like "more tall than wide".
      if (m.groups.name && !/^\p{Lu}\p{Ll}+$/u.test(m.groups.name)) return;
      put(
        "x",
        comparatives[m.groups.a!.toLowerCase()]![0],
        "enShortComparative",
      );
    },
  ],
  [
    rx(
      `\\b(?:the|my|his|her|our|their) (?<x>most (?<a>${short})) (?=(?!(?:and|or|of)\\b)[a-z]+)`,
    ),
    (m, put) =>
      put(
        "x",
        comparatives[m.groups.a!.toLowerCase()]![1],
        "enShortComparative",
      ),
  ],
  [
    rx(
      `\\bas (?:${short}|beautiful|expensive|interesting|good|important|difficult|much|many) (?<t>than) `,
    ),
    (_, put) => put("t", "as", "enAsAs"),
  ],
  [
    rx(
      `\\b(?:${Object.values(comparatives)
        .map(([a]) => a)
        .join(
          "|",
        )}|(?:more|less) [a-z]+) (?<t>as|like|that|of) (?=(?:me|him|us|them|my (?:brother|sister|mother|father|friend|friends|parents)|mine|yours|last year)\\s*(?:$|[.,!?]))`,
    ),
    (m, put, s) => {
      if (
        /\bas (?:much )?(?:more|less)\b/iu.test(m[0]) ||
        /\bthe (?:\w+er|better|worse|more \w+)\b/iu.test(
          s.slice(Math.max(0, m.index - 4), m.index + 14),
        )
      )
        return;
      put("t", "than", "enThan");
    },
  ],
  [
    rx(
      `\\bthe (?<c>${Object.keys(superlatives).join("|")}) (?=(?:[a-z]+ ){1,3}(?:ever|of my life|in the world|of all|in my life|I have ever|I['’]ve ever)\\b)`,
    ),
    (m, put, s) => {
      if (/\b(?:than|two|both)\b/iu.test(s)) return;
      put("c", superlatives[m.groups.c!.toLowerCase()]!, "enSuperlative");
    },
  ],
  // --- Word forms ---------------------------------------------------------
  [
    rx(
      `(?:^|[,;] |\\b(?:and|but|because|that|think|thought) )(?:the|this|that|my|our|your|his|her) (?:[a-z]+ )?${lifeless} (?:is|was|are|were|looks|sounds|seems)(?: not| very| really| so| quite| too| a bit| extremely){0,2} (?<w>${feeling})(?=\\s*(?:$|[.,;!?])| (?:and|but|because|for|to me)\\b)`,
    ),
    (m, put) =>
      put(
        "w",
        m.groups
          .w!.toLowerCase()
          .replace(/ied$/u, "ying")
          .replace(/ed$/u, "ing"),
        "enEffect",
      ),
  ],
  [
    rx(
      `\\b(?:an?|very|really|most|some|many) (?<w>interested|bored|excited|disappointed|confused|surprised|relaxed) (?=(?:${lifeless}s?|thing|things|place|places|day|time)\\b)`,
    ),
    (m, put) =>
      put("w", m.groups.w!.toLowerCase().replace(/ed$/u, "ing"), "enEffect"),
  ],
  [
    rx(
      `\\b(?:I|he|she|we|they|you|${one}|people) (?:am|is|are|was|were|'m)(?: not| very| really| so| also| always| not very){0,2} (?:(?<i>interesting) in|(?<x>exciting) about|(?<b>boring) with|(?<d>disappointing) with) `,
    ),
    (m, put) => {
      for (const [g, to] of [
        ["i", "interested"],
        ["x", "excited"],
        ["b", "bored"],
        ["d", "disappointed"],
      ] as const)
        if (m.groups[g]) put(g, to, "enFeeling");
    },
  ],
  [
    rx(
      `\\b(?:(?<b>beauty) (?=(?:city|place|country|girl|woman|house|day|view|garden|beach|village|town|park|flower|flowers|picture|dress|landscape|island|places|cities)\\b)|(?<s>success) (?=(?:man|woman|person|company|businessman|life|people|career)\\b)|(?<d>danger) (?=(?:animal|animals|place|road|street|situation|sport|city|places|job)\\b)|(?<i>importance) (?=(?:thing|things|role|question|part|day|problem|person|reason|point)\\b)|(?<f>difference) (?=(?:country|countries|people|language|languages|thing|things|culture|cultures|way|ways|kinds|types|places)\\b))`,
    ),
    (m, put, s) => {
      for (const g of "bsdif") {
        const word = m.groups[g];
        if (!word) continue;
        // "the city's beauty places it …", "a success life can bring"
        if (/['’]s $/u.test(s.slice(0, m.index))) return;
        const to = adjectives[word.toLowerCase()]!;
        const before = /\b(an?) $/iu.exec(s.slice(0, m.index));
        if (before && an(to) !== before[1]!.toLowerCase()) return;
        put(g, cap(word, to), "enAdjectiveForm");
      }
    },
  ],
  [
    rx(
      `\\b(?:is|was|are|were|am|looks|feel|feels|felt|'s|'m) (?:very|really|so|too) (?<w>${Object.keys(adjectives).join("|")})(?=\\s*(?:$|[.,;!?])| (?:and|but|because|for|today|yesterday|here|there|in|when)\\b)`,
    ),
    (m, put) =>
      put("w", adjectives[m.groups.w!.toLowerCase()]!, "enAdjectiveForm"),
  ],
  // --- Negation -----------------------------------------------------------
  [
    rx(
      `\\b(?:don['’]?t|doesn['’]?t|didn['’]?t|do not|does not|did not|haven['’]?t|hasn['’]?t|can['’]?t|cannot|won['’]?t) (?:(?:ever|really) )?(?:(?:have|want|need|see|know|like|buy|eat|get|drink|make|find|got|understand|do|hear|help|tell|speak|bring|remember|learn) )?(?<n>no(?= [a-z]+)|nothing|nobody|nowhere)(?![\\p{L}'’-])`,
    ),
    (m, put, s) => {
      const n = m.groups.n!.trim().toLowerCase();
      const next = s.slice(m.index + m[0].length).trim();
      if (
        n === "no" &&
        /^(?:longer|more|one|other|matter|doubt|better|less)\b/iu.test(next)
      )
        return;
      if (
        /\b(?:can['’]?t|cannot|won['’]?t|don['’]?t|doesn['’]?t|didn['’]?t|not) (?:no|nothing|nobody|nowhere)/iu.test(
          m[0],
        )
      )
        return;
      const to = {
        no: "any",
        nothing: "anything",
        nobody: "anybody",
        nowhere: "anywhere",
      }[n]!;
      put("n", to, "enOneNegative");
    },
  ],
  [
    rx(
      `^(?<s>I|you|we|they|he|she|it|${one}|${own} (?:parents|friends)) (?<x>(?:not|no) (?<v>like|likes|want|wants|know|knows|have|has|understand|understands|work|works|live|lives|speak|speaks|think|thinks|go|goes|eat|eats|drink|drinks|need|needs|play|plays|agree|agrees|believe|remember|smoke|smokes|cook|cooks))\\b`,
    ),
    (m, put, s) => {
      if (/\b(?:yesterday|ago|last|was|were|had|did|when)\b/iu.test(s)) return;
      const verb = englishReading(m.groups.v!)!.verb;
      put(
        "x",
        (singular(m.groups.s!) ? "doesn't " : "don't ") + verb,
        "enNegation",
      );
    },
  ],
  [
    rx(
      `\\b(?<x>(?<n>nobody|no one|nothing|never) (?<h>didn['’]?t|doesn['’]?t|don['’]?t|isn['’]?t|wasn['’]?t|can['’]?t|hasn['’]?t) (?<v>[a-z]+))\\b`,
    ),
    (m, put) => {
      const { n, h, v } = m.groups;
      if (/^never$/iu.test(n!)) return;
      const help = h!.toLowerCase().replace(/['’]/gu, "");
      const verb = englishReading(v!);
      if (/^(?:didnt|doesnt|dont)$/u.test(help)) {
        if (!verb?.forms.has("base")) return;
        put(
          "x",
          n + " " + (help === "didnt" ? pastOf(verb.verb) : thirdOf(verb.verb)),
          "enOneNegative",
        );
      } else
        put(
          "x",
          `${n} ${{ isnt: "is", wasnt: "was", cant: "can", hasnt: "has" }[help]} ${v}`,
          "enOneNegative",
        );
    },
  ],
  // --- Frequent slips across the topics -------------------------------------
  // The boy have a red bike can help us: who is missing.
  [
    rx(
      `(?:^|[,;] )(?<x>(?:the|a|an) (?:${quality} )?${person}|(?:the|a) (?:student|person|man|woman|boy|girl|child)) (?=(?:has|have|is|was|lives|live|works|work|wants|want) (?:[^,;.!?\\s]+ ){1,7}(?:can|will|should|must|cannot|can['’]t) (?:easily |always |also |often |not )?[a-z]+\\b)`,
    ),
    (m, put, s) => {
      const rest = s.slice(m.index + m[0].length);
      const clause = rest.split(
        / (?:can|will|should|must|cannot|can['’]t) /u,
      )[0]!;
      if (
        /\b(?:and|but|or|so|because|if|that|which|who|when|where|what|how|why|I|you|he|she|we|they|it|says?|thinks?|knows?|hopes?|sure|afraid|glad)\b/iu.test(
          clause,
        )
      )
        return;
      put("x", m.groups.x! + " who", "enMissingWho");
    },
  ],
  // If you hungry, … I tired today.
  [
    rx(
      "(?:^|[,;] |\\b(?:if|when|because|that|but|so|although) )(?<x>(?<p>I|you|he|she|we|they) (?<a>(?:very |so |really |too |not |always )?(?:wrong|right|tired|happy|hungry|thirsty|busy|late|ready|sick|ill|sad|angry|sure|afraid|interested|young|alone|bored|lucky|nervous|unhappy)))(?=\\s*(?:$|[.,!?])| (?:and|but|today|now|because|about|of|in|with|at|for|when|to)\\b)",
    ),
    (m, put, s) => {
      const { x, p } = m.groups as { x: string; p: string };
      const head = s.slice(0, m.index + m[0].length - x.length);
      // "I made sure that you …", "as sure as I right": a verb stands before.
      if (
        /\b(?:make|makes|made|keep|kept|find|found|get|got|than|as|am|is|are|was|were) $/iu.test(
          head,
        )
      )
        return;
      if (/\b(?:yesterday|ago|last|was|were)\b/iu.test(s)) return;
      const be = /^I$/u.test(p)
        ? "am"
        : /^(?:he|she)$/iu.test(p)
          ? "is"
          : "are";
      put("x", p + " " + be + x.slice(p.length), "enMissingBe");
    },
  ],
  // My parents are a good teachers.
  [
    rx(
      `(?:^|, |\\b(?:and|but|because|that) )(?:they|we|(?:my|your|his|her|our|their|the) [a-z]+s|[a-z]+ and [a-z]+|\\p{Lu}\\p{Ll}+ and (?:\\p{Lu}\\p{Ll}+|I)|(?:\\p{Lu}\\p{Ll}+(?:['’]s)? )(?:parents|friends)) (?:are|were) (?:not |both |also |really )?(?<x>an? (?<n>(?:${quality} )?(?<o>[a-z]+)))${end}`,
    ),
    (m, put) => {
      if (
        plurals.has(m.groups.o!) ||
        /^(?:people|children|men|women|neighbours|neighbors|parents|teachers|doctors|sisters|brothers|twins|actors|singers|workers|engineers|farmers|nurses)$/u.test(
          m.groups.o!,
        )
      )
        put("x", m.groups.n!, "enNoAPlural");
    },
  ],
  // Toms brother is here.
  [
    rx(
      "\\b(?<x>(?<n>Anna|Ali|Ben|Clara|Daniel|David|Emma|Eva|Felix|Jack|Jan|John|Julia|Kate|Laura|Lena|Lisa|Lucy|Maria|Marie|Mark|Martin|Mary|Mia|Michael|Mike|Nina|Nora|Omar|Paul|Peter|Richard|Robert|Sam|Sara|Sarah|Simon|Sophie|Tim|Tom)s) (?=(?:parents|mother|father|brother|sister|wife|husband|friend|friends|house|car|dog|cat|birthday|family|flat|room|phone|bag|book|son|daughter|boss|teacher)\\b)",
    ),
    (m, put) => put("x", m.groups.n! + "'s", "enOwnerName"),
  ],
  // The childrens toys; their children education
  [
    rx(
      "\\b(?:the|their|our|my|your|his|her|these|those) (?<x>(?<n>children|women|men)s?) (?=(?:education|health|future|behaviour|behavior|toys|clothes|rights|bodies|bedroom|room|development|safety|happiness)(?:\\s*(?:$|[.,;!?])| (?:is|are|as|and|in|at|for|on|because|was|were|that|which|has)\\b))",
    ),
    (m, put) => put("x", m.groups.n! + "'s", "enOwnerName"),
  ],
  // More than two thousand person came.
  [
    rx(
      "\\b(?:hundred|thousand|million|billion|many|several|lots of|a lot of|few|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|fifty|\\d{2,}) (?:other |different |young |old |new |nice )?(?<n>person)(?=\\s*(?:$|[.,;!?])| (?:who|in|at|from|on|were|are|came|come|live|lived|died|and|have|had|there|here|can|will|visit|visited|work|worked)\\b)",
    ),
    (m, put) => put("n", "people", "enSeveral"),
  ],
  // There were three shops, but one of it was closed.
  [
    rx(
      "\\b(?:one|two|some|many|most|both|none|all|each) of (?<x>it) (?=(?:is|was|are|were|has|have|had|costs?|looks?|can|will)\\b)",
    ),
    (m, put, s) => {
      if (/\bone\b/iu.test(m[0]) || /\b(?:many|both|two)\b/iu.test(m[0]))
        if (
          !/\b(?:water|milk|money|food|information|cake|story|film|book) /iu.test(
            s.slice(0, m.index),
          )
        )
          put("x", "them", "enOneOfThem");
    },
  ],
  // We met in supermarket.
  [
    rx(
      "\\b(?:met|meet|am|is|are|was|were|be|been|work|works|worked|stood|stand|standing|waited|wait|waiting|sat|sit|stay|stayed|played|play|bought|buy|shop|walked) (?:[a-z]+ )?(?:in|at) (?<x>(?<n>supermarket|cinema|park|airport|library|gym|garden|kitchen|city centre|city center|swimming pool|theatre|station|bus stop|post office|bakery|bathroom|living room))(?=\\s*(?:$|[.,;!?])| (?:and|with|yesterday|today|now|because|when|but|every|on|for|near|last|standing|waiting)\\b)",
    ),
    (m, put) => put("x", "the " + m.groups.n!, "enPlaceThe"),
  ],
  // She helped us finding the station.
  [
    rx(
      `\\bhelp(?:s|ed)? (?:me|you|him|us|them) (?<v>[a-z]+ing)(?= (?:the|a|an|my|our|your|their|his|her|it|with|more|some|new|this|better|English|German|to)\\b|\\s*(?:$|[.,!?]))`,
    ),
    (m, put) => {
      const v = m.groups.v!;
      const base = baseOf(v, "ing");
      if (
        base &&
        !/^(?:training|cooking|cleaning|shopping|washing|painting|building|meaning)$/iu.test(
          v,
        )
      )
        put("v", base, "enHelpBase");
    },
  ],
  // to take responsibility on, in terms price, a long way to do
  [
    rx(
      "\\b(?:take|takes|took|taken|taking|have|has|bear) (?:the |full |more |some |any |no )*responsibility (?<p>on|of|about) (?=(?:the|my|your|our|his|her|their|this|these|it|them|what|children)\\b)",
    ),
    (m, put) => put("p", "for", "enFixedPreposition"),
  ],
  [
    rx(
      "\\b(?<x>in terms) (?=(?!of\\b|and\\b|with\\b|that\\b|which\\b|we\\b|I\\b|they\\b|you\\b|as\\b|to\\b|like\\b|the\\b|are\\b|is\\b)[a-z]+)",
    ),
    (m, put) => put("x", m.groups.x! + " of", "enFixedPreposition"),
  ],
  // in schools as well in offices
  [
    rx(
      "\\b(?<a>in|at|for|with|from|on) (?:[^,;.!?\\s]+ ){1,5}(?<x>as well) (?<b>in|at|for|with|from|on) (?!(?:the )?(?:morning|evening|afternoon|end|future|past|moment|time|summer|winter|fact|general|addition)\\b)",
    ),
    (m, put) => {
      if (m.groups.a!.toLowerCase() === m.groups.b!.toLowerCase())
        put("x", "as well as", "enAsWellAs");
    },
  ],
  // If they come by car, their have to park.
  [
    rx(
      "(?:^|, |\\b(?:and|but|because|that|if|when) )(?<p>their) (?=(?:have to|had to|have (?:a|an|the|two|three|no|many|some)|had (?:a|an|the)|went|don['’]t|didn['’]t|can['’]t|must|should|always|want to|need to|live in|lived in)\\b)",
    ),
    (m, put) => put("p", cap(m.groups.p!, "they"), "enSubjectPronoun"),
  ],
  // Everyone in the class have a laptop.
  [
    rx(
      `^(?:everyone|everybody|someone|somebody|nobody|no one|every (?:student|person|child|teacher|house|country|city)|each (?:student|person|child)) (?:in|at|on|from) (?:the|my|our|your|this|his|her|their) [a-z]+ (?<v>have|are|were|like|want|know|need|work|live|go|do|love|speak|think|enjoy|play|study|come)\\b`,
    ),
    (m, put) => {
      const v = m.groups.v!.toLowerCase();
      put("v", { are: "is", were: "was" }[v] ?? thirdOf(v), "enEveryone");
    },
  ],
  // The books on the shelf is old. The colour of the walls are white.
  [
    rx(
      `^(?:the|these|those|my|your|our|his|her|their|all the|some|many) (?:${quality} )?(?<n>[a-z]+) (?:on|in|at|from|of|near|under|behind|with) (?:the|my|your|our|his|her|their|this|that|a|an) (?:${quality} )?(?<k>[a-z]+) (?<v>is|was|has|are|were|have)(?= (?:not |very |really |so |too |always |also |all |still )?(?:[a-z]+)\\b)(?! been\\b)`,
    ),
    (m, put) => {
      const { n, k, v } = m.groups as Record<"n" | "k" | "v", string>;
      if (/^(?:is|was|has)$/iu.test(v)) {
        // "The people in the room is": another rule. "The news in the paper is" stays.
        if (!plurals.has(n.toLowerCase()) || /^(?:places|works)$/iu.test(n))
          return;
        put(
          "v",
          { is: "are", was: "were", has: "have" }[v.toLowerCase()]!,
          "enFarSubject",
        );
      } else if (
        /^(?:colou?r|price|quality|size|name|door|roof|smell|taste|weather|cost|shape|height|cover|title|end|beginning|aim|purpose|reason|size|noise|sound|temperature|population|capital|owner|manager|director|teacher|president)$/iu.test(
          n,
        ) &&
        (plurals.has(k.toLowerCase()) ||
          /^(?:walls|streets|rooms|windows|people|children|schools|stories|clothes|eyes|flats|apartments)$/iu.test(
            k,
          )) &&
        /^the$|^(?:my|your|our|his|her|their)$/iu.test(m[0].split(" ")[0]!)
      )
        put(
          "v",
          { are: "is", were: "was", have: "has" }[v.toLowerCase()]!,
          "enFarSubject",
        );
    },
  ],
  // We had a dinner at seven. I play the football.
  [
    rx(
      "\\b(?:have|has|had|having|eat|eats|ate|cook|cooked) (?<x>a (?<n>breakfast|lunch|dinner))(?=\\s*(?:$|[.!?])| at (?:home|\\d|one|two|six|seven|eight|nine|ten|noon)| every| together| and (?:then|went|watched|go)\\b)",
    ),
    (m, put) => put("x", m.groups.n!, "enMealSport"),
  ],
  [
    rx(
      "\\bplay(?:s|ed|ing)? (?<x>the (?<n>football|soccer|tennis|basketball|volleyball|chess|golf|baseball|hockey|badminton|handball|rugby|cricket|table tennis|ice hockey))(?! (?:match|game|team|player|song|final|tournament|part|video|way|pieces))\\b",
    ),
    (m, put) => put("x", m.groups.n!, "enMealSport"),
  ],
  // Sun is very hot today.
  [
    rx(
      "^(?<n>sun|moon|sky|weather) (?=(?:is|was) (?:very |really |so |too |always |often |not )?(?:hot|bright|strong|shining|high|warm|cold|big|blue|clear|nice|good|bad|cloudy|dark|full|beautiful|grey|gray|red|terrible|lovely)\\b)",
    ),
    (m, put) => put("n", "The " + m.groups.n!.toLowerCase(), "enOnlyOne"),
  ],
  // He goes to work by a bus.
  [
    rx(
      "\\b(?:go|goes|went|going|come|comes|came|travel|travels|travelled|traveled|get|gets|got) (?:to |there|here|home)(?:[a-z]+ ){0,3}(?:[a-z]+ )?(?<x>by (?:a|the) (?<n>bus|train|car|plane|taxi|bike|bicycle|ship|boat|tram|metro|underground|subway))(?=\\s*(?:$|[.,!?])| (?:every|and|because|with|from|to)\\b)",
    ),
    (m, put) => put("x", "by " + m.groups.n!, "enByTransport"),
  ],
  // I went to cinema.
  [
    rx(
      "\\b(?:go|goes|went|going|gone|goed|walk|walked|drive|drove|come|came|get|got) to (?<x>(?<n>cinema|theatre|theater|beach|supermarket|park(?! at)|gym|swimming pool|doctor|dentist|airport|station|train station|mountains|zoo|library|museum|post office|toilet|bathroom|city centre|city center|seaside|bakery|pharmacy|hairdresser|police station|bus stop|restaurant))(?=\\s*(?:$|[.,;!?])| (?:with|and|on|in|at|by|yesterday|today|tomorrow|every|because|to|but|last|after|before|together|when)\\b)",
    ),
    (m, put) => put("x", "the " + m.groups.n!, "enPlaceThe"),
  ],
  // She is married with a dentist.
  [
    rx(
      "\\b(?:am|is|are|was|were|been) (?:not |happily |now )?married (?<p>with) (?=(?:an?|my|his|her|the|your) (?:[a-z]+ )?(?:man|woman|teacher|doctor|dentist|engineer|nurse|lawyer|actor|actress|singer|farmer|friend|colleague|cousin|sister|brother|student|girl|boy|person|foreigner|musician|writer|artist|driver|policeman|pilot|prince|princess|king|queen|boss|neighbour|neighbor)(?:\\s*$|[.,!?]| (?:and|from|who|for|since|in)\\b)|(?:him|me|her)(?:\\s*$|[.,!?]| (?:for|since)\\b))",
    ),
    (m, put, s) => {
      if (/\b(?:children|kids|sons|daughters)\b/iu.test(s.slice(m.index)))
        return;
      put("p", "to", "enAdjectivePreposition");
    },
  ],
  // I will can help you.
  [
    rx("\\b(?<h>will|won't|would|might|may) (?<x>can)\\b(?= (?:not )?[a-z]+)"),
    (m, put) => put("x", "be able to", "enModalAble"),
  ],
  // She wants learn English.
  [
    rx(
      `\\b(?:I|you|we|they|he|she|${one}|people|to) (?:really |also |always |just |don['’]t |doesn['’]t |didn['’]t )?(?:want|wants|wanted|need|needs|needed|hope|hopes|hoped|plan|plans|planned|decide|decided|promised|refused|would like|['’]d like|tried|agreed|forgot) (?<v>${plain}|eat|drink|learn|visit|swim|cook|be|stay|help you|help me|help him|help her|help them|play|work in|work as|work for|study|start|stop|move|talk to|talk about)\\b(?!-)`,
    ),
    (m, put, s) => {
      const v = m.groups.v!;
      const rest = s.slice(m.index + m[0].length);
      if (describesNoun(s.slice(0, m.index) + m[0].split(" ")[0] + " ")) return;
      // "need sleep", "want work", "a tried and tested"
      if (
        /^(?:sleep|love|drink|visit|cook|play|start|stop|move|swim|stay|study|sound|buy|say|give|make|find|pay|read|need)$/iu.test(
          v,
        ) &&
        !/^ (?:in|at|the|my|a|an|to|with|it|them|him|her|you|me|more|some|for|English|German|football|tennis|there|here|something|this|that|new)\b/iu.test(
          rest,
        )
      )
        return;
      if (
        /^(?:sleep|help|pay|visit)$/iu.test(v) &&
        !/^ (?:in|the|my|a|you|me|him|her|them)\b/iu.test(rest)
      )
        return;
      put("v", "to " + v, "enToBase");
    },
  ],
  // She has a lot of homeworks.
  [
    rx(
      "\\b(?:(?<d>these|those|many|few|a few|several|some|any|all|the|my|your|his|her|our|their|of|no|more|much|good|useful|important|new|interesting|with|get|give|need|have) )(?<x>informations|advices|furnitures|homeworks|houseworks|luggages|baggages|equipments|knowledges|softwares|trafics|feedbacks|musics|pollutions)\\b(?! (?:was|were|are) (?:filed|laid|sworn))(?: (?<v>are|were|have))?",
    ),
    (m, put) => {
      const { d, x, v } = m.groups as Record<string, string | undefined>;
      put("x", x!.slice(0, -1), "enMassNoun");
      const one = {
        these: "this",
        those: "that",
        many: "a lot of",
        "a few": "a little",
        few: "little",
        several: "some",
      }[d!.toLowerCase()];
      if (one) put("d", cap(d!, one), "enMassNoun");
      if (v)
        put(
          "v",
          { are: "is", were: "was", have: "has" }[v.toLowerCase()]!,
          "enMassNoun",
        );
    },
  ],
  // How much apples do you want?
  [
    rx(
      "\\b(?:how|too|so) (?<m>much) (?:other |different |new |good )?(?<n>[a-z]+s) (?:do|does|did|are|were|can|should|have you|has|there)\\b",
    ),
    (m, put) => {
      const n = m.groups.n!.toLowerCase();
      if (plurals.has(n) || countable.has(n)) put("m", "many", "enMany");
    },
  ],
  // I bought two breads.
  [
    rx("\\b(?:two|three|four|five|six|several|many|some|\\d+) (?<x>breads)\\b"),
    (_, put) => put("x", "loaves of bread", "enMassNoun"),
  ],
  // She bought three new dress. There is two reason why …
  [
    rx(
      `(?<!\\b(?:number|day|part|chapter|page|room|level|unit|lesson|at|of|than|the|or|grade|class|bus|line|channel|platform|and|every) |[\\d:.,])\\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|fifty|hundred|[2-9]|[1-9]\\d) (?:(?:${quality}|different|other|main|more|important) )?(?<n>${group}|${people}|reason|way|year|month|week|day|night|hour|minute|language|meal|room|bedroom|egg|bottle|cup|pen|pencil|chair|table|brother|sister|son|daughter|subject|exam|letter|email|kilometre|kilometer|mile|dollar|kilo)(?=\\s*(?:$|[.,;!?)])| (?:is|are|was|were|will|would|can|could)\\b| (?:ago|and|but|because|in (?:my|the|our|a)|on (?:my|the)|at (?:my|the)|for (?:my|the|me|you|a)|with|who|that|which|why|when|if|yesterday|today|every|here|there)\\b| (?:I|we|he|she|they|(?<clauseName>\\p{L}{2,})) [a-z]+)`,
    ),
    (m, put, s) => {
      const n = m.groups.n!.toLowerCase();
      // A following copula can end a duration, but a common noun may
      // continue a compound modifier such as a three-month course.
      if (m.groups.clauseName && !/^\p{Lu}\p{Ll}+$/u.test(m.groups.clauseName))
        return;
      // "ten euro", "a two bedroom flat", "I am ten and"
      if (
        /\b(?:a|an|the|this|my|your|our|his|her|their|one|each) $/iu.test(
          s.slice(0, m.index),
        ) &&
        !/\b(?:my|your|our|his|her|their|the) $/iu.test(s.slice(0, m.index))
      )
        return;
      if (
        /^(?:euro|dollar|kilo|mile|child)$/u.test(n) &&
        /^\s*(?:$|[.!?])/u.test(s.slice(m.index + m[0].length)) &&
        n !== "child"
      )
        return;
      put("n", n === "child" ? "children" : pluralOf(n), "enSeveral");
    },
  ],
  // He is one of the best player.
  [
    rx(
      `\\bone of (?:the|my|your|our|his|her|their) (?:(?:(?:most|least) [a-z]+|[a-z]+est|best|worst|first|main|biggest|${quality}) )?(?:[a-z]+ball |old |young )?(?<n>${group}|${people}|reason|way|part|singer|actor|writer|artist|sport|hobby|subject|building|street|company|university|school|moment|thing|day)(?=\\s*(?:$|[.,;!?)])| (?:in|on|at|of|is|was|who|that|which|from|and|but|because|I)\\b)`,
    ),
    (m, put) => put("n", pluralOf(m.groups.n!), "enOneOfThe"),
  ],
  // The dog wagged it's tail.
  [
    rx(
      "\\b(?:(?:wag|wags|wagged|lost|loses|hurt|has|had|on|in|of|with|for|by|from|eats?|ate|opens?|opened|closed?|moved|shook|cleans?|cleaned|loves?|likes?|knows?|to|and|near|protects?) (?<x>it['’]s) (?:tail|name|head|eyes?|legs?|mouth|fur|nest|nose|ears|wings|feet|paws?|owner|mother|babies|colou?rs?|roof|walls|windows|population|capital|history|size|shape|price|beauty|culture|people|traditions|food)|(?<y>it['’]s) own)\\b",
    ),
    (m, put) =>
      put(
        m.groups.x ? "x" : "y",
        cap((m.groups.x ?? m.groups.y)!, "its"),
        "enIts",
      ),
  ],
  // This book is my.
  [
    rx(
      "\\b(?:this|that|the|these|those) [a-z]+ (?:is|are|was|were) (?:not |also |all )?(?<p>my|your|her|our|their)(?=\\s*(?:$|[.!?]))",
    ),
    (m, put) =>
      put(
        "p",
        {
          my: "mine",
          your: "yours",
          her: "hers",
          our: "ours",
          their: "theirs",
        }[m.groups.p!.toLowerCase()]!,
        "enMine",
      ),
  ],
  // I gave she the keys. I saw he yesterday.
  [
    rx(
      "\\b(?:gave|give|gives|showed|show|sent|send|asked|helped|help|saw|see|met|meet|invited|called|visited|visit|love|loves|like|likes|loved|liked|bought|told|with|for|from|about|behind|near) (?<p>she|he|they|we)(?= (?:the|an?|my|some|two|yesterday|very much|every|a lot)\\b|\\s*(?:$|[.!?]))",
    ),
    (m, put, s) => {
      const p = m.groups.p!.toLowerCase();
      // "the man I told you about. He …", "with they" but "what we like"
      if (
        /\b(?:than|what|where|how|who|which|that|as) (?:I|you|we|they|he|she) (?:[a-z]+ )?$/iu.test(
          s.slice(0, m.index),
        )
      )
        return;
      put("p", objectOf[p]!, "enObjectPronoun");
    },
  ],
  // This is the book who I told you about.
  [
    rx(
      "\\b(?:the|an?|this|my|these|those) (?:[a-z]+ )?(?:book|film|movie|car|house|city|town|village|song|phone|computer|table|game|job|hotel|museum|story|idea|picture|photo|bag|dress|letter|country|place|street|building|park|train|bus|website|flat|room|bike|river|lake|beach|meal|cake|chair|lamp|shoes|clothes|books|films|songs|things|thing|problem|word|language|subject|programme|program|app) (?<w>who)(?= (?:I|you|we|they|he|she|it|is|are|was|were|has|have|can|will|my|costs?|looks?|shows?|makes?)\\b)",
    ),
    (m, put, s) => {
      // "Tell me about the film. Who …", "I asked in the hotel who was there"
      if (
        /\b(?:ask|asked|know|knew|tell|told|say|said|wonder|see|remember|forgot|guess)\b/iu.test(
          s.slice(0, m.index + 1),
        ) &&
        / who (?:is|was|are|were|has|will|can)\b/iu.test(
          m[0] + s.slice(m.index + m[0].length, m.index + m[0].length + 6),
        )
      )
        return;
      put("w", "that", "enThingRelative");
    },
  ],
  // The house where I grew up in is gone.
  [
    rx(
      "\\b(?:house|city|town|village|place|country|street|flat|apartment|room|hotel|school|area|region) where (?:I|we|he|she|they|you|my [a-z]+|his [a-z]+|her [a-z]+) (?:[a-z]+ )?(?<x>(?<w>grew up|grow up|live|lives|lived|living|work|works|worked|stay|stayed|born|study|studied|sleep|slept) (?:in|at))(?=\\s*(?:$|[.,!?])| (?:is|was|has|had|and)\\b)",
    ),
    (m, put) => put("x", m.groups.w!, "enWhereNoIn"),
  ],
  // I know a girl she speaks five languages.
  [
    rx(
      "\\b(?:know|have|met|had|got) (?:an?|two|one) (?:[a-z]+ )?(?<n>girl|woman|sister|girlfriend|aunt|daughter|mother|boy|man|brother|boyfriend|uncle|son|friend|teacher|neighbour|neighbor|colleague|cousin|student|classmate) (?<p>she|he) (?=(?:is|was) (?:an?|very|from|\\d+|[a-z]+ years|good|nice|tall|married|ill)\\b|has (?:an?|two|three|four|long|short|blue|brown|many)\\b|speaks (?:[a-z]+ languages|very|English|German|French|Spanish)\\b|works (?:in|as|at)\\b|lives (?:in|near|next)\\b|comes from\\b|plays (?:the|in|football|tennis|very)\\b|likes (?:to|playing|music|football)\\b|can [a-z]+ (?:the|very|five|[a-z]+ languages))",
    ),
    (m, put) => {
      const { n, p } = m.groups as { n: string; p: string };
      const she =
        /^(?:girl|woman|sister|girlfriend|aunt|daughter|mother)$/iu.test(n);
      const he = /^(?:boy|man|brother|boyfriend|uncle|son)$/iu.test(n);
      if ((she && /^he$/iu.test(p)) || (he && /^she$/iu.test(p))) return;
      put("p", "who", "enMissingWho");
    },
  ],
  // English is speak all over the world.
  [
    rx(
      `^(?:English|German|French|Spanish|Arabic|Persian|Chinese|Russian|Portuguese|Italian|Turkish) (?:is|was) (?:also |often |mostly )?(?<v>speak|spoke|speaked)(?= (?:all over|by|in|here|there|everywhere|around)\\b)`,
    ),
    (m, put) => put("v", "spoken", "enPassive"),
  ],
  // He is taller as his brother.
  [
    rx(
      `\\b(?:is|am|are|was|were|looks?|seems?|works?|runs?|drives?|costs?|speaks?|sings?|swims?|plays?|cooks?|eats?|sleeps?) (?:much |a bit |a lot |a little |far |even )?(?:${Object.values(
        comparatives,
      )
        .map(([c]) => c)
        .join(
          "|",
        )}|[a-z]+ier|smarter|more [a-z]+|less [a-z]+) (?<p>as) (?=(?:(?:my|your|his|her|our|their) [a-z]+|me|him|us|them|mine|yours|hers|ours|theirs|before|last (?:year|week|time)|\\p{Lu}\\p{Ll}+)\\s*(?:$|[.,!?]))`,
    ),
    (m, put, s) => {
      if (
        /\b(?:as|so|not) (?:much |more )?$/iu.test(
          s.slice(0, m.index + m[0].search(/\p{L}+ as $/u)),
        )
      )
        return;
      if (
        /\bmore [a-z]+ as $/iu.test(m[0]) &&
        /^\p{Lu}/u.test(s.slice(m.index + m[0].length))
      )
        return;
      put("p", "than", "enThan");
    },
  ],
  // You must to stop now.
  [
    rx(
      `\\b(?:I|you|he|she|we|they|it|people|one|${one}) (?:must|mustn['’]t|should|shouldn['’]t|might|may|can(?= [a-z]+ly to)|cannot|can['’]t|couldn['’]t|wouldn['’]t) (?:not |always |also |never |easily |quickly |only |just )?(?<x>to (?<v>[a-z]+))\\b`,
    ),
    (m, put) => {
      if (englishReading(m.groups.v!)?.forms.has("base"))
        put("x", m.groups.v!, "enModalBase");
    },
  ],
  // He cans play the guitar.
  [
    rx(
      `\\b(?:he|she|it|${one}) (?<x>cans|musts|shoulds|mights) (?=(?:not )?[a-z]+)`,
    ),
    (m, put) => put("x", m.groups.x!.slice(0, -1), "enModalBase"),
  ],
  // I am boring in this lesson. I am interesting in history.
  [
    rx(
      "\\b(?:I am|I['’]m|I was|I get|I got|we are|we were|we['’]re|he is|she is|they are|he was|she was|they were) (?:very |so |really |not |always |a bit )?(?:(?<a>boring) (?:in (?:this|the|my|our) (?:lesson|class|course|meeting)|at (?:home|work|school)|with (?:this|the|my)|of (?:this|the|my))|(?<b>interesting) in|(?<c>exciting) (?:about|to (?:see|go|meet|start))|(?<d>tiring) (?:of|after|from)|(?<e>surprising) (?:by|about|to (?:see|hear))|(?<f>disappointing) (?:by|about|with|in)|(?<g>worrying) about (?!the$)|(?<h>annoying) (?:with|about|by)|(?<i>confusing) (?:by|about))\\b",
    ),
    (m, put) => {
      const to: Record<string, string> = {
        a: "bored",
        b: "interested",
        c: "excited",
        d: "tired",
        e: "surprised",
        f: "disappointed",
        h: "annoyed",
        i: "confused",
      };
      for (const g of "abcdefhi") if (m.groups[g]) put(g, to[g]!, "enFeeling");
    },
  ],
  // He is to tired to work.
  [
    rx(
      "\\b(?:is|am|are|was|were|it['’]s|I['’]m|feel|feels|felt|looks?|much|far) (?<p>to) (?=(?:tired|late|early|young|old|small|big|expensive|hot|cold|difficult|hard|easy|far|loud|much|many|fast|busy|heavy|sick|weak|dangerous|high|low|lazy|shy|poor|ill|dark|noisy|strong|short|long|slow|complicated|boring|tight|sweet|salty|spicy)(?:\\s*(?:$|[.,!?])| (?:to|for (?:me|him|her|us|them|you|the|a|my)|now|today|because|and|people|things|cars|noise)\\b))",
    ),
    (m, put) => put("p", "too", "enSoundsAlike"),
  ],
  // Their are three rooms. The children play with there toys.
  [
    rx(
      "(?:^|[,;] |\\b(?:and|but|that|because|think|know|if|when|says|said|so) )(?<p>their|they['’]re) (?=(?:(?:is|was|isn['’]t|wasn['’]t|will be|has been)|(?:are|were|aren['’]t|weren['’]t|have been) (?:a|an|no|not|some|any|many|only|lots|a lot|so many|too many|enough|\\d+|two|three|four|five|six|seven|eight|nine|ten|people|always|also|other|more))\\b)",
    ),
    (m, put) => put("p", cap(m.groups.p!, "there"), "enSoundsAlike"),
  ],
  [
    rx(
      "\\b(?:with|of|in|on|at|for|from|about|to|lost|love|loves|loved|like|sold|visit|visited|bring|brought|clean|cleaned|do|did|use|used|spend|spent|leave|left|see|help|helped|sell|wash|washed|feed|take|took) (?<p>there|they['’]re) (?=(?:new |old |own |little |big |first |favou?rite )?(?:toys?|house|parents?|children|friends?|cars?|own|names?|mother|father|home|jobs?|family|families|clothes|teachers?|money|lives|life|dogs?|cats?|rooms?|school|books?|phones?|homework|brothers?|sisters?|hands|shoes|bags?|country|grandparents|holidays?|wedding|birthday|culture|language|pets?|garden|kids|sons?|daughters?|work|problems?|time)\\b)",
    ),
    (m, put, s) => {
      // "from there home is far": only one reading with a full noun behind it
      if (
        /^(?:home|time|work)\b/iu.test(s.slice(m.index + m[0].length)) &&
        /\b(?:from|to|in|do|like)\b/iu.test(m[0])
      )
        return;
      put("p", "their", "enSoundsAlike");
    },
  ],
  // I will learn you to swim.
  [
    rx(
      `\\b(?:will|can|could|to|would|should|I|you|he|she|we|they|who|did|didn['’]t|has|have|had|${one}) (?<v>learn|learned|learnt|learns) (?:(?:me|you|him|us|them)(?= (?:to [a-z]+|how|English|German|French|Spanish|maths|a lot|the [a-z]+|many|everything|swimming|cooking|some)\\b)|(?:my|his|our|your|their) (?:son|daughter|children|sister|brother|students|friends?)(?= (?:to|how|English|German)\\b)|her(?= (?:to [a-z]+|how|English|German)\\b))`,
    ),
    (m, put) =>
      put(
        "v",
        {
          learn: "teach",
          learns: "teaches",
          learned: "taught",
          learnt: "taught",
        }[m.groups.v!.toLowerCase()]!,
        "enTeach",
      ),
  ],
  // She said me the truth.
  [
    rx(
      `\\b(?:I|you|he|she|we|they|to|who|can|could|will|would|didn['’]t|don['’]t|doesn['’]t|please|has|have|${one}|(?<speaker>\\p{L}{2,})) (?<v>say|says|said) (?:me|him|us|them|you|her)(?= (?:the truth|that|about|something|everything|nothing|a [a-z]+|his|her|my|to [a-z]+|what|where|how|why|if|when|hello|hi|the [a-z]+)\\b|\\s*(?:$|[.!?]))`,
    ),
    (m, put, s) => {
      // A lowercase subject can introduce reported speech. Require a
      // clear indirect object and that-clause before treating it as one.
      if (
        m.groups.speaker &&
        !/^\p{Lu}\p{Ll}+$/u.test(m.groups.speaker) &&
        !(
          / (?:me|him|us|them|her)$/iu.test(m[0]) &&
          /^ that (?:I|you|he|she|we|they|it|the|my|our)\b/iu.test(
            s.slice(m.index + m[0].length),
          )
        )
      )
        return;
      // "He said her name", "as they say you never know"
      if (
        / her$/iu.test(m[0]) &&
        !/^ (?:that|about|the truth|something|to [a-z]+|what|where|how|why)\b/iu.test(
          s.slice(m.index + m[0].length),
        )
      )
        return;
      if (
        / (?:you|them)$/iu.test(m[0]) &&
        !/^ (?:the truth|that|about|something|everything|what|where|how|why|hello)\b/iu.test(
          s.slice(m.index + m[0].length),
        )
      )
        return;
      put(
        "v",
        { say: "tell", says: "tells", said: "told" }[
          m.groups.v!.toLowerCase()
        ]!,
        "enTell",
      );
    },
  ],
  // When I was child, …
  [
    rx(
      "\\b(?:I|he|she) (?:was|am|is) (?:still |only |just )?(?<n>(?:small |little |young |good )?(?:child|teenager|kid|baby|pupil|adult))(?=\\s*(?:$|[.,!?])| (?:and|my|we|when|who|I|in|at)\\b)",
    ),
    (m, put) => put("n", an(m.groups.n!) + " " + m.groups.n!, "enArticleJob"),
  ],
  // It was her eighteen birthday.
  [
    rx(
      "\\b(?:my|your|his|her|their|our|the) (?<n>ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|five|six|seven|eight|nine) (?=birthday\\b)",
    ),
    (m, put) => {
      const n = m.groups.n!.toLowerCase();
      put(
        "n",
        { five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" }[
          n
        ] ?? (/y$/u.test(n) ? n.slice(0, -1) + "ieth" : n + "th"),
        "enOrdinal",
      );
    },
  ],
  // Millions people live there.
  [
    rx(
      "\\b(?<x>millions|thousands|hundreds|dozens|billions) (?=(?:people|things|years|students|tourists|visitors|books|cars|times|children|dollars|euros|houses|animals|trees|men|women|workers|refugees|different|other|young)\\b)",
    ),
    (m, put, s) => {
      // 70 billions people: a number before it takes no -s and no of.
      const exact =
        /(?:\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|a|one)) $/iu.test(
          s.slice(0, m.index),
        );
      put(
        "x",
        exact ? m.groups.x!.slice(0, -1) : m.groups.x! + " of",
        exact ? "enExactMillion" : "enMillionsOf",
      );
    },
  ],
  // Altersangabe als attributives Kompositum vor einem Personenwort.
  [
    rx(
      "\\b(?:am|is|was|['’]m|['’]s) (?<x>(?<n>\\d{1,3}|[a-z]+(?:-[a-z]+)?)[ -]years?[ -]old) (?=(?:woman|man|girl|boy|student|teacher|person|lady|child|doctor|engineer|nurse|housewife|mother|father|pupil|worker)\\b)",
    ),
    (m, put) => {
      const n = m.groups.n!.toLowerCase();
      if (
        !/^\d+$/u.test(n) &&
        !/^(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty(?:-\p{Ll}+)?)$/u.test(
          n,
        )
      )
        return;
      const article = /^(?:8|11$|18$|eight|eleven)/u.test(n) ? "an" : "a";
      put("x", `${article} ${n}-year-old`, "enAgeNoun");
    },
  ],
  // Ein vorhandener Artikel bleibt erhalten; die Altersangabe braucht Bindestriche.
  [
    rx(
      "\\b(?<x>(?<a>a|an) (?<n>\\d{1,3})[ -]years?[ -]old) (?=(?:woman|man|girl|boy|student|teacher|person|lady|child|doctor|engineer|nurse|mother|father|pupil|worker|car|building|tree|vehicle|house|dog|cat)\\b)",
    ),
    (m, put) => {
      const n = m.groups.n!;
      const article = /^(?:8|11$|18$)/u.test(n) ? "an" : "a";
      put("x", article + " " + n + "-year-old", "enAgeNoun");
    },
  ],
  // Yesterday we went to the cinema and see a good film.
  [
    rx(
      `^(?:yesterday|last (?:night|week|weekend|month|year|summer|winter|\\p{Lu}\\p{Ll}+)|[a-z]+ (?:days|weeks|months|years) ago),? (?:I|we|they|he|she|${one}) (?<a>[a-z]+) (?<o>(?:[a-z]+ ){0,6})and (?:then |later |after that )?(?<v>see|go|eat|buy|come|meet|take|watch|visit|drink|play|cook|have|make|get|write|read|find|stay|speak|sleep|swim|talk|listen|dance|clean|walk|wait)\\b(?= (?:an?|the|my|some|to|in|at|home|it|with|our|there|football|tennis|music|for|very|two|three|many)\\b|\\s*[.!])`,
    ),
    (m, put) => {
      const { a, o, v } = m.groups as Record<"a" | "o" | "v", string>;
      const first = englishReading(a);
      if (!first?.forms.has("past") || first.forms.has("base")) return;
      if (
        /\b(?:to (?!the|a|an|my|our|his|her|cinema|school|work|bed|\p{Lu})|can|could|will|would|let|made|help|helped|saw|heard|want|did|didn)\b/iu.test(
          o,
        )
      )
        return;
      // "a swim and walk", "music and dance": a second noun
      if (
        /^(?:walk|talk|swim|dance|play|sleep|drink)$/iu.test(v) &&
        /\b(?:an?|some|the|of|for) (?:[a-z]+ )?$/iu.test(o)
      )
        return;
      put("v", pastOf(v.toLowerCase()), "enPastChain");
    },
  ],
];

export function englishEverydayErrors(
  text: string,
  support: Support,
  known: readonly WritingIssue[],
  /** A second reading of the sentence is as likely as this correction. */
  doubtful: (issue: WritingIssue) => boolean = () => false,
): WritingIssue[] {
  if (text.length > 2400) return [];
  const found: WritingIssue[] = [];
  for (const part of text.matchAll(
    /(?:[^.!?\n\r]|[.!?](?=[\p{L}\d]))+[.!?]*/gu,
  )) {
    const s = part[0].trimStart();
    const at = part.index + part[0].length - s.length;
    // Monday.com is no weekday.
    if (
      s.length > 400 ||
      !/[a-z]/u.test(s) ||
      /\p{L}\.(?:com|org|net)\b/u.test(s)
    )
      continue;
    for (const [pattern, edit] of rules) {
      for (const m of matchesOf(pattern, s) as Iterable<Match>) {
        const changes: WritingIssue[] = [];
        edit(
          m,
          (group, replacement, id) => {
            const range = m.indices.groups[group]!;
            const original = s.slice(range[0], range[1]);
            if (original === replacement) return;
            changes.push({
              start: at + range[0],
              end: at + range[1],
              original,
              replacement,
              ruleId: id,
              message: everydayNote(
                id,
                support,
                replacement.trim(),
                original.trim(),
              ),
            });
          },
          s,
        );
        if (changes.some(doubtful)) continue;
        if (
          changes.some((c) =>
            [...known, ...found].some(
              (k) => k.start < c.end && c.start < k.end,
            ),
          )
        )
          continue;
        found.push(...changes);
      }
    }
  }
  return found;
}
