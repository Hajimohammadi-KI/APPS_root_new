import type { Offer } from "./advanced-writing";

// Preserve the original auxiliary chain. There is no guessing from -ed or
// a spelling suffix. A passive takes only a known transitive participle.
const forms: Readonly<Record<string, string>> = {
  wrote: "written",
  gave: "given",
  took: "taken",
  did: "done",
  drew: "drawn",
  spoke: "spoken",
  stole: "stolen",
  ate: "eaten",
  chose: "chosen",
  mistook: "mistaken",
  undertook: "undertaken",
  withdrew: "withdrawn",
  threw: "thrown",
  saw: "seen",
  wore: "worn",
  drove: "driven",
  knew: "known",
  forgot: "forgotten",
  broke: "broken",
  tore: "torn",
  hid: "hidden",
  forbade: "forbidden",
  overcame: "overcome",
  forgave: "forgiven",
  shook: "shaken",
  sang: "sung",
  rode: "ridden",
  blew: "blown",
  froze: "frozen",
  grew: "grown",
  began: "begun",
  went: "gone",
  came: "come",
  arose: "arisen",
  flew: "flown",
  ran: "run",
  swam: "swum",
  became: "become",
};
// Rose, fell and lay can open intact noun phrases such as "rose gold",
// "fell running" or "lay members". Do not infer a past-tense verb here.
const notPassive = new Set("went came arose flew ran swam became".split(" "));
// The statistical suggestion and the explicit passive must agree when a
// spelling is also a noun. An unfamiliar complement is not proof of a verb.
export function possibleSpokeNoun(word: string, next: string) {
  return (
    word === "spoke" &&
    !!next &&
    !/^(?:a|an|in|to|of|for|with|on|about|as|at|before|during|by|the|my|his|her|our|your|their|very|more|less|out|up|too|well|briefly|openly|clearly|english|german|french|spanish|persian)$/iu.test(
      next,
    )
  );
}

