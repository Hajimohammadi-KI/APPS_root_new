// The static lesson pages have real, asynchronous initialization. Keep their
// loading view until the current exercise and layout are ready, rather than
// exposing a placeholder lesson that can move under a learner's finger.
if (document.documentElement.dataset.startupState === "loading") {
  const root = document.documentElement;
  let domReady = document.readyState === "complete";
  let contentReady = root.dataset.startupContent === "ready";
  let scheduled = false;
  const finish = () => {
    if (!domReady || !contentReady || scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      root.dataset.startupState = "ready";
      clearTimeout(slow);
      // A late personalized plan must not leave the requested section under
      // the header or hidden while the initial content was being prepared.
      const id = location.hash.slice(1);
      if (id) document.getElementById(id)?.scrollIntoView();
    });
  };
  const slow = setTimeout(() => {
    const message = document.querySelector("[data-startup-message]");
    const persian = document.querySelector("[data-startup-persian]");
    if (persian)
      persian.textContent =
        "بارگذاری طول کشیده است. می‌توانید مستقیم وارد تمرین شوید یا صفحه را دوباره بارگذاری کنید.";
    if (message) {
      message.textContent =
        root.lang === "de"
          ? "Das Laden dauert länger. Öffne direkt die Übungen oder lade die Seite erneut."
          : "Loading is taking longer. Open practice directly or reload this page.";
    }
  }, 12000);
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      domReady = true;
      contentReady ||= root.dataset.startupContent === "ready";
      finish();
    },
    { once: true },
  );
  window.addEventListener(
    "language-workspace-ready",
    () => {
      contentReady = true;
      finish();
    },
    { once: true },
  );
  // The grammar runtime can have completed before this deferred script ran.
  finish();
}

// A first visit may start on a static lesson without the React app shell.
if (
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  window.isSecureContext &&
  window.location.protocol === "https:"
) {
  // The getter itself can throw when browser policy blocks offline storage.
  void Promise.resolve()
    .then(() =>
      navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      }),
    )
    .catch(() => {
      // Leave the online lesson and its locally saved progress usable.
      document.documentElement.dataset.offlineSetup = "unavailable";
    });
}
/* The navigation comes from navigation-config.js (generated
   from shared/navigation-config.json); existing page controls are only moved so
   their handlers and stored state survive. */
