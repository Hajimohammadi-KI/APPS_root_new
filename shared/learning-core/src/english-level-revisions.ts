import type { Rule } from "./revision-patterns";

// Only finite, complete clauses enter this advisory scan. No answer key,
// level choice or meaning-dependent tense is inferred from a near match.
const be = (s: string) =>
  s === "I" ? "am" : s === "He" || s === "She" ? "is" : "are";
const continuous = (s: string) => s + " " + be(s);
const perfect = (s: string) => s + " " + (be(s) === "is" ? "has" : "have");
const subject = "(?:I|You|He|She|We|They)";
const time =
  "(?:noon|midnight|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|yesterday|this morning|last (?:week|month|year)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: o['’]clock)?|(?:19|20)[0-9]{2})";

// Questions have their own scan. Preserve apostrophe style and do not infer
// agreement across a quoted question or a tag on a subordinate clause.
export const levelEnglishQuestions: readonly Rule[] = [
  [
    /^(?:Can|Could|Will|Would) you (?:help|call|meet|join|visit) (we|I)(?: tomorrow| today| here)?$/du,
    "objectRequest",
    "Use the object pronoun after this verb.",
    (v) => (v === "we" ? "us" : "me"),
    "بعد از فعلِ درخواست، ضمیر مفعولی بیاور.",
  ],
  // Keep the learner's straight or curly apostrophe, including the single n in can't.
  [
    /^(?:He|She) can (?:swim|drive|sing|dance), (doesn['’]t) (?:he|she)$/du,
    "modalTag",
    "Repeat the modal in the question tag.",
    (v, m) =>
      m.input.toLowerCase().endsWith(" " + m.input.split(" ")[0]!.toLowerCase())
        ? "ca" + v.slice(-3)
        : v,
    "در پرسش کوتاه هم همان فعل وجهی را بیاور.",
  ],
  [
    /^You(?: are|['’]re) (?:ready|here|tired|busy|sure), (isn['’]t it)$/du,
    "youTag",
    "Match the auxiliary and pronoun to you are.",
    (v) => "aren" + v.slice(3, 5) + " you",
    "برای you are در اینجا پرسش کوتاه aren’t you را به کار ببر.",
  ],
];

export const levelEnglish: readonly Rule[] = [
  // Retain the past reading rather than converting it to an obligation.
  // A conflicting time expression or a different object stays unresolved.
  [
    /^(?:He|She|They|We|I|You) must (forgot)(?: (?:the|his|her|my|our|their|your) (?:keys|bag|name|appointment|ticket|address|phone))?(?: yesterday| last (?:week|night))?$/du,
    "forgottenPast",
    "For a deduction about a past event use must have and the past participle.",
    () => "have forgotten",
    "برای حدس دربارهٔ یک اتفاق گذشته، پس از must از have و شکل سوم فعل استفاده کن.",
  ],
  // A modal licenses a bare infinitive only in this direct obligation frame.
  [
    /^(?:I|You|He|She|They|We) must (to (?:wear|carry|bring|take)) (?:a|your|my|the) (?:helmet|bag|ticket|passport|coat)$/du,
    "obligationBase",
    "Use the base verb directly after must.",
    (v) => v.slice(3),
    "فعل اصلی را بعد از must به شکل ساده بیاور.",
  ],
  // A2. A complete activity and its time cue exclude noun modifiers such
  // as "the playing field". Do not add be to a present participle in a list.
  [
    new RegExp(
      "^(" +
        subject +
        ") (?:playing (?:football|tennis|basketball)|studying(?: English| German)?|working|cooking|reading|waiting|eating) (?:now|right now|at the moment)$",
      "du",
    ),
    "progressNow",
    "Use be with the -ing form for an activity in progress.",
    continuous,
    "برای کاری که در حال انجام است، پیش از فعل ing شکل مناسب be را بیاور.",
  ],
  [
    new RegExp(
      "^(" +
        subject +
        ") going to (?:travel|study|work|leave|move|call|swim|cook|help)(?: in [A-Z][a-z]+| tomorrow| today| next (?:week|month|year))?$",
      "du",
    ),
    "plannedFuture",
    "The plan with going to needs a form of be.",
    continuous,
    "برای بیان برنامه با going to فعل be را متناسب با فاعل صرف کن.",
  ],
  [
    /^(?:I|You|We|They|He|She) (goed|buyed) (?:home|to (?:work|school|the park)|(?:a|the|my) (?:new )?(?:book|phone|bike|ticket|car|bag))(?: yesterday| last week)?$/du,
    "pastIrregular",
    "Use the irregular past form of this verb.",
    (v) => (v === "goed" ? "went" : "bought"),
    "برای گذشتهٔ این فعل بی‌قاعده از شکل گذشتهٔ مخصوص آن استفاده کن.",
  ],
  [
    /^(?:Please |Please, )(?:call|help|tell|visit|meet|join) (I|we)(?: later| now| tomorrow| here)?$/du,
    "imperativeObject",
    "An imperative takes an object pronoun here.",
    (v) => (v === "I" ? "me" : "us"),
    "این ضمیر مفعولِ جملهٔ امری است.",
  ],
  [
    /^(?:This|That|It) is the (most (?:cheapest|easiest|fastest|smallest|tallest|shortest|longest|oldest|youngest)) (?:hotel|route|train|bus|house|exercise|person|room|option|way|building)(?: here| in town| in the city)?$/du,
    "oneSuperlative",
    "The adjective already has the superlative ending.",
    (v) => v.slice(5),
    "صفت با پسوند est عالی شده است و دیگر به most نیاز ندارد.",
  ],
  // B1. Keep since with a starting point and for with a duration. A complete
  // time expression is required, so since meaning because remains untouched.
  [
    new RegExp(
      "^((?:I|You|We|They) (?:live|work|study)|(?:He|She) (?:lives|works|studies)) (?:here|there|in [A-Z][a-z]+) since " +
        time +
        "$",
      "du",
    ),
    "durationSince",
    "Use the present perfect for a situation continuing from this starting point.",
    (v) => {
      const [who, verb] = v.split(" ");
      return (
        perfect(who!) +
        " " +
        (verb!.startsWith("liv")
          ? "lived"
          : verb!.startsWith("work")
            ? "worked"
            : "studied")
      );
    },
    "برای وضعیتی که از یک زمان مشخص تا حالا ادامه دارد، حال کامل به کار ببر.",
  ],
  [
    /^(?:The|This|That|My|Your) (?:room|box|bag|house|text|answer|question|exercise|road|car|table|explanation|plan) (?:is|was) (enough (?:big|small|large|wide|clear|clean|fast|easy|strong|long|short|good|warm|cold))$/du,
    "enoughAfter",
    "Put enough after the adjective.",
    (v) => v.slice(7) + " enough",
    "وقتی enough صفت را توصیف می‌کند، بعد از آن می‌آید.",
  ],
  [
    /^(?:The|This|That) (?:book|film|movie|article|story|report) (who) (?:I|we|you|they) (?:read|watched|saw|bought|wrote) (?:was|is) (?:long|short|interesting|boring|useful|good)$/du,
    "relativeThing",
    "Use a relative pronoun for a thing, such as that.",
    () => "that",
    "برای اشاره به شیء در جملهٔ موصولی می‌توانی از that استفاده کنی.",
  ],
  // B2. Require an overt temporal frame or the conditional auxiliary chain.
  // Do not change past-tense narratives or turn an ongoing plan into a fact.
  [
    /^(?:This time tomorrow|At (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}) tomorrow),? (?:I|you|he|she|we|they) (will) (?:travell?ing|sleeping|working|studying|waiting|flying|driving|writing)(?: at home| in [A-Z][a-z]+| to [A-Z][a-z]+)?$/du,
    "futureProgress",
    "Use will be before the -ing form.",
    () => "will be",
    "در آیندهٔ استمراری پیش از فعل ing از will be استفاده کن.",
  ],
  [
    new RegExp(
      "^((?:I am|You are|We are|They are|She is|He is)) (?:working|studying|waiting|living|teaching)(?: here| there| at home| in [A-Z][a-z]+)? since " +
        time +
        "$",
      "du",
    ),
    "continuingProgress",
    "Use have or has been for an ongoing action that began at this time.",
    (v) => perfect(v.split(" ")[0]!) + " been",
    "برای کاری که از آن زمان شروع شده و ادامه دارد، پیش از فعل ing از have been یا has been استفاده کن.",
  ],
  [
    /^If (?:I|we|you|she|he|they) had (?:known|asked|called|waited|arrived earlier), (?:I|we|you|she|he|they) would have (help|call|ask|visit|join|contact|invite) (?:you|us|them|him|her|me)$/du,
    "conditionalParticiple",
    "Use the past participle after would have.",
    (v) => v + (v.endsWith("e") ? "d" : "ed"),
    "بعد از would have شکل سوم فعل را بیاور.",
  ],
  [
    /^(?:I|You|We|They|He|She) (must) (?:left (?:early|already)|gone (?:home|away)|forgotten (?:the time|my name)|missed the (?:bus|train))$/du,
    "pastInference",
    "Use must have for this inference about the past.",
    () => "must have",
    "برای نتیجه‌گیری دربارهٔ گذشته از must have و شکل سوم فعل استفاده کن.",
  ],
  [
    /^(?:This|That|The) (?:route|way|option|road|plan|book|exercise) (?:is|was) (very) (?:shorter|longer|easier|better|cheaper|faster|worse)(?: than (?:mine|yours|the other one))?$/du,
    "degreeComparative",
    "To strengthen a comparative, try much.",
    () => "much",
    "برای تأکید روی صفت تفضیلی می‌توانی از much استفاده کنی.",
  ],
  // C1. Remove only the resumed pronoun, preserving the subject, voice and
  // particles in the relative clause. The order of ordinary commands stays intact.
  [
    /^What (?:(?:I|you|we|they) (?:need|want)|(?:she|he) (?:needs|wants)) (it is) (?:practice|time|help|a break|a rest|a holiday|more time|a clear answer)$/du,
    "cleftResumption",
    "The what-clause is already the subject of is.",
    () => "is",
    "بخش آغازشده با What خودش فاعل است و به it نیازی ندارد.",
  ],
  [
    /^This is the (?:method|report|source|study|model|evidence) (?:which|that) (?:I|we|they|you) (?:relied|based (?:our|my|their|your) decision) (on it)$/du,
    "relativeResumption",
    "The relative pronoun already provides the object of on.",
    () => "on",
    "ضمیر موصولی نقش متمم on را دارد. it را تکرار نکن.",
  ],
  [
    /^(?:Turn|Put|Take|Pick) ((?:down|up|off|on|away) (?:it|them))$/du,
    "particleObject",
    "Place the pronoun before this separable particle.",
    (v) => v.split(" ").reverse().join(" "),
    "در این فعل عبارتی ضمیر مفعولی را قبل از بخش جداشدنی بگذار.",
  ],
  [
    /^(?:He|She|They|We|I) (?:denied|admitted to) ((?:to )?(?:take|make|break|copy|use|open)) (?:the|a|an) (?:files?|money|mistake|error|window|data|document|door)$/du,
    "reportGerund",
    "Use the -ing form after denied or admitted to.",
    (v, m) =>
      m.input.includes(" denied ") !== v.startsWith("to ")
        ? v
        : v.replace(/^to /u, "").replace(/e$/u, "") + "ing",
    "بعد از denied یا admitted to از شکل ing فعل استفاده کن.",
  ],
  [
    /^In (?:19|20)\d{2}, (?:the (?:team|study|authors|researchers|group|committee)|we|they) ((?:has|have) (?:reported|published|demonstrated|identified|observed|found|analysed|analyzed)) (?:the (?:results|findings|data|report)|a (?:clear |large |significant )?(?:effect|change|difference|trend))$/du,
    "datedStudy",
    "For a completed event dated to one year, use the simple past.",
    (v) => v.slice(v.indexOf(" ") + 1),
    "برای گزارش رویداد پایان‌یافته در یک سال مشخص از گذشتهٔ ساده استفاده کن.",
  ],
  // C2. Preserve parenthetical material and repair the main clause, not the closest noun.
  [
    /^The (?:report|model|proposal|article|study|plan), (?:published (?:yesterday|last (?:week|month|year))|trained on (?:multilingual|historical) data|released yesterday), (it (?:surprised|performed|caused|sparked|attracted)) (?:many readers|consistently|a debate|criticism|attention|well|a discussion)$/du,
    "parentheticalSubject",
    "The noun before the parenthetical phrase already supplies the subject.",
    (v) => v.slice(3),
    "اسم پیش از عبارت میان دو ویرگول فاعل جمله است. it اضافی است.",
  ],
  [
    /^Only then (the (?:implications|reasons|consequences|costs|risks|effects|problem|impact) became) (?:clear|obvious|apparent|visible)$/du,
    "restrictiveFront",
    "After initial only then, use did before the subject and the base verb.",
    (v) => "did " + v.slice(0, -7) + " become",
    "بعد از Only then در آغاز جمله، did را پیش از فاعل بگذار و از فعل ساده استفاده کن.",
  ],
  [
    /^The (?:plan|idea|proposal|result|outcome|method|approach) was (?:good|promising|attractive|useful|interesting|practical)(, however) it was (?:inconclusive|costly|expensive|unreliable|impractical|slow|limited)$/du,
    "howeverLink",
    "Separate these clauses and follow the linking adverb with a comma.",
    () => "; however,",
    "این دو جملهٔ مستقل را با نقطه‌ویرگول جدا کن و پس از however ویرگول بیاور.",
  ],
  [
    /^(?:Yesterday|Last (?:week|month|year)) (?:the team|we|they|I) (finish|choose|start|complete) (?:the (?:analysis|study|project|review)|a (?:topic|date|method|venue)) and (?:sended|writed|sent|wrote) the (?:report|summary|invitation|letter|email)$/du,
    "parallelPast",
    "Keep both actions in the completed past time frame.",
    (v) => (v === "choose" ? "chose" : v + (v.endsWith("e") ? "d" : "ed")),
    "هر دو کار در بازهٔ زمانی گذشته رخ داده‌اند. فعل اول را هم به گذشته ببر.",
  ],
  [
    /^(?:Yesterday|Last (?:week|month|year)) (?:the team|we|they|I) (?:finish(?:ed)?|choose|chose|start(?:ed)?|completed?) (?:the (?:analysis|study|project|review)|a (?:topic|date|method|venue)) and (sended|writed) the (?:report|summary|invitation|letter|email)$/du,
    "parallelIrregular",
    "The second past form is irregular.",
    (v) => (v === "sended" ? "sent" : "wrote"),
    "فعل دوم گذشتهٔ بی‌قاعده دارد.",
  ],
  [
    /^Although the (?:study|project|trial|sample) was (?:small|short|limited), its (?:method|design|purpose|scope), which (were) (?:transparent|simple|clear|unusual), (?:convinced|impressed|surprised) the (?:reviewers|team|editors|researchers)$/du,
    "relativeHead",
    "The relative clause refers to the singular noun immediately before it.",
    () => "was",
    "مرجع which در این جمله یک اسم مفرد است.",
  ],
];
