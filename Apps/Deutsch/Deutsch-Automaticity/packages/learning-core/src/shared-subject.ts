import { englishReading } from "./english-verb-table";
import { germanThirdPerson, germanVerbForms } from "./german-verb-table";
import {
  enTakesClause,
  sentenceTokens,
  startOfClause,
  type Token,
} from "./joined-clauses";
import { genderOfNoun } from "./german-noun-group";
import { listedWord } from "./local-writing";

// "Er wartet auf den Bus und lest ein Buch": the second verb has no subject of
// its own, it shares the first one. Read it once more with that subject, as
// "Er lest ein Buch". Where the verb can still depend on a helper in the first
// half ("Er will essen und schlafen"), there is nothing to read.
export interface SharedPredicate {
  /** The subject of the first half as it is written there. */
  readonly subject: string;
  readonly start: number;
  readonly end: number;
  /** "Sie geht … und schlafen": geht already says that sie is one person. */
  readonly settled?: true;
  /** "Er liest und schreibe": not reported speech beside liest. */
  readonly verb?: {
    readonly at: number;
    readonly from: string;
    readonly to: string;
  };
  /** The words before und or and, where they make a sentence of their own. */
  readonly first?: { readonly start: number; readonly end: number };
}
const join = { de: /^(?:und|oder)$/u, en: /^(?:and|but|or)$/iu } as const;

// --- German -----------------------------------------------------------------
const governs = new Set(
  "haben sein werden können müssen dürfen sollen wollen mögen lassen sehen hören gehen lernen helfen bleiben fühlen spüren finden brauchen kommen fahren".split(
    " ",
  ),
);
const describes =
  /^(?:aussehen|bleiben|finden|fühlen|gelten|klingen|liegen|machen|scheinen|schmecken|sehen|sein|stehen|werden|wirken)$/u;
const nonfinite = (w: string) =>
  germanVerbForms(w).some(
    (r) => r[1] === "infinitive" || r[1] === "participle",
  ) || /^ge\p{Ll}+(?:t|en)$|\p{Ll}(?:ge|zu)\p{Ll}+(?:t|en)$/u.test(w);
/** Also gebst, lest, fahrt: a strong verb with a regular ending. */
const verbForms = (w: string) => {
  const known = germanVerbForms(w);
  if (known.length) return known;
  const stem = /^(\p{L}{2,}?)(?:e?st|e?t|e)$/u.exec(w)?.[1];
  return stem
    ? germanVerbForms(stem + "en").filter((r) => r[1] === "infinitive")
    : [];
};
// ohne "weit", "statt", "laut": words that only look like a verb form.
const noVerb =
  /^(?:eine[mnrs]?|meine[mnrs]?|seine[mnrs]?|weg|teil|laut|fest|statt|gut|bereit|bekannt|beliebt|weit|leicht|spät|alt|kalt|rot|bunt|nett|echt|dicht|recht|zuerst|erst|meist|fast|sonst|selbst|längst|höchst|nicht|seit|mit|dort|satt|matt|glatt|platt|breit|gesamt|heute|liebe|lieber|liebt|dass|heiße)$/u;

// "teure und billige Wohnungen": billige is an adjective here, no verb.
const adjectiveToo =
  /^(?:billig|sicher|leer|laut|heil|kühl|locker|reif|faul|weit|eng|breit|lang|reich|eign|still|dicht|starr|reg|wahr|acht|einig|lieb|gleich|spitz|ganz|weis|tot|trockn|fremd|frei|nah|warm|offen|wenig|ander)en?$/u;
const declined = (w: string) => {
  const stem = /^(\p{L}+t|\p{L}+en)e[nrs]?$/u.exec(w)?.[1];
  return !!stem && germanVerbForms(stem).some((r) => r[1] === "participle");
};
/** "Er kocht und sie isst und …": the last clause before und decides. */
function lastClause(left: readonly Token[], language: "en" | "de") {
  for (let k = left.length - 3; k > 1; k--)
    if (
      /^(?:und|oder|aber|denn|and|or|but|so|because)$/iu.test(left[k]!.w) &&
      startOfClause(left.slice(k + 1), language) &&
      startOfClause(left.slice(0, k), language)
    )
      return left.slice(k + 1);
  return left;
}

/** "Gut, ich bin …", "Yes, he eats …": the clause starts behind the comma. */
const opening = (all: readonly Token[]) =>
  /^[,;:–—]$/u.test(all[1]!.w) ? 2 : 0;

