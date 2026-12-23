import type { Language } from "./intent-frames";

type Script = Language | "fa";
type Relation = "start" | "end" | "duration";
type Claim = {
  event: string;
  relation: Relation;
  unit: string;
  value: number;
  evidence: string;
  verb?: string;
};

const events = [
  ["پروژه", "the project", "das Projekt"],
  ["دوره", "the course", "der Kurs"],
  ["جلسه", "the meeting", "die Sitzung"],
  ["جلسه", "the meeting", "das Treffen"],
  ["کارآموزی", "the internship", "das Praktikum"],
  ["مطالعه", "the study", "die Studie"],
  ["آزمایش", "the experiment", "das Experiment"],
  ["کنفرانس", "the conference", "die Konferenz"],
] as const;

const units = [
  ["سال", /^years?$/iu, /^Jahre?$/iu],
  ["ماه", /^months?$/iu, /^Monate?$/iu],
  ["هفته", /^weeks?$/iu, /^Wochen?$/iu],
  ["روز", /^days?$/iu, /^Tage?$/iu],
  ["ساعت", /^hours?$/iu, /^Stunden?$/iu],
  ["دقیقه", /^minutes?$/iu, /^Minuten?$/iu],
] as const;

// A raw count comparison cannot distinguish a start from an end, a different
// episode, an approximation, a different calendar, or a duration in other units.
export function mentionsEventTime(plan: string, answer: string) {
  return (
    /(?:^| )سال \d{4}(?!\d)|\d{4} (?:شروع|آغاز|پایان|به پایان|تمام)|طول کشید|به طول انجامید/u.test(
      plan,
    ) ||
    // "We started 2021 projects" gives a count, despite its four digits.
    /\b(?:lasted|dauerte)\b|\b(?:began|started|ended|finished|begann|startete|endete)(?: (?:in|im Jahr))? \d{4}(?=$|[,;])/iu.test(
      answer,
    )
  );
}

type ReadCount = (text: string, column: number) => number | undefined;

// Only a single unqualified event is supported. Anchoring the whole clause
// keeps negation, guesses, competing speakers and multiple episodes out.
function extract(text: string, lang: Script, count: ReadCount): Claim | null {
  const column = lang === "fa" ? 0 : lang === "en" ? 1 : 2;
  // Bring a fronted date next to its verb. Evidence remains the literal
  // year from the input, never a reconstructed day of the year.
  const clause =
    lang === "fa"
      ? text.replace(/^((?:در )?سال \d{4})،? (\p{L}+) /u, "$2 $1 ")
      : lang === "en"
        ? text.replace(/^In (\d{4}),? (.+)$/iu, "$2 in $1")
        : text.replace(
            /^(?:Im Jahr )?(\d{4}) (begann|startete|endete) (.+)$/iu,
            "$3 $2 $1",
          );
  const lower = clause.toLowerCase();
  const event = events.find((row) =>
    lower.startsWith(row[column].toLowerCase() + " "),
  );
  if (!event) return null;
  const rest = clause.slice(event[column].length + 1);
  const date =
    lang === "fa"
      ? /^(?:در )?(?:سال )?(\d{4}) (شروع شد|آغاز شد|پایان یافت|به پایان رسید|تمام شد)$/u.exec(
          rest,
        )
      : lang === "en"
        ? /^(began|started|ended|finished) in (\d{4})$/iu.exec(rest)
        : /^(begann|startete|endete) (?:im Jahr )?(\d{4})$/iu.exec(rest);
  if (date) {
    const year = date[lang === "fa" ? 1 : 2]!;
    // Restrict implicit Gregorian readings to modern examples. In particular,
    // never compare a plausible Solar Hijri year directly with a Gregorian one.
    if (+year < 1800 || +year > 2199) return null;
    const verb = date[lang === "fa" ? 2 : 1]!;
    return {
      event: event[0],
      relation: /^(?:شروع شد|آغاز شد|began|started|begann|startete)$/iu.test(
        verb,
      )
        ? "start"
        : "end",
      unit: "سال",
      value: Number(year),
      evidence: year,
      verb,
    };
  }
  const time =
    lang === "fa"
      ? /^(?:به مدت )?(([\p{L}\d]+) (\p{L}+)) (?:طول کشید|به طول انجامید)$/u.exec(
          rest,
        )
      : lang === "en"
        ? /^lasted (([a-z\d]+) ([a-z]+))$/iu.exec(rest)
        : /^dauerte (([\p{L}\d]+) (\p{L}+))$/iu.exec(rest);
  if (!time) return null;
  const evidence = time[1]!,
    numeral = time[2]!,
    rawUnit = time[3]!;
  const unit = units.find((row) =>
    column === 0 ? row[0] === rawUnit : row[column].test(rawUnit),
  );
  if (!unit || !/^(?:\p{L}+|\d+)$/u.test(numeral)) return null;
  // Inside a validated duration "نه" denotes nine. Outside that frame it
  // may negate a clause, so keep the generic number reader conservative.
  const value =
    lang === "fa" && numeral === "نه"
      ? 9
      : lang === "de" && /^eine?$/iu.test(numeral)
        ? 1
        : count(numeral, column);
  return value !== undefined && Number.isSafeInteger(value) && value > 0
    ? { event: event[0], relation: "duration", unit: unit[0], value, evidence }
    : null;
}

// A changed date is a meaning question, not a grammar correction. Do not
// invent an alternative or derive a start/end from a coarse duration.
export function reviewEventTime(
  plan: string,
  answer: string,
  lang: Language,
  count: ReadCount,
) {
  const a = extract(plan, "fa", count),
    b = extract(answer, lang, count);
  // A delayed start is compatible with a positive statement. Unknown
  // actors or episodes must not let a generic negation check override it.
  if (!a && !b) {
    if (
      /\b(?:did not|didn['’]t) (?:start|begin|end|finish) until\b|\bnicht vor \d{4}\b/iu.test(
        answer,
      )
    )
      return { status: "unknown" } as const;
    return { status: "unrelated" } as const;
  }
  if (!a || !b || a.event !== b.event || a.unit !== b.unit)
    return { status: "unknown" } as const;
  if (a.relation !== b.relation) {
    // A project may start and finish in different years. The translation
    // changed the action, but the dates themselves do not contradict.
    if (!a.verb || !b.verb) return { status: "unknown" } as const;
    return {
      status: "conflict",
      kind: "action",
      evidence: b.verb,
      note:
        "در فارسی به " +
        (a.relation === "start" ? "شروع" : "پایان") +
        " «" +
        a.event +
        "» اشاره کرده‌ای. در پاسخ، از " +
        (b.relation === "start" ? "شروع" : "پایان") +
        " آن گفته‌ای. فعل را بررسی کن.",
    } as const;
  }
  if (a.value === b.value) return { status: "compatible" } as const;
  const label = { start: "سال شروع", end: "سال پایان", duration: "مدت" }[
    a.relation
  ];
  return {
    status: "conflict",
    kind: "time",
    evidence: b.evidence,
    note:
      label +
      " «" +
      a.event +
      "» را بررسی کن. در فارسی " +
      a.value.toLocaleString("fa-IR", { useGrouping: false }) +
      (a.relation === "duration" ? " " + a.unit : "") +
      " نوشته‌ای. در پاسخ، مقدار دیگری آمده است.",
  } as const;
}
