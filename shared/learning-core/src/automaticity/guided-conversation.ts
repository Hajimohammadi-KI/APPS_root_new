/** گفت‌وگوی هدایت‌شدهٔ آفلاین: نقش‌ها فرضی‌اند و هیچ پاسخ یا مهارتی نمره نمی‌گیرد. */
export interface GuidedConversationOptions {
  readonly level?: string;
  readonly topic?: string;
  readonly task?: string;
  readonly previousTurns?: readonly {
    readonly prompt: string;
    readonly answer: string;
  }[];
  readonly avoidPrompt?: string;
  readonly avoidPrompts?: readonly string[];
}

type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
type Language = "en" | "de";
type Signal =
  "question" | "uncertainty" | "disagreement" | "example" | "reason" | "detail";
type Theme =
  | "travel"
  | "learning"
  | "technology"
  | "evidence"
  | "work"
  | "health"
  | "society"
  | "everyday";

// ترتیب هر مسیر از تعامل ساده به یک جمع‌بندی مستقل می‌رسد؛ سؤال‌های نوبت‌ها تکراری نیستند.
const steps: Record<Language, Record<Level, readonly string[]>> = {
  en: {
    A1: [
      "Tell me one thing about yourself. What about you?",
      "What do you like? Say one thing.",
      "Choose one thing we can do together. What is it?",
      "I want to know why. Can you give one short reason?",
      "Ask me a simple question about our plan.",
      "Tell me where or when we can meet.",
      "Please check our plan with one short question.",
      "Tell me our plan again, then say goodbye.",
    ],
    A2: [
      "What happened the last time you did something like this?",
      "Tell me one detail about that experience.",
      "Why did you make that choice?",
      "Compare that experience with what you want now.",
      "Suppose our first choice is not possible. What can we do?",
      "Ask me a question before we choose a plan.",
      "Check that we agree about the time or next action.",
      "Summarise our choice and explain what happens next.",
    ],
    B1: [
      "What is your view, and what is your main reason?",
      "Give a concrete example that supports your view.",
      "What might happen if we follow your suggestion?",
      "How does the other option compare with yours?",
      "Imagine one practical problem. How would you handle it?",
      "Ask me a question that could help us choose.",
      "Revise one part of your suggestion in response to a different need.",
      "Summarise the decision, one reason, and one unresolved question.",
    ],
    B2: [
      "State your position and distinguish a reason from evidence.",
      "What concrete evidence would support that position?",
      "What is the strongest counterargument to your proposal?",
      "Give a counterexample and explain whether it changes your view.",
      "Suggest a compromise that addresses both priorities.",
      "Ask me to clarify an assumption that affects our decision.",
      "Refine your claim so it does not go beyond its evidence.",
      "Summarise our agreement and the disagreement that remains.",
    ],
    C1: [
      "Define the scope of your claim and the evidence it would need.",
      "How would you judge the independence and relevance of that evidence?",
      "Which uncertainty matters most for this decision, and why?",
      "Offer a plausible alternative interpretation of the same observations.",
      "Identify a limitation and explain what conclusion it prevents.",
      "Reformulate your claim with an appropriate degree of certainty.",
      "Adapt the recommendation for a reader with a different priority.",
      "Synthesize the options, remaining uncertainty, and a proportionate next step.",
    ],
    C2: [
      "Identify an implicit premise in your position. What evidence would warrant it?",
      "What observation would defeat your preferred interpretation?",
      "Present the strongest alternative account without caricaturing it.",
      "Distinguish causal inference, correlation, and an assumption in this case.",
      "Negotiate the scope of the claim while retaining its uncertainty.",
      "Reformulate the same finding for a different audience without changing the facts.",
      "Propose criteria by which we could resolve the disagreement fairly.",
      "Give a qualified synthesis that preserves competing interpretations and justifies the next check.",
    ],
  },
  de: {
    A1: [
      "Erzähl mir etwas über dich. Und du?",
      "Was magst du? Nenne eine Sache.",
      "Was können wir zusammen machen? Wähle eine Sache.",
      "Ich möchte wissen, warum. Nenne einen kurzen Grund.",
      "Stell mir eine einfache Frage zu unserem Plan.",
      "Sag mir, wo oder wann wir uns treffen können.",
      "Prüfe unseren Plan mit einer kurzen Frage.",
      "Sag unseren Plan noch einmal und verabschiede dich.",
    ],
    A2: [
      "Was ist beim letzten Mal in einer ähnlichen Situation passiert?",
      "Erzähl ein Detail aus dieser Erfahrung.",
      "Warum hast du dich so entschieden?",
      "Vergleiche diese Erfahrung mit deinem jetzigen Wunsch.",
      "Unsere erste Wahl ist vielleicht nicht möglich. Was können wir tun?",
      "Stell mir eine Frage, bevor wir einen Plan auswählen.",
      "Prüfe, ob wir uns über die Zeit oder den nächsten Schritt einig sind.",
      "Fasse unsere Wahl zusammen und erkläre den nächsten Schritt.",
    ],
    B1: [
      "Was ist deine Meinung und was ist dein wichtigster Grund?",
      "Nenne ein konkretes Beispiel, das deine Meinung unterstützt.",
      "Was könnte passieren, wenn wir deinem Vorschlag folgen?",
      "Wie unterscheidet sich die andere Möglichkeit von deiner?",
      "Stell dir ein praktisches Problem vor. Wie würdest du damit umgehen?",
      "Stell mir eine Frage, die uns bei der Entscheidung hilft.",
      "Passe einen Teil deines Vorschlags an ein anderes Bedürfnis an.",
      "Fasse die Entscheidung, einen Grund und eine offene Frage zusammen.",
    ],
    B2: [
      "Formuliere deine Position und unterscheide einen Grund von einem Beleg.",
      "Welche konkreten Belege würden diese Position stützen?",
      "Was ist das stärkste Gegenargument zu deinem Vorschlag?",
      "Nenne ein Gegenbeispiel und erkläre, ob es deine Meinung verändert.",
      "Schlage einen Kompromiss vor, der beide Prioritäten berücksichtigt.",
      "Bitte mich, eine wichtige Annahme zu unserer Entscheidung zu klären.",
      "Präzisiere deine Aussage, damit sie nicht über die Belege hinausgeht.",
      "Fasse unsere Einigung und den verbleibenden Widerspruch zusammen.",
    ],
    C1: [
      "Grenze deine Aussage ein und benenne die nötigen Belege.",
      "Wie würdest du die Unabhängigkeit und Relevanz dieser Belege prüfen?",
      "Welche Unsicherheit ist für diese Entscheidung besonders wichtig und warum?",
      "Entwickle eine plausible alternative Deutung derselben Beobachtungen.",
      "Benenne eine Einschränkung und die dadurch ausgeschlossene Schlussfolgerung.",
      "Formuliere deine Aussage mit einem angemessenen Grad an Sicherheit neu.",
      "Passe die Empfehlung an ein Publikum mit einer anderen Priorität an.",
      "Verbinde die Möglichkeiten, die offene Unsicherheit und einen angemessenen nächsten Schritt.",
    ],
    C2: [
      "Benenne eine implizite Prämisse deiner Position. Welche Belege würden sie rechtfertigen?",
      "Welche Beobachtung würde deine bevorzugte Deutung widerlegen?",
      "Stelle die stärkste alternative Erklärung dar, ohne sie zu verzerren.",
      "Unterscheide hier Kausalität, Korrelation und eine Annahme.",
      "Verhandle die Reichweite der Aussage, ohne ihre Unsicherheit aufzulösen.",
      "Formuliere denselben Befund für ein anderes Publikum, ohne die Fakten zu verändern.",
      "Schlage Kriterien vor, mit denen wir den Widerspruch fair klären könnten.",
      "Formuliere eine abgewogene Synthese mit konkurrierenden Deutungen und einem begründeten nächsten Prüfschritt.",
    ],
  },
};