function german(all: readonly Token[], text: string) {
  const found: SharedPredicate[] = [];
  let from = opening(all);
  // "Er essen, trinken und schlafen": single verbs in a row share er as well.
  let row = -1;
  const single = (at: number) =>
    /^\p{Ll}+$/u.test(all[at]?.w ?? "") &&
    !noVerb.test(all[at]!.w) &&
    verbForms(all[at]!.w).some((r) => r[1] !== "participle") &&
    /^(?:,|und|oder)$/u.test(all[at + 1]?.w ?? "");
  for (let i = 2; i < all.length - 1; i++) {
    const listed =
      all[i]!.w === "," &&
      single(i + 1) &&
      (row >= 0 || verbForms(all[i - 1]!.w).length > 0);
    if (listed && row < 0) row = i;
    if (/^[,;:–—]$/u.test(all[i]!.w) && !listed) {
      from = i + 1;
      row = -1;
      continue;
    }
    if (!listed && !join.de.test(all[i]!.w)) continue;
    const left = lastClause(all.slice(from, row < 0 ? i : row), "de");
    // "Ich sehe ein Bild und das junge Tier kann schwimmen und hat …": a
    // subject of its own stands behind the first und. Which one goes with hat?
    const inner = left.findIndex((t) => /^(?:und|oder|aber|denn)$/u.test(t.w));
    if (
      inner > 1 &&
      left
        .slice(inner + 2)
        .some((t) =>
          germanVerbForms(t.w).some(
            (r) => r[1] === "present" || r[1] === "past",
          ),
        ) &&
      /^(?:d(?:as|er|ie)|(?:k?ein|mein|dein|sein|ihr|unser|dies|jed)\p{Ll}*)$/u.test(
        left[inner + 1]!.w,
      )
    )
      continue;
    const verb = all[i + 1]!.w;
    const next = all[i + 2]?.w ?? "";
    if (!/^\p{Ll}+$/u.test(verb) || noVerb.test(verb)) continue;
    if (/^\p{Lu}/u.test(next) && (adjectiveToo.test(verb) || declined(verb)))
      continue;
    // "das frische und weiche Gras": both words have the same ending.
    const twin = /^\p{Ll}{2,}?(e[mnrs]?)$/u.exec(all[i - 1]!.w)?.[1];
    if (
      twin &&
      /^\p{Lu}/u.test(next) &&
      verb.endsWith(twin) &&
      /^(?:d(?:as|e[mnrs]|ie)|(?:k?ein|mein|dein|sein|ihr|unser)\p{Ll}*|sehr|so)$/u.test(
        all[i - 2]?.w ?? "",
      )
    )
      continue;
    const readings = verbForms(verb);
    if (!readings.length || readings.every((r) => r[1] === "participle"))
      continue;
    // "… und kommt er nicht", "… und haben wir Zeit": its own subject.
    if (/^(?:ich|du|er|sie|es|wir|ihr|man|Sie)$/u.test(next)) continue;
    // "Wir haben – und hat der Staat – …": der Staat can only be the subject.
    if (next === "der" && genderOfNoun(all[i + 3]?.w ?? "") === "m") continue;
    // "die Art und weise": a noun without its capital. "… und danke an alle"
    // says thank you.
    if (/^(?:weise|danke|bitte)$/u.test(verb)) continue;
    const main = startOfClause(left, "de");
    // Behind weil the verb comes last and has no place right after und.
    if (!main || (from > 0 && !main.sure)) continue;
    const first = germanVerbForms(left[main.verb]!.w);
    // erwachsen: erwachsene. But spielte is the past tense of spielt.
    const inflected = (
      /t$/u.test(verb) ? ["er", "es", "em"] : ["e", "er", "es", "em"]
    ).some((ending) => listedWord("de", verb + ending));
    // "Er wirkt müde und verlassen": two adjectives behind the same verb.
    if (
      (inflected || readings.some((r) => r[1] === "participle")) &&
      first.some(([v]) => describes.test(v))
    )
      continue;
    const open =
      first.some(([v]) => governs.has(v)) || nonfinite(left.at(-1)!.w);
    if (open && nonfinite(verb)) continue;
    let end = i + 2;
    while (
      end < all.length &&
      !/^[,;:–—.!?]$|^(?:und|oder|aber|denn|weil|dass)$/u.test(all[end]!.w)
    )
      end++;
    const last = all[end - 1]!;
    const start = left[main.from]!;
    const stop = left[main.next - 1]!;
    const subject = text.slice(start.at, stop.at + stop.w.length);
    const now = first.filter((r) => r[1] === "present" || r[1] === "past");
    // kaufte, wurde: one person. gehe, habe: ich, or reported speech.
    const one =
      now.some((r) => r[2] === "one" && r[1] === "past") ||
      (now.some((r) => r[2] === "one") && !/e$/u.test(left[main.verb]!.w));
    // "Mein Vater kocht, putzen und …": a verb on its own can also be a label
    // (Fenster putzen), but here kocht has already named the person. In "Das
    // scheint alt und erwachsen" the last word is an adjective: erwachsene.
    const alone =
      !open &&
      !inflected &&
      /^(?:(?:(?:auch|gern|gerne|heute|hier|immer|jetzt|manchmal|morgens|abends|noch|oft|schnell|viel|zusammen)|jede[ns]? (?:Abend|Morgen|Nacht|Tag|Woche|Wochenende)|am (?:Abend|Morgen|Nachmittag|Vormittag|Wochenende)|zu Hause)(?: |$))*$/u.test(
        all
          .slice(i + 2, end)
          .map((t) => t.w)
          .join(" "),
      ) &&
      /n$/u.test(verb) &&
      readings.some((r) => r[1] === "infinitive");
    const third =
      one &&
      !/^ich$/iu.test(subject) &&
      now.every((r) => r[1] === "present") &&
      (alone ||
        (readings.every((r) => r[1] === "present" && r[2] === "one") &&
          /e$/u.test(verb)))
        ? germanThirdPerson(readings[0]![0])
        : undefined;
    const sie = /^sie$/iu.test(subject);
    // "Mein Vater arbeite hier und fährt mit dem Bus": the same the other way
    // round. Fahrt only lacks its umlaut.
    const led = left[main.verb]!;
    const early =
      main.verb === main.next &&
      !/^(?:ich|du|wir|ihr|Sie)$/iu.test(subject) &&
      /^\p{Ll}+e$/u.test(led.w) &&
      first.length > 0 &&
      first.every((r) => r[1] === "present" && r[2] === "one") &&
      /t$/u.test(verb) &&
      readings.some((r) => r[1] === "present")
        ? germanThirdPerson(first[0]![0])
        : undefined;
    found.push({
      subject: !sie ? subject : one ? "Man" : "Wir",
      start: all[i + 1]!.at,
      end: last.at + last.w.length,
      ...(sie ? { settled: true as const } : {}),
      ...(third && third !== verb
        ? { verb: { at: all[i + 1]!.at, from: verb, to: third } }
        : early && early !== led.w
          ? { verb: { at: led.at, from: led.w, to: early } }
          : {}),
    });
  }
  return found;
}

