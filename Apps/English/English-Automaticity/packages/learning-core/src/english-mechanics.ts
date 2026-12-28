import type { CorrectionPoint } from "./correction-feedback";
// Token positions must be shared with the second grammar pass.
import {
  mechanicsWords,
  englishEmbedded,
  englishClauseOpener,
} from "./mechanics-casing";
type Support = "fa" | "en" | "de";
const explanation = {
  // Distinguish proper names from ordinary nouns such as a python at a zoo.
  proper: {
    en: "Capitalize the name of the country or programming language.",
    fa: "نام کشور یا زبان برنامه‌نویسی را با حرف بزرگ شروع کن.",
    de: "Beginne den Namen des Landes oder der Programmiersprache mit einem Großbuchstaben.",
  },
  // Distinguish the missing verb from a capitalization issue in feedback.
  copula: {
    en: "Use is to link this singular subject to its description.",
    fa: "برای پیوند دادن فاعل مفرد به ویژگی آن از is استفاده کن.",
    de: "Verbinde dieses Subjekt im Singular mit seiner Beschreibung durch is.",
  },
  start: {
    en: "Start a written sentence with a capital letter.",
    fa: "جملهٔ انگلیسی را با حرف بزرگ شروع کن.",
    de: "Beginne den Satz mit einem Großbuchstaben.",
  },
  // Inside an unmistakable finite clause a comma need not restart a sentence.
  continuation: {
    en: "The clause continues the sentence. Start this word with a lowercase letter.",
    de: "Der Satz geht hier weiter. Schreibe dieses Wort klein.",
    fa: "این بند ادامهٔ همان جمله است. این واژه را با حرف کوچک شروع کن.",
  },
  pronoun: {
    en: "Capitalize I, including when it is part of a contraction.",
    fa: "ضمیر I را حتی در صورت کوتاه فعل با حرف بزرگ بنویس.",
    de: "Schreibe das Pronomen I auch in Kurzformen groß.",
  },
  apostrophe: {
    en: "Use an apostrophe in the short form to mark omitted letters.",
    fa: "در شکل کوتاه فعل، برای حروف حذف‌شده آپاستروف بگذار.",
    de: "In der Kurzform steht ein Apostroph für ausgelassene Buchstaben.",
  },
  question: {
    en: "End a direct question with a question mark.",
    fa: "در پایان پرسش مستقیم علامت سؤال بگذار.",
    de: "Beende eine direkte Frage mit einem Fragezeichen.",
  },
  period: {
    en: "In a written sentence, add a final period.",
    fa: "در پایان جملهٔ خبریِ نوشتاری نقطه بگذار.",
    de: "Schließe den geschriebenen Aussagesatz mit einem Punkt ab.",
  },
};
const negatives =
  /^(?:dont|doesnt|didnt|hasnt|havent|hadnt|couldnt|wouldnt|shouldnt|isnt|arent|wasnt|werent|mustnt|neednt)$/u;
const shortForms = new Map([
  ["im", "I'm"],
  ["ive", "I've"],
  ["youre", "you're"],
  ["youve", "you've"],
  ["theyve", "they've"],
  ["weve", "we've"],
  ["theyre", "they're"],
  ["youll", "you'll"],
  ["theyll", "they'll"],
  ["whats", "what's"],
  ["whos", "who's"],
  ["thats", "that's"],
  ["theres", "there's"],
  ["wheres", "where's"],
  ["hows", "how's"],
  ["hes", "he's"],
  ["shes", "she's"],
]);
const opener =
  /^(?:i|we|you|he|she|it|they|my|our|your|his|her|their|the|this|that|there|these|those|what|when|who|why|where|how|which|can|could|do|does|did|have|has|is|are|would|will|should|if|although|because|but|and|so|in|on|at|as|for|some|many|people|yes|no|hello|hi|thanks|thank|please|today|yesterday|tomorrow|actually|sometimes|usually|maybe|of|well)$/u;
