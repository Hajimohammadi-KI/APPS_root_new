import type { WritingIssue } from "./writing-rules";

type Support = "fa" | "en" | "de";

// Limit a veto to its source span. Unrelated repairs in the same sentence
// stay available even when the learner has to decide between two readings.
function englishIssue(text: string, issue: WritingIssue, support: Support) {
  const { original, replacement, start, end } = issue;
  const before = text.slice(Math.max(0, start - 64), start);
  const after = text.slice(end, end + 60);

  // The "of" introduces a set, and "good" can mean a beneficial effect.
  if (
    original === "of" &&
    replacement === "for" &&
    /\b(?:most|least) famous $/iu.test(before)
  )
    return;
  if (
    original === "more good" &&
    /^ than (?:bad|harm|damage|evil)\b/iu.test(after)
  )
    return;

  // Contrast "eleven years old" with "an eleven-year-old girl". Adding
  // only an s to an attributive measure would create a third, wrong form.
  if (
    original === "year" &&
    replacement === "years" &&
    /^ old (?:woman|man|girl|boy|child|children|person|people|male|female|student|daughter|son|dog|cat|baby|brother|sister)\b/iu.test(
      after,
    )
  )
    return;

  // A relative clause or comparison after children is not a possessed noun.
  if (
    original === "childrens" &&
    replacement === "children's" &&
    /^ (?:like|who|whom|which|are|were|have|play|live|go|need|want|from|in|with|under|between)\b/iu.test(
      after,
    )
  ) {
    return {
      ...issue,
      ruleId: "pluralBeforeClause",
      replacement: "children",
      message: {
        en: "Children is already plural. There is no following noun here that belongs to the children.",
        de: "Children ist bereits der Plural. Hier folgt kein Nomen, das den Kindern gehört.",
        fa: "واژهٔ children خودش جمع است. در این عبارت چیزی به کودکان نسبت داده نشده که به نشانهٔ مالکیت نیاز داشته باشد.",
      }[support],
    };
  }
  // The passive needs the past participle of raise. Keep rose only for
  // intransitive simple past. A perfect auxiliary alone is ambiguous.
  if (original === "rised" && replacement === "rose") {
    if (/\b(?:has|have|had) (?:\w+ )?$/iu.test(before)) return;
    if (
      /\b(?:am|is|are|was|were|been|being)(?: (?:slightly|gradually|slowly|recently|sharply))? $/iu.test(
        before,
      )
    ) {
      return {
        ...issue,
        ruleId: "passiveRaised",
        replacement: "raised",
        message: {
          en: "Use raised for something that has been lifted. Rose is the simple past of rise.",
          de: "Für etwas, das angehoben wurde, steht im Passiv raised. Rose ist die einfache Vergangenheit von rise.",
          fa: "برای چیزی که بالا برده شده، در ساخت مجهول از raised استفاده کن. واژهٔ rose گذشتهٔ سادهٔ rise است.",
        }[support],
      };
    }
  }
  return issue;
}

