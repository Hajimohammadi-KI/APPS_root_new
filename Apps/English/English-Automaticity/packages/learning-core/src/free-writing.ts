import { guessesPresent, misreads } from "./general-sentence-rules";
import { modalBases } from "./writing-patterns";
import { graphAdvice } from "./grammar-graph-feedback";
import { compatibleGrammarEdit, grammarGraph } from "./grammar-graph";
// Every combined suggestion must retain people, facts and scope across clauses.
import { preservesWritingFacts } from "./writing-claims";
import type { GraphContext } from "./grammar-examples";
import {
  conversationAdvice,
  compatibleQuestionEdit,
} from "./conversation-grammar";
import { adjacentSwap } from "./spelling-swaps";
import { isTeachingPair, type SpellingChoice } from "./spelling-context";
import { besideOpen, independentOf } from "./open-word";
import { draftPrompt, phrasePractice } from "./german-phrases";
// The practice prompt follows the rule that survived the draft review.
// Older recognisers and local token edits share the same review exercise.
import {
  firstRulePractice,
  firstLocalPractice,
  otherLanguageNote,
} from "./writing-retry";
import { advancedPractice } from "./advanced-writing";
// Some passive and agreement conflicts need an explicit learner choice.
import { germanReadingQuestion } from "./advanced-german";
import { normalizePlan } from "./intent-frames";
import type { WritingIssue } from "./writing-rules";
import { predictLocalEdits } from "./local-writing";
import { draftIssues, type DraftIssues } from "./clause-issues";
import { revisionIssues } from "./revision-patterns";
import type { CorrectionPoint } from "./correction-feedback";
import { everydayExamples, everydayPersian } from "./everyday-patterns";
import { englishMechanics } from "./english-mechanics";
// Both language passes quote words at the original Unicode positions.
import {
  germanMechanics,
  mechanicsWords,
  originalPhrase,
  isolatedSie,
} from "./mechanics-casing";
// Register questions give a choice without scoring a spoken variant.
import { englishRegisterQuestion } from "./advanced-english";
import { conditionalTimeHint } from "./complex-clauses";

