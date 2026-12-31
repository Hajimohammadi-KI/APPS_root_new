// A time, place or reason can follow the same governor as a topic. Share
// evidence between the local predictor, rule path and external review so
// agreement between detectors cannot override a different grammatical role.
// Require a known topic after "für" to avoid turning the transitive form
// (jemanden für etwas interessieren) into a claim about the speaker.
export const interestTopic =
  "(?:Musik|Sport|Kunst|Architektur|Biologie|Chemie|Physik|Astronomie|Psychologie|Wirtschaft|Politik|Geschichte|Mathematik|Literatur|Sprachen|Technik|Medizin|Fotografie|Informatik|Statistik|Datenanalyse|Sprachverarbeitung|Wissensgraphen|Algorithmen|maschinelles Lernen|künstliche Intelligenz|neuronale Netze|Machine Learning|Natural Language Processing)";

const rememberSubject =
  "(?:(?:ich erinnere|erinnere ich) mich|(?:du erinnerst|erinnerst du) dich|(?:(?:sie|er|man) erinnert|erinnert (?:sie|er|man)|sie erinnern|erinnern sie) sich|(?:wir erinnern|erinnern wir) uns|(?:ihr erinnert|erinnert ihr) euch)";
const memoryObject =
  "(?:mich|dich|ihn|uns|euch|(?:den|einen|meinen|unseren|diesen) (?:Urlaub|Termin|Tag|Moment|Ausflug|Abend|Besuch|Sommer|Unfall|Kurs)|(?:die|eine|meine|unsere|diese) (?:Reise|Prüfung|Kindheit|Zeit|Geschichte|Feier)|(?:das|ein|mein|unser|dieses) (?:Konzert|Gespräch|Treffen|Erlebnis|Spiel|Fest))";

// A complete remembered object cannot be a time, place, manner or
// companion. Keep "auf der Reise", "mit uns" and "für dich" intact.
export const memoryPreposition = new RegExp(
  String.raw`^${rememberSubject}(?: (?:noch|oft|gut|gern|gerne|nicht|mehr)){0,2} (?<p>auf|über|für(?! (?:mich|dich|ihn|uns|euch)\b)|mit(?! (?:uns|euch)\b)) ${memoryObject}(?=\s*(?:$|[.!?]))`,
  "diu",
);

// "Ich erinnere mich mit den Tag" needs "an den Tag". If the preposition
// changes, no case detector should teach the dative governed by mit.
export function memoryAfterMit(before: string, tail: string) {
  if (!before.endsWith("mit ")) return false;
  const lead = before
    .split(/[.!?\n\r]/u)
    .at(-1)!
    .trimStart();
  const match = memoryPreposition.exec(lead + tail);
  return match?.indices?.groups?.p?.[1] === lead.length - 1;
}