// Saw can be a tool and broke a state of finances. Do not turn a
// legitimate description into a passive.
function participles(sentence: string, offer: Offer) {
  const groups =
    /\b((?:(?:[Mm]ay|[Mm]ight|[Ss]hould|[Cc]ould|[Ww]ould|[Mm]ust|[Cc]an|[Ww]ill|[Nn]eed|[Oo]ught to|[Oo]ught not to|to) (?:(?:not|never|well|hardly|already|also|possibly|even|just|still) ){0,3}(?:have (?:been )?|be ))|(?:(?:has|had|have) (?:not |never |already )?been ))(?:already |never |not |just )?([a-z]+)(?=\b)/dgu;
  for (const m of sentence.matchAll(groups)) {
    const word = m[2]!,
      passive = /(?:be|been) $/u.test(m[1]!);
    if (!Object.hasOwn(forms, word) || (passive && notPassive.has(word)))
      continue;
    const [start, end] = m.indices![2]!;
    const rest = sentence.slice(end);
    if (possibleSpokeNoun(word, /^ (\p{L}+)/u.exec(rest)?.[1] ?? "")) continue;
    if (/^[-'’\p{L}\d]/u.test(rest)) continue;
    if (
      word === "saw" &&
      !/^(?:$|,| (?:the|them|us|him|her|it|you|me|this|as|by|in|at|before|during|through|that|such|anything|nothing|someone|anyone)\b)/u.test(
        rest,
      )
    )
      continue;
    if (
      word === "broke" &&
      (passive ||
        !/^ (?:the|this|a|an|my|his|her|its|their|your|our|it|into|down)\b/u.test(
          rest,
        ))
    )
      continue;
    offer(passive ? "enPassive" : "enPerfect", start, word, forms[word]!);
  }
}

// Limit noun phrases to ordinary, explicit subjects. Direct questions and
// subject wh-clauses ("who was there?") do not license a swap. Require an
// introductory frame and a predicate after the complete subject phrase.
const subject = String.raw`(?:I|you|he|she|it|we|they|(?:the|this|that|these|those|our|your|her|my|his|their) (?:(?:next|new|last|first|original|main|same|final|second|revised|proposed|earlier|local|other|current) )?[a-z]+)`;
const frame =
  /\b(?:know|knows|knew|understand|understands|wonder|wondering|wondered|wonders|ask|asks|asked|tell me|tell us|find out|explain|explains|establish|clarify|determine|unclear|uncertain|disagreement|agreement as to|question is|(?:remains|is) (?:uncertain|unclear) is|is (?:not |still )?open|is not)$/iu;
const embedded = new RegExp(
  String.raw`\b(why|when|where|how|whether) ((is|are|was|were|has|had|have|will|would|should|could|can|might|may|must) (${subject}))(?= |,|$)`,
  "dgu",
);
const infinitive =
  /^(?:be|have|go|come|leave|meet|arrive|begin|start|end|stop|open|close|work|take|reduce|increase|affect|improve|help|explain|account|understand|tell|appreciate|realise|realize|learn|argue|infer|conclude|claim|prove|admit|question|deny|suggest|imply|support|justify|mean|change|accept|conflate|expect|make|apply|remain|see|give|consider|allow|agree|remember|predict|follow|assume|say|know|find|publish|succeed)$/u;
const participle =
  /^(?:[a-z]{3,}ed|been|done|taken|written|given|seen|made|known|chosen|shown|drawn|gone|come|found|sent|held|left|received|forgotten|mistaken|proven|begun|broken|become|withdrawn|read|told|lost|put|led|understood|thought|kept|felt|met|paid|sold|built|spoken|hidden)$/u;
const predicate =
  /^(?:[a-z]{3,}ing|plausible|possible|available|reliable|relevant|necessary|ready|late|early|due|open|closed|accurate|effective|valid|consistent|clear|correct|true|sufficient|wrong|right|safe|appropriate|complete|responsible|important|urgent|successful|eligible|still|here|there|at|in|on|from|under|to|so)$/u;
function agrees(who: string, aux: string) {
  // Do not repair only the word order if a pronoun still conflicts with
  // the verb. London-style collective agreement stays outside this check.
  if (/^(?:I|he|she|it|we|they|you)$/u.test(who)) {
    if (/^(?:is|has|does)$/u.test(aux)) return /^(?:he|she|it)$/u.test(who);
    if (/^(?:are|were)$/u.test(aux)) return /^(?:we|you|they)$/u.test(who);
    if (/^(?:do|have)$/u.test(aux)) return /^(?:I|we|you|they)$/u.test(who);
    if (aux === "was") return /^(?:I|he|she|it)$/u.test(who);
  }
  return true;
}
function hasPredicate(aux: string, tail: string) {
  const first =
    /^ (?:(?:not|never|always|ever|already|really|still|actually|even|recently|yet|just|now|possibly|also) ){0,2}([a-z]+)(?=[ ,]|$)/u.exec(
      tail,
    )?.[1];
  if (!first) return false;
  if (/^(?:is|are|was|were)$/u.test(aux))
    return participle.test(first) || predicate.test(first);
  if (/^(?:have|had|has)$/u.test(aux)) return participle.test(first);
  return infinitive.test(first);
}

// Negative inversion applies to the whole initial adverbial. "Only the
// author" is a subject, not a fronted adverbial. Retain the same finite
// auxiliary and require a compatible main verb rather than adding one.
const fronted = new RegExp(
  String.raw`^(Never|Seldom|Rarely|Only then|Only later|Only in retrospect|Only after the (?:meeting|debate|trial|vote|review|event|election|interview)|At no point|Not once|In no way|Under no circumstances|On no account|By no means) ((${subject}) (did|do|does|has|have|had|can|could|may|will|might|must|should|would|was|were|is|are))(?= )`,
  "du",
);

// Only a complete event with an identified subject supports dropping
// question do. Keep the past tense of did, and preserve a following time.
const eventQuestions = new RegExp(
  String.raw`\b(when|where|why|how) ((does|did) ((?:the|my|your|our|their) (?:bus|train|plane|flight|ferry|tram|coach|lecture|lesson|course|class|exam|concert|conference|meeting|workshop|interview|event|film|show|session|talk|presentation|ceremony|match|service|festival|programme|program|shop|office|library|museum|school)) (start|begin|end|stop|leave|arrive|finish|open|close|run|depart))(?=$| (?:in|on|at|before|after|this|today|tomorrow|yesterday|so|early|late|from|for|every|next|last|during|near)\b)`,
  "dgu",
);
const pastTime: Record<string, string> = {
  begin: "began",
  stop: "stopped",
  leave: "left",
  run: "ran",
};
function eventOrder(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(eventQuestions)) {
    if (!frame.test(sentence.slice(0, m.index).trimEnd())) continue;
    const base = m[5]!;
    const verb =
      m[3] === "did"
        ? (pastTime[base] ?? base + (base.endsWith("e") ? "d" : "ed"))
        : base + (base.endsWith("sh") ? "es" : "s");
    offer("enDo", m.indices![2]![0], m[2]!, m[4] + " " + verb, m[1]);
  }
}

// The complement following a base form is crucial: "cause for concern"
// is a noun, whereas "caused by" names a passive action.
const basePart: Record<string, string> = {
  sell: "sold",
  buy: "bought",
  choose: "chosen",
  give: "given",
  take: "taken",
  send: "sent",
  write: "written",
  draw: "drawn",
  withdraw: "withdrawn",
  bring: "brought",
  move: "moved",
  cause: "caused",
  draft: "drafted",
  submit: "submitted",
  deliver: "delivered",
  publish: "published",
  cancel: "cancelled",
  revise: "revised",
  approve: "approved",
  reject: "rejected",
  confirm: "confirmed",
  replace: "replaced",
  check: "checked",
  remove: "removed",
  // Complete is also an adjective ("has been complete for years").
  // There is no reliable passive edit for it based on the verb alone.
  announce: "announced",
  repair: "repaired",
  pay: "paid",
  sign: "signed",
};
function verbGroups(sentence: string, offer: Offer) {
  // Require a genuine passive frame, not a be + noun construction or
  // an ordinary infinitive such as "what we should do is move".
  for (const m of sentence.matchAll(
    /\b(?:(?:ha[ds]|have|could have|may have|might have|must have|would have|should have) (?:(?:all|already|only|not|never|just|since|recently) ){0,2}been|Had (?:the|our|their|your|my) (?:[a-z]+ ){1,3}been|too (?:fragile|heavy|large|delicate|expensive|difficult|old|dangerous|weak|important) to be) ([a-z]+)(?=$|[, ])/dgu,
  )) {
    const word = m[1]!,
      after = sentence.slice(m.indices![1]![1]);
    if (!Object.hasOwn(basePart, word)) continue;
    if (word === "cause" && !/^ by /u.test(after)) continue;
    if (
      word === "draft" &&
      !/^ (?:by|more|less|properly|carefully|precisely|clearly)\b/u.test(after)
    )
      continue;
    if (
      after &&
      !/^(?:,| (?:by|more|less|carefully|correctly|properly|safely|precisely|clearly|in|to|on|before|after|at|for|during|since|last|today|tomorrow|yesterday|from|out|without|with|again|earlier)\b)/u.test(
        after,
      )
    )
      continue;
    offer("enPassive", m.indices![1]![0], word, basePart[word]!);
  }
  // The unambiguous overregularized spelling bringed and perfect became
  // can occur in dependent clauses not covered by simple sentence rules.
  for (const m of sentence.matchAll(
    /\b(?:had|has|have) (?:already |never |not |just )?(bringed|became)(?=[ ,]|$)/dgu,
  )) {
    const part = m[1] === "bringed" ? "brought" : "become";
    offer("enPart", m.indices![1]![0], m[1]!, part, part);
  }
  // A dated first meeting is a completed event, not the causal use of since.
  for (const m of sentence.matchAll(
    /\b(?:have|has) (?:knew|known|been in touch with|worked with) (?:\p{Lu}\p{Ll}+|them|her|him|each other) since we (meet) (?=(?:at|in|on|during) [^,;:]{1,65}\b(?:last (?:year|month|week|summer|spring|autumn|winter)|(?:in )?(?:19|20)\d{2})$)/dgu,
  ))
    offer("enSince", m.indices![1]![0], m[1]!, "met");
}

// An inverted past condition requires the participle only in a clearly
// delimited counterfactual frame, never in a direct question headed by Had.
function formalSubjects(sentence: string, offer: Offer) {
  const inverted =
    /^Had (?:I|she|he|we|you|they|(?:the|those|these|our|both|all) (?:participants|witnesses|students|passengers|authors|applicants|members|officials|experts|researchers|visitors|guests|editors|organisers|organizers|customer|author|writer|applicant|manager|editor|director|teacher|student)) (?:not |already |ever |never )?(knew|saw|wrote|gave|took|chose|forgot|mistook|overcame|undertook|understood|withdrew|began|broke|came|went|drew|spoke|became)(?= [^,;:]{1,110}, (?:I|she|he|we|you|they|it|(?:the|our|their|your|his|her) [a-z]+) (?:would|might|could) (?:not |never |well )?(?:have|be|need|know|go|stay|see|feel|think|choose) )/du.exec(
      sentence,
    );
  if (inverted && Object.hasOwn(forms, inverted[1]!))
    offer(
      "enInvertedPerfect",
      inverted.indices![1]![0],
      inverted[1]!,
      forms[inverted[1]!]!,
    );
  // Only an uncountable noun in this research sense controls the main
  // verb. Reject coordination or a relative clause introducing a new head.
  const uncountable =
    /^The (evidence|information|feedback|research) (?:collected|gathered|obtained|compiled|received|conducted|published|recorded|presented|available) (?:in|from|across|by|at|during) (?:the |our |many |both |two |three |four |five |six |seven |several |various |different |multiple )?(?:(?:independent|separate|national|international|local|other|different|earlier|recent|previous|regional) )?(?:sources|regions|witnesses|studies|teams|patients|participants|authors|countries|organisations|organizations|surveys|experts|reports|hospitals|stages|areas|groups|interviews|volunteers|schools|trials|researchers|agencies|departments|sites) (show|suggest|indicate|confirm|demonstrate|imply|reveal) (?=that |why |how |whether |the |a |an )/du.exec(
      sentence,
    );
  if (uncountable)
    offer(
      "enHead",
      uncountable.indices![2]![0],
      uncountable[2]!,
      uncountable[2] === "imply" ? "implies" : uncountable[2]! + "s",
      uncountable[1],
    );
  // One complete that-clause is the subject; the noun within it only
  // governs its own finite verb. Exclude coordinated clauses explicitly.
  // Include result predicates such as make followed by an object.
  const clause =
    /^That (?:each of the [a-z]+|every [a-z]+|the [a-z]+|I|you|they|he|she|we|it) (?:was|were|is|are|has been|have been|had been) (?:not |never |already )?(?:questioned|interviewed|heard|examined|assessed|tested|treated|collected|verified|checked|published|confirmed|repeated|evaluated|identified|considered|mentioned|observed|consulted|informed) (?:separately |individually |independently |thoroughly |carefully |beforehand |twice |elsewhere |publicly |earlier )?(do) not (?=(?:imply|prove|mean|suggest|show|guarantee|establish|justify|indicate|ensure|explain|demonstrate|make|change|alter) )/du.exec(
      sentence,
    );
  if (clause) offer("enThatSubject", clause.indices![1]![0], "do", "does");
}

// Insist with a following activity takes on and the -ing form. Do not
// change an explicit person, a that-clause or an infinitive of purpose.
function insist(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b(?:insist|insists|insisted|insisting) (to (cancel|check|keep|leave|pay|read|meet|receive|sign|review|verify|use|complete|invite|open|close|see|obtain|examine|discuss|attend|bring|take|make|include|exclude|retain|withdraw|publish|call|send|consider|visit|inspect|change|replace|confirm|finish|repeat|record|provide))(?= (?:the|a|an|each|every|all|both|any|this|that|my|his|her|your|our|their|these|those|them|us|him|me|another|two|three)\b)/dgu,
  )) {
    // In "had to insist to obtain a reply" the infinitive can express
    // purpose. Require a finite verb after a recognizable subject instead.
    if (
      !/(?:^| )(?:I|[Ss]he|[Hh]e|[Tt]hey|[Ww]e|[Yy]ou|(?:[Tt]he|[Mm]y|[Oo]ur|[Tt]heir|[Hh]er|[Hh]is) [a-z]+) (?:still |again |always |also |had |have |has )?$/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    const word = m[2]!,
      ing = word === "cancel" ? "cancelling" : word.replace(/e$/u, "") + "ing";
    offer("enInsist", m.indices![1]![0], m[1]!, "on " + ing);
  }
}

