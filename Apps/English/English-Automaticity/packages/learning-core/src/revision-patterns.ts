import { phraseInFront } from "./german-fronting";
import {
  englishOrder,
  englishQuestions,
  germanOrder,
  germanQuestions,
  swapGermanPair,
} from "./word-order";
import { phraseIssues } from "./german-phrases";
// Keep auxiliary-order coaching in the ungraded draft pass only.
import { advancedWritingIssues } from "./advanced-writing";
// These optional draft explanations are kept outside the evaluator and closed tasks.
import { complexAgreement } from "./complex-agreement";
import { complexClauses } from "./complex-clauses";
import { academicInflection, englishInflection } from "./academic-inflection";
import { academicObject, conversationPartner } from "./local-writing-clauses";
// Advisory patterns for an open draft only. These suggestions never enter
// grading, a closed answer key, or the learner's saved response.
import type { WritingIssue } from "./writing-rules";
import {
  generalSentenceIssues,
  guessesPresent,
  misreads,
} from "./general-sentence-rules";
import { knownGermanWord } from "./local-writing";
import { englishTransfer, germanTransfer } from "./transfer-patterns";
import { englishSentences, germanSentences } from "./sentence-patterns";
import { englishDraftRevisions } from "./english-draft-revisions";
import { germanDraftRevisions } from "./german-draft-revisions";
import { englishClauseReview } from "./english-clause-review";
import { englishNounUsage } from "./english-noun-usage";
import { englishWordForms } from "./english-word-forms";
import { englishEssayIssues } from "./english-essay";
import { germanClauseReview } from "./german-clause-review";
import { germanNounReview } from "./german-noun-review";
import { countedNouns } from "./counted-nouns";
import { englishPastTime } from "./english-past-time";
import { germanObjectArticles } from "./german-object-articles";
import { germanSecondAuxiliary } from "./german-second-auxiliary";
import { germanSubjectArticles } from "./german-subject-articles";
import { englishEverydayErrors } from "./english-everyday-errors";
import { germanEverydayErrors } from "./german-everyday-errors";
import { germanVerbForms } from "./german-verb-table";
import { hypotheticalOrder } from "./german-word-roles";
import { germanAgreementReview } from "./german-agreement-review";
import { sentenceBoundaries } from "./sentence-boundaries";
// Extra beginner practice suggestions stay in the ungraded draft pipeline.
import {
  beginnerEnglish,
  beginnerGerman,
  beginnerQuestions,
} from "./beginner-draft-revisions";
// Keep the level-specific suggestions in this ungraded review layer only.
import { levelEnglish, levelEnglishQuestions } from "./english-level-revisions";
// Use the full declarative frame for German agreement and insertion checks.
import { levelGerman, levelGermanQuestions } from "./german-level-revisions";
export type Rule = readonly [
  RegExp,
  string,
  string,
  (s: string, match: RegExpExecArray) => string,
  string?,
];
// A comma and the beginning of a sentence constrain joins to discourse
// markers. Avoid pairs like "more over", "mean while" and "there fore".
const joinedAdverbs = new Set([
  "Nevertheless",
  "Furthermore",
  "Consequently",
  "Additionally",
  "Unfortunately",
  "Nonetheless",
  "Conversely",
  "Accordingly",
  "Similarly",
  "Ultimately",
]);
// These bounded phrases keep a verb repair inside an indirect question
// and prevent the same rewrite in a direct question or imperative.
const eventQuestion =
  "^(?:(?:Could|Can) you tell (?:me|us)|Do you know|I wonder|(?:I|We) do(?: not|n['’]t) know) when ";
const eventNoun =
  "the (?:lecture|seminar|conference|class|exam|workshop|course|meeting|interview)";
const componentSubject =
  "^(?:The|This|Our|My) (?:report|course|book|thesis|paper|program|programme|model|dataset)";
const componentCount =
  "(?:two|three|four|five|six|seven|eight|nine|ten|several)";
const componentNoun =
  "(?:section|chapter|part|module|element|component|stage|unit|step|table)";
