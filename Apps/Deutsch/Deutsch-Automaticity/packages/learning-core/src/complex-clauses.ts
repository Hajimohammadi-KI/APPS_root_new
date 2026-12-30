// Use the same irregular forms as the clause-level checker.
import { conditionalForms } from "./english-clause-review";
import type { WritingIssue } from "./writing-rules";

// Open writing only. A complete local construction is required for every
// edit. The single capture identifies the exact span in the original UTF-16
// string so surrounding punctuation, register and names survive untouched.
type Language = "en" | "de";
type Construction = {
  pattern: RegExp;
  ruleId: string;
  replace: string | ((original: string) => string);
  note: Record<Language | "fa", string>;
};

// Inflections are enumerated, never guessed from the spelling of an unknown
// verb. This is intentionally a small list of unambiguous passive uses.
const participles: Record<string, string> = {
  took: "taken",
  drew: "drawn",
  wrote: "written",
  gave: "given",
  chose: "chosen",
  did: "done",
  threw: "thrown",
  spoke: "spoken",
  broke: "broken",
};
// With a past condition both a present result and a past result are
// possible. Show those readings as choices before a generic base-form rule
// can erase the time distinction. Do not repair a valid mixed conditional.
// Keep noticed/remembered and other past forms in the same two-way
// decision as irregular verbs. Never infer a base from an arbitrary -ed.
const modalChoices = new Map(
  "noticed:notice remembered:remember revised:revise rented:rent reminded:remind reserved:reserve saved:save warned:warn prepared:prepare hired:hire invited:invite earned:earn faced:face realised:realise realized:realize joined:join appealed:appeal reconsidered:reconsider objected:object booked:book requested:request attended:attend contacted:contact delayed:delay postponed:postpone arrived:arrive finished:finish visited:visit reached:reach stayed:stay missed:miss helped:help learned:learn called:call accepted:accept passed:pass completed:complete decided:decide travelled:travel traveled:travel worked:work stopped:stop refused:refuse crossed:cross agreed:agree returned:return moved:move received:receive sent:send paid:pay left:leave spoke:speak:spoken wrote:write:written chose:choose:chosen took:take:taken went:go:gone made:make collapsed:collapse contributed:contribute differed:differ cancelled:cancel canceled:cancel prevented:prevent supported:support negotiated:negotiate avoided:avoid picked:pick registered:register opened:open challenged:challenge frozen:freeze:frozen rejected:reject recognised:recognise recognized:recognize gave:give:given came:come:come"
    .split(" ")
    .map((row) => {
      const [form, base, part] = row.split(":") as [string, string, string?];
      return [form, [base, part ?? form]] as const;
    }),
);
export function conditionalTimeHint(text: string, support: Language | "fa") {
  for (const sentence of text.split(/[.!?;]/u)) {
    // An if-clause can come last, omit if by inversion, or use a
    // contracted auxiliary. Match within one sentence. A valid base
    // form after the modal still produces no advice.
    if (
      !/(?:^\s*(?:Had |But for |Were it not for |Had it not been for )|(?:^|\s)[Ii]f\s+[^,]{1,92}(?:\bhad(?:n['’]t)?|['’]d)\s+|\shad (?:I|she|he|you|we|they|the [a-z]+) (?:not |only )?(?:[a-z]{3,}ed|seen|known|been|had|heard|told|read|gone|written|taken|done|made|met)\b)/u.test(
        sentence,
      )
    )
      continue;
    for (const match of sentence.matchAll(
      /\b((?:would|could|might)(?:n['’]t| not)?(?: (?:never|already|also|well|even|still|just|probably|certainly|perhaps|easily|otherwise|really|simply|almost)){0,2}) ([a-z]+)\b/gu,
    )) {
      const word = match[2]!;
      const options = modalChoices.get(word) ?? conditionalForms(word);
      if (!options) continue;
      const modal = match[1]!,
        present = modal + " " + options[0],
        past = modal + " have " + options[1];
      return {
        en: `When would the result happen? For a past result, use “${past}”. For a present or future result, use “${present}”.`,
        de: `Wann wäre die Folge eingetreten? Für die Vergangenheit passt „${past}“, für die Gegenwart oder Zukunft „${present}“.`,
        // The Persian renderer already isolates the English verb phrases.
        // Avoid punctuation stranded on a line by itself at narrow widths.
        fa: `نتیجه مربوط به چه زمانی است؟ برای گذشته از ${past} و برای حال یا آینده از ${present} استفاده کن.`,
      }[support];
    }
  }
}
// Use a complete subject and a following object to distinguish suggestions
// from an infinitive of purpose after a relative clause.
const english: Construction[] = [
  // A fresh subject after a coordinating conjunction needs its own
  // auxiliary. Restrict the head to an unambiguous plural and retain
  // the learner's straight or typographic apostrophe and negative polarity.
  {
    ruleId: "coordinatedNegative",
    pattern:
      /(?:(?:^|[.!?]\s+)(?:The|These|Those|Our|My)|,\s+(?:but|and|yet|so)\s+(?:the|these|those|our|my))\s+(?:brakes|lights|batteries|windows|doors|buttons|keys|computers|devices|machines|results|findings|figures|estimates|reports|changes|students|teachers|researchers|participants)\s+(doesn['’]t)(?=\s+(?:work|fit|open|close|start|respond|agree|support|explain|show|match|appear|seem|need|include|contain|reflect|suggest|depend|change)\b)/dgu,
    replace: (original) => original.replace(/^does/u, "do"),
    note: {
      en: "This part has a plural subject. Use don’t with the base verb to keep the negative meaning.",
      de: "Das Subjekt dieses Teils steht im Plural. Verwende don’t mit der Grundform, damit die Verneinung erhalten bleibt.",
      fa: "فاعل این بخش جمع است. برای منفی ماندن جمله، don’t را با شکل سادهٔ فعل بیاور.",
    },
  },
  // Remove only the infinitive marker. Retain the modal, its time and
  // negation. A comma or a coordinating verb would change the reading.
  {
    ruleId: "negativeModalInfinitive",
    pattern:
      /(?:^|[.!?]\s+|,\s+(?:but|and|yet|so)\s+)(?:I|[Hh]e|[Ss]he|[Ww]e|[Tt]hey|[Yy]ou|[Ii]t|(?:[Tt]his|[Tt]he|[Oo]ur)\s+(?:finding|research|study|report|analysis|results|data|model|team|method|evidence))\s+(?:cannot|could not|must not|should not|would not|can['’]t|couldn['’]t|mustn['’]t|shouldn['’]t|wouldn['’]t)\s+(to\s+(?:explain|predict|prove|show|confirm|understand|identify|measure|exclude|support|justify|afford|complete|finish|provide|avoid|accept|ignore|answer|solve|find|see|meet|change|compare|verify))\b/dgu,
    replace: (original) => original.replace(/^to\s+/u, ""),
    note: {
      en: "Keep the negative modal. Use the base verb directly after it without to.",
      de: "Behalte das verneinte Modalverb bei. Danach steht die Grundform ohne to.",
      fa: "فعل کمکی منفی را نگه دار و بعد از آن شکل سادهٔ فعل را بدون to بیاور.",
    },
  },
  {
    ruleId: "activityGerund",
    pattern:
      /(?:^|[.!?]\s+)(?:I|She|He|We|They|You|The (?:teacher|manager|editor|members|students|team)) suggest(?:ed|s)? (to (?:read|visit|review|discuss|check|share|change|use|study|compare|include|move|invite))(?= (?:the|a|an|our|both|his|her|their|all|my|it|another|these|this|that)\b)/dgu,
    replace: (phrase) => phrase.slice(3).replace(/e$/u, "") + "ing",
    note: {
      en: "To suggest an activity directly, use the -ing form after suggest.",
      de: "Bei einem direkten Vorschlag steht die Tätigkeit nach suggest in der -ing-Form.",
      fa: "برای پیشنهاد یک کار بعد از suggest، شکل ing‌دار آن فعل را بیاور.",
    },
  },
  // A skill followed by an action takes the -ing form after at.
  {
    ruleId: "skillGerund",
    pattern:
      /\b(?:am|is|are|was|were) (?:very |really |particularly )?(?:good|bad|excellent|skilled) at (to (?:cook|read|write|explain|speak|work|teach|use|play|solve|organise|organize|learn|remember|listen))(?= [\p{L}]|[.!]|$)/dgu,
    replace: (phrase) => phrase.slice(3).replace(/e$/u, "") + "ing",
    note: {
      en: "When you describe a skill with at, use the -ing form for the activity.",
      de: "Wenn du mit at eine Fähigkeit beschreibst, folgt die Tätigkeit in der -ing-Form.",
      fa: "در بیان مهارت بعد از at از شکل ing‌دار فعل استفاده کن.",
    },
  },
  // An explicit perfect auxiliary and a time adverb disambiguate these
  // irregular past forms, including after an unfamiliar collective subject.
  {
    ruleId: "perfectAfterAdverb",
    pattern:
      /\b(?:had|has|have) (?:already|just|recently|previously|finally) (chose|wrote|took|gave|drew|broke)(?= (?:the|an?|another|my|our|their|his|her|its|these|those|this|that)\b)/dgu,
    replace: (verb) => participles[verb]!,
    note: {
      en: "Keep the adverb in place. Use the past participle with have, has or had.",
      de: "Das Adverb bleibt stehen. Nach have, has oder had steht das Partizip.",
      fa: "جای قید درست است. در این زمان کامل، بعد از فعل کمکی و قید، شکل سوم فعل را بیاور.",
    },
  },
  // Retain a past reading and the exact institutional subject in a clear
  // negative opener. A relative like "the panel we ..." will not match.
  {
    ruleId: "negativeFronting",
    pattern:
      /(?:^|[.!?]\s+)At no point (the (?:committee|panel|board|council|jury|team|author|manager|minister|chair|judge|director|reviewers|researchers) (?:admitted|acknowledged|realised|realized|noticed|suggested|claimed|mentioned|confirmed|denied))(?= (?:that|how|why|the|any|its|their|a|an|our)\b)/dgu,
    replace: (phrase) =>
      "did " +
      phrase
        .replace(/admitted$/u, "admit")
        .replace(/denied$/u, "deny")
        .replace(/(acknowledge|reali[sz]e|notice)d$/u, "$1")
        .replace(/(suggest|claim|mention|confirm)ed$/u, "$1"),
    note: {
      en: "After “At no point” put did before this subject and use the base verb.",
      de: "Nach „At no point“ steht hier did vor dem Subjekt. Danach folgt die Grundform.",
      fa: "با «At no point» در ابتدای این جمله، did را پیش از فاعل و فعل اصلی را به شکل پایه بیاور.",
    },
  },
  // A named month must end the temporal expression. In "since May is ...",
  // since introduces a reason, which says nothing about duration.
  {
    ruleId: "continuingMonth",
    pattern:
      /(?:^|[.!?]\s+)(?:I (?=am )|(?:We|They|You) (?=are )|(?:She|He) (?=is ))(am|is|are)(?= (?:living|working|staying|studying|teaching) (?:here|there|abroad|in \p{Lu}\p{Ll}+) since (?:January|February|March|April|May|June|July|August|September|October|November|December)(?: (?:19|20)\d{2})?(?:[.!;]|, (?:and|but) |$))/dgu,
    replace: (word) => (word === "is" ? "has been" : "have been"),
    note: {
      en: "This activity started in the month you name and continues now. Use have or has been plus the -ing form.",
      de: "Die Tätigkeit begann in dem genannten Monat und dauert noch an. Verwende have oder has been mit der -ing-Form.",
      fa: "این کار از ماهی که گفتی شروع شده و هنوز ادامه دارد. پیش از فعلِ ing‌دار از have been یا has been استفاده کن.",
    },
  },
  // Check a finite verb after a plain subject. A relative such as "the house
  // we insisted on to protect our savings" has a different purpose clause.
  {
    ruleId: "insistOnAction",
    pattern:
      /(?:^|[.!?]\s+)(?:I|She|He|We|They|You|The (?:chair|authors?|researchers|editor|reviewers|members|students|committee|participants)) insist(?:ed|s)? on (to (?:pay|cover|share|sign|leave|receive|check|review|verify|use|include))(?= (?:for|the|our|both|his|her|their|all|at|before|early|my|a|an)\b|[.!]|$)/dgu,
    replace: (phrase) => phrase.slice(3).replace(/e$/u, "") + "ing",
    note: {
      en: "After “insist on”, express the action with the -ing form.",
      de: "Nach „insist on“ steht die Handlung in der -ing-Form.",
      fa: "بعد از «insist on» برای بیان یک عمل از شکل ing‌دار فعل استفاده کن.",
    },
  },
  // Here "to" belongs to object to. Restrict the reading to a passive
  // constraint with a stated source, not a purpose like "to be heard".
  {
    ruleId: "objectToPassive",
    pattern:
      /(?:^|[.!?]\s+)(?:I|She|He|We|You|They|The (?:members|applicants|authors|employees|signatories|participants|students|respondents|parties)) object(?:ed|s)? to (be)(?= (?:bound|constrained|governed|restricted) by (?:the|a|an|these|those|any|such|new)\b)/dgu,
    replace: "being",
    note: {
      en: "In “object to”, to is a preposition. Use being with the participle to keep the passive meaning.",
      de: "Bei „object to“ ist to eine Präposition. Mit being und dem Partizip bleibt die Aussage im Passiv.",
      fa: "در «object to» واژهٔ to حرف اضافه است. برای حفظ معنی مجهول، پیش از شکل سوم فعل از being استفاده کن.",
    },
  },
  // Require a complete time phrase and a cognition verb with its own
  // complement. Only ... as the subject never triggers inversion.
  {
    ruleId: "frontedEvent",
    pattern:
      /(?:^|[.!?]\s+)Only after the (?:interview|hearing|vote|debate|trial|election|meeting|lecture|conference|ceremony|discussion|workshop|presentation),? ((?:I|you|he|she|we|they) (?:realised|realized|noticed|learned|discovered|understood))(?= (?:how|what|that|why|where|when|whether) )/dgu,
    replace: (phrase) =>
      "did " +
      phrase
        .replace(/understood$/u, "understand")
        .replace(/(reali[sz]e|notice)d$/u, "$1")
        .replace(/(learn|discover)ed$/u, "$1"),
    note: {
      en: "When “Only after” opens this sentence, put did before the subject and use the base verb.",
      de: "Nach vorangestelltem „Only after“ folgt hier did vor dem Subjekt. Das Verb steht in der Grundform.",
      fa: "در این جمله با «Only after» شروع کرده‌ای. did را پیش از فاعل بیاور و فعل را به شکل پایه بنویس.",
    },
  },
  // Exclude homographs such as saw and rose. Do not change the modal,
  // negation or any separate finite verb in the relative clause.
  {
    ruleId: "modalPassiveParticiple",
    pattern:
      /\b(?:can|cannot|could|may|might|must|should|would|will|shall)(?: not)? be (took|drew|wrote|gave|chose|did|threw|spoke|broke)(?= (?:at|from|out|up|away|in|into|by|on|to|for|as|with|without|about|down|over|before|after|again|here|there|off)\b|[.,!;]|$)/dgu,
    replace: (verb) => participles[verb]!,
    note: {
      en: "Keep the modal and be. For this passive verb, use the past participle.",
      de: "Lass Modalverb und be stehen. Im Passiv folgt hier das Partizip.",
      fa: "فعل وجهی و be را نگه دار. برای مجهول، فعل بعدی را به شکل سوم بنویس.",
    },
  },
];

// Distinguish the dative singular from dative plurals such as "den
// Nachbarn". A definite, singular head must directly follow the determiner.
const dativeNote = {
  en: "This verb takes a dative object. Use the masculine dative singular here.",
  de: "Das Verb verlangt hier ein Dativobjekt. Verwende den Dativ Singular des maskulinen Nomens.",
  fa: "مفعول این فعل داتیو است. اینجا حرف تعریف یا ضمیر ملکی را برای اسم مذکر مفرد به شکل داتیو بنویس.",
};
const dative = (word: string) => word.slice(0, -1) + "m";
// Bei einer eindeutigen Singularform korrigieren wir Artikel und n-Deklination
// gemeinsam. "den Kollegen" kann korrekt Plural sein; "den Kollege" bleibt
// eine Frage nach der Anzahl statt einer erzwungenen Bedeutungsänderung.
const weakHelpForms: Record<string, string> = {
  Kollege: "Kollegen",
  Student: "Studenten",
  Kunde: "Kunden",
  Patient: "Patienten",
  Junge: "Jungen",
  Experte: "Experten",
  Zeuge: "Zeugen",
};
const weakHelpArticle: Record<string, string> = {
  der: "dem",
  dem: "dem",
  ein: "einem",
  einen: "einem",
  einem: "einem",
  mein: "meinem",
  meinen: "meinem",
  meinem: "meinem",
  dein: "deinem",
  deinen: "deinem",
  deinem: "deinem",
};
const fixWeakHelp = (phrase: string) => {
  const [article, noun] = phrase.split(" ");
  return weakHelpArticle[article!] + " " + weakHelpForms[noun!];
};
const weakHelpNote = {
  en: "Helfen requires the dative. This masculine weak noun needs -n or -en in the dative singular as well as a matching article.",
  de: "Helfen verlangt den Dativ. Bei diesem schwachen maskulinen Nomen müssen Dativartikel und die Endung -n bzw. -en zusammenpassen.",
  fa: "فعل helfen مفعول داتیو می‌خواهد. در اسم مذکر ضعیف، علاوه بر آرتیکل داتیو، پسوند n یا en هم لازم است.",
};
const german: Construction[] = [
  {
    ruleId: "weakHelpRecipientPresent",
    pattern:
      /^(?:Ich helfe|Du hilfst|Er hilft|Sie hilft|Wir helfen|Ihr helft|Sie helfen) (?:heute |gerade |schon )?((?:der|dem|ein|einen|einem|mein|meinen|meinem|dein|deinen|deinem) (?:Kollege|Student|Kunde|Patient|Junge|Experte|Zeuge))(?=[.!?]?$)/dgu,
    replace: fixWeakHelp,
    note: weakHelpNote,
  },
  {
    ruleId: "weakHelpRecipientPerfect",
    pattern:
      /^(?:Ich habe|Du hast|Er hat|Sie hat|Wir haben|Ihr habt|Sie haben) (?:gestern |heute |schon |damals |kürzlich )?((?:der|dem|ein|einen|einem|mein|meinen|meinem|dein|deinen|deinem) (?:Kollege|Student|Kunde|Patient|Junge|Experte|Zeuge))(?= geholfen[.!?]?$)/dgu,
    replace: fixWeakHelp,
    note: weakHelpNote,
  },
  // Masculine nominative "der" identifies the matrix subject. An
  // accusative "den" starts its relative clause. Do not infer this from
  // ambiguous "die" or "das", where a fronted object may look identical.
  {
    ruleId: "matrixAfterAccusativeRelative",
    pattern:
      /(?:^|[.!?]\s+)Der (?:Bericht|Antrag|Plan|Entwurf|Vorschlag|Beitrag|Artikel|Text|Vertrag|Beschluss), den (?:wir|sie|er|ich|die [A-ZÄÖÜ][a-zäöüß]+|der [A-ZÄÖÜ][a-zäöüß]+) (?:\p{Ll}+ ){0,4}(?:haben|hat|habe|hatte|hatten|prüfen|prüft|kennen|kennt|lesen|liest), (zeigen|enthalten|beschreiben|nennen|erklären|betreffen)(?= (?:viele|mehrere|zwei|drei|zahlreiche|einige|verschiedene|alle|keine) [A-ZÄÖÜ][a-zäöüß]+(?:[.,;!?]|$))/dgu,
    replace: (value) =>
      ({
        zeigen: "zeigt",
        enthalten: "enthält",
        beschreiben: "beschreibt",
        nennen: "nennt",
        erklären: "erklärt",
        betreffen: "betrifft",
      })[value]!,
    note: {
      en: "Return to the singular subject before the relative clause. Only the main verb changes.",
      de: "Das Subjekt vor dem Relativsatz steht im Singular. Passe nur das Verb des Hauptsatzes an.",
      fa: "فاعل پیش از جملهٔ موصولی مفرد است. فقط فعل جملهٔ اصلی را با آن هماهنگ کن.",
    },
  },
  // The lexical subject and a final predicative adjective rule out an
  // inverted nominal predicate. Preserve past vs present and Konjunktiv.
  {
    ruleId: "singularSubordinateCopula",
    pattern:
      /,\s+(?:dass|ob)\s+(?:die (?:Methode|Annahme|Analyse|Studie|Aussage|Hypothese|Entscheidung|Lösung|Antwort|Frage|Ursache|Erklärung|Entwicklung)|das (?:Ergebnis|Verfahren|Modell|Problem|Ziel)|der (?:Bericht|Plan|Antrag|Ansatz))\s+(?:(?:nicht|noch|sehr|tatsächlich|wirklich|weiterhin|immer|bereits|heute|damals)\s+){0,3}(?:zuverlässig|richtig|falsch|wichtig|gültig|klar|unklar|bekannt|unbekannt|entscheidend|sicher|wirksam|sinnvoll|möglich|notwendig|relevant|umstritten)\s+(sind|waren)(?=[.,;!?]|$)/dgu,
    replace: (value) => (value === "waren" ? "war" : "ist"),
    note: {
      en: "The subject in the subordinate clause is singular. Keep the same tense on its final verb.",
      de: "Das Subjekt im Nebensatz steht im Singular. Behalte beim Verb am Ende die Zeitform bei.",
      fa: "فاعل جملهٔ وابسته مفرد است. فعل آخر همان جمله را با حفظ زمان، مفرد کن.",
    },
  },
  // The same constraint applies to an explicit plural, including a
  // negated adjective. Do not touch the main clause or any qualifiers.
  {
    ruleId: "pluralSubordinateCopula",
    pattern:
      /,\s+(?:dass|ob)\s+die (?:Ergebnisse|Folgen|Daten|Zahlen|Kosten|Maßnahmen|Aussagen|Studien|Annahmen|Methoden|Änderungen|Beispiele|Antworten|Gründe|Probleme|Belege|Auswirkungen)\s+(?:(?:nicht|noch|sehr|tatsächlich|wirklich|weiterhin|immer|bereits|heute|damals)\s+){0,3}(?:zuverlässig|richtig|falsch|wichtig|gültig|klar|unklar|bekannt|unbekannt|entscheidend|sicher|wirksam|sinnvoll|möglich|notwendig|relevant|umstritten)\s+(ist|war)(?=[.,;!?]|$)/dgu,
    replace: (value) => (value === "war" ? "waren" : "sind"),
    note: {
      en: "The subject of this subordinate clause is plural. Use the plural form of the final verb in the same tense.",
      de: "Im Nebensatz steht das Subjekt im Plural. Verwende am Satzende den Plural in derselben Zeitform.",
      fa: "فاعل جملهٔ وابسته جمع است. فعل آخر همان جمله را با حفظ زمان، جمع کن.",
    },
  },
  // The auxiliary, reflexive pronoun, job noun and final position identify
  // a completed job application. Do not recast a present relative clause.
  {
    ruleId: "applicationParticiple",
    pattern:
      /(?:^|[.!?]\s+)(?:Er|Sie) hat sich (?:um|für) (?:den|einen|eine|die|das|ein) (?:[\p{Ll}]+ ){0,2}(?:Stelle|Arbeitsplatz|Job|Praktikum|Stipendium|Position) (bewirbt|bewerben)(?=[.!;]|$)/dgu,
    replace: "beworben",
    note: {
      en: "With hat and sich, use beworben to express a completed application.",
      de: "Das Perfekt von sich bewerben lautet hier „hat sich beworben“.",
      fa: "زمان کاملِ sich bewerben در این جمله «hat sich beworben» است.",
    },
  },
  // At the end of a movement clause headed by sein, the irregular
  // participle of ziehen is gezogen. Leave other senses of ziehen alone.
  {
    ruleId: "movementParticiple",
    pattern:
      /(?:^|[.!?]\s+)(?:Ich bin|Du bist|Er ist|Sie ist|Wir sind|Ihr seid|Sie sind) (?:[\p{L}\d]+ ){0,6}nach \p{Lu}\p{Ll}+ (gezieht|geziehen)(?=[.!;]|$)/dgu,
    replace: "gezogen",
    note: {
      en: "For moving to another place, use sein with the participle gezogen.",
      de: "Bei einem Umzug verwendet man sein und das Partizip gezogen.",
      fa: "برای نقل مکان، از فعل کمکی sein و شکل سوم فعل یعنی gezogen استفاده کن.",
    },
  },
  // Require a direct pronoun object, excluding the finite dass-clause.
  {
    ruleId: "separableInfinitive",
    pattern:
      /(?:^|[.!?]\s+)(?:Ich freue mich|Wir freuen uns|Sie freut sich|Er freut sich|Sie freuen sich) darauf, (?:dich|euch|Sie|sie|ihn|uns) (?:bald |morgen |endlich |wieder einmal )?(wiedersehen)(?=[.!;]|$)/dgu,
    replace: "wiederzusehen",
    note: {
      en: "In the infinitive clause, place zu between wieder and sehen.",
      de: "Im Infinitiv mit zu steht zu hier zwischen wieder und sehen.",
      fa: "در این جملهٔ مصدری، zu را بین wieder و sehen بگذار.",
    },
  },
  // Gehabt is the participle of haben. The finite form carries both the
  // counterfactual and the number. Do not move or replace a preceding wäre.
  {
    ruleId: "pastPossession",
    pattern:
      /\bwenn (?:ich|sie|er|wir|ihr|du|man) (?:mehr |genug |ausreichend |keine |weniger )?(?:Zeit|Geld|Glück|Mut|Kraft|Geduld|Angst|Unterstützung|Hilfe) (gehabt (?:wäre|wärst|wären|wärt))(?=[,.!;]|$)/dgu,
    replace: (word) =>
      word
        .replace("wäre", "hätte")
        .replace("wärst", "hättest")
        .replace("wärt", "hättet"),
    note: {
      en: "In the past conditional of haben, use the participle gehabt with a form of hätte.",
      de: "Im Konjunktiv II der Vergangenheit verbindet man gehabt mit einer Form von hätte.",
      fa: "در شرطی گذشتهٔ فعل haben، شکل سوم آن یعنی gehabt را با صورت مناسب hätte بیاور.",
    },
  },
  // A modal plus a passive requires the infinitive. Keep an actual change
  // of state ("anders geworden") and a completed passive ("worden") intact.
  {
    ruleId: "passiveInfinitive",
    pattern:
      /\b(?:müsste|müssten|sollte|sollten|könnte|könnten|muss|müssen|soll|sollen|kann|können) (?:[\p{L}-]+ ){0,6}(?:geprüft|überprüft|veröffentlicht|untersucht|bestätigt|geändert|überarbeitet|abgelehnt|genehmigt|erklärt|begründet) (geworden)(?=[.!;]|$)/dgu,
    replace: "werden",
    note: {
      en: "With this modal, form the passive with the participle and the infinitive werden.",
      de: "Hier steht nach dem Modalverb das Passiv mit Partizip und dem Infinitiv werden.",
      fa: "برای ساخت مجهول با این فعل وجهی، بعد از شکل سوم فعل، مصدر werden را بنویس.",
    },
  },
  // Exclude weak nouns such as Nachbar where the noun ending and the
  // intended number may also need review.
  {
    ruleId: "helpRecipient",
    pattern:
      /(?:^|[.!?]\s+)(?:Ich|Du|Er|Sie|Wir|Ihr) (?:habe|hast|hat|haben|habt|hatte|hatten|hätte|hätten) (?:gestern |heute |schon |damals |kürzlich )?(den|einen|meinen|deinen|seinen|ihren|unseren|euren|Ihren)(?= (?:Vater|Bruder|Sohn|Freund|Onkel|Großvater|Mann|Arzt|Chef|Gast) (?:beim \p{Lu}\p{Ll}+ )?geholfen(?:[,.!;]|$))/dgu,
    replace: dative,
    note: dativeNote,
  },
  {
    ruleId: "contradictionObject",
    pattern:
      /\b(?:widersprach|widersprachen|widerspreche|widerspricht|widersprechen) (den|einen|meinen|deinen|seinen|ihren|unseren|euren|Ihren)(?= (?:Vorschlag|Bericht|Entwurf|Plan|Beschluss|Einwand|Vorwurf|Grundsatz|Vertrag|Ansatz|Antrag)(?:[,.!; ]|$))/dgu,
    replace: dative,
    note: dativeNote,
  },
  // The replacement infinitive is licensed only by an overt infinitive
  // partner. Keep "Das hätte sie gekonnt" and nominal uses unchanged.
  {
    ruleId: "modalDoubleInfinitive",
    pattern:
      /(?:^|[\s,])(?:habe|hast|hat|haben|habt|hatte|hatten|hätte|hätten|hättest|hättet) (?:[\p{L}\d-]+ ){0,12}(?:schreiben|erklären|erreichen|lesen|abschließen|beenden|bestehen|kommen|arbeiten|helfen|finden|verhindern|bezahlen|gewinnen|lösen|durchführen|vermeiden|prüfen|erledigen) (gekonnt|gemusst|gedurft|gewollt)(?=[,.!;]|$)/dgu,
    replace: (word) =>
      ({
        gekonnt: "können",
        gemusst: "müssen",
        gedurft: "dürfen",
        gewollt: "wollen",
      })[word]!,
    note: {
      en: "With haben and a second infinitive, use the modal verb in its infinitive form.",
      de: "Steht im Perfekt ein weiterer Infinitiv, verwendet man auch das Modalverb im Infinitiv.",
      fa: "در این ساختار با haben وقتی یک مصدر دیگر هست، فعل وجهی هم به شکل مصدر می‌آید.",
    },
  },
  // A finite Konjunktiv I introduces reported speech. Neither add that
  // punctuation to an object noun nor turn reported speech into a fact.
  {
    ruleId: "reportedClauseBoundary",
    pattern:
      /(?:^|[.!?]\s+)(?:Er|Sie|Der (?:Autor|Sprecher|Zeuge|Bericht)|Die (?:Autorin|Sprecherin|Zeugin)) (behauptet|behauptete|erklärt|erklärte|sagt|sagte|betont|betonte|berichtet|berichtete|meint|meinte)(?= (?:die|der|das|ein|eine) (?:\p{Ll}+ )?\p{Lu}\p{Ll}+ (?:sei|seien|habe|hätten|werde|könne|müsse) )/dgu,
    replace: (word) => word + ",",
    note: {
      en: "A reported statement follows. Mark the clause boundary with a comma and keep the reported verb.",
      de: "Trenne den nachfolgenden Satz der indirekten Rede mit einem Komma ab. Der Konjunktiv bleibt erhalten.",
      fa: "پیش از جملهٔ نقل‌قول غیرمستقیم ویرگول بگذار. حالت نقل‌قول فعل را نگه دار.",
    },
  },
  // Require two past counterfactual clauses and a complete reflexive
  // predicate, not an adjective with sein such as "sich einer Sache bewusst".
  {
    ruleId: "reflexivePastConditional",
    pattern:
      /(?:^|[.!?]\s+)(?:Hätte|Hätten) [\p{L}\d -]{2,130}, (wäre)(?= sich (?:die (?:Lage|Situation|Entwicklung|Wirtschaft)|das (?:Projekt|Verfahren|Ergebnis)|der (?:Markt|Verlauf|Preis)) (?:wohl |vermutlich |vielleicht )?(?:anders |besser |schneller |langsamer |nicht )?(?:entwickelt|verändert|verbessert|verschlechtert)(?:[.!;]|$))/dgu,
    replace: "hätte",
    note: {
      en: "This reflexive verb forms the past conditional with hätte. Keep sich and the participle.",
      de: "Dieses reflexive Verb steht im Konjunktiv II der Vergangenheit mit hätte. Behalte sich und das Partizip bei.",
      fa: "برای بیان شرطِ گذشته با این فعل انعکاسی، hätte بیاور و sich و شکل سوم فعل را نگه دار.",
    },
  },
  // Both possible antecedents must be feminine. Never choose between
  // two genders in e.g. "Die Bedeutung des Vertrags, dessen ...".
  {
    ruleId: "feminineRelative",
    pattern:
      /(?:^|[.!?]\s+)Die (?:(?:Tragweite|Bedeutung|Gültigkeit|Wirkung|Auslegung|Anwendung|Folge|Begründung) der )?(?:Klausel|Regelung|Vorschrift|Entscheidung|Verordnung|Bestimmung|Vereinbarung|Richtlinie|Maßnahme|Studie), (dessen)(?= (?:Inhalt|Bedeutung|Gültigkeit|Anwendung|Auslegung|Wirkung|Folgen|Ergebnisse|Ursprung|Ziel) [^,;.!?]{1,110}, )/dgu,
    replace: "deren",
    note: {
      en: "The relative pronoun refers to a feminine noun. Use deren to express possession.",
      de: "Das Bezugswort ist feminin. Im Genitiv steht hier das Relativpronomen deren.",
      fa: "مرجع ضمیر موصولی مؤنث است. برای بیان رابطهٔ اضافی از deren استفاده کن.",
    },
  },
];

export function complexClauses(
  text: string,
  language: Language,
  support: Language | "fa",
): WritingIssue[] {
  const result: WritingIssue[] = [];
  // Longer drafts still receive the existing review. Bound these additional
  // searches independently and leave overlaps to the shared conflict check.
  if (text.length > 2400) return result;
  for (const { pattern, ruleId, replace, note } of language === "en"
    ? english
    : german) {
    for (const match of text.matchAll(pattern)) {
      const [start, end] = match.indices![1]!,
        original = match[1]!;
      const replacement =
        typeof replace === "string" ? replace : replace(original);
      result.push({
        start,
        end,
        original,
        replacement,
        ruleId,
        message: note[support],
      });
    }
  }
  return result;
}
