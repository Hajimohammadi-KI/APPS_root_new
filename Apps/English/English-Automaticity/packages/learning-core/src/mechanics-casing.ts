// An initial pass for free writing only. Preserve Latin names, combining
// accents and apostrophes as one word so later points can be matched to
// the same occurrence even after an earlier contraction was expanded.
import type { CorrectionPoint } from "./correction-feedback";

type Support = "en" | "de" | "fa";
export function mechanicsWords(s: string) {
  return [
    ...s.matchAll(
      /[\p{Script=Latin}\p{M}]+(?:['’][\p{Script=Latin}\p{M}]+)*/gu,
    ),
  ];
}

// A grammar point can span the *whole* phrase after the capitalization
// pass. Quote the learner's own wording, including any earlier contraction,
// only if both end tokens of a unique phrase map back to the same words.
export function originalPhrase(
  response: string,
  prepared: string,
  quote: string,
) {
  if (response.includes(quote)) return quote;
  const start = prepared.indexOf(quote);
  if (start < 0 || start !== prepared.lastIndexOf(quote)) return;
  const initial = mechanicsWords(response),
    next = mechanicsWords(prepared);
  if (initial.length !== next.length) return;
  const left = next.findIndex((m) => m.index === start);
  const right = next.findIndex(
    (m) => m.index! + m[0].length === start + quote.length,
  );
  if (left < 0 || right < left) return;
  for (let i = left; i <= right; i++) {
    const normalized = (v: string) => v.toLowerCase().replaceAll(/['’]/gu, "");
    if (normalized(initial[i]![0]) !== normalized(next[i]![0])) return;
  }
  return response.slice(
    initial[left]!.index,
    initial[right]!.index! + initial[right]![0].length,
  );
}

// Limit sentence openers to finite or otherwise recognizable clauses.
// Headlines, time phrases and titles do not establish a sentence boundary.
export function englishClauseOpener(word: string, tail: string) {
  return (
    (/^(?:after|before|while|unless|since|once|even though|though|until|whenever|whether|despite)$/u.test(
      word,
    ) &&
      /^(?:(?:i|we|you|he|she|it|they|the \p{L}+|my \p{L}+|our \p{L}+) \p{L}+[^.!?]*[, ](?:i|we|it|you|he|she|they|the) |[^.!?]+, (?:i|we|it|you|he|she|they|the) )/iu.test(
        tail,
      )) ||
    (/^(?:first|firstly|second|secondly|third|finally|however|moreover|therefore|also|unfortunately|fortunately|personally|recently|now|then|next|lastly|later|although|besides|nowadays|normally|usually|perhaps|beforehand|afterwards)$/u.test(
      word,
    ) &&
      /^,? *(?:i|he|she|you|it|we|they|there|this|that|my \p{L}+|the \p{L}+|our \p{L}+|many \p{L}+) (?:[a-z]+(?:['’]t)?)(?=[ ,.!?])/iu.test(
        tail,
      ))
  );
}

// A conjunction plus a finite clause is stronger evidence than a lone
// capital. Do not normalize names, titles, quoted speech or reverential He.
export function englishEmbedded(word: string, left: string, tail: string) {
  if (/[\r\n]\s*$/u.test(left)) return;
  if (
    word === "That" &&
    /\b(?:think|know|knew|believe|hope|agree|feel|realise|realize|thought|argue|say|said|explain|suggest) $/u.test(
      left,
    ) &&
    /^(?:I|[Ww]e|[Tt]hey|you|he|she|it) [a-z]+/u.test(tail)
  )
    return "that";
  if (
    !/^(?:We|They|You)$/u.test(word) ||
    !/^(?:are|were|have|had|can|could|will|would|must|might|should|do|did|live|need|think|work|believe|want|enjoy|enjoyed|went|go|know|saw|met|decided|received|found|visited|started|stayed|learned|spoke|came|play|study|spent|tried|agreed|liked|hope)\b/u.test(
      tail,
    )
  )
    return;
  if (
    /\b(?:that|if|when|while|although|because|unless|until|whether|once|and|but|so) $/iu.test(
      left,
    ) ||
    /(?:^|[.!?] )(?:If|Once|In|While|Despite|Before|After|When|Although|Unless|Because|Since|As|Even though|During) [^,:.!?;\n]{2,130}, $/iu.test(
      left,
    )
  )
    return word.toLowerCase();
}

// German casing can expose another independent edit such as a case
// ending or a misplaced verb. Only prepare complete written clauses;
// a salutation followed by a line break is not a new sentence.
function startsGermanClause(first: string, rest: string) {
  if (!/[.!?]\s*$/u.test(rest)) return false;
  const actor = /^(?:ich|wir|er|es|man|du|ihr|das|sie|dies|diese)$/u.test(
    first,
  );
  const finite =
    /^(?:bin|bist|ist|sind|seid|war|waren|wäre|wären|habe|hast|hat|haben|hatte|hatten|gibt|gab|geht|ging|gilt|gehört|fehlt|liegt|findet|kostet|macht|heißt|möchte|möchten|muss|müssen|will|wollen|kann|können|darf|dürfen|soll|sollen|sollte|sollten|konnte|konnten|werde|wird|werden|würde|würden|weiß|denke|glaube|hoffe|sage|sagt|sagen|meine|danke|bitte|frage|prüfe|prüfen|spricht|sprechen|erkläre|erklären|suche|suchen|brauche|brauchen|fahre|fahren|gehe|gehen|lerne|lernen|wohne|wohnen|arbeite|arbeiten|arbeitet|spiele|spielen|finde|finden|schreibe|schreiben|komme|kommen|mache|machen|reise|reisen|warte|warten|freue|freuen)\b/u;
  if (actor && finite.test(rest)) return true;
  if (/^(?:der|die|das|ein|eine|mein|meine|unser|unsere)$/u.test(first)) {
    const predicate = /^(?:\p{L}+ ){1,3}(\p{Ll}+)(?=[.!? ])/u;
    return (
      predicate.test(rest) &&
      rest
        .split(" ")
        .slice(1, 4)
        .some((v) => finite.test(v))
    );
  }
  if (
    /^(?:wenn|obwohl|weil|als|bevor|nachdem|falls|da|während|seitdem)$/u.test(
      first,
    )
  )
    return /^(?:ich|wir|er|sie|man|es|du|die|der|das) .+(?:, | )\p{Ll}+ (?:ich|wir|er|sie|man|es|du|die|der|das)\b/u.test(
      rest,
    );
  if (
    !/^(?:morgen|heute|gestern|zuerst|danach|jetzt|dann|deshalb|daher|leider|früher|manchmal|normalerweise|außerdem|hier|dort|später|natürlich|trotzdem|vielleicht)$/u.test(
      first,
    )
  )
    return false;
  return /^(?:\p{Ll}+ (?:ich|wir|er|sie|es|du|man)|(?:ich|wir|er|sie|es|du|man) \p{Ll}+)\b/u.test(
    rest,
  );
}

// Restrict embedded pronouns to unambiguous forms. Sie, Ihr and Du can
// encode politeness or the writer's deliberate choice in correspondence.
function germanEmbedded(word: string, left: string, tail: string) {
  if (/[\r\n]\s*$/u.test(left)) return;
  if (
    /^(?:Dass|Weil|Obwohl|Wenn|Ob|Damit|Falls|Bevor|Nachdem|Während)$/u.test(
      word,
    ) &&
    /\p{L}, $/u.test(left) &&
    /^(?:[Ww]ir|[Ee]r|[Mm]an|[Ii]ch|du|[Ee]s|sie|Sie|der|die|das|mein|meine) .+\p{Ll}(?:[.,!?]|$)/u.test(
      tail,
    )
  )
    return word.toLowerCase();
  if (!/^(?:Wir|Er|Ich|Man|Es)$/u.test(word)) return;
  // Religious texts write Er for God with a capital letter.
  if (
    word === "Er" &&
    /\b(?:Gott(?:es)?|Herrn?|Jesus|Christus|Allah)\b/u.test(left)
  )
    return;
  if (
    /\b(?:dass|weil|obwohl|wenn|ob|damit|falls|bevor|nachdem|während|sobald|solange|als) $/iu.test(
      left,
    ) &&
    /\p{Ll}+(?:en|st|te|t|e|nn|rd|nd|ß|ss|b|rf|ll)(?=[,!.?]|$)/u.test(tail)
  )
    return word.toLowerCase();
  if (
    /\b(?:denke|glaube|hoffe|meine|finde), $/u.test(left) &&
    startsGermanClause(word.toLowerCase(), tail)
  )
    return word.toLowerCase();
}

// Never discard punctuation or reconstruct names from normalized text.
// All reported words preserve their input spelling except the first letter.
export function germanMechanics(text: string, support: Support) {
  if (
    text.length > 900 ||
    !/^[\p{Script=Latin}\p{M}0-9\s,.?!;’'-]+$/u.test(text)
  )
    return;
  const words = mechanicsWords(text);
  if (words.length < 3) return;
  const points: CorrectionPoint[] = [],
    positions: number[] = [];
  let result = "",
    cursor = 0;
  for (const [index, m] of words.entries()) {
    const original = m[0],
      at = m.index!,
      end = at + original.length;
    if (text[at - 1] === "-" || text[end] === "-") continue;
    const left = text.slice(0, at),
      tail = text.slice(end).trimStart();
    const opening =
      !index && !left.trim() && startsGermanClause(original, tail);
    const corrected = opening
      ? original[0]!.toUpperCase() + original.slice(1)
      : germanEmbedded(original, left, tail);
    if (!corrected || corrected === original) continue;
    const explanation = opening
      ? {
          en: "Start a complete written sentence with a capital letter.",
          de: "Schreibe das erste Wort eines vollständigen Satzes groß.",
          fa: "اولین واژهٔ جملهٔ کامل را با حرف بزرگ شروع کن.",
        }
      : {
          en: "This word continues the same sentence. Use a lowercase initial here.",
          de: "Das Wort steht im laufenden Satz. Schreibe es hier klein.",
          fa: "این واژه ادامهٔ همان جمله است. اینجا آن را با حرف کوچک بنویس.",
        };
    result += text.slice(cursor, at) + corrected;
    cursor = end;
    points.push({
      original,
      corrected,
      explanation: explanation[support],
      category: {
        en: "Capitalization",
        fa: "حروف بزرگ و کوچک",
        de: "Groß- und Kleinschreibung",
      }[support],
    });
    positions.push(index);
  }
  if (!points.length || points.length > 6) return;
  return {
    text: result + text.slice(cursor),
    positions,
    points,
    wordCount: words.length,
  };
}

// A copied line may continue a greeting. Capitalization of sie can also
// distinguish ordinary reference from formal address. Give both readings
// when this is the only uncertainty, without suppressing a real repair.
export function isolatedSie(
  response: string,
  corrected: string,
  support: Support,
) {
  if (
    !response.startsWith("sie ") ||
    corrected !== "S" + response.slice(1) ||
    /[.!?]\s+\p{L}/u.test(response)
  )
    return;
  return {
    fa: "اگر جملهٔ تازه‌ای شروع می‌کنی، بنویس Sie. در ادامهٔ جمله یا پس از خطابِ پایان‌یافته با ویرگول، برای «او» یا «آن‌ها» از sie و برای «شما»ی رسمی از Sie استفاده کن.",
    en: "Start a new sentence with Sie. Within a sentence or after a greeting ending in a comma, use sie for ‘she’ or ‘they’ and Sie for formal ‘you’.",
    de: "Am Satzanfang steht Sie. Im laufenden Satz oder nach einer Anrede mit Komma steht sie für eine Frau oder mehrere Personen. Die Höflichkeitsform schreibt man Sie.",
  }[support];
}