// An infinitive group can be the subject of sein. Its own object is
// accusative. Protect the entire determiner/adjective group, not just "einen".
function germanIssue(text: string, issue: WritingIssue) {
  const { ruleId, start, end } = issue;
  // Expanding "im Ihrem" must never change formal "your" to "her/their".
  if (
    ruleId === "deShortArticle" &&
    / Ihr(?:en|em|er|es|e)?$/u.test(issue.original)
  ) {
    const replacement = issue.replacement.replace(
      / ihr(?=e?[nmrs]?$)/u,
      " Ihr",
    );
    return {
      ...issue,
      replacement,
      message: issue.message.replace(/ ihr(?=e?[nmrs]?(?:\b|$))/gu, " Ihr"),
    };
  }
  // A separated multiplier in "drei fach bezahlt" is not a plural subject.
  if (
    issue.original === "fach" &&
    /\b(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|\d+) $/iu.test(
      text.slice(0, start),
    ) &&
    /^ (?:[^.,!?;]{1,60} )?(?:bezahlt|verdient|vergütet|teurer|billiger|höher|schneller)(?!\p{L})/iu.test(
      text.slice(end),
    )
  )
    return;
  // Both the noun reader and the sentence reader can propose an ending.
  const adjective =
    ruleId === "deAdjectiveEnding" || ruleId === "draftNoun.adjective";
  if (ruleId === "deCaseIs" || adjective) {
    const left = text.slice(Math.max(0, start - 96), start);
    const right = text.slice(start, start + 120);
    const article =
      /(?:^|[,;:] |(?:dass|weil|obwohl|wenn|ob|da) )(?:(?:den|einen|diesen|meinen|seinen|ihren) (?:\p{Ll}+en )?)?$/iu;
    if (
      article.test(left) &&
      /^(?:(?:den|einen|diesen|meinen|seinen|ihren) )?(?:\p{Ll}+en ){0,2}\p{Lu}\p{Ll}+ zu \p{Ll}+(?:en|ern|eln)(?!\p{L})/u.test(
        right,
      )
    )
      return;
    // In a chain of relative clauses "die" can be the subject rather
    // than a plural article. Do not weaken the adjective in that case.
    if (
      adjective &&
      /(?:,\s*die [^.!?;]{1,75}\b(?:und|oder|aber|auch) |,\s*)die $/iu.test(
        left,
      ) &&
      /^ \p{Lu}\p{Ll}+ (?:\p{Ll}+ ){0,3}\p{Ll}+(?:en|ern|eln)(?=[.,;:!?]|$)/u.test(
        text.slice(end, end + 90),
      )
    )
      return;
  }
  // On engines without scoped regular expression flags a preceding noun
  // still distinguishes a genitive possessor from a new indirect object.
  if (
    ruleId === "deDativeVerb" &&
    issue.original === "der" &&
    /\p{Lu}\p{Ll}+ $/u.test(text.slice(0, start))
  )
    return;
  return issue;
}

// A stay or journey has a duration. Keep für and the learner's number
// intact. Months, days and years lose only their extra dative -n.
function durations(text: string, support: Support, existing: WritingIssue[]) {
  if (!/für /iu.test(text)) return existing;
  const result = [...existing];
  for (const match of text.matchAll(
    /\bfür (?:[2-9]|[1-9]\d+|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf) (Monaten|Tagen|Jahren)(?![\p{L}-])/giu,
  )) {
    const original = match[1]!;
    if (!/^\p{Lu}/u.test(original)) continue;
    const end = match.index + match[0].length,
      start = end - original.length;
    const left = text
      .slice(0, match.index)
      .split(/[.,;:!?\n]/u)
      .at(-1)!;
    const right = text.slice(end).split(/[.,;:!?\n]/u)[0]!;
    if (
      !/\b(?:bleib(?:e|st|t|en)|blieb(?:en)?|geh(?:e|st|t|en)|ging(?:en)?|fahr(?:e|t|en)|fähr(?:st|t)|reis(?:e|t|en)|buch(?:e|t|en)|miet(?:e|et|en))\b/iu.test(
        left + " " + right,
      )
    )
      continue;
    if (/\b(?:schon|bereits|seit|davor|vorher)\b/iu.test(left)) continue;
    // A competing edit touching the same noun takes precedence.
    if (result.some((x) => x.start < end && start < x.end)) continue;
    const since = result.findIndex(
      (x) => x.ruleId === "deSince" && x.start === match.index,
    );
    if (since !== -1) result.splice(since, 1);
    result.push({
      start,
      end,
      original,
      replacement: original.slice(0, -1),
      ruleId: "durationAccusative",
      message: {
        en: "Für expresses a duration here and takes the accusative. Keep the number and use the plural without the dative ending -n.",
        de: "Für bezeichnet hier die Dauer und verlangt den Akkusativ. Die Zahl bleibt gleich, das Dativ-n entfällt.",
        fa: "اینجا für مدت را نشان می‌دهد و با آکوزاتیو می‌آید. عدد ثابت می‌ماند و n داتیو از آخر اسم جمع حذف می‌شود.",
      }[support],
    });
  }
  return result;
}

// Apply the same context to rules proposed for a whole draft or a clause.
export function contextualIssues(
  text: string,
  language: "en" | "de",
  support: Support,
  issues: readonly WritingIssue[],
) {
  const kept: WritingIssue[] = [];
  for (const issue of issues) {
    const supported =
      language === "en"
        ? englishIssue(text, issue, support)
        : germanIssue(text, issue);
    if (supported) kept.push(supported);
  }
  return language === "de" ? durations(text, support, kept) : kept;
}