const en: Rule[] = [
  ...englishDraftRevisions,
  ...englishTransfer,
  ...englishSentences,
  // A reporting phrase is essential here. A direct "When does ...?"
  // takes exactly the order that needs changing inside this question.
  [
    new RegExp(
      eventQuestion +
        "((?:does|did|will) " +
        eventNoun +
        " (?:begin|start|end|finish))$",
      "du",
    ),
    "embeddedEvent",
    "Inside this indirect question, put the event before its verb and keep the original tense.",
    (s) => {
      const [auxiliary, ...tail] = s.split(" ");
      const verb = tail.pop()!;
      const ending =
        auxiliary === "will"
          ? "will " + verb
          : auxiliary === "did"
            ? verb === "begin"
              ? "began"
              : verb + "ed"
            : verb + (verb === "finish" ? "es" : "s");
      return [...tail, ending].join(" ");
    },
    "در این پرسش غیرمستقیم، رویداد را پیش از فعل بیاور. زمان فعل را حفظ کن.",
  ],
  [
    new RegExp(eventQuestion + eventNoun + " (begin|start|end|finish)$", "du"),
    "eventPresent",
    "The event is singular. Add the third-person ending in the simple present.",
    (s) => s + (s === "finish" ? "es" : "s"),
    "رویداد مفرد است. در زمان حال ساده، فعل پایانهٔ سوم‌شخص مفرد می‌گیرد.",
  ],
  [
    new RegExp(
      eventQuestion + eventNoun + " will (begins|starts|ends|finishes)$",
      "du",
    ),
    "EN_MODAL_BASE",
    "Use the base form after will.",
    (s) => s.replace(/(?:es|s)$/u, ""),
    "پس از will شکل پایهٔ فعل می‌آید.",
  ],
  [
    new RegExp(
      componentSubject +
        " consists (from)(?= " +
        componentCount +
        " " +
        componentNoun +
        "s$)",
      "du",
    ),
    "constituents",
    "Use consist of to list the parts of a whole.",
    () => "of",
    "برای نام بردن از اجزای یک مجموعه، پس از consist حرف اضافهٔ of می‌آید.",
  ],
  [
    new RegExp(
      componentSubject +
        " (consist)(?= of " +
        componentCount +
        " " +
        componentNoun +
        "s$)",
      "du",
    ),
    "componentPresent",
    "With this singular subject use consists.",
    () => "consists",
    "فاعل جمله مفرد است و فعل consist پسوند s می‌گیرد.",
  ],
  [
    new RegExp(
      componentSubject +
        " consists of " +
        componentCount +
        " (" +
        componentNoun +
        ")$",
      "du",
    ),
    "componentCount",
    "These countable nouns need a plural after numbers greater than one.",
    (s) => s + "s",
    "در شمارش بیش از یک مورد، این اسم قابل شمارش را به شکل جمع بنویس.",
  ],
  // Keep the determiner and the count noun together in these corrections.
  [
    /^Each of (?:the|these|our) (?:models|algorithms|methods|systems|tools|applications|networks) (?:produces|requires|uses|needs|includes|contains|generates|returns) a (results|predictions|parameters|steps|values|scores)$/du,
    "aSingular",
    "After a, use a singular countable noun.",
    (s) => s.slice(0, -1),
    "پس از a اسم قابل شمارش مفرد می‌آید.",
  ],
  [
    /^Each (of)(?= (?:models|algorithms|methods|systems|tools|applications|networks) (?:produces|requires|uses|needs|includes|contains|generates|returns) (?:a result|a prediction|different results|different inputs|training|data|more data|less memory|more memory|a parameter|multiple steps)$)/du,
    "eachOfGroup",
    "Use each of the with this group, or each followed by a singular noun.",
    () => "of the",
    "برای اشاره به اعضای گروه، each of the با اسم جمع می‌آید. راه دیگر each با اسم مفرد است.",
  ],
  [
    /^(?:I|We|He|She|They|You) (lended)(?= (?:a|the) (?:book|laptop|pen|bike|car|tablet|phone) to (?:my|our|their|his|her|your|a) (?:sister|brother|friend|colleague|classmate|teacher|neighbor|neighbour)$)/du,
    "irregularLoan",
    "The past tense of lend is lent.",
    () => "lent",
    "شکل گذشتهٔ بی‌قاعدهٔ lend، فعل lent است.",
  ],
  [
    /^Each of (?:the|these|our) (?:models|algorithms|methods|systems|tools|applications|networks) (produce|require|use|need|include|contain|generate|return)(?= (?:a result|a prediction|different results|different inputs|training|data|more data|less memory|more memory|a parameter|multiple steps)$)/du,
    "eachOf",
    "Each is the singular subject. The plural noun after of does not determine the verb ending.",
    (s) => s + "s",
    "هستهٔ فاعل each مفرد است. در زمان حال ساده، فعل با each هماهنگ می‌شود، حتی اگر اسم پس از of جمع باشد.",
  ],
  // Limit capitalization to city names in explicit location phrases.
  // Words like may and nice have ordinary lowercase readings.
  [
    /^(?:(?:I|We|They|You) (?:live|study|work|studied|lived|worked)|(?:He|She) (?:lives|studies|works)) in (bamberg|munich|hamburg|frankfurt|paris|heidelberg|nuremberg|cologne|dresden|leipzig)$/du,
    "cityName",
    "Capitalize the city name after in.",
    (s) => s[0]!.toUpperCase() + s.slice(1),
    "در این جمله نام شهر با حرف بزرگ شروع می‌شود.",
  ],
  [
    /^(?:(?:I|You|We|They) (?=have )|(?:She|He) (?=has ))((?:have|has) (?:seen|met|visited|called|eaten|bought|taken|finished|watched|read|written))(?= (?:him|her|you|us|them|it|breakfast|lunch|dinner|a (?:book|letter|ticket)|the (?:report|film|book|train|bus|doctor|museum|movie)|my (?:friend|sister|mother|father|brother|homework)) (?:yesterday(?: morning| afternoon| evening)?|last (?:night|week|month|year))$)/du,
    "finishedPast",
    "Use the simple past with a finished time such as yesterday.",
    (token) => {
      const participle = token.split(" ")[1]!;
      const past: Record<string, string> = {
        seen: "saw",
        eaten: "ate",
        taken: "took",
        written: "wrote",
      };
      return past[participle] ?? participle;
    },
  ],
  [
    /^(?:I|We) would (appreciate)(?= if you could (?:send|call|reply|confirm|let|share|tell|check|provide|help|review|explain|arrange)(?: |$))/du,
    "appreciateRequest",
    "In this polite request use appreciate it before the if-clause.",
    () => "appreciate it",
  ],
  [
    /^([A-Z][a-z]{2,13}[ \t]+[a-z]{1,12})(?=,[ \t]+\p{L})/du,
    "linkerSpace",
    "Write this linking adverb as one word. Keep the comma after it.",
    (token) => {
      const word = token.replace(/[ \t]+/u, "");
      return joinedAdverbs.has(word) ? word : token;
    },
  ],
  [
    /^(?:He|She|They|We|I|You|The committee|The board|The team|The group|The students|The teachers|The authors) (?:often |sometimes |already |have |has |had |will |can )?((?:discuss|discussed|discusses) about)(?= (?:the|my|your|his|her|our|their|this|that|these|those) \p{L})/du,
    "discuss",
    "Discuss takes a direct object in this sentence.",
    (s) => s.slice(0, -6),
  ],
  // Match a topic after the listener, since "explain me to them" is
  // legitimate. Check agreement before recommending a complete sentence.
  [
    /^(?:(?:He|She) explain(?:ed|s)|(?:They|We|I|You) explain(?:ed)?|Please explain|Explain) ((?:me|us|them|him|her|you) the (?:(?:new|basic|old|main|first|second|last|next) )?(?:(?:problem|procedure|plan|rule|situation|reason|task|result|method|idea|system|difference|decision|step|exercise|instruction|algorithm|model|graph|dataset|experiment)s?|(?:process|approach)(?:es)?))$/du,
    "explain",
    "Use explain something to someone.",
    (s) => s.slice(s.indexOf(" ") + 1) + " to " + s.split(" ")[0],
  ],
  // Require a complete singular subject and an adverbial predicate. This
  // excludes compound subjects and bare infinitives such as "I saw it work".
  [
    /^(?:The|This|That|Our|My|Your|Their) (?:(?:new|old|first|second|proposed|trained) )?(?:algorithm|model|method|system|approach|program|programme|function|tool|application|solution|classifier|network) (work|perform|run|scale|function|operate)(?= (?:very |quite |especially |reasonably )?(?:well|better|poorly|correctly|efficiently|reliably|slowly|quickly|as expected)(?: (?:on|with|for|in) (?:[a-z]+ ){0,3}[a-z]+)?$)/du,
    "EN_SUBJECT_AGREEMENT",
    "This subject is singular. Add -s to this verb in the simple present.",
    (verb) => verb + "s",
  ],
  // Suggest ordinary past narration only for a finished event. Preserve
  // British and American spelling and leave contrasts with today untouched.
  [
    /^(?:Yesterday(?: morning| afternoon| evening)?|Last (?:night|week|month|year)),? (?:I|we|you|they) (analy[sz]e|evaluate|compare|examine|measure|validate|collect|test|check|review|explain|discuss|present|record|study)(?= (?:the|my|our|these|those) (?:(?:new|old|first|last|experimental|initial|final|training|test) )?(?:data|results?|findings|graphs?|reports?|models?|methods?|algorithms?|datasets?|samples?|examples?|solutions?|experiments?|problems?|questions?|hypothesis|hypotheses)$)/du,
    "finishedReport",
    "For an ordinary report of a completed event, use the simple past. A deliberate narrative present can be kept.",
    (verb) =>
      verb === "study" ? "studied" : verb + (verb.endsWith("e") ? "d" : "ed"),
    "برای گزارش معمول یک رویداد تمام‌شده از گذشتهٔ ساده استفاده کن. اگر عمداً با زمان حال روایت می‌کنی، می‌توانی همان شکل را نگه داری.",
  ],
  [
    /\b(?:differ|differs|differed) (to)(?= (?:each other|one another)(?: |$))/du,
    "differ",
    "Use differ from to compare two things.",
    () => "from",
  ],
  [
    /^(?:He|She|They|We|I|You) (told)(?= that (?:he|she|they|we|you|I|it) (?:was|were|is|are|has|had|have|would|could|will|can|did|does|do|felt|knew|wanted|needed|thought|saw|went)(?: |$))/du,
    "speech",
    "If the listener is not specified here, use said that.",
    () => "said",
  ],
  [
    /^(?:The|Our|This|That|Your|My|Their|His|Her) (?:equipment|information|advice|furniture|luggage|evidence|software|news|research|homework) (?:(?:that |which )?(?:you|he|she|they|we|I) (?:sent|gave|showed|offered|provided|brought) (?:me |us |them |him |her |you )?)?(are|were)(?= (?:[a-z]|\d))/du,
    "mass",
    "This uncountable noun takes a singular verb.",
    (s) => (s === "are" ? "is" : "was"),
  ],
  [
    /^No sooner had (?:he|she|they|we|you|I|it|(?:the|a|an) (?:review|session|debate|trial|concert|conference|meeting|discussion|lecture|interview|film|show|ceremony|event|class|exam|workshop|hearing)) (?:left|arrived|finished|started|begun|returned|spoken|opened|closed|entered|landed|ended|gone|come)(?: [^,;:]{1,36}?)? (when)(?= (?:the |a |an |he |she |they |we |you |I |it ))/du,
    "sooner",
    "Use than after the introductory phrase no sooner.",
    () => "than",
  ],
  [
    /\b(?:link|difference|relationship|contrast|distinction|connection|comparison|correlation) (among)(?= (?:the |these |those )?two (?:groups|values|approaches|methods|options|indicators|variables|countries|ideas|samples|results|models|concepts)(?: |$))/du,
    "between",
    "Here two distinct terms are compared with between.",
    () => "between",
  ],
  [
    /^(?:My|Your|Our|His|Her|Their|The) (?:father|mother|brother|sister|friend|teacher|manager|student|daughter|son|husband|wife|child|colleague|doctor|neighbour|neighbor) (have)(?= (?:a |an |the |no |two |three |some |many |my |his |her |to |been |just |already |never ))/du,
    "EN_SUBJECT_AGREEMENT",
    "A singular subject takes has here.",
    () => "has",
  ],
  [
    /^(?:I am|He is|She is|It is|We are|They are|You are|I was|He was|She was|We were|They were|(?:Our|My|Your|Their|Her|His) (?:son|daughter|brother|sister|cousin|friend|mother|father) (?:is|was)) (?:[2-9]|[1-9]\d|1\d\d|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety) (year)(?= old(?: |$))/du,
    "age",
    "After a number greater than one, use years before old.",
    () => "years",
  ],
  [
    /\b(?:arrived|arrive|arrives|arriving|met|left|returned|started|starts|finished|ended|begins|opened|closed|came|will come|will meet|will leave|seeing you|meeting you|visiting you|speaking to you) (in|at)(?= (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: morning| afternoon| evening| night)?(?: at \d+)?$)/du,
    "day",
    "Use on before a day of the week.",
    () => "on",
  ],
  [
    /^(?:I|We|They|You) (live|work|study)(?= (?:here|there|abroad|in [A-Z][a-z]+) since (?:19\d\d|20\d\d|last (?:year|summer|month|week))$)/du,
    "since",
    "Use a perfect tense for an ongoing situation that started in the past.",
    (s) =>
      s === "study"
        ? "have studied"
        : "have " + s + (s === "live" ? "d" : "ed"),
  ],
  [
    /^(?:I|He|She|We|They|You|It) (?:may|might|should|could|can|would|must|will) (?:not )?(visits|opens|returns|stays|buys|helps|sends|finds|looks|waits|reads|starts|believes|calls|sells|arrives|leaves|asks|moves|travels|seems|brings|keeps|gives|runs|pays|shows|uses|plans|prefers|explains|enjoys|agrees|decides|tries|replies|carries|flies|watches|teaches|finishes|passes)(?= |$)/du,
    "EN_MODAL_BASE",
    "The modal takes the base form.",
    (s) =>
      /ies$/u.test(s)
        ? s.slice(0, -3) + "y"
        : /(?:ch|sh|ss)es$/u.test(s)
          ? s.slice(0, -2)
          : s.slice(0, -1),
  ],
  [
    /^(?:I|We|They|You) wish (?:I|we|you|they|he|she) (would know)(?= (?:the |how |what |when |where |why |more |about ))/du,
    "wish",
    "A wish about the present state of knowing takes the past form.",
    () => "knew",
  ],
  [
    /\b(?:suggested|suggests|suggest) ((?:me|him|her|them|us|you) to) (?=(?:wait|leave|take|go|stay|call|visit|see|try|check|read|meet|send|apply|ask|consider|study|change|start|stop|speak|work)(?: |$))/du,
    "suggest",
    "With suggest, use that followed by the subject and base form.",
    (s) =>
      "that " +
      (
        {
          me: "I",
          him: "he",
          her: "she",
          them: "they",
          us: "we",
          you: "you",
        } as Record<string, string>
      )[s.split(" ")[0]!],
  ],
  [
    /^(?:Rarely|Seldom|Never) (we|they|you|I) (?=(?:encounter|see|find|have to|experience|meet|face|observe|discuss|visit|receive|hear|expect|consider|notice|acknowledge|recognise|recognize|accept|admit|question)(?: |$))/du,
    "inversion",
    "After a fronted negative adverb, put the auxiliary before the subject.",
    (s) => "do " + s,
  ],
  [
    /^Not until (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|then|yesterday|last (?:week|year|month)|\d{4}) ((?:he|she|we|they|I|you) (?:acknowledged|realized|realised|noticed|admitted|arrived|responded|replied|left|understood|saw|found|knew|came))(?= |$)/du,
    "inversion",
    "Use did before the subject and put the past verb in its base form.",
    (s) => {
      const [who, word] = s.split(" ") as [string, string];
      const base =
        (
          {
            replied: "reply",
            left: "leave",
            understood: "understand",
            saw: "see",
            found: "find",
            knew: "know",
            came: "come",
            admitted: "admit",
            responded: "respond",
          } as Record<string, string>
        )[word] ?? word.slice(0, -1);
      return "did " + who + " " + base;
    },
  ],
  [
    /\b(?:take|takes|taking|taken|took) (into account for)(?= (?:the |these |both |those |a |an |any |our |all ))/du,
    "account",
    "Take into account is followed directly by its object.",
    () => "into account",
  ],
];
// The same dative explanation applies to a present conversation and to a
// completed one, but only the latter must end in a past participle.
function conversationCase(prefix: string, suffix: string): Rule {
  return [
    new RegExp(
      "^" +
        prefix +
        " (?:heute |gestern |schon )?mit (die)(?= " +
        conversationPartner +
        suffix +
        "$)",
      "du",
    ),
    "conversationDative",
    "Mit verlangt den Dativ. Bei einem femininen Nomen im Singular wird die zu der.",
    () => "der",
    "حرف اضافهٔ mit داتیو می‌خواهد. حرف تعریف اسم مؤنث مفرد در اینجا از die به der تغییر می‌کند.",
  ];
}
const de: Rule[] = [
  ...germanDraftRevisions,
  // Require the final particle of teilnehmen. Without teil, an can
  // express motion toward a place and an accusative may be appropriate.
  [
    /^(?:Ich nehme|Wir nehmen|Du nimmst|Er nimmt|Sie nimmt|Sie nehmen) an (eine[nm]?)(?= (?:Konferenz|Tagung|Prüfung|Sitzung|Besprechung|Veranstaltung|Schulung|Studie) teil$)/du,
    "eventDative",
    "Bei der Teilnahme an einer Veranstaltung steht nach an der Dativ.",
    () => "einer",
    "برای شرکت در یک رویداد، teilnehmen با an و داتیو می‌آید. حرف تعریف را با جنس اسم هماهنگ کن.",
  ],
  [
    /^(?:Ich nehme|Wir nehmen|Du nimmst|Er nimmt|Sie nimmt|Sie nehmen) an (eine[nr]?)(?= (?:Kurs|Deutschkurs|Workshop|Wettbewerb|Kongress|Test|Vortrag) teil$)/du,
    "eventDative",
    "Bei der Teilnahme an einer Veranstaltung steht nach an der Dativ.",
    () => "einem",
    "برای شرکت در یک رویداد، teilnehmen با an و داتیو می‌آید. حرف تعریف را با جنس اسم هماهنگ کن.",
  ],
  // A complete, already inflected determiner tells us which ending
  // the adjective needs. Leave bare adjectives and plurals alone.
  [
    /^(?:Ich arbeite|Wir arbeiten|Er arbeitet|Sie arbeitet|Sie arbeiten) mit (?:einem (?=[a-zäöüß]+ (?:Datensatz|Modell|Programm|System|Verfahren|Algorithmus|Netzwerk|Ansatz)$)|einer (?=[a-zäöüß]+ (?:Methode|Tabelle|Datenbank|Datei|Hypothese|Version|Anwendung)$))((?:klein|groß|neu|alt|einfach|komplex|bekannt|unbekannt|öffentlich|aktuell|modern|bewährt)(?:es|er|em|e)?)(?= )/du,
    "dativeAdjective",
    "Nach mit einem oder mit einer endet das Adjektiv hier auf -en.",
    (s) => s.replace(/(?:es|er|em|e)$/u, "") + "en",
    "بعد از mit einem یا mit einer، صفتِ پیش از این اسم در حالت داتیو به en ختم می‌شود.",
  ],
  [
    /^Ich (weiß)(?= (?:(?:meine|die|diese) (?:Kollegin|Professorin|Lehrerin|Nachbarin|Betreuerin)|(?:den|meinen|diesen) (?:Professor|Lehrer|Nachbarn|Kollegen|Betreuer)|ihn|dich) seit (?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) (?:Jahren|Monaten|Wochen)$)/du,
    "acquaintance",
    "Für die Bekanntschaft mit einer Person verwendest du kennen.",
    () => "kenne",
    "در این جمله از آشنایی با یک شخص حرف می‌زنی. برای چنین آشنایی‌ای kennen به کار می‌رود.",
  ],
  [
    /^Ich (kennen|kennst|kennt)(?= (?:den|meinen|diesen) (?:Professor|Lehrer|Nachbarn|Kollegen|Betreuer) seit (?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) (?:Jahren|Monaten|Wochen)$)/du,
    "DE_ICH_FORM",
    "Mit ich steht kenne in der ersten Person Singular.",
    () => "kenne",
  ],
  [
    /^Wir (studiert|studiere|studierst)(?= in (?:Bamberg|München|Hamburg|Frankfurt|Paris|Heidelberg|Nürnberg|Köln|Dresden|Leipzig|Berlin)$)/du,
    "DE_PERSON",
    "Mit wir steht studieren in der ersten Person Plural.",
    () => "studieren",
  ],
  [
    /^(?:(?:Ich (?:wohne|lebe|arbeite|studiere)|Wir (?:wohnen|leben|arbeiten|studieren)) in|(?:Ich komme|Wir kommen) aus|(?:Ich fahre|Wir fahren) nach) (bamberg|münchen|hamburg|frankfurt|paris|heidelberg|nürnberg|köln|dresden|leipzig|berlin)$/du,
    "cityName",
    "Schreibe den Ortsnamen groß.",
    (s) => s[0]!.toUpperCase() + s.slice(1),
    "در این جمله نام شهر با حرف بزرگ شروع می‌شود.",
  ],
  [
    /^(?:Ich freue mich|Wir freuen uns|Sie freut sich|Er freut sich) (auf)(?= (?:dich|euch|Sie|ihn|sie) (?:wieder )?zu (?:sehen|treffen|besuchen)$)/du,
    "anticipateClause",
    "Vor der Infinitivgruppe steht hier darauf mit Komma.",
    () => "darauf,",
  ],
  ...germanTransfer,
  ...germanSentences,
  // Only a known singular feminine partner in a conversation licenses
  // "der" here. Plural nouns and ambiguous uses of "mit" need other forms.
  conversationCase(
    "(?:Ich habe|Du hast|(?:Er|Sie) hat|(?:Wir|Sie) haben|Ihr habt)",
    " (?:gesprochen|telefoniert|diskutiert|gearbeitet|zusammengearbeitet)",
  ),
  conversationCase(
    "(?:Ich (?:spreche|telefoniere|diskutiere|arbeite)|(?:Er|Sie) (?:spricht|telefoniert|diskutiert|arbeitet)|(?:Wir|Sie) (?:sprechen|telefonieren|diskutieren|arbeiten))",
    "",
  ),
  // A finite modal and a complete object make the final -e a misplaced
  // finite ending. Restrict the added -n to known infinitives.
  [
    new RegExp(
      "^(?:(?:Ich|Er|Sie) (?:muss|kann|soll|darf|will|möchte|müsste|sollte|könnte)|(?:Wir|Sie) (?:müssen|können|sollen|dürfen|wollen|möchten|müssten|sollten|könnten)) (?:heute |morgen |noch |jetzt )?(?:" +
        academicObject +
        ") (?:genau |kurz |noch einmal )?(erkläre|beschreibe|begründe|analysiere|überprüfe|prüfe|vergleiche|zeige|präsentiere|teste|diskutiere|verstehe|verbessere|formuliere|untersuche|verwende|löse|bearbeite|beantworte)$",
      "du",
    ),
    "DE_MODAL_BASE",
    "Nach dem Modalverb steht das Vollverb hier im Infinitiv am Satzende.",
    (verb) => (verb === "verbessere" ? "verbessern" : verb + "n"),
  ],
  [
    /^(?:(?:Die|Der) [A-ZÄÖÜ][a-zäöüß]+|Er|Sie|Wir|Ich) (?:widerspreche|widersprechen|widersprach|widersprachen|widerspricht) (die)(?= (?:Aussage|Ansicht|Meinung|Schlussfolgerung|Annahme|Behauptung|These|Darstellung|Empfehlung|Auffassung|Vorschrift|Entscheidung|Interpretation|Theorie)$)/du,
    "widersprechen",
    "Widersprechen verlangt hier den Dativ.",
    () => "der",
  ],
  [
    /^(?:Morgen|Heute|Übermorgen|Danach|Später|Nächste Woche|Am Montag|Am Wochenende|Nach (?:dem|der) (?:Kurs|Arbeit|Unterricht|Frühstück|Essen|Mittagessen|Abendessen|Schule|Prüfung)) (wir (?:reisen|bleiben|kommen|fliegen|fahren|besuchen|starten|treffen|schreiben|arbeiten|lernen|spielen|gehen)|ich (?:reise|bleibe|komme|fliege|fahre|besuche|starte|treffe|schreibe|arbeite|lerne|spiele|gehe))(?= |$)/du,
    "fronted",
    "Nach der Zeitangabe steht das finite Verb vor dem Subjekt.",
    (s) => s.slice(4) + " " + s.slice(0, 3),
  ],
  [
    /^(?:Ich kaufe|Er kauft|Sie kauft|Wir kaufen|Ich nehme|Ich möchte|Ich brauche|Er braucht|Sie braucht) (eine)(?= (?:Buch|Brot|Brötchen|Handy|Fahrrad|Ticket|Heft|Auto|Glas|Geschenk|Hemd|Kleid|Bild|Wörterbuch|Haus|Zimmer)(?: für (?:den|die|das|einen?|eine|mein(?:e|en)?|dein(?:e|en)?|sein(?:e|en)?|ihr(?:e|en)?) [A-ZÄÖÜ][a-zäöüß]+(?: (?:zur|zum|nach) [A-ZÄÖÜ][a-zäöüß]+)?)?$)/du,
    "neuter",
    "Bei einem sächlichen Nomen im Akkusativ steht hier ein.",
    () => "ein",
  ],
  [
    /^(?:Ich möchte|Er möchte|Sie möchte|Ich bestelle|Ich nehme|Ich kaufe|Er kauft|Sie kauft|Wir kaufen|Ich brauche|Wir brauchen) (ein)(?= (?:Tee|Saft|Kaffee|Salat|Kuchen|Espresso|Apfel|Burger|Wein)(?: bitte| für (?:dich|mich|uns|euch|sie|ihn))?$)/du,
    "order",
    "Hier steht ein männliches Nomen im Akkusativ.",
    () => "einen",
  ],
  [
    /\bdass (?:er|sie|es) (hat (?:(?:heute|morgen|übermorgen|jetzt|später) (?:(?:viel|wenig|genug|keine|mehr|weniger) )?Zeit|(?:viel|wenig|genug|keine|mehr|weniger) (?:Zeit|Geld|Geduld|Erfahrung|Arbeit|Glück|Angst|Interesse|Mut)))$/du,
    "hat",
    "Im dass-Satz steht das finite Verb am Ende.",
    (s) => s.slice(4) + " hat",
  ],
  [
    /^Der [A-ZÄÖÜ][a-zäöüß]+, auf (dem)(?= (?:sich (?:der|die|das) [A-ZÄÖÜ][a-zäöüß]+ (?:stützt|bezieht|verlässt|beruft|stützen|beziehen|verlassen|berufen)|(?:wir uns|sie sich) (?:stützen|beziehen|verlassen|berufen)|ich mich (?:stütze|beziehe|verlasse|berufe)), (?:ist|war|bleibt|fehlt|hat|wurde|wird)\b)/du,
    "relativeMasculine",
    "Bei diesem Verb mit auf steht das maskuline Relativpronomen im Akkusativ.",
    () => "den",
  ],
  [
    /^Die [A-ZÄÖÜ][a-zäöüß]+, auf (der)(?= (?:sich (?:der|die|das) [A-ZÄÖÜ][a-zäöüß]+ (?:stützt|bezieht|verlässt|beruft|stützen|beziehen|verlassen|berufen)|(?:wir uns|sie sich) (?:stützen|beziehen|verlassen|berufen)|ich mich (?:stütze|beziehe|verlasse|berufe)), (?:ist|war|bleibt|fehlt|hat|wurde|wird)\b)/du,
    "relativeFeminine",
    "Nach auf steht das feminine Relativpronomen bei diesem Verb im Akkusativ.",
    () => "die",
  ],
  [
    /^Die [A-ZÄÖÜ][a-zäöüß]+, auf (denen)(?= sich (?:der|die|das) [A-ZÄÖÜ][a-zäöüß]+ (?:stützt|bezieht|verlässt), (?:sind|waren|bleiben|fehlen|haben|wurden|werden)\b)/du,
    "relative",
    "Bei sich stützen, sich beziehen und sich verlassen steht auf mit Akkusativ.",
    () => "die",
  ],
  [
    /^Ich (sein)(?= (?:aus |in |zu Hause|müde|krank|hier|dort|glücklich|heute |jetzt |noch |nicht |ein |eine |schon |sehr |bereit|allein|pünktlich))/du,
    "DE_ICH_FORM",
    "Im Hauptsatz heißt es ich bin.",
    () => "bin",
  ],
  [
    /\b[Ss]eit (?:[2-9]|\d{2,3}|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|vielen|einigen) (Jahre?|Monate?|Tage?|Woche|Stunde|Minute)(?= |$)/du,
    "duration",
    "Seit regiert hier den Dativ Plural.",
    (s) => s + (/e$/u.test(s) ? "n" : "en"),
  ],
  [
    /^(?:Obwohl|Weil|Wenn|Nachdem|Bevor|Sobald|Falls|Während|Als) [^,;:]{3,110}, ((?:wir|sie|ich|er|es|du|ihr) (?:gingen|fuhren|blieben|kamen|waren|hatten|haben|sind|müssen|mussten|sollten|konnten|wollten|werden|können|wollen|hätten|wären|würden|lernen|gehen|fahren|bleiben|kommen|arbeiten|machen|ging|kam|blieb|war|bin|ist|gehe|muss|werde|hat|habe|wird|hätte|wäre|würde|kann|kommt|geht|lernt|fährt|bleibt))(?= |$)/du,
    "fronted",
    "Der Nebensatz besetzt das Vorfeld. Danach folgt das finite Verb.",
    (s, match) => {
      const [who, verb] = s.split(" ");
      if (!who || !verb) return s;
      if (
        who === "du" ||
        who === "ihr" ||
        (who !== "sie" && (who === "wir") !== /(?:en|ern|ind)$/u.test(verb))
      )
        return s;
      if (
        who === "ich" &&
        /^(?:ist|hat|kommt|geht|lernt|fährt|bleibt|wird)$/.test(verb)
      )
        return s;
      if (who !== "ich" && /^(?:bin|werde|gehe|habe)$/.test(verb)) return s;
      // The overlapping word-order rule also protects object + infinitive.
      // Use the same guard here so this fallback cannot undo its abstention.
      return swapGermanPair(s, match);
    },
  ],
  [
    /^(?:Ich (?:habe|hatte)|Du (?:hast|hattest)|(?:Er|Sie|Man) (?:hat|hatte)|(?:Wir|Sie) (?:haben|hatten)|Ihr (?:habt|hattet)) (vergessen)(?= (?:das|die|den|mein(?:e|en)?|dein(?:e|en)?|sein(?:e|en)?|ihr(?:e|en)?|unser(?:e|en)?|ein(?:e|en)?) (?:[a-zäöüß]+(?:e|en|es) )?[A-ZÄÖÜ][a-zäöüß]+ (?:zu [a-zäöüß]{2,}(?:en|ern|eln)|(?:ab|an|auf|aus|ein|mit|nach|vor|weg|zu|zurück)zu[a-zäöüß]{2,}(?:en|ern|eln))$)/du,
    "infinitive",
    "Vor der erweiterten Infinitivgruppe steht hier ein Komma.",
    (s) => s + ",",
  ],
  [
    /^Es ist (?:wichtig|notwendig|ratsam|sinnvoll|schwierig|unmöglich), (?:die|den|das|alle|beide|diese) [A-ZÄÖÜ][a-zäöüß]+ (berücksichtigen|beachten|verstehen|prüfen|vergleichen|erklären|vermeiden|erkennen|lösen|klären|verbessern|untersuchen|bewerten|lesen|besprechen|beantworten|zeigen|hören|schreiben|erfassen|erreichen|berechnen)$/du,
    "zu",
    "Die Infinitivgruppe braucht hier zu.",
    (s) => "zu " + s,
  ],
  [
    /^(?:Ich freue mich|Wir freuen uns|Er freut sich|Sie freut sich) (für)(?= (?:das|den|die) (?:kommende[n]?|nächste[n]?) (?:Wochenende|Urlaub|Reise|Monat|Besuch|Woche|Treffen)$)/du,
    "anticipate",
    "Sich auf etwas freuen drückt Vorfreude aus.",
    () => "auf",
  ],
  [
    /^Trotz (?:des|der) ([A-ZÄÖÜ][a-zäöüß]+,)(?= (?:blieben|gingen|fuhren|kamen|waren|haben|sind|ging|kam|bleibt|blieb|arbeite|arbeiten|arbeitet|arbeitete|arbeiteten) (?:wir|sie|ich|er|es)\b)/du,
    "comma",
    "Nach dieser einleitenden Präpositionalgruppe steht kein Komma.",
    (s) => s.slice(0, -1),
  ],
  [
    /^Je [^,]{4,90}, (?:umso|desto) ((?:wir|sie) (?:entdeckten|fanden|lernten|verstanden|wussten|erkannten|hatten|konnten|lernen|verstehen|entdecken) (?:mehr|weniger|besser|schneller))(?= |$)/du,
    "degree",
    "Nach umso oder desto kommt der Komparativ, dann das finite Verb.",
    (s) => s.split(" ").reverse().join(" "),
  ],
];
const fa: Record<string, string> = {
  byTransport:
    "برای بیان شیوهٔ رفت‌وآمد، بعد از by نام وسیله را بدون حرف تعریف بیاور.",
  singenParticiple: "در زمان پرفکت، شکل سوم فعل singen به صورت gesungen است.",
  feminineArticle:
    "این اسم مؤنث مفعول مستقیم است و در اینجا به eine نیاز دارد.",
  bleibenPerfect:
    "در زمان پرفکت برای bleiben از فعل کمکی sein و شکل geblieben استفاده کن.",
  dependentModal:
    "در این جملهٔ وابسته، فعل وجهیِ صرف‌شده را پس از مصدر قرار بده.",
  perfectAgreement: "برای این فاعل مفرد در حال کامل از has استفاده کن.",
  suggestAction:
    "وقتی خودِ فعالیت را بعد از suggest می‌آوری، شکل ing فعل را بنویس.",
  manyPlural: "برای این اسم‌های جمعِ قابل‌شمارش از many استفاده کن.",
  readingNoun:
    "در این جمله نام چیزی که می‌خوانی اسم است و با حرف بزرگ شروع می‌شود.",
  anticipation:
    "بعد از sich freuen auf این اسم مذکر در حالت آکوزاتیو با den می‌آید.",
  neuterSecondObject:
    "مفعول دوم خنثی و در حالت آکوزاتیو است. بسته به معرفه بودن از das یا ein استفاده کن.",
  femaleDative:
    "بعد از mit حالت داتیو می‌آید و حرف تعریف این اسم مؤنث der است.",
  playAgreement: "برای این فاعل مفرد در حال ساده از plays استفاده کن.",
  regularPerfect: "شکل سوم فعل wohnen برابر با gewohnt است.",
  lesenPerfect: "شکل سوم فعل lesen برابر با gelesen است.",
  doubleInfinitive:
    "اینجا در زمان پرفکت همراه فعل وجهی، هر دو فعل به صورت مصدر می‌آیند، مانند helfen können.",
  negativePast:
    "برای منفی کردن گذشتهٔ ساده از did not یا didn’t و شکل پایهٔ فعل استفاده کن.",
  accustomed:
    "وقتی از عادت داشتن به یک فعالیت می‌گویی، بعد از be used to شکل ing فعل را بیاور.",
  timeClause:
    "این بند زمان وقوع کار در آینده را نشان می‌دهد. فعل این بند را به حال ساده بنویس.",
  untilClause: "پیش از جملهٔ وابسته‌ای که با bis آغاز می‌شود، ویرگول بگذار.",
  masculinePossessive:
    "در اینجا اسم مذکر مفعول مستقیم است. واژهٔ ملکی و صفت پیش از اسم هر دو پسوند en می‌گیرند.",
  pastEvent:
    "این کار در زمانی مشخص در گذشته اتفاق افتاده است. از گذشتهٔ ساده استفاده کن.",
  interestedIn:
    "اگر بعد از interested فعل به شکل ing آمده است، پیش از آن in بگذار.",
  individual:
    "هر کدام از افراد یا چیزها را جداگانه در نظر گرفته‌ای. فعل باید مفرد باشد.",
  pluralSubject: "فاعل جمله جمع است. فعل را هم به شکل جمع بنویس.",
  masculineEnding:
    "در این جمله صفت بعد از einen و پیش از اسم مذکر به en ختم می‌شود.",
  dependentObject: "در این بند وابسته، hat را بعد از مفعول بیاور.",
  singularPresent:
    "فاعل یک نفر است. در زمان حال ساده، فعل را به شکل سوم شخص مفرد بنویس.",
  modalPerfect: "پس از فعل وجهی و have، شکل سوم فعل می‌آید.",
  passivePerfect: "در این ساختار مجهول، پس از been شکل سوم فعل را بیاور.",
  singlePerson: "فاعل یک نفر است. فعل را به شکل سوم شخص مفرد صرف کن.",
  neuterObject: "برای این اسم خنثی که مفعول مستقیم است، از ein استفاده کن.",
  neuterEnding:
    "در این جمله صفت بعد از ein و پیش از اسم خنثی پسوند es می‌گیرد.",
  dependentTime:
    "در این جملهٔ وابسته، زمان یا مکان را پیش از فعل صرف‌شده بیاور.",
  modalStem:
    "فعل وجهی یا würde صرف شده است. فعل اصلی در پایان این جمله باید به شکل مصدر باشد.",
  originDe:
    "برای گفتن اینکه اهل کدام کشور هستی از aus و حالت داتیو استفاده کن.",
  ageDe: "برای بیان سن با Jahre alt از شکل مناسب sein استفاده کن.",
  city: "نام این شهر در این جمله بدون حرف تعریف می‌آید.",
  feminine: "این اسم مؤنث است. برای یک مورد در حالت فاعلی از eine استفاده کن.",
  transport:
    "پس از mit از داتیو استفاده کن. برای این وسیلهٔ نقلیه حرف تعریف dem است.",
  drinkNoun: "در آلمانی اسم نوشیدنی را مانند بقیهٔ اسم‌ها با حرف بزرگ شروع کن.",
  motion:
    "در این جمله حرکت به مقصد را بیان می‌کنی. در زمان کامل از فعل کمکی sein استفاده کن.",
  waitDe:
    "برای گفتن اینکه منتظر چه چیزی یا چه کسی هستی از warten auf با آکوزاتیو استفاده کن.",
  helpDe: "شخصی که به او کمک می‌کنی بعد از helfen در حالت داتیو می‌آید.",
  interest:
    "برای بیان علاقه از ساختار sich für etwas interessieren استفاده کن.",
  possessive: "بعد از mit، صفت ملکیِ این اسم مؤنث در داتیو به er ختم می‌شود.",
  apply:
    "برای درخواست یک موقعیت شغلی از sich um eine Stelle bewerben استفاده کن.",
  modalDe: "در این جمله بعد از فعل وجهی، مصدر بدون zu می‌آید.",
  indirectDe: "در پرسش غیرمستقیم، فعل صرف‌شده را به آخر بند ببر.",
  dependDe:
    "برای بیان وابستگی در این جمله از abhängen von با داتیو استفاده کن.",
  relativeDatF:
    "در این بند موصولی، شخص مفعول داتیو است. برای این اسم مؤنث از der استفاده کن.",
  relativeDatM:
    "در این بند موصولی، شخص مفعول داتیو است. برای این اسم مذکر از dem استفاده کن.",
  recall: "برای یادآوری چیزی از sich an etwas erinnern استفاده کن.",
  insistDe: "برای اصرار بر چیزی از auf etwas bestehen با داتیو استفاده کن.",
  contrastDe:
    "برای نشان دادن تفاوت، پس از im Gegensatz از zu با داتیو استفاده کن.",

  ageBe:
    "برای گفتن سن در انگلیسی از فعل be استفاده کن. مثلاً I am thirty years old.",
  occupation: "وقتی شغل یک نفر را می‌گویی، پیش از نام شغل مفرد a یا an بگذار.",
  origin:
    "برای گفتن اینکه اهل کجا هستی، فعل come را در زمان حال ساده به کار ببر.",
  home: "وقتی home به معنی «به خانه» است، قبل از آن to نمی‌آید.",
  pluralThere:
    "اینجا دربارهٔ چند چیز جداگانه صحبت می‌کنی. در نوشتار معیار با اسم جمع از are یا were استفاده کن.",
  married: "برای معرفی همسر بعد از married از to استفاده کن.",
  listen:
    "برای گفتن اینکه به چه چیزی گوش می‌دهی، بعد از listen حرف اضافهٔ to را بیاور.",
  wait: "برای گفتن اینکه منتظر چه کسی هستی، بعد از wait از for استفاده کن.",
  indirect:
    "در پرسش غیرمستقیم، اول فاعل را بیاور و بعد فعل را. زمان فعل اصلی را حفظ کن.",
  durationFor:
    "برای طول یک بازه از for و برای زمان شروع آن از since استفاده کن.",
  stative: "اینجا know به معنی دانستن است. از حال ساده استفاده کن.",
  contrastLink:
    "بعد از بندی که با although یا even though شروع می‌شود، جملهٔ اصلی را بدون but بیاور.",
  enter: "برای ورود به یک مکان، نام آن را مستقیم بعد از enter بیاور.",
  information: "در این کاربرد information غیرقابل‌شمارش است و s جمع نمی‌گیرد.",
  insistOn:
    "برای اصرار بر انجام کاری، بعد از insist از on و فعل با ing استفاده کن.",
  headAgreement:
    "هستهٔ فاعل قبل از of مفرد است. حتی اگر اسم بعد از of جمع باشد، فعل را مفرد بیاور.",
  contradict: "چیزی که با آن مخالفت می‌شود مستقیم بعد از contradict می‌آید.",

  finishedPast:
    "وقتی با yesterday یا last week از زمانِ تمام‌شده حرف می‌زنی، فعل را به گذشتهٔ ساده ببر.",
  anticipateClause:
    "پیش از گروه مصدری با zu از darauf و سپس ویرگول استفاده کن.",
  appreciateRequest:
    "در این درخواست مؤدبانه، پیش از بخش شرطی if از appreciate it استفاده کن.",
  linkerSpace:
    "فاصلهٔ میان دو بخش این واژهٔ ربط را بردار. ویرگول پس از آن را نگه دار.",
  discuss:
    "موضوع گفت‌وگو را مستقیم بعد از فعل discuss بیاور. اینجا به about نیاز نیست.",
  widersprechen:
    "بعد از widersprechen مفعول در حالت داتیو می‌آید. این اسم مؤنث مفرد است و حرف تعریف آن در داتیو der است.",
  explain:
    "بعد از explain ابتدا موضوع را بیاور و برای گفتن اینکه توضیح را به چه کسی دادی از to استفاده کن.",
  differ:
    "برای گفتن اینکه دو چیز با یکدیگر فرق دارند از differ from استفاده کن.",
  speech:
    "اگر به شنونده اشاره نمی‌کنی، برای نقل گفته از said that استفاده کن. بعد از told معمولاً باید بگویی به چه کسی گفته شد.",
  mass: "این اسم در این کاربرد غیرقابل‌شمارش است و با فعل مفرد می‌آید.",
  neuter: "این اسم خنثی و مفعول مستقیم است. برای یک مورد از ein استفاده کن.",
  sooner:
    "برای بیان رخ دادن فوری اتفاق دوم بعد از no sooner از than استفاده کن.",
  order: "اینجا اسم مذکر مفعول مستقیم است. برای یک مورد از einen استفاده کن.",
  hat: "در این بند وابسته، شکل صرف‌شدهٔ فعل به انتهای بند می‌رود.",
  relativeFeminine:
    "در این کاربرد حرف اضافهٔ auf با آکوزاتیو می‌آید. برای این اسم مؤنث ضمیر موصولی die است.",
  relativeMasculine:
    "در این کاربرد، فعل با auf مفعول آکوزاتیو می‌گیرد. برای اسم مذکر مفرد، ضمیر موصولی den است.",
  relative:
    "در این ساختار، حرف اضافهٔ auf با آکوزاتیو می‌آید. ضمیر موصولی جمع در این حالت die است.",
  between:
    "اینجا دو طرف مشخص را مقایسه می‌کنی. برای بیان رابطهٔ میان آن دو از between استفاده کن.",
  age: "وقتی سن بیشتر از یک سال است، واژهٔ سال پیش از old به شکل جمع می‌آید.",
  day: "برای روز مشخص هفته از on استفاده کن.",
  since:
    "وضعیتی که از زمان مشخصی شروع شده و هنوز ادامه دارد به زمان کامل نیاز دارد.",
  wish: "برای آرزوی دانستن چیزی در زمان حال، بعد از wish شکل گذشتهٔ know را بیاور.",
  suggest:
    "بعد از suggest می‌توانی یک بند با that و فاعل و شکل پایهٔ فعل بسازی.",
  inversion:
    "وقتی عبارت منفی یا محدودکننده را اول جمله می‌آوری، فعل کمکی را قبل از فاعل بگذار.",
  account: "در این ساختار مفعول را مستقیم بعد از take into account بیاور.",
  duration:
    "برای مدت چند روز، ماه یا سال، بعد از seit از جمع داتیو استفاده کن.",
  fronted:
    "بعد از عبارت زمانی یا بند وابستهٔ آغاز جمله، فعل صرف‌شده را پیش از فاعل بگذار.",
  infinitive: "این گروه مصدری را با ویرگول از بند اصلی جدا کن.",
  zu: "در این ساختار گروه مصدری با zu کامل می‌شود.",
  anticipate:
    "برای ابراز اشتیاق نسبت به رویداد آینده از sich freuen auf استفاده کن.",
  comma: "بعد از این گروه حرف اضافه و قبل از فعل ویرگول لازم نیست.",
  degree:
    "بعد از umso یا desto ابتدا صفت یا قید تفضیلی، بعد فعل صرف‌شده می‌آید.",
};
const wordOrderRules = {
  en: {
    // Keep direct quantity questions out of statements and quoted fragments.
    question: [
      ...en,
      ...englishQuestions,
      ...beginnerQuestions,
      ...levelEnglishQuestions,
    ],
    statement: [...en, ...englishOrder, ...levelEnglish],
  },
  de: {
    // Restrict spelling in direct technical questions to that sentence type.
    question: [
      ...de,
      ...germanOrder,
      ...germanQuestions,
      ...levelGermanQuestions,
    ],
    statement: [...de, ...germanOrder, ...levelGerman],
  },
};

