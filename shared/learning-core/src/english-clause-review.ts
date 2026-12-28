import type { WritingIssue } from "./writing-rules";

const list = (words: string) => new Set(words.split(" "));
const adverbs = list(
  "already also always currently often sometimes usually rarely frequently occasionally ever never not still just recently finally previously eventually probably certainly regularly normally really clearly actually only first",
);
const determiners = list(
  "the a an my your his her our their this that these those each every",
);
const modifiers = list(
  "first final current main local proposed previous original new updated latest annual monthly weekly daily additional other online written revised last next second third recent old initial small large little technical academic financial research project sales",
);
const singular = list(
  "report result invoice application policy plan program programme proposal form document file contract survey agreement request order payment deadline course project package shipment schedule meeting class lesson review study requirement price cost number amount quality rate size list total summary problem issue system website device product email message letter article paper book assessment presentation exam test service change rule figure graph chart table estimate budget decision analysis address process procedure model method solution office school library branch building parcel museum shop store machine computer phone bike car bus train lift camera repair instruction key room station ticket window appointment",
);
const people = list(
  "student professor lecturer instructor teacher supervisor director reviewer manager employee applicant editor author candidate researcher scientist customer client supplier worker colleague assistant consultant analyst officer accountant doctor patient nurse engineer designer developer cashier driver passenger parent visitor participant speaker journalist writer reader owner resident user administrator coordinator employer landlord mechanic courier son daughter mother father brother sister guest tutor neighbor neighbour host",
);
// Collective subjects may take either number in British English.
const collective = list(
  "company team department group staff family government committee class",
);
const plurals = new Map<string, string>();
function inflect(base: string) {
  if (base === "have") return "has";
  if (/[^aeiou]y$/u.test(base)) return base.slice(0, -1) + "ies";
  return base + (/(?:sh|ch|ss|x|z|go|do|bus)$/u.test(base) ? "es" : "s");
}
for (const head of [...singular, ...people])
  plurals.set(head === "analysis" ? "analyses" : inflect(head), head);
for (const name of ["headphones", "glasses", "scissors", "trousers"])
  plurals.set(name, name);
const missingPlural = list("headphones glasses scissors trousers");
const verbs = list(
  "agree approve appear ask arrive attend begin believe bring call cause change charge check close compare complete confirm consider contain continue cost create decide decline deliver depend describe discuss end enjoy enter expect explain fail find finish follow forget get give go happen have help hope improve include increase indicate involve keep know learn leave live look make mean meet move need offer open pay plan prefer prepare present provide publish reach read receive recommend reduce remain report request require respond return review rise run say see seem sell send share show sign speak start stay study submit suggest support take teach tell think travel try understand use visit wait want work write",
);
const forms = new Map(
  [
    ...verbs,
    "pick",
    "ride",
    "lock",
    "fix",
    "pass",
    "cancel",
    "remember",
    "weigh",
    "stop",
  ].map((base) => [inflect(base), base]),
);
const participles = new Map<string, string>(),
  past = new Map<string, string>();
const perfectBase = new Map<string, string>();
for (const row of "be:was:been begin:began:begun break:broke:broken choose:chose:chosen come:came:come do:did:done draw:drew:drawn drive:drove:driven drink:drank:drunk eat:ate:eaten fall:fell:fallen forget:forgot:forgotten give:gave:given go:went:gone grow:grew:grown know:knew:known ride:rode:ridden rise:rose:risen run:ran:run see:saw:seen speak:spoke:spoken take:took:taken throw:threw:thrown wear:wore:worn write:wrote:written".split(
  " ",
)) {
  const [base, preterite, part] = row.split(":") as [string, string, string];
  if (preterite !== "was") participles.set(preterite, part);
  if (preterite !== "saw") past.set(preterite, base);
  perfectBase.set(base, part);
}
for (const pair of "understood:understand thought:think felt:feel kept:keep told:tell chose:choose knew:know spent:spend lost:lose bought:buy left:leave met:meet heard:hear had:have came:come took:take caught:catch forgot:forget made:make found:find paid:pay held:hold read:read".split(
  " ",
)) {
  const [form, base] = pair.split(":") as [string, string];
  past.set(form, base);
  if (!perfectBase.has(base)) perfectBase.set(base, form);
}
const passive = new Map<string, string>();
for (const pair of "send:sent give:given write:written take:taken choose:chosen build:built sell:sold make:made show:shown pay:paid bring:brought teach:taught find:found submit:submitted plan:planned".split(
  " ",
)) {
  const [base, part] = pair.split(":") as [string, string];
  passive.set(base, part);
  if (!participles.has(part)) past.set(part, base);
}
for (const base of "accept approve arrange assign attach change charge check confirm create deliver discuss distribute evaluate explain finish identify improve include inform install invite issue need offer order organize organise prepare present process provide publish receive recommend record reduce reject replace request require review return schedule share sign update use verify lock fix join".split(
  " ",
)) {
  const part = /[^aeiou]y$/u.test(base)
    ? base.slice(0, -1) + "ied"
    : base.endsWith("e")
      ? base + "d"
      : base + "ed";
  passive.set(base, part);
  past.set(part, base);
}
for (const base of [
  "respond",
  "arrive",
  "agree",
  "start",
  "attend",
  "work",
  "increase",
  "decide",
  "visit",
  "want",
  "expect",
  "answer",
  "call",
  "ask",
  "wait",
])
  past.set(base + (base.endsWith("e") ? "d" : "ed"), base);
past.set("stopped", "stop");
passive.set("cancel", "cancelled");

// Use the very paradigm that powers the single-verb edit when a past
// condition makes the time of the result ambiguous. Reversing the perfect
// table also covers written, chosen and other distinct participles.
const partToBase = new Map(
  [...perfectBase].map(([base, part]) => [part, base] as const),
);
export function conditionalForms(word: string) {
  // Read is already a base form. Found, felt and saw are also verbs in
  // their own right. Never turn starting a company into finding one.
  if (/^(?:found|felt|saw|read|had|was|were|did)$/u.test(word)) return;
  const base = past.get(word) ?? partToBase.get(word);
  if (!base || base === word) return;
  return [base, perfectBase.get(base) ?? passive.get(base) ?? word] as const;
}

