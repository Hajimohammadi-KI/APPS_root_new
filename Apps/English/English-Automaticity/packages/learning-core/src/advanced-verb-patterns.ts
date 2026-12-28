import type { Offer } from "./advanced-writing";

// A to-infinitive can follow the trigger directly or name the person
// expected to act. A modal, a causative let/make, or help does not require
// this edit. Share one lexical check across both kinds of construction.
export const actionVerbs: ReadonlySet<string> = new Set(
  // Touch with an explicit object is a request action. Touch used as a bare noun still has no object.
  // Remain can name the action that a group has been asked to perform.
  "accept accompany achieve acknowledge address admit advise affect agree allow analyse analyze answer apologise apologize appear apply arrange arrive ask assess attend avoid become begin break bring build buy call cancel change check choose clarify clean collect come compare complete confirm consider contact continue contribute convince correct cover create decide deliver deny describe determine develop discuss distribute earn eat encourage enjoy enter establish evaluate examine exercise expect explain express face fill find finish fix follow forget forgive get give go grow handle happen hear hold identify ignore improve include increase indicate inform introduce investigate invite join justify keep know learn leave let listen live look lose make manage meet mention move obtain offer open order organise organize overcome participate pay persuade pick plan prepare present prevent print protect prove provide publish purchase put raise reach read receive recognise recognize recommend reconsider record recover reduce refuse reject remain remember remove reply report request return review revise run save say see seek sell send share show sign solve speak spend start stay stop study submit succeed suggest support take tell think touch travel try understand use visit wait walk watch win work write".split(
    " ",
  ),
);
const objects =
  /^(?:a|an|such an?|the|this|that|these|those|me|him|her|it|us|them|you|my|his|its|our|your|their|another|some|all|both|any|each|every|more|less|one|two|three|what|how|why|which|whether|where|when|who|enough|someone|something|nothing|everyone|everything)\b/u;

