import { writingIssues } from "./writing-rules";
import { predictLocalEdits } from "./local-writing";
import { revisionIssues } from "./revision-patterns";
import type { CorrectionPoint } from "./correction-feedback";

const persian: Readonly<Record<string, string>> = {
  EN_AGREE: "در این کاربرد agree خودش فعل است و به am نیازی ندارد.",
  EN_BASE_AGREEMENT: "در حال ساده برای این فاعل از شکل پایهٔ فعل استفاده کن.",
  EN_BE_AGREEMENT: "برای فعل be شکل متناسب با شخص و زمان جمله را انتخاب کن.",
  EN_PRESENT_PERFECT: "در زمان حال کامل بعد از have یا has شکل سوم فعل می‌آید.",
  DE_PERSON: "شکل فعل صرف‌شده را با شخص و شمار فاعل هماهنگ کن.",
  DE_HAVE_PERFECT:
    "اینجا فعل با مفعول مستقیم آمده و در Perfekt به شکل مناسب haben نیاز دارد.",
  EN_PROPER_NAME: "نام خاص را در انگلیسی با حرف بزرگ شروع کن.",
  EN_UNCOUNTABLE:
    "این اسم در این معنی غیرقابل‌شمارش است. برای مقدار نامشخص می‌توانی از some استفاده کنی.",
  EN_VERB_COMPLEMENT:
    "اگر بعد از enjoy فعل دیگری می‌آوری، شکل ing آن را بنویس.",
  EN_AUXILIARY_BASE:
    "بعد از فعل کمکی do، does یا did، فعل اصلی را به شکل پایه بنویس.",
  EN_SUBJECT_AGREEMENT:
    "در حال ساده، شکل فعل باید با مفرد یا جمع بودن فاعل هماهنگ باشد.",
  EN_INITIAL_SOUND:
    "به اولین صدای کلمه گوش کن. پیش از صدای واکه an و پیش از صدای همخوان a می‌آید.",
  EN_PRESENT_S:
    "در حال ساده برای he، she و it به آخر فعل s یا es اضافه می‌شود.",
  EN_DO_AGREEMENT:
    "در حال ساده برای منفی کردن فعل با he، she یا it از does not و شکل پایهٔ فعل استفاده کن.",
  EN_MODAL_BASE:
    "پس از فعل کمکی وجهی مثل can و should، فعل اصلی به شکل پایه می‌آید.",
  EN_FORWARD_TO:
    "در عبارت look forward to، واژهٔ to حرف اضافه است. فعل بعد از آن به شکل ing می‌آید.",
  EN_DESPITE:
    "بعد از despite مستقیماً اسم یا گروه اسمی می‌آید. اگر می‌خواهی of را نگه داری، از in spite of استفاده کن.",
  EN_INVERTED_IF:
    "در شرطِ خلاف واقعِ گذشته که با Had شروع می‌شود، پس از فاعل شکل سوم فعل را بیاور.",
  DE_NOUN_CAPITAL: "در آلمانی اسم را با حرف بزرگ شروع کن.",
  DE_NOUN_GENDER_CASE:
    "حرف تعریف را با جنس اسم و نقش آن در این جمله هماهنگ کن.",
  DE_PERFEKT_AUXILIARY:
    "برای این فعل در زمان Perfekt از شکل مناسب sein استفاده کن.",
  DE_PREPOSITION_CASE:
    "حرف اضافه تعیین می‌کند ضمیر چه شکلی داشته باشد. مثلاً بعد از mit ضمیر به حالت داتیو می‌آید و بعد از für به حالت آکوزاتیو.",
  DE_RELATIVE_AGREEMENT:
    "ضمیر موصولی را با جنس و شمار اسم قبلی و نقشش در جملهٔ وابسته هماهنگ کن.",
  DE_SUBORDINATE_FINAL:
    "در این جملهٔ وابسته، فعل صرف‌شده را به آخر همان بخش ببر.",
  DE_V2:
    "در جملهٔ خبری فعل صرف‌شده جایگاه دوم را می‌گیرد. وقتی جمله با قید زمان شروع شود، فاعل بعد از فعل می‌آید.",
  DE_WEAK_NOUN:
    "این اسم مذکر از گروه ضعیف است و در این نقش پایانهٔ n یا en می‌گیرد.",
  DE_ICH_FORM: "در جملهٔ خبری، فعل را برای فاعل ich صرف کن.",
  DE_OBJECT_ACC:
    "اینجا مفعول مستقیم، مفرد و مذکر است. در حالت آکوزاتیو، پایانهٔ en به حرف تعریف اضافه می‌شود.",
  DE_MODAL_BASE:
    "فعل وجهی صرف می‌شود و فعل اصلی به شکل مصدر در پایان این جمله می‌آید.",
  DE_MODAL_FINAL:
    "در این جملهٔ وابسته، مصدر را پیش از فعل وجهیِ صرف‌شده بگذار.",
  DE_PAST_CONDITION:
    "این فعل در گذشتهٔ کامل با sein ساخته می‌شود. در شرط خلاف واقعِ گذشته شکل مناسب wäre را بیاور.",
};

