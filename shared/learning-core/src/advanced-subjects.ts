// Track a single finite verb across a *closed* intervening phrase.
// Do not look for the closest noun in arbitrary learner text. Coordinated
// phrases, open relatives and ambiguous group nouns need another reading.
import type { Offer } from "./advanced-writing";

const agreement = new Map([
  ["was", "were"],
  ["is", "are"],
  ["has", "have"],
  ["does", "do"],
  ["remains", "remain"],
  ["seems", "seem"],
  ["appears", "appear"],
  ["requires", "require"],
  ["needs", "need"],
  ["raises", "raise"],
  ["contains", "contain"],
  ["depends", "depend"],
  ["relies", "rely"],
  ["refers", "refer"],
  ["rests", "rest"],
  ["supplies", "supply"],
  ["includes", "include"],
  ["suggests", "suggest"],
  ["affects", "affect"],
  ["applies", "apply"],
  ["continues", "continue"],
  ["provides", "provide"],
  ["contradicts", "contradict"],
  ["reflects", "reflect"],
  ["represents", "represent"],
  ["involves", "involve"],
  ["poses", "pose"],
  ["offers", "offer"],
  ["means", "mean"],
]);
const singularVerb = new Map([...agreement].map(([one, many]) => [many, one]));

// With a complete clause, change only its verb. Require a recognisable
// continuation to avoid reinterpreting a following noun (e.g. "needs").
// The same change in number can have different causes. Pass the
// syntactic frame that actually supplied the head to the teaching step.
type HeadLesson =
  // A plural head inside its own that-clause uses local agreement.
  | "enHead"
  | "enCounted"
  | "enDetermined"
  | "enModified"
  | "enClaimHead"
  | "enOuterRelative";
function matchHead(
  m: RegExpExecArray,
  plural: boolean,
  offer: Offer,
  lesson: HeadLesson,
) {
  // A singular claim followed by make + object must keep the original object.
  const [head, verb] = [m[1]!, m[2]!];
  // An uncountable process such as independent scrutiny is also a complete object.
  const word =
    lesson === "enClaimHead" &&
    verb === "make" &&
    /^ (?:a|an|the|this|that|these|it|our|(?:independent|further|external|public) (?:scrutiny|review|analysis|verification)) /u.test(
      m.input.slice(m.indices![2]![1]),
    )
      ? "makes"
      : plural
        ? agreement.get(verb)
        : singularVerb.get(verb);
  if (!word) return;
  const tail = m.input.slice(m.indices![2]![1]);
  if (
    /^(?:has|have)$/u.test(verb) &&
    !/^(?: (?:already|not|never|also|yet|recently|now|just|only|finally|since)){0,3} (?:[a-z]+ed|been|begun|become|led|gone|grown|taken|fallen|risen|shown|made|had|come|left|a|an|the|no|some|little|significant)\b/u.test(
      tail,
    )
  )
    return;
  if (
    /^(?:was|were|is|are)$/u.test(verb) &&
    !/^(?: (?:now|not|never|still|also|usually|widely)){0,3} (?:[a-z]+(?:ed|ing|able|ible|al|ful|ent|ant|ous)|at|of|in|a|an|the|under|important|clear|unclear|well|no|too|open|high|low|likely|unlikely|necessary|difficult|easy|true|false)\b/u.test(
      tail,
    )
  )
    return;
  if (
    /^(?:needs?|means?|offers?|supplies|supply|poses?|raises?|appl(?:y|ies)|affects?|involves?|includes?|reflects?|continues?|requires?|provides?|contradicts?|represents?|contains?|suggests?)$/u.test(
      verb,
    ) &&
    !/^(?: (?:further|urgent|careful|greater|less|more|no|little|considerable|special|several|close|substantial|additional|immediate|particular|that|attention|to|a|an|the|some|any|all|both|many|our|these|their|two|three))\b/u.test(
      tail,
    )
  )
    return;
  // The predicative adjective unproven also closes a claim.
  if (
    /^(?:remains?|seems?|appears?)$/u.test(verb) &&
    !/^ (?:to|an?|the|in|under|at|quite|open|high|low|uncertain|a(?:vailable|ppropriate)|doubtful|different|unknown|unproven|true|false|unclear|[a-z]+(?:ed|able|ible|al|ful|ent|ant|ous))\b/u.test(
      tail,
    )
  )
    return;
  if (
    /^(?:does|do|depends?|rel(?:y|ies)|refers?|rests?)$/u.test(verb) &&
    !/^ (?:not|on|upon|to)\b/u.test(tail)
  )
    return;
  offer(lesson, m.indices![2]![0], verb, word, head);
}