const germanTopic = new RegExp(
  "^(?:(?:moderne|klassische|deutsche|zeitgenössische|neue) )?" +
    interestTopic +
    "$",
  "u",
);
function phraseOf(following: string) {
  return following
    .trimStart()
    .split(/[,;:!?\n]|\.(?!\d)/u, 1)[0]!
    .trimEnd();
}
export function germanInterestRole(following: string) {
  const phrase = phraseOf(following);
  if (/\bfür\b/iu.test(phrase)) return "occupied";
  if (
    /^(?:(?:den|diesen|freien|jedem|jedem zweiten|einem|langen|sonnigen|schönen)\s+){0,3}(?:Wochenenden?|Feiertagen?|(?:Mon|Diens|Donners|Frei|Sams|Sonn)tag(?:en)?|Mittwoch(?:en)?|Tagen?|Abenden?|Morgen)\b/u.test(
      phrase,
    )
  )
    return "time";
  // Only suggest a substitution when the remaining noun phrase also fits
  // the accusative. A dative modifier cannot simply be left in place.
  return germanTopic.test(phrase) ? "topic" : "unknown";
}
// An adjective does not by itself establish the role of the next phrase.
// Require positive evidence for a topic instead of trying to enumerate every
// duration, reason and circumstance in which "for" or "on" is correct.
function englishTopic(left: string, word: string, phrase: string) {
  if (left === "interested" || left === "capable") {
    // Only a bounded object or activity is actionable. A time expression
    // following a known topic (the project next year) belongs to its own span.
    if (
      left === "interested" &&
      /^(?:(?:the|a|an|this|that|your|our|my)\s+)?(?:projects?|courses?|positions?|programmes?|programs?|jobs?|offers?|opportunit(?:y|ies)|research|topic|subject|music|art|sports?|football|history|science|computer science|technology|mathematics|maths?|physics|photography|literature|languages?|English|German|programming|machine learning|linguistics|politics|economics|data science|architecture)(?=$|\s+(?:this|last|next|every|these|today|yesterday|now)\b)/iu.test(
        phrase,
      )
    )
      return true;
    // "On reading the report" can mean "when I read the report". A gerund
    // alone cannot justify changing a temporal clause into a topic.
    if (word === "on") return false;
    // Require an explicit object before suggesting an activity after "for".
    return (
      /^(?:learning|studying|speaking|reading|writing|playing|visiting|joining|buying|attending|taking|building|using|improving|working|travelling|traveling|teaching|solving|completing|developing|understanding)\s+(?:[\p{L}’-]+\s+){0,5}[\p{L}’-]+$/iu.test(
        phrase,
      ) &&
      !/\b(?:reasons?|purposes?|days?|weeks?|months?|years?|hours?|sake|behalf|terms|occasions?)\b/iu.test(
        phrase,
      )
    );
  }
  return true;
}
export function supportedComplement(
  left: string,
  word: string,
  following: string,
  lead = "",
) {
  const phrase = phraseOf(following);
  // In a direct first-person statement of present interest, these
  // activity frames name a goal. A past reaction to an event stays ambiguous.
  if (
    left === "interested" &&
    word === "on" &&
    /(?:^|[.!?]\s+)(?:I am|We are) interested\s*$/iu.test(lead) &&
    /^(?:visiting [A-Z][\p{L}’-]{2,30}|learning how to [a-z]{2,24}|learning (?:English|German|Spanish|French|Italian|Persian|Arabic|Portuguese|Japanese|Chinese|Russian|Turkish))$/u.test(
      phrase,
    )
  )
    return true;
  // A following reason belongs to a separate clause. Require a present
  // statement of interest and a named topic before separating the two.
  // Never reinterpret on hearing the news or on weekends as an interest.
  if (
    left === "interested" &&
    word === "on" &&
    /(?:^|[.!?]\s+)(?:I am|We are|I'm|I’m) (?:very |really |particularly |especially |quite )?interested\s*$/iu.test(
      lead,
    ) &&
    /^(?:learning (?:English|German|Spanish|French|Italian|Persian|Arabic|Portuguese|Japanese|Chinese|Russian|Turkish)|(?:your|this|the|our|their) (?:new |summer |online |special |training )?(?:offer|advertisement|position|job|proposal|course|programme|program|project))(?= because (?:I|we|they|my|our|it|he|she|the|this) |$)/u.test(
      phrase,
    )
  )
    return true;
  if (word !== "from") return englishTopic(left, word, phrase);
  // 'from ... to ...' and 'from that point on' locate an event in time.
  // Unknown causes, idioms and places cannot establish an object of fear/pride.
  if (left === "afraid")
    return /^(?:(?:the|an?|that|this|my|his|her|our|their|your|big|little|small|large|wild|black)\s+){0,3}(?:dogs?|cats?|spiders?|snakes?|mice|rats?|insects?|bees|heights|flying|falling|swimming|thunder|storms?|darkness|dark|water|fire|failure|mistakes|exams?|dentists?|ghosts?|monsters?|him|her|it|them|you|me|us|losing|dying|being alone|making mistakes|speaking in public)$/iu.test(
      phrase,
    );
  if (left === "proud")
    return /^(?:(?:the|my|his|her|our|your|their|this|that)\s+)?(?:son|daughter|children|wife|husband|parents|family|friend|team|work|country|progress|achievements?|success|results?|project|myself|yourself|herself|himself|themselves|ourselves|you|me|her|him|them|us|it)$/iu.test(
      phrase,
    );
  return false;
}

// A provider may cite the entire sentence instead of the preposition.
// Resolve the changed token in the original, retaining its surrounding clause.
export function protectedPreposition(
  text: string,
  start: number,
  end: number,
  replacement: string,
) {
  // Inspect every governed phrase the provider touched, including a broad
  // change with another edit before the time expression. Only compare the
  // same occurrence within this excerpt, never another matching sentence.
  const left = text.slice(Math.max(0, start - 76), start);
  const right = text.slice(end, end + 135);
  const source = left + text.slice(start, end) + right;
  const pattern =
    /\b(interessier(?:e|st|t|en)\s+(?:mich|dich|sich|uns|euch)|afraid|proud|interested|capable)\s+(an|from|for|on|of|in|für)\b/giu;
  const proposed = left + replacement + right;
  const after = [...proposed.matchAll(pattern)];
  let occurrence = 0;
  for (const match of source.matchAll(pattern)) {
    const peer = after[occurrence++];
    const governor = match[1]!.toLowerCase();
    const word = match[2]!.toLowerCase();
    const limit = match.index + match[0].length;
    const offset = limit - word.length;
    if (limit <= left.length || offset >= left.length + end - start) continue;
    if (
      peer &&
      peer[2]!.toLowerCase() === word &&
      peer[1]!.toLowerCase() === governor
    )
      continue;
    const tail = source.slice(limit, limit + 128);
    if (
      governor.startsWith("interessier") &&
      word === "an" &&
      germanInterestRole(tail) !== "topic"
    )
      return true;
    if (
      ((word === "from" && (governor === "proud" || governor === "afraid")) ||
        ((word === "on" || word === "for") &&
          (governor === "interested" || governor === "capable"))) &&
      !supportedComplement(governor, word, tail, source.slice(0, offset))
    )
      return true;
  }
  return false;
}
