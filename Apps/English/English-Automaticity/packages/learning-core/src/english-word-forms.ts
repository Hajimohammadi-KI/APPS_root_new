import { englishReading, irregularVerb } from "./english-verb-table";
import { listedWord } from "./local-writing";
import type { WritingIssue } from "./writing-rules";

// Forms that no English text needs: buyed, childrens, every days. The word
// itself is the evidence, so the rules hold for any sentence around it. They
// are advice on a draft and never decide a score.
type Support = "en" | "de" | "fa";
type Text3 = readonly [en: string, de: string, fa: string];
const notes = {
  past: (to: string): Text3 => [
    `This verb is irregular. Its past form is ${to}.`,
    `Dieses Verb ist unregelmäßig. Die Vergangenheitsform heißt ${to}.`,
    `این فعل بی‌قاعده است و شکل گذشتهٔ آن ${to} است.`,
  ],
  participle: (to: string): Text3 => [
    `This verb is irregular. After have or be use the form ${to}.`,
    `Dieses Verb ist unregelmäßig. Nach have oder be steht die Form ${to}.`,
    `این فعل بی‌قاعده است و پس از have یا be شکل ${to} می‌آید.`,
  ],
  raised: (): Text3 => [
    "Things rise by themselves. What somebody lifts or increases is raised.",
    "Etwas steigt von selbst: rise. Was jemand hebt oder erhöht, ist raised.",
    "rise یعنی خودبه‌خود بالا رفتن. برای چیزی که کسی آن را بالا برده یا زیاد کرده raised می‌آید.",
  ],
  base: (to: string): Text3 => [
    `After do, a modal verb or to use the base form ${to}.`,
    `Nach do, einem Modalverb oder to steht die Grundform ${to}.`,
    `پس از do، فعل وجهی یا to شکل سادهٔ ${to} می‌آید.`,
  ],
  plural: (to: string): Text3 => [
    `The plural of this noun is irregular: ${to}.`,
    `Der Plural dieses Nomens ist unregelmäßig: ${to}.`,
    `جمع این اسم بی‌قاعده است: ${to}.`,
  ],
  owner: (to: string): Text3 => [
    `Before a noun the possessive form is ${to}.`,
    `Vor einem Nomen heißt die Besitzform ${to}.`,
    `پیش از اسم، شکل مالکیت ${to} است.`,
  ],
  every: (to: string): Text3 => [
    `After every the noun stays in the singular: every ${to}.`,
    `Nach every steht das Nomen im Singular: every ${to}.`,
    `پس از every اسم مفرد می‌آید: every ${to}.`,
  ],
  fast: (to: string): Text3 => [
    `The adverb is ${to}, without -ly.`,
    `Das Adverb heißt ${to}, ohne -ly.`,
    `قید این واژه ${to} است و ly- نمی‌گیرد.`,
  ],
  where: (): Text3 => [
    "Were is a form of be. A place is asked for with where.",
    "Were ist eine Form von be. Nach einem Ort fragt where.",
    "were گذشتهٔ be است؛ برای مکان where می‌آید.",
  ],
  people: (): Text3 => [
    "People is already plural. It needs no -s here.",
    "People ist schon Plural. Hier steht kein -s.",
    "people خودش جمع است و اینجا s نمی‌گیرد.",
  ],
  lot: (): Text3 => [
    "Write a lot as two words.",
    "A lot schreibt man in zwei Wörtern.",
    "a lot را جدا و در دو واژه بنویس.",
  ],
  noOne: (): Text3 => [
    "Write no one as two words, unlike nobody.",
    "No one schreibt man in zwei Wörtern, anders als nobody.",
    "no one را در دو واژه بنویس؛ nobody یک واژه است.",
  ],
  your: (): Text3 => [
    "Before a noun use your. You is the person itself.",
    "Vor einem Nomen steht your. You ist die Person selbst.",
    "پیش از اسم your می‌آید؛ you خودِ شخص است.",
  ],
  when: (): Text3 => [
    "Use when to say at what time something happened.",
    "Mit when gibst du an, zu welcher Zeit etwas geschah.",
    "برای بیان زمان یک رویداد از when استفاده کن.",
  ],
  negative: (to: string): Text3 => [
    `The short form ${to} needs an apostrophe.`,
    `Die Kurzform ${to} braucht einen Apostroph.`,
    `شکل کوتاه ${to} به آپاستروف نیاز دارد.`,
  ],
  than: (): Text3 => [
    "Use than to compare. Then is about time.",
    "Beim Vergleich steht than. Then bezieht sich auf die Zeit.",
    "برای مقایسه than می‌آید. then به زمان اشاره می‌کند.",
  ],
};

