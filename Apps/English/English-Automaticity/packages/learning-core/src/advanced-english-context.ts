// Distinguish an object, an embedded question and a fronted adverb.
import { englishFrames } from "./advanced-governors";
// Recognise a completed subject before pairing a distant verb.
import { englishSubjects } from "./advanced-subjects";
import type { Offer } from "./advanced-writing";

// A named course and a completed calendar year must belong to this
// action. A year after "since" or in a relative clause can be correct.
function completedStudies(sentence: string, offer: Offer) {
  const m =
    /^(?:I|She|He|You|We|They) ((?:have|has) (?:completed|finished|graduated)) (?:(?:from (?:the )?(?:university|college|school|high school))|(?:my|our|their|his|her|your|the|a|an) (?:first |last |second |final )?(?:(?:language|programming|training|university|online|English|German|evening|professional|undergraduate|graduate|advanced) ){0,2}(?:course|degree|studies|programme|program|training|exam|exams|project|internship)) (in ((?:19|20)\d{2}))(?=$|,| while (?:I|she|he|we|they|you) (?:was|were) | and (?:moved|went|started|joined|began|left|returned) )/du.exec(
      sentence,
    );
  if (m && Number(m[3]) < new Date().getUTCFullYear()) {
    const action = m[1]!.split(" ")[1]!;
    // Only the transitive forms take a direct object.
    if (
      (action === "graduated") ===
      sentence.slice(m.indices![1]![1]).startsWith(" from ")
    )
      offer("enPastDate", m.indices![1]![0], m[1]!, action, m[2]);
  }
}

// The reporting predicate and object are both explicit. This excludes
// adjuncts of degree/time ("risen by ten per cent", "expired by noon")
// which use by without introducing an agent.
function reportingPassives(sentence: string, offer: Offer) {
  // A completed survey can have a named agent. A deadline alone is
  // insufficient for this construction, so keep the agent requirement.
  // A team or supplier can be the agent. Keep by + deadline or amount outside this rule.
  const perfect =
    // A reported passive can itself follow that. Require an overt human or institutional agent to rule out an active reading.
    /(?:^(?:The|These|Those|This|Our|Their)|\bthat (?:the|these|those|this|our|their)) (?:original |latest |published |revised |new |final )?(?:surveys?|inspections?|assessments?|investigations?|experiments?|examinations?|audits?|studies|study|software|equipment|system|programme|program|package|files?|devices?|computers?|findings|figures|data|results|statistics|claims|documents?|contracts?|reports?|estimates|records|evidence|agreement|application|information|statement|decision|proposal|request) (?:is|are|was|were) (?:widely |generally |now |also |still |wrongly )?(?:believed|thought|reported|said|assumed|claimed|considered|understood|expected|supposed) to have (?:already |previously |deliberately |repeatedly |also )?(completed|carried out|conducted|performed|undertaken|installed|designed|developed|manufactured|built|assembled|updated|repaired|replaced|forged|misinterpreted|misunderstood|manipulated|falsified|altered|fabricated|suppressed|ignored|signed|approved|rejected|questioned|misrepresented|overlooked|published|verified|analysed|analyzed|reviewed|distorted|exaggerated|withdrawn|withheld|deleted|revised|written|prepared) by (?:the |an? |our |their |his |her |its )?(?:(?:small|original|independent|separate|senior|government|local|other|external|technical|support|maintenance|former|relevant|international|financial|research) ){0,2}(?:manufacturers?|suppliers?|designers?|consultants?|technicians?|contractors?|engineers?|panels?|experts?|team|officials?|ambassadors?|authors?|ministers?|committee|investigators?|authorities|government|company|researchers?|agency|analysts?|directors?|lawyers?|auditors?|editors?|media|press|board|court|employees?|members?)(?= |,|$)/du.exec(
      sentence,
    );
  if (perfect)
    offer(
      "enPerfectPassive",
      perfect.indices![1]![0],
      perfect[1]!,
      "been " + perfect[1]!,
    );
  // Preserve both the indicative and the mandative subjunctive. The
  // subject is inanimate and the following by-phrase names a participant.
  const required =
    /\b(?:essential|important|vital|crucial|necessary|imperative|recommended|requested|required) that (?:every|each|the|this|that|all) (?:original |new |final |revised |written )?(?:agreements?|forms?|applications?|documents?|requests?|reports?|contracts?|information|data|figures|results|records|statements?|proposals?) (?:be|is|are|was|were|should be) (?:carefully |thoroughly |first |also )?(sign|check|review|verify|examine|process|assess|consider|approve|submit) by (?:both |all |an? |the |our |their |two |each )(?:(?:trained|independent|experienced|external|qualified|relevant|senior) ){0,2}(?:parties|organi[sz]ations?|examiners?|experts?|managers?|committee|members?|specialists?|officers?|representatives?|lawyers?|directors?|applicants?|supervisors?|reviewers?|authors?|participants?)(?= |,|$)/du.exec(
      sentence,
    );
  if (required) {
    const word = required[1]!;
    const part =
      word === "submit"
        ? "submitted"
        : word === "verify"
          ? "verified"
          : word + (word.endsWith("e") ? "d" : "ed");
    offer("enWrittenPassive", required.indices![1]![0], word, part);
  }
}

