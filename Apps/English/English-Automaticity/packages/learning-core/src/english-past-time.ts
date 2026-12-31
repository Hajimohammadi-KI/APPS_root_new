import { englishReading, irregularVerb } from "./english-verb-table";
import type { WritingIssue } from "./writing-rules";

// "He walk home yesterday", "Last week my brother lose his keys": one finished
// time and one verb in the present. The time decides the tense, so the past is
// the only reading. Every sentence with a second clause stays untouched.
type Support = "fa" | "de" | "en";
const day =
  "(?:week|month|year|weekend|night|summer|winter|spring|autumn|monday|tuesday|wednesday|thursday|friday|saturday|sunday)";
const time =
  "(?:yesterday(?: (?:morning|afternoon|evening))?|last " +
  day +
  "|(?:a|an|one|two|three|four|five|six|ten|\\d+) (?:minute|hour|day|week|month|year)s? ago)";
const subject =
  "(?:i|you|he|she|it|we|they|(?:my|your|his|her|our|their|the) (?:brother|sister|mother|father|friend|friends|parents|son|daughter|teacher|boss|uncle|aunt|cousin|wife|husband|children|neighbour|neighbours|family|team|dog|cat))";
const opening = new RegExp(
  "^(" + time + "),? (" + subject + ") (\\p{Ll}+)(?![\\p{L}'’])(.*)$",
  "iu",
);
const closing = new RegExp(
  "^(" + subject + ") (\\p{Ll}+)(?![\\p{L}'’])(.*?) (" + time + ")$",
  "iu",
);
// Ein abgeschlossener Lebensabschnitt und ein eindeutig punktuelles Ereignis
// im when-Satz bezeichnen dieselbe Vergangenheit. Keine allgemeine
// Zeitangleichung in Nebensätzen (z. B. bei wiederkehrenden Ereignissen).
const lifeEventPattern = new RegExp(
  "^(?:I|you|he|she|we|they) (?:was|were) (?:a )?(?:child|baby|teenager|young) when " +
    subject +
    " (die|arrive|leave|move|retire|start|finish|graduate)(?: [a-z ]{1,35})?$",
  "diu",
);
const habit =
  /\b(?:every|usually|always|often|never|normally|sometimes|now|today|tomorrow|still|nowadays|these days|since|until|than|from)\b/iu;
const another =
  /\b(?:that|if|when|while|because|who|which|what|where|why|how|whether|i|you|he|she|we|they)\b/iu;
// I remember last summer, I miss yesterday: here the time is the object.
const holds =
  /^(?:remember|miss|love|like|hate|know|want|need|think|believe|regret|hope|prefer|mean|say|tell|suppose|guess|enjoy)$/u;

// Only allow short complements that cannot contain another time or clause.
// In "I have visited the museum that opened last month" the time dates
// the opening. "I have been here since yesterday" is still ongoing.
const place =
  /^(?:\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?|the (?:museum|park|city|office|library|hospital|cinema|station|beach|zoo|airport|theatre|theater|hotel|market|school))$/u;
function completedPerfect(who: string, aux: string, rest: string) {
  const m = /^ (been|gone|visited|worked) (.+)$/u.exec(rest);
  if (!m || /\b(?:family|team)$/iu.test(who)) return;
  const plural =
    /^(?:you|they|we)$|\b(?:friends|parents|children|neighbours)$/iu.test(who);
  if (aux !== (plural || /^i$/iu.test(who) ? "have" : "has")) return;
  const complement = m[2]!;
  const atPlace = /^(?:in|at) (.+)$/u.exec(complement);
  const location =
    /^(?:here|there|abroad|at (?:home|school|work|university))$/u.test(
      complement,
    ) ||
    (atPlace && place.test(atPlace[1]!));
  switch (m[1]) {
    case "been":
      if (
        location ||
        /^(?:ill|sick|tired|busy|away|absent|late|happy|sad)$/u.test(complement)
      )
        return plural ? "were" : "was";
      break;
    case "gone":
      if (
        /^(?:home|there|abroad|back|away|to (?:work|school|bed))$/u.test(
          complement,
        ) ||
        (complement.startsWith("to ") && place.test(complement.slice(3)))
      )
        return "went";
      break;
    case "visited":
      if (place.test(complement)) return "visited";
      break;
    case "worked":
      if (location || complement === "from home") return "worked";
      break;
  }
}

const everyday =
  /^(?:walk|watch|play|work|visit|call|arrive|welcome|die|finish|cook|clean|dance|study|stay|talk|listen|ask|help|open|close|start|stop|wait|wash|travel|move|want|need|like|love|live|try|use|look|learn|answer|order|paint|rain|snow|smile|laugh|cry|jump|climb|invite|turn|plan|shop|drop|enjoy|decide|happen|change|miss|kiss|marry|borrow|carry|collect|deliver|download|fix|join|kick|park|phone|pick|practise|practice|prepare|push|pull|rent|repair|save|share|shout|thank|touch|worry|type|bake|celebrate|chat|check|count|cross|cycle|end|fail|fill|follow|hate|hope|hurry|jog|knock|land|last|lock|notice|pack|pass|post|print|promise|receive|relax|remember|rest|return|sail|seem|ski|smoke|sound|switch|taste|train|wish)$/u;
