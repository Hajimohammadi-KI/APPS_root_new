import { c2TransferGuidance } from "./c2-transfer-guidance";
import c2Prompts from "./c2-writing-revision-prompts.json";
import { saveFollowupDraft } from "./conversation-followup-store";
import { readSupportLanguage, type SupportLanguage } from "./support-language";

export interface WritingRevisionSource {
  readonly language: "en" | "de";
  readonly level: string;
  readonly topic: string;
  readonly rule: string;
  readonly task: {
    readonly modality: string;
    readonly answerPolicy: string;
    readonly prompt: string;
    readonly sourceId: string;
  };
  readonly response: string;
  readonly attemptId: string;
  readonly taskId: string;
  readonly taskVersion: string;
  readonly responseSha256: string;
  readonly rubricVersion: string;
}
type CriterionId = "task" | "pattern" | "revision";
interface Criterion {
  readonly id: CriterionId;
  readonly title: string;
  readonly prompt: string;
  readonly language: SupportLanguage;
}
export interface WritingRevisionPlan {
  readonly kind: "learner_revision";
  readonly taskPrompt: string;
  readonly rule: string;
  readonly original: string;
  readonly criteria: readonly Criterion[];
}
export interface WritingRevisionState {
  revision: string;
  taskQuote: string;
  note: string;
  evidence: Partial<
    Record<
      CriterionId,
      {
        source: "original" | "revision";
        quote: string;
        note: string;
      }
    >
  >;
}
const VERSION = "authored-writing-revision-20261113-1";
const STATE_PROMPT = "learner-revision-and-evidence-v1";
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
const local = (support: SupportLanguage, fa: string, en: string, de: string) =>
  support === "fa" ? fa : support === "en" ? en : de;

function validSource(value: unknown): value is WritingRevisionSource {
  if (!value || typeof value !== "object") return false;
  const source = value as Partial<WritingRevisionSource>;
  return (
    (source.language === "en" || source.language === "de") &&
    typeof source.level === "string" &&
    levels.includes(source.level) &&
    [
      source.topic,
      source.rule,
      source.response,
      source.attemptId,
      source.taskId,
      source.taskVersion,
      source.responseSha256,
      source.rubricVersion,
    ].every((field) => typeof field === "string") &&
    !!source.response?.trim() &&
    !!source.attemptId &&
    !!source.taskId &&
    source.response.length <= 100000 &&
    !!source.task &&
    typeof source.task === "object" &&
    source.task.modality === "writing" &&
    source.task.answerPolicy === "open" &&
    typeof source.task.prompt === "string" &&
    !!source.task.prompt.trim() &&
    typeof source.task.sourceId === "string"
  );
}