// Regular forms that are correct as well, although they are rare.
const alsoRegular =
  /^(?:costed|hanged|lighted|shined|weaved|knitted|quitted|wetted|speeded|sweated|betted|bidded|broadcasted|forecasted|learned|burned|dreamed|leaned|leaped|kneeled|spelled|smelled|spilled|spoiled|proved|sewed|sowed|showed|mowed|sawed|shaved|swelled|thrived|strived|digged|treaded|inputted|fitted|ringed|grinded|dived|pleaded|heaved|cleaved|hided|winded|founded|wounded|bounded|grounded|seeded|breaded|leaded|headed|beaded|feared|teared|shaded|cutted|layed|laded|sinned|binned|spinned)$/u;
/** teached, writed, runned: the base form of a verb that is not regular. */
function wrongPast(word: string) {
  if (!/^[a-z]{2,}ed$/u.test(word) || alsoRegular.test(word)) return;
  // builded stands in the word list, but only old texts use it.
  if (
    (listedWord("en", word) && word !== "builded") ||
    englishReading(word)?.verb === word
  )
    return;
  const stem = word.slice(0, -2);
  const bases = [
    stem,
    stem + "e",
    ...(/([a-z])\1$/u.test(stem) ? [stem.slice(0, -1)] : []),
    ...(stem.endsWith("i") ? [stem.slice(0, -1) + "y"] : []),
  ];
  for (const base of bases) {
    const forms = irregularVerb(base);
    if (forms && forms.past !== word && forms.participle !== word)
      return { base, ...forms };
  }
  return;
}
const irregularRule = {
  past: "irregularPast",
  participle: "irregularParticiple",
  base: "irregularBase",
} as const;
const adverb =
  /^(?:never|always|just|already|also|not|ever|really|finally|only|still|often|usually|quickly|slowly|nearly|almost|recently|once|even|all|both)$/iu;
const wantsBase =
  /^(?:do|does|did|don['’]?t|doesn['’]?t|didn['’]?t|can|could|will|would|shall|should|may|might|must|can['’]?t|cannot|couldn['’]?t|won['’]?t|wouldn['’]?t|shouldn['’]?t|mustn['’]?t|to|let['’]s)$/iu;
const wantsParticiple =
  /^(?:have|has|had|having|haven['’]?t|hasn['’]?t|hadn['’]?t|am|is|are|was|were|be|been|being|isn['’]?t|aren['’]?t|wasn['’]?t|weren['’]?t|(?:i|you|we|they)['’](?:ve|re|d)|i['’]m|(?:he|she|it|that|there)['’](?:s|d)|get|gets|got|a|an)$/iu;

const oddPlural = new Map(
  "childs:children childrens:children womans:women womens:women mens:men feets:feet foots:feet tooths:teeth teeths:teeth mices:mice sheeps:sheep gooses:geese persones:people"
    .split(" ")
    .map((p) => p.split(":") as [string, string]),
);
const periods =
  /^(?:day|week|month|year|morning|afternoon|evening|night|weekend|time|hour|minute|summer|winter|spring|autumn|monday|tuesday|wednesday|thursday|friday|saturday|sunday|student|teacher|person|girl|boy|country|city|house|word|sentence|lesson|room|place|child)$/u;
const singularOf = (w: string) =>
  w === "children" || w === "childs"
    ? "child"
    : w === "persons" || w === "people"
      ? "person"
      : /[^aeiou]ies$/u.test(w)
        ? w.slice(0, -3) + "y"
        : w.replace(/s$/u, "");
