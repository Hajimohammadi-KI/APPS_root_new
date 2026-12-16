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
  const messages = {
    desktop_upgrade_required:
      "نسخهٔ نصب‌شده هنوز بازخورد انگلیسیِ این بخش را پشتیبانی نمی‌کند. از نسخهٔ وبِ به‌روز استفاده کن؛ جمله‌ات به ارزیاب آلمانی فرستاده نشد.",
    rate_limited:
      "تعداد درخواست‌ها زیاد شده است. متن خودت محفوظ است؛ کمی بعد دوباره بررسی کن.",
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
      "سرور اجازهٔ دسترسی به سرویس هوش مصنوعی را ندارد. مدیر اپ باید دسترسی اتصال را بررسی کند.",
    invalid_response:
      "پاسخ قابل‌استفاده‌ای از هوش مصنوعی دریافت نشد. جمله‌ات درست یا غلط اعلام نشد؛ دوباره بررسی کن.",
    unavailable:
      "سرویس هوش مصنوعی در دسترس نیست. متن خودت محفوظ است؛ پس از اتصال دوباره بررسی کن.",
  };
  const failed = (reason) => ({
    ok: false,
    reason: reason in messages ? reason : "unavailable",
    message: messages[reason] || messages.unavailable,
  });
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
      // Only display quoted edits anchored in this exact response. Empty
      // originals can represent insertions. Do not silently rewrite a pass.
      const normalize = (text) =>
        text.normalize("NFC").trim().replace(/\s+/gu, " ");
      const submitted = normalize(context.response);
      if (
        (value.errors || []).some(
          (row) =>
            row.original.trim() && !submitted.includes(normalize(row.original)),
        )
      )
        return null;
      const revised = value.correctedSentence || value.correctedGerman;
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
  async function request(context) {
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
      language: context.supportLanguage || "فارسی",
      targetLanguage: context.language,
      purpose: "grammar-evaluation",
      consent: true,
    };
    try {
      const desktop = window.studyAI?.status && window.studyAI?.explain;
      const status = desktop
        ? await window.studyAI.status()
        : await (
            await fetch("/api/ai", {
              cache: "no-store",
              signal: AbortSignal.timeout(8000),
            })
          ).json();
      if (!status?.connected)
        return failed(status?.reason || "provider_disconnected");
      if (
        desktop &&
        context.language === "en" &&
        !status.grammarFeedbackLanguages?.includes("en")
      )
        return failed("desktop_upgrade_required");
      const currentChoice = preference(context.language);
      if (!currentChoice.allowed)
        return failed(currentChoice.reason || "disabled");
      let payload;
      if (desktop) payload = await window.studyAI.explain(body);
      else {
        const response = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(45000),
        });
        payload = await response.json();
        if (!response.ok)
          return failed(
            payload?.reason ||
              (response.status === 504 ? "timeout" : "unavailable"),
          );
      }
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
  function render(context, result) {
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
      supportLanguage: "fa",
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
        ? "بازخورد هوش مصنوعی برای تمرین است و نمره یا گواه تسلط نیست."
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
              ? `مثال فارسی برای راهنمایی: «${next.meaningExampleFa}»`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : undefined,
    });
    return core.renderCorrectionFeedback(feedback);
  }
  window.languageGrammarTutor = Object.freeze({
    allowed: (language) => preference(language).allowed,
    request,
    render,
  });
})();
