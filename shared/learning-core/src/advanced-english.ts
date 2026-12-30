// Preserve the writer’s reading when two predicates share a construction.
import { linkedEnglishQuestion } from "./linked-english";
// Check longer dependencies without relaxing the single-verb rules.
import { extendedEnglishClauses } from "./advanced-english-context";
// Verb frames tie an infinitive, pronoun or plural to its own governor.
import { reviewEnglishFrames } from "./advanced-verb-patterns";
// Keep conditional time choices separate from uniquely supported edits.
import {
  englishRevisions,
  englishContextChoice,
} from "./advanced-english-revisions";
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

// A reduced have can sound like of. Check a full modal perfect and
// leave intact ordinary phrases such as "would of course have left".
function modalPerfect(sentence: string, offer: Offer) {
  // Had after a modal cannot carry the perfect. Require an overt subject
  // and a second participle, leaving “would have had” intact.
  for (const m of sentence.matchAll(
    // A completed request is another participle that can follow modal have.
    /\b(?:I|[Ww]e|[Yy]ou|[Hh]e|[Ss]he|[Tt]hey|[Ii]t) ((?:would|might|could|should|must)(?:n['’]t| not| never)?) (had) (?=(?:got|gotten|become|been|had|seen|reached|done|taken|known|given|left|missed|lost|made|finished|paid|chosen|said|gone|saved|arrived|heard|asked|called|informed|checked|invited|noticed|confirmed)(?= |,|$))/dgu,
  )) {
    offer("enModalBase", m.indices![2]![0], "had", "have", m[1]);
  }

  // A past effect of a policy or decision can also follow modal have.
  for (const m of sentence.matchAll(
    /\b((?:would|should|could|might|must)(?:n['’]t| not)?) (of) (?=(?:already |just |still |never |also )?(?:been|had|gone|known|told|asked|written|said|thought|seen|made|heard|spoken|taken|done|received|chosen|paid|tried|agreed|changed|accepted|arrived|left|replied|called|passed|arranged|noticed|checked|remembered|forgotten|finished|used|saved|applied|helped|bought|happened|come|sent|read|found|got|gotten|worked|considered|started|lost|missed|warned|understood|liked|preferred|offered|given|stayed|allowed|reached|wanted|won|brought|put|prevented|avoided|improved|reduced|expected|stopped|explained|decided|looked|spent|caused|waited|become|met|caught)(?= |$|,))/dgu,
  )) {
    // Might can be a noun ("the might of lost empires"). Require
    // personal pronoun, a named role or an overt modal negation. A
    // payer can also make a mistake with the written form of have.
    if (
      m[1] === "might" &&
      !/\b(?:I|[Ss]he|[Hh]e|[Ii]t|[Tt]hey|[Ww]e|[Yy]ou|[Ss]omeone|[Nn]obody|[Ee]veryone|(?:[Tt]he|[Oo]ur|[Tt]heir|[Mm]y|[Hh]er|[Hh]is|[Aa]) (?:payer|funder|founder|customer|speaker|manager|author|editor|reviewer|writer|applicant|learner|teacher|student|reader|witness|organiser|organizer|driver|director|researcher|measure|policy|decision|action|team|change|report)s?|(?:[Tt]hese|[Tt]hose) (?:measures|rules|changes|decisions|actions|reports|policies|results)) $/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    offer("enModalHave", m.indices![2]![0], "of", "have", m[1]);
  }
  // Save followed by an explicit amount is also a verb in this pattern.
  // Rent, book and reserve have legitimate noun uses after have. Only
  // an immediately following direct object licenses their participles.
  // Sign needs an object such as it or the lease. A noun like sign language provides no such evidence.
  for (const m of sentence.matchAll(
    // A counted group such as several delays also supplies a direct object.
    // A determiner or an object pronoun is required after these stems, including the noun readings of refund and draw.
    /\b(?:would|could|should|might|must)(?:n['’]t| not)? (?:still |already |also |perhaps |probably )?have (?:already |just |never )?(rent|book|reserve|revise|earn|save|hire|postpone|attend|invite|reconsider|arrange|confirm|avoid|collect|sign|deliver|prepare|return|pack|refund|keep|draw)(?= (?:it\b|(?:the|a|an|two|three|four|another|my|your|its|her|his|our|their|some|several|both) |more (?:time|money)\b))/dgu,
  )) {
    const word = m[1]!;
    offer(
      "enPerfect",
      m.indices![1]![0],
      word,
      // Keep and draw take irregular participles in the same modal frame.
      word === "keep"
        ? "kept"
        : word === "draw"
          ? "drawn"
          : word + (word.endsWith("e") ? "d" : "ed"),
    );
  }
}

// Saw can be a tool and broke a state of finances. Do not turn a
// legitimate description into a passive.
function participles(sentence: string, offer: Offer) {
  // A contracted negative modal still takes have + participle. Keep
  // the contraction intact and apply the same noun/financial guards.
  const groups =
    /\b((?:(?:[Mm]ay|[Mm]ight|[Ss]hould|[Cc]ould|[Ww]ould|[Mm]ust|[Cc]an|[Ww]ill|[Nn]eed|(?:[Ww]ould|[Ss]hould|[Cc]ould|[Mm]ight|[Mm]ust|[Cc]a|[Ww]o)n['’]t|[Oo]ught to|[Oo]ught not to|to) (?:(?:not|never|well|hardly|already|also|possibly|even|just|still) ){0,3}(?:have (?:been )?|be ))|(?:(?:has|had|have) (?:not |never |already )?been ))(?:already |never |not |just )?([a-z]+)(?=\b)/dgu;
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
// Read financial modifiers with the complete subject before moving the auxiliary.
// Keep age adjectives inside the noun phrase when moving the finite verb.
const subject = String.raw`(?:I|you|he|she|it|we|they|(?:the|this|that|these|those|our|your|her|my|his|their) (?:(?:next|new|old|last|first|original|main|same|final|second|revised|proposed|earlier|local|other|current|projected|initial|expected|estimated) )?[a-z]+)`;
// In a forecast, “not yet clear whether” introduces a question, not an inversion.
// In would have known the wh-clause is still embedded. Preserve direct questions.
const frame =
  // A named addressee or a negative report can introduce an embedded question. Punctuation still separates direct speech.
  /\b(?:know|knows|knew|(?:would|might|could|should) have known|understood|understand|understands|wonder|wondering|wondered|wonders|ask|asks|asked(?: (?:the|my|our) (?:doctor|guard|receptionist|teacher|nurse|driver|guide|manager|officer|director))?|(?:cannot|can['’]t|could not|couldn['’]t|difficult to|hard to) (?:yet )?tell|tell me|tell us|find out|explain|explains|establish|clarify|determine|is not yet clear|unclear|uncertain|disagreement|agreement as to|question is|(?:remains|is) (?:uncertain|unclear) is|is (?:not |still )?open|is not)$/iu;
// The subject can be a whole research term. Read the longest term first
// so its head does not get left on the wrong side of the auxiliary.
const researchSubject = String.raw`(?:the|our|their|your) (?:(?:control|treatment|comparison|experimental|intervention) groups?|pilot stud(?:y|ies)|sample sizes?|response rates?|data sets?|study participants?|research questions?)`;
const embedded = new RegExp(
  String.raw`\b(why|when|where|how|whether) ((is|are|was|were|has|had|have|will|would|should|could|can|might|may|must) (${researchSubject}|${subject}))(?= |,|$)`,
  "dgu",
);
// Last and cover are predicates of a forecast after an explicit modal.
const infinitive =
  // In a forecast, offset is the verb after the modal, as in savings will offset costs.
  /^(?:be|have|go|come|leave|meet|arrive|begin|start|end|stop|open|close|work|take|reduce|increase|affect|improve|help|explain|account|understand|tell|appreciate|realise|realize|learn|argue|infer|conclude|claim|prove|admit|question|deny|suggest|imply|support|justify|mean|change|accept|conflate|expect|make|apply|remain|see|give|consider|allow|agree|remember|predict|follow|assume|say|know|find|publish|succeed|last|cover|offset|exceed|outweigh)$/u;
const participle =
  /^(?:[a-z]{3,}ed|been|done|taken|written|given|seen|made|known|chosen|shown|drawn|gone|come|found|sent|held|left|received|forgotten|mistaken|proven|begun|broken|become|withdrawn|read|told|lost|put|led|understood|thought|kept|felt|met|paid|sold|built|spoken|hidden)$/u;
const predicate =
  // An evaluation of coverage can complete a passive or copular question.
  /^(?:[a-z]{3,}ing|plausible|possible|available|representative|reliable|relevant|necessary|ready|late|early|due|open|closed|accurate|effective|valid|consistent|clear|correct|true|sufficient|wrong|right|safe|appropriate|complete|responsible|important|urgent|successful|eligible|still|here|there|at|in|on|from|under|to|so)$/u;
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
    // A comparative adjective can be the predicate in a research question.
    return (
      participle.test(first) ||
      predicate.test(first) ||
      /^(?:larger|smaller|higher|lower|longer|shorter)$/u.test(first)
    );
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
// Allow one timetable modifier. Verify singular or plural agreement
// before transferring the present tense to the event verb.
const eventQuestions = new RegExp(
  String.raw`\b(when|where|why|how) ((does|did|do) ((?:the|my|your|our|their) (?:first |earliest |next |late |last |morning |evening |new |local )?(?:buses|trains|flights|ferries|lectures|lessons|courses|classes|meetings|workshops|exams|shops|events|bus|train|plane|flight|ferry|tram|coach|lecture|lesson|course|class|exam|concert|conference|meeting|workshop|interview|event|film|show|session|talk|presentation|ceremony|match|service|festival|programme|program|shop|office|library|museum|school|company|committee|organiser|organizer|supplier|manager|agency)) (start|begin|end|stop|leave|arrive|finish|open|close|run|depart|cancel|postpone|reject|approve))(?=$| (?:the|this|my|an?|our|in|on|at|before|after|this|today|tomorrow|yesterday|so|early|late|from|for|every|next|last|during|near)\b)`,
  "dgu",
);
const pastTime: Record<string, string> = {
  begin: "began",
  stop: "stopped",
  cancel: "cancelled",
  leave: "left",
  run: "ran",
};
function eventOrder(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(eventQuestions)) {
    if (!frame.test(sentence.slice(0, m.index).trimEnd())) continue;
    const base = m[5]!;
    const plural =
      / (?:buses|trains|flights|ferries|lectures|lessons|courses|classes|meetings|workshops|exams|shops|events)$/u.test(
        m[4]!,
      );
    if ((plural && m[3] === "does") || (!plural && m[3] === "do")) continue;
    // British collective nouns may also take a plural verb. Only the
    // uninflected past auxiliary is safe in this second question type.
    const actor =
      / (?:company|committee|organiser|organizer|supplier|manager|agency)$/u.test(
        m[4]!,
      );
    if (
      actor !== /^(?:cancel|postpone|reject|approve)$/u.test(base) ||
      (actor && m[3] !== "did")
    )
      continue;
    const verb =
      m[3] === "did"
        ? (pastTime[base] ?? base + (base.endsWith("e") ? "d" : "ed"))
        : plural
          ? base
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
  // A time adverb such as beforehand can separate the passive from its result.
  // A perfect passive in a past condition also needs the participle.
  // Limit the fix to a clear receiving subject and hypothetical result.
  // Nouns/adjectives such as "a member" or "complete" are outside it.
  // Preserve the condition and result. Gave is a finite past and given is required after been.
  const passive =
    /^(?:Had (?:I|you|he|she|we|they)|If (?:I|you|he|she|we|they) had) (?:not |already |never |only )?been (inform|invite|notify|warn|tell|ask|advise|consult|alert|contact|remind|teach|show|interview|select|include|exclude|offer|give|gave)(?=(?: (?:the |about |of |in |to |that |by |a |an |on |at |before |beforehand|earlier|sooner|yesterday|first |last |more |time |permission |what |how |when |where )[^,;:]{0,80})?, (?:I|you|he|she|we|they|it|the (?:result|outcome|decision|plan|situation|response)) (?:would|might|could|should)(?:n['’]t)? (?:not |never |probably |still )?(?:have|be|need|know|understand|stay|see|feel|think|choose)\b)/du.exec(
      sentence,
    );
  if (passive) {
    const forms: Readonly<Record<string, string>> = {
      inform: "informed",
      invite: "invited",
      notify: "notified",
      warn: "warned",
      tell: "told",
      ask: "asked",
      advise: "advised",
      consult: "consulted",
      alert: "alerted",
      contact: "contacted",
      remind: "reminded",
      teach: "taught",
      show: "shown",
      interview: "interviewed",
      select: "selected",
      include: "included",
      exclude: "excluded",
      offer: "offered",
      // Both the base and the finite past share the same participle.
      give: "given",
      gave: "given",
    };
    const base = passive[1]!;
    offer(
      "enPastPassiveCondition",
      passive.indices![1]![0],
      base,
      forms[base]!,
      base === "gave" ? "give" : base,
    );
  }
  const inverted =
    // Allow an explicitly counted result subject, preserving the boundary after the condition.
    // Possessive pronouns can introduce the named people in the result clause.
    // An institution can be the explicit actor in an inverted past condition.
    /^Had (?:I|she|he|we|you|they|(?:the|those|these|our|both|all) (?:participants|witnesses|students|passengers|authors|applicants|members|officials|experts|researchers|visitors|guests|editors|organisers|organizers|customer|author|writer|applicant|manager|editor|director|teacher|student|committee|company|government|board|court|commission|panel|agency|council)) (?:not |already |ever |never )?(knew|saw|wrote|gave|took|chose|forgot|mistook|overcame|undertook|understood|withdrew|began|broke|came|went|drew|spoke|became)(?= [^,;:]{1,110}, (?:I|she|he|we|you|they|it|(?:several|some|many|both) (?:members|guests|participants|students|witnesses|researchers)|(?:the|my|our|their|your|his|her) [a-z]+) (?:would|might|could) (?:not |never |well )?(?:have|be|need|know|go|stay|see|feel|think|choose) )/du.exec(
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
  if (text.length > 500) return;
  // Multi-sentence context can distinguish a missed task from a memory.
  const context =
    englishContextChoice(text, support) ?? linkedEnglishQuestion(text, support);
  if (context) return context;

  // A meeting can be an event noun or an ongoing action. Asking keeps
  // the head and the time distinct, instead of guessing the writer's role.
  const meeting =
    /\b(?:know|knew|would have known|could have known|understood|wondered|asked|remembered|find out|found out) where was the (group|team|staff|committee|board) meeting[.!?]?$/u.exec(
      text,
    );
  if (meeting) {
    const who = "where the " + meeting[1] + " was meeting";
    const what = "where the " + meeting[1] + " meeting was";
    return {
      fa:
        "منظورت محل جمع شدن افراد است یا محل برگزاری جلسه؟ برای کار افراد بنویس " +
        who +
        " و برای نامِ جلسه بنویس " +
        what +
        ".",
      en:
        "Do you mean where the people were gathering, or the location of the event? Compare “" +
        who +
        "” with “" +
        what +
        "”.",
      de:
        "Meinst du den Ort, an dem die Gruppe zusammenkam, oder den Ort der Veranstaltung? Vergleiche „" +
        who +
        "“ mit „" +
        what +
        "“.",
    }[support];
  }

  // A finite past perfect needs a subject. A reduced after-clause
  // instead borrows the main subject. Ask who acted before suggesting one.
  const agent =
    /^After had ((?:already |thoroughly |carefully )?(?:reviewed|examined|analysed|analyzed|checked|considered|studied|compared|verified|discussed|read|seen|inspected|evaluated|identified|collected|received|approved|rejected) (?:the|all|both|our|these|their|his|her|my) (?:[a-z]+ ){0,4}[a-z]+), (?:the |our |my |their |I |she |he |they |we |you )/u.exec(
      text,
    );
  if (agent) {
    const same = "After having " + agent[1],
      named = "After they had " + agent[1];
    return {
      fa: `چه کسی کار اول را انجام داد؟ اگر فاعل هر دو بخش یکی است، می‌توانی بنویسی ${same}. اگر می‌خواهی فاعل را جدا مشخص کنی، آن را پیش از had بیاور، مثلاً ${named}. به‌جای they فاعل مورد نظرت را بگذار.`,
      en: `Who did the first action? For the same subject you can use “${same}”. To name the subject, put it before had, as in “${named}”. Replace they with the intended subject.`,
      de: `Wer hat zuerst gehandelt? Bei gleichem Subjekt passt „${same}“. Nenne sonst das Subjekt vor had, zum Beispiel „${named}“. Ersetze they durch das gemeinte Subjekt.`,
    }[support];
  }
  // With a past result, a condition can be in the past or persist now.
  // Show both forms without changing the learner's assumption.
  if (
    /^If it were not been for (?:[\p{L}’'-]+ ){0,7}[\p{L}’'-]+, (?:[\p{L}’'-]+ ){1,6}(?:would|might|could) (?:not |never )?have /u.test(
      text,
    )
  )
    return {
      fa: "شرط فقط به گذشته مربوط است یا هنوز برقرار است؟ برای گذشته If it had not been for و برای وضعیتی که هنوز برقرار است If it were not for را مقایسه کن. زمان نتیجه را نگه دار.",
      en: "Was this condition in the past, or does it still hold? Compare If it had not been for with If it were not for. Keep the time of your result.",
      de: "Lag die Bedingung in der Vergangenheit oder gilt sie noch? Vergleiche If it had not been for mit If it were not for. Behalte die Zeit der Folge bei.",
    }[support];

  // Ask whether the writer means a current habit or a former routine.
  // Leave passive uses with an explicit agent or a tool alone.
  const habit =
    // Sleep in a personal routine can have two time readings. Ask before changing it.
    /(?:^|[.!?] +)(?:I am|I['’]m|[Hh]e is|[Ss]he is|[Ww]e are|[Yy]ou are|(?:Most of |All of )?(?:[Mm]y|[Oo]ur|[Tt]heir|[Hh]is|[Hh]er) (?:parents|neighbours|neighbors|friends|colleagues|children) are) (?:already |quite )?used to (share(?= (?:an?|the|our|my|their) (?:office|room|apartment|flat|desk|house|workspace|kitchen|bathroom|car) with )|sleep(?= (?:with|in|on|at|through) )|hear(?= (?:trains|planes|traffic|voices|loud noises|people) )|work(?= (?:with |from |at night\b|on weekends\b|on Sundays\b))|live(?= (?:near |in (?:a|an|the|our|this|that) ))|drive(?= on (?:the other|the wrong|the right) side )|deal(?= with ))/u.exec(
      text,
    );
  // An unrelated by-phrase in another sentence cannot identify the agent of this use.
  if (
    habit &&
    !/^[^.!?;]* by (?:the|a|an|our|their|his|her) /u.test(
      text.slice(habit.index! + habit[0].length),
    )
  ) {
    const verb = habit[1]!;
    const ongoing = verb.replace(/e$/u, "") + "ing";
    return {
      fa: `منظورت عادت داشتن است یا کاری که قبلاً انجام می‌دادی؟ برای عادت داشتن، be used to ${ongoing} و برای عادت گذشته، used to ${verb} را مقایسه کن. اگر دربارهٔ کاربرد چیزی حرف می‌زنی، ساخت مجهول هم ممکن است.`,
      en: `Do you mean being accustomed to something or a former routine? Compare be used to ${ongoing} with used to ${verb}. A passive describing a use has a different meaning.`,
      de: `Geht es um Gewöhnung oder eine frühere Tätigkeit? Vergleiche be used to ${ongoing} mit used to ${verb}. Eine Verwendung im Passiv hat eine andere Bedeutung.`,
    }[support];
  }
  // The second duty may instead be a separate assignment. Clarify the
  // scope of for rather than automatically absorbing another predicate.
  if (
    /\bresponsible for (?:collecting|monitoring|reviewing|checking|managing|recording|testing) (?:the |our |these |their )?(?:data|results|records|figures|reports|files|accounts|changes) and to (?:analyse|analyze|report|check|present|record|review|verify|explain) /u.test(
      text,
    )
  )
    return {
      fa: "آیا هر دو کار بخشی از یک مسئولیت هستند؟ اگر هر دو به responsible for وابسته‌اند، هر دو فعل را با ing بیاور. اگر دومی وظیفه‌ای جداست، آن را در جمله‌ای مستقل توضیح بده.",
      en: "Are both actions part of one responsibility? For two actions governed by responsible for, use the -ing form twice. For a separate assignment, write a separate sentence.",
      de: "Gehören beide Tätigkeiten zur selben Verantwortung? Für zwei Tätigkeiten nach responsible for verwende zweimal die Form auf -ing. Beschreibe einen zweiten Auftrag in einem eigenen Satz.",
    }[support];

  // Only an explicit payment object licenses this comparison. In
  // "objected to pay cuts", pay is a noun modifier, not an action.
  if (
    /\bobject(?:s|ed)? to pay (?:an? |the |another |any |this |that )(?:(?:additional|extra|higher|annual|monthly|registration|admission|service|late|full|entire) ){0,2}(?:fee|fine|charge|deposit|tax|bill|rent|surcharge|sum)(?= |[.,!?;]|$)/u.test(
      text,
    )
  )
    return {
      fa: "به پرداخت اعتراض داشتی یا اعتراضی کردی تا بتوانی پول بدهی؟ برای اعتراض به خودِ پرداخت، object to paying را با بیان هدف به کمک in order to pay مقایسه کن.",
      en: "Are you objecting to the payment, or explaining why you objected? Compare object to paying with the purpose phrase in order to pay.",
      de: "Wendest du dich gegen die Zahlung oder erklärst du den Zweck deines Einwands? Vergleiche object to paying mit der Zweckangabe in order to pay.",
    }[support];
  // A purpose infinitive and an objection to the action are different
  // readings. Offer both only with an explicit, human passive complement.
  // A proposal to be described in a particular way and an objection
  // to that description have opposite meanings. Let the writer choose.
  const intention =
    /\bobject(?:s|ed)? to be (photographed|filmed|recorded|interviewed|monitored|quoted|identified|described|excluded|included|portrayed|treated|classified|named|represented|labelled|labeled|judged|questioned)(?=$|[, .!?])/u.exec(
      text,
    );
  if (intention) {
    const part = intention[1]!;
    return {
      fa:
        "به خودِ این کار اعتراض داشتی یا اعتراضی کردی تا این کار انجام شود؟ برای اولی object to being " +
        part +
        " و برای دومی object in order to be " +
        part +
        " را مقایسه کن.",
      en:
        "Was this the action you objected to, or your purpose in objecting? Compare object to being " +
        part +
        " with object in order to be " +
        part +
        ".",
      de:
        "War diese Handlung der Grund für den Einwand oder sein Zweck? Vergleiche object to being " +
        part +
        " mit object in order to be " +
        part +
        ".",
    }[support];
  }
  // A personal subject can describe a habit or people assigned to do a
  // job. Ask which reading was intended instead of making a silent change.
  if (
    /^(?:[Ww]e|[Tt]hey|(?:Many|Some|The|Our|Most|These|Those) (?:employees|patients|participants|applicants|students|drivers|volunteers|workers|nurses|doctors|people|teachers|staff members|researchers)) (?:are|were) used to work (?:at night|on weekends|at weekends|long hours|late|early|in shifts|from home)(?:[,.!?]|$)/u.test(
      text,
    )
  )
    return {
      fa: "منظورت عادت به کار کردن است یا استفاده از افراد برای انجام کار؟ برای عادت، are used to working را با are used to work برای شرح به‌کارگیری افراد مقایسه کن. زمان جمله را حفظ کن.",
      en: "Do you mean a habit or assigning people to a task? Compare are used to working for a habit with are used to work for that use of people. Keep your time frame.",
      de: "Geht es um Gewohnheit oder um den Einsatz von Personen? Vergleiche are used to working für die Gewohnheit mit are used to work für den Einsatz. Behalte die Zeitform bei.",
    }[support];
  if (/[.!?;].+/u.test(text)) return;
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
  // Include groups of people actively making a proposal, without
  // treating a recipient introduced by to as an infinitive.
  for (const m of sentence.matchAll(
    // Editing, rewriting and sending an object are actions, unlike a recipient after to.
    /\b([Ss]uggest(?:s|ed)?|[Dd]espite|[Ff]ar from) (to (book|take|have|postpone|change|order|use|leave|move|visit|contact|discuss|meet|start|check|review|verify|rent|wait|invite|resolve|undermine|help|explain|read|reduce|increase|improve|replace|remove|rewrite|revise|send|publish))(?= (?:the|a|an|our|my|this|these|their|another|access|more|less|some|two|three|all|your|his|her|us|them|him|me|until|for|outside|inside|at|on)\b)/dgu,
  )) {
    // A noun before an embedded subject may be the object of suggested.
    // In that reading "to improve…" already expresses the purpose.
    if (
      /^suggest/iu.test(m[1]!) &&
      !/(?:^|, (?:so |but |then )?)(?:I|[Ww]e|[Tt]hey|[Ss]he|[Hh]e|\p{Lu}\p{Ll}+|(?:[Tt]he|[Mm]y|[Oo]ur|[Hh]er|[Hh]is|[Tt]heir) [a-z]+|(?:[Ss]everal|[Mm]any|[Ss]ome|[Tt]wo|[Tt]hree|[Mm]ost|[Aa] few|[Aa]ll|[Tt]he) (?:members|colleagues|participants|students|teachers|researchers|residents|people|employees|officials|witnesses)(?: (?:of|from|in) (?:our|my|the|their|his|her) (?:team|group|committee|company|class|department|school|office))?) $/u.test(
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
  // Only the main clause inverts. Keep the subject and verb of the
  // entire introductory event, even when both subjects look alike.
  const m =
    /^(Little|(?:Not until|Only when|Only after) (?:I|we|she|he|you|they) (?:arrived at|reached|left|entered|visited|read|opened|saw|examined|received|checked|heard|reviewed|signed) (?:the|our|her|his|my|their|your) (?:new |last |first |whole |full |original |final |revised |second )?(?:station|airport|border|office|hotel|city|village|hospital|school|house|room|destination|report|letter|email|document|message|results|records|contract|paper|account|news|evidence|figures|data|details)|(?:Only after|Not until) the (?:(?:final|second|last|initial|first|third|independent|full) )?(?:review|vote|hearing|trial|inspection|meeting|interview|audit|debate|election|report|analysis)) ((I|he|she|we|they|the [a-z]+) ([a-z]+))(?= (?:that|how|why|the|what|just|to what extent)\b)/du.exec(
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
  // A completed passive counts as a full first event too. The next
  // event can have a possessive subject such as its opponents.
  // The first complete verb group delimits the pair. Do not edit an
  // embedded when-question after reporting verbs ("asked when...").
  const pair =
    // An action following begun can occur before the paired than or when. Keep the action inside the first clause.
    /^(No sooner|Scarcely|Hardly) had (?:I|she|he|we|they|(?:the )?[a-z]+) (began|begun|started|finished|resumed|concluded|ended|arrived|left|closed|opened|dried|been (?:adopted|approved|announced|published|signed|passed|accepted|rejected|delivered|introduced|released|closed|completed|opened|reported|made|declared|implemented|submitted|filed))(?: to (?:answer|justify|read|explain|discuss|defend|show|present|describe|outline|review|analyse|analyze|consider|interpret|examine|question|challenge|address))?(?: (?:the|a|an|on the) (?:[a-z]+ ){0,2}[a-z]+)? (when|than) (?=(?:the|a|an|we|they|she|he|it|I|its|my|her|his|our|their|your|this|that|several|some|many|another) )/du.exec(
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
  // A completed apply-to phrase can precede a nominal predicate.
  const extent =
    // A location or population modifier remains inside the relative clause.
    /^The extent to which (?:the|these|our) (?:findings|results|figures|conclusions|observations|estimates|recommendations) (?:(?:can|could|may|might|should) be (?:applied|replicated|generalised|generalized|transferred|verified|reproduced)|apply|differ|vary)(?: (?:to|across|between|beyond|outside) (?:other |different |the )?(?:study |original |target )?(?:groups|population|populations|sample|samples|settings|countries|contexts|adults|children|students|patients|participants))? (remain) (?:a matter of (?:dispute|debate|concern|discussion)|open to (?:debate|question)|uncertain|unknown|unclear|controversial|disputed|unresolved)\b/du.exec(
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

// Do-support already carries tense. Match the complete negated auxiliary,
// not adjectives in descriptions like "managed services" or a noun phrase
// following lexical "did". Exclude forms with a competing base verb.
const afterDid: Readonly<Record<string, string>> = {
  // After did the base form is the same even for over-regularised past forms.
  payed: "pay",
  buyed: "buy",
  leaved: "leave",
  eated: "eat",
  maked: "make",
  goed: "go",
  understood: "understand",
  made: "make",
  wrote: "write",
  knew: "know",
  replied: "reply",
  managed: "manage",
  wanted: "want",
  meant: "mean",
  met: "meet",
  spoke: "speak",
  tried: "try",
  took: "take",
  decided: "decide",
  got: "get",
  sent: "send",
  agreed: "agree",
  bought: "buy",
  thought: "think",
  said: "say",
  believed: "believe",
  gave: "give",
  applied: "apply",
  explained: "explain",
  recognised: "recognise",
  recognized: "recognize",
  remembered: "remember",
  changed: "change",
  needed: "need",
  asked: "ask",
  expected: "expect",
  went: "go",
  arrived: "arrive",
  became: "become",
  received: "receive",
  paid: "pay",
  told: "tell",
  completed: "complete",
  considered: "consider",
  visited: "visit",
  declined: "decline",
  published: "publish",
  discovered: "discover",
  chose: "choose",
  accepted: "accept",
  submitted: "submit",
  answered: "answer",
};

function pastAuxiliaries(sentence: string, offer: Offer) {
  // A contracted negative can be followed by an irregular past. A
  // determiner or pronoun after saw rules out a tool such as saw blades.
  for (const m of sentence.matchAll(
    /\b(?:ha(?:ve|s|d)n['’]t|have not|has not|had not) (?:yet |even |ever |actually |really |quite )?(saw|wrote|gave|took|chose|ate|drew|forgot|knew|wore|broke|threw|drove|did)(?= (?:either|neither|any|all|both|the|my|your|our|their|his|her|its|a|an|this|that|these|those|them|him|us|it|you|anything|anyone|some|such|much|enough)\b)/dgu,
  )) {
    if (Object.hasOwn(forms, m[1]!))
      offer("enPart", m.indices![1]![0], m[1]!, forms[m[1]!]!, forms[m[1]!]!);
  }
  for (const m of sentence.matchAll(
    /\b(did not|didn['’]t) (?:(?:actually|really|even|ever|quite|fully|immediately|initially|yet|necessarily|completely) ){0,2}([a-z]+)(?=$|[, ])/dgu,
  )) {
    const word = m[2]!;
    // Competing auxiliaries leave tense and polarity unresolved.
    if (
      /\b(?:have|has|had|can|could|will|would|must|might|should|[A-Za-z]+['’](?:ve|ll|d)) $/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    if (!Object.hasOwn(afterDid, word)) continue;
    offer("enDid", m.indices![2]![0], word, afterDid[word]!, m[1]);
  }
  // A finished year dates this move only with a named destination.
  // Never infer that date from since, a relative or a reporting clause.
  const move =
    /^(?:I|She|They|We|He|You|My (?:family|sister|brother|parents)) ((?:has|have) moved) (?:to|from) \p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+)? (in ((?:19|20)\d{2}))(?=$|,| and (?:still |now )?(?:live|lives|work|works|study|studies|remain|remains)\b)/du.exec(
      sentence,
    );
  if (move && Number(move[3]) < new Date().getUTCFullYear())
    offer("enPastDate", move.indices![1]![0], move[1]!, "moved", move[2]);
  const dated =
    /^(?:I|We|They|You|She|He|(?:My|Our|His|Her|Their|The) (?:brother|sister|friend|family|parents|company|team|manager|neighbour|neighbours|colleague|colleagues)) ((?:has|have) (lost|moved|travelled|traveled|arrived|left|returned|graduated|started|changed|bought|visited)) ((?:(?:my|our|her|his|their|the|a|an) (?:student |new |first |old |last )?(?:card|key|keys|wallet|passport|bag|luggage|car|ticket|job|course|class|school|clinic|flat|apartment|office|company|project|exam|address|phone|laptop|computer|home)|(?:to|from|in|at) (?:[A-Z][a-z]+(?: [A-Z][a-z]+)?|the [a-z]+)|home|abroad) )?(yesterday(?: morning| evening| afternoon)?|last (?:week|month|year|summer|winter|spring|autumn|night|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)|(?:two|three|four|five|six|seven|eight|nine|ten|\d+) (?:days|weeks|months|years) ago)(?=,|$)/du.exec(
      sentence,
    );
  if (dated)
    offer("enPastDate", dated.indices![1]![0], dated[1]!, dated[2]!, dated[4]);
  // Explicit perfect with a transitive verb and object. Do not repair have
  // followed by a bare noun such as "finish options" or "design skills".
  for (const m of sentence.matchAll(
    /\b(?:have not|has not|had not|ha(?:ve|s|d)n['’]t|have already|has already|had already) (?:yet |quite |ever )?(finish|complete|submit|receive|send|sign|approve|discuss|prepare|return|review|publish|write|pay|answer|solve)(?= (?:the|my|a|an|his|her|our|their|this|your|it|them|any|these|those|all|both)\b)/dgu,
  )) {
    const word = m[1]!;
    const part =
      word === "send"
        ? "sent"
        : word === "write"
          ? "written"
          : word === "pay"
            ? "paid"
            : word +
              (word.endsWith("e") ? "d" : word === "submit" ? "ted" : "ed");
    offer("enPart", m.indices![1]![0], word, part, part);
  }
  // A past time phrase licences the perfect reading of a modal. With no
  // explicit past time, a base form might describe a future outcome instead.
  const past =
    /\b(?:may|might|could|must|should|would) (?:not |never )?(achieved|reached|met|exceeded|missed|fulfilled|changed|affected|influenced|reduced|increased) (?:its|our|their|your|his|her|the|a) (?:original |initial |financial |annual )?(?:aims?|goals?|targets?|objectives?|deadline|budget|results?|outcome|total|price|costs?|demand) (last (?:year|week|month|quarter|summer|winter)|yesterday)(?=$|,)/du.exec(
      sentence,
    );
  if (past)
    offer(
      "enModalEarlier",
      past.indices![1]![0],
      past[1]!,
      "have " + past[1]!,
      past[2],
    );
}

// Intentionally exclude object to. Its following infinitive can express
// the purpose of objecting, which would reverse the proposed meaning.
// An explicit preposition and the following object identify an action.
// Without the object, review, risk and issue can all be ordinary nouns.
function actionComplements(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b((?:apologi[sz](?:e|es|ed|ing) for|[Ii]nstead of|refrain(?:ed|s|ing)? from|accus(?:e|es|ed|ing) (?:us|me|you|them|him|her|the (?:panel|board|agency|company|government|author|committee|police|minister|team|council)) of|succeed(?:ed|s|ing)? in)) (?:not )?(arrive|risk|ignore|issue|persuade|convince|find|publish|accept|submit|sign|approve|provide|disclose|deliver|discuss|consult|reject|consider|make|change|refuse|prevent|delay|choose|hold|build|save|secure|organise|organize|be)(?=$|[, ])/dgu,
  )) {
    const cue = m[1]!,
      word = m[2]!,
      tail = sentence.slice(m.indices![2]![1]);
    if (
      word === "be"
        ? !/^ (?:filmed|photographed|judged|treated|interviewed|quoted|criticised|criticized|ignored|named|identified|charged|excluded|heard|seen|called|asked|described|recorded|observed|monitored)\b/u.test(
            tail,
          )
        : word === "arrive"
          ? !/^ (?:late|early|after|before|on|at|without)\b/u.test(tail)
          : !/^ (?:the|some|a|an|enough|this|that|my|their|his|her|your|its|our|both|these|those|more|all|any|them|us|him|me|you|two|three|four|five|each)\b/u.test(
              tail,
            )
    )
      continue;
    const ing =
      word === "be"
        ? "being"
        : word === "submit"
          ? "submitting"
          : word.replace(/e$/u, "") + "ing";
    offer(
      cue.startsWith("succeed") ? "enSucceed" : "enActionIng",
      m.indices![2]![0],
      word,
      ing,
      cue,
    );
  }
  // With these known vowel sounds choose the article by pronunciation.
  // Never apply a blanket rule to unit, one, acronyms or proper names.
  for (const m of sentence.matchAll(
    /\b(a) (unnecessary|unexpected|unusual|unacceptable|unfortunate|unreasonable|unreliable|urgent|important|interesting|essential|effective|obvious|unavoidable|unfair|independent|inadequate|insufficient|unjustified|accurate|expensive|inaccurate|unlikely|unprecedented|inevitable) (?=[a-z]{3,}\b)/dgu,
  ))
    offer("enVowelSound", m.indices![1]![0], "a", "an", m[2]);
}

// Retain tense and number in the matrix verb even when a relative clause
// or a long noun phrase separates it from the head noun.
function linkedHeads(sentence: string, offer: Offer) {
  // Der Relativsatz ist abgeschlossen; sein Verb darf nicht mit dem Hauptverb
  // verwechselt werden. Nur kurze, eindeutig abgeschlossene Satzrahmen.
  const headed =
    /^(?:The|These|Those|My|Our) (woman|man|child|teacher|student|friend|neighbour|neighbor|worker|children|people|teachers|students|friends|neighbours|neighbors|workers) (?:who|that) (live|lives|work|works|study|studies|stay|stays) (?:upstairs|downstairs|nearby|abroad|next door|here|there|at home|on campus) (play|plays|work|works|sing|sings|study|studies|wait|waits|smile|smiles) (?=(?:loudly|quietly|hard|every day|often|patiently|the piano|the guitar)(?:[.!?]?$))/du.exec(
      sentence,
    );
  if (headed) {
    const plural =
      /^(?:children|people|teachers|students|friends|neighbours|neighbors|workers)$/u.test(
        headed[1]!,
      );
    if (!plural && /^(?:These|Those) /.test(sentence)) return;
    const forms: Record<string, string> = {
      play: "plays",
      work: "works",
      sing: "sings",
      study: "studies",
      wait: "waits",
      smile: "smiles",
    };
    const relative: Record<string, string> = {
      live: "lives",
      work: "works",
      study: "studies",
      stay: "stays",
    };
    for (const [index, pairs] of [
      [2, relative],
      [3, forms],
    ] as const) {
      const base = Object.keys(pairs).find(
        (key) => key === headed[index] || pairs[key] === headed[index],
      );
      if (!base) continue;
      const correct = plural ? base : pairs[base];
      if (correct && correct !== headed[index])
        offer(
          "enHead",
          headed.indices![index]![0],
          headed[index]!,
          correct,
          headed[1],
        );
    }
  }
  // With leitet eine Begleitangabe ein, kein koordiniertes Subjekt.
  const accompanied =
    /^(?:The|A|My|Our) (woman|man|child|teacher|student|friend|worker|mother|father) with (?:two|three|four|five|several|many) (?:children|friends|students|dogs|colleagues|workers) (are|were) (?:waiting|standing|sitting|walking|talking|working|travelling|traveling)(?:[.!?]?$)/du.exec(
      sentence,
    );
  if (accompanied)
    offer(
      "enHead",
      accompanied.indices![2]![0],
      accompanied[2]!,
      accompanied[2] === "are" ? "is" : "was",
      accompanied[1],
    );
  // A short, finished relative clause can intervene between a plural
  // subject and its own verb. Require a clear boundary before is/was/has.
  // A location can end with an intervening singular noun. License the
  // edit only after the complete prepositional phrase.
  const interrupted =
    /^(?:The|These|Those|Our|My|Many|Several|Some) (people|students|teachers|guests|staff members|researchers|workers|employees|colleagues|residents|neighbours|neighbors|children|applicants|members|customers|friends|participants|witnesses) (?:who|that) (?:work|live|study|sit|stay|teach|play|meet|train|come|wait|arrive|leave|worked|lived|studied|sat|visited|came|arrived|left) (?:here|there|nearby|next door|abroad|late|early|yesterday|every day|at home|on campus|(?:in|at|near|opposite|beside|behind|outside) (?:this|the|our|that) (?:local |old |new |main |community |central |public |city )?(?:area|team|class|office|building|city|company|department|school|library|cinema|centre|center|station|museum|park|university|hospital|factory|college|airport|theatre|theater|bank|hotel)) (is|was|has) (?=(?:already|now|not|normally|usually|also|mostly|still|all|always|often|especially|generally|particularly|very|really|quite|unlikely|likely|pleased|organising|organizing|planning|working|happy|willing|ready|able|expected|invited|asked|concerned|aware|eligible|required|been|had|become|received|made|seen)\b)/du.exec(
      sentence,
    );
  if (interrupted)
    offer(
      "enHead",
      interrupted.indices![2]![0],
      interrupted[2]!,
      interrupted[2] === "is"
        ? "are"
        : interrupted[2] === "was"
          ? "were"
          : "have",
      interrupted[1],
    );
  // A single named role at the beginning of a declarative clause controls
  // have. Do not match a coordinated role or the subject of a mandative.
  const role =
    /^(?:The|A|An|My|Your|Our|Their|His|Her|This|That) (customer|passenger|guest|colleague|journalist|reporter|visitor|client|owner|manager|editor|reviewer|writer|applicant|passerby|traveller|traveler|neighbour|neighbor|teacher|director|student|reader) (have) (?=(?:(?:already|just|recently|also|never|not|still|finally|even|yet|apparently) ){0,3}(?:lost|paid|left|submitted|received|forgotten|written|read|found|bought|brought|given|asked|called|sent|taken|booked|returned|reported|made|seen|missed|arrived|changed|accepted|declined|confirmed|cancelled|canceled|replied|completed|requested|signed|applied|been|had)\b)/du.exec(
      sentence,
    );
  if (role) offer("enHead", role.indices![2]![0], "have", "has", role[1]);
  // In a singular of-phrase the plural object of replacing or repairing
  // is not the subject of risen. Exclude coordinated heads and clauses
  // containing another finite verb.
  const singular =
    // A singular rental object leaves the head noun and its verb singular.
    /^The (cost|price|risk|difficulty|expense|importance|value) of (?:renting|owning|replacing|installing|repairing|maintaining|running|providing|building|changing|hiring|using|producing|developing|implementing|reviewing|buying|selling|removing|introducing|improving|taking|training) (?:(?:an?|the) (?:new |small |large |second )?(?:flat|house|home|apartment|building|car|property|room|office|vehicle|machine|system|school|bridge|computer)|(?:all |both )?(?:these |those |the |our |their |its |new |more |additional |several |many |older |existing ){0,3}(?!and |or |who |which )[a-z]+s) (have) (?=(?:already |recently |also |now |almost |nearly |never )?(?:risen|fallen|increased|grown|become|decreased|changed|doubled|declined|dropped|been|reached)\b)/du.exec(
      sentence,
    );
  if (singular)
    offer("enHead", singular.indices![2]![0], "have", "has", singular[1]);
  // What can head its own free relative ("on what we observed"). Only
  // propose which with an explicit noun and an incomplete relative that
  // points back to it. Do not infer this from the preposition alone.
  const relative =
    /\b(?:The|the|This|this|An|an|A|a) (assumption|assumptions|premise|premises|principle|principles|data|evidence|basis|theory|foundation|claim|argument|hypothesis|grounds|framework|model|ideas?|facts?|studies|research|information|documents?|conditions?) on (what) (?:the|his|her|our|my|their|this|these|that|such a) (?:entire |whole |main |original |initial |final |central |legal |proposed |underlying )?(?:proposal|claim|case|analysis|argument|reasoning|line of reasoning|line of argument|framework|conclusion|conclusions|decision|model|approach|assessment|theory|study|policy|report|recommendations?|findings|judgment|judgement) (?:is based|was based|are based|were based|rests?|depends?|relies|rely|is founded|was founded)(?=,| (?:is|are|has|have|had|was|were|can|could|seems?|remain|remains|may|must|should|will|would)\b|$)/du.exec(
      sentence,
    );
  if (relative)
    offer("enOnWhich", relative.indices![2]![0], "what", "which", relative[1]);
  const main =
    /^(?:What|All that) (?:the|these|those|our) (figures|results|records|studies|data points|reports|findings|observations|documents|trends|authors|witnesses) (suggests|reveals|indicates|implies|shows|demonstrates|says|confirms|proves|explains) (?:is|was) (?:that|how|why|the|a|an) /du.exec(
      sentence,
    );
  if (main)
    offer(
      "enHead",
      main.indices![2]![0],
      main[2]!,
      main[2]!.slice(0, -1),
      main[1],
    );
  // Explicitly plural antecedents only. Avoid "one of the people who…".
  const rel =
    /^(?:The|Those|Many|All the|Some|Several|All those) (people|students|children|applicants|members|participants|parents|staff members|workers|residents|families|passengers|employees|patients|volunteers) who (was) (?:directly |most |personally |recently )?(?:affected|invited|present|admitted|interviewed|involved|selected|injured|excluded|included|informed|waiting|working|responsible)\b/du.exec(
      sentence,
    );
  if (rel) offer("enHead", rel.indices![2]![0], "was", "were", rel[1]);
  const plural =
    /^(?:The|These) (implications|consequences|effects|benefits|advantages|disadvantages|costs|risks|causes|results|findings|limitations|details|impacts) of (?:this|the|our|that|their|these|such|those|an?) (?:[a-z]+ ){0,3}(?:study|decision|judge?ment|policy|proposal|project|change|changes|reform|reforms|trial|evidence|agreement|research|experiment|approach|measure|measures|report|analysis|intervention) (is|was|has) (?=(?:far|not|still|hardly|barely|unknown|uncertain|obvious|clear|unclear|visible|significant|serious|substantial|considerable|evident|important|been|changed|become|yet|more|less|difficult|easy|widely|well|limited)\b)/du.exec(
      sentence,
    );
  if (plural)
    offer(
      "enHead",
      plural.indices![2]![0],
      plural[2]!,
      plural[2] === "is" ? "are" : plural[2] === "was" ? "were" : "have",
      plural[1],
    );
  // In a witness examination the court may be the following subject.
  // A finite passive completes the opening time clause. Restrict its endpoint
  // so an object of that clause is never relocated into the main clause.
  // Only when also inverts the main clause, after the passive ends.
  const emphasis =
    /^((?:Only after|Only when|Not until) (?:the|our|their|his|her|my) (?:[a-z]+ ){0,2}(?:funding|agreement|appeal|decision|archive|archives|application|applications|report|reports|investigation|case|results|documents|accounts|notes|records|files|papers|proposal|evidence|letter|review|survey|trial|data|meeting|interview|vote|details|witness|witnesses|suspects|participants|experts|parties|applicants) (?:was|were|had been) (?:finally |formally |first |officially )?(?:published|withdrawn|signed|dismissed|announced|completed|opened|closed|rejected|accepted|released|filed|finished|reviewed|approved|submitted|made public|disclosed|examined|revealed|questioned|interviewed|heard)),? ((I|he|she|we|they|researchers|officials|analysts|investigators|scientists|witnesses|(?:the|our) (?:researchers|investigators|authors|team|company|minister|witness|author|chair|board|committee|judge|jury|court|lawyer|investigator|police)) ([a-z]+))(?= (?:that|how|why|the|what|just|to what extent|a|an|their|our)\b)/du.exec(
      sentence,
    );
  if (emphasis && Object.hasOwn(pastFront, emphasis[4]!))
    offer(
      "enPastFronted",
      emphasis.indices![2]![0],
      emphasis[2]!,
      "did " + emphasis[3] + " " + pastFront[emphasis[4]!]!,
      emphasis[1],
    );
}

// An explicit passive auxiliary plus a reporting or delivery context
// distinguishes the action from a noun after be, as in "was cause for...".
function actionPassive(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b(?:(?:was|were|is|are|has been|have been|had been) (?:not |never |already |also |first |later |often |widely )?)(send|cite|quote|refer|write|publish|approve|reject|submit|deliver|mention|identify|report|choose|select|use|describe)(?= (?:by|in|to|on|at|as|for|from|anonymously|yesterday|last|earlier|again|without|during|before|after|directly|via)\b)/dgu,
  )) {
    // A bare infinitive can be the complement of an entire what/all
    // clause. In "what I did was write", did is not a passive subject.
    if (
      /\b(?:do|did|done|does)(?: (?:then|next|first|there|yesterday|now|later|instead|afterwards|today))? $/u.test(
        sentence.slice(0, m.index),
      )
    )
      continue;
    const word = m[1]!,
      part =
        word === "send"
          ? "sent"
          : word === "write"
            ? "written"
            : word === "choose"
              ? "chosen"
              : word === "refer"
                ? "referred"
                : word === "submit"
                  ? "submitted"
                  : word === "identify"
                    ? "identified"
                    : word + (word.endsWith("e") ? "d" : "ed");
    offer("enWrittenPassive", m.indices![1]![0], word, part);
  }
  // An inanimate singular head and explicit evidence support the passive.
  // Leave the active base verb and all independent modals alone.
  const passive =
    /^(?:That|The|This|Such a) (?:(?:familiar|specific|common|frequent|initial|original|proposed|recent) )?(?:criticism|claim|conclusion|decision|judgement|judgment|policy|proposal|intervention|statement|argument|assumption|finding|view|approach|measure) (?:cannot|can['’]t|could not|couldn['’]t|should not|must not|would not|may not) (justified|supported|defended|explained|accepted|established|confirmed|dismissed|rejected) (?:by|on|without|with|in|as) /du.exec(
      sentence,
    );
  if (passive)
    offer(
      "enWrittenPassive",
      passive.indices![1]![0],
      passive[1]!,
      "be " + passive[1],
    );
}

// An inverted perfect and a past action under regret both require a
// participle. A closed subject prevents moving a word out of a noun
// group, for example "the court record" or "a new saw".
function narrativePerfect(sentence: string, offer: Offer) {
  const m =
    /^(?:(?:Never|Rarely|Seldom|Hardly|Scarcely|Barely|Only then) had (?:I|you|he|she|we|they|it|(?:the|our|their|his|her) (?:[a-z-]+ ){0,2}(?:court|judges?|witnesses|jury|committee|students|team|police|workers|company|teachers?|council|panel|author|experts|researchers|board|audience)) (?:ever |already |before )?|(?:I|[Ss]he|He|You|We|They|(?:The|Our|Their) (?:authors?|members|students?|clients?|employees?|friends?)) regret(?:s|ted)? (?:not |ever )?having (?:already |previously |ever |not )?)([a-z]+)(?= |,|$)/du.exec(
      sentence,
    );
  if (m && Object.hasOwn(forms, m[1]!)) {
    const part = forms[m[1]!]!;
    const tail = sentence.slice(m.indices![1]![1]);
    if (possibleSpokeNoun(m[1]!, tail.split(" ")[1] ?? "")) return;
    if (
      m[1] === "saw" &&
      !/^ (?:such|so|anything|nothing|the|this|that|them|it|me|an?|us|him|her|you|anyone)\b/u.test(
        tail,
      )
    )
      return;
    offer(
      m[0].includes("having ") ? "enRegret" : "enPart",
      m.indices![1]![0],
      m[1]!,
      part,
      part,
    );
  }
  // Ring as a telephone signal is rang/rung. Ringed surrounding an
  // object is a different verb, so require a signal and a past condition.
  const signal =
    /\b[Ii]f (?:the|my|our|his|her|your|their|a) (?:alarm|bell|phone|telephone|doorbell|school bell|mobile|alarm clock) had (?:not |already |only |never |just )?(rang)(?=$|,| (?:before|earlier|sooner|on time|twice|again|in time|at|during|while|when|later|that|as|for|more|loudly)\b)/du.exec(
      sentence,
    );
  if (
    signal &&
    /\b(?:would|could|might|should) (?:not |never )?have\b/u.test(sentence)
  )
    offer("enPart", signal.indices![1]![0], "rang", "rung", "rung");
}

export function reviewEnglishAuxiliaries(sentence: string, offer: Offer) {
  // Match each dependency on the untouched sentence before resolving overlaps.
  // Keep the frame-level review advisory and aligned to the original.
  // Use the shared irregular forms only inside closed perfect constructions.
  narrativePerfect(sentence, offer);
  reviewEnglishFrames(sentence, offer);
  // Use the unmodified draft for every span, including reported questions.
  englishRevisions(sentence, offer);
  extendedEnglishClauses(sentence, offer);
  pastAuxiliaries(sentence, offer);
  actionComplements(sentence, offer);
  actionPassive(sentence, offer);
  linkedHeads(sentence, offer);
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
  // Preserve the negative modal while checking its complete perfect group.
  modalPerfect(sentence, offer);
  participles(sentence, offer);

  // In reported questions the speaker can join two clauses with and.
  // Read only a pronoun or short noun subject followed by a participle.
  // A direct question in a separate sentence has no reporting frame.
  const lengthQuestion =
    /\b(?:asked(?: me| us| you| him| her| them)?|wondered|knew|understood|explained|found out|remembered|wanted to know) (?:(?:where|when|whether|why|how|what) (?:[A-Za-z'-]+ ){1,7}and )?how long ((?:had) (I|you|he|she|it|we|they|the (?:school|shop|shopkeeper|theatre|museum|office|company|firm|business|library|system|programme|scheme|project))) (?=(?:already |really |actually |previously )?(?:been|lived|worked|waited|stayed|known|owned|studied|travelled|traveled|taken|lasted|continued|operated|used|kept|remained|existed)(?=$| |,))/du.exec(
      sentence,
    );
  if (lengthQuestion)
    offer(
      "enEmbedded",
      lengthQuestion.indices![1]![0],
      lengthQuestion[1]!,
      lengthQuestion[2] + " had",
      "how long",
    );

  // Embedded past questions have no inverted did. Require a complete
  // process or system as subject and move the past tense onto its verb.
  // Review and assessment can also modify system. Preserve the full noun phrase.
  const process =
    /\b(?:know|knew|understood|understand|found out|asked|wondered|remembered|explained|established) (how|why|when|where) (did ((?:the|our|this|their) (?:(?:review|assessment|admissions|admission|booking|selection|application|recruitment|registration|new|old|original|payment|voting|current|online) )?(?:process|system|scheme|procedure|method|experiment|trial|programme|program|project)) (work|change|start|end|fail|operate|begin|succeed|function))(?=$|,| (?:in|for|before|after|so|at|last|during|over|on|under|when|while)\b)/du.exec(
      sentence,
    );
  if (process) {
    const action = process[4]!;
    const past =
      action === "begin"
        ? "began"
        : action + (action.endsWith("e") ? "d" : "ed");
    offer(
      "enEmbeddedDid",
      process.indices![2]![0],
      process[2]!,
      process[3] + " " + past,
      process[1],
    );
  }

  // A second wh-clause can share the same reporting verb. Require a
  // validated first embedded clause and keep new direct questions separate.
  let previousEnd = -1;
  for (const m of sentence.matchAll(embedded)) {
    const prefix = sentence.slice(0, m.index).trimEnd();
    const connected =
      previousEnd >= 0 &&
      /^ (?:[A-Za-z]+ ){1,7}(?:and|or)$/u.test(prefix.slice(previousEnd));
    // The first question may already use statement order. Link only
    // unpunctuated coordinated questions with the same reporting frame.
    const first =
      /\b(?:where|why|when|how|whether) (?:I|he|she|we|you|they|it|(?:the|our|my|their|your) (?:class|course|bus|train|flight|lecture|session|lesson|meeting|event|office|library|teacher|project|exam|conference|report|programme|team)) (?:(?:will|would|can|could|may|might|must|has|had|have|was|were|is|are|should) )?(?:(?:already|not|still|actually|usually|normally) )?(?:go|goes|went|arrive|arrives|arrived|meet|meets|met|start|starts|started|begin|begins|began|come|comes|came|work|works|worked|end|ends|ended|leave|leaves|left|open|opens|opened|close|closes|closed|be|is|was|live|lives|lived|happened|happens|lasts|take|takes|return|returns|returned)(?: (?:here|there|home|tomorrow|today|yesterday|now|back|late|early|ready|available|closed|open|again|online|in \p{Lu}\p{Ll}+)){0,2} (?:and|or)$/u.exec(
        prefix,
      );
    if (
      !frame.test(prefix) &&
      !connected &&
      !(first && frame.test(prefix.slice(0, first.index).trimEnd()))
    )
      continue;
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
    previousEnd = end;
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
