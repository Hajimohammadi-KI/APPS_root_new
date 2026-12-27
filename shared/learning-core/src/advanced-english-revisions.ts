// Word order and choice of verb form depend on the complete clause. Restrict
// these checks to known governors, roles and boundaries in the original text.
import type { Offer } from "./advanced-writing";

// A reported question about a journey keeps the tense of did on its lexical
// verb. The subject and any following date or destination stay unchanged.
function journeyQuestion(sentence: string, offer: Offer) {
  const m =
    /\b(?:ask(?:s|ed)?(?: me| us| them| him| her| you)?|know|knew|known|wonder(?:s|ed)?|remember(?:ed)?|found out|understood|told (?:me|us|him|her|them)|explain(?:ed)?) (what time|when|where|why|how) (did ((?:the|their|our|my|your|his|her) (?:(?:first|last|next|early|late|morning|evening|night|local|express|return|delayed|connecting) ){0,2}(?:bus|train|coach|plane|flight|ferry|ship|boat|taxi|tram|journey|trip)) (arrive|depart|leave|land|start|end|begin|run|finish|return|go|come|take off))(?=$|,| (?:yesterday|last|that|early|late|on|in|at|from|for|before|after|during|when|while)\b)/du.exec(
      sentence,
    );
  if (!m) return;
  // Direct quoted questions carry no governor at this boundary. Do not remove
  // emphatic did after a subject or apply a regular ending to an irregular verb.
  const past: Readonly<Record<string, string>> = {
    leave: "left",
    begin: "began",
    run: "ran",
    go: "went",
    come: "came",
    "take off": "took off",
  };
  const verb = m[4]!;
  offer(
    "enEmbeddedDid",
    m.indices![2]![0],
    m[2]!,
    m[3] + " " + (past[verb] ?? verb + (verb.endsWith("e") ? "d" : "ed")),
    m[1],
  );
}