const goalsFa: Record<Level, readonly string[]> = {
  A1: [
    "یک معرفی کوتاه و یک پاسخ متقابل بده.",
    "یک علاقه را با جملهٔ کوتاه بیان کن.",
    "یک کار مشترک پیشنهاد کن.",
    "یک دلیل کوتاه بیاور.",
    "از طرف مقابل یک سؤال ساده بپرس.",
    "زمان یا مکان را روشن کن.",
    "با یک سؤال، توافق را بررسی کن.",
    "برنامه را جمع‌بندی کن و گفت‌وگو را ببند.",
  ],
  A2: [
    "یک تجربهٔ گذشته را بیان کن.",
    "جزئیات مشخص اضافه کن.",
    "دلیل انتخاب را توضیح بده.",
    "تجربهٔ قبلی و خواستهٔ فعلی را مقایسه کن.",
    "برای مانع فرضی جایگزین پیشنهاد کن.",
    "پیش از تصمیم یک سؤال بپرس.",
    "توافق دربارهٔ اقدام بعدی را بررسی کن.",
    "انتخاب و اقدام بعدی را جمع‌بندی کن.",
  ],
  B1: [
    "نظر و دلیل اصلی را بیان کن.",
    "یک مثال مشخص مرتبط بیاور.",
    "پیامد پیشنهاد را توضیح بده.",
    "دو گزینه را مقایسه کن.",
    "برای مشکل فرضی راه‌حل بده.",
    "یک سؤال تصمیم‌ساز بپرس.",
    "پیشنهاد را برای نیاز متفاوت اصلاح کن.",
    "تصمیم، دلیل و پرسش باز را جمع‌بندی کن.",
  ],
  B2: [
    "موضع، دلیل و شاهد را از هم جدا کن.",
    "شاهد مشخص و قابل بررسی پیشنهاد کن.",
    "قوی‌ترین استدلال مخالف را منصفانه بیان کن.",
    "اثر یک مثال نقض بر نظرت را بررسی کن.",
    "برای دو اولویت مصالحه پیشنهاد کن.",
    "یک فرض مؤثر را با سؤال روشن کن.",
    "ادعا را به اندازهٔ شواهد محدود کن.",
    "توافق و اختلاف باقی‌مانده را جمع‌بندی کن.",
  ],
  C1: [
    "دامنهٔ ادعا و شاهد لازم را روشن کن.",
    "استقلال و ارتباط شواهد را بسنج.",
    "عدم قطعیت مهم را توضیح بده.",
    "برای همان مشاهده‌ها تفسیر جایگزین بساز.",
    "محدودیت و نتیجهٔ نامجاز را مشخص کن.",
    "قطعیت جمله را با شواهد هماهنگ کن.",
    "توصیه را برای مخاطب متفاوت تنظیم کن.",
    "گزینه‌ها و عدم قطعیت را به اقدام متناسب وصل کن.",
  ],
  C2: [
    "پیش‌فرض ضمنی و شاهد لازم برای آن را آشکار کن.",
    "مشاهدهٔ ابطال‌کننده را تعریف کن.",
    "قوی‌ترین تبیین رقیب را بدون تحریف بیان کن.",
    "علیت، هم‌بستگی و فرض را جدا کن.",
    "دامنهٔ ادعا را با حفظ عدم قطعیت مذاکره کن.",
    "مخاطب را تغییر بده و واقعیت‌ها را حفظ کن.",
    "معیار منصفانهٔ حل اختلاف پیشنهاد کن.",
    "تبیین‌های رقیب را با نتیجهٔ محتاطانه و بررسی بعدی جمع کن.",
  ],
};

