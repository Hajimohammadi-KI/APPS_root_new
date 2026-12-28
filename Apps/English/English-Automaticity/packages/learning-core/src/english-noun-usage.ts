import type { WritingIssue } from "./writing-rules";

type Support = "fa" | "en" | "de";
const messages = {
  // Distinguish the place adverb and the compound noun from modifiers.
  outdoors: [
    "Use outdoors for where you spend time. Outdoor describes a noun, as in outdoor activities.",
    "برای گفتن اینکه وقت را کجا می‌گذرانی از outdoors استفاده کن. outdoor صفت است، مثل outdoor activities.",
  ],
  countryside: [
    "Write countryside as one word when you mean rural areas.",
    "برای اشاره به نواحی روستایی countryside را یک‌کلمه‌ای بنویس.",
  ],
  according: [
    "Use according to when naming the source or basis for a statement.",
    "هنگام اشاره به منبع یا مبنای گفته، پس از according حرف اضافهٔ to را بیاور.",
  ],
  same: [
    "Use the same as to compare two values.",
    "برای مقایسهٔ دو مقدار برابر، از the same as استفاده کن.",
  ],
  change: [
    "Use by for the size of a change, and to for the final value.",
    "میزان تغییر را با by و مقدار نهایی را با to بیان کن.",
  ],
  gap: [
    "Use between to compare the two groups separated by this gap.",
    "برای اشاره به فاصلهٔ میان دو گروه از between استفاده کن.",
  ],
  engaged: [
    "Use engaged in when describing participation in an activity.",
    "برای بیان مشارکت در یک فعالیت، از engaged in استفاده کن.",
  ],
  related: [
    "Use related to to express a connection between things.",
    "برای بیان ارتباط میان دو موضوع از related to استفاده کن.",
  ],
  country: [
    "When this name refers to the country itself, use the definite article the.",
    "وقتی این نام به خود کشور اشاره دارد، حرف تعریف the را پیش از نام آن بیاور.",
  ],
  definite: [
    "Use the before the noun in this expression.",
    "در این عبارت، قبل از اسم حرف تعریف the بیاور.",
  ],
  superlative: [
    "Use one of the followed by the superlative and a plural noun.",
    "برای اشاره به یکی از اعضای یک گروه، پس از one of و پیش از صفت عالی، the بیاور و اسم را جمع بنویس.",
  ],
  count: [
    "This expression needs an article before the singular countable noun. Choose a or an by the next sound.",
    "در این عبارت اسم مفرد و شمارش‌پذیر است. بسته به صدای آغازین واژهٔ بعد، پیش از آن a یا an بیاور.",
  ],
  account: [
    "Use account for to describe a share of the total.",
    "برای بیان سهم از کل، پس از فعل account حرف اضافهٔ for را بیاور.",
  ],
  depend: [
    "Use depend on when one thing is determined by another.",
    "برای بیان وابستگی، پس از فعل depend حرف اضافهٔ on بیاور.",
  ],
  attention: [
    "Use pay attention to when naming what needs attention.",
    "برای مشخص کردن موضوع توجه، بعد از pay attention حرف اضافهٔ to را بیاور.",
  ],
} as const;
type Kind = keyof typeof messages;

// An article belongs to the standalone geographical name, not to an
// attributive modifier, a publication, or a team name. Look for an
// explicit geographical frame before a list as well as a safe ending.
const countryFrame =
  /\b(?:[Ii]n|[Ff]rom|[Tt]o|[Oo]f|[Ff]or|[Bb]etween|[Aa]cross|[Tt]hrough|[Ww]ith|visited|visiting|covered|include|includes|including|compares|compared) (?:(?:the )?[A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+){0,2}(?:, (?:and )?| and | or )){0,6}$/u;
const endsName =
  /^(?:[.,;?!](?:\s|$)|$| (?:is|are|has|had|was|were|in|from|during|between|last|next|this|for|at|before|after|since|than|while|where|with|to|as|and|or)\b)/u;
const subjectVerb =
  /^ (?:is|has|was|had|shows|accounts|represents|remains|recorded|experienced)\b/u;
