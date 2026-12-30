import type {
  CoachAttempt,
  CoachTask,
} from "@automaticity/learning-core/automaticity";
import { durationMatches, type SoundTiming } from "./coach-recorder";

type Domain = CoachTask["domain"];
type Language = CoachTask["language"];
type Prompt = { en: string; de: string; fa: string };
type Step = "first" | "retry" | "transfer";
const domains: Domain[] = ["study", "thesis", "work", "life"];

// Each cue stands on its own so that a new session never starts halfway through a story.
const situations: Record<Domain, [Prompt, ...Prompt[]]> = {
  study: [
    {
      en: "Two lectures overlap. How would you ask a classmate for help?",
      de: "Zwei Vorlesungen überschneiden sich. Wie bittest du jemanden aus deinem Kurs um Hilfe?",
      fa: "دو کلاس هم‌زمان شده‌اند. از هم‌کلاسی‌ات کمک بخواه.",
    },
    {
      en: "A new student is nervous about an oral exam. What would you suggest?",
      de: "Ein neuer Student ist vor der mündlichen Prüfung nervös. Was rätst du ihm?",
      fa: "به یک دانشجوی تازه‌وارد برای امتحان شفاهی راهنمایی بده.",
    },
    {
      en: "Your group needs a smaller project. What would you leave out, and why?",
      de: "Euer Projekt ist zu groß. Worauf würdest du verzichten und warum?",
      fa: "برای کوچک‌تر کردن پروژهٔ گروهی دلیل بیاور.",
    },
    {
      en: "Two graphs seem to disagree. What would you ask the lecturer?",
      de: "Zwei Diagramme scheinen sich zu widersprechen. Was fragst du die Dozentin?",
      fa: "تناقض بین دو نمودار را با استاد مطرح کن.",
    },
  ],
  thesis: [
    {
      en: "Your supervisor wants a narrower research question. How would you explain the new focus?",
      de: "Deine Betreuerin möchte eine engere Forschungsfrage. Wie erklärst du den neuen Schwerpunkt?",
      fa: "تمرکز تازهٔ پرسش پژوهش را برای استاد راهنما شرح بده.",
    },
    {
      en: "You found a gap in your data. How will you handle it in your thesis?",
      de: "Du hast eine Lücke in deinen Daten entdeckt. Wie gehst du in deiner Arbeit damit um?",
      fa: "راه برخورد با داده‌های گم‌شده را توضیح بده.",
    },
    {
      en: "A reader questions your method. How would you explain your choice?",
      de: "Ein Leser hinterfragt deine Methode. Wie begründest du deine Wahl?",
      fa: "در برابر پرسش یک خواننده از انتخاب روش دفاع کن.",
    },
    {
      en: "Your experiment gave surprising results. What will you check first?",
      de: "Die Ergebnisse deines Experiments sind überraschend. Was prüfst du zuerst?",
      fa: "برای نتیجهٔ غیرمنتظرهٔ آزمایش گام بعدی را بیان کن.",
    },
  ],
  work: [
    {
      en: "A client needs the report early. How would you negotiate a realistic deadline?",
      de: "Ein Kunde braucht den Bericht früher. Wie vereinbarst du einen realistischen Termin?",
      fa: "برای تحویل زودتر گزارش با مشتری صحبت کن.",
    },
    {
      en: "Your colleague has missed the meeting. How would you explain what changed?",
      de: "Eine Kollegin hat die Besprechung verpasst. Wie erklärst du ihr die Änderungen?",
      fa: "تغییرهای جلسه را به همکارت بگو.",
    },
    {
      en: "The team disagrees about a new tool. How would you suggest trying it out?",
      de: "Im Team gibt es Streit über ein neues Werkzeug. Wie schlägst du einen Probelauf vor?",
      fa: "برای آزمایش ابزار تازه به تیم پیشنهاد بده.",
    },
    {
      en: "You notice a mistake in an invoice. How would you tell your manager?",
      de: "Du entdeckst einen Fehler in einer Rechnung. Wie informierst du deinen Vorgesetzten?",
      fa: "یک اشتباه در صورت‌حساب را گزارش کن.",
    },
  ],
  life: [
    {
      en: "The bus has been cancelled. How would you change your plans with a friend?",
      de: "Dein Bus fällt aus. Wie änderst du deine Pläne mit einer Freundin?",
      fa: "بعد از لغو اتوبوس با دوستت هماهنگ کن.",
    },
    {
      en: "A neighbour has your parcel. How would you arrange to collect it?",
      de: "Ein Nachbar hat dein Paket angenommen. Wie vereinbarst du die Abholung?",
      fa: "برای گرفتن بسته با همسایه هماهنگ کن.",
    },
    {
      en: "You have a second appointment at the same time. How would you reschedule by phone?",
      de: "Du hast zwei Termine zur gleichen Zeit. Wie verschiebst du einen davon am Telefon?",
      fa: "یکی از دو قرار هم‌زمان را تلفنی جابه‌جا کن.",
    },
    {
      en: "Your kitchen tap is leaking. What would you tell the landlord?",
      de: "Der Wasserhahn in deiner Küche tropft. Was sagst du dem Vermieter?",
      fa: "خرابی شیر آب را به صاحبخانه اطلاع بده.",
    },
  ],
};
// A learner may already know every reviewed sentence. Transfer then uses its
// own situations rather than recycling an earlier answer as an unseen probe.
const additional: Record<Domain, [Prompt, ...Prompt[]]> = {
  study: [
    {
      en: "A new course has no syllabus yet. What information do you need before enrolling?",
      de: "Für einen neuen Kurs gibt es noch keinen Plan. Was möchtest du vor der Anmeldung wissen?",
      fa: "پیش از نام‌نویسی برای یک درس تازه اطلاعات بگیر.",
    },
    {
      en: "You can redo one part of your presentation. What would you change?",
      de: "Du darfst einen Teil deines Referats neu gestalten. Was änderst du?",
      fa: "برای بهتر شدن یکی از بخش‌های ارائه پیشنهاد بده.",
    },
    {
      en: "Your group needs a quiet place to meet on campus. What would you suggest?",
      de: "Deine Lerngruppe sucht einen ruhigen Ort auf dem Campus. Was schlägst du vor?",
      fa: "جای مناسبی برای جلسهٔ گروه در دانشگاه پیشنهاد بده.",
    },
  ],
  thesis: [
    {
      en: "Your supervisor asks for one practical use of your findings. What would you say?",
      de: "Dein Betreuer fragt nach einer praktischen Anwendung deiner Ergebnisse. Was antwortest du?",
      fa: "یک کاربرد عملی برای نتایج پایان‌نامه مطرح کن.",
    },
    {
      en: "Two reviewers interpret a source differently. How would you present both views?",
      de: "Zwei Gutachter verstehen eine Quelle unterschiedlich. Wie stellst du beide Sichtweisen dar?",
      fa: "دو برداشت متفاوت از یک منبع را شرح بده.",
    },
    {
      en: "You have one more week for your thesis. How will you use it?",
      de: "Für deine Abschlussarbeit hast du eine Woche mehr Zeit. Wie nutzt du sie?",
      fa: "برنامه‌ات برای یک هفته وقت بیشتر را بیان کن.",
    },
  ],
  work: [
    {
      en: "You want to change a meeting to a video call. How would you ask your team?",
      de: "Du möchtest ein Treffen als Videokonferenz abhalten. Wie fragst du dein Team?",
      fa: "به همکاران پیشنهاد بده جلسه را آنلاین برگزار کنید.",
    },
    {
      en: "A new teammate needs access to a folder. What would you tell them to do?",
      de: "Ein neues Teammitglied braucht Zugriff auf einen Ordner. Was rätst du ihm?",
      fa: "روش گرفتن دسترسی به یک پوشه را به همکار تازه بگو.",
    },
    {
      en: "An interviewer asks about learning a new skill quickly. What example would you give?",
      de: "Im Bewerbungsgespräch geht es darum, schnell etwas zu lernen. Welches Beispiel nennst du?",
      fa: "در مصاحبه برای یادگیری سریع مهارت تازه مثالی بزن.",
    },
  ],
  life: [
    {
      en: "The restaurant has lost your reservation. What would you ask the staff?",
      de: "Das Restaurant findet deine Reservierung nicht. Was fragst du das Personal?",
      fa: "برای پیدا کردن رزروت از کارکنان رستوران کمک بخواه.",
    },
    {
      en: "Your bike needs a repair before the weekend. How would you arrange it?",
      de: "Dein Fahrrad muss vor dem Wochenende repariert werden. Wie vereinbarst du das?",
      fa: "برای تعمیر دوچرخه پیش از آخر هفته هماهنگ کن.",
    },
    {
      en: "A friend is visiting your town for the first time. Where would you take them?",
      de: "Eine Freundin besucht zum ersten Mal deine Stadt. Was zeigst du ihr?",
      fa: "برای بازدید دوستت از شهر جایی را پیشنهاد بده.",
    },
  ],
};
const retry: Prompt = {
  en: "How would you say that again from memory, using the feedback?",
  de: "Wie formulierst du deine Antwort mit der Rückmeldung aus dem Gedächtnis neu?",
  fa: "پاسخت را با توجه به بازخورد از حافظه دوباره بساز.",
};
const promptedRecall: Record<NonNullable<CoachAttempt["cue"]>, Prompt> = {
  uncertain: {
    en: "Can you repeat your answer from memory and clarify what is still uncertain?",
    de: "Wie kannst du deine Antwort aus dem Gedächtnis wiederholen und die offene Frage klären?",
    fa: "جواب را از حافظه دوباره بگو و روشن کن کدام بخش هنوز مبهم است.",
  },
  reason: {
    en: "How would you restate your reason from memory?",
    de: "Wie würdest du deine Begründung aus dem Gedächtnis wiederholen?",
    fa: "دلیلت را با توجه به بازخورد از حافظه تکرار کن.",
  },
  compare: {
    en: "How would you repeat your comparison without looking back?",
    de: "Wie formulierst du deinen Vergleich erneut, ohne nachzusehen?",
    fa: "مقایسه‌ات را از حافظه دوباره بساز.",
  },
  condition: {
    en: "How would you state the condition again from memory?",
    de: "Wie würdest du die Bedingung aus dem Gedächtnis noch einmal formulieren?",
    fa: "شرط را از حافظه و با توجه به بازخورد بازگو کن.",
  },
};
type Turn = {
  step: Step;
  domain: Domain;
  prompt: Prompt;
  model: CoachTask | null;
};

