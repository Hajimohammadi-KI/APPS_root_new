import type { WritingIssue } from "./writing-rules";
const messages = {
  compare: [
    "For a comparison, use than. Then usually describes a time or the next step.",
    "برای مقایسه از than استفاده کن. then معمولاً به زمان یا مرحلهٔ بعد اشاره می‌کند.",
  ],
  // State the reason for a change instead of presenting it as spelling.
  population: [
    "Use a plural noun for the group counted by this percentage.",
    "برای گروهی که درصدی از آن را بیان می‌کنی، اسم جمع به کار ببر.",
  ],
  trend: [
    "Use rose when the figure itself went up. Raised normally needs an object.",
    "وقتی خود عدد افزایش پیدا کرده از rose استفاده کن. raised معمولاً به مفعول نیاز دارد.",
  ],
  possessive: [
    "Use its for possession. It's is short for it is or it has.",
    "برای مالکیت از its استفاده کن. it's کوتاه‌شدهٔ it is یا it has است.",
  ],
  transition: [
    "In formal writing, separate this introductory phrase with a comma.",
    "در نوشتهٔ رسمی، این عبارت آغازین را با ویرگول از جمله جدا کن.",
  ],
  past: [
    "Use the simple past for a change in a completed time period.",
    "برای بیان تغییر در یک بازهٔ زمانی تمام‌شده از گذشتهٔ ساده استفاده کن.",
  ],
} as const;
const finished =
  "(?:last (?:year|month|week|quarter)|in (?:19\\d{2}|200\\d|201\\d)|(?:from (?:19|20)\\d{2} to|between (?:19|20)\\d{2} and) (?:19\\d{2}|200\\d|201\\d))";
const change =
  "(?:risen|fallen|grown|gone up|gone down|increased|decreased|declined|dropped|doubled|tripled|expanded|reached|peaked|fluctuated|remained|changed|improved|reduced|climbed|plunged|jumped)";
const measurement =
  "(?:by |to |at |from |of |about |almost |roughly |approximately |over |under |around |more than |less than |its |a |the |peak |highest |lowest |level |value |percent |percentage |points |per cent |million |billion |thousand |times |steadily |slightly |dramatically |significantly |gradually |rapidly |sharply |considerably |substantially |stable |constant |unchanged |[0-9]+(?:[.,][0-9]+)?%? )";
