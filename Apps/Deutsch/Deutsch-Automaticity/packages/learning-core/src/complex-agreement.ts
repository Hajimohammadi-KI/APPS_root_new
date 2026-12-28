import type { WritingIssue } from "./writing-rules";

// Open writing has no answer key. A number change is justified only by a
// complete subject and a matching finite-verb slot, never the closest noun.
type Language = "en" | "de";
type Support = Language | "fa";
type Subject = { noun: string; plural: boolean; rest: string };
const words = (s: string) => new Set(s.split(" "));
// Neighbour/neighbor have both dialect spellings. Only an independently
// established finite position below can license a change to live/lives.
const enSingular = words(
  "quality result report price effect impact outcome finding study survey question conclusion decision proposal analysis number evidence cause reason extent objection application consequence interpretation value significance influence reliability accuracy availability cost risk benefit rate size problem solution observation difference change estimate request measure approach argument situation policy method assumption author response order requirement distinction neighbour neighbor colleague",
);
const enPlural = words(
  "results reports prices effects outcomes findings studies surveys questions conclusions decisions proposals analyses objections applications consequences interpretations values costs risks benefits rates problems solutions observations differences changes estimates requests measures approaches arguments policies methods assumptions authors responses orders requirements students people patients books keys letters papers figures participants employees volunteers researchers scientists teachers members candidates applicants shares factors reasons restrictions documents reviewers alternatives trials conditions groups neighbours neighbors colleagues",
);
const enModifier =
  /^(?:(?:main|new|recent|original|published|initial|revised|proposed|final|latest|previous|current|independent|additional|preliminary|two|three|four|five|both|several|many|first|second|last|available|remaining|different|long-term|potential|possible|financial|economic|overall|reported|unexpected|major|relevant|limited|important)\s+){0,3}/u;

// The article in "a number of" changes the controller. Ambiguous collectives
// (team, staff, data, etc.) and lists cannot establish a unique reading.
function englishHead(input: string): Subject | undefined {
  // Two singular alternatives agree in number. Stop if either is a list,
  // collective or plural, where proximity and dialect can change the choice.
  const alternatives =
    /^Neither (?:the|our|my|their) (?:(?:first|original|new|initial|revised|second|final) )?(report|document|proposal|article|version|study|analysis) nor (?:the|its|our|my|their) (?:(?:first|original|new|initial|revised|second|final) )?(report|document|proposal|article|version|study|analysis)(?=\s+contains?\s+)/u.exec(
      input,
    );
  if (alternatives)
    return {
      noun: alternatives[2]!,
      plural: false,
      rest: input.slice(alternatives[0].length),
    };
  // An initial possessive belongs to this sentence, even in a long draft.
  const opening =
    /^(?:(?:Although|Even though|While|Despite|Because|Since|If|As|After|Before)\s+[^,;:.!?]{2,130},\s+)?(The|the|A|a|An|an|One|one|Our|our|Their|their|Its|its|My|my|Your|your|His|his|Her|her|These|these|Those|those)\s+/u.exec(
      input,
    );
  if (!opening) return;
  const article = opening[1]!.toLowerCase();
  const head = input.slice(opening[0].length).replace(enModifier, "");
  // In "one of the reasons", only the outer controller is singular.
  // Require a known plural complement before consuming this partitive.
  const oneOf = article === "one" && head.startsWith("of ");
  const noun = oneOf ? "one" : /^[a-z]+(?=\s|,)/u.exec(head)?.[0];
  if (!noun) return;
  // “The people” can name a single legal or political concept. Keep
  // people in complements (number of people), never as proof on its own.
  if (noun === "people") return;
  let plural = enPlural.has(noun);
  if (!oneOf && !plural && !enSingular.has(noun)) return;
  let rest = oneOf
    ? input.slice(opening[0].trimEnd().length)
    : head.slice(noun.length);
  const numberOf = noun === "number" && /^\s+of\s+/u.test(rest);
  if (numberOf && article === "a") plural = true;
  else if (
    (plural && ["a", "an", "one"].includes(article)) ||
    (!plural && ["these", "those"].includes(article))
  )
    return;
  // Only skip bounded, known prepositional complements. In particular do
  // not skip "and", "or", a possessive, or a verb governing another clause.
  for (let n = 0; n < 2; n++) {
    const prep =
      /^\s+(of|in|to|on|for|from|by|about)\s+(?:(?:the|an?|this|these|those|our|their|my|your)\s+)?/u.exec(
        rest,
      );
    if (!prep) break;
    const tail = rest.slice(prep[0].length).replace(enModifier, "");
    const complement = /^[a-z]+(?=\s|,)/u.exec(tail)?.[0];
    if (
      !complement ||
      (!enPlural.has(complement) &&
        !enSingular.has(complement) &&
        !enComplements.has(complement))
    )
      break;
    if ((oneOf || numberOf) && n === 0 && !enPlural.has(complement)) return;
    rest = tail.slice(complement.length);
  }
  return {
    noun: numberOf && article === "a" ? "a number of" : noun,
    plural,
    rest,
  };
}
const enComplements = words(
  "investigation experiment samples team data population tests research materials sources errors records readings",
);

