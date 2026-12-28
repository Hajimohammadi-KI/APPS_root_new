import { nounGender } from "./german-noun-review";
import { germanVerbForms } from "./german-verb-table";

// "Ich habe das Buch gelesen, das du mir gegeben hast": das goes back to
// Buch, even though the participle stands in between. Changing it to dass
// would leave the second verb without its object.
const intransitive = new Set(
  "kommen ankommen mitkommen zurückkommen gehen weggehen ausgehen bleiben schlafen einschlafen aufwachen aufstehen arbeiten wohnen reisen abreisen sterben fallen stehen sitzen liegen warten lachen weinen aussehen funktionieren regnen schneien umziehen".split(
    " ",
  ),
);
const lemma = (word: string) => germanVerbForms(word)[0]?.[0] ?? word;
const noun = /^\p{Lu}[\p{L}-]+$/u;

/** Can the noun in front, or a word such as etwas, be what das refers to? */
function antecedent(before: string) {
  // "Das Kind hat gesagt, …", "Das Beispiel zeigt, …": the noun is the
  // subject and the verb still needs its content. "Das Buch ist gut, …" and
  // "Das Buch habe ich gelesen, …" are different.
  if (
    /^\p{Lu}\p{Ll}*(?: \p{Ll}+)? \p{Lu}[\p{L}-]+ \p{Ll}+(?: (?:mir|dir|ihm|ihr|uns|euch|ihnen|Ihnen|nicht|auch|schon|immer|oft|heute|gestern|noch|nie))*(?: (?:gesagt|gemeint|geglaubt|gedacht|gehofft|gewusst|gezeigt|berichtet|geschrieben|erzählt|gehört|gelesen|gesehen|erfahren))?$/u.test(
      before,
    ) &&
    !/(?:^| )(?:ist|sind|war|waren) /u.test(before)
  )
    return false;
  if (
    /(?:^| )(?:[Ee]twas|[Aa]lles|[Nn]ichts|[Vv]ieles|[Mm]anches|[Ww]eniges|[Dd]asjenige|k?eine?s|jedes|jenes|dieses|welches)(?= |$)/u.test(
      before,
    )
  )
    return true;
  const words = before.split(" ");
  return words.some((word, i) => {
    if (!noun.test(word)) return false;
    // "am Telefon gesagt", "im Internet gelesen" tell where the news is from.
    if (
      /^(?:Telefon|Internet|Radio|Fernsehen|Netz)$/u.test(word) &&
      /^(?:am|im|vom|ins|beim)$/u.test(words[i - 1] ?? "")
    )
      return false;
    const gender = nounGender(word);
    if (gender) return gender === "n";
    // An unknown word is a noun only behind an article or an adjective.
    return (
      i > 0 &&
      (/^(?:das|dem|(?:k?ein|mein|dein|sein|ihr|unser|euer)(?:em)?)$/iu.test(
        words[i - 1]!,
      ) ||
        /^\p{Ll}+es$/u.test(words[i - 1]!) ||
        (/^\p{Ll}+en?$/u.test(words[i - 1]!) &&
          /^(?:das|dem|(?:k?ein|mein|dein|sein|ihr|unser)em)$/iu.test(
            words[i - 2] ?? "",
          )))
    );
  });
}

/** "Hunger hat", "kein Geld haben", but not "in Berlin hat". */
function ownObject(words: string[]) {
  const last = words.at(-1) ?? "";
  if (
    !noun.test(last) ||
    /^(?:Morgen|Vormittag|Mittag|Nachmittag|Abend|Nacht|Tag|Woche|Monat|Jahr|Sommer|Winter|Mal|Uhr)$/u.test(
      last,
    )
  )
    return false;
  return !words
    .slice(-4, -1)
    .some((w) =>
      /^(?:in|im|ins|an|am|ans|auf|aus|bei|beim|mit|nach|von|vom|zu|zum|zur|vor|für|über|unter|neben|hinter|zwischen|gegen|ohne|durch|seit|um)$/u.test(
        w,
      ),
    );
}

/** Does the clause leave no role open that das could fill? */
function complete(clause: string) {
  const words = clause.split(" ");
  const last = words.at(-1)!;
  const own = /^(?:ich|du|er|sie|es|wir|ihr|Sie|man)$/u.test(words[0]!);
  const inner = words.slice(1, -1);
  if (
    /^(?:bin|bist|ist|sind|seid|war|warst|waren|wart|wäre|wären)$/u.test(last)
  )
    // "er krank ist", but not "es ist", "er immer war" or "es wert ist"
    return inner.some(
      (w) =>
        !/^(?:immer|noch|schon|heute|nie|nicht|hier|dort|damals|früher|sonst|jetzt|auch|einmal|einst|gewesen|geworden|wert|der|die|das|mein|meine|sein|seine|ihr|ihre)$/u.test(
          w,
        ),
    );
  if (/^(?:wird|wirst|werde|werden|wurde|wurden)$/u.test(last)) {
    const passive = inner.at(-1) ?? "";
    // "bekommen wird" can also be the future of a verb with an object.
    return (
      /(?:t|en)$/u.test(passive) &&
      germanVerbForms(passive).some((r) => r[1] === "participle") &&
      lemma(passive) !== passive
    );
  }
  if (/^(?:habe|hast|hat|haben|habt|hatte|hattest|hatten)$/u.test(last)) {
    const names = inner.filter((w) => noun.test(w)).length;
    if (names >= (own ? 1 : 2) && ownObject(inner)) return true;
  }
  const main =
    /^(?:kann|kannst|können|könnt|konnte|konnten|muss|musst|müssen|müsst|musste|mussten|will|willst|wollen|wollt|wollte|wollten|soll|sollst|sollen|sollt|sollte|sollten|darf|darfst|dürfen|dürft|durfte|durften|möchte|möchtest|möchten|möchtet|habe|hast|hat|haben|habt|hatte|hatten)$/u.test(
      last,
    )
      ? (inner.at(-1) ?? "")
      : last;
  if (intransitive.has(main) || intransitive.has(lemma(main))) return true;
  // "ich ihn kenne": the object is already there.
  return (
    own &&
    inner.some((w) => /^(?:ihn|mich|dich)$/u.test(w)) &&
    /^(?:kenn|kann|lieb|mag|mög|moch|besuch|treff|triff|traf|getroffen|versteh|verstand|brauch|vermiss|hass|anruf|angeruf|einlad|eingelad|lädt|abhol|abgeholt)/u.test(
      main,
    )
  );
}

export const relativeDas = (before: string, clause: string) =>
  antecedent(before) && !complete(clause);