const themes: Record<
  Language,
  Record<Theme, readonly [string, string, string]>
> = {
  en: {
    travel: [
      "I like a simple trip.",
      "I prefer a route with time to spare.",
      "The faster option leaves less time for a change.",
    ],
    learning: [
      "I like learning with a friend.",
      "I value being able to explain an answer myself.",
      "A shared answer may hide what each person understands.",
    ],
    technology: [
      "I like a tool I can check.",
      "I prefer tools whose output I can verify.",
      "A convenient output can still contain a mistake.",
    ],
    evidence: [
      "I want to check the source.",
      "I would check where a claim came from.",
      "Two agreeing sources may depend on the same original source.",
    ],
    work: [
      "I need a clear plan.",
      "I need a feasible plan with clear responsibilities.",
      "A shorter deadline may leave less time to check the result.",
    ],
    health: [
      "I want a safe plan.",
      "I would compare benefits, limits, and individual needs.",
      "A benefit for one group may not apply to every individual.",
    ],
    society: [
      "I want to hear both ideas.",
      "I would consider who benefits and who carries the cost.",
      "A convenient choice for one group may burden another group.",
    ],
    everyday: [
      "I like a clear plan.",
      "I would like a plan that works for both of us.",
      "We may have different priorities or schedules.",
    ],
  },
  de: {
    travel: [
      "Ich mag einfache Reisen.",
      "Ich bevorzuge einen Weg mit genug Zeit.",
      "Die schnellere Möglichkeit lässt weniger Zeit für einen Wechsel.",
    ],
    learning: [
      "Ich lerne gern mit anderen.",
      "Ich möchte eine Antwort selbst erklären können.",
      "Eine gemeinsame Antwort kann verdecken, was einzelne Personen verstehen.",
    ],
    technology: [
      "Ich möchte das Werkzeug prüfen.",
      "Ich bevorzuge Werkzeuge mit überprüfbaren Ergebnissen.",
      "Auch ein praktisches Ergebnis kann einen Fehler enthalten.",
    ],
    evidence: [
      "Ich möchte die Quelle prüfen.",
      "Ich würde zuerst die Herkunft der Aussage prüfen.",
      "Zwei übereinstimmende Quellen können dieselbe Ursprungsquelle haben.",
    ],
    work: [
      "Ich brauche einen klaren Plan.",
      "Ich brauche einen machbaren Plan mit klaren Aufgaben.",
      "Eine kürzere Frist kann weniger Zeit zur Prüfung lassen.",
    ],
    health: [
      "Ich möchte einen sicheren Plan.",
      "Ich würde Nutzen, Grenzen und persönliche Bedürfnisse vergleichen.",
      "Ein Nutzen für eine Gruppe gilt vielleicht nicht für jede Person.",
    ],
    society: [
      "Ich möchte beide Ideen hören.",
      "Ich würde fragen, wer profitiert und wer die Kosten trägt.",
      "Eine praktische Lösung für eine Gruppe kann eine andere belasten.",
    ],
    everyday: [
      "Ich mag klare Pläne.",
      "Ich möchte einen Plan, der für uns beide passt.",
      "Wir können unterschiedliche Prioritäten oder Zeitpläne haben.",
    ],
  },
};