// An inanimate subject receives the action. Require the conditional result
// after a comma so that an independent question beginning with Had is left alone.
function conditionalPassive(sentence: string, offer: Offer) {
  const m =
    // Account for modified costs and for organizations acting as the subject of the result clause.
    // A risk or consequence can be the recipient of an explanation in a counterfactual.
    /^(?:Had the|If the) (?:new |final |correct |exact |original |extra |additional |estimated )?(?:venue|location|time|deadline|date|address|price|cost|route|amount|reason|requirement|condition|change|decision|plan|rule|policy|procedure|schedule|meeting|event|risks|consequences|implications|conditions|costs|details|requirements|reasons|options|rules|changes|terms) (had )?(?:not |already |never |only )?been (specify|clarify|announce|explain|confirm|publish|state|mention|communicate|approve|cancel|postpone|include|describe|identify|report|make|give)(?=(?: (?:on|in|by|to|at|from|before|earlier|sooner|clearly|more|well|explicitly|in writing)\b[^,;:]{0,62})?, (?:I|you|he|she|we|they|it|the (?:result|outcome|decision|situation|response|board|committee|company|manager|director|council)) (?:would|might|could|should)(?:n['’]t)? (?:not |never |probably |still )?have\b)/du.exec(
      sentence,
    );
  if (!m || sentence.startsWith("If ") !== Boolean(m[1])) return;
  const verb = m[2]!;
  const irregular: Readonly<Record<string, string>> = {
    make: "made",
    give: "given",
    cancel: "cancelled",
  };
  const part =
    irregular[verb] ??
    (verb.endsWith("y")
      ? verb.slice(0, -1) + "ied"
      : verb + (verb.endsWith("e") ? "d" : "ed"));
  offer("enPastPassiveCondition", m.indices![2]![0], verb, part, verb);
}

// When do supports an embedded question it disappears, so preserve the
// number of the head on the lexical verb. A direct question has no frame.
function degreeQuestion(sentence: string, offer: Offer) {
  const match =
    // Transfer the tense of embedded did even when the main reporting clause is in the past.
    /\b(?:is (?:not |still |not yet )?clear|(?:is|was|remains|remained) (?:unclear|uncertain)|(?:cannot|can['’]t|could not|couldn['’]t) (?:yet )?(?:tell|say|establish|determine|know)|(?:do|does) not know|uncertain|wonder(?:s|ed)?|asked) (to what extent) ((does|do|did) ((?:the|this|that|these|those|our|their) (?:new |recent |available |proposed |current )?(evidence|survey|surveys|review|reviews|study|report|analysis|change|policy|proposal|measure|finding|result|model|studies|reports|changes|policies|proposals|measures|findings|results|models)) (support|represent|reflect|affect|explain|address|influence|justify|cover|confirm|account for|apply to))(?= (?:the|a|an|this|that|these|those|our|their|your|its|present|current|future|local|other|different|real|existing|actual|observed|recent|younger|older|such|all|both|any|each)\b)/du.exec(
      sentence,
    );
  if (!match) return;
  const single =
    /^(?:evidence|survey|review|study|report|analysis|change|policy|proposal|measure|finding|result|model)$/u.test(
      match[5]!,
    );
  // Did is independent of number. Explicit irregular spelling applies to the whole predicate.
  if (match[3] === "did") {
    const verb = match[6]!;
    const past: Readonly<Record<string, string>> = {
      "apply to": "applied to",
      "account for": "accounted for",
      justify: "justified",
    };
    offer(
      "enEmbeddedDid",
      match.indices![2]![0],
      match[2]!,
      match[4] + " " + (past[verb] ?? verb + (verb.endsWith("e") ? "d" : "ed")),
      match[1],
    );
    return;
  }
  if ((match[3] === "does") !== single) return;
  // Do not change the preposition of a multiword predicate.
  const predicate = match[6]!;
  const third: Readonly<Record<string, string>> = {
    "account for": "accounts for",
    "apply to": "applies to",
    justify: "justifies",
    address: "addresses",
  };
  const finite = single ? (third[predicate] ?? predicate + "s") : predicate;
  offer(
    "enIndirectDegree",
    match.indices![2]![0],
    match[2]!,
    match[4] + " " + finite,
    match[1],
  );
}

// Read only an immediately governed, transitive action. Exclude a noun
// after to, a recipient of a recommendation and passive appointments.
function governedAction(sentence: string, offer: Offer) {
  // Following the preposition in look forward to, hear from/about is
  // an activity. Keep a person as recipient and do not touch future plans.
  const anticipation =
    /\b(?:look|looks|looked|looking) forward to (hear) (?:from|about) (?=(?:you|him|her|them|us|my|the|our|their|your|this|that|an?|more|what|how)\b)/du.exec(
      sentence,
    );
  if (anticipation)
    offer(
      "enActionIng",
      anticipation.indices![1]![0],
      "hear",
      "hearing",
      "look forward to",
    );

  for (const m of sentence.matchAll(
    // Questions with mind already use the request rule, which supplies its own example.
    // A named reviewer can recommend an action in the active voice. A passive recommendation remains unchanged.
    // An unmodified name of a meal is a complete object after a meal-preparation verb.
    /(?:^|, (?:so |but |and )?)(?:I|[Hh]e|[Ss]he|[Ww]e|[Yy]ou|[Tt]hey|(?:the|The|our|Our|their|Their) (?:reviewers|reviewer|editor|editors|panel|chair|board|committee|teacher|director|manager|agency|adviser|advisor|doctor|tutor|group|team|consultants|experts|researchers)) (?:also |then |eventually |finally |strongly )?(end(?:s|ed)? up|recommend(?:s|ed)?) (to (take|buy|spend|water|close|open|send|bring|check|replace|write|book|read|sign|share|hold|finish|pay|visit|sell|change|use|cancel|give|leave|move|turn|pass|return|review|remove|call|try|see|contact|help|repair|fix|cook|wash|clean|rewrite|revise|publish|consider|train|paint|build))(?= (?:me|us|him|them|you|it|another|your|my|our|his|her|their|that|this|these|those|the|a|an|some|both|any|more|less|all|someone|something|two|three|breakfast|lunch|dinner|supper)\b)/dgu,
  )) {
    const verb = m[3]!;
    // Keep both vowels in seeing and double l in the British example.
    const ing =
      verb === "see"
        ? "seeing"
        : verb === "cancel"
          ? "cancelling"
          : verb.replace(/e$/u, "") + "ing";
    offer("enGerund", m.indices![2]![0], m[2]!, ing, m[1]);
  }
  // With an action following refuse, the perfect belongs to the refusal.
  // Leave “have refuse to collect” alone where refuse can mean rubbish.
  const past =
    /\b(?:I|[Hh]e|[Ss]he|[Yy]ou|[Ww]e|[Tt]hey|(?:the|some|both|several|many|all|my|our|their) (?:members|participants|students|witnesses|friends|workers|parents|colleagues|residents)) (?:would|might|could|should|must)(?:n['’]t| not)? have (refuse) to (?:go|participate|act|agree|answer|cooperate|join|pay|sign|leave|attend|return|take part|speak|work|testify|vote|serve|accept|resign|appear|stay|comply)\b/du.exec(
      sentence,
    );
  if (past) offer("enPerfect", past.indices![1]![0], past[1]!, "refused");
}

// An explicit unit after by identifies a passive change of value.
// The noun "an increase" and active "may increase" have different frames.
function changeOfValue(sentence: string, offer: Offer) {
  const change =
    /\b(?:the|its|our|their|this|that|[Tt]he) (?:total |new |annual |monthly |original |proposed )?(?:fees?|budget|prices?|rates?|payment|amount|costs?|salary|salaries|charges?|rent|funding|tax|allowance|limit|capacity|fines?|income|wages?) (?:may|might|would|could|will|should|must|can) (?:not |also |then |probably )?be (increase|decrease|raise|reduce|lower|adjust|change|extend|cut) by (?=(?:[£€$]?\d+|one|two|three|four|five|ten|half|a third|a quarter)\b)/du.exec(
      sentence,
    );
  if (change && change[1] !== "cut") {
    const verb = change[1]!;
    offer(
      "enPassive",
      change.indices![1]![0],
      verb,
      verb + (verb.endsWith("e") ? "d" : "ed"),
    );
  }
  // A reported increase is not the same as the comment "it is easier
  // for children". Require a verb and one of its objects here.
  const ease =
    /\b(?:make|made|makes|has made|had made) it (?:much |a little |far |even |considerably )?(?:easier|harder|more difficult|possible|impossible) (for) (?=(?:meet (?:friends|people|clients|colleagues|customers|my|your|our|their)|get (?:home|to |a |an |the )|find (?:housing|work|a |an |the )|buy (?:tickets|the |a |an )|reach (?:the |our |my )|use (?:public |the |a |an ))\b)/du.exec(
      sentence,
    );
  if (ease) offer("enEase", ease.indices![1]![0], "for", "to");
}

// An initial Only when clause is followed by inversion in the main
// clause. A direct embedded question or a subject beginning Only is different.
function onlyWhen(sentence: string, offer: Offer) {
  const m =
    // Preserve the complete of-phrase when the subject moves behind did.
    /^Only when (?:the|our|these|those) (?:original |full |first |new |final |official |relevant |missing |complete )?(?:report|document|file|record|records|documents|reports|data|findings|figures|results|details|notes|files|transcripts|letters|minutes|numbers|statistics|reviews|facts) (?:was|were|had been) (?:finally |first |actually |officially )?(?:released|published|made available|made public|disclosed|examined|reviewed|checked|compared|analysed|analyzed|verified|found|presented),? ((?:the|these|those|our|their|its) (?:real |full |main |true |underlying )?(?:problem|problems|importance|impact|scale|issue|issues|implications|errors|consequences|contradictions|discrepancies|difference|differences|risk|risks|reason|reasons|mistake|mistakes|cause|causes|truth|extent|limitations)(?: of (?:the|this|our) (?:problem|damage|loss|impact|delay|risk|error|changes|losses|situation|crisis|issue))?) (became) (?:fully |quite |entirely |immediately |really )?(?:clear|obvious|known|apparent|visible|evident|public|undeniable)(?=$|[, ])/du.exec(
      sentence,
    );
  if (m)
    offer(
      "enOnlyWhen",
      m.indices![1]![0],
      m[1] + " " + m[2],
      "did " + m[1] + " become",
      "Only when",
    );
}

// A personal decision to act is different from managing a service, refusing
// paying customers entry or being considered to have a qualification.
function intendedActions(sentence: string, offer: Offer) {
  for (const m of sentence.matchAll(
    /\b(?:I|[Hh]e|[Ss]he|[Ww]e|[Yy]ou|[Tt]hey|(?:the|several|some|many|[Tt]wo|[Tt]hree|our|[Tt]he) (?:residents|participants|students|team|members|people|passengers|workers|guests|staff|manager|visitors)) (?:had |have |has |also |already |eventually |finally |still |even )?(managed|refused) (raising|finding|leaving|paying|showing|following|signing|buying|getting|opening|closing|reaching|collecting|helping|providing|submitting|sending|using|returning|answering|completing|reading|sharing|solving|finishing|saving)(?= (?:enough |the |our |a |an |this |that |some |more |my |their |your |his |her |its |these |those |both |all |us\b|me\b|it\b|them\b|him\b|her\b))/dgu,
  )) {
    const gerund = m[2]!;
    // The second -ing form might be a noun or a participle inside a different
    // construction. Require an overt object right here and a finite governor.
    const restored: Readonly<Record<string, string>> = {
      raising: "raise",
      leaving: "leave",
      getting: "get",
      closing: "close",
      providing: "provide",
      submitting: "submit",
      using: "use",
      completing: "complete",
      sharing: "share",
      solving: "solve",
      saving: "save",
    };
    const base = restored[gerund] ?? gerund.slice(0, -3);
    offer(
      m[1] === "managed" ? "enManaged" : "enToAction",
      m.indices![2]![0],
      gerund,
      "to " + base,
      m[1],
    );
  }
  // Consider + contemplated action has no intervening object. Exclude
  // "considered it ...", "was considered to ..." and purpose clauses.
  for (const m of sentence.matchAll(
    /\b(?:I|[Hh]e|[Ss]he|[Ww]e|[Yy]ou|[Tt]hey) (?:(?:would|could|might|should) )?(?:(?:have|had|has|never|also|even|seriously|briefly) ){0,3}(considered|consider|considers) (to (stay|leave|move|return|resign|withdraw|apply|wait|retire|travel|go|study|work|take|accept|join|cancel|change|buy|sell|start|stop|switch))(?=$|,| (?:early|late|before|after|again|to|for|with|in|at|on|from|the|my|our|another|an?|their|his|her|home|here|there|longer)\b)/dgu,
  )) {
    const verb = m[3]!;
    const spelling: Readonly<Record<string, string>> = {
      travel: "travelling",
      cancel: "cancelling",
      stop: "stopping",
    };
    offer(
      "enGerund",
      m.indices![2]![0],
      m[2]!,
      spelling[verb] ?? verb.replace(/e$/u, "") + "ing",
      m[1],
    );
  }
  // Named people and a governing verb establish an infinitive. Keep to +
  // adjective or noun phrases (such as to accepted practice) outside the edit.
  const prompted =
    /\b(prompted|encouraged|persuaded|forced|advised|enabled|asked|told|urged|allowed|invited|wanted|expected|reminded) (?:me|you|us|them|him|her) to (refused|accepted|considered|decided|signed|applied|changed|agreed|stayed|declined|withdrew|left|went|took|gave|made|came|wrote|chose|said)(?=$|,| (?:the|a|an|this|my|our|their|your|his|her|these|those|me|us|them|it|to|that|early|later|before|after|for|with|at|on|home|again)\b)/du.exec(
      sentence,
    );
  if (prompted) {
    const forms: Readonly<Record<string, string>> = {
      refused: "refuse",
      accepted: "accept",
      considered: "consider",
      decided: "decide",
      signed: "sign",
      applied: "apply",
      changed: "change",
      agreed: "agree",
      stayed: "stay",
      declined: "decline",
      withdrew: "withdraw",
      left: "leave",
      went: "go",
      took: "take",
      gave: "give",
      made: "make",
      came: "come",
      wrote: "write",
      chose: "choose",
      said: "say",
    };
    const word = prompted[2]!;
    offer(
      "enInflectedAction",
      prompted.indices![2]![0],
      word,
      forms[word]!,
      prompted[1],
    );
  }
  // Remain is not an ordinary direct object here. A fixed frame excludes a
  // relative clause such as "the students she asked remain quiet".
  const request =
    /(?:^|, )(?:I|[Hh]e|[Ss]he|[Ww]e|[Yy]ou|[Tt]hey|[Tt]he (?:officer|chair|chairperson|teacher|director|manager|doctor|guide|driver|judge|police|speaker|organiser|organizer|instructor|supervisor|host)) (asked|told|urged|ordered|requested|advised|encouraged|expected) (?:me|us|him|her|them|you|everyone|the (?:students|children|passengers|participants|guests|audience|visitors|residents)) (remain|stay|keep) (?=silent|quiet|calm|still|seated|inside|outside|awake|safe|together|patient|away)/du.exec(
      sentence,
    );
  if (request)
    offer(
      "enToAction",
      request.indices![2]![0],
      request[2]!,
      "to " + request[2],
      request[1],
    );
}

// Leave genuine choices to the author. All three messages compare the
// same two readings without rewriting the draft or awarding credit.
export function englishContextChoice(
  text: string,
  support: "fa" | "en" | "de",
) {
  // The reporting event and the missing object both lie in the past.
  // Show the simple past and the anterior reading without inventing time.
  if (
    /\b(?:[Ii]t turned out|[Ii]t became clear|[Ww]e learned|I (?:realised|realized|discovered|noticed)) that (?:I|we|they|you) have left (?:my|our|the|their|your|an?) [^.!?;,]{1,76} the (?:previous|preceding) (?:year|week|day|evening|night|morning|afternoon)(?=$|[.,?!;])/u.test(
      text,
    )
  )
    return {
      fa: "گذاشتن یا جا گذاشتن وسیله پیش از کدام رویداد بود؟ برای یک رویداد تمام‌شده در گذشته left و برای تأکید بر زودتر اتفاق افتادن آن had left را مقایسه کن.",
      en: "When did you leave the item? Compare left for a finished event with had left to stress that it happened before another past event.",
      de: "Wann wurde der Gegenstand zurückgelassen? Vergleiche left für ein abgeschlossenes Ereignis mit had left für die Betonung der Vorzeitigkeit.",
    }[support];
  // Regret to tell can introduce news now. Even with a later reference
  // to silence, do not claim the writer has already delivered that news.
  if (
    /\bI regret to tell [^.!?]{1,130}[.!?] I wish I (?:had (?:kept quiet|remained silent|said nothing)|hadn['’]t (?:said|told|spoken)|had not (?:said|told|spoken))\b/u.test(
      text,
    )
  )
    return {
      fa: "خبر را همین حالا می‌دهی یا از گفتن قبلی آن پشیمانی؟ regret to tell برای اعلام خبر است. regret telling به کاری برمی‌گردد که انجام داده‌ای.",
      en: "Are you giving news now or sorry you spoke earlier? Compare regret to tell for an announcement with regret telling for a past action.",
      de: "Teilst du jetzt eine Nachricht mit oder bereust du etwas Gesagtes? Vergleiche regret to tell für die Mitteilung mit regret telling für die frühere Handlung.",
    }[support];
  const memory =
    /\bI forgot (calling|writing|paying|sending|telling|inviting|contacting|asking|phoning) [^.!?]{1,105}[.!?] +I (?:still )?(?:haven['’]t|have not|never|didn['’]t|did not) (?:yet )?(called|written|paid|sent|told|invited|contacted|asked|phoned|call|write|pay|send|tell|invite|contact|ask|phone)\b/u.exec(
      text,
    );
  if (memory) {
    const actions: Readonly<Record<string, readonly [string, string]>> = {
      calling: ["call", "called"],
      writing: ["write", "written"],
      paying: ["pay", "paid"],
      sending: ["send", "sent"],
      telling: ["tell", "told"],
      inviting: ["invite", "invited"],
      contacting: ["contact", "contacted"],
      asking: ["ask", "asked"],
      phoning: ["phone", "phoned"],
    };
    const forms = actions[memory[1]!]!;
    if (forms.includes(memory[2]!)) {
      const duty = "forgot to " + forms[0],
        past = "forgot " + memory[1];
      return {
        fa:
          "کار را انجام ندادی یا انجامش را به خاطر نمی‌آوری؟ جملهٔ بعدی به انجام‌نشدن اشاره دارد. برای کارِ انجام‌نشده از " +
          duty +
          " و برای خاطرهٔ کاری که انجام شده از " +
          past +
          " استفاده کن.",
        en:
          "Did the task slip your mind, or did you forget doing it? Your next sentence suggests " +
          duty +
          " for a missed task. Use " +
          past +
          " for an action you did but cannot recall.",
        de:
          "Hast du eine Aufgabe vergessen oder die Erinnerung daran? Der nächste Satz spricht für " +
          duty +
          " bei einer versäumten Aufgabe. Mit " +
          past +
          " geht es um eine Handlung, an die du dich nicht erinnerst.",
      }[support];
    }
  }
  // Distinguish an unreal past from an expression of willingness. Never
  // silently replace the modal in a polite request, a wish or a quotation.
  const past =
    /\bIf (I|you|he|she|we|they) would have (seen|known|noticed|read|heard|understood|checked|realised|realized|taken|received|left|arrived|paid|prepared|remembered|asked|accepted|applied|studied)\b[^,;.!?]{0,85}, (?:I|you|he|she|we|they|it) (?:would|might|could|should)(?: not|n['’]t)? have\b/u.exec(
      text,
    );
  if (past) {
    const sample = "If " + past[1] + " had " + past[2];
    return {
      fa:
        "اگر دربارهٔ یک اتفاق فرضی در گذشته می‌نویسی، شرط را با " +
        sample +
        " بساز و would یا فعل وجهی دیگر را برای نتیجه نگه دار. آیا منظورت همین است یا تأکید بر تمایل کسی؟",
      en:
        "Is this an unreal past event? For a standard past condition start with " +
        sample +
        " and keep would or another modal in the result. A willingness reading is different.",
      de:
        "Meinst du eine nicht eingetretene Bedingung in der Vergangenheit? Beginne dann mit " +
        sample +
        " und behalte would oder das andere Modalverb im Folgesatz. Bei Bereitschaft ist die Bedeutung anders.",
    }[support];
  }
  // A dated event alone does not determine whether knowledge still holds.
  if (
    /\bIf I knew (?:that |about )[^,;.!?]{1,96}\b(?:yesterday|last (?:week|month|year)|the day before)\b[^,;.!?]{0,28}, I (?:would|might|could|should)(?: not|n['’]t)? have\b/u.test(
      text,
    )
  )
    return {
      fa: "دانستن مربوط به همان زمان بود یا هنوز برقرار است؟ برای گذشتهٔ خلاف واقع If I had known و برای شرطی که اکنون هم برقرار است If I knew را مقایسه کن. زمان نتیجه را حفظ کن.",
      en: "Was this about what you knew then or what you know now? Compare If I had known for an unreal past condition with If I knew for a present condition. Keep your result in the past.",
      de: "Geht es um dein damaliges oder dein heutiges Wissen? Vergleiche If I had known für die Vergangenheit mit If I knew für eine gegenwärtige Bedingung. Die Folge bleibt in der Vergangenheit.",
    }[support];
  // A result could still be pending. Teach both time frames after the same
  // modal, including the original polarity, rather than inserting have by default.
  const result =
    /(?:^|[.!?] +)(?:Had (?:I|you|he|she|we|they)|If (?:I|you|he|she|we|they) had) [^,;.!?]{2,94}, (?:I|you|he|she|we|they|it|the (?:committee|panel|board|team|company|director|authorities|manager|office|school)) ((?:might|would|could|should)(?: not|n['’]t)?) (considered|accepted|rejected|approved|reviewed|received|processed|signed|examined|discussed|noticed|returned|chosen|hired|selected|invited|called) (?:it|them|me|us|him|her|you|my|the|our|this|that)\b/u.exec(
      text,
    );
  if (result) {
    const part = result[2]!,
      base =
        (
          {
            chosen: "choose",
            approved: "approve",
            received: "receive",
            noticed: "notice",
            hired: "hire",
            invited: "invite",
          } as Record<string, string>
        )[part] ?? part.slice(0, -2);
    const then = result[1] + " have " + part,
      now = result[1] + " " + base;
    return {
      fa:
        "نتیجه مربوط به گذشته است یا هنوز امکان دارد؟ برای نتیجهٔ گذشته " +
        then +
        " و برای حال یا آینده " +
        now +
        " را مقایسه کن.",
      en:
        "Would this have happened earlier, or could it still happen? Compare " +
        then +
        " for a past result with " +
        now +
        " for now or later.",
      de:
        "Wäre die Folge schon eingetreten oder ist sie noch möglich? Vergleiche " +
        then +
        " für eine frühere Folge mit " +
        now +
        " für jetzt oder später.",
    }[support];
  }
  // A numbered series is usually presented as one unit. Leave a
  // collective reading to the writer while showing formal agreement.
  if (
    /(?:^|[.!?] +)A series of (?:smaller |larger |recent |independent |new |controlled |short |separate )?(?:studies|tests|experiments|lectures|measures|reports|changes|trials|meetings|workshops|interviews|investigations|reviews) have (?:(?:since|already|now|just|recently|also|not|never) ){0,2}been (?:completed|held|carried out|conducted|scheduled|planned|published|announced|introduced|commissioned|proposed)\b/u.test(
      text,
    )
  )
    return {
      en: "Do you mean one series? For a single sequence, A series takes has in formal writing. If the individual items are the subject, name them directly and keep have.",
      fa: "منظورت یک مجموعه است؟ اگر یک رشته رویداد را در نظر داری، در نوشتار رسمی با A series از has استفاده کن. اگر خود اعضای مجموعه فاعل‌اند، مستقیم نامشان را بیاور و have را نگه دار.",
      de: "Meinst du eine einzige Reihe? Dann steht bei A series im formellen Text has. Wenn die einzelnen Elemente das Subjekt sind, nenne sie direkt und behalte have.",
    }[support];
  // An -ing modifier after Neither can be legitimate before another
  // predicate. Only ask about a missing finite verb in a closed fragment.
  const unfinished =
    /(?:^|[.!?] +)Neither of (?:the|these|our|those) two (?:models|studies|estimates|accounts|reports|theories|approaches|arguments|explanations|surveys|articles) (explaining|accounting for|addressing|describing|representing|covering|supporting) (?:the|a|an|this|that) (?:late |recent |sudden |unexpected |large |observed |main )?(?:surge|difference|increase|change|decline|result|outcome|finding|effect|discrepancy|pattern|issue|problem|hypothesis|claim)(?: in (?:demand|supply|prices|costs|sales|income|output|participation))?(?:[.!?]|$)/u.exec(
      text,
    );
  if (unfinished) {
    const forms: Readonly<Record<string, readonly [string, string]>> = {
      explaining: ["explains", "explain"],
      "accounting for": ["accounts for", "account for"],
      addressing: ["addresses", "address"],
      describing: ["describes", "describe"],
      representing: ["represents", "represent"],
      covering: ["covers", "cover"],
      supporting: ["supports", "support"],
    };
    const [single, base] = forms[unfinished[1]!]!;
    return {
      en:
        "What is the main verb of this sentence? Use " +
        single +
        " for a formal statement or can " +
        base +
        " for ability. Keep the -ing form if another finite verb follows.",
      fa:
        "فعل اصلی جمله کدام است؟ برای یک گزارهٔ رسمی " +
        single +
        " و برای بیان توانایی can " +
        base +
        " را مقایسه کن. اگر بعد از عبارت، فعل صرف‌شدهٔ دیگری می‌آوری، شکل ing می‌تواند بماند.",
      de:
        "Welches Verb trägt die Aussage? Vergleiche " +
        single +
        " als formelle Aussage mit can " +
        base +
        " für eine Fähigkeit. Bei einem eigenen Hauptverb kann die Form auf -ing stehen bleiben.",
    }[support];
  }
  // A plural verb with neither of is common in conversation. The writer
  // decides register, so show the formal singular as a choice only.
  const neither =
    /(?:^|[.!?] +)Neither of (?:the|these|those|our|their) (?:two )?(?:studies|trials|reports|tests|surveys|findings|plans|accounts|approaches|models|examples|proposals|methods|experiments|results) (provide|suggest|offer|show|give|support|explain|confirm|indicate|include|present|address)\b/u.exec(
      text,
    );
  if (neither) {
    const singular = neither[1] + (neither[1] === "address" ? "es" : "s");
    return {
      fa:
        "متنت رسمی است یا گفتاری؟ در نوشتار رسمی برای Neither of فعل مفرد " +
        singular +
        " را در نظر بگیر. فعل جمع هم در گفتار رایج است.",
      en:
        "Is this formal writing or conversation? With Neither of, consider the singular " +
        singular +
        " for formal writing. A plural verb is also common in speech.",
      de:
        "Schreibst du formell oder eher mündlich? Bei Neither of passt im formellen Text der Singular " +
        singular +
        ". Im Gespräch ist auch der Plural üblich.",
    }[support];
  }
  // Two singular nouns can be separated from their verb by plural nouns.
  // Give the formal agreement preference without erasing a spoken variant.
  if (
    /(?:^|[.!?] +)Neither the (?:distribution|delivery|supply|collection|publication|quality|availability|amount|cost) of (?:goods|supplies|books|products|food|services|funds|materials|reports|resources|data|information) nor the (?:projected |estimated |predicted |expected |recent )?(?:rise|fall|increase|change|decrease|decline) in (?:prices|costs|demand|supply|profits|revenue|sales|income|production|spending) have been (?:examined|considered|discussed|reviewed|assessed|investigated|estimated|published|confirmed|reported|challenged)\b/u.test(
      text,
    )
  )
    return {
      fa: "این متن رسمی است؟ دو هستهٔ اسمی در ساختار neither … nor مفردند. عبارت‌های دارای of و in را موقتاً کنار بگذار و برای نوشتار رسمی has been را بررسی کن.",
      en: "Writing formally? Both heads joined by neither … nor are singular. Set aside the of and in phrases and consider has been in formal writing.",
      de: "Schreibst du formell? Die beiden mit neither … nor verbundenen Kerne sind Singular. Lies den Satz ohne die of- und in-Gruppen und prüfe has been für einen formellen Text.",
    }[support];
}

// Read the word introducing the embedded question and carry the
// tense of do over to the action. Never transform a direct question or
// a subject question ("who did the work?").
function timetableAndRecall(sentence: string, offer: Offer) {
  const present =
    /\b(?:tell (?:me|us|them|him|her)|know|knows|remember|explain|wonder|confirm|ask|asks|asked|check|find out) (when|what time|where|why) (does ((?:the|my|our|your) (?:(?:first|last|next|early|late|local|express|night|morning|evening|direct|connecting|return) ){0,2}(?:bus|train|plane|tram|flight|ferry|coach|ship|class|lesson|course|meeting|trip|concert|tour|match|show|event|film|performance|lecture)) (leave|arrive|depart|land|start|end|begin|run|finish|stop|return|go|come|take off))(?=$|,| (?:tomorrow|today|tonight|on|at|before|after|this|from|for|in|to|during|next|each|every|usually)\b)/du.exec(
      sentence,
    );
  if (present) {
    const base = present[4]!;
    const main =
      base === "take off"
        ? "takes off"
        : base + (/(?:sh|o)$/u.test(base) ? "es" : "s");
    offer(
      "enIndirectDegree",
      present.indices![2]![0],
      present[2]!,
      present[3] + " " + main,
      present[1],
    );
  }
  // An explicit person is the subject of the recalled action. Retain
  // the original object and use an attested, not inferred, past form.
  const memory =
    /\b(?:cannot|can['’]t|could not|couldn['’]t|do not|don['’]t) (?:quite |really |even )?(?:recall|remember|say|explain) (where|why|when|how) (did (I|we|you|he|she|they) (leave|send|put|place|sign|hide|buy|take|write|give|bring|keep|find|see|lose|meet|tell|say|pay|receive|book|read|submit))(?= (?:the|an?|this|that|my|our|their|your|his|her|these|those|it|him|her|them|us|me|you)\b)/du.exec(
      sentence,
    );
  if (memory) {
    const past: Readonly<Record<string, string>> = {
      leave: "left",
      send: "sent",
      put: "put",
      place: "placed",
      sign: "signed",
      hide: "hid",
      buy: "bought",
      take: "took",
      write: "wrote",
      give: "gave",
      bring: "brought",
      keep: "kept",
      find: "found",
      see: "saw",
      lose: "lost",
      meet: "met",
      tell: "told",
      say: "said",
      pay: "paid",
      receive: "received",
      book: "booked",
      read: "read",
      submit: "submitted",
    };
    offer(
      "enEmbeddedDid",
      memory.indices![2]![0],
      memory[2]!,
      memory[3] + " " + past[memory[4]!]!,
      memory[1],
    );
  }
}

// A measured period, not "since two years ago" or "since a year after
// the move". Require a continuing perfect and a closed time expression.
function durationAndCondition(sentence: string, offer: Offer) {
  const duration =
    /\b(?:have|has|had|I['’]ve|we['’]ve|you['’]ve|they['’]ve|she['’]s|he['’]s) (?:(?:already|now|only|just|also) ){0,2}(?:been (?:living|working|staying|waiting|studying|learning|teaching|travelling|traveling|reading|looking|trying|training|practising|practicing|running)|lived|worked|stayed|waited|studied|known|taught|used|owned|been) (?:(?:here|there|abroad|together|away|alone|English|German|him|her|them|each other|in (?:this|the|our) (?:area|neighbourhood|neighborhood|country|city|town|company|house|apartment|office|school|department)|in \p{Lu}[\p{L}-]+|at (?:home|school|work|university)) ){0,2}(since) (?=(?:almost |nearly |about |around |over |more than |less than |exactly |roughly )?(?:(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|several|many|\d{1,3}) (?:minutes|hours|days|weeks|months|years)|(?:a|one) (?:minute|day|week|month|year)|(?:an|one) hour)(?: now)?(?:$|,| (?:and|but|so|because|without|although|while)\b))/du.exec(
      sentence,
    );
  if (duration) offer("enDuration", duration.indices![1]![0], "since", "for");
  // A past condition needs an actual hypothetical result. Do not treat
  // the object of had in a causative clause as the lexical verb.
  const past =
    /\b[Ii]f (?:I|she|he|we|they|you) had (?:not |only |just |already )?(remember|agree|decide|manage|fail|plan|offer|try|ask|promise|refuse|want|arrange|choose|forget) to (?=[a-z]+\b)/du.exec(
      sentence,
    );
  if (
    past &&
    /\b(?:would|could|might|should)(?:n['’]t)? (?:not |never |also )?(?:have|be)\b/u.test(
      sentence,
    )
  ) {
    const verb = past[1]!,
      special: Readonly<Record<string, string>> = {
        plan: "planned",
        try: "tried",
        choose: "chosen",
        forget: "forgotten",
      };
    const part = special[verb] ?? verb + (verb.endsWith("e") ? "d" : "ed");
    offer("enConditionalAction", past.indices![1]![0], verb, part, part);
  }
}

// These prepositions take an action. Restrict look forward to to a
// familiar greeting or activity rather than a physical change of view.
function statedActions(sentence: string, offer: Offer) {
  const expected =
    /\b((?:look|looks|looking) forward to) (hear|meet|receive|work|speak|discuss|read|visit|welcome|join|attend|see|learn)(?= (?:how|what|when|if|whether|from|about|with|to|at|your|our|their|the|my|you|each other|more|him|her|them|an?)\b)/du.exec(
      sentence,
    );
  if (expected) {
    const verb = expected[2]!;
    const part = verb === "see" ? "seeing" : verb.replace(/e$/u, "") + "ing";
    offer("enActionIng", expected.indices![2]![0], verb, part, expected[1]);
  }
  const short =
    /\b(stop(?:s|ped|ping)? short of) (to (recommend|endorse|accuse|support|reject|accept|propose|demand|require|suggest|confirm|explain|criticize|criticise|call|describe|identify|address|blame|name|declare|approve))(?= (?:the|an?|this|that|him|her|them|its|our|his|their|for|any|all|both|which|how|why)\b)/du.exec(
      sentence,
    );
  if (short) {
    const verb = short[3]!,
      ing =
        verb === "identify" ? "identifying" : verb.replace(/e$/u, "") + "ing";
    offer("enActionIng", short.indices![2]![0], short[2]!, ing, short[1]);
  }
}

// With a complete relative, look past its object for the verb that
// agrees with the counted people. Exclude an unfinished relative.
function academicFrames(sentence: string, offer: Offer) {
  const people =
    /^((?:The|These|Those|Our) (?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{2,3}) (?:authors|researchers|students|journalists|scientists|participants|witnesses|analysts|reviewers|teachers|editors|volunteers|members)) who (?:originally |first |personally |independently )?(?:collected|gathered|reviewed|designed|conducted|examined|wrote|signed|analysed|analyzed|reported|organised|organized|attended|interviewed|prepared) (?:the|these|our|both|all) (?:original |initial |final |first |raw |relevant )?(?:data|files|report|experiment|study|survey|trial|information|petition|papers|results|project|event|figures|evidence|samples|meeting|documents|participants) (was|is|has)(?= (?:also |not |still |already |initially |subsequently )?(?:unaware|aware|invited|available|asked|appointed|informed|been|responsible|present|absent|involved|required|expected|concerned|able|willing|unable|agreed|reported|published|identified|interviewed)\b)/du.exec(
      sentence,
    );
  if (people)
    offer(
      "enHead",
      people.indices![2]![0],
      people[2]!,
      people[2] === "was" ? "were" : people[2] === "is" ? "are" : "have",
      people[1],
    );
  // One that-clause is the complement here, unlike What mattered were
  // the circumstances. Never infer number from a plural noun complement.
  const fact =
    /^(What (?:surprised|surprises|shocked|shocks|concerned|concerns|struck|strikes|impressed|impresses|troubled|troubles) (?:me|us|them|him|her|you)(?: most)?|What (?:matters|mattered|counts|counted)(?: most)?) (were|are) that (?=(?:nobody|no one|everybody|everyone|I|you|we|she|he|it|they|the|these|our|both|neither)\b)/du.exec(
      sentence,
    );
  if (fact)
    offer(
      "enClauseSubject",
      fact.indices![2]![0],
      fact[2]!,
      fact[2] === "were" ? "was" : "is",
      fact[1],
    );
  // In a cleft, that is the subject of its own predicate. Keep the
  // introductory It is singular, matching only the inner plural head.
  const cleft =
    /^It (?:is|was) (?:the|these|those|our) (?:key |main |basic |initial |original )?(assumptions|factors|principles|issues|arguments|reasons|ideas|problems|conditions|values|criteria) (?:underlying|behind|supporting|governing) (?:the|this|our|that) (?:estimate|decision|analysis|proposal|policy|report|argument|study|model|theory|approach|result|plan|debate|recommendation) that (requires|deserves|matters|needs|explains|determines|remains|makes|has|is)(?=$|[, ])/du.exec(
      sentence,
    );
  if (cleft) {
    const verb = cleft[2]!;
    offer(
      "enHead",
      cleft.indices![2]![0],
      verb,
      verb === "has" ? "have" : verb === "is" ? "are" : verb.slice(0, -1),
      cleft[1],
    );
  }
  // The article is what appeared, and the next clause names its
  // authors. A newspaper publishing reports has its own active object.
  const publication =
    /^In (?:a|an|the|their|our) (?:new |recent |joint )?(paper|article|survey|study|report|review|analysis|essay|chapter|book) (publishing) (?:last (?:week|month|year)|earlier this (?:week|month|year)|recently|in (?:19|20)\d{2}), (?:the |its )?(?:authors?|researchers?|team|writers?|scientists?|analysts?|we|I) [a-z]+/du.exec(
      sentence,
    );
  if (publication)
    offer(
      "enPublished",
      publication.indices![2]![0],
      "publishing",
      "published",
      publication[1],
    );
  // When can instead introduce the object of "decided" or "asked".
  // Only an already complete event followed by a new subject qualifies.
  const pair =
    /^No sooner had (?:I|she|he|we|you|they|the (?:committee|board|council|panel|government|team|manager|court|director|company|train|bus|meeting|session|debate|ink)) (?:finally |just |already )?(?:arrived|left|begun|finished|ended|started|sat down|dried(?: on the (?:contract|agreement|paper|page|document))?|(?:approved|signed|reached|published|read|accepted|announced|opened|closed|entered|completed|received|made|submitted|released|passed|issued|sent|adopted) (?:the|an?|our|its|their|my) (?:new |first |final |last )?(?:budget|contract|proposal|station|door|agreement|office|decision|letter|room|report|house|law|bill|statement|results|plan|reform|airport|building|application|announcement|message|documents?)) (when) (?=(?:I|he|she|we|they|it|there|the|an?|our|his|her|another|new|fresh|more|someone|something|this|that)\b)/du.exec(
      sentence,
    );
  if (pair) offer("enSooner", pair.indices![1]![0], "when", "than");
}

// Each proposal carries its own span. The common conflict resolver still
// has to agree on the combined wording before the learner can see a draft.
export function englishRevisions(sentence: string, offer: Offer) {
  // These two checks preserve the grammatical roles of an embedded question and a following action.
  degreeQuestion(sentence, offer);
  governedAction(sentence, offer);
  // Preserve the passive and the past tense when changing word order.
  changeOfValue(sentence, offer);
  onlyWhen(sentence, offer);
  journeyQuestion(sentence, offer);
  conditionalPassive(sentence, offer);
  intendedActions(sentence, offer);
  // Only fully bounded clauses yield displayable teaching points.
  timetableAndRecall(sentence, offer);
  durationAndCondition(sentence, offer);
  statedActions(sentence, offer);
  academicFrames(sentence, offer);
}
