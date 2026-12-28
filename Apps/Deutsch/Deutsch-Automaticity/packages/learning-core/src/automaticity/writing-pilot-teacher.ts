import { isRecord } from "./contracts";
import {
  watchStaffSession,
  broadcastStaffLogout,
} from "./staff-session-client";
import {
  action,
  announcement,
  caption,
  categoryLabels,
  connectionProblem,
  el,
  heading,
  // Mark the quoted grammar focus with the course language, independently of the guide.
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
  reviewFocus,
  visibleText,
  writingCategories,
  type Decision,
  type Proposal,
  type Reading,
  type ReviewRow,
} from "../writing-pilot-contract";

// Explain why a fluent draft can still be unsafe. Flags are review prompts,
// never statements that the learner was wrong or that a model was right.
const warnings: Record<string, string> = {
  "quantity or time": t(
    "A number or date changed.",
    "Zahl oder Datum verändert.",
    "عدد یا تاریخ تغییر کرده است.",
  ),
  "scope or modality": t(
    "Check negation, scope and certainty.",
    "Verneinung, Geltungsbereich und Sicherheit prüfen.",
    "نفی، دامنه و میزان قطعیت را بررسی کن.",
  ),
  "capitalised words": t(
    "A name or capitalised word changed.",
    "Name oder großgeschriebenes Wort verändert.",
    "نام یا واژه‌ای با حرف بزرگ تغییر کرده است.",
  ),
  "number shift": t(
    "A singular or plural reference may have changed.",
    "Möglicher Wechsel zwischen Singular und Plural.",
    "ممکن است مفرد و جمع عوض شده باشند.",
  ),
  quotation: t(
    "The quotation changed.",
    "Zitat verändert.",
    "نقل‌قول تغییر کرده است.",
  ),
  // A held edit is uncertainty about the model, not an error by the writer.
  subject: t(
    "I couldn’t confirm that this verb needs to change. Check which subject controls it.",
    "Die Änderung ist nicht eindeutig. Prüfe, welches Subjekt zu diesem Verb gehört.",
    "ضرورت تغییر فعل روشن نیست. بررسی کن که فعل با کدام فاعل هماهنگ می‌شود.",
  ),
  // Context flags are private and visible only after a teacher's
  // independent reading. No warning labels the learner or assigns a score.
  "residual-grammar": t(
    "A separate grammar issue may remain after the proposed edit. Check the rest of the draft before sending a note.",
    "Auch nach der Änderung gibt es einen weiteren Grammatikhinweis. Prüfe den übrigen Text vor deiner Rückmeldung.",
    "پس از این ویرایش هنوز یک نکتهٔ دستوری دیگر باقی می‌ماند. پیش از نوشتن بازخورد، بقیهٔ متن را هم بررسی کن.",
  ),
  "context-unclear": t(
    "The grammar check found more than one possible reading. Ask about the intended meaning first.",
    "Die Grammatikprüfung erkennt mehrere Lesarten. Frage zuerst nach der gemeinten Bedeutung.",
    "بررسی دستوری بیش از یک برداشت ممکن پیدا کرد. اول از زبان‌آموز دربارهٔ منظورش بپرس.",
  ),
  "grammar-conflict": t(
    "The proposed edit conflicts with a local grammar or meaning check. Compare the subject, verb and intended meaning.",
    "Die Änderung widerspricht der lokalen Grammatik- oder Bedeutungsprüfung. Vergleiche Subjekt, Verb und Aussage.",
    "این پیشنهاد با بررسی محلیِ دستور یا معنی سازگار نیست. فاعل، فعل و منظور جمله را مقایسه کن.",
  ),
  "grammar-omitted": t(
    "The local check flagged a possible issue in the original. Check it before relying on a suggestion to keep the draft.",
    "Die lokale Prüfung sieht einen möglichen Fehler im Original. Prüfe ihn vor der Entscheidung, den Text beizubehalten.",
    "بررسی محلی یک ایراد احتمالی در متن اولیه پیدا کرد. پیش از تأیید حفظ متن، آن را بررسی کن.",
  ),
  "alternative-risk": t(
    "Gemma’s separate rewrite also falls outside the permitted edit. Check the wording and meaning.",
    "Auch die abweichende Fassung von Gemma geht über die erlaubte Änderung hinaus. Prüfe Wortlaut und Bedeutung.",
    "بازنویسی متفاوتِ جما هم از محدودهٔ ویرایش مجاز خارج است. واژه‌ها و معنی را بررسی کن.",
  ),
  "context-unavailable": t(
    "The local comparison could not finish. Only a teacher’s note or question can be shared.",
    "Der lokale Vergleich konnte nicht abgeschlossen werden. Nur ein eigener Hinweis oder eine Rückfrage ist möglich.",
    "بررسی محلی کامل نشد. فقط یادداشت یا پرسش خودت را می‌توانی بفرستی.",
  ),
  // A valid spelling preference never warrants changing the student's dialect.
  "regional-spelling": t(
    "A difference between British and American spelling is not a grammar error. Keep the writer's spelling.",
    "Britische und amerikanische Schreibweisen sind möglich. Behalte die Variante im Text bei.",
    "تفاوت املای بریتانیایی و آمریکایی خطای دستور زبان نیست. املای انتخابی زبان‌آموز را حفظ کن.",
  ),
  disagree: t(
    "The two suggestions differ.",
    "Die Vorschläge unterscheiden sich.",
    "پیشنهاد دو مدل متفاوت است.",
  ),
  invalid: t(
    "A model response was incomplete.",
    "Eine Modellantwort war unvollständig.",
    "پاسخ یک مدل ناقص است.",
  ),
  uncertain: t(
    "At least one model was unsure.",
    "Mindestens ein Modell war unsicher.",
    "حداقل یک مدل مطمئن نبود.",
  ),
  review: t(
    "Gemma did not confirm the edit.",
    "Gemma hat die Änderung nicht bestätigt.",
    "جما تغییر را تأیید نکرد.",
  ),
  wording: t(
    "The change goes beyond a narrow inflection edit.",
    "Die Änderung geht über eine einfache Flexionskorrektur hinaus.",
    "تغییر فراتر از اصلاح محدودِ صرف واژه است.",
  ),
  structure: t(
    "Structure or word order changed.",
    "Satzbau oder Reihenfolge verändert.",
    "ساختار یا ترتیب واژه‌ها تغییر کرده است.",
  ),
  "unsafe-text": t(
    "The reply contained unsupported characters.",
    "Nicht unterstützte Zeichen in der Antwort.",
    "پاسخ دارای نویسه‌های نامعتبر است.",
  ),
};
const choices: Record<Reading, string> = {
  edit: t("A correction is necessary", "Korrektur nötig", "اصلاح لازم است"),
  keep: t("No change needed", "Keine Änderung nötig", "تغییر لازم نیست"),
  unclear: t("Meaning unclear", "Bedeutung unklar", "منظور روشن نیست"),
};
const decisions: Record<Decision, string> = {
  suggest: t(
    "Share this minimal edit",
    "Diese kleine Änderung vorschlagen",
    "همین اصلاح محدود را پیشنهاد بده",
  ),
  keep: t(
    "Keep the original wording",
    "Original beibehalten",
    "متن اصلی را حفظ کن",
  ),
  clarify: t(
    "Send a note or question only",
    "Nur Hinweis oder Rückfrage senden",
    "فقط یادداشت یا پرسش بفرست",
  ),
};
function proposal(name: string, value: Proposal | null, source: string) {
  const box = el("section", "", "proposal");
  const title = el("h3", name);
  title.dir = "ltr";
  box.append(title);
  if (value?.action === "edit")
    box.append(textBlock(value.replacement, source));
  else
    box.append(
      el(
        "p",
        value?.action === "keep"
          ? choices.keep
          : value?.action === "unsure"
            ? choices.unclear
            : warnings.invalid!,
      ),
    );
  return box;
}