const requests = list(
  // In a request, watering a plant is an action just like opening a door.
  "send close open check wait help show give take tell drive bring share confirm call explain move repeat sign pass read keep look turn join change leave fill return pay book water",
);
const notes = {
  // Distinguish the population noun from the statistic it qualifies.
  // One can need a plural ending while the other takes a singular verb.
  clausePopulation: [
    "Use a plural noun for the people or things being counted.",
    "وقتی افراد یا چیزها را می‌شماری، اسم آن‌ها را جمع بیاور.",
  ],
  clauseGrowth: [
    "Use the noun growth after the adjective. Grow is the verb.",
    "بعد از صفت، اسم growth را بیاور. grow فعل است.",
  ],
  // Explain which part of the verb frame determines the complement,
  // so a learner can transfer the pattern to a different object.
  clauseCausative: [
    "After make or let and the person doing the action, use the base verb without to.",
    "پس از make یا let و شخص انجام‌دهندهٔ کار، فعل را به شکل پایه و بدون to بیاور.",
  ],
  clauseStop: [
    "When stop means ending an activity, use the -ing form of that activity.",
    "وقتی stop به معنی پایان دادن به کاری است، فعل آن کار را با ing بیاور.",
  ],
  clauseDepend: [
    "Use depend on to introduce the person or thing that determines the outcome.",
    "برای بیان وابستگی به شخص یا چیزی از depend on استفاده کن.",
  ],
  clauseDirectObject: [
    "As verbs, affect and influence take a direct object without on.",
    "بعد از فعل affect یا influence مفعول را بدون on بیاور.",
  ],
  clauseAgree: [
    "Agree is a verb. Use it without a form of be.",
    "agree فعل است و نیازی به فعل be ندارد.",
  ],
  clauseProgressive: [
    "For an action in progress, follow be with the -ing form of the verb.",
    "برای بیان کاری که در حال انجام است، پس از be فعل را با ing بیاور.",
  ],
  clauseDemonstrative: [
    "Use these before this plural noun.",
    "پیش از این اسم جمع از these استفاده کن.",
  ],
  clauseModifier: [
    "An adjective does not take a plural ending before a plural noun.",
    "صفت پیش از اسم جمع نشانهٔ جمع نمی‌گیرد.",
  ],
  clauseFuture: [
    "Use will be going to before an infinitive, or simply will and the base verb.",
    "پیش از مصدر از will be going to استفاده کن یا فعل را به شکل پایه پس از will بیاور.",
  ],
  clauseThere: [
    "Match the verb after there to the number of the noun that follows it.",
    "فعل بعد از there را با اسم بعد از آن از نظر مفرد و جمع هماهنگ کن.",
  ],
  // Cover both question frames without changing how statements with a noun mind are read.
  clauseMind: [
    "Use the -ing form after ‘would you mind’ or ‘do you mind’ when making a request.",
    "در درخواست مؤدبانه پس از would you mind یا do you mind، فعل را با پسوند ing بیاور.",
  ],
  clausePast: [
    "Use the simple past to describe this completed event.",
    "برای این رویداد که در زمان مشخصی در گذشته رخ داده، گذشتهٔ ساده را به کار ببر.",
  ],
  clauseInfinitive: [
    "Use the base form of the verb in this infinitive.",
    "اینجا فعل را به شکل پایهٔ مصدر بنویس.",
  ],
  clauseBare: [
    "This verb takes a bare infinitive. Leave out to before the main verb.",
    "اینجا از شکل پایهٔ فعل اصلی بدون to استفاده کن.",
  ],
  clauseAgreement: [
    "Match the verb to the subject of this clause. A word between the subject and verb does not change the subject's number.",
    "فعل این بخش را با فاعل خودش هماهنگ کن. واژه‌های میان فاعل و فعل شمار فاعل را تغییر نمی‌دهند.",
  ],
  clauseBase: [
    "Use the base form of the verb after an auxiliary such as did, can or will.",
    "بعد از فعل کمکی مانند did یا can یا will شکل پایهٔ فعل اصلی را بیاور.",
  ],
  clausePerfect: [
    "In a perfect tense, use the past participle after have, has or had.",
    "در زمان کامل، پس از have یا has یا had شکل سوم فعل می‌آید.",
  ],
  clausePassive: [
    "For a passive action use a past participle after be, been, was or were.",
    "برای بیان یک عمل به صورت مجهول، پس از فعل be یا صورت‌های آن شکل سوم فعل را بنویس.",
  ],
  clauseArticle: [
    "Choose a or an by the first sound of the next word, even if it is an adjective.",
    "برای انتخاب a یا an به صدای آغازین واژهٔ بعدی توجه کن، حتی اگر آن واژه صفت باشد.",
  ],
} as const;
type Key = keyof typeof notes;
const consonant = list(
  // Common work and travel nouns have an unambiguous initial consonant.
  "job ticket train journey trip form book car room bus flight letter problem meeting school professor website webpage workshop specialist declaration supervisor university lecture conference candidate researcher professional policy program programme proposal graduate project report reviewer manager network temporary permanent closed brief general student teacher technical current business potential public published significant major previous large written revised new recent separate local short final clear detailed formal full small practical successful useful unique user one weekly monthly timely specific recorded first completed signed European",
);
const vowel = list(
  "educator educational educated engaging enjoyable alternative artist exhibition outline engineer engineering eligible election elected active affordable efficient innovative environmental independent administrator organisation organization opportunity online account external employer undergraduate identical example application academic electronic entrance agreement office urgent initial original individual administrative advanced additional amended annual accurate available average approved attached appropriate automated early effective estimated existing experienced earlier essential international internal incorrect improved immediate official outstanding updated unusual unexpected unsuccessful incomplete important expensive excellent estimate interview invoice appointment employee accountant analyst applicant assistant author editor explanation event issue email error order article",
);
const link = list(
  "although though because before after when whenever while unless until whereas as since if once whether then but so",
);
const modal = list(
  "can could cannot can't couldn't should shouldn't will won't would wouldn't shall must mustn't may might",
);
const companions = list("and or nor");
const pronoun = list("i he she it we they you");
const pluralPronoun = list("we they you");
const passiveTail = list(
  "by on at in from after before during last next tomorrow yesterday today online recently already without when with to for because until unless although while and but if",
);
const verbTail = list(
  "a an the this these that those his her their my our your more less every us them me him you it new further additional another all several some two three four five no any at to in from for on with after before until unless because when while as if about than by into without how why what whether early late well here there today yesterday tomorrow online work changes money time feedback help support",
);
const boundary = /^[,;.!?]$/u;
// In a noun list, even the comma immediately before "and" does not
// establish a clause. Require a predicate in the preceding conjunct.
// These verbs and adjectives can open a clause without that.
const opensClause =
  /^(?:admit|agree|assume|believe|bet|claim|deny|doubt|expect|fear|feel|felt|find|forget|found|guess|hear|heard|hope|imagine|knew|know|known|learn|learned|mean|meant|notice|noticed|promise|realize|realized|remember|said|saw|say|see|seen|suppose|swear|tell|think|thought|told|understand|understood|wish|afraid|aware|certain|glad|happy|positive|sad|sorry|sure|surprised)$/u;
function followsClause(words: string[], start: number) {
  // A reporting verb may introduce an embedded clause without "that".
  // Never borrow its modal to split "the manager and the director".
  if (
    words[start - 2] !== "," &&
    (determiners.has(words[start - 3] ?? "") ||
      (modifiers.has(words[start - 3] ?? "") &&
        determiners.has(words[start - 4] ?? "")) ||
      /^(?:manager|director|student|teacher|supervisor|customer|author|editor|employee|colleague)$/u.test(
        words[start - 2] ?? "",
      ))
  )
    return false;
  const end = words[start - 2] === "," ? start - 3 : start - 2;
  for (let i = end; i >= Math.max(0, end - 10); i--) {
    const word = words[i]!;
    // "I don't think Tom and I are late": the two names are one subject.
    // Behind "I don't know him" a new clause begins.
    if (
      i < end &&
      opensClause.test(word) &&
      !/^(?:him|it|me|them|us)$/u.test(words[end] ?? "")
    )
      break;
    if (
      boundary.test(word) ||
      link.has(word) ||
      companions.has(word) ||
      /^(?:that|which|who|why|where)$/u.test(word)
    )
      break;
    if (
      /^(?:has|have|had|was|were|is|are|will|can|did|don't|doesn't|didn't|haven't|hasn't|wouldn't|couldn't)$/u.test(
        word,
      )
    )
      return true;
  }
  return false;
}

// A finished-time expression can require a past tense. Leave that verb
// to the tense rules, without suppressing agreement in a different clause.
function finishedTime(words: string[], start: number, predicate: number) {
  const prefix = words.slice(Math.max(0, start - 4), start).join(" ");
  if (
    /(?:^|[.!?;] )(?:yesterday(?: morning| afternoon| evening)?|last (?:week|month|year|weekend|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday)) ,$/u.test(
      prefix,
    )
  )
    return true;
  for (let i = predicate + 1; i < words.length; i++) {
    const word = words[i]!;
    if (boundary.test(word) || link.has(word) || companions.has(word)) break;
    if (
      word === "yesterday" ||
      word === "ago" ||
      (word === "last" &&
        /^(?:night|week|month|year|weekend)$/u.test(words[i + 1] ?? ""))
    )
      return true;
  }
  return false;
}
const objectWord = /^[a-z]{2,}$/u;
type Subject = {
  singular: boolean;
  first: boolean;
  predicate: number;
  explicitNumber?: boolean;
};

// Unlike collective nouns, these heads have a clear plural reading.
// Recognize them only at the start of an independently identified clause,
// never by scanning backwards for the noun closest to a verb.
const humanPlurals = list(
  "people children men women students pupils teachers teenagers adults parents friends classmates workers employees employers residents citizens individuals customers passengers visitors applicants participants patients speakers users readers drivers boys girls kids researchers experts",
);
const countPlurals = list(
  "reasons factors problems activities decisions differences countries opportunities advantages disadvantages benefits choices measures ideas skills situations jobs examples methods ways languages subjects years mistakes areas effects tasks courses schools classes laws rules things",
);
const pluralNoun = (w: string) =>
  plurals.has(w) || humanPlurals.has(w) || countPlurals.has(w);