/** These are authored self-review questions, never a judgment about the response. */
export function buildWritingRevisionPlan(
  source: WritingRevisionSource,
  support: SupportLanguage = source?.language ?? "en",
): WritingRevisionPlan | null {
  if (!validSource(source)) return null;
  const f = (fa: string, en: string, de: string) => local(support, fa, en, de);
  const c2 =
    source.level === "C2" &&
    source.taskVersion === "2026-11-12.4" &&
    (c2Prompts as Readonly<Record<string, string>>)[source.taskId] ===
      source.task.prompt &&
    source.taskId.startsWith(`${source.language}.`) &&
    source.task.sourceId ===
      `authored-c2-transfer-2026-11-12.4:${source.taskId.replace(/\.c2-transfer-20261112$/u, "")}`
      ? c2TransferGuidance(source.taskId)
      : null;
  const purpose = c2
    ? support === "fa"
      ? c2.fa
      : c2.target
    : f(
        "یک خواستهٔ دقیق از صورت سؤال را انتخاب کن. کدام بخش پاسخ تو آن را بیان می‌کند؟ نقل‌قول و دلیل خودت را بیاور؛ اگر هنوز ننوشته‌ای، در بازنویسی اضافه کن.",
        "Choose one exact requirement from the task. Which part of your response addresses it? Quote it and explain your reason; add it in your revision if it is still missing.",
        "Wähle eine genaue Anforderung der Aufgabe. Welche Stelle deiner Antwort greift sie auf? Zitiere sie und begründe deine Auswahl; ergänze sie bei Bedarf in deiner Überarbeitung.",
      );
  const revisionGoals: Record<string, string> = {
    A1: f(
      "یک جمله را دوباره بخوان: چه کسی، چه کاری و چه زمان یا مکانی را می‌فهمیم؟ فقط یک جزئیات را روشن‌تر کن و تغییرت را توضیح بده.",
      "Reread one sentence: who does what, and when or where? Make one detail clearer and explain your change.",
      "Lies einen Satz erneut: Wer tut was, wann oder wo? Verdeutliche ein Detail und erkläre deine Änderung.",
    ),
    A2: f(
      "دو جمله را بررسی کن: رویدادها چه ترتیبی دارند و هر ضمیر به چه کسی برمی‌گردد؟ یک پیوند یا مرجع را روشن‌تر کن.",
      "Check two sentences: in what order do events happen, and who does each pronoun refer to? Clarify one link or reference.",
      "Prüfe zwei Sätze: In welcher Reihenfolge geschehen die Ereignisse, und auf wen bezieht sich jedes Pronomen? Verdeutliche eine Verbindung oder einen Bezug.",
    ),
    B1: f(
      "یک دلیل و یک مثال مربوط به موضوعت پیدا کن. توضیح بده مثال چگونه از دلیل پشتیبانی می‌کند؛ اگر لازم است یکی از آن‌ها را بازنویسی کن.",
      "Find one reason and one relevant example. Explain how the example supports the reason; revise either one if needed.",
      "Finde eine Begründung und ein passendes Beispiel. Erkläre, wie das Beispiel die Begründung stützt; überarbeite bei Bedarf eine der beiden Stellen.",
    ),
    B2: f(
      "یک ادعا و یک استثنا یا دیدگاه دیگر را بررسی کن، اگر به این تکلیف مربوط‌اند. توضیح بده کدام واژه دامنهٔ ادعا را محدود می‌کند؛ جزئیاتی برخلاف صورت سؤال اضافه نکن.",
      "Consider one claim and an exception or alternative view, if relevant to this task. Explain which wording limits the claim; do not add facts that conflict with the task.",
      "Prüfe eine Aussage und gegebenenfalls eine Ausnahme oder Gegenposition. Erkläre, welche Formulierung die Aussage einschränkt; ergänze keine Angaben, die der Aufgabe widersprechen.",
    ),
    C1: f(
      "لحن، مخاطب و پیوند بندها را بررسی کن. یک مرجع مبهم یا جهش استدلالی را انتخاب کن و توضیح بده بازنویسی چه چیزی را برای خواننده روشن‌تر می‌کند.",
      "Review register, audience and links between clauses. Choose an unclear reference or a jump in reasoning and explain what your revision clarifies for the reader.",
      "Prüfe Register, Zielgruppe und Satzverbindungen. Wähle einen unklaren Bezug oder Gedankensprung und erkläre, was deine Überarbeitung für die Lesenden verdeutlicht.",
    ),
    C2: f(
      "معنا، دامنهٔ ادعا و ظرافت لحن را با صورت سؤال مقایسه کن. شواهد را از فرض یا نتیجه‌گیری جدا کن؛ اگر دو نسخه لازم است، تفاوت لحن را بدون عوض‌کردن واقعیت‌ها توضیح بده.",
      "Compare meaning, claim scope and register with the task. Distinguish evidence from assumptions or conclusions; if two versions are requested, explain the register change without changing the facts.",
      "Vergleiche Bedeutung, Geltungsbereich und Register mit der Aufgabe. Trenne Belege von Annahmen oder Schlüssen; erkläre bei zwei gefragten Fassungen den Registerwechsel, ohne Fakten zu verändern.",
    ),
  };
  return {
    kind: "learner_revision",
    taskPrompt: source.task.prompt,
    rule: source.rule,
    original: source.response,
    criteria: [
      {
        id: "task",
        title: f(
          "معنا و خواستهٔ تکلیف",
          "Meaning and task requirement",
          "Bedeutung und Aufgabenanforderung",
        ),
        prompt: purpose,
        language: c2 && support !== "fa" ? source.language : support,
      },
      {
        id: "pattern",
        title: f(
          "ساختار هدف با شاهد",
          "Target pattern with evidence",
          "Zielstruktur mit Beleg",
        ),
        prompt: f(
          "از پاسخ یا بازنویسی خودت عبارتی برای ساختار این درس نقل کن. با قاعدهٔ زیر مقایسه کن و بگو چرا آن را انتخاب کرده‌ای؛ وجود نقل‌قول، درستی دستور را ثابت نمی‌کند.",
          "Quote a phrase from your response or revision for this lesson's pattern. Compare it with the rule below and explain your choice; finding a quotation does not establish grammatical correctness.",
          "Zitiere eine Stelle aus deiner Antwort oder Überarbeitung für die Zielstruktur. Vergleiche sie mit der folgenden Regel und begründe deine Wahl; ein gefundenes Zitat belegt keine grammatische Richtigkeit.",
        ),
        language: support,
      },
      {
        id: "revision",
        title: f(
          "بازنویسی و توضیح تغییر",
          "Revision and reason for change",
          "Überarbeitung und Änderungsgrund",
        ),
        prompt: revisionGoals[source.level]!,
        language: support,
      },
    ],
  };
}