function themeFor(text: string): Theme {
  if (
    /\b(?:evidence|knowledge|source|reliab|beleg|wissen|quelle|verläss|zuverläss)/iu.test(
      text,
    )
  )
    return "evidence";
  if (
    /\b(?:ai|artificial|technolog|digital|intelligence|künstlich|ki)\b/iu.test(
      text,
    )
  )
    return "technology";
  if (
    /\b(?:learn|learning|stud|education|school|lern|studium|bildung|schule)/iu.test(
      text,
    )
  )
    return "learning";
  if (
    /\b(?:travel|trip|holiday|transport|reise|urlaub|verkehr|bahnhof|weg)/iu.test(
      text,
    )
  )
    return "travel";
  if (
    /\b(?:work|job|office|meeting|career|arbeit|beruf|büro|sitzung|projekt)/iu.test(
      text,
    )
  )
    return "work";
  if (/\b(?:health|medical|patient|gesund|medizin|patient)/iu.test(text))
    return "health";
  if (
    /\b(?:policy|society|environment|politic|climate|gesellschaft|politik|umwelt|klima)/iu.test(
      text,
    )
  )
    return "society";
  return "everyday";
}

function signalFor(text: string, language: Language): Signal {
  if (
    language === "en"
      ? /\b(?:not sure|uncertain|perhaps|might|may|do not know|don't know)\b/iu.test(
          text,
        )
      : /\b(?:unsicher|vielleicht|möglicherweise|weiß nicht|weiss nicht|könnte)\b/iu.test(
          text,
        )
  )
    return "uncertainty";
  if (
    language === "en"
      ? /\b(?:disagree|do not agree|don't agree|however|but|on the other hand)\b/iu.test(
          text,
        )
      : /(?:\b(?:widerspreche|jedoch|aber|andererseits)\b|stimme\s+nicht\s+zu)/iu.test(
          text,
        )
  )
    return "disagreement";
  if (text.includes("?")) return "question";
  if (
    language === "en"
      ? /\b(?:for example|for instance|such as)\b/iu.test(text)
      : /\b(?:zum beispiel|beispielsweise|etwa)\b/iu.test(text)
  )
    return "example";
  if (
    language === "en"
      ? /\b(?:because|since|therefore)\b/iu.test(text)
      : /\b(?:weil|denn|deshalb|daher)\b/iu.test(text)
  )
    return "reason";
  return "detail";
}

