import type { Rule } from "./revision-patterns";
// Use the shared irregular forms only after checking a concrete present-tense context.
import { ENGLISH_FINITE_TO_BASE } from "./english-lexicon";

// These are suggestions for whole declarative sentences in an open draft.
// Keep the vocabulary finite: a count before a noun modifier ("two child
// actors") or an amount ("zwei Euro") is not evidence of a plural error.
const enPlural: Readonly<Record<string, string>> = {
  child: "children",
  childs: "children",
  childrens: "children",
  woman: "women",
  womans: "women",
  man: "men",
  mans: "men",
  box: "boxes",
  boxs: "boxes",
  book: "books",
  sister: "sisters",
  brother: "brothers",
  // Family counts can appear alongside a separate have/has mistake.
  cousin: "cousins",
  friend: "friends",
  // Only count objects with a known plural. Do not infer the form by appending s.
  dog: "dogs",
  cat: "cats",
  car: "cars",
  bike: "bikes",
  pen: "pens",
  bag: "bags",
  chair: "chairs",
  apple: "apples",
};
const dePlural: Readonly<Record<string, string>> = {
  Buch: "Bücher",
  Kind: "Kinder",
  Bruder: "Brüder",
  Schwester: "Schwestern",
  Hund: "Hunde",
  Katze: "Katzen",
  Tisch: "Tische",
  Stuhl: "Stühle",
  Freund: "Freunde",
  Heft: "Hefte",
  Apfel: "Äpfel",
  Tasche: "Taschen",
  Auto: "Autos",
  Frau: "Frauen",
  Mann: "Männer",
};
// Verify the entire object list before suggesting a change in either half.
// Clauses with an unknown modifier or a compound noun are left alone.
const enCount =
  /^(?:(?:I|We|You|They|He|She|My (?:sister|brother|friend|mother|father)) (?:has|have)|There are) (?:two|three|four|five|six|seven|eight|nine|ten) [a-z]+(?: and (?:two|three|four|five|six|seven|eight|nine|ten) [a-z]+)?$/u;
// In a shopping list or location statement the same noun still has to be
// independently countable. A measure followed by another noun will not match.
const deCount =
  /^(?:Ich (?:habe|kaufe)|Du (?:hast|kaufst)|(?:Er|Sie|Mein Bruder|Meine Schwester) (?:hat|kauft)|(?:Wir|Sie) (?:haben|kaufen)|Es gibt|(?:Hier|Dort) (?:liegen|stehen)) (?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) \p{Lu}\p{L}+(?: und (?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) \p{Lu}\p{L}+)?$/u;

// Keep mass nouns separate from compounds such as "money orders".
export const beginnerQuestions: readonly Rule[] = [
  [
    /^How (many) (?:information|money|water|milk|time) do (?:I|you|we|they) (?:need|have|want)$/du,
    "massQuantity",
    "Ask about the amount with how much.",
    () => "much",
    "برای پرسیدن مقدار این اسم غیرقابل‌شمارش از how much استفاده کن.",
  ],
];

