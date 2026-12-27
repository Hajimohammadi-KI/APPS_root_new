// Writing tasks combine letters, travel reports and arguments. Only the
// grammatical slots are editable. A city, name or actual event is evidence,
// never a replacement. All claims use unmodified source offsets.
import type { Offer } from "./advanced-writing";

// Distinguish the role of each preposition. An organisation accepts an
// application, while a position is what the person is applying for.
function links(s: string, add: Offer) {
  for (const m of s.matchAll(
    /\b(?:I|[Ww]e|[Hh]e|[Ss]he|[Tt]hey|[Yy]ou) (?:would like to |(?:want|wants|intend|intends|plan|plans|decided|hope|hopes|wish|wishes) to |(?:am|is|are) (?:currently )?)?(?:apply|applies|applied|applying) (to) (?:an?|the|this|that|your|another|my) (?:new |advertised |summer |full-time |part-time |permanent )?(?:position|job|vacancy|internship|post)(?=,|$| (?:in|at|that|as|which|advertised|you|with|because|on|for|and|but|last|yesterday)\b)/dgu,
  ))
    add("enPosition", m.indices![1]![0], "to", "for");
  // Do not change 'arrive to visit' or 'arrive in time'. A place must be
  // identifiable independently of a later day, time or other modifier.
  for (const m of s.matchAll(
    /\barriv(?:e|ed|ing|es) (to|in|at) ((?:the|our|my|your|their) (?:train |railway |bus |new |local )?(?:station|airport|office|hotel|hospital|cinema|school|gate|university|theatre|theater|museum|venue)|London|Paris|Rome|Madrid|Berlin|Hamburg|Frankfurt|Munich|Vienna|Tehran|Istanbul|New York|Boston|Sydney|Toronto|Tokyo|Canada|Spain|Italy|France|Germany|Austria|England|Iran)(?=$|[,;]| (?:at|in|on|after|before|yesterday|tomorrow|today|last|this|next|and|or|but|to|with|for|the|I|we|you|he|she|they)\b)/dgu,
  )) {
    const point = /^[a-z]/u.test(m[2]!);
    if ((point && m[1] === "in") || (!point && m[1] === "at")) continue;
    add("enArriveAt", m.indices![1]![0], m[1]!, point ? "at" : "in");
  }
  for (const m of s.matchAll(
    /\b(in|at) ((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: morning| afternoon| evening| night)?)(?=$|[,;]| (?:at|in|and|or|but|because|before|after|with|for|to|so|when|as|by|if|instead|next|last)\b)/dgu,
  )) {
    if (
      /\b(?:look|looked|looking|stare|stared|point|pointed|start|end|begin|ends|begins|starts|succeed|interested) $/iu.test(
        s.slice(0, m.index),
      )
    )
      continue;
    if (
      /\b(?:arriv(?:e|es|ed|ing)|leav(?:e|es|ing)|left|meet|met|meeting|start(?:ed|s)?|return(?:ed|s)?|com(?:e|es|ing)|came|see|call|send|work(?:ed|s|ing)?|went|go|travel|booked|exam|appointment|trip|flight|school|day|class|scheduled|visit(?:ed|ing|s)?|party|conference|course|free|available)\b[^,;]{0,42}$/iu.test(
        s.slice(0, m.index),
      )
    )
      add("enWeekday", m.indices![1]![0], m[1]!, "on");
  }
  // Listen for a noise and listen to music refer to different actions.
  // Limit the insertion to an obvious object, not "listening skills".
  for (const m of s.matchAll(
    /\b(?:listen|listens|listened|listening) ((?:(?:my|your|our|his|her|their|the|some|a|an) )?(?:(?:classical|live|pop|rock|jazz|English|German|loud|quiet|soft|favourite|favorite) )?(?:music|songs|audiobooks|the radio|podcasts?|teacher|lesson|lectures?))(?=$|[,;]| (?:in|on|at|for|during|while|when|and|or|but|after|before|every|all|with|to|from|as|because)\b)/dgu,
  )) {
    if (/^(?:teacher|lesson|lecture|podcast)$/u.test(m[1]!)) continue;
    add(
      "enPrepositionFrame",
      m.indices![1]![0],
      m[1]!,
      "to " + m[1],
      "listen to",
    );
  }
  for (const m of s.matchAll(
    /\b(?:am|is|are|was|were|be|I'm|I’m) (?:particularly |very |quite |really |especially |still |also )?interested (on|for|at) (?:the|this|your|their|that|our|a|an) (?:new |summer |language |online |special |training )?(?:offer|advertisement|position|job|proposal|course|programme|program|project|internship|workshop|vacancy)(?=$|[,;]| (?:in|as|because|and|but|which|that|you|at|for|on)\b)/dgu,
  ))
    add("enPrepositionFrame", m.indices![1]![0], m[1]!, "in", "interested in");
  for (const m of s.matchAll(
    /\binvest(?:ed|s|ing)? (?:(?:more|less|much|enough|some|a lot of|public|private|our|its|their) )?(?:money |funds |resources |time )?(on) (?=(?:the )?(?:education|research|training|healthcare|health care|infrastructure|schools|technology|renewable energy|public transport)(?:[ ,]|$))/dgu,
  ))
    add("enPrepositionFrame", m.indices![1]![0], "on", "in", "invest in");
}

// These complements require a verb reading; avoid bare activity nouns,
// the object of a decision and 'decided going by train was cheaper'.
const actionForms: Record<string, string> = {
  send: "sending",
  write: "writing",
  reply: "replying",
  give: "giving",
  help: "helping",
  invite: "inviting",
  allow: "allowing",
  contact: "contacting",
  offer: "offering",
  show: "showing",
  take: "taking",
  teach: "teaching",
  answer: "answering",
  read: "reading",
  meet: "meeting",
  call: "calling",
  listen: "listening",
  watch: "watching",
  play: "playing",
  visit: "visiting",
  improve: "improving",
  learn: "learning",
  speak: "speaking",
  study: "studying",
  work: "working",
  join: "joining",
  receive: "receiving",
  travel: "travelling",
  find: "finding",
  go: "going",
  understand: "understanding",
  share: "sharing",
  explain: "explaining",
  use: "using",
};
function objects(s: string, add: Offer) {
  for (const m of s.matchAll(
    /\b([Tt]hank you for|[Tt]hanks for|interested in|look(?:s|ing)? forward to) ([a-z]+) (?=(?:me|us|my|our|your|a|an|the|all|both|this|these|that|those|more|English|German|French|Spanish|Italian|another|foreign|other|new|in|with|about|from|to|at|how|you)\b)/dgu,
  )) {
    const word = m[2]!;
    if (
      !Object.hasOwn(actionForms, word) ||
      (/^(?:reply|work|play|study|help|offer|answer|share|call|visit|use|travel|contact|read|meet|watch|show|go|take)$/u.test(
        word,
      ) &&
        !/^ (?:me|us|your|my|the|a|another|this|these|an|English|German|French|Spanish)\b/u.test(
          s.slice(m.indices![2]![1]),
        ))
    )
      continue;
    add("enActionIng", m.indices![2]![0], word, actionForms[word]!, m[1]);
  }
  for (const m of s.matchAll(
    /(?:^|(?:and|but|that|because|while|when|as|so|if|although) )(?:I|[Ss]he|[Hh]e|[Tt]hey|[Ww]e|[Yy]ou|[Mm]y (?:wife|husband|brother|sister|friend|parents|children)) (?:really |often |usually |sometimes |still |also )?(enjoy|enjoyed|enjoys|enjoying) (to (read|listen|learn|visit|play|watch|meet|work|study|teach|speak|share|go|use|write))(?=$|[,;]| (?:[a-z]+|English|German|French|Spanish)\b)/dgu,
  ))
    // A reserved right may have a separate infinitive of purpose.
    if (
      !/\b(?:opportunity|right|chance|freedom|privilege|ability|time) (?:[a-zA-Z]+ ){0,7}$/iu.test(
        s.slice(0, m.index),
      )
    )
      add("enGerund", m.indices![2]![0], m[2]!, actionForms[m[3]!]!, m[1]);
  const plans: Record<string, string> = {
    going: "go",
    coming: "come",
    buying: "buy",
    selling: "sell",
    arriving: "arrive",
    leaving: "leave",
    reaching: "reach",
    finishing: "finish",
    returning: "return",
    getting: "get",
    finding: "find",
    meeting: "meet",
    trying: "try",
    taking: "take",
    booking: "book",
    sending: "send",
    saving: "save",
    catching: "catch",
    visiting: "visit",
    travelling: "travel",
    traveling: "travel",
  };
  for (const m of s.matchAll(
    /\b(decide|decided|decides|manage|managed|manages) ([a-z]+ing)(?= (?:by |to |in |on |at |for |from |the |a |an |my |our |your |home\b|early\b|back\b|there\b))/dgu,
  )) {
    const word = m[2]!,
      tail = s
        .slice(m.indices![2]![1])
        .split(/,| (?:because|but|and|so|when|although) /u)[0]!;
    if (
      !Object.hasOwn(plans, word) ||
      /\b(?:is|was|are|were|had|has|would|will|seems?|made|takes?|took|costs?|means?|could|might|may|should|can|must|helps?|worked|remains?)\b/u.test(
        tail,
      )
    )
      continue;
    if (
      m[1]!.startsWith("manag") &&
      !/^(?:arriving|reaching|catching|finishing|getting|finding|saving)$/u.test(
        word,
      )
    )
      continue;
    add("enFutureAction", m.indices![2]![0], word, "to " + plans[word], m[1]);
  }
  // A clearly verbal purpose with use differs from "use for work".
  for (const m of s.matchAll(
    /\b(?:use|used|using|uses) (?:the internet|a computer|a dictionary|this app|the website|my phone|the library|an app|the app) (for) (?=(?:find|look for|learn|improve|search for|read|meet|practise|practice|check|send|apply for|buy) (?:a |an |the |new |my |your |English|German|online |another |more |information|different |jobs))/dgu,
  ))
    add("enFutureAction", m.indices![1]![0], "for", "to", "use something");
  // Everyday mass nouns. The professional, legal and financial readings
  // require more context, and accommodations can denote adjustments.
  if (
    /\b(?:legal|bank|banking|credit|criminal|debit|accommodation[s]? for|reasonable accommodation|shipping|trading|finance|financial|tax|invoice|court|prosecutor|indictment|disability|academic accommodations)\b/iu.test(
      s,
    )
  )
    return;
  for (const m of s.matchAll(
    /\b(?:the|my|some|your|more|much|any|his|her|our|this|their|additional|necessary|enough) (informations|advices|equipments|homeworks|furnitures|luggages)(?=$|[,;]| (?:about|on|in|at|to|and|for|from|of|before|after|that|you|which|with|because|but|yesterday|today|when)\b)/dgu,
  )) {
    const noun = m[1]!.slice(0, -1);
    add("enMassPair", m.indices![1]![0], m[1]!, noun, noun);
  }
  for (const m of s.matchAll(
    /\b(?:looking for|look for|found|need|needs|find|book|rent|provide|searching for) ((?:a|an) (?:affordable |cheap |temporary |suitable |comfortable |private |good )?accommodation)(?=$|,| (?:near|in|at|and|but|while|during|with|before|after|until)\b)/dgu,
  ))
    add(
      "enMassPair",
      m.indices![1]![0],
      m[1]!,
      m[1]!.replace(/^an? /u, ""),
      "accommodation",
    );
}

// Resolve each auxiliary from its own predicate. The spelling lead for
// the metal in 'may have lead in the pipes' is deliberately excluded.
const irregular: Record<string, string> = {
  saw: "seen",
  wrote: "written",
  took: "taken",
  went: "gone",
  came: "come",
  knew: "known",
  gave: "given",
  ran: "run",
  drove: "driven",
  spoke: "spoken",
  ate: "eaten",
  drank: "drunk",
  began: "begun",
  chose: "chosen",
  broke: "broken",
  grew: "grown",
  forgot: "forgotten",
  drew: "drawn",
  flew: "flown",
  threw: "thrown",
  sang: "sung",
  did: "done",
  swam: "swum",
  wore: "worn",
  lead: "led",
};
const passives: Record<string, string> = {
  use: "used",
  interpret: "interpreted",
  avoid: "avoided",
  introduce: "introduced",
  apply: "applied",
  consider: "considered",
  explain: "explained",
  see: "seen",
  take: "taken",
  give: "given",
  make: "made",
  understand: "understood",
  compare: "compared",
  publish: "published",
  prevent: "prevented",
  solve: "solved",
  reduce: "reduced",
  improve: "improved",
  change: "changed",
  include: "included",
  collect: "collected",
  measure: "measured",
  provide: "provided",
  send: "sent",
  do: "done",
  discuss: "discussed",
  study: "studied",
  find: "found",
  recognise: "recognised",
  recognize: "recognized",
  write: "written",
  address: "addressed",
  implement: "implemented",
  test: "tested",
  teach: "taught",
  check: "checked",
  choose: "chosen",
  offer: "offered",
  replace: "replaced",
  develop: "developed",
  evaluate: "evaluated",
  require: "required",
};
function auxiliaries(s: string, add: Offer) {
  for (const m of s.matchAll(
    /\b(have|has|had|haven['’]t|hasn['’]t|hadn['’]t) (?:(?:never|already|ever|just|not|recently|also|probably|always|even|previously|finally|often|actually|hardly|still|really) ){0,3}([a-z]+)(?= |,|$)/dgu,
  )) {
    const verb = m[2]!,
      before = s.slice(0, m.index),
      after = s.slice(m.indices![2]![1]);
    if (
      !Object.hasOwn(irregular, verb) ||
      !/\b(?:I|we|you|he|she|it|they|who|that|which|must|might|should|may|would|could|will|can|cannot|wouldn't|shouldn't|couldn't|parents|children|people|students|government|researchers|results|authors|study|report|brother|sister|wife|husband|mother|father|friend|teacher|manager|company) $/iu.test(
        before,
      )
    )
      continue;
    // A previous object can be the subject of went or came. Avoid "the
    // money I had went ..." and other zero-relative dependencies.
    if (
      !/^(?:I|[Ww]e|[Yy]ou|[Hh]e|[Ss]he|[Tt]hey|[Ii]t|(?:The|My|Our|Your) (?:report|study|teacher|parents|children|students|government|researchers|results|authors|brother|sister|wife|husband|mother|father|friend|manager|company)) $/u.test(
        before,
      ) &&
      !/(?:^| )(?:[Ii]f|[Ww]ish|wish(?:es|ed)?|because|but|and|although|when|that|while) (?:I|we|you|he|she|it|they) $/u.test(
        before,
      ) &&
      !/\b(?:may|might|must|could|would|should|will) $/u.test(before)
    )
      continue;
    if (
      verb === "spoke" &&
      !/^(?:$|,| (?:to|with|for|about|up|out|against|of|a|the|my|in|English|German|French|Spanish|as|at|before|during|by|too|very|well|briefly|openly|clearly)\b)/u.test(
        after,
      )
    )
      continue;
    if (
      verb === "lead" &&
      !/^ to (?:a|an|the|this|that|these|those|more|less|higher|lower|better|worse|greater|serious|further|significant|increased|new|different|changes|problems|improvements|success|failure)\b/u.test(
        after,
      )
    )
      continue;
    if (
      /^(?:saw|broke|did|wore|drank)$/u.test(verb) &&
      !/^(?:$|,| (?:an?|the|my|our|his|her|your|their|that|this|these|those|him|them|us|you|it|such|anything|nothing|someone|some|to|from|by|in|more|less|again|before|during|and|but|so|when|recently|already|twice|once|higher|faster|quickly|slowly)\b)/u.test(
        after,
      )
    )
      continue;
    add("enPart", m.indices![2]![0], verb, irregular[verb]!, irregular[verb]);
  }
  // Require a marked passive auxiliary and a predicate boundary. Many
  // apparent infinitives can also name a material, a task or a resource.
  for (const m of s.matchAll(
    /\b(?:(?:must|may|can|cannot|will|would|could|should|might|needs? to|has to|have to) (?:not |also |still |only |never |always |often |easily )?(?:have )?(?:be|been)|[Hh]ad (?:the|these|those) (?:[a-z]+ ){0,4}been) (?:also |already |widely |previously |carefully |often |again |fully )?([a-z]+)(?=$|[,;]| (?:with|by|as|to|together|earlier|again|later|for|before|because|if|when|and|but|from|without|in|at|on|during|through|that|more|less|properly|carefully|easily|independently)\b)/dgu,
  )) {
    const verb = m[1]!,
      after = s.slice(m.indices![1]![1]);
    if (
      !Object.hasOwn(passives, verb) ||
      /\b(?:[Tt]here|[Ww]hat) (?:[a-z]+ ){0,4}$/u.test(s.slice(0, m.index))
    )
      continue;
    if (
      /^(?:use|measure|study|change|offer|check|test|address|read|do|give|make|take)$/u.test(
        verb,
      ) &&
      !/^(?:$|,| (?:by|in|as|together|to|again|independently|earlier|properly|carefully|during|when|and|because|if)\b)/u.test(
        after,
      )
    )
      continue;
    if (
      /^(?:use|study|change|offer|measure|test|address)$/u.test(verb) &&
      !/\b(?:reports?|polic(?:y|ies)|measures?|approach(?:es)?|results?|strateg(?:y|ies)|techniques?|methods?|data|tools?|system|information|they|it|these|those|plan|proposals?|findings|evidence|samples?|products?|features?) (?:also |still |only |often |usually )?$/iu.test(
        s.slice(0, m.index),
      )
    )
      continue;
    add("enPassive", m.indices![1]![0], verb, passives[verb]!);
  }
  // Closed past periods cannot license a simultaneous present perfect.
  // Do not remove had or alter an ongoing period introduced by since.
  const past =
    /^(Yesterday|Last (?:week|month|year|night|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))(?:,)? (?:I|she|he|we|they|you) ((?:have|has) (bought|visited|sold|seen|received|finished|started|met|taken|gone|written|read|made|sent|found|lost|travelled|traveled|moved|played|worked|had|got|called|booked|paid|arrived|left|come|eaten))(?= |,|$)/du.exec(
      s,
    );
  if (past && !/\b(?:since|until now|so far|ever since)\b/u.test(s)) {
    const map: Record<string, string> = {
      seen: "saw",
      taken: "took",
      gone: "went",
      written: "wrote",
      come: "came",
      eaten: "ate",
    };
    add(
      "enPastDate",
      past.indices![2]![0],
      past[2]!,
      map[past[3]!] ?? past[3]!,
      past[1],
    );
  }
  for (const m of s.matchAll(
    /\b(?:was|is|will be|would be|should be|could be|were|are|seems?|looks?|appears?|becomes?|became) (more (cheaper|faster|slower|easier|better|worse|safer|healthier|simpler|larger|smaller|higher|lower|longer|shorter|quicker|stronger|weaker|happier|older|younger|richer|poorer))(?=$|,| (?:than|and|but|for|to|if|because|today|now|with)\b)/dgu,
  ))
    add("enMoreComparative", m.indices![1]![0], m[1]!, m[2]!);
}

// Identify an explicit subject, its relative clause and any intervening
// quantity. Never infer number from the nearest noun alone.
function agreement(s: string, add: Offer) {
  for (const m of s.matchAll(
    /(?:^|[,;] |(?:because|while|why|that|and|but|where|when|although|whether|[Nn]owadays) )((?:[Mm]ore and more |[Mm]any |[Ss]everal |[Yy]oung |[Ss]ome |[Oo]ther |[Mm]ost |the |[Tt]hese |[Tt]hose |[Tt]heir |[Oo]ur |[Mm]y |[Yy]our )?(?:young |older |elderly |local |new |other )?(?:people|children|parents|adults|students|participants|applicants|members|respondents|workers|residents)|[Tt]hey|[Ww]e) (?:still |often |usually |also |sometimes |always |really )?(doesn['’]t|does|has|is|was|prefers|wants|needs|takes|lives|makes|likes|works|enjoys|uses|knows|finds|believes|thinks|spends|studies|agrees|chooses|goes)(?= |,|$)/dgu,
  )) {
    const subject = m[1]!,
      v = m[2]!,
      left = s.slice(0, m.indices![1]![0]),
      right = s.slice(m.indices![2]![1]);
    // "What young people prefer is ..." has a subject clause. With verbs
    // that also name things ("people's lives"), require a typical complement.
    if (/^the people$/iu.test(subject) && /^ (?:a|the|one) /u.test(right))
      continue;
    if (
      /\b(?:what|that|which|how|where|whom|who|of|to|with|for|whether|by|from) (?:[a-z]+ ){1,5}$/iu.test(
        left,
      ) &&
      !/\b(?:why|because|where|whether|that) $/u.test(left)
    )
      continue;
    if (
      !/^(?:$|,| (?:to|in|at|near|from|with|that|a|an|the|their|our|very|still|this|more|less|many|it|about|enough|here|there|abroad|for|on|using|working|learning|doing|available|satisfied|unhappy|interested|happy|affected|involved|not|been|had|like|agree|have|know|understand|want|believe|prefer|think|take|need|use|speak|go|see|live|work|received|already|come|given|left|made|sent|gone|studying|different|important)\b)/u.test(
        right,
      )
    )
      continue;
    const forms: Record<string, string> = {
      is: "are",
      was: "were",
      has: "have",
      does: "do",
      goes: "go",
      studies: "study",
    };
    const next = v.startsWith("doesn")
      ? "do" + v.slice(4)
      : (forms[v] ?? v.slice(0, -1));
    add("enHead", m.indices![2]![0], v, next, subject);
  }
  // A possessive family term after an established clause has a fresh
  // predicate. Do not split coordinated subjects such as my wife and I.
  for (const m of s.matchAll(
    /\b(?:I|[Ww]e|[Ss]he|[Hh]e|[Tt]hey) (?:have|has|had|live|work|am|are|is|was|were|go|went|moved) (?:[\p{L}-]+ ){1,10}(?:and|but) ((?:my|his|her|your|our|their) (?:wife|husband|father|mother|brother|sister|friend)) (work|live|teach|study|travel|go|want) (?=(?:to|in|at|with|from|for|abroad|here|there|every|as)\b)/dgu,
  )) {
    if (
      /\b(?:heard|seen|watched|made|helped|let|invited|asked|told|insisted|suggested|wanted)\b/u.test(
        m[0],
      )
    )
      continue;
    const v = m[2]!,
      next =
        v === "study"
          ? "studies"
          : v + (/^(?:go|teach)$/u.test(v) ? "es" : "s");
    add("enHead", m.indices![2]![0], v, next, m[1]);
  }
  // A corrected plural go still closes the relative clause. Preserve the
  // main verb when the writer has only the relative verb left to repair.
  // Agreement inside a restrictive clause is independent of the total.
  const relative =
    /^((?:The number of |A number of |Most |Many |All |Some |The )?(students|children|people|parents|residents|participants|employees|workers|applicants|teachers|Children|People|Students)) who (?:still |often |usually |also )?(lives|works|wants|needs|prefers|uses|studies|speaks|learns|has|have|live|work|want|need|prefer|use|study|speak|learn) ((?:[a-z]+ ){1,7}?)(?:(?:often|usually|sometimes|still|also|always|rarely|generally|normally|now|frequently) )?(has|have|is|are|was|were|goes|go|lives|works|wants|takes|spends|uses|prefers|studies|needs|speaks|likes)(?= |,|$)/du.exec(
      s,
    );
  if (
    relative &&
    !/\b(?:and|or|who|what|that|but|if|to be|which|when|where|whether|as|says?|thinks?)\b/u.test(
      relative[4]!,
    )
  ) {
    const forms: Record<string, string> = {
      is: "are",
      was: "were",
      has: "have",
      goes: "go",
      studies: "study",
    };
    const plural = (v: string) => forms[v] ?? v.replace(/s$/u, "");
    const inner = relative[3]!,
      outer = relative[5]!;
    add(
      "enRelativeNumber",
      relative.indices![3]![0],
      inner,
      plural(inner),
      relative[2],
    );
    if (s.startsWith("The number of ")) {
      const singular: Record<string, string> = {
        are: "is",
        were: "was",
        have: "has",
      };
      if (singular[outer])
        add(
          "enNumberSubject",
          relative.indices![5]![0],
          outer,
          singular[outer]!,
        );
    } else if (!/\b(?:is|are|has|have|was|were)\b/u.test(relative[4]!))
      add(
        "enHead",
        relative.indices![5]![0],
        outer,
        plural(outer),
        relative[2],
      );
  }
  for (const m of s.matchAll(
    /\b([Mm]ost|[Ss]ome|[Aa]ll|[Mm]any|[Ss]everal|[Nn]one|[Hh]alf) of (the|these|those|our|their|my|your) (students|children|people|parents|residents|participants|employees|workers|applicants|teachers|members|respondents|subjects) (was|is|has|does)(?= (?:satisfied|interested|ready|happy|unhappy|working|been|available|completed|participated|not|already|very|quite|affected|living|able|willing|involved|gone|left|submitted|received|decided)\b)/dgu,
  )) {
    if (
      m[1]!.toLowerCase() === "none" ||
      /\b(?:one|each|either|neither|every) $/iu.test(s.slice(0, m.index))
    )
      continue;
    const map: Record<string, string> = {
      was: "were",
      is: "are",
      has: "have",
      does: "do",
    };
    add(
      "enHead",
      m.indices![4]![0],
      m[4]!,
      map[m[4]!]!,
      m[1] + " of " + m[2] + " " + m[3],
    );
  }
}

// Determiners and nouns can carry independent evidence for number.
// Require an overt plural elsewhere instead of guessing "this problem"
// versus "these problems" from the determiner alone.
function groups(s: string, add: Offer) {
  for (const m of s.matchAll(
    // Checking for a base form after a modal must work after either
    // demonstrative, even on a second attempt with these already fixed.
    /\b(this|This|these|These|those|Those) (measures|problems|changes|rules|policies|reasons|methods|results|products|findings|examples|facts|issues|solutions|conditions|students|approaches|activities|countries|ideas|arguments|figures|people) (?:often |always |also |sometimes |usually )?(are|were|have|do|occur|exist|show|affect|apply|suggest|represent|work|need|include|involve|will|can|could|may|should|must|might|would)(?= |,|$)/dgu,
  )) {
    // In "I know that people work" that is a conjunction. Require a
    // demonstrative reading and leave verbs taking a following clause alone.
    const start = m.indices![1]![0];
    if (m[1]!.toLowerCase() === "this")
      add(
        "enPluralGroup",
        start,
        m[1]!,
        m[1] === "This" ? "These" : "these",
        m[2],
      );
    const after = s.slice(m.indices![3]![0]);
    const modal =
      /^(will|can|could|may|should|must|might|would) (leads|causes|improves|affects|helps|results|changes|increases|reduces|makes|has|provides|solves) (?=(?:to|a|an|in|the|our|their|this|these|that|those|more|less)\b)/du.exec(
        after,
      );
    if (modal)
      add(
        "enAfterModal",
        m.indices![3]![0] + modal.indices![2]![0],
        modal[2]!,
        modal[2] === "has" ? "have" : modal[2]!.slice(0, -1),
        modal[1],
      );
  }
  for (const m of s.matchAll(
    /\b([Mm]ost|[Ss]ome|[Mm]any|[Ss]everal|[Aa]ll) of (students|children|people|employees|workers|participants|members|respondents|teachers|parents|customers|residents|applicants) (?:in (?:my|our|your|their|this|the) (?:class|group|school|course|study|survey|company|area|city|town|country|university|family|team|neighbourhood|neighborhood)|who (?:took part|participated|answered|responded)) (?:have|are|were|can|do|work|like|prefer|believe|think|say|said|want|need)\b/dgu,
  )) {
    add("enMostGroup", m.indices![2]![0], m[2]!, "the " + m[2]);
  }
  for (const m of s.matchAll(
    /\b(enough|other) (country|city|person|problem|ticket|job|school|language|member|option|choice|reason|seat|place|visitor|opportunity|vehicle|worker|book|room|class|type|approach|solution|condition|question|answer)(?=$|[,;]| (?:for|or|and|to|in|that|which|who|with|at|than|are|were|have|on|because)\b)/dgu,
  )) {
    const head = m[2]!,
      word = m[1]!,
      tail = s.slice(m.indices![2]![1]);
    // Use only clearly plural comparisons and explicit count readings. A
    // different country or more room can be a perfectly valid singular.
    if (
      word === "other" &&
      (!/\b(?:to|in|from|for|with|by|across|among|and|or|of|at|into) $/u.test(
        s.slice(0, m.index),
      ) ||
        /^(?:room|type|place|class|choice|opportunity|approach)$/u.test(head))
    )
      continue;
    if (
      word === "enough" &&
      (head !== "place" ||
        !/^ for (?:everyone|everybody|all|both|the [\p{L}]+s)\b/u.test(tail))
    )
      continue;
    add(
      "enCountHead",
      m.indices![2]![0],
      head,
      head === "person"
        ? "people"
        : head.endsWith("y")
          ? head.slice(0, -1) + "ies"
          : head + "s",
      word,
    );
  }
  for (const m of s.matchAll(
    /\b(?:[Tt]he |[Ss]ome |[Ff]urther |[Mm]ore |[Mm]uch |[Aa]dditional |[Ll]ittle |[Ii]ndependent |[Tt]his |[Aa]ll (?:of )?the )?(money|research|evidence|information|advice|furniture|equipment|homework|luggage) (are|were|have)(?= (?:the |an? |very |important|useful|needed|necessary|required|available|reliable|helpful|clear|convincing|correct|enough|insufficient|limited|based |been |gone |spent |not |still |also |already ))/dgu,
  )) {
    const before = s.slice(0, m.index);
    if (
      before &&
      !/(?:[,;] |(?:that|whether|because|although|and|but|if|while) )$/u.test(
        before,
      )
    )
      continue;
    if (
      before.endsWith("and ") &&
      !/\b(?:is|are|was|were|have|has)\b/u.test(before)
    )
      continue;
    const map: Record<string, string> = { are: "is", were: "was", have: "has" };
    add("enMassPair", m.indices![2]![0], m[2]!, map[m[2]!]!, m[1]);
  }
}

// Mark only a demonstrable clause boundary. Do not blanket-punctuate
// polite "if you would" requests or ordinary compound predicates.
function boundaries(s: string, add: Offer) {
  // Do not require a second error to find the conditional boundary.
  const start =
    /^(If) (I|he|she|we|they|you) (would have|had) ((?:a little |much |some |a bit )?(?:more|enough|less|extra) (?:money|time|space|experience|support|help|information|freedom|opportunities|resources|confidence|practice))(,?) (?:I|she|he|we|they|you|it|my [a-z]+) (?:would|could|might|wouldn['’]t|couldn['’]t) /du.exec(
      s,
    );
  if (start) {
    if (start[3] !== "had")
      add("enConditionalState", start.indices![3]![0], start[3]!, "had");
    if (!start[5])
      add("enOpeningClause", start.indices![4]![1], " ", ", ", start[1]);
  }
  const opener =
    /^(When|Although|Even though|While|After|Before|If|Because|Once) (?:I|he|she|we|they|you) (?:arrived (?:in|at|to) (?:the (?:railway |train |bus )?(?:station|airport|hotel|office|house)|\p{Lu}\p{Ll}+)|(?:fully |strongly |generally )?(?:agreed?|disagreed?) with (?:the (?:writer|author|speaker|manager|idea|proposal|statement|decision)|you|him|her|them)|(?:got|came|went|returned) home|(?:read|received|finished|completed) (?:the|your|my|his|her) (?:book|letter|report|work|message|assignment|task|article|email|course)|(?:finished|left) (?:school|work|university)|(?:was|were) (?:a child|young|younger|abroad|ready|late|tired|busy|at home|at work|at school)) (I|we|you|she|he|it|they|my [a-z]+|the (?:train|bus|flight|plane|manager|course|teacher|meeting|lesson|class|office)) (?:am|is|was|were|has|have|do|did|does|had|will|would|can|went|decided|thought|saw|felt|found|took|used|started|left|came|noticed|could|should|must|called|bought|sent|read|realised|realized) /du.exec(
      s,
    );
  if (opener)
    add("enOpeningClause", opener.indices![2]![0] - 1, " ", ", ", opener[1]);
}

// All groups contribute original offsets. A later rule or question can
// veto the result, and no part of this review updates a grade.
export function englishWritingFrames(s: string, add: Offer) {
  links(s, add);
  objects(s, add);
  auxiliaries(s, add);
  agreement(s, add);
  groups(s, add);
  boundaries(s, add);
}