// Keep the boundaries of restrictive clauses explicit. In "... that the
// student was reading were ..." the first auxiliary belongs to the student.
// A missing second predicate or a coordinated subject leaves no safe slot.
function englishPredicate({ rest, noun }: Subject) {
  // Both "what" clauses must contain a complete passive. Never jump
  // across a bare "and" that might be joining two main subjects.
  if (noun === "distinction" || noun === "difference") {
    const pair =
      /^\s+between\s+what\s+(?:was|had been|has been|is)\s+(?:promised|proposed|requested|expected|planned|agreed|reported)\s+and\s+what\s+(?:(?:could|can|would|might)\s+(?:actually\s+)?be|was|had been|has been|is)\s+(?:delivered|provided|done|agreed|implemented|achieved|offered|reported)(?=\s)/u.exec(
        rest,
      );
    if (pair) return rest.slice(pair[0].length);
  }
  const aside =
    /^,\s*(?:which|who|whose|where|when|neither of whom|both of which|each of which|despite|including|however|together with|along with|as well as|in contrast to|according to|unlike|rather than|in particular|though|although)\b[^,;:.!?]{1,160},(?=\s)/u.exec(
      rest,
    );
  if (aside) return rest.slice(aside[0].length);
  // Participial labels may contain quoted words, but never a verb within the label.
  const label =
    /^\s+(?:labelled|labeled|marked|called)\s+(?:‘[^‘’]{1,60}’|“[^“”]{1,60}”|"[^"]{1,60}")(?=\s)/u.exec(
      rest,
    );
  if (label) return rest.slice(label[0].length);
  const modifier =
    /^\s+(?:submitted|prepared|approved|provided|proposed|published|issued|written|requested|revised|presented|received|reported|reviewed)\s+by\s+(?:the\s+)?(?:(?:two|three|independent|external|original|first|second)\s+){0,2}(?:reviewers?|authors?|students?|committee|researchers?|editor|team|board|department)(?=\s)/u.exec(
      rest,
    );
  if (modifier) return rest.slice(modifier[0].length);
  // Match a complete embedded question including its object. An absent
  // object is not permission to promote the subordinate verb to the matrix.
  if (noun === "extent") {
    const extent =
      /^\s+to which (?:earlier|recent|previous|proposed|these|the) (?:policies|revisions|decisions|changes|measures) (?:may|might|could) have (?:affected|influenced|changed) (?:turnout|prices|demand|supply|employment|participation|results|outcomes)(?=\s+remains?\s+)/u.exec(
        rest,
      );
    if (extent) return rest.slice(extent[0].length);
  }
  const question =
    noun === "question" &&
    /^\s+of\s+whether\s+(?:the\s+)?[a-z]+\s+(?:is|are|seems?|remains?)\s+(?:reliable|valid|relevant|accurate|available|possible|necessary|correct|effective)(?=\s)/u.exec(
      rest,
    );
  if (question) return rest.slice(question[0].length);
  // The relative must contain a supported finite construction before the
  // matrix verb. Do not treat an auxiliary followed by a participle as two verbs.
  const embedded =
    /^\s+(?:(?:that|which|who|whom|why|to which)\s+)?(?:(?:(?:the|my|our|their|his|her|your)\s+(?:sister|brother|teacher|author|editor|team|committee|student|reviewer|analyst|researchers?|participants?)|[A-Z][a-z]+|I|you|we|they|he|she)\s+(?:ordered|left|received|published|proposed|requested|reviewed|presented|abandoned|submitted|suggested|collected|described|found|made)|(?:were|was|are|is)\s+(?:introduced|published|submitted|collected|presented|requested|accepted|received|described|proposed|made)|(?:need|require)\s+(?:more\s+)?(?:time|support|attention)|(?:subsequent|earlier|proposed|recent|the|these)\s+(?:revisions|changes|measures|restrictions|policies|decisions|findings)\s+(?:may|might|could)\s+have\s+(?:influenced|affected|altered|changed))(?=\s)/u.exec(
      rest,
    );
  if (!embedded) return rest;
  return rest
    .slice(embedded[0].length)
    .replace(
      /^(?:\s+(?:(?:in|for|by|on|at|during)\s+)?(?:(?:the|my|their|his|her|our|this|last|previous)\s+)?(?:year|month|week|day|[12]\d{3}|January|February|March|April|May|June|July|August|September|October|November|December|class|kitchen|office|table|meeting|study|proposal|outcome|report|yesterday|recently))(?=\s)/u,
      "",
    );
}