// Only these present-tense forms have an unambiguous base under the rules below.
const habitualBase = (v: string) => ENGLISH_FINITE_TO_BASE[v] ?? v.slice(0, -1);
export const beginnerEnglish: readonly Rule[] = [
  // A time phrase does not change the person of the subject. Limit the
  // repair to ordinary daily activities rather than removing every final s.
  [
    /^(?:On (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|In the (?:morning|afternoon|evening)|At night|Every (?:day|morning|evening))[,]? (?:I|we|they|you) (goes|watches|studies|plays|eats|drinks|reads|speaks) (?:to school|to work|home|TV|English|German|French|football|tennis|bread|breakfast|tea|milk|coffee|books)$/du,
    "routineAfterTime",
    "The subject still takes the base verb after a time phrase.",
    habitualBase,
    "بعد از عبارت زمانی هم برای این فاعل از شکل سادهٔ فعل استفاده کن.",
  ],
  [
    /^(?:I|We|You|They) (has) (?=(?:two|three|four|five|six|seven|eight|nine|ten) )/du,
    "countedHave",
    "Use have with this subject in the present.",
    (v, m) => (enCount.test(m.input) ? "have" : v),
    "با این فاعل در زمان حال از have استفاده کن.",
  ],
  // Preserve the negative meaning. Never rewrite "no longer" or the
  // affirmative part of a sentence that contains somebody's reported words.
  [
    /^(?:I|We|You|They) (no) (?:like|drink|eat|speak|play|study) (?:tea|milk|coffee|eggs|bread|fish|English|German|French|football|tennis)$/du,
    "negativeSimple",
    "Use do not before the main verb to keep this sentence negative.",
    () => "do not",
    "برای حفظ معنای منفی پیش از فعل اصلی do not بیاور.",
  ],
  [
    /^(?:He|She|My (?:friend|brother|sister|father|mother)) (?:does not|doesn['’]t) (goes|likes|watches|studies|plays|eats|drinks|reads|speaks) (?:to school|to work|TV|English|German|French|football|tennis|bread|eggs|tea|milk|coffee|books)$/du,
    "negativeBase",
    "After does not, use the base form of the main verb.",
    habitualBase,
    "بعد از does not یا doesn’t فعل اصلی را به شکل ساده بنویس.",
  ],
  [
    /^(?:Do not|Don['’]t) (to (?:run|touch|open|close|eat|drink|go|play))(?= (?:here|there|in the hall|the screen|the door|the window|this|that)|$)/du,
    "negativeRequest",
    "Put the base verb directly after the negative command.",
    (v) => v.slice(3),
    "در دستور منفی بعد از don’t فعل ساده می‌آید.",
  ],
  // Match a complete short predicate, excluding possessive "her" noun phrases.
  [
    /^(Her|Him) (?:lives|works|studies) (?:here|there|at home|at school|in \p{Lu}\p{Ll}+)$/du,
    "subjectCase",
    "This pronoun is the subject of the sentence.",
    (v) => (v === "Her" ? "She" : "He"),
    "این ضمیر نقش فاعل دارد. از شکل فاعلی آن استفاده کن.",
  ],
  [
    /^(?:(?:I|You|They|We) have|(?:She|He) has) (car|bike|dog|cat|book|pen|bag|phone|brother|sister)$/du,
    "onePossession",
    "Use a before one countable item when introducing it.",
    (v) => "a " + v,
    "برای معرفی یک مورد از این اسم قابل‌شمارش می‌توانی قبل از آن a بگذاری.",
  ],
  [
    /^(?:We meet|They meet|I work|We play football|The course starts) (in) (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/du,
    "weekdayOn",
    "Use on for a day of the week.",
    () => "on",
    "پیش از نام روز هفته از on استفاده کن.",
  ],
  // A plural copula and the demonstrative or noun must agree on number
  // before choosing which single word to repair. Keep distance unchanged.
  [
    /^(This|That) (?:shoes|books|bags|chairs|pens|keys|apples) are (?:wet|dry|blue|red|green|new|old|here|there)$/du,
    "demonstrativePlural",
    "Use a plural demonstrative with this plural noun.",
    (v) => (v === "This" ? "These" : "Those"),
    "برای اسم جمع از these یا those استفاده کن.",
  ],
  [
    /^(?:These|Those) (shoe|book|bag|chair|pen|key|apple) are (?:wet|dry|blue|red|green|new|old|here|there)$/du,
    "demonstrativeNoun",
    "The demonstrative and are both indicate a plural noun.",
    (v) => v + "s",
    "بعد از these و those این اسم را به شکل جمع بنویس.",
  ],
  // Check a repeated subject only after an unambiguous copular clause.
  [
    /^(?:I am|You are|We are|They are|He is|She is) (?:a student|a teacher|at (?:home|school|work)|here|there|ready|tired|happy) (?:and|but) (?:he|she) (are|am) (?:my friend|a student|a teacher|at (?:home|school|work)|here|there|ready|tired|happy)$/du,
    "coordinatedBe",
    "In this clause he or she takes is.",
    () => "is",
    "در بخش دوم جمله برای فاعل he یا she از is استفاده کن.",
  ],
  [
    /^(?:My|Your|Our|His|Her|Their) (?:brother|sister|friend|mother|father|son|daughter) (watch|play)(?: TV| football| tennis| basketball)(?: every (?:day|morning|evening|night))?$/du,
    "routineVerb",
    "Use the third-person singular ending for one person's routine.",
    (v) => (v === "watch" ? "watches" : "plays"),
    "برای کار روزمرهٔ یک نفر، فعل حال ساده را با s یا es بنویس.",
  ],
  [
    /\b(?:two|three|four|five|six|seven|eight|nine|ten) ([a-z]+)(?= and |$)/du,
    "countedPlural",
    "After a number greater than one, use the plural of this countable noun.",
    (word, match) =>
      enCount.test(match.input) && Object.hasOwn(enPlural, word)
        ? enPlural[word]!
        : word,
    "بعد از عدد بزرگ‌تر از یک، این اسم قابل‌شمارش را به شکل جمع بنویس.",
  ],
  // Be explicit about possession before a noun; "this is mine" alone is fine.
  [
    /^(?:This|That) is (mine|hers|yours|theirs|ours) (?:(?:new|old|blue|red) )?(?:phone|bag|book|car|bike|coat|house|pen|key|notebook)$/du,
    "possessiveBeforeNoun",
    "Use a possessive adjective directly before a noun.",
    (word) =>
      (
        ({
          mine: "my",
          hers: "her",
          yours: "your",
          theirs: "their",
          ours: "our",
        }) as Record<string, string>
      )[word]!,
    "پیش از اسم از صفت ملکی مثل my یا her استفاده کن.",
  ],
  // Restrict singular agreement to a complete subject and a simple predicate.
  // In particular, "my brother and I" and reported subjunctives do not match.
  [
    /^(?:My|Your|Our|His|Her|Their) (?:brother|sister|friend|mother|father|teacher|son|daughter) (are|am) (?:(?:a|an) [a-z]+|at (?:home|school|work)|here|there|ready|tired|happy)$/du,
    "singularBe",
    "For one person here, use is.",
    () => "is",
    "برای این فاعل مفرد از is استفاده کن.",
  ],
  [
    /^(?:My|Your|Our|His|Her|Their) (?:brother|sister|friend|mother|father|son|daughter) (study) (?:English|German|French|Spanish|maths|math)(?: (?:every (?:day|morning|evening)|at (?:school|home)))?$/du,
    "dailyStudy",
    "Change the final y to ies for this person in the simple present.",
    () => "studies",
    "برای سوم شخص مفرد در حال ساده، آخر study را به ies تغییر بده.",
  ],
  // The second subject starts a fresh clause, not a second verb governed by a modal.
  [
    /^(?:I|We|They|He|She) (?:go(?:es)?|walks?|runs?) to (?:school|work|the park) (?:and|but) (?:he|she) (play|watch|study)(?= (?:football|tennis|basketball|TV|English|German)(?: every day)?$)/du,
    "coordinatedHabit",
    "The second subject is singular. Use the third-person form in this clause.",
    (v) => (v === "study" ? "studies" : v === "watch" ? "watches" : "plays"),
    "بخش دوم فاعل مفرد خودش را دارد. فعل را به شکل سوم شخص مفرد بنویس.",
  ],
  // A clause-initial ability statement excludes the purpose infinitive in
  // "as fast as I can to help" and the noun in "the can to my right".
  [
    /(?:^| and | but )(?:I|[Yy]ou|[Hh]e|[Ss]he|[Ww]e|[Tt]hey) (?:can|cannot|can['’]t) (to (?:swim|drive|dance|sing|cook|run|ride|walk|ski))(?= (?:well|fast|today|now|very well|a car|a bike)$| (?:and|but) |$)/du,
    "abilityBase",
    "Use the base verb after can, without to.",
    (s, m) =>
      /^(?:I|You|He|She|We|They) (?:can|cannot|can['’]t) /u.test(m.input)
        ? s.slice(3)
        : s,
    "بعد از can یا شکل منفی آن، فعل ساده را بدون to بیاور.",
  ],
];

export const beginnerGerman: readonly Rule[] = [
  // Keep the personal verb next to ich. A subordinate clause or the
  // infinitive of a modal construction cannot meet this full pattern.
  [
    /^Ich ((?:oft|immer|manchmal|selten|nie) (?:lerne|spiele|trinke|lese|esse)) (?:Deutsch|Englisch|Tennis|Fußball|Tee|Kaffee|Bücher|Brot)$/du,
    "habitSecond",
    "Im Hauptsatz folgt auf ich das gebeugte Verb und danach das Häufigkeitswort.",
    (v) => v.split(" ").reverse().join(" "),
    "در جملهٔ اصلی فعل صرف‌شده را بعد از ich و پیش از قید تکرار بیاور.",
  ],
  [
    /^(?:Hier|Dort|Heute) (trinken|lernen|spielen|kaufen|kochen|machen) man (?:Tee|Kaffee|Deutsch|Englisch|Tennis|Fußball|Brot|Reis|Sport)$/du,
    "manSingular",
    "Das Pronomen man verlangt die dritte Person Singular.",
    (v) => v.slice(0, -2) + "t",
    "با ضمیر man فعل را به شکل سوم شخص مفرد صرف کن.",
  ],
  // After coordinating denn the next statement keeps ordinary word order.
  // Do not move a verb in a question with the particle denn or after weil.
  [
    /^(?:Ich lerne (?:Deutsch|Englisch)|Ich esse (?:jetzt|hier)|Ich bleibe zu Hause|Ich gehe nach Hause), denn ((?:wohne|lebe|habe|bin) ich) (?:in \p{Lu}\p{Ll}+|Hunger|Durst|Zeit|müde|krank)$/du,
    "dennStatement",
    "Nach denn bleibt die Reihenfolge eines Hauptsatzes erhalten.",
    (v) => "ich " + v.slice(0, -4),
    "بعد از denn ترتیب جملهٔ اصلی را حفظ کن. در این جمله ich پیش از فعل می‌آید.",
  ],
  // A bare singular quantity has no adjective ending. Exclude countable
  // plural meanings such as Zeiten and Arbeiten, even when the stems match.
  [
    /^(?:Ich habe|Du hast|(?:Er|Sie) hat|(?:Wir|Sie) haben|(?:Heute|Morgen) (?:haben wir|habe ich)) (viele|wenige) (?:Zeit|Arbeit|Geld|Wasser|Milch|Glück)$/du,
    "massAmount",
    "Bei dieser unzählbaren Menge bleibt viel oder wenig ohne Endung.",
    (v) => v.slice(0, -1),
    "برای این مقدار غیرقابل‌شمارش از viel یا wenig بدون پسوند استفاده کن.",
  ],
  [
    /^(?:Ich (?:sehe|kenne|besuche|frage)|Wir (?:sehen|kennen|besuchen|fragen)) (er)(?: gut| oft| heute| morgen)?$/du,
    "objectIhn",
    "Das direkte Objekt braucht hier die Akkusativform ihn.",
    () => "ihn",
    "ضمیر er در نقش مفعول مستقیم به ihn تبدیل می‌شود.",
  ],
  // The head noun and singular verb resolve the number of Mädchen or
  // Kind. A genitive group or a plural subject must stay untouched.
  [
    /^(Der|Die) (?:kleine|junge|nette) (?:Mädchen|Kind) (?:liest|spielt|lernt|schläft|lacht|singt)$/du,
    "neuterSubject",
    "Dieses Nomen ist im Singular sächlich. Im Nominativ heißt der Artikel das.",
    () => "Das",
    "این اسم در حالت مفرد خنثی است و برای فاعل از حرف تعریف das استفاده می‌شود.",
  ],
  [
    /^Das ist (Buch|Heft|Auto|Fahrrad|Haus|Zimmer|Kind|Fenster|Bett)$/du,
    "introduceNeuter",
    "Zum Vorstellen einer einzelnen Sache oder Person passt hier ein.",
    (v) => "ein " + v,
    "برای معرفی یک مورد از این اسم خنثی می‌توانی از ein استفاده کنی.",
  ],
  // Preserve negation while inflecting masculine direct objects. Diagnose
  // the article separately even when the preceding haben also needs repair.
  [
    /^(?:(?:Mein|Dein|Ihr|Sein) (?:Bruder|Vater|Freund|Sohn) (?:haben|hat)|Meine (?:Schwester|Freundin|Mutter) hat|Ich habe|Du hast|Er hat|Sie hat|Wir haben) (ein|kein|mein|dein|sein|ihr) (?:Hund|Bruder|Tisch|Stuhl|Apfel|Termin|Freund|Bleistift)$/du,
    "masculineObject",
    "Das männliche Nomen ist hier das Akkusativobjekt. Der Artikel endet auf -en.",
    (v) => v + "en",
    "بعد از haben برای این اسم مذکر در حالت مفعولی پسوند en لازم است.",
  ],
  // An inflected modal already carries the person. The final activity is an infinitive.
  [
    /^(?:Ich kann|Du kannst|Wir können|Ihr könnt|(?:Er|Sie) kann) (?:sehr gut |gut |nicht |gern )?(singt|singe|singst|tanzt|tanze|schwimmt|schwimme|schwimmst|spielt|spiele|spielst|kocht|koche|kochst)$/du,
    "modalInfinitive",
    "Nach dem Modalverb steht das zweite Verb am Ende im Infinitiv.",
    (v) => v.replace(/(?:st|t|e)$/u, "") + "en",
    "بعد از فعل وجهی، فعل دوم در پایان جمله به صورت مصدر می‌آید.",
  ],
  // Require an explicit day or clock time and an unambiguous appointment.
  [
    /^(?:Ich fahre|Wir fahren|Ich gehe|Wir gehen|Der Kurs beginnt|Die Schule beginnt|Wir spielen) (in|um) (?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)(?: nach Hause| zur Schule| zur Arbeit| Fußball)?$/du,
    "weekdayAm",
    "Für den Wochentag passt hier am.",
    () => "am",
    "برای روز هفته در این جمله از am استفاده کن.",
  ],
  [
    /^(?:Der Kurs beginnt|Die Schule beginnt|Wir beginnen|Wir treffen uns) (am|im) (?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|[0-9]|1[0-9]|2[0-3]) Uhr$/du,
    "clockUm",
    "Für eine genaue Uhrzeit passt um.",
    () => "um",
    "پیش از ساعت دقیق از um استفاده کن.",
  ],
  // Exclude measures and currencies. Inflect a known count noun only at
  // the end of a complete direct object, retaining the original numeral.
  [
    /(?:zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn) (\p{Lu}\p{L}+)(?= und |$)/du,
    "countedPlural",
    "Nach dieser Zahl steht das zählbare Nomen im Plural.",
    (word, m) =>
      deCount.test(m.input) && Object.hasOwn(dePlural, word)
        ? dePlural[word]!
        : word,
    "بعد از این عدد، اسم قابل‌شمارش را به شکل جمع بنویس.",
  ],
  // Fixed feminine nouns in predicate nominative or direct object position.
  // Do not infer gender from an ending or apply the rule to a longer compound.
  [
    /^(?:Das ist|Ich habe|Du hast|(?:Er|Sie|Mein Bruder|Meine Schwester|Mein Freund|Meine Freundin) hat|Wir haben) (ein|kein|mein|dein|sein|ihr) (?:Tasche|Schwester|Katze|Uhr|Jacke|Lampe|Wohnung|Flasche|Frage|Zeitung|Freundin)$/du,
    "feminineArticle",
    "Bei diesem femininen Nomen braucht der Begleiter hier die Endung -e.",
    (v) => v + "e",
    "این اسم مؤنث است و در این جمله واژهٔ پیش از آن به e ختم می‌شود.",
  ],
  // Preserve habe as a valid indirect-speech form.
  [
    /^(?:Mein|Dein|Ihr|Sein) (?:Bruder|Vater|Freund|Sohn) (haben|hast) (?:(?:k?ein(?:e|en)?|mein(?:e|en)?) (?:Auto|Hund|Katze|Fahrrad|Termin|Buch|Wohnung)|Zeit|Hunger)$/du,
    "singularHaben",
    "Zum Subjekt in der dritten Person Singular passt hat.",
    () => "hat",
    "برای سوم شخص مفرد، شکل فعل haben در زمان حال hat است.",
  ],
  // Match two main clauses only. No verb movement after a subordinating conjunction.
  [
    /^(?:Ich bin|Wir sind|Er ist|Sie ist) (?:hier|dort|zu Hause|müde|krank|bereit) (?:und|aber) du (ist|bin|sind|seid) (?:hier|dort|zu Hause|müde|krank|bereit)$/du,
    "secondDu",
    "Nach du heißt es bist.",
    () => "bist",
    "در این بخش، فاعل du است و فعل باید bist باشد.",
  ],
  [
    /^(?:Heute|Morgen) (?:ich (?:gehe|bleibe|fahre)|(?:gehe|bleibe|fahre) ich) (?:zur Schule|zur Arbeit|zu Hause|ins Kino|nach Hause) (?:und|aber) (?:morgen|heute|danach) (ich (?:bleibe|fahre|gehe)) (?:zur Schule|zur Arbeit|zu Hause|ins Kino|nach Hause)$/du,
    "coordinatedV2",
    "Nach der Zeitangabe steht das gebeugte Verb vor ich.",
    (v) => v.slice(4) + " ich",
    "در جملهٔ دوم هم بعد از قید زمان، فعل صرف‌شده را پیش از ich بیاور.",
  ],
  [
    /^Ich (aufstehe (?:jeden Tag |jeden Morgen )?(?:früh|spät|um (?:sechs|sieben|acht|neun|zehn|[0-9]{1,2}) Uhr))$/du,
    "separateAufstehen",
    "Im Hauptsatz steht stehe nach ich und auf am Satzende.",
    (v) => v.slice(3) + " auf",
    "در جملهٔ اصلی stehe بعد از ich و پیشوند auf در پایان جمله می‌آید.",
  ],
];
