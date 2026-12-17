import type { WritingLanguage } from "./local-writing-model";

// A swap cannot introduce or delete letters. Several of these swaps already
// form words, so a dictionary match alone never licenses a replacement.
export function adjacentSwap(from: string, to: string) {
  if (from.length !== to.length || from === to) return false;
  let i = 0;
  while (from[i] === to[i]) i++;
  return (
    from[i] === to[i + 1] &&
    from[i + 1] === to[i] &&
    from.slice(i + 2) === to.slice(i + 2)
  );
}

// Resolve competing dictionary candidates before the frequency ranker.
// A course subject is not a place to stay, and a German infinitive
// introduced by "statt zu" is not a description of being full.
export function competingSpelling(
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
) {
  if (
    lang === "en" &&
    token === "frce" &&
    /\b(?:its|their|his|her|full|driving|military|police|physical|moral|legal|work) $/u.test(
      before,
    ) &&
    /^\s+(?:from|of|behind|against|in|on|to|for)\b/iu.test(after)
  )
    return "force";
  // A strong construction can break ties that frequency alone gets wrong.
  if (lang === "en") {
    if (
      token === "blck" &&
      /\b(?:is|was|looks|appears|seems|are|were) $/u.test(before) &&
      /^(?:[.!;,]\s+| (?:and|but) )(?:the |my |your |our )?(?:white|blue|red|yellow|green|grey|gray|pink|brown) (?:one|ones|pair)\b/iu.test(
        after,
      )
    )
      return "black";
    if (
      token === "entre" &&
      /\b(?:the|an|this|my|our|your|its|their) $/u.test(before) &&
      /^\s+(?:analysis|study|process|system|project|argument|report|document|team|class|time|day|week|month|year|country|family|building|history|population)\b/iu.test(
        after,
      )
    )
      return "entire";
    if (
      token === "leaes" &&
      /^\s+(?:open|unanswered|unclear|unresolved|undecided|unexplained|little doubt|much to be desired)\b/iu.test(
        after,
      )
    )
      return "leaves";
    if (
      token === "evry" &&
      /\b(?:insist(?:ed|s)?|demand(?:ed|s)?|requir(?:e|es|ed)|recommend(?:ed|s)?|suggest(?:ed|s)?) that $/u.test(
        before,
      ) &&
      /^\s+\p{L}+\s+(?:should|must|be|receive|have|include|meet)\b/iu.test(
        after,
      )
    )
      return "every";
  } else {
    if (
      token === "erkläte" &&
      /^,\s+(?:dass|wie|warum|weshalb|wieso|wann|wo|er|sie|man|es)\b/iu.test(
        after,
      )
    )
      return "erklärte";
    if (
      token === "liße" &&
      /\b(?:wäre[nst]*|hätte[nst]*|würde[nst]*|könnte[nst]*)\b[^.!?]{0,40}, $/u.test(
        before,
      ) &&
      /^\s+sich\b/u.test(after)
    )
      return "ließe";
    if (
      token === "leren" &&
      /\b(?:möchte\p{L}*|will|wollen|kann|können|muss|müssen|soll|sollen|zu)(?: \p{L}+){0,5} (?:schwimmen|tanzen|lesen|schreiben|kochen|spielen|fahren|sprechen|deutsch|englisch|französisch|spanisch) $/u.test(
        before,
      )
    )
      return "lernen";
    if (
      token === "eien" &&
      /\b(?:habe|hat|haben|hatte|hatten|brauche|braucht|suche|möchte|vereinbare|vereinbaren|bekomme|bekommen)(?: \p{L}+){0,3} $/u.test(
        before,
      ) &&
      /^\s+(?:\p{L}*termin|vertrag|antrag|auftrag|brief|plan|anruf|besuch|platz|tisch|kurs)\b/iu.test(
        after,
      )
    )
      return "einen";
    if (
      token === "gebeen" &&
      /\b(?:wurde|wurden|werde|werden|wird|habe|hat|hatten|haben|hatte)(?: \p{L}+){0,4} $/u.test(
        before,
      ) &&
      /^,\s+[^.!?]{0,92}\b\p{L}*zu(?:\p{L}+|\s+\p{L}+)\b/u.test(after)
    )
      return "gebeten";
    if (
      token === "entbhrt" &&
      /^\s+(?:jeder|jeglicher|der|einer) (?:\p{L}+ ){0,2}(?:Grundlage|Basis|Logik|Berechtigung|Begründung)\b/iu.test(
        after,
      )
    )
      return "entbehrt";
  }
  if (
    lang === "en" &&
    (token === "evry" || token === "Evry") &&
    /^\s+(?:day|morning|night|evening|year|month|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/iu.test(
      after,
    )
  ) {
    if (/\b(?:that|the|this|my|his|her|your|our|their) $/u.test(before))
      return token === "evry" ? "very" : undefined;
    return token === "evry" ? "every" : "Every";
  }
  if (
    lang === "en" &&
    token === "stdy" &&
    /\b(?:to|will|can|must|should|could|would|might|lets|let's|we|they|i|you) $/u.test(
      before,
    )
  ) {
    const subject = after.match(/^\s+([A-Za-z]+)\b/u)?.[1]?.toLowerCase();
    if (
      subject &&
      [
        "german",
        "english",
        "french",
        "spanish",
        "italian",
        "chinese",
        "japanese",
        "persian",
        "math",
        "maths",
        "mathematics",
        "physics",
        "history",
        "medicine",
        "law",
        "biology",
        "science",
        "chemistry",
        "economics",
      ].some((word) => word === subject || adjacentSwap(subject, word))
    )
      return "study";
  }
  if (lang === "de") {
    if (
      token === "rumen" &&
      (/^\s+(?:wir|sie|Sie) (?:die|das|den|unsere|unser|ihre|ihr) \p{Lu}\p{Ll}+ auf(?:\s*[.!?,]|$)/u.test(
        after,
      ) ||
        (/\b(?:wir|sie) $/u.test(before) &&
          /^\s+(?:die|das|den|unsere|unser) \p{Lu}\p{Ll}+ auf(?:\s*[.!?,]|$)/u.test(
            after,
          )))
    )
      return "räumen";
    if (
      token === "Hrrn" &&
      /\b(?:habe|haben|hat|hatten|mit)(?: \p{L}+){0,3} $/u.test(before) &&
      /^\s+\p{Lu}\p{Ll}+\s+\p{L}+/u.test(after)
    )
      return "Herrn";
    if (
      (token === "Sattt" || token === "sattt") &&
      /(?:^|[,.;!?]\s*)$/u.test(before) &&
      /^\s+zu\s+(?!sein\b|werden\b)\p{L}+en\s*,/u.test(after)
    )
      return token[0] + "tatt";
    if (
      token === "eien" &&
      /(?:^|\s)(?:über|für|um|ohne|gegen) $/u.test(before) &&
      /^\s+(?:\p{L}*termin|vertrag|antrag|bericht|besuch|vorschlag|auftrag|plan|brief|kurs|anruf)\b/iu.test(
        after,
      )
    )
      return "einen";
  }
}

type Frame = readonly [target: string, context: RegExp, validSource?: string];
const en: Frame[] = [
  [
    "cooks",
    /\b(?:he|she|father|mother|son|daughter|grandmother|grandfather|friend|neighbour|neighbor|teacher|aunt|uncle|brother|sister|chef|wife|husband) # (?:rice|pasta|soup|meals?|dinner|lunch|breakfast|fish|chicken|meat|potatoes|vegetables|eggs)\b/u,
  ],
  [
    "always",
    /\b(?:is|are|seems|was|were|will|can|have|has) # (?:open|closed|ready|late|early|on time|busy|happy|there|here|available|been|had|done|be|go|find|see)\b/u,
  ],
  [
    "There",
    /^# (?:was|is) (?:a|an) (?:\w+ ){0,2}(?:queue|line|crowd|delay|problem|light|noise|message|shop|stop|meeting|concert|sign) (?:at|in|outside|on|by|near|behind|beside|under|next to) /u,
    "Three",
  ],
  [
    "brother",
    /\b(?:his|her|my|our|their|your) (?:younger|youngest|older|oldest|little|elder|eldest|big|twin) #/u,
    "bother",
  ],
  [
    "stopped",
    /# (?:to (?:help|ask|talk|rest|buy|get|check|look|pick|listen|take|see|read|eat|drink)|at (?:a|the|our) (?:station|bus|light|gate|door|crossing))\b/u,
  ],
  [
    "whether",
    /\b(?:know|ask|asked|wonder|wondered|sure|decide|decided|tell|remember|explain|check|determine|uncertain|clear|question is|depends on) # (?:the|it|a|an|we|you|he|she|they|there|this|that|our|my)\b/u,
    "wether",
  ],
  [
    "aimed",
    /\b(?:be|been|was|were|are|is) (?:primarily |particularly |mainly )?# at /u,
    "amed",
  ],
  [
    "after",
    /# (?:everyone|they|we|she|he|i|you|somebody|everybody|someone) (?:has|have|had|arrived|left|finished|came|went|got)\b/u,
  ],
  [
    "Little",
    /^# (?:attention|effort|time|evidence|progress|information|money|research|work) (?:has|had|was|is|will|would|can)\b/u,
  ],
  [
    "lends",
    /# (?:support|weight|credibility|authority|legitimacy|strength|substance|plausibility|credence) to /u,
  ],
  [
    "could",
    /\b(?:i|you|we|they|he|she|it) # (?:never|nveer) (?:capture|understand|accept|forget|see|find|imagine|have|afford|do|explain|say|know|tell|be|make|underestimate|remember|predict)\b/u,
    "cold",
  ],
  [
    "never",
    /\b(?:could|cold|can|would|will|should|must) # (?:capture|understand|accept|forget|see|find|imagine|have|afford|do|explain|say|know|tell|be|make|underestimate|remember|predict)\b/u,
    "nveer",
  ],
  // Only override a dictionary entry when the construction rules it out.
  [
    "wears",
    /\b(?:he|she|father|mother|brother|sister|uncle|aunt|friend|teacher|doctor|nurse|man|woman|child|boy|girl|driver|chef|waiter|neighbour|neighbor|student) # (?:a|an|the|her|his) (?:\w+ ){0,2}(?:coat|hat|jacket|shirt|dress|uniform|watch|suit|scarf|ring|mask|tie|helmet|sweater)\b/u,
    "wars",
  ],
  [
    "raise",
    /\b(?:to|can|will|could|should|must|help|helps|helped|we|they) # (?:more |enough |some )?(?:money|funds|awareness|capital|prices|taxes|standards|questions)\b/u,
    "rise",
  ],
  [
    "children",
    /\b(?:the|our|your|their|his|her|my|some|many|two|three|all|several|young|other|these|those|small) #/u,
    "chidren",
  ],
  ["those", /^these [^,]*\bthan #$/u, "thse"],
  ["these", /^those [^,]*\bthan #$/u, "thse"],
  [
    "bread",
    /\b(?:some|fresh|bake|baked|eat|buy|bought|loaf of|slice of|toast|white|brown|wholemeal|sourdough|(?:cheese|butter|milk|soup|eggs) and) #|# (?:and butter|with cheese|for breakfast)\b/u,
  ],
  [
    "heavy",
    /# (?:rain|traffic|snow|load|box|suitcase|bag|luggage|coat|furniture|boots|rainfall|losses|industry|machinery)\b/u,
  ],
  [
    "irony",
    /\b(?:the|an unintended|a certain|dramatic|verbal|situational|bitter|obvious|deliberate|subtle|with|without|sense of) #/u,
  ],
  [
    "Scarcely",
    /^# (?:had|have|has|was|were|did|can|could|any|anyone|anything)\b/u,
  ],
  [
    "works",
    /\b(?:he|she|father|brother|sister|mother|aunt|uncle|friend|cousin|neighbour|neighbor|husband|wife|colleague) # (?:in|for|as|at|with|from) /u,
    "woks",
  ],
  [
    "clock",
    /\b(?:kitchen|alarm|wall|bedroom|station|tower|church|digital|grandfather|office) #/u,
  ],
  [
    "share",
    /\b(?:like|want|going|willing|prefer|happy|ready|able|glad) to # (?:a|an|the|my|some|our|your|their) .+\bwith\b/u,
  ],
  [
    "ended",
    /\b(?:meeting|party|concert|conference|class|film|movie|show|game|match|lesson|discussion|event|course|season|journey|war) (?:\w+ ){0,3}# (?:sooner|earlier|later|before|after|when|at|by|on|in|well|badly|quickly|abruptly)\b/u,
  ],
  [
    "crowd",
    /\b(?:a|the|an) (?:large|huge|big|small|enormous|angry|excited|cheering|growing|enthusiastic|massive) #/u,
  ],
  [
    "Contrary",
    /^# to (?:the|his|her|my|our|your|their|all|what|popular|expectations|predictions|appearances|common|advice|earlier)\b/u,
  ],
  [
    "known",
    /\b(?:is|are|has been|was|were|be|been|had|have|has) (?:well |already |long |little )?# (?:about|to|as|for|by|that|since|how|whether|before|from|among|throughout)\b/u,
  ],
  // A real word needs evidence for the object AND the action.
  [
    "files",
    /\b(?:open|save|upload|download|delete|copy|restore) (?:my|our|your|the|these|those|some|all the) # (?:on|to|from|onto|in) (?:the |my |our |your |his |her |their |a )?(?:laptop|computer|phone|tablet|folder|disk|drive|desktop|server)\b/u,
    "flies",
  ],
  [
    "There",
    /^# (?:is|was) (?:a|an|one) (?:\w+ ){0,2}(?:cup|plate|cat|dog|letter|desk|chair|glass|table|book|bottle|bag|car|box|picture) (?:on|in|under|above|near|behind|beside|next to) /u,
    "Three",
  ],
  [
    "later",
    /\b(?:will|may|might|could|should|going to|ll) (?:rain|snow|arrive|come|leave|call|start|finish) #(?:$| (?:today|on|tonight|this)\b)/u,
    "latter",
  ],
  [
    "buses",
    /\b(?:change|changed|changing|missed|take|took|catch|caught|switch|switched) # (?:at|in|near|on|to|before|after)\b/u,
  ],
  [
    "towel",
    /\b(?:bring|take|pack|need|borrow|use) (?:me |us )?(?:a|an|the|my|your|another|clean|dry) # .*\b(?:pool|beach|bath|shower|swimming|gym)\b/u,
  ],
  [
    "replied",
    /\b(?:he|she|they|you|we) (?:still )?(?:ha[sd]|have) (?:still )?not #(?: yet)?$/u,
    "relied",
  ],
  [
    "never",
    /\b(?:have|has|had) # (?:been|seen|heard|known|told|done|eaten|gone|felt|met|forgotten|read|written|visited|tried|thought|spoken|stayed|lived|made|worked|travelled|traveled|learned|studied|had)\b/u,
    "nveer",
  ],
  [
    "Never",
    /^# (?:have|has|had) (?:i|we|you|they|she|he|it) (?:been|seen|heard|known|had|felt|met|done|read|spoken|written|thought)\b/u,
    "Nveer",
  ],
  [
    "house",
    /\b(?:built|constructed|rebuilt) in (?:1\d{3}|20\d\d), (?:the|our|this|my) # (?:needs|needed|requires|required) (?:major |extensive |urgent )?(?:repairs?|renovation|restoration)\b/u,
    "hose",
  ],
  ["drive", /\b(?:learn(?:ed|t|ing)?|taught (?:me|us|him|her)) to #$/u, "dive"],
  [
    "everyone",
    /\b(?:when|while|if|until|once|that|whether|because|since) # (?:is|was|will be|has been) (?:present|ready|here|there|available|safe|invited)\b/u,
    "evryone",
  ],
  [
    "would",
    /\b(?:were|had|if|should) [^,]+, [^,]+ # (?:be|have|persist|remain|appear|seem|continue|follow|fail|change|require|lead|allow|result|mean)\b/u,
  ],
  ...[
    "generalised",
    "generalized",
    "summarised",
    "summarized",
    "recognised",
    "recognized",
    "justified",
    "replicated",
    "reproduced",
    "interpreted",
    "implemented",
    "extrapolated",
    "substantiated",
  ].map((target): Frame => [
    target,
    /\b(?:be|been|being|are|were|was|is) (?:widely |generally |easily |reliably )?#/u,
  ]),
  ...[
    "reversal",
    "amendment",
    "consequence",
    "implication",
    "assumption",
    "omission",
    "contradiction",
    "assessment",
    "interpretation",
    "discrepancy",
    "requirement",
    "explanation",
    "conclusion",
  ].map((target): Frame => [
    target,
    /\b(?:an?|the|this|that|its|their|our) (?:\w+ ){0,2}#/u,
  ]),
  [
    "became",
    /# (?:apparent|clear|evident|obvious|known|visible|necessary|possible|available|public|widespread|increasingly)\b/u,
  ],
  [
    "hours",
    /\b(?:for|in|over|after|within|nearly|about|almost|last|next) (?:two|three|four|five|six|seven|eight|nine|ten|several|many|a few|\d+) #/u,
    "horus",
  ],
  [
    "would",
    /\bif .+(?:,| then) (?:i|you|he|she|it|we|they) # (?:be|have|go|like|make|do|say|take|come|know|see|get)\b/u,
    "wold",
  ],
  [
    "waiting",
    /\b(?:be|been|am|is|are|was|were|kept|started|still|already|people|patiently) #/u,
  ],
  [
    "lunch",
    /\b(?:a|the|my|our|for|before|after|at|breakfast and|have|having|had|making|preparing|eating|eat|prepare|make|late|early) #/u,
  ],
  [
    "drink",
    /\b(?:water|tea|milk|coffee|juice) (?:do|did|can|should) (?:you|they|we|i) #|\b(?:not|don't|doesn't|doesn’t|don’t|never) # (?:water|coffee|tea|milk|juice)\b/u,
  ],
  ["Costs", /^# (?:rose|fell|are|have|increased|dropped|doubled)\b/u],
  ...["years", "hours", "months", "weeks", "minutes", "seconds"].map(
    (unit): Frame => [
      unit,
      /\b(?:for|in|over|after|within|nearly|about|almost|last|next) (?:two|three|four|five|six|seven|eight|nine|ten|several|many|a few|\d+) #/u,
    ],
  ),
  [
    "class",
    /\b(?:student|pupil|girl|boy|teacher|kid|child|students|pupils|kids) in (?:the|my|our|her|his|your|their) #/u,
    "cass",
  ],
  [
    "metal",
    /# (?:desk|door|gate|chair|handle|frame|table|box|shelf|cabinet|key|container|object|bar|rod|plate|roof)\b/u,
  ],
  [
    "Three",
    /^# (?:women|men|children|people|adults|students|books|boys|girls|families|friends|workers|cars|hours|days|weeks|years|months|times)\b/u,
  ],
  [
    "ready",
    /\b(?:are|is|was|were|am|be|been|feel|felt|seems?|almost|already|not|get|gets) #(?:$| (?:for|to|by|yet|now|today|soon)\b)/u,
  ],
  ["folders", /\b(?:these|those|some|two|three|all|several|my|the|our) #/u],
  [
    "every",
    /# (?:day|morning|night|evening|year|month|week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/u,
  ],
  [
    "hotel",
    /\b(?:at a|in a|this|the|cheapest|best|expensive|closest|nearest|book a|luxury) #/u,
  ],
  [
    "about",
    /\b(?:worried|excited|thinking|wondering|talking|asking|nervous|curious|concerned|know|knew|learn|read) # (?:the|my|our|your|an?|their|his|her|this|that|it|you|them)\b/u,
    "abut",
  ],
  [
    "since",
    /\b(?:has|have|had|been|i['’]ve|we['’]ve|you['’]ve|they['’]ve) .+ # (?:\d{4}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|last|this|childhood)\b/u,
  ],
  [
    "could",
    /\bif (?:you|she|he|it|i|we|they) # (?:reply|write|send|tell|help|call|explain|check|confirm|give|bring|come|meet|let|provide|make|look|start|find|see|read)\b/u,
    "cold",
  ],
  [
    "drink",
    /\b(?:should|must|to|always|usually|never) # (?:more |some |enough )?(?:water|coffee|tea|milk|juice)\b/u,
  ],
  [
    "small",
    /\b(?:sample|size|room|house|group|number|apartment|budget|team|difference|office|school) (?:was|is|seems|remains|looks) #|\b(?:a|the|very|too|quite) # (?:sample|room|house|group|team|number|difference|study|change|school|office)\b/u,
  ],
  ["Prices", /^# (?:are|may|will|have|rose|fell|increased|dropped)\b/u],
  ["shorter", /\b(?:much|far|slightly|even|considerably|a little) #|# than\b/u],
  [
    "robust",
    /\b(?:evidence|method|approach|analysis|result|model|system|design|strategy|procedure|test|conclusion|data)(?: \w+){0,7} (?:was|is|remains|seems|appears) #/u,
  ],
  [
    "random",
    /\b(?:selection|result|order|sample|sequence|process|pattern|distribution|choice|outcome) (?:was|is|seems|appears) #|\b(?:at|completely) #/u,
  ],
  ["worked", /# (?:well|successfully|perfectly|together|hard|closely)\b/u],
  ["worth", /\b(?:be|is|was|seems|been) # \w+ing\b/u, "wroth"],
  [
    "month",
    /\b(?:paid|due|painted|built|repaired|delivered|completed|published|finished|scheduled|starts?|started|ends?|ended|opens?|opened|closes?|closed|leaves?|left|returns?|returned|arrives?|arrived|travels?|traveled|travelled|move[ds]?|go|went|come|came|meet|met|begins?|began) (?:next|last|this|each|every) #(?:$| (?:at|in|on|when|before|after)\b)/u,
    "moth",
  ],
  ["Built", /^# in (?:1\d{3}|20\d\d)$/u],
  [
    "There",
    /^# (?:aren['’]t|weren['’]t|(?:are|were)(?: not)?) (?:any|many|some|no|two|three|four|five|six|seven|eight|nine|ten|several) (?!times\b|(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?)\b)(?:[a-z]{2,}s|people|children|men|women|mice)(?:$| (?:in|at|on|by|for|to|under|here|there|outside|inside|near|left|available|who|that|with)\b)/u,
    "Three",
  ],
  [
    "three",
    /\b(?:after|within|for|in|every|another|about|nearly|almost|exactly|over|just|only|last|next) # (?:seconds|minutes|hours|days|weeks|months|years|times)\b|\b(?:been|went|travelled|traveled|returned|flown) to (?:[a-z]+ ){1,3}# times(?: |$)/u,
    "there",
  ],
  [
    "today",
    /\b(?:arrive[sd]?|returned|returns?|leaves?|left|begins?|began|starts?|started|ends?|ended|expires?|happened|happens?|finished|closes?|opens?) #(?:$| (?:at|before|after|instead|as|or)\b)/u,
    "toady",
  ],
  [
    "errors",
    /\b(?:fewer|many|more|no|some|common|typing|grammar|spelling|avoid|reduce|reduces|prevent|correct|detect|fix|find|made|make|contains?) #/u,
  ],
  [
    "result",
    /\b(?:a|the|one|our|my|this|that|final|expected|test|same|different) #/u,
  ],
  [
    "results",
    /\b(?:the|our|their|your|these|those|final|expected|test|different|better) #/u,
  ],
  [
    "Strange",
    /^# (?:as|though) (?:it|this|that) (?:may|might|must|can|seems?|sounds?)\b/u,
  ],
];
const de: Frame[] = [
  [
    "warten",
    /\b(?:frauen|männer|kinder|leute|menschen|reisende|gäste|passagiere|eltern|schüler|fahrgäste|freunde|wir|sie) # (?:vor|an|bei|neben) (?:der|dem) (?:bank|bahnhof|haltestelle|kasse|eingang|schule|kino|theater|tür|geschäft|praxis|bäckerei|ampel)$/u,
    "waten",
  ],
  [
    "kauft",
    /\b(?:er|sie|bruder|schwester|vater|mutter|freund|freundin|sohn|tochter|oma|opa|tante|onkel) # (?:frische[mnrs]? |ein(?:e[nmsr]?)? |neue[mnrs]? |sich |gern |oft |immer |jeden |das |die |den )/u,
  ],
  [
    "Unser",
    /^# (?:lehrer|lerer|nachbar|onkel|vater|bruder|kind|chef|haus|auto|hund|sohn|bus|zug|kurs|zimmer|garten|team|gast) /u,
  ],
  [
    "Lehrer",
    /\b(?:unser|unesr|mein|sein|ihr|der|die|dem|ein|neuer|euer) # (?:schreibt|zeigt|erklärt|liest|fragt|gibt|macht|unterrichtet|sagt|spricht|hilft|kommt|arbeitet)\b/u,
  ],
  [
    "leider",
    /\b(?:ist|sind|war|waren|bleibt|bleiben) (?:mir |uns |ihm |ihr |euch |dir )?# (?:zu (?:klein|groß|weit|spät|teuer|lang|kurz|kalt|eng|schwer|warm)|geschlossen|ausverkauft|belegt|kaputt|vorbei)\b/u,
    "lieder",
  ],
  ...[
    "Montag",
    "Dienstag",
    "Mittwoch",
    "Donnerstag",
    "Freitag",
    "Samstag",
    "Sonntag",
  ].map((day): Frame => [
    day,
    /\b(?:am|ab|auf|bis|vor|nach|seit|letzten|nächsten|jeden|kommenden|diesen|vom|zum|für) #/u,
  ]),
  [
    "Essen",
    /\b(?:zum|beim|nach dem|vor dem) # (?:eingeladen|einladen|gehen|gegangen|kommen|gekommen|bleiben|getroffen|treffen|helfen|helfe)\b/u,
  ],
  [
    "ankamen",
    /\b(?:als|sobald|wenn|nachdem) (?:wir|sie|die \p{L}+)(?: \p{L}+){0,4} (?:bahnhof|hotel|flughafen|hause|schule|büro|theater|ziel|dort|hier|endlich|spät) #$/u,
  ],
  [
    "besser",
    /\b(?:verstehe|verstehen|kenne|spreche|fühle|geht|lese|kann|können|schlafe|arbeiten|arbeite|lerne|schreibe|schmeckt|gefällt|wird|ist|viel|etwas|immer|noch) (?:\p{L}+ ){0,5}#$/u,
  ],
  [
    "zustande",
    /# (?:gekommen|kommen|kommt|kam|gebracht|bringen|käme|kamen)\b/u,
  ],
  [
    "keiner",
    /\b(?:sich|mit|bei|von|in|zu|nach|aus|auf|an|unter|wegen|trotz|dank|vor|hinter|neben) # (?:einzigen|einzelnen|anderen|weiteren|bestimmten|sonstigen|dieser) \p{L}+/u,
    "kiener",
  ],
  [
    "führen",
    /\bzu (?:\p{L}+ ){0,3}(?:ergebnissen|problemen|schwierigkeiten|missverständnissen|verzögerungen|konflikten|veränderungen|kosten|folgen|schäden|erfolg|verlusten) #/u,
  ],
  ["beizumessen", /\b(?:gewicht|bedeutung|wert|beachtung|aufmerksamkeit) #/u],
  [
    "Tragweite",
    /\b(?:die|der|deren|seine|ihre|volle|ganze|politische|tatsächliche) # (?:der|des|dieser|seiner|ihrer|eines|einer|von|für)\b/u,
  ],
  ["Spannung", /\b(?:der|die|eine|unter|große|innere|gewisse) # zwischen /u],
  [
    "Angedeuteten",
    /\b(?:dem|des|vom|im|zum) (?:nur |bloß |lediglich |zuvor )?#/u,
  ],
  [
    "Allen",
    /^# (?:\p{L}+ ){0,2}(?:bedenken|einwänden|schwierigkeiten|erwartungen|warnungen|prognosen|hindernissen|problemen|widerständen|zweifeln) zum trotz\b/u,
  ],
  [
    "hielt",
    /\b(?:zum trotz|dennoch|trotzdem|deshalb|daran|dabei) # (?:er|sie|es|man|der|die|das) .*\bfest$/u,
  ],
  [
    "Meine",
    /^# (?:tochter|mutter|tante|freundin|frau|schwester|eltern|kinder|kollegin|oma|nachbarin|familie) (?:möchte|möchten|hat|haben|ist|sind|war|waren|will|wollen|lernt|kommt|wohnt|arbeitet|geht|gehen|spielt)\b/u,
    "Mene",
  ],
  [
    "Trotz",
    /^# (?:der|des|dieser|aller|eines|einer|seiner|ihrer|unserer|vieler|großer|starker) /u,
  ],
  [
    "Obwohl",
    /^# (?:er|sie|es|wir|der|die|das|ich|du|ihr|man|ein|eine|seine|ihre|unser|meine) /u,
  ],
  [
    "Angesichts",
    /^# (?:der|des|dieser|aller|eines|einer|seiner|ihrer|unserer|vieler|solcher) /u,
  ],
  [
    "Unter",
    /^# (?:der|dem|den|dieser|anderem|anderen|allen|keinen|solchen|bestimmten|diesen|schwierigen|günstigen|normalen|welchen) /u,
  ],
  [
    "Heute",
    /^# (?:sind|wollen|möchten|gehen|hast|können|kommen|fahren|arbeiten|bleiben|müssen|haben|werden|lernen|besuchen|sitzen|spielen|öffnen) (?:wir|sie|ihr|du)\b/u,
  ],
  [
    "steht",
    /\b(?:die|der|das|mein|meine|unser|unsere|ein|eine|sein|seine|ihr|ihre) (?:\p{L}+ )?(?:lampe|tisch|sofa|stuhl|flasche|tasse|glas|bett|regal|schrank|auto|fahrrad|koffer|tasche|uhr|computer|monitor|fernseher|pflanze|vase|schreibtisch) # (?:auf|an|am|neben|im|in|vor|hinter|zwischen|unter|dort|hier)\b/u,
    "seht",
  ],
  [
    "heute",
    /\b(?:ist|sind|war|wird|bleibt|werden) # (?:sehr |noch |ziemlich |besonders |etwas )?(?:warm|kalt|kühl|heiß|schön|sonnig|windig|schlecht|gut|wichtig|offen|geschlossen|müde|krank|frei|da)\b/u,
  ],
  [
    "näher",
    /# (?:am|an|bei|bei der|zum|zur) (?:\p{L}+ ){0,4}(?:wohn\p{L}*|lieg\p{L}*|steh\p{L}*|komm\p{L}*|ist|sind|bin|war|wäre|heran|dran)\b/u,
  ],
  [
    "gerne",
    /\b(?:würde|würden|würdest|würdet|hätte|hättest|hätten|möchte|möchten|wollte|will) (?:ich |er |sie |wir |du |ihr )?# (?:\p{L}+ ){0,5}\p{L}+(?:en|ern|eln)($| )/u,
    "gene",
  ],
  [
    "Frist",
    /\b(?:der|einer|dieser|die|eine|diese) (?:kurzen?|knappen?|langen?|gesetzlichen?|vereinbarten?|gesetzten?|vorgesehenen?|abgelaufenen?) #/u,
    "First",
  ],
  [
    "näherer",
    /\b(?:bei|nach|unter) # (?:betrachtung|analyse|prüfung|untersuchung|befassung|erörterung)\b/u,
  ],
  [
    "mahnt",
    /# (?:uns |ihn |sie |ihm |alle )?(?:zur? |zum )(?:vorsicht|ruhe|eile|geduld|besonnenheit|zurückhaltung|umsicht|mäßigung|handeln|frieden)\b/u,
  ],
  ...[
    "Schultaschen",
    "Schultasche",
    "Schulbücher",
    "Schulhefte",
    "Schulranzen",
    "Sporttaschen",
    "Rucksäcke",
    "Handtaschen",
  ].map((target): Frame => [
    target,
    /\b(?:die|der|das|den|mit|eine|seine|ihre|unsere|meine|deine|eure|zwei|drei|viele) #/u,
  ]),
  [
    "neuen",
    /\b(?:unsere|eure|deine|meine|ihre|seine|die|diese) # (?:schuhe|stiefel|handschuhe|socken|kleider|hosen|sachen|möbel|nachbarn|kollegen)\b/u,
  ],
  [
    "Jeden",
    /^# (?:morgen|moren|abend|tag|monat|sommer|winter|sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)\b/u,
  ],
  [
    "Morgen",
    /\b(?:jeden|jdeen|am|heute|gestern|frühen|nächsten) # (?:öffne|öffnen|stehe|stehen|mache|machen|trinke|trinken|lese|lesen|esse|essen|laufe|laufen|fahre|fahren|gehe|gehen|wache|wachen|bin|war|habe|hatte|ist)\b/u,
    "Moren",
  ],
  [
    "meine",
    /\b(?:für|ohne|an|über|um) # (?:kollegin|schwester|mutter|freundin|tochter|familie|eltern|frau|tante|kinder|lehrerin|großmutter|oma)\b/u,
    "miene",
  ],
  [
    "zeigen",
    /\b(?:mir|uns|dir|ihm|ihr|ihnen) (?:bitte )?(?:den weg|die richtung|die route|die adresse|das foto|die fotos|das bild|die bilder)(?: \p{L}+){0,4} #(?: \?)?$/u,
    "ziegen",
  ],
  [
    "Reise",
    /(?:^| )(?:für|auf) (?:die|eine|unsere|meine|seine|ihre|deine) # (?:brauche|brauchen|nehme|nehmen|packe|packen|müssen|muss|habe|haben|sollten|fehlt|fehlen)\b/u,
    "Riese",
  ],
  [
    "fährt",
    /\b(?:straßenbahn|bahn|zug|bus|taxi|fähre|auto|linie|schiff|regionalbahn|s-bahn|u-bahn) # (?:zum|zur|nach|in|an|ab|durch|heute|morgen|über|bis|vom|von|um)\b/u,
  ],
  [
    "aufgeschrieben",
    /\b(?:adresse|nummer|telefonnummer|namen|wort|wörter|antwort|notizen|satz|vokabeln|datum|termin|fragen|liste) #/u,
  ],
  [
    "Laden",
    /\b(?:der|dieser|ein|unser|mein|sein|ihr|kleine|neue) # (?:war|ist|hat|öffnet|schließt|geschlossen|geöffnet|offen|bleibt|macht)\b/u,
  ],
  [
    "Bevor",
    /^# (?:der|die|das|ein|eine|er|sie|es|man|du|wir|ich|ihr|diese|meine|unsere|alle|sich) /u,
  ],
  [
    "waren",
    /(?:,|wir|sie|kinder|eltern|leute|kollegen|mitarbeiter) # (?:bereits|schon|sehr|noch|nicht|alle|immer|damals|gestern|lange|zufrieden|müde|informiert|bereit)\b/u,
  ],
  [
    "meine",
    /\b(?:weshalb|warum|wo|dass|weil|ob|wenn|als|wie|wann|hat|habe|ist|sind|für|ohne) # \p{L}{4,}/u,
    "meeine",
  ],
  [
    "Statt",
    /^# (?:die|der|das|den|sich|eine|einen|ein|seine|ihre|meine|unsere|weitere|neue) .*(?:zu\p{L}{4,}|zu \p{L}+en)$/u,
  ],
  ...[
    "weiterzubilden",
    "nachzureichen",
    "einzureichen",
    "festzulegen",
    "festzustellen",
    "abzuschließen",
    "aufzugeben",
    "auszufüllen",
    "zuzustimmen",
    "aufzuschreiben",
    "vorzulegen",
    "teilzunehmen",
    "abzugeben",
    "einzuhalten",
    "zurückzuweisen",
    "anzunehmen",
    "vorzubereiten",
    "einzuführen",
    "auszuwerten",
    "mitzuteilen",
    "umzusetzen",
    "einzubeziehen",
  ].map((target): Frame => [
    target,
    /(?:,\s+|\b(?:bitte|versucht|versuchen|gebeten|verpflichtet|beschlossen|beabsichtigt|scheint|sind|ist) )(?:\p{L}+ ){0,11}#$/u,
  ]),
  ...[
    "Messbedingungen",
    "Messverfahren",
    "Messwerte",
    "Messungen",
    "Versuchsbedingungen",
    "Arbeitsbedingungen",
    "Rahmenbedingungen",
    "Voraussetzungen",
    "Messinstrumente",
  ].map((target): Frame => [
    target,
    /\b(?:auf|unter|von|den|die|mit|durch|bei|für|neuen|gleichen|unterschiedlichen|veränderten|bestimmten|vergleichbaren|kontrollierten) #/u,
  ]),
  ["Vorbehalten", /\b(?:unter|mit|trotz|von|gegenüber) (?:\p{L}+ ){0,2}#/u],
  [
    "Folgen",
    /\b(?:die|den|der|seine|ihre) (?:langfristigen|kurzfristigen|wirtschaftlichen|sozialen|möglichen|negativen|positiven|schweren|unmittelbaren|finanziellen|ökologischen|politischen) #/u,
    "Flogen",
  ],
  [
    "verleiht",
    /# (?:der|dem|den|ihm|ihr|ihnen|dieser|diesem) (?:\p{L}+ ){0,6}(?:reiz|bedeutung|ausdruck|kraft|gewicht|charakter|wirkung|glaubwürdigkeit|ausstrahlung|tiefe|note|glanz)\b/u,
  ],
  [
    "ihren",
    /\b(?:der|dieser) (?:erzählung|geschichte|handlung|figur|musik|stadt|sache|darstellung|aussage|these|rede|analyse|arbeit|debatte) # (?:\p{L}+ ){0,2}(?:reiz|charakter|sinn|ausdruck|wert|glanz|platz|namen|titel)\b/u,
    "iren",
  ],
  [
    "morgens",
    /\b(?:trinke[nst]?|trinkt|esse[nst]?|isst|frühstücke[nst]?|stehen|stehe|fahre[nst]?|gehe[nst]?|laufe[nst]?|arbeite[nst]?) #/u,
  ],
  [
    "wohnt",
    /\b(?:er|sie|bruder|schwester|mutter|vater|freund|freundin|sohn|tochter|familie|tante|onkel) # (?:in|bei|seit|jetzt|noch|hier|dort|neben)\b/u,
  ],
  [
    "meine",
    /\b(?:habe|hatte|werde|muss|kann|will|möchte) (?:ich )?# (?:fahrkarte|tasche|brille|wohnung|schlüssel|unterlagen|sachen|karte|jacke|fahrkarten|prüfung)\b/u,
    "miene",
  ],
  [
    "Einkaufen",
    /\b(?:beim|zum|nach dem|vor dem) # (?:helfen|geholfen|gehen|vergessen|mitnehmen)\b/u,
  ],
  ...[
    "Beschäftigte",
    "Angestellte",
    "Studierende",
    "Mitarbeitende",
    "Teilnehmende",
    "Beschäftigten",
    "Studierenden",
    "Angestellten",
  ].map((target): Frame => [
    target,
    /\b(?:die|der|den|mit|von|viele|mehrere|einige|alle|wenige|zahlreiche|manche|unsere) #/u,
  ]),
  ["Hätte", /^# (?:ich|sie|er|es|man|der|die|das) .+/u],
  [
    "Betrieben",
    /\b(?:bei|in|aus|von|mit|zwischen) (?:kleinen|großen|kleineren|größeren|mittelständischen|privaten|öffentlichen|vielen|einigen|diesen|den|mehreren) #|\bbei \p{L}+en # auf widerstand\b/u,
    "Betreiben",
  ],
  [
    "lobte",
    /\b(?:lehrer|lehrerin|trainer|trainerin|chef|chefin|dozent|dozentin) # (?:den|seinen|ihren|die|seine|ihre) (?:schüler|schülerin|schülerinnen|klasse|mannschaft|kollegen|kollegin|mitarbeiter|studenten|studentin)\b/u,
  ],
  [
    "geworden",
    /\b(?:war|waren|ist|sind|sei|seien|wäre|wären) (?:\p{L}+ ){0,5}(?:öffentlich|bekannt|klar|deutlich|sichtbar|offensichtlich|notwendig|wichtiger|schwieriger|besser|größer|bewusst) #/u,
  ],
  [
    "wären",
    /\b(?:wenn|falls) [^,]+ (?:erfüllt|erreicht|abgeschlossen|vorhanden|geklärt|gegeben|möglich|verfügbar) #$/u,
  ],
  // Preserve the inflection. Comparative forms are not always in the lexicon.
  ...[
    "kleiner",
    "flexibler",
    "sorgfältiger",
    "gründlicher",
    "genauer",
    "ausführlicher",
    "einfacher",
    "zuverlässiger",
    "deutlicher",
    "umfassender",
    "lückenhaft",
    "nachvollziehbar",
    "einleuchtend",
    "übertragbar",
    "unabhängig",
    "unterschiedlich",
    "aussagekräftig",
    "widersprüchlich",
    "erforderlich",
  ].flatMap((stem) =>
    ["e", "en", "em", "es", "er"].map((ending): Frame => [
      stem + ending,
      /# \p{L}{4,}/u,
    ]),
  ),
  ...[
    "einleuchtend",
    "übertragbar",
    "vergleichbar",
    "nachvollziehbar",
    "zuverlässig",
    "aussagekräftig",
    "unterschiedlich",
    "erforderlich",
    "widersprüchlich",
  ].map((target): Frame => [
    target,
    /\b(?:so|noch so|wenig|kaum|sehr|ist|sind|wäre|scheint|erscheint) #|# (?:sind|ist|waren|sei|seien|wären|bleiben|erscheinen)\b/u,
  ]),
  [
    "Hause",
    /\b(?:nach|zu) #(?:$| (?:an|bin|ist|bleiben|kommen|gehen|fahren|gefahren|gegangen|gekommen|bleibt|arbeiten|war)\b)/u,
  ],
  [
    "arbeite",
    /# ich\b|\bich # (?:mit|in|an|für|bei|seit|als|heute|jeden|jetzt|morgen)\b/u,
  ],
  [
    "genau",
    /\b(?:sehr|ziemlich|äußerst|besonders|ganz|nicht|so|unglaublich) #/u,
  ],
  [
    "Diese",
    /^# (?:einschränkung|aufgabe|regel|frage|entscheidung|methode|aussage|studie|ergebnisse|daten|wörter|beispiele|probleme|annahme|arbeit|lösung)\b/u,
  ],
  [
    "folgt",
    /# (?:im|in|auf|der|dem|den|dieser|daraus|gleich|nun|später|morgen)\b/u,
  ],
  ["mehrfacher", /\b(?:nach|bei|trotz|unter|mit) # \p{L}+/u],
  [
    "waren",
    /\b(?:alle|wir|sie|teilnehmenden|teilnehmer|kinder|menschen|ergebnisse|daten|personen|schüler|gäste) # (?:einverstanden|da|hier|dort|gestern|heute|schon|sehr|nicht|zufrieden|müde|überrascht|deutlich)\b/u,
  ],
  [
    "meinen",
    /\b(?:stolz|gespannt|froh|warte|warten|freue mich) auf # (?:fortschritt|erfolg|besuch|freund|bruder|vater|urlaub|abschluss|beitrag|termin|sohn)\b/u,
    "minen",
  ],
  [
    "Kohärenz",
    /\b(?:die|der|den|eine|an|ohne|ihre|seine|deren|textuelle|inhaltliche|sprachliche|schwächen|stärken|fördern|beeinträchtigen) #/u,
  ],
  [
    "Unvermittelte",
    /^# (?:them[a-z]+|wechsel|übergänge|sprünge|änderungen|fragen|reaktionen)\b/u,
  ],
  [
    "anders",
    /\b(?:wirkt|klingt|aussieht|ist|war|sieht|scheint|fühlt|wird|verhält)(?: \p{L}+){0,6} # als\b/u,
    "andres",
  ],
  [
    "müsse",
    /\b(?:laut|zufolge|sagte|meinte|berichtete|erklärte|betonte|schrieb|forderte)\b[^.!?:;]{0,62} # (?:das|der|die|er|sie|man|es|eine?)\b.+ (?:werden|sein|haben)\b/u,
  ],
  ["Bevor", /^# (?:ich|du|er|sie|es|wir|ihr|der|das|die|man)\b/u],
  ["bevor", /(?:^|, )# (?:ich|du|er|sie|es|wir|ihr|der|das|die|man)\b/u],
  ["losfahre", /\bich #$/u],
  ["Setze", /^# (?:dich|mich|ihn|sie|es|den|die|das|einen|deine|bitte)\b/u],
  [
    "bitte",
    /\b(?:dich|mich|mir|uns|komm|ruf|gib|lies|schreib|bring|fahren sie|öffne|nimm|mach|setz|setzen sie) #/u,
  ],
  ["Mache", /^# (?:bitte|weiter|das|die|dir|einen|eine|es|jetzt)\b/u],
  ["Prüfe", /^# (?:bitte|den|die|das|dein|deine|zuerst|noch|ob)\b/u],
  [
    "meine",
    /\b(?:ist|sind|war|waren|das|für|ohne) # (?:tasche|bücher|schuhe|schlüssel|eltern|freunde|mutter|schwester|familie|notizen|wohnung)\b/u,
    "miene",
  ],
  [
    "meinen",
    /\b(?:an|für|um|ohne|über|gegen|sehe|besuche|frage|kenne|treffe|liebe) # (?:bruder|vater|freund|lehrer|sohn|mann|onkel|nachbarn|kollegen)\b/u,
    "minen",
  ],
  [
    "deine",
    /# (?:pläne|eltern|freunde|kinder|unterlagen|fragen|bücher|schuhe|gedanken|notizen)\b/u,
  ],
  ["Trend", /\b(?:den|der|ein|einen|dem|dieser|diesen|klarer|deutlicher) #/u],
  [
    "Effekt",
    /\b(?:den|der|ein|einen|dem|dieser|diesen|positiven|negativen|deutlichen|gleichen) #/u,
    "Effket",
  ],
  [
    "Realitätsgrad",
    /\b(?:den|der|ein|einen|dem|dieser|diesen|denselben|gleichen|hohen|geringen) #/u,
  ],
  [
    "Viele",
    /^# (?:menschen|kinder|leute|teilnehmende|studierende|lernende|schüler|eltern|personen|studien|fragen|probleme|bücher|beispiele)\b/u,
  ],
  ["erhobenen", /# (?:daten|zahlen|werte|informationen|befunde|einwände)\b/u],
  [
    "dauern",
    /# (?:ein|eine|einen|zwei|drei|mehrere|lange|länger|bis|noch|nur)\b/u,
  ],
  [
    "länger",
    /\b(?:hat|haben|habe|muss|musste|viel|etwas|noch|immer|nicht|deutlich|wesentlich|erheblich|zu) #|# als\b/u,
  ],
  [
    "arbeiten",
    /# (?:müssen|muss|musste|mussten|können|dürfen|sollen|will|wollen|möchte|kann)\b|\b(?:länger|hart|weiter|zusammen|gemeinsam|heute|wieder) #/u,
  ],
  ["müssen", /\b(?:wir|sie|kinder|leute) #|(?:en|ern|eln) #$/u],
  [
    "zuvor",
    /# (?:bereinigt|geprüft|erhoben|veröffentlicht|erwähnt|beschrieben|festgelegt|genannt|gesagt|gezeigt)\b/u,
  ],
  [
    "Daten",
    /\b(?:die|der|den|diese|meine|unsere|erhobenen|vorliegenden|bereinigten|alle) #/u,
  ],
  [
    "Projektleiterin",
    /\b(?:die|der|eine|einer|unsere|meine|neue|neuen|als) #/u,
  ],
  [
    "effizient",
    /\b(?:ist|war|arbeitet|arbeitet sehr|sehr|besonders|äußerst|und|auch) #/u,
  ],
  [
    "teuer",
    /\b(?:ist|war|wäre|ist es|ist sie|ist er|ist das|zu|viel zu|sehr|ziemlich|so) #$/u,
    "teer",
  ],
  [
    "begründet",
    /# (?:den|seinen|ihren|die|das|seine|ihre) (?:bedarf|antrag|entscheidung|position|urteil|auswahl|maßnahme|these|forderung|vorschlag)\b/u,
  ],
  ["nennt", /# (?:einen|eine|ein|mehrere|drei|die|den|als)\b/u],
  [
    "lange",
    /\b(?:habe|haben|hat|hast|hatte|war|bin|ist) (?:ich|du|er|sie|wir|ihr) # (?:im|in|am|auf|an|mit|bei|für|nach|vor)\b/u,
    "lage",
  ],
  [
    "führen",
    /\b(?:kann|können|könnte|könnten|würde|würden|wird|werden|dürfte) zu (?:\p{L}+ ){1,4}#$/u,
  ],
  [
    "wiederholte",
    /\b(?:den|die|das|eine) (?:messung|versuch|studie|frage|aufgabe|übung|untersuchung|test|satz|vorgang) #$/u,
  ],
  // Distinguish a main-clause verb from subordinate "dass er abreitet".
  [
    "arbeitet",
    /^(?:(?:der|die|mein[e]?|dein[e]?|unser[e]?|sein[e]?|ihr[e]?) [\p{L}]+|er|sie) # (?:sehr|zu|so|besonders|ziemlich|immer|wieder|heute|jeden|viel|schnell|langsam|gut|in|bei|als|am|an)\b/u,
    "abreitet",
  ],
  [
    "Leider",
    /^# (?:habe ich|hat (?:er|sie)|haben (?:wir|sie)) (?:\p{L}+ ){1,3}(?:vorschlag|nachricht|brief|anfrage|antwort|anruf|einladung|meldung|auftrag|termin|hinweis|wunsch|bericht|antrag) (?:noch |heute |gar )?nicht (?:gesehen|erhalten|bekommen|verstanden|gelesen|gefunden|geschafft|bemerkt)$/u,
    "Lieder",
  ],
  [
    "Schreib",
    /^# (?:die|das|den|eine?n?|deine?n?) .+ und (?:mach|lies|lerne?|übe?|sag|schick|geh|prüfe?)\b/u,
    "Schrieb",
  ],
  [
    "schreibe",
    /^ich (?:lese|höre|lerne|prüfe|suche|mache|sammle|markiere|öffne) .+ und # (?:dann|danach|anschließend|später|gleich|eine?n?|die|den|das)\b/u,
    "schriebe",
  ],
  [
    "Ihren",
    /\b(?:ich|wir|sie|er|für|über|auf|um|an|mit|nach|aus|in|von|bei|zu|danke|vielen dank für) # (?:vorschlag|brief|antrag|termin|besuch|anruf|bericht|text|namen|beitrag|rat|unterlagen|antworten|fragen|hinweis|wunsch|auftrag|vertrag)\b/u,
  ],
  [
    "Kommt",
    /^# (?:bitte|doch|ihr|morgen|heute|herein|rein|mit|zurück|alle|er|sie|es|der|die|das|zum|zur)\b/u,
  ],
  [
    "Darum",
    /^# (?:nehme|nehmt|nimmt|nehmen|gehe|geht|gehen|fahre|fährt|fahren|habe|hat|haben|bin|ist|sind|bleibe|bleibt|bleiben|muss|müssen|kann|können|möchte|bitte|brauche|brauchen|sollte|sollten|werde|wird|werden)\b/u,
  ],
  [
    "früher",
    /\b(?:viel|etwas|noch|schon|auch|immer|heute|morgen|minuten|stunden|tage|jahre|war|hat|bin|habe|ist|sind|als) #|# (?:als|aufzu\p{L}+|zu|nach|in|ins|mit|an|auf|kommen|gehen|aufstehen|anfangen|losfahren|arbeiten)\b/u,
  ],
  [
    "Folgen",
    /\b(?:unbeabsichtigte|schwere|weitreichende|negative|positive|mögliche|ernste|unerwartete|gravierende|rechtliche|finanzielle) # (?:haben|hat|hätte|hatte|sind|für|nach|mit)\b|\b(?:unbeabsichtigte|schwere|weitreichende|negative|positive|mögliche|ernste|unerwartete|gravierende|rechtliche|finanzielle) #$/u,
    "Flogen",
  ],
  [
    "meine",
    /\b(?:bitte|bringe|bring|habe|suche|finde|nehme|hole|packe|sind|für|ohne) # (?:\p{L}+ ){0,2}(?:materialien|bücher|tasche|unterlagen|freunde|kinder|eltern|schuhe|schlüssel|sachen|notizen|fragen|papiere|aufgaben|familie|schwester|mutter)\b/u,
    "miene",
  ],
  [
    "Abruf",
    /\b(?:auf|zum|der|dem|den|ein|beim|schnelle[nr]?|regelmäßige[nr]?|aktive[nr]?|wiederholte[nr]?) #/u,
  ],
  [
    "Falls",
    /^# (?:der|die|das|ein[e]?|es|du|ihr|er|sie|wir|ich|sich|noch|heute|morgen|jemand|kein[e]?|dein[e]?|mein[e]?)\b/u,
  ],
  [
    "Quellenklammer",
    /\b(?:eine|der|die|einer|jede|ohne|mit|fehlende|vollständige|korrekte) #/u,
  ],
  [
    "Einbettung",
    /\b(?:eine|der|die|einer|ohne|mit|grammatische[nr]?|sprachliche[nr]?|syntaktische[nr]?|soziale[nr]?|inhaltliche[nr]?|korrekte[nr]?) #/u,
  ],
  [
    "Notion",
    /\b(?:in|aus|mit|bei|für|nach) #(?:$| (?:und|oder|ein|auf|ab|an|gespeichert|notiert|eintragen|speichern|übertragen)\b)/u,
  ],
  ...["e", "en", "em", "es", "er"].map((ending): Frame => [
    "gemeldet" + ending,
    /\b(?:dem|den|das|die|des|der|ein|eine[mnrs]?|bereits|zuvor|gestern|heute) # \p{L}+/u,
  ]),
];

function indexFrames(frames: Frame[]) {
  const map = new Map<string, Frame[]>();
  for (const frame of frames) {
    const [target, , realWord] = frame;
    // Keep the first letter and case. A dictionary word requires an
    // explicit contrast. Otherwise index only internal key errors.
    const keys = new Set<string>();
    if (realWord) keys.add(realWord);
    else
      for (let i = 1; i < target.length - 1; i++) {
        const prefix = target.slice(0, i);
        const suffix = target.slice(i + 1);
        keys.add(prefix + suffix);
        keys.add(prefix + target[i] + target[i] + suffix);
        if (target[i] !== target[i + 1])
          keys.add(prefix + target[i + 1] + target[i] + suffix.slice(1));
      }
    for (const key of keys) map.set(key, [...(map.get(key) ?? []), frame]);
  }
  return map;
}
const indexed = { en: indexFrames(en), de: indexFrames(de) };
const surnames = ["Becker", "Müller", "Weber"];

export function hasSpellingFrame(lang: WritingLanguage, word: string) {
  return (
    indexed[lang].has(word) ||
    (lang === "de" && surnames.some((name) => adjacentSwap(word, name)))
  );
}

// Read one immutable view of the surrounding spelling repairs. No new
// reading is used to infer another one or to change the learner's draft.
export function contextualRepair(
  lang: WritingLanguage,
  token: string,
  before: string,
  after: string,
  known: boolean,
  intent: string,
  repairedTitle: boolean,
) {
  const left = before
    .split(/[.!?:;\n]/u)
    .at(-1)!
    .trim()
    .toLowerCase();
  const right = after
    .split(/[,.!;:\n]/u)[0]!
    .trim()
    .toLowerCase();
  const slot = (left + " # " + right).trim().replace(/\s+/gu, " ");
  if (
    /\b(?:herr|herrn|frau|liebe|lieber|hallo|name|nachname|heiße|heißt|surname|dear|hello|named|called)$/u.test(
      left,
    ) ||
    /\b(?:mr|mrs|ms|fr|dr|prof)\.\s*$/iu.test(before)
  ) {
    // A surname is not verifiable from context. Only compare with a course
    // name if the adjacent title was itself repaired. Never replace a
    // conventional salutation or a name supplied in the stated meaning.
    if (
      lang === "de" &&
      repairedTitle &&
      (/\bmit herrn$/u.test(left) ||
        /^(?:kontaktiert|angerufen|erreicht|getroffen|besucht)\b/u.test(
          right,
        )) &&
      !known &&
      !/\p{Script=Latin}/u.test(intent)
    ) {
      const candidates = surnames.filter((name) => adjacentSwap(token, name));
      if (candidates.length === 1) return { word: candidates[0]!, name: true };
    }
    return;
  }
  const matches = indexed[lang].get(token)?.filter(([target, cue, source]) => {
    if (!source && known) return false;
    if (target === "replied" && !/^\s*(?:yet\s*)?(?:[.!?]|$)/iu.test(after))
      return false;
    if (
      target === "drive" &&
      !/^\s*,\s+[^,.!?\n]{1,60}\b(?:car|truck|van|driver['’]s licen[cs]e)\b/iu.test(
        after,
      )
    )
      return false;
    if (
      target === "Hätte" &&
      !/^[^,.!?\n]+,\s+(?:hätte|wäre|könnte|würde|müsste|hätten|wären|könnten|würden)\b/iu.test(
        after,
      )
    )
      return false;
    if (
      target === "wären" &&
      !/^\s*,\s+(?:ließe|wäre|könnte|würde|müsste|hätte|könnten|würden)\b/iu.test(
        after,
      )
    )
      return false;
    if (target === "three" && /\b(?:ago|earlier|before|later)\b/u.test(right))
      return false;
    if (
      target === "Leider" &&
      /\b(?:lieder|musik|liedtexte|gesungen|gehört|gespielt|singen)\b/u.test(
        right,
      )
    )
      return false;
    if (target === "Schreib" && after.includes("?")) return false;
    if (
      target === "Notion" &&
      !/\b(?:notiz\p{L}*|bedeutung\p{L}*|wort\p{L}*|wörter|text\p{L}*|liste\p{L}*|schreib\p{L}*|eintrag\p{L}*|speicher\p{L}*|datei\p{L}*|plan\p{L}*|dokument\p{L}*|vokabel\p{L}*)\b/u.test(
        left,
      )
    )
      return false;
    // A date plus building repairs disambiguates house. A swapped
    // "built" is evidence here without depending on the order of edits.
    if (target === "house") {
      const lead = left.split(/\s/u)[0]!;
      if (adjacentSwap(lead, "built") && lead.startsWith("b"))
        return cue.test("built" + slot.slice(lead.length));
    }
    return cue.test(slot);
  });
  if (matches?.length && matches.every(([word]) => word === matches[0]![0]))
    return { word: matches[0]![0], name: false };
}
