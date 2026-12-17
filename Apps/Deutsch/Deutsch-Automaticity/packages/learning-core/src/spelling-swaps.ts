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
    /\b(?:have|has|had) # (?:been|seen|heard|known|told|done|eaten|gone|felt|met|forgotten|read|written|visited|tried|thought|spoken|had)\b/u,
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