function countryArticle(text: string, start: number, name: string) {
  const prefix = text.slice(Math.max(0, start - 180), start);
  const tail = text.slice(start + name.length, start + name.length + 110);
  if (
    /\b(?:abbreviation|acronym|code|shorthand|short) for $/iu.test(prefix) ||
    /^ (?:is|was) (?:short for|an? (?:abbreviation|acronym|code)|shorthand for|spelled|spelt)\b/u.test(
      tail,
    )
  )
    return;
  // A coordinated modifier can continue past a comma or "and".
  if (
    /\bthe (?:US|UK|USA|United States|United Kingdom) (?:and|or) $/u.test(
      prefix,
    )
  )
    return;
  const endOfList = tail.replace(
    /^(?:, [A-Z][A-Za-z]+(?=,| and | or )){1,6}/u,
    "",
  );
  const nextName =
    /^(?:, (?:and )?| (?:and|or) )(?:[A-Z][A-Za-z]+ ){1,3}([a-z]+)\b/u.exec(
      endOfList,
    );
  if (
    nextName &&
    !/^(?:and|or|in|was|is|were|had|has|are|from|with|at|between|for|to|during|while|showed|show|account|accounted|rose|fell|have|recorded)$/u.test(
      nextName[1]!,
    )
  )
    return;
  if (!prefix.trim() || /[.!?]\s+$/u.test(prefix))
    return subjectVerb.test(tail) ? "The " + name : undefined;
  // An address names city, state and country without an article:
  // "in Vero Beach, Florida, United States".
  if (/\p{Lu}[\p{L}.]+, $/u.test(prefix) && !/ (?:and|or) $/u.test(prefix)) {
    const places = /(?:\p{Lu}[\p{L}.]+(?: \p{Lu}[\p{L}.]+)*, )+$/u.exec(
      prefix,
    )![0];
    if (
      !/^(?:, | (?:and|or) )(?:(?:and|or) )?(?:the )?(?!I\b)\p{Lu}/u.test(
        tail,
      ) &&
      !/^(?:Germany|France|Spain|Italy|China|Japan|India|Canada|Mexico|Iran|Russia|Australia|Brazil|Turkey|Austria|Poland|Sweden|Norway|Denmark|Belgium|Portugal|Greece|Egypt|Ireland)\b/u.test(
        places,
      )
    )
      return;
  }
  if (!countryFrame.test(prefix) || !endsName.test(tail)) return;
  return "the " + name;
}
export function englishNounUsage(
  text: string,
  support: Support,
): WritingIssue[] {
  const result: WritingIssue[] = [];
  if (text.length > 12000 || !/[A-Za-z]/u.test(text)) return result;
  function suggest(
    pattern: RegExp,
    kind: Kind,
    edit: (original: string, start: number) => string | undefined,
  ) {
    for (const match of text.matchAll(pattern)) {
      const [start, end] = match.indices![1]!;
      const original = match[1]!;
      const replacement = edit(original, start);
      if (!replacement || replacement === original) continue;
      result.push({
        start,
        end,
        original,
        replacement,
        ruleId: "enNoun." + kind,
        message: messages[kind][support === "fa" ? 1 : 0],
      });
    }
  }
  suggest(
    /\b(United States(?: of America)?|United Kingdom|Netherlands|Philippines|USA|UK|US)\b/dgu,
    "country",
    (name, start) => countryArticle(text, start, name),
  );
  const definite = (s: string) => "the " + s;
  const indefinite = (s: string) =>
    (/^(?:[aeiou]|hour)/u.test(s) ? "an " : "a ") + s;
  // These frames establish location. Avoid a following noun, as in
  // countryside protection, and a literal side of something.
  suggest(
    /\b(?:live|lives|lived|living|grew up|growing up|stay|stayed|work|works|worked|born|time) in the (country side)(?=[,.!?;]|$| (?:and|where|when|near|with|for|in|as|to)\b)/dgu,
    "countryside",
    () => "countryside",
  );
  suggest(
    /\b(?:(?:live|lives|lived|living|grew up|growing up|stay|stayed|work|works|worked|born|time) in|(?:move|moved|moving|go|went|going|return|returned) to) (countryside)(?=[,.!?;]|$| (?:and|when|where|near|for|with|in|last|next|as|to)\b)/dgu,
    "definite",
    definite,
  );
  // An adverb follows the duration, but a named outdoor activity can
  // follow the adjective instead. Avoid guessing before an open phrase.
  suggest(
    /\b[Ss]p(?:end|ends|ending|ent) (?:(?:more|less|much|some|most of|all|a lot of) )?(?:(?:their|his|her|my|our|your|its) )?(?:free |spare )?time (outdoor)(?=[,.!?;]|$| (?:than|as|when|with|in|during|because|instead|every|enjoying)\b)/dgu,
    "outdoors",
    () => "outdoors",
  );
  // Limit definite articles to complete noun phrases. Internet access
  // and a century used to modify a following noun have different syntax.
  suggest(
    /\b(?:use|uses|using|used|access to|connect to|connected to|without) ([Ii]nternet)(?=[,.!?;]|$| (?:at|in|for|to|on|when|every|from|with|during)\b)/dgu,
    "definite",
    definite,
  );
  suggest(
    /\b(?:protect|protecting|preserve|preserving|damage|damaging|harm|harming|pollute|polluting) (environment)(?=[,.!?;]|$| (?:from|by|in|for)\b)/dgu,
    "definite",
    definite,
  );
  suggest(
    /\b(?:[Ii]n|[Dd]uring|[Ss]ince|[Bb]y|[Oo]f) ((?:1[0-9]th|20th|21st) century)(?=[,.!?;]|$| (?:when|in|and|with|until|there|people)\b)/dgu,
    "definite",
    definite,
  );
  // Use only bounded countable complements. Work, housing, employment
  // and other mass readings such as room to grow and opportunity
  // intentionally fall outside these frames.
  suggest(
    /\b(?:look|looks|looking|looked|search|searching|searched) for ((?:(?:new|better|different|small|large|affordable|full-time|part-time) )?(?:job|apartment|flat|house|solution))(?=[,.!?;]|$| (?:in|near|with|for|after|because|to|that|where|since)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:live in|lives in|living in|lived in|grew up in|born in|move to|moved to|moving to) ((?:big|large|small|busy|quiet|beautiful|modern|old|remote) (?:city|town|village))(?=[,.!?;]|$| (?:in|near|called|with|where|last|when|and|outside|for)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:is|was|became|becomes|be) ((?:important|essential|necessary|key|vital|major|central|integral|fundamental|crucial) (?:part|element|component))(?= of )/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:find|found|finding|offer|offers|suggest|suggests) ((?:good|better|possible|practical|effective|simple|alternative) solution)(?= (?:to|for) )/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b[Ff]rom ((?:economic|biological|social|political|scientific|legal|historical|environmental|practical|psychological|personal) point of view)(?=[,.!?;]|$)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:go|went|goes|going) for ((?:(?:long|short|quick|brief) )?(?:walk|swim|run|ride))(?=[,.!?;]|$| (?:before|after|in|with|around|through|every|on|by|along|to)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:[Ii]n|[Oo]f|[Tt]o|[Ff]rom) (modern world)(?=[,.!?;]|$| (?:today|we|people|it|is|where|that|many|with|has)\b)/dgu,
    "definite",
    definite,
  );
  suggest(/(?:^|[.!?;] )On (other hand)(?=,)/dgu, "definite", definite);
  suggest(
    /\b[Oo]ne of ((?:best|worst|largest|smallest|biggest|highest|lowest|oldest|youngest|(?:most|least) (?:popular|important|common|frequent|effective|significant|useful|expensive|interesting|successful)) [a-z]{3,}s)\b/dgu,
    "superlative",
    definite,
  );
  suggest(
    /\b[Oo]n ((?:daily|weekly|monthly|yearly|annual|hourly|regular|occasional|temporary|permanent|voluntary|part-time|full-time) basis)(?=[,.;!?]|$| (?:for|in|to|and|with|by|during|since|until|at|as|but|when)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:play|plays|played|playing) ((?:(?:important|essential|active|significant|crucial|key|major|central|vital|leading|critical|minor|prominent|decisive|positive|negative|large|small|special) )?role)(?=[,.;!?]|$| (?:in|for|as|during|when|and|but|to)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:receive|receives|received|need|needs|require|requires|required|spend|spends|spent|save|saves|saved|use|uses|used|waste|wastes|wasted|contain|contains|produce|produces|produced|provide|provides|provided|with|of) ((?:huge|large|great|significant|small|considerable|substantial|enormous|excessive|limited|unusually large|increasing|growing) (?:amount|number))(?= of )/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:is|was|becomes|became|create|created|produce|produced) (work of art)(?=[,.;!?]|$| (?:in|that|which|and)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:make|made|makes|making) ((?:big|huge|significant|important|enormous|real|positive) difference)(?=[,.;!?]|$| (?:in|to|for|when)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(accounted|accounts|account)(?= (?:about |nearly |almost |approximately |over )?\d{1,3}(?:[.,]\d+)?(?: ?%| per ?cent)(?: of |[,.!?;]|$))/dgu,
    "account",
    (s, start) =>
      /\b(?:into|bank|your|their|our|my|the|an|in|per|its|his|her|savings) $/iu.test(
        text.slice(0, start),
      )
        ? undefined
        : s + " for",
  );
  suggest(
    /\b(?:depend|depends|depending|depended) (of)(?= (?:the|a|an|our|their|his|her|your|my|its|how|what|whether|this|these|which)\b)/dgu,
    "depend",
    () => "on",
  );
  suggest(
    /\b(?:pay|pays|paid|paying) (?:more |close |special |particular |great )?attention (on)(?= (?:the|this|these|your|our|their) (?:instructions|details|problem|problems|needs|issue|issues|quality|importance|difference|differences|consequences|fact|effects|results|advice|risks)\b)/dgu,
    "attention",
    () => "to",
  );

  suggest(
    /\b([Aa]ccording)(?= (?:the |their |our |his |her |its |your |my |this |these |that |those )(?:latest |recent |official |new |annual |own )?(?:figures|data|report|research|study|survey|results|chart|graph|table|statistics|findings|law|instructions|needs|budget|requirements|opinion)\b)/dgu,
    "according",
    (s) => s + " to",
  );
  suggest(
    /\bthe same (to)(?= (?:the (?:value|number|proportion|amount|percentage|figure|rate)|that of|those of)\b)/dgu,
    "same",
    () => "as",
  );
  suggest(
    /\b(?:fell|rose|dropped|increased|declined|decreased) (for)(?= (?:about |almost |roughly |approximately |nearly )?\d{1,3}(?:[.,]\d+)?(?: ?%| per ?cent)(?:[.,;!?]|$| (?:in|last|between|from|during|by|over)\b))/dgu,
    "change",
    () => "by",
  );
  suggest(
    /\bgap (in)(?= (?:men and women|women and men|boys and girls|girls and boys|rich and poor)\b)/dgu,
    "gap",
    () => "between",
  );
  suggest(
    /\b(?:in|of|on|throughout) (child['’]s (?:life|development|education|upbringing|future|health|well-being))(?=[,.;!?]|$| (?:and|in|as|when|is|are|at|depends|can|will)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\b(?:was|is|were|are|remained|be|stayed) (same)(?= as )/dgu,
    "definite",
    definite,
  );
  suggest(/\b(?:[Aa]t|[Bb]y) (same time)\b/dgu, "definite", definite);
  suggest(
    /\b(?:find|found|suggest|suggested|propose|proposed|offer|offered) (solution)(?= to (?:the|this|that|our|their) (?:problem|issue|challenge|crisis)\b)/dgu,
    "count",
    indefinite,
  );
  suggest(
    /\bengaged (into)(?= (?:volunteer work|work|research|activities|politics|business|social activities|teaching|learning|doing)\b)/dgu,
    "engaged",
    () => "in",
  );
  suggest(
    /\b(?:is|are|was|were) related (with)(?= (?:this|the|that|these|those) (?:issue|problem|topic|subject|issues|problems|topics|subjects)\b)/dgu,
    "related",
    () => "to",
  );
  return result;
}