export const emptyWritingRevision = (): WritingRevisionState => ({
  revision: "",
  taskQuote: "",
  note: "",
  evidence: {},
});
const clone = (state: WritingRevisionState): WritingRevisionState =>
  JSON.parse(JSON.stringify(state)) as WritingRevisionState;
export function quotePresence(
  quote: string,
  text: string,
): "empty" | "present" | "missing" {
  if (!quote.trim()) return "empty";
  return text.includes(quote) ? "present" : "missing";
}
export function writingRevisionContext(source: WritingRevisionSource): string {
  return JSON.stringify([
    VERSION,
    source.language,
    source.level,
    source.attemptId,
    source.taskId,
    source.taskVersion,
    source.rubricVersion,
    source.task.sourceId,
    source.task.prompt,
    source.rule,
    source.responseSha256,
    source.response,
  ]);
}
function parseState(value: unknown): WritingRevisionState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (
    Object.keys(row).sort().join() !== "evidence,note,revision,taskQuote" ||
    typeof row.revision !== "string" ||
    row.revision.length > 100000 ||
    typeof row.taskQuote !== "string" ||
    row.taskQuote.length > 6000 ||
    typeof row.note !== "string" ||
    row.note.length > 12000 ||
    !row.evidence ||
    typeof row.evidence !== "object" ||
    Array.isArray(row.evidence)
  )
    return null;
  for (const [key, value] of Object.entries(row.evidence)) {
    if (
      !["task", "pattern", "revision"].includes(key) ||
      !value ||
      typeof value !== "object"
    )
      return null;
    const entry = value as Record<string, unknown>;
    if (
      Object.keys(entry).sort().join() !== "note,quote,source" ||
      !["original", "revision"].includes(String(entry.source)) ||
      typeof entry.quote !== "string" ||
      entry.quote.length > 6000 ||
      typeof entry.note !== "string" ||
      entry.note.length > 12000
    )
      return null;
  }
  return clone(value as WritingRevisionState);
}
type Store = Pick<Storage, "getItem" | "setItem">;
interface Snapshot {
  state: WritingRevisionState;
  saved: boolean;
  updatedAt: number;
  baseFingerprint: string | null;
}
// Independent of a Storage object: blocked localStorage getters must not erase drafts.
const liveRevisions = new Map<string, Snapshot>();

