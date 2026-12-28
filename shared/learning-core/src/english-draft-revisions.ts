import type { Rule } from "./revision-patterns";

// Use the same inflection in a statement, after an inverted modal and
// when moving does out of an embedded question. Restrict verbs to known
// lemmas so final s in words such as pass is never stripped by accident.
const person =
  "(?:mother|father|brother|sister|aunt|uncle|friend|husband|wife|cousin|niece|nephew|daughter|son|child|teacher|neighbour|neighbor|colleague|manager|classmate|grandfather|grandmother|grandson|granddaughter|partner|student|doctor|nurse|driver|boy|girl|man|woman|person|coach|professor|boss|coworker|roommate)";
const habits =
  "arrive bake begin bike bring brush buy call carry catch clean come cook cycle dance deliver drink drive eat feed finish fix fly get go jog learn leave live love make move paint pass pay play practice practise prepare return ride run sell shop sing sleep speak start stay study swim take teach travel try visit wake walk wash watch wear work write";
const verbs =
  habits +
  " answer ask change check close do explain find give have help join lift look meet open pick read repair send show stop talk tell translate turn use wait";

export function thirdPerson(base: string) {
  if (base === "have") return "has";
  if (/[^aeiou]y$/u.test(base)) return base.slice(0, -1) + "ies";
  return base + (/(?:ch|sh|ss|x|go|do)$/u.test(base) ? "es" : "s");
}
const afterModal = new Map(verbs.split(" ").map((v) => [thirdPerson(v), v]));
const forms = (list: string) =>
  new Map(list.split(" ").map((pair) => pair.split(":") as [string, string]));
const perfect = forms(
  "broke:broken spoke:spoken forgot:forgotten saw:seen fell:fallen flew:flown ran:run rode:ridden sang:sung swam:swum grew:grown threw:thrown stole:stolen tore:torn wore:worn rang:rung drew:drawn woke:woken hid:hidden shook:shaken blew:blown froze:frozen",
);
const passive = forms(
  "buy:bought build:built choose:chosen draw:drawn give:given make:made send:sent sell:sold show:shown speak:spoken take:taken teach:taught throw:thrown write:written break:broken bring:brought submit:submitted cancel:cancelled",
);

const regularPassive =
  "deliver complete finish prepare repair paint publish print wash invite sign discuss produce design bake clean check organize organise approve serve fix decorate translate construct announce answer order mail post return collect invent review discover record install distribute replace damage create cook manufacture release receive accept arrange borrow plant pack charge destroy";
for (const base of regularPassive.split(" "))
  passive.set(base, base + (base.endsWith("e") ? "d" : "ed"));

function gerund(base: string) {
  if (/^(?:swim|run|sit|shop|begin|get)$/u.test(base))
    return base + base.at(-1) + "ing";
  return base.replace(/([^e])e$/u, "$1") + "ing";
}

const rx = (source: string) => new RegExp(source, "du");
const habit = habits.replaceAll(" ", "|");
const object =
  "(?:the|an?|this|that|my|your|his|her|its|our|their|some|these|those)";
const languages =
  "(?:English|French|Spanish|German|Italian|Portuguese|Persian|Farsi|Chinese|Japanese|Korean|Turkish|Arabic|Dutch|Russian|Swedish|Polish|Hindi)";
const subjects =
  "(?:math|maths|mathematics|physics|chemistry|biology|history|science|computer science|medicine|law|economics|psychology|art|literature|geography|engineering|architecture|business|programming)";
const studyTopic = new RegExp(`^(?:${languages}|${subjects})(?: |$)`, "u");
const gameOrInstrument =
  /^(?:chess|football|soccer|tennis|basketball|volleyball|golf|music|guitar|piano|games)(?: |$)/u;
const determiner = new RegExp(`^${object} `, "u");
const specializedUse =
  /\b(?:courts?|prosecutors?|criminal|police|attorneys?|charges?|filed|indictments?|banks?|banking|payments?|remittance|debit|credit)\b/iu;
// In "the student shop on campus", shop can still be the head noun.
// In questions the plural of that noun may look like an inflected verb.
const role =
  "(?:student|teacher|manager|coach|doctor|driver|nurse|professor|child|boy|girl)";
const possibleCompound = new RegExp(
  `\\b${role} (?:bike|call|catch|cook|cycle|dance|drink|drive|finish|fly|leave|love|move|paint|pass|pay|play|practice|ride|run|shop|sleep|start|stay|study|swim|travel|visit|walk|wash|watch|wear|work) (?:at|in|on|for|from|to|near|with|by|after|before|during|around) `,
  "u",
);
const possiblePluralSubject = new RegExp(
  `\\b${role} [a-z]+s (?!me |us |them |him |her |you |the |an? |my |our |your |his |their )`,
  "u",
);