// --- English ----------------------------------------------------------------
// These verbs are no nouns, so "and have", "and go" always starts a predicate.
const onlyVerb =
  /^(?:has|have|goes|go|eats?|gets?|makes?|takes?|writes?|speaks?|listens?|brings?|buys?|comes?|knows?|thinks?|sees?|sits?|teaches|teach|tells?|wears?|becomes?|begins?|believes?|chooses?|learns?|leaves?|loses?|meets?|pays?|says?|sells?|sends?|sings?|gives?|enjoys?|prepares?|arrives?|earns?|carries|carry|receives?|explains?|describes?|asks?|follows?|understands?|grows?|draws?|drives?)$/u;
// "books and plays", "love and help": here the next word has to show a verb.
const alsoNoun =
  /^(?:lives?|works?|helps?|plays?|cooks?|cleans?|drinks?|walks?|runs?|calls?|watch(?:es)?|stud(?:y|ies)|visits?|loves?|likes?|sleeps?|reads?|uses?|needs?|wants?|opens?|closes?|wash(?:es)?|irons?|paints?|dances?|cuts?|turns?|brush(?:es)?|smiles?|laughs?|rests?|orders?|answers?|changes?|moves?|starts?|stops?|swims?|waits?|looks?|talks?|feels?|finds?|stays?|travels?)$/u;
const object =
  /^(?:the|a|an|my|your|his|her|its|our|their|this|that|these|those|me|you|him|it|us|them|some|many|much|every|two|three|four|five|very|always|there|here|with|to|at|in|on|up|home|good|TV|television|videos|films|movies|music|football|dinner|lunch|breakfast)$/u;
const thing =
  /^(?!(?:of|for|from|by|as|like|and|or|but|is|are|was|were|has|have|had|do|does|did|will|can|may|not|about|over|under|than|then|too|together|often|sometimes|usually|never|later|soon|well|more|most|all|both)$)\p{Ll}{3,}$/u;
const hides =
  /^(?:to|do|does|did|can|could|will|would|shall|should|may|might|must|let|lets|make|makes|help|helps|see|sees|hear|hears|watch|watches|have|has|had|is|are|was|were|am|be|been|don['’]t|doesn['’]t|didn['’]t|can['’]t|cannot|won['’]t|wouldn['’]t|couldn['’]t|shouldn['’]t|if|that|who|which|when|while|because|as|than)$/iu;