// Distinguish achieving a result from succession to an office or title.
// The construction is licensed by a following verb and its object, not by
// the words "succeed to" alone.
function achievement(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b(?:succeed|succeeds|succeeded|succeeding) (to (attract|find|raise|convince|persuade|secure|reduce|increase|encourage|reach|obtain|save|complete|finish|establish|explain|change|protect|avoid|solve|improve|convict|restore|build|identify|deliver|open|close|help|prevent|create|prove|bring|meet|remove|preserve|stabilise|stabilize|negotiate|resolve|win|get))(?= (?:the|some|a|an|enough|this|that|my|their|his|her|your|its|our|both|these|those|more|all|any|them|us|him|me|you|two|three|four|five|each)\b)/dgu,
  )) {
    const base = m[2]!,
      ing =
        base === "win"
          ? "winning"
          : base === "get"
            ? "getting"
            : base.replace(/e$/u, "") + "ing";
    offer("enSucceed", m.indices![1]![0], m[1]!, "in " + ing);
  }
}

// Register guidance is optional. Do not blanket-change a plural in
// everyday speech, a relative clause, or a subject with a plural term.
export function englishRegisterQuestion(
  text: string,
  support: "fa" | "en" | "de",
) {
  if (text.length > 500 || /[.!?;].+/u.test(text)) return;
  if (
    /^Each of the (?:applicants|members|students|teachers|guests|participants|proposals|files|reports|requests|entries|candidates|authors|witnesses|winners|teams|groups) have been (?:asked|given|told|invited|contacted|sent|informed|notified|chosen|submitted|reviewed|received|selected|examined|assigned|listed|checked|accepted|rejected|considered)\b/u.test(
      text,
    )
  )
    return {
      fa: "متن رسمی می‌نویسی؟ در اینجا Each of روی تک‌تک افراد یا موارد تأکید دارد. در نوشتار رسمی فعل مفرد has been را ترجیح بده. در گفتار گاهی have been هم می‌شنوی.",
      en: "Writing formally? Each of singles out one member at a time. Prefer has been here in formal writing. You may hear have been in conversation.",
      de: "Schreibst du einen formellen Text? Each of meint jedes einzelne Mitglied. Im formellen Text passt hier has been. Im Gespräch hört man auch have been.",
    }[support];
  if (
    /^Neither the (?:timing|content|wording|scope|purpose|form|length|cost|author|editor|director|teacher|manager|applicant|doctor|lawyer|chair|student|candidate) nor the (?:timing|content|substance|wording|scope|purpose|form|length|cost|author|editor|director|teacher|manager|applicant|doctor|lawyer|chair|student|candidate)(?: of the (?:recommendation|statement|report|proposal|request|measure|plan|paper))? have been (?:challenged|criticised|criticized|questioned|invited|notified|informed|contacted|consulted|mentioned|discussed|disputed|confirmed|examined|asked)\b/u.test(
      text,
    )
  )
    return {
      fa: "برای نوشتار رسمی آماده می‌کنی؟ در این جمله هر دو فاعلِ پیوسته با neither … nor مفردند. برای این ترکیب در متن رسمی has been را در نظر بگیر.",
      en: "Writing for a formal audience? Both subjects joined by neither … nor are singular here. Consider has been in this formal construction.",
      de: "Soll der Text formell sein? Die beiden mit neither … nor verbundenen Subjekte stehen hier im Singular. Prüfe deshalb, ob has been besser passt.",
    }[support];
}