// Replaying the saved attempt order keeps a restored draft tied to its question,
// including after midnight or on a paired device. No prompt or answer text is stored here.
export function transferTurn(
  task: CoachTask,
  history: readonly CoachAttempt[],
  round: number,
  bank: readonly CoachTask[],
): Turn {
  const step = round % 3;
  const seen = new Set<string>();
  let previousDay = "";
  let dayIndex = 0;
  let cycle = 0;
  // Keep the starting point stable even when the daily skill changes.
  const first = history.find((a) => a.conversation);
  const seed = first ? (bank.find((t) => t.id === first.taskId) ?? task) : task;
  const index = domains.indexOf(seed.domain);
  const candidates = bank.filter(
    (t) => t.language === task.language && t.skill === task.skill,
  );
  function select(origin: Domain, source: CoachTask) {
    return candidates.find(
      (t) => !seen.has(t.id) && t.domain !== origin && t.id !== source.id,
    );
  }
  // Reconstruct which closed prompts were already offered before this round.
  for (const a of history.slice(0, history.length - step)) {
    if (!a.conversation) {
      seen.add(a.taskId);
      continue;
    }
    if (a.day !== previousDay) {
      dayIndex = 0;
      previousDay = a.day;
    }
    if (dayIndex % 3 === 0) cycle++;
    if (dayIndex % 3 === 2) {
      const source = candidates.find((t) => t.id === a.taskId);
      const used =
        source &&
        select(domains[(index + cycle - 1) % 4] ?? task.domain, source);
      if (used) seen.add(used.id);
    }
    dayIndex++;
  }
  const domain = domains[(index + cycle) % 4] ?? task.domain;
  const cue = history.at(-1)?.cue;
  if (step === 1)
    return {
      step: "retry",
      domain,
      model: null,
      prompt: cue ? promptedRecall[cue] : retry,
    };
  if (step === 2) {
    const model = select(domain, task);
    if (model)
      return {
        step: "transfer",
        domain: model.domain,
        model,
        prompt: { en: model.prompt, de: model.prompt, fa: model.promptFa },
      };
  }
  // Exhausted or sparse banks still get a different setting, explicitly ungraded.
  const next =
    step === 2 ? (domains[(index + cycle + 1) % 4] ?? "work") : domain;
  const list = step === 2 ? additional[next] : situations[next];
  const prompt = list[Math.floor(cycle / 4) % list.length] ?? list[0];
  return {
    step: step === 2 ? "transfer" : "first",
    domain: next,
    model: null,
    prompt,
  };
}

