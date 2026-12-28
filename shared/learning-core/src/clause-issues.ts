import { englishReading } from "./english-verb-table";
import { guessesPresent, misreads } from "./general-sentence-rules";
import { germanVerbForms } from "./german-verb-table";
import { joinedClauses } from "./joined-clauses";
import { revisionIssues } from "./revision-patterns";
import { sharedPredicates, type SharedPredicate } from "./shared-subject";
import { writingIssues, type WritingIssue } from "./writing-rules";
// Check noun and clause roles once all competing revisions are visible.
import { contextualIssues } from "./contextual-issues";

export interface DraftIssues {
  readonly grammar: WritingIssue[];
  readonly revisions: WritingIssue[];
}
const words = (s: string) => s.match(/[\p{L}\p{M}]+(?:['’][\p{L}]+)?/gu) ?? [];
const sameSubject = {
  fa: "هر دو فعل یک فاعل دارند. فعل دوم هم باید با شخص و شمار همان فاعل هماهنگ باشد.",
  en: "Both verbs share one subject. The second verb must match its person and number too.",
  de: "Beide Verben haben dasselbe Subjekt. Auch das zweite Verb richtet sich nach dessen Person und Zahl.",
};
const sameLetters = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();

/** "der Buch" inside a sentence was read as "Der Buch" at the start of one. */
function asInside(raw: string, replacement: string) {
  const first = words(replacement)[0];
  if (!first || first === "I" || first.startsWith("I'")) return replacement;
  const own = words(raw).find((w) => sameLetters(w, first));
  const target = own ?? first[0]!.toLowerCase() + first.slice(1);
  return replacement.replace(first, target);
}
// "I was at home and my sister have a cold": has or had? A present form is no
// safe correction beside a story in the past.
function tenseIsOpen(
  language: "en" | "de",
  others: string,
  issue: WritingIssue,
) {
  if (!/^\p{Ll}+$/u.test(issue.original)) return false;
  const all = words(others);
  if (language === "en")
    return (
      /^(?:is|are|am|has|have|does|do|\p{Ll}+s|\p{Ll}+)$/u.test(
        issue.replacement,
      ) &&
      !/^(?:was|were|had|did)$/u.test(issue.replacement) &&
      // "and you is early": is already names the present. Only a base form
      // such as have or go leaves the tense open.
      !!englishReading(issue.original)?.forms.has("base") &&
      !!englishReading(issue.replacement) &&
      !englishReading(issue.replacement)!.forms.has("past") &&
      all.some((w, i) => {
        const forms = englishReading(w)?.forms;
        return (
          !!forms?.has("past") &&
          !forms.has("base") &&
          !forms.has("present") &&
          // have got, is called: a participle tells no story.
          !(
            forms.has("participle") &&
            all
              .slice(Math.max(0, i - 2), i)
              .some((h) =>
                /^(?:have|has|am|is|are|be|been|haven['’]t|hasn['’]t|isn['’]t|aren['’]t)$/iu.test(
                  h,
                ),
              )
          )
        );
      })
    );
  return (
    /n$/u.test(issue.original) &&
    germanVerbForms(issue.original).some((r) => r[1] === "infinitive") &&
    all.some((w) => {
      const forms = germanVerbForms(w);
      return (
        /^\p{Ll}/u.test(w) &&
        forms.some((r) => r[1] === "past") &&
        !forms.some((r) => r[1] === "present" || r[1] === "participle")
      );
    })
  );
}

const timeInFront =
  /^(?:today|tomorrow|tonight|now|then|sometimes|usually|every (?:day|week|month|year|morning|evening|night|summer|winter|weekend)|on (?:mon|tues|wednes|thurs|fri|satur|sun)days?|at (?:the weekend|weekends|night|noon)|in the (?:morning|evening|afternoon|summer|winter)|next (?:week|month|year|summer|weekend)),? (?=(?:i|you|he|she|it|we|they|(?:my|your|his|her|our|their|the) \p{Ll}+) )/iu;

/**
 * Both rule sets for the whole draft and, once more, for each independent half
 * of a sentence. What the whole draft already explains is not repeated.
 */
export function draftIssues(
  text: string,
  language: "en" | "de",
  support: "fa" | "en" | "de",
): DraftIssues {
  const grammar = writingIssues(text, language);
  const revisions = revisionIssues(text, language, support);
  if (text.length > 2400) return { grammar, revisions };
  const known = [...grammar, ...revisions];
  const add = (list: WritingIssue[], found: WritingIssue) => {
    if (known.some((i) => i.start < found.end && found.start < i.end)) return;
    if (
      misreads(text, language, found) ||
      (language === "en" && guessesPresent(text, found))
    )
      return;
    list.push(found);
  };
  for (const m of text.matchAll(/[^.!?\n\r]+[.!?]?/gu)) {
    const sentence = m[0].trimStart();
    if (/\?$/u.test(sentence) || !/^\p{Lu}/u.test(sentence)) continue;
    const at = m.index + m[0].length - sentence.length;
    const parts: (Partial<SharedPredicate> & {
      start: number;
      end: number;
      only?: string;
    })[] = [
      ...(joinedClauses(sentence, language) ?? []),
      ...sharedPredicates(sentence, language),
    ];
    // "My sister play tennis and sing": what stands before and is a whole
    // sentence too, once the second verb is known to share its subject.
    const extra: typeof parts = parts.flatMap((p) =>
      p.first ? [p.first] : [],
    );
    // "Yesterday we were at home and we watch a film": the time of the first
    // half also holds for the second one.
    const time =
      language === "en"
        ? /^(?:Yesterday|Last (?:week|month|year|night|weekend))\b/u.exec(
            sentence,
          )?.[0]
        : undefined;
    if (time)
      for (const part of [
        ...parts.filter((p) => !p.subject),
        ...sharedPredicates(sentence, language, true),
      ])
        if (part.start > 0)
          extra.push({
            start: part.start,
            end: part.end,
            subject: [time, part.subject].filter(Boolean).join(" "),
            only: "finishedTime",
          });
    // "…, wo ist der Bahnhof und wann fährt der Zug": two questions, one frame.
    const asked =
      language === "de"
        ? /^[^,]+, (?:wo|wann|wie|warum|was|wer|woher|wohin|wie viel|wie lange) [^,]+?(?= und (?:wo|wann|wie|warum|was|wer|woher|wohin)\b)/u.exec(
            sentence,
          )
        : null;
    if (asked) extra.push({ start: 0, end: asked[0].length });
    parts.push(...extra);
    // "Tomorrow we can to meet": a time in front changes nothing behind it.
    if (language === "en")
      for (const part of [
        { start: 0, end: sentence.replace(/[.!]$/u, "").length },
        ...parts.filter((p) => !p.subject && !p.only),
      ]) {
        const front = timeInFront.exec(
          sentence.slice(part.start, part.end),
        )?.[0];
        if (front)
          parts.push({ start: part.start + front.length, end: part.end });
      }
    for (const half of parts) {
      const raw = sentence.slice(half.start, half.end);
      // The second verb is read with the subject of the first one.
      const lead = half.subject ? half.subject + " " : "";
      const whole = lead + raw;
      const alone = whole[0]!.toUpperCase() + whole.slice(1) + ".";
      const others =
        sentence.slice(0, half.start) + " " + sentence.slice(half.end);
      if (half.verb)
        add(revisions, {
          start: at + half.verb.at,
          end: at + half.verb.at + half.verb.from.length,
          original: half.verb.from,
          replacement: half.verb.to,
          ruleId: "finiteAgreement",
          message: sameSubject[support],
        });
      for (const [list, issues] of [
        [grammar, writingIssues(alone, language)],
        [revisions, revisionIssues(alone, language, support)],
      ] as const)
        for (const read of issues) {
          const issue = {
            ...read,
            start: read.start - lead.length,
            end: read.end - lead.length,
          };
          if (
            (half.only && !issue.ruleId.endsWith(half.only)) ||
            // This reason names a pronoun that is not in the sentence.
            (half.settled && issue.ruleId === "DE_PERSON") ||
            issue.start < 0 ||
            issue.end > raw.length ||
            issue.end <= issue.start
          )
            continue;
          const start = at + half.start + issue.start;
          const original = raw.slice(issue.start, issue.end);
          const replacement =
            issue.start === 0 && !lead && alone[0] !== raw[0]
              ? asInside(raw, issue.replacement)
              : issue.replacement;
          // A comma or full stop belongs to the whole sentence.
          const marks = (s: string) => s.replace(/[^,.;:!?]/gu, "");
          if (
            replacement === original ||
            marks(replacement) !== marks(original) ||
            tenseIsOpen(language, others, { ...issue, original, replacement })
          )
            continue;
          add(list, {
            ...issue,
            start,
            end: start + original.length,
            original,
            replacement,
          });
        }
    }
  }
  return moved(
    {
      grammar,
      revisions: contextualIssues(text, language, support, revisions),
    },
    support,
  );
}

/**
 * "Ich hat nach Hause gegangen": the person and the auxiliary are wrong in one
 * word. Three rules name three forms of it; only the one for the movement
 * already fits the subject, so keep that one and give both reasons.
 */
function moved(found: DraftIssues, support: "fa" | "en" | "de"): DraftIssues {
  // "Die Haus sind alt": with Häuser the verb is right as it stands.
  for (const noun of found.revisions.filter(
    (i) => i.ruleId === "subjectPlural",
  )) {
    const rest = (i: WritingIssue) =>
      i === noun ||
      i.start < noun.start - 8 ||
      i.start > noun.end + 1 ||
      !/^(?:finiteAgreement|DE_PERSON|subjectArticle|draftNoun\.article)$/u.test(
        i.ruleId,
      );
    found = {
      grammar: found.grammar.filter(rest),
      revisions: found.revisions.filter(rest),
    };
  }
  const known = found.revisions.filter((i) =>
    /^(?:movementPerfect|motion)$/u.test(i.ruleId),
  );
  const chosen = known[0];
  if (!chosen) {
    // "Ich hat nach Rom geflogen, …" with a longer sentence behind it: one
    // rule says haben for ich, the other one sein.
    const sein = found.grammar.find((i) => i.ruleId === "DE_PERFEKT_AUXILIARY");
    const same = [...found.grammar, ...found.revisions].filter(
      (i) => sein && i !== sein && i.start === sein.start && i.end === sein.end,
    );
    const to = seinForm[same[0]?.replacement ?? ""];
    if (
      !sein ||
      !to ||
      same.some(
        (i) =>
          i.replacement !== same[0]!.replacement ||
          !/^(?:DE_ICH_FORM|DE_PERSON|finiteAgreement)$/u.test(i.ruleId),
      )
    )
      return found;
    return {
      grammar: found.grammar.filter((i) => i !== sein && !same.includes(i)),
      revisions: [
        ...found.revisions.filter((i) => !same.includes(i)),
        {
          ...sein,
          replacement: to,
          ruleId: "movementPerfect",
          message: perfect[support] + " " + fits[support](to),
        },
      ],
    };
  }
  if (known.some((i) => i.replacement !== chosen.replacement)) return found;
  const rival = (i: WritingIssue) =>
    i.start === chosen.start &&
    i.end === chosen.end &&
    i.replacement !== chosen.replacement &&
    /^(?:DE_PERFEKT_AUXILIARY|DE_ICH_FORM|DE_PERSON|finiteAgreement)$/u.test(
      i.ruleId,
    );
  const rivals = [...found.grammar, ...found.revisions].filter(rival);
  if (!rivals.length) return found;
  const person = rivals.some((i) => i.ruleId !== "DE_PERFEKT_AUXILIARY");
  return {
    grammar: found.grammar.filter((i) => !rival(i)),
    revisions: found.revisions
      .filter((i) => !rival(i))
      .map((i) =>
        person && known.includes(i)
          ? { ...i, message: i.message + " " + fits[support](i.replacement) }
          : i,
      ),
  };
}
const seinForm: Readonly<Record<string, string>> = {
  habe: "bin",
  hast: "bist",
  hat: "ist",
  haben: "sind",
  habt: "seid",
};
const perfect = {
  fa: "این فعل در پرفکت با sein ساخته می‌شود.",
  en: "This verb forms the Perfekt with sein.",
  de: "Dieses Verb bildet das Perfekt mit sein.",
};
const fits = {
  fa: (form: string) => `شکل درست این فعل برای این فاعل ${form} است.`,
  en: (form: string) => `With this subject the form is ${form}.`,
  de: (form: string) => `Zu diesem Subjekt gehört die Form ${form}.`,
};
