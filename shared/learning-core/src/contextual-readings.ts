import type { SpellingChoice } from "./spelling-context";
import { onlyNumber } from "./german-noun-group";
import { openReadings } from "./common-misspellings";
import { normalizePlan } from "./intent-frames";

// Read only the two options already produced by the local spelling engine.
// A missing initial can give two different verbs. Neither a shared initial
// nor a more frequent spelling is evidence of what the writer intended.
type Language = "en" | "de";
type Support = Language | "fa";
type Reading = 0 | 1 | undefined;

// Do not reach through a sentence boundary when looking for an object,
// a preposition, an adjective ending or an auxiliary.
function englishFrame(word: string, before: string, after: string): Reading {
  switch (word) {
    case "scaping":
      // A file or website can be scraped. Require a clear source of danger,
      // an exit route, or material being removed from a surface.
      if (
        /^(?:from (?:the |a |an |one's |his |her |their |our |my )?(?:prison|jail|captivity|custody|danger|fire|attackers?|police|enemy|war|violence|abuse|captors?|pursuers?|burning \w+|current life)|through (?:a |the |an )?(?:window|tunnel|door|gate|exit|back door|side door)|for (?:their|his|her|our|my) lives?)\b/u.test(
          after,
        )
      )
        return 0;
      if (
        /^(?:the |some |old |the old )?(?:ice|frost|paint|mud|rust|dirt|snow|glue|wax|food|gum|stickers?|wallpaper) (?:off|from|away)\b/u.test(
          after,
        )
      )
        return 1;
      return;
    case "heeld":
      if (
        /\bhigh(?:\s*-\s*)?$/u.test(before) &&
        /^(?:shoes?|boots?|sandals?)\b/u.test(after)
      )
        return 0;
      return;
    case "priviledge":
      if (
        /\b(?:a|the|my|your|our|his|her|their|great|special|rare)$/u.test(
          before,
        )
      )
        return 0;
      if (
        /\b(?:am|is|are|was|were|feel|feels|felt|very|so)$/u.test(before) &&
        /^(?:to|enough to)\b/u.test(after)
      )
        return 1;
      return;
    case "envide":
      if (
        !before &&
        /^(?:your|our|some|all your|the) (?:friends|guests|neighbou?rs|family|classmates|colleagues)\b/u.test(
          after,
        )
      )
        return 0;
      return;
    case "moviel":
      return /^phones?\b/u.test(after) ? 0 : undefined;
    case "formast":
      return /\bfirst and$/u.test(before) ? 0 : undefined;
    case "thigs":
      if (
        /\b(?:many|few|all|several|these|those|different|various|two|three)$/u.test(
          before,
        )
      )
        return 0;
      return;
    case "factores":
      if (
        /^(?:affecting|influencing|contributing|to consider)\b/u.test(after) ||
        /\b(?:risk|contributing|environmental|economic)$/u.test(before)
      )
        return 0;
      return;
    case "wlidly":
      if (
        /^(?:used|distributed|available|recognised|recognized|accepted|known|spoken|believed)\b/u.test(
          after,
        )
      )
        return 0;
      return;
    case "strongely":
      return /^(?:agree|disagree|recommend|oppose|believe|support)\b/u.test(
        after,
      )
        ? 0
        : undefined;
    case "sheest":
      if (/^(?:is|was|has)\b/u.test(after)) return 0;
      if (/^(?:are|were|have)\b/u.test(after)) return 1;
      return;
    case "evryday":
      // Frequency is a time phrase. The single word is an adjective.
      if (
        /^(?:life|clothes|situations|objects|tasks|language|activities|use)\b/u.test(
          after,
        )
      )
        return 1;
      if (
        /\b(?:practise|practice|walk|swim|run|read|work|exercise|study|go|train|travel|swimming)$/u.test(
          before,
        ) &&
        (!after || /^(?:to|for|in|after|before|and|but)\b/u.test(after))
      )
        return 0;
      return;
    default:
      return;
  }
}

// An implied subject or object is not enough to choose tense or modality.
function germanFrame(word: string, before: string, after: string): Reading {
  switch (word) {
    case "gewhonnen":
      if (
        /\b(?:sieg|preis|medaille|wette|pokal|rennen|spiel|endspiel|turnier|wettbewerb|meisterschaft|wahl|lotto)\b/u.test(
          before,
        )
      )
        return 1;
      if (
        /\b(?:jahre[n]?|monate[n]?|wochen|tage[n]?|lange|lang) (?:auch |noch )?(?:in|bei|im|hier|dort)\b/u.test(
          before,
        ) ||
        /\b(?:hier|dort|allein|zusammen) (?:\w+ )?(?:jahre|monate|wochen|lang)$/u.test(
          before,
        )
      )
        return 0;
      return;
    case "fließig":
      if (
        /^(?:deutsch|englisch|französisch|spanisch|italienisch|persisch|russisch|arabisch) (?:zu )?(?:sprechen|spricht|gesprochen|lesen)\b/u.test(
          after,
        ) ||
        (/\b(?:spricht|spreche|sprechen|sprichst)$/u.test(before) &&
          /^(?:deutsch|englisch|französisch|spanisch)\b/u.test(after))
      )
        return 0;
      return;
    case "wiviel": {
      const first = /^\p{L}+/u.exec(after)?.[0];
      if (!first) return;
      if (
        /^(?:zeit|geld|wasser|milch|kaffee|zucker|arbeit|hilfe|platz|geduld|energie|glück|luft|kostet|wiegt)$/u.test(
          first,
        )
      )
        return 0;
      return onlyNumber(first[0]!.toUpperCase() + first.slice(1)) === "many"
        ? 1
        : undefined;
    }
    case "durft":
      if (/\bihr$/u.test(before) || /^ihr\b/u.test(after)) return 1;
      if (/\bich$/u.test(before) || /^ich\b/u.test(after)) return 0;
      return;
    case "neugierieg":
      return !after &&
        /\b(?:bin|sind|war|ist|waren|bleibt|sehr|auch|noch|sowie)$/u.test(
          before,
        )
        ? 0
        : undefined;
    case "besättigt":
      if (
        /\bmarkt (?:ist|war|wäre|sei|scheint)(?: bereits| längst| schon)?$/u.test(
          before,
        )
      )
        return 0;
      return;
    default:
      return;
  }
}

// Question labels are short enough for a phone, and keep Latin options
// separate from Persian explanations. Existing authored definitions win.
const glosses: Record<string, readonly [string, string, string]> = {
  escaping: ["getting away", "entkommen", "فرار کردن"],
  scraping: [
    "rubbing or removing a surface layer",
    "abkratzen",
    "تراشیدن یا خراشیدن",
  ],
  strongly: [
    "with force or conviction",
    "stark oder nachdrücklich",
    "با قدرت یا قاطعیت",
  ],
  strangely: ["in an unusual way", "auf seltsame Weise", "به شکلی عجیب"],
  widely: ["in many places", "weit verbreitet", "به‌طور گسترده"],
  wildly: ["without control", "wild oder unkontrolliert", "بی‌مهار"],
  prices: ["amounts paid", "Preise", "قیمت‌ها"],
  process: ["a series of steps", "Ablauf", "فرایند"],
  factors: ["things that influence a result", "Einflussgrößen", "عوامل"],
  factories: ["places where goods are made", "Fabriken", "کارخانه‌ها"],
  geführt: ["led or conducted", "geleitet", "هدایت یا اداره کرد"],
  gefahren: [
    "drove or travelled",
    "mit einem Fahrzeug unterwegs",
    "با وسیلهٔ نقلیه رفت",
  ],
  geholt: ["fetched", "etwas oder jemanden gebracht", "رفت و آورد"],
  geholfen: ["helped", "jemanden unterstützt", "کمک کرد"],
  gewohnt: ["lived or resided", "an einem Ort gelebt", "سکونت داشت"],
  gewonnen: ["won", "einen Sieg oder Preis errungen", "برنده شد"],
};

export function explainChoices(
  choice: SpellingChoice,
  support: Support,
): SpellingChoice {
  const pos = support === "en" ? 0 : support === "de" ? 1 : 2;
  return {
    ...choice,
    options: choice.options.map((option) => {
      const key = option.word.toLowerCase();
      const gloss = Object.hasOwn(glosses, key)
        ? glosses[key]?.[pos]
        : undefined;
      return option.meaning || !gloss ? option : { ...option, meaning: gloss };
    }),
  };
}

// Locate a single, complete occurrence. Repeated misspellings can have
// different readings; never replace all occurrences or guess their offsets.
export function uniqueSlot(text: string, word: string) {
  const at = text.indexOf(word);
  if (at < 0 || text.lastIndexOf(word) !== at) return;
  const end = at + word.length;
  if (/[\p{L}\p{M}\d'’‑-]/u.test((text[at - 1] ?? "") + (text[end] ?? "")))
    return;
  const left = text
    .slice(0, at)
    .split(/[.,;:!?\n]/u)
    .at(-1)!
    .trim()
    .toLowerCase();
  const right = text
    .slice(end)
    .split(/[.,;:!?\n]/u)[0]!
    .trim()
    .toLowerCase();
  return { at, end, left, right };
}

// The writing screen supplies a Persian plan. For scaping require a
// matching affirmative action in that plan as well as a clear English
// construction. A stray keyword, a contrast or a competing reading cannot
// override the learner. Every other planned ambiguity stays a question.
function planConfirmsAction(plan: string, word: string, reading: Reading) {
  if (word !== "scaping" || plan.length > 200) return false;
  const phrase = normalizePlan(plan).replace(/[.!]$/u, "").trim();
  if (
    !/^[\p{Script=Arabic} ]+$/u.test(phrase) ||
    /(?:^| )(?:نه|هرگز|نمی|نیست\p{L}*|نبود\p{L}*|بدون|و|یا|ولی|اما|بلکه|شاید|اگر|که)(?: |$)/u.test(
      phrase,
    )
  )
    return false;
  const escape = /(?:^| )فرار(?: |$)/u.test(phrase);
  const scrape = /تراش|خراش/u.test(phrase);
  if (reading === 0 && escape && !scrape)
    return /(?:^| )(?:فرار (?:می ?)?(?:کرد|کن)(?:م|ی|د|یم|ید|ند)?|در حال فرار(?: از(?: \p{L}+){1,4})? (?:بود|هست)(?:م|ی|یم|ید|ند)?)$/u.test(
      phrase,
    );
  return (
    reading === 1 &&
    scrape &&
    !escape &&
    /(?:^| )(?:می ?تراش(?:ید)?(?:م|ی|د|یم|ید|ند)?|تراشید(?:م|ی|یم|ید|ند)?)$/u.test(
      phrase,
    )
  );
}

export function resolveReading(
  language: Language,
  text: string,
  choice: SpellingChoice,
  intent = "",
) {
  if (choice.options.length !== 2) return;
  // An unrelated model or a different ordering must never inherit these
  // local positional decisions.
  const expected = openReadings(language, choice.original.toLowerCase());
  if (
    !expected ||
    choice.options.some(
      (option, i) => option.word.toLowerCase() !== expected[i],
    )
  )
    return;
  const slot = uniqueSlot(text, choice.original);
  if (!slot) return;
  const { left, right } = slot;
  const index = (language === "en" ? englishFrame : germanFrame)(
    choice.original.toLowerCase(),
    left,
    right,
  );
  if (index === undefined) return;
  // The target-language frame must stand on its own. A Persian hint
  // cannot supply missing context or settle an ambiguous English sentence.
  if (
    intent &&
    (language !== "en" ||
      !planConfirmsAction(intent, choice.original.toLowerCase(), index))
  )
    return;
  // Keep the entire alternative, if present, for exact comparison after
  // re-review. Its text never replaces the learner's input directly.
  const { word: corrected, sentence } = choice.options[index]!;
  return { ...slot, original: choice.original, corrected, sentence };
}