// Allow only a short measurement between the change and its time frame.
// A nearby year might instead modify a relative clause or a comparison.
const changeFrame = new RegExp(
  "\\b((?:have|has) (" +
    change +
    "))(?= ((?:" +
    measurement +
    "){0,7})(" +
    finished +
    ")$)",
  "diu",
);
const datedFrame = new RegExp(
  "^" +
    finished +
    ",? (?:the |a )?(?:(?:total|average|annual|overall|monthly) )?(?:sales|prices?|rates?|production|exports?|income|value|levels?|numbers?|figures?|share|percentage|proportion|population|amount|costs?|demand|supply|use|consumption|unemployment)(?: (?:of|for|in) (?:[\\p{L}-]+ ){1,4}| )((?:have|has) (" +
    change +
    "))(?= [0-9A-Za-z%., -]{1,75}$|$)",
  "diu",
);
const past = new Map([
  ["risen", "rose"],
  ["grown", "grew"],
  ["fallen", "fell"],
  ["gone up", "went up"],
  ["gone down", "went down"],
]);
export function englishEssayIssues(
  text: string,
  support: "en" | "de" | "fa",
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  // Treat decimal points as part of the measurement. Splitting a price
  // could hide a later predicate and turn a passive into an active verb.
  for (const m of text.matchAll(/(?:[^!?\n.;]|(?<=\d)\.(?=\d))+/gu)) {
    const clause = m[0].trim();
    if (!clause || clause.length > 360) continue;
    const offset = m.index! + m[0].indexOf(clause);
    function add(
      match: RegExpExecArray,
      key: keyof typeof messages,
      replacement: string,
    ) {
      const [a, b] = match.indices![1]!;
      issues.push({
        start: offset + a,
        end: offset + b,
        original: clause.slice(a, b),
        replacement,
        message: messages[key][support === "fa" ? 1 : 0],
        ruleId: "essay." + key,
      });
    }
    // Require a following predicate so a modifier such as household
    // income or student debt is never pluralized as a group of people.
    for (const unit of clause.matchAll(
      /(?:\b\d+ ?(?:%|percent|per cent)|\b(?:percentage|share|proportion)) of (household|student|worker|participant|respondent|employee|resident|visitor|customer|adult|parent|family)(?= (?:had|have|were|are|reported|said|owned|used|rose|fell|increased|decreased|raised from \d+ to \d+)\b)/dgu,
    )) {
      add(
        unit,
        "population",
        unit[1] === "family" ? "families" : unit[1] + "s",
      );
    }
    // Only use the intransitive form for a complete trend with two
    // endpoints. A passive or a reduced relative may need "raised".
    const trend =
      /^(?:[Tt]he (?:rate|price|figure|(?:number|share|proportion|percentage) of (?:households?|students?|workers?|participants?|respondents?|employees?|residents?|visitors?|customers?|adults?|parents?|families))|(?:[Tt]he )?(?:[Pp]rices|[Ss]ales|[Rr]ates)) (raised)(?= from \d+%? to \d+(?:%| (?:percent|per cent|dollars|pounds|euros))?(?: last (?:year|month|week))?$)/du.exec(
        clause,
      );
    if (trend) add(trend, "trend", "rose");
    // A temporal or conditional then can also follow a comparative.
    if (!/\b(?:if|unless|when|once|until|only|back)\b/iu.test(clause)) {
      for (const c of clause.matchAll(
        /\b(?:[Mm]ore|[Ll]ess|[Ff]ewer|taller|shorter|larger|smaller|higher|lower|better|worse|greater|faster|slower|cheaper|older|younger|earlier|later|longer|rather) (then)(?= (?:\d+|twice as|(?:two|three|four|five|ten)fold|the|an?|their|our|my|his|her|your|its|those|these|that of|expected|before|other|most|any|(?:I|we|you|they|he|she) (?:thought|had|expected|predicted|imagined))\b)/dgu,
      ))
        add(c, "compare", "than");
      for (const c of clause.matchAll(
        /\brather (then)(?= (?:go|take|leave|wait|buy|spend|pay|use|using|working|staying|being|going|be|make|trying|getting|watching|doing|looking)\b)/dgu,
      ))
        add(c, "compare", "than");
    }
    for (const p of clause.matchAll(
      /\b(?:has|have|had|with|for|of|to|in|on|at|from|reached|lost|changed|explains?|serve[sd]?|fulfi[l]{1,2}s?) (it['’]s)(?= (?:own|peak|function|purpose|purposes|place|meaning|surroundings|position|role|benefits|advantages|disadvantages|value|level|price|growth|population|history|importance|influence|location|name|shape|size|members|students|employees|development|highest|lowest|main|first|last)\b)/dgu,
    )) {
      add(p, "possessive", "its");
    }
    const head =
      /^([Ii]t['’]s) (?:location|purpose|name|population|value|role|price|function|size|meaning|share|rate|position|influence) (?:has|was|is|will|would|can|could|became|increased|decreased|remained)\b/du.exec(
        clause,
      );
    if (head) add(head, "possessive", head[1]![0] + "ts");
    const link =
      /^(In conclusion|To sum up|All in all|In my opinion|On the other hand|For instance|For example|Moreover|Furthermore|Nevertheless|However|Firstly|Secondly|Thirdly|Finally|In contrast)(?= (?:I|we|they|it|he|she|there|this|these|those|many|most|the(?: [a-z]+){1,2}) (?:have|has|had|can|could|would|will|must|should|is|are|was|were|do|does|did|need|needs|believe|think|seems|seem|shows|show|suggest|suggests)\b)/du.exec(
        clause,
      );
    if (link && !/^However [^,]+,/u.test(clause))
      add(link, "transition", link[1] + ",");
    if (
      /\b(?:since|until|now|already|that|which|who|while|where|before|after|today|recently|ever|during)\b/iu.test(
        clause,
      )
    )
      continue;
    if (/\bthe last (?:year|week|month|quarter)\b/iu.test(clause)) continue;
    const dated = changeFrame.exec(clause) ?? datedFrame.exec(clause);
    // In a modal perfect or an infinitive, "have" carries no tense of
    // its own. Only accept it after a recognizable plural subject.
    if (
      dated &&
      /^have /iu.test(dated[1]!) &&
      !/\b(?:we|they|you|I|sales|exports|imports|prices|numbers|figures|rates|profits|levels|costs|wages|earnings|salaries|temperatures|values|proportions|percentages|students|visitors|people|workers|countries|households|revenues|incomes|expenses|shares|fees|taxes|rents|standards) $/iu.test(
        clause.slice(0, dated.indices![1]![0]),
      )
    )
      continue;
    if (
      dated &&
      !/\b(?:and|but|or)\b/u.test(clause.slice(dated.indices![1]![1]))
    ) {
      const part = dated[2]!;
      add(dated, "past", past.get(part) ?? part);
    }
  }
  return issues;
}