// Select known actions with an object. A person after to in "suggested
// to the chair" is a recipient, not a verb. A finite following clause in
// "agreed helping was useful" must likewise keep its subject intact.
function complements(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b([Ss]uggest(?:s|ed)?|[Dd]espite|[Ff]ar from) (to (book|take|have|postpone|change|order|use|leave|move|visit|contact|discuss|meet|start|check|review|verify|rent|wait|invite|resolve|undermine|help|explain|read|reduce|increase|improve|replace))(?= (?:the|a|an|our|my|this|these|their|another|access|more|less|some|two|three|all|your|his|her|us|them|him|me|until|for|at|on)\b)/dgu,
  )) {
    // A noun before an embedded subject may be the object of suggested.
    // In that reading "to improve…" already expresses the purpose.
    if (
      /^suggest/iu.test(m[1]!) &&
      !/(?:^|, (?:so |but |then )?)(?:I|[Ww]e|[Tt]hey|[Ss]he|[Hh]e|\p{Lu}\p{Ll}+|(?:[Tt]he|[Mm]y|[Oo]ur|[Hh]er|[Hh]is|[Tt]heir) [a-z]+) $/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    const verb = m[3]!,
      ing = verb.replace(/e$/u, "") + "ing";
    offer(
      /^suggest/iu.test(m[1]!) ? "enGerund" : "enPreposition",
      m.indices![2]![0],
      m[2]!,
      ing,
      m[1],
    );
  }
  for (const m of sentence.matchAll(
    /\b(?:I|We|we|they|They) regret (have) (?=(?:missed|lost|made|published|given|taken|sent|said|failed|withdrawn|ignored|accepted|chosen|signed)\b)/dgu,
  ))
    offer("enRegret", m.indices![1]![0], "have", "having");
  // A gerund can start the subject of a complete clause: "they agreed
  // helping us mattered". Require an entire bounded object and adjunct.
  const agreed =
    /\b(?:she|he|I|we|they|He|She|We|They) agreed (helping|climbing|joining|meeting|visiting|checking|reading|reviewing|attending|taking) (?=(?:me|us|her|them|him|you|(?:the|our|a|an|my) [a-z]+)(?: with (?:me|us|her|them|him|you|(?:the|our|a|an|my) [a-z]+)| on (?:the|our|a) (?:trip|tour|journey|walk|visit)| tomorrow| today| next (?:week|month|year))?$)/du.exec(
      sentence,
    );
  if (agreed) {
    const verb = agreed[1]!;
    offer(
      "enAgree",
      agreed.indices![1]![0],
      verb,
      "to " + (verb === "taking" ? "take" : verb.slice(0, -3)),
    );
  }
}