// A completed event, rather than a verb of asking or a list of embedded
// questions, anchors a supplementary relative about its consequence.
function precedingEvent(sentence: string, offer: Offer) {
  const m =
    /^(?:(?:All |Both )?(?:[Tt]he|[Hh]er|[Mm]y|[Hh]is|[Oo]ur|[Tt]heir|[Ss]everal|[Aa]ll) (?:local |last |first |new |initial |original |final |earlier |morning |evening )?(?:trains?|buses|flights?|meetings?|contracts?|requests?|applications?|proposals?|appeals?|deliveries|delivery|payment|order|hearing|events?|conferences?|concerts?|service|projects?|appointment|talks?) (?:was|were|has been|have been|had been) (?:unexpectedly |suddenly |already |finally |also )?(?:cancelled|canceled|delayed|postponed|rejected|refused|denied|turned down|withdrawn|suspended|approved|accepted|rescheduled)|(?:The (?:supplier|company|board|witness|director|committee)|He|She|They|We) (?:refused|failed|agreed|decided) to (?:cooperate|participate|respond|attend|return|help|withdraw|leave|resign)), (what) (?:(?:made|makes) (?:the|our|it|things|this|his|her|my|their) |(?:caused|causes|created|creates) (?:a|an|some|serious|considerable|great|further) |(?:meant|means) that |(?:forced|enabled|allowed) (?:us|him|her|them|me) to )/du.exec(
      sentence,
    );
  if (m) offer("enEventRelative", m.indices![1]![0], "what", "which");
  // Here an explicit object closes the embedded clause, so remain
  // belongs to the singular extent, not the plural intervening noun.
  const scope =
    /^The extent to which (?:(?:these|the|such|small|minor|other|recent|those|local|individual|regional|economic|large|external) ){1,3}(?:changes|fluctuations|errors|differences|factors|variations|estimates|omissions|measures|policies|conditions|assumptions|biases) (?:affect|alter|distort|influence|shape|explain|determine|undermine|change) (?:the|these|our|their|those|such) (?:final |published |reported |initial |overall |original )?(?:estimates|results|findings|conclusions|outcome|outcomes|analysis|figures|decisions|behaviour|behavior|data|predictions|forecasts) (remain) (?:a (?:matter|subject) of (?:considerable |some |ongoing |intense )?(?:dispute|debate|discussion|concern)|unclear|uncertain|unknown|controversial|unresolved|open to (?:debate|question))\b/du.exec(
      sentence,
    );
  if (scope)
    offer("enHead", scope.indices![1]![0], "remain", "remains", "extent");
}

