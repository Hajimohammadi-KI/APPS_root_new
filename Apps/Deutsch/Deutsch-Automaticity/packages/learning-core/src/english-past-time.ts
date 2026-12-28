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
const habit =
  /\b(?:every|usually|always|often|never|normally|sometimes|now|today|tomorrow|still|nowadays|these days|since|until|than|from)\b/iu;
const another =
  /\b(?:that|if|when|while|because|who|which|what|where|why|how|whether|i|you|he|she|we|they)\b/iu;
// I remember last summer, I miss yesterday: here the time is the object.
const holds =
  /^(?:remember|miss|love|like|hate|know|want|need|think|believe|regret|hope|prefer|mean|say|tell|suppose|guess|enjoy)$/u;

const everyday =
  /^(?:walk|watch|play|work|visit|call|arrive|finish|cook|clean|dance|study|stay|talk|listen|ask|help|open|close|start|stop|wait|wash|travel|move|want|need|like|love|live|try|use|look|learn|answer|order|paint|rain|snow|smile|laugh|cry|jump|climb|invite|turn|plan|shop|drop|enjoy|decide|happen|change|miss|kiss|marry|borrow|carry|collect|deliver|download|fix|join|kick|park|phone|pick|practise|practice|prepare|push|pull|rent|repair|save|share|shout|thank|touch|worry|type|bake|celebrate|chat|check|count|cross|cycle|end|fail|fill|follow|hate|hope|hurry|jog|knock|land|last|lock|notice|pack|pass|post|print|promise|receive|relax|remember|rest|return|sail|seem|ski|smoke|sound|switch|taste|train|wish)$/u;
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

export function englishPastTime(text: string, support: Support) {
  const found: WritingIssue[] = [];
  if (text.length > 2400) return found;
  for (const m of text.matchAll(/[^.!?\n\r]+(?![^.!?\n\r]*\?)/gu)) {
    const sentence = m[0].trim();
    const at = m.index + m[0].indexOf(sentence);
    const first = opening.exec(sentence);
    const last = first ? null : closing.exec(sentence);
    if (!first && !last) continue;
    const [when, who, verb, rest] = first
      ? [first[1]!, first[2]!, first[3]!, first[4]!]
      : [last![4]!, last![1]!, last![2]!, last![3]!];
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
    const start =
      at +
      (first
        ? sentence.indexOf(who, when.length) + who.length + 1
        : who.length + 1);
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
