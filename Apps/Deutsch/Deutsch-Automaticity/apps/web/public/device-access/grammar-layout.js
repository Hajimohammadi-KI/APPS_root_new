/* The topic picker is compact on phones without hiding search results. */
document.addEventListener("DOMContentLoaded", () => {
  if (document.documentElement.dataset.grammarFallback === "true") {
    showLimitedGrammar();
    return;
  }
  const catalog = document.querySelector(".catalog");
  const toggle = document.getElementById("catalogToggle");
  const results = document.getElementById("catalogContents");
  if (!catalog || !toggle || !results) return;
  const setOpen = (open) => {
    results.hidden = !open;
    toggle.setAttribute("aria-expanded", String(!results.hidden));
  };
  toggle.addEventListener("click", () => {
    setOpen(results.hidden);
    if (!results.hidden) document.getElementById("topicSearch")?.focus();
  });
  catalog.addEventListener("click", (event) => {
    if (!event.target.closest(".topic")) return;
    window.dispatchEvent(new Event("language-topic-changed"));
    {
      setOpen(false);
      const prompt = document.getElementById("exercisePrompt");
      if (prompt) {
        prompt.tabIndex = -1;
        prompt.focus({ preventScroll: true });
        prompt.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }
  });
  setOpen(false);
});

// A failed dependency must not leave the workspace hidden or an inert Check
// button. Use only this small set of exact matches. No storage, scoring,
// model requests or daily completions are available in this mode.
function showLimitedGrammar() {
  const de = document.documentElement.lang === "de";
  const label = (english, german) => (de ? german : english);
  const topic = new URLSearchParams(location.search)
    .get("topic")
    ?.trim()
    .slice(0, 200);
  const tasks = topic
    ? [
        [
          label("Write a sentence using ", "Schreibe einen Satz mit ") +
            topic +
            ".",
          null,
        ],
        [
          label(
            "Write about another situation using ",
            "Beschreibe eine andere Situation mit ",
          ) +
            topic +
            ".",
          null,
        ],
        [
          label("Ask a question using ", "Stelle eine Frage mit ") +
            topic +
            ".",
          null,
        ],
      ]
    : de
      ? [
          ["Ergänze: Ich ___ heute müde.", "bin", "Bei ich steht bin."],
          [
            "Ergänze: Meine Notizen ___ auf dem Tisch.",
            "sind",
            "Notizen ist Plural.",
          ],
          [
            "Verneine: Sie ist müde.",
            "Sie ist nicht müde",
            "Setze nicht nach ist.",
          ],
        ]
      : [
          ["Fill the gap. I ___ ready.", "am", "Use am with I."],
          [
            "Fill the gap. My notes ___ on the desk.",
            "are",
            "Notes is plural.",
          ],
          [
            "Make this negative. She is tired.",
            "She is not tired",
            "Put not after is.",
          ],
        ];
  const main = document.querySelector("main.workspace");
  const section = document.createElement("section");
  section.className = "content";
  section.style.cssText =
    "grid-column:1/-1;max-width:52rem;width:100%;margin:1rem auto;overflow-wrap:anywhere";
  main.replaceChildren(section);
  const add = (parent, tag, text, id) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (id) node.id = id;
    parent.append(node);
    return node;
  };
  const button = (parent, id, text, action) => {
    const node = add(parent, "button", text, id);
    node.type = "button";
    node.className = id === "checkBtn" ? "primary-btn" : "ghost-btn";
    node.addEventListener("click", action);
    return node;
  };
  add(
    section,
    "h2",
    label("Limited practice", "Eingeschränkte Übung"),
    "lessonTitle",
  );
  const notice = add(
    section,
    "p",
    label(
      "Some lesson files could not load. Saved answers are untouched. This page does not save new answers. Copy your text before leaving.",
      "Einige Dateien konnten nicht geladen werden. Deine gespeicherten Antworten bleiben erhalten. Neue Antworten werden hier nicht gespeichert. Kopiere deinen Text vor dem Verlassen.",
    ),
  );
  notice.dataset.grammarFallback = "";
  notice.setAttribute("role", "status");
  const fa = add(
    section,
    "p",
    "بارگذاری کامل نشد. پاسخ‌های ذخیره‌شده تغییری نکرده‌اند. متن تازه ذخیره نمی‌شود. پیش از خروج آن را کپی کن.",
  );
  fa.dir = "rtl";
  fa.lang = "fa";
  const panel = add(section, "section");
  panel.className = "exercise-card";
  const progress = add(panel, "p", "", "exerciseEyebrow");
  const prompt = add(panel, "h3", "", "exercisePrompt");
  const field = add(panel, "div");
  field.className = "answer-row";
  const answer = add(field, "input", "", "answerInput");
  answer.lang = de ? "de" : "en";
  answer.dir = "ltr";
  answer.style.cssText =
    "min-width:0;width:100%;min-height:48px;padding:.65rem";
  answer.setAttribute("aria-labelledby", "exercisePrompt");
  const actions = add(panel, "div");
  actions.className = "exercise-actions";
  const feedback = add(panel, "div", "", "feedback");
  feedback.setAttribute("role", "status");
  const drafts = tasks.map(() => "");
  let index = 0;
  const clear = () => {
    feedback.className = "feedback";
    feedback.textContent = "";
  };
  const select = (next) => {
    drafts[index] = answer.value;
    index = (next + tasks.length) % tasks.length;
    progress.textContent = `${index + 1} / ${tasks.length}`;
    prompt.textContent = tasks[index][0];
    answer.value = drafts[index];
    clear();
  };
  const check = () => {
    const [_, expected, hint] = tasks[index];
    const value = answer.value.trim().normalize("NFC");
    feedback.className = "feedback show";
    if (!value) {
      feedback.textContent = label(
        "Enter an answer first.",
        "Bitte gib zuerst eine Antwort ein.",
      );
    } else if (!expected) {
      const message = label(
        "Not assessed. The full checker is unavailable.",
        "Nicht bewertet. Die vollständige Prüfung ist nicht verfügbar.",
      );
      feedback.textContent = `${message} پاسخ ارزیابی نشده است.`;
    } else {
      const match =
        value === expected ||
        (expected.includes(" ") && value === `${expected}.`) ||
        (!de && index === 2 && /^She isn['’]t tired\.?$/u.test(value));
      feedback.classList.add(match ? "good" : "bad");
      feedback.textContent = match
        ? label("Correct for this exercise.", "Richtig für diese Übung.")
        : label("Compare with the model: ", "Vergleiche mit dem Beispiel: ") +
          expected +
          ". " +
          hint;
    }
  };
  answer.addEventListener("input", clear);
  answer.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) check();
  });
  button(actions, "previousBtn", label("Previous", "Zurück"), () =>
    select(index - 1),
  );
  button(actions, "checkBtn", label("Check answer", "Antwort prüfen"), check);
  button(actions, "hintBtn", label("Hint", "Hinweis"), () => {
    feedback.className = "feedback show";
    feedback.textContent =
      tasks[index][2] ||
      label(
        "Check word order and meaning.",
        "Prüfe Wortstellung und Bedeutung.",
      );
  });
  button(actions, "nextBtn", label("Next", "Weiter"), () => select(index + 1));
  const links = add(section, "div");
  links.className = "exercise-actions";
  button(
    links,
    "retryLesson",
    label("Reload lesson", "Lektion neu laden"),
    () => {
      if (
        ![...drafts, answer.value].some((text) => text.trim()) ||
        window.confirm(
          label(
            "Reload and discard unsaved text?",
            "Neu laden und ungespeicherten Text verwerfen?",
          ),
        )
      )
        location.reload();
    },
  );
  add(links, "a", label("Open practice", "Übungen öffnen")).href = "/practice";
  select(0);
  document.documentElement.dataset.startupContent = "ready";
  window.dispatchEvent(new Event("language-workspace-ready"));
}