function pastOf(verb: string) {
  // learned and learnt are both standard. The regular form is easier.
  const both = /^(?:learn|burn|dream|spell|smell|spill|spoil|leap)$/u.test(
    verb,
  );
  const strong = both ? undefined : irregularVerb(verb)?.past;
  if (strong) return strong;
  if (/e$/u.test(verb)) return verb + "d";
  if (/[^aeiou]y$/u.test(verb)) return verb.slice(0, -1) + "ied";
  return /^(?:stop|plan|shop|drop|chat|jog|rob|rub|slip|step|trip|clap|hug|grab|knit|pat|tap|wrap|prefer|admit|permit|travel)$/u.test(
    verb,
  )
    ? verb + verb.at(-1)! + "ed"
    : verb + "ed";
}
const reason = {
  en: (t: string) => `${t} is a finished time, so the verb stands in the past.`,
  de: (t: string) =>
    `${t} ist ein abgeschlossener Zeitpunkt. Deshalb steht das Verb in der Vergangenheit.`,
  fa: (t: string) => `${t} زمانی تمام‌شده است؛ پس فعل به شکل گذشته می‌آید.`,
};

// A few closed multi-clause constructions provide independent tense evidence.
// Restrict edits to identifiable finite slots and do not infer tense from an
// arbitrary neighbouring past event.
function linkedPast(
  sentence: string,
  offset: number,
  support: Support,
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const offer = (
    m: RegExpExecArray,
    group: number,
    replacement: string,
    ruleId: string,
  ) => {
    const original = m[group];
    const span = m.indices?.[group];
    if (!span || !original || replacement === original) return;
    issues.push({
      start: offset + span[0],
      end: offset + span[1],
      original,
      replacement,
      ruleId,
      message:
        support === "de"
          ? "Verbform und Satzbau an die Zeitangabe und den Satzanschluss anpassen."
          : support === "fa"
            ? "صورت فعل باید با زمان یا ساختار جمله هماهنگ باشد."
            : "Match the verb form to the tense or clause structure.",
    });
  };
  const base = (v: string) => {
    const r = englishReading(v);
    return r?.forms.has("base") &&
      !r.forms.has("past") &&
      (irregularVerb(r.verb) ||
        everyday.test(r.verb) ||
        /^(?:reject|refuse|reach|support|contain|complete|approve|submit)$/u.test(
          r.verb,
        ))
      ? r.verb
      : undefined;
  };
  const pastOffer = (m: RegExpExecArray, group: number) => {
    const v = base(m[group]!);
    if (v) offer(m, group, pastOf(v), "linkedPastTime");
  };
  const lifeEvent = lifeEventPattern.exec(sentence);
  if (
    lifeEvent &&
    !habit.test(sentence) &&
    !another.test(sentence.slice(lifeEvent.indices![1]![1]))
  ) {
    const v = lifeEvent[1]!.toLowerCase();
    offer(lifeEvent, 1, pastOf(v), "linkedPastTime");
  }
  // Although introduces a past state; the explicit date modifies the simple
  // main event. A contrast marker may still be awaiting removal.
  const although =
    /^(?:Although|Even though) [a-z ]{1,40}\b(?:was|were) [a-z ]{1,30}, (?:but )?(?:I|we|you|he|she|they|it) ([a-z]+) ([a-z ]{1,45}) (?:yesterday|last (?:week|month|year|night))$/du.exec(
      sentence,
    );
  if (
    although &&
    !another.test(although[2]!) &&
    /^(?:to |the |a |an |home\b|out\b)/u.test(although[2]!)
  )
    pastOffer(although, 1);
  // A fronted negative correlative requires inversion when the second arm
  // explicitly repeats the same subject, not when it contrasts two subjects.
  const notOnly =
    /^Not only ((?:the|my|our|their|his|her) (?:[a-z]+ )??[a-z]+|I|we|he|she|they) ([a-z]+) ([a-z ]{1,60}), but (I|we|he|she|they|it) also ([a-z]+) (?:to |the |a |an |[a-z]+ )[a-z ]+$/du.exec(
      sentence,
    );
  if (
    notOnly &&
    (notOnly[1]!.toLowerCase() === notOnly[4]!.toLowerCase() ||
      (/^(?:the|our|my|their) (?:committee|team|board|group|company|organisation|organization|department|council)$/u.test(
        notOnly[1]!,
      ) &&
        notOnly[4] === "it")) &&
    !another.test(notOnly[3]!)
  ) {
    const verb = englishReading(notOnly[2]!);
    if (
      verb?.forms.has("past") &&
      !verb.forms.has("base") &&
      /^(?:reject|accept|approve|decline|dismiss|refuse|announce|cancel|finish|complete|submit|start|stop|agree|decide|present|recommend|choose|review)$/u.test(
        verb.verb,
      )
    ) {
      const start = notOnly.indices![1]![0],
        end = notOnly.indices![2]![1],
        original = sentence.slice(start, end);
      issues.push({
        start: offset + start,
        end: offset + end,
        original,
        replacement: `did ${notOnly[1]} ${verb.verb}`,
        ruleId: "negativeCorrelativeInversion",
        message:
          "After sentence-initial not only, invert the auxiliary and subject.",
      });
      pastOffer(notOnly, 5);
    }
  }
  // Uncountable subject, bounded reduced passive, and shared coordinated
  // predicate; do not infer the agreement from the agent in the by-phrase.
  const mass =
    /^(?:The )?(?:evidence|information|research|equipment|advice|furniture) (?:presented|provided|submitted|collected|supplied|given|prepared) by (?:the |our |my |their )?(?:two |three |several |many )?[a-z]+s (was|were) (?:inconsistent|insufficient|unreliable|incomplete|invalid|unavailable|damaged|incorrect|inaccurate|useful|relevant) and ([a-z]+) to [a-z]+ [a-z ]+$/diu.exec(
      sentence,
    );
  if (mass) {
    offer(mass, 1, "was", "massSubjectAgreement");
    pastOffer(mass, 2);
  }
  // For neither/nor with unlike numbers, a clearly plural proximal noun
  // governs agreement; an explicit dated when-clause supplies past tense.
  const neither =
    /^Neither (?:the|my|our|their) [a-z]+ nor (?:the|my|our|their) (reports|documents|files|records|results|letters|students|members|participants|employees|applications|forms|witnesses|proposals|answers|tickets|books|notes) (was|were) (?:available|ready|present|accessible|complete|valid|prepared) when (?:the|my|our|their) [a-z]+ ([a-z]+) (?:yesterday|last (?:week|month|year|night))$/du.exec(
      sentence,
    );
  if (neither) {
    offer(neither, 2, "were", "nearestCorrelativeAgreement");
    pastOffer(neither, 3);
  }
  // No sooner had ... than ... is an explicit sequence of two past events.
  const sooner =
    /^No sooner had (?:I|we|you|he|she|they|it) ([a-z]+) ([a-z ]{1,50}) than (?:I|we|you|he|she|they|it|(?:the|my|our|their) (?:[a-z]+ )?[a-z]+) ([a-z]+)(?: [a-z ]{1,50})?$/du.exec(
      sentence,
    );
  if (sooner && !another.test(sooner[2]!)) {
    const v = base(sooner[1]!);
    if (v)
      offer(
        sooner,
        1,
        irregularVerb(v)?.participle ?? pastOf(v),
        "pastPerfectParticiple",
      );
    pastOffer(sooner, 3);
  }
  return issues;
}
export function englishPastTime(text: string, support: Support) {
  const found: WritingIssue[] = [];
  if (text.length > 2400) return found;
  for (const m of text.matchAll(/[^.!?\n\r]+(?![^.!?\n\r]*\?)/gu)) {
    const sentence = m[0].trim();
    const at = m.index + m[0].indexOf(sentence);
    found.push(...linkedPast(sentence, at, support));
    const first = opening.exec(sentence);
    const last = first ? null : closing.exec(sentence);
    if (!first && !last) continue;
    const [when, who, verb, rest] = first
      ? [first[1]!, first[2]!, first[3]!, first[4]!]
      : [last![4]!, last![1]!, last![2]!, last![3]!];
    const start =
      at +
      (first
        ? sentence.indexOf(who, when.length) + who.length + 1
        : who.length + 1);
    if (verb === "have" || verb === "has") {
      const replacement = completedPerfect(who, verb, rest);
      if (replacement) {
        const original = verb + rest.slice(0, rest.indexOf(" ", 1));
        found.push({
          start,
          end: start + original.length,
          original,
          replacement,
          ruleId: "finishedTime",
          message: reason[support](when[0]!.toUpperCase() + when.slice(1)),
        });
      }
      continue;
    }
    if (habit.test(rest) || another.test(rest)) continue;
    const reading = englishReading(verb);
    if (!reading || reading.forms.has("past")) continue;
    if (!reading.forms.has("base") && !reading.forms.has("present")) continue;
    const base = reading.verb;
    if (/^(?:be|have|do|can|will|may|shall|must|get)$/u.test(base)) continue;
    if (last && holds.test(base)) continue;
    // "Yesterday I analyze the data" may be a deliberate report in the
    // present. That gets a remark about style elsewhere.
    if (!irregularVerb(base) && !everyday.test(base)) continue;
    // "I use the method developed last week": the time goes with developed.
    if (
      (rest.match(/[a-z]+/gu) ?? []).some((w) => {
        const forms = englishReading(w)?.forms;
        return !!forms && (forms.has("past") || forms.has("participle"));
      })
    )
      continue;
    const replacement = pastOf(base);
    if (replacement === verb) continue;
    found.push({
      start,
      end: start + verb.length,
      original: verb,
      replacement,
      ruleId: "finishedTime",
      message: reason[support](when[0]!.toUpperCase() + when.slice(1)),
    });
  }
  return found;
}