const examples: Readonly<Record<string, string>> = {
  EN_AGREE: "I agree with my friend.",
  EN_BASE_AGREEMENT: "They play football every week.",
  EN_BE_AGREEMENT: "I am here. She is here. They are here.",
  EN_PRESENT_PERFECT: "She has written a letter.",
  DE_PERSON: "Du gehst zur Schule. Wir gehen nach Hause.",
  DE_HAVE_PERFECT: "Ich habe meine Hausaufgaben gemacht.",
  EN_PROPER_NAME: "We visited Berlin on Monday.",
  EN_UNCOUNTABLE: "I need some advice.",
  EN_VERB_COMPLEMENT: "I enjoy reading.",
  EN_AUXILIARY_BASE: "Did she go home?",
  EN_SUBJECT_AGREEMENT: "He has a book. They have two books.",
  EN_INITIAL_SOUND: "I have an apple and a banana.",
  EN_PRESENT_S: "He plays football on Fridays.",
  EN_DO_AGREEMENT: "She does not drink coffee.",
  EN_MODAL_BASE: "They can speak German.",
  EN_FORWARD_TO: "We look forward to meeting you.",
  EN_DESPITE: "Despite the rain, we went for a walk.",
  EN_INVERTED_IF: "Had she known the price, she would have waited.",
  DE_NOUN_CAPITAL: "Ich lese ein Buch.",
  DE_NOUN_GENDER_CASE: "Das ist eine Frau. Ich spreche mit einer Frau.",
  DE_PERFEKT_AUXILIARY: "Wir sind nach Hause gegangen.",
  DE_PREPOSITION_CASE: "Das ist für dich. Komm mit mir.",
  DE_RELATIVE_AGREEMENT: "Der Mann, der hier arbeitet, ist mein Bruder.",
  DE_SUBORDINATE_FINAL: "Ich bleibe zu Hause, weil ich krank bin.",
  DE_V2: "Morgen fahre ich nach Hamburg.",
  DE_WEAK_NOUN: "Ich helfe dem Studenten.",
  DE_ICH_FORM: "Ich wohne in Berlin.",
  DE_OBJECT_ACC: "Ich kaufe einen Apfel.",
  DE_MODAL_BASE: "Ich möchte Deutsch lernen.",
  DE_MODAL_FINAL: "Er sagt, dass wir sofort handeln müssen.",
  DE_PAST_CONDITION: "Wären wir früher gekommen, hätten wir mehr Zeit gehabt.",
};

export function freeWritingHints(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
) {
  // Do not edit quoted examples, links, identifiers, mixed scripts or a
  // truncated draft. The practice task alone is never a reference answer.
  if (
    !response ||
    response.length > 12000 ||
    !/\p{Script=Latin}/u.test(response) ||
    /["„“”«»‹›‘\x60@<>_\u202a-\u202e\u2066-\u2069]|(?:^|\s)['’]|['’](?:\s|$)|https?:\/\/|www\.|\p{Script=Arabic}|\p{Script=Cyrillic}/iu.test(
      response,
    )
  )
    return null;
  const predicted = predictLocalEdits(response, language, support);
  const draft = predicted?.correction ?? response;
  const rules = ruleHints(draft, language, support);
  if (!predicted) return rules;
  // Don't mix conflicting or cascading changes into a proposed sentence.
  if (
    !rules &&
    (writingIssues(draft, language).length ||
      revisionIssues(draft, language, support).length)
  )
    return null;
  const correction = rules?.correction ?? draft;
  if (
    correction === response ||
    predictLocalEdits(correction, language, support)
  )
    return null;
  return {
    correction,
    points: [...predicted.points, ...(rules?.points ?? [])],
    example: rules?.example,
    model: true,
  };
}

function ruleHints(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
) {
  const issues = [
    ...writingIssues(response, language),
    ...revisionIssues(response, language, support),
  ].sort((a, b) => a.start - b.start || b.end - a.end);
  if (!issues.length || issues.length > 6) return null;
  let cursor = 0;
  let correction = "";
  const points: CorrectionPoint[] = [];
  let previous: (typeof issues)[number] | undefined;
  for (const issue of issues) {
    const { start, end, replacement, original, ruleId, message } = issue;
    // Two detectors may annotate a whole subordinate clause and its shorter
    // verb group. Coalesce only if they produce byte-identical edits.
    if (
      previous &&
      start < cursor &&
      start >= previous.start &&
      end <= cursor &&
      previous.replacement ===
        response.slice(previous.start, start) +
          replacement +
          response.slice(end, cursor)
    )
      continue;
    previous = issue;
    if (
      start < cursor ||
      end <= start ||
      response.slice(start, end) !== original ||
      !replacement ||
      (ruleId === "EN_UNCOUNTABLE" && /^(?:many|few)$/iu.test(original))
    )
      return null;
    correction += response.slice(cursor, start) + replacement;
    cursor = end;
    points.push({
      original,
      corrected: replacement,
      category:
        support === "fa"
          ? "دستور و نگارش"
          : support === "de"
            ? "Grammatik und Schreibung"
            : "Grammar and spelling",
      explanation: support === "fa" ? (persian[ruleId] ?? message) : message,
    });
  }
  correction += response.slice(cursor);
  // If one edit exposes another conflict, abstain instead of showing an
  // inconsistent replacement. This second check never certifies a sentence.
  if (
    correction === response ||
    writingIssues(correction, language).length ||
    revisionIssues(correction, language, support).length
  )
    return null;
  return {
    correction,
    points,
    example: examples[issues[0]!.ruleId],
    model: false,
  };
}