function mentionedSources(text: string, language: Language) {
  const experiment =
    language === "en"
      ? /\b(?:experiments?|experimental|trials?)\b/iu.test(text)
      : /(?:^|[^\p{L}\p{N}])(?:experiment(?:e|en|s)?|versuch(?:e|en|s)?)(?=$|[^\p{L}\p{N}])/iu.test(
          text,
        );
  const expert =
    language === "en"
      ? /\b(?:experts?|specialists?|testimony)\b/iu.test(text)
      : /(?:^|[^\p{L}\p{N}])(?:expert(?:e|en|in|innen)?|fachleut(?:e|en)|fachperson(?:en)?)(?=$|[^\p{L}\p{N}])/iu.test(
          text,
        );
  return { experiment, expert };
}

function sourceFollowup(text: string, language: Language, level: Level) {
  const { experiment, expert } = mentionedSources(text, language);
  if (!experiment && !expert) return null;
  const beginner = level === "A1" || level === "A2";
  if (experiment && expert)
    return language === "en"
      ? "How would you compare the experiments with the expert testimony?"
      : "Wie würdest du die Experimente mit den Aussagen der Fachleute vergleichen?";
  if (experiment)
    return language === "en"
      ? beginner
        ? "What would you check about the experiments?"
        : "How would you check whether the experiments can be repeated?"
      : beginner
        ? "Was möchtest du an den Experimenten prüfen?"
        : "Wie würdest du prüfen, ob die Experimente wiederholbar sind?";
  return language === "en"
    ? beginner
      ? "What would you check about the expert?"
      : "How would you check the expert's independence and reasons?"
    : beginner
      ? "Was möchtest du bei den Fachleuten prüfen?"
      : "Wie würdest du die Unabhängigkeit und Gründe der Fachleute prüfen?";
}

function sourceQuestionAnswer(text: string, language: Language): string | null {
  const { experiment, expert } = mentionedSources(text, language);
  if (experiment && expert)
    return language === "en"
      ? "In this role-play, I would compare the experiments and the experts' sources before drawing a conclusion."
      : "In diesem Rollenspiel würde ich die Experimente und die Quellen der Fachleute vor einer Schlussfolgerung vergleichen.";
  if (experiment)
    return language === "en"
      ? "In this role-play, I would check whether the experiments can be repeated and how they were conducted."
      : "In diesem Rollenspiel würde ich prüfen, ob die Experimente wiederholbar sind und wie sie durchgeführt wurden.";
  if (expert)
    return language === "en"
      ? "In this role-play, I would check an expert's qualifications and independence before relying on testimony."
      : "In diesem Rollenspiel würde ich bei Fachleuten die Qualifikation und Unabhängigkeit prüfen.";
  return null;
}

/** نقل کوتاه، عینِ گفتهٔ کاربر است؛ نشانهٔ واژگانی ادعای صحت یا تحلیل عمومی نیست. */
function responseCue(
  text: string,
  language: Language,
  signal: Signal,
  level: Level,
): string {
  const clean = text.replace(/[\p{C}\s]+/gu, " ").trim();
  if (clean.includes("?")) {
    const question =
      clean.slice(0, clean.lastIndexOf("?")).split(/[.!?]/u).at(-1)?.trim() ??
      "";
    const answer = sourceQuestionAnswer(question, language);
    if (answer) {
      const characters = Array.from(question);
      const excerpt =
        characters.slice(0, 110).join("") +
        (characters.length > 110 ? "…" : "");
      return language === "en"
        ? `Your question: “${excerpt}?” ${answer}`
        : `Deine Frage: „${excerpt}?“ ${answer}`;
    }
  }
  if (signal === "question") return "";
  const characters = Array.from(clean);
  const excerpt =
    characters.slice(0, 110).join("") + (characters.length > 110 ? "…" : "");
  if (!excerpt) return "";
  const restriction =
    language === "en"
      ? /\b(?:ban(?:ned)?|forbidden|prohibited|restriction)\b/iu.test(clean)
      : /\b(?:verboten|untersagt|einschränkung)\b/iu.test(clean);
  const requirement =
    language === "en"
      ? /\b(?:mandatory|required|compulsory|obligatory|requirement)\b/iu.test(
          clean,
        )
      : /\b(?:verpflichtend|vorgeschrieben|pflicht|erforderlich)\b/iu.test(
          clean,
        );
  const consideration =
    sourceFollowup(clean, language, level) ??
    (restriction && requirement
      ? language === "en"
        ? "A restriction and a requirement can affect choices differently."
        : "Eine Einschränkung und eine Pflicht können die Auswahl unterschiedlich beeinflussen."
      : restriction
        ? language === "en"
          ? "A restriction can change the choices available."
          : "Eine Einschränkung kann die verfügbaren Möglichkeiten verändern."
        : requirement
          ? language === "en"
            ? "A requirement can change what people are expected to do."
            : "Eine Pflicht kann verändern, was von Beteiligten erwartet wird."
          : language === "en"
            ? "Keep that detail in view as we continue."
            : "Behalte dieses Detail im weiteren Gespräch im Blick.");
  return language === "en"
    ? `You wrote: “${excerpt}” ${consideration}`
    : `Du hast geschrieben: „${excerpt}“ ${consideration}`;
}