// Counted subjects have explicit number. Do not extend the plural rule
// to either, none, a percentage, a collective or an amount of money.
function quantities(text: string, offer: Offer) {
  const many =
    /^(Both|Many|Several|Few|Two|Three|Four|Five) of (?:the|these|those|our|your|their|his|her|my) (?:(?:first|last|other|new|remaining|proposed|original|earlier|recent|available|revised|different|current|local|small|large|same|two|three|four|five|final) ){0,2}(?![a-z-]+(?:ss|is|us|ness) )[a-z-]+s ([a-z]+)\b/du.exec(
      text,
    );
  if (many) matchHead(many, true, offer, "enCounted");
  // Neither directly determines a singular noun here. "Neither of the
  // proposals" admits variation, and a following nor changes the syntax.
  const one =
    /^(?:Each|Every|Neither|Either) (version|part|section|chapter|member|item|element|copy|aspect|component|example|stage|feature|step|side) of (?:the|these|those|our|their|his|her|my) (?:(?:new|old|original|proposed|initial|revised|final|earlier|draft|updated|current|two|three|different) ){0,3}(?:guidelines|documents?|contracts?|proposals?|report|reports|plans?|requests?|rules|agreements?|laws?|terms|conditions|recommendations|questions|problems?|articles?|projects?|cases?|groups?|people|forms?|clubs?|team|decisions?|process|method|tests?|tasks?|options|alternatives|books?|stories|issues) ([a-z]+)\b/du.exec(
      text,
    );
  if (one && !/\b(?:nor|or|and|that|which|who)\b/u.test(one[0]))
    matchHead(one, false, offer, "enDetermined");
}

// A restrictive of-phrase can have a second prepositional complement,
// but an embedded finite clause must not supply the matrix verb.
// A study is a singular head even in a report about several classrooms.
const singularHeads = new Set(
  "transfer distribution publication collection analysis study review availability introduction implementation development closure absence removal existence influence presence impact importance effect relationship extent interpretation cost price value success relevance accuracy reliability validity difficulty use nature quality outcome scope significance role level purpose content change timing result".split(
    " ",
  ),
);
const pluralHeads = new Set(
  "effects consequences results findings details implications costs causes outcomes advantages disadvantages problems risks benefits reasons contents recommendations observations changes conclusions reactions".split(
    " ",
  ),
);
function longSubject(text: string, offer: Offer) {
  // Allow an indefinite singular study or review with the same bounded modifier as the definite subject.
  const start =
    /^(?:The|A|An|Our|Their|Its|This|These|Those) (?:recent |original |planned |unexpected |new |first |proposed |temporary |possible |long-term |overall |potential |main |final |actual |direct |sudden )?([a-z]+) of /u.exec(
      text,
    );
  if (!start || (!singularHeads.has(start[1]!) && !pluralHeads.has(start[1]!)))
    return;
  // A relative or conjunction is not part of an ordinary modifier.
  // The delivery destination remains part of the subject. Conjoined deliveries cannot match.
  const m =
    /^(?:The|A|An|Our|Their|Its|This|These|Those) (?:[a-z-]+ )?([a-z]+) of (?:(?:the|our|their|these|those|a|an|this|that|such|some|all|new|current|earlier|recent|past|previous|proposed|original|existing|relevant|necessary|other|newly|collected|local|different|two|three|four|five|both|major|public|private|external|financial|available|revised) ){0,4}(?:funds|funding|books|files|money|resources|goods|food|children|supplies|information|buildings?|equipment|figures|documents|products|measures|claims|rules|estimates|materials|decisions|findings|results|changes?|plans?|projects?|services|proposals?|applications|cases|expenses|policies|programmes?|reports|evidence|arguments|staff|regulations|records|options|charges|schools|branches|students|data|costs|training|errors|prices|details|responses|suggestions|alternatives|requests|studies) (?:(?:put forward by|between|to|in|on|for|from|by|at|during|across|with|over) (?:(?:the|our|their|these|those|both|all|different|local|two|three|four|five|rural|public|urban|last|past|next|few|recent|other|earlier|new|current|private|various|several|remote|individual|relevant|proposed) ){0,4}(?:departments|employees|accounts|users|years|schools|cities|countries|universities|services|students|regions|offices|experts|lawyers|regulations|members|hospitals|workers|methods|children|institutions|participants|rules|patients|costs|conditions|prices|tenants|organisations|organizations|markets|companies|sectors|groups|areas|villages|districts|towns|classrooms|families|standards) )?(?:still |already |now |often |usually |also |clearly )?([a-z]+)\b/du.exec(
      text,
    );
  // Only accept the new article with a known singular noun.
  if (
    m &&
    m[1] === start[1] &&
    (!/^An? /u.test(text) || singularHeads.has(m[1]!))
  )
    matchHead(m, pluralHeads.has(m[1]!), offer, "enModified");
}