// German articles alone do not identify number. Accept only named
// nominative heads, then consume a delimited genitive or prepositional phrase.
const deHeads: Record<string, Set<string>> = {
  Der: words(
    "Einfluss Preis Anteil Anstieg Rückgang Bericht Umfang Unterschied Zusammenhang Effekt Antrag Wert Grund",
  ),
  Die: words(
    "Zahl Anzahl Ursache Qualität Wirkung Frage Annahme Lage Entscheidung Entwicklung Bedeutung Möglichkeit Untersuchung Studie Folge Bewertung Auswirkung Auswertung Stabilität Zuverlässigkeit Aussage Regelung Schlussfolgerung Frau",
  ),
  Das: words(
    "Ergebnis Problem Ziel Risiko Ausmaß Verfahren Beispiel Verhältnis",
  ),
};
// Only attested plural heads can control an inserted participial modifier.
const dePlural = words(
  "Ergebnisse Folgen Auswirkungen Studien Untersuchungen Gründe Daten Kosten Maßnahmen Änderungen Berichte Unterlagen Anträge Briefe Hinweise Vorbehalte Erkenntnisse Zahlen Beobachtungen Ursachen Fragen Probleme Unterschiede Entscheidungen Vorschläge Antworten Risiken Befunde Aussagen Dokumente Anforderungen Preise Lösungen Schlussfolgerungen Bedingungen Teilnehmerinnen Forschungen Einwände",
);
function germanHead(input: string): Subject | undefined {
  const first =
    /^(Der|Die|Das)\s+(?:(?:neue|neuen|ersten|wichtigsten|wichtigste|jüngsten|aktuellen|bisherigen|vorläufigen|vorliegenden|beiden|letzten|genannten|(?:(?:bereits|jüngst|kürzlich|gestern|heute) )?(?:eingereichten|beschlossenen|veröffentlichten|geprüften))\s+)?(\p{Lu}\p{Ll}+)(?=[,\s])/u.exec(
      input,
    );
  if (!first) return;
  const noun = first[2]!,
    article = first[1]!;
  const plural = article === "Die" && dePlural.has(noun);
  if (!plural && !deHeads[article]?.has(noun)) return;
  let rest = input.slice(first[0].length);
  const complement =
    /^\s+(?:der|des|dieser|dieses|auf die|auf den|auf das|von|für die|für das|über die|aus der|in der|zu den)\s+(?:(?:beiden|neuen|letzten|aktuellen|ersten|vorliegenden|eingereichten|bisherigen|zahlreichen|untersuchten)\s+){0,2}\p{Lu}\p{Ll}+(?=[\s,])/u;
  for (let n = 0; n < 2; n++) rest = rest.replace(complement, "");
  // Only "zwischen" licenses the paired complement. An ordinary und may
  // introduce a second subject, so it must never be swallowed here.
  if (/^(?:Zusammenhang|Unterschied|Unterschiede|Verhältnis)$/u.test(noun))
    rest = rest.replace(
      /^\s+zwischen\s+\p{Lu}\p{Ll}+\s+und\s+\p{Lu}\p{Ll}+(?=\s)/u,
      "",
    );
  // A comma on both sides is essential. The embedded verb, including
  // reported speech in Konjunktiv I or II, is never itself a candidate.
  rest = rest.replace(
    /^,\s*(?:dass|ob|inwieweit|warum|wie|wo|was|wer|die|der|das|den|dem|deren|dessen|welche|auf die|mit denen|trotz|ungeachtet|auch wenn|sofern|nachdem)\s+[^,;:.!?]{1,160},(?=\s)/u,
    "",
  );
  return { noun, plural, rest };
}

