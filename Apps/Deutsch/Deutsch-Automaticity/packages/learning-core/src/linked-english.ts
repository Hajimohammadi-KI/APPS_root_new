// Read linked English phrases in the original sentence. Rules can propose
// several disjoint edits, but none may use a model's rewritten text as input.
import type { Offer } from "./advanced-writing";
// Everyday applications and accounts use the same anchored evidence.
import { englishWritingFrames } from "./english-writing-frames";

const words = (s: string) => new Set(s.split(" "));
// Never pluralize an arbitrary noun-like spelling. These are countable in
// the selected frames; unmarked plurals and quantity units are left alone.
const countable = words(
  "attachment bike adult brother sister applicant application approach area argument article assessment assignment author bag benefit bicycle book bottle box boy bus candidate car case change chapter child choice class colleague comment computer concept condition consequence course country customer day decision difference difficulty doctor document dog effect email employee error event example exercise experiment explanation factor file finding flaw flight form friend girl goal group guest hour hotel idea interview invitation issue job language lesson letter month night manager meeting message method minute mistake model moment neighbour neighbor opportunity option page paper paragraph participant passenger person photo place plan point policy problem product project proposal question reason recommendation reply report request researcher result review room rule sentence service shop solution source station story student study subject suggestion system task teacher test ticket train trip visitor way week window worker writer year address",
);
const irregular = new Map([
  ["child", "children"],
  ["wife", "wives"],
  ["person", "people"],
]);
function pluralOf(noun: string) {
  return (
    irregular.get(noun) ??
    (/[^aeiou]y$/u.test(noun)
      ? noun.slice(0, -1) + "ies"
      : noun + (/(?:s|sh|ch|x|z)$/u.test(noun) ? "es" : "s"))
  );
}
const countEnd =
  /^(?:$|[,;:]| +(?:and|or|but|that|who|which|about|as|at|before|after|by|each|every|for|from|if|in|into|of|on|over|per|since|than|this|last|to|until|with|without|yesterday|today|tomorrow|ago|later|earlier|because|when|while|although|a|an|are|were|have|can|will|would|must|might|should)\b)/u;
