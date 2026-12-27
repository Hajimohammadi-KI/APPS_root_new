import { isRecord } from "./contracts";
import { approvedFeedback, writingStep } from "./writing-pilot-client";
import {
  action,
  announcement,
  caption,
  categoryLabels,
  connectionProblem,
  el,
  heading,
  language,
  notice,
  root,
  send,
  support,
  t,
  textBlock,
} from "./writing-pilot-dom";
import {
  isWritingLevel,
  visibleText,
  writingLevels,
  writingLimit,
  type WritingFeedback,
  type WritingLevel,
} from "../writing-pilot-contract";

// Short optional prompts give each level a distinct writing goal. Selecting a
// level here never writes a course level, a saved preference or a practice event.
const prompts: Record<WritingLevel, string> = {
  B2: t(
    "Explain a decision. Add a reason and a condition that could change it.",
    "Erkläre eine Entscheidung. Nenne einen Grund und eine Bedingung, die sie ändern könnte.",
    "یک تصمیم را توضیح بده. یک دلیل و شرطی بنویس که ممکن است تصمیم را تغییر دهد.",
  ),
  C1: t(
    "Summarise an argument, acknowledge a limitation and qualify your conclusion.",
    "Fasse ein Argument zusammen, nenne eine Grenze und schränke dein Fazit ein.",
    "استدلالی را خلاصه کن، محدودیتی را بگو و نتیجه‌ات را با احتیاط بیان کن.",
  ),
  C2: t(
    "Contrast two interpretations. Make clear whose claim it is and how certain it is.",
    "Vergleiche zwei Deutungen. Zeige, wer welche Aussage trifft und wie sicher sie ist.",
    "دو برداشت را مقایسه کن. روشن کن هر ادعا متعلق به چه کسی است و چقدر قطعی است.",
  ),
};
const messages: Record<string, string> = {
  queued: t(
    "Waiting for the local models.",
    "Die lokalen Modelle werden vorbereitet.",
    "در انتظار آماده شدن مدل‌های محلی.",
  ),
  qwen: t(
    "Qwen3.5-27B is reading your original.",
    "Qwen3.5-27B liest dein Original.",
    "مدل Qwen3.5-27B متن اصلی را می‌خواند.",
  ),
  gemma: t(
    "Gemma 4 is reading your original independently.",
    "Gemma 4 liest dein Original unabhängig.",
    "مدل Gemma 4 متن اصلی را جداگانه می‌خواند.",
  ),
  checking: t(
    "Checking whether an edit would change your meaning.",
    "Die Bedeutung wird mit dem Original verglichen.",
    "تأثیر ویرایش بر معنی جمله بررسی می‌شود.",
  ),
  teacher: t(
    "Waiting for a teacher. A person must review this on this computer.",
    "Eine Lehrkraft muss den Text jetzt an diesem Gerät prüfen.",
    "در انتظار مدرس. مدرس باید روی همین رایانه متن را بازبینی کند.",
  ),
  reviewed: t(
    "Your teacher has sent feedback.",
    "Die Rückmeldung deiner Lehrkraft ist da.",
    "بازخورد مدرس آماده است.",
  ),
  unavailable: t(
    "The models could not finish. Withdraw to edit or retry. Your original is unchanged.",
    "Die Modelle konnten die Prüfung nicht abschließen. Ziehe die Anfrage zurück, um es erneut zu versuchen. Dein Original bleibt erhalten.",
    "مدل‌ها نتوانستند بررسی را تمام کنند. برای ویرایش یا تلاش دوباره درخواست را پس بگیر. متن اصلی تغییری نکرده است.",
  ),
};

function presentFeedback(
  box: HTMLElement,
  feedback: WritingFeedback,
  original: string,
) {
  const heading =
    feedback.decision === "suggest"
      ? t(
          "Your teacher’s suggestion",
          "Vorschlag deiner Lehrkraft",
          "پیشنهاد مدرس",
        )
      : feedback.decision === "keep"
        ? t(
            "Keep your wording",
            "Behalte deine Formulierung",
            "همین جمله‌بندی را حفظ کن",
          )
        : // A teacher can also send a grammar hint without a proposed rewrite.
          t(
            "A note from your teacher",
            "Hinweis deiner Lehrkraft",
            "یادداشت مدرس",
          );
  const note = el("p", feedback.note, "teacher-note");
  note.dir = "auto";
  box.replaceChildren(
    el("p", categoryLabels[feedback.category], "eyebrow"),
    el("h2", heading),
    note,
  );
  // There is intentionally no “apply” or pass action. Learners can compare the
  // two texts and make their own changes in a new draft.
  if (feedback.suggestion) box.append(textBlock(feedback.suggestion, original));
  box.hidden = false;
}