// Restrict German verb-first ambiguity. "Die Ergebnisse hat die Firma
// geprüft" starts with the object. A copular predicate can also control
// number ("Die Ursache sind die Kosten"). Never swap those participants.
function germanTail(verb: string, after: string) {
  const tail = after.trim().split(/[,;:.!?]/u, 1)[0]!;
  if (!tail) return false;
  // These adverbs can precede a passive participle but cannot be subjects.
  const predicate = tail.replace(
    /^(?:(?:noch|nicht|bereits|vorerst|inzwischen|weiterhin|keineswegs|vorläufig|erst|schon|sehr|bisher|auch|zunächst|bis heute|fast|weitgehend|nahezu|offenbar|leider|wieder|kaum|völlig|immer|daher|damit|nun|jetzt|jetzt noch|heute|derzeit|weiter|bald|lange|gestern|jedoch|einzeln|systematisch)\s+){0,6}/u,
    "",
  );
  if (/^(?:hat|haben|hatte|hatten)$/u.test(verb)) {
    return /^(?:sich\s+(?:(?:seit\s+[12]\d{3}|in den (?:vergangenen|letzten) Jahren|im letzten Jahr|seitdem|deutlich|erheblich|kaum|fast|mehr als)\s+){0,3}(?:verdoppelt|verändert|verbessert|erhöht|verringert|bestätigt|verschlechtert|halbiert)|(?:uns|mich|ihn|dich)\s+(?:nachdenklich|aufmerksam|nervös|neugierig)\s+gemacht)$/u.test(
      predicate,
    );
  }
  // A past passive requires the same number agreement as a present one.
  if (/^(?:wird|werden|wurde|wurden)$/u.test(verb)) {
    return /^(?:(?:durch|von|mit)\s+(?:(?:die|den|der|das|dem)\s+)?\p{Lu}\p{Ll}+\s+)?(?:(?:kaum|nicht|noch|bereits|weiterhin)\s+){0,3}(?:veröffentlicht|geprüft|gestützt|bestätigt|untersucht|erwartet|berücksichtigt|vorgestellt|diskutiert|abgelehnt|erklärt|unterschätzt|überschätzt|abgeschlossen|analysiert|bewertet)$/u.test(
      predicate,
    );
  }
  // Keep the entire degree comparison together, including "als erwartet".
  return /^(?:offen|klar|unklar|unbekannt|bekannt|unverändert|unbeantwortet|(?:(?:deutlich|wesentlich|erheblich|viel|etwas) )?(?:höher|niedriger|geringer|größer|kleiner) als (?:erwartet|geplant|angenommen|befürchtet)|bewiesen|unbewiesen|unbestätigt|vorläufig|wichtig|notwendig|relevant|plausibel|fraglich|umstritten|entscheidend|deutlich|eindeutig|zuverlässig|unvollständig|verfügbar|richtig|falsch|abzuwarten|ausgeräumt|angekommen|eingetroffen|bestätigt|verständlich|nachvollziehbar|zufriedenstellend|überzeugend|unsicher|stabil|müde|überraschend|(?:veröffentlicht|vorgestellt|geprüft|erfasst|eingereicht|ausgewertet)(?: worden)?|(?:schwer|leicht|kaum) zu (?:beurteilen|verstehen|erklären|erkennen|bewerten))$/u.test(
    predicate,
  );
}