document.addEventListener("DOMContentLoaded", () => {
  const en = document.documentElement.lang !== "de";
  // Static lessons may start before this deferred script has loaded.
  // Keep the warning visible even after transient notifications disappear.
  const showStorageWarning = () => {
    if (document.querySelector("[data-storage-warning]")) return;
    const target = document.querySelector("main");
    if (!target) return;
    const warning = document.createElement("p");
    warning.dataset.storageWarning = "";
    warning.setAttribute("role", "alert");
    warning.style.cssText =
      "grid-column:1/-1;margin:8px 0;padding:12px 16px;border:1px solid #bf8d35;border-radius:12px;background:#fff6dc;color:#603f06;line-height:1.55;overflow-wrap:anywhere";
    warning.textContent = en
      ? "This browser could not read or save your practice data. Keep this tab open and export a backup before changing storage settings."
      : "Deine Übungsdaten konnten nicht gelesen oder gespeichert werden. Lass diesen Tab offen und exportiere eine Sicherung, bevor du die Speichereinstellungen änderst.";
    target.prepend(warning);
  };
  window.addEventListener("language-storage-unavailable", showStorageWarning);
  if (document.documentElement.dataset.storageUnavailable === "true")
    showStorageWarning();
  try {
    if (localStorage.getItem(`study-pair:secret:v1:${en ? "en" : "de"}`)) {
      const bridge = document.createElement("script");
      bridge.src = "/learning-core/progress-sync.js";
      document.head.appendChild(bridge);
    }
  } catch {
    showStorageWarning();
  }
  // Static practice, grammar and day plans share the same reading choices as the app.
  const key = en ? "grammar-automaticity:v27" : "GrammarAutomaticityV11_de";
  function applyReadingPreferences() {
    let settings;
    try {
      settings = JSON.parse(localStorage.getItem(key) ?? "null")?.settings;
    } catch {
      /* Missing or unreadable preferences use the app defaults without writing. */
    }
    const root = document.documentElement.dataset;
    root.textScale = String(
      [100, 112, 125].includes(settings?.textScale) ? settings.textScale : 112,
    );
    root.readingProfile =
      settings?.readingProfile === "standard" ? "standard" : "dyslexia";
    root.lowStimulation = String(
      typeof settings?.lowStimulation === "boolean"
        ? settings.lowStimulation
        : en,
    );
  }
  applyReadingPreferences();
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) applyReadingPreferences();
  });
  window.addEventListener("pageshow", applyReadingPreferences);
  const config = window.languageNavigation?.[en ? "en" : "de"];
  if (!config) return;
  const current = location.pathname.replace(/\/$/, "") || "/";
  const link = (item, className) => {
    const a = document.createElement("a");
    a.href = item.href;
    a.className = className;
    a.textContent = item.label;
    if (current === item.href) {
      a.setAttribute("aria-current", "page");
      a.classList.add("active");
    }
    return a;
  };
  const buildBrand = (className = "") => {
    const name = en ? "English Automaticity" : "DeutschFlow";
    const brand = document.createElement("a");
    brand.className = `calm-brand ${className}`.trim();
    brand.href = "/";
    brand.setAttribute(
      "aria-label",
      en ? `${name} — home` : `${name} – zur Übersicht`,
    );
    const icon = document.createElement("span");
    icon.className = "calm-brand-icon";
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("strong");
    title.textContent = name;
    brand.append(icon, title);
    return brand;
  };
  const buildNativeLanguagePicker = () => {
    const target = en ? "en" : "de";
    const key = en
      ? "english-explanation-language"
      : "deutsch-automaticity:explanation-language";
    const names = { fa: "فارسی", en: "English", de: "Deutsch" };
    const read = () => {
      try {
        const saved = localStorage.getItem(key);
        return (
          Object.keys(names).find(
            (code) => saved === code || (!en && saved === names[code]),
          ) ?? "fa"
        );
      } catch {
        return "fa";
      }
    };
    const label = document.createElement("label");
    label.className = "native-language-menu";
    const heading = document.createElement("span");
    heading.textContent = en
      ? "Native language for explanations · زبان مادری"
      : "زبان مادری برای راهنما · Muttersprache";
    const select = document.createElement("select");
    select.dataset.nativeLanguageSelect = "";
    for (const code of ["fa", "en", "de"]) {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = names[code];
      option.lang = code;
      select.append(option);
    }
    select.value = read();
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    select.addEventListener("change", () => {
      const language = select.value;
      if (!Object.hasOwn(names, language)) return;
      try {
        localStorage.setItem(key, en ? language : names[language]);
        status.textContent = "";
      } catch {
        status.textContent = en
          ? "The explanation language could not be saved."
          : "زبان راهنما در این مرورگر ذخیره نشد.";
        select.value = read();
        return;
      }
      window.dispatchEvent(
        new CustomEvent("automaticity:support-language", {
          detail: { target, language },
        }),
      );
    });
    const refresh = () => {
      select.value = read();
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    label.append(heading, select, status);
    return label;
  };
  const buildPrimaryNav = () => {
    const nav = document.createElement("nav");
    nav.className = "calm-primary-nav";
    nav.setAttribute(
      "aria-label",
      en ? "Learning navigation" : "Lernnavigation",
    );
    const heading = document.createElement("p");
    heading.className = "ln-label";
    heading.textContent = en ? "Your learning" : "Dein Lernen";
    nav.append(heading);
    for (const item of config.main) {
      const anchor = link(item, "");
      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.className = "nav-symbol";
      anchor.prepend(icon);
      nav.append(anchor);
    }
    return nav;
  };
  const isAssistance = ({ href }) => href === "/support" || href === "/privacy";
  const learningTools = config.more.filter((item) => !isAssistance(item));
  const assistance = config.more.filter(isAssistance);
  // Daily pages keep the ".nav-section/.nav-item" classes, Grammar pages the
  // ".nav-group/.nav-title/.nav-link" classes, so each page's own stylesheet
  // still applies.
  const buildMore = (groupClass, itemClass) => {
    const more = document.createElement("details");
    more.className = "calm-nav-more";
    if (learningTools.some((item) => item.href === current)) more.open = true;
    const summary = document.createElement("summary");
    summary.textContent = en ? "All learning tools" : "Alle Lernwerkzeuge";
    const group = document.createElement("section");
    group.className = groupClass;
    for (const item of learningTools) group.append(link(item, itemClass));
    more.append(summary, group);
    return more;
  };
  const buildNavigation = (
    groupClass = "nav-section",
    itemClass = "nav-item",
  ) => {
    const footer = document.createElement("div");
    footer.className = "nav-assistance";
    for (const item of assistance) footer.append(link(item, ""));
    const settings = link(
      {
        href: config.settings,
        label: en ? "Settings" : "Einstellungen",
      },
      "calm-settings-link",
    );
    return [
      buildPrimaryNav(),
      buildMore(groupClass, itemClass),
      settings,
      footer,
    ];
  };

  const practice = document.querySelector("#practice-root");
  if (practice) {
    document.body.classList.add("language-workspace", "practice-workspace");
    // Keep a single ordered list as the lesson changes. On a small screen
    // the phase label itself opens the map, leaving the answer in view.
    const wideLesson = window.matchMedia?.("(min-width: 1151px)");
    // This is the location in the lesson, not a score. A different warm-up
    // can share the same named stage without being the stage menu's exact task.
    const showLessonPosition = (panel, heading, phases, label) => {
      const options = panel.querySelector(".practice-stage-options");
      const summary = options?.querySelector("summary");
      if (!summary) return;
      const stages = [...options.querySelectorAll("[data-cycle-stage]")];
      const stageName = panel
        .querySelector(".ws-tab")
        ?.textContent.split(" · ")[0];
      const selected =
        stages.find(
          (button) => button.getAttribute("aria-pressed") === "true",
        ) ?? stages.find((button) => button.textContent === stageName);
      // Some independent tasks only have a phase. Never guess a completed step.
      const sequence = selected
        ? stages
        : [...phases.querySelectorAll(".worksheet-phase")];
      const current = selected ?? phases.querySelector('[aria-current="step"]');
      const index = sequence.indexOf(current) + 1;
      if (!index) return;
      const fa = label.lang === "fa";
      const caption = fa
        ? `${selected ? "گام" : "بخش"} ${index.toLocaleString("fa")} از ${sequence.length.toLocaleString("fa")}`
        : `${selected ? (en ? "Step" : "Schritt") : "Phase"} ${index} ${en ? "of" : "von"} ${sequence.length}`;
      const meter = document.createElement("progress");
      meter.className = "lesson-meter";
      meter.max = sequence.length;
      meter.value = index;
      meter.lang = label.lang;
      meter.dir = label.dir;
      meter.setAttribute(
        "aria-label",
        fa
          ? "جایگاه در درس"
          : en
            ? "Lesson position"
            : "Position in der Lektion",
      );
      meter.setAttribute("aria-valuetext", caption);
      // Keep the original stage chooser and its event handlers. Its disclosure
      // doubles as the counter, with the longer action name available to speech.
      options.lang = label.lang;
      options.dir = label.dir;
      summary.setAttribute("aria-label", caption + " · " + summary.textContent);
      summary.textContent = caption;
      // The chooser is recreated before its old toggle event can fire. Start
      // the new question with the menu closed, without writing a preference.
      options.open = false;
      label.textContent = label.textContent.split(" · ").at(-1);
      heading.append(meter, options);
      // Only a named stage can finish a lesson. A phase number is too coarse.
      return selected?.dataset.cycleStage;
    };

    // Read the same topic list as the practice settings. Linking by topic lets
    // the existing practice router select a checked exercise or resume a draft.
    // Dispatching the settings control's change handler would pin a preference.
    const followingTopic = () => {
      const chooser = practice.querySelector(
        '.practice-options select[aria-label="' +
          (en ? "Grammar topic" : "Grammatikthema") +
          '"]',
      );
      if (!chooser || chooser.selectedIndex < 0) return;
      const current = chooser.selectedOptions[0];
      const prefix = current.textContent.match(/^[ABC][12] · /u)?.[0];
      if (!prefix) return;
      const topics = [...chooser.options].filter(
        (option) => !option.disabled && option.textContent.startsWith(prefix),
      );
      const at = topics.indexOf(current);
      if (at < 0 || topics.length < 2) return;
      // At the level boundary offer a named review instead of changing levels.
      const review = at === topics.length - 1;
      const topic = topics[review ? 0 : at + 1].textContent.slice(
        prefix.length,
      );
      const query = new URLSearchParams({ level: prefix.slice(0, 2), topic });
      return { topic, review, href: "/practice?" + query };
    };

    // Daily responses include retries and open writing. Keep the actual count
    // visible even above the goal, and never convert it to an accuracy score.
    const refreshCompletionProgress = () => {
      const box = practice.querySelector(".completion-progress");
      if (!box) return;
      const goal = Number(
        practice.querySelector("#daily-response-goal")?.value,
      );
      const saved = Number(
        practice.querySelector("[data-daily-responses]")?.dataset
          .dailyResponses,
      );
      box.hidden =
        !Number.isSafeInteger(saved) ||
        saved < 0 ||
        !Number.isSafeInteger(goal) ||
        goal <= 0;
      if (box.hidden) return;
      const lang = box.closest(".lesson-result").lang;
      const count = saved.toLocaleString(lang);
      const target = goal.toLocaleString(lang);
      const caption =
        lang === "fa"
          ? "پاسخ‌های ثبت‌شدهٔ امروز"
          : en
            ? "Responses saved today"
            : "Antworten heute";
      const label =
        lang === "fa" ? "هدف " + target : (en ? "Goal " : "Ziel ") + target;
      box.querySelector("strong").textContent = caption;
      box.querySelector("b").textContent = count;
      box.querySelector("span").textContent = label;
      const meter = box.querySelector("progress");
      meter.setAttribute("aria-label", caption);
      meter.setAttribute("aria-valuetext", count + " · " + label);
      meter.max = goal;
      meter.value = Math.min(saved, goal);
      box.classList.toggle("goal-reached", saved >= goal);
    };

    // Use the authored form goal when available, otherwise the lesson rule
    // already attached to the writing workbench. Never quote a learner draft
    // as a model sentence or fetch a second copy of the full curriculum.
    const recapSkill = (panel, lang) => {
      const skill = document.createElement("p");
      skill.className = "completion-skill";
      const goal = panel.querySelector(".learning-cycle-goals > p");
      const rule = panel.querySelector(
        '.writing-revision-workbench label[for$="-pattern-source"]',
      )?.previousElementSibling;
      const text =
        goal?.textContent.replace(/^[^:]+:\s*/u, "") ||
        (rule?.matches('p[dir="ltr"]') && rule.textContent) ||
        panel.querySelector(".practice-lesson-goal > p")?.textContent;
      skill.textContent =
        text || panel.querySelector(".worksheet-lesson-title").textContent;
      skill.lang =
        lang === "fa" && /\p{Script=Arabic}/u.test(skill.textContent)
          ? "fa"
          : en
            ? "en"
            : "de";
      skill.dir = skill.lang === "fa" ? "rtl" : "ltr";
      // Keep short examples such as “I am” together in right-to-left text.
      if (skill.lang === "fa") {
        const parts = skill.textContent.split(
          /(\p{Script=Latin}+(?:[ /'’–-]\p{Script=Latin}+)*)/gu,
        );
        skill.replaceChildren(
          ...parts.map((part, index) => {
            if (index % 2 === 0) return part;
            const example = document.createElement("bdi");
            example.dir = "ltr";
            example.lang = en ? "en" : "de";
            example.textContent = part;
            return example;
          }),
        );
      }
      return skill;
    };

    // The last independent exercise ends today's practice. Retention is an
    // optional later review. An unresolved closed response still needs repair.
    const presentCompletion = (panel, stage) => {
      if (stage !== "transfer" && stage !== "retain") return;
      const result = panel.querySelector(".lesson-result");
      const status = result?.querySelector("#lesson-result-title");
      const home = result?.querySelector("[data-lesson-home]");
      if (!status || !home || result.querySelector("[data-lesson-next]"))
        return;
      const openResponse =
        result.dataset.result === "unscored" &&
        panel.querySelector(".writing-revision-workbench, form .recording");
      if (result.dataset.result !== "accepted" && !openResponse) return;
      const fa = result.lang === "fa";
      const copy = (persian, english, german) =>
        fa ? persian : en ? english : german;
      const make = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
      };
      // Keep focus on the original outcome and retain its exact grading text.
      result.classList.add("lesson-completion");
      const banner = make("div", "completion-banner");
      const badge = make("span", "completion-book");
      badge.setAttribute("aria-hidden", "true");
      const headline = make(
        "strong",
        "completion-heading",
        stage === "retain"
          ? copy(
              "آفرین، مرور را تمام کردی!",
              "Review complete!",
              "Wiederholung geschafft!",
            )
          : copy(
              "آفرین، تمرین تمام شد!",
              "Practice complete!",
              "Lektion geschafft!",
            ),
      );
      headline.id = "completion-title";
      result.setAttribute(
        "aria-labelledby",
        "completion-title lesson-result-title",
      );
      banner.append(badge, headline, status);
      const overview = make("div", "completion-overview");
      const recap = make("div", "completion-recap");
      recap.append(
        make(
          "strong",
          "",
          copy("آنچه تمرین کردی", "What you practiced", "Das hast du geübt"),
        ),
        recapSkill(panel, result.lang),
      );
      const progress = make("div", "completion-progress");
      progress.append(
        make("strong"),
        make("b"),
        make("span"),
        make("progress"),
      );
      overview.append(recap, progress);
      result.prepend(banner, overview);
      refreshCompletionProgress();

      // Give one primary route with a preview of the destination. Both editing
      // and stopping here remain available, with their original handlers.
      const actions = make("div", "completion-actions");
      const next = followingTopic();
      if (next) {
        const action = make("a", "completion-next");
        action.href = next.href;
        action.dataset.nextLesson = "";
        const name = make("bdi", "", next.topic);
        name.lang = en ? "en" : "de";
        name.dir = "ltr";
        action.append(
          make(
            "strong",
            "",
            next.review
              ? copy(
                  "مرور این سطح",
                  "Review this level",
                  "Dieses Niveau wiederholen",
                )
              : copy("درس بعدی", "Next lesson", "Nächste Lektion"),
          ),
          name,
        );
        actions.append(action);
      }
      const edit = result.querySelector(".repair-guidance");
      if (edit) actions.append(edit);
      // Preserve the full description as a hint without crowding the next lesson.
      home.title = home.textContent;
      home.textContent = copy("بازگشت به خانه", "Back home", "Zur Startseite");
      actions.append(home);
      result.append(actions);

      // Retain the last question and directions on demand without replacing
      // the saved response, revision workbench, audio controls or stage menu.
      const notes = panel.querySelector(".lesson-notes > summary");
      notes.textContent = copy(
        "پرسش آخر و نکته‌های درس",
        "Last question & lesson notes",
        "Letzte Aufgabe und Lernhilfen",
      );
      notes.after(
        ...panel.querySelectorAll(
          ":scope > :is(.practice-prompt-heading, #practice-prompt, #practice-task-brief, .practice-instructions-toggle)",
        ),
      );
      const form = panel.querySelector(":scope > form");
      if (form) result.after(form);
    };

    // Put the actual checked sentence beside the repair action. Retain the
    // evaluator's full explanation, language tags and original response.
    const presentResult = (panel, result, notes) => {
      const feedback = panel.querySelector(":scope > .feedback");
      if (!feedback || feedback.hasAttribute("data-feedback-first")) return;
      const correction = feedback.querySelector(".correction-feedback");
      const more = correction?.querySelector(".lesson-feedback-details");
      const sentence = correction?.querySelector(".correction-sentence");
      const milestone = result.querySelector("[data-practice-milestone]");
      const diff = feedback.querySelector(".answer-diff");
      // The marked sentence and its individual notes are siblings. Keep them
      // together in the target language, including under Persian guidance.
      const differences = feedback.querySelector(".answer-diff-notes");
      if (diff && differences) {
        differences.lang = diff.lang;
        differences.dir = diff.dir;
      }
      if (
        sentence &&
        more &&
        milestone &&
        ["grammar", "target", "context"].includes(result.dataset.result) &&
        !feedback.querySelector(".writing-revision-workbench")
      ) {
        const explanation = correction.querySelector(".correction-summary");
        const original = correction.querySelector(".correction-original");
        more
          .querySelector("summary")
          ?.after(
            ...[explanation, original, diff, differences].filter(Boolean),
          );
        feedback.classList.add("lesson-correction");
        milestone.before(feedback);
      } else if (
        result.dataset.result === "unscored" &&
        diff &&
        more &&
        milestone &&
        !sentence &&
        !feedback.querySelector(".writing-revision-workbench")
      ) {
        // A comparison with a reference is not a verdict. Show the assessor's
        // summary once, and let the learner open the marked copy of their text.
        const toggle = more.querySelector("summary");
        if (toggle) {
          toggle.textContent =
            toggle.lang === "fa" || toggle.dir === "rtl"
              ? "مقایسهٔ پاسخ و توضیح بیشتر"
              : en
                ? "Compare my answer"
                : "Meine Antwort vergleichen";
          toggle.after(...[diff, differences].filter(Boolean));
          feedback.classList.add("lesson-correction");
          milestone.before(feedback);
        }
      } else if (
        result.dataset.result === "unscored" &&
        more &&
        !sentence &&
        feedback.querySelector(".writing-revision-workbench")
      ) {
        // The outcome explicitly says "saved without a score". Fold the longer
        // explanation into its guide, leaving both revision tools in reach.
        const explanation = correction.querySelector(".correction-summary");
        if (explanation) more.querySelector("summary")?.after(explanation);
      } else if (
        result.dataset.result === "accepted" &&
        feedback.matches(":has(> p:only-child)") &&
        !feedback.querySelector("button, a")
      ) {
        // The outcome already says that the answer fits. Its longer explanation
        // stays accessible without competing with the next exercise.
        notes.append(feedback);
      }
    };

    // Hide only supplementary study material behind a native disclosure.
    // Reuse every node so a draft, a help request and a retry keep their state.
    const groupLessonTools = (panel, label) => {
      const notes = document.createElement("details");
      notes.className = "lesson-notes";
      const summary = document.createElement("summary");
      summary.lang = label.lang;
      summary.dir = label.dir;
      summary.textContent =
        label.lang === "fa"
          ? "نکته‌های درس و تمرین‌های بیشتر"
          : en
            ? "Lesson notes & more practice"
            : "Lernhilfen & weitere Übungen";
      notes.append(summary);
      const result = panel.querySelector(".lesson-result");
      // Only omit the empty, disabled translation field from a saved response.
      // Keep every learner-entered meaning visible alongside the original.
      const meaning = panel.querySelector("#practice-meaning");
      if (result && meaning?.disabled && !meaning.value) {
        for (const empty of panel.querySelectorAll(
          '#practice-meaning, label[for="practice-meaning"]',
        ))
          empty.hidden = true;
      }
      const previous = panel.querySelector(":scope > details.reference");
      if (previous && !previous.open) {
        // The previous attempt stays reachable during editing, next to the notes.
        summary.textContent =
          label.lang === "fa"
            ? "پاسخ قبلی و نکته‌های درس"
            : en
              ? "Previous answer & lesson notes"
              : "Letzte Antwort & Lernhilfen";
        notes.append(previous);
      }
      const feedback = panel.querySelector(".feedback");
      // The practice engine reuses this status region on successive questions.
      feedback?.classList.remove("lesson-correction");
      if (result) {
        presentResult(panel, result, notes);
        for (const extra of panel.querySelectorAll(
          ":scope > .reference, :scope > .practice-close-reference, :scope > .practice-independent-next + .toolbar",
        )) {
          notes.append(extra);
        }
        // Optional transfer prompts keep the direction of their instructions,
        // even while the response itself stays in the target language.
        const independent = panel.querySelector(".practice-independent-next");
        if (independent) {
          independent.dir = label.dir;
          independent.lang = label.lang;
        }
      }
      // The short brief stays above the field. Longer instructions are available
      // from their original heading and remain attached to aria-describedby.
      const guide = panel.querySelector("#practice-task-instructions");
      const guideTitle = guide?.querySelector("h3");
      if (guideTitle) {
        const tips = document.createElement("details");
        const opener = document.createElement("summary");
        opener.append(guideTitle);
        tips.append(opener, ...guide.childNodes);
        guide.append(tips);
      }
      for (const extra of panel.querySelectorAll(
        ":scope > .ws-tab ~ :not(.practice-task-steps)",
      )) {
        notes.append(extra);
      }
      panel.append(notes);

      // The notebook updates independently of the exercise. Wrap it once so
      // changing levels cannot detach its controls. Respect direct notebook links.
      const notebook = practice.querySelector(":scope > .practice-notebook");
      if (notebook) {
        const drawer = document.createElement("details");
        drawer.className = "lesson-notebook";
        const toggle = document.createElement("summary");
        toggle.textContent = en ? "Error notebook" : "Fehlerheft";
        drawer.open = new URLSearchParams(location.search).has("notebook");
        notebook.before(drawer);
        drawer.append(toggle, notebook);
      }
    };

    const positionPath = () => {
      const path = practice.querySelector(".lesson-path");
      const rail = practice.querySelector(".practice-grid .side-column");
      const map = practice.querySelector(".worksheet-phase-header");
      if (!path || !map || !rail) return;
      const wide =
        wideLesson?.matches &&
        !document.documentElement.matches('[data-learning-aids~="focus"]');
      const summary = path.querySelector("summary");
      const label = path.parentElement.querySelector(".worksheet-phase-label");
      // The same instructions accompany the map on wide displays. Keep them
      // in the task on phones and in focus mode, where the rail is hidden.
      const instructions = practice.querySelector(
        "#practice-task-instructions",
      );
      // Offer optional speaking and writing separately from the main Next button.
      const alternatives = practice.querySelector(
        ".practice-independent-next:not([hidden])",
      );
      if (wide) {
        path.before(label);
        path.hidden = true;
        rail.prepend(map);
        if (alternatives) map.after(alternatives);
        if (instructions) map.after(instructions);
      } else {
        summary.append(label);
        path.hidden = false;
        path.append(map);
        if (instructions && rail.contains(instructions))
          path.closest(".task-panel").append(instructions);
        if (alternatives && rail.contains(alternatives))
          path
            .closest(".task-panel")
            .querySelector(".lesson-notes")
            .before(alternatives);
      }
    };
    wideLesson?.addEventListener("change", positionPath);
    // The lesson replaces its controls on each step. Reuse its phase and
    // current-step marker without inferring completion from the step number.
    const presentLesson = () => {
      const panel = practice.querySelector(".learner-first-task");
      if (!panel) return;
      for (const group of panel.querySelectorAll(
        ".practice-preparation, .stage-nav",
      )) {
        group.setAttribute("role", "group");
      }
      const phases = panel.querySelector(".worksheet-phase-header");
      const sourceLabel = phases?.querySelector(".worksheet-phase-label");
      const title = panel.querySelector(".worksheet-lesson-title");
      // Discard the previous map only when its matching heading was replaced.
      if (sourceLabel || !panel.querySelector(".lesson-path")) {
        // A task replacement owns new instructions, even if its language changed.
        for (const old of practice.querySelectorAll(
          ".side-column > :is(.worksheet-phase-header, .practice-task-steps, .practice-independent-next)",
        ))
          old.remove();
      }
      if (!sourceLabel || !title || !panel.querySelector("#practice-response"))
        return;
      // The disclosure summary accepts inline text, not the original paragraph.
      const label = document.createElement("span");
      label.className = sourceLabel.className;
      label.textContent = sourceLabel.textContent;
      sourceLabel.remove();
      const rtl = phases.dir === "rtl";
      // Short action labels keep both choices and the Check button on a narrow
      // phone. Keep the original hints and the app's two preparation handlers.
      const preparation = panel.querySelector(".practice-preparation");
      if (preparation?.lang === document.documentElement.lang) {
        const buttons = preparation.querySelectorAll("button");
        if (buttons.length === 2) {
          const actions = en
            ? ["See example", "Try it myself"]
            : ["Beispiel ansehen", "Selbst versuchen"];
          buttons.forEach((button, index) => {
            button.title = button.textContent;
            button.textContent = actions[index];
          });
        }
      }
      phases.lang = rtl ? "fa" : document.documentElement.lang;
      label.lang = phases.lang;
      label.dir = rtl ? "rtl" : "ltr";
      if (rtl)
        label.textContent = label.textContent.replace(
          /[0-9]/g,
          (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)],
        );
      // The labelled progress element replaces the decorative position dots.
      for (const step of phases.querySelectorAll(".worksheet-phase")) {
        // Avoid printing each number twice and preserve the ordered list for speech.
        const number = step.querySelector(".worksheet-phase-number");
        const name = number?.nextElementSibling;
        if (number && name) {
          name.textContent = name.textContent.replace(/^\d+\s*·\s*/, "");
          if (rtl)
            number.textContent = Number(number.textContent).toLocaleString(
              "fa",
            );
        }
      }
      const heading = document.createElement("div");
      heading.className = "lesson-heading";
      title.before(heading);
      const path = document.createElement("details");
      path.className = "lesson-path";
      path.dir = label.dir;
      path.lang = label.lang;
      const summary = document.createElement("summary");
      summary.append(label);
      path.append(summary, phases);
      heading.append(title, path);
      const stage = showLessonPosition(panel, heading, phases, label);
      groupLessonTools(panel, label);
      // Build the recap only after the actual exercise and feedback are present.
      presentCompletion(panel, stage);
      positionPath();
      // The practice engine focuses the result before the mobile editors
      // collapse. Restore its top edge only if that focused item moved
      // behind the header. Never reposition the reader on a passive update.
      const focused = document.activeElement;
      if (
        focused?.matches(".lesson-result, .feedback[data-feedback-first]") &&
        panel.contains(focused)
      ) {
        requestAnimationFrame(() => {
          if (focused !== document.activeElement) return;
          const top =
            document
              .querySelector(".calm-practice-topbar")
              ?.getBoundingClientRect().bottom ?? 0;
          // A long bilingual prompt can briefly push the result down before
          // layout settles. Keep the prompt and result together when both fit.
          const resultBox = focused.getBoundingClientRect();
          // Avoid leaving a half-hidden heading on phones. A long recap can
          // still flow and scroll normally at the learner's preferred scale.
          if (
            focused.classList.contains("lesson-completion") &&
            window.scrollY > 0
          ) {
            const fullBottom = resultBox.bottom + window.scrollY;
            const start =
              fullBottom <= window.innerHeight
                ? 0
                : resultBox.top + window.scrollY - top - 8;
            window.scrollTo({ top: Math.max(0, start), behavior: "instant" });
            return;
          }
          if (
            wideLesson?.matches &&
            window.scrollY > 0 &&
            resultBox.bottom + window.scrollY <= window.innerHeight - 4
          ) {
            window.scrollTo({ top: 0, behavior: "instant" });
          } else if (resultBox.top < top) {
            focused.scrollIntoView({ block: "start", behavior: "instant" });
          }
        });
      }
    };
    presentLesson();
    if (typeof MutationObserver !== "undefined") {
      // Focus mode can be changed without replacing the question.
      new MutationObserver(positionPath).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-learning-aids"],
      });
      new MutationObserver((changes) => {
        // The daily plan is also replaced by goal changes made in another tab.
        if (
          changes.some((change) =>
            change.target.classList?.contains("daily-plan"),
          )
        ) {
          refreshCompletionProgress();
        }
        if (
          changes.some((change) =>
            change.target.classList?.contains("task-panel"),
          )
        ) {
          presentLesson();
        }
      }).observe(practice, { childList: true, subtree: true });
    }
    const sidebar = document.createElement("aside");
    sidebar.className = "calm-practice-sidebar";
    sidebar.setAttribute(
      "aria-label",
      en ? "Learning navigation" : "Lernnavigation",
    );
    const brand = buildBrand("calm-practice-brand");
    sidebar.append(brand, ...buildNavigation());
    document.body.prepend(sidebar);
    const topbar = document.createElement("header");
    topbar.className = "topbar calm-practice-topbar";
    const menu = document.createElement("details");
    menu.className = "calm-practice-nav";
    menu.name = "practice-header";
    const menuButton = document.createElement("summary");
    menuButton.className = "mobile-menu";
    const openLabel = en ? "Open navigation" : "Navigation öffnen";
    const closeLabel = en ? "Close navigation" : "Navigation schließen";
    menuButton.setAttribute("aria-label", openLabel);
    menu.addEventListener("toggle", () => {
      menuButton.setAttribute("aria-label", menu.open ? closeLabel : openLabel);
    });
    const closeMenu = () => {
      menu.open = false;
      menuButton.focus();
    };
    menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || !menu.open)
        return;
      event.preventDefault();
      closeMenu();
    });
    const dismissOutside = (event) => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("pointerdown", dismissOutside);
    window.matchMedia?.("(min-width: 900px)").addEventListener("change", () => {
      menu.open = false;
    });
    menuButton.textContent = "☰";
    const menuPanel = document.createElement("div");
    menuPanel.className = "calm-practice-nav-panel";
    const brandRow = document.createElement("div");
    brandRow.className = "navigation-brand-row";
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "navigation-dismiss";
    dismiss.setAttribute("aria-label", closeLabel);
    dismiss.addEventListener("click", closeMenu);
    brandRow.append(buildBrand(), dismiss);
    menuPanel.append(brandRow, ...buildNavigation());
    menu.append(menuButton, menuPanel);
    const title = document.createElement("strong");
    title.className = "calm-topbar-title";
    title.textContent = en ? "My practice" : "Meine Übungen";
    const tools = document.createElement("details");
    tools.className = "calm-header-tools";
    tools.name = menu.name;
    const toolsSummary = document.createElement("summary");
    toolsSummary.textContent = en ? "Tools & help" : "Hilfe & Werkzeuge";
    const actions = document.createElement("div");
    actions.className = "header-actions";
    actions.append(
      buildNativeLanguagePicker(),
      link(
        { href: "/support", label: en ? "Help" : "Hilfe" },
        "calm-tools-action",
      ),
      link(
        {
          href: config.settings,
          label: en ? "Settings" : "Einstellungen",
        },
        "calm-tools-action",
      ),
    );
    tools.append(toolsSummary, actions);
    topbar.append(menu, title, tools);
    document.body.prepend(topbar);
    return;
  }

  // Grammar lab pages: a fixed ".sidebar" with its own <nav>.
  const sidebar = document.querySelector(".sidebar");
  if (sidebar) {
    document.body.classList.add("language-workspace");
    const oldBrand = sidebar.querySelector(".brand");
    if (oldBrand) oldBrand.replaceWith(buildBrand());
    else sidebar.prepend(buildBrand());
    const navigation = sidebar.querySelector("nav");
    if (navigation) {
      navigation.replaceChildren(...buildNavigation("nav-group", "nav-link"));
    }
    const actions = document.querySelector(".header-actions");
    if (actions) {
      const tools = document.createElement("details");
      tools.className = "calm-header-tools";
      const summary = document.createElement("summary");
      summary.textContent = en ? "Tools & help" : "Hilfe & Werkzeuge";
      actions.before(tools);
      tools.append(summary, actions);
      actions.prepend(buildNativeLanguagePicker());
    }
    const pageTitle = document.querySelector(".topbar .page-id :is(h1, h2)");
    if (pageTitle) pageTitle.textContent = config.main[2].label;
    return;
  }

  // Today pages: a ".side" drawer and a topbar of glyph buttons. Keep every
  // topbar button (handlers and drawer state live on them); only regroup them.
  const side = document.querySelector("nav.side");
  if (!side) return;
  document.body.classList.add("language-workspace", "daily-workspace");
  side.querySelector(".brand")?.replaceWith(buildBrand());
  const body = side.querySelector(".side-body");
  if (body) body.replaceChildren(...buildNavigation());
  const topbar = document.querySelector(".topbar");
  if (topbar) {
    const title = document.createElement("strong");
    title.className = "calm-topbar-title";
    title.textContent = config.more[0].label;
    topbar.querySelector(".mobile-menu")?.after(title);
    const keep = new Set([topbar.querySelector(".mobile-menu")]);
    const moved = [...topbar.children].filter(
      (el) =>
        !keep.has(el) &&
        el !== title &&
        !(el.classList.contains("pill") && el.querySelector(".dot")),
    );
    if (moved.length) {
      const tools = document.createElement("details");
      tools.className = "calm-header-tools";
      const summary = document.createElement("summary");
      summary.textContent = en ? "Tools & help" : "Hilfe & Werkzeuge";
      const panel = document.createElement("div");
      panel.className = "calm-tools-panel";
      panel.append(buildNativeLanguagePicker(), ...moved);
      tools.append(summary, panel);
      topbar.append(tools);
    }
  }
});