function durableRevision(
  store: Store,
  source: WritingRevisionSource,
  context: string,
): { snapshot: Snapshot | null; fingerprint: string | null } {
  const topicId = `writing-workbench:${source.attemptId}`;
  const serialized = store.getItem(
    `automaticity:v3:${source.language}:followups:${encodeURIComponent(topicId)}`,
  );
  if (serialized === null) return { snapshot: null, fingerprint: null };
  const envelope: unknown = JSON.parse(serialized);
  if (
    !envelope ||
    typeof envelope !== "object" ||
    !("version" in envelope) ||
    envelope.version !== 1 ||
    !("language" in envelope) ||
    envelope.language !== source.language ||
    !("topicId" in envelope) ||
    envelope.topicId !== topicId ||
    !("entries" in envelope) ||
    !Array.isArray(envelope.entries)
  )
    throw new Error("Unreadable revision journal.");
  let snapshot: Snapshot | null = null;
  let fingerprint: string | null = null;
  for (const value of envelope.entries) {
    if (!value || typeof value !== "object")
      throw new Error("Unreadable revision entry.");
    const entry = value as Record<string, unknown>;
    if (entry.context !== context || entry.prompt !== STATE_PROMPT) continue;
    if (
      typeof entry.answer !== "string" ||
      typeof entry.updatedAt !== "number" ||
      !Number.isFinite(entry.updatedAt)
    )
      throw new Error("Unreadable revision state.");
    const state = parseState(JSON.parse(entry.answer));
    if (!state) throw new Error("Unreadable revision state.");
    if (!snapshot || entry.updatedAt > snapshot.updatedAt) {
      fingerprint = JSON.stringify([entry.answer, entry.updatedAt]);
      snapshot = {
        state,
        saved: true,
        updatedAt: entry.updatedAt,
        baseFingerprint: fingerprint,
      };
    }
  }
  return { snapshot, fingerprint };
}

export class WritingRevisionJournal {
  private readonly baselines = new Map<string, string | null>();
  constructor(private readonly access: () => Store) {}
  read(source: WritingRevisionSource): Snapshot {
    const context = writingRevisionContext(source);
    let snapshot = liveRevisions.get(context);
    let available = false;
    try {
      const durable = durableRevision(this.access(), source, context);
      available = true;
      // Unsaved local edits take precedence, even if another tab wrote later.
      if (
        !snapshot ||
        (snapshot.saved && durable.fingerprint !== snapshot.baseFingerprint)
      )
        snapshot = durable.snapshot ?? undefined;
      this.baselines.set(
        context,
        snapshot ? snapshot.baseFingerprint : durable.fingerprint,
      );
    } catch {
      /* Use the independent live copy. */
      if (snapshot) this.baselines.set(context, snapshot.baseFingerprint);
    }
    if (!snapshot)
      return {
        state: emptyWritingRevision(),
        saved: available,
        updatedAt: 0,
        baseFingerprint: this.baselines.get(context) ?? null,
      };
    liveRevisions.set(context, snapshot);
    return {
      ...snapshot,
      saved: available && snapshot.saved,
      state: clone(snapshot.state),
    };
  }
  write(
    source: WritingRevisionSource,
    value: WritingRevisionState,
    updatedAt = Date.now(),
  ): boolean {
    const state = parseState(value);
    if (!validSource(source) || !state || !Number.isFinite(updatedAt))
      return false;
    const context = writingRevisionContext(source);
    const previous = liveRevisions.get(context);
    let baseline = this.baselines.has(context)
      ? this.baselines.get(context)!
      : (previous?.baseFingerprint ?? null);
    const snapshot: Snapshot = {
      state,
      updatedAt,
      saved: false,
      baseFingerprint: baseline,
    };
    liveRevisions.set(context, snapshot);
    try {
      const store = this.access();
      const durable = durableRevision(store, source, context);
      if (!this.baselines.has(context) && !previous)
        baseline = durable.fingerprint;
      snapshot.baseFingerprint = baseline;
      this.baselines.set(context, baseline);
      // Editing one field in a stale tab must not replace a newer explicit draft.
      if (durable.fingerprint !== baseline) return false;
      snapshot.saved = saveFollowupDraft(
        store,
        source.language,
        `writing-workbench:${source.attemptId}`,
        context,
        STATE_PROMPT,
        JSON.stringify(state),
        updatedAt,
      );
      if (snapshot.saved) {
        snapshot.baseFingerprint = durableRevision(
          store,
          source,
          context,
        ).fingerprint;
        this.baselines.set(context, snapshot.baseFingerprint);
      }
    } catch {
      /* A live copy remains even if accessing Storage itself throws. */
    }
    return snapshot.saved;
  }
}