type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem">;
export type Mark = {
  step: Step;
  unscripted: boolean;
  comparison: "same" | "different" | "match" | "error" | "unrated";
  sound?: SoundTiming;
};
// Keep only bounded numeric summaries. Old notes and unreadable measurements
// have no timing evidence, and a missing measurement never means zero sound.
function timing(value: unknown): (SoundTiming & { onsetMs: number }) | null {
  if (!value || typeof value !== "object") return null;
  const { decodedMs, activeMs, onsetMs, gaps } = value as SoundTiming;
  if (
    ![decodedMs, activeMs, gaps].every(Number.isSafeInteger) ||
    decodedMs < 120 ||
    decodedMs > 182000 ||
    // Each gap must lie between two runs of at least six 20 ms frames.
    activeMs < (gaps + 1) * 120 ||
    onsetMs === null ||
    !Number.isSafeInteger(onsetMs) ||
    onsetMs < 0 ||
    gaps < 0 ||
    onsetMs + activeMs + gaps * 600 > decodedMs
  )
    return null;
  return { decodedMs, activeMs, onsetMs, gaps };
}
const key = (language: Language, id: string) =>
  `coach-transfer:v1:${language}:${id}`;
// Only a small annotation of an existing attempt lives on this device. The
// actual recording duration comes exclusively from the validated coach diary.
export function writeMark(
  store: Writer,
  language: Language,
  id: string,
  mark: Mark,
) {
  const { step, unscripted, comparison } = mark;
  const sound = unscripted && step !== "retry" ? timing(mark.sound) : null;
  store.setItem(
    key(language, id),
    JSON.stringify({
      step,
      unscripted,
      comparison,
      ...(sound ? { sound } : {}),
    }),
  );
}
export function readMark(
  store: Reader,
  language: Language,
  id: string,
): Mark | null {
  const raw = store.getItem(key(language, id));
  if (raw === null) return null;
  const m: unknown = JSON.parse(raw);
  if (
    !m ||
    typeof m !== "object" ||
    !("step" in m) ||
    !("unscripted" in m) ||
    !("comparison" in m) ||
    typeof m.unscripted !== "boolean" ||
    (m.step !== "first" && m.step !== "retry" && m.step !== "transfer") ||
    (m.comparison !== "same" &&
      m.comparison !== "different" &&
      m.comparison !== "match" &&
      m.comparison !== "error" &&
      m.comparison !== "unrated")
  )
    throw Error("Invalid transfer note");
  const sound =
    m.unscripted && m.step !== "retry" && "sound" in m ? timing(m.sound) : null;
  return {
    step: m.step,
    unscripted: m.unscripted,
    comparison: m.comparison,
    ...(sound ? { sound } : {}),
  };
}
export function clearMarks(
  store: Pick<Storage, "removeItem">,
  language: Language,
  rows: readonly CoachAttempt[],
) {
  for (const a of rows)
    if (a.conversation) store.removeItem(key(language, a.id));
}
function emptyDay(day: string) {
  return {
    day,
    samples: 0,
    recordedMs: 0,
    spokenTransfers: 0,
    unfinished: 0,
    transfers: 0,
    retries: 0,
    matches: 0,
    compared: 0,
    recalled: 0,
    checked: 0,
    measuredFirst: [] as SoundTiming[],
    measuredTransfers: [] as SoundTiming[],
  };
}
export function transferDays(
  rows: readonly CoachAttempt[],
  store: Reader,
  language: Language,
) {
  const days = new Map<string, ReturnType<typeof emptyDay>>();
  const seen = new Set<string>();
  // Locally cleared notes and switches between devices may leave gaps. Never
  // combine attempts from two unfinished rounds into a complete sequence.
  let pending: { day: string; taskId: string; step: "first" | "retry" } | null =
    null;
  for (const a of rows) {
    if (
      !a.conversation ||
      seen.has(a.id) ||
      !a.taskId.startsWith(`${language}-`)
    )
      continue;
    seen.add(a.id);
    const m = readMark(store, language, a.id);
    if (!m) {
      pending = null;
      continue;
    }
    const day = days.get(a.day) ?? emptyDay(a.day);
    days.set(a.day, day);
    const linked: boolean =
      pending !== null && pending.day === a.day && pending.taskId === a.taskId;
    const completeTransfer =
      m.step === "transfer" &&
      linked &&
      pending?.step === "retry" &&
      day.unfinished > 0;
    if (m.step === "first") {
      day.unfinished++;
      pending = { day: a.day, taskId: a.taskId, step: "first" };
    }
    if (m.step === "retry") {
      day.retries++;
      pending =
        linked && pending?.step === "first"
          ? { day: a.day, taskId: a.taskId, step: "retry" }
          : null;
      if (
        a.mode === "text" &&
        !a.assisted &&
        (m.comparison === "same" || m.comparison === "different")
      ) {
        day.checked++;
        if (m.comparison === "same") day.recalled++;
      }
    }
    if (m.step === "transfer") {
      day.transfers++;
      if (day.unfinished && linked && pending?.step === "retry")
        day.unfinished--;
      pending = null;
      if (
        a.mode === "text" &&
        !a.assisted &&
        (m.comparison === "match" || m.comparison === "error")
      ) {
        day.compared++;
        if (m.comparison === "match") day.matches++;
      }
    }
    // A retry is a rehearsal, never an independent sample. Text and transcriptions
    // cannot be silently promoted to evidence of independent speech.
    if (
      m.step !== "retry" &&
      m.unscripted &&
      a.mode === "speech" &&
      !a.assisted &&
      a.durationMs !== null &&
      Number.isSafeInteger(a.durationMs) &&
      a.durationMs > 0
    ) {
      day.samples++;
      day.recordedMs += a.durationMs;
      if (m.step === "transfer") day.spokenTransfers++;
      // Require a linked first answer and retry. A detached recording or
      // mismatched duration cannot establish evidence for the transfer prompt.
      if (m.sound && durationMatches(m.sound.decodedMs, a.durationMs)) {
        if (completeTransfer) day.measuredTransfers.push(m.sound);
        else if (m.step === "first") day.measuredFirst.push(m.sound);
      }
    }
  }
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}

// Compare the median per recording, not the daily total. More attempts alone
// must not look like a change in the length of one independent response.
export function soundSummary(recordings: readonly SoundTiming[]) {
  const samples = recordings.map(timing).filter((value) => value !== null);
  if (!samples.length) return null;
  const median = (values: number[]) => {
    const sorted = values.sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const upper = sorted[middle];
    if (upper === undefined) throw new RangeError("Empty timing sample");
    if (sorted.length % 2) return upper;
    const lower = sorted[middle - 1];
    if (lower === undefined) throw new RangeError("Missing lower median");
    return (lower + upper) / 2;
  };
  return {
    count: samples.length,
    activeMs: median(samples.map((t) => t.activeMs)),
    onsetMs: median(samples.map((t) => t.onsetMs)),
    gaps: median(samples.map((t) => t.gaps)),
  };
}