const persian: Readonly<Record<string, string>> = {
  ...everydayPersian,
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
  ...everydayExamples,
  // A parallel example makes the parenthetical boundary visible without
  // repeating the explanation or borrowing a rule from the current lesson.
  parentheticalSubject: "The letter, written in May, arrived in June.",
  pluralAfterRelative:
    "Die Fotos, die wir gemacht haben, zeigen den ganzen Raum.",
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

// An assertion and a request can have the same opening. Only offer the
// mandative reading as an option, and never replace evidence of a habit.
function formalRequest(
  response: string,
  intent: string,
  support: "en" | "de" | "fa",
) {
  const match =
    /^(?:I|We|You|He|She|They|[A-Z][a-z]+|The (?:judge|director|teacher|manager|chair|board|committee|doctor|coach|client)) insist(?:ed|s)? that (?:he|she|[A-Z][a-z]+|the (?:director|manager|applicant|witness|student|patient|author|client)) (goes|comes|arrives|leaves|attends|signs|sends|submits|returns|pays|brings|reports|delivers|appears|speaks|finishes|apologi[sz]es|visits|calls|completes|stays|writes|checks)\b([^.!?;,\n\r]{0,112})[.!]?$/du.exec(
      response,
    );
  if (!match) return null;
  const tail = match[2]!;
  if (
    /\b(?:every\w*|each|always|usually|regularly|often|sometimes|normally|daily|weekly|monthly|annually|already|still|actually|indeed|really|fact|habit|on \w+days|and|or|but|that|if|when|who|not|never)\b/iu.test(
      tail,
    )
  )
    return null;
  const plan = normalizePlan(intent);
  if (plan) {
    // «اصرار می‌کند» is the reporting clause, not evidence that the action is habitual.
    const action = plan.replace(/^.{1,95}? که /u, "");
    if (
      !/(?:اصرار|درخواست|خواست|ملزم|الزام|دستور|باید)/u.test(plan) ||
      /ادعا|واقعیت|عادت|همیشه|هر (?:روز|هفته|ماه|سال|بار)|(?:^| )ن?می (?:رود|آید|دهد|کند|شود|فرستد|ماند|گوید|نویسد|گیرد|رسد|برد|پردازد|آورد)|نباید|نرود|نیاید|نکند/u.test(
        action,
      ) ||
      !/(?:^| )(?:باید|برود|بیاید|کند|شود|بفرستد|برسد|بدهد|بگوید|بماند|بگیرد|بپردازد|بیاورد|بنویسد|برگردد)(?=[.،!؟ ]|$)/u.test(
        action,
      )
    )
      return null;
  } else if (
    !/\b(?:in person|immediately|right away|at once|without delay|as soon as possible|by (?:noon|midnight|tomorrow|[a-z]+day|\d{1,2}))\b/iu.test(
      tail,
    )
  )
    return null;
  const original = match[1]!,
    corrected = original.slice(0, /(?:oes|ishes)$/u.test(original) ? -2 : -1);
  const [start, end] = match.indices![1]!;
  const explanation = {
    fa: "اگر کسی انجام کاری را درخواست می‌کند، در انگلیسی رسمی می‌توانی بعد از فاعل از شکل پایهٔ فعل استفاده کنی. اگر او بر یک واقعیت یا عادت تأکید دارد، شکل خبری را نگه دار.",
    en: "For a demand, formal English can use the base verb after the subject. If the speaker is asserting a fact or a habit, keep the indicative.",
    de: "Bei einer Forderung kannst du im formellen Englisch die Grundform verwenden. Wenn jemand eine Tatsache oder Gewohnheit betont, behalte den Indikativ bei.",
  }[support];
  return {
    correction: response.slice(0, start) + corrected + response.slice(end),
    points: [
      {
        original,
        corrected,
        category: {
          fa: "درخواست یا گزارش",
          en: "Demand or assertion",
          de: "Forderung oder Aussage",
        }[support],
        explanation,
        kind: "style" as const,
      },
    ],
    example: "The teacher insisted that he be on time.",
    requestAlternative: true,
    model: false,
  };
}

// An intact second label and several independent letter swaps distinguish
// a damaged lesson from an ordinary answer. Preserve the teaching contrast:
// never apply grammar edits or turn the example into the supplied answer.
function contrastSpelling(response: string, support: "fa" | "en" | "de") {
  const pair =
    /^([A-Z][a-z]{4})(:\s+)([^:]+?[.!?])(\s+(?:Sondern|Besser):\s+)([^:]+)$/u.exec(
      response,
    );
  if (!pair || !adjacentSwap(pair[1]!, "Nicht")) return null;
  const example = pair[3]!,
    alternative = pair[5]!;
  const hints = predictLocalEdits(example, "de", support);
  if (!hints?.correction || !hints.spellingOnly || hints.points.length < 2)
    return null;
  const repaired = new Set(hints.correction.toLowerCase().match(/\p{L}+/gu));
  const contrast = alternative.toLowerCase().match(/\p{L}+/gu);
  if (
    !contrast?.some((word) => !repaired.has(word)) ||
    hints.points.some(
      ({ original, corrected, kind }) =>
        kind || !adjacentSwap(original, corrected),
    )
  )
    return null;
  return {
    correction: "Nicht" + pair[2] + hints.correction + pair[4] + alternative,
    points: [
      {
        original: pair[1]!,
        corrected: "Nicht",
        category: { fa: "املا", en: "Spelling", de: "Schreibung" }[support],
        explanation: {
          fa: "فقط املای مثال را بررسی کن. بخش اول عمداً نمونهٔ نادرست است.",
          en: "Only spelling is reviewed. The first example is intentionally incorrect.",
          de: "Hier geht es nur um die Schreibung. Das erste Beispiel ist absichtlich falsch.",
        }[support],
      },
      ...hints.points,
    ],
    example: undefined,
    model: true,
  };
}

export function freeWritingHints(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  intendedMeaningFa = "",
  domain?: GraphContext,
) {
  const hints = draftHints(
    response,
    language,
    support,
    intendedMeaningFa,
    domain,
  );
  // An older word-order rule can fix one slot while leaving a broken verb
  // phrase. Apply the same full-clause check to all proposed rewrites.
  const conflicting =
    hints?.correction &&
    // A fully parsed and rechecked graph supplies the missing complement
    // that the narrower conversational fallback cannot identify.
    ((!("graphRelations" in hints) &&
      !compatibleQuestionEdit(response, hints.correction)) ||
      !compatibleGrammarEdit(response, hints.correction, language));
  if (!conflicting) return hints;
  // The question about a word stands on its own.
  return "spellingChoice" in hints && hints.spellingChoice
    ? { ...hints, correction: null }
    : null;
}

function draftHints(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  intendedMeaningFa = "",
  domain?: GraphContext,
) {
  // Do not edit quoted examples, links, identifiers, mixed scripts or a
  // truncated draft. The practice task alone is never a reference answer.
  if (
    !response ||
    response.length > 12000 ||
    !/\p{Script=Latin}/u.test(response) ||
    /["„“”«»‹›‘\x60@<>_\u202a-\u202e\u2066-\u2069]|(?:^|[^\p{L}])['’]|https?:\/\/|www\.|\p{Script=Arabic}|\p{Script=Cyrillic}/iu.test(
      response,
    ) ||
    // An English plural possessive can end in an apostrophe. Exempt
    // only that boundary and keep the original string and offsets.
    /['’](?:\s|$)/u.test(
      language === "en"
        ? response.replace(/\b[A-Za-z]{2,}s['’](?=\s+[A-Za-z])/gu, "")
        : response,
    )
  )
    return null;
  if (isTeachingPair(response))
    return language === "de" ? contrastSpelling(response, support) : null;
  const preparation =
    language === "en"
      ? englishMechanics(response, support)
      : germanMechanics(response, support);
  if (preparation) {
    const review = reviewDraft(
      preparation.text,
      language,
      support,
      intendedMeaningFa,
      domain,
    );
    // Keep an ambiguous reading as a hint. A mechanical change must
    // never turn an unresolved choice into a complete rewrite.
    if (review && !review.correction)
      return reviewDraft(
        response,
        language,
        support,
        intendedMeaningFa,
        domain,
      );
    const correction = review?.correction ?? preparation.text;
    // Do not infer formal address from the isolated first word of
    // a line. Keep the answer and explain the two possible contexts.
    const guidance =
      language === "de"
        ? isolatedSie(response, correction, support)
        : undefined;
    if (guidance)
      return {
        correction: null,
        points: [],
        example: undefined,
        model: false,
        draftHint: guidance,
      };
    const points = [...preparation.points];
    // Restoring an apostrophe preserves the word index. Merge only if
    // the same occurrence was changed again (e.g. "I dont ... he dont").
    const words = mechanicsWords(correction).map((m) => m[0]);
    for (const point of review?.points ?? []) {
      const index =
        words.length === preparation.wordCount
          ? preparation.positions.findIndex(
              (pos, i) =>
                points[i]?.corrected === point.original &&
                words[pos] === point.corrected,
            )
          : -1;
      if (index >= 0) {
        const first = points[index]!;
        points[index] = {
          ...point,
          original: first.original,
          explanation: first.explanation + " " + point.explanation,
        };
      } else {
        // Never display an intermediate capitalization as the learner's
        // text when a later verb movement quotes the whole clause.
        const original = originalPhrase(
          response,
          preparation.text,
          point.original,
        );
        if (!original)
          return reviewDraft(
            response,
            language,
            support,
            intendedMeaningFa,
            domain,
          );
        points.push(
          original === point.original ? point : { ...point, original },
        );
      }
    }
    if (points.length <= 8 && correction !== response)
      return {
        ...review,
        correction,
        points,
        model: review?.model ?? false,
        example: review?.example,
      };
  }
  return reviewDraft(response, language, support, intendedMeaningFa, domain);
}
// Analyze each complete sentence against its own unchanged source. A graph
// covering one clause cannot certify another clause or supply a recall model
// for the paragraph. Only combine fully anchored and independently stable edits.
function reviewDraft(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  intendedMeaningFa: string,
  domain?: GraphContext,
) {
  const inspect = (s: string) =>
    reviewUnit(s, language, support, intendedMeaningFa, domain);
  const original = inspect(response);
  // A stated intention, an open question, or a full single-sentence repair
  // takes precedence over interpreting a fragment outside its context.
  if (
    intendedMeaningFa ||
    (original && !original.correction) ||
    response.length > 3600 ||
    !/[.!?]\s+\p{Lu}/u.test(response)
  )
    return original;
  const units = [...response.matchAll(/[^.!?;\n\r]+[.!?]/gu)];
  if (units.length < 2 || units.length > 6) return original;
  const points: CorrectionPoint[] = [];
  let cursor = 0,
    correction = "";
  let lead:
    { example: string | undefined; followup?: string | undefined } | undefined;
  let model = false;
  for (const match of units) {
    const text = match[0].trim();
    const start = match.index! + match[0].indexOf(text);
    const gap = response.slice(cursor, start);
    // Preserve CRLF, repeated spaces and the exact occurrence. Never split
    // decimal numbers, e-mail addresses, abbreviations or list fragments.
    if (
      (cursor && !gap) ||
      gap.trim() ||
      !/^\p{Lu}/u.test(text) ||
      text.length > 600 ||
      /(?:\b(?:Dr|Mr|Mrs|Ms|Vol|Prof|Nr|Art|Fig|Abs|St|No)|\b\p{Lu})\.$/u.test(
        text,
      )
    )
      return original;
    const part = inspect(text);
    // Keep an independently parsed clause byte for byte. Absence of
    // feedback alone cannot validate a fragment, a name or an unknown
    // verb. The unchanged clause contributes no points or recall example.
    if (!part) {
      const clauses = grammarGraph(text, language);
      if (clauses.length !== 1 || clauses[0]?.status !== "compatible")
        return original;
      correction += gap + text;
      cursor = start + text.length;
      continue;
    }
    if (
      !part.correction ||
      !part.points.length ||
      part.correction === text ||
      part.points.some(
        (p) =>
          ("kind" in p && p.kind) ||
          !text.includes(p.original) ||
          !part.correction!.includes(p.corrected),
      ) ||
      !compatibleGrammarEdit(text, part.correction, language) ||
      (!("graphRelations" in part) &&
        !compatibleQuestionEdit(text, part.correction)) ||
      !preservesWritingFacts(text, part.correction, language) ||
      inspect(part.correction)
    )
      return original;
    if (!lead) lead = part;
    model ||= part.model;
    points.push(...part.points);
    if (points.length > 12) return original;
    correction += gap + part.correction;
    cursor = start + text.length;
  }
  if (!lead || response.slice(cursor).trim()) return original;
  correction += response.slice(cursor);
  // A whole-paragraph check prevents incompatible claims spanning two
  // sentences. The caller still enforces the question and graph checks.
  if (
    !preservesWritingFacts(response, correction, language) ||
    inspect(correction)
  )
    return original;
  return {
    correction,
    points,
    model,
    example: lead.example,
    followup: lead.followup,
  };
}

function reviewUnit(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  intendedMeaningFa: string,
  domain?: GraphContext,
) {
  // Ask about the intended time instead of committing to a single tense.
  // This remains confined to ungraded writing after the quote and URL guard.
  // Keep the immediate question ahead of optional spelling and verb edits.
  const reading =
    language === "en"
      ? // A time ambiguity takes precedence over a note about formal style.
        (conditionalTimeHint(response, support) ??
        englishRegisterQuestion(response, support))
      : germanReadingQuestion(response, support);
  if (reading)
    return {
      correction: null,
      points: [],
      example: undefined,
      model: false,
      draftHint: reading,
    };
  // Resolve the complete local dependency chain before a narrower pattern
  // can rearrange a verb in isolation or propose a different participant.
  const graph = graphAdvice(response, language, support, domain);
  // A modal question can have a complete parse while a nearby imperative
  // has none. Require a verified object edit for *every* request before
  // combining them. Never attach a single clause's recall model to the pair.
  if (graph === null && language === "en") {
    const parts = response.split(/(?<=[.!?])\s+/u);
    if (
      parts.length >= 2 &&
      parts.length <= 4 &&
      parts.every((part) => {
        const edits = revisionIssues(part, "en", support);
        if (
          edits.length !== 1 ||
          !["imperativeObject", "objectRequest"].includes(edits[0]!.ruleId)
        )
          return false;
        const local = ruleHints(part, "en", support);
        const parsed = graphAdvice(part, "en", support, domain);
        return (
          !!local &&
          parsed !== null &&
          (!parsed || parsed.correction === local.correction)
        );
      })
    )
      return ruleHints(response, "en", support);
  }
  if (graph !== undefined) return graph;
  // Direct questions and indirect requests can express the same intent.
  // Check their structure before any generic rule rearranges the words.
  const question = conversationAdvice(response, language, support);
  if (question !== undefined) return question;
  // A verb cue can be precise even when the actor is ambiguous.
  const fragment =
    language === "en" && /^Then can ([a-z]+)[.!?]?$/iu.exec(response.trim());
  const base = fragment && modalBases.en.get(fragment[1]!.toLowerCase());
  const hint =
    language === "de"
      ? draftPrompt(response, support)
      : base
        ? {
            fa:
              "چه کسی این کار را می‌کند؟ پیش از can فاعل را بیاور و پس از آن شکل پایهٔ «" +
              base +
              "» را بنویس.",
            de:
              "Wer handelt? Setze das Subjekt vor can und danach die Grundform " +
              base +
              ".",
            en:
              "Who performs the action? Add the subject before can and use " +
              base +
              " after it.",
          }[support]
        : /^I (?:need to|must|want to) think about[.!?]?$/iu.test(response)
          ? {
              fa: "دربارهٔ چه چیزی فکر می‌کنی؟ موضوع را پس از about بیاور.",
              de: "Worüber möchtest du nachdenken? Nenne das Thema nach about.",
              en: "What are you thinking about? Add the topic after about.",
            }[support]
          : /^Say (?:main purpose|leverage point|main point|goal|purpose|topic) of (?:this|the|our) (?:chat|discussion|meeting|conversation)[.!?]?$/iu.test(
                response,
              )
            ? {
                fa: "اگر قصدت پرسیدن است، از What is the …? استفاده کن. برای پرسیدن دربارهٔ نکته‌ای در یک گفت‌وگو، in this conversation هم کاربرد دارد.",
                en: "If you mean to ask a question, try What is the …? For a point in a discussion you can add in this conversation.",
                de: "Für eine Frage passt What is the …? Für einen Punkt im Gespräch kannst du in this conversation ergänzen.",
              }[support]
            : undefined;
  // A verified report such as "er habe … bekommen hat" needs the
  // Konjunktiv I explanation. The generic hint about adding weil would
  // invent a cause. Keep it as fallback for unrelated drafts only.
  if (
    hint &&
    language === "de" &&
    /, (?:er|sie|man) habe [\p{L} ]+ hat[.!?]?$/u.test(response)
  ) {
    const issues = revisionIssues(response, language, support);
    if (issues.length === 1 && issues[0]?.ruleId === "deReport") {
      const precise = ruleHints(response, language, support);
      if (precise && !draftPrompt(precise.correction, support)) return precise;
    }
  }
  if (hint)
    return {
      correction: null,
      points: [],
      example: undefined,
      model: false,
      draftHint: hint,
    };
  const predicted = predictLocalEdits(
    response,
    language,
    support,
    intendedMeaningFa,
  );
  if (predicted?.spellingChoice)
    return withOpenWord(response, predicted, language, support);
  const draft = predicted?.correction ?? response;
  const rules = ruleHints(draft, language, support);
  if (!predicted)
    return (
      rules ??
      (language === "en"
        ? formalRequest(response, intendedMeaningFa, support)
        : null)
    );
  // Don't mix conflicting or cascading changes into a proposed sentence.
  const open = rules ? undefined : draftIssues(draft, language, support);
  if (open?.grammar.length || open?.revisions.length) return null;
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
    followup: rules?.followup,
    // Do not let a later verb change supply the exercise for an article.
    ...(predicted.leadTopic
      ? firstLocalPractice(predicted.leadTopic, support)
      : {}),
    model: true,
  };
}

// Only the learner can settle the open word. Every correction that does not
// depend on it is shown together with the question.
function withOpenWord(
  response: string,
  predicted: NonNullable<ReturnType<typeof predictLocalEdits>> & {
    spellingChoice: SpellingChoice;
  },
  language: "en" | "de",
  support: "fa" | "en" | "de",
) {
  const { partial, ...rest } = predicted;
  const open = [
    predicted.spellingChoice,
    ...(predicted.otherSpellings ?? []),
  ].map((choice) => choice.original);
  const draft = partial ?? response;
  const rules = ruleHints(draft, language, support, open);
  const more =
    rules && independentOf(open, draft, rules.correction) ? rules : undefined;
  const correction = more?.correction ?? draft;
  // Readings that are shown as whole sentences hold the other corrections.
  const whole = predicted.spellingChoice.options.every((o) => o.sentence);
  return {
    ...rest,
    correction: whole || correction === response ? null : correction,
    points: [...predicted.points, ...(more?.points ?? [])],
    model: true,
    example: undefined,
  };
}

// The first noun can be what is shown, given or sent. A later dative
// plural ("den Hund meinen Freunden") means that changing den to dem
// would invent a second recipient. Both detectors can suggest this edit.
function possibleLaterRecipient(text: string, issue: WritingIssue) {
  if (
    (issue.ruleId !== "DE_RECIPIENT_DATIVE" &&
      issue.ruleId !== "dativeRecipient") ||
    issue.original !== "den"
  )
    return false;
  // A second clause can follow a complete recipient phrase. Keep the
  // accusative object even when the learner joins the clauses.
  const second =
    /^\s+([\p{L}-]+)\s+(?:(?:heute|morgen|jetzt|noch)\s+)?(?:den|meinen|seinen|ihren)\s+(?:\p{Ll}+\s+)?(\p{Lu}[\p{L}-]*[ns])(?=\s*[.!?,;:]|\s*$)/u.exec(
      text.slice(issue.end),
    );
  if (!second) return false;
  // A neuter singular first noun cannot take accusative den. A known
  // inanimate masculine object can end in -n without being plural.
  return !(
    /^(?:Kind|Baby|Kleinkind|Schulkind|Enkelkind)$/u.test(second[1]!) &&
    /^(?:Kuchen|Wagen|Ballon|Schlitten|Plan|Gutschein|Stiftkasten|Bus|Pass|Ausweis|Reisepass|Kompass|Rasen|Besen|Regenbogen|Bogen|Briefkasten|Garten|Laden|Hafen|Schein)$/u.test(
      second[2]!,
    )
  );
}

// Two changes at one place keep both of their reasons.
type Explained = WritingIssue & { readonly explained?: true };
function reasonOf(issue: Explained, support: "fa" | "en" | "de") {
  if (issue.explained) return issue.message;
  // Older English and German rules used their target language for both
  // Latin-script settings. Prefer the selected translation.
  return support === "fa"
    ? (persian[issue.ruleId] ?? issue.message)
    : (otherLanguageNote(issue, support) ?? issue.message);
}
const joinReasons = (...reasons: string[]) =>
  [...new Set(reasons.map((r) => r.trim()))].join(" ");

// Where each word of a phrase goes when a rule only changes the order:
// "wir bleibt" → "bleibt wir" gives [1, 0]. A repeated word has no one place.
function newOrder(words: string[], target: string) {
  const goal = target.split(" ");
  if (words.length < 2 || goal.length !== words.length) return;
  const order = goal.map((w) => words.indexOf(w));
  return new Set(words).size === words.length &&
    order.every((at) => at >= 0) &&
    order.some((at, i) => at !== i)
    ? order
    : undefined;
}
// A dependent clause moves its first verb behind the remaining words, and a
// main clause puts it before the subject. Apply compatible word-level fixes
// at their original offsets *before* the move. Never search and replace by
// word value (it may recur).
/** Does the longer change already make the shorter one, word for word? */
function contains(long: WritingIssue, short: WritingIssue) {
  if (short.start < long.start || short.end > long.end) return false;
  const from = long.original.split(" ");
  const to = long.replacement.split(" ");
  const words = short.original.split(" ");
  const next = short.replacement.split(" ");
  const lead = long.original.slice(0, short.start - long.start);
  const at = lead.split(" ").length - 1;
  return (
    from.length === to.length &&
    words.length === next.length &&
    (!lead || lead.endsWith(" ")) &&
    words.every((w, k) => from[at + k] === w && to[at + k] === next[k])
  );
}
function combineVerbMoves(
  all: Explained[],
  support: "fa" | "en" | "de",
): Explained[] {
  if (all.length < 2 || all.length > 12) return all;
  // Two rules can ask for the very same change, one of them for a longer
  // stretch: "eine kleine → einer kleinen" and "eine → einer".
  const issues = all.filter(
    (issue, i) =>
      !all.some(
        (known, k) =>
          k !== i &&
          (known.start === issue.start && known.end === issue.end
            ? k < i && known.replacement === issue.replacement
            : contains(known, issue)),
      ),
  );
  const result: Explained[] = [];
  for (let i = 0; i < issues.length; i++) {
    const move = issues[i]!;
    const words = move.original.split(" ");
    const order = newOrder(words, move.replacement);
    if (!order) {
      result.push(move);
      continue;
    }
    const reasons = [reasonOf(move, support)];
    let previousEnd = move.start;
    while (i + 1 < issues.length) {
      const fix = issues[i + 1]!;
      if (fix.start >= move.end) break;
      if (
        fix.start < previousEnd ||
        fix.end > move.end ||
        !/^\p{L}+$/u.test(fix.original) ||
        !/^\p{L}+$/u.test(fix.replacement)
      )
        return issues;
      const offset = fix.start - move.start;
      const prefix = move.original.slice(0, offset);
      const index = prefix.split(" ").length - 1;
      if (
        (offset && !prefix.endsWith(" ")) ||
        words[index] !== fix.original ||
        fix.end - fix.start !== fix.original.length
      )
        return issues;
      words[index] = fix.replacement;
      previousEnd = fix.end;
      reasons.push(reasonOf(fix, support));
      i++;
    }
    result.push(
      reasons.length === 1
        ? move
        : {
            ...move,
            replacement: order.map((at) => words[at]).join(" "),
            message: joinReasons(...reasons),
            explained: true,
          },
    );
  }
  return result;
}

// An insertion can be anchored to a space internally, but a blank in the
// correction table is not meaningful. Quote the nearest unchanged word at
// that exact position. Never repeat a verb whose number was also repaired.
function commaEvidence(
  source: string,
  at: number,
  revised: string,
  mark: number,
) {
  if (revised[mark] !== ",") return;
  const left = source.slice(0, at).match(/[\p{L}\p{M}]+$/u)?.[0];
  const right = source.slice(at).match(/^[ \t]+[\p{L}\p{M}]+/u)?.[0];
  if (!left || !right) return;
  const before = revised.slice(0, mark).match(/[\p{L}\p{M}]+$/u)?.[0];
  const after = revised.slice(mark + 1).match(/^[ \t]+[\p{L}\p{M}]+/u)?.[0];
  if (before === left) return { original: left, corrected: left + "," };
  if (after === right)
    return { original: right.trimStart(), corrected: "," + right };
  // If both heads changed, show the pair in context. This still quotes
  // verbatim spans of the original and the final text, not an intermediate.
  if (before && after)
    return { original: left + right, corrected: before + "," + after };
}

interface Round {
  /** Every change so far, at its place in the draft. */
  readonly edits: readonly Explained[];
  readonly text: string;
  readonly rest: DraftIssues;
}
/**
 * One correction can make the next mistake visible: "du haben Zeit" gets its
 * order first and its verb form after that. Put the changes of a second look
 * back at their place in the draft. Undefined when they cut across a change
 * that was already made.
 */
function addRound(
  draft: string,
  first: readonly Explained[],
  second: readonly Explained[],
  support: "fa" | "en" | "de",
): Explained[] | undefined {
  let shift = 0;
  const done = first.map((edit) => {
    const from = edit.start + shift;
    shift += edit.replacement.length - edit.original.length;
    return { edit, from, to: from + edit.replacement.length };
  });
  // A position in the corrected text, seen from the draft.
  const before = (at: number) =>
    at -
    done
      .filter((d) => d.to <= at)
      .reduce(
        (n, d) => n + d.edit.replacement.length - d.edit.original.length,
        0,
      );
  const merged = [...first];
  for (const next of second) {
    const hit = done.filter((d) => d.from < next.end && next.start < d.to);
    if (!hit.length) {
      const start = before(next.start);
      const end = start + next.original.length;
      if (draft.slice(start, end) !== next.original) return;
      merged.push({ ...next, start, end });
      continue;
    }
    if (hit.length > 1) return;
    const { edit, from, to } = hit[0]!;
    const at = merged.indexOf(edit);
    // The same place was changed twice in this round already.
    if (at < 0) return;
    const message = joinReasons(
      reasonOf(edit, support),
      reasonOf(next, support),
    );
    if (from <= next.start && next.end <= to)
      merged[at] = {
        ...edit,
        replacement:
          edit.replacement.slice(0, next.start - from) +
          next.replacement +
          edit.replacement.slice(next.end - from),
        message,
        explained: true,
      };
    else if (next.start <= from && to <= next.end) {
      const start = before(next.start);
      const end = before(next.end);
      merged[at] = {
        ...next,
        start,
        end,
        original: draft.slice(start, end),
        message,
        explained: true,
      };
    } else return;
  }
  merged.sort((a, b) => a.start - b.start);
  return merged.every((e, i) => !i || merged[i - 1]!.end <= e.start)
    ? merged.filter((e) => e.replacement !== e.original)
    : undefined;
}
function reviewInRounds(
  draft: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  start: Round,
  words: readonly string[],
) {
  let { edits, text, rest } = start;
  for (let round = 0; round < 3; round++) {
    const applied: Explained[] = [];
    const open: { round?: Round } = {};
    const next = reviewRules(
      text,
      language,
      support,
      rest.revisions,
      rest.grammar,
      applied,
      open,
      words,
    );
    if (!next && !open.round) return null;
    const merged = addRound(
      draft,
      edits,
      next ? applied : open.round!.edits,
      support,
    );
    if (!merged?.length) return null;
    // Show it only when the finished sentence is quiet as a whole.
    if (next)
      return reviewRules(
        draft,
        language,
        support,
        merged,
        [],
        undefined,
        undefined,
        words,
      );
    edits = merged;
    ({ text, rest } = open.round!);
  }
  return null;
}

// The findings of all rules, without those that depend on an open word.
function issuesIn(
  text: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  open: readonly string[],
): DraftIssues {
  const found = draftIssues(text, language, support);
  if (!open.length) return found;
  const free = (issue: WritingIssue) => !besideOpen(open, text, issue);
  return {
    grammar: found.grammar.filter(free),
    revisions: found.revisions.filter(free),
  };
}
// A confirmed comma may expose agreement or the final verb within a
// dependent clause. Never feed an arbitrary rewrite back into the rules.
// Only comma insertions can form this one temporary parse of the draft.
function ruleHints(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  words: readonly string[] = [],
) {
  const { grammar, revisions } = issuesIn(response, language, support, words);
  // The tense beside a finished time is the learner's decision.
  const issues = grammar.filter(
    (issue) =>
      !misreads(response, language, issue) &&
      (language !== "en" || !guessesPresent(response, issue)),
  );
  // One checker quotes the entire German clause, the other only the
  // verb and complement. Prefer the smaller offset when BOTH render the
  // very same clause; this leaves the conjunction free to receive a comma.
  // Any disagreement or unrelated overlap still goes to conflict review.
  const independent =
    language === "de"
      ? issues.filter(
          (issue) =>
            issue.ruleId !== "DE_SUBORDINATE_FINAL" ||
            !revisions.some(
              (move) =>
                move.ruleId === "dependentFinite" &&
                move.start > issue.start &&
                move.end === issue.end &&
                response.slice(move.start, move.end) === move.original &&
                response.slice(issue.start, issue.end) === issue.original &&
                response.slice(issue.start, move.start) + move.replacement ===
                  issue.replacement,
            ),
        )
      : issues;
  const open: { round?: Round } = {};
  const direct =
    reviewRules(
      response,
      language,
      support,
      revisions,
      independent,
      undefined,
      open,
      words,
    ) ??
    (open.round &&
      reviewInRounds(response, language, support, open.round, words)) ??
    null;
  if (
    direct ||
    language !== "de" ||
    response.length > 2400 ||
    revisions.length + issues.length > 18
  )
    return direct;
  const commas = new Map<number, WritingIssue>(),
    other: WritingIssue[] = [];
  for (const point of [...independent, ...revisions]) {
    const { original, replacement, start, end } = point,
      where = replacement.indexOf(",");
    if (
      where < 0 ||
      replacement.slice(0, where) + replacement.slice(where + 1) !== original
    ) {
      other.push(point);
      continue;
    }
    const at = start + where;
    if (
      start < 0 ||
      response.slice(start, end) !== original ||
      !/\p{L}$/u.test(response.slice(0, at)) ||
      !/^ +\p{L}/u.test(response.slice(at))
    )
      return null;
    // A preceding verb and a following subject can quote the same insertion.
    if (!commas.has(at)) commas.set(at, point);
  }
  if (!commas.size || commas.size > 5) return null;
  let punctuated = response;
  const positions = [...commas.keys()].sort((a, b) => a - b);
  for (const at of positions.slice().reverse())
    punctuated = punctuated.slice(0, at) + "," + punctuated.slice(at);
  const applied: WritingIssue[] = [];
  const again = issuesIn(punctuated, language, support, words);
  const next = reviewRules(
    punctuated,
    language,
    support,
    again.revisions,
    again.grammar,
    applied,
    undefined,
    words,
  );
  if (!next || next.points.length + commas.size > 8) return null;
  // Preserve original non-punctuation diagnoses at their source offsets.
  // Do not drop a conflicting reading just because a boundary changed.
  const shifted = (pos: number) =>
    pos + positions.filter((p) => p <= pos).length;
  if (
    other.some(
      (i) =>
        !applied.some(
          (j) =>
            j.start === shifted(i.start) &&
            i.original === j.original &&
            i.replacement === j.replacement,
        ),
    )
  )
    return null;
  if (
    !preservesWritingFacts(response, next.correction, language) ||
    !compatibleGrammarEdit(response, next.correction, language)
  )
    return null;
  // Anchor each comma to a surviving word. For example, when ist becomes
  // sind, the correction table must not teach a second variant ending in ist.
  const extra: CorrectionPoint[] = [];
  for (const [index, at] of positions.entries()) {
    const point = commas.get(at)!;
    const pos = at + index;
    if (applied.some((j) => j.start < pos && j.end > pos)) return null;
    const mark = applied
      .filter((j) => j.end <= pos)
      .reduce((n, j) => n + j.replacement.length - j.original.length, pos);
    const evidence = commaEvidence(response, at, next.correction, mark);
    if (!evidence) return null;
    extra.push({
      category: { fa: "نشانه‌گذاری", de: "Kommasetzung", en: "Punctuation" }[
        support
      ],
      ...evidence,
      explanation: otherLanguageNote(point, support) ?? point.message,
    });
  }
  return { ...next, points: [...next.points, ...extra] };
}

function reviewRules(
  response: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
  revisions: Explained[],
  grammar: Explained[],
  applied?: Explained[],
  // Filled when the corrected text still has an open place.
  open?: { round?: Round },
  words: readonly string[] = [],
) {
  // Prefer the clause reading of "das mann" over noun capitalization
  // only at the same token. Keep the existing graded checks unchanged.
  // A complete location fixes the dative article and adjective together.
  // Ignore only a competing adjective edit inside the same verified span.
  const locations = revisions.filter((issue) => issue.ruleId === "dePlace");
  // A governed phrase can contain several smaller noun edits. Prefer its
  // contextual explanation only when the token at this exact position
  // would be replaced in exactly the same way. Conflicts still abstain.
  const cases = revisions.filter(
    // At an identical span and replacement, teach the dative governed
    // by bei instead of a generic determiner hint. Distinct edits stay.
    (issue) =>
      issue.ruleId === "deMitPlural" ||
      issue.ruleId === "deFuer" ||
      issue.ruleId === "dePersonDative",
  );
  const coveredWord = (issue: WritingIssue) =>
    /^(?:draftNoun\.(?:article|adjective|plural))$/u.test(issue.ruleId) &&
    cases.some((phrase) => {
      if (issue.start < phrase.start || issue.end > phrase.end) return false;
      const tokens = [...phrase.original.matchAll(/\S+/gu)];
      const index = tokens.findIndex(
        (word) =>
          word.index === issue.start - phrase.start &&
          word[0] === issue.original,
      );
      return (
        index >= 0 && phrase.replacement.split(" ")[index] === issue.replacement
      );
    });
  const genericSubjects = new Set(
    revisions
      .filter((issue) => issue.ruleId === "genericSubject")
      .map((issue) => issue.start),
  );
  const issues = combineVerbMoves(
    // The calling pass has already collected both sources against this exact view.
    [...grammar, ...revisions]
      // Preserve competing analyses wherever the phrase cannot confirm them.
      .filter((issue) => !coveredWord(issue))
      .filter(
        (issue) =>
          issue.ruleId !== "draftNoun.adjective" ||
          !locations.some(
            (place) => issue.start >= place.start && issue.end <= place.end,
          ),
      )
      .filter(
        (issue) =>
          !genericSubjects.has(issue.start) ||
          issue.original !== "mann" ||
          issue.replacement !== "Mann",
      )
      .filter((issue) => !possibleLaterRecipient(response, issue))
      .sort((a, b) => a.start - b.start || b.end - a.end),
    support,
  );
  if (!issues.length) return null;
  let cursor = 0;
  let correction = "";
  const points: CorrectionPoint[] = [];
  // Retain original positions until all adjacent changes are present.
  const spaces: { row: number; at: number; mark: number }[] = [];
  let previous: (typeof issues)[number] | undefined;
  const made: Explained[] = [];
  for (const issue of issues) {
    const { start, end, replacement, original, ruleId } = issue;
    // A phrase and its verb may describe the same change. A comma can
    // also be anchored to either of two touching spans. Compare the
    // complete result on their union before counting a second edit.
    if (previous && start <= cursor) {
      const limit = Math.max(cursor, end);
      if (
        previous.replacement + response.slice(cursor, limit) ===
        response.slice(previous.start, start) +
          replacement +
          response.slice(end, limit)
      )
        continue;
    }
    previous = issue;
    if (
      start < cursor ||
      points.length >= 6 ||
      end <= start ||
      response.slice(start, end) !== original ||
      !replacement ||
      (ruleId === "EN_UNCOUNTABLE" && /^(?:many|few)$/iu.test(original))
    )
      return null;
    // Retain original offsets only while the punctuation pass is assembling its rows.
    applied?.push(issue);
    made.push(issue);
    if (!original.trim() && replacement === "," + original)
      spaces.push({
        row: points.length,
        at: start,
        mark: correction.length + start - cursor,
      });
    correction += response.slice(cursor, start) + replacement;
    cursor = end;
    // Narrative present and conversational V2 after "weil"/"obwohl" can
    // be intentional. Present the written alternative as register guidance.
    const style =
      // Colloquial weil with verb-second is a register issue in a draft.
      ruleId === "deReason" ||
      ruleId === "essay.transition" ||
      ruleId === "finishedReport" ||
      (ruleId === "writtenCopula" &&
        /(?:^|, )(?:weil|obwohl) [^,;.!?\n]{1,65}$/iu.test(
          response.slice(0, start),
        ));
    points.push({
      original,
      corrected: replacement,
      ...(style ? { kind: "style" as const } : {}),
      category: style
        ? { fa: "سبک نوشتاری", de: "Schreibstil", en: "Writing style" }[support]
        : // "was a child" and "was a child,": no word is wrong, only a mark.
          original.replace(/[,.;:?!]/gu, "").trim() ===
            replacement.replace(/[,.;:?!]/gu, "").trim()
          ? { fa: "نشانه‌گذاری", de: "Zeichensetzung", en: "Punctuation" }[
              support
            ]
          : support === "fa"
            ? "دستور و نگارش"
            : support === "de"
              ? "Grammatik und Schreibung"
              : "Grammar and spelling",
      explanation: reasonOf(issue, support),
    });
  }
  correction += response.slice(cursor);
  // This is a display transformation only. Downstream overlap checks
  // still use the real edits and the unmodified source offsets.
  for (const { row, at, mark } of spaces) {
    const evidence = commaEvidence(response, at, correction, mark);
    if (!evidence) return null;
    points[row] = {
      ...points[row]!,
      ...evidence,
      category: { fa: "نشانه‌گذاری", de: "Kommasetzung", en: "Punctuation" }[
        support
      ],
    };
  }
  // If one edit exposes another conflict, abstain instead of showing an
  // inconsistent replacement. This second check never certifies a sentence.
  if (correction === response) return null;
  const rest = issuesIn(correction, language, support, words);
  if (rest.grammar.length || rest.revisions.length) {
    if (open) open.round = { edits: made, text: correction, rest };
    return null;
  }
  return {
    correction,
    points,
    example: examples[issues[0]!.ruleId],
    ...phrasePractice(issues, support),
    // Match the introductory explanation even if a later phrase has help.
    ...firstRulePractice(issues[0]!, support),
    // Supply a new example and a related task without rewriting the draft.
    ...advancedPractice(issues, support),
    model: false,
  };
}
