/* Shared, explicitly requested writing feedback for the two Grammar Labs. */
(() => {
  const preference = (language) => {
    const sources =
      language === "de"
        ? [
            [
              "study-suite:learner-profile:v1",
              (v) => v?.privacy?.allowOnlineAI,
            ],
            ["GrammarAutomaticityV11_de", (v) => v?.learner?.allowOnlineAI],
          ]
        : [
            [
              "study-suite:learner-profile:v1",
              (v) => v?.privacy?.allowOnlineAI,
            ],
            ["grammar-automaticity:v27", (v) => v?.settings?.onlineFeedback],
          ];
    try {
      let found = false;
      for (const [key, select] of sources) {
        const raw = localStorage.getItem(key);
        if (raw === null) continue;
        const value = select(JSON.parse(raw));
        if (value === false) return { allowed: false };
        if (value === true) found = true;
      }
      if (!found && language === "en") {
        const old = localStorage.getItem("GrammarAutomaticityV11_en");
        if (old && JSON.parse(old)?.learner?.allowOnlineAI === false)
          return { allowed: false };
      }
      return { allowed: true };
    } catch {
      return { allowed: false, reason: "preferences_unreadable" };
    }
  };
  const supportNames = { en: "English", de: "Deutsch", fa: "فارسی" };
  function supportFor(context) {
    const code = (value) =>
      Object.keys(supportNames).find(
        (key) => key === value || supportNames[key] === value,
      );
    const selected =
      code(context.supportLanguage) ||
      code(
        window.document?.querySelector?.("[data-support-language-select]")
          ?.value,
      );
    if (selected) return selected;
    try {
      return (
        code(
          localStorage.getItem(
            context.language === "de"
              ? "deutsch-automaticity:explanation-language"
              : "english-explanation-language",
          ),
        ) || "fa"
      );
    } catch {
      return "fa";
    }
  }
  const translations = {
    en: {
      offline:
        "Checked on this device for free. The full meaning and independent mastery have not been verified.",
      personal_required:
        "Your personal connection is missing or expired. Reconnect in settings.",
      session_limit:
        "You have used all three requests for this session. You can keep practising offline.",
      desktop_upgrade_required:
        "Update the desktop app to use English feedback.",
      rate_limited: "Too many requests. Try again later.",
      disabled: "Online feedback is disabled in your privacy settings.",
      preferences_unreadable:
        "Could not read your privacy settings. Your answer was not sent.",
      missing_configuration:
        "Online feedback is not configured. You can keep practising offline.",
      provider_disconnected:
        "The service is disconnected. Check your connection and try again.",
      timeout: "The service took too long to reply. Your draft is still here.",
      access_denied: "Check your personal API key and model access.",
      invalid_response:
        "The reply could not be verified. Your answer has not been graded.",
      unavailable: "The service is unavailable. Your draft is still here.",
      advisory:
        "AI feedback is for practice. It does not change your score or establish mastery.",
      example: "Persian example",
      negation:
        "Check the negatives in the condition and result separately. What happens in each version if the condition is met?",
      condition:
        "Read the condition and result separately. Check that the time and outcome express your meaning.",
      request: "Who is asking, and who should act in each version?",
    },
    de: {
      offline:
        "Kostenlos auf diesem Gerät geprüft. Die vollständige Bedeutung und die selbstständige Beherrschung wurden nicht bestätigt.",
      personal_required:
        "Deine persönliche Verbindung fehlt oder ist abgelaufen. Stelle sie in den Einstellungen wieder her.",
      session_limit:
        "Alle drei Anfragen dieser Sitzung sind verbraucht. Du kannst offline weiterüben.",
      desktop_upgrade_required:
        "Aktualisiere die Desktop-App, um englisches Feedback zu erhalten.",
      rate_limited: "Zu viele Anfragen. Versuche es später erneut.",
      disabled:
        "Online-Feedback ist in deinen Datenschutzeinstellungen deaktiviert.",
      preferences_unreadable:
        "Deine Datenschutzeinstellungen konnten nicht gelesen werden. Die Antwort wurde nicht gesendet.",
      missing_configuration:
        "Online-Feedback ist nicht eingerichtet. Du kannst offline weiterüben.",
      provider_disconnected:
        "Keine Verbindung zum Dienst. Prüfe deine Verbindung und versuche es erneut.",
      timeout: "Die Antwort hat zu lange gedauert. Dein Entwurf ist noch da.",
      access_denied:
        "Prüfe deinen persönlichen API-Schlüssel und den Modellzugriff.",
      invalid_response:
        "Die Rückmeldung konnte nicht überprüft werden. Deine Antwort wurde nicht bewertet.",
      unavailable: "Der Dienst ist nicht verfügbar. Dein Entwurf ist noch da.",
      advisory:
        "KI-Feedback dient zum Üben. Es ändert deine Punktzahl nicht und ist kein Nachweis.",
      example: "Persisches Beispiel",
      negation:
        "Prüfe die Verneinung in Bedingung und Folge getrennt. Was passiert in beiden Texten, wenn die Bedingung erfüllt ist?",
      condition:
        "Lies Bedingung und Folge getrennt. Passen Zeit und Ergebnis zu deiner Aussage?",
      request: "Wer bittet in beiden Texten um etwas und wer soll handeln?",
    },
  };
  const messages = {
    offline:
      "بررسی روی دستگاه انجام شد. معنی کامل جمله تأیید نشده است. این بررسی هزینهٔ API ندارد و نمرهٔ تأییدشدهٔ تسلط نیست.",
    personal_required:
      "اتصال شخصی فعال نیست یا نوبت قبلی تمام شده است. دوباره از تنظیمات وصل شو.",
    session_limit:
      "سقف سه درخواست این نوبت تمام شده است. تمرین آفلاین ادامه دارد.",
    desktop_upgrade_required:
      "نسخهٔ نصب‌شده هنوز بازخورد انگلیسیِ این بخش را پشتیبانی نمی‌کند. از نسخهٔ وبِ به‌روز استفاده کن؛ جمله‌ات به ارزیاب آلمانی فرستاده نشد.",
    rate_limited:
      "درخواست به سقف مصرف یا اعتبار حساب رسید. قبل از تکرار، وضعیت حسابت را بررسی کن.",
    disabled:
      "استفاده از هوش مصنوعی آنلاین را در تنظیمات خاموش کرده‌ای. پاسخ ذخیره شد؛ برای بازخورد آنلاین می‌توانی آن را روشن کنی.",
    preferences_unreadable:
      "انتخاب ذخیره‌شدهٔ هوش مصنوعی خوانده نشد؛ برای حفظ انتخابت، متن ارسال نشد. تنظیمات را بررسی کن.",
    missing_configuration:
      "اتصال هوش مصنوعی روی سرور تنظیم نشده است. پاسخ ذخیره شد؛ مدیر اپ باید اتصال را تکمیل کند.",
    provider_disconnected:
      "سرویس هوش مصنوعی هنوز به ارائه‌دهنده متصل نیست. پاسخ ذخیره شد؛ پس از برقراری اتصال دوباره بررسی کن.",
    timeout:
      "سرویس هوش مصنوعی به‌موقع پاسخ نداد. متن خودت محفوظ است؛ دوباره بررسی کن.",
    access_denied:
      "کلید یا دسترسی حساب به مدل پذیرفته نشد. کلید و دسترسی مدل را بررسی کن.",
    invalid_response:
      "پاسخ قابل‌استفاده‌ای از هوش مصنوعی دریافت نشد. جمله‌ات درست یا غلط اعلام نشد؛ دوباره بررسی کن.",
    unavailable:
      "سرویس هوش مصنوعی در دسترس نیست. متن خودت محفوظ است؛ پس از اتصال دوباره بررسی کن.",
  };

  function localSuggestion(context) {
    return window.AutomaticityText?.buildCorrectionFeedback({
      language: context.language,
      response: context.response,
      openWriting: true,
      verdict: "not_assessed",
    })?.correction;
  }
  function parseEvaluation(text, context) {
    try {
      const clean = String(text || "")
        .trim()
        .replace(/^```(?:json)?\s*/u, "")
        .replace(/\s*```$/u, "");
      const value = JSON.parse(clean);
      if (
        !value ||
        !["correct", "needs_revision"].includes(value.verdict) ||
        typeof value.targetUsed !== "boolean" ||
        typeof value.complete !== "boolean" ||
        !Array.isArray(value.feedbackPoints) ||
        !value.feedbackPoints.length ||
        !Array.isArray(value.issueTypes)
      )
        return null;
      if (
        value.feedbackPoints.some(
          (p) =>
            !p || typeof p.message !== "string" || typeof p.type !== "string",
        )
      )
        return null;
      if (
        value.errors !== undefined &&
        (!Array.isArray(value.errors) ||
          value.errors.length > 12 ||
          value.errors.some(
            (row) =>
              !row ||
              ["category", "original", "correction", "explanation"].some(
                (key) => typeof row[key] !== "string",
              ) ||
              (row.kind !== undefined &&
                !["error", "style"].includes(row.kind)),
          ))
      )
        return null;
      if (
        value.grammarRule !== undefined &&
        (value.grammarRule === null ||
          typeof value.grammarRule !== "object" ||
          typeof value.grammarRule.title !== "string" ||
          typeof value.grammarRule.explanation !== "string" ||
          !Array.isArray(value.grammarRule.examples) ||
          value.grammarRule.examples.some((line) => typeof line !== "string"))
      )
        return null;
      if (
        value.reminders !== undefined &&
        (!Array.isArray(value.reminders) ||
          value.reminders.some((line) => typeof line !== "string"))
      )
        return null;
      if (
        value.nextExercise !== undefined &&
        (value.nextExercise === null ||
          typeof value.nextExercise !== "object" ||
          typeof value.nextExercise.prompt !== "string" ||
          typeof value.nextExercise.translationFa !== "string" ||
          typeof value.nextExercise.meaningExampleFa !== "string")
      )
        return null;
      if (
        ["correctedSentence", "correctedGerman", "translationFa"].some(
          (key) => value[key] !== undefined && typeof value[key] !== "string",
        )
      )
        return null;
      if (
        value.verdict === "correct" &&
        (!value.complete ||
          !value.targetUsed ||
          value.issueTypes.length > 0 ||
          (value.errors || []).some((e) => e.kind !== "style"))
      )
        return null;
      // Check both the revision and its error rows. An older client without
      // a graph guard must not trust the provider's proposed rewrite.
      const normalize = (text) =>
        text.normalize("NFC").trim().replace(/\s+/gu, " ");
      const submitted = normalize(context.response);
      const revised = value.correctedSentence || value.correctedGerman;
      if (
        (value.correctedSentence &&
          value.correctedGerman &&
          normalize(value.correctedSentence) !==
            normalize(value.correctedGerman)) ||
        !window.AutomaticityText?.compatibleTutorEdits?.(
          context.response,
          revised,
          value.errors || [],
          context.language,
          value.verdict === "correct",
        )
      )
        return null;
      if (
        context.language === "en" &&
        value.correctedGerman &&
        !value.correctedSentence
      )
        return null;
      if (
        value.verdict === "correct" &&
        ((revised &&
          normalize(revised) !== submitted &&
          !value.errors?.some((row) => row.kind === "style")) ||
          localSuggestion(context))
      )
        return null;
      return value;
    } catch {
      return null;
    }
  }
  async function request(context, personal = false, current = () => true) {
    const support = supportFor(context);
    const failed = (reason) => {
      const key = Object.hasOwn(messages, reason) ? reason : "unavailable";
      return {
        ok: false,
        reason: key,
        message: translations[support]?.[key] || messages[key],
      };
    };
    if (!personal) return failed("offline");
    const choice = preference(context.language);
    if (!choice.allowed) return failed(choice.reason || "disabled");
    const body = {
      topic: context.topic,
      content: JSON.stringify({
        target: context.topic,
        rule: context.rule,
        task: context.prompt,
      }),
      learnerIntentFa: context.intendedMeaningFa || "",
      learnerInput: context.response,
      language: supportNames[support],
      targetLanguage: context.language,
      purpose: "grammar-evaluation",
      consent: true,
    };
    try {
      const client = window.AutomaticityText?.personalAI;
      if (!client) return failed("personal_required");
      const payload = await client.review(
        body,
        () => current() && preference(context.language).allowed,
      );
      if (payload?.reason) return failed(payload.reason);
      const evaluation = parseEvaluation(payload?.text, context);
      return evaluation
        ? {
            ok: true,
            evaluation,
            source: `${payload.providerLabel || "AI"} · ${payload.model || "connected"}`,
          }
        : failed("invalid_response");
    } catch (error) {
      return failed(
        ["TimeoutError", "AbortError"].includes(error?.name)
          ? "timeout"
          : "unavailable",
      );
    }
  }
  // Prompts for self-review only. Different surface forms do not prove a semantic error.
  function meaningCue(context, copy) {
    const intent = context.intendedMeaningFa || "";
    const response = context.response || "";
    if (!intent || !response) return "";
    if (/اگر|مگر|به شرط/u.test(intent)) {
      if (
        /\b(?:not|never|no|nicht|nie|kein(?:e|en|em|er|es)?)\b|n['’]t\b/iu.test(
          response,
        ) ||
        /نمی|نیست|ندار|نخواه/u.test(intent)
      )
        return (
          copy?.negation ||
          "نفی را در شرط و نتیجه جداگانه بررسی کن. اگر شرط برقرار شود، طبق هر دو متن چه اتفاقی می‌افتد؟"
        );
      return (
        copy?.condition ||
        "شرط و نتیجه را جدا بخوان. زمان و نتیجهٔ هر دو بخش باید منظورت را برساند."
      );
    }
    if (/از .{1,40} خواست|درخواست کرد|به .{1,40} گفت/u.test(intent))
      return (
        copy?.request ||
        "در هر دو متن، چه کسی درخواست می‌کند و چه کسی باید کار را انجام دهد؟"
      );
    return "";
  }
  function render(context, result) {
    const supportLanguage = supportFor(context);
    const copy = translations[supportLanguage];
    const core = window.AutomaticityText;
    const evaluation = result?.ok ? result.evaluation : null;
    const rule = evaluation?.grammarRule;
    const next = evaluation?.nextExercise;
    const feedback = core.buildCorrectionFeedback({
      language: context.language,
      openWriting:
        !evaluation &&
        !context.verdict &&
        !!context.prompt &&
        !context.correction,
      supportLanguage,
      response: context.response,
      intendedMeaningFa: context.intendedMeaningFa,
      translationFa: evaluation?.translationFa,
      correction:
        evaluation?.correctedSentence ||
        evaluation?.correctedGerman ||
        context.correction,
      ...(evaluation ? { source: "ai" } : {}),
      verdict: context.verdict || "not_assessed",
      topic: context.topic,
      feedback: result?.ok
        ? [
            copy?.advisory ||
              "بازخورد هوش مصنوعی برای تمرین است و نمره یا گواه تسلط نیست.",
            ...(evaluation?.verdict === "correct"
              ? evaluation.feedbackPoints.map((point) => point.message)
              : []),
          ]
            .filter(Boolean)
            .join(" ")
        : result?.reason === "offline"
          ? result.message
          : result?.message || context.feedback,
      rule:
        typeof rule === "string"
          ? rule
          : rule
            ? [rule.title, rule.explanation, ...(rule.examples || [])]
                .filter(Boolean)
                .join("\n")
            : context.rule,
      points:
        evaluation?.errors?.map((row) => ({
          category: row.category,
          original: row.original,
          corrected: row.correction,
          explanation: row.explanation,
          kind: row.kind,
        })) ||
        (evaluation?.verdict === "needs_revision"
          ? evaluation.feedbackPoints.map((point) => ({
              category: point.type,
              original: context.response,
              corrected:
                evaluation.correctedSentence ||
                evaluation.correctedGerman ||
                "",
              explanation: point.message,
            }))
          : context.points),
      reminders: evaluation?.reminders,
      nextExercise: next
        ? [
            next.prompt,
            next.translationFa,
            next.meaningExampleFa
              ? `${copy?.example || "مثال فارسی برای راهنمایی"}: «${next.meaningExampleFa}»`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : undefined,
    });
    const cue =
      result?.reason === "offline" &&
      !feedback.meaningIssues?.length &&
      !feedback.meaningQuestion
        ? meaningCue(context, copy)
        : "";
    return core.renderCorrectionFeedback(
      cue
        ? {
            ...feedback,
            feedback: [feedback.feedback, cue].filter(Boolean).join(" "),
          }
        : feedback,
    );
  }
  function offer(container, context) {
    if (
      !container?.append ||
      typeof document === "undefined" ||
      !document.createElement ||
      !container.isConnected
    )
      return;
    const client = window.AutomaticityText?.personalAI;
    const settings =
      context.language === "de"
        ? "/einstellungen#personal-ai"
        : "/settings#personal-ai";
    const area = document.createElement("section");
    const language = supportFor(context);
    const say = (en, de, fa) => ({ en, de, fa })[language];
    area.dir = language === "fa" ? "rtl" : "ltr";
    area.lang = language;
    area.style.cssText =
      "margin:1rem 0;padding:1rem;background:#fff;border:1px solid #9abbb5;border-radius:14px;text-align:start;overflow-wrap:anywhere";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    area.append(status);
    const link = document.createElement("a");
    link.href = settings;
    link.textContent = say(
      "Offline settings and personal API key",
      "Offline-Einstellungen und persönlicher API-Schlüssel",
      "تنظیمات آفلاین و کلید شخصی",
    );
    link.style.cssText =
      "display:block;color:#075b54;text-decoration:underline;padding:.6rem 0";
    const session = client?.info();
    const available = session && preference(context.language).allowed;
    if (available && session.remaining > 0) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary-btn";
      button.dataset.personalCheck = "";
      button.textContent = say(
        "Check with my key (paid)",
        "Mit meinem Schlüssel prüfen (kostenpflichtig)",
        "بررسی با کلید من (پولی)",
      );
      button.style.cssText =
        "background:#075e56;color:white;min-height:48px;max-width:100%;height:auto;white-space:normal";
      const current = () =>
        area.isConnected &&
        document.querySelector("#answerInput")?.value.trim() ===
          context.response.trim() &&
        document.querySelector("#intentInput")?.value.trim() ===
          context.intendedMeaningFa?.trim();
      status.textContent = say(
        `Optional. Requests remaining: ${session.remaining}. Your answer, Persian meaning and lesson topic will be sent to OpenAI.`,
        `Optional. Verbleibende Anfragen: ${session.remaining}. Deine Antwort, die persische Bedeutung und das Thema werden an OpenAI gesendet.`,
        "اختیاری • تا " +
          session.remaining.toLocaleString("fa-IR") +
          " درخواست در این نوبت. متن پاسخ، منظور فارسی و موضوع درس برای OpenAI ارسال می‌شود.",
      );
      button.addEventListener("click", async () => {
        if (button.disabled) return;
        if (!current()) {
          status.textContent = say(
            "Your text changed. Run the regular check again.",
            "Dein Text hat sich geändert. Prüfe ihn erneut.",
            "متن عوض شده است. دوباره بررسی عادی را بزن.",
          );
          return;
        }
        if (
          !window.confirm(
            say(
              "Send your text, Persian meaning and lesson topic to OpenAI for one review with GPT-6.2 Sol? Your API account will be charged.",
              "Text, persische Bedeutung und Thema für eine Prüfung mit GPT-6.2 Sol an OpenAI senden? Dein API-Konto wird belastet.",
              "یک بررسی با GPT-6.2 Sol انجام شود؟ متن، منظور فارسی و موضوع درس فرستاده می‌شود و هزینه از حساب API خودت کم می‌شود.",
            ),
          )
        )
          return;
        button.disabled = true;
        status.textContent = say(
          "Checking this sentence…",
          "Dieser Satz wird geprüft…",
          "در حال دریافت پیشنهاد برای همین جمله…",
        );
        const result = await request(context, true, current);
        if (!current()) {
          if (area.isConnected)
            status.textContent = say(
              "Your text changed. The previous result was not applied.",
              "Dein Text hat sich geändert. Das frühere Ergebnis wurde nicht übernommen.",
              "متن عوض شد. نتیجهٔ قبلی روی متن تازه اعمال نشد.",
            );
          return;
        }
        if (!result.ok) {
          status.textContent = `${result.message} ${say("The regular check is still available above.", "Die normale Prüfung ist oben weiterhin verfügbar.", "بررسی عادی همچنان در بالا در دسترس است.")}`;
          button.remove();
          return;
        }
        status.textContent = say(
          `Suggestion from ${result.source}. Your score is unchanged.`,
          `Vorschlag von ${result.source}. Deine Punktzahl bleibt gleich.`,
          `نظر پیشنهادی ${result.source} • نمرهٔ تمرین تغییری نکرد.`,
        );
        const report = document.createElement("div");
        report.innerHTML = render(context, result);
        button.replaceWith(report);
      });
      area.append(button);
    } else {
      status.textContent = available
        ? say(
            "Session limit reached. You can still practise for free.",
            "Sitzungslimit erreicht. Du kannst kostenlos weiterüben.",
            "سقف این نوبت تمام شد. می‌توانی رایگان ادامه بدهی.",
          )
        : say(
            "For an optional personal review, enter your own key in this tab’s settings.",
            "Für eine freiwillige persönliche Prüfung gib deinen Schlüssel in den Einstellungen dieses Tabs ein.",
            "برای بررسی شخصیِ اختیاری، کلید خودت را در تنظیمات همین برگه وارد کن.",
          );
    }
    area.append(link);
    container.append(area);
  }
  window.languageGrammarTutor = Object.freeze({
    offer,
    allowed: (language) => preference(language).allowed,
    request,
    render,
  });
})();