function questionReply(
  text: string,
  language: Language,
  fallback: string,
): string {
  if (language === "en") {
    if (/\b(?:your name|who are you)\b/iu.test(text))
      return "In this role-play, my name is Alex.";
    if (/\b(?:where.*(?:live|from)|where are you)\b/iu.test(text))
      return "In this role-play, I live in a small town.";
    if (
      /\b(?:what.*(?:study|studying|learning)|are you.*student)\b/iu.test(text)
    )
      return "In this role-play, I am studying languages.";
    if (/\b(?:what.*(?:work|job)|what do you do)\b/iu.test(text))
      return "In this role-play, I work with a small team.";
    if (/\b(?:where|how).*(?:station|airport|bus stop)\b/iu.test(text))
      return "Let's practise directions. We need a starting point; I cannot give you a real route here.";
  } else {
    if (/(?:\b(?:heißt|heisst|name)\b|wer bist du)/iu.test(text))
      return "In diesem Rollenspiel heiße ich Alex.";
    if (/(?:wo.*wohn|woher.*komm)/iu.test(text))
      return "In diesem Rollenspiel wohne ich in einer kleinen Stadt.";
    if (/(?:was.*(?:studier|lern)|bist du.*student)/iu.test(text))
      return "In diesem Rollenspiel lerne ich Sprachen.";
    if (/(?:was.*(?:arbeit|beruf)|was machst du beruflich)/iu.test(text))
      return "In diesem Rollenspiel arbeite ich in einem kleinen Team.";
    if (/\b(?:wo|wie).*(?:bahnhof|flughafen|haltestelle)\b/iu.test(text))
      return "Wir üben eine Wegfrage. Wir brauchen einen Startpunkt; einen echten Weg kann ich hier nicht angeben.";
  }
  return fallback;
}

const firstSimpleQuestion: Record<Language, Record<Theme, string>> = {
  en: {
    travel: "Where do you want to go?",
    learning: "What do you want to learn?",
    technology: "What do you want to do with the tool?",
    evidence: "What do you want to check?",
    work: "What do you do?",
    health: "What would you like to do today?",
    society: "What is your idea?",
    everyday: "Tell me one thing about yourself. What about you?",
  },
  de: {
    travel: "Wohin möchtest du fahren?",
    learning: "Was möchtest du lernen?",
    technology: "Was möchtest du mit dem Werkzeug machen?",
    evidence: "Was möchtest du prüfen?",
    work: "Was machst du beruflich?",
    health: "Was möchtest du heute machen?",
    society: "Was ist deine Idee?",
    everyday: "Erzähl mir etwas über dich. Und du?",
  },
};