// Prepositions and verb complements depend on the words around the
// candidate. A noun such as "driving lessons" is a valid object of afford.
function complementsAndContrasts(sentence: string, offer: Offer) {
  const despite =
    /(?:^| )([Dd]espite of) (?=(?:all (?:the |our |these )?|the |my |his |her |its |your |our |their |this |these |that |those |an? |being |having |receiving |working |feeling |several |many |repeated ))/du.exec(
      sentence,
    );
  if (
    despite &&
    !/(?:^| )(?:in|the|of|her|his|their|your|our|my) $/iu.test(
      sentence.slice(0, despite.indices![1]![0]),
    )
  ) {
    offer(
      "enDespite",
      despite.indices![1]![0],
      despite[1]!,
      despite[1]!.split(" ")[0]!,
    );
  }
  const action =
    /\b(?:can|cannot|can['’]t|could|could not|couldn['’]t) (?:really |simply |no longer )?afford (taking(?= (?:unpaid |paid |parental |any |more )?(?:leave|time off|a break|another (?:day|week|month) off)\b)|losing(?= (?:a|another|any|more|the|our|their|my|his|her) (?:more )?(?:time|money|job|jobs|day|days|week|weeks|month|months|customers|clients|position|place|income)\b)|paying(?= (?:the|an?|another|my|their|our|her|his|higher|more) (?:full |entire |extra |monthly |annual )?(?:rent|bills?|fees?|fine|tax|taxes|interest|cost|price|amount|deposit|instalment)\b))/du.exec(
      sentence,
    );
  if (action) {
    const base =
      action[1] === "taking" ? "take" : action[1] === "losing" ? "lose" : "pay";
    offer("enAfford", action.indices![1]![0], action[1]!, "to " + base);
  }
  // With a preposition of means the dependent action is a gerund.
  // Leave point by point, pay by card and a noun after by alone.
  // Require a direct object here. Noun phrases such as disregard for
  // the evidence must not turn into a gerund.
  const means =
    /(?:^| )by (?:simply |merely |only |just |repeatedly )?((?:disregard|ignore|dismiss|reject|exclude|investigate|consider|interpret|address|discuss|examine|analyse|analyze)(?= (?:the|an?|those|these|their|our|his|her|conflicting|such|all|both|other) )|point(?= to )|refer(?= to )|warn(?= (?:the |a |our |their |his |her |your |my |them\b|us\b))|avoid(?= (?:the |any |a |an ))|explain(?= (?:the |how |why |what |that ))|compare(?= (?:the |these |our |both ))|reduce(?= (?:the |our |their |your ))|inform(?= (?:the |our |them\b|us\b)))/du.exec(
      sentence,
    );
  if (means && !/(?:^| )point$/iu.test(sentence.slice(0, means.index))) {
    const word = means[1]!;
    const changed =
      word === "refer" ? "referring" : word.replace(/e$/u, "") + "ing";
    // The learner needs a fresh example of this preposition of means.
    offer("enByIng", means.indices![1]![0], word, changed);
  }
  // A personal noun plus a separate action of that person rules out a
  // relative about the preceding event or an institutional tenant.
  const person =
    /^(?:(?:My|Your|Our|His|Her|Their|The) (?:older |younger |elder |only |new |former |previous |old )?(?:sister|brother|mother|father|aunt|uncle|cousin|friend|grandmother|grandfather|niece|nephew|colleague|neighbou?r|flatmate|roommate|classmate|teacher|tenant|landlord|student)), (which) (?:has (?:just |recently )?(?:moved|arrived|returned|graduated|retired)|lives|studies|works|was born)(?: [\p{L}’'-]+){0,8}, (?:works (?:as|at|in)|studies|teaches|speaks|is (?:studying|working|learning|training|married|a teacher|a doctor)|has (?:one|two|three|four|five|a) (?:children|child|son|daughter|job))\b/du.exec(
      sentence,
    );
  if (person) offer("enRelativePerson", person.indices![1]![0], "which", "who");
}

// A complete predicate belongs to each half of this comparative.
// An independent subject such as "more people can help" is different.
function linkedComparatives(sentence: string, offer: Offer) {
  const m =
    /^The (?:more|less|fewer) (?:[a-z]+ ){1,3}(?:I|you|he|she|they|we|it|(?:the|our|your|their) (?:[a-z]+ ){0,2}[a-z]+) (?:receive|spend|earn|have|get|save|read|learn|gain|collect|invest|raise|give|provide|make|sell|produce|receives|spends|earns|has|gets|saves|reads|learns|gains|collects|invests|raises|gives|provides|makes|sells|produces), (more|fewer|less) (?:[a-z]+ ){1,3}(?:I|you|he|she|we|they|it|(?:the|our|their|your) [a-z]+) (?:can|could|will|would|must|may|might) (?:give|help|support|offer|pay|hire|earn|save|read|hold|build|create|organise|organize|provide|afford|need|buy|produce|spend|sell|make|do|see|visit|train|reach|understand)\b/du.exec(
      sentence,
    );
  if (m) offer("enProportion", m.indices![1]![0], m[1]!, "the " + m[1]);
}

// An earlier condition with an explicit subject, auxiliary and direct
// object licenses this change. A causative like "had them warn us"
// lacks the sequence below and must keep the original infinitive.
function conditionalParticiples(sentence: string, offer: Offer) {
  // Do not change a label printer or the causative had them label. Require the following object.
  const m =
    // Only know can introduce about here. Keep the existing object check for every other verb.
    // Someone or anyone is also the object of a request or a warning.
    /\b[Ii]f (?:I|you|he|she|we|they|(?:the|our|their|my|your|his|her) (?:[a-z]+ ){0,2}[a-z]+) had (?:(?:not|already|never|just|only|actually|simply|also|really) ){0,2}(warn|inform|consult|invite|notify|contact|persuade|encourage|remind|tell|give|ask|send|choose|take|follow|accept|check|explain|see|consider|sign|receive|understand|know|verify|approve|reject|label|collect|avoid|pack|prepare|deliver|return|cancel|confirm) (?=(?:about|someone|somebody|anyone|anybody|everyone|us|them|me|you|him|her|my|his|their|our|your|an?|the|these|those|this|that|all)\b)/du.exec(
      sentence,
    );
  if (
    // Avoid lookbehind in browser bundles. A prepositional complement is specific to know in this list.
    !m ||
    (m[1] !== "know" &&
      sentence.slice(m.indices![1]![1]).startsWith(" about ")) ||
    // A separate repair of would had can coexist with the error in the condition.
    !/\b(?:would|might|could|should) (?:not |never |also |still )?(?:have|had)\b/u.test(
      sentence,
    )
  )
    return;
  // Retain irregular participles. Read has no written contrast and leave can be a noun.
  // Keep the British spelling used in the lesson. Existing American participles never match a bare stem.
  const irregular: Readonly<Record<string, string>> = {
    label: "labelled",
    cancel: "cancelled",
    notify: "notified",
    verify: "verified",
    tell: "told",
    give: "given",
    send: "sent",
    choose: "chosen",
    take: "taken",
    see: "seen",
    understand: "understood",
    know: "known",
  };
  const base = m[1]!;
  const part = irregular[base] ?? base + (base.endsWith("e") ? "d" : "ed");
  offer("enPart", m.indices![1]![0], base, part, part);
}

// Read the head of the entire subject. A coordinated subject or a
// clause that has not ended cannot supply the outer agreement.
function matrixAgreement(sentence: string, offer: Offer) {
  const archive =
    /^(?:The|Our|Their|These|Those) (minutes|records|transcripts|summaries|notes|details|findings|results|conclusions|outcomes) of (?:(?:the|our|their|this|that|each|a|an|last (?:week|month|year)['’]s|yesterday['’]s) )(?:(?:recent|last|first|final|second|annual|monthly|weekly|public|latest|previous|joint|original|independent|official) ){0,2}(?:meeting|hearing|trial|debate|workshop|conference|session|inquiry|investigation|study|survey|review|interview|consultation|experiment|audit|analysis) (has) (?:(?:still|not|finally|already|recently|now|never|just|yet|also) ){0,3}been (?:released|published|distributed|circulated|approved|disclosed|sent|shared|reported|announced|made|lost|found|confirmed|revised|recorded|reviewed|discussed|submitted|verified|questioned|withdrawn)\b/du.exec(
      sentence,
    );
  // Keep the modifier in the example, whether the head is singular
  // or plural. An embedded extent clause belongs to its own lesson.
  if (archive)
    offer("enModified", archive.indices![2]![0], "has", "have", archive[1]);
  const event =
    /^The (?:sudden |unexpected |temporary |permanent |early |recent |gradual |rapid |eventual |proposed |planned )?(closure|loss|arrival|departure|removal|cancellation|absence|disappearance|withdrawal|rejection|introduction|failure|publication|adoption|creation|opening|sale|retirement) of (?:the |our |their |both |these |those )?(?:(?:two|three|four|five|many|several|numerous|other|both|new|key|important|local|major|large|small|earliest|last|remaining|old|original) ){0,3}(?:branches|clients|offices|shops|stores|factories|jobs|schools|libraries|companies|workers|employees|visitors|customers|investors|members|hospitals|businesses|buildings|services|courses|trains|flights|contracts|projects|rules|measures|restrictions|reports|laws|documents|proposals|applications|funds|resources|products|suppliers|books) (were|are) (?=(?:an? (?:serious |major |real |huge |significant |severe |great |complete |welcome )?(?:blow|setback|problem|shock|surprise|challenge|concern|relief|success|disappointment|turning point|sign|mistake|risk|threat|loss|priority)|unexpected|announced|unavoidable|inevitable|confirmed|regrettable|necessary|controversial|unfortunate)\b)/du.exec(
      sentence,
    );
  if (event)
    offer(
      "enModified",
      event.indices![2]![0],
      event[2]!,
      event[2] === "were" ? "was" : "is",
      event[1],
    );
  const replicated =
    /^The extent to which (?:(?:these|the|those|our|their|such|published|original|previous|initial|recent|other) ){1,3}(?:results|findings|conclusions|claims|recommendations|data|effects|methods|principles|observations|differences|trends|patterns|outcomes) (?:can|could|may|might|should) (?:also |reasonably |reliably |actually )?be (?:replicated|reproduced|verified|generali[sz]ed|explained|applied|confirmed|extended|attributed|interpreted|used|justified|extrapolated|predicted|measured) (remain) (?:unclear|uncertain|unknown|open to (?:doubt|debate|question)|a (?:matter|subject) of (?:debate|conjecture|discussion|concern|dispute|controversy|speculation))\b/du.exec(
      sentence,
    );
  if (replicated)
    offer("enHead", replicated.indices![1]![0], "remain", "remains", "extent");
}

// The question about a price has no inversion in this reporting frame.
// In the past the spelling of cost is unchanged. The price noun can be
// plural; do not attach the present-tense -s to the plural subject.
function embeddedPrice(sentence: string, offer: Offer) {
  const m =
    /\b(?:[Aa]sk(?:ed|s)?(?: me| him| her| them| us| you)?|[Kk]now|[Kk]nows|[Kk]new|[Ff]ind out|[Ff]ound out|[Tt]ell (?:me|us|her|him|them)|[Ww]onder(?:ed|s|ing)?|[Uu]nsure|[Uu]nclear) (how much) ((did|does|do) ((?:the|my|a|an|our|your|their|his|her|this|that|these|those) (?:new |last |next |first |whole |entire |return |single |annual |monthly |evening |online |original )?(class(?:es)?|pass(?:es)?|(?:ticket|trip|course|workshop|lesson|repair|book|product|service|car|meal|flight|room|apartment|house|project|visit|train|plan|item|holiday|hotel|subscription|installation|treatment|operation|package|programme)s?)) cost)(?=$|,| (?:when|before|after|today|now|then|last|in|on|at|per|this|yesterday|for|each|every|to|during|and|because)\b)/du.exec(
      sentence,
    );
  if (!m) return;
  const plural = m[5]!.endsWith("s") && !m[5]!.endsWith("ss");
  if ((m[3] === "does" && plural) || (m[3] === "do" && !plural)) return;
  offer(
    "enDo",
    m.indices![2]![0],
    m[2]!,
    m[4] + (m[3] === "does" ? " costs" : " cost"),
    m[1],
  );
}

// The first verb group is complete and immediately followed by when.
// Scarcely anybody, hardly any time and bare negative subjects do not
// license this movement.
function negativeOpenings(sentence: string, offer: Offer) {
  const time =
    /^(Scarcely|Hardly|Barely) ((I|he|she|we|you|they|it|(?:the|our|their|my|his|her) (?:[a-z]+ ){0,2}(?:panel|committee|hearing|trial|debate|meeting|speaker|negotiations|talks|session|ceremony|concert|conference|team|train|plane|bus|participants|jury|witness|delegates|minister|director|class|lesson|course)) had) (?:(?:even|actually|finally|already|just|really) )?(?:begun|finished|ended|started|arrived|left|opened|closed|reached|taken|resumed|completed|returned|entered|met|departed|sat down|settled|announced|agreed|spoken|written|heard|decided|received|seen|made|said|read|turned|fallen)(?: [\p{L}’'-]+){0,6} when (?:[\p{L}’'-]+ ){1,6}\p{L}/du.exec(
      sentence,
    );
  if (time)
    offer(
      "enFronted",
      time.indices![2]![0],
      time[2]!,
      "had " + time[3],
      time[1],
    );
  // Explicit local plural subjects with an of-phrase. The following
  // verb must itself be passive; preserve the writer's existing modal.
  const ban =
    /^(Under no circumstances|On no account|In no way|At no point|Never|Rarely|Seldom|Only then) ((the (?:names|details|records|views|identities|results|findings|rights|interests|contents|terms|consequences|implications|risks|causes|effects|limits|opinions|costs) of (?:those (?:involved|concerned|affected|present|responsible|interviewed)|(?:the|a|an|our|their) (?:new |latest |previous |current |original |initial |independent |proposed |recent )?[a-z]+)) (may|might|could|can|should|must|shall|would|will|were|are|have|had)) ((?:be |been )?(?:shared|revealed|disclosed|published|recorded|considered|explained|made|ignored|discussed|overlooked|distributed|released|mentioned|forgotten|passed|withheld|presented|questioned|investigated|challenged|underestimated|taken))\b/du.exec(
      sentence,
    );
  if (ban) {
    const pre =
      ban[4] === "were" || ban[4] === "are"
        ? ""
        : ban[4] === "have" || ban[4] === "had"
          ? "been "
          : "be ";
    if ((ban[5]!.match(/^(?:be|been) /u)?.[0] ?? "") === pre)
      offer(
        "enFronted",
        ban.indices![2]![0],
        ban[2]!,
        ban[4] + " " + ban[3],
        ban[1],
      );
  }
}

// Affected objects of seem/appear can take a perfect passive infinitive.
// People who appear on stage may have a separate participial adjunct.
function perfectInfinitive(sentence: string, offer: Offer) {
  const m =
    /^(?:(?:Few|Several|Many|Most|None|Some|All|Both|Two|Three) of )?(?:the|these|those|our|their|The|These|Those|Our|Their) (?:new |initial |original |earlier |main |other )?(?:proposals|issues|concerns|questions|objections|requests|applications|findings|results|problems|complaints|claims|arguments|comments|errors|measures|reports|recommendations|amendments)(?: (?:raised|made|mentioned|discussed|submitted|proposed|presented) (?:at|in|during|by) (?:the|our|this|that) (?:last |first |recent |public )?[a-z]+)? (appear|seem) (having been) (?:addressed|considered|reviewed|ignored|answered|resolved|approved|rejected|accepted|adopted|overlooked|discussed|implemented|withdrawn|examined|corrected|included|dismissed|changed|omitted|abandoned)\b/du.exec(
      sentence,
    );
  if (m)
    offer("enEarlierPassive", m.indices![2]![0], m[2]!, "to have been", m[1]);
}

export function extendedEnglishClauses(sentence: string, offer: Offer) {
  // Agreement and the local edits below refer to the unchanged draft.
  englishSubjects(sentence, offer);
  englishFrames(sentence, offer);
  completedStudies(sentence, offer);
  reportingPassives(sentence, offer);
  precedingEvent(sentence, offer);
  // Match each span against the untouched text to preserve offsets.
  complementsAndContrasts(sentence, offer);
  linkedComparatives(sentence, offer);
  conditionalParticiples(sentence, offer);
  matrixAgreement(sentence, offer);
  embeddedPrice(sentence, offer);
  negativeOpenings(sentence, offer);
  perfectInfinitive(sentence, offer);
}
