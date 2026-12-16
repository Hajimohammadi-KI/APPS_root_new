import {
  frame,
  normalizePlan,
  opposite,
  splitFrame,
  type Frame,
  type Language,
} from "./intent-frames";

export type MeaningKind =
  | "roles"
  | "polarity"
  | "action"
  | "condition"
  | "relation"
  | "time"
  | "quantity"
  | "quantifier"
  | "certainty"
  | "obligation"
  | "bound"
  | "date"
  | "hypothesis";
export interface MeaningIssue {
  kind: MeaningKind;
  note: string;
  evidence: string;
  alternative?: string;
}
type Alert = (
  kind: MeaningKind,
  note: string,
  evidence: string,
  alternative?: string,
) => void;

const people: readonly (readonly [string, RegExp])[] = [
  [
    "مدیر",
    /\b(?:manager(?:in)?|chef(?:in)?|leiter(?:in)?|director|boss|headteacher)\b/iu,
  ],
  ["معلم", /\b(?:teacher|lehrer(?:in)?|instructor)\b/iu],
  ["پزشک", /\b(?:doctor|arzt|ärztin)\b/iu],
  ["دانشجو", /\b(?:student(?:in)?|schüler(?:in)?|pupil)\b/iu],
  ["مادر", /\b(?:mother|mum|mom|mutter)\b/iu],
  ["پدر", /\b(?:father|dad|vater)\b/iu],
  ["سارا", /\bsarah?\b/iu],
  ["علی", /\bali\b/iu],
  ["مریم", /\bmar[yi]am\b/iu],
  ["رضا", /\breza\b/iu],
  ["مینا", /\bmina\b/iu],
  ["آنا", /\banna\b/iu],
  ["لیلا", /\b(?:leila|leyla|laila)\b/iu],
  ["امیر", /\bamir\b/iu],
  ["نیما", /\bnima\b/iu],
  ["حسین", /\bh[ou]sse?in\b/iu],
  ["زهرا", /\bzahra\b/iu],
];
function roleContrast(fa: string, s: string, lang: Language, add: Alert) {
  const who = people.filter(([name]) =>
    (" " + fa + " ").includes(" " + name + " "),
  );
  if (
    who.length !== 2 ||
    /درخواست شد|گفته شد|توسط|خواسته شد|همدیگر|یکدیگر/u.test(fa)
  )
    return;
  const [a, b] = who.sort((x, y) => fa.indexOf(x[0]) - fa.indexOf(y[0]));
  if (!a || !b) return;
  const middle = fa
    .slice(fa.indexOf(a[0]) + a[0].length, fa.indexOf(b[0]))
    .trim();
  const tail = fa.slice(fa.indexOf(b[0]) + b[0].length);
  const ask =
    middle === "از" &&
    /^\s+(?:درخواست )?(?:خواست|می خواهد|درخواست کرد)/u.test(tail);
  const tell = middle === "به" && /^\s+(?:گفت|خبر داد|توضیح داد)/u.test(tail);
  const gift = middle === "به" && /داد|هدیه کرد|فرستاد/u.test(tail);
  if (!ask && !tell && !gift) return;
  const verb = ask
    ? /\b(?:ask(?:s|ed)?|requests?|requested|bat|bittet|gebeten|aufforderte)\b/iu
    : tell
      ? /\b(?:told|tells?|sagte|sagt|erklärte|gesagt|informed)\b/iu
      : /\b(?:gave|gives?|sent|sends?|gab|gibt|schickte|schenkte)\b/iu;
  const v = verb.exec(s),
    first = a[1].exec(s),
    second = b[1].exec(s);
  if (
    !v ||
    !first ||
    !second ||
    a[1].test(s.slice(first.index + first[0].length)) ||
    b[1].test(s.slice(second.index + second[0].length))
  )
    return;
  // Read agent, not surface position, in passive clauses. A fronted German
  // object with explicit accusative or dative marking must not be reversed.
  const passive =
    /\b(?:was|were|is|been|wurde|wurden|wird)\b.{0,30}\b(?:by|von|vom)\b/iu.test(
      s,
    );
  const left = passive ? first : second,
    right = passive ? second : first;
  if (left.index >= right.index) return;
  if (!passive && !(left.index < v.index && v.index < right.index)) return;
  if (
    !passive &&
    /\b(?:den|dem|to|von|an|mit|der)\s*$/iu.test(s.slice(0, left.index)) &&
    !(lang === "de" && /^der $/iu.test(s.slice(0, left.index)))
  )
    return;
  if (
    passive &&
    !/\b(?:by|von|vom)\b/iu.test(s.slice(first.index, second.index))
  )
    return;
  const action = ask
    ? "درخواست می‌کند"
    : tell
      ? "پیام می‌دهد"
      : "چیزی می‌فرستد یا می‌دهد";
  const note =
    "نقش‌ها را مقایسه کن. در فارسی " +
    a[0] +
    " " +
    action +
    " و مخاطب " +
    b[0] +
    " است. در این عبارت نقش‌ها ممکن است برعکس خوانده شوند.";
  let alternative: string | undefined;
  if (!passive) {
    const subject = s.slice(0, left.index + left[0].length),
      target = s
        .slice(v.index + v[0].length, right.index + right[0].length)
        .trim();
    if (
      /^(?:(?:the|die|der)\s+)?\p{L}+$/iu.test(subject) &&
      /^(?:(?:the|die)\s+)?\p{L}+$/iu.test(target) &&
      !/^der /iu.test(subject)
    ) {
      const lower = subject.replace(/^(The|Die) /u, (x) => x.toLowerCase());
      alternative =
        target.charAt(0).toUpperCase() +
        target.slice(1) +
        " " +
        v[0] +
        " " +
        lower +
        s.slice(right.index + right[0].length);
    }
  }
  add("roles", note, s, alternative);
}

