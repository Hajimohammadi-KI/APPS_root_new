import {
  HUMAN_SPEECH_LESSONS,
  humanSpeechQuestions,
  type HumanSpeechLesson,
} from "./human-speech";
import {
  loadReceptiveRecords,
  receptiveOutcome,
  receptiveQuestionIdentity,
  saveReceptiveChoice,
  type ReceptiveQuestion,
} from "./receptive-practice";
import { RecordingCapture } from "./recording-capture";
import { requestMicrophone } from "./microphone-request";
import { readSupportLanguage, type SupportLanguage } from "./support-language";
import { VerifiedHumanSpeechAudio } from "./human-speech-audio";

type Store = Pick<Storage, "getItem" | "setItem">;
type Answer = Readonly<{
  selectedId: string;
  outcome: ReturnType<typeof receptiveOutcome> | null;
  saved: boolean;
}>;

/** A rerender cannot replace an explicit choice, including a failed disk write. */
export class HumanSpeechAnswers {
  private readonly answers = new Map<string, Answer>();
  constructor(private readonly access: () => Store) {}
  read(question: ReceptiveQuestion): Answer {
    const identity = receptiveQuestionIdentity(question);
    const current = this.answers.get(identity);
    if (current) return current;
    const snapshot = loadReceptiveRecords(this.access, question.language);
    const saved = snapshot.records.find(
      (record) => receptiveQuestionIdentity(record.question) === identity,
    );
    const last = saved?.attempts.at(-1);
    const answer: Answer = {
      selectedId: saved?.selectedId ?? "",
      outcome:
        last && last.selectedId === saved?.selectedId
          ? receptiveOutcome(question, last.selectedId)
          : null,
      saved: snapshot.available,
    };
    this.answers.set(identity, answer);
    return answer;
  }
  select(question: ReceptiveQuestion, selectedId: string, now: number): Answer {
    if (
      !Number.isFinite(now) ||
      receptiveOutcome(question, selectedId) === "unanswered"
    )
      return this.read(question);
    return this.write(question, selectedId, now, false);
  }
  check(question: ReceptiveQuestion, now: number): Answer {
    const current = this.read(question);
    if (!Number.isFinite(now) || !current.selectedId) return current;
    return this.write(question, current.selectedId, now, true);
  }
  private write(
    question: ReceptiveQuestion,
    selectedId: string,
    now: number,
    checked: boolean,
  ): Answer {
    let saved = false;
    try {
      saved = saveReceptiveChoice(
        this.access(),
        question,
        selectedId,
        now,
        checked,
      );
    } catch {
      // Keep the explicit answer in this session when storage is blocked.
    }
    const answer: Answer = {
      selectedId,
      outcome: checked ? receptiveOutcome(question, selectedId) : null,
      saved,
    };
    this.answers.set(receptiveQuestionIdentity(question), answer);
    return answer;
  }
}

/** Raw takes stay in memory. Keeping the first take is a separate explicit act. */
export class HumanSpeechTakePair {
  private current: { blob: Blob; url: string } | null = null;
  private first: { blob: Blob; url: string } | null = null;
  constructor(
    private readonly urls: Pick<
      typeof URL,
      "createObjectURL" | "revokeObjectURL"
    > = URL,
  ) {}
  get currentUrl(): string | null {
    return this.current?.url ?? null;
  }
  get firstUrl(): string | null {
    return this.first?.url ?? null;
  }
  replace(blob: Blob): boolean {
    if (!blob.size) return false;
    let url: string;
    try {
      url = this.urls.createObjectURL(blob);
    } catch {
      return false;
    }
    if (this.current) this.urls.revokeObjectURL(this.current.url);
    this.current = { blob, url };
    return true;
  }
  keepFirst(): boolean {
    if (!this.current || this.first) return false;
    try {
      this.first = {
        blob: this.current.blob,
        url: this.urls.createObjectURL(this.current.blob),
      };
    } catch {
      return false;
    }
    return true;
  }
  clear(): void {
    if (this.current) this.urls.revokeObjectURL(this.current.url);
    if (this.first) this.urls.revokeObjectURL(this.first.url);
    this.current = null;
    this.first = null;
  }
}