// Fronted negative phrases, unlike ordinary time adverbials, require
// inversion. Supply did only where the original verb itself is past.
const pastFront: Record<string, string> = {
  noticed: "notice",
  realised: "realise",
  realized: "realize",
  understood: "understand",
  suspected: "suspect",
  admitted: "admit",
  saw: "see",
  recognised: "recognise",
  recognized: "recognize",
  learned: "learn",
  learnt: "learn",
  found: "find",
  knew: "know",
  discovered: "discover",
  acknowledged: "acknowledge",
  became: "become",
  appreciated: "appreciate",
  concluded: "conclude",
};
function linkedClauses(sentence: string, offer: Offer) {
  const m =
    /^(Little|(?:Only after|Not until) the (?:(?:final|second|last|initial|first|third|independent|full) )?(?:review|vote|hearing|trial|inspection|meeting|interview|audit|debate|election|report|analysis)) ((I|he|she|we|they|the [a-z]+) ([a-z]+))(?= (?:that|how|why|the|what|just|to what extent)\b)/du.exec(
      sentence,
    );
  if (
    m &&
    Object.hasOwn(pastFront, m[4]!) &&
    (m[1] !== "Little" ||
      /^(?:suspected|knew|realised|realized|understood)$/u.test(m[4]!))
  ) {
    offer(
      "enPastFronted",
      m.indices![2]![0],
      m[2]!,
      "did " + m[3] + " " + pastFront[m[4]!]!,
      m[1],
    );
  }
  // The first complete verb group delimits the pair. Do not edit an
  // embedded when-question after reporting verbs ("asked when...").
  const pair =
    /^(No sooner|Scarcely|Hardly) had (?:I|she|he|we|they|(?:the )?[a-z]+) (began|begun|started|finished|ended|arrived|left|closed|opened|dried)(?: (?:the|a|an|on the) (?:[a-z]+ ){0,2}[a-z]+)? (when|than) (?=(?:the|a|an|we|they|she|he|it|I) )/du.exec(
      sentence,
    );
  if (pair) {
    if (pair[2] === "began")
      offer("enPart", pair.indices![2]![0], "began", "begun", "begun");
    const cue = pair[1] === "No sooner" ? "than" : "when";
    offer("enSequence", pair.indices![3]![0], pair[3]!, cue);
  }
  // Require a complete embedded predicate. In "the extent to which the
  // findings remain valid is unclear", remain belongs to findings.
  const extent =
    /^The extent to which (?:the|these|our) (?:findings|results|figures|conclusions|observations|estimates|recommendations) (?:(?:can|could|may|might|should) be (?:applied|replicated|generalised|generalized|transferred|verified|reproduced)|apply|differ|vary)(?: (?:to|across|between) (?:other |different |the )?(?:groups|populations|samples|settings|countries|contexts|patients|participants))? (remain) (?:open to (?:debate|question)|uncertain|unknown|unclear|controversial|disputed|unresolved)\b/du.exec(
      sentence,
    );
  if (extent)
    offer("enHead", extent.indices![1]![0], "remain", "remains", "extent");
  const plural =
    /\bthe (?:first |last |initial |main )?(objections|questions|issues|concerns|complaints|claims) (was) (?:raised|addressed|considered|rejected|discussed|resolved|answered|submitted)\b/du.exec(
      sentence,
    );
  if (plural && pair)
    offer("enHead", plural.indices![2]![0], "was", "were", plural[1]);
}

