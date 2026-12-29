window.GERMAN_GRAMMAR_RUNTIME = true;

(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [
    ...root.querySelectorAll(selector),
  ];
  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const units = Array.isArray(window.GERMAN_GRAMMAR_UNITS)
    ? window.GERMAN_GRAMMAR_UNITS
    : [];
  const params = new URLSearchParams(window.location.search);
  const progressKey = "deutsch-automaticity:grammar-progress:v3";
  const productionKey = "deutsch-automaticity:grammar-open-responses:v1";
  const learnerStateKey = "GrammarAutomaticityV11_de";
  const dailySessionKey = "deutsch-automaticity:daily-session:v1";
  const dailyContext =
    params.get("from") === "daily" && [1, 4].includes(Number(params.get("activity"))) && Boolean(params.get("topic")?.trim()) && /^(?:A1|A2|B1|B2|C1|C2)$/u.test(params.get("level") || "A1")
      ? {
          activity: Number(params.get("activity")),
          topic: params.get("topic") || "",
          level: params.get("level") || "A1",
          returnTo: "/heute",
        }
      : null;

  let selectedIndex = 0;
  let exerciseIndex = 0;
  let explanationLanguage = "Deutsch";
  let checkingOpenProduction = false;
  let savingResponse = false;
  let toastTimer;
  let drafts;

  const escapeHtml = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character],
    );

  const normalize = (value) =>
    String(value ?? "")
      .trim()
      .toLocaleLowerCase("de-DE")
      .replace(/[.!?,;:]+$/g, "")
      .replace(/\s+/g, " ");

  // Search remains case-insensitive; assessed German answers do not.
  const normalizeAnswer = (value) =>
    window.AutomaticityText.normalizeText(String(value ?? ""), {
      allowOptionalFinalPeriod: true,
    });

  const detectAnswerLanguage = (text) =>
    window.AutomaticityText.detectTextLanguage(String(text ?? ""));

  const readJson = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "") || fallback;
    } catch {
      return fallback;
    }
  };

  // Preserve unreadable preference bytes before an explicit replacement. A
  // failed or silently ignored backup write must leave the original untouched.
  const preserveUnreadableChoice = (key, canonical, at) => {
    const raw = localStorage.getItem(key);
    if (raw === null) return;
    let valid = false;
    try {
      const value = JSON.parse(raw);
      const record =
        value && typeof value === "object" && !Array.isArray(value);
      valid =
        !!record &&
        levels.includes(value.level) &&
        (canonical
          ? value.version === 1 &&
            typeof value.updatedAt === "string" &&
            Number.isFinite(Date.parse(value.updatedAt)) &&
            (value.topic === undefined ||
              (typeof value.topic === "string" && !!value.topic.trim())) &&
            (value.constructionId === undefined ||
              (typeof value.constructionId === "string" &&
                value.constructionId.startsWith("de.")))
          : typeof (value.topic ?? value.title) === "string" &&
            !!(value.topic ?? value.title).trim() &&
            (value.updatedAt === undefined ||
              (typeof value.updatedAt === "string" &&
                Number.isFinite(Date.parse(value.updatedAt)))));
    } catch {
      /* The original string is backed up below, never parsed away. */
    }
    if (valid) return;
    const prefix = `${key}:recovery:${at}`;
    let recoveryKey = prefix,
      suffix = 0;
    while (localStorage.getItem(recoveryKey) !== null)
      recoveryKey = `${prefix}:${++suffix}`;
    localStorage.setItem(recoveryKey, raw);
    if (localStorage.getItem(recoveryKey) !== raw)
      throw new Error("Saved choice backup could not be verified.");
  };

  // Only the explicit "use today" action changes the shared topic preference.
  const saveTodayChoice = (unit) => {
    const updatedAt = new Date().toISOString();
    const choice = { level: unit.level, topic: unit.title, updatedAt };
    preserveUnreadableChoice("automaticity:v2:de:choice", true, updatedAt);
    preserveUnreadableChoice(
      "deutsch-automaticity:today-grammar",
      false,
      updatedAt,
    );
    localStorage.setItem(
      "deutsch-automaticity:today-grammar",
      JSON.stringify(choice),
    );
    localStorage.setItem(
      "automaticity:v2:de:choice",
      JSON.stringify({ version: 1, ...choice }),
    );
    window.dispatchEvent(new Event("automaticity-choice-updated"));
  };

  const uiCopy = {
    Deutsch: {
      closedEyebrow: "Geschlossene Übung · eindeutig prüfbar",
      openEyebrow: "Freie Produktion · mehrere Antworten möglich",
      closedPlaceholder: "Vollständige Antwort auf Deutsch",
      openPlaceholder: "Schreibe deinen eigenen Text auf Deutsch",
      intentLabel: "Schritt 1 · Beabsichtigte Bedeutung auf Persisch",
      intentPlaceholder:
        "ابتدا معنیِ جمله‌ای را که می‌خواهی به آلمانی بنویسی، به فارسی بنویس",
      intentHelp:
        "Nur bei freien Aufgaben: Lege zuerst auf Persisch fest, was dein eigener deutscher Satz bedeuten soll.",
      answerLabel: "2 · Auf Deutsch schreiben (mindestens 4 Wörter)",
      tooShort:
        "Schreibe insgesamt mindestens 4 Wörter. Ergänze zum Beispiel einen Ort oder eine Zeit.",
      closedAnswerLabel: "Deine vollständige deutsche Antwort",
      check: "Antwort prüfen",
      evaluate: "Eigenen Text auswerten",
      checking: "Eigener Text wird geprüft …",
      correct: "Richtig — diese geschlossene Aufgabe ist eindeutig gelöst.",
      expected: "Noch nicht richtig. Eine passende Antwort ist:",
      empty: "Schreibe zuerst deine eigene deutsche Antwort.",
      intentEmpty:
        "Schreibe zuerst auf Persisch, was dein deutscher Satz bedeuten soll.",
      intentPersian:
        "Der erste Schritt muss persischen Text enthalten, damit deine beabsichtigte Bedeutung feststeht.",
      incomplete: (minimum) =>
        `Schreibe mindestens ${minimum} vollständige${minimum === 1 ? "n Satz" : " Sätze"} auf Deutsch.`,
      aiNoIssues:
        "KI-Hinweis: keine Fehler gemeldet. Das ist eine Rückmeldung, keine bestätigte Bewertung — die Übung zählt als Selbstcheck.",
      aiRevision:
        "KI-Hinweis: Überarbeite deine eigene Formulierung mit diesen Punkten. Die Übung zählt als Selbstcheck, nicht als bestätigte Bewertung.",
      selfCheck:
        "Selbstcheck: Dein eigener Text wurde lokal gespeichert und nicht mit dem Modellsatz verglichen. Ohne freigegebene, verbundene KI kann die App nicht jede freie Formulierung zuverlässig korrigieren.",
      inspiration: "Beispiel nur zur Inspiration, nicht als einzige Lösung:",
      dimensions: "Geprüfte Bereiche",
      aiUnavailable:
        "Online-KI ist nicht freigegeben oder nicht verbunden. Deshalb wird keine vollständige Korrektur vorgetäuscht.",
      corrected: "Verbesserte deutsche Form",
      acceptedAlternative: "Diese deutsche Form ist ebenfalls richtig.",
      exampleLocked:
        "Die deutschen Beispiele bleiben bis nach deinem eigenen Versuch verborgen.",
      wrongLanguage: "Die Antwort muss auf Deutsch geschrieben werden.",
      feedbackTitle: "Überprüfung deiner Antwort",
      repairPrompt:
        "Überarbeite deine eigene Antwort im Eingabefeld und prüfe sie erneut. Auch gespeicherte richtige Alternativen werden akzeptiert.",
      showModel: "Beispiellösung anzeigen (mit Hilfe)",
      assistedPractice:
        "Mit Hilfe bearbeitet: Diese Übung ist begleitetes Training, kein Nachweis selbstständiger Beherrschung.",
      closedVerdict: {
        rejected: "Diese Form wurde geprüft und ist hier nicht richtig.",
        option:
          "Das ist eine der angegebenen Möglichkeiten, aber nicht die passende.",
        unchanged:
          "Das ist noch der Satz, der korrigiert werden soll. Ändere die genannte Stelle und schreibe den ganzen Satz.",
        case: "Prüfe die Groß- und Kleinschreibung, besonders am Satzanfang und bei Nomen.",
        punctuation:
          "Prüfe die Zeichensetzung: Die Wörter stimmen, aber ein Satzzeichen weicht von der gespeicherten Lösung ab.",
        unmatched:
          "Ohne Bewertung gespeichert: Deine Antwort weicht von der gespeicherten Lösung ab. Sie kann trotzdem richtig sein; die markierten Stellen zeigen den Unterschied.",
      },
      rule: "Regel",
      nearlyCorrect:
        "Fast richtig. Nur wenige Stellen brauchen eine Korrektur.",
    },
    English: {
      closedEyebrow: "Closed task · objectively checkable",
      openEyebrow: "Open production · many answers are possible",
      closedPlaceholder: "Write the complete answer in German",
      openPlaceholder: "Write your own text in German",
      intentLabel: "Step 1 · Intended meaning in Persian",
      intentPlaceholder:
        "ابتدا معنیِ جمله‌ای را که می‌خواهی به آلمانی بنویسی، به فارسی بنویس",
      intentHelp:
        "Open tasks only: first state in Persian what your own German sentence should mean.",
      answerLabel: "2 · Write in German (at least 4 words)",
      tooShort: "Use at least 4 words in total. Try adding a place or time.",
      closedAnswerLabel: "Your complete German answer",
      check: "Check answer",
      evaluate: "Evaluate my own text",
      checking: "Evaluating your own text …",
      correct: "Correct — this closed task has one controlled answer.",
      expected: "Not correct yet. One suitable answer is:",
      empty: "Write your own German answer first.",
      intentEmpty:
        "First write in Persian what your German sentence should mean.",
      intentPersian:
        "Step 1 must contain Persian text so your intended meaning is recorded.",
      incomplete: (minimum) =>
        `Write at least ${minimum} complete German ${minimum === 1 ? "sentence" : "sentences"}.`,
      aiNoIssues:
        "AI hint: no errors reported. This is feedback, not a confirmed grade — the exercise counts as a self-check.",
      aiRevision:
        "AI hint: revise your own wording using these points. The exercise counts as a self-check, not a confirmed grade.",
      selfCheck:
        "Self-check: Your own text was saved locally and was not compared with the model sentence. Without approved, connected AI, the app cannot reliably correct every open response.",
      inspiration: "Example for inspiration only, not the only answer:",
      dimensions: "Checked dimensions",
      aiUnavailable:
        "Online AI is not approved or connected, so the app does not pretend to provide a complete correction.",
      corrected: "Improved German version",
      acceptedAlternative: "This German form is also correct.",
      exampleLocked:
        "The German examples stay hidden until after your own attempt.",
      wrongLanguage: "The answer must be written in German.",
      feedbackTitle: "Review of your answer",
      repairPrompt:
        "Revise your own answer in the input field and check it again. Stored correct alternatives are accepted too.",
      showModel: "Show model answer (with help)",
      assistedPractice:
        "Completed with help: this is guided practice, not evidence of independent mastery.",
      closedVerdict: {
        rejected: "This form was reviewed and is not correct here.",
        option:
          "This is one of the given options, but not the one that fits here.",
        unchanged:
          "This is still the sentence to correct. Change the part the instruction names and write the full sentence.",
        case: "Check the capitalization, especially at the start of the sentence and in nouns.",
        punctuation:
          "Check the punctuation: the words match, but a mark differs from the stored answer.",
        unmatched:
          "Saved without a score: your answer differs from the stored answer. It may still be correct; the marked words show the difference.",
      },
      rule: "Rule",
      nearlyCorrect: "Almost correct. Only a few parts need correction.",
    },
    فارسی: {
      closedEyebrow: "تمرین بسته · دارای پاسخ عینی",
      openEyebrow: "تولید آزاد · پاسخ‌های درست متعدد",
      closedPlaceholder: "پاسخ کامل را به آلمانی بنویس",
      openPlaceholder: "متن خودت را به آلمانی بنویس",
      intentLabel: "مرحلهٔ ۱ · معنیِ موردنظر به فارسی",
      intentPlaceholder:
        "ابتدا معنیِ جمله‌ای را که می‌خواهی به آلمانی بنویسی، به فارسی بنویس",
      intentHelp:
        "فقط در تمرین باز: ابتدا به فارسی مشخص کن که جملهٔ آلمانیِ خودت باید چه معنایی داشته باشد.",
      answerLabel: "۲ · پاسخ آلمانی (حداقل ۴ کلمه)",
      tooShort:
        "برای این تمرین حداقل ۴ کلمه بنویس. مثلاً زمان یا مکان را به جمله اضافه کن.",
      closedAnswerLabel: "پاسخ کامل آلمانی",
      check: "بررسی پاسخ",
      evaluate: "ارزیابی متن خودم",
      checking: "متن خودت در حال بررسی است…",
      correct: "درست است — این تمرین بسته یک پاسخ کنترل‌شده دارد.",
      expected: "هنوز درست نیست. یک پاسخ مناسب:",
      empty: "ابتدا پاسخ آلمانی خودت را بنویس.",
      intentEmpty: "ابتدا معنیِ موردنظرت را به فارسی بنویس.",
      intentPersian:
        "مرحلهٔ اول باید دارای متن فارسی باشد تا معنیِ موردنظرت مشخص شود.",
      incomplete: (minimum) => `حداقل ${minimum} جملهٔ کامل به آلمانی بنویس.`,
      aiNoIssues:
        "راهنمایی هوش مصنوعی: خطایی گزارش نشد. این یک بازخورد است، نه نمرهٔ تأییدشده — تمرین به‌عنوان خودارزیابی ثبت می‌شود.",
      aiRevision:
        "راهنمایی هوش مصنوعی: جمله‌بندی خودت را با این نکته‌ها اصلاح کن. تمرین به‌عنوان خودارزیابی ثبت می‌شود، نه نمرهٔ تأییدشده.",
      selfCheck:
        "خودارزیابی: متن خودت به‌صورت محلی ذخیره شد و با جملهٔ نمونه مقایسه نشد. بدون هوش مصنوعیِ متصل و مجاز، اپ نمی‌تواند هر پاسخ آزادی را قابل‌اعتماد تصحیح کند.",
      inspiration: "مثال فقط برای الهام است، نه تنها پاسخ درست:",
      dimensions: "موارد بررسی‌شده",
      aiUnavailable:
        "هوش مصنوعی آنلاین مجاز یا متصل نیست؛ بنابراین اپ وانمود نمی‌کند که تصحیح کامل انجام شده است.",
      corrected: "صورت اصلاح‌شدهٔ آلمانی",
      acceptedAlternative: "این صورت آلمانی نیز درست است.",
      exampleLocked: "مثال‌های آلمانی تا پس از تلاش خودت پنهان می‌مانند.",
      wrongLanguage: "پاسخ باید به آلمانی نوشته شود.",
      feedbackTitle: "بررسی پاسخ شما",
      repairPrompt:
        "پاسخ خودت را در کادر ویرایش کن و دوباره بررسی کن. پاسخ‌های جایگزینِ درستِ ثبت‌شده نیز پذیرفته می‌شوند.",
      showModel: "نمایش پاسخ نمونه (با کمک)",
      assistedPractice:
        "با کمک انجام شد: این تمرین هدایت‌شده است و نشانهٔ تسلط مستقل نیست.",
      closedVerdict: {
        rejected: "این شکل بررسی شده و اینجا درست نیست.",
        option:
          "این یکی از گزینه‌های داده‌شده است، اما گزینهٔ مناسب اینجا نیست.",
        unchanged:
          "این هنوز همان جمله‌ای است که باید اصلاح شود. بخشی را که در دستور آمده تغییر بده و جملهٔ کامل را بنویس.",
        case: "حروف بزرگ و کوچک را بررسی کن، به‌ویژه در آغاز جمله و در اسم‌ها.",
        punctuation:
          "علامت‌گذاری را بررسی کن: واژه‌ها درست‌اند، اما یک علامت با پاسخ ذخیره‌شده فرق دارد.",
        unmatched:
          "بدون نمره ذخیره شد: پاسخ تو با پاسخ ذخیره‌شده فرق دارد. ممکن است باز هم درست باشد؛ بخش‌های علامت‌خورده تفاوت را نشان می‌دهند.",
      },
      rule: "قاعده",
      nearlyCorrect:
        "جملهٔ شما تقریباً درست است. فقط چند بخش نیاز به اصلاح دارد.",
    },
  };

  const dimensionLabels = {
    Deutsch: {
      meaning: "Bedeutung",
      form: "Form",
      form: "Form",
      word_order: "Wortstellung",
      use: "Verwendung",
      coherence: "Kohärenz",
      linkage: "Verknüpfung",
      text_function: "Textfunktion",
      register: "Register",
      effect: "Wirkung",
      naturalness: "Natürlichkeit",
    },
    English: {
      meaning: "meaning",
      form: "form",
      word_order: "word order",
      use: "use",
      coherence: "coherence",
      linkage: "linkage",
      text_function: "text function",
      register: "register",
      effect: "effect",
      naturalness: "naturalness",
    },
    فارسی: {
      meaning: "معنا",
      form: "ساختار",
      word_order: "ترتیب واژه‌ها",
      use: "کاربرد",
      coherence: "انسجام",
      linkage: "پیوند متن",
      text_function: "کارکرد متن",
      register: "سبک زبانی",
      effect: "اثر",
      naturalness: "طبیعی‌بودن",
    },
  };

  const issueLabels = {
    Deutsch: {
      meaning: "Bedeutung",
      target_grammar: "Zielgrammatik",
      case: "Kasus",
      preposition: "Präposition und Kasus",
      word_order: "Wortstellung",
      spelling: "Rechtschreibung",
      vocabulary: "Wortschatz",
      style: "Stil",
      completeness: "Vollständigkeit",
      target_missing: "Zielstruktur",
      check: "Selbstcheck",
      model: "Beispiel nach dem Versuch",
      answer: "Deine Antwort",
      expected: "Passende Lösung",
      wrong_language: "Ausgabesprache",
    },
    English: {
      meaning: "Meaning",
      form: "Form",
      target_grammar: "Target grammar",
      case: "Case",
      preposition: "Preposition and case",
      word_order: "Word order",
      spelling: "Spelling",
      vocabulary: "Vocabulary",
      style: "Style",
      completeness: "Completeness",
      target_missing: "Target structure",
      check: "Self-check",
      model: "Example after your attempt",
      answer: "Your answer",
      expected: "Suitable solution",
      wrong_language: "Output language",
    },
    فارسی: {
      meaning: "معنا",
      form: "شکل واژه",
      target_grammar: "گرامر هدف",
      case: "حالت دستوری",
      preposition: "حرف اضافه و حالت دستوری",
      word_order: "ترتیب واژه‌ها",
      spelling: "املا",
      vocabulary: "واژگان",
      style: "سبک",
      completeness: "کامل‌بودن جمله",
      target_missing: "ساختار هدف",
      check: "خودارزیابی",
      model: "مثال پس از تلاش تو",
      answer: "پاسخ تو",
      expected: "پاسخ مناسب",
      wrong_language: "زبان پاسخ",
    },
  };

  const activeCopy = () => uiCopy[explanationLanguage] || uiCopy.Deutsch;
  const instructionLanguage = () =>
    ({ Deutsch: "de", English: "en", فارسی: "fa" })[explanationLanguage] ||
    "de";
  const navigationCopy = {
    de: {
      previous: "← Zurück",
      next: "Nächste Aufgabe →",
      hint: "Hinweis",
      audio: "Aufgabe vorlesen",
      guide: "Anleitung zur Aufgabe",
    },
    en: {
      previous: "← Previous",
      next: "Next task →",
      hint: "Hint",
      audio: "Read prompt aloud",
      guide: "How to do this task",
    },
    fa: {
      previous: "تمرین قبلی",
      next: "تمرین بعدی",
      hint: "راهنمایی",
      audio: "خواندن صورت سؤال",
      guide: "روش انجام تمرین",
    },
  };
  const localizedIssueLabel = (type) =>
    (issueLabels[explanationLanguage] || issueLabels.Deutsch)[type] || type;
  const renderFeedbackPoints = (points) =>
    `<ul class="feedback-points">${points
      .filter((point) => point?.message)
      .map(
        (point) =>
          `<li><strong>${escapeHtml(localizedIssueLabel(point.type || "check"))}:</strong> ${escapeHtml(point.message)}</li>`,
      )
      .join("")}</ul>`;
  const renderFeedbackHtml = (points) =>
    `<ul class="feedback-points">${points
      .filter((point) => point?.message || point?.html)
      .map(
        (point) =>
          `<li><strong>${escapeHtml(localizedIssueLabel(point.type || "check"))}:</strong> ${point.html ? `${point.html} ${escapeHtml(point.message || "")}` : escapeHtml(point.message)}</li>`,
      )
      .join("")}</ul>`;
  const localizedMessage = (messages) =>
    messages?.[explanationLanguage] || messages?.Deutsch || "";
  const containsPersian = (value) =>
    Array.from(String(value ?? "")).some(
      (character) =>
        /\p{Script=Arabic}/u.test(character) && /\p{Letter}/u.test(character),
    );
  const exerciseMetadata = (exercise) =>
    exercise?.[2] && typeof exercise[2] === "object" ? exercise[2] : null;
  const isOpenProduction = (exercise) =>
    exerciseMetadata(exercise)?.mode === "open_production";
  const localizedExerciseText = (exercise, field, fallback = "") => {
    const localized = exerciseMetadata(exercise)?.[field];
    return localized?.[explanationLanguage] || localized?.Deutsch || fallback;
  };
  const countSentences = (value) =>
    String(value ?? "")
      .split(/(?:[.!?]+|\n+)/u)
      .map((part) => part.trim())
      .filter((part) => /\p{Letter}/u.test(part)).length;
  const countWords = (value) =>
    String(value ?? "").match(/\p{Letter}+(?:[\u0027\u2019-]\p{Letter}+)*/gu)
      ?.length || 0;
  const localizedDimensions = (metadata) => {
    const labels =
      dimensionLabels[explanationLanguage] || dimensionLabels.Deutsch;
    return (metadata?.feedbackDimensions || [])
      .map((dimension) => labels[dimension] || dimension)
      .join(", ");
  };
  const recordGrammarError = async (unit, exercise, answer, category, corrected) => {
    const key = "deutschflow:grammar-error-patterns:v1";
    const metadata = exerciseMetadata(exercise);
    const signature = `${unit.level}:${unit.title}:${category}`;
    const seenAt = new Date().toISOString();
    const persist = () => {
      const raw = localStorage.getItem(key);
      const rows = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(rows) || !rows.every(row =>
        row && typeof row === "object" &&
        typeof row.signature === "string" &&
        Number.isSafeInteger(row.occurrences) && row.occurrences >= 1))
        throw new Error("Unreadable grammar error notebook");
      const current = rows.find(row => row.signature === signature);
      const next = current
        ? rows.map(row => row.signature === signature
          ? {...row, occurrences: row.occurrences + 1, lastSeenAt: seenAt}
          : row)
        : [...rows, {
          signature,
          level: unit.level,
          topic: unit.title,
          contentType: metadata?.contentType || unit.contentType || "sentence",
          category,
          corrected,
          occurrences: 1,
          lastSeenAt: seenAt,
        }];
      const bytes = JSON.stringify(next.slice(-200));
      localStorage.setItem(key, bytes);
      if (localStorage.getItem(key) !== bytes)
        throw new Error("Grammar error notebook write not retained");
    };
    if (typeof navigator !== "undefined" && navigator.locks?.request)
      await navigator.locks.request(key, persist);
    else persist();
  };
  // Match a German article and a singular predicate, not the English
  // demonstrative "these". This evidence only permits a local preview.
  const thesisSubject = (text) =>
    /\b(?:[Dd]ie|[Ee]ine|[Dd]iese|[Jj]ede|[Ii]hre|[Ss]eine) These (?:gewinnt|verliert|ist|war|wird|bleibt|scheint|lautet|beruht|lässt|stützt|besagt|erklärt|gilt|widerspricht|erscheint|überzeugt|belegt|trifft|stellt|hat)\b/u.test(
      text,
    );

  // A sparse language detector can miss German clauses without common
  // function words. This evidence is only for a local, ungraded preview.
  // Never send an uncertain answer to evaluation or record a completion.
  const hasGermanStructure = (answer) => {
    if (
      answer.length > 2400 ||
      /[^\p{Script=Latin}\p{M}\d\s.,!?%():;’'-]/u.test(answer) ||
      /\b(?:the|and|is|are|please|with|we|you|my|he|she|they|from|our|this|that)\b/iu.test(
        answer,
      )
    )
      return false;
    return (
      thesisSubject(answer) ||
      // Wie gefällt dir ...? can lack a distinct language marker. Require
      // the German verb, dative pronoun and complete noun phrase. This only
      // permits the local, ungraded preview after the mixed-language check.
      /^Wie (?:gefällt|gefallen|gefiel|gefielen) (?:dir|Ihnen|euch|ihm|ihr) (?:der|die|das|diese|dieses|dieser) (?:\p{Ll}+ ){0,2}\p{Lu}\p{Ll}+(?: und \p{L}{2,})?\?$/u.test(
        answer.trim(),
      ) ||
      // Repeated man (or the learner spelling mann) may supply no
      // language signal. Require two linked German clauses and inversion
      // after the comma. This enables only the ungraded local preview.
      /^(?:[Ww]enn|[Ff]alls) mann? (?:\p{Ll}+ ){0,6}\p{Ll}{2,}(?:t|ß|ss|nn|rf), (?:dann )?(?:hat|ist|kann|muss|darf|soll|sollte|wird|braucht|bekommt|findet|lernt|versteht|macht) mann? \p{L}/u.test(
        answer.trim(),
      ) ||
      // Repeated articles can leave a noun-led sentence unidentified.
      // Permit only a local preview, never progress or credit.
      (/^(?:Der|Die|Das|Ein|Eine) (?:\p{Ll}+ ){0,3}\p{Lu}\p{Ll}+[ ,]/u.test(
        answer.trim(),
      ) &&
        / (?:spricht|sprechen|arbeitet|arbeiten|sitzt|sitzen|wohnt|wohnen|schreibt|schreiben|kommt|kommen|liest|lesen|lernt|lernen|bleibt|bleiben|fährt|fahren|liegt|liegen|spielt|spielen|braucht|brauchen|beginnt|beginnen)\b/u.test(
          answer,
        )) ||
      // A third-person clause may only contain shared words like "er".
      // Recognize a German infinitive group both before and after the
      // learner moves zu inside a separable verb.
      /^(?:Er|Sie|Man) (?:versucht|plant|hofft|vergisst|beginnt|lernt|beabsichtigt|beschließt|schafft),? (?:[\p{L}-]+ ){0,9}(?:zu |(?:ab|an|auf|aus|ein|mit|los|zu|zurück|vor|weg)zu)[a-zäöüß]{2,}(?:en|ern|eln)[.!]?$/u.test(
        answer.trim(),
      ) ||
      // Short timetable questions may lack pronouns. Require the
      // question word, inverted verb and an explicit noun phrase.
      /^(?:Wann|Wo|Wohin|Woher|Warum) (?:fährt|kommt|beginnt|endet|hält|öffnet|schließt|startet|wohnt|arbeitet|steht|liegt|fliegt|landet) (?:der|die|das|mein|meine|dein|deine) (?:\p{Ll}+ )?\p{Lu}\p{Ll}+(?: (?:heute|morgen|ab|an|am \p{Lu}\p{Ll}+))?\?$/u.test(
        answer.trim(),
      ) ||
      /\b(?:er|es|man) (?:lebt|wohnt|wartet|schläft|trinkt|isst|lernt|fährt|liest|arbeitet|schreibt|kommt|geht|hilft|spricht|kauft|spielt|macht|kocht|schickt|bestellt|bezahlt|besucht) \p{L}+/iu.test(
        answer,
      ) ||
      /^\p{Lu}\p{Ll}+ (?:bat|bittet) \p{Lu}\p{Ll}+, (?:\p{Ll}+ ){0,3}zu \p{Ll}{2,}(?:en|ern|eln)[.!]?$/u.test(
        answer.trim(),
      ) ||
      /\b(?:[Dd]er|[Dd]ie|[Dd]as|[Ee]in|[Ee]ine) \p{Lu}\p{Ll}+ (?:widersprechen|widerspricht|widersprach|widersprachen) (?:die|der|den|dieser|dem|einer) \p{Lu}/u.test(
        answer,
      ) ||
      /\bhäng(?:en|t) (?:von|auf) (?:der|dem|den|einem|einer)\b[^,;.!?]{1,90} ab[.!?]?$/iu.test(
        answer.trim(),
      ) ||
      /(?:höchstens|mindestens|mehr als|weniger als) \d+ (?:Prozent|Personen|Tage|Monate|Jahre|Stunden|Minuten|Teilnehmer)\b/iu.test(
        answer,
      )
    );
  };

  const answerLanguageFeedback = (answer, candidates = []) => {
    // Known closed forms can disambiguate short answers; models for open tasks cannot.
    const knownForm = candidates.some(
      (candidate) =>
        normalizeAnswer(candidate).toLocaleLowerCase("de-DE") ===
        normalizeAnswer(answer).toLocaleLowerCase("de-DE"),
    );
    const language = knownForm ? "de" : detectAnswerLanguage(answer);
    if (language === "de") return null;
    const uncertain = language === "other";
    // Short open requests can lack every pronoun in the language detector.
    // Allow feedback for this specific German construction only. It never
    // counts as a closed answer or as proof of correctness.
    if (
      uncertain &&
      candidates.length === 0 &&
      /^\p{Lu}\p{Ll}+ (?:bat|bittet) \p{Lu}\p{Ll}+, (?:heute |morgen |früher |später )?zu (?:kommen|gehen|bleiben|warten|helfen|antworten|bezahlen|lernen)[.!]?$/u.test(
        answer.trim(),
      )
    )
      return null;
    return {
      status: uncertain ? "language_uncertain" : "wrong_language",
      points: [
        {
          type: uncertain ? "check" : "wrong_language",
          message: uncertain
            ? localizedMessage({
                Deutsch:
                  "Die Sprache lässt sich hier nicht sicher erkennen. Die Antwort wurde noch nicht bewertet. Bitte ergänze etwas Kontext oder lass sie prüfen.",
                English:
                  "The language is unclear, so this answer is not assessed. Add some context or have it reviewed.",
                فارسی:
                  "زبان پاسخ روشن نیست و هنوز ارزیابی نشده است. کمی زمینه اضافه کن یا پاسخ را برای بررسی ارائه بده.",
              })
            : activeCopy().wrongLanguage,
        },
      ],
    };
  };

  const localClosedFeedback = (answer, expected) => {
    const hasLocationCaseError = /\bin meine (straße|strasse)\b/iu.test(answer);
    const hasSupermarket = /\b(supermarkt|spermarket)\b/iu.test(answer);
    if (
      hasLocationCaseError &&
      /\b(gibt es|es gibt)\b/iu.test(answer) &&
      hasSupermarket
    ) {
      const points = [
        {
          type: "case",
          message: localizedMessage({
            Deutsch:
              "In meine Straße ❌ → In meiner Straße ✅. Bei einem festen Ort steht „in“ mit dem Dativ.",
            English:
              "In meine Straße ❌ → In meiner Straße ✅. A fixed location uses „in“ with the dative.",
            فارسی:
              "In meine Straße ❌ → In meiner Straße ✅. مکان ثابت: in + Dativ.",
          }),
        },
      ];
      if (
        /\b(gibt es|es gibt) (ein|eine) (supermarkt|spermarket)\b/iu.test(
          answer,
        )
      ) {
        points.push({
          type: "case",
          message: localizedMessage({
            Deutsch:
              "„eine Supermarkt“ ❌ → „einen Supermarkt“ ✅. Supermarkt ist maskulin und steht nach „es gibt“ im Akkusativ.",
            English:
              "“eine Supermarkt” ❌ → “einen Supermarkt” ✅. Supermarkt is masculine and takes the accusative after “es gibt”.",
            فارسی:
              "«eine Supermarkt» ❌ → «einen Supermarkt» ✅. Supermarkt مذکر است و پس از «es gibt» در Akkusativ می‌آید.",
          }),
        });
      }
      return {
        status: "nearly_correct",
        points: [
          ...points,
          {
            type: "meaning",
            message: localizedMessage({
              Deutsch: "Richtig: „gibt es“ und „einen Supermarkt“.",
              English: "Correct: “gibt es” and “einen Supermarkt”.",
              فارسی: "بخش‌های درست: «gibt es» و «einen Supermarkt». ",
            }),
          },
        ],
        corrected: expected,
      };
    }
    if (/\bich sehe der mann\b/iu.test(answer)) {
      const explanation = localizedMessage({
        Deutsch:
          "„Mann“ ist das direkte Objekt von „sehen“ und steht deshalb im Akkusativ.",
        English:
          "“Mann” is the direct object of “sehen”, so it takes the accusative.",
        فارسی:
          "«Mann» مفعول مستقیمِ «sehen» است و باید در حالت Akkusativ بیاید.",
      });
      const highlighted =
        '<span class="feedback-error-token">der Mann</span> → <span class="feedback-correct-token">den Mann</span>';
      return {
        status: "nearly_correct",
        points: [
          {
            type: "case",
            message: explanation,
            html: `${highlighted}. ${escapeHtml(
              localizedMessage({
                Deutsch:
                  "„Mann“ ist das direkte Objekt von „sehen“ und steht deshalb im Akkusativ.",
                English:
                  "“Mann” is the direct object of “sehen”, so it takes the accusative.",
                فارسی:
                  "«Mann» مفعول مستقیمِ «sehen» است و باید در حالت Akkusativ بیاید.",
              }),
            )}`,
          },
        ],
        corrected: "Ich sehe den Mann.",
      };
    }
    if (/\bich gebe der mann dem buch\b/iu.test(answer)) {
      return {
        status: "nearly_correct",
        points: [
          {
            type: "case",
            html: '<span class="feedback-error-token">der Mann</span> → <span class="feedback-correct-token">dem Mann</span>; <span class="feedback-error-token">dem Buch</span> → <span class="feedback-correct-token">das Buch</span>.',
            message: localizedMessage({
              Deutsch:
                "Bei „geben“ ist der Empfänger Dativ und die gegebene Sache Akkusativ.",
              English:
                "With “geben”, the recipient is dative and the thing given is accusative.",
              فارسی:
                "در فعل «geben»، گیرنده در حالت Dativ و چیزی که داده می‌شود در حالت Akkusativ است.",
            }),
          },
          {
            type: "target_grammar",
            message: localizedMessage({
              Deutsch: "Valenz: jemandem etwas geben → dem Mann das Buch.",
              English: "Valency: jemandem etwas geben → dem Mann das Buch.",
              فارسی: "الگوی فعل: jemandem etwas geben → dem Mann das Buch.",
            }),
          },
        ],
        corrected: "Ich gebe dem Mann das Buch.",
      };
    }
    // Any other answer gets the learning path's verdict (closedAnswerCheck).
    return null;
  };
  // The learning path's verdict on a closed answer: wrong only when certainly
  // wrong (another offered option, the unchanged sentence, a wrong case);
  // any other unmatched answer may be a correct alternative and gets no score.
  const closedAnswerCheck = (exercise, acceptedAnswers, answer) => {
    const prompt = String(exercise[0] || "");
    return window.AutomaticityText.checkClosedAnswer(
      {
        prompt,
        responseKind: window.AutomaticityText.closedResponseKind(prompt),
        acceptedAnswers,
        rejectedAnswers: exercise[2]?.rejectedAnswers,
        modality: "writing",
        terminalFullStop: true,
      },
      answer,
      "de",
    );
  };
  const markedAnswerHtml = (answer, spans) =>
    spans?.length
      ? `<p class="answer-diff" lang="de" dir="ltr"><strong>${escapeHtml(localizedIssueLabel("answer"))}:</strong> ${window.AutomaticityText.markedAnswer(
          answer,
          spans,
        )
          .map((part) =>
            part.note === undefined
              ? escapeHtml(part.text)
              : `<mark title="${escapeHtml(part.note)}"${part.text ? "" : ' class="answer-gap"'}>${escapeHtml(part.text || "‸")}</mark>`,
          )
          .join("")}</p>`
      : "";
  const learnerAllowsOnlineAI = () => window.languageGrammarTutor.allowed("de");

  const saveOpenResponse = async (
    unit,
    exercise,
    learnerIntentFa,
    response,
    outcome,
  ) => {
    const metadata = exerciseMetadata(exercise);
    const row = {
      version: 2,
      level: unit.level,
      topic: unit.title,
      contentType: metadata?.contentType || unit.contentType || "sentence",
      learnerIntentFa,
      response,
      assistanceUsed: drafts?.assisted ?? false,
      outcome,
      occurredAt: new Date().toISOString(),
    };
    const persist = () => {
      const raw = localStorage.getItem(productionKey);
      const rows = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(rows)) throw new Error("Unreadable response history");
      const bytes = JSON.stringify([...rows, row]);
      localStorage.setItem(productionKey, bytes);
      if (localStorage.getItem(productionKey) !== bytes)
        throw new Error("Response history write not retained");
    };
    if (typeof navigator !== "undefined" && navigator.locks?.request)
      await navigator.locks.request(productionKey, persist);
    else persist();
  };
  const tutorContext = (unit, exercise, learnerIntentFa, answer) => ({
    language: "de",
    topic: unit.title,
    rule: unit.rule,
    prompt: localizedExerciseText(exercise, "prompt", exercise[0]),
    response: answer,
    intendedMeaningFa: learnerIntentFa,
    supportLanguage: explanationLanguage,
  });
  const requestOpenProductionEvaluation = (
    unit,
    exercise,
    learnerIntentFa,
    answer,
  ) =>
    window.languageGrammarTutor.request(
      tutorContext(unit, exercise, learnerIntentFa, answer),
    );

  const localEsGibtFeedback = (answer) => {
    const normalizedAnswer = normalize(answer);
    const points = [];
    if (/\bin meiner stadt viele parks\b/u.test(normalizedAnswer)) {
      return {
        corrected: "In meiner Stadt gibt es viele Parks.",
        points: [
          {
            type: "target_missing",
            message: localizedMessage({
              Deutsch:
                "Deine Idee ist klar, aber das Verb fehlt. Verwende „es gibt“.",
              English:
                "Your idea is clear, but the verb is missing. Use “es gibt”.",
              فارسی:
                "منظورت روشن است، اما فعل در جمله نیست. از «es gibt» استفاده کن.",
            }),
          },
        ],
      };
    }

    if (/\bspermarket\b/u.test(normalizedAnswer)) {
      points.push({
        type: "spelling",
        message: localizedMessage({
          Deutsch: "„Spermarket“ → „Supermarkt“.",
          English: "“Spermarket” → “Supermarkt”.",
          فارسی: "املای درست: «Spermarket» → «Supermarkt».",
        }),
      });
    }
    const supermarketArticle = normalizedAnswer.match(
      /\bes gibt (ein|eine) (?:supermarkt|spermarket)\b/u,
    )?.[1];
    if (supermarketArticle) {
      points.push({
        type: "case",
        message: localizedMessage({
          Deutsch: `„${supermarketArticle}“ → „einen“: Supermarkt ist maskulin und steht nach „es gibt“ im Akkusativ.`,
          English: `“${supermarketArticle}” → “einen”: Supermarkt is masculine and takes the accusative after “es gibt”.`,
          فارسی: `«${supermarketArticle}» → «einen»؛ Supermarkt مذکر است و پس از «es gibt» در حالت Akkusativ می‌آید.`,
        }),
      });
    }
    if (/\bim strasse\b/u.test(normalizedAnswer)) {
      points.push({
        type: "preposition",
        message: localizedMessage({
          Deutsch:
            "„im Strasse“ → „in meiner Straße“ oder „in der Straße“: Straße ist feminin; „im“ bedeutet „in dem“ und passt hier nicht.",
          English:
            "“im Strasse” → “in meiner Straße” or “in der Straße”: Straße is feminine; “im” means “in dem” and does not fit here.",
          فارسی:
            "شکل درست: «im Strasse» → «in meiner Straße» یا «in der Straße»؛ Straße مؤنث است و «im = in dem» اینجا درست نیست.",
        }),
      });
    }
    if (!/\b(?:es gibt|gibt es)\b/u.test(normalizedAnswer)) {
      points.push({
        type: "target_missing",
        message: localizedMessage({
          Deutsch: "Verwende die Zielstruktur „es gibt“ in deinem Satz.",
          English: "Use the target structure “es gibt” in your sentence.",
          فارسی: "ساختار هدف «es gibt» را در جمله‌ات به‌کار ببر.",
        }),
      });
    }
    if (!points.length) return null;
    return {
      corrected: /\b(?:supermarkt|spermarket)\b/u.test(normalizedAnswer)
        ? "Es gibt einen Supermarkt in meiner Straße."
        : "",
      points,
    };
  };

  let progress = readJson(progressKey, {});
  const unitKey = (unit) => `${unit.level}:${unit.title}`;
  const completedFor = (unit) => [
    ...new Set(
      (Array.isArray(progress[unitKey(unit)])
        ? progress[unitKey(unit)]
        : []
      ).filter(
        (i) => Number.isSafeInteger(i) && i >= 0 && i < unit.exercises.length,
      ),
    ),
  ];
  const readValidProgress = () => {
    const raw = localStorage.getItem(progressKey);
    const latest = raw === null ? {} : JSON.parse(raw);
    if (
      !latest ||
      typeof latest !== "object" ||
      Array.isArray(latest) ||
      !Object.values(latest).every(
        (row) =>
          Array.isArray(row) &&
          row.every((i) => Number.isSafeInteger(i) && i >= 0),
      )
    )
      throw Error("Invalid saved grammar progress");
    return latest;
  };

  const notify = (message) => {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  };

  // هدفِ نمایشی از کاتالوگ می‌آید؛ متن تاریخی transferTest و نمره‌ها دست‌نخورده‌اند.
  const deriveGoal = (unit) =>
    unit.canDoGoal ||
    "Schreibe eine eigene Nachricht mit drei Sätzen zu einer Alltagssituation und überarbeite sie anschließend gezielt.";

  const renderCardBody = (items, fallback) => {
    if (Array.isArray(items) && items.length) {
      return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
    }
    return `<p>${escapeHtml(fallback || "")}</p>`;
  };

  const renderRule = (unit) => {
    const explanation = unit.explanation || {};
    const cards = [
      ["Bedeutung", renderCardBody(null, explanation.overview || unit.rule)],
      ["Form bilden", renderCardBody(explanation.formation, unit.rule)],
      ["Verwendung", renderCardBody(explanation.usage, unit.rule)],
      ["Satzstellung", renderCardBody(explanation.wordOrder, unit.rule)],
      [
        "Transfer",
        renderCardBody(null, explanation.memoryTip || unit.transferTest),
      ],
    ];
    $("#ruleBody").innerHTML = `
      <p class="rule-intro">${escapeHtml(unit.rule)}</p>
      <div class="pattern-grid">
        ${cards
          .map(
            ([title, body], index) => `
              <article class="pattern-card">
                <div class="pattern-title"><span class="mini-icon">${index + 1}</span>${escapeHtml(title)}</div>
                ${body}
              </article>`,
          )
          .join("")}
      </div>`;
  };

  const currentUnit = () => units[selectedIndex];

  const renderExamples = (unit, reveal) => {
    const container = $("#examplesContent");
    if (!reveal) {
      container.innerHTML = `<p>${escapeHtml(activeCopy().exampleLocked)}</p>`;
      container.closest("details")?.removeAttribute("open");
      return;
    }
    container.innerHTML = `
      <p><strong>Vergleiche die Modelle:</strong></p>
      <ul>${(unit.examples || []).map((example) => `<li>${escapeHtml(example)}</li>`).join("")}</ul>
      <p><strong>Abruf:</strong> ${escapeHtml(unit.recallTest || "Erkläre die Regel ohne nachzusehen.")}</p>`;
  };

  const isRecitationExercise = (unit, exercise) =>
    !exerciseMetadata(exercise) &&
    Boolean(unit?.recallTest) &&
    exercise?.[1] === unit.recallTest;

  const renderExercise = () => {
    const unit = currentUnit();
    if (!unit) return;
    const exercises =
      Array.isArray(unit.exercises) && unit.exercises.length
        ? unit.exercises
        : [
            [
              unit.recallTest || `Bilde einen Satz mit ${unit.title}.`,
              unit.testAnswer || unit.examples?.[0] || "",
            ],
          ];
    exerciseIndex = Math.max(0, Math.min(exerciseIndex, exercises.length - 1));
    document.documentElement.dataset.syncUnit = String(selectedIndex);
    document.documentElement.dataset.syncExercise = String(exerciseIndex);
    const exercise = exercises[exerciseIndex];
    const metadata = exerciseMetadata(exercise);
    const open = isOpenProduction(exercise);
    const requiresLearnerIntentFa = metadata?.requiresLearnerIntentFa === true;
    const copy = activeCopy();
    renderExamples(unit, !open);
    const language = instructionLanguage();
    $("#exercisePrompt").dataset.sourcePrompt = exercise[0];
    $("#exercisePrompt").dataset.taskStage = open ? "produce" : "retrieve";
    window.languageWriting.render(
      $("#exercisePrompt"),
      localizedExerciseText(exercise, "prompt", exercise[0]),
      language,
    );
    const nav = navigationCopy[language];
    for (const [id, text] of [
      ["previousBtn", nav.previous],
      ["nextBtn", nav.next],
      ["hintBtn", nav.hint],
      ["writingGuideTitle", nav.guide],
    ]) {
      const element = $(`#${id}`);
      element.textContent = text;
      element.lang = language;
      element.dir = language === "fa" ? "rtl" : "ltr";
    }
    $("#audioBtn").setAttribute("aria-label", nav.audio);
    $("#audioBtn").lang = language;
    for (const id of [
      "exerciseEyebrow",
      "intentLabel",
      "intentHelp",
      "answerLabel",
      "checkBtn",
      "feedback",
    ]) {
      const element = $(`#${id}`);
      element.lang = language;
      element.dir = language === "fa" ? "rtl" : "ltr";
    }
    $$("#ruleReference, .accordion-list details").forEach((panel) => {
      panel.open = false;
    });
    $("#exerciseEyebrow").textContent = open
      ? copy.openEyebrow
      : isRecitationExercise(unit, exercise)
        ? "Freie Erklärung – vergleiche danach mit der Regel"
        : copy.closedEyebrow;
    const answerInput = $("#answerInput");
    const intentInput = $("#intentInput");
    $("#intentField").hidden = !requiresLearnerIntentFa;
    intentInput.disabled = !requiresLearnerIntentFa;
    intentInput.value = "";
    intentInput.placeholder = copy.intentPlaceholder;
    $("#intentLabel").textContent = copy.intentLabel;
    $("#intentHelp").textContent = copy.intentHelp;
    $("#answerLabel").textContent = requiresLearnerIntentFa
      ? copy.answerLabel
      : copy.closedAnswerLabel;
    answerInput.value = "";
    answerInput.placeholder = open
      ? copy.openPlaceholder
      : copy.closedPlaceholder;
    const checkButton = $("#checkBtn");
    checkButton.textContent = open ? copy.evaluate : copy.check;
    checkButton.disabled = checkingOpenProduction || savingResponse;
    checkButton.setAttribute("aria-busy", String(checkingOpenProduction || savingResponse));
    const feedback = $("#feedback");
    feedback.textContent = "";
    feedback.className = "feedback";
    drafts?.load(`${unitKey(unit)}:${exerciseIndex}:${exercise[0]}`);
    $("#previousBtn").disabled = checkingOpenProduction || savingResponse || exerciseIndex === 0;
    $("#nextBtn").disabled =
      checkingOpenProduction || savingResponse || exerciseIndex === exercises.length - 1;
  };

  const renderLesson = (initialExercise = 0) => {
    const unit = currentUnit();
    if (!unit) return;
    const completed = completedFor(unit).length;
    const total = Math.max(1, unit.exercises?.length || 1);
    $("#lessonTitle").textContent = unit.title;
    $(".crumbs .badge").textContent = unit.level;
    $(".crumbs .foundations").textContent = `${completed}/${total} Übungen`;
    $("#canDoGoal").textContent = deriveGoal(unit);
    renderExamples(unit, true);
    $("#mistakeContent").innerHTML = `
      <p>${escapeHtml(unit.commonError || "Prüfe Form, Bedeutung und Satzstellung.")}</p>
      <p><strong>Reparatur:</strong> ${escapeHtml(unit.repairTest || "Korrigiere den Fehler und erkläre die Änderung.")}</p>`;
    $("#pathContent").innerHTML = `
      <ol>
        <li>Rufe die Regel ab: <strong>${escapeHtml(unit.rule)}</strong></li>
        <li>Korrigiere diesen Fehler: „${escapeHtml(unit.commonError || unit.repairTest || "")}“</li>
        <li>Sprich den korrigierten Satz laut.</li>
        <li>Verwende ${escapeHtml(unit.title)} danach in einem eigenen, wahren Satz.</li>
      </ol>`;
    const extraModel =
      (unit.examples || [])[1] || (unit.examples || [])[0] || unit.rule;
    $("#resourcesContent").innerHTML = `
      <p><strong>Zusätzliche freie Übung; das Beispiel dient nur als Inspiration:</strong></p>
      <ol>
        <li>Schreibe einen anderen, eigenen Satz zum Ziel: „${escapeHtml(extraModel)}“</li>
        <li>Verwandle deinen Satz in eine Verneinung.</li>
        <li>Verwandle deinen Satz in eine Frage.</li>
      </ol>
      <p>Oben im Abrufbereich stehen dir außerdem ${(unit.exercises || []).length || 1} geführte Aufgaben zu ${escapeHtml(unit.title)} zur Verfügung.</p>`;
    renderRule(unit);
    exerciseIndex = initialExercise;
    renderExercise();
    renderCatalog();
    history.replaceState(
      null,
      "",
      `${location.pathname}?topic=${encodeURIComponent(unit.title)}${dailyContext ? `&from=daily&activity=${dailyContext.activity}&level=${encodeURIComponent(dailyContext.level)}&return=${encodeURIComponent(dailyContext.returnTo)}` : ""}`,
    );
  };

  const renderCatalog = (query = $("#topicSearch")?.value || "") => {
    const list = $("#levelList");
    if (!list) return;
    const needle = normalize(query);
    list.innerHTML = levels
      .map((level) => {
        const levelUnits = units
          .map((unit, index) => ({ unit, index }))
          .filter(({ unit }) => unit.level === level)
          .filter(
            ({ unit }) =>
              !needle ||
              normalize(`${unit.title} ${unit.rule}`).includes(needle),
          );
        if (!levelUnits.length) return "";
        const done = levelUnits.reduce(
          (sum, { unit }) => sum + completedFor(unit).length,
          0,
        );
        const total = levelUnits.reduce(
          (sum, { unit }) => sum + Math.max(1, unit.exercises?.length || 1),
          0,
        );
        const selectedInLevel = levelUnits.some(
          ({ index }) => index === selectedIndex,
        );
        return `
          <details class="level" ${selectedInLevel || needle ? "open" : ""}>
            <summary>
              <span class="level-tag ${level.toLowerCase()}">${level} · GER</span>
              <span>${levelUnits.length} Themen <small class="catalog-progress">${done}/${total} Übungen erledigt</small></span>
            </summary>
            <div class="topic-list">
              ${levelUnits
                .map(({ unit, index }) => {
                  const unitDone = completedFor(unit).length;
                  const unitTotal = Math.max(1, unit.exercises?.length || 1);
                  return `
                    <button class="topic ${index === selectedIndex ? "active" : ""}" type="button" data-index="${index}">
                      <span class="topic-dot"></span>
                      <span>${escapeHtml(unit.title)}</span>
                      <span class="topic-count">${unitDone}/${unitTotal}</span>
                    </button>`;
                })
                .join("")}
            </div>
          </details>`;
      })
      .join("");
    const resultCount = $$(".topic", list).length;
    let resultStatus = $("#topicSearchStatus");
    if (!resultStatus) {
      resultStatus = document.createElement("p");
      resultStatus.id = "topicSearchStatus";
      resultStatus.setAttribute("role", "status");
      $("#topicSearch").closest(".catalog-tools").after(resultStatus);
    }
    resultStatus.textContent = needle
      ? resultCount
        ? `${resultCount} passende Themen`
        : "Keine passenden Themen. Versuche einen anderen Suchbegriff."
      : "";
    $$(".topic", list).forEach((button) => {
      button.addEventListener("click", () => {
        selectedIndex = Number(button.dataset.index);
        renderLesson();
        if (window.innerWidth <= 620)
          $(".content")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  };

  const markDailyComplete = async (unit, stillCurrent) => {
    if (!dailyContext || unit.level !== dailyContext.level ||
      normalize(unit.title) !== normalize(dailyContext.topic)) return;
    try {
      await globalThis.GermanDailySession.update(localStorage, session => ({
        ...session,
        currentActivity: dailyContext.activity,
        completedActivities: [...session.completedActivities, dailyContext.activity],
      }));
      if (stillCurrent()) $("#dailyCompleteDialog")?.showModal();
    } catch {
      notify("Dein Tagesfortschritt konnte nicht gespeichert werden. Exportiere zuerst eine Sicherung.");
    }
  };
  const markExerciseComplete = async (unit) => {
    const key = unitKey(unit),
      item = exerciseIndex,
      submittedText = $("#answerInput").value,
      submittedIntent = $("#intentInput").value;
    const stillCurrent = () =>
      unitKey(currentUnit()) === key &&
      exerciseIndex === item &&
      $("#answerInput").value === submittedText &&
      $("#intentInput").value === submittedIntent;
    const persist = () => {
      const latest = readValidProgress();
      latest[key] = [...new Set([...(latest[key] || []), item])];
      const bytes = JSON.stringify(latest);
      localStorage.setItem(progressKey, bytes);
      if (localStorage.getItem(progressKey) !== bytes)
        throw Error("Progress write not retained");
      progress = latest;
    };
    try {
      if (typeof navigator !== "undefined" && navigator.locks?.request)
        await navigator.locks.request(progressKey, persist);
      else persist();
    } catch {
      if (!stillCurrent()) return null;
      const feedback = $("#feedback");
      feedback.className = "feedback show bad";
      feedback.textContent = localizedMessage({
        Deutsch:
          "Dein Fortschritt konnte nicht gespeichert werden. Lass den Tab offen und exportiere zuerst eine Sicherung.",
        English:
          "Your progress could not be saved. Keep this tab open and export a backup first.",
        فارسی:
          "پیشرفت ذخیره نشد. این زبانه را باز نگه دار و ابتدا فایل پشتیبان بگیر.",
      });
      return null;
    }
    renderCatalog();
    if (!stillCurrent()) return null;
    const completed = completedFor(unit).length;
    $(".crumbs .foundations").textContent =
      String(completed) + "/" + unit.exercises.length + " Übungen";
    if (completed === unit.exercises.length) await markDailyComplete(unit, stillCurrent);
    if (!stillCurrent()) return null;
    return completed;
  };

  const checkAnswer = async () => {
    if (checkingOpenProduction || savingResponse) return;
    const unit = currentUnit();
    if (!unit) return;
    const exercise = unit.exercises?.[exerciseIndex] || [
      unit.recallTest,
      unit.testAnswer,
    ];
    const learnerIntentFa = $("#intentInput").value.trim();
    const answer = $("#answerInput").value.trim();
    const expected = exercise[1] || unit.testAnswer || unit.examples?.[0] || "";
    const metadata = exerciseMetadata(exercise);
    const open = isOpenProduction(exercise);
    const feedback = $("#feedback");
    const copy = activeCopy();

    if (open && !learnerIntentFa) {
      feedback.className = "feedback show bad";
      feedback.innerHTML = renderFeedbackPoints([
        { type: "meaning", message: copy.intentEmpty },
      ]);
      $("#intentInput").focus();
      return;
    }
    if (open && !containsPersian(learnerIntentFa)) {
      feedback.className = "feedback show bad";
      feedback.innerHTML = renderFeedbackPoints([
        { type: "meaning", message: copy.intentPersian },
      ]);
      $("#intentInput").focus();
      return;
    }
    if (
      !/[\p{Letter}\p{Number}]/u.test(answer) ||
      (open && !/\p{Letter}/u.test(answer))
    ) {
      feedback.className = "feedback show bad";
      feedback.innerHTML = renderFeedbackPoints([
        { type: "completeness", message: copy.empty },
      ]);
      $("#answerInput").focus();
      return;
    }

    // Keep the submitted snapshot while waiting for another tab to release
    // the response-history lock. Do not grade an edited or different task.
    const submittedItem = exerciseIndex;
    const submittedLanguage = explanationLanguage;
    const currentSubmission = () =>
      unitKey(currentUnit()) === unitKey(unit) &&
      exerciseIndex === submittedItem &&
      explanationLanguage === submittedLanguage &&
      $("#answerInput").value.trim() === answer &&
      $("#intentInput").value.trim() === learnerIntentFa;
    savingResponse = true;
    // The response append waits for a Web Lock. Keep navigation/check controls
    // visibly busy rather than silently ignoring a learner's second click.
    const savingButton = $("#checkBtn");
    savingButton.disabled = true;
    savingButton.setAttribute("aria-busy", "true");
    $("#previousBtn").disabled = true;
    $("#nextBtn").disabled = true;
    try {
      await saveOpenResponse(
        unit,
        exercise,
        learnerIntentFa,
        answer,
        open ? "submitted-unassessed" : "guided-practice",
      );
    } catch {
      if (currentSubmission()) {
        feedback.className = "feedback show bad";
        feedback.textContent =
          "Deine Antwort konnte nicht gespeichert werden. Lass diesen Tab offen und exportiere eine Sicherung.";
      } else {
        notify("Deine vorherige Antwort konnte nicht gespeichert werden.");
      }
      return;
    } finally {
      savingResponse = false;
      savingButton.disabled = checkingOpenProduction;
      savingButton.setAttribute("aria-busy", String(checkingOpenProduction));
      const currentExercises = currentUnit()?.exercises || [];
      $("#previousBtn").disabled = checkingOpenProduction || exerciseIndex === 0;
      $("#nextBtn").disabled = checkingOpenProduction || exerciseIndex >= currentExercises.length - 1;
    }
    if (!currentSubmission()) return;
    const acceptedAnswers = open
      ? []
      : [
          expected,
          ...(Array.isArray(metadata?.acceptedAnswers)
            ? metadata.acceptedAnswers
            : []),
        ];
    const languageFeedback = answerLanguageFeedback(answer, acceptedAnswers);
    // A short answer keeps the minimum-length reminder. An uncertain but
    // recognisable German construction keeps its local preview only.
    const short = countWords(answer) < 4;
    // The German noun These can be mistaken for the English determiner.
    const germanThesis =
      thesisSubject(answer) ||
      /\b(?:widersprechen|widerspricht|widersprach|widersprachen) (?:die|der|dieser|einer) These[.!?]?$/u.test(
        answer,
      );
    // An isolated word cannot establish fluency or complete a sentence task.
    // Permit only a local spelling preview; otherwise keep the language guard.
    const singleWord =
      /^[A-Za-zÄÖÜäöüß]{3,26}[.!?]?$/u.test(answer.trim()) &&
      (!languageFeedback || languageFeedback.status === "language_uncertain");
    const spellingOnly =
      languageFeedback?.status === "language_uncertain" &&
      answer.length <= 1600 &&
      !/\b(?:the|and|is|are|please|with|we|you|my|he|she|they|from|our|this|that)\b/iu.test(
        answer,
      );
    const uncertainDraft =
      open &&
      languageFeedback &&
      (languageFeedback.status === "language_uncertain" || germanThesis) &&
      (hasGermanStructure(answer) ||
        (short &&
          /^(?:(?:niemand|keiner|keine) (?:kam|ging|blieb|fehlte|sprach|antwortete|erschien|half|gewann|verlor)(?: (?:heute|gestern|damals|mit))?|nicht alle (?:kamen|gingen|blieben|fehlten|sprachen|antworteten|erschienen|halfen))[.!]?$/iu.test(
            answer,
          )));
    // An uncertain, mixed or short draft can still have a bounded usage
    // example. Keep the language gate unless that example is available.
    const usagePreview =
      languageFeedback &&
      !singleWord &&
      answer.length <= 500 &&
      (languageFeedback.status === "language_uncertain" ||
        /\p{Script=Arabic}/u.test(answer));
    if (
      open &&
      learnerIntentFa &&
      (usagePreview ||
        singleWord ||
        spellingOnly ||
        uncertainDraft ||
        (short && !languageFeedback))
    ) {
      const minimum = Math.max(1, metadata?.minimumSentences || 1);
      const preview = window.AutomaticityText.buildCorrectionFeedback({
        language: "de",
        supportLanguage: "fa",
        response: answer,
        intendedMeaningFa: learnerIntentFa,
        openWriting: true,
        verdict: "not_assessed",
        feedback:
          countSentences(answer) < minimum
            ? copy.incomplete(minimum)
            : short
              ? copy.tooShort
              : localizedMessage({
                  Deutsch:
                    "Lokaler Hinweis zum Entwurf. Die Sprache konnte nicht sicher erkannt werden. Die Aufgabe bleibt offen.",
                  English:
                    "Local feedback only. The language is uncertain, so the task is still open.",
                  فارسی:
                    "زبان متن با اطمینان تشخیص داده نشد. راهنمای محلی را بررسی کن. تمرین هنوز کامل نشده است.",
                }),
      });
      const hasHint =
        preview.usageNote ||
        preview.draftHint ||
        preview.spellingChoice ||
        preview.meaningQuestion ||
        preview.meaningIssues?.length ||
        preview.correction;
      if (
        (usagePreview && preview.usageNote) ||
        (singleWord || (spellingOnly && !uncertainDraft)
          ? preview.spellingChoice ||
            (preview.correction &&
              preview.points.some((point) => point.category === "املا"))
          : (uncertainDraft || !languageFeedback) &&
            (hasHint || countWords(answer) >= 3))
      ) {
        if (hasHint) drafts.markAssisted();
        feedback.className = "feedback show";
        feedback.innerHTML =
          window.AutomaticityText.renderCorrectionFeedback(preview);
        return;
      }
    }
    if (languageFeedback) {
      feedback.className =
        languageFeedback.status === "language_uncertain"
          ? "feedback show"
          : "feedback show bad";
      feedback.innerHTML = renderFeedbackPoints(languageFeedback.points);
      return;
    }

    if (open) {
      const minimumSentences = Math.max(1, metadata?.minimumSentences || 1);
      const missingSentences = countSentences(answer) < minimumSentences;
      if (missingSentences || countWords(answer) < 4) {
        feedback.className = "feedback show bad";
        feedback.textContent = missingSentences
          ? copy.incomplete(minimumSentences)
          : copy.tooShort;
        return;
      }

      if (unit.title === "es gibt mit Akkusativ") {
        const localIssue = localEsGibtFeedback(answer);
        if (localIssue) {
          feedback.className = "feedback show bad";
          feedback.innerHTML = `${renderFeedbackPoints(localIssue.points)}${
            localIssue.corrected
              ? `<p><strong>${escapeHtml(copy.corrected)}:</strong> ${escapeHtml(localIssue.corrected)}</p>`
              : ""
          }`;
          return;
        }
      }

      const evaluationContext = {
        unit: unitKey(unit),
        exerciseIndex,
        language: explanationLanguage,
        answer,
        learnerIntentFa,
      };
      checkingOpenProduction = true;
      const checkButton = $("#checkBtn");
      checkButton.disabled = true;
      checkButton.setAttribute("aria-busy", "true");
      checkButton.textContent = copy.checking;
      $("#previousBtn").disabled = true;
      $("#nextBtn").disabled = true;
      const result = await requestOpenProductionEvaluation(
        unit,
        exercise,
        learnerIntentFa,
        answer,
      );
      checkingOpenProduction = false;
      if (
        unitKey(currentUnit()) !== evaluationContext.unit ||
        exerciseIndex !== evaluationContext.exerciseIndex ||
        explanationLanguage !== evaluationContext.language ||
        $("#answerInput").value.trim() !== evaluationContext.answer ||
        $("#intentInput").value.trim() !== evaluationContext.learnerIntentFa
      ) {
        renderExercise();
        return;
      }
      checkButton.disabled = false;
      checkButton.setAttribute("aria-busy", "false");
      checkButton.textContent = copy.evaluate;
      $("#previousBtn").disabled = exerciseIndex === 0;
      $("#nextBtn").disabled = exerciseIndex === unit.exercises.length - 1;

      drafts.markAssisted();
      const completed = await markExerciseComplete(unit);
      if (completed === null) return;
      feedback.className = "feedback show";
      feedback.innerHTML = window.languageGrammarTutor.render(
        tutorContext(unit, exercise, learnerIntentFa, answer),
        result,
      );
      window.languageGrammarTutor.offer(
        feedback,
        tutorContext(unit, exercise, learnerIntentFa, answer),
      );
      if (result.ok) {
        const source = document.createElement("small");
        source.textContent = result.source;
        feedback.append(source);
      }
      notify(`${completed}/${unit.exercises.length}`);
      return;
    }

    const recitation = isRecitationExercise(unit, exercise);
    const check = recitation
      ? null
      : closedAnswerCheck(exercise, acceptedAnswers, answer);
    const correct = recitation
      ? answer.trim().length > 0
      : check.verdict === "pass";
    feedback.className = `feedback show ${correct ? "good" : "bad"}`;
    if (recitation) {
      drafts.markAssisted();
      if (!correct) {
        feedback.innerHTML = `Schreibe zuerst deine eigene Erklärung, bevor du vergleichst.`;
        return;
      }
      feedback.innerHTML = `<strong>Die Regel zum Vergleich:</strong> ${escapeHtml(expected)}<br><span>Es gibt hier keine einzig richtige Formulierung – vergleiche nur Bedeutung und Vollständigkeit.</span>`;
    } else if (!correct) {
      drafts.markAssisted();
      // A reviewed wrong form (such as one from the learner's error notebook)
      // gets its own explanation instead of a generic local check.
      const rejectedExplanation =
        check.reason === "rejected"
          ? exercise[2]?.rejectedAnswers?.find(
              (row) => normalizeAnswer(row.answer) === normalizeAnswer(answer),
            )?.explanation
          : "";
      const localIssue = rejectedExplanation
        ? null
        : localClosedFeedback(answer, expected);
      // Only a certain error is called wrong and enters the error patterns.
      const wrong = Boolean(localIssue) || check.verdict === "needs_repair";
      feedback.className = `feedback show${wrong ? " bad" : ""}`;
      const points = localIssue?.points || [
        {
          type: wrong ? "target_grammar" : "check",
          message:
            copy.closedVerdict[check.reason] || copy.closedVerdict.unmatched,
        },
        ...(rejectedExplanation
          ? [{ type: "target_grammar", message: rejectedExplanation }]
          : []),
      ];
      const repairFeedback = `<strong>${escapeHtml(copy.feedbackTitle)}</strong>${points.some((point) => point.html) ? renderFeedbackHtml(points) : renderFeedbackPoints(points)}${
        localIssue ? "" : markedAnswerHtml(answer, check.spans)
      }<p>${escapeHtml(copy.repairPrompt)}</p>`;
      const reportMarkup = window.languageGrammarTutor.render({
        language: "de",
        topic: unit.title,
        rule: unit.rule,
        response: answer,
        intendedMeaningFa: learnerIntentFa,
        correction: localIssue?.corrected || expected,
        points: localIssue?.points
          ?.filter((point) => point.message)
          .map((point) => ({
            category: localizedIssueLabel(point.type),
            original: answer,
            corrected: localIssue.corrected || expected,
            explanation: point.message,
          })),
        verdict: wrong ? "needs_repair" : "not_assessed",
        feedback:
          localIssue?.points?.map((point) => point.message).join(" ") ||
          rejectedExplanation ||
          "",
      });
      feedback.innerHTML =
        reportMarkup +
        '<button id="showModelBtn" type="button">' +
        escapeHtml(copy.showModel) +
        "</button>";
      // Keep the learner's editable response and immutable saved attempt. The
      // existing check button evaluates every repair with the same answer set.
      const repairUnit = unitKey(unit),
        repairExercise = exerciseIndex;
      $("#showModelBtn")?.addEventListener("click", () => {
        if (
          unitKey(currentUnit()) !== repairUnit ||
          exerciseIndex !== repairExercise
        )
          return;
        drafts.markAssisted();
        feedback.innerHTML = `${reportMarkup}<p><strong>${escapeHtml(localizedIssueLabel("expected"))}:</strong> <span lang="de">${escapeHtml(expected)}</span></p><p>${escapeHtml(copy.assistedPractice)}</p>`;
      });
      if (wrong) {
        try {
          await recordGrammarError(
            unit,
            exercise,
            answer,
            localIssue?.points?.[0]?.type ||
              (check.reason === "case" || check.reason === "punctuation"
                ? "spelling"
                : "target_grammar"),
            localIssue?.corrected || expected,
          );
        } catch {
          notify(localizedMessage({
            Deutsch: "Das Fehlerheft konnte nicht gespeichert werden. Exportiere zuerst eine Sicherung.",
            English: "The error notebook could not be saved. Export a backup first.",
            فارسی: "دفتر خطا ذخیره نشد. ابتدا یک نسخهٔ پشتیبان بگیر.",
          }));
        }
      }
      return;
    }
    const completed = await markExerciseComplete(unit);
    if (completed === null) return;
    if (!recitation) {
      const usedAlternative =
        normalizeAnswer(answer) !== normalizeAnswer(expected);
      const correctRulePoints =
        unit.title === "es gibt mit Akkusativ"
          ? [
              {
                type: "case",
                message: localizedMessage({
                  Deutsch: "In meiner Straße: fester Ort → in + Dativ.",
                  English: "In meiner Straße: fixed location → in + dative.",
                  فارسی: "In meiner Straße: مکان ثابت → in + Dativ.",
                }),
              },
              {
                type: "target_grammar",
                message: localizedMessage({
                  Deutsch: "Einen Supermarkt: es gibt verlangt den Akkusativ.",
                  English: "Einen Supermarkt: es gibt requires the accusative.",
                  فارسی:
                    "Einen Supermarkt: پس از es gibt حالت Akkusativ می‌آید.",
                }),
              },
            ]
          : [];
      feedback.innerHTML = `<strong>${escapeHtml(copy.correct)}</strong>${
        usedAlternative
          ? renderFeedbackPoints([
              { type: "meaning", message: copy.acceptedAlternative },
            ])
          : ""
      }${renderFeedbackPoints(correctRulePoints)}
      ${drafts.assisted ? `<p>${escapeHtml(copy.assistedPractice)}</p>` : ""}
      <span>${completed}/${unit.exercises.length}</span>`;
    }
  };

  const speak = (text, language = explanationLanguage) => {
    if (!("speechSynthesis" in window)) {
      notify("Vorlesen wird in diesem Browser nicht unterstützt.");
      return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      language === "English"
        ? "en-US"
        : language === "فارسی"
          ? "fa-IR"
          : "de-DE";
    speechSynthesis.speak(utterance);
  };

  const languageGuides = {
    Deutsch: {
      dir: "ltr",
      html: "<strong>So arbeitest du:</strong> Bei einer Übersetzungsaufgabe gibt die App den persischen Ausgangssatz vor; du schreibst nur die deutsche Fassung. Nur bei freien Aufgaben formulierst du zuerst deine eigene Bedeutung auf Persisch. Fehler erscheinen einzeln als Stichpunkte. Ohne freigegebene, verbundene KI zeigt die App einen ehrlichen Selbstcheck statt einer vorgetäuschten Korrektur.",
    },
    English: {
      dir: "ltr",
      html: "<strong>How to work:</strong> In a translation task, the app provides the Persian source sentence and you write only the German version. Only open tasks ask you to define your own meaning in Persian first. Errors are separated into bullet points. Without approved, connected AI, the app provides an honest self-check instead of pretending to correct every response.",
    },
    فارسی: {
      dir: "rtl",
      html: "<strong>روش انجام تمرین:</strong> در تمرین ترجمه، اپ جملهٔ فارسی را می‌دهد و تو فقط ترجمهٔ آلمانی را می‌نویسی. فقط در تمرین باز، ابتدا معنیِ انتخابی خودت را به فارسی مشخص می‌کنی. هر خطا در یک بولت جدا توضیح داده می‌شود. بدون هوش مصنوعیِ متصل و مجاز، اپ به‌جای تصحیح ساختگی یک خودارزیابی صادقانه نشان می‌دهد.",
    },
  };

  const setupLearningControls = () => {
    const selectedTime =
      localStorage.getItem("deutsch-automaticity:study-time") || "15";
    const selectedLanguage =
      localStorage.getItem("deutsch-automaticity:explanation-language") ||
      "فارسی"; // R77: Persian guidance until the learner chooses otherwise
    const renderTime = (value) => {
      $("#timeSummary").textContent = `${value} Minuten`;
      $("#timeChoices").innerHTML = [10, 15, 20, 25, 30, 40, 50, 60]
        .map(
          (time) =>
            `<button type="button" class="learning-choice ${String(time) === String(value) ? "active" : ""}" data-time="${time}">${time} Min.</button>`,
        )
        .join("");
      $$("[data-time]").forEach((button) =>
        button.addEventListener("click", () => {
          localStorage.setItem(
            "deutsch-automaticity:study-time",
            button.dataset.time,
          );
          renderTime(button.dataset.time);
        }),
      );
    };
    const renderLanguage = (value) => {
      explanationLanguage = languageGuides[value] ? value : "Deutsch";
      const guide = languageGuides[explanationLanguage];
      $("#languageSummary").textContent = explanationLanguage;
      $("#honovrGuide").dir = guide.dir;
      $("#honovrGuide").lang = instructionLanguage();
      $("#honovrGuide").innerHTML = guide.html;
      $("#languageChoices").innerHTML = Object.keys(languageGuides)
        .map(
          (language) =>
            `<button type="button" class="learning-choice ${language === explanationLanguage ? "active" : ""}" data-language="${language}">${language}</button>`,
        )
        .join("");
      $$("[data-language]").forEach((button) =>
        button.addEventListener("click", () => {
          localStorage.setItem(
            "deutsch-automaticity:explanation-language",
            button.dataset.language,
          );
          renderLanguage(button.dataset.language);
          renderExercise();
        }),
      );
    };
    renderTime(selectedTime);
    renderLanguage(selectedLanguage);
  };

  const setup = () => {
    if (!units.length) {
      $("#levelList").innerHTML =
        '<p role="alert">Der vollständige Grammatikkatalog konnte nicht geladen werden.</p>';
      $("#unitCount").textContent = "0";
      return;
    }

    $("#unitCount").textContent = String(units.length);
    const requestedTopic = dailyContext?.topic || params.get("topic") || "";
    const requestedIndex = units.findIndex(
      (unit) => normalize(unit.title) === normalize(requestedTopic),
    );
    const requestedLevelIndex = units.findIndex(
      (unit) => unit.level === (dailyContext?.level || params.get("level")),
    );
    selectedIndex =
      requestedIndex >= 0
        ? requestedIndex
        : requestedLevelIndex >= 0
          ? requestedLevelIndex
          : 0;

    if (
      !dailyContext &&
      !requestedTopic &&
      /^\d{1,4}$/u.test(params.get("unit") || "") &&
      /^\d{1,3}$/u.test(params.get("exercise") || "")
    ) {
      const index = Number(params.get("unit")),
        item = Number(params.get("exercise"));
      if (units[index]?.exercises?.[item]) {
        selectedIndex = index;
        exerciseIndex = item;
      }
    }

    window.createLanguageDrawer($("#sidebar"), $("#menuBtn"), $("#scrim"));
    // The displayed verdict applies only to the exact submitted text.
    const clearEditedFeedback = () => {
      const feedback = $("#feedback");
      feedback.className = "feedback";
      feedback.textContent = "";
    };
    $("#answerInput").addEventListener("input", clearEditedFeedback);
    $("#intentInput").addEventListener("input", clearEditedFeedback);
    drafts = window.createGrammarDrafts({
      onChange: clearEditedFeedback,
      onConflict: () =>
        notify(
          "Ein Entwurf wurde gleichzeitig in einem anderen Tab bearbeitet. Die lokale Eingabe bleibt erhalten.",
        ),
      language: "de",
      answer: $("#answerInput"),
      intent: $("#intentInput"),
      onError: () => {
        const feedback = $("#feedback");
        feedback.className = "feedback show bad";
        feedback.textContent =
          "Dein Entwurf konnte nicht gespeichert oder wiederhergestellt werden. Lass diesen Tab offen und exportiere eine Sicherung.";
      },
    });
    $$("#ruleReference, .accordion-list details").forEach((panel) =>
      panel.addEventListener("toggle", () => {
        if (panel.open) drafts.markAssisted();
      }),
    );
    $("#topicSearch")?.addEventListener("input", (event) =>
      renderCatalog(event.target.value),
    );
    $("#checkBtn")?.addEventListener("click", checkAnswer);
    $("#answerInput")?.addEventListener(
      "keydown",
      (event) => event.key === "Enter" && checkAnswer(),
    );
    $("#previousBtn")?.addEventListener("click", () => {
      exerciseIndex -= 1;
      renderExercise();
    });
    $("#nextBtn")?.addEventListener("click", () => {
      exerciseIndex += 1;
      renderExercise();
    });
    $("#hintBtn")?.addEventListener("click", () => {
      drafts.markAssisted();
      const unit = currentUnit();
      const exercise = unit?.exercises?.[exerciseIndex];
      const hint = localizedExerciseText(
        exercise,
        "hint",
        unit?.explanation?.memoryTip || unit?.rule || "Prüfe das Lernziel.",
      );
      const feedback = $("#feedback");
      feedback.className = "feedback show";
      window.languageWriting.render(feedback, hint, instructionLanguage());
      notify(hint);
    });
    $("#audioBtn")?.addEventListener("click", () =>
      speak($("#exercisePrompt").textContent),
    );
    $("[data-action='use-today']")?.addEventListener("click", () => {
      const unit = currentUnit();
      try {
        saveTodayChoice(unit);
      } catch {
        notify(
          "Das gewählte Thema konnte nicht sicher gespeichert werden. Bitte sichere deine Daten und versuche es erneut.",
        );
        return;
      }
      location.href = `/heute?from=grammar&level=${encodeURIComponent(unit.level)}&topic=${encodeURIComponent(unit.title)}`;
    });
    $("[data-action='help']")?.addEventListener("click", () =>
      notify(
        "Wähle links ein Niveau und ein Thema. Bearbeite danach die Aufgaben der Reihe nach.",
      ),
    );
    $("[data-action='install']")?.addEventListener("click", () =>
      location.assign("/support"),
    );

    const rulerButton = $("#rulerBtn");
    const ruler = $("#readingRuler");
    rulerButton?.addEventListener("click", () => {
      const active = !document.body.classList.contains("ruler-active");
      document.body.classList.toggle("ruler-active", active);
      rulerButton.setAttribute("aria-pressed", String(active));
      ruler?.setAttribute("aria-hidden", String(!active));
    });
    document.addEventListener("pointermove", (event) => {
      if (document.body.classList.contains("ruler-active") && ruler)
        ruler.style.top = `${event.clientY - 18}px`;
    });

    $("#dailyReturnBtn")?.addEventListener("click", () => {
      location.href = dailyContext?.returnTo || "/heute";
    });
    $("#dailyRepeatBtn")?.addEventListener("click", () => {
      $("#dailyCompleteDialog")?.close();
      exerciseIndex = 0;
      renderExercise();
    });
    $("#dailyMistakesBtn")?.addEventListener("click", () => {
      location.href = "/fehler";
    });

    setupLearningControls();
    renderLesson(exerciseIndex);
    window.addEventListener("storage", (event) => {
      if (event.key !== progressKey && event.key !== null) return;
      try {
        progress = readValidProgress();
        renderCatalog();
        const unit = currentUnit();
        if (unit)
          $(".crumbs .foundations").textContent =
            String(completedFor(unit).length) +
            "/" +
            unit.exercises.length +
            " Übungen";
      } catch {
        /* Preserve unreadable bytes; do not overwrite. */
      }
    });
    document.documentElement.dataset.startupContent = "ready";
    window.dispatchEvent(new Event("language-workspace-ready"));
  };

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  else setup();
})();
