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
  const word =
    lesson === "enClaimHead" &&
    verb === "make" &&
    /^ (?:a|an|the|this|that|these|it|our) /u.test(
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
  if (
    /^(?:remains?|seems?|appears?)$/u.test(verb) &&
    !/^ (?:to|an?|the|in|under|at|quite|open|high|low|uncertain|a(?:vailable|ppropriate)|doubtful|different|unknown|true|false|unclear|[a-z]+(?:ed|able|ible|al|ful|ent|ant|ous))\b/u.test(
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
const singularHeads = new Set(
  "transfer distribution publication collection analysis review availability introduction implementation development closure absence removal existence influence presence impact importance effect relationship extent interpretation cost price value success relevance accuracy reliability validity difficulty use nature quality outcome scope significance role level purpose content change timing result".split(
    " ",
  ),
);
const pluralHeads = new Set(
  "effects consequences results findings details implications costs causes outcomes advantages disadvantages problems risks benefits reasons contents recommendations observations changes conclusions reactions".split(
    " ",
  ),
);
function longSubject(text: string, offer: Offer) {
  const start =
    /^(?:The|Our|Their|Its|This|These|Those) (?:recent |original |planned |unexpected |new |first |proposed |temporary |possible |long-term |overall |potential |main |final |actual |direct |sudden )?([a-z]+) of /u.exec(
      text,
    );
  if (!start || (!singularHeads.has(start[1]!) && !pluralHeads.has(start[1]!)))
    return;
  // A relative or conjunction is not part of an ordinary modifier.
  const m =
    /^(?:The|Our|Their|Its|This|These|Those) (?:[a-z-]+ )?([a-z]+) of (?:(?:the|our|their|these|those|a|an|this|that|such|some|all|new|current|earlier|recent|past|previous|proposed|original|existing|relevant|necessary|other|newly|collected|local|different|two|three|four|five|both|major|public|private|external|financial|available|revised) ){0,4}(?:funds|funding|books|files|money|resources|goods|information|buildings?|equipment|figures|documents|products|measures|claims|rules|estimates|materials|decisions|findings|results|changes?|plans?|projects?|services|proposals?|applications|cases|expenses|policies|programmes?|reports|evidence|arguments|staff|regulations|records|options|charges|schools|branches|students|data|costs|training|errors|prices|details|responses|suggestions|alternatives|requests|studies) (?:(?:put forward by|between|to|in|on|for|from|by|at|during|across|with|over) (?:(?:the|our|their|these|those|both|all|different|local|two|three|four|five|rural|public|urban|last|past|next|few|recent|other|earlier|new|current|private|various|individual|relevant|proposed) ){0,4}(?:departments|employees|accounts|users|years|schools|cities|countries|universities|services|students|regions|offices|experts|lawyers|regulations|members|hospitals|workers|methods|children|institutions|participants|rules|patients|costs|conditions|prices|tenants|organisations|organizations|markets|companies|sectors|groups|areas|classrooms|families|standards) )?(?:still |already |now |often |usually |also |clearly )?([a-z]+)\b/du.exec(
      text,
    );
  if (m && m[1] === start[1])
    matchHead(m, pluralHeads.has(m[1]!), offer, "enModified");
}

// Some restrictive clauses contain their own lexical subject. Agree the
// relative's verb with *that* subject; the head outside the relative may
// have the opposite number. Keep fixed preposition and verb pairs.
function relatives(text: string, offer: Offer) {
  const m =
    /\b(on|to|upon) which (?:this|that|the|these|those|our|their|his|her|my|your) (?:(?:present|original|current|alternative|proposed|main|other|new|same|different|earlier|previous|whole|entire|two|three|recent|revised) ){0,2}(author|researcher|writer|speaker|critic|analyst|witness|reviewer|report|analysis|interpretation|conclusion|argument|study|claim|decision|proposal|policy|theory|assumption|finding|result|account|recommendation|statement|rule|law|paper|article|description|explanation|observation|reasoning|critics|authors|researchers|writers|speakers|analysts|witnesses|reviewers|reports|analyses|interpretations|conclusions|arguments|studies|claims|decisions|proposals|policies|theories|assumptions|findings|results|accounts|recommendations|statements|rules|laws|papers|articles|descriptions|explanations|observations) (?:also |now |mainly |largely |partly |entirely |primarily |still |directly )?(rests?|relies|rely|depends?|refers?)(?= (?:is|was|were|are|comes? from|seems?|remains?|has|have|had|needs?|may|might|could|will|would|must|can|should|no longer|today|here|in|for|and|at) |,|$)/du.exec(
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
  const claim =
    /^The (assumption|idea|suggestion|possibility|claim|view|argument|belief|notion|fact|hypothesis|assertion|proposal|conclusion) that (?:each of |some of |both of |all of |one of )?(?:both |the |all |these |those |our |their |such )(?:(?:new|recent|proposed|main|two|three|different|current|individual|relevant) ){0,2}(?:measures|questions|proposals|problems|findings|figures|results|claims|studies|policies|factors|changes|alternatives|projects|recommendations|estimates|rules|data|effects|cases|documents|applications|terms|prices) (?:can|could|may|might|should|must|will|would) (?:not |still |only |never |also )?be (?:[a-z]+ed|taken|known|seen|made|understood|met|done|shown|given|withdrawn) (?:in isolation |individually |outright |separately |immediately |in full |independently |reliably |accurately |directly |at once |easily |fairly |together )?([a-z]+)\b/du.exec(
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
  const closed =
    /^(?:The|These|Those) (grounds|reasons|conditions|circumstances|terms|principles|arguments|facts|assumptions|findings|results|factors|criteria) (?:for|under|on|to|against|by|in) which (?:I|he|she|we|you|they|(?:the|our|their) (?:government|panel|author|committee|company|commission|council|jury|board|team|court|director|agency|bank|researchers|authors|officials|members|students|witnesses|minister)) (?:originally |later |previously |finally |initially )?(?:(?:declined|refused|failed|agreed|decided|managed|sought|tried) to (?:act|intervene|respond|comment|publish|speak|proceed|work|participate|return|leave|cooperate|negotiate|resign|appear|testify)|(?:rejected|accepted|supported|challenged|opposed|approved|made|withdrew|reviewed|announced|discussed|considered|reached) (?:this|the|our|that|their|his|her) (?:motion|appeal|proposal|claim|claims|terms|decision|plan|application|request|policy|agreement|case|contract|report|law|project|changes|measure|argument)) (?:still |now |also )?([a-z]+)\b/du.exec(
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
  const fewer =
    /(?:^| )(?:[Tt]here) (is|was) (fewer (?:people|students|participants|complaints|delays|visits|applications|errors|accidents|cases|requests|opportunities|problems|jobs|places|options|vehicles|trains|buses|cars))(?=$| |,)/du.exec(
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

export function englishSubjects(text: string, offer: Offer) {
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
      !/^ (?:(?:viel|mehr|höchste|größere|besondere|erhöhte|große|zusätzliche|erhebliche|sorgfältige|genaue|großes|gegenseitiges|weniger|mehrere|fachliche|ein|eine|hohes|hohe|besonders|sehr|auch|noch|daher|oft|immer|unbedingt|vor allem) ){0,4}(?:Vertrauen|Zeit|Aufwand|Sorgfalt|Arbeit|Geduld|Erfahrung|Mut|Kraft|Verantwortung|Aufmerksamkeit|Geld|Kompetenz|Rücksicht|Planung|Kontrolle|Ressourcen|Abstimmung|Einsatz|Vorsicht|Fachwissen|Präzision|Kenntnisse|Vorkenntnisse|Prüfung|Auseinandersetzung|Mühe|Verständnis)(?= |$|,)/u.test(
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
    /^ (?:(?:für (?:viele|die|alle|einige|unsere) (?:Menschen|Leute|Studierende|Gruppen|Familien|Teilnehmer|Beteiligten)|im (?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Vorjahr|Vergleich)|seitdem|erst|lange|dabei|noch|immer|wohl|weiter|weiterhin|zuletzt|bisher|vorerst|zunächst|völlig|besonders|deutlich|stark|bislang|bald|endlich|auch|sehr|nun|offensichtlich|zunehmend|relativ|kaum|fast|umstritten|allerdings|leider|nach wie vor|später|häufig|unverändert|zum Teil) ){0,5}(?:offen|ungeklärt|unbeantwortet|umstritten|schwierig|unbekannt|bekannt|entscheidend|gesunken|gestiegen|gescheitert|gestört|notwendig|geklärt|deutlich|klar|unklar|gering|hoch|niedrig|unverändert|gestoppt|eingeschränkt|begrenzt|wichtig|problematisch|unterschätzt|unmöglich|kompliziert|möglich|umgesetzt|verschoben|abgeschlossen|beendet|erforderlich|verzögert|kritisiert)(?= |,|$)/u.test(
      tail,
    )
  )
    return finite;
}
export function germanSubjects(text: string, offer: Offer) {
  // Recognise real genitive plurals or an explicit prepositional object.
  // A second subject or an unfinished relative clause breaks the match.
  const head =
    /^(?:Die|Der|Das) (?:[a-zäöüß-]+e )?(Zahl|Anzahl|Summe|Höhe|Mehrwert|Mehrbedarf|Umsetzung|Analyse|Prüfung|Grundlage|Qualität|Relevanz|Bedeutung|Verfügbarkeit|Auswertung|Überprüfung|Einführung|Verteilung|Entwicklung|Veröffentlichung|Ergebnis|Tragweite|Ausmaß|Anteil|Rückgang|Anstieg|Verlauf|Einfluss|Umfang|Wert|Inhalt|Vergleich|Erfolg|Zugang|Umgang|Zusammenhang|Bedarf|Interesse|Teilnahme|Schutz|Nachfrage|Bezug|Abhängigkeit|Wirkung|Auswirkung|Diskussion|Kritik|Entscheidung) (?:der|(?:mit|zu|von|an|für|nach|auf|über)(?: (?:den|diesen|solchen|allen|die|diese|vielen|unseren|verschiedenen|beiden|mehreren|neuen|zahlreichen))?) (?:(?:[a-zäöüß-]+en|neu|vorher|zuletzt|bereits|damals|früher|bislang|bisher|dort|kürzlich|bald|inzwischen) ){0,3}(?:[A-ZÄÖÜ][a-zäöüß-]+(?:e|en|er|n|s)) ([a-zäöüß]+)(?= |$)/du.exec(
      text,
    );
  const clause =
    /^(?:Die|Diese) (Frage|Tatsache|Behauptung|Annahme|Überlegung|Aussage|Vermutung|Hoffnung|Möglichkeit|Entscheidung|Vorstellung|Forderung|Erklärung|These), (?:ob|wie|warum|inwiefern|inwieweit|weshalb|wann|dass|wo|wodurch|wieso) (?:diese|die|solche|alle|beide|unsere|jene|einzelne|einige|sämtliche|mehrere|verschiedene) (?:[a-zäöüß-]+e[nr]? ){0,2}\p{Lu}[\p{L}-]+ (?:[\p{L}-]+ ){0,7}(?:sind|waren|werden|bleiben|wurden|haben|hatten|können|sollen|würden|müssen|lassen|dürfen|ist|war|kann|wird|wurde|soll|muss|hat), ([a-zäöüß]+)(?= |$)/du.exec(
      text,
    );
  const m = head ?? clause;
  if (!m) return;
  const tail = text.slice(m.indices![2]![1]);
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