// An explicit auxiliary and the base verb must agree even if the
// subject is a name in an introductory concessive clause.
function englishLinks(sentence: string, offer: Offer) {
  const negative =
    /^(?:(?:Even though|Although|Because|If|While|When) )?\p{Lu}\p{Ll}{1,30} does(?: not|n['’]t) (likes|loves|knows|enjoys|wants|speaks|understands|needs|thinks|believes|prefers|expects|works|seems|finds|makes)(?= [\p{L}])/du.exec(
      sentence,
    );
  if (negative)
    offer(
      "enBase",
      negative.indices![1]![0],
      negative[1]!,
      negative[1]!.slice(0, -1),
    );
  // The relative clause has its own overt actor, verb and time adjunct.
  // The number of the main subject cannot be borrowed from that actor.
  const main =
    /^The (?:two|three|four|five|six|seven|several) (reports|papers|agreements|proposals|articles|contracts|applications|requests|notes|letters|documents|plans|studies|projects) (?:that|which) (?:\p{Lu}\p{Ll}+|I|she|he|we|they|the [a-z]+) (?:submitted|signed|sent|published|prepared|proposed|made|wrote|drafted|reviewed|revised|read|accepted|discussed|presented|rejected) (?:last (?:week|year|month|spring|summer|autumn|winter) |in \d{4} |yesterday )?(has) (?=(?:not |since |already |recently |now |just )?been [a-z]+)/du.exec(
      sentence,
    );
  if (main) offer("enHead", main.indices![2]![0], "has", "have", main[1]);
  const comments =
    /(?:^The |, (?:but|yet|and) the )(minutes|figures|findings|observations|results|records|reports|notes|documents|claims|recommendations) (?:still |clearly |also )?(does) not (?=(?:show|explain|mention|say|support|justify|prove|establish|state|reflect|indicate|include|account|suggest)\b)/du.exec(
      sentence,
    );
  if (comments)
    offer("enHead", comments.indices![2]![0], "does", "do", comments[1]);

  // Both commas and the completed finite relative clause matter: a plural
  // predicate within the relative clause is outside this edit.
  const feature =
    /^The (feature|factor|distinction|detail|difference|characteristic|point|element|principle) (?:that|which) (?:distinguishes|separates|links|connects|unites|explains) (?:the|these|those|both) (?:two )?[a-z]+s, despite (?:their|the) [a-z ]{2,65}, (are) (?=(?:the|a|an|that|whether|how|what|its|their) )/du.exec(
      sentence,
    );
  if (feature)
    offer("enHead", feature.indices![2]![0], "are", "is", feature[1]);
  const dependent =
    /^The (reliability|validity|accuracy|usefulness|stability|value|significance|quality) of the (?:figures|estimates|findings|results|measurements|observations|methods|data|conclusions), (?:even )?(?:if|when|though) the [a-z]+ are (?:excluded|removed|retained|included|ignored|checked|considered|controlled), (depend|depends) on (assumptions|conditions|factors|claims|hypotheses|variables) that (has|have) yet to be [a-z]+/du.exec(
      sentence,
    );
  if (dependent) {
    // The main and relative verbs have different controllers. Keep both
    // references separate even when just one of the two needs an edit.
    offer(
      "enHead",
      dependent.indices![2]![0],
      dependent[2]!,
      "depends",
      dependent[1],
    );
    offer(
      "enHead",
      dependent.indices![4]![0],
      dependent[4]!,
      "have",
      dependent[3],
    );
  }
  // A reduced passive is optional information between paired commas.
  // Do not turn a finite reporting verb in a different clause into a participle.
  const insert =
    /^(?:Its|Their|The|His|Her|Our) (?:opening |first |last |original |early |missing |remaining )?(pages|records|copies|letters|documents|notes|photographs|files|reports|paintings|drawings|sketches), (?:long|once|previously|formerly) (believe|believed) to be (?:lost|missing|destroyed|unavailable|unreliable|incomplete), (was|were) (?:found|discovered|rediscovered|recovered|tucked|stored|kept|located|hidden|published|returned|sold)\b/du.exec(
      sentence,
    );
  if (insert) {
    offer("enReduced", insert.indices![2]![0], insert[2]!, "believed");
    offer("enHead", insert.indices![3]![0], insert[3]!, "were", insert[1]);
  }
}

export function reviewEnglishAuxiliaries(sentence: string, offer: Offer) {
  // Resolve each constrained verb group separately, retaining the original offsets.
  // Recognize a completed relative clause before pairing distant verbs.
  englishLinks(sentence, offer);
  eventOrder(sentence, offer);
  verbGroups(sentence, offer);
  // Check a governed verb before conventional complement patterns.
  achievement(sentence, offer);
  // Verify formal clause boundaries and the preposition before editing.
  formalSubjects(sentence, offer);
  insist(sentence, offer);
  complements(sentence, offer);
  linkedClauses(sentence, offer);
  participles(sentence, offer);
  for (const m of sentence.matchAll(embedded)) {
    if (!frame.test(sentence.slice(0, m.index).trimEnd())) continue;
    const aux = m[3]!,
      who = m[4]!;
    const [start, end] = m.indices![2]!,
      tail = sentence.slice(end);
    // A location can be the complement, as in "where the office is".
    if (
      !agrees(who, aux) ||
      !(
        hasPredicate(aux, tail) ||
        (m[1] === "where" && !tail && /^(?:is|are|was|were)$/u.test(aux))
      )
    )
      continue;
    offer("enEmbedded", start, m[2]!, who + " " + aux, m[1]);
  }
  const m = fronted.exec(sentence);
  if (!m) return;
  const [start, end] = m.indices![2]!,
    who = m[3]!,
    aux = m[4]!;
  if (agrees(who, aux) && hasPredicate(aux, sentence.slice(end)))
    offer("enFronted", start, m[2]!, aux + " " + who, m[1]);
}