export interface HumanSpeechPracticeOptions {
  readonly language: "en" | "de";
  readonly level?: string;
  readonly supportLanguage?: SupportLanguage;
  readonly lessonId?: string;
  /** The wrapper retains failed writes while the learner switches levels. */
  readonly answers?: HumanSpeechAnswers;
}

let panelSequence = 0;

export function mountHumanSpeechPractice(
  root: HTMLElement,
  options: HumanSpeechPracticeOptions,
): () => void {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error("Human speech practice needs a browser window.");
  const language = options.language;
  const lessons = HUMAN_SPEECH_LESSONS.filter(
    (lesson) => lesson.language === language,
  );
  let selected =
    lessons.find((lesson) => lesson.id === options.lessonId) ??
    lessons.find((lesson) => lesson.level === options.level) ??
    lessons[0];
  if (!selected) throw new Error("Human speech lesson is unavailable.");
  // جابه‌جایی سطح نباید نمونه‌ای را که همین کاربر انتخاب کرده فراموش کند.
  const selectedByLevel = new Map([[selected.level, selected.id]]);
  let support = options.supportLanguage ?? readSupportLanguage(language);
  const answers =
    options.answers ?? new HumanSpeechAnswers(() => view.localStorage);
  const prefix = `human-speech-${++panelSequence}`;
  const section = doc.createElement("section");
  section.dataset.humanSpeech = language;
  section.style.cssText =
    "border:1px solid #b6bcc8;border-radius:16px;padding:16px;display:grid;gap:12px;min-width:0";
  root.replaceChildren(section);
  const players = new Set<HTMLAudioElement>();
  const referenceUrls = new Map<HTMLAudioElement, string>();
  const referenceButtons = new Set<HTMLButtonElement>();
  let microphoneBusy = false;
  const recordings = new VerifiedHumanSpeechAudio(view.location.origin);
  let referenceRun = 0;
  let referenceAbort: AbortController | null = null;
  let referenceTimeout: ReturnType<typeof setTimeout> | null = null;
  let disposeContent = () => {};
  let disposed = false;

  const label = (fa: string, en: string, de: string) =>
    support === "fa" ? fa : support === "en" ? en : de;
  const element = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text?: string,
  ): HTMLElementTagNameMap[K] => {
    const node = doc.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text: string, act: () => void) => {
    const node = element("button", text);
    node.type = "button";
    node.style.cssText =
      "min-height:44px;padding:8px 12px;border:1px solid #8c91a0;border-radius:8px;font:inherit;cursor:pointer;max-width:100%";
    node.addEventListener("click", act);
    return node;
  };
  function pauseAll() {
    for (const audio of players) audio.pause();
  }
  function makeAudio(): HTMLAudioElement {
    const audio = element("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.style.cssText = "display:block;width:100%;max-width:100%";
    audio.addEventListener("play", () => {
      if (microphoneBusy) {
        audio.pause();
        return;
      }
      for (const other of players) if (other !== audio) other.pause();
    });
    players.add(audio);
    return audio;
  }
  function releasePlayers() {
    cancelReference(true);
    for (const audio of players) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    players.clear();
    referenceButtons.clear();
  }
  function cancelReference(clearUrls = false) {
    referenceRun++;
    referenceAbort?.abort();
    referenceAbort = null;
    if (referenceTimeout !== null) clearTimeout(referenceTimeout);
    referenceTimeout = null;
    const status = section.querySelector<HTMLElement>(
      "[data-human-audio-status]",
    );
    if (status) {
      status.textContent = "";
      delete status.dataset.offlineAvailable;
    }
    if (clearUrls) {
      for (const [audio, url] of referenceUrls) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        view!.URL.revokeObjectURL(url);
      }
      referenceUrls.clear();
    }
  }
  function notifySaved() {
    view!.dispatchEvent(new Event("automaticity:receptive-change"));
  }

  function render() {
    const focused = section.contains(doc.activeElement)
      ? doc.activeElement?.id
      : null;
    disposeContent();
    releasePlayers();
    section.replaceChildren();
    section.lang = support;
    section.dir = support === "fa" ? "rtl" : "ltr";
    const lesson = selected!;
    section.dataset.humanLesson = lesson.id;
    const heading = element(
      "h2",
      label(
        "شنیدن صدای انسانی و تمرین مقایسه",
        "Human recordings and listening practice",
        "Menschliche Aufnahmen und Hörpraxis",
      ),
    );
    heading.id = `${prefix}-title`;
    section.setAttribute("aria-labelledby", heading.id);
    section.append(
      heading,
      element(
        "p",
        label(
          "در هر سطح نمونه‌های کوتاه انسانی و سؤال‌های تألیفی وجود دارد؛ بعضی نمونه‌ها دو اجرای یک متن و بعضی گفت‌وگوی نقش‌آفرینی‌شده‌اند. این نمونه‌ها به‌تنهایی یک دوره یا آزمون تعیین سطح نیستند.",
          "Each level has short human recordings and authored questions; some are two readings of one text and others are scripted dialogues. These samples alone are not a full course or placement test.",
          "Jedes Niveau bietet kurze menschliche Aufnahmen mit erstellten Fragen; manche enthalten zwei Lesungen eines Textes und andere gespielte Gespräche. Diese Beispiele allein sind kein vollständiger Kurs oder Einstufungstest.",
        ),
      ),
    );
    const picker = element("div");
    picker.style.cssText =
      "display:flex;flex-wrap:wrap;gap:12px;align-items:center";
    const levelLabel = element("label", label("سطح", "Level", "Niveau"));
    levelLabel.htmlFor = `${prefix}-level`;
    const levelSelect = element("select");
    levelSelect.id = levelLabel.htmlFor;
    levelSelect.style.cssText = "min-height:44px;padding:8px;font:inherit";
    for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
      const option = element("option", level);
      option.value = level;
      option.selected = level === lesson.level;
      levelSelect.append(option);
    }
    levelSelect.addEventListener("change", () => {
      selected =
        lessons.find(
          (item) =>
            item.level === levelSelect.value &&
            item.id === selectedByLevel.get(item.level),
        ) ??
        lessons.find((item) => item.level === levelSelect.value) ??
        lesson;
      render();
    });
    const sampleLabel = element("label", label("نمونه", "Sample", "Beispiel"));
    sampleLabel.htmlFor = `${prefix}-sample`;
    const sampleSelect = element("select");
    sampleSelect.id = sampleLabel.htmlFor;
    sampleSelect.lang = support === "fa" ? "fa" : language;
    sampleSelect.dir = support === "fa" ? "rtl" : "ltr";
    sampleSelect.style.cssText =
      "min-height:44px;padding:8px;font:inherit;max-width:100%";
    for (const item of lessons.filter((item) => item.level === lesson.level)) {
      const option = element(
        "option",
        support === "fa" ? item.titleFa : item.title,
      );
      option.value = item.id;
      option.selected = item.id === lesson.id;
      sampleSelect.append(option);
    }
    sampleSelect.addEventListener("change", () => {
      selected =
        lessons.find((item) => item.id === sampleSelect.value) ?? lesson;
      selectedByLevel.set(selected.level, selected.id);
      render();
    });
    picker.append(levelLabel, levelSelect, sampleLabel, sampleSelect);
    section.append(picker);
    const rateLabel = element(
      "label",
      label("سرعت پخش", "Playback speed", "Wiedergabetempo"),
    );
    const rate = element("select");
    rate.id = `${prefix}-speed`;
    rateLabel.htmlFor = rate.id;
    for (const value of [1, 0.75]) {
      const option = element("option", `${value}×`);
      option.value = String(value);
      rate.append(option);
    }
    rate.style.cssText =
      "min-height:44px;padding:8px;font:inherit;margin-inline:8px";
    const speedRow = element("div");
    speedRow.append(rateLabel, rate);
    section.append(speedRow);
    const audioStatus = element("p");
    audioStatus.setAttribute("role", "status");
    audioStatus.dataset.humanAudioStatus = "";
    for (const [index, clip] of lesson.clips.entries()) {
      const group = element("div");
      const title =
        lesson.kind === "dialogue"
          ? label(
              "گفت‌وگوی ضبط‌شده",
              "Recorded dialogue",
              "Aufgezeichnetes Gespräch",
            )
          : label(
              `صدای انسانی ${new Intl.NumberFormat("fa-IR").format(index + 1)}`,
              `Human voice ${index + 1}`,
              `Menschliche Stimme ${index + 1}`,
            );
      const audio = makeAudio();
      audio.setAttribute("aria-label", title);
      audio.addEventListener("error", () => {
        audioStatus.textContent = label(
          "فایل صدا پخش نشد؛ دوباره تلاش کن یا متن را باز کن.",
          "The recording could not play. Retry or open the transcript.",
          "Die Aufnahme konnte nicht abgespielt werden. Versuche es erneut oder öffne den Text.",
        );
      });
      const play = button(
        title,
        () =>
          void (async () => {
            if (microphoneBusy) return;
            cancelReference();
            pauseAll();
            const run = referenceRun;
            const controller = new AbortController();
            referenceAbort = controller;
            referenceTimeout = setTimeout(() => controller.abort(), 30_000);
            audioStatus.textContent = label(
              "در حال آماده‌سازی ضبط…",
              "Preparing the recording…",
              "Aufnahme wird vorbereitet…",
            );
            delete audioStatus.dataset.offlineAvailable;
            try {
              // A complete verified fetch can be cached; native audio Range206 cannot.
              const result = await recordings.get(clip.path, controller.signal);
              if (
                disposed ||
                run !== referenceRun ||
                selected?.id !== lesson.id
              )
                return;
              const url = view!.URL.createObjectURL(
                new Blob([result.bytes], { type: "audio/wav" }),
              );
              const previous = referenceUrls.get(audio);
              audio.pause();
              audio.src = url;
              referenceUrls.set(audio, url);
              if (previous) view!.URL.revokeObjectURL(previous);
              audio.playbackRate = Number(rate.value);
              audio.currentTime = 0;
              audioStatus.textContent = result.cached
                ? label(
                    "ضبط برای بازپخش آفلاین روی این دستگاه آماده است؛ مرورگر می‌تواند حافظهٔ نهان را پاک کند.",
                    "Recording available for offline replay on this device; the browser may clear cached files.",
                    "Aufnahme auf diesem Gerät offline verfügbar; der Browser kann den Zwischenspeicher löschen.",
                  )
                : label(
                    "پخش آماده است؛ ذخیرهٔ آفلاین ممکن نشد.",
                    "Playback is ready; offline saving was unavailable.",
                    "Wiedergabe bereit; Offline-Speicherung war nicht verfügbar.",
                  );
              audioStatus.dataset.offlineAvailable = String(result.cached);
              try {
                await audio.play();
              } catch {
                if (run === referenceRun)
                  audioStatus.textContent += label(
                    " کنترل پخش را انتخاب کن.",
                    " Select the play control.",
                    " Wähle die Wiedergabetaste.",
                  );
              }
            } catch {
              if (!disposed && run === referenceRun)
                audioStatus.textContent = label(
                  "ضبط آماده نشد؛ اتصال را بررسی و دوباره تلاش کن یا متن را باز کن.",
                  "The recording was unavailable. Check your connection and retry, or open the transcript.",
                  "Die Aufnahme war nicht verfügbar. Prüfe die Verbindung und versuche es erneut oder öffne den Text.",
                );
            } finally {
              if (run === referenceRun) {
                if (referenceTimeout !== null) clearTimeout(referenceTimeout);
                referenceTimeout = null;
                referenceAbort = null;
              }
            }
          })(),
      );
      play.id = `${prefix}-voice-${index}`;
      play.dataset.playHumanVoice = String(index + 1);
      referenceButtons.add(play);
      group.append(play, audio);
      section.append(group);
    }
    rate.addEventListener("change", () => {
      for (const audio of players) audio.playbackRate = Number(rate.value);
    });
    section.append(audioStatus);
    const transcript = element("details");
    transcript.append(
      element(
        "summary",
        label("متن ضبط", "Recording transcript", "Text der Aufnahme"),
      ),
    );
    const words = element("p", lesson.transcript);
    words.lang = language;
    words.dir = "ltr";
    transcript.append(words);
    section.append(transcript);
    const credit = element("p");
    credit.append(
      element(
        "span",
        lesson.kind === "dialogue"
          ? label(
              "گفت‌وگوی نقش‌آفرینی‌شده از ویکی‌مدیا؛ ضبط در مالکیت عمومی است. ",
              "Scripted dialogue from Wikimedia; the recording is public domain. ",
              "Gespieltes Gespräch von Wikimedia; die Aufnahme ist gemeinfrei. ",
            )
          : label(
              "ضبط انسانیِ خواندن متن از Google FLEURS؛ مجوز CC-BY 4.0. ",
              "Human read-speech from Google FLEURS; CC-BY 4.0. ",
              "Von Menschen gelesene Texte aus Google FLEURS; CC-BY 4.0. ",
            ),
      ),
    );
    const notice = element(
      "a",
      label("منبع و مجوز", "Source and licence", "Quelle und Lizenz"),
    );
    notice.href = "/learning-core/human-speech/NOTICE.txt";
    credit.append(notice);
    section.append(credit);
    const definitions = humanSpeechQuestions(lesson);
    for (const [index, question] of definitions.entries()) {
      const check = lesson.checks[index]!;
      const fieldset = element("fieldset");
      fieldset.dataset.humanCheck = question.id;
      fieldset.style.cssText =
        "min-width:0;border:1px solid #c7cbd2;border-radius:12px;padding:12px";
      const legend = element(
        "legend",
        support === "fa" ? check.promptFa : check.prompt,
      );
      legend.lang = support === "fa" ? "fa" : language;
      legend.dir = support === "fa" ? "rtl" : "ltr";
      fieldset.append(legend);
      const status = element("p");
      status.setAttribute("role", "status");
      const savedStatus = element("p");
      savedStatus.setAttribute("role", "status");
      const inputs: HTMLInputElement[] = [];
      const checkButton = button(
        label("بررسی پاسخ", "Check answer", "Antwort prüfen"),
        () => {
          const answer = answers.check(question, Date.now());
          refresh();
          if (answer.saved) notifySaved();
        },
      );
      function refresh() {
        const answer = answers.read(question);
        for (const input of inputs)
          input.checked = input.value === answer.selectedId;
        checkButton.disabled = !answer.selectedId;
        status.textContent =
          answer.outcome === "correct"
            ? label(
                "پاسخ با ضبط هماهنگ است. ",
                "The answer matches the recording. ",
                "Die Antwort passt zur Aufnahme. ",
              ) + check.evidence
            : answer.outcome === "try_again"
              ? (support === "fa"
                  ? check.hintFa
                  : label(
                      "",
                      "Listen again and compare: ",
                      "Höre erneut und vergleiche: ",
                    )) +
                (support === "fa" ? " " : "") +
                check.evidence
              : "";
        savedStatus.textContent = answer.saved
          ? ""
          : label(
              "ذخیره ممکن نشد؛ انتخاب و بازخورد فعلاً در همین صفحه حفظ می‌شوند.",
              "Saving failed; your choice and feedback remain in this page for now.",
              "Speichern fehlgeschlagen; Auswahl und Rückmeldung bleiben vorerst auf dieser Seite.",
            );
      }
      for (const option of question.options) {
        const choice = element("label");
        choice.style.cssText =
          "display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer";
        const input = element("input");
        input.type = "radio";
        input.name = `${prefix}-check-${index}`;
        input.id = `${prefix}-check-${index}-${option.id}`;
        input.value = option.id;
        input.addEventListener("change", () => {
          const answer = answers.select(question, option.id, Date.now());
          refresh();
          if (answer.saved) notifySaved();
        });
        inputs.push(input);
        const text = element("span", option.label);
        text.lang = language;
        text.dir = "ltr";
        choice.append(input, text);
        fieldset.append(choice);
      }
      fieldset.append(checkButton, status, savedStatus);
      refresh();
      // نخستین سؤال پیش از کنترل پخش دیده می‌شود؛ پاسخ و گزینه‌های همان سؤال دست‌نخورده‌اند.
      if (index === 0) section.insertBefore(fieldset, speedRow);
      else section.append(fieldset);
    }
    disposeContent = mountRecorder(lesson);
    if (focused) doc.getElementById(focused)?.focus({ preventScroll: true });
  }

  function mountRecorder(lesson: HumanSpeechLesson): () => void {
    const details = element("details");
    details.dataset.humanRecording = lesson.id;
    details.append(
      element(
        "summary",
        label(
          "ضبط و مقایسهٔ موقت تلفظ",
          "Record and compare pronunciation temporarily",
          "Aussprache vorübergehend aufnehmen und vergleichen",
        ),
      ),
    );
    details.append(
      element(
        "p",
        label(
          "با انتخاب ضبط، میکروفون حداکثر ۳۰ ثانیه فعال می‌شود. صدا فقط موقتاً در همین صفحه است؛ ذخیره یا ارسال نمی‌شود و نمره یا تشخیص خودکار تلفظ ندارد. تغییر نمونه، بستن این بخش یا رفتن از صفحه ضبط‌ها را پاک می‌کند.",
          "Choose Record to use the microphone for up to 30 seconds. Audio stays temporarily in this page; it is neither saved nor uploaded, and receives no pronunciation score or automatic diagnosis. Changing sample, closing this section or leaving the page clears takes.",
          "Mit Aufnehmen wird das Mikrofon höchstens 30 Sekunden verwendet. Das Audio bleibt vorübergehend auf dieser Seite, wird weder gespeichert noch hochgeladen und erhält keine Aussprachebewertung oder automatische Diagnose. Ein Beispielwechsel, Schließen dieses Abschnitts oder Verlassen der Seite löscht die Aufnahmen.",
        ),
      ),
    );
    const focusLabel = element(
      "label",
      label("تمرکز مقایسه", "Comparison focus", "Vergleichsfokus"),
    );
    const focus = element("select");
    focus.id = `${prefix}-focus`;
    focusLabel.htmlFor = focus.id;
    focus.style.cssText =
      "min-height:44px;padding:8px;font:inherit;margin-inline:8px;max-width:100%";
    const foci = [
      {
        id: "stress",
        text: label("تکیهٔ واژه", "Word stress", "Wortakzent"),
        action: label(
          "یک واژهٔ مهم را از متن انتخاب کن. در هر دو صدا هجای برجسته را پیدا کن، خودت علامت بزن و همان بخش را دوباره بگو.",
          "Choose one content word from the transcript. Listen to both voices for its strongest syllable, mark it yourself, then repeat that part.",
          "Wähle ein Inhaltswort aus dem Text. Höre bei beiden Stimmen auf die stärkste Silbe, markiere sie selbst und wiederhole den Abschnitt.",
        ),
      },
      {
        id: "chunks",
        text: label(
          "گروه‌بندی و مکث",
          "Chunking and pauses",
          "Sprechgruppen und Pausen",
        ),
        action: label(
          "در متن بین دو گروه معنایی خط بگذار. مکث خودت را با هر دو صدا مقایسه کن و هر گروه را یک‌نفس دوباره ضبط کن.",
          "Mark a boundary between two meaning groups. Compare your pauses with both voices, then record each group again in one breath.",
          "Markiere eine Grenze zwischen zwei Sinneinheiten. Vergleiche deine Pausen mit beiden Stimmen und nimm jede Einheit erneut in einem Atemzug auf.",
        ),
      },
      {
        id: "intonation",
        text: label(
          "آهنگ پایان جمله",
          "Sentence ending",
          "Satzmelodie am Ende",
        ),
        action: label(
          "بخش پایانی جمله را در هر دو صدا گوش بده. بالا یا پایین رفتن آهنگ را خودت مشخص کن، سپس ضبط اول و تازه را کنار هم بشنو.",
          "Listen to the sentence ending in both voices. Decide yourself whether the pitch rises or falls, then compare your first and new takes.",
          "Höre bei beiden Stimmen auf das Satzende. Entscheide selbst, ob die Tonhöhe steigt oder fällt, und vergleiche deine erste mit deiner neuen Aufnahme.",
        ),
      },
    ];
    for (const item of foci) {
      const option = element("option", item.text);
      option.value = item.id;
      focus.append(option);
    }
    const action = element("p", foci[0]!.action);
    focus.addEventListener("change", () => {
      action.textContent =
        foci.find((item) => item.id === focus.value)?.action ?? "";
    });
    details.append(focusLabel, focus, action);
    const pair = new HumanSpeechTakePair(view!.URL);
    const status = element("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    let active = true;
    let epoch = 0;
    let state: "idle" | "requesting" | "recording" | "finishing" = "idle";
    let request: AbortController | null = null;
    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;
    let capture: RecordingCapture | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const takes = element("div");
    const takePlayers = new Set<HTMLAudioElement>();
    const record = button(
      label(
        "ضبط تا ۳۰ ثانیه",
        "Record up to 30 seconds",
        "Bis zu 30 Sekunden aufnehmen",
      ),
      () => void start(),
    );
    const stop = button(
      label("پایان ضبط", "Stop recording", "Aufnahme beenden"),
      finish,
    );
    const cancel = button(
      label(
        "لغو درخواست میکروفون",
        "Cancel microphone request",
        "Mikrofonanfrage abbrechen",
      ),
      () => {
        cancelCapture();
        status.textContent = label(
          "درخواست لغو شد.",
          "Request cancelled.",
          "Anfrage abgebrochen.",
        );
        update();
      },
    );
    const keep = button(
      label(
        "نگه‌داشتن این ضبط به‌عنوان نوبت اول",
        "Keep this as the first take",
        "Als erste Aufnahme behalten",
      ),
      () => {
        if (pair.keepFirst()) showTakes();
        else
          status.textContent = label(
            "پخش این نسخهٔ مقایسه آماده نشد؛ ضبط فعلی حفظ شده است.",
            "The comparison copy could not be prepared; your current take is retained.",
            "Die Vergleichskopie konnte nicht vorbereitet werden; deine aktuelle Aufnahme bleibt erhalten.",
          );
      },
    );
    const clear = button(
      label(
        "پاک‌کردن ضبط‌های موقت",
        "Clear temporary takes",
        "Vorübergehende Aufnahmen löschen",
      ),
      clearTakes,
    );
    record.dataset.humanRecordAction = "record";
    stop.dataset.humanRecordAction = "stop";
    cancel.dataset.humanRecordAction = "cancel";
    keep.dataset.humanRecordAction = "keep";
    clear.dataset.humanRecordAction = "clear";
    const controls = element("div");
    controls.style.cssText =
      "display:flex;flex-wrap:wrap;gap:8px;margin-block:12px";
    controls.append(record, stop, cancel, keep, clear);
    details.append(controls, status, takes);
    section.append(details);

    function update() {
      microphoneBusy = state !== "idle";
      for (const play of referenceButtons) play.disabled = microphoneBusy;
      for (const audio of players) audio.controls = !microphoneBusy;
      record.disabled = state !== "idle";
      stop.hidden = state !== "recording";
      cancel.hidden = state !== "requesting";
      keep.disabled = state !== "idle" || !pair.currentUrl || !!pair.firstUrl;
      clear.disabled = state !== "idle" || (!pair.currentUrl && !pair.firstUrl);
    }
    function releaseTakePlayers() {
      for (const audio of takePlayers) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        players.delete(audio);
      }
      takePlayers.clear();
    }
    function showTakes() {
      releaseTakePlayers();
      takes.replaceChildren();
      for (const [url, title] of [
        [pair.firstUrl, label("ضبط اول", "First take", "Erste Aufnahme")],
        [
          pair.currentUrl,
          label("ضبط تازه", "Current take", "Aktuelle Aufnahme"),
        ],
      ] as const) {
        if (!url) continue;
        const audio = makeAudio();
        audio.src = url;
        audio.setAttribute("aria-label", title);
        takePlayers.add(audio);
        takes.append(element("p", title), audio);
      }
      update();
    }
    function releaseTracks() {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (timeout !== null) clearTimeout(timeout);
      timeout = null;
    }
    function cancelCapture() {
      epoch++;
      request?.abort();
      request = null;
      capture?.fail();
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          /* Tracks are released below. */
        }
      }
      recorder = null;
      capture = null;
      releaseTracks();
      state = "idle";
    }
    function clearTakes() {
      cancelCapture();
      releaseTakePlayers();
      pair.clear();
      takes.replaceChildren();
      status.textContent = "";
      update();
    }
    function finish() {
      if (state !== "recording" || !recorder) return;
      capture?.stop();
      state = "finishing";
      try {
        recorder.stop();
      } catch {
        capture?.fail();
        cancelCapture();
        status.textContent = label(
          "ضبط قابل استفاده‌ای آماده نشد.",
          "No usable recording was produced.",
          "Es entstand keine nutzbare Aufnahme.",
        );
      }
      releaseTracks();
      update();
    }
    async function start() {
      if (!active || state !== "idle") return;
      if (!view!.navigator.mediaDevices?.getUserMedia || !view!.MediaRecorder) {
        status.textContent = label(
          "ضبط در این مرورگر ممکن نیست؛ دو صدای انسانی را گوش بده و خودت مقایسه کن.",
          "Recording is unavailable in this browser. Listen to both human voices and compare manually.",
          "Dieser Browser kann nicht aufnehmen. Höre beide menschlichen Stimmen und vergleiche selbst.",
        );
        return;
      }
      cancelReference();
      pauseAll();
      const job = ++epoch;
      state = "requesting";
      request = new AbortController();
      status.textContent = label(
        "در انتظار اجازهٔ میکروفون…",
        "Waiting for microphone permission…",
        "Warten auf die Mikrofonfreigabe…",
      );
      update();
      try {
        const acquired = await requestMicrophone(
          () => view!.navigator.mediaDevices.getUserMedia({ audio: true }),
          { signal: request.signal, timeoutMs: 30_000 },
        );
        if (!active || job !== epoch) {
          acquired.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = acquired;
        const current = new view!.MediaRecorder(acquired);
        recorder = current;
        const captured = new RecordingCapture();
        capture = captured;
        current.ondataavailable = (event) => captured.add(event.data);
        current.onerror = () => {
          captured.fail();
          if (job === epoch) finish();
        };
        current.onstop = () => {
          acquired.getTracks().forEach((track) => track.stop());
          if (!active || job !== epoch) return;
          captured.stop();
          const result = captured.finish(current.mimeType || "audio/webm");
          releaseTracks();
          recorder = null;
          capture = null;
          state = "idle";
          if (result && pair.replace(result.blob)) {
            status.textContent = label(
              "ضبط موقت آماده است؛ گوش بده و خودت مقایسه کن.",
              "Temporary recording ready. Listen and compare yourself.",
              "Vorübergehende Aufnahme bereit. Höre sie an und vergleiche selbst.",
            );
            showTakes();
          } else {
            status.textContent = label(
              "ضبط قابل استفاده‌ای آماده نشد؛ دوباره تلاش کن.",
              "No usable recording was produced. Try again.",
              "Es entstand keine nutzbare Aufnahme. Versuche es erneut.",
            );
            update();
          }
        };
        current.start();
        state = "recording";
        status.textContent = label(
          "در حال ضبط؛ پایان خودکار پس از ۳۰ ثانیه.",
          "Recording; stops automatically after 30 seconds.",
          "Aufnahme läuft; endet automatisch nach 30 Sekunden.",
        );
        timeout = setTimeout(finish, 30_000);
        update();
      } catch {
        if (!active || job !== epoch) return;
        cancelCapture();
        status.textContent = label(
          "میکروفون در دسترس نیست؛ اجازه یا تنظیمات مرورگر را بررسی کن.",
          "The microphone is unavailable. Check permission and browser settings.",
          "Das Mikrofon ist nicht verfügbar. Prüfe Freigabe und Browsereinstellungen.",
        );
        update();
      }
    }
    const hidden = () => {
      if (doc.hidden) clearTakes();
    };
    const pagehide = () => clearTakes();
    details.addEventListener("toggle", () => {
      if (active && !details.open) clearTakes();
    });
    doc.addEventListener("visibilitychange", hidden);
    view!.addEventListener("pagehide", pagehide);
    update();
    return () => {
      active = false;
      clearTakes();
      doc.removeEventListener("visibilitychange", hidden);
      view!.removeEventListener("pagehide", pagehide);
    };
  }

  const refreshSupport = () => {
    if (disposed || options.supportLanguage) return;
    const next = readSupportLanguage(language);
    if (support !== next) {
      support = next;
      render();
    }
  };
  const pauseWhenHidden = () => {
    if (doc.hidden) {
      cancelReference(true);
      pauseAll();
    }
  };
  const pauseOnPagehide = () => {
    cancelReference(true);
    pauseAll();
  };
  view.addEventListener("automaticity:support-language", refreshSupport);
  view.addEventListener("storage", refreshSupport);
  view.addEventListener("pagehide", pauseOnPagehide);
  doc.addEventListener("visibilitychange", pauseWhenHidden);
  render();
  return () => {
    disposed = true;
    disposeContent();
    releasePlayers();
    view.removeEventListener("automaticity:support-language", refreshSupport);
    view.removeEventListener("storage", refreshSupport);
    view.removeEventListener("pagehide", pauseOnPagehide);
    doc.removeEventListener("visibilitychange", pauseWhenHidden);
    if (root.contains(section)) section.remove();
  };
}