// Match against ordinary spaces, then use UTF-16 offsets in the original
// clause for both the displayed excerpt and the replacement boundaries.
function clauseSpacing(raw: string) {
  if (!/ {2}|[\t\u00a0\u202f]/u.test(raw)) return { clause: raw };
  const offsets: number[] = [];
  let clause = "";
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i]!;
    const space = /[ \t\u00a0\u202f]/u.test(char);
    if (space && clause.endsWith(" ")) continue;
    offsets.push(i);
    clause += space ? " " : char;
  }
  offsets.push(raw.length);
  return { clause, offsets };
}

// Only rescan a second subject after an independent first predicate.
// "My friend and my sister work ..." and "I watched my brother drive"
// must never be split into singular subjects.
function clauseSections(text: string, language: "en" | "de") {
  const sections: { start: number; value: string }[] = [];
  if (text.length > 640) return sections;
  const separator =
    language === "en"
      ? /(?:, (?:but|and|yet|so) |; )(?=(?:I|we|you|he|she|they|my|your|our|the|his|her|their) )/gu
      : /(?:, (?:aber|und|denn|doch) | und |; )(?=(?:ich|du|er|sie|es|wir|ihr|Sie) )|, (?=(?:weil|obwohl|damit|bevor|nachdem|sobald|wenn) )/gu;
  let start = 0;
  const save = (end: number) => {
    const piece = text.slice(start, end);
    if (piece.length > 5)
      sections.push({ start, value: piece[0]!.toUpperCase() + piece.slice(1) });
  };
  for (const join of text.matchAll(separator)) {
    const end = join.index!;
    if (end - start < 8) continue;
    if (join[0] === ", and " && text.slice(start, end).includes(",")) continue;
    if (
      join[0] === " und " &&
      !/^(?:Ich|Wir|Du|Sie|Er|Ihr|ich|wir|du|sie|er|ihr) [a-zäöüß]+ /u.test(
        text.slice(start, end),
      )
    )
      continue;
    save(end);
    if (join[0] === ", ") return sections;
    start = end + join[0].length;
  }
  if (start) save(text.length);
  return sections;
}