// Keep tense and modality unchanged. No spelling-based guessing of
// irregular verbs, German reported speech or English irrealis forms.
const paradigms = {
  // Exclude support and increase, which often head nominal compounds.
  en: "is/are was/were has/have does/do remains/remain depends/depend seems/seem requires/require appears/appear suggests/suggest shows/show indicates/indicate explains/explain differs/differ lives/live contains/contain",
  de: "ist/sind war/waren hat/haben hatte/hatten wird/werden wurde/wurden bleibt/bleiben",
};
function inspect(text: string, language: Language) {
  const head = language === "en" ? englishHead(text) : germanHead(text);
  if (!head) return;
  const rest = language === "en" ? englishPredicate(head) : head.rest;
  const finite = /^(\s+)([a-zäöüß]+)(?=\s)/u.exec(rest);
  if (!finite) return;
  const verb = finite[2]!;
  const forms = paradigms[language]
    .split(" ")
    .find((p) => p.split("/").includes(verb))
    ?.split("/");
  if (!forms) return;
  const target = forms[head.plural ? 1 : 0]!;
  if (verb === target) return;
  const after = rest.slice(finite[0].length);
  if (language === "de" && !germanTail(verb, after)) return;
  if (language === "en") {
    // Exclude the adjective "live" in a broadcast title and noun "lives".
    // Restrict contain to concrete objects rather than a second finite verb.
    if (
      /^lives?$/u.test(verb) &&
      (!/^(?:neighbou?rs?|colleagues?)$/u.test(head.noun) ||
        !/^\s+(?:upstairs|downstairs|next door|nearby|abroad|in|on|at|near|with|here|there)\b/u.test(
          after,
        ))
    )
      return;
    if (
      /^contains?$/u.test(verb) &&
      !/^\s+(?:an?|the|any|no|some|several|two|three|information|details|evidence|figures)\b/u.test(
        after,
      )
    )
      return;
    // "The results show ..."  is a finite use, but "the results
    // show" can be a noun. Avoid titles, bare fragments and verb stacks.
    if (
      !/^\s+[A-Za-z0-9]/u.test(after) ||
      /^\s+(?:and|or|that\s+(?:the\s+)?(?:report|proposal)\s+(?:remain|be))\b/u.test(
        after,
      )
    )
      return;
    if (
      verb === "were" &&
      /^(?:If|As if|Even if|Though|Although)\b/u.test(text)
    )
      return;
  }
  return {
    start: text.length - rest.length + finite[1]!.length,
    verb,
    target,
    head,
  };
}

// The pilot can only present one specific supported change to a reviewer.
// Every untouched character, including a quote or a second verb, must match.
export function supportsNumberEdit(
  language: Language,
  text: string,
  proposal: string,
) {
  return clauses(text, language).some(
    ({ start, verb, target }) =>
      text.slice(0, start) + target + text.slice(start + verb.length) ===
      proposal,
  );
}
function clauses(text: string, language: Language) {
  const result = [];
  if (text.length > 12000) return [];
  // Treat hard wrapping as whitespace. Splitting after "I wish" or "I
  // recommend that" can make a correct subordinate look like a statement.
  for (const m of text.matchAll(/[^.!?;]+/gu)) {
    const raw = m[0],
      source = raw.trim();
    if (!source || source.length > 600 || text[m.index + raw.length] === "?")
      continue;
    const reading = inspect(source, language);
    if (reading)
      result.push({
        ...reading,
        start: m.index + raw.indexOf(source) + reading.start,
      });
  }
  return result;
}

// Return ordinary ungraded draft issues so duplicate detection, conflict
// checks and the second pass all operate on the original UTF-16 offsets.
export function complexAgreement(
  text: string,
  language: Language,
  support: Support,
): WritingIssue[] {
  return clauses(text, language).map(({ start, head, verb, target }) => {
    const noun = head.noun;
    const message = {
      en: `The subject “${noun}” takes the ${head.plural ? "plural" : "singular"} form “${target}”. An intervening phrase does not change it.`,
      de: `Das Subjekt „${noun}“ verlangt hier den ${head.plural ? "Plural" : "Singular"} „${target}“. Der Einschub ändert das nicht.`,
      fa: `فاعل «${noun}» در این جمله ${head.plural ? "جمع" : "مفرد"} است. فعل «${target}» با همین فاعل هماهنگ می‌شود، حتی اگر عبارت دیگری میان آن‌ها باشد.`,
    }[support];
    return {
      ruleId: "subjectNumber",
      original: verb,
      replacement: target,
      start,
      end: start + verb.length,
      message,
    };
  });
}