export function startLearner() {
  heading(false);
  const query = new URLSearchParams(location.search);
  const requested = query.get("level");
  let level: WritingLevel = isWritingLevel(requested) ? requested : "B2";
  const key = "writing-review:" + language;
  let token = "",
    generation = 0,
    displayed = "",
    timer: ReturnType<typeof setTimeout> | undefined;
  // A per-tab capability can reconnect to the in-memory request after reload.
  // No original, prompt, note or model output is ever stored in browser storage.
  try {
    token = sessionStorage.getItem(key) ?? "";
  } catch {
    /* The tab can still use the in-memory capability. */
  }
  const remember = (value: string) => {
    token = value;
    try {
      if (value) sessionStorage.setItem(key, value);
      else sessionStorage.removeItem(key);
    } catch {
      /* No persistence is required to request a review. */
    }
  };
  const strip = el("ol", "", "stages");
  strip.setAttribute(
    "aria-label",
    t("Review steps", "Schritte der Prüfung", "مراحل بازبینی"),
  );
  const steps = [
    t("Write", "Schreiben", "نوشتن"),
    t("Compare", "Vergleichen", "مقایسه"),
    t("Teacher review", "Lehrkraft", "بررسی مدرس"),
    t("Feedback", "Feedback", "بازخورد"),
  ].map((title, i) => {
    const step = el("li");
    step.append(
      el("span", (i + 1).toLocaleString(support)),
      el("strong", title),
    );
    strip.append(step);
    return step;
  });
  function showStep(stage: string) {
    const n = writingStep(stage);
    for (const [index, step] of steps.entries()) {
      step.classList.toggle("completed", index + 1 < n);
      if (index + 1 === n) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
  }
  const grid = el("div", "", "writer-grid"),
    card = el("section", "", "paper"),
    side = el("aside", "", "guide");
  const levels = el("fieldset", "", "levels");
  levels.append(el("legend", t("Writing level", "Schreibniveau", "سطح نوشته")));
  const hint = el("p", prompts[level], "prompt");
  const options = writingLevels.map((l) => {
    const input = el("input");
    input.type = "radio";
    input.name = "level";
    input.value = l;
    input.id = "level-" + l;
    input.checked = l === level;
    const label = caption(input.id, l);
    label.dir = "ltr";
    input.onchange = () => {
      level = l;
      hint.textContent = prompts[level];
    };
    levels.append(input, label);
    return input;
  });
  const label = caption(
    "writing-text",
    language === "en"
      ? t(
          "Your text in English",
          "Dein Text auf Englisch",
          "نوشتهٔ تو به انگلیسی",
        )
      : t(
          "Your text in German",
          "Dein Text auf Deutsch",
          "نوشتهٔ تو به آلمانی",
        ),
  );
  const input = el("textarea");
  input.id = "writing-text";
  input.rows = 7;
  input.lang = language;
  input.dir = "ltr";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("autocorrect", "off");
  input.setAttribute("aria-describedby", "writing-counter writing-privacy");
  const counter = el("span", "", "counter");
  counter.id = "writing-counter";
  counter.dir = "ltr";
  const row = el("div", "", "line");
  row.append(label, counter);
  const agree = el("input");
  agree.type = "checkbox";
  agree.id = "writing-consent";
  const consent = caption(agree.id, "");
  consent.className = "consent";
  consent.append(
    agree,
    el(
      "span",
      t(
        "Share this text with the two local models and a teacher on this computer.",
        "Diesen Text mit beiden lokalen Modellen und einer Lehrkraft an diesem Gerät teilen.",
        "این متن را برای دو مدل محلی و یک مدرس روی همین رایانه می‌فرستم.",
      ),
    ),
  );
  const submit = action(
    t("Request teacher feedback", "Feedback anfragen", "درخواست بازخورد مدرس"),
    "primary",
  );
  submit.id = "writing-request";
  const cancel = action(
    t("Withdraw and edit", "Zurückziehen und bearbeiten", "پس گرفتن و ویرایش"),
    "secondary",
  );
  cancel.id = "writing-withdraw";
  const refresh = action(
    t("Check status", "Status prüfen", "بررسی وضعیت"),
    "secondary",
  );
  refresh.id = "writing-refresh";
  const controls = el("div", "", "buttons");
  controls.append(submit, cancel, refresh);
  const state = announcement();
  state.id = "writing-status";
  const valid = el("p", "", "notice error");
  valid.setAttribute("role", "alert");
  const expiry = el("p", "", "expiry");
  const answer = el("section", "", "feedback");
  answer.id = "writing-feedback";
  answer.hidden = true;
  card.append(
    levels,
    hint,
    row,
    input,
    valid,
    consent,
    state,
    expiry,
    answer,
    controls,
  );
  const privacy = el(
    "p",
    t(
      "Avoid personal information. Only the text and level are shared locally. The request expires after one hour. You can withdraw it earlier.",
      "Keine persönlichen Angaben. Nur Text und Niveau werden lokal geteilt. Die Anfrage verfällt nach einer Stunde und lässt sich vorher zurückziehen.",
      "اطلاعات شخصی ننویس. فقط متن و سطح روی همین رایانه به اشتراک گذاشته می‌شوند. درخواست پس از یک ساعت حذف می‌شود و می‌توانی زودتر آن را پس بگیری.",
    ),
  );
  privacy.id = "writing-privacy";
  side.append(
    el(
      "h2",
      t("Who reviews it?", "Wer prüft den Text?", "چه کسی متن را می‌خواند؟"),
    ),
    el(
      "p",
      t(
        "Qwen3.5-27B and Gemma 4 read independently. A teacher checks whether a change is needed and whether it preserves your meaning.",
        "Qwen3.5-27B und Gemma 4 lesen unabhängig. Eine Lehrkraft prüft, ob eine Änderung nötig ist und deine Aussage erhalten bleibt.",
        "دو مدل Qwen3.5-27B و Gemma 4 جداگانه متن را می‌خوانند. مدرس بررسی می‌کند آیا تغییری لازم است و معنی حفظ می‌شود.",
      ),
    ),
    el(
      "h3",
      t(
        "Private to this device",
        "Nur auf diesem Gerät",
        "فقط روی همین دستگاه",
      ),
    ),
    privacy,
    el(
      "p",
      t(
        "Keep this tab open. Reviews do not change lesson progress.",
        "Lass diesen Tab offen. Die Prüfung ändert deinen Lernfortschritt nicht.",
        "این برگه را باز نگه دار. بازبینی روی پیشرفت درس اثری ندارد.",
      ),
      "hint",
    ),
  );
  grid.append(card, side);
  root.append(strip, grid);
  function validate() {
    // Do not truncate a pasted paragraph. Keep the full source visible and
    // prevent submission until the learner has selected a shorter passage.
    const length = input.value.length;
    counter.textContent =
      length.toLocaleString(support) +
      " / " +
      writingLimit.toLocaleString(support);
    const problem =
      length > writingLimit
        ? t(
            "Choose a shorter excerpt. Your text has not been cut.",
            "Wähle einen kürzeren Ausschnitt. Dein Text wurde nicht gekürzt.",
            "یک بخش کوتاه‌تر انتخاب کن. متن بریده نشده است.",
          )
        : length > 0 &&
            (!visibleText(input.value) ||
              !/\p{Script=Latin}/u.test(input.value))
          ? t(
              "Enter plain text in the language you’re practising.",
              "Schreibe einen einfachen Text in der Übungssprache.",
              "متن ساده را به زبان تمرین بنویس.",
            )
          : "";
    valid.textContent = problem;
    input.setAttribute("aria-invalid", String(!!problem));
    submit.disabled = !!token || !length || !!problem || !agree.checked;
  }
  function lock(pending: boolean) {
    levels.disabled = pending;
    input.readOnly = pending;
    // Two rows are a fallback for engines without field-sizing. They can still
    // scroll any long original, and editing restores the full composition area.
    input.rows = pending ? 2 : 7;
    consent.hidden = submit.hidden = pending;
    refresh.hidden = cancel.hidden = !pending;
    cancel.disabled = refresh.disabled = false;
    validate();
  }
  input.oninput = () => {
    validate();
    notice(state, "");
  };
  agree.onchange = validate;
  function reset(message = "") {
    generation++;
    clearTimeout(timer);
    remember("");
    displayed = "";
    answer.replaceChildren();
    answer.hidden = true;
    agree.checked = false;
    expiry.textContent = "";
    notice(state, message);
    cancel.textContent = t(
      "Withdraw and edit",
      "Zurückziehen und bearbeiten",
      "پس گرفتن و ویرایش",
    );
    showStep("draft");
    lock(false);
  }
  // A late poll can neither restore withdrawn feedback nor overwrite new text.
  // Polling fetches status only. It never submits or re-runs either model.
  async function check(first = false, restore = false) {
    if (!token) return;
    const call = ++generation;
    clearTimeout(timer);
    refresh.disabled = true;
    const { status, body } = await send(
      first
        ? { action: "request", token, text: input.value, level, consent: true }
        : { action: "status", token },
    );
    if (call !== generation) return;
    refresh.disabled = false;
    if (status === 404 || status === 409 || status === 400 || status === 429) {
      reset(
        status === 429
          ? t(
              "Local review is busy. Please try again later.",
              "Die lokale Prüfung ist ausgelastet. Versuche es später erneut.",
              "صف بازبینی پر است. کمی بعد دوباره تلاش کن.",
            )
          : status === 400
            ? t(
                "Check your text and level.",
                "Prüfe Text und Niveau.",
                "متن و سطح را بررسی کن.",
              )
            : t(
                "This review is no longer available.",
                "Diese Anfrage ist nicht mehr verfügbar.",
                "این درخواست دیگر در دسترس نیست.",
              ),
      );
      return;
    }
    if (
      status >= 400 ||
      !isWritingLevel(body.level) ||
      !visibleText(body.text) ||
      typeof body.expires !== "number" ||
      typeof body.stage !== "string" ||
      !Object.hasOwn(messages, body.stage)
    ) {
      notice(state, connectionProblem, true);
      return;
    }
    if (restore || !input.value) {
      input.value = body.text;
      level = body.level;
      hint.textContent = prompts[level];
      for (const o of options) o.checked = o.value === level;
      validate();
    }
    if (input.value !== body.text || body.level !== level) {
      notice(state, connectionProblem, true);
      return;
    }
    showStep(body.stage);
    notice(state, messages[body.stage]!, body.stage === "unavailable");
    expiry.textContent =
      t("Review expires at ", "Anfrage endet um ", "زمان حذف درخواست ") +
      new Date(body.expires).toLocaleTimeString(support, {
        hour: "2-digit",
        minute: "2-digit",
      });
    if (body.stage === "reviewed" && displayed !== "reviewed") {
      const feedback = approvedFeedback(body);
      if (!feedback) {
        notice(state, connectionProblem, true);
        return;
      }
      presentFeedback(answer, feedback, input.value);
      cancel.textContent = t(
        "Remove review and edit",
        "Prüfung löschen und bearbeiten",
        "حذف بازبینی و ویرایش",
      );
    }
    displayed = body.stage;
    if (body.stage === "reviewed" || body.stage === "unavailable") {
      refresh.hidden = true;
      timer = setTimeout(
        () => void check(),
        Math.max(1000, body.expires - Date.now() + 100),
      );
    } else
      timer = setTimeout(
        () => void check(),
        body.stage === "teacher" ? 4000 : 1800,
      );
  }
  submit.onclick = () => {
    if (submit.disabled || !agree.checked || token) return;
    remember(
      Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join(""),
    );
    lock(true);
    showStep("queued");
    notice(state, messages.queued!);
    void check(true);
  };
  refresh.onclick = () => void check();
  cancel.onclick = async () => {
    if (!token) return;
    const call = ++generation;
    clearTimeout(timer);
    cancel.disabled = refresh.disabled = true;
    const result = await send({ action: "withdraw", token });
    if (call !== generation) return;
    if (result.status === 200 || result.status === 404) {
      reset(
        t(
          "Review removed. Your text is still here.",
          "Prüfung entfernt. Dein Text ist noch da.",
          "بازبینی حذف شد. متن خودت همچنان اینجاست.",
        ),
      );
      input.focus();
    } else {
      notice(
        state,
        t(
          "Withdrawal could not be confirmed. Retry or wait for expiry.",
          "Rücknahme nicht bestätigt. Versuche es erneut oder warte auf den Ablauf.",
          "حذف درخواست تأیید نشد. دوباره تلاش کن یا تا پایان مهلت صبر کن.",
        ),
        true,
      );
      cancel.disabled = refresh.disabled = false;
    }
  };
  // Only a new tab explicitly opened from an eligible lesson listens for its
  // exact one-use draft. Never replace a typed response or a resumed request.
  const handoff = location.hash.slice(1);
  if (/^draft-[0-9a-f-]{36}$/u.test(handoff)) {
    history.replaceState(null, "", location.pathname + location.search);
    if (!token && typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel(handoff);
      const close = setTimeout(() => channel.close(), 12000);
      channel.onmessage = (event) => {
        if (
          !token &&
          !input.value &&
          isRecord(event.data) &&
          typeof event.data.text === "string"
        ) {
          input.value = event.data.text;
          validate();
        }
        clearTimeout(close);
        channel.close();
      };
      channel.postMessage("ready");
    }
  }
  showStep("draft");
  lock(!!token);
  if (token) void check(false, true);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && token) void check();
  });
}