function english(all: readonly Token[], text: string, told: boolean) {
  const found: SharedPredicate[] = [];
  let from = opening(all);
  for (let i = 2; i < all.length - 2; i++) {
    if (/^[,;:–—]$/u.test(all[i]!.w)) {
      from = i + 1;
      continue;
    }
    if (!join.en.test(all[i]!.w)) continue;
    const left = lastClause(all.slice(from, i), "en");
    const verb = all[i + 1]!.w;
    const next = all[i + 2]?.w ?? "";
    const main = startOfClause(left, "en");
    if (!main) continue;
    // "My brother eat meat and drink milk": where the first ending is missing
    // too, drink and milk are a second verb and its object.
    const bare =
      /^(?:he|she|it|(?:my|his|her|our|the|your) \p{Ll}+)$/iu.test(
        left
          .slice(main.from, main.next)
          .map((t) => t.w)
          .join(" "),
      ) && !!englishReading(left[main.verb]!.w)?.forms.has("base");
    if (
      !onlyVerb.test(verb) &&
      !(
        alsoNoun.test(verb) &&
        (object.test(next) || (bare && thing.test(next)))
      )
    )
      continue;
    // One plain verb in the first half: nothing else can govern the second.
    const first = englishReading(left[main.verb]!.w);
    if (
      !first ||
      // "She came home and cook": cooks or cooked? With a finished time in
      // front of it the answer is clear.
      (!told && first.forms.has("past") && !first.forms.has("base")) ||
      left.some((t, k) => k !== main.verb && hides.test(t.w)) ||
      // "I think my brother works here and lives there": what I think has a
      // subject of its own, and lives goes with it.
      (enTakesClause.test(first.verb) &&
        left.some((t, k) => {
          const forms = k > main.verb + 1 && englishReading(t.w)?.forms;
          return (
            !!forms &&
            (forms.has("present") || forms.has("past")) &&
            !/^(?:a|an|the|my|your|his|her|its|our|their|some|many|few|of)$/iu.test(
              left[k - 1]!.w,
            )
          );
        })) ||
      // "He says the aliens embed themselves and take …": behind the plural
      // stands a word that can be its verb, even if no list holds it.
      (enTakesClause.test(first.verb) &&
        left.some(
          (t, k) =>
            k > main.verb &&
            /(?:[^s]s|people|children|men|women)$/u.test(t.w) &&
            /^\p{Ll}{3,}$/u.test(left[k + 1]?.w ?? "") &&
            !/(?:ly|ing)$|^(?:about|above|across|after|again|all|along|among|and|around|as|at|away|back|because|before|behind|beside|between|by|down|during|every|first|for|from|here|home|in|inside|into|like|more|near|next|now|of|off|on|once|or|out|outside|over|since|than|that|then|there|through|to|today|together|too|towards|twice|under|until|up|very|well|when|where|which|while|who|with|without|yesterday)$/u.test(
              left[k + 1]!.w,
            ),
        )) ||
      // "It means more people know its brand and use …": know has its own
      // subject, and use may belong to it.
      left.some(
        (t, k) =>
          k > main.verb + 1 &&
          !!englishReading(t.w) &&
          /^(?:i|you|he|she|it|we|they|people|children|men|women|everyone|everybody|\p{Ll}{2,}[^s\P{L}]s)$/iu.test(
            left[k - 1]!.w,
          ),
      ) ||
      (hides.test(left[main.verb]!.w) &&
        !/^(?:has|have)$/iu.test(left[main.verb]!.w))
    )
      continue;
    let end = i + 2;
    while (
      end < all.length &&
      !/^[,;:–—.!?]$|^(?:and|but|or|so|because)$/iu.test(all[end]!.w)
    )
      end++;
    const last = all[end - 1]!;
    const start = left[main.from]!;
    const stop = left[main.next - 1]!;
    found.push({
      subject: text.slice(start.at, stop.at + stop.w.length),
      start: all[i + 1]!.at,
      end: last.at + last.w.length,
      first: {
        start: left[0]!.at,
        end: all[i - 1]!.at + all[i - 1]!.w.length,
      },
    });
  }
  return found;
}

export function sharedPredicates(
  sentence: string,
  language: "en" | "de",
  told = false,
): SharedPredicate[] {
  if (sentence.length > 400) return [];
  const all = sentenceTokens(sentence);
  if (all.length < 5 || all.some((t) => /^["“”„»«()[\]/]$/u.test(t.w)))
    return [];
  return language === "de"
    ? german(all, sentence)
    : english(all, sentence, told);
}