export function writingRevisionPacket(
  source: WritingRevisionSource,
  state: WritingRevisionState,
): string {
  const parsed = parseState(state);
  if (!validSource(source) || !parsed)
    throw new Error("Invalid writing revision packet.");
  return JSON.stringify(
    {
      version: VERSION,
      status: "unverified_learner_revision",
      language: source.language,
      level: source.level,
      topic: source.topic,
      task: {
        id: source.taskId,
        version: source.taskVersion,
        prompt: source.task.prompt,
        rubricVersion: source.rubricVersion,
      },
      rule: source.rule,
      criteria: buildWritingRevisionPlan(source, source.language)?.criteria,
      original: source.response,
      revision: parsed.revision,
      taskQuote: parsed.taskQuote,
      evidence: parsed.evidence,
      learnerNote: parsed.note,
    },
    null,
    2,
  );
}

/** A learner-owned workspace; no event, grade, network call or model output is created. */
export function mountWritingRevisionWorkbench(
  host: HTMLElement,
  source: WritingRevisionSource,
): () => void {
  const support = readSupportLanguage(source.language);
  const plan = buildWritingRevisionPlan(source, support);
  if (!plan) return () => {};
  const doc = host.ownerDocument;
  const view = doc.defaultView;
  if (!view) return () => {};
  const f = (fa: string, en: string, de: string) => local(support, fa, en, de);
  const node = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text?: string,
  ): HTMLElementTagNameMap[K] => {
    const element = doc.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const journal = new WritingRevisionJournal(() => view.localStorage);
  const initial = journal.read(source);
  let state = initial.state;
  const panel = node("details");
  panel.dataset.writingWorkbench = source.attemptId;
  panel.dataset.writingRevisionWorkbench = source.attemptId;
  panel.lang = support;
  panel.dir = support === "fa" ? "rtl" : "ltr";
  panel.className = "writing-revision-workbench";
  panel.append(
    node(
      "summary",
      f(
        "کارگاه بازنویسی با شاهد از متن خودت",
        "Revise with evidence from your own writing",
        "Mit Belegen aus dem eigenen Text überarbeiten",
      ),
    ),
  );
  panel.append(
    node(
      "p",
      f(
        "صورت سؤال، پاسخ اول و بازنویسی‌ات را کنار هم بررسی کن. این کارگاه خودبازبینی است: پیدا شدن نقل‌قول فقط حضور آن را نشان می‌دهد؛ درستی معنی یا دستور و نمرهٔ تسلط را تعیین نمی‌کند.",
        "Review the task, first response and your revision together. This is self-review: finding a quotation shows only that the words are present; it does not judge meaning, grammar or mastery.",
        "Vergleiche Aufgabe, erste Antwort und Überarbeitung. Dies ist Selbstüberprüfung: Ein gefundenes Zitat zeigt nur, dass die Wörter vorkommen; Bedeutung, Grammatik oder Beherrschung werden nicht bewertet.",
      ),
    ),
  );
  const task = node("p", plan.taskPrompt);
  task.lang = source.language;
  task.dir = "ltr";
  panel.append(node("h4", f("همین تکلیف", "This task", "Diese Aufgabe")), task);
  const prefix = `writing-workbench-${source.attemptId}`;
  const textbox = (
    labelText: string,
    id: string,
    value: string,
    rows = 3,
    maxLength = 12000,
  ) => {
    const label = node("label", labelText);
    label.htmlFor = id;
    const input = node("textarea");
    input.id = id;
    input.value = value;
    input.rows = rows;
    input.maxLength = maxLength;
    input.lang = source.language;
    input.dir = "ltr";
    input.style.cssText =
      "display:block;width:100%;max-width:100%;box-sizing:border-box;margin-block:8px";
    return { label, input };
  };
  const first = textbox(
    f(
      "پاسخ اول؛ بدون تغییر",
      "First response, unchanged",
      "Erste Antwort, unverändert",
    ),
    `${prefix}-original`,
    source.response,
    4,
    100000,
  );
  first.input.readOnly = true;
  first.input.dataset.writingOriginal = "";
  panel.append(first.label, first.input);
  const revision = textbox(
    f(
      "بازنویسی خودت؛ جدا از پاسخ اول",
      "Your revision, separate from the first response",
      "Deine Überarbeitung, getrennt von der ersten Antwort",
    ),
    `${prefix}-revision`,
    state.revision,
    5,
    100000,
  );
  revision.input.dataset.writingRevision = "";
  revision.input.dataset.writingRevisionText = "";
  const copy = node(
    "button",
    f(
      "کپی پاسخ اول برای شروع بازنویسی",
      "Copy the first response to start revising",
      "Erste Antwort als Ausgangspunkt kopieren",
    ),
  );
  copy.type = "button";
  copy.disabled = state.revision.length > 0;
  panel.append(revision.label, revision.input, copy);
  const saved = node("p");
  saved.setAttribute("role", "status");
  saved.dataset.writingRevisionSaved = "";
  const showSaved = (ok: boolean) => {
    saved.textContent = ok
      ? f(
          "بازنویسی و یادداشت‌ها جداگانه ذخیره می‌شوند؛ پاسخ اول و نتیجهٔ بررسی تغییر نمی‌کنند.",
          "Revision and notes are saved separately; the first response and its check stay unchanged.",
          "Überarbeitung und Notizen werden getrennt gespeichert; erste Antwort und Prüfung bleiben unverändert.",
        )
      : f(
          "ذخیره نشد؛ متن در همین صفحه حفظ است. پیش از خروج فایل بازبینی را دریافت کن یا متن را کپی کن.",
          "Not saved; your text remains in this page. Download the review file or copy your writing before leaving.",
          "Nicht gespeichert; der Text bleibt auf dieser Seite. Lade vor dem Verlassen die Prüfdatei herunter oder kopiere deinen Text.",
        );
  };
  showSaved(initial.saved);
  panel.append(saved);
  const quoteStatuses: (() => void)[] = [];
  let refreshComparison = () => {};
  const persist = () => {
    showSaved(journal.write(source, state));
    copy.disabled = state.revision.length > 0;
    quoteStatuses.forEach((refresh) => refresh());
    refreshComparison();
  };
  revision.input.oninput = () => {
    state.revision = revision.input.value;
    persist();
  };
  copy.onclick = () => {
    if (state.revision.length > 0) return;
    state.revision = source.response;
    revision.input.value = state.revision;
    persist();
    revision.input.focus();
  };
  const taskQuote = textbox(
    f(
      "بخش انتخابی از صورت سؤال (اختیاری، عین متن)",
      "Selected task requirement (optional exact quotation)",
      "Gewählte Aufgabenanforderung (optionales genaues Zitat)",
    ),
    `${prefix}-task-quote`,
    state.taskQuote,
    2,
    6000,
  );
  const taskStatus = node("p");
  taskStatus.setAttribute("role", "status");
  const presenceText = (outcome: ReturnType<typeof quotePresence>) =>
    outcome === "present"
      ? f(
          "این نقل‌قول عیناً در منبع انتخابی وجود دارد؛ درستی یا کافی‌بودن شاهد بررسی نشده است.",
          "This exact quotation occurs in the selected source; its correctness or adequacy has not been checked.",
          "Dieses genaue Zitat kommt in der gewählten Quelle vor; Richtigkeit oder Eignung wurden nicht geprüft.",
        )
      : outcome === "missing"
        ? f(
            "این عبارت عیناً در منبع انتخابی پیدا نشد؛ نقل‌قول را دوباره کپی کن یا منبع را تغییر بده.",
            "This wording was not found exactly in the selected source; copy the quotation again or change the source.",
            "Diese Formulierung wurde nicht genau in der gewählten Quelle gefunden; kopiere das Zitat erneut oder ändere die Quelle.",
          )
        : f(
            "هنوز نقل‌قولی انتخاب نکرده‌ای.",
            "No quotation selected yet.",
            "Noch kein Zitat ausgewählt.",
          );
  quoteStatuses.push(() => {
    taskStatus.textContent = presenceText(
      quotePresence(state.taskQuote, source.task.prompt),
    );
  });
  taskQuote.input.oninput = () => {
    state.taskQuote = taskQuote.input.value;
    persist();
  };
  panel.append(taskQuote.label, taskQuote.input, taskStatus);
  for (const criterion of plan.criteria) {
    const field = node("fieldset");
    field.dataset.writingCriterion = criterion.id;
    field.dataset.writingRevisionCriterion = criterion.id;
    field.style.cssText =
      "min-width:0;border:1px solid #b6bcc8;border-radius:12px;padding:12px;margin-block:12px";
    field.append(node("legend", criterion.title));
    const question = node("p", criterion.prompt);
    question.lang = criterion.language;
    question.dir = criterion.language === "fa" ? "rtl" : "ltr";
    field.append(question);
    if (criterion.id === "pattern") {
      const rule = node("p", source.rule);
      rule.lang = source.language;
      rule.dir = "ltr";
      field.append(rule);
    }
    const entry = state.evidence[criterion.id] ?? {
      source: "original" as const,
      quote: "",
      note: "",
    };
    const chooseLabel = node(
      "label",
      f("منبع نقل‌قول", "Quotation source", "Zitatquelle"),
    );
    const choose = node("select");
    choose.id = `${prefix}-${criterion.id}-source`;
    chooseLabel.htmlFor = choose.id;
    for (const [value, text] of [
      ["original", f("پاسخ اول", "First response", "Erste Antwort")],
      ["revision", f("بازنویسی", "Revision", "Überarbeitung")],
    ]) {
      const option = node("option", text);
      option.value = value!;
      option.selected = value === entry.source;
      choose.append(option);
    }
    const quote = textbox(
      f(
        "شاهد انتخابی تو؛ عین متن",
        "Your selected evidence, quoted exactly",
        "Dein gewählter Beleg, genau zitiert",
      ),
      `${prefix}-${criterion.id}-quote`,
      entry.quote,
      2,
      6000,
    );
    quote.input.dataset.writingRevisionQuote = criterion.id;
    const note = textbox(
      f(
        "توضیح خودت: این شاهد چه ارتباطی با هدف دارد؟",
        "Your explanation: how does this evidence relate to the goal?",
        "Deine Erklärung: Wie hängt dieser Beleg mit dem Ziel zusammen?",
      ),
      `${prefix}-${criterion.id}-note`,
      entry.note,
      2,
    );
    note.input.lang = support;
    note.input.dir = "auto";
    const status = node("p");
    status.setAttribute("role", "status");
    status.dataset.writingQuoteStatus = criterion.id;
    const refresh = () => {
      const selected = state.evidence[criterion.id];
      status.textContent = presenceText(
        quotePresence(
          selected?.quote ?? "",
          selected?.source === "revision" ? state.revision : source.response,
        ),
      );
    };
    const update = () => {
      state.evidence[criterion.id] = {
        source: choose.value === "revision" ? "revision" : "original",
        quote: quote.input.value,
        note: note.input.value,
      };
      persist();
    };
    choose.onchange = update;
    quote.input.oninput = update;
    note.input.oninput = update;
    quoteStatuses.push(refresh);
    field.append(
      chooseLabel,
      choose,
      quote.label,
      quote.input,
      status,
      note.label,
      note.input,
    );
    panel.append(field);
  }
  const note = textbox(
    f(
      "تغییر مهم و دلیل آن (اختیاری)",
      "Main change and its reason (optional)",
      "Wichtigste Änderung und Grund (optional)",
    ),
    `${prefix}-note`,
    state.note,
    2,
  );
  note.input.lang = support;
  note.input.dir = "auto";
  note.input.oninput = () => {
    state.note = note.input.value;
    persist();
  };
  panel.append(note.label, note.input);
  const comparison = node("details");
  comparison.append(
    node(
      "summary",
      f(
        "مقایسهٔ دو نسخه",
        "Compare the two versions",
        "Beide Fassungen vergleichen",
      ),
    ),
  );
  const columns = node("div");
  columns.style.cssText =
    "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px";
  const originalPreview = node("pre", source.response);
  const revisedPreview = node("pre");
  for (const preview of [originalPreview, revisedPreview]) {
    preview.lang = source.language;
    preview.dir = "ltr";
    preview.style.cssText =
      "white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;border:1px solid #b6bcc8;padding:12px;min-width:0";
  }
  columns.append(originalPreview, revisedPreview);
  comparison.append(
    node(
      "p",
      f(
        "این دو متن نسخه‌های خودت هستند؛ کنار هم قرارگرفتنشان، تأیید درستی بازنویسی نیست.",
        "Both texts are your own versions; displaying them together does not certify the revision as correct.",
        "Beide Texte sind deine Fassungen; die Gegenüberstellung bestätigt keine Richtigkeit.",
      ),
    ),
    columns,
  );
  refreshComparison = () => {
    if (comparison.open) revisedPreview.textContent = state.revision;
  };
  comparison.ontoggle = refreshComparison;
  panel.append(comparison);
  const download = node(
    "button",
    f(
      "دریافت فایل بازبینی این دو نسخه",
      "Download these versions for review",
      "Diese Fassungen zur Prüfung herunterladen",
    ),
  );
  download.type = "button";
  download.dataset.writingRevisionExport = "";
  const urls = new Set<string>();
  download.onclick = () => {
    try {
      const url = view.URL.createObjectURL(
        new Blob([writingRevisionPacket(source, state)], {
          type: "application/json;charset=utf-8",
        }),
      );
      urls.add(url);
      const link = node("a");
      link.href = url;
      link.download = `writing-revision-${source.language}-${source.level}.json`;
      link.click();
      view.setTimeout(() => {
        view.URL.revokeObjectURL(url);
        urls.delete(url);
      }, 1000);
    } catch {
      saved.textContent = f(
        "فایل دریافت نشد؛ متن را کپی کن و این صفحه را باز نگه دار.",
        "The file could not be downloaded; copy your writing and keep this page open.",
        "Die Datei konnte nicht heruntergeladen werden; kopiere deinen Text und lass diese Seite geöffnet.",
      );
    }
  };
  panel.append(
    node(
      "p",
      f(
        "فایل شامل همین صورت سؤال، پاسخ اول، بازنویسی و یادداشت‌های تأییدنشدهٔ خودت است؛ پروفایل، تاریخچه و صدا داخل آن نیست. فایل فقط روی دستگاه دریافت می‌شود؛ برای اشتراک‌گذاری خودت تصمیم می‌گیری.",
        "The file contains this task, first response, revision and your unverified notes, without profile, history or audio. It downloads locally; you decide whether to share it.",
        "Die Datei enthält diese Aufgabe, erste Antwort, Überarbeitung und deine ungeprüften Notizen, ohne Profil, Verlauf oder Audio. Sie wird lokal heruntergeladen; du entscheidest über das Teilen.",
      ),
    ),
    download,
  );
  quoteStatuses.forEach((refresh) => refresh());
  host.append(panel);
  return () => {
    for (const url of urls) view.URL.revokeObjectURL(url);
    urls.clear();
    panel.remove();
  };
}