function countedGroups(s: string, offer: Offer) {
  for (const m of s.matchAll(
    /\b([Tt]wo|[Tt]hree|[Ff]our|[Ff]ive|[Ss]ix|[Ss]even|[Ee]ight|[Nn]ine|[Tt]en|[Ss]everal|[Mm]any|[Bb]oth|[Aa] few|[2-9]|[1-9]\d{1,2}) +(?:(?:new|short|long|key|important|critical|technical|different|similar|main|independent|recent|other|additional|small|large|major|separate|previous|possible|simple|original|serious|local|international|young|written|basic|useful|practical|interesting|free|public|private|available|further|specific|distinct|alternative|personal|scientific|successful|real|complex) +){0,2}([a-z]+)\b/dgu,
  )) {
    const [at, end] = m.indices![2]!,
      head = m[2]!,
      after = s.slice(end);
    // "Three report to the director" and "I saw three report for work"
    // count people. Ambiguous noun/verb pairs need a preceding object frame.
    if (
      /^(?:report|request|document|reason|work|address|study|test|review|claim|plan|project|result|change|approach|train|book|present|question|answer|reply|offer|visit|interview|form|group|order|place|point|pass|issue|trip|cause|measure|research|subject|use|leave|move|show|act|drop|file|promise|record|cover|call|try|play|rule|task|view|note|meet|apply)$/u.test(
        head,
      ) &&
      !/\b(?:address|addressed|bought|sent|wrote|published|submitted|reviewed|received|booked|read|seen|examined|completed|prepared|proposed|found|suggests?|includes?|requires?|need|needs|answered|conducted|discussed|paid for|within|from|with|about|to|of (?:these|those|the|our|their)|received (?:[a-z]+ ){1,4}and|published (?:[a-z]+ ){1,4}and|wrote (?:[a-z]+ ){1,4}and|sent (?:[a-z]+ ){1,4}and) $/iu.test(
        s.slice(0, m.index),
      ) &&
      !/^ +(that|which)\b/u.test(after)
    )
      continue;
    if (
      !countable.has(head) ||
      // Restrict family nouns to a counted object. A following company
      // or city can instead be the head of "two sister companies".
      (/^(?:sister|brother)$/u.test(head) &&
        !/\b(?:has|have|had|got|with) +$/iu.test(s.slice(0, m.index))) ||
      /[\d.,/-]$/u.test(s.slice(0, m.index)) ||
      /^ +(?:old|long|period|plan|course|year|term|program|programme|high|wide|later than expected by)\b/u.test(
        after,
      )
    )
      continue;
    // A determiner or noun can still modify another noun. A following
    // independent clause is handled separately, after its boundary is known.
    // "The benefit of these two approaches is ..." has a singular outer
    // head and an independently plural object of of.
    const embedded =
      /\b(?:advantage|disadvantage|benefit|cost|effect|impact|purpose|goal|quality|value|result|importance|difference|combination|use) of (?:these|those|the|our|their) $/iu.test(
        s.slice(0, m.index),
      ) && /^ (?:is|was|has)\b/u.test(after);
    if (
      !embedded &&
      !countEnd.test(after) &&
      !(
        /^(?:Although|Even though|Though|While|Because|When) /u.test(s) &&
        /^ (?:he|she|it|I|we|they) [a-z]+/u.test(after)
      )
    )
      continue;
    // A singular noun can name a document section or be a participle in a
    // reduced relative. A bare time immediately after a number may be a label.
    if (
      /(?:\b(?:number|grade|level|part|chapter|section|figure|table|room|page|version|route|line|class|flight|bus|model|type|size|step|unit|platform|gate|at|between)|[.#:/]) $/iu.test(
        s.slice(0, m.index),
      ) &&
      /^\d/u.test(m[1]!)
    )
      continue;
    offer("enCountHead", at, head, pluralOf(head), m[1]);
    // The relative pronoun itself must be the subject. Preserve an
    // intervening noun subject (two reports that the director has signed).
    const relative =
      /^ +(that|who|which) +(is|was|has) +(?=(?:often |sometimes |usually |frequently |already |recently |still )?(?:[a-z]+ed|easy|hard|useful|ready|available|important|needed|missing|difficult|clear|relevant|new|possible|been|done|made|seen|given)\b)/du.exec(
        after,
      );
    if (relative) {
      const verb = relative[2]!;
      offer(
        "enRelativeNumber",
        end + relative.indices![2]![0],
        verb,
        verb === "is" ? "are" : verb === "was" ? "were" : "have",
        pluralOf(head),
      );
    }
  }
}

// Match only auxiliaries with an identified subject. Do not mistake can,
// will or a month name for a modal preceding the name of a product.
const baseForms = new Map<string, string>();
for (const base of words(
  // Keep the correct inflected verbs even after an earlier agreement fix.
  "earn enable encourage explore identify increase insist promote protect respect review save sit spend stay travel wait accept address affect agree allow analyse analyze appear apply arrive ask begin believe bring call cause change check choose close collect compare complete confirm consider contain continue contribute control contradict cost create decide decline deliver demonstrate depend describe develop differ discuss draw drive eat enjoy enter establish evaluate explain express fail fall feel find finish focus follow forget give go grow happen help illustrate improve include increase indicate influence inform involve keep know learn leave like listen live look love make meet mention move need offer open pay persist plan play prefer prepare present prevent produce provide publish reach receive recognise recognize recommend reduce reflect remain rest remove report represent require respond return reveal review rise run say see seem sell send serve share show solve speak start stay study submit succeed suggest support take teach tell think try understand use visit wait walk want watch win work write",
)) {
  baseForms.set(pluralOf(base), base);
}
baseForms.delete("gos");
baseForms.set("goes", "go");
baseForms.set("does", "do");
baseForms.set("has", "have");
function verbChains(s: string, offer: Offer) {
  for (const m of s.matchAll(
    /\b(?:I|[Yy]ou|[Hh]e|[Ss]he|[Ii]t|[Ww]e|[Tt]hey|(?:[Tt]he|[Aa]|[Aa]n|[Tt]his|[Tt]hese|[Oo]ur|[Mm]y|[Tt]heir|[Yy]our) (?:[a-z]+ ){0,2}(?:reports?|results?|findings?|proposals?|authors?|managers?|polic(?:y|ies)|researchers?|students?|friends?|effects?|decisions?|system|team|company)) +(can|could|may|might|must|should|would|will|shall|cannot|can['’]t|couldn['’]t|shouldn['’]t|wouldn['’]t|won['’]t) +(?:(?:also|never|not|still|only|probably|even|actually|always|usually|sometimes|often|easily) +){0,2}([a-z]+)\b/dgu,
  )) {
    const word = m[2]!,
      base = baseForms.get(word);
    if (base) offer("enAfterModal", m.indices![2]![0], word, base, m[1]);
  }
  // In negative do constructions agreement and the complement are separate
  // obligations, including when both the auxiliary and the verb are wrong.
  for (const m of s.matchAll(
    /(?:^|[,;] +|\b(?:but|when|because|although|if|and|while) +)((?:[Hh]e|[Ss]he|[Ii]t|(?:[Mm]y|[Oo]ur|[Yy]our|[Tt]he|[Hh]is|[Hh]er|[Tt]heir) (?:best |new |old |younger |older )?(?:friend|neighbour|neighbor|teacher|brother|sister|mother|father|colleague|manager|partner|client|student|doctor|son|daughter|supervisor))) +(do(?:n['’]t)?|does(?:n['’]t)?) +(?:not +)?([a-z]+)\b/dgu,
  )) {
    // In "my brother and my sister" the second name shares the plural verb.
    if (
      m[0].startsWith("and ") &&
      !/\b(?:is|are|has|have|was|were|can|did|does|do|had)\b[^,;]*$/u.test(
        s.slice(0, m.index),
      )
    )
      continue;
    const act = m[3]!,
      base = baseForms.get(act),
      aux = m[2]!;
    if (
      !base &&
      !baseForms.has(pluralOf(act)) &&
      !/^(?:be|have|go|do)$/u.test(act)
    )
      continue;
    if (aux.startsWith("do") && !aux.startsWith("does"))
      offer("enHead", m.indices![2]![0], aux, "does" + aux.slice(2), m[1]);
    // In affirmative do + noun, "does reports" describes a task.
    // Change the following word only for an unambiguous negative auxiliary.
    if (base && (/n['’]t$/u.test(aux) || /\bnot +/u.test(m[0])))
      offer("enBase", m.indices![3]![0], act, base, aux);
  }
}

// A lexical preposition identifies the role, while the determiner and the
// limited object close the phrase before a transfer of the recipient.
function argumentGroups(s: string, offer: Offer) {
  // "On learning that ..." is temporal. Require a present statement and
  // an explicit subject of study rather than changing the author's time.
  for (const m of s.matchAll(
    /\b(?:am|are|is) +(?:very |really |particularly |also |especially |more |still )?interested +(on|at|for) +(?=(?:learning|studying|teaching|speaking|improving) +(?:English|German|Italian|Spanish|Russian|French|Arabic|Persian|Dutch|Chinese|Japanese|Korean|Portuguese|mathematics|history|biology|physics|chemistry|programming|French|computer science)(?=$|[,;]| +(?:and|at|but|because|so|as|to|with|for)\b))/dgu,
  ))
    offer("enInterestedIn", m.indices![1]![0], m[1]!, "in");
  for (const m of s.matchAll(
    /\b(?:explain|explains|explained|explaining) +((me|us|him|her|them|you) +((?:the|a|an|this|that|these|those|my|his|our|their|your) (?:new |old |main |actual |whole |real )?(?:problem|decision|process|procedure|concept|situation|reason|policy|solution|answer|difference|rule|task|method|issue|result|plan|exercise|theory|example|argument|change|requirement|principle|system|mistake|error|idea|timetable|meaning|rule|detail)s?))(?=$|,| (?:and|but|because|before|after|in|at|during|again|yesterday|today|last|clearly)\b)/dgu,
  ))
    offer("enExplainTo", m.indices![1]![0], m[1]!, m[3] + " to " + m[2]);
  // Avoid specialist senses such as legal informations or bank advices.
  if (
    /\b(?:legal|court|prosecutor|indictment|criminal|bank|banking|credit|debit|payment|shipping|remittance|trade|merchant|counsel|invoice|financial|tax|shipment|formal|charges?)\b/iu.test(
      s,
    )
  )
    return;
  for (const m of s.matchAll(
    /(?:^|[;,] +|\b(?:but|and|because|although|that|while) +)(?:[Tt]he|[Yy]our|[Tt]heir|[Hh]is|[Hh]er|[Oo]ur|[Mm]y|[Ss]ome) +(informations|advices|feedbacks|equipments|homeworks|furnitures|luggages) +(are|were|have|is|was|has) +(?=(?:very |really |quite |extremely |too |not |still |also )?(?:helpful|useful|important|clear|unclear|correct|incorrect|wrong|accurate|reliable|confusing|valuable|interesting|relevant|bad|good|essential|available|difficult|heavy|expensive|cheap|easy|necessary|new|old|been|arrived)\b)/dgu,
  )) {
    const head = m[1]!.slice(0, -1),
      v = m[2]!;
    // The mass noun and its copula share one number feature. Preserve spacing.
    const form = (
      { are: "is", were: "was", have: "has" } as Record<string, string>
    )[v];
    const [start, end] = m.indices![1]!,
      [from, to] = m.indices![2]!;
    offer(
      "enMassPair",
      start,
      s.slice(start, to),
      head + s.slice(end, from) + (form ?? v),
      head,
    );
  }
}

// Resolve local number from a closed argument slot. "the director and the
// manager" is a single compound subject, not two independent finite clauses.
const singleSubjects = words(
  "friend manager director author student researcher worker employee company colleague teacher expert customer parent sister brother doctor child applicant passenger editor speaker learner visitor partner supervisor school library station office business book report test survey paper system course model plan result policy summary study train method procedure product project approach decision change rule proposal article measure argument concept finding service source problem effect risk question letter claim theory interview statement meeting wife husband sample participant reason",
);
// Wife and child have non-regular plural forms.
const pluralSubjects = new Set([...singleSubjects].map(pluralOf));
const predicates = words(
  "apply affect address include seem concern discuss contain cover depend describe explain focus highlight improve illustrate influence indicate insist involve lack matter occur offer persist present prevent propose provide raise reduce reflect remain require result reveal show suggest support tend vary work help enjoy keep consider benefit agree live open close contradict need relate suffer belong contribute continue play find allow receive start report produce meet rest",
);
function numbered(verb: string, plural: boolean) {
  const map: Record<string, string> = plural
    ? { is: "are", was: "were", has: "have", does: "do" }
    : { are: "is", were: "was", have: "has", do: "does" };
  if (Object.hasOwn(map, verb)) return map[verb];
  if (plural) {
    const base = baseForms.get(verb);
    if (base && predicates.has(base)) return base;
  } else if (predicates.has(verb)) return pluralOf(verb);
  return;
}
const tail =
  /^(?:$|[,;]| +(?:that|on|to|of|for|against|in|by|at|from|with|than|as|an?|the|our|my|his|her|your|its|their|this|these|several|some|many|all|both|new|more|much|less|one|two|three|four|five|a|small|large|late|early|here|there|abroad|how|whether|when|where|why|very|even|always|usually|often|only|not|still|further|also|been|done|received|made|gone|known|submitted|published|succeeded|increased|changed|improved|declined|needed|available|important|ready|valid|useful|effective|possible|unclear|access|simple|workers|children|people|students|businesses|parents|others|us|them|me|you|it|[a-z]+ing)\b)/u;
function simpleSubjects(s: string, offer: Offer) {
  for (const m of s.matchAll(
    /(^|[,;] +|\b(?:[Bb]ecause|[Aa]lthough|[Ww]hile|[Ww]hen|[Ww]hereas|[Tt]hough|but|how|why|and|that) +)((?:[Tt]he|[Oo]ur|[Tt]heir|[Mm]y|[Hh]er|[Hh]is|[Yy]our|[Aa]n?|[Tt]his|[Tt]hese|[Tt]hose) +(?:(?:main|new|first|other|current|local|small|large|original|second|additional|young|recent|proposed|latest|previous|last|initial|old|financial|academic|available|most|important) +){0,2}([a-z]+)|(?:additional|further|more|many|several|both|most|some) +([a-z]+)|[Hh]e|[Ss]he|[Ii]t|[Tt]hey|[Ww]e) +(?:(?:still|also|usually|always|often|rarely|now|never|already|clearly|sometimes) +){0,2}([a-z]+)\b/dgu,
  )) {
    const prior = m[1]!.trim(),
      subject = m[2]!,
      head = m[3] ?? m[4] ?? subject.toLowerCase(),
      v = m[5]!;
    const plural = pluralSubjects.has(head) || head === "we" || head === "they";
    const before = s.slice(0, m.index),
      after = s.slice(m.indices![5]![1]);
    // Need is also a modal. Student work can be a noun group rather
    // than the predicate "works". Leave those readings to a precise rule.
    if (
      (v === "need" &&
        !/^ +(?:to|an?|the|our|your|their|this|more|help|two|three)\b/u.test(
          after,
        )) ||
      (v === "work" &&
        !/^(he|she|it|wife|husband|father|mother|sister|brother)$/u.test(head))
    )
      continue;
    if (!plural && !singleSubjects.has(head) && !/^(?:it|he|she)$/u.test(head))
      continue;
    // A collective can take notional agreement. Avoid coordinations and
    // contexts where a request, wish or condition permits the subjunctive.
    if (
      (!plural && head === "company") ||
      !tail.test(after) ||
      (!/^(?:how|that|why)$/u.test(prior) &&
        /\b(?:and|or|nor|with|including|except|of|among|along with|as well as|either|neither|to|would rather) +$/iu.test(
          before,
        )) ||
      /\b(?:insist|requir|request|recommend|demand|propos|mandat|urg|wish|essential|crucial|vital|prefer|necessary|imperative)\w*\b[^.;]*$/iu.test(
        before,
      ) ||
      /^(?:please |[Ww]ere |[Ii]f |[Hh]ad )/u.test(s) ||
      (plural
        ? /^(?:[Aa]n?|[Tt]his) /u
        : /^(?:[Tt]hese|[Tt]hose|several|many|both) /u
      ).test(subject)
    )
      continue;
    if (
      prior === "and" &&
      /\b(?:heard|seen|watched|made|let|helped|looking at|invited|asked|told)\b[^,;]*$/iu.test(
        before,
      )
    )
      continue;
    if (
      prior === "and" &&
      !/(?:[,]|(?:\b(?:has|have|is|are|was|were|apply|applies|affect|affects|focus|focuses|works?|does|do|need|needs|depends?|provides?|show|shows|uses?|use|includes?) +(?:[a-z]+ +){1,5}))$/u.test(
        before,
      )
    )
      continue;
    // A following noun can make a finite-looking word a modifier or subject
    // ("the policy change", "the research report"). Require positive evidence.
    if (
      prior === "that" &&
      /\bsuggest(?:s|ed)? +$/iu.test(before) &&
      (!plural || v === "be")
    )
      continue;
    if (
      prior === "that" &&
      !/\b(?:proof|evidence|fact|is|was|knew|knows?|suggests?|claims?|show[sn]?|showed|says?|said|found|noticed|think[s]?|believe[s]?|indicate[s]?|and|but|reveals?) +$/u.test(
        before,
      )
    )
      continue;
    if (
      prior === "that" &&
      /\b(?:and|but) $/u.test(before) &&
      !/\b(?:knew|know|knows|said|thought|says?|thinks?) that\b/u.test(before)
    )
      continue;
    if (prior === "," || prior === ";") {
      if (
        /\b(?:and|or|nor)\b/u.test(before.slice(-32)) &&
        !/\b(?:he|she|it|they|we)$/iu.test(subject)
      )
        continue;
    }
    if (
      /^(?:was|were)$/u.test(v) &&
      /\b(?:if|wish|unless|whether|as if|though|would rather|suppose|lest|even if)\b/iu.test(
        before,
      )
    )
      continue;
    if (
      !/^(?:it|she|he|we|they)$/u.test(head) &&
      /^(?:work|need|result|help|support|benefit|report|change|review|claim|plan|study|risk|interview|effect)$/u.test(
        v,
      ) &&
      !/^ +(?:to|on|from|in|with|a|the|an|their|our)\b/u.test(after)
    )
      continue;
    const fix = numbered(v, plural);
    if (fix) offer("enHead", m.indices![5]![0], v, fix, head);
  }
}

// An explicit he/she/it opens a fresh finite slot after a factual report
// or conjunction. Do not copy the subject of an earlier clause. A request,
// a coordinated subject and the mandative subjunctive need a different reading.
const reportingSubject =
  /\b(?:know[sn]?|knew|thinks?|thought|believes?|believed|agree[sd]?|says?|said|told me|noticed|realiz(?:e[sd]?|ed)|realis(?:e[sd]?|ed)|found|indicates?|shows?|showed|surprised|understand|explains?|the fact|reason is) +$/iu;
const directiveContext =
  /\b(?:ask|advis|advice|agree on|command|decid|demand|direct|essential|imperative|important|insist|lest|mandat|motion|necessary|order|prefer|propos|recommend|request|requir|rule|stipulat|suggest|urg|vital|vot|wish|would rather)\w*\b[^.;]*$/iu;
function pronounClauses(s: string, offer: Offer) {
  for (const m of s.matchAll(
    /\b(that|what|how|why|because|when|When|and|but|thinks?|believes?|told me) +(he|she|it) +(?:(?:also|usually|always|often|rarely|now|never|already|clearly|sometimes) +){0,2}(have|work|live|need|know|prefer|seem|save|hope|like|make|go|mean|happen|affect|study|enjoy|depend|contain)\b/dgu,
  )) {
    const [, link, subject, v] = m,
      before = s.slice(0, m.index),
      after = s.slice(m.indices![3]![1]);
    if (
      (link !== "because" && directiveContext.test(before)) ||
      /\b(?:if|unless|suppose|whether|as if)\b[^,;]*$/iu.test(before)
    )
      continue;
    if (link === "that" && !reportingSubject.test(before)) continue;
    // In a coordination require an actual earlier predicate. In particular
    // "my sister and he work" has a plural subject and no earlier predicate.
    // With no explicit that, "it" can be the object of believe or think.
    // The following verb may then agree with an earlier plural antecedent.
    if (subject === "it" && /^(?:thinks?|believes?|told me)$/u.test(link!))
      continue;
    if (link === "and" || link === "but") {
      // A predicate followed by a closed complement separates the subjects.
      // An earlier reporting verb alone is insufficient in sentences such as
      // "I know my neighbours and she work here". Exclude Oxford lists too.
      const independent =
        /\b(?:lives?|studies|study|works?|likes?|prefers?|goes|go|stays?|plays?|sleeps?) +(?:here|nearby|there|abroad|alone|hard|home|long hours|it|tea|at home|at work|in town|every day) +$/u.test(
          before,
        ) ||
        /\b(?:have|has|had) +(?:(?:two|three|four|five|several|many|[2-9]) +(?:brothers?|sisters?)|(?:already +)?seen it) +$/u.test(
          before,
        ) ||
        /\b(?:depends?|relies|rely|focuses|focus) +on +(?:us|it|me|her|him|them) +$/u.test(
          before,
        ) ||
        (/, +$/u.test(before) &&
          !/, [^,]*, +$/u.test(before) &&
          /\b(?:look forward to|forward to|is|was|were|are|has|have|had|work[sd]?|lives?|means?|does|did)\b[^,;]+, +$/iu.test(
            before,
          ));
      if (
        !independent ||
        /\b(?:who|which|heard|saw|watched|made|let|helped|either|neither|both|between|including)\b[^,;]*$/iu.test(
          before,
        )
      )
        continue;
    }
    // Require a grammatical continuation. Avoid modal need, e.g.
    // "what need she do", and ambiguous bare forms in reported speech.
    if (
      !/^(?:$|[,;]| +(?:to|for|in|from|on|at|with|by|about|that|how|why|what|who|whether|a|an|the|our|my|your|his|her|its|it|them|us|you|me|some|many|two|three|not|already|more|much|here|there|nearby|everyone|abroad|home|long|very|hard|alone|reasonable|tea|time|every|often|usually|always|and|but|or|when|because|[a-z]+ing)\b)/u.test(
        after,
      ) ||
      (v === "need" &&
        !/^ +(?:to|a|an|the|your|our|more|some)\b/u.test(after)) ||
      (v === "have" &&
        !/^ +(?:an?|the|our|my|your|his|her|its|two|three|some|many|already|not|more)\b/u.test(
          after,
        ))
    )
      continue;
    const form = v === "have" ? "has" : v === "go" ? "goes" : pluralOf(v!);
    offer("enHead", m.indices![3]![0], v!, form, subject);
    // Two short, parallel transitive predicates can share this subject.
    // Do not infer a subject for a new clause after an arbitrary "and".
    const parallel =
      /^ +(?:time|money|energy|resources) +and +(reduce|save|cut|lower) +(?:costs|expenses|time|money|energy|waste|emissions)\b/du.exec(
        after,
      );
    if (v === "save" && parallel)
      offer(
        "enHead",
        m.indices![3]![1] + parallel.indices![1]![0],
        parallel[1]!,
        pluralOf(parallel[1]!),
        subject,
      );
  }
}

// A predicate between two commas, or in a restrictive who-clause,
// must be checked independently from the following main predicate.
// Keep the relative predicate, its short modifier and the matrix verb in separate slots.
const locatedRelative = new RegExp(
  [
    String.raw`^((?:The|My|Your|His|Her|Their|Our|A|An) (?:young |older |new |first |last )?([a-z]+)|People|Children|Students|Workers|Adults|Parents|Employees|Researchers|Teachers|Men|Women)`,
    String.raw`(,?) (?:who|that) (lives?|works?|studies|study|stays?|sits?|teaches|teach|travels?|walks?|plays?|learns?|waits?)`,
    String.raw` (next door|at (?:school|home|work|night|the university)|in (?:the city|this area|the area|the shop|the office|the library|that building|this building|that school|the hospital|a hospital|London|Berlin)|on (?:campus|the ground floor)|with (?:us|me|them)|near (?:me|us|here)|from home|abroad|nearby|here|there|alone|together)`,
    String.raw`(,?) (?:(?:often|sometimes|usually|always|also|already|still|rarely|never) ){0,2}([a-z]+)(?= |$|,)`,
  ].join(""),
  "du",
);

// Match a plural subject and two actions separated by a bounded noun phrase.
// A second subject, an infinitive or a subordinate clause breaks the match.
const parallelActions = new RegExp(
  [
    String.raw`^(?:(?:In my opinion|For example|However|In addition|In general|On the other hand|As a result|In particular|In fact), )?(?:[Tt]he |[Tt]hese |[Tt]hose |[Oo]ur |[Mm]any |[Ss]ome )?(?:[Oo]nline |[Nn]ew |[Ll]ocal |[Dd]igital |[Pp]ublic |[Ss]uch |[Pp]ractical |[Ee]xtra |[Ee]vening )?`,
    String.raw`([Cc]ourses|[Ll]essons|[Cc]lasses|[Ss]chools|[Pp]rogramme?s|[Rr]ules|[Rr]eports|[Ss]tudies|[Mm]easures|[Cc]hanges|[Aa]ctivities|[Tt]eachers|[Pp]arents|[Pp]eople|[Ss]tudents|[Cc]ompanies|[Pp]olicies|[Bb]ooks|[Bb]usinesses|[Tt]ools|[Pp]rojects|[Mm]ethods|[Ss]ystems|[Pp]roposals|[Dd]ecisions|[Cc]onditions)`,
    String.raw` (?:often |usually |also |sometimes )?(gives?|offers?|provides?|creates?|helps?|reduces?|raises?|improves?|saves?|increases?|makes?|allows?)`,
    String.raw` ((?:(?:students|people|children|them|workers|us|users|employees|parents|customers|young people|everyone|teachers|learners) )?`,
    String.raw`(?:(?:more|greater|better|less|extra|many|new|equal|different|the|their|a|small|number|of|free|additional|much) ){0,4}`,
    String.raw`(?:time|money|opportunities|freedom|benefits|flexibility|support|costs|risks|chances|options|skills|access|efficiency|performance|safety|quality|resources|problems|waste|jobs|choices|advantages|confidence|experience|information|space|work))`,
    String.raw` and (?:also )?(helps?|allows?|encourages?|reduces?|saves?|improves?|creates?|makes?|offers?|gives?|increases?|provides?|enables?|supports?|promotes?)`,
    String.raw` (?=(?:them|students|workers|people|children|users|employees|teachers|us|everyone|other|the|more|new|less|waste|costs|risks|money|time|access|productivity|efficiency|opportunities|flexibility|safety|performance|confidence|resources|jobs|their)\b)`,
  ].join(""),
  "du",
);

// Track both agreement sites in a restrictive relative clause. A short,
// closed modifier identifies the end of the relative clause. In particular,
// never treat live in "people who work live here" as an adjective or adverb.
function twoPredicates(s: string, add: Offer) {
  const relative = locatedRelative.exec(s);
  if (relative && relative[3] === relative[6]) {
    const head = (relative[2] ?? relative[1]!).toLowerCase(),
      plural =
        pluralSubjects.has(head) ||
        /^(?:men|women|people|adults|neighbours|neighbors)$/u.test(head);
    if (
      !plural &&
      !singleSubjects.has(head) &&
      !/^(?:man|woman|adult|neighbour|neighbor)$/u.test(head)
    )
      return;
    if (plural && /^(?:A|An) /u.test(relative[1]!)) return;
    const change = (v: string) => {
      // Only a lexical present or an identifiable auxiliary can agree.
      if (/^(?:is|are|has|have|was|were|does|do)$/u.test(v))
        return numbered(v, plural);
      if (
        !/^(?:lives?|works?|studies|study|stays?|sits?|teaches|teach|travels?|walks?|plays?|learns?|waits?|needs?|knows?|takes?|feels?|helps?|prefers?|wants?|seems?|likes?|earns?|spends?|makes?|uses?|finds?|enjoys?)$/u.test(
          v,
        )
      )
        return;
      if (plural) return baseForms.get(v);
      if (!baseForms.has(v)) return pluralOf(v);
      return;
    };
    const inner = change(relative[4]!),
      outer = change(relative[7]!);
    const rest = s.slice(relative.indices![7]![1]);
    if (
      !tail.test(rest) &&
      !/^ (?:already |just |recently |never |often )?(?:[a-z]+ed|sold|bought|been|left|gone|written|lonely|tired|isolated|happy|better|alone|well|longer|English|together|full time|part time)\b/u.test(
        rest,
      )
    )
      return;
    if (inner)
      add(
        "enRelativeNumber",
        relative.indices![4]![0],
        relative[4]!,
        inner,
        head,
      );
    if (outer)
      add("enHead", relative.indices![7]![0], relative[7]!, outer, head);
  }
}

// The determiner identifies the count separately from the agreement slot.
function groupSubjects(s: string, add: Offer) {
  // An object relative ("the two files you sent") ends before the
  // main verb. Never pluralise a modifier such as "attachment" in
  // "attachment points". The relative clause must have its own subject.
  const counted =
    /^(?:(?:However|Unfortunately|In fact|Nevertheless), )?(?:[Tt]he|[Tt]hese|[Tt]hose) (two|three|four|five|six|seven|eight|nine|ten|several|[2-9]) (?:new |last |first )?([a-z]+) (?:(?:which|that) )?(?:I|you|we|they|he|she) (?:sent|mentioned|ordered|requested|received|found|suggested|read|wrote|bought|discussed|submitted|reviewed|checked|prepared|saw|attached|included|recommended) (?:yesterday |today |last week |earlier )?(is|was|has|are|were|have)(?= (?:already |still |not |both |also |now )?(?:missing|available|ready|late|correct|incorrect|important|valid|useful|clear|been|arrived|changed|expired|different|lost|included|new|on|in|at|here|there)\b)/du.exec(
      s,
    );
  if (counted) {
    const noun = counted[2]!,
      verb = counted[3]!;
    if (countable.has(noun))
      add(
        "enCountHead",
        counted.indices![2]![0],
        noun,
        pluralOf(noun),
        counted[1],
      );
    if (countable.has(noun) || pluralSubjects.has(noun)) {
      const change = numbered(verb, true);
      if (change)
        add(
          "enHead",
          counted.indices![3]![0],
          verb,
          change,
          counted[1] + " " + (countable.has(noun) ? pluralOf(noun) : noun),
        );
    }
  }
  // In "one of my friends" the group is plural but the main verb is
  // singular. The restricted complement avoids "one of my friend groups".
  const member =
    /^One of (?:my|our|your|their|his|her|the) (?:best |oldest |old |closest |new |former |younger |older )?(friend|sister|brother|teacher|colleague|neighbou?r|student|parent|cousin|employee|classmate|relative|customer|worker)(s?) (live|lives|work|works|study|studies|play|plays|stay|stays|teach|teaches|speak|speaks|go|goes|have|has|are|is|was|were)(?=$|,| (?:in|on|at|with|for|to|from|as|here|there|abroad|nearby|an?|the|just|already|never|always|still|been|left|married|English|German|very|also|ill|sick|happy)\b)/du.exec(
      s,
    );
  if (member) {
    const noun = member[1]!,
      v = member[3]!;
    if (!member[2])
      add("enOneMember", member.indices![1]![0], noun, pluralOf(noun));
    const change =
      numbered(v, false) ??
      (!baseForms.has(v) && !["has", "is", "was"].includes(v)
        ? v === "go"
          ? "goes"
          : pluralOf(v)
        : undefined);
    if (change) add("enOneMember", member.indices![3]![0], v, change);
  }
}

// An auxiliary or a subject can govern several actions. Give each
// action its own offset and keep every stated modality and negation.
function sharedVerbs(s: string, add: Offer) {
  for (const m of s.matchAll(
    /\b(children|people|adults|parents|workers|students|teachers|employees|companies|businesses|I|you|we|they|he|she|it) (can|cannot|should|must|might|could|would|will|may) (?:not |also |never |always )?([a-z]+)(?: [^,;:]{1,65}? (?:and|or|but) (?:also )?(?:\2|should|can|must|may|could|might|will|would) (?:not |also |never |always )?([a-z]+))?\b/dgiu,
  )) {
    for (const n of [3, 4] as const) {
      const v = m[n];
      if (!v) continue;
      const base = baseForms.get(v),
        pos = m.indices![n]!;
      if (
        !base ||
        !/^($|,| (?:an?|the|our|my|their|its|this|these|to|on|at|in|more|most|much|less|fewer|better|harder|well|early|later|from|some|for|both|new|all|us|you|them|home|here|there|and|or)\b)/u.test(
          s.slice(pos[1]),
        )
      )
        continue;
      const cue =
        n === 3
          ? m[2]!
          : s
              .slice(0, pos[0])
              .match(
                /\b(should|can|must|may|could|might|will|would) (?:not |also |never |always )?$/u,
              )?.[1];
      if (cue) add("enAfterModal", pos[0], v, base, cue);
    }
  }
  // To can be a preposition before a plural noun. Here an evaluative
  // adjective and a following object specifically identify an infinitive.
  for (const m of s.matchAll(
    /\b(?:[Ii]t (?:is|was|would be)|[Ii]t['’]s|[Ii] (?:find|found) it) (?:very |particularly |especially |also )?(important|necessary|useful|essential|possible|difficult|easy|helpful|better|advisable) to (considers|recognises|recognizes|examines|takes|explains|discusses|understands|improves|addresses|accepts|reduces|develops|compares|includes|identifies|prevents|helps|gives|makes|looks|increases|provides|remembers|explores|analyses|analyzes|chooses|knows|learns|protects|respects|keeps|reviews) (?=(?:a|an|the|that|how|our|your|their|its|this|these|all|both|at|into|each|what|some|more|new|people|children)\b)/dgu,
  )) {
    const base = baseForms.get(m[2]!);
    if (base) add("enToAction", m.indices![2]![0], m[2]!, base, m[1]);
  }
  // Plural subjects and repeated objects support both predicates.
  // Stop before a second subject or an infinitive with its own controller.
  const share = parallelActions.exec(s);
  if (share)
    for (const n of [2, 4] as const) {
      const base = baseForms.get(share[n]!);
      if (base) add("enHead", share.indices![n]![0], share[n]!, base, share[1]);
    }
  for (const m of s.matchAll(
    /(?:^|(?:^|, )(?:[Bb]ut|[Yy]et|[Hh]owever,|[Ww]hile|[Bb]ecause) )((?:(?:[Vv]ery |[Ss]o |[Tt]oo |[Oo]nly a |[Aa] )?few|[Mm]any|[Ss]ome|[Mm]ost|[Ss]everal|[Aa]ll|[Ff]ew) (?:other |young |local )?(?:people|students|children|workers|parents|customers|teachers|adults|readers|employees)) (knows|wants|feels|finds|understands|believes|thinks|has|is|seems|likes|works|lives|prefers|agrees|needs|enjoys) (?=(?:about|to|that|in|at|the|a|an|this|how|what|why|it|their|more|ready|happy|aware|for|from|with|been)\b)/dgu,
  )) {
    const base = baseForms.get(m[2]!) ?? numbered(m[2]!, true);
    if (base) add("enHead", m.indices![2]![0], m[2]!, base, m[1]);
  }
}

function relatives(s: string, offer: Offer) {
  for (const m of s.matchAll(
    /^(?:[Tt]he|[Tt]hese|[Oo]ur|[Tt]heir|[Tt]hose|[Mm]y) (?:new |recent |main |other )?([a-z]+)(,?) (which|who|that) (is|are|was|were|has|have|lives?|works?|meets?|appl(?:y|ies)|takes?|supports?|knows?|needs?) ((?:[a-z]+ ){0,5}?[a-z]+)(\2) (is|are|was|were|has|have|[a-z]+)\b/dgu,
  )) {
    const head = m[1]!,
      plural = pluralSubjects.has(head),
      middle = m[5]!;
    if (
      (!plural && !singleSubjects.has(head)) ||
      m[2] !== m[6] ||
      /\b(?:and|or|nor|who|that|which|if|when|because|as|but|can|will|may|to)\b/u.test(
        middle,
      )
    )
      continue;
    if (
      !m[2] &&
      !/^(?:abroad|here|there|late|early|nearby|from home|at home|the (?:criteria|requirements|conditions)|in (?:the city|this field|the area))$/u.test(
        middle,
      )
    )
      continue;
    if (!tail.test(s.slice(m.indices![7]![1]))) continue;
    const rv = numbered(m[4]!, plural),
      main = numbered(m[7]!, plural);
    if (rv) offer("enRelativeNumber", m.indices![4]![0], m[4]!, rv, head);
    if (main) offer("enHead", m.indices![7]![0], m[7]!, main, head);
  }
  // Outer head and embedded subject can have opposite numbers.
  for (const m of s.matchAll(
    /^[Tt]he (evidence|basis|analysis|argument|study|report|extent|degree|principle|assumption|claim) (on|to|from|by|in|against) which (?:these|the|those|our|their) ([a-z]+) ([a-z]+)(?: (access|outcomes|costs|quality|performance|results|efficiency|productivity|education|employment|health|participation|opportunities|safety))? (have|has|are|is|remain|remains|was|were)\b/dgu,
  )) {
    if (!pluralSubjects.has(m[3]!)) continue;
    const inner = numbered(m[4]!, true),
      outer = numbered(m[6]!, false);
    if (inner) offer("enInnerRelative", m.indices![4]![0], m[4]!, inner, m[3]);
    if (outer) offer("enHead", m.indices![6]![0], m[6]!, outer, m[1]);
  }
  for (const m of s.matchAll(
    /^[Tt]he (fact|claim|assumption|idea|argument|evidence) that (?:these|the|those|our|their) ([a-z]+) ([a-z]+) the (?:theory|data|results|argument|model|findings|evidence|policy|proposal|claim|conclusion|study|hypothesis) (do|does|have|has|is|are|remain|remains)\b/dgu,
  )) {
    if (!pluralSubjects.has(m[2]!)) continue;
    const inner = numbered(m[3]!, true),
      outer = numbered(m[4]!, false);
    if (inner) offer("enHead", m.indices![3]![0], m[3]!, inner, m[2]);
    if (outer) offer("enClaimHead", m.indices![4]![0], m[4]!, outer, m[1]);
  }
}

// Prove both sides of an opening clause before inserting a comma. Anchor
// it to the leading space so a correction to the preceding noun stays valid.
function openers(s: string, offer: Offer) {
  const m =
    /^(Although|Though|Even though|While|Because|When|If) ((?:(?:the|my|our|this|these|their|his|her) (?:[a-z]+ ){0,2}[a-z]+|I|he|she|they|we|it) (?:still |already |often )?(?:[a-z]+ )(?:[a-z]+ ){0,6}[a-z]+)( )((?:the|my|our|their|his|her) (?:new |main |other )?[a-z]+|he|she|they|we|I|it) (?:still |already |often |usually )?([a-z]+)\b/du.exec(
      s,
    );
  // A nested report can postpone the real clause boundary.
  if (
    !m ||
    /\b(?:known|know|knew|said|thought|that|whether|when|who|which)\b/u.test(
      m[2]!,
    ) ||
    !/(?:\b(?:has|have|had|is|was|were|are|can|will|might|seems?|looks?|appears?|contains?|includes?|costs?|takes?|shows?|offers?|needs?|requires?|helps?|works?|finds?|faces?|experiences?|could|lacks?|provides?|felt|received|found|bought|came|went|left|saw|met|said|tried|agreed|suggests?)\b)/u.test(
      m[2]!,
    )
  )
    return;
  const [left, subject, v] = [m[2]!, m[4]!, m[5]!],
    head = subject.split(" ").at(-1)!,
    plural = pluralSubjects.has(head) || /^(?:we|they|I)$/u.test(head);
  // A postverbal pronoun, a reduced relative or a second object alone
  // does not form an independent clause. Require a clear, closed left edge.
  if (
    !/(?:\b(?:simple|difficult|clear|late|early|ready|busy|long|expensive|cheap|small|short|large|unclear|tired|successful|effective|possible|useful|important|available|easy|interesting|hard|yesterday|tomorrow|today|abroad|already|late|home|there|here|proceed|agree|stop|continue|wait|leave|act|help|go|change)|\b(?:several|many|two|three|four|five) (?:mistakes?|errors?|problems?|changes?|questions?|options?|issues?|limitations?|advantages?|benefits?|risks?|days?|years?))$/u.test(
      left,
    )
  )
    return;
  if (!plural && !singleSubjects.has(head) && !/^(?:it|he|she)$/u.test(head))
    return;
  if (
    !predicates.has(v) &&
    !baseForms.has(v) &&
    !/^(?:is|are|was|were|will|would|must|can|could|does|do|has|have|did|had|may|should|might)$/u.test(
      v,
    )
  )
    return;
  offer(
    "enOpeningClause",
    m.indices![3]![0],
    " " + subject,
    ", " + subject,
    m[1],
  );
  const fix = numbered(v, plural);
  if (fix && head !== "I" && head !== "company" && v !== "were")
    offer("enHead", m.indices![5]![0], v, fix, head);
}

const pastForms = new Map([
  ["start", "started"],
  ["begin", "began"],
  ["open", "opened"],
  ["close", "closed"],
  ["leave", "left"],
  ["arrive", "arrived"],
  ["end", "ended"],
  ["work", "worked"],
  ["finish", "finished"],
  ["take", "took"],
  ["go", "went"],
  ["happen", "happened"],
  ["cost", "cost"],
  ["change", "changed"],
  ["stop", "stopped"],
  ["meet", "met"],
  ["live", "lived"],
]);
// Preserve the time of each embedded question, including two linked
// questions with different auxiliaries and different subjects.
function questions(s: string, offer: Offer) {
  if (
    !/\b(?:ask(?:s|ed)?|wonder(?:s|ed)?|know|knew|understand|understood|explain(?:s|ed)?|tell|told|account of|question of|find out)\b/iu.test(
      s,
    )
  )
    return;
  for (const m of s.matchAll(
    /\b(where|when|how much|how|why) ((is|was|are|were|do|does|did) ((?:the|my|our|their|his|her|your) (?:new |next |first |last )?(?:stations?|shops?|offices?|trains?|courses?|lessons?|lectures?|libraries|library|system|programme|class|exam|event|film|bus|flight|conference|project|report|school|device|appointment|book|tickets?)|I|you|he|she|it|we|they)(?: (start|begin|open|close|leave|arrive|end|work|finish|take|go|happen|cost|change|stop|meet|live))?)(?= (?:and|or) (?:when|where|why|how) |,|$)/dgu,
  )) {
    const [, wh, span, aux, subject, v] = m;
    if (
      !/\b(?:ask(?:s|ed)?|wonder(?:s|ed)?|know|knew|understand|understood|explain(?:s|ed)?|tell|told|account of|question of|find out|and|or)(?: us| him| her| them| me| you)? $/iu.test(
        s.slice(0, m.index),
      )
    )
      continue;
    const be = /^(?:is|was|are|were)$/u.test(aux!);
    if (be === Boolean(v) || (be && wh !== "where" && wh !== "when")) continue;
    const single =
      !/(?:s|I|you|we|they)$/u.test(subject!) ||
      /\b(?:class|bus)$/u.test(subject!);
    const verb = be
      ? aux
      : aux === "did"
        ? pastForms.get(v!)
        : single
          ? v === "go"
            ? "goes"
            : pluralOf(v!)
          : v;
    if (verb)
      offer(
        "enNestedQuestion",
        m.indices![2]![0],
        span!,
        subject + " " + verb,
        wh,
      );
  }
}

// Do-support and ordinary subject agreement have different verb slots.
// Reuse the same object boundary in both parts of the contrast.
const actionObject = String.raw` (?=(?:time|money|resources|people|students|children|workers|the|this|that|many|more|new|a|an|our|us|them|costs|efficiency|waste|access|risks|energy|productivity|safety)\b)`;
const invertedAction = new RegExp(
  [
    String.raw`^(?:Not only|Never|Rarely|Seldom|Only then|Only later|At no point) (does|do) `,
    String.raw`(?:the|this|that|our|my|their|your|his|her|these|those) (?:new |old |current |same |proposed |first |last )?`,
    String.raw`(?:systems?|methods?|programmes?|stud(?:y|ies)|approach(?:es)?|services?|measures?|policy|policies|courses?|proposals?|reports?|results?|government|company|teachers?|students?|authors?|researchers?|projects?|books?|plans?|team|model|rules?|laws?|product|strategy|change|solution|technology)`,
    String.raw` (saves?|helps?|reduces?|improves?|raises?|gives?|allows?|shows?|explains?|describes?|provides?|creates?|prevents?|makes?|increases?|supports?|offers?|suggests?|affects?)`,
    actionObject,
  ].join(""),
  "du",
);
const pairedAction = new RegExp(
  [
    String.raw`\bbut (it|she|he) (?:also )?(save|help|reduce|improve|raise|give|allow|show|explain|describe|provide|create|prevent|make|increase|support|offer|suggest|affect)`,
    actionObject,
  ].join(""),
  "du",
);

// Inversion preserves the base form after did. Distinguish the question
// from a time clause that could have a separate past-tense predicate.
function specialHeads(s: string, offer: Offer) {
  // In negative inversion, does licenses a bare verb. The second clause
  // has an overt singular pronoun and therefore needs its own agreement.
  const contrast = invertedAction.exec(s);
  if (contrast) {
    const base = baseForms.get(contrast[2]!);
    if (base)
      offer(
        "enDoInversion",
        contrast.indices![2]![0],
        contrast[2]!,
        base,
        contrast[1],
      );
    const also = pairedAction.exec(s);
    if (also && also.index > contrast[0].length)
      offer(
        "enHead",
        also.indices![2]![0],
        also[2]!,
        pluralOf(also[2]!),
        also[1],
      );
  }
  for (const m of s.matchAll(
    /^(?:Not only|Never|Rarely|Only then|Only later|Seldom|At no point) did (?:the|this|our|their) (?:study|report|review|survey|researchers?|authors?|analysis|results?|findings?|data|decision|proposal|policy|investigation|article) ((?:reveal|suggest|report|discuss|show|highlight|present|recommend|consider|support|affect|develop|appear|explain)ed) (?=an?\b|the\b|several\b|some\b|that\b|to\b|how\b|why\b|any\b|two\b)/dgu,
  ))
    offer("enDid", m.indices![1]![0], m[1]!, m[1]!.slice(0, -2), "did");
  // The singular subject is neither of the nouns by itself. Require
  // matching number in both coordinated heads before suggesting inflection.
  for (const m of s.matchAll(
    /^[Nn]either the ([a-z]+) nor the ([a-z]+) ([a-z]+)\b/dgu,
  )) {
    if (
      singleSubjects.has(m[1]!) &&
      singleSubjects.has(m[2]!) &&
      predicates.has(m[3]!) &&
      tail.test(s.slice(m.indices![3]![1]))
    )
      offer(
        "enHead",
        m.indices![3]![0],
        m[3]!,
        pluralOf(m[3]!),
        s.slice(0, m.indices![3]![0] - 1),
      );
  }
  // A proportion can describe a share or the people in it. "Decline" in
  // a measured trend identifies the share, while who refers to the people.
  for (const m of s.matchAll(
    /^[Tt]he (proportion|percentage|number|share) of (applicants|students|workers|people|adults|participants|employees|patients|children) who (meets?|satisf(?:y|ies)|pass(?:es)?|achieves?|fulfils?|fulfills?) the (?:criteria|requirements|conditions|test|standard|exam|goal|target) (have|has) (?:declined|increased|fallen|risen|dropped|doubled|decreased|grown)\b/dgu,
  )) {
    const inner =
      numbered(m[3]!, true) ??
      (
        {
          passes: "pass",
          satisfies: "satisfy",
          achieves: "achieve",
          fulfils: "fulfil",
          fulfills: "fulfill",
        } as Record<string, string>
      )[m[3]!];
    if (inner) offer("enRelativeNumber", m.indices![3]![0], m[3]!, inner, m[2]);
    if (m[4] === "have")
      offer("enModified", m.indices![4]![0], "have", "has", m[1]);
  }
}

// Distinguish a learner's register or intended commitment from a plain
// agreement error. Do not select one sense for a multi-clause draft.
export function linkedEnglishQuestion(s: string, help: "en" | "de" | "fa") {
  // A second predicate can belong to the people or to the object they
  // mention. Keep the two subjects explicit instead of changing the actor.
  const ownership =
    /^(They|We) (likes?|uses?|prefer(?:s)?) it because it saves (?:time|money|resources|energy) and (reduce|save|cut|lower) (?:costs|expenses|time|money|energy|waste|emissions)[.!?]?$/u.exec(
      s,
    );
  if (ownership) {
    const who = ownership[1]!.toLowerCase(),
      verb = ownership[3]!,
      intro = ownership[1] + " " + ownership[2]!.replace(/s$/u, "") + " it",
      people = who + " " + verb,
      thing = "it " + pluralOf(verb);
    return {
      en:
        "Keep “" +
        intro +
        "”. Who performs the second action? Write “" +
        people +
        "” for the people or “" +
        thing +
        "” for the thing they use.",
      de:
        "Schreibe „" +
        intro +
        "“. Wer führt die zweite Handlung aus? Wähle „" +
        people +
        "“ für die Personen oder „" +
        thing +
        "“ für den genannten Gegenstand.",
      fa:
        "بخش اول را «" +
        intro +
        "» بنویس. فاعلِ کار دوم کیست؟ اگر منظورت افراد است، «" +
        people +
        "» و اگر منظورت همان وسیله است، «" +
        thing +
        "» بنویس.",
    }[help];
  }
  // A mandatory plural farther on is independent of the register of
  // neither of. Keep both readings and explain the definite correction.
  const pair =
    /\b[Bb]oth (problem|option|choice|solution|question|approach|issue|method|proposal|argument|example|alternative)(?=[,.!?;]|$)/u.exec(
      s,
    );
  if (
    pair &&
    /\b[Nn]either of (?:the|these|those|our) (?:two )?[a-z]+s are\b/u.test(s)
  ) {
    const example = "both " + pluralOf(pair[1]!);
    return {
      en:
        "Use the plural " +
        example +
        ". Which register do you want? With neither of, formal writing usually uses is. Conversation also allows are.",
      de:
        "Benutze den Plural " +
        example +
        ". Welches Register möchtest du? Nach neither of ist im formellen Stil is üblich, im Gespräch kommt auch are vor.",
      fa:
        "بعد از both اسم جمع می‌آید. بنویس " +
        example +
        ". لحن رسمی می‌خواهی یا گفتاری؟ در متن رسمی معمولاً با neither of فعل is می‌آید. در گفت‌وگو are هم رایج است.",
    }[help];
  }
  if (
    /\b[Ee]ach of (?:these|the|our|those) (?:two |three |four |five )?[a-z]+s have\b/u.test(
      s,
    ) &&
    /\bneither of (?:the|these|those|our) (?:two )?[a-z]+s (?:explain|provide|address|show|contain|offer|include|describe|mention|seem|appear|have|are)\b/u.test(
      s,
    )
  )
    return {
      en: "Each refers to one at a time, so use each … has. Do you want a formal tone for the second clause? After neither of, formal writing normally uses a singular verb. A plural verb is common in conversation.",
      de: "Each meint jeweils eine Person oder Sache. Schreibe each … has. Soll der zweite Teil formell klingen? Nach neither of steht im formellen Englisch meist der Singular, im Gespräch oft der Plural.",
      fa: "در بخش اول each به تک‌تک موارد اشاره می‌کند. از each … has استفاده کن. می‌خواهی بخش دوم رسمی باشد؟ در نوشتار رسمی بعد از neither of معمولاً فعل مفرد می‌آید. در گفت‌وگو فعل جمع هم رایج است.",
    }[help];
  if (
    /\b(?:am|are|is|was|were) (?:fully |strongly )?committed to (?:reduce|improve|protect|provide|ensure|preserve|support|increase|maintain|prevent|promote|develop|help|make) \b[^.!?]{1,90} and to (?:reduce|improve|protect|provide|ensure|preserve|support|increase|maintain|prevent|promote|develop|help|make) /u.test(
      s,
    )
  )
    return {
      en: "Are you describing a commitment or stating a purpose? For a commitment, keep the same pattern for both actions, as in committed to listening and to learning. For a purpose, make clear what was allocated and why.",
      de: "Geht es um eine Verpflichtung oder einen Zweck? Bei einer Verpflichtung haben beide Tätigkeiten dieselbe Form, etwa committed to listening and to learning. Für einen Zweck nenne die eingesetzten Mittel und das Ziel.",
      fa: "منظورت تعهد به دو کار است یا هدف از اختصاص منابع؟ برای تعهد، هر دو کار را یکسان بنویس، مثل committed to listening and to learning. برای بیان هدف، مشخص کن چه منابعی به چه کاری اختصاص یافته‌اند.",
    }[help];
}

export function linkedEnglish(s: string, offer: Offer) {
  // Locate grounded arguments before the general agreement pass.
  englishWritingFrames(s, offer);
  countedGroups(s, offer);
  verbChains(s, offer);
  simpleSubjects(s, offer);
  pronounClauses(s, offer);
  // Work from the two main verbs back to their own subjects.
  twoPredicates(s, offer);
  groupSubjects(s, offer);
  sharedVerbs(s, offer);
  relatives(s, offer);
  argumentGroups(s, offer);
  openers(s, offer);
  questions(s, offer);
  specialHeads(s, offer);
}