const pluralDeterminer = list(
  "many some most several both all few these those my your our their his her the",
);
const statisticHeads = list("percentage number proportion amount share rate");
// Only skip an identified postmodifier, never a relative clause or
// coordination, when looking for the verb of a statistic.
const populationHeads = list(
  "household family student pupil worker visitor passenger employee teacher resident customer applicant participant user child",
);
const areaModifier = /^(?:urban|rural|suburban|local|private|young|older)$/u;
function populationHead(words: string[], start: number) {
  let head = start + 3;
  if (/^(?:the|those|these)$/u.test(words[head] ?? "")) head++;
  if (areaModifier.test(words[head] ?? "")) head++;
  return head;
}
function populationEnd(words: string[], head: number) {
  const phrase = words.slice(head + 1, head + 7).join(" ");
  const modifier =
    /^(?:(?:with|without) (?:access to (?:the )?internet|(?:internet|online) access|computers|children|jobs|cars|phones)|in (?:(?:urban|rural|suburban|local) )?(?:areas|cities|towns|villages|schools|countries))(?= |$)/u.exec(
      phrase,
    );
  return head + 1 + (modifier ? modifier[0].split(" ").length : 0);
}
// Only completed time ranges justify these past-tense forms. A bare
// from/to comparison can refer to values and is not a date cue.
const trendPast = new Map([
  ["rise", "rose"],
  ["grow", "grew"],
  ["fall", "fell"],
  ["drop", "dropped"],
  ["increase", "increased"],
  ["decrease", "decreased"],
  ["decline", "declined"],
]);
function datedTrend(words: string[], start: number, pos: number) {
  const prefix = words.slice(Math.max(0, start - 5), start).join(" ");
  const values = words.slice(pos + 1, pos + 13).join(" ");
  // Capture calendar years separately from the reported values. A
  // four-digit population is not necessarily a year.
  const range =
    // Keep each opener paired with its own connector, rather than
    // treating a malformed range as a reliable tense cue.
    /^between ((?:19|20)\d\d) and ((?:19|20)\d\d) ,$/u.exec(prefix) ??
    /^from ((?:19|20)\d\d) to ((?:19|20)\d\d) ,$/u.exec(prefix) ??
    /^between ((?:19|20)\d\d) and ((?:19|20)\d\d)(?= |$)/u.exec(values) ??
    /^from \d+(?: %)? in ((?:19|20)\d\d) to \d+(?: %)? in ((?:19|20)\d\d)(?= |$)/u.exec(
      values,
    );
  if (!range) return;
  // Inverted dates and the still-open current year cannot establish
  // completion. Use the same calendar boundary across time zones.
  const first = Number(range[1]),
    last = Number(range[2]);
  return first < last && last < new Date().getUTCFullYear()
    ? "completed"
    : "uncertain";
}
const singularSubjects = list(
  "everyone everybody somebody someone anyone anybody nobody nothing something money",
);
const seriesNouns = list(
  "graph graphs chart charts diagram diagrams figure figures table tables",
);
const seriesVerbs = list(
  "show illustrate summarize summarise represent describe display demonstrate indicate compare present provide give",
);
const chartPredicates = new Map(
  [...seriesVerbs].map((base) => [inflect(base), base]),
);

function seriesHead(words: string[], start: number) {
  let head = start;
  if (/^(?:the|both|this|these|a)$/u.test(words[head] ?? "")) head++;
  if (/^(?:given|first|second|following|two|three)$/u.test(words[head] ?? ""))
    head++;
  if (/^(?:bar|line|pie)$/u.test(words[head] ?? "")) head++;
  return seriesNouns.has(words[head] ?? "") ? head : -1;
}

function chartSubject(words: string[], start: number): Subject | null {
  const first = seriesHead(words, start);
  if (first <= start) return null;
  const last =
    words[first + 1] === "and" ? seriesHead(words, first + 2) : first;
  if (last < first) return null;
  const action = words[last + 1] ?? "";
  if (!seriesVerbs.has(action) && !chartPredicates.has(action)) return null;
  return {
    singular: first === last && !words[first]!.endsWith("s"),
    first: false,
    predicate: last + 1,
    explicitNumber: true,
  };
}
function explicitSubject(words: string[], start: number): Subject | null {
  const first = words[start]!;
  // The head is the mass noun access, even if a survey qualifies the
  // population first. Avoid extending the frame past a conjunction.
  if (areaModifier.test(first)) {
    const service = start + 1 + Number(words[start + 1] === "household");
    if (
      words[service] === "internet" &&
      words[service + 1] === "access" &&
      /^(?:was|were|has|have|is|are)$/u.test(words[service + 2] ?? "")
    )
      return {
        singular: true,
        first: false,
        predicate: service + 2,
        explicitNumber: true,
      };
  }
  // Distinguish the service from its subscribers, and avoid treating
  // "household" in compounds like "household income" as a count noun.
  if (
    first === "internet" &&
    words[start + 1] === "access" &&
    /^(?:is|are|has|have|was|were)$/u.test(words[start + 2] ?? "")
  )
    return {
      singular: true,
      first: false,
      predicate: start + 2,
      explicitNumber: true,
    };
  if (areaModifier.test(first) && words[start + 1] === "households")
    return {
      singular: false,
      first: false,
      predicate: start + 2,
      explicitNumber: true,
    };
  // People may be a publication title or a singular collective in legal
  // writing. Do not assign a plural reading to an ambiguous copular form.
  if (
    (first === "people" ||
      (first === "the" && words[start + 1] === "people")) &&
    /^(?:is|was|has)$/u.test(words[start + 1 + Number(first === "the")] ?? "")
  )
    return null;
  if (
    singularSubjects.has(first) ||
    (first === "not" &&
      /^(?:everyone|everybody)$/u.test(words[start + 1] ?? ""))
  )
    return {
      singular: true,
      first: false,
      predicate: start + 1 + Number(first === "not"),
      explicitNumber: true,
    };
  const chart = chartSubject(words, start);
  if (chart) return chart;
  let head = start + Number(pluralDeterminer.has(first));
  if (
    head > start &&
    /^(?:young|older|other|private|local|international|public)$/u.test(
      words[head] ?? "",
    )
  )
    head++;
  if (
    humanPlurals.has(words[head] ?? "") ||
    /^(?:companies|countries|advantages|disadvantages)$/u.test(
      words[head] ?? "",
    )
  ) {
    let predicate = head + 1;
    if (
      words[predicate] === "in" &&
      /^(?:the|my|our|this|their)$/u.test(words[predicate + 1] ?? "") &&
      /^(?:city|class|school|country|area|world|office|group|company|survey|study)$/u.test(
        words[predicate + 2] ?? "",
      )
    )
      predicate += 3;
    return { singular: false, first: false, predicate, explicitNumber: true };
  }
  // "The percentage of ..." describes a statistic. "A percentage of ..."
  // can instead describe people, and allows plural agreement.
  if (
    first === "the" &&
    statisticHeads.has(words[start + 1] ?? "") &&
    words[start + 2] === "of"
  ) {
    // Keep a malformed count noun parseable so it can be fixed in the
    // same suggestion as a misinflected verb farther along the clause.
    const obj = populationHead(words, start);
    if (
      pluralNoun(words[obj] ?? "") ||
      populationHeads.has(words[obj] ?? "") ||
      /^(?:families|households)$/u.test(words[obj] ?? "")
    )
      return {
        singular: true,
        first: false,
        predicate: populationEnd(words, obj),
        explicitNumber: true,
      };
  }
  return null;
}