/** متن‌ها فقط در React به صورت متن نمایش داده می‌شوند؛ خروجی هیچ HTML یا داوری صحت ندارد. */
export function guidedConversation(
  language: Language,
  response: string,
  options: GuidedConversationOptions,
) {
  const level = options.level as Level;
  if (
    !Object.hasOwn(steps[language], level) ||
    response.length > 10000 ||
    !/\p{L}/u.test(response)
  )
    return null;
  const previous = options.previousTurns ?? [];
  if (previous.length >= 8) return null;
  const signal = signalFor(response, language);
  const topic = (options.topic ?? "").trim().slice(0, 70);
  const theme = themeFor(`${topic} ${(options.task ?? "").slice(0, 600)}`);
  const [simple, priority, constraint] = themes[language][theme];
  const beginner = level === "A1" || level === "A2";
  const prefix =
    language === "en" ? "In this role-play," : "In diesem Rollenspiel:";
  let reply: string;
  if (beginner) {
    const reactions =
      language === "en"
        ? {
            uncertainty: "That's OK. We can start small.",
            disagreement: "We can choose another plan.",
            question: `${prefix} ${simple}`,
            example: "Let's talk about that example.",
            reason: "Let's talk about your reason.",
            detail: `${prefix} ${simple}`,
          }
        : {
            uncertainty: "Das ist in Ordnung. Wir beginnen einfach.",
            disagreement: "Wir können einen anderen Plan wählen.",
            question: `${prefix} ${simple}`,
            example: "Sprechen wir über dieses Beispiel.",
            reason: "Sprechen wir über deinen Grund.",
            detail: `${prefix} ${simple}`,
          };
    reply = reactions[signal];
  } else {
    const reactions =
      language === "en"
        ? {
            uncertainty: `Let's keep that uncertainty visible. ${constraint}`,
            disagreement: `Let's examine an alternative priority: ${priority}`,
            question: `${prefix} ${priority}`,
            example: `Let's test that example against another possibility. ${constraint}`,
            reason: `Let's examine that reason. ${constraint}`,
            detail: `${prefix} ${priority}`,
          }
        : {
            uncertainty: `Halten wir diese Unsicherheit fest. ${constraint}`,
            disagreement: `Prüfen wir eine andere Priorität: ${priority}`,
            question: `${prefix} ${priority}`,
            example: `Prüfen wir dieses Beispiel an einer anderen Möglichkeit. ${constraint}`,
            reason: `Prüfen wir diesen Grund. ${constraint}`,
            detail: `${prefix} ${priority}`,
          };
    reply = reactions[signal];
  }
  if (signal === "question")
    reply = questionReply(
      response,
      language,
      language === "en"
        ? `For my part in this role-play, ${beginner ? simple : priority}`
        : `Als Gegenrolle in diesem Rollenspiel: ${beginner ? simple : priority}`,
    );
  // A reciprocal question after a direct introduction can use its stated
  // context. Quoted examples, third-person mentions and negations stay generic.
  const student =
    level === "A1" &&
    previous.length === 0 &&
    (theme === "everyday" || theme === "learning") &&
    (language === "en"
      ? /^i(?:\s+am|['’]m)\s+a\s+student[.,!]\s*(?:how|what)\s+about\s+you\s*\?$/iu.test(
          response.trim(),
        )
      : /^ich\s+bin\s+(?:ein(?:e)?\s+)?student(?:in)?[.,!]\s*und\s+(?:du|Sie)\s*\?$/iu.test(
          response.trim(),
        ));
  if (student)
    reply =
      language === "en"
        ? "In this role-play, I am learning a language too."
        : "In diesem Rollenspiel lerne ich auch eine Sprache.";
  const questionAt = (index: number) =>
    student && index === 0
      ? language === "en"
        ? "What do you like about your studies?"
        : "Was gefällt dir an deinem Studium?"
      : level === "A1" && index === 0
        ? firstSimpleQuestion[language][theme]
        : steps[language][level][index]!;
  const avoided = new Set([
    ...(options.avoidPrompts ?? []),
    options.avoidPrompt,
    ...previous.map((row) => row.prompt),
  ]);
  // Bereits gespeicherte Fragen werden nicht wiederverwendet; acht neue Ziele bilden eine endliche Runde.
  const phase = Array.from(
    { length: 8 - previous.length },
    (_, i) => previous.length + i,
  ).find((index) => {
    const question = questionAt(index);
    const context = topic
      ? `${language === "en" ? "Topic" : "Thema"}: ${topic}. `
      : "";
    return !avoided.has(`${context}${reply} ${question}`);
  });
  if (phase === undefined) return null;
  const context = topic
    ? `${language === "en" ? "Topic" : "Thema"}: ${topic}. `
    : "";
  const question = questionAt(phase);
  const reviewIndex = Math.max(0, previous.length - 1);
  const cue = responseCue(response, language, signal, level);
  return {
    kind: response.includes("?")
      ? ("question" as const)
      : signal === "reason"
        ? ("reason" as const)
        : ("detail" as const),
    prompt: `${context}${reply} ${question}`,
    goal: question,
    goalFa:
      student && phase === 0
        ? "یک نکته دربارهٔ تحصیلت بگو که دوست داری."
        : goalsFa[level][phase]!,
    review: previous.length ? steps[language][level][reviewIndex]! : "",
    reviewFa: previous.length ? goalsFa[level][reviewIndex]! : "",
    phase,
    ...(cue ? { responseCue: cue } : {}),
  };
}
