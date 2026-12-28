import type { Language } from "./contracts";

export const placementLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
type Level = (typeof placementLevels)[number];
export interface PlacementItem {
  level: Level;
  domain?: "grammar" | "vocabulary" | "reading";
  skill: string;
  // Keep the new writing sample independent of the later coach answer.
  taskId: string;
  probe: { prompt: string; example: string };
  topic: string;
  prompt: string;
  options: readonly [string, string, string];
  correct: 0 | 1 | 2;
  why: string;
  whyFa: string;
}

// Topic names match the active curriculum. Each blank has one possible
// completion among these choices. Retakes start with the other set.
function item(
  level: Level,
  taskId: string,
  probe: PlacementItem["probe"],
  topic: string,
  prompt: string,
  options: PlacementItem["options"],
  correct: PlacementItem["correct"],
  why: string,
  whyFa: string,
): PlacementItem {
  // Derive the group from the canonical language-skill-domain ID so the two cannot drift.
  const skill = taskId.split("-")[1]!;
  return {
    level,
    taskId,
    skill,
    probe,
    topic,
    prompt,
    options,
    correct,
    why,
    whyFa,
  };
}
export const placementBank: Record<Language, readonly PlacementItem[]> = {
  de: [
    item(
      "A1",
      "de-article-study",
      {
        // Name the object without supplying the article the learner needs to recall.
        prompt:
          "Stelle „Heft“ als neuen Gegenstand vor. Beginne mit „Das ist“.",
        example: "Das ist ein Heft.",
      },
      "bestimmter und unbestimmter Artikel",
      "Das ist ___ Buch.",
      ["eine", "ein", "einen"],
      1,
      "Buch ist hier Neutrum im Nominativ.",
      "کتاب خنثی است و بعد از فعل بودن در حالت فاعلی می‌آید.",
    ),
    item(
      "A1",
      // Begin with an everyday ability. The technical modal tasks remain available later.
      "de-ability-study",
      {
        prompt: "Sag, dass du heute schwimmen kannst. Beginne mit „Ich“.",
        example: "Ich kann heute schwimmen.",
      },
      "Modalverb können",
      "Ich kann heute nicht ___.",
      ["komme", "kommt", "kommen"],
      2,
      "Nach können steht der Infinitiv.",
      "بعد از فعل مدال، مصدر می‌آید.",
    ),
    item(
      "A2",
      "de-order-work",
      {
        prompt:
          "Sag, dass du gestern gekocht hast. Setze „Gestern“ an den Anfang.",
        example: "Gestern habe ich gekocht.",
      },
      "Zeitangaben und Wortstellung",
      "Morgen ___ im Büro.",
      ["arbeite ich", "ich arbeite", "ich arbeiten"],
      0,
      "Morgen steht vorn. Das finite Verb folgt direkt danach.",
      "قید زمان جای اول را گرفته و فعل صرف‌شده باید بلافاصله بعد از آن بیاید.",
    ),
    item(
      "A2",
      "de-case-work",
      {
        prompt: "Sag, wem du hilfst. Es geht um den neuen Nachbarn.",
        example: "Ich helfe dem neuen Nachbarn.",
      },
      "Dativ",
      "Ich helfe ___ neuen Kollegen. (Singular)",
      ["den", "der", "dem"],
      2,
      "Helfen verlangt den Dativ. Hier geht es um einen Kollegen.",
      "فعل کمک کردن داتیو می‌خواهد. اینجا منظور یک همکار مرد است.",
    ),
    item(
      "B1",
      "de-indirect-work",
      {
        prompt:
          "Frag höflich nach der Abfahrtszeit des Busses. Beginne mit „Wissen Sie“.",
        example: "Wissen Sie, wann der Bus abfährt?",
      },
      "indirekte Fragen",
      "Weißt du, wann ___?",
      ["beginnt die Sitzung", "die Sitzung beginnt", "beginnen die Sitzung"],
      1,
      "In der indirekten Frage steht beginnt am Ende.",
      "در پرسش غیرمستقیم، فعل صرف‌شده در پایان می‌آید.",
    ),
    item(
      "B1",
      "de-relative-life",
      {
        prompt:
          "Stelle die Freundin vor, mit der du trainierst. Verwende einen Relativsatz mit „mit“.",
        example: "Das ist die Freundin, mit der ich trainiere.",
      },
      "Relativsätze Dativ",
      "Das ist die Kollegin, mit ___ ich arbeite.",
      ["der", "die", "den"],
      0,
      "Mit verlangt den Dativ. Die Kollegin ist feminin.",
      "حرف اضافهٔ «با» داتیو می‌خواهد و اسم مرجع مؤنث است.",
    ),
    item(
      "B2",
      "de-preposition-thesis",
      {
        prompt:
          "Wovon hängt der Preis ab? Nenne die Entfernung in einem vollständigen Satz.",
        example: "Der Preis hängt von der Entfernung ab.",
      },
      "Verben mit Präpositionen",
      "Die Entscheidung hängt ___ den Kosten ab.",
      ["über", "auf", "von"],
      2,
      "Es heißt von etwas abhängen.",
      "برای بیان وابستگی، حرف اضافهٔ ثابت این فعل را به خاطر بسپار.",
    ),
    item(
      "B2",
      "de-declension-study",
      {
        prompt:
          "Sag, dass du gerade einen Journalisten interviewst. Verwende „Journalist“ im Singular.",
        example: "Ich interviewe gerade einen Journalisten.",
      },
      "N-Deklination",
      "Wir interviewen genau einen ___.",
      ["Experte", "Experten", "Expertes"],
      1,
      "Experte ist ein schwaches Maskulinum. Im Akkusativ kommt -n hinzu.",
      "این اسم مذکر ضعیف در حالت مفعولی پسوند می‌گیرد.",
    ),
    item(
      "C1",
      "de-nominal-study",
      {
        prompt:
          "Die Probe war erfolgreich. Beginne mit „Trotz“ und verwende „mehrere technische Probleme“ im Genitiv.",
        example:
          "Trotz mehrerer technischer Probleme war die Probe erfolgreich.",
      },
      "Komplexe Nominalgruppen",
      "Trotz ___ Einwände blieb die Methode unverändert.",
      [
        "mehrerer gut begründeter",
        "mehrere gut begründete",
        "mehreren gut begründeten",
      ],
      0,
      "Einwände steht hier im Genitiv Plural. Beide Endungen sind -er.",
      "در این گروه اسمیِ جمع، هر دو واژه پیش از اسم پسوند حالت اضافی می‌گیرند.",
    ),
    item(
      "C1",
      "de-fronting-study",
      {
        prompt:
          "Der Fehler fiel mir nach drei langen Sitzungen auf. Beginne mit „Erst nach“.",
        example: "Erst nach drei langen Sitzungen fiel mir der Fehler auf.",
      },
      "Informationsstruktur und Vorfeld",
      "Erst nach sorgfältiger Prüfung aller Messwerte ___ den Fehler.",
      ["das Team bemerkte", "das Team bemerken", "bemerkte das Team"],
      2,
      "Das ganze Vorfeld zählt als eine Position. Dann folgt das finite Verb.",
      "کل عبارت آغازین یک جایگاه است. فعل صرف‌شده پیش از فاعل می‌آید.",
    ),
    item(
      "C2",
      "de-idiom-study",
      {
        prompt:
          "Die Jury lehnte den Plan entschieden ab. Formuliere das mit „Ablehnung“ und „stoßen“.",
        example: "Der Plan stieß bei der Jury auf entschiedene Ablehnung.",
      },
      "Idiomatizität und Kollokation",
      "Welches Verb ergänzt die feste Wendung? Der Vorschlag ___ auf einhellige Ablehnung.",
      ["erhob", "stieß", "räumte"],
      1,
      "Die feste Verbindung lautet auf Ablehnung stoßen.",
      "برای بیان روبه‌رو شدن با مخالفت، این عبارت را یکجا یاد بگیر.",
    ),
    item(
      "C2",
      "de-embedding-study",
      {
        prompt:
          "Frage indirekt, ob die Ärztin heute kommen kann. Schiebe als Relativsatz ein, dass du ihr gestern geschrieben hast.",
        example:
          "Ich frage mich, ob die Ärztin, der ich gestern geschrieben habe, heute kommen kann.",
      },
      "Komplexe Einbettung",
      "Fraglich ist, ob der Beirat, dem die Unterlagen erst gestern zugingen, ___.",
      [
        "kann heute entscheiden",
        "heute kann entscheiden",
        "heute entscheiden kann",
      ],
      2,
      "Der eingeschobene Relativsatz ändert die Endstellung des Modalverbs im ob-Satz nicht.",
      "جملهٔ موصولیِ میان‌جمله جای فعل مدال را در پایان بند اصلیِ وابسته عوض نمی‌کند.",
    ),
  ],
  en: [
    item(
      "A1",
      "en-article-study",
      {
        prompt: "Introduce a new object you own. Use “I have” and “orange”.",
        example: "I have an orange.",
      },
      "Articles a/an/the",
      "She has ___ umbrella.",
      ["a", "an", "many"],
      1,
      "Umbrella starts with a vowel sound. Use an before it.",
      "صدای آغازین واژه مصوت است. حرف تعریف را با توجه به صدا انتخاب کن.",
    ),
    item(
      "A1",
      // Share the simple A1 target without replacing historical algorithm exercises.
      "en-ability-study",
      {
        prompt: "Say that you are able to swim. Start with “I” and use “can”.",
        example: "I can swim.",
      },
      "Can/can’t",
      "I can ___ you after class.",
      ["helping", "to help", "help"],
      2,
      "Use the base form after can.",
      "بعد از فعل مدال، شکل سادهٔ فعل می‌آید.",
    ),
    item(
      "A2",
      "en-case-study",
      {
        prompt:
          "Your friend called you after school. Describe it from your perspective, starting with “My friend”.",
        example: "My friend called me after school.",
      },
      "Object pronouns",
      "My sister called ___ yesterday.",
      ["me", "I", "my"],
      0,
      "The person receiving the call is the object.",
      "کسی که به او زنگ زدند مفعول است و ضمیر مفعولی لازم دارد.",
    ),
    item(
      "A2",
      "en-quantity-study",
      {
        prompt: "Ask about the number of books we need for class.",
        example: "How many books do we need for class?",
      },
      "Much/many/a lot of",
      "How ___ tickets do we need?",
      ["much", "a lot of", "many"],
      2,
      "You can count tickets. Use how many before a plural count noun.",
      "برای پرسیدن تعدادِ اسم قابل‌شمارش جمع از ساختار مخصوص تعداد استفاده کن.",
    ),
    item(
      "B1",
      "en-bracket-study",
      {
        prompt:
          "Anna moved here in 2018 and still lives here. Describe this with “since”.",
        example: "Anna has lived here since 2018.",
      },
      "Present perfect",
      "She ___ here since 2020 and still lives here.",
      ["have lived", "has lived", "has live"],
      1,
      "An ongoing situation with since takes the present perfect. She takes has.",
      "برای وضعیتی که از گذشته تا امروز ادامه دارد، حال کامل و فعل کمکی متناسب با فاعل لازم است.",
    ),
    item(
      "B1",
      "en-relative-study",
      {
        prompt:
          "A runner won the race. She is my sister. Combine these facts with “who”.",
        example: "The runner who won the race is my sister.",
      },
      "Relative clauses",
      "The student ___ won the award works here.",
      ["who", "who she", "whose"],
      0,
      "Who is already the subject of won.",
      "ضمیر موصولی خودش فاعل است و ضمیر دیگری لازم نیست.",
    ),
    item(
      "B2",
      "en-reported-study",
      {
        prompt:
          "Report “Where did you put my keys?” Begin with “She asked” and use the past perfect.",
        example: "She asked where I had put her keys.",
      },
      "Reported speech: questions",
      "He asked where ___ the file.",
      ["did I save", "had I saved", "I had saved"],
      2,
      "A reported question uses statement order.",
      "پرسش نقل‌شده ترتیب جملهٔ خبری دارد.",
    ),
    item(
      "B2",
      "en-negative-study",
      {
        prompt: "You have never seen such a storm. Put “Never before” first.",
        example: "Never before have I seen such a storm.",
      },
      "Inversion after negative adverbials",
      "Never before ___ such a clear explanation.",
      ["I have heard", "have I heard", "I heard have"],
      1,
      "Initial never before puts the auxiliary before the subject.",
      "عبارت منفی در ابتدا باعث می‌شود فعل کمکی پیش از فاعل قرار بگیرد.",
    ),
    item(
      "C1",
      "en-partitive-study",
      {
        prompt:
          "Five trains arrived. Two were late. Combine the facts using “two of”.",
        example: "Five trains, two of which were late, arrived.",
      },
      "Complex relative clauses",
      "The six models, two of ___ failed, were tested again.",
      ["which", "them", "that"],
      0,
      "After two of, a relative clause about things takes which.",
      "برای پیوند موصولی بعد از حرف اضافه، ضمیر مناسبِ اشیا را انتخاب کن.",
    ),
    item(
      "C1",
      "en-counterfactual-study",
      {
        prompt:
          "Rewrite “If we had left earlier, we would have caught the train” without “if”.",
        example: "Had we left earlier, we would have caught the train.",
      },
      "Inversion in conditionals",
      "___ the data been available, we would have checked the claim.",
      ["Would", "Did", "Had"],
      2,
      "An inverted past counterfactual starts with had, followed by the subject and participle.",
      "در شرط خلاف واقعِ گذشته بدون حرف شرط، فعل کمکی پیش از فاعل می‌آید.",
    ),
    item(
      "C2",
      "en-idiom-study",
      {
        prompt:
          "Emphasise that accuracy matters using the idiom that begins “It goes”.",
        example: "It goes without saying that accuracy matters.",
      },
      "Idiomatic clause patterns",
      "It goes without ___ that the results need verification.",
      ["to say", "saying", "say"],
      1,
      "The fixed expression is it goes without saying that.",
      "این عبارت ثابت برای بیان بدیهی بودن یک نکته به کار می‌رود.",
    ),
    item(
      "C2",
      "en-embedding-study",
      {
        prompt:
          "Say it is unclear whether the board will vote today. Insert a relative clause about its new chair.",
        example:
          "It is unclear whether the board, whose chair is new, will vote today.",
      },
      "Layered subordination",
      "What remains unclear is whether the committee, whose remit has changed, ___ the proposal.",
      ["will it endorse", "it will endorse", "will endorse"],
      2,
      "The committee is already the subject. The relative clause does not add another subject to the whether-clause.",
      "کمیته فاعل بند اصلی پرسش غیرمستقیم است و بعد از عبارت موصولی ضمیر دیگری لازم نیست.",
    ),
  ],
};