function readHead(words: string[], start: number): Subject | null {
  const term = words[start]!;
  if (pronoun.has(term))
    return {
      singular: !pluralPronoun.has(term),
      first: term === "i",
      predicate: start + 1,
    };
  if (!determiners.has(term)) return null;
  let pos = start + 1;
  while (
    modifiers.has(words[pos] ?? "") &&
    pos < start + 3 &&
    !(
      singular.has(words[pos]!) &&
      !people.has(words[pos + 1] ?? "") &&
      !singular.has(words[pos + 1] ?? "") &&
      !plurals.has(words[pos + 1] ?? "")
    )
  )
    pos++;
  const head = words[pos] ?? "",
    single = plurals.get(head) ?? head;
  if (
    !singular.has(single) &&
    !people.has(single) &&
    !collective.has(single) &&
    !missingPlural.has(single)
  )
    return null;
  const plural = plurals.has(head);
  if (
    (plural && /^(?:a|an|each|every|this|that)$/u.test(term)) ||
    (!plural && /^(?:these|those)$/u.test(term))
  )
    return null;
  let predicate = pos + 1;
  if (words[predicate] === "of") {
    // Number and quantity nouns may license notional agreement.
    if (
      !/^(?:the|my|your|our|their|his|her|this|these|that|those)$/u.test(
        term,
      ) ||
      !/^(?:quality|cost|price|number|rate|size|result|summary|list|amount|analysis|review)$/u.test(
        single,
      )
    )
      return null;
    predicate++;
    if (determiners.has(words[predicate] ?? "")) predicate++;
    if (
      !objectWord.test(words[predicate] ?? "") ||
      /^(?:who|which|that|whom|whose)$/u.test(words[predicate] ?? "")
    )
      return null;
    predicate++;
  } else if (/^(?:who|that|which)$/u.test(words[predicate] ?? "")) {
    // Only skip a complete relative clause with an identifiable predicate.
    let cursor = predicate + 1;
    if (pronoun.has(words[cursor] ?? "")) cursor++;
    else if (determiners.has(words[cursor] ?? "")) {
      const relativeHead = words[cursor + 1] ?? "";
      if (people.has(plurals.get(relativeHead) ?? relativeHead)) cursor += 2;
      else return null;
    }
    if (
      !/^(?:wrote|sent|submitted|reviewed|checked|received|approved|signed|published|prepared|ordered|requested|provided|bought|presented|delivered|designed)$/u.test(
        words[cursor] ?? "",
      )
    )
      return null;
    cursor++;
    if (
      determiners.has(words[cursor] ?? "") &&
      objectWord.test(words[cursor + 1] ?? "")
    )
      cursor += 2;
    if (/^(?:yesterday|today|recently|earlier)$/u.test(words[cursor] ?? ""))
      cursor++;
    else if (
      words[cursor] === "last" &&
      /^(?:week|month|year|night)$/u.test(words[cursor + 1] ?? "")
    )
      cursor += 2;
    predicate = cursor;
  }
  if (
    collective.has(single) &&
    !["did", "didn't"].includes(words[predicate] ?? "")
  )
    return null;
  return { singular: !plural, first: false, predicate };
}
export function englishClauseReview(
  text: string,
  support: "fa" | "en" | "de",
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  if (!/[a-z]\s+[a-z]/u.test(text)) return issues;
  const tokens = [...text.matchAll(/[\p{L}\d]+(?:['’-][\p{L}\d]+)*|[^\s]/gu)];
  const words = tokens.map((t) => t[0].toLowerCase().replaceAll("’", "'"));
  function add(pos: number, replacement: string | undefined, ruleId: Key) {
    const t = tokens[pos];
    if (!t || !replacement) return;
    const original = t[0];
    if (original.includes("’")) replacement = replacement.replace("'", "’");
    if (/^(?:Have|Has|Do|Does|This)$/u.test(original))
      replacement = replacement[0]!.toUpperCase() + replacement.slice(1);
    else if (original.toLowerCase() !== original) return;
    if (original === replacement) return;
    issues.push({
      start: t.index!,
      end: t.index! + original.length,
      original,
      replacement,
      ruleId,
      message: notes[ruleId][support === "fa" ? 1 : 0],
    });
  }
  const skip = (pos: number) => {
    while (adverbs.has(words[pos] ?? "")) pos++;
    return pos;
  };
  const tail = (pos: number) => !words[pos] || boundary.test(words[pos]!);
  const allowsObject = (pos: number) => {
    const word = words[pos] ?? "";
    return (
      tail(pos) ||
      verbTail.has(word) ||
      passiveTail.has(word) ||
      adverbs.has(word) ||
      /^(?:up|out|away|back|down|yet|which|who|where|breakfast|lunch|dinner|somewhere|learning|working|English|french|german|english|long|many|much|anyone|last|since|so|now|through|that|each|every|once|twice|together)$/u.test(
        word,
      )
    );
  };
  function finishPart(pos: number, kind: "passive" | "perfect") {
    const verb = words[pos] ?? "",
      after = words[pos + 1] ?? "";
    if (kind === "passive") {
      if (verb === "present" && after !== "by") return;
      if (
        /^(?:change|charge|issue|order|process|record|review|share|sign|use|plan|show|pay|check|return|support|update)$/u.test(
          verb,
        ) &&
        after !== "by"
      )
        return;
      if (tail(pos + 1) || passiveTail.has(after))
        add(pos, passive.get(verb), "clausePassive");
    } else if (
      verb === "being" &&
      /^(?:studying|working|learning|teaching|living|waiting|trying|doing|looking|watching|reading|growing|increasing|decreasing|playing|using|travelling|traveling|running|talking|changing|writing|going|ignored|published|completed|discussed|approved|rejected|delivered|paid|reviewed|sent|made|reported|used|given)$/u.test(
        after,
      )
    ) {
      add(pos, "been", "clausePerfect");
    } else if (verb === "been") {
      finishPart(skip(pos + 1), "passive");
    } else if (
      verb !== "saw" ||
      !/\b(?:wood|timber|board|boards|logs|planks|lumber)\b/iu.test(text)
    ) {
      if (!allowsObject(pos + 1)) return;
      // Only a clear direct object distinguishes "had leave my keys"
      // from the legitimate noun in "had leave to travel".
      const base =
        (verb !== "leave" || /^(?:my|your|his|her|their|our)$/u.test(after)) &&
        /^(?:leave|send|lose|take|write|give|bring|forget|receive|understand|know|choose|eat|drive)$/u.test(
          verb,
        ) &&
        (determiners.has(after) ||
          pronoun.has(after) ||
          /^(?:me|them|us|him|her|it)$/u.test(after));
      const part =
        participles.get(verb) ??
        (verb === "be"
          ? "been"
          : base
            ? (perfectBase.get(verb) ?? passive.get(verb))
            : undefined);
      add(pos, part, "clausePerfect");
    }
  }
  function infinitive(pos: number, rule: Key) {
    const word = words[pos] ?? "";
    // Both found (establish) and felt (work wool) are themselves verbs.
    if (word === "felt" || word === "left" || word === "read") return;
    if (
      word === "found" &&
      !/^(?:message|email|address|letter|phone|key|keys|wallet|passport|document|file|answer|solution|ticket|receipt|book|watch|invoice|report|error|problem|money|bag)$/u.test(
        words[pos + 2] ?? "",
      )
    )
      return;
    if (allowsObject(pos + 1))
      add(pos, forms.get(word) ?? past.get(word), rule);
  }
  function bareInfinitive(pos: number, request = false) {
    const t = tokens[pos],
      next = tokens[pos + 1];
    if (
      !t ||
      !next ||
      t[0] !== "to" ||
      (!(request ? requests : verbs).has(next[0]) &&
        !(next[0] === "do" && !request))
    )
      return;
    const start = t.index!,
      end = next.index! + next[0].length;
    const ruleId = request ? "clauseMind" : "clauseBare";
    issues.push({
      start,
      end,
      original: text.slice(start, end),
      replacement: request ? next[0].replace(/e$/u, "") + "ing" : next[0],
      ruleId,
      // Keep the request explanation in the selected support language, including German.
      message:
        request && support === "de"
          ? "Verwende nach „would you mind“ oder „do you mind“ für die erbetene Handlung die Form auf -ing."
          : notes[ruleId][support === "fa" ? 1 : 0],
    });
  }
  // Keep the original offsets when an unnecessary auxiliary or
  // preposition belongs to the same correction as its neighbour.
  function pair(pos: number, replacement: string, ruleId: Key) {
    const first = tokens[pos],
      last = tokens[pos + 1];
    if (
      !first ||
      !last ||
      first[0] !== words[pos] ||
      last[0] !== words[pos + 1]
    )
      return;
    const start = first.index!,
      end = last.index! + last[0].length;
    issues.push({
      start,
      end,
      original: text.slice(start, end),
      replacement,
      ruleId,
      message: notes[ruleId][support === "fa" ? 1 : 0],
    });
  }
  const hasConnection = words.some(
    (w) =>
      link.has(w) ||
      companions.has(w) ||
      w === "," ||
      w === ";" ||
      w === "who" ||
      w === "how" ||
      w === "where" ||
      w === "why" ||
      w === "that" ||
      w === "which",
  );
  for (let start = 0; start < words.length - 1; start++) {
    const term = words[start]!,
      prior = words[start - 1] ?? "",
      next = words[start + 1]!;
    if (term === "who") {
      const finite = /^(?:came|arrived|left|started|finished)$/u.test(next)
        ? start +
          (/^(?:early|late|first|yesterday)$/u.test(words[start + 2] ?? "")
            ? 3
            : 2)
        : start + 1;
      if (words[finite] === "didn't") infinitive(finite + 1, "clauseBase");
    }
    if (
      term === "had" &&
      next === "lose" &&
      pronoun.has(prior) &&
      /^(?:watch|phone|key|keys|wallet|letter|ticket|receipt|book|bag|document|passport|card|ring|file)$/u.test(
        words[start - 2] ?? "",
      ) &&
      tail(start + 2)
    )
      add(start + 1, "lost", "clausePerfect");
    if (term === "to") {
      if (
        prior === "mind" &&
        words[start - 2] === "you" &&
        /^(?:would|do)$/u.test(words[start - 3] ?? "")
      )
        bareInfinitive(start, true);
      if (
        next === "booked" &&
        /^(?:wanted|want|wants|need|needed|forgot|tried|hope|plan|able|have|had)$/u.test(
          prior,
        ) &&
        determiners.has(words[start + 2] ?? "")
      )
        add(start + 1, "book", "clauseInfinitive");
      if (
        /^(?:want|wants|wanted|able|had|has|have|how|unable|forgot|forget|forgets|surprised|surprise|trying|tried|managed|needed|decided|asked)$/u.test(
          prior,
        ) ||
        // After a motion verb, "to" can introduce a destination ("go
        // to shows") or end a relative clause ("the place I went to").
        (/^(?:came|come|went|go|goes)$/u.test(prior) &&
          /^(?:fixed|repaired|collected|bought|visited|picked|helped|watched|checked)$/u.test(
            next,
          ) &&
          determiners.has(words[start + 2] ?? "")) ||
        (/^(?:trip|journey|flight|meeting|course)$/u.test(prior) &&
          next === "takes" &&
          words[start + 2] === "so")
      )
        infinitive(start + 1, "clauseInfinitive");
      if (/^(?:me|us|them|him|her)$/u.test(prior) && words[start - 2] === "let")
        bareInfinitive(start);
    }
    if (/^(?:i|we|you|they)'ve$/u.test(term))
      finishPart(skip(start + 1), "perfect");
    if (
      (term === "a" || term === "an") &&
      tokens[start]![0] === term &&
      tokens[start + 1]![0] === next
    ) {
      if (
        term === "a" &&
        vowel.has(next) &&
        !["-", "/"].includes(words[start + 2] ?? "")
      )
        add(start, "an", "clauseArticle");
      if (term === "an" && consonant.has(next))
        add(start, "a", "clauseArticle");
    }
    const following = words[start + 2] ?? "";
    // A selected member requires a plural set. Only change a noun
    // at a clear phrase boundary, never the first word of a compound.
    if (term === "one" && next === "of" && following === "the") {
      let head = start + 3;
      if (words[head] === "most") head++;
      if (
        /^(?:important|main|biggest|greatest|major|common|serious|key|largest)$/u.test(
          words[head] ?? "",
        )
      )
        head++;
      const noun = words[head] ?? "";
      if (
        /^(?:problem|reason|challenge|issue|disadvantage|advantage|difficulty|factor|example|cause|way|method|benefit|result|question|student)$/u.test(
          noun,
        ) &&
        /^(?:is|was|has|for|to|of|that|in|with|facing)$/u.test(
          words[head + 1] ?? "",
        )
      )
        add(head, inflect(noun), "clausePopulation");
    }
    // A comparison of two distinct regions denotes multiple households.
    if (
      term === "household" &&
      words[start - 2] === "and" &&
      /^(?:urban|rural|suburban)$/u.test(words[start - 3] ?? "") &&
      areaModifier.test(prior) &&
      /^(?:in|who|with|which|that)$/u.test(next)
    )
      add(start, "households", "clausePopulation");
    // Information remains uncountable before a short topical phrase.
    // An introductory preposition would instead make it a possible object.
    if (
      (start === 0 ||
        (start === 1 &&
          /^(?:the|some|important|new|more|useful)$/u.test(prior))) &&
      term === "information" &&
      next === "about"
    ) {
      const head =
        start +
        2 +
        Number(
          /^(?:local|young|natural|social|public|private|urban|rural)$/u.test(
            following,
          ),
        );
      const verb = words[head + 1];
      if (
        /^(?:processes|schools|courses|students|services|events|jobs|activities|countries|companies)$/u.test(
          words[head] ?? "",
        ) &&
        (verb === "were" || verb === "are")
      )
        add(head + 1, verb === "are" ? "is" : "was", "clauseAgreement");
    }
    // A regional trend in progress takes -ing, but a do-cleft licenses
    // a bare verb after the copula, as in "all we did was grow".
    if (
      /^(?:is|are|was|were)$/u.test(term) &&
      !/^(?:do|does|did|done)$/u.test(prior) &&
      /^(?:rise|increase|decrease|grow|decline|fall)$/u.test(next) &&
      /^(?:rapidly|steadily|significantly|slowly|sharply|dramatically|gradually|slightly)$/u.test(
        following,
      )
    )
      add(start + 1, next.replace(/e$/u, "") + "ing", "clauseProgressive");
    // Perfect auxiliaries require grown, but a completed event takes grew.
    if (/^(?:growned|growed)$/u.test(term) && next === "up") {
      if (/^(?:have|has|had)$/u.test(prior))
        add(start, "grown", "clausePerfect");
      else if (pronoun.has(prior) || humanPlurals.has(prior) || prior === "and")
        add(start, "grew", "clausePast");
    }
    // In a subordinate description nobody is a singular subject, not
    // a vocative opening an imperative.
    if (
      prior === "where" &&
      term === "nobody" &&
      next === "notice" &&
      /^(?:it|them|us|him|her|the)$/u.test(following)
    )
      add(start + 1, "notices", "clauseAgreement");
    // A population noun can be pluralized only when its right edge is
    // clear. "The number of student visas" has a different head.
    if (
      term === "the" &&
      /^(?:number|percentage|proportion|share)$/u.test(next) &&
      following === "of"
    ) {
      const head = populationHead(words, start),
        noun = words[head] ?? "";
      if (
        populationHeads.has(noun) &&
        /^(?:with|without|in|who|that|which|was|were|is|are|has|have|had|rose|grew|fell|increased|declined|decreased|rise|grow|fall|increase|decrease|decline)$/u.test(
          words[head + 1] ?? "",
        )
      )
        add(
          head,
          noun === "child" ? "children" : inflect(noun),
          "clausePopulation",
        );
    }
    // Growth is a noun only in a clearly nominal trend phrase.
    if (
      term === "grow" &&
      following === "the" &&
      /^(?:in|during|over)$/u.test(next) &&
      /^(?:noticeable|rapid|dramatic|steady|significant|sharp|slight|gradual|considerable|substantial)$/u.test(
        prior,
      ) &&
      words[start - 2] === "a"
    )
      add(start, "growth", "clauseGrowth");
    // A causative needs a person as its direct object. Exclude passive
    // "was made to", and avoid bare nouns that could denote gifts.
    if (/^(?:make|makes|made|let|lets)$/u.test(term)) {
      const obj =
        start + 1 + Number(/^(?:their|our|my|his|her|the|your)$/u.test(next));
      const action = words[obj + 1] ?? "";
      // "Make friends" forms a complete predicate and can be followed
      // by a purpose infinitive without an expressed causative object.
      if (
        humanPlurals.has(words[obj] ?? "") &&
        !(next === "friends" && /^ma/u.test(term))
      ) {
        if (
          action === "to" &&
          /^(?:read|think|work|study|learn|go|stay|leave|wait|write|do|take|spend|play)$/u.test(
            words[obj + 2] ?? "",
          )
        )
          pair(obj + 1, words[obj + 2]!, "clauseCausative");
        if (
          /^(?:spends|plays|works|studies|reads|learns|thinks|goes|waits|stays|leaves|writes)$/u.test(
            action,
          ) &&
          /^(?:their|the|our|more|less|too|outside|at|in|for|to|about|with|on|every|all|early|late)$/u.test(
            words[obj + 2] ?? "",
          )
        )
          add(
            obj + 1,
            action
              .replace(/ies$/u, "y")
              .replace(/oes$/u, "o")
              .replace(/s$/u, ""),
            "clauseCausative",
          );
      }
    }
    // An explicit object makes an activity reading more likely. Leave
    // "stop to do something" alone because it can express purpose.
    if (
      term === "stop" &&
      (prior === "to" || modal.has(prior)) &&
      /^(?:use|destroy|pollute|ignore|consume|burn|cut|waste|throw|buy|sell|take)$/u.test(
        next,
      ) &&
      /^(?:it|them|our|your|their|the|these|this|so|too|disposable|plastic|natural|more)$/u.test(
        following,
      )
    )
      add(
        start + 1,
        (next === "cut" ? "cutt" : next.replace(/e$/u, "")) + "ing",
        "clauseStop",
      );
    // Contrast a governing preposition with the temporal adjunct
    // "from time to time", and a transitive verb with the noun influence.
    if (
      /^(?:depend|depends|depended)$/u.test(term) &&
      next === "from" &&
      /^(?:the|his|her|their|our|your|my|how|what|whether)$/u.test(following) &&
      !/^(?:time|moment|day|start|beginning|outset|week|year)$/u.test(
        words[start + 3] ?? "",
      )
    )
      add(start + 1, "on", "clauseDepend");
    if (
      modal.has(prior) &&
      /^(?:affect|influence)$/u.test(term) &&
      next === "on" &&
      /^(?:me|us|them|him|it|you|the|our|their|your|his|her|my)$/u.test(
        following,
      )
    )
      pair(start, term, "clauseDirectObject");
    // A participle or been identifies a perfect modal independently
    // of how long or unfamiliar its subject is.
    if (
      modal.has(term) &&
      /^(?:had|has)$/u.test(next) &&
      /^(?:been|seen|done|taken|written|given|gone|known|arrived|finished|received|made|forgotten)$/u.test(
        following,
      )
    )
      add(start + 1, "have", "clauseBase");
    // Distinguish activities from verb readings of homographs such
    // as "this changes". Require a bounded plural noun and predicate.
    if (
      term === "this" &&
      /^(?:actions|options|measures|behaviours|behaviors|circumstances)$/u.test(
        next,
      ) &&
      ((prior === "all" &&
        /^(?:affect|have|are|were|can|will|might|should|lead|make|help|cause)$/u.test(
          following,
        )) ||
        (prior === "of" && words[start - 2] === "both"))
    )
      add(start, "these", "clauseDemonstrative");
    const nominal =
      /^(?:global|local|different|important|new|social|economic|serious|common|major|two|three|four|five)$/u.test(
        next,
      )
        ? following
        : next;
    if (
      term === "this" &&
      pluralNoun(nominal) &&
      !/^(?:['’]|board|fair|market|office|group|union|programme|program|committee|department|team|club|association|report|survey|account|rate|policy|service|center|centre|course|manager|management|agency|sector|industry|plan|system|shop|school|class|list|platform|company|website)$/u.test(
        following,
      ) &&
      (/^(?:are|were|have)$/u.test(following) ||
        (/^(?:all|with|discuss|of|from|about|for|to|on|in|by|solve)$/u.test(
          prior,
        ) &&
          !forms.has(nominal) &&
          !verbs.has(following) &&
          !/^(?:is|was|has|does|will|can|would|could|should)$/u.test(
            following,
          )))
    )
      add(start, "these", "clauseDemonstrative");
    if (term === "differents" && pluralNoun(next))
      add(start, "different", "clauseModifier");
    if (
      term === "there" &&
      /^(?:is|was)$/u.test(next) &&
      /^(?:more|fewer|several|many|various|multiple)$/u.test(following) &&
      pluralNoun(words[start + 3] ?? "") &&
      !/^['’]$/u.test(words[start + 4] ?? "")
    )
      add(start + 1, next === "is" ? "are" : "were", "clauseThere");
    if (term === "there" && following === "been") {
      const article = words[start + 3] ?? "";
      if (
        next === "has" &&
        /^(?:several|many|multiple|numerous|various|more)$/u.test(article) &&
        pluralNoun(words[start + 4] ?? "") &&
        !/^['’]$/u.test(words[start + 5] ?? "")
      )
        add(start + 1, "have", "clauseThere");
      const trend =
        start +
        4 +
        Number(
          /^(?:large|small|slight|sharp|significant|steady|dramatic|rapid|considerable|gradual|substantial)$/u.test(
            words[start + 4] ?? "",
          ),
        );
      if (
        next === "have" &&
        /^(?:a|an)$/u.test(article) &&
        /^(?:rise|fall|drop|growth|increase|decrease|decline|change|improvement)$/u.test(
          words[trend] ?? "",
        ) &&
        words[trend + 1] === "in"
      )
        add(start + 1, "has", "clauseThere");
    }
    // A gerund phrase can be a whole subject and has no ordinary noun
    // head. Avoid noun readings of can/will and inverted questions.
    if (
      /^(?:can|will|could|should|might|would|must)$/u.test(term) &&
      start > 0 &&
      start <= 8 &&
      /^(?:working|studying|reading|taking|using|learning|playing|having|living|making|getting|helping|doing|traveling|travelling|writing|watching)$/u.test(
        words[0]!,
      ) &&
      (!(term === "will" || term === "can") ||
        start === 1 ||
        /^(?:abroad|late|early|regularly|daily|home|school|online|notes|books|classes|sports|games|music|time|together|often|outside|languages|english|experience|exercise|hard|more|work)$/u.test(
          prior,
        )) &&
      !words
        .slice(1, start)
        .some((w) => boundary.test(w) || modal.has(w) || link.has(w)) &&
      forms.has(next) &&
      /^(?:me|you|us|them|your|our|their|his|her|the|a|an|to|on|in|for|more|less)$/u.test(
        following,
      )
    )
      add(start + 1, forms.get(next), "clauseBase");
    if (
      !pronoun.has(term) &&
      !determiners.has(term) &&
      !humanPlurals.has(term) &&
      !pluralDeterminer.has(term) &&
      !singularSubjects.has(term) &&
      // These additional heads are accepted only in the constrained
      // subject frames recognized by explicitSubject.
      !areaModifier.test(term) &&
      term !== "internet" &&
      term !== "not"
    )
      continue;
    const questionLead = words[start - 2] ?? "";
    const auxiliaryQuestion =
      (/^(?:do|does|did|have|has|had)$/u.test(prior) || modal.has(prior)) &&
      (start === 1 ||
        boundary.test(questionLead) ||
        /^(?:where|why|when|who|how|what)$/u.test(questionLead) ||
        (questionLead === "long" && words[start - 3] === "how")) &&
      text.trimEnd().endsWith("?");
    const coordinated = companions.has(prior);
    if (coordinated) {
      // Subject coordination can contain determiners and pronouns too.
      if (!followsClause(words, start)) continue;
      if (/^(?:i|he|she|it|we|you|they)$/u.test(words[start - 2] ?? ""))
        continue;
    } else if (
      start &&
      !auxiliaryQuestion &&
      !boundary.test(prior) &&
      !link.has(prior) &&
      prior !== "yesterday" &&
      !/^(?:where|how|why)$/u.test(prior) &&
      !(prior === "much" && words[start - 2] === "how") &&
      !(term === "i" && /^(?:wish|time|when|watch)$/u.test(prior)) &&
      !(
        pronoun.has(term) &&
        /^(?:message|letter|document|email|address|watch|picture|note|contract|report|book|form)$/u.test(
          prior,
        ) &&
        /^(?:had|has|have)$/u.test(next)
      ) &&
      !(
        prior === "that" &&
        /^(?:show|shows|showed|know|knows|knew|say|says|said|believe|believes|think|thinks|thought|explain|explains|indicate|indicates|reported)$/u.test(
          words[start - 2] ?? "",
        )
      )
    )
      continue;
    if (
      tokens[start]![0] !== term &&
      term !== "i" &&
      (!/^[A-Z][a-z]+$/u.test(tokens[start]![0]) ||
        (start && !boundary.test(prior)))
    )
      continue;
    // "His experiences as a nurse have changed him": after a noun as names a
    // role. It opens a clause of its own only at a boundary.
    if (
      prior === "as" &&
      !pronoun.has(term) &&
      start > 1 &&
      !boundary.test(words[start - 2]!)
    )
      continue;
    // A pronoun after as well as belongs to the aside. Before can
    // introduce a location, not the subject of the following copula.
    if (
      pronoun.has(term) &&
      ((prior === "as" &&
        words[start - 2] === "well" &&
        words[start - 3] === "as") ||
        (prior === "before" &&
          term === "you" &&
          /^(?:is|was|has)$/u.test(next)))
    )
      continue;
    // "He is an island, something complete in itself": an adjective.
    if (
      prior === "," &&
      /^(?:any|every|no|some)(?:body|one|thing)$/u.test(term) &&
      /^(?:better|blind|calm|clean|clear|complete|cool|correct|direct|dry|dull|empty|equal|free|idle|loose|lower|narrow|open|perfect|present|quiet|secure|separate|slow|smooth|sour|tame|tense|thin|total|warm)$/u.test(
        next,
      )
    )
      continue;
    const subject =
      (!auxiliaryQuestion && !coordinated && prior !== "as" && prior !== "how"
        ? explicitSubject(words, start)
        : null) ?? readHead(words, start);
    if (!subject) continue;
    // In "how much money do you ...", money is the object. Agreement
    // belongs to the subject on the other side of the auxiliary.
    if (
      prior === "much" &&
      words[start - 2] === "how" &&
      /^(?:do|does|did|have|has|had|is|was|were|are)$/u.test(
        words[subject.predicate] ?? "",
      ) &&
      /^(?:i|we|you|they|he|she|it|the|my|your|our|these|those|this|that)$/u.test(
        words[subject.predicate + 1] ?? "",
      )
    )
      continue;
    const pos = auxiliaryQuestion ? start - 1 : skip(subject.predicate),
      verb = words[pos] ?? "",
      after = auxiliaryQuestion ? skip(subject.predicate) : skip(pos + 1),
      action = words[after] ?? "";
    if (
      !verb ||
      (!auxiliaryQuestion && tokens[pos]![0].replaceAll("’", "'") !== verb)
    )
      continue;
    if (auxiliaryQuestion) {
      // The word after a head may still be a noun or a possessive marker.
      // Do not change the auxiliary until there is evidence of a verb.
      if (
        !pronoun.has(term) &&
        !verbs.has(action) &&
        !forms.has(action) &&
        !past.has(action) &&
        !participles.has(action) &&
        ![
          "be",
          "been",
          "left",
          "gone",
          "done",
          "come",
          "had",
          "forgotten",
          "seen",
          "known",
          "agree",
          "remember",
        ].includes(action)
      )
        continue;
      // Nouns in "student passes" or "customer reviews" can look like
      // third-person verbs. Do not remove the plural in a noun compound.
      if (
        forms.has(action) &&
        /^(?:the|my|your|our|his|her|their)$/u.test(term)
      )
        continue;
      if (
        !pronoun.has(term) &&
        /^(?:passes|reviews|needs|plans|orders|works|reports|requests|studies|shows|costs|wants|tests)$/u.test(
          action,
        ) &&
        !/^(?:a|an|the|to|for|more|your|their|our|my)$/u.test(
          words[after + 1] ?? "",
        )
      )
        continue;
      if (!action || /^(?:and|or|nor|who|that|which)$/u.test(action)) continue;
    }
    const third = subject.singular && !subject.first;
    // A completed time range outranks the general agreement rule.
    // Otherwise an incorrect base form can become a present tense.
    if (term === "the" && statisticHeads.has(next) && following === "of") {
      if (trendPast.has(verb) || verb === "growed") {
        const range = datedTrend(words, start, pos);
        // A projected or uncertain range is not evidence for the
        // fallback present-tense agreement rule either.
        if (range === "uncertain") continue;
        if (range === "completed" && trendPast.has(verb)) {
          add(pos, trendPast.get(verb), "clausePast");
          continue;
        }
      }
      if (verb === "growed") add(pos, "grew", "clausePast");
      if (
        /^(?:had|has|have)$/u.test(verb) &&
        /^(?:growed|rosen|rose)$/u.test(action)
      )
        add(after, action === "growed" ? "grown" : "risen", "clausePerfect");
    }
    // Restrict repairs after be to clear verb complements. A noun
    // phrase such as "the goal is to agree" must stay untouched.
    if (
      /^(?:is|am|are)$/u.test(verb) &&
      pos + 1 === after &&
      (pronoun.has(term) || singularSubjects.has(term))
    ) {
      if (
        action === "agree" &&
        /^(?:that|with|on|about)$/u.test(words[after + 1] ?? "")
      ) {
        pair(pos, third ? "agrees" : "agree", "clauseAgree");
        continue;
      }
      if (action === "think" && words[after + 1] === "about")
        add(after, "thinking", "clauseProgressive");
    }
    // At a sentence boundary an indefinite pronoun can address the
    // listeners of an imperative ("Everyone take a seat").
    if (
      (!start || boundary.test(prior)) &&
      /^(?:someone|somebody|everybody|everyone|nobody|anybody|anyone)$/u.test(
        term,
      ) &&
      // Agreement on a plan can be an instruction, whereas "everyone
      // agrees that ..." introduces a statement about a group.
      ((verb === "agree" && action !== "that") ||
        /^(?:finish|help|move|take|have|keep|go|come|start|stop|sit|stay|wait|stand|look|listen|let|give|answer|bring|put|read|do|call|try|please|be|make|check|open|close|turn|tell|remember|write|send|run|leave|join|follow|raise|show|speak|work|get|choose|pick|pass|hold|watch|pay|use|think|ask|find|forget)$/u.test(
          verb,
        ))
    )
      continue;
    if (
      subject.explicitNumber &&
      seriesNouns.has(words[pos - 1] ?? "") &&
      /^(?:a|an|the|our|two|three|four|five|information|data|details|figures|how|what|that|different|changes|trends|differences|various)$/u.test(
        action,
      )
    ) {
      if (third && seriesVerbs.has(verb))
        add(pos, inflect(verb), "clauseAgreement");
      if (!third) add(pos, chartPredicates.get(verb), "clauseAgreement");
      continue;
    }
    if (subject.explicitNumber && verb === "falled")
      add(pos, "fell", "clausePast");
    if (/^(?:have|has|had)(?:n't)?$/u.test(verb)) {
      if (action === "falled") add(after, "fallen", "clausePerfect");
      if (
        !verb.startsWith("had") &&
        (hasConnection ||
          auxiliaryQuestion ||
          subject.explicitNumber ||
          verb.endsWith("n't"))
      )
        add(
          pos,
          (third ? "has" : "have") + (verb.endsWith("n't") ? "n't" : ""),
          "clauseAgreement",
        );
      finishPart(after, "perfect");
      continue;
    }
    if (
      !hasConnection &&
      !subject.explicitNumber &&
      !auxiliaryQuestion &&
      !modal.has(verb) &&
      !/^(?:do|does|did)(?:n't)?$/u.test(verb)
    )
      continue;
    // Two hypothetical predicates can share one if or wish. Stop at
    // punctuation so a later factual clause can still be checked.
    if (
      verb === "were" &&
      coordinated &&
      /\b(?:if|unless|whether|wish|wishes|wished|suppose|supposing|though)\b[^,;.!?]{1,100}\bwere\b[^,;.!?]{0,80}\b(?:and|or)$/u.test(
        words.slice(Math.max(0, start - 24), start).join(" "),
      )
    )
      continue;
    if (/^(?:is|am|are|was|were)$/u.test(verb)) {
      if (verb === "was" || verb === "were") {
        if (
          verb !== "were" ||
          // "if, by any chance, he were wrong": the remark between the
          // commas does not end the condition.
          (!/\b(?:if|though|unless|whether|suppose|supposing|wish(?:es|ed)?) , [^,;.!?]{1,80} ,$/u.test(
            words.slice(Math.max(0, start - 16), start).join(" "),
          ) &&
            ![
              "if",
              "though",
              "as",
              "unless",
              "wish",
              "wishes",
              "wished",
              "suppose",
              "whether",
            ].includes(prior) &&
            !(
              prior === "that" &&
              /^(?:wish|wishes|wished)$/u.test(words[start - 2] ?? "")
            ))
        )
          add(pos, subject.singular ? "was" : "were", "clauseAgreement");
      } else
        add(
          pos,
          third ? "is" : subject.first ? "am" : "are",
          "clauseAgreement",
        );
      finishPart(after, "passive");
      continue;
    }
    if (modal.has(verb) || /^(?:do|does|did)(?:n't)?$/u.test(verb)) {
      if (/^(?:do|does)(?:n't)?$/u.test(verb))
        add(
          pos,
          (third ? "does" : "do") + (verb.endsWith("n't") ? "n't" : ""),
          "clauseAgreement",
        );
      if (
        verb === "will" &&
        !auxiliaryQuestion &&
        action === "going" &&
        words[after + 1] === "to" &&
        verbs.has(words[after + 2] ?? "")
      )
        add(after, "be going", "clauseFuture");
      else if (
        action === "to" &&
        // In comparisons such as "as fast as I can to help", the modal ends
        // the comparison and the following infinitive expresses purpose.
        prior !== "as" &&
        /^(?:should|must|could|will|would|can)$/u.test(verb)
      )
        bareInfinitive(after);
      else if (action === "be") finishPart(skip(after + 1), "passive");
      else if (action === "have" && modal.has(verb)) {
        const p = skip(after + 1),
          base = words[p] ?? "";
        if (
          /^(?:arrive|respond|agree|receive|send|approve|submit|publish|deliver|accept|prepare|give|write|go|take)$/u.test(
            base,
          )
        ) {
          const participle =
            passive.get(base) ??
            (base === "go" ? "gone" : undefined) ??
            base + (base.endsWith("e") ? "d" : "ed");
          add(p, participle, "clausePerfect");
        } else finishPart(p, "perfect");
      } else if (
        auxiliaryQuestion ||
        modal.has(verb) ||
        verb.endsWith("n't") ||
        words[pos + 1] === "not"
      ) {
        // After a subject and negative do, the base form is required
        // even with a bare object outside the known noun vocabulary.
        if (
          !auxiliaryQuestion &&
          /^(?:do|does|did)n't$/u.test(verb) &&
          /^(?:likes|loves|prefers|enjoys|wants|plays|speaks|eats|drinks|reads|knows|understands|watches|teaches|studies|needs|visits|uses|goes|takes|listens|buys|drives|makes|writes)$/u.test(
            action,
          )
        ) {
          add(
            after,
            forms.get(action) ??
              action
                .replace(/ies$/u, "y")
                .replace(/(ch|go)es$/u, "$1")
                .replace(/s$/u, ""),
            "clauseBase",
          );
        } else if (!(verb === "must" && action === "forgot")) {
          // A generic base-form rewrite would turn a possible past inference
          // into an obligation. Let the bounded time-frame rule handle it.
          infinitive(after, "clauseBase");
        }
      }
      continue;
    }
    const timeCue = words[pos + 1];
    if (prior === "yesterday") {
      const completed: Record<string, string> = {
        drive: "drove",
        go: "went",
        come: "came",
        leave: "left",
        take: "took",
        ride: "rode",
        write: "wrote",
      };
      if (Object.hasOwn(completed, verb))
        add(pos, completed[verb], "clausePast");
      continue;
    }
    if (
      verb === "ask" &&
      /^(?:me|us|you|them|him|her)$/u.test(timeCue ?? "") &&
      words[pos + 2] === "yesterday"
    ) {
      add(pos, "asked", "clausePast");
      continue;
    }
    // A prior progressive frame establishes the tense of this event.
    if (
      prior === "," &&
      verb === "find" &&
      determiners.has(timeCue ?? "") &&
      /\bwhile (?:he|she|we|they|you|i) (?:was|were) [a-z]+ing ,$/u.test(
        words.slice(Math.max(start - 7, 0), start).join(" "),
      )
    ) {
      add(pos, "found", "clausePast");
      continue;
    }
    if (
      prior === "because" &&
      verb === "think" &&
      words.slice(Math.max(0, start - 7), start).includes("didn't") &&
      words.slice(pos + 1, pos + 6).some((w) => w === "was" || w === "were")
    ) {
      add(pos, "thought", "clausePast");
      continue;
    }
    if (
      (timeCue === "yesterday" ||
        (timeCue === "last" &&
          /^(?:week|month|year|night|weekend)$/u.test(words[pos + 2] ?? ""))) &&
      /^(?:arrive|leave|return|come|call|finish|start|begin|meet|go|move|work)$/u.test(
        verb,
      )
    ) {
      const base = perfectBase.get(verb);
      const pastEvent: Record<string, string> = {
        come: "came",
        begin: "began",
        go: "went",
      };
      add(
        pos,
        pastEvent[verb] ?? base ?? verb + (verb.endsWith("e") ? "d" : "ed"),
        "clausePast",
      );
      continue;
    }
    if (
      prior === "since" &&
      verb === "move" &&
      timeCue === "to" &&
      words[pos + 3] === "in" &&
      /^(?:19|20)\d\d$/u.test(words[pos + 4] ?? "")
    ) {
      add(pos, "moved", "clausePast");
      continue;
    }
    if (
      !tail(pos + 1) &&
      !verbTail.has(words[pos + 1] ?? "") &&
      !(
        subject.explicitNumber &&
        /^(?:we|you|they|he|she|it|i|better|going|playing|working|learning|reading|studying|extra|every|people)$/u.test(
          words[pos + 1] ?? "",
        )
      )
    )
      continue;
    // Both are also past-tense forms, including in an undated narrative.
    if (verb === "read" || verb === "cost") continue;
    if (finishedTime(words, start, pos)) continue;
    // Descriptions such as "student work on display" can still be a noun phrase.
    if (
      !pronoun.has(term) &&
      !subject.explicitNumber &&
      prior !== "how" &&
      /^(?:work|study|change|charge|report|review|support|plan|order|request|need|pay|test|service|start|visit|research|cost|form|offer|show)$/u.test(
        verb,
      ) &&
      !determiners.has(words[pos + 1] ?? "") &&
      !/^(?:more|less|to|work|help|support|time|feedback)$/u.test(
        words[pos + 1] ?? "",
      )
    )
      continue;
    if (third && verbs.has(verb)) add(pos, inflect(verb), "clauseAgreement");
    if (!third && forms.has(verb)) add(pos, forms.get(verb), "clauseAgreement");
    else if (!third && subject.explicitNumber && verb === "likes")
      add(pos, "like", "clauseAgreement");
  }
  return issues;
}