/** ", ruf mich an", ", lassen Sie es": a verb opens the clause after next. */
function laterMainClause(rest: string) {
  const [, verb, next] =
    /^[^.!?,;:]*, (\p{Ll}+) (du|ihr|Sie|mich|mir|uns|ich|wir|er|sie|es|man|bitte|doch|einfach|sofort)(?!\p{L})/u.exec(
      rest,
    ) ?? [];
  // "…, sagen Sie es mir" asks for something.
  if (next === "Sie" && /en$/u.test(verb!)) return true;
  return (
    !!verb &&
    // "…, sagt er" only names the speaker.
    !/^(?:sag|mein|frag|denk|dach|glaub|schr[ei]+b|antwort|erzähl|erklär|find|fand|rief|ruft)\p{Ll}*$/u.test(
      verb,
    ) &&
    (/^(?:bleib|denk|fahr|frag|geh|gib|hilf|hol|hör|iss|komm|lass|lies|mach|nimm|ruf|sag|schau|schick|schreib|sei|sieh|trink|zeig)e?$/u.test(
      verb,
    ) ||
      germanVerbForms(verb).some(([, form]) => form !== "participle"))
  );
}

export function revisionIssues(
  text: string,
  language: "en" | "de",
  support: "en" | "de" | "fa",
): WritingIssue[] {
  const result: WritingIssue[] =
    language === "de"
      ? [
          ...phraseIssues(text, support),
          ...germanClauseReview(text, support),
          ...germanNounReview(text, support),
          ...germanSubjectArticles(text, support),
          ...germanObjectArticles(text, support),
          ...germanSecondAuxiliary(text, support),
          ...countedNouns(text, "de", support),
          ...academicInflection(text, support),
          ...germanAgreementReview(text, support),
        ]
      : [
          ...englishClauseReview(text, support),
          ...englishNounUsage(text, support),
          ...englishWordForms(text, support),
          ...countedNouns(text, "en", support),
          ...englishPastTime(text, support),
          // Confirm a count boundary or an explicit comparator before suggesting an edit.
          ...englishInflection(text, support),
          ...englishEssayIssues(text, support),
        ];
  // Submit original offsets to the same overlap and second-pass checks as
  // other draft suggestions. Do not silently apply an edit to an answer.
  result.push(...advancedWritingIssues(text, language, support));
  // Use the entire draft so the matrix predicate can follow an embedded clause.
  result.push(...complexAgreement(text, language, support));
  // Keep the new clause constructions in ungraded advice only. The answer
  // key, the learner's response and the assessment verdict do not change.
  result.push(...complexClauses(text, language, support));
  result.push(...sentenceBoundaries(text, language, support));
  for (const m of text.matchAll(/(?:^|[.!?]\s+)([^.!?\n\r]+)/gu)) {
    const raw = m[1]!.trim();
    const offset = m.index! + m[0].indexOf(raw);
    // A reference such as Vol. I is a single subject. The dot does not
    // introduce a new first-person sentence to which a verb rule can apply.
    if (
      language === "en" &&
      /^I\b/u.test(raw) &&
      /\b(?:vol|art|bk|ch|chap|no|nr|p|pp|fig|sec|para|ed)\.\s+$/iu.test(
        text.slice(0, offset),
      )
    )
      continue;
    const { clause, offsets } = clauseSpacing(raw);
    const mode =
      text[m.index! + m[0].length] === "?" ? "question" : "statement";
    const scan = (value: string, base: number, rules: readonly Rule[]) => {
      for (const [pattern, ruleId, message, edit, persianMessage] of rules) {
        // A stand-alone direct question and an embedded wh-clause can
        // start with identical words. Use the actual sentence punctuation.
        if (
          mode === "question" &&
          (ruleId === "coordSubject" ||
            (ruleId === "dependentOrder" && !clause.includes(",")))
        )
          continue;
        const first = pattern.exec(value);
        if (!first) continue;
        // Another sentence can establish a deliberate narrative present.
        // Keep tense suggestions limited to one independent report.
        if (
          ruleId === "finishedReport" &&
          ![raw, raw + "."].includes(text.trim())
        )
          continue;
        const matches =
          !pattern.source.startsWith("^") &&
          first.index + first[0].length < value.length &&
          /[,;]|\b(?:and|but|or|und|oder|aber)\b/u.test(value)
            ? value.matchAll(new RegExp(pattern.source, pattern.flags + "g"))
            : [first];
        for (const match of matches) {
          const replacement = edit(match[1]!, match);
          if (!replacement || replacement === match[1]) continue;
          const [from, to] = match.indices![1]!;
          const start = offset + (offsets?.[base + from] ?? base + from);
          const end = offset + (offsets?.[base + to] ?? base + to);
          const original = text.slice(start, end);
          if (original === replacement) continue;
          result.push({
            start,
            end,
            original,
            replacement,
            ruleId,
            message:
              support === "fa"
                ? (persianMessage ?? fa[ruleId] ?? message)
                : message,
          });
        }
      }
    };
    scan(clause, 0, wordOrderRules[language][mode]);
    if (mode === "statement") {
      // Check the whole statement first so a subordinate clause or the
      // second half of a compound subject cannot look like a new sentence.
      scan(clause, 0, language === "en" ? beginnerEnglish : beginnerGerman);
      for (const section of clauseSections(clause, language))
        scan(
          section.value,
          section.start,
          language === "en" ? englishDraftRevisions : germanDraftRevisions,
        );
    }
  }
  // A bare verb beside a finished time ("He go there last week") may stand for
  // the past. Do not present the present tense as its correction.
  const specific = result.filter((issue) => {
    if (misreads(text, language, issue, knownGermanWord)) return false;
    if (language === "en") return !guessesPresent(text, issue);
    const before = text.slice(0, issue.start);
    // A dash already separates "— bevor ich ging" and "— sondern".
    if (issue.replacement.startsWith(",") && /[–—]\s*$/u.test(before))
      return false;
    // "Wie auch immer, ihr braucht" is a remark, not a dependent clause.
    return !(
      /(?:afterDependent|fronted|deInitial)$/u.test(issue.ruleId) &&
      (/(?:^|[.!?]\s+)(?:(?:Wie|Was|Wer|Wo) auch immer|Ob [^.!?,]* oder [^.!?,]*), $/u.test(
        before,
      ) ||
        // "Was jetzt ist, es wird nicht bleiben": es takes up the whole clause
        // again, so changing places cannot be the repair.
        (/^(?:es|er|das|der) /u.test(issue.original) &&
          /(?:^|[.!?]\s+)(?:Was|Wer) [^.!?,]*, $/u.test(before)) ||
        // "Falls du merkst, es geht nicht, ruf mich an": the main clause comes
        // later, and the clause in the middle says what somebody notices.
        laterMainClause(text.slice(issue.end)) ||
        // "… gefallen… nun, ich habe": the sentence starts again.
        /(?:…|\.{3})[^.!?]*$|[,–—] (?:na |nun |also )?(?:nun|ja|naja|tja|also|gut|schön|ach|nein|okay|ok), $/u.test(
          before,
        ) ||
        hypotheticalOrder(
          (before + text.slice(issue.start))
            .slice(/[^.!?;:]*$/u.exec(before)!.index)
            .trimStart(),
        ) ||
        phraseInFront(
          before
            .split(/[.!?;:]\s+/u)
            .at(-1)!
            .replace(/,\s*$/u, ""),
        ))
    );
  });
  if (language === "en")
    specific.push(
      ...englishEverydayErrors(text, support, specific, (issue) =>
        misreads(text, "en", issue),
      ),
    );
  else
    specific.push(
      ...germanEverydayErrors(text, support, specific, (issue) =>
        misreads(text, "de", issue),
      ),
    );
  return [
    ...specific,
    ...generalSentenceIssues(
      text,
      language,
      support,
      specific,
      knownGermanWord,
    ),
  ];
}