// An ordinary noun may follow a verb or adjective. Require the frame
// of a following action rather than changing "need support" or "hard work".
function isAction(base: string, tail: string) {
  const next = tail.trimStart();
  // A direction may follow a turn instruction, and unsure often
  // introduces a following embedded question after be.
  // A device followed by its particle identifies the requested action, including a change in volume.
  if (base === "turn")
    return /^(?:left|right|around|back|(?:the|a|an|my|your|our|their|his|her) (?:radio|music|lights?|stereo|volume|television|TV|sound|heating|air conditioning|computer|phone) (?:down|off|up|on))\b/u.test(
      next,
    );
  if (base === "be")
    return /^(?:[a-z]{3,}(?:ing|ed)|able|unsure|uncertain|unwilling|willing|ready|available|seen|done|taken|found|held|made|given|known|told|included|written|heard|won|lost|paid|sold|left|met|sent|successful|effective|possible|useful|important|true|a|an|the|in|at|on|more|less|very|there|here)(?=$|[, ])/u.test(
      next,
    );
  if (base === "have")
    return (
      /^(?:[a-z]{3,}ed|been|done|written|gone|won|taken|seen|lost|made|become|had|led|caused|found|given|known|chosen|spent|received|forgotten|told|met|left|broken|mistaken|failed|paid|sold|succeeded|built|kept|sent|shown|come|brought|begun|drawn|driven|grown|risen|fallen|run)(?=$|[, ])/u.test(
        next,
      ) || objects.test(next)
    );
  // Read the particle and a concrete form together. A literal noun like fill material is not a request.
  if (
    base === "fill" &&
    /^(?:in|out) (?:a|an|the|this|my|our|your|their) (?:short |online |new |registration |application |consent |medical |standard )?(?:form|forms|questionnaire|survey|application)\b/u.test(
      next,
    )
  )
    return true;
  // Asking questions is a complete action, even without an article.
  if (base === "ask" && /^(?:questions|permission|directions)\b/u.test(next))
    return true;
  if (!actionVerbs.has(base)) return false;
  if (objects.test(next)) return true;
  if (base === "look")
    return /^(?:after|into|at|for|through|over|forward)\b/u.test(next);
  if (base === "wait")
    return /^(?:outside|inside|here|there|until|for|at|in|by)\b/u.test(next);
  if (
    // A request to remain in a location has the same complement as stay.
    /^(?:go|travel|come|return|leave|move|arrive|walk|stay|remain|live|apply|listen|reply|speak|contribute|participate|agree|pay|apologise|apologize|prepare|arrange|study|ask|talk)$/u.test(
      base,
    )
  )
    return /^(?:to|there|here|with|for|from|in|into|abroad|at|on|home|back|out|about|before|by|until|early|later|again|together|next|as)\b/u.test(
      next,
    );
  // A clause-final noun like work or support is insufficient evidence.
  return false;
}
// A definite group of people can be the recipient of a request. The next word must still be a known action.
const personal = String.raw`(?:me|you|him|her|us|them|everyone|people|children|students|teachers|staff|employees|visitors|workers|readers|participants|members|customers|parents|applicants|users|patients|(?:the|our|their|his|her|my|your) (?:team|author|editor|director|manager|government|commission|council|board|committee|company|audience|minister|police|judge|applicants|members|students|passengers|visitors|guests|patients|participants|employees|readers|customers|pupils|travellers|staff|public|authorities))`;
const withPerson = new RegExp(
  String.raw`\b((?:ask(?:s|ed|ing)?|tell(?:s|ing)?|told|allow(?:s|ed|ing)?|advise(?:s|d)?|encourage(?:s|d)?|enable(?:s|d)?|urge(?:s|d)?|invite(?:s|d)?|require(?:s|d)?|persuade(?:s|d)?|convince(?:s|d)?|expect(?:s|ed|ing)?|remind(?:s|ed|ing)?|want(?:s|ed)?|need(?:s|ed)?|order(?:s|ed)?|force(?:s|d)?|permit(?:s|ted)?|instruct(?:s|ed)?|teach|taught|would like) ${personal})(?: not)? ([a-z]+)(?= |$|,)`,
  "dgu",
);
const direct =
  /\b(want(?:s|ed|ing)?|need(?:s|ed|ing)?|hope(?:s|d)?|hoping|fail(?:s|ed|ing)?|agree(?:s|d)?|decide(?:s|d)?|deciding|manage(?:s|d)?|plan(?:s|ned|ning)?|expect(?:s|ed|ing)?|pretend(?:s|ed|ing)?|intend(?:s|ed|ing)?|promise(?:s|d)?|refuse(?:s|d)?|attempt(?:s|ed|ing)?|offer(?:s|ed|ing)?|choose|chose|chosen|wish(?:es|ed|ing)?|would (?:like|love|prefer)|(?:[Ww]ould (?:you|they|he|she|we|I) (?:like|prefer))|(?:cannot|can['’]t|could not|couldn['’]t) afford)(?: (?:not|also|just|really|finally|still|ever|personally|simply|actually|never)){0,2} ([a-z]+)(?= |$|,)/dgu;