// Some restrictive clauses contain their own lexical subject. Agree the
// relative's verb with *that* subject; the head outside the relative may
// have the opposite number. Keep fixed preposition and verb pairs.
function relatives(text: string, offer: Offer) {
  // The following evaluation can begin with ignores. It cannot change the subject inside which.
  const m =
    // An estimate or several estimates can be the grammatical subject inside the relative.
    /\b(on|to|upon) which (?:this|that|the|these|those|our|their|his|her|my|your) (?:(?:present|original|current|alternative|proposed|main|other|new|same|different|earlier|previous|whole|entire|two|three|recent|revised) ){0,2}(author|researcher|writer|speaker|critic|analyst|witness|reviewer|report|analysis|interpretation|conclusion|argument|study|claim|decision|proposal|policy|theory|assumption|finding|result|account|recommendation|estimate|statement|rule|law|paper|article|description|explanation|observation|reasoning|critics|authors|researchers|writers|speakers|analysts|witnesses|reviewers|reports|analyses|interpretations|conclusions|arguments|studies|claims|decisions|proposals|policies|theories|assumptions|findings|results|accounts|recommendations|estimates|statements|rules|laws|papers|articles|descriptions|explanations|observations) (?:also |now |mainly |largely |partly |entirely |primarily |still |directly )?(rests?|relies|rely|depends?|refers?)(?= (?:is|was|were|are|comes? from|ignores?|overlooks?|seems?|remains?|has|have|had|needs?|may|might|could|will|would|must|can|should|no longer|today|here|in|for|and|at) |,|$)/du.exec(
      text,
    );
  // Come from can introduce the main predicate after the relative.
  // Its number belongs to the matrix head, never to the relative verb.
  if (m && (m[1] === "to") === m[3]!.startsWith("refer")) {
    const noun = m[2]!,
      verb = m[3]!;
    const plural = noun.endsWith("s") && noun !== "analysis";
    const changed = plural ? agreement.get(verb) : singularVerb.get(verb);
    // Here the subject is inside the relative, not outside it.
    if (changed)
      offer("enInnerRelative", m.indices![3]![0], verb, changed, noun);
  }

  // A closed argument clause has an explicit subject, auxiliary and
  // participle before the matrix verb. Do not span and, or, or a comma.
  // Directly can finish the passive inside the that-clause. So can
  // a complete passive agent. Neither is the outer subject.
  // Read all these or all those as part of the embedded plural subject.
  const claim =
    /^The (assumption|idea|suggestion|possibility|claim|view|argument|belief|notion|fact|hypothesis|assertion|proposal|conclusion) that (?:each of |some of |both of |all of |one of )?(?:both |the |all |all these |all those |all the |these |those |our |their |such )(?:(?:new|recent|proposed|main|two|three|different|current|individual|relevant) ){0,2}(?:measures|questions|proposals|problems|findings|figures|results|claims|studies|policies|factors|changes|alternatives|projects|recommendations|estimates|rules|data|effects|cases|documents|applications|terms|prices) (?:can|could|may|might|should|must|will|would) (?:not |still |only |never |also )?be (?:[a-z]+ed|taken|known|seen|made|understood|met|done|shown|given|withdrawn) (?:in isolation |individually |outright |separately |immediately |in full |independently |reliably |accurately |directly |at once |easily |fairly |together )?([a-z]+)\b/du.exec(
      text,
    );
  if (claim) matchHead(claim, false, offer, "enClaimHead");
  // Require a finished passive, including its whole by-phrase. Keep
  // coordinated agents, open objects and multiple claims out of this rule.
  const agent =
    /^The (fact|claim|idea|assumption|belief|suggestion|argument|view|notion|hypothesis|assertion|conclusion) that (?:both|the|these|those|our|all|their) (?:new |recent |two |three |original |initial |final )?(?:studies|estimates|findings|figures|claims|reports|results|documents|applications|projects|recommendations|data|proposals|measures|questions) (?:were|are|have been|had been) (?:not |never |originally |also )?(?:produced|reported|published|collected|prepared|written|conducted|made|obtained|compiled|calculated|provided|reviewed|submitted|analysed|analyzed|verified|supported|confirmed|released) by (?:(?:our|their|the|another) (?:same |research |other |original |independent )?(?:team|group|author|editor|committee|company|agency|researcher|organisation|organization|department|institution)|(?:two|three|the|several|different|both) (?:independent |other |different |same )?(?:researchers|experts|authors|departments|reviewers|teams|groups|agencies|economists)) (?:still |also |now )?([a-z]+)\b/du.exec(
      text,
    );
  if (agent) matchHead(agent, false, offer, "enClaimHead");
  // The decision may belong to a singular panel or board.
  const closed =
    // Permit an introductory clause before the explicit plural head, without crossing an intervening relative clause.
    /(?:^(?:The|These|Those)|, the) (grounds|reasons|conditions|circumstances|terms|principles|arguments|facts|assumptions|findings|results|factors|criteria) (?:for|under|on|to|against|by|in) which (?:I|he|she|we|you|they|(?:the|our|their) (?:government|panel|author|committee|company|commission|council|jury|board|team|court|director|agency|bank|researchers|authors|officials|members|students|witnesses|minister)) (?:originally |later |previously |finally |initially )?(?:(?:declined|refused|failed|agreed|decided|managed|sought|tried) to (?:act|intervene|respond|comment|publish|speak|proceed|work|participate|return|leave|cooperate|negotiate|resign|appear|testify)|(?:rejected|accepted|supported|challenged|opposed|approved|made|withdrew|reviewed|announced|discussed|considered|reached) (?:this|the|our|that|their|his|her|its) (?:motion|appeal|proposal|claim|claims|terms|decision|plan|application|request|policy|agreement|case|contract|report|law|project|changes|measure|argument)) (?:still |now |also )?([a-z]+)\b/du.exec(
      text,
    );
  if (closed) matchHead(closed, true, offer, "enOuterRelative");
}
// An embedded subject can start well after the main verb. Start exactly
// at the complement boundary, never at the plural end of an of-phrase.
function subordinateSubjects(text: string, offer: Offer) {
  const counted =
    /\b(?:that|because|although|while|whether) (both|many|several|few|two|three|four|five) of (?:the|these|those|our|your|their|his|her|my) (?:(?:first|last|other|new|remaining|proposed|original|earlier|available|revised|different|current|local) )?(?:colleagues|friends|neighbours|neighbors|employees|students|plans|measures|results|projects|proposals|participants|classes|cases|reports|findings|requests|studies|teams|groups|teachers|applicants|members|children|people) (was|is|has|does)\b/du.exec(
      text,
    );
  if (counted) matchHead(counted, true, offer, "enCounted");

  // Restrict the compound to unmistakably plural heads. "The cost of
  // transport" and "the rise in energy prices" have singular subjects.
  const costs =
    /\b(?:that|because|although|while|whether) (?:the |our |their )?(?:annual |total |average |monthly |current )?(?:heating|energy|transportation|transport|production|rental|maintenance|operating|fuel|housing|travel|food|electricity|gas|construction) (costs|prices|expenses|bills|charges|fees|rates) (was|has|is|does)\b/du.exec(
      text,
    );
  if (costs) matchHead(costs, true, offer, "enHead");

  // A finite relative between two commas does not supply the subject of
  // the next verb. Exclude directives ("insisted that ... show") which
  // legitimately use a bare subjunctive even for one report.
  const relative =
    /(?:^(?:[Tt]he|[Tt]his|[Oo]ur|[Tt]hese) |\b(?:because|although|[Aa]lthough|[Bb]ecause|[Ww]hile|[Ee]ven though|(?:is|knew|knows|noted|shows|found|confirmed) that) (?:the|this|these|our|their) )(?:(?:recent|new|earlier|last|original|first|latest) )?(report|survey|trial|study|analysis|experiment|proposal|review|estimate|investigation|poll|reports|surveys|trials|studies|analyses|experiments|proposals|reviews|estimates|investigations|polls), which (?:was|were) (?:first |originally |recently )?(?:conducted|carried out|presented|released|published|completed|commissioned|prepared|revised|updated|submitted|launched)(?: [\p{L}\d'-]+){0,7}, (?:also |still |now )?(suggests?|shows?|indicates?|confirms?|reveals?|demonstrates?) (?=that |an? |the |no |some |fewer |more |both )/du.exec(
      text,
    );
  if (relative) {
    const head = relative[1]!,
      word = relative[2]!;
    const many =
      /^(?:reports|surveys|trials|studies|analyses|experiments|proposals|reviews|estimates|investigations|polls)$/u.test(
        head,
      );
    // A recommendation can start with “is that” and require a bare
    // subjunctive. Do not infer the indicative from that frame alone.
    if (
      (!many && relative[0].startsWith("is that ")) ||
      (many && !relative[0].includes(", which were ")) ||
      (!many && !relative[0].includes(", which was "))
    )
      return;
    if (word.endsWith("s") === many)
      offer(
        "enRelativeSubject",
        relative.indices![2]![0],
        word,
        many ? word.slice(0, -1) : word + "s",
        head,
      );
  }
  // An explicit plural after fewer licenses agreement. Do not treat
  // "less than one" or an amount of money as a counted plural.
  // Count events such as cancellations and reservations just like appointments.
  const fewer =
    /(?:^| )(?:[Tt]here) (is|was) (fewer (?:cancellations|bookings|reservations|appointments|orders|people|students|participants|complaints|delays|visits|applications|errors|accidents|cases|requests|opportunities|problems|jobs|places|options|vehicles|trains|buses|cars))(?=$| |,)/du.exec(
      text,
    );
  if (fewer)
    offer(
      "enThere",
      fewer.indices![1]![0],
      fewer[1]!,
      fewer[1] === "is" ? "are" : "were",
      fewer[2],
    );
}

// Check agreement only after a complete relative or a recognised complement.
// "A number of" means several. "The number of" refers to one total. Restrict
// the latter to a count changing, rather than a verb inside the who-clause.
// Match a complete question as subject, avoiding lists and a plural
// complement like “What they need are more buses”.
function questionSubjects(text: string, offer: Offer) {
  const subject =
    // A missing fact can be expressed by a single that clause, as well as an embedded question.
    /^(What (?:I|he|she|we|you|they|(?:the|our|their) (?:committee|panel|author|authors|team|researchers|experts|witness|witnesses|report|analysis|study|article|board|minister|speaker|reviewers|organisers|organizers|editors|officials)) (?:(?:(?:has|have|had) )?failed to|(?:did|does|do) not|never managed to|cannot|could not|still needs? to) (?:explain|clarify|show|establish|determine|understand|address|mention|describe|specify|demonstrate|say|tell us|know)) (are|were) (?:why|how|whether|when|where|that) [^,;:]{2,130}$/du.exec(
      text,
    );
  // Two coordinated questions can be intended as two separate answers.
  if (
    subject &&
    !/\b(?:and|or) (?:why|how|whether|when|where|what|who)\b/u.test(text)
  )
    offer(
      "enClauseSubject",
      subject.indices![2]![0],
      subject[2]!,
      subject[2] === "are" ? "is" : "was",
      subject[1],
    );
  // One finite prediction is the subject of depends/remains. Excluding
  // coordinated conditions keeps a legitimate plural verb intact.
  const prediction =
    // Funding can be the subject of the inner prediction. The outer subject is the whole question.
    /^(Whether (?:he|she|we|you|they|it|this|that|(?:the|these|those|our|their|his|her) (?:new |current |proposed |additional )?(?:plan|plans|funding|budget|grant|grants|rule|rules|policy|policies|measure|measures|proposal|proposals|strategy|approach|system|programme|results|changes|reforms|findings|students|team|parties)) (?:will|can|could|would) (?:still |actually |ever |really |eventually )?(?:continue to )?(?:work|succeed|apply|agree|survive|help|return|last|improve|be (?:enough|successful|effective|possible|sufficient|feasible|adopted|approved|implemented|accepted))) (depend(?= (?:on|upon) )|remain(?= (?:unclear|uncertain|unknown|open|in doubt|to be seen)\b))/du.exec(
      text,
    );
  if (prediction)
    offer(
      "enClauseSubject",
      prediction.indices![2]![0],
      prediction[2]!,
      prediction[2] + "s",
      prediction[1],
    );
  // A stated implication is indicative here. Mandative verbs, e.g.
  // “demand that”, allow a subjunctive and are deliberately excluded.
  const quality =
    /\b(?:means?|shows?|suggests?|implies|imply|proves?|demonstrates?|indicates?) that the (quality) of (?:care|life|service|education|instruction|teaching|healthcare|training|work|research|evidence|the data) (have) (?:already |also |actually |significantly |not |never |recently |finally )?(?:improved|changed|declined|suffered|fallen|increased|risen|deteriorated|remained|decreased)\b/du.exec(
      text,
    );
  if (quality) matchHead(quality, false, offer, "enHead");
}

function argumentHeads(text: string, offer: Offer) {
  // A single item is the head. Exclude relative clauses like "one of
  // the students who have ..." and an additional coordinated subject.
  const part =
    /(?:^One|\b(?:that|because|if|although|whether|when) one) of (?:the|these|those|our|my|your|his|their|her) (?:new |old |original |first |last |other )?(?:[a-z]{3,}s|children|people|men|women) (have|were|are) (?=(?:(?:just|not|recently|already|never|also|previously|still|finally|only|now) ){0,3}(?:[a-z]+ed|gone|broken|taken|fallen|written|known|chosen|been|sold|left|arrived|missing|open|available|ready|late|absent)\b)/du.exec(
      text,
    );
  if (part)
    offer(
      "enOneMember",
      part.indices![1]![0],
      part[1]!,
      singularVerb.get(part[1]!)!,
      "one",
    );

  // A relative can itself have a singular subject. Recover the head
  // immediately before on which, after the relative's complete predicate.
  const basis =
    // Plural projections can be based on a single body of information.
    /(?:^The |, the |\b(?:that|because|although|whereas|since) the )(evidence|information|reports|sources|passages|findings|observations|documents|records|studies|claims|calculations|estimates|assumptions|figures|arguments|results) on which (?:(?:the|this|that|our|their|his|her) (?:recommendation|conclusion|claim|idea|argument|proposal|policy|theory|assumption|estimate|decision|model|analysis|hypothesis|report|author|writer|critic|study) (?:rests|relies|depends|is based)|(?:(?:the|these|our|those) )?(?:both |all |several |many |most )?(?:authors|critics|researchers|experts|recommendations|assumptions|claims|calculations|studies|conclusions|reports|estimates|projections|forecasts|assessments|arguments|models) (?:rest|rely|depend|are based)) (have|has|is|are|was|were)(?= (?:(?:never|recently|originally|not|already|since|just|only|finally|previously|still) ){0,3}(?:been |[a-z]+ed\b|written\b|made\b|used\b|available\b|known\b|clear\b))/du.exec(
      text,
    );
  if (basis) {
    const mass = /^(?:information|evidence)$/u.test(basis[1]!);
    const verb = basis[2]!,
      corrected = (mass ? singularVerb : agreement).get(verb);
    if (corrected)
      offer(
        mass ? "enHead" : "enOuterRelative",
        basis.indices![2]![0],
        verb,
        corrected,
        basis[1],
      );
  }
  // The number of the subject inside a complete that clause cannot
  // control the outside verb. Do not span an unfinished or coordinated clause.
  const assertion =
    /^The (claim|argument|assumption|view|idea|belief|hypothesis|conclusion|assertion|notion|suggestion) that (?:the|these|our|those|their|both) (?:two |three |recent |new |proposed |main )?(?:effects|findings|results|figures|claims|estimates|changes|measures|reports|proposals|studies|policies|groups|factors|variables) (?:are|were) (?:not |entirely |completely |largely |generally |mutually |equally )?(?:independent|effective|valid|consistent|necessary|reliable|accurate|sufficient|incorrect|correct|related|different|identical|comparable|significant|unrelated|equivalent) (remain|seem|appear) (?:largely |entirely |as yet )?(?:unproven|untested|unsubstantiated|unverified|unconfirmed|unsupported|unclear|uncertain|plausible|doubtful|unlikely|questionable|open|controversial|valid)\b/du.exec(
      text,
    );
  if (assertion)
    offer(
      "enClaimHead",
      assertion.indices![2]![0],
      assertion[2]!,
      assertion[2] + "s",
      assertion[1],
    );

  const total =
    /(?:^The |, the |\b(?:although|because|while|whereas|since) the )(number) of (?:readers|participants|students|visitors|workers|pupils|guests|patients|people|customers|residents|volunteers|applicants|members|respondents|voters) who (?:applied|registered|enrolled|joined|attended|stayed|responded|requested|asked for|signed up|withdrew|returned|completed)(?: online| overnight| early| late| again| (?:the|a|an) (?:first |second |last |new )?(?:course|programme|program|group|event|class|session|ticket|meeting|workshop|survey|refund|interview|form|questionnaire))? (have) (?:now |since |already |recently )?(?:doubled|risen|increased|fallen|decreased|declined|grown|changed|dropped|tripled|remained|halved)\b/du.exec(
      text,
    );
  if (total)
    offer("enNumberSubject", total.indices![2]![0], "have", "has", total[1]);
  // Never take a plural object of of/except as the main subject.
  const people =
    /(?:^|^(?:Since|Because|Although|While|As|After) )([Tt]hose) who (?:withdrew|applied|registered|enrolled|joined|responded|participated|attended|stayed|left|voted|declined|refused|qualified|agreed|returned) (?:early |late |first |online )?(was|is) (?:not |never |also |later |then )?(?:contacted|invited|consulted|interviewed|informed|asked|included|excluded|allowed|told|given|offered|selected|eligible|notified|counted)\b/du.exec(
      text,
    );
  if (people) matchHead(people, true, offer, "enHead");
  // Match the inside and outside of an extent clause separately. Do not
  // cross a conjunction or assume the plural findings control both verbs.
  const scope =
    // The possessor and geographic scope belong to the inner clause. They cannot change the number of degree or extent.
    /^The (extent|degree) to which (?:these|the|our|those|their|his|her|its|my|your) (?:results|findings|estimates|observations|conclusions|rules|measures|claims|recommendations) (?:apply|extend|relate|can be applied|can be extended|can be generali[sz]ed)(?: to (?:the )?(?:(?:older|younger|rural|remote|urban|local|other|different|larger|smaller|similar|new|wider|general|adult|vulnerable) ){0,2}(?:adults|pupils|groups|areas|people|patients|populations?|regions|countries|children|schools|students|communities|circumstances|cases|settings))?(?:, (?:however|therefore|in contrast),)? (?:still |largely |also )?(remain|depend|seem|appear|have|are|were)\b/du.exec(
      text,
    );
  if (scope) matchHead(scope, false, offer, "enHead");
  const embedded =
    /\b(?:extent|degree) to which (?:a|the|this) (loss|shortage|lack|reduction|change|increase|rise|decline|fall|absence) (?:of|in) (?:funding|staff|resources|personnel|support|costs|demand|supply|income|prices|time|evidence|training|data|funds) (affect|involve|require|reflect|cause) (?:the|our|their|these|this|those|a|an)\b/du.exec(
      text,
    );
  if (embedded)
    offer(
      "enHead",
      embedded.indices![2]![0],
      embedded[2]!,
      embedded[2] + "s",
      embedded[1],
    );
  // Whether can also introduce a formal subjunctive. Restrict this hint to
  // a complete statement about evidence whose end is an explicit assessment.
  const finding =
    /^Whether (?:this|that|the|our) (result|finding|rule|principle|reasoning|conclusion|claim|estimate|assumption|model|argument|approach) (apply|hold|work|extend) (?:elsewhere|more generally|in general|in practice|(?:in|for|to|across|under) (?:the |other |different |similar |older |younger |all ){0,2}(?:regions|populations|areas|people|adults|children|groups|settings|countries|schools|cases|conditions|circumstances|situations|patients|students)) (?:remains|is|seems) (?:still |largely )?(?:unclear|uncertain|unknown|debatable|open|questionable|disputed)\b/du.exec(
      text,
    );
  if (finding) {
    const verb = finding[2]!;
    offer(
      "enHead",
      finding.indices![2]![0],
      verb,
      verb === "apply" ? "applies" : verb + "s",
      finding[1],
    );
  }
  // A contrast or a new main clause must introduce the plural head itself.
  const tradeoff =
    // An opinion frame or time horizon leaves the plural head intact.
    /(?:^The |^In (?:my|our) (?:opinion|view), the |\b(?:because|although|whether|while|whereas|think|believe|argue|suggest|that) (?:the|their|our|its) )(?:likely |possible |potential |long-term |short-term )?(benefits|risks|costs|advantages|disadvantages|gains|savings|drawbacks|losses) (outweighs|exceeds) (?:the|these|those|any|all|our|their|its)\b/du.exec(
      text,
    );
  if (tradeoff)
    offer(
      "enHead",
      tradeoff.indices![2]![0],
      tradeoff[2]!,
      tradeoff[2]!.slice(0, -1),
      tradeoff[1],
    );
  // Attention is uncountable here. Do not generalise little to a list.
  const focus =
    /^(?:Little|Very little|Too little|Insufficient|Much|More|Less|No) (attention) (have|were|are) (?:ever |yet |so far |actually |already )?(?:been )?(?:paid|given|devoted|directed) to\b/du.exec(
      text,
    );
  // Paid and given are irregular. Check the auxiliary and the entire passive before suggesting a form.
  if (focus) {
    const verb = focus[2]!;
    if ((verb === "have") !== focus[0].includes(" been ")) return;
    offer(
      "enHead",
      focus.indices![2]![0],
      verb,
      singularVerb.get(verb)!,
      focus[1],
    );
  }
}

export function englishSubjects(text: string, offer: Offer) {
  // Check heads separated by a finite clause without rewriting the modifier.
  questionSubjects(text, offer);
  argumentHeads(text, offer);
  // Retain original spans even when the subject starts inside a report.
  subordinateSubjects(text, offer);
  quantities(text, offer);
  longSubject(text, offer);
  relatives(text, offer);
}

// German compound heads have their own number. Once the subject
// is closed, match a known finite plural form to its singular head.
// German V2 allows an object in first position. A bare plural verb is
// insufficient: "Die Veröffentlichung der Daten haben wir verhindert."
// Require an intransitive result, reflexive change or a known complement.
function singularPredicate(verb: string, tail: string) {
  // A finite modal with a passive complement and no additional subject.
  if (
    /^(?:können|müssen|sollen|dürfen)$/u.test(verb) &&
    /^ (?:(?:derzeit|heute|noch|nicht|kaum|bereits|erst|später|bisher|weiterhin|eindeutig|vollständig|abschließend|sorgfältig|ausführlich) )*(?:beantwortet|geklärt|geprüft|diskutiert|entschieden|untersucht|beurteilt|bestätigt|widerlegt|begründet|erklärt|veröffentlicht|dokumentiert|abgeschlossen|überarbeitet) werden(?=$|,)/u.test(
      tail,
    )
  )
    return (
      {
        können: "kann",
        müssen: "muss",
        sollen: "soll",
        dürfen: "darf",
      } as Record<string, string>
    )[verb];
  if (verb === "haben") {
    if (
      /^ sich (?:[\p{L}-]+ ){0,7}(?:verdoppelt|halbiert|verdreifacht|vervielfacht|erhöht|verringert|geändert|verändert|verbessert|verschlechtert|reduziert|stabilisiert|entwickelt|bewährt)(?=$|,)/u.test(
        tail,
      )
    )
      return "hat";
    return;
  }
  if (
    verb === "erfordern" ||
    verb === "verlangen" ||
    verb === "setzen" ||
    verb === "brauchen"
  ) {
    // Include a clearly accusative object after the genitive modifier.
    // The effort is not a second subject. Keep e.g. “haben wir” outside.
    const expense =
      /^ (?:einen )?(?:erheblichen|zusätzlichen|enormen|großen|beträchtlichen|zeitlichen|finanziellen|hohen|geringen|größeren) Aufwand(?= |$|,)/u.test(
        tail,
      );
    if (
      !expense &&
      // Mittel can be the plural object of erfordert. It is not the subject.
      !/^ (?:(?:viel|mehr|höchste|größere|besondere|erhöhte|große|zusätzliche|erhebliche|sorgfältige|genaue|großes|gegenseitiges|weniger|mehrere|fachliche|ein|eine|hohes|hohe|besonders|sehr|auch|noch|daher|oft|immer|unbedingt|vor allem) ){0,4}(?:Vertrauen|Zeit|Aufwand|Mittel|Sorgfalt|Arbeit|Geduld|Erfahrung|Mut|Kraft|Verantwortung|Aufmerksamkeit|Geld|Kompetenz|Rücksicht|Planung|Kontrolle|Ressourcen|Abstimmung|Einsatz|Vorsicht|Fachwissen|Präzision|Kenntnisse|Vorkenntnisse|Prüfung|Auseinandersetzung|Mühe|Verständnis)(?= |$|,)/u.test(
        tail,
      )
    )
      return;
    if (verb === "setzen" && !/ voraus$/u.test(tail)) return;
    return verb === "erfordern"
      ? "erfordert"
      : verb === "setzen"
        ? "setzt"
        : verb === "verlangen"
          ? "verlangt"
          : "braucht";
  }
  const finite = new Map([
    ["sind", "ist"],
    ["waren", "war"],
    ["werden", "wird"],
    ["wurden", "wurde"],
    ["bleiben", "bleibt"],
    ["scheinen", "scheint"],
  ]).get(verb);
  // A plural noun phrase after sein can itself control agreement.
  if (
    finite &&
    // Keep short accounting periods attached to an explicit singular trend.
    /^ (?:(?:für (?:viele|die|alle|einige|unsere) (?:Menschen|Leute|Studierende|Gruppen|Familien|Teilnehmer|Beteiligten)|im (?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Vorjahr|Vergleich|(?:letzten |ersten |zweiten |vergangenen |laufenden )?(?:Quartal|Monat|Jahr|Halbjahr))|seitdem|erst|lange|dabei|noch|immer|wohl|weiter|weiterhin|zuletzt|bisher|vorerst|zunächst|völlig|besonders|deutlich|stark|bislang|bald|endlich|auch|sehr|nun|offensichtlich|zunehmend|relativ|kaum|fast|umstritten|allerdings|leider|nach wie vor|später|häufig|unverändert|zum Teil) ){0,5}(?:offen|ungeklärt|unbeantwortet|umstritten|schwierig|unbekannt|bekannt|entscheidend|gesunken|gestiegen|gescheitert|gestört|notwendig|geklärt|deutlich|klar|unklar|gering|hoch|niedrig|unverändert|gestoppt|eingeschränkt|begrenzt|wichtig|problematisch|unterschätzt|unmöglich|kompliziert|möglich|umgesetzt|verschoben|abgeschlossen|beendet|erforderlich|verzögert|kritisiert)(?= |,|$)/u.test(
      tail,
    )
  )
    return finite;
}
export function germanSubjects(text: string, offer: Offer) {
  // Recognise real genitive plurals or an explicit prepositional object.
  // A second subject or an unfinished relative clause breaks the match.
  const head =
    // An attributive genitive like neuer Regeln can also follow a singular head without der.
    /^(?:Die|Der|Das) (?:[a-zäöüß-]+e )?(Zahl|Anzahl|Summe|Höhe|Mehrwert|Mehrbedarf|Umsetzung|Analyse|Prüfung|Grundlage|Qualität|Relevanz|Bedeutung|Verfügbarkeit|Auswertung|Überprüfung|Einführung|Verteilung|Entwicklung|Veröffentlichung|Ergebnis|Tragweite|Ausmaß|Anteil|Rückgang|Anstieg|Verlauf|Einfluss|Umfang|Wert|Inhalt|Vergleich|Erfolg|Zugang|Umgang|Zusammenhang|Bedarf|Interesse|Teilnahme|Schutz|Nachfrage|Bezug|Abhängigkeit|Wirkung|Auswirkung|Diskussion|Kritik|Entscheidung) (?:der|neuer|weiterer|zusätzlicher|bestehender|geplanter|(?:mit|zu|von|an|für|nach|auf|über)(?: (?:den|diesen|solchen|allen|die|diese|vielen|unseren|verschiedenen|beiden|mehreren|neuen|zahlreichen))?) (?:(?:[a-zäöüß-]+en|neu|vorher|zuletzt|bereits|damals|früher|bislang|bisher|dort|kürzlich|bald|inzwischen) ){0,3}(?:[A-ZÄÖÜ][a-zäöüß-]+(?:e|en|er|n|s)) ([a-zäöüß]+)(?= |$)/du.exec(
      text,
    );
  const clause =
    // A fact or observation can introduce an entire clause before its own verb.
    /^(?:Die|Diese) (Frage|Tatsache|Feststellung|Behauptung|Annahme|Überlegung|Aussage|Vermutung|Hoffnung|Möglichkeit|Entscheidung|Vorstellung|Forderung|Erklärung|These), (?:ob|wie|warum|inwiefern|inwieweit|weshalb|wann|dass|wo|wodurch|wieso) (?:diese|die|solche|alle|beide|unsere|jene|einzelne|einige|sämtliche|mehrere|verschiedene) (?:[a-zäöüß-]+e[nr]? ){0,2}\p{Lu}[\p{L}-]+ (?:[\p{L}-]+ ){0,7}(?:sind|waren|werden|bleiben|wurden|haben|hatten|können|sollen|würden|müssen|lassen|dürfen|beruhen|ablehnen|bestehen|stammen|vorliegen|fehlen|übereinstimmen|ist|war|kann|wird|wurde|soll|muss|hat), ([a-zäöüß]+)(?= |$)/du.exec(
      text,
    );
  const m = head ?? clause;
  if (!m) return;
  const tail = text.slice(m.indices![2]![1]);
  // A definite statement with an accusative pronoun or the fixed
  // expression Fragen aufwerfen is the subject, not a fronted object.
  if (
    clause &&
    ((m[2] === "werfen" &&
      /^ (?:weitere |neue |viele |wichtige |mehrere |zahlreiche )?Fragen auf(?=$|,)/u.test(
        tail,
      )) ||
      (m[2] === "haben" &&
        /^ (?:uns|mich|dich|ihn|euch) (?:sehr |wirklich |etwas |kaum |nicht |alle |damals )?(?:überrascht|erstaunt|enttäuscht|beunruhigt|verunsichert|überzeugt|geärgert|verwundert|bestätigt)(?=$|,)/u.test(
          tail,
        )))
  ) {
    offer(
      "deTopicHead",
      m.indices![2]![0],
      m[2]!,
      m[2] === "werfen" ? "wirft" : "hat",
      m[1],
    );
    return;
  }
  const verb = singularPredicate(m[2]!, tail);
  // A finite clause and a prepositional phrase require different
  // examples. Keep the existing genitive example for die Zahl der ...
  if (verb) {
    const lesson = clause
      ? "deTopicHead"
      : / (?:mit|zu|von|an|für|nach|auf|über) /u.test(m[0])
        ? "deModifiedHead"
        : "deHead";
    offer(lesson, m.indices![2]![0], m[2]!, verb, m[1]);
  }
}