const directQuestion =
  /^(?:(?:what|when|how(?: much| many| long| often| far| old)?|why|where|who|which) )?(?:(?:do|does|did|can|could|will|would|should|have|has|is|are|am|was|were)(?:n['’]t)? (?:i|you|he|she|it|we|they|this|that|there|the|your|my)\b|(?:what|who|where|how)['’]s (?:your|the|a|his|her|it|that|this)\b)/iu;
const englishCue =
  /\b(?:the|have|had|has|been|my|our|your|they|their|with|from|when|and|because|which|this|that|for|you|are|will|would|on|is|was|what|about|but|like|can|want|it|to|think|please|thanks|why|she|he|am|really|not|do|know|how|good|there|going|movies|movie|today|love|feel|english|more)\b/iu;
const upperFirst = (s: string) => s[0]!.toUpperCase() + s.slice(1);
function contraction(
  word: string,
  prior: string,
  following: string,
  sentenceStart: boolean,
) {
  const key = word.toLowerCase();
  if (word !== key && word !== upperFirst(key)) return;
  if (
    !sentenceStart &&
    word !== key &&
    !(
      /^(?:Im|Ive)$/u.test(word) &&
      /^(?:and|but|that|if|when|because|so|think|guess|know|sure)$/iu.test(
        prior,
      )
    )
  )
    return;
  if (
    /^(?:whats|hows|whos|wheres)$/u.test(key) &&
    (/^(?:of|and)\b/u.test(following) || /^(?:the|some|many)$/iu.test(prior))
  )
    return;
  if (negatives.test(key)) return key.slice(0, -1) + "'t";
  // "cant", "its", "ill", "well" and "were" also have literal readings.
  if (
    key === "cant" &&
    /^(?:i|we|you|they|he|she|it)$/iu.test(prior) &&
    /^(?:go|do|see|find|believe|remember|stand|help|understand|wait|tell|get|make|think|afford|say|come|stop|read|work|travel|sleep|watch|decide|agree|accept)\b/iu.test(
      following,
    )
  )
    return "can't";
  if (
    key === "its" &&
    (sentenceStart ||
      /^(?:and|but|because|if|when|while|that|so|think|guess|believe|know|say|said|thought|sure|hope|yes|no|maybe|now|then|well)$/iu.test(
        prior,
      )) &&
    /^(?:a (?!cappella\b)|an |the |time to \w+|not (?:a|the|my|your|our|that|easy|possible)\b|(?:very |really )?(?:good|great|hard|nice|interesting|true|funny|important|easy|possible|difficult|fine|amazing|beautiful)(?:[.!?,]|$| (?:to|for|that|when|but|because)\b))/iu.test(
      following,
    )
  )
    return "it's";
  if (
    key === "im" &&
    !/^(?:[a-z]{3,}ing|a|an|not|very|so|also|just|really|glad|in|on|from|at|here|there|sure|sorry|happy|fine|good|afraid|tired|ready|interested|excited|currently|still|going|new|busy|more|too|late|early|hungry|thirsty|bored|sad|angry|ill|sick|single|married|alone|proud|nervous|worried|lucky|free|able|old|young|tall|glad|pretty|quite|already|always|often|usually|back|home|okay|ok|well|better)\b/u.test(
      following,
    )
  )
    return;
  if (
    key === "ive" &&
    !/^(?:[a-z]{3,}ed|been|never|just|got|already|also|always|read|seen|heard|done|had|known|tried|met|made|gone|written|taken|ever|recently)\b/u.test(
      following,
    )
  )
    return;
  if (!following || !/^[a-z]/u.test(following)) return;
  return shortForms.get(key);
}

// A learner may omit the last letter of "is". Require a singular
// subject and an adjective with a clear complement. A following verb
// instead permits a relative clause such as "the plan i proposed".
// Leave "close to" out because writers can close a room to visitors.
function missingCopula(before: string, after: string) {
  return (
    /(?:^|[,.!?] |\b(?:that|because|while|and|but) )(?:(?:the|this|my|our|your|his|her|their|a|an) (?:[a-z]+ ){0,2}(?:internet|city|town|country|school|university|place|region|area|company|book|movie|film|device|method|system|project|course|service|market|rate|proportion|amount|price|percentage|value|figure|number|cost|result|problem|solution|idea|reason|situation|house|building|product|room|job|question|process|work)|it|he|she|this|that) $/iu.test(
      before,
    ) &&
    /^(?:(?:very|really|quite|much|far) )?(?:(?:famous|important|useful|necessary|suitable|responsible|essential|known) for|(?:higher|lower|better|worse|larger|smaller|bigger|cheaper|greater|faster|different) than|(?:different|far) from|(?:similar|equal|related) to|(?:available|popular|common) in)\b/u.test(
      after,
    )
  );
}

// This pass is for ungraded free writing only. Preserve all original
// separators and feed the restored contractions to the grammar checker.
export function englishMechanics(text: string, support: Support) {
  if (
    text.length > 650 ||
    // Do not skip the rest of the sentence for a Latin name with an accent.
    !/^[\p{Script=Latin}\p{M}0-9\s,.?!;'’-]+$/u.test(text) ||
    /\b\w+\.\w+\b|\b(?:[a-z]|Mr|Ms|Mrs|Dr|Prof|St|etc)\.\s+/iu.test(text)
  )
    return;
  const words = mechanicsWords(text);
  if (
    // "Im tired." has two words and still needs its apostrophe.
    words.length <
      (/^\s*(?:im|ive|youre|theyre|weve)\s/iu.test(text) ? 2 : 3) ||
    (!englishCue.test(text) &&
      !/\b(?:i|we|you|they|he|she|it)(?:['’](?:m|ve|d|ll|re|s))? [a-z]+/iu.test(
        text,
      ) &&
      !/\b(?:im|ive|dont|doesnt|didnt|youre|weve|couldnt|thats|theyre|hasnt|havent|isnt|arent|its|wouldnt)\b/iu.test(
        text,
      ))
  )
    return;
  let result = "",
    cursor = 0;
  const points: CorrectionPoint[] = [];
  const positions: number[] = [];
  const add = (
    original: string,
    corrected: string,
    kind: keyof typeof explanation,
  ) => {
    points.push({
      original,
      corrected,
      category: { en: "Writing", fa: "نگارش", de: "Schreibung" }[support],
      explanation: explanation[kind][support],
      ...(kind === "period" ? { kind: "style" as const } : {}),
    });
  };
  for (const [index, t] of words.entries()) {
    const word = t[0],
      start = t.index!,
      end = start + word.length;
    const next = text.slice(end).trimStart();
    const prior = words[index - 1]?.[0] ?? "";
    const earlier = text.slice(0, start);
    // Dots can trail off inside a sentence ("tired... but happy"), and a
    // quoted cry can stand in its middle ("say No! when").
    const sentenceStart =
      !earlier.trim() ||
      (/[.?!]\s+$/u.test(earlier) &&
        !/(?:\.{2,}|\. \.)\s+$/u.test(earlier) &&
        // "while watching Jeopardy! and eating": the mark is part of a name.
        !(
          /^(?:and|or|but)$/u.test(word) &&
          /\p{Ll},? \p{Lu}[\p{L}']+!\s+$/u.test(earlier)
        ) &&
        // "Oh! this made him angry": the cry belongs to the sentence.
        !/(?:^|[.?!]\s+)(?:Ah|Alas|Ha|O|Oh)!\s+$/u.test(earlier) &&
        // "Smith & Co. as an engineer": the period belongs to the short form.
        !/\b(?:Co|Ltd|Inc|Corp|Bros|Mr|Mrs|Ms|Dr|Prof|St|Mt|vs|approx|dept|e\.g|i\.e)\.\s+$/u.test(
          earlier,
        ) &&
        !/\b(?:say|says|said|shout|shouts|shouted|cry|cried)\s+\p{L}+!\s+$/u.test(
          earlier,
        ));
    if (text[start - 1] === "-" || text[end] === "-") continue;
    const expanded = contraction(word, prior, next, sentenceStart);
    // A written index can end a sentence or introduce an equation.
    // In particular a declined "i" branch must not fall through to opener.
    if (
      word === "i" &&
      (!next ||
        /^[,;.?!\d]/u.test(next) ||
        /^(?:is|equals|represents|stands|denotes)\b/u.test(next))
    )
      continue;
    const inside = englishEmbedded(word, text.slice(0, start), next);
    // Isolated prepositional and auxiliary phrases are legitimate
    // responses to short exercises. They need no sentence casing.
    const fragment =
      sentenceStart &&
      ((/^(?:on|in|for|as|at)$/u.test(word) && !/^[^.!?]+,\s/u.test(next)) ||
        (/^(?:have|has|will|would|should|can|could|are|is|do|does|did)$/u.test(
          word,
        ) &&
          !directQuestion.test(word + " " + next)));
    let replacement = expanded ?? word;
    let reason: keyof typeof explanation = expanded ? "apostrophe" : "start";
    // Resolve the missing verb before considering the pronoun. Keep
    // mathematical indices and labels out of both readings.
    if (
      (/^(?:canada|germany|france|italy|spain|iran|austria)$/u.test(word) &&
        /\b(?:live|lives|work|works|study|studies|lived|worked) in $/iu.test(
          text.slice(0, start),
        ) &&
        /^(?:[.!?,]|$)/u.test(next)) ||
      (/^(?:python|java)$/u.test(word) &&
        /\bin $/iu.test(text.slice(0, start)) &&
        /^,\s+(?:i|we|you|they) can (?:open|read|write|create|run|check) (?:a |the )?(?:file|program|script|function|list|code|variable)\b/iu.test(
          next,
        ))
    ) {
      replacement = upperFirst(word);
      reason = "proper";
    } else if (word === "i" && missingCopula(text.slice(0, start), next)) {
      replacement = "is";
      reason = "copula";
    } else if (
      /^i(?:['’](?:m|ve|d|ll))?$/u.test(word) &&
      !/^(?:is|equals|in|as|when|represents|stands|denotes|and|for|with|to|at)\b/iu.test(
        next,
      ) &&
      !/^(?:variable|letter|index|chapter|part|section|value|number|roman|appendix|named|find|calculate|compute|solve|parameter|counter)$/iu.test(
        prior,
      )
    ) {
      replacement = upperFirst(word);
      reason = "pronoun";
    } else if (inside) {
      replacement = inside;
      reason = "continuation";
    } else if (
      (sentenceStart &&
        !fragment &&
        (opener.test(word) || expanded || englishClauseOpener(word, next))) ||
      (expanded && word !== word.toLowerCase())
    )
      replacement = upperFirst(replacement);
    if (replacement === word) continue;
    result += text.slice(cursor, start) + replacement;
    cursor = end;
    positions.push(index);
    add(word, replacement, reason);
  }
  result += text.slice(cursor);
  const last =
    result
      .trimEnd()
      .split(/[.?!]\s+/u)
      .at(-1)
      ?.trim() ?? "";
  // Inverted conditionals and interrupted subordinate clauses can start
  // like questions ("Should you need help, ..."). Leave them undecided.
  const q =
    !last.includes(",") &&
    directQuestion.test(last) &&
    !/^(?:do|have|will|can) (?:your|my|the|this|that|it)\b/iu.test(last) &&
    // A polite request may end with a period: "Could you please call me."
    !/^(?:can|could|will|would) you (?:please|kindly)\b/iu.test(last) &&
    // "Which was the best day of my life." continues the sentence before it.
    !/^which (?:is|are|was|were)\b/iu.test(last) &&
    // "What can I say is ..." has a second verb: it is no question at all.
    !/^what (?:can|could|did|do|does|will|would|should|must|have|has) (?:i|you|he|she|it|we|they) (?:\w+ ){1,3}?(?:is|was|are|were)\b/iu.test(
      last,
    );
  // A period is a writing-style suggestion only with other clear changes.
  // A complete answer without a final period already counts in exercises.
  if (
    q &&
    /[A-Za-z]\.?$/u.test(last) &&
    !/^(?:what|who|which) (?:is|was) (?:the|a) \w+ (?:is|was)\b/iu.test(last)
  ) {
    result =
      result.trimEnd().replace(/\.?$/u, "?") +
      result.slice(result.trimEnd().length);
    add(
      last.match(/\S+$/u)![0],
      last.match(/\S+$/u)![0].replace(/\.?$/u, "?"),
      "question",
    );
  } else if (
    points.length &&
    /[a-z]$/u.test(last) &&
    /^(?:I|We|You|He|She|They|It|My|This|That|There|The|Yes|No|Thanks|Thank you|People|Some|Our|Many|In|On|Today|Yesterday|Actually|Sometimes|Usually|Maybe)\b/u.test(
      last,
    ) &&
    last.split(/\s+/u).length >= 3 &&
    !/\b(?:a|an|the|to|and|or|but|my|your|of|for|in|with|from|if|that|because|so|at)$/iu.test(
      last,
    )
  ) {
    const end = last.match(/\S+$/u)![0];
    add(end, end + ".", "period");
    result = result.trimEnd() + "." + result.slice(result.trimEnd().length);
  }
  if (!points.length || points.length > 6) return;
  return { text: result, points, positions, wordCount: words.length };
}