// Contracted negatives govern the same infinitive as is not able.
// Keep the contraction itself intact in the proposed sentence.
const adjective =
  /\b(seem(?:s|ed)?|appear(?:s|ed)?|(?:ought|[Oo]ught (?:I|she|he|we|they|you))|(?:am|is|are|be|was|were|been|(?:is|are|was|were)n['’]t|remain|remains|seems|seemed|appears|appeared) (?:(?:not|quite|very|highly|extremely|more|less|especially|increasingly|still|now|also) ){0,3}(?:able|unable|ready|eager|happy|willing|unwilling|keen|reluctant|prepared|likely|unlikely|certain|sure|supposed|expected|required|allowed|permitted|asked|told|invited|encouraged|advised|entitled|designed|intended|assumed|known|believed|thought|said|reported|considered|bound|obliged|forced|difficult|hard|easy|impossible|important|necessary|essential|possible|better|useful|safe|trying|going)|too (?:vague|young|old|late|early|expensive|difficult|dangerous|complicated|weak|small|short|long|complex|limited|narrow|ambiguous))(?: (?:not|also|ever|still|even|just|actually|fully|already|never)){0,2} ([a-z]+)(?= |$|,)/dgu;

function missingTo(sentence: string, offer: Offer) {
  for (const [pattern, key] of [
    [direct, "enToAction"],
    [withPerson, "enToAction"],
    [adjective, "enToAdjective"],
  ] as const) {
    for (const m of sentence.matchAll(pattern)) {
      const cue = m[1]!,
        word = m[2]!,
        [start, end] = m.indices![2]!;
      const lead = sentence.slice(0, m.index),
        tail = sentence.slice(end);
      // A word before a subject can be the end of a relative clause:
      // "The changes we want have made a difference." Also avoid noun
      // readings in "The plans have been released" and "a failed bid".
      if ((word === "have" || word === "be") && pattern !== adjective) continue;
      if (
        pattern === direct &&
        /\b(?:the|some|this|our|an?|their|his|your|my|new|original) $/iu.test(
          lead,
        )
      )
        continue;
      if (
        pattern === adjective &&
        /^(?:seem|appear)/u.test(cue) &&
        /^(?:in|on|at|from|to|as)\b/u.test(word)
      )
        continue;
      // In "the reports that are expected cover …", cover may be
      // the main verb. Do not extend an existing relative clause.
      // "That badly" expresses degree rather than a direct object.
      if (
        /\b(?:who|that|which)(?: (?:are|were|is|was|have been|has been|had been|may be|might be|could be|will be|currently|usually|widely|often|also|still|generally|already|legally)){0,4} $/u.test(
          lead,
        ) ||
        (/^(?:support|help|work|change|leave|pay|cover|contact|exercise|travel|study)$/u.test(
          word,
        ) &&
          /^ (?:that|this) (?:badly|much|often|frequently|urgently|quickly|soon|regularly|late|early|strongly)(?: |$|,)/u.test(
            tail,
          ))
      )
        continue;
      // Modal need has no to, even in a sentence about one person.
      // With a main verb ("needs to"), the ending still matters.
      if (
        cue === "need" &&
        /^(?: (?:not|never|only|hardly|scarcely|merely|just|no longer|neither))\b/u.test(
          sentence.slice(m.index! + cue.length),
        )
      )
        continue;
      // A time adjunct can follow a direct-object noun ("offer support
      // every day"). An omitted relative pronoun can also leave the
      // following word as the main verb ("the books we chose show…").
      if (
        /^(?:support|help|work|change|contact|exercise|study|pay|travel|order|report|review|use|cover|access|advice|reply|care|leave|return|play|practice|talk|control|aid|address|benefit|visit|time|action|increase|plan|answer|record|share|start|break|call|show|test)$/u.test(
          word,
        ) &&
        /^ (?:this|that|these|those|some|any|all|every|each|one|another|the|both|more|less|two|three) (?:day|night|year|month|week|time|season|weekend|morning|evening|afternoon|moment|summer|winter|spring|autumn|fall|hour|minute|term|semester|century|days|years|weeks|months|times|hours|minutes|mornings|afternoons|evenings|people|children|students)(?= |,|$)/u.test(
          tail,
        )
      )
        continue;
      if (
        (pattern === direct || pattern === withPerson) &&
        /(?:^| )(?:[Tt]he|[Tt]hese|[Tt]hose|[Tt]his|[Ww]hat|[Aa]ll|[Aa]ny|[Ss]ome|[Oo]ur|[Tt]heir|[Mm]y|[Ww]hich|[Tt]hat|[Yy]our|[Oo]nly|[Nn]o)(?: [a-z-]+){0,4} (?:I|we|you|they|he|she)(?: (?:do|did|don't|originally|really|most|usually|always|once|first|actually|still|also|often|finally|previously|had)){0,2} $/u.test(
          lead,
        )
      )
        continue;
      if (!isAction(word, tail)) continue;
      offer(key, start, word, "to " + word, cue);
    }
  }
}

// Pronouns in a coordinated object remain objects. Requiring an explicit
// governor and a known boundary protects "I spoke to Tom and I left".
const person = String.raw`(?:you|me|him|her|us|them|\p{Lu}\p{Ll}+|(?:the|my|our|your|his|her|their) (?:brother|sister|mother|father|friend|partner|wife|husband|son|daughter|neighbour|neighbor|teacher|colleague|manager|editor|supervisor|director|coordinator|assistant|lawyer|tutor|coach|teammate|classmate|roommate))`;
const pair = new RegExp(
  String.raw`\b((?:between|to|with|for|from|by|about|including|except|of|behind|beside|around|without|[Bb]etween|[Ww]ith|[Ff]or)(?: both)? ${person}|(?:asked|invited|told|advised|encouraged|urged|allowed|wanted|expected|invites|asks|tells|wants) (?:both )?${person}) and (I)(?=$|[, ]|’)`,
  "dgu",
);
function objectPronoun(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(pair)) {
    const [start, end] = m.indices![2]!;
    const after = sentence.slice(end);
    if (
      !after ||
      /^, (?:but|although|which|who|so|because|rather than|as well as|despite|and|not)\b/u.test(
        after,
      ) ||
      // When I starts a new clause, an intervening adverb like "today"
      // or "again" must not turn its subject into an object.
      /^ (?:today|tonight|yesterday|tomorrow|again|together|(?:last|this|next) (?:week|year|month|night|morning|evening|summer|winter)|(?:before|after|during|until|at|for|since) (?:the |our |my |their )?(?:class|meeting|party|conference|ceremony|lesson|presentation|hearing|event|debate|trial|concert|interview|exam|work|lunch|dinner|school|midnight|noon|years|months))(?=$|,)/u.test(
        after,
      ) ||
      (/^ to (?:join|come|meet|stay|attend|leave|help|explain|provide|participate|submit|sign|discuss|read|prepare|return|speak|take|collect|bring|wait|present|call|visit|write)\b/u.test(
        after,
      ) &&
        !/^(?:between|to|with|for|from|by|about|including|except|of|behind|beside|around|without) /iu.test(
          m[1]!,
        ))
    )
      offer("enMe", start, "I", "me");
  }
}

// A number can denote one amount of time, money, or distance. Restrict
// existential agreement to unambiguously countable nouns, with no change
// to the speaker's time frame. Contractions remain untouched.
function countableSubjects(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b[Tt]here (is|was|has)(?: (?:still|already|never|also|probably|always|usually|recently|now|only|not|at least|more than|nearly|about|almost|exactly)){0,3}( been)? (several|many|various|few|a few|both|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|[2-9]|[1-9]\d+)(?: (?:other|different|possible|main|important|further|additional|new|recent|major|serious|significant|distinct|alternative|good|valid|simple|strong|similar|clear|unresolved|independent|separate|previous|relevant|related|potential)){0,3} (reasons|examples|people|children|students|teachers|guests|participants|members|cases|questions|problems|issues|places|options|factors|points|differences|ways|things|advantages|disadvantages|benefits|risks|challenges|opportunities|changes|errors|consequences|solutions|alternatives|difficulties|obstacles|explanations|possibilities|arguments|approaches|proposals|attempts|applications|complaints|studies|reports|sources|schools|rooms|seats|tickets|shops|restaurants|houses|buildings|books|documents|files|requests|replies|details|events|steps|services|courses|openings|causes)(?=[ ,]|$)/dgu,
  )) {
    if ((m[1] === "has") !== !!m[2]) continue;
    offer(
      "enThere",
      m.indices![1]![0],
      m[1]!,
      m[1] === "is" ? "are" : m[1] === "was" ? "were" : "have",
      m[3] + " … " + m[4],
    );
  }
}

export function reviewEnglishFrames(sentence: string, offer: Offer) {
  // Offsets always refer to the unmodified input seen by the learner.
  missingTo(sentence, offer);
  objectPronoun(sentence, offer);
  countableSubjects(sentence, offer);
}