// What can follow a plural noun when no other noun does.
const afterNoun =
  /^(?:and|or|but|in|on|at|of|for|from|with|to|by|who|that|which|is|are|was|were|am|be|have|has|had|do|does|did|can|could|will|would|should|must|may|might|don['’]?t|doesn['’]?t|didn['’]?t|there|here|every|yesterday|today|now|then|because|when|while|if|so|than|about|near|under|after|before|always|often|never|usually|also|i|we|you|he|she|it|they|a|an|the|my|your|his|her|our|their|very|too)$/iu;

export function englishWordForms(
  text: string,
  support: Support,
): WritingIssue[] {
  if (text.length > 2400) return [];
  const result: WritingIssue[] = [];
  const put = (
    start: number,
    original: string,
    to: string,
    ruleId: string,
    note: Text3,
  ) => {
    const replacement = /^\p{Lu}/u.test(original)
      ? to[0]!.toUpperCase() + to.slice(1)
      : to;
    result.push({
      start,
      end: start + original.length,
      original,
      replacement,
      ruleId,
      message: note[support === "en" ? 0 : support === "de" ? 1 : 2],
    });
  };
  const tokens = [
    ...text.matchAll(/[\p{L}\p{M}]+(?:['’][\p{L}]+)?|\d+|[^\s\p{L}\d]/gu),
  ];
  for (const [i, m] of tokens.entries()) {
    const original = m[0];
    const w = original.toLowerCase();
    const next = tokens[i + 1]?.[0] ?? ".";
    // A capital inside a sentence can be a name: Childs, Feets.
    const opens = i === 0 || /^[.!?]$/u.test(tokens[i - 1]![0]);
    if (original !== w && !opens) continue;
    const verb = wrongPast(w);
    if (verb) {
      let k = i - 1;
      while (
        k >= 0 &&
        (adverb.test(tokens[k]![0]) || /^\p{Ll}{3,}ly$/u.test(tokens[k]![0]))
      )
        k--;
      const left = tokens[k]?.[0] ?? "";
      const kind = wantsBase.test(left)
        ? "base"
        : wantsParticiple.test(left) || next.toLowerCase() === "by"
          ? "participle"
          : "past";
      const to = verb[kind];
      // "The letters are slightly rised": something raised them.
      if (
        w === "rised" &&
        kind === "participle" &&
        !/^(?:have|has|had|having|\p{L}+['’]ve)$/iu.test(left)
      ) {
        put(m.index, original, "raised", "irregularParticiple", notes.raised());
        continue;
      }
      put(m.index, original, to, irregularRule[kind], notes[kind](to));
      continue;
    }
    // The childrens' books: the apostrophe has to move as well.
    if (
      oddPlural.has(w) &&
      /^['’](?![\p{L}])/u.test(text.slice(m.index + original.length))
    ) {
      const mark = text[m.index + original.length]!;
      const whole = original + mark;
      const owner = oddPlural.get(w)! + mark + "s";
      put(m.index, whole, owner, "oddPlural", notes.owner(owner));
      continue;
    }
    const plural = oddPlural.get(w);
    if (plural) {
      const third = tokens[i + 2]?.[0] ?? ".";
      const free =
        !/^\p{L}/u.test(next) ||
        afterNoun.test(next) ||
        /^(?:like|as|during|without|around|into|between|only|just|still|all|both|playing|\p{L}+ed)$/iu.test(
          next,
        ) ||
        /^(?:love|like|need|want|have|go|eat|learn|know|think|get|see)$/iu.test(
          next,
        ) ||
        // "Childrens play in the garden": a verb with its place or object.
        (englishReading(next.toLowerCase())?.forms.has("base") &&
          /^(?:in|on|at|to|with|the|a|an|my|their|your|his|her|every|very|football|games|music)$/iu.test(
            third,
          ));
      if (free)
        put(m.index, original, plural, "oddPlural", notes.plural(plural));
      else if (w !== "childs" && w !== "foots" && w !== "sheeps") {
        const owner = plural + "'s";
        put(m.index, original, owner, "oddPlural", notes.owner(owner));
      }
      continue;
    }
    // Peoples are nations: "the peoples of Siberia" stays.
    if (
      w === "peoples" &&
      next !== "of" &&
      !/['’]/u.test(text[m.index! + original.length] ?? "") &&
      (/^(?:young|old|rich|poor|nice|friendly|kind|famous)$/u.test(
        tokens[i - 1]?.[0].toLowerCase() ?? "",
      ) ||
        /\b(?:a lot|lots|too many|so many|how many)(?: of)? $/iu.test(
          text.slice(0, m.index),
        ) ||
        // Nations do not stand in a park or on a bus.
        /^\s(?:in|at|on) (?:the|this|that|my|our) (?:park|street|shop|room|class|classroom|bus|train|station|office|market|beach|queue|restaurant|cinema|meeting|party|house|building|picture|photo)\b/iu.test(
          text.slice(m.index! + original.length),
        ) ||
        (/^(?:many|most|some|other|these|those)$/u.test(
          tokens[i - 1]?.[0].toLowerCase() ?? "",
        ) &&
          /^(?:like|love|think|want|know|buy|drink|watch|play|work|smoke|study|sit|wait|eat|use)$/u.test(
            next,
          )))
    ) {
      put(m.index, original, "people", "oddPlural", notes.people());
      continue;
    }
    // I don't know were my keys are: a place, not a past form.
    if (
      w === "were" &&
      asksWhere.test(text.slice(0, m.index)) &&
      /^(?:the|my|your|his|her|our|their|he|she|it|they|we|you|i|to|is|are)$/iu.test(
        next,
      )
    ) {
      put(m.index, original, "where", "whereClause", notes.where());
      continue;
    }
    if (w === "alot") {
      put(m.index, original, "a lot", "twoWords", notes.lot());
      continue;
    }
    if (w === "noone") {
      put(m.index, original, "no one", "noOne", notes.noOne());
      continue;
    }
    const before = tokens[i - 1]?.[0].toLowerCase() ?? "";
    // He cant swim, they wont come. "Cant" alone is a word of its own.
    if (
      /^(?:cant|wont)$/u.test(w) &&
      /^(?:i|you|he|she|it|we|they|who|that|\p{L}+s|people|children|brother|sister|mother|father|friend|man|woman|dog|cat|car)$/u.test(
        before,
      ) &&
      englishReading(next)?.forms.has("base")
    ) {
      const to = w === "cant" ? "can't" : "won't";
      put(m.index, original, to, "shortNegative", notes.negative(to));
      continue;
    }
    // Wen I was young: a subject and its verb follow.
    if (
      w === "wen" &&
      /^(?:i|you|he|she|it|we|they|my|your|his|her|our|their|the)$/iu.test(
        next,
      ) &&
      /\p{L}/u.test(tokens[i + 2]?.[0] ?? "")
    ) {
      put(m.index, original, "when", "whenClause", notes.when());
      continue;
    }
    // What is you name? I live with you brother.
    if (
      w === "you" &&
      yours.test(next) &&
      (/^(?:this|that|these|those)$/u.test(before)
        ? /^(?:is|are|was|were)$/iu.test(tokens[i - 2]?.[0] ?? "")
        : /^(?:is|are|was|were|about|with|for|from|to|in|on|at|like|love|hate|met|meet|visit|receive|received|receiving|read|got|lost|find|found|clean|open|use|of)$/u.test(
            before,
          )) &&
      // "Some of you friends", "for you mother": nobody is spoken to here.
      !(
        before === "of" && !/^(?:name|house|car|phone|job|room)$/u.test(next)
      ) &&
      (!/^\p{L}/u.test(tokens[i + 2]?.[0] ?? ".") ||
        afterNoun.test(tokens[i + 2]![0]))
    ) {
      put(m.index, original, "your", "yourNoun", notes.your());
      continue;
    }
    if (w === "fastly") {
      put(m.index, original, "fast", "fastAdverb", notes.fast("fast"));
      continue;
    }
    // every days, but every few days and every two days
    if (w === "every" && /^\p{Ll}/u.test(next)) {
      const one = singularOf(next);
      const after = tokens[i + 2]?.[0] ?? ".";
      if (
        one !== next &&
        periods.test(one) &&
        (!/^\p{L}/u.test(after) || afterNoun.test(after))
      )
        put(tokens[i + 1]!.index, next, one, "everySingular", notes.every(one));
      continue;
    }
    // taller then me. "She was taller then." is about time.
    if (
      w === "then" &&
      /^(?:me|him|us|them|I|he|she|we|they|you|before|ever|usual|yesterday|today|\d+|mine|yours|hers|ours|theirs)$/u.test(
        next,
      ) &&
      comparative.test(
        `${tokens[i - 2]?.[0] ?? ""} ${tokens[i - 1]?.[0] ?? ""}`,
      ) &&
      // "It was colder then you think" is a comparison, "It got better then
      // we left" is a sequence: only a pronoun at the end is certain.
      (/^(?:me|him|us|them|mine|yours|hers|ours|theirs|ever|usual|\d+)$/u.test(
        next,
      ) ||
        !/^\p{L}/u.test(tokens[i + 2]?.[0] ?? "."))
    )
      put(m.index, original, "than", "thanCompared", notes.than());
  }
  return result;
}
const asksWhere =
  /(?:^|[.!?]\s+|, |\b(?:and|but|because|so) )(?:(?:i|you|he|she|we|they)(?: (?:also|really|still|just))?(?: (?:do|does|did|can|could|would)(?: not|n['’]t)| (?:don|doesn|didn|can|won)['’]?t| cannot| want to| wants to| wanted to| have to| need to)?|(?:do|does|did|can|could) (?:you|he|she|they|we)|please) (?:know|knows|knew|remember|remembers|forget|forgets|forgot|wonder|understand|see|find out|found out|(?:tell|ask|show|asked|showed|told) (?:me|him|her|us|them)) $/iu;
const yours =
  /^(?:name|mother|father|brother|sister|parents|family|friend|wife|husband|son|daughter|house|room|car|phone|job|school|teacher|book|email|letter|message|answer|help|dog|cat|bag|birthday|address|number|opinion|age|hobby|country|city|country|favourite|favorite|boss|company|idea|homework)$/u;
const comparative =
  /(?:^| )(?:more [a-z]+|less [a-z]+|(?:tall|short|larg|small|high|low|old|young|fast|slow|cheap|strong|weak|long|bigg|hott|cold|warm|nic|rich|poor|hard|easi|happi|prett|heavi|earli|lat|new|clean|clev|great|clos|dark|bright|thinn|fatt|wid|saf|kind|quiet|loud|soft|smart|funni|busi|noisi|healthi|prettie)(?:er|r)|better|worse|further|farther)$/iu;