const times: readonly (readonly [RegExp, RegExp])[] = [
  [/جلسه|نشست/, /\b(?:meeting|session|sitzung|besprechung|treffen)\b/iu],
  [/امتحان|آزمون/, /\b(?:exam|test|prüfung|klausur)\b/iu],
  [/کلاس|درس/, /\b(?:class|lesson|unterricht|kurs)\b/iu],
  [
    /ناهار|صبحانه|شام/,
    /\b(?:breakfast|lunch|dinner|frühstück|mittagessen|abendessen)\b/iu,
  ],
  [/سفر|پرواز/, /\b(?:trip|journey|flight|reise|flug)\b/iu],
  [/کار/, /\b(?:work|arbeit)\b/iu],
  [/مهلت/, /\b(?:deadline|frist)\b/iu],
];
function temporal(fa: string, s: string, lang: Language, add: Alert) {
  const p = /(قبل از|پیش از|بعد از|پس از)\s+(\S+)/u.exec(fa),
    t =
      /\b(before|after|vor|nach)\s+((?:(?:the|a|an|our|my|der|dem|einem|einer|unserer|meiner|meinem) )?\p{L}+)\b/iu.exec(
        s,
      );
  if (!p || !t || !times.some(([a, b]) => a.test(p[2]!) && b.test(t[2]!)))
    return;
  const before = /قبل|پیش/u.test(p[1]!);
  if (before === /^(?:before|vor)$/iu.test(t[1]!)) return;
  if (
    /\b(?:never|not|no|nicht|erst|any time)\s*$/iu.test(s.slice(0, t.index)) ||
    /نه |نمی|نکرد/.test(fa)
  )
    return;
  const alt =
    lang === "en" ? (before ? "before" : "after") : before ? "vor" : "nach";
  add(
    "time",
    "ترتیب رویدادها فرق دارد. در فارسی کار " +
      (before ? "پیش از" : "بعد از") +
      " این رویداد انجام می‌شود.",
    t[0],
    alt + " " + t[2],
  );
}