export const englishDraftRevisions: Rule[] = [
  [
    rx(
      `^(?:My|Your|Our|His|Her|Their|The) ${person} (?:usually |often |sometimes |always |never )?(${habit})(?= (?:at|in|on|for|from|to|near|with|every|by|the|an?|his|her|our|my|their|this|after|before|during|around) [\\p{L}0-9]| (?:home|here|there|early|late|daily|alone|abroad)(?: |$)|$)`,
    ),
    "singularPresent",
    "One person is the subject. Use the third-person singular form in the present simple.",
    // "The student drive for donations was a success" already has a
    // finite verb. In that construction drive is part of the subject.
    (s, m) =>
      /\b(?:is|are|was|were|has|have|will|can)\b/u.test(m.input) ||
      possibleCompound.test(m.input)
        ? s
        : thirdPerson(s),
    "فاعل یک نفر است. در زمان حال ساده، فعل را به شکل سوم شخص مفرد بنویس.",
  ],
  [
    rx(
      `^(?:Can|Could|Will|Would|Should|Must|May|Might) (?:you|she|he|I|we|they|it|(?:my|your|the|our|their) ${person}) (?:please |not )?([a-z]+)(?= |$)`,
    ),
    "EN_MODAL_BASE",
    "In a question with a modal verb, use the base form of the main verb after the subject.",
    (s, m) =>
      possiblePluralSubject.test(m.input) ||
      /^ (?:be|have|do|go|come|get|take|make|look|work|play|seem|mean|show|use|appear|change|start|begin|end|cost|help|cause)(?: |$)/u.test(
        m.input.slice(m.indices![1]![1]),
      )
        ? s
        : (afterModal.get(s) ?? s),
    "در پرسش با فعل وجهی، بعد از فاعل شکل پایهٔ فعل اصلی را بیاور.",
  ],
  [
    rx(
      `^(?:(?:I|You|We|They) have|(?:He|She|It|(?:My|Your|Our|The|His|Her|Their) ${person}) has) (?:just |already |never |not |recently )?([a-z]+)(?= (?:${object}|me|him|us|you|them|it|in|at|with|to|on|by|out|up|away|again|twice|down|before|here|there|home|back|today|too)(?: |$)|$)`,
    ),
    "EN_PRESENT_PERFECT",
    "Use the past participle after have or has in the present perfect.",
    (s) => perfect.get(s) ?? s,
    "در زمان حال کامل پس از have یا has شکل سوم فعل را بیاور.",
  ],
  [
    // Exclude plural quantifiers ("a few") and coordinated subjects.
    /^There (are|were) an? (?!.*\b(?:and|or)\b)(?:(?:large|small|big|little|good|nice|new|old|empty|beautiful|lovely|great|quiet|busy|popular|interesting|important|local|long|short|red|blue|green|black|white|wooden|cheap) ){0,2}(?:shop|store|market|supermarket|bakery|fountain|playground|mall|gallery|factory|tower|garage|pub|bar|schoolhouse|kindergarten|university|theater|theatre|stadium|beach|gym|mosque|temple|zoo|bookshop|bookstore|pharmacy|bank|café|cafe|restaurant|table|chair|seat|bed|desk|garden|park|pool|library|school|hospital|cinema|museum|church|bridge|river|lake|tree|house|hotel|room|apartment|flat|book|apple|orange|cat|dog|bird|station|bus stop|bus|train|car|bike|girl|boy|man|woman|child|student|letter|message|problem|mistake|error|question|reason|opportunity)(?= (?:in|on|at|under|by|near|next|outside|inside|behind|beside|across|opposite|with|for|about|from|around|between|above|below|down|over|here|there)(?: |$)|$)/du,
    "singularThere",
    "For one person or thing, use there is in the present and there was in the past.",
    (s) => (s === "are" ? "is" : "was"),
    "برای یک شخص یا چیز در زمان حال there is و در گذشته there was بنویس.",
  ],
  [
    /\binterested in (visit)(?= \p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?(?: (?:next (?:week|month|year|summer|winter)|again|soon|someday|this year|in [0-9]{4}))?$)/du,
    "visitGerund",
    "After interested in, use visiting before the name of the place or person.",
    gerund,
    "\u0628\u0639\u062F \u0627\u0632 interested in \u0628\u0631\u0627\u06CC \u0628\u06CC\u0627\u0646 \u062F\u06CC\u062F\u0627\u0631 \u0628\u0627 \u0641\u0631\u062F \u06CC\u0627 \u0628\u0627\u0632\u062F\u06CC\u062F \u0627\u0632 \u0645\u06A9\u0627\u0646\u060C \u067E\u06CC\u0634 \u0627\u0632 \u0646\u0627\u0645 \u0622\u0646 \u0627\u0632 visiting \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646.",
  ],
  [
    // A following object helps distinguish "play chess" from a noun
    // complement such as "play therapy", "work abroad" or "travel".
    rx(
      `\\binterested in (learn|play|speak|study|write|read|buy|take|make|teach|visit|watch|cook|try|join|swim|run|go|move|work|travel|meet|see|dance|walk|listen|start|become|shop|get|begin|drive|build|paint|use|improve|practice|practise)(?= (?:${object}|me|you|him|them|us|it|${languages}|${subjects}|chess|football|soccer|tennis|basketball|volleyball|golf|music|guitar|piano|games|stories|books|novels|poems|songs|movies|films|code|how|more|new|abroad|together|with|at|to|in|for|on)(?: |$)|$)`,
    ),
    "interestedGerund",
    "When the object of interested in is an activity, put the verb in the -ing form.",
    (s, m) => {
      const tail = m.input.slice(m.indices![1]![1] + 1);
      if (!determiner.test(tail)) {
        if (s === "study" && !studyTopic.test(tail)) return s;
        if (s === "play" && !gameOrInstrument.test(tail)) return s;
        if (
          /^(?:work|travel|dance|walk|drive|paint|practice|use|start|shop)$/u.test(
            s,
          )
        )
          return s;
      }
      return gerund(s);
    },
    "اگر بعد از interested in از یک فعل برای بیان فعالیت استفاده می‌کنی، شکل ing آن را بیاور.",
  ],
  [
    /\b(?:arrive|arrives|arrived|arriving) (to) (?:the|an?|my|our|your|their|his|her) (?:train |bus |railway |police |post |new |local )?(?:airport|museum|station|office|hotel|school|university|hospital|bank|bakery|mall|playground|gallery|cinema|theater|theatre|library|park|market|store|shop|restaurant|cafe|café|stadium|beach|port|gate|building|bus stop|stop|house|apartment|flat|destination|meeting|conference|party|concert|wedding|class|gym|church|platform|terminal|venue)(?= (?:an hour (?:early|late)|a minute (?:early|late)|(?:[1-9]\d?|two|three|four|five|ten|fifteen|twenty|thirty) (?:minutes|hours) (?:early|late)|at|in|on|by|near|with|after|before|around|during|for|just|very|too|this|every|last|yesterday|tomorrow|today|early|late|together|safely|finally|and|but|when|without|to)(?: |$)|$)/du,
    "arriveAt",
    "Use arrive at for a specific destination such as a station or a building.",
    () => "at",
    "برای رسیدن به مقصدی مشخص مانند ایستگاه یا یک ساختمان از arrive at استفاده کن.",
  ],
  [
    rx(
      `\\b(?:speak(?:s)?(?: ${languages})?|spoke(?: ${languages})?|sing|sings|sang|dance|dances|danced|write|writes|wrote|read|reads|run|runs|ran|drive|drives|drove|swim|swims|swam|play(?:s|ed)?(?: (?:(?:the )?(?:piano|guitar|violin)|football|soccer|tennis|chess))?) (?:very |really |so |quite )?(good|beautiful|graceful|clear|careful|fluent|quick|quiet|bad|perfect|nice)(?= (?:today|yesterday|now|here|there|together|at|in|on|with|during)(?: |$)|$)`,
    ),
    "mannerAdverb",
    "Use an adverb to describe how someone performs the action. The adverb for good is well.",
    (s, m) => {
      if (
        s === "clear" &&
        /\b(?:run|runs|ran) (?:very |really |so |quite )?clear\b/u.test(m.input)
      )
        return s;
      return s === "good" ? "well" : s + "ly";
    },
    "برای بیان چگونگی انجام کار از قید استفاده کن. قیدِ good می‌شود well.",
  ],
  [
    /\b(?:am|is|are|was|were|looks?|seems?) (?:much |even |far )?(more (?:taller|wider|narrower|shorter|longer|older|younger|smaller|bigger|larger|faster|slower|higher|lower|quicker|cheaper|harder|easier|better|worse|stronger|weaker|lighter|heavier|closer|colder|warmer|hotter|brighter|cleaner|safer|happier|friendlier|busier|thinner|thicker|deeper|richer|poorer|simpler|quieter|newer|nicer|smarter|prettier|further|farther))(?= than )/du,
    "EN_DOUBLE_COMPARATIVE",
    "This adjective is already comparative. Leave out more before it.",
    (s) => s.slice(5),
    "این صفت خودش به شکل مقایسه‌ای آمده است. پیش از آن نیازی به more نیست.",
  ],
  [
    rx(
      `\\b(?:know|knows|wonder|wonders|ask|asked|[Tt]ell me|[Tt]ell us) (?:where|when|what time|what|how|why) (does ((?:(?:my|your|our|his|her|their|the) ${person}|he|she)) (${habit}|do))(?= (?:at|in|on|for|from|to|near|with|every|by|the|an?|his|her|our|their|home|here|there|now|today)(?: |$)|$)`,
    ),
    "indirectPersonal",
    "In the embedded question, put the subject first. Remove does and give the main verb its singular ending.",
    (_, m) => m[2] + " " + thirdPerson(m[3]!),
    "در پرسش غیرمستقیم ابتدا فاعل را بیاور، does را حذف کن و فعل اصلی را به شکل سوم شخص مفرد بنویس.",
  ],
  [
    /\b(?:give|gave|gives|given|receive|received|receives|share|shared|offered|offer|need|needs|needed|want|wanted|found|got|learned|provided|told|asked for|sent) (?:me |us |them |him |her |you )?(?:two|three|four|five|six|seven|eight|nine|ten|several|[2-9]|[1-9]\d+) (?:(?:useful|important|helpful|good|great|valuable|interesting|practical|new|different|essential|relevant|detailed|clear|simple|bad|excellent|key|small|reliable|personal|extra|additional|necessary|specific|accurate|short|critical|crucial|basic) )?(advices|informations)(?= (?:about|on|for|from|online|here|there|recently|already|again|earlier|directly|today|yesterday|last|this|before|during|at|in|to|with|that|and)(?: |$)|$)/du,
    "countMass",
    "To keep the number, count pieces of advice or information. Leave the noun after of singular.",
    (s, m) =>
      specializedUse.test(m.input) ? s : "pieces of " + s.slice(0, -1),
    "برای حفظ تعداد، عبارت pieces of را پیش از advice یا information بیاور و خود اسم را جمع نبند.",
  ],
  [
    /^(?:The|My|Your|Our|This|That|Their|His|Her|A(?! number )) (?:list|price|cost|size|weight|quality|value|colour|color|height|length|name|shape|amount|number|result|purpose|importance|availability|location|description|history|design|main cause) of (?:(?:my|your|his|her|our|their|these|those|the|all|both|two|three) )?(?:[a-z]{3,} )?[a-z]+s (are|were|have)(?= [a-zA-Z0-9])/du,
    "singularHead",
    "Match the verb to the singular head before of, not to the plural noun after it.",
    (s) => (s === "have" ? "has" : s === "were" ? "was" : "is"),
    "فعل را با هستهٔ مفردِ پیش از of هماهنگ کن، نه با اسم جمعی که بعد از آن آمده است.",
  ],
  [
    /^(?:The|A|An|My|Your|Our|This|That|These|Those|Their|His|Her) (?:[a-z]{2,} )?(?:[a-z]{3,}) (?:is|are|was|were) (?:already |just |not |recently )?([a-z]+)(?= (?:by|in|on|at|with|for|from|to|last|this|every|during|before|after|yesterday|today|online|here|there|again|recently|twice)(?: |$)|$)/du,
    "simplePassive",
    "For a passive action, follow the form of be with the past participle.",
    (s, m) => {
      // In "The next step is repair", repair can name a task.
      if (
        /\b(?:step|stage|phase|option|assignment|task|subject|job|goal|solution|requirement|priority|concern|issue|topic|focus|specialty|speciality|hobby|choice|problem|answer|plan|alternative|remedy|method|preference|skill|field|role|reason|strategy|purpose|responsibility|duty) (?:is|are|was|were)\b/u.test(
          m.input,
        )
      )
        return s;
      // Clean and complete can already be adjectives. Require an agent,
      // and distinguish "by a cleaner" from deadlines like "by noon".
      if (
        /^(?:clean|complete)$/u.test(s) &&
        !/^ by (?:(?:a|an|the|our|my|his|her|their) (?:professional|cleaners?|workers?|staff|team|students?|teacher|manager|company|crew|service|committee|experts?)|me|you|him|us|them)$/u.test(
          m.input.slice(m.indices![1]![1]),
        )
      )
        return s;
      return passive.get(s) ?? s;
    },
    "برای بیان عمل به صورت مجهول، پس از فعل be شکل سوم فعل اصلی را بیاور.",
  ],
  [
    rx(
      `^(?:The|A|An|My|Your|Our|This|That|Their|His|Her) (?:young |old |new )?${person} (which) (?=(?:is|was|has|can|will|lives|works|speaks|sings|teaches|studies|drives|runs|walks|plays|sits|stands|called|helped|came|gave|wrote|sent|met|knows|wears|owns|reads|visits|likes|looks|takes|sells|loves|makes|needs|comes|moved) )`,
    ),
    "personalRelative",
    "Use who as the subject of a relative clause describing a person.",
    () => "who",
    "وقتی فاعل جملهٔ موصولی یک شخص است، برای اشاره به او از who استفاده کن.",
  ],
];