// Use a single directional text renderer for a question or a point
// matched to an exact span in the original passage.
function explanationLine(advice: string) {
  // Explanations use text nodes only. Isolate Latin examples in a Persian
  // question so punctuation in the surrounding sentence remains readable.
  const body = el("p");
  if (support === "fa") {
    for (const segment of advice.split(
      /(\p{Script=Latin}[\p{Script=Latin}’' -]*\p{Script=Latin}|\p{Script=Latin})/gu,
    )) {
      if (!segment) continue;
      if (/^\p{Script=Latin}/u.test(segment)) {
        const sample = el("bdi", segment);
        sample.dir = "ltr";
        sample.lang = language;
        body.append(sample);
      } else body.append(segment);
    }
  } else body.textContent = advice;
  body.lang = support;
  body.dir = support === "fa" ? "rtl" : "ltr";
  return body;
}

// Expose one local observation only after the independent reading. No
// replacement is copied into the note, the decision or a student response.
// Explicit language boundaries keep an English/German span legible in RTL.
function privateCheck(row: ReviewRow) {
  const guidance = row.guidance,
    advice = guidance?.explanation?.[support];
  if (!row.initial || !row.comparison || !visibleText(advice, 800)) return;
  const panel = el("details");
  panel.dataset.grammarCheck = "";
  panel.lang = support;
  panel.dir = support === "fa" ? "rtl" : "ltr";
  const label = guidance?.focus
    ? t("Grammar to review", "Grammatik prüfen", "نکتهٔ دستوری برای بررسی")
    : t("Clarify the meaning", "Bedeutung klären", "رفع ابهام در معنی");
  const summary = el("summary", label);
  if (visibleText(guidance?.focus, 96) && row.text.includes(guidance.focus)) {
    const focus = el("bdi", guidance.focus);
    focus.lang = language;
    focus.dir = "ltr";
    summary.append(" · ", focus);
  }
  const body = explanationLine(advice);
  panel.append(summary, body);
  return panel;
}

// Review questions are authored in the selected guide language. A
// corroborated rule has its own explanation and needs no extra question.
type Focus = NonNullable<ReturnType<typeof reviewFocus>>;
const questions: Record<Focus, string> = {
  reference: t(
    "Is this a particular person or thing the reader can identify?",
    "Ist eine bestimmte Person oder Sache gemeint, die der Leser kennt?",
    "آیا منظور شخص یا چیز مشخصی است که خواننده می‌شناسد؟",
  ),
  case: t(
    "Which case is needed here, and what are the noun’s gender and number?",
    "Welcher Fall passt hier zu Genus und Zahl des Nomens?",
    "چه حالتی لازم است و جنس و شمار اسم چیست؟",
  ),
  sound: t(
    "Does the next spoken sound start with a vowel or a consonant?",
    "Beginnt das nächste Wort mit einem Vokal- oder Konsonantenlaut?",
    "تلفظ واژهٔ بعدی با صدای واکه شروع می‌شود یا همخوان؟",
  ),
  agreement: t(
    "Which subject controls this verb, and what are its person and number?",
    "Zu welchem Subjekt gehört das Verb? Welche Person und Zahl hat es?",
    "نهاد این فعل کدام است و چه شخص و شماری دارد؟",
  ),
  number: t(
    "Is this a noun or a verb? Which word determines its number?",
    "Ist das ein Nomen oder ein Verb? Welches Wort bestimmt den Numerus?",
    "این واژه اسم است یا فعل؟ کدام کلمه شمار آن را تعیین می‌کند؟",
  ),
  capital: t(
    "Does the word need a capital here because of its role or position?",
    "Verlangt die Funktion oder Stellung des Wortes hier einen Großbuchstaben?",
    "نقش یا جایگاه این واژه در جمله به حرف بزرگ نیاز دارد؟",
  ),
  comma: t(
    "What does the comma separate here? Is it required or optional?",
    "Was trennt das Komma hier? Ist es nötig oder freiwillig?",
    "ویرگول اینجا چه بخش‌هایی را جدا می‌کند؟ اجباری است یا اختیاری؟",
  ),
  scope: t(
    "Does this change what is possible, required, limited or denied?",
    "Ändert sich, was möglich, nötig, eingeschränkt oder verneint ist?",
    "آیا این تغییر، امکان، الزام، محدودیت یا نفی را عوض می‌کند؟",
  ),
  quantity: t(
    "Are the amount, unit and date still the ones the writer gave?",
    "Sind Menge, Einheit und Datum gegenüber dem Original unverändert?",
    "آیا مقدار، واحد و تاریخ با متن اصلی یکی است؟",
  ),
  name: t(
    "Could the original be a name or an accepted technical term?",
    "Könnte das Original ein Name oder ein Fachbegriff sein?",
    "ممکن است واژهٔ اصلی اسم خاص یا اصطلاح تخصصی باشد؟",
  ),
  conflict: t(
    "Which reading fits the writer’s intention? Is more context needed?",
    "Welche Lesart passt zur Absicht? Fehlt noch Kontext?",
    "کدام برداشت با منظور نویسنده سازگار است؟ آیا توضیح بیشتری لازم است؟",
  ),
  omission: t(
    "Would removing these words change the meaning or emphasis?",
    "Würde beim Streichen Bedeutung oder Betonung verloren gehen?",
    "آیا با حذف این بخش معنی یا تأکید جمله عوض می‌شود؟",
  ),
  preposition: t(
    "Which verb or phrase determines the preposition? Does the relation change?",
    "Wovon hängt die Präposition ab? Ändert sich die Beziehung?",
    "کدام فعل یا عبارت حرف اضافه را تعیین می‌کند؟ آیا رابطه عوض می‌شود؟",
  ),
};

// Bind every fragment to the immutable original. Never interpret a model
// response as markup, a share action, or a score. A native disclosure keeps
// the independent reading and the teacher's decision easy to reach.
function comparisonDetails(row: ReviewRow) {
  const result = row.linked;
  if (
    !row.initial ||
    !row.comparison ||
    !result ||
    !Array.isArray(result.spans) ||
    !result.spans.length ||
    result.spans.length > 16
  )
    return;
  const pane = el("details");
  pane.dataset.linkedReview = "";
  pane.lang = support;
  pane.dir = support === "fa" ? "rtl" : "ltr";
  const count = result.spans.length;
  pane.append(
    el(
      "summary",
      t(
        "Compare edits by position",
        "Änderungen im Text vergleichen",
        "مقایسهٔ تغییرها در متن",
      ) +
        " · " +
        count.toLocaleString(support),
    ),
  );
  // Keep Persian instructions separate from the edited English or German,
  // including short punctuation-only edits and the unmodified context.
  const quote = (value: string) => {
    const node = el("bdi", value);
    node.dir = "ltr";
    node.lang = language;
    return node;
  };
  const list = el("ol");
  // Repeated article edits share one check, even on a narrow phone.
  const asked = new Set<Focus>();
  let at = 0;
  for (const span of result.spans) {
    const { start, end, qwen, gemma, local } = span;
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < at ||
      end < start ||
      end > row.text.length ||
      typeof qwen !== "string" ||
      typeof gemma !== "string" ||
      (local !== undefined && typeof local !== "string")
    )
      return;
    at = end;
    // Quote whole neighbouring words where possible. A vertical line shows
    // an insertion point, e.g. a missing comma before the next clause.
    const source = row.text.slice(start, end),
      item = el("li"),
      line = quote("");
    const left =
      row.text.slice(0, start).match(/(?:\S+\s+){0,2}\S*$/u)?.[0] ?? "";
    const right = row.text.slice(end).match(/^\S*(?:\s+\S+){0,2}/u)?.[0] ?? "";
    line.append(left, el("mark", source || "│"), right);
    const title = el("p", "", "position");
    const agree = qwen === gemma && qwen !== source;
    title.append(
      el(
        "strong",
        // A tie in the alignment is not agreement about a position.
        result.held === "position"
          ? t("Possible position", "Mögliche Stelle", "جای احتمالی تغییر")
          : agree
            ? t("Both models", "Beide Modelle", "توافق دو مدل")
            : qwen === source || gemma === source
              ? t(
                  "Different coverage",
                  "Unterschiedliche Abdeckung",
                  "تفاوت در تشخیص",
                )
              : t(
                  "Conflicting edits",
                  "Abweichende Änderungen",
                  "اختلاف در اصلاح",
                ),
      ),
      line,
    );
    item.append(title);
    // A missing model edit and a deletion have different meanings. Spell
    // them out rather than using colour or an empty cell.
    const values = el("dl");
    const entry = (name: string, value: string) => {
      const term = el("dt", name),
        body = el("dd");
      // A screen reader may skip an isolated comma, especially in RTL.
      if (source === "" && value === ",")
        body.textContent = t(
          "Insert a comma",
          "Komma einfügen",
          "ویرگول اضافه کن",
        );
      else if (value === source)
        body.textContent = t("Unchanged", "Unverändert", "بدون تغییر");
      else if (value === "") body.textContent = t("Remove", "Entfernen", "حذف");
      else if (!value.trim())
        body.textContent = t("Space", "Leerzeichen", "فاصله");
      else body.append(quote(value));
      values.append(term, body);
    };
    // Group identical evidence once so a short change never looks like two.
    if (agree)
      entry(
        local === qwen
          ? t(
              "Both + local check",
              "Beide + lokale Prüfung",
              "هر دو مدل و بررسی محلی",
            )
          : "Qwen + Gemma",
        qwen,
      );
    else {
      entry("Qwen", qwen);
      entry("Gemma", gemma);
    }
    if (local !== undefined && local !== source && (!agree || local !== qwen))
      entry(t("Local check", "Lokale Prüfung", "بررسی محلی"), local);
    item.append(values);
    // Only rule text tied to this corroborated change is explanatory.
    // Never reuse it in the teacher's note or render model text as HTML.
    const reason = span.lesson?.[support];
    // A three-way match can explain a single change without validating
    // an incomplete draft. Recheck the position before displaying a note.
    const full = result.basis && visibleText(result.draft);
    const partial =
      result.held === "coverage" && agree && local === qwen && !result.draft;
    if ((full || partial) && visibleText(reason, 600)) {
      const lesson = explanationLine(reason);
      lesson.dataset.positionLesson = "";
      item.append(lesson);
    } else if (result.held !== "position") {
      // A repeated word with uncertain offsets cannot support a local
      // question. For the other rows, ask once per topic in this draft.
      const focus = reviewFocus(language, source, qwen, gemma);
      if (focus && !asked.has(focus)) {
        asked.add(focus);
        const prompt = el("p", questions[focus], "hint");
        prompt.dataset.positionCheck = focus;
        prompt.lang = support;
        prompt.dir = support === "fa" ? "rtl" : "ltr";
        item.append(prompt);
      }
    }
    list.append(item);
  }
  pane.append(list);
  // No review draft is selectable. The normal server-enforced controls
  // remain below this section even when all three readings agree.
  if (visibleText(result.draft) && result.basis) {
    const label =
      result.basis === "both"
        ? t(
            "Both drafts match. Check the meaning before writing your note.",
            "Beide Entwürfe stimmen überein. Prüfe vor deinem Hinweis die Bedeutung.",
            "دو نسخه یکسان‌اند. پیش از نوشتن بازخورد، معنی را بررسی کن.",
          )
        : t(
            "Local draft with support from both models. Check every change.",
            "Lokal erstellter Entwurf mit Hinweisen beider Modelle. Prüfe jede Änderung.",
            "پیشنهاد محلی بر اساس شواهد هر دو مدل است. هر تغییر را جداگانه بررسی کن.",
          );
    pane.append(
      el(
        "p",
        t("Teacher only", "Nur für Lehrkräfte", "فقط برای مدرس") +
          " · " +
          label,
        "hint",
      ),
      textBlock(result.draft, row.text),
    );
  } else {
    const reason =
      result.held === "position"
        ? t(
            "Check the position of repeated words.",
            "Prüfe die Position wiederholter Wörter.",
            "جای واژه‌های تکراری را بررسی کن.",
          )
        : result.held === "conflict"
          ? t(
              "The readings conflict here.",
              "Die Vorschläge widersprechen sich.",
              "پیشنهادها با هم تعارض دارند.",
            )
          : result.held === "coverage"
            ? t(
                "Some changes lack independent support.",
                "Einige Änderungen sind nicht unabhängig belegt.",
                "بعضی از تغییرها شاهد مستقل ندارند.",
              )
            : t(
                "Check meaning and grammar in context.",
                "Prüfe Bedeutung und Grammatik im Zusammenhang.",
                "معنی و دستور را در بافت جمله بررسی کن.",
              );
    pane.append(
      el(
        "p",
        t(
          "No combined draft.",
          "Kein gemeinsamer Entwurf.",
          "نسخهٔ ترکیبی ساخته نشد.",
        ) +
          " " +
          reason,
        "hint",
      ),
    );
  }
  return pane;
}

export function startTeacher() {
  heading(true);
  const controls = el("div", "", "line tools"),
    status = announcement(),
    refresh = action(t("Refresh", "Aktualisieren", "تازه‌سازی"), "secondary");
  const logout = action(t("Sign out", "Abmelden", "خروج"), "quiet");
  const buttons = el("div", "", "buttons");
  buttons.append(refresh, logout);
  controls.append(status, buttons);
  const inbox = el("div", "", "inbox");
  root.append(controls, inbox);
  let visible = "",
    timer: ReturnType<typeof setTimeout> | undefined,
    revoked = false,
    generation = 0;
  // Remove private data on logout, a revoked cookie or a failed session check.
  // Reuse the existing staff guard so a second tab can revoke this one too.
  const revoke = () => {
    if (revoked) return;
    revoked = true;
    generation++;
    clearTimeout(timer);
    inbox.replaceChildren();
    location.replace("/staff?returnTo=%2Fstaff%2Fwriting");
  };
  const release = watchStaffSession(
    "/staff/writing",
    (data) => {
      if (data.role !== "teacher") revoke();
    },
    revoke,
  );
  logout.onclick = async () => {
    try {
      const r = await fetch("/api/staff-session", {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok) throw Error("Logout");
      broadcastStaffLogout();
      revoke();
    } catch {
      notice(status, connectionProblem, true);
    }
  };
  window.addEventListener("pagehide", () => {
    release();
    generation++;
    clearTimeout(timer);
    inbox.replaceChildren();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  refresh.onclick = () => void update();

  function render(row: ReviewRow) {
    const card = el("article", "", "paper review");
    card.dataset.review = row.id;
    const label = el(
      "p",
      row.level +
        " · " +
        t("Expires ", "Läuft ab um ", "حذف در ") +
        // Use the reader's chosen language for the same clock as the writer.
        new Date(row.expires).toLocaleTimeString(support, {
          hour: "2-digit",
          minute: "2-digit",
        }),
      "eyebrow",
    );
    const title = el("h2", t("Original text", "Originaltext", "متن اصلی"));
    title.tabIndex = -1;
    card.append(label, title, textBlock(row.text));
    const result = announcement();
    let pending = false;
    async function commit(command: Record<string, unknown>) {
      if (pending || revoked) return;
      pending = true;
      const reply = await send({ ...command, id: row.id });
      pending = false;
      if (revoked) return;
      if (reply.status === 403) {
        revoke();
        return;
      }
      if (reply.status === 200) {
        await update();
        const next = inbox.querySelector<HTMLElement>(
          '[data-review="' + row.id + '"] h2',
        );
        if (next) next.focus();
        else {
          refresh.focus();
          notice(
            status,
            t(
              "Feedback sent. No grade was recorded.",
              "Feedback gesendet. Keine Note vergeben.",
              "بازخورد ارسال شد. نمره‌ای ثبت نشد.",
            ),
          );
        }
      } else if (reply.status === 404 || reply.status === 409) {
        await update();
        notice(
          status,
          t(
            "The request changed or expired. Please check the queue.",
            "Anfrage geändert oder abgelaufen. Bitte Liste prüfen.",
            "وضعیت درخواست تغییر کرده یا مهلت آن پایان یافته است. فهرست را بررسی کن.",
          ),
          true,
        );
      } else notice(result, connectionProblem, true);
    }
    if (!row.initial || !row.comparison) {
      // The first impression is committed on the server before any model draft
      // is disclosed. None of these buttons sends feedback to the learner.
      card.append(
        el(
          "h3",
          t("Your first reading", "Deine erste Einschätzung", "نظر اولیهٔ تو"),
        ),
        el(
          "p",
          t(
            "Choose once to reveal the suggestions. This stays private.",
            "Einmal auswählen, um Vorschläge zu sehen. Diese Einschätzung bleibt privat.",
            "یک گزینه را انتخاب کن تا پیشنهادها نمایان شوند. این نظر خصوصی است و تغییر نمی‌کند.",
          ),
          "hint",
        ),
      );
      const group = el("div", "", "buttons");
      for (const initial of ["edit", "keep", "unclear"] as const) {
        const read = action(choices[initial], "secondary");
        read.dataset.first = initial;
        read.onclick = () => void commit({ action: "reveal", initial });
        group.append(read);
      }
      card.append(group, result);
      return card;
    }
    const pair = row.comparison;
    const eligible =
      pair.eligible && row.initial === "edit" && pair.qwen?.action === "edit";
    const first = el("p", "", "hint");
    first.append(
      t("First reading · ", "Erste Einschätzung · ", "نظر اولیه · "),
      el("strong", choices[row.initial]),
    );
    const proposals = el("div", "", "proposals");
    proposals.append(
      proposal("Qwen3.5-27B", pair.qwen, row.text),
      proposal("Gemma 4", pair.gemma, row.text),
    );
    card.append(first, proposals);
    // A positive second vote is disclosed only as a review signal. Independent
    // disagreement, a teacher objection or a veto always removes the edit option.
    const gate = el("section", "", eligible ? "gate" : "gate held");
    gate.append(
      el(
        "h3",
        eligible
          ? t(
              "Check this edit before sharing",
              "Änderung vor dem Teilen prüfen",
              "پیش از ارسال، ویرایش را بررسی کن",
            )
          : t(
              "No model edit can be shared",
              "Kein Modellvorschlag freigegeben",
              "امکان ارسال ویرایش مدل وجود ندارد",
            ),
      ),
    );
    const warningsHere = pair.flags
      .map((f) => warnings[f])
      .filter((v): v is string => !!v);
    if (pair.vote === "accept")
      gate.append(
        el(
          "p",
          t(
            "Gemma also supported the Qwen edit. Check it independently.",
            "Gemma hat die Qwen-Änderung zusätzlich bestätigt. Prüfe sie selbst.",
            "جما پیشنهاد کوئن را نیز تأیید کرده است. خودت آن را مستقل بررسی کن.",
          ),
        ),
      );
    if (warningsHere.length) gate.append(el("p", warningsHere.join(" ")));
    else if (!eligible)
      gate.append(
        el(
          "p",
          row.initial !== "edit"
            ? t(
                "Your first reading did not establish a necessary edit.",
                "Deine erste Einschätzung ergab keine notwendige Korrektur.",
                "طبق نظر اولیهٔ تو نیاز به اصلاح قطعی نیست.",
              )
            : t(
                "There is no matching, verified edit.",
                "Es liegt keine übereinstimmende geprüfte Änderung vor.",
                "پیشنهاد مشترک تأییدشده‌ای وجود ندارد.",
              ),
        ),
      );
    // The local note is private and independent of all decision controls.
    const guidance = privateCheck(row);
    if (guidance) gate.append(guidance);
    card.append(gate);
    // Keep multi-edit inspection separate from the sharing decision.
    const details = comparisonDetails(row);
    if (details) card.append(details);

    // The teacher must choose an outcome, describe the point and explicitly check
    // meaning. No approval option is selected in advance, even after agreement.
    const group = el("fieldset", "", "decisions");
    group.append(
      el(
        "legend",
        t(
          "What should the learner see?",
          "Was soll die lernende Person sehen?",
          "زبان‌آموز چه ببیند؟",
        ),
      ),
    );
    let decision: Decision | undefined;
    const categories = el("select");
    categories.id = "category-" + row.id;
    const option = el(
      "option",
      t("Choose a focus", "Schwerpunkt wählen", "انتخاب موضوع"),
    );
    option.value = "";
    categories.append(option);
    for (const category of writingCategories) {
      const item = el("option", categoryLabels[category]);
      item.value = category;
      categories.append(item);
    }
    const note = el("textarea");
    note.rows = 3;
    note.maxLength = 600;
    note.dir = "auto";
    note.id = "note-" + row.id;
    note.autocomplete = "off";
    const check = el("input");
    check.type = "checkbox";
    check.id = "checked-" + row.id;
    const confirm = caption(check.id, "");
    confirm.className = "consent";
    confirm.append(
      check,
      el(
        "span",
        t(
          "I checked necessity, who did what, names, time, quantity, negation, certainty and quotations.",
          "Ich habe Notwendigkeit, Rollen, Namen, Zeit, Mengen, Verneinung, Gewissheit und Zitate geprüft.",
          "ضرورت ویرایش، نقش افراد، نام‌ها، زمان، تعداد، نفی، قطعیت و نقل‌قول‌ها را بررسی کردم.",
        ),
      ),
    );
    const submit = action(
      t("Send teacher feedback", "Feedback senden", "ارسال بازخورد مدرس"),
      "primary",
    );
    submit.dataset.sendFeedback = "";
    const validate = () => {
      submit.disabled =
        !decision ||
        !check.checked ||
        !categories.value ||
        !visibleText(note.value, 600) ||
        pending;
    };
    for (const value of ["suggest", "keep", "clarify"] as const) {
      if (value === "suggest" && !eligible) continue;
      const radio = el("input");
      radio.type = "radio";
      radio.name = "decision-" + row.id;
      radio.value = value;
      radio.onchange = () => {
        decision = value;
        check.checked = false;
        validate();
      };
      const line = el("label");
      line.append(radio, el("span", decisions[value]));
      group.append(line);
    }
    // An altered note must be checked again before the final release.
    const changed = () => {
      check.checked = false;
      validate();
    };
    categories.onchange = changed;
    note.oninput = changed;
    check.onchange = validate;
    submit.onclick = async () => {
      if (!decision || submit.disabled) return;
      submit.disabled = true;
      await commit({
        action: "decide",
        category: categories.value,
        decision,
        note: note.value,
        checked: check.checked,
      });
      validate();
    };
    validate();
    card.append(
      group,
      caption(
        categories.id,
        t("Feedback focus", "Schwerpunkt", "موضوع بازخورد"),
      ),
      categories,
      caption(
        note.id,
        t(
          "Explain the point in your own words",
          "Erkläre den Hinweis in eigenen Worten",
          "نکته را با بیان خودت توضیح بده",
        ),
      ),
      note,
      confirm,
      result,
      submit,
    );
    return card;
  }

  async function update() {
    if (revoked) return;
    const call = ++generation;
    clearTimeout(timer);
    const { status: code, body } = await send({ action: "queue" });
    if (call !== generation || revoked) return;
    if (code === 403 || code === 401) {
      revoke();
      return;
    }
    if (
      code !== 200 ||
      !Array.isArray(body.rows) ||
      typeof body.processing !== "number"
    ) {
      notice(status, connectionProblem, true);
      inbox.replaceChildren();
      visible = "";
    } else {
      const rows = body.rows.filter(
        (row: unknown): row is ReviewRow =>
          isRecord(row) &&
          typeof row.id === "string" &&
          /^[a-f0-9-]{36}$/u.test(row.id) &&
          visibleText(row.text) &&
          isWritingLevel(row.level) &&
          typeof row.expires === "number",
      );
      const count = rows.length;
      notice(
        status,
        t(
          `Ready for review · ${count}   In progress · ${body.processing}`,
          `Bereit · ${count}   In Arbeit · ${body.processing}`,
          `آمادهٔ بازبینی · ${count.toLocaleString("fa")}   در حال بررسی · ${body.processing.toLocaleString("fa")}`,
        ),
      );
      // Keep an in-progress human note intact while another request arrives.
      const signature = JSON.stringify(rows.map((r) => [r.id, r.initial]));
      if (signature !== visible) {
        visible = signature;
        for (const existing of Array.from(inbox.children)) {
          const id = existing.getAttribute("data-review");
          if (!id || !rows.some((r) => r.id === id)) existing.remove();
        }
        if (!count)
          inbox.append(
            el(
              "p",
              t(
                "No writing is waiting. Learners can request feedback from Writing or an open B2–C2 exercise.",
                "Keine Texte in der Liste. Anfragen sind beim Schreiben oder in offenen Aufgaben ab B2 möglich.",
                "نوشته‌ای در صف نیست. زبان‌آموز می‌تواند از بخش نوشتن یا تمرین آزاد سطح B2 تا C2 درخواست بدهد.",
              ),
              "paper",
            ),
          );
        for (const row of rows) {
          const existing = inbox.querySelector<HTMLElement>(
            '[data-review="' + row.id + '"]',
          );
          if (!existing) inbox.append(render(row));
          else if (row.initial && existing.querySelector("[data-first]"))
            existing.replaceWith(render(row));
        }
      }
    }
    timer = setTimeout(() => void update(), 3500);
  }
  void update();
}