const numericWords = [
  ["صفر", "zero", "null"],
  ["یک", "one", "eins"],
  ["دو", "two", "zwei"],
  ["سه", "three", "drei"],
  ["چهار", "four", "vier"],
  ["پنج", "five", "fünf"],
  ["شش", "six", "sechs"],
  ["هفت", "seven", "sieben"],
  ["هشت", "eight", "acht"],
  ["نه", "nine", "neun"],
  ["ده", "ten", "zehn"],
  ["یازده", "eleven", "elf"],
  ["دوازده", "twelve", "zwölf"],
  ["سیزده", "thirteen", "dreizehn"],
  ["چهارده", "fourteen", "vierzehn"],
  ["پانزده", "fifteen", "fünfzehn"],
  ["شانزده", "sixteen", "sechzehn"],
  ["هفده", "seventeen", "siebzehn"],
  ["هجده", "eighteen", "achtzehn"],
  ["نوزده", "nineteen", "neunzehn"],
  ["بیست", "twenty", "zwanzig"],
  ["سی", "thirty", "dreißig"],
  ["چهل", "forty", "vierzig"],
  ["پنجاه", "fifty", "fünfzig"],
  ["صد", "hundred", "hundert"],
];
function amount(s: string, col: number) {
  const matches = Array.from(s.toLowerCase().matchAll(/\d+|\p{L}+/gu)).flatMap(
    ([w]) => {
      if (/^\d+$/u.test(w)) return [Number(w)];
      const n = numericWords.findIndex((row) => row[col] === w);
      if (n < 0 || (col === 0 && w === "نه")) return [];
      return [n <= 20 ? n : [30, 40, 50, 100][n - 21]!];
    },
  );
  return matches.length === 1 ? matches[0] : undefined;
}
function quantity(fa: string, s: string, lang: Language, add: Alert) {
  if (
    /\d[.:٫٬,/-]\d|درصد|٪|%|(?:^| )نیم(?: |$)|half|halb|thousand|هزار|میلیون|million/iu.test(
      fa + " " + s,
    )
  )
    return;
  const n = amount(fa, 0),
    m = amount(s, lang === "en" ? 1 : 2);
  if (
    (n === 1 || m === 1) &&
    /یک |\bone\b/iu.test(fa + " " + s) &&
    !/(?:یک |\bone )(?:روز|ساعت|دقیقه|هفته|ماه|سال|نفر|بلیت|سکه|کتاب|day|week|month|year|hour|minute|ticket|person|book)/iu.test(
      fa + " " + s,
    )
  )
    return;
  if (
    n === undefined ||
    m === undefined ||
    !Number.isSafeInteger(n) ||
    !Number.isSafeInteger(m)
  )
    return;
  if (n !== m) {
    if (
      /ساعت|دقیقه|هفته|ماه|روز|سال/u.test(fa) &&
      /\b(?:minutes?|hours?|days?|weeks?|months?|years?|minuten?|stunden?|tage?n?|wochen?|monate?n?|jahre?n?|uhr)\b/iu.test(
        s,
      )
    ) {
      const units = [
        [/دقیقه/, /minut/iu],
        [/ساعت/, /hour|stunde|uhr/iu],
        [/روز/, /day|tag/iu],
        [/هفته/, /week|woche/iu],
        [/ماه/, /month|monat/iu],
        [/سال/, /year|jahr/iu],
      ] as const;
      if (
        !units.some(([a, b]) => a.test(fa) && b.test(s)) ||
        (/ساعت/.test(fa) && Math.abs(n - m) === 12)
      )
        return;
    }
    add(
      "quantity",
      "عددِ فارسی " +
        n.toLocaleString("fa-IR") +
        " است. در پاسخ، " +
        m.toLocaleString("fa-IR") +
        " می‌خوانم. مقدار و واحد را بررسی کن.",
      s,
    );
    return;
  }
  const strict = /(?:^| )(بیشتر|بیش|کمتر) از /u.exec(fa);
  const comparison =
    /\b(more than|less than|fewer than|mehr als|weniger als)\b/iu.exec(s);
  if (
    strict &&
    comparison &&
    !/نباش|نمی|نیست|نه بیشتر|نه کمتر/.test(fa) &&
    !/\b(?:no|not|nicht|never) (?:more|less|fewer|mehr|weniger)\b/iu.test(s)
  ) {
    const above = strict[1] !== "کمتر";
    if (above !== /^(?:more than|mehr als)$/iu.test(comparison[0])) {
      add(
        "bound",
        above
          ? "در فارسی مقدار بیشتر از این عدد است، ولی این عبارت مقدار کمتری را نشان می‌دهد."
          : "در فارسی مقدار کمتر از این عدد است، ولی این عبارت مقدار بیشتری را نشان می‌دهد.",
        comparison[0],
        lang === "de"
          ? above
            ? "mehr als"
            : "weniger als"
          : above
            ? "more than"
            : undefined,
      );
    }
    return;
  }
  const low = /حداقل|دست کم|کمتر از .{1,12} نباشد/u.test(fa),
    high = /حداکثر|حد اکثر|نهایتا|بیشتر از .{1,12} نباشد/u.test(fa);
  if (low === high) return;
  const marker =
    /\b(at most|at least|no more than|no less than|höchstens|mindestens|maximal|minimal)\b/iu.exec(
      s,
    );
  if (
    !marker ||
    low === /^(?:at least|no less than|mindestens|minimal)$/iu.test(marker[0])
  )
    return;
  add(
    "bound",
    low
      ? "منظور فارسی حداقل است. در پاسخ سقف تعیین کرده‌ای."
      : "منظور فارسی حداکثر است. در پاسخ حد پایین تعیین کرده‌ای.",
    marker[0],
    lang === "en"
      ? low
        ? "at least"
        : "at most"
      : low
        ? "mindestens"
        : "höchstens",
  );
}
function modality(fa: string, s: string, lang: Language, add: Alert) {
  const days = [
    [/دیروز/u, /\b(?:yesterday|gestern)\b/iu],
    [/امروز/u, /\b(?:today|heute)\b/iu],
    [/فردا/u, /\b(?:tomorrow|morgen)\b/iu],
  ] as const;
  const p = days.filter(([x]) => x.test(fa)),
    q = days.filter(([, x]) => x.test(s));
  if (
    p.length === 1 &&
    q.length === 1 &&
    p[0] !== q[0] &&
    !/پریروز|پس فردا|پسفردا|day (?:before|after)|übermorgen|vorgestern|(?:am|jeden|dies[em]n?|guten|frühen|späten) morgen/iu.test(
      fa + " " + s,
    )
  )
    add(
      "date",
      "روز مشخص‌شده در جمله با منظور فارسی فرق دارد.",
      q[0]![1].exec(s)![0],
      lang === "en"
        ? ["yesterday", "today", "tomorrow"][days.indexOf(p[0]!)]
        : ["gestern", "heute", "morgen"][days.indexOf(p[0]!)],
    );
  const en = lang === "en";
  const possible =
      /(?:^| )(?:شاید|ممکن است|احتمالا|احتمال دارد|امکان دارد)(?=$|[ ،])/u.test(
        fa,
      ),
    sure = /(?:^| )(?:حتما|قطعا|بی شک|بدون شک)(?=$|[ ،])/u.test(fa);
  const doubt =
    /\b(?:may|might|maybe|perhaps|possibly|vielleicht|möglicherweise|eventuell|könnte(?:n)?)\b/iu.exec(
      s,
    );
  const certain =
    /\b(?:definitely|certainly|for sure|undoubtedly|without (?:a )?doubt|bestimmt|sicherlich|auf jeden fall|ganz sicher|zweifellos)\b/iu.exec(
      s,
    );
  if (
    possible !== sure &&
    !/\b(?:not|nicht)\s+(?:certainly|definitely|bestimmt|sicher)/iu.test(s)
  ) {
    if (possible && certain && !doubt)
      add(
        "certainty",
        "در فارسی از احتمال گفته‌ای، اما این عبارت قطعیت می‌رساند.",
        certain[0],
        en ? "perhaps" : "vielleicht",
      );
    if (sure && doubt && !certain)
      add(
        "certainty",
        "در فارسی قطعیت بیان شده است. این عبارت احتمال را می‌رساند.",
        doubt[0],
        /^(?:may|might|könnte\w*)$/iu.test(doubt[0])
          ? undefined
          : en
            ? "definitely"
            : "auf jeden Fall",
      );
  }
  const optional =
      /لازم نیست|ضرورتی ندارد|نیازی نیست|مجبور نیست|ضروری نیست/.test(fa),
    forbid = /نباید|ممنوع است|اجازه ندار/.test(fa);
  const noNeed =
    /\b(?:(?:do|does)(?: not|n['’]t) (?:have|need) to|need(?: not|n['’]t)|(?:muss|musst|müssen|müsst) (?:\p{L}+ ){0,3}(?:nicht|kein(?:e|em|er|en|es)?))\b/iu.exec(
      s,
    );
  const mustNot =
    /\b(?:must(?: not|n['’]t)|(?:darf|darfst|dürfen|dürft) (?:\p{L}+ ){0,3}(?:nicht|kein(?:e|em|er|en|es)?))\b/iu.exec(
      s,
    );
  if (optional && mustNot && !noNeed)
    add(
      "obligation",
      "در فارسی انجام کار اجباری نیست. این عبارت آن را ممنوع می‌کند.",
      mustNot[0],
      en
        ? /^(?:she|he|it) /iu.test(s)
          ? "does not have to"
          : "do not have to"
        : "nicht müssen",
    );
  if (forbid && noNeed && !mustNot)
    add(
      "obligation",
      "در فارسی کار ممنوع است. این عبارت فقط اجبار را برمی‌دارد.",
      noNeed[0],
      en ? "must not" : "nicht dürfen",
    );
  const some = /فقط (?:برخی|بعضی|تعدادی)|نه همه|همگی نه/.test(fa);
  const none = /هیچ (?:کس|کدام|یک)|هیچکس|هیچکدام/.test(fa);
  const all =
    /^(?:همه|تمام|هر یک) /u.test(fa) &&
    !/(?:^| )ن(?:می|کرد|شد|بود|رفت|داشت|یامد|یا|آمد|داد|باید|گفت|توان|ماند)/u.test(
      fa,
    );
  const partial =
    /\b(?:not (?:all|every(?:one|body)?)|only some|nicht alle|nicht jeder|nur einige)\b/iu.exec(
      s,
    );
  const empty =
    /\b(?:none|nobody|no one|niemand|keiner|keine der|keiner der)\b/iu.exec(s);
  const full =
    /^(?:all|every|everybody|everyone|alle|jede[rsm]?)\b/iu.exec(s) &&
    !/\b(?:not|nicht|never|nie)\b/iu.test(s);
  if (some && (empty || full) && !partial)
    add(
      "quantifier",
      "در فارسی فقط بخشی از گروه را گفته‌ای. پاسخ دربارهٔ همه یا هیچ‌کس است.",
      s,
      en ? "only some" : "nur einige",
    );
  if (none && (partial || full) && !empty)
    add(
      "quantifier",
      "در فارسی هیچ‌یک از گروه منظور نیست. تعداد افراد مشمول نفی را بررسی کن.",
      partial?.[0] ?? s,
      en ? "no one" : "niemand",
    );
  if (all && (empty || partial))
    add(
      "quantifier",
      "در فارسی همهٔ گروه منظور است. دامنهٔ نفی را دوباره بررسی کن.",
      s,
    );
}

// Offer a fragment only when the change is local and preserves tense,
// agreement and clause order. Never delete not from a guessed paraphrase.
function polarityPhrase(
  s: string,
  lang: Language,
  negate: boolean,
  subordinate: boolean,
) {
  if (lang === "en") {
    if (negate) {
      const part =
        /\b(?:will|would|could|can|did|should|have|has|had|is|was|were|are|am)\b/iu.exec(
          s,
        );
      if (
        !part ||
        part.index === 0 ||
        /\b(?:has|have|had) (?:to|a|an|the|my|our|two)\b/iu.test(s)
      )
        return;
      return s.replace(part[0], (x) =>
        x.toLowerCase() === "can" ? "cannot" : x + " not",
      );
    }
    if (
      /\b(?:would|can|could|should|will|have|has|had|is|was|were|are|am) not\b/iu.test(
        s,
      )
    )
      return s.replace(/ not\b/iu, "");
    if (
      /\b(?:won['’]t|wouldn['’]t|can['’]t|cannot|couldn['’]t|isn['’]t|aren['’]t)\b/iu.test(
        s,
      )
    )
      return s.replace(
        /\b(?:won['’]t|wouldn['’]t|can['’]t|cannot|couldn['’]t|isn['’]t|aren['’]t)\b/iu,
        (x) => (/^won/iu.test(x) ? "will" : x.replace(/(?:n['’]t|not)$/iu, "")),
      );
    return;
  }
  if (
    !negate &&
    /\s+nicht\b/iu.test(s) &&
    !/\bnicht (?:mehr|einmal|ganz|immer|unbedingt|so|oft)\b/iu.test(s)
  )
    return s.replace(/\s+nicht\b/iu, "");
  if (negate) {
    const final =
      /\s(?:verloren|gespeichert|abgesagt|gegangen|gekommen|gekauft|geschickt|bezahlt|ab|an|kommen|gehen|absagen|fahren|bleiben)(?: (?:hätte|hätten|hat|haben|bin|ist|sind))?$/iu.exec(
        s,
      );
    if (final) return s.slice(0, final.index) + " nicht" + final[0];
    if (
      subordinate &&
      /^(?:es regnet|ich komme|wir gehen|wir fahren)$/iu.test(s)
    )
      return s.replace(" ", " nicht ");
  }
}
const labels: Record<string, string> = {
  increase: "افزایش",
  decrease: "کاهش",
  open: "باز کردن",
  close: "بستن",
  win: "بردن",
  lose: "از دست دادن یا باخت",
  approve: "پذیرش",
  reject: "رد",
  postpone: "تعویق",
  cancel: "لغو",
  start: "شروع",
  finish: "پایان",
};
function compare(
  a: Frame,
  b: Frame,
  scope: string,
  lang: Language,
  add: Alert,
  canNegate = true,
) {
  if (!a.event || !b.event || a.negative === null || b.negative === null)
    return;
  if (a.event === b.event && a.negative !== b.negative) {
    const alt = canNegate
      ? polarityPhrase(b.text, lang, a.negative, scope === "شرط")
      : undefined;
    add(
      "polarity",
      "نفی را در " +
        scope +
        " بررسی کن. در فارسی این کار " +
        (a.negative
          ? "انجام نمی‌شود، اما این بخش مثبت است."
          : "انجام می‌شود، اما این بخش منفی است."),
      b.text,
      alt,
    );
  } else if (opposite(a, b) && !a.negative && !b.negative) {
    add(
      "action",
      "در " +
        scope +
        "، منظور فارسی «" +
        labels[a.event] +
        "» است. از عبارت مقابل «" +
        labels[b.event] +
        "» برداشت می‌شود.",
      b.text,
    );
  }
}
function checkOne(fa: string, s: string, lang: Language, add: Alert) {
  const a = splitFrame(fa, "fa"),
    b = splitFrame(s, lang);
  roleContrast(fa, s, lang, add);
  temporal(fa, s, lang, add);
  if (a && b) {
    // An equivalent timeline can reverse both the verbs and the connector.
    const timeline = (x: string) => x === "before" || x === "after";
    if (timeline(a.relation) && timeline(b.relation)) {
      const { dependent: x, main: y } = a,
        { dependent: u, main: v } = b;
      if (!x.event || !y.event || x.event === y.event) return;
      const flipped = x.event === v.event && y.event === u.event;
      if (!flipped && (x.event !== u.event || y.event !== v.event)) return;
      if ((a.relation !== b.relation) !== flipped)
        add(
          "time",
          "جای دو رویداد در زمان تغییر کرده است. بررسی کن کدام کار پیش از دیگری رخ داده است.",
          s,
        );
      compare(x, flipped ? v : u, "بند زمانی", lang, add, false);
      compare(y, flipped ? u : v, "بند دیگر", lang, add, false);
      return;
    }
    if (
      a.relation === "if" &&
      b.relation === "if" &&
      a.dependent.event &&
      a.dependent.event === b.dependent.event
    ) {
      const past =
        /ه بود(?:م|ی|یم|ید|ند)?$/u.test(a.dependent.text) &&
        /(?:^| )ن?می \S+(?: |$)/u.test(a.main.text);
      const future =
        /\b(?:will|won['’]t|werde|wird|wirst|werden|werdet)\b/iu.test(
          b.main.text,
        ) &&
        !/\b(?:would|had|have|hätte\w*|wäre\w*|würde\w*|gewesen|haben)\b/iu.test(
          s,
        );
      if (past && future)
        add(
          "hypothesis",
          "در فارسی از فرضی دربارهٔ گذشته گفته‌ای، اما نتیجهٔ این شرط به آینده اشاره دارد. زمان هر دو فعل را با هم بررسی کن.",
          s,
          lang === "en"
            ? "If … had + past participle, … would have + past participle"
            : "Wenn … Partizip II + hätte/wäre, hätte/wäre … Partizip II",
        );
    }
    if (a.relation !== b.relation) {
      const names = {
        before: "ترتیب زمانی",
        after: "ترتیب زمانی",
        if: "شرط",
        cause: "علت",
        contrast: "تضاد",
      };
      add(
        "relation",
        "رابطهٔ دو بخش در فارسی " +
          names[a.relation] +
          " است. در این عبارت " +
          names[b.relation] +
          " می‌خوانم.",
        s,
      );
      return;
    }
    if (
      a.relation === "if" &&
      a.only !== b.only &&
      !b.inverted &&
      !/\bunless\b/iu.test(s)
    ) {
      add(
        "condition",
        a.only
          ? "در فارسی تحقق شرط ضروری است. بدون «فقط» رابطه عوض می‌شود."
          : "در پاسخ شرط را ضروری کرده‌ای، اما در فارسی «فقط» نیامده است.",
        s,
        lang === "en"
          ? a.only
            ? "only if"
            : "if"
          : a.only
            ? "nur wenn"
            : "wenn",
      );
    }
    if (
      a.relation !== "contrast" &&
      a.dependent.event &&
      a.main.event &&
      a.main.event !== a.dependent.event &&
      a.dependent.event === b.main.event &&
      a.main.event === b.dependent.event
    ) {
      add(
        "relation",
        a.relation === "if"
          ? "جای شرط و نتیجه عوض شده است. آنچه در فارسی شرط بود، در پاسخ نتیجه شده است."
          : "رابطهٔ دو رخداد جابه‌جا شده است. بررسی کن کدام بخش دلیل یا زمینهٔ بخش دیگر است.",
        s,
      );
      return;
    }
    const dep =
      a.relation === "if"
        ? "شرط"
        : a.relation === "cause"
          ? "دلیل"
          : "بند بیان تضاد";
    compare(
      a.dependent,
      b.dependent,
      dep,
      lang,
      add,
      !b.inverted && !/\bunless\b/iu.test(s),
    );
    compare(
      a.main,
      b.main,
      a.relation === "if" ? "نتیجهٔ شرط" : "بند اصلی",
      lang,
      add,
    );
    for (const [x, y] of [
      [a.dependent.text, b.dependent.text],
      [a.main.text, b.main.text],
    ] as const) {
      modality(x, y, lang, add);
      quantity(x, y, lang, add);
    }
  } else if (!a && !b) {
    modality(fa, s, lang, add);
    quantity(fa, s, lang, add);
    if (
      !/اگر|مگر|نباید|لازم نیست|فقط بعضی|هرگز/.test(fa) &&
      !/\b(?:if|wenn|unless|falls|without|instead of|statt|rather than|before|after)\b/iu.test(
        s,
      )
    )
      compare(frame(fa, "fa"), frame(s, lang), "این بخش", lang, add);
  }
}
export function reviewIntent(
  plan: string,
  response: string,
  language: Language,
): MeaningIssue[] {
  const issues: MeaningIssue[] = [];
  if (
    !plan ||
    !response ||
    plan.length > 2000 ||
    response.length > 2400 ||
    !/[\u0621-\u06cc]/u.test(plan) ||
    !/[a-z]/iu.test(response) ||
    /["«»„“”‘<>@\u202a-\u202e\u2066-\u2069]|https?:\/\/|(?:^|\s)['’]|['’](?:\s|$)/iu.test(
      plan + " " + response,
    )
  )
    return issues;
  const sentences = (s: string) =>
    s
      .split(/[.!?؟؛;]+(?:\s+|$)/u)
      .map((v) => v.trim())
      .filter(Boolean);
  const plans = sentences(normalizePlan(plan)),
    answers = sentences(response.normalize("NFC"));
  if (!plans.length || plans.length !== answers.length || plans.length > 6)
    return issues;
  const add: Alert = (kind, note, evidence, alternative) => {
    if (
      issues.length >= 2 ||
      issues.some((i) => i.kind === kind && i.evidence === evidence)
    )
      return;
    issues.push({
      kind,
      note,
      evidence,
      ...(alternative && alternative !== evidence ? { alternative } : {}),
    });
  };
  for (const [i, p] of plans.entries()) checkOne(p, answers[i]!, language, add);
  return issues;
}
