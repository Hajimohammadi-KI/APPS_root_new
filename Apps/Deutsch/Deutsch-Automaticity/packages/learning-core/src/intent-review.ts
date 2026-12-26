import {
  frame,
  normalizePlan,
  opposite,
  splitFrame,
  type Frame,
  type Language,
} from "./intent-frames";
import { reviewEventTime, mentionsEventTime } from "./intent-time";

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
  [/^صبحانه$/u, /\b(?:breakfast|frühstück)\b/iu],
  [/^(?:ناهار|نهار)$/u, /\b(?:lunch|mittagessen)\b/iu],
  [/^شام$/u, /\b(?:dinner|supper|abendessen)\b/iu],
  [/سفر|پرواز/, /\b(?:trip|journey|flight|reise|flug)\b/iu],
  [/کار/, /\b(?:work|arbeit)\b/iu],
  [/مهلت/, /\b(?:deadline|frist)\b/iu],
];
function temporal(fa: string, s: string, lang: Language, add: Alert) {
  // Comparing the first two mentions is unsafe when two time anchors
  // appear in a different order. A word ending in نه is not a negation.
  const p = /(?:^|[\s،])(قبل از|پیش از|بعد از|پس از)\s+(\p{L}+)/u.exec(fa),
    t =
      /\b(before|after|vor|nach)\s+((?:(?:the|a|an|our|my|his|her|their|your|der|dem|einem|einer|unserer|unserem|meiner|meinem) )?\p{L}+)\b/iu.exec(
        s,
      );
  if (!p || !t || !times.some(([a, b]) => a.test(p[2]!) && b.test(t[2]!)))
    return;
  const before = /قبل|پیش/u.test(p[1]!);
  if (before === /^(?:before|vor)$/iu.test(t[1]!)) return;
  if (
    /(?:قبل|پیش|بعد|پس) از /u.test(fa.slice(p.index + p[0].length)) ||
    /\b(?:before|after|vor|nach)\b/iu.test(s.slice(t.index + t[0].length)) ||
    /\b(?:never|not|no|nicht|nie|erst|until|without|any time)\b|n['’]t\b/iu.test(
      s,
    ) ||
    /(?:^|[\s،])(?:نه(?= |$)|نمی|نکرد|نبود|نشده|هرگز)/u.test(fa)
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
    (t.index === 0 && /^\p{Lu}/u.test(t[0])
      ? alt[0]!.toUpperCase() + alt.slice(1)
      : alt) +
      " " +
      t[2],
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
// An open limit excludes the number itself. Keep direction and
// inclusion separate so "at least" is not confused with "more than".
type Limit = "above" | "minimum" | "below" | "maximum";
function planLimit(fa: string): Limit | undefined {
  // A cap can place the number before or after the comparison.
  if (/نباید (?:بیشتر|بیش) از (?:\S+ ){1,4}(?:باشد|شود)/u.test(fa))
    return "maximum";
  if (/نباید کمتر از (?:\S+ ){1,4}(?:باشد|شود)/u.test(fa)) return "minimum";
  if (
    /نباید (?:از )?(?:\S+ ){1,4}بیشتر (?:باشد|شود)|(?:بیش|بیشتر) از (?:\S+ ){1,4}(?:نباشد|مجاز نیست|اجازه ندار)/u.test(
      fa,
    )
  )
    return "maximum";
  if (
    /نباید (?:از )?(?:\S+ ){1,4}کمتر (?:باشد|شود)|کمتر از (?:\S+ ){1,4}(?:نباشد|مجاز نیست|اجازه ندار)/u.test(
      fa,
    )
  )
    return "minimum";
  const terms = fa.match(
    /(?:^|[ ،])(?:حد ?اقل|دست کم|حد ?اکثر|نهایتا|بیشتر از|بیش از|کمتر از)(?= )/gu,
  );
  if (
    terms?.length !== 1 ||
    /نباش|نمی |نیست|نه بیشتر|نه کمتر|نباید|نه بیش|لزومی ندارد|نیازی نیست|نه حد/u.test(
      fa,
    )
  )
    return;
  const value = terms[0]!.replace(/^[ ،]/u, "");
  if (/حد ?اقل|دست کم/u.test(value)) return "minimum";
  if (/حد ?اکثر|نهایتا/u.test(value)) return "maximum";
  return value === "کمتر از" ? "below" : "above";
}
function writtenLimit(s: string, lang: Language) {
  // Match a whole expression. Never pull "more than" out of "no more
  // than" and never impose a minimum in a hedged or negated comparison.
  const markers =
    lang === "en"
      ? s.match(
          /\b(?:at least|at most|no (?:more|fewer|less) than|more than|less than|fewer than)\b/giu,
        )
      : s.match(
          /\b(?:mindestens|höchstens|maximal|minimal|nicht (?:mehr|weniger) als|mehr als|weniger als)\b/giu,
        );
  if (
    markers?.length !== 1 ||
    /\b(?:not (?:even |necessarily )?(?:more|less|fewer|at)|no longer|nicht (?:mindestens|höchstens|maximal|minimal)|at least as|at most as|(?:more|less|fewer) than (?:ever|expected|before|usual)|(?:mehr|weniger) als (?:je|erwartet|früher))\b/iu.test(
      s,
    )
  )
    return;
  const evidence = markers[0]!;
  // The number must actually be governed by the marker. In particular
  // "at least I have five friends" makes no numerical comparison.
  const adjacent =
    s
      .slice(s.indexOf(evidence) + evidence.length)
      .trimStart()
      .split(" ")[0] ?? "";
  if (amount(adjacent, lang === "en" ? 1 : 2) === undefined) return;
  const limit: Limit = /^(?:more than|mehr als)$/iu.test(evidence)
    ? "above"
    : /^(?:fewer than|less than|weniger als)$/iu.test(evidence)
      ? "below"
      : /^(?:at least|no fewer than|no less than|mindestens|minimal|nicht weniger als)$/iu.test(
            evidence,
          )
        ? "minimum"
        : "maximum";
  return { evidence, limit };
}
function compareLimits(
  fa: string,
  s: string,
  lang: Language,
  n: number,
  m: number,
  add: Alert,
) {
  const expected = planLimit(fa),
    actual = writtenLimit(s, lang);
  if (!expected || !actual) return false;
  const lower = (x: Limit) => x === "above" || x === "minimum";
  const included = (x: Limit) => x === "minimum" || x === "maximum";
  if (n !== m) {
    // Fewer than six people and at most five people are equivalent.
    // Abstain only for the corresponding adjacent integers. Currency,
    // durations and percentages need not be whole numbers.
    const discrete =
      /(?:^| )(?:نفر|نفرات|شرکت کننده|دانشجو|دانش آموز|عضو|اعضا|تخت|صندلی|اتاق|درخواست|دانشگاه|کتاب|بلیت|بلیط|کارمند|نماینده|پرونده|نمونه|کودک|مهمان|مقاله|مدرک|بار|رأی|رای)(?: |$)/u.test(
        fa,
      ) &&
      /\b(?:people|persons?|participants?|students?|members?|beds?|chairs?|seats?|rooms?|applications?|universities|books?|tickets?|employees?|representatives?|cases?|samples?|children|guests?|articles?|documents?|times?|votes?|Personen|Menschen|Teilnehmer(?:innen)?|Studierende[n]?|Studenten|Mitglieder[n]?|Betten|Stühle|Plätze|Zimmer|Anträge[n]?|Universitäten|Bücher|Tickets?|Mitarbeiter|Vertreter|Fälle|Proben|Kinder|Gäste|Artikel|Dokumente|Stimmen)\b/iu.test(
        s,
      ) &&
      !/(?:درصد|یورو|دلار|دقیقه|ساعت|روز|هفته|ماه|سال|[%٪]|\b(?:percent|Prozent|euros?|dollars?|days?|Tage|Stunden|hours?)\b)/iu.test(
        fa + " " + s,
      );
    const edge = (x: Limit, k: number) =>
      k + (x === "above" ? 1 : x === "below" ? -1 : 0);
    return (
      discrete &&
      lower(expected) === lower(actual.limit) &&
      edge(expected, n) === edge(actual.limit, m)
    );
  }
  if (expected === actual.limit) return true;
  const value = n.toLocaleString("fa-IR");
  const note =
    lower(expected) !== lower(actual.limit)
      ? lower(expected)
        ? "در فارسی حد پایین تعیین کرده‌ای، اما این عبارت سقف می‌گذارد. جهت مقایسه را بررسی کن."
        : "در فارسی سقف تعیین کرده‌ای، اما این عبارت حد پایین می‌گذارد. جهت مقایسه را بررسی کن."
      : included(expected)
        ? "در فارسی خودِ عدد " +
          value +
          " هم در بازه است، اما در این عبارت از بازه بیرون می‌ماند. بررسی کن که حدِ بازه را هم می‌خواهی یا نه."
        : "در فارسی خودِ عدد " +
          value +
          " در بازه نیست، اما این عبارت آن را هم شامل می‌شود. بررسی کن که حدِ بازه را هم می‌خواهی یا نه.";
  const en = lang === "en";
  const alternative =
    expected === "minimum"
      ? en
        ? "at least"
        : "mindestens"
      : expected === "maximum"
        ? en
          ? "at most"
          : "höchstens"
        : expected === "above"
          ? en
            ? "more than"
            : "mehr als"
          : en
            ? undefined
            : "weniger als";
  add("bound", note, actual.evidence, alternative);
  return true;
}

function quantity(fa: string, s: string, lang: Language, add: Alert) {
  // Event dates and lengths need aligned subjects and matching time roles.
  // If that evidence is missing, a raw number mismatch is not a fallback.
  if (mentionsEventTime(fa, s)) return;
  // Compare integer percentages only when both sides specify a percentage.
  // Leave ratios, deltas in percentage points and mixed units alone.
  const share = /درصد|[%٪]/u.test(fa);
  if (
    share !== /[%٪]|\b(?:per ?cent|prozent)\b/iu.test(s) ||
    /percentage points?|Prozentpunkte|واحد درصد|درصد از \d/iu.test(fa + " " + s)
  )
    return;
  if (
    /\d[.:٫٬,/-]\d|(?:^| )نیم(?: |$)|half|halb|thousand|هزار|میلیون|million/iu.test(
      fa + " " + s,
    )
  )
    return;
  // Persian نه also means “no”. Count it only before a countable unit.
  const counted =
    /(?:^| )نه (?!تنها|فقط)(?=(?:مداد|سیب|قلم|بطری|کتاب|بلیت|بلیط|صندلی|اتاق|ساعت|دقیقه|روز|ماه|هفته|سال|نفر|نمونه|صفحه|بار|درصد|دانشجو|دانش آموز|یورو|دلار)(?: |$))/u;
  const numericFa = /(?:^| )نه .* نه /u.test(fa)
    ? fa
    : fa.replace(counted, " 9 ");
  const n = amount(numericFa, 0),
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
  // Compare whole limits before treating adjacent numbers as an error.
  if (compareLimits(fa, s, lang, n, m, add)) return;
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
}
// Compare the degree of belief for a single aligned claim. "Unlikely to
// happen" and "certain not to happen" can express the same expectation.
// Avoid proposing an edit if the scope of a negation is ambiguous.
function compareCertainty(fa: string, s: string, lang: Language, add: Alert) {
  // The strength of the inference belongs to the matrix clause. A word
  // after "that" or "dass" may instead modify the embedded proposition.
  if (
    /(?:^| )(?:لزوما (?:ثابت نمی کن|نشان نمی ده|دلالت نمی کن)|(?:لزوما )?به این (?:معنا|معنی) نیست|لزوما به (?:معنا|معنی)(?:ی)? [^،.!؟]{1,60} نیست)/u.test(
      fa,
    )
  ) {
    const head = s.split(lang === "en" ? /\bthat\b/iu : /,\s*dass\b/iu)[0]!;
    if (
      /\b(?:never|not|no|cannot|might|may|could|unlikely|nicht|kein\w*|kaum|vielleicht|könnte\w*)\b|n['’]t\b/iu.test(
        head,
      )
    )
      return;
    const evidence =
      lang === "en"
        ? /\b(?:conclusively|definitely|necessarily|certainly|unambiguously|clearly|unequivocally) (?:prove[sd]?|show[sn]?|mean[st]?|demonstrate[sd]?|impl(?:ies|y)|establish(?:es|ed)?)\b/iu.exec(
            head,
          )
        : // A speaker can explicitly withhold a causal inference even if a link exists.
          /\b(?:beweist|beweisen|zeigt|zeigen|bedeutet|bedeuten|belegt|belegen|deutet|deuten) (?:zweifelsfrei|zweifellos|unzweifelhaft|eindeutig|zwingend|zwangsläufig|mit Sicherheit)\b/iu.exec(
            head,
          );
    if (evidence)
      add(
        "certainty",
        "در فارسی از این شواهد نتیجهٔ قطعی نگرفته‌ای، اما این عبارت نتیجه را حتمی نشان می‌دهد. ببین نفی به اثبات مربوط است یا به خود نتیجه.",
        evidence[0],
      );
    return;
  }
  const unlikely =
    /(?:^| )(?:بعید (?:است|بود|می دانم|می دانیم)|احتمال (?:کمی|اندکی|ناچیزی) (?:دارد|هست)|احتمال .{1,40} (?:کم|اندک|ناچیز) است)(?=$|[ ،])/u.test(
      fa,
    );
  const possible =
    /(?:^| )(?:شاید|ممکن است|احتمالا|احتمال دارد|امکان دارد)(?=$|[ ،])/u.test(
      fa,
    );
  const sure =
    /(?:^| )(?:حتما|قطعا|بی شک|بدون شک|مسلما|با اطمینان کامل)(?=$|[ ،])/u.test(
      fa,
    );
  if ([unlikely, possible, sure].filter(Boolean).length !== 1) return;
  if (
    /(?:^|[\s،])(?:نمی|نیست|نخواهد|نه |نشد|نکند|نباش|نرس|نرود|نیاید|نخورد|هیچ|هرگز|اما |ولی )/u.test(
      fa,
    ) ||
    /\b(?:not|nothing|cannot|never|hardly|barely|no longer|nicht|nie|kaum|kein(?:e|en|er|em|es)?|niemand|but|aber|sondern|unless)\b|n['’]t\b/iu.test(
      s,
    )
  )
    return;
  const en = lang === "en";
  // The certainty of an aside (“perhaps by train”) is not that of the claim.
  if (
    /,\s*(?:perhaps|maybe|probably|possibly|vielleicht|vermutlich) (?:by|in|on|at|with|for|mit|am|um|im|auf|für|per)\b/iu.test(
      s,
    )
  )
    return;
  const low = en
    ? /\b(?:unlikely|improbable|little chance|little likelihood|doubtful)\b/iu.exec(
        s,
      )
    : /\b(?:unwahrscheinlich|wenig wahrscheinlich|unplausibel)\b/iu.exec(s);
  const doubt = en
    ? /\b(?:may|might|maybe|perhaps|possibly|probably)\b/iu.exec(s)
    : /\b(?:vielleicht|möglicherweise|eventuell|könnte(?:n)?|wahrscheinlich|vermutlich)\b/iu.exec(
        s,
      );
  const firm = en
    ? /\b(?:definitely|certainly|for sure|undoubtedly|without (?:a )?doubt|no doubt that|(?:is|are|was|were) (?:certain|sure|bound|guaranteed) to|(?:is|are|was|were) certain that)\b/iu.exec(
        s,
      )
    : /\b(?:bestimmt|sicherlich|auf jeden fall|ganz sicher|zweifellos|mit Sicherheit|garantiert|(?:steht fest|sicher)(?=,\s*dass\b))\b/iu.exec(
        s,
      );
  if (firm && !doubt && !low && (unlikely || possible)) {
    let fragment: string | undefined;
    if (en && /^(?:is|are|was|were) \w+ to$/iu.test(firm[0])) {
      if (unlikely) fragment = firm[0].replace(/ \w+ to$/iu, " unlikely to");
    } else if (!/\b(?:that|will|steht fest|sicher)\b/iu.test(firm[0])) {
      fragment = unlikely
        ? en
          ? "probably not"
          : "wahrscheinlich nicht"
        : en
          ? "perhaps"
          : "vielleicht";
    }
    add(
      "certainty",
      unlikely
        ? "در فارسی وقوع این رویداد را بعید دانسته‌ای. این عبارت آن را قطعی نشان می‌دهد."
        : "در فارسی از احتمال گفته‌ای، اما این عبارت قطعیت می‌رساند.",
      firm[0],
      fragment,
    );
  }
  if (sure && (low || doubt) && !firm) {
    const evidence = (low ?? doubt)![0];
    add(
      "certainty",
      low
        ? "در فارسی نتیجه قطعی است. این عبارت احتمال وقوع آن را کم نشان می‌دهد."
        : "در فارسی قطعیت بیان شده است. این عبارت احتمال را می‌رساند.",
      evidence,
      low || /^(?:may|might|könnte\w*)$/iu.test(evidence)
        ? undefined
        : en
          ? "definitely"
          : "auf jeden Fall",
    );
  }
}
const dayWords: Readonly<Record<string, Record<Language, string>>> = {
  پریروز: { en: "the day before yesterday", de: "vorgestern" },
  دیروز: { en: "yesterday", de: "gestern" },
  امروز: { en: "today", de: "heute" },
  فردا: { en: "tomorrow", de: "morgen" },
  پسفردا: { en: "the day after tomorrow", de: "übermorgen" },
};
// Compare a single, explicit requirement in the same aligned clause. The
// text remains the learner's. These labels describe meaning, never a mark.
const optionalPlan =
  /(?:^|[ ،])(?:لازم نیست|ضرورتی ندارد|نیازی نیست|مجبور نیست|ضروری نیست|الزامی نیست|الزامی (?:به [^،.!؟]{1,60} )?ندار)/u;
const forbiddenPlan = /(?:^|[ ،])(?:نباید|ممنوع است|مجاز نیست|اجازه ندار)/u;

// Compare an explicit requirement, not a speculation such as "must have".
// A condition embedded in the Persian text has to be aligned first.
const requiredPlan =
  /(?:^|[ ،])(?:باید|موظف(?: است| هست|یم|ند|م|ید|ی)|ملزم(?: است| هست|یم|ند|م|ید|ی)|الزامی است|لازم است که)(?= |$|،)/u;
function obligation(fa: string, s: string, lang: Language, add: Alert) {
  const optional = optionalPlan.test(fa),
    forbid = forbiddenPlan.test(fa),
    required = requiredPlan.test(fa);
  // Two competing actions, reported negation, and double negatives cannot
  // safely be resolved by a single expression on each side.
  if (
    // Conflicting requirements or coordinated actions cannot be aligned
    // reliably from the wording of a single modal.
    Number(optional) + Number(forbid) + Number(required) !== 1 ||
    // "Must not be less than" is a lower limit, not a ban on the action.
    !!planLimit(fa) ||
    /(?:^| )(?:اما|ولی|بلکه|شاید|احتمالا|مگر|ممکن است|نه تنها|گویا)(?: |$)|نباید (?:از )?\d+|(?:بیش|کمتر) از \d+ \S+ مجاز نیست/u.test(
      fa,
    ) ||
    (required &&
      /(?:^| )(?:نکن|نرو|نیا|نفرست|نمی |نه |خودداری|بدون نیاز|پرهیز|جلوگیری)/u.test(
        fa,
      )) ||
    /(?:لازم نیست|نباید|ضرورتی ندارد|نیازی نیست) (?:نکن|نرو|نیا|نفرست|نمی |نه |خودداری)|(?:نگفت|نپذیرفت|انکار کرد|درست نیست)\S* (?:که )?/u.test(
      fa,
    )
  )
    return;
  const en = lang === "en";
  if (
    en
      ? /\b(?:not only|not just|not necessarily|not forbidden|not prohibited|not barred|must(?: not|n['’]t) have|must(?: not|n['’]t) be (?:true|there|home)|need(?: not|n['’]t) have|refrain from|avoid|never said|not to|not obliged not|but|instead of|rather than)\b/iu.test(
          s,
        )
      : /\b(?:nicht (?:nur|bloß|unbedingt|notwendigerweise|verboten|untersagt)|aber|sondern|anstatt|abzulehnen|unterlassen|verzichten|vermeiden|nie gesagt)\b/iu.test(
          s,
        )
  )
    return;

  // Require the infinitive or the complete predicate, not a free-standing
  // word such as "required" in a noun phrase or brauchen plus a noun.
  const noNeed = en
    ? /\b(?:(?:do|does)(?: not|n['’]t) (?:have|need) to|need(?: not|n['’]t)|(?:am|is|are|was|were)(?: not|n['’]t) (?:obliged|required|obligated) to|(?:I['’]m|(?:we|you|they)['’]re|(?:he|she|it)['’]s) not (?:required|obliged|obligated) to|(?:under |there is )no obligation to|(?:is|was)(?: not|n['’]t) necessary to)\b/iu.exec(
        s,
      )
    : /\b(?:(?:muss|musst|müssen|müsst) (?:\p{L}+ ){0,8}(?:nicht(?! nur\b)|nichts(?= [a-zäöüß]+(?:en|ern|eln)$)|kein(?:e|em|er|en|es)?)|(?:bin|bist|ist|sind|seid) (?:dazu )?nicht (?:dazu )?verpflichtet|(?:ist|war) nicht (?:nötig|notwendig|erforderlich)|(?:besteht|bestand) keine (?:Pflicht|Verpflichtung)|(?:brauche|brauchst|braucht|brauchen) (?:\p{L}+ ){0,8}nicht(?= (?:\p{L}+ ){0,4}(?:zu [a-zäöüß]+|[a-zäöüß]+zu[a-zäöüß]+)(?:$|[ ,])))\b/iu.exec(
        s,
      );
  const mustNot = en
    ? /\b(?:must(?: not|n['’]t)|(?:am|is|are|was|were)(?: not|n['’]t) (?:allowed|permitted) to|(?:I['’]m|(?:we|you|they)['’]re|(?:he|she|it)['’]s) not (?:allowed|permitted) to|(?:am|is|are|was|were) (?:forbidden(?: to| from)?|prohibited(?: from)?|barred from))\b/iu.exec(
        s,
      )
    : /\b(?:(?:darf|darfst|dürfen|dürft) (?:\p{L}+ ){0,8}(?:nicht(?! nur\b)|nichts(?= [a-zäöüß]+(?:en|ern|eln)$)|kein(?:e|em|er|en|es)?)|(?:ist|war|sind|waren) (?:(?:mir|dir|ihm|ihr|uns|euch|ihnen) )?(?:(?:verboten|untersagt)|nicht (?:gestattet|erlaubt|zulässig)))\b/iu.exec(
        s,
      );

  // A positive requirement is distinct from permission or a prohibition.
  // Exclude deduction ("must have left"), focus negation, and a negative
  // infinitive. Neither must nor müssen establishes the intended action
  // on its own. A question about the force of the modal is safer than an edit.
  const positive = en
    ? /\b(?:must (?!not\b|have\b|surely\b|certainly\b|probably\b|never\b|only\b|be (?:the|very|here|there|true|home|right|wrong|tired|ready|late|about|a|an|able|willing|possible|necessary)\b)|(?:am|is|are) (?:required|obliged|obligated) to |(?:have|has) to )(?=[a-z])/iu.exec(
        s,
      )
    : /\b(?:(?:muss|musst|müssen|müsst) (?=(?:[\p{L}-]+ ){0,12}[\p{Ll}]+(?:en|ern|eln)(?:$|[ ,]))|(?:bin|bist|ist|sind|seid) (?:dazu )?verpflichtet\b)/iu.exec(
        s,
      );
  if (required && (noNeed || mustNot)) {
    const cue = noNeed ?? mustNot!;
    add(
      "obligation",
      noNeed
        ? en
          ? "در فارسی انجام کار الزامی است. این عبارت انگلیسی اجبار را برمی‌دارد. تفاوت must و do not have to را بررسی کن."
          : "در فارسی کار الزامی است. این عبارت آلمانی اجبار را برمی‌دارد. تفاوت müssen و nicht müssen را بررسی کن."
        : en
          ? "در فارسی انجام کار الزامی است. این عبارت انگلیسی آن را منع می‌کند. تفاوت must و must not را بررسی کن."
          : "در فارسی انجام کار الزامی است. این عبارت آلمانی آن را منع می‌کند. تفاوت müssen و nicht dürfen را بررسی کن.",
      cue[0],
    );
    return;
  }
  if (
    positive &&
    !required &&
    !noNeed &&
    !mustNot &&
    !/\b(?:not|never|no|cannot|might|may|should|perhaps|probably|possibly|seems?|appear|rather|instead|without|only|nicht|kein(?:e|em|er|en|es)?|niemand|nie|vielleicht|wohl|angeblich|anscheinend|vermutlich|bloß|nur|ohne|gewesen|haben|sein)\b|n['’]t\b/iu.test(
      s,
    )
  ) {
    add(
      "obligation",
      optional
        ? en
          ? "در فارسی انجام کار اجباری نیست، اما در این عبارت انگلیسی انجام آن را الزامی کرده‌ای. تفاوت must و need not را بررسی کن."
          : "در فارسی انجام کار اجباری نیست، اما در این عبارت آلمانی انجام آن را الزامی کرده‌ای. تفاوت müssen و nicht müssen را بررسی کن."
        : en
          ? "در فارسی انجام کار ممنوع است، اما در این عبارت انگلیسی آن را الزامی کرده‌ای. تفاوت must not و must را بررسی کن."
          : "در فارسی انجام کار ممنوع است، اما در این عبارت آلمانی آن را الزامی کرده‌ای. تفاوت nicht dürfen و müssen را بررسی کن.",
      positive[0].trim(),
    );
    return;
  }
  // A short comparison illustrates the difference without offering a
  // mechanical swap that could lose the passive voice, subject or tense.
  // One comparison per line keeps the negative and modal in the same
  // LTR run, even on a narrow phone with Persian explanations.
  if (optional && mustNot && !noNeed)
    add(
      "obligation",
      en
        ? "منظورت نبودنِ اجبار است. در جملهٔ انگلیسی این کار را منع کرده‌ای.\nneed not یعنی «لازم نیست».\nmust not یعنی «نباید»."
        : "منظورت نبودنِ اجبار است. در جملهٔ آلمانی این کار را منع کرده‌ای.\nnicht müssen یعنی «لازم نیست».\nnicht dürfen یعنی «اجازه نداری».",
      mustNot[0],
    );
  if (forbid && noNeed && !mustNot)
    add(
      "obligation",
      en
        ? "منظورت ممنوعیت است. در جملهٔ انگلیسی فقط اجبار را برداشته‌ای.\nmust not یعنی «نباید».\nneed not یعنی «لازم نیست»."
        : "منظورت ممنوعیت است. در جملهٔ آلمانی فقط اجبار را برداشته‌ای.\nnicht dürfen یعنی «اجازه نداری».\nnicht müssen یعنی «لازم نیست».",
      noNeed[0],
    );
}

function modality(fa: string, s: string, lang: Language, add: Alert) {
  // Match a whole day phrase, not the "tomorrow" inside "day after tomorrow".
  const days = fa.match(
    /(?<!\p{L})(?:پس ?فردا|پریروز|دیروز|امروز|فردا)(?!\p{L})/gu,
  );
  const target =
    lang === "en"
      ? s.match(
          /\b(?:(?:the )?day (?:before yesterday|after tomorrow)|yesterday|today|tomorrow)\b/giu,
        )
      : // In "Heute Morgen", only Heute refers to a date. Standalone
        // references to Morgen as a time of day are not dates.
        s
          .replace(
            /\b(?:am|jeden|diesem|diesen|den|einem|zum|vom|guten|nächsten|frühen|späten|heute|gestern|morgen) Morgen\b/giu,
            (m) => m.split(" ")[0]!,
          )
          .match(
            /(?<!\p{L})(?:übermorgen|vorgestern|gestern|heute|morgen)(?!\p{L})/giu,
          );
  if (days?.length === 1 && target?.length === 1) {
    const expected = dayWords[days[0]!.replace(" ", "")]?.[lang];
    const word = target[0]!;
    if (
      expected &&
      word.toLowerCase().replace(/^day /u, "the day ") !== expected
    )
      add(
        "date",
        "روز مشخص‌شده در جمله با منظور فارسی فرق دارد.",
        word,
        expected,
      );
  }
  const en = lang === "en";
  compareCertainty(fa, s, lang, add);
  // Keep the scope of an optional or forbidden action separate from quantity.
  obligation(fa, s, lang, add);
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
    /^(?:all|every|everybody|everyone|alle|jede[rsm]?|es \p{L}+ alle|(?:i|we|you|he|she|they)(?:['’]ll| will| have| has)? \p{L}+ all of)\b/iu.exec(
      s,
    ) && !/\b(?:not|nicht|never|nie)\b/iu.test(s);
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
      if (
        /^(?:I|we|you|he|she|they|[A-Z]\p{Ll}+) watched (?:TV|television|a film|a movie|the film|the news)(?: (?:last (?:night|week)|yesterday|together))?$/iu.test(
          s,
        )
      )
        return s.replace(/ watched /iu, " did not watch ");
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
      /\s(?:verloren|gespeichert|abgesagt|gegangen|gekommen|gekauft|geschickt|bezahlt|ab|an|kommen|gehen|absagen|fahren|bleiben|fern|ferngesehen|fernsehen)(?: (?:hätte|hätten|hat|haben|bin|ist|sind))?$/iu.exec(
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
// A recipient can describe the same transfer from the other end. Only
// flag a reversal when both clauses point to the same active participant.
function sameParticipant(plan: string, response: string, lang: Language) {
  if (
    /(?:فرستاده|ارسال|فروخته|خریده) (?:شد|می شود|شده)|توسط/u.test(plan) ||
    /\b(?:was|were|been|being|is|are|wurde|wurden|worden|vom|von|by)\b/iu.test(
      response,
    )
  )
    return false;
  const person =
    /^(من|ما|او|آنها|آن ها|تو|شما) /u.exec(plan)?.[1] ??
    (/(?:فرستاد|خرید|فروخت|دریافت کرد|می خر|می فروش|می فرست|بخر|بفروش|بفرست)م$/u.test(
      plan,
    )
      ? "من"
      : /(?:فرستاد|خرید|فروخت|دریافت کرد|می خر|می فروش|می فرست|بخر|بفروش|بفرست)یم$/u.test(
            plan,
          )
        ? "ما"
        : undefined);
  if (
    person === "او" &&
    lang === "de" &&
    /^sie (?:hat|wird|erhält|bekommt|erhielt|bekam|schickt|schickte|sendet|sendete|kauft|kaufte|verkauft|verkaufte)\b/iu.test(
      response,
    )
  )
    return true;
  const subjects: Record<string, RegExp> =
    lang === "en"
      ? {
          من: /^I\b/u,
          ما: /^we\b/iu,
          تو: /^you\b/iu,
          شما: /^you\b/iu,
          او: /^(?:he|she)\b/iu,
          آنها: /^they\b/iu,
        }
      : {
          من: /\bich\b/iu,
          ما: /\bwir\b/iu,
          تو: /\bdu\b/iu,
          شما: /\b(?:Sie|ihr)\b/u,
          او: /\ber\b/iu,
        };
  if (person) return subjects[person.replace(" ", "")]?.test(response) ?? false;
  return people.some(
    ([name, pattern]) =>
      plan.startsWith(name + " ") && pattern.exec(response)?.index === 0,
  );
}
const labels: Record<string, string> = {
  send: "فرستادن",
  receive: "دریافت کردن",
  buy: "خریدن",
  sell: "فروختن",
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
  switchOn: "روشن کردن",
  switchOff: "خاموش کردن",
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
  // Negative words modifying a numerical limit do not negate the event.
  // Obligation is also compared separately from action polarity.
  if (
    /\b(?:no fewer than|nicht (?:mehr|weniger) als)\b/iu.test(b.text) ||
    /\b(?:not|n['’]t) (?:have to|need to|required to|obliged to)\b/iu.test(
      b.text,
    ) ||
    /(?:^| )(?:باید|موظف|ملزم)(?= )/u.test(a.text)
  )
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
    if (
      ["buy", "sell", "receive", "send"].includes(a.event) &&
      !sameParticipant(a.text, b.text, lang)
    )
      return;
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
// Compare a single, explicit weekday. Alternatives, lists and ranges need
// clause alignment; never silently replace a learner's chosen wording.
const weekdays = [
  ["شنبه", "Saturday", "Samstag"],
  ["یکشنبه", "Sunday", "Sonntag"],
  ["دوشنبه", "Monday", "Montag"],
  ["سهشنبه", "Tuesday", "Dienstag"],
  ["چهارشنبه", "Wednesday", "Mittwoch"],
  ["پنجشنبه", "Thursday", "Donnerstag"],
  ["جمعه", "Friday", "Freitag"],
] as const;
function weekdayContrast(fa: string, s: string, lang: Language, add: Alert) {
  const faDays = fa.match(
    /(?<!\p{L})(?:(?:یک|دو|سه|چهار|پنج) ?شنبه|شنبه|جمعه)(?!\p{L})/gu,
  );
  const days = s.match(
    lang === "en"
      ? /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/giu
      : // Keep the time of day in German compounds such as Dienstagabend.
        /\b(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonnabend|Sonntag)(?=(?:morgen|vormittag|nachmittag|mittag|abend|nacht)?\b)/giu,
  );
  if (faDays?.length !== 1 || days?.length !== 1) return;
  const faDay = faDays[0]!,
    actual = days[0]!;
  const want = weekdays.find((d) => d[0] === faDay.replace(" ", ""))?.[
    lang === "en" ? 1 : 2
  ];
  if (
    !want ||
    want.toLowerCase() ===
      actual.toLowerCase().replace(/^sonnabend$/u, "samstag")
  )
    return;
  add(
    "date",
    "در فارسی «" + faDay + "» نوشته‌ای. روز هفته را در پاسخ بررسی کن.",
    actual,
    want,
  );
}

// Lend and borrow describe the same transfer from opposite perspectives.
// Require a single explicit sibling and an unambiguous direction of money.
function loanContrast(fa: string, s: string, lang: Language, add: Alert) {
  const fromRelative =
    /^(خواهرم|برادرم) (?:پول (?:را )?به من|به من پول(?: را)?) قرض داد$/u.exec(
      fa,
    );
  const fromSelf =
    /^(?:من )?(?:پول (?:را )?)?به (خواهرم|برادرم) (?:پول (?:را )?)?قرض دادم$/u.exec(
      fa,
    );
  const relative = (fromRelative ?? fromSelf)?.[1];
  if (!relative || !fa.includes("پول")) return;
  const sister = relative === "خواهرم";
  const matches = (english: RegExp, german: RegExp) => {
    const name = (lang === "en" ? english : german).exec(s)?.[1]?.toLowerCase();
    return (
      !!name &&
      name ===
        (lang === "en"
          ? sister
            ? "sister"
            : "brother"
          : sister
            ? "schwester"
            : "bruder")
    );
  };
  const self = matches(
    /^I lent my (sister|brother) (?:(?:the|some) )?money$/iu,
    /^Ich habe meine(?:r|m) (Schwester|Bruder) (?:das )?Geld geliehen$/iu,
  );
  const other =
    matches(
      /^My (sister|brother) lent me (?:(?:the|some) )?money$/iu,
      /^Mein(?:e)? (Schwester|Bruder) hat mir (?:das )?Geld geliehen$/iu,
    ) ||
    matches(
      /^I borrowed (?:(?:the|some) )?money from my (sister|brother)$/iu,
      /^Ich habe mir (?:das )?Geld von meine(?:r|m) (Schwester|Bruder) geliehen$/iu,
    );
  if ((fromRelative && self) || (fromSelf && other))
    add(
      "roles",
      "چه کسی به چه کسی پول قرض داد؟ در فارسی، قرض‌دهنده «" +
        (fromSelf ? "من" : relative) +
        "» است و در پاسخ، جای دو نفر عوض شده است.",
      s,
    );
}
function checkOne(fa: string, s: string, lang: Language, add: Alert) {
  const a = splitFrame(fa, "fa"),
    b = splitFrame(s, lang);
  weekdayContrast(fa, s, lang, add);
  loanContrast(fa, s, lang, add);
  roleContrast(fa, s, lang, add);
  temporal(fa, s, lang, add);
  if (a && b) {
    // An equivalent timeline can reverse both the verbs and the connector.
    const timeline = (x: string) => x === "before" || x === "after";
    if (timeline(a.relation) && timeline(b.relation)) {
      const { dependent: x, main: y } = a,
        { dependent: u, main: v } = b;
      if (!x.event || !y.event || x.event === y.event) return;
      // Anchor at least one exact event. If both orders fit, don't guess.
      const aligned = (first: Frame, second: Frame) =>
        (x.event === first.event &&
          (y.event === second.event || opposite(y, second))) ||
        (y.event === second.event && opposite(x, first));
      const flipped = aligned(v, u);
      if (flipped === aligned(u, v)) return;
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
  } else if (a || b) {
    // One side can describe a single time or condition with a noun phrase
    // ('before approval') rather than a full clause. Compare only a lone
    // explicit quantity or requirement, never the order of its events.
    if (
      !/(?:^| )(?:یا|بلکه|اما|ولی|مگر|اگر نه|به جای)(?: |$)/u.test(fa) &&
      !/\b(?:or|but|instead|unless|oder|aber|sondern|anstatt)\b/iu.test(s)
    ) {
      if (
        planLimit(fa) ||
        /(?:^|[ ،])\d+ (?:مورد|پرونده|نمونه|درخواست|دانشجو|نفر)(?: |$)/u.test(
          fa,
        )
      )
        quantity(fa, s, lang, add);
      if (!/\b(?:if|wenn|falls)\b/iu.test(s)) obligation(fa, s, lang, add);
    }
  } else {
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
function clarification(
  fa: string,
  s: string,
  lang: Language,
): string | undefined {
  // A correct sentence can still refer to a different object. Only ask
  // about simple explicit intentions with one object on each side.
  if (
    !/(?:^| )(?:یا|نه|نمی|هرگز|بلکه|نیست|بدون|هم|و)(?: |$)/u.test(fa) &&
    !/\b(?:nicht|kein\p{L}*|oder|sondern|und|not|never|or|and)\b/iu.test(s)
  ) {
    const seat = fa.match(
      /^(?:من )?(?:روی|بر روی) (?:یک |این |آن )?(میز|صندلی) (?:می نشینم|نشستم|نشسته ام|نشسته هستم)$/u,
    );
    const object =
      lang === "de"
        ? s.match(
            /^(?:Ich )?(?:sitze|saß|setze mich|setzte mich) auf (?:dem|den|einem|einen) (Stuhl|Tisch)$/u,
          )
        : s.match(
            /^I (?:am sitting|sat|sit|sit down) on (?:the|a) (chair|table)$/u,
          );
    if (
      seat &&
      object &&
      (seat[1] === "صندلی") !== /^(?:Stuhl|chair)$/u.test(object[1]!)
    )
      return lang === "de"
        ? "منظورت صندلی بود یا میز؟ Stuhl یعنی صندلی و Tisch یعنی میز. فقط واژهٔ موردنظرت را بررسی کن."
        : "منظورت صندلی بود یا میز؟ chair یعنی صندلی و table یعنی میز.";
    const destination = fa.match(
      /^(?:من )?به (?:یک |این |آن )?(کتابخانه|اتاق) (?:می روم|رفتم)$/u,
    );
    const place =
      lang === "de"
        ? s.match(
            /^Ich (?:gehe|ging) (?:ins|in (?:das|die|ein|eine)) (Zimmer|Bibliothek)$/u,
          )
        : s.match(/^I (?:go|went|am going) to (?:the|a) (room|library)$/u);
    if (
      destination &&
      place &&
      (destination[1] === "اتاق") !== /^(?:Zimmer|room)$/u.test(place[1]!)
    )
      return lang === "de"
        ? "مقصدت اتاق بود یا کتابخانه؟ Zimmer یعنی اتاق و Bibliothek یعنی کتابخانه."
        : "مقصدت اتاق بود یا کتابخانه؟ room یعنی اتاق و library یعنی کتابخانه.";
  }
  if (/(?:^| )بعید نیست(?: |$)/u.test(fa))
    return "«بعید نیست» یعنی این اتفاق ممکن است رخ بدهد. منظورت امکان وقوع است یا اطمینان از وقوع؟";
  if (
    /^(?:همه|تمام) .{0,55}ن(?:یامدند|رفتند|کردند|داشتند|شدند|بودند|دیدند|پذیرفتند|گفتند|می \S+ند)$/u.test(
      fa,
    ) &&
    /\b(?:everyone|all|everybody|nobody|none|no one|alle|niemand|keiner)\b/iu.test(
      s,
    )
  ) {
    return "منظورت این است که هیچ‌کس این کار را نکرد یا این‌که فقط بعضی‌ها انجامش دادند؟ در متن فارسی تعداد افراد را روشن کن.";
  }
  const pair = /^(\p{L}+) به (\p{L}+) گفت (?:که )?او /u.exec(fa);
  if (!pair || pair[1] === pair[2]) return;
  const reported =
    lang === "en"
      ? /\b(?:told|tells) .{1,32}? (?:that )?(?:he|she) /iu.exec(s)
      : /\b(?:sagte|sagt) .{1,32}?,?\s+dass (?:er|sie) /iu.exec(s);
  if (!reported) return;
  const first = people.find(([name]) => name === pair[1]),
    second = people.find(([name]) => name === pair[2]);
  if (
    !first ||
    !second ||
    !first[1].test(s.slice(0, reported.index)) ||
    !second[1].test(reported[0])
  )
    return;
  return (
    "منظور از «او» " +
    first[0] +
    " است یا " +
    second[0] +
    "؟ برای روشن شدن معنی، یک بار نام شخص را به جای ضمیر بنویس."
  );
}

export function reviewIntentFeedback(
  plan: string,
  response: string,
  language: Language,
): { meaningIssues?: MeaningIssue[]; meaningQuestion?: string } {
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
    return {};
  const sentences = (s: string) =>
    s
      .split(/[.!?؟؛;]+(?:\s+|$)/u)
      .map((v) => v.trim())
      .filter(Boolean);
  const plans = sentences(normalizePlan(plan)),
    answers = sentences(response.normalize("NFC"));
  if (!plans.length || plans.length !== answers.length || plans.length > 6)
    return {};
  // If both strengths occur in separate sentences, their order may
  // have changed. Keep other checks without guessing an action alignment.
  const mixedObligations =
    plans.length > 1 &&
    // Reordering a required action and an optional one is valid too.
    [optionalPlan, forbiddenPlan, requiredPlan].filter((pattern) =>
      plans.some((p) => pattern.test(p)),
    ).length > 1;
  const add: Alert = (kind, note, evidence, alternative) => {
    if (kind === "obligation" && mixedObligations) return;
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
  // A following statement about some attendees can resolve the scope
  // of "not all". Require both explicit statements in the same order;
  // an isolated negative Persian universal still gets a neutral question.
  if (
    plans.length === 2 &&
    /^(?:همه|تمام) .{1,55} (?:شرکت نکردند|نیامدند|حاضر نشدند)$/u.test(
      plans[0]!,
    ) &&
    /^(?:بعضی|برخی|چند نفر) (?:از آن ها |از آنها )?(?:آمدند|شرکت کردند|حاضر شدند)$/u.test(
      plans[1]!,
    ) &&
    /^(?:some|a few|einige|manche) .{0,32}(?:came|attended|were present|kamen|waren anwesend|nahmen teil)$/iu.test(
      answers[1]!,
    )
  ) {
    const nobody = /^(?:none of|no one|nobody|keine[rs]?|niemand)\b/iu.exec(
      answers[0]!,
    );
    if (
      nobody &&
      /\b(?:attended|came|was present|nahm|kamen|kam|anwesend)\b/iu.test(
        answers[0]!,
      )
    )
      add(
        "quantifier",
        "جملهٔ دوم از حضور بعضی افراد خبر می‌دهد. عبارت شروع جملهٔ اول حضور همه را نفی می‌کند، گویی هیچ‌کس نیامده است. تفاوت «نه همه» و «هیچ‌کس» را بررسی کن.",
        nobody[0],
        language === "en" ? "not all" : "nicht alle",
      );
  }
  // Reordered episodes cannot safely be aligned by sentence index.
  for (const [i, p] of plans.entries()) {
    const answer = answers[i]!;
    if (mentionsEventTime(p, answer)) {
      const event = reviewEventTime(p, answer, language, amount);
      if (plans.length === 1 && event.status === "conflict")
        add(event.kind, event.note, event.evidence);
      // Do not turn "did not start until" or an unidentified second episode
      // into a polarity or action warning after the event check abstained.
      if (event.status !== "unrelated") continue;
    }
    checkOne(p, answer, language, add);
  }
  if (issues.length) return { meaningIssues: issues };
  for (const [i, p] of plans.entries()) {
    const question = clarification(p, answers[i]!, language);
    if (question) return { meaningQuestion: question };
  }
  return {};
}

// Keep issue-only consumers independent of neutral clarification prompts.
export function reviewIntent(
  plan: string,
  response: string,
  language: Language,
): MeaningIssue[] {
  return reviewIntentFeedback(plan, response, language).meaningIssues ?? [];
}
