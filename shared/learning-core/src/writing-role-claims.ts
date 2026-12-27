// Compare relationships that can change even when both sentences mention
// the same people, numbers and places. A difference only vetoes an edit;
// matching signatures are never sufficient evidence of a correct answer.
type Language = "en" | "de";

// Match equal-length series, retaining each occurrence. A moved article
// or a newly supplied grammatical ending does not establish a role switch.
function replaced(
  a: string,
  b: string,
  pattern: RegExp,
  conflict: (left: string, right: string) => boolean = (left, right) =>
    left !== right,
) {
  const select = (s: string) => Array.from(s.matchAll(pattern), (m) => m[1]!);
  const left = select(a);
  if (!left.length) return false;
  const right = select(b);
  return (
    left.length === right.length &&
    left.some((value, i) => conflict(value, right[i]!))
  );
}

// Compare a direction at the same place or recipient, even if a separate
// word was inserted before it. Replacing to with for can be a legitimate
// complement repair, so require a reversal involving from in English.
function reversedRoute(a: string, b: string, lang: Language) {
  const direction =
    lang === "en"
      ? /\b(from|to|for) ((?:the |my |his |her |your |our |their |a |an )?[\p{L}-]+)(?=\s|[,.!?;:]|$)/giu
      : /\b(nach|aus|von) ((?:der |dem |den |meiner |meinem |einer |einem )?\p{Lu}[\p{L}-]+)(?=\s|[,.!?;:]|$)/gu;
  const routes = (s: string) =>
    Array.from(s.matchAll(direction), (m) => ({
      prep: m[1]!.toLowerCase(),
      object: m[2]!.toLowerCase(),
    }));
  const before = routes(a);
  if (!before.length) return false;
  const after = routes(b);
  if (before.length !== after.length) return false;
  return before.some(({ object, prep }, i) => {
    const next = after[i]!;
    if (next.object !== object || next.prep === prep) return false;
    return lang === "en"
      ? prep === "from" || next.prep === "from"
      : prep === "nach" || next.prep === "nach";
  });
}

// German can put the object first without moving either noun. Reversing
// both articles swaps the participants even in an otherwise fluent clause.
// An isolated correction such as hilft den → hilft dem stays possible.
function reversedCase(a: string, b: string) {
  const roles = (s: string) => {
    const heads = [];
    for (const m of s.matchAll(
      /(?:^|[\s,])([Dd]e[rmn]|[Ee]in(?:en|em)?) (?:\p{Ll}{2,25}e[nmr]? ){0,2}(\p{Lu}[\p{L}-]+)(?=$|[\s,.!?;:])/gu,
    ))
      heads.push({
        mark: m[1]!.toLowerCase(),
        noun: m[2]!,
        end: m.index! + m[0].length,
        start: m.index!,
      });
    return heads;
  };
  const before = roles(a);
  if (before.length < 2) return false;
  const after = roles(b);
  if (before.length !== after.length) return false;
  for (let i = 1; i < before.length; i++) {
    const first = before[i - 1]!,
      second = before[i]!,
      left = after[i - 1]!,
      right = after[i]!;
    if (
      first.noun !== left.noun ||
      second.noun !== right.noun ||
      first.mark === second.mark ||
      first.mark !== right.mark ||
      second.mark !== left.mark
    )
      continue;
    // A conjunction or a second prepositional phrase may govern an
    // independent case. Require a finite predicate between both heads.
    const predicate =
      /^ (?:\p{Ll}{2,25}(?:t|en|te)|sah|gab|traf|half|rief|nahm)(?: (?:heute|gestern|oft|gerne|immer|hier|jetzt|morgen|auch|noch|nicht|dort)){0,3}$/u;
    if (
      predicate.test(a.slice(first.end, second.start)) &&
      predicate.test(b.slice(left.end, right.start))
    )
      return true;
  }
  return false;
}

// Distinct complements can describe different actions, not two forms
// of one correction. "Stopped talking" does not mean "stopped to talk".
// Compare the construction after the same governor, not arbitrary -ing.
function switchedComplement(a: string, b: string) {
  const signatures = (s: string) =>
    Array.from(
      s.matchAll(
        /\b(stops?|stopp(?:ed|ing)|remember(?:s|ed|ing)?|forget(?:s|ting)?|forgot(?:ten)?|regrets?|regrett(?:ed|ing)|try|tries|tried|trying|(?:go|goes|went|gone|going) on) (to [a-z]+|[a-z]{2,}ing)\b/giu,
      ),
      (m) => {
        const verb = m[1]!.toLowerCase();
        const head = verb.endsWith(" on")
          ? "go"
          : verb.startsWith("tr")
            ? "try"
            : verb.slice(0, 3);
        return { head, infinitive: /^to /iu.test(m[2]!) };
      },
    );
  const x = signatures(a),
    y = signatures(b);
  if (
    x.length === y.length &&
    x.some(
      ({ head, infinitive }, i) =>
        head === y[i]!.head && infinitive !== y[i]!.infinitive,
    )
  )
    return true;
  // Used to + verb and be/get used to + -ing express different ideas.
  // Merely fixing the -ing form after an existing be is still permitted.
  const habitual = (s: string) =>
    Array.from(
      s.matchAll(
        /\b(?:(am|is|are|be|was|were|get|got|getting|become|became|been) )?used to ([a-z]+)/giu,
      ),
      (m) => !!m[1],
    );
  const left = habitual(a),
    right = habitual(b);
  return (
    left.length === right.length && left.some((value, i) => value !== right[i])
  );
}

// A bare little or few can emphasize scarcity, while a little/a few
// asserts some quantity. Also distinguish the size of a group from its
// members in "the number of" vs "a number of".
function quantityReading(a: string, b: string) {
  const readings = (s: string) =>
    Array.from(
      s
        .toLowerCase()
        .matchAll(/\b(?:(a|the|very) )?(few|little|number of) (?=[a-z])/gu),
      (m) => m[2] + "/" + (m[1] ?? ""),
    );
  const left = readings(a),
    right = readings(b);
  return left.length === right.length && left.some((x, i) => x !== right[i]);
}

// Preserve an existing singular/plural pairing across the two sides
// of a verb. A change to just the verb leaves the noun count unchanged.
function changedHeadNumber(a: string, b: string) {
  const heads = (s: string) =>
    Array.from(
      s
        .toLowerCase()
        .matchAll(
          /\b(?:the|his|her|my|our|your|their) ([a-z]{3,}) (who|whom|which|that|whose|is|are|was|were|has|have|does|do|seem|seems|remain|remains)\b/gu,
        ),
      (m) => m[1]!,
    );
  const left = heads(a),
    right = heads(b);
  if (left.length !== right.length) return false;
  const plural = (one: string, many: string) =>
    one + "s" === many ||
    one + "es" === many ||
    (/[^aeiou]y$/u.test(one) && one.slice(0, -1) + "ies" === many);
  return left.some((head, i) => {
    const next = right[i]!;
    // Only the direction toward the ordinary uncountable form is
    // compatible. This does not propose a rewrite in a specialist sense.
    if (
      /^(?:information|advice|equipment|furniture|evidence)$/u.test(next) &&
      head === next + "s"
    )
      return false;
    return plural(head, next) || plural(next, head);
  });
}

// A German first object with an unmarked name or feminine noun can
// change roles when only *one* masculine article changes. Require a
// bounded active transitive verb and allow other unambiguous case fixes.
function exchangedActor(a: string, b: string) {
  const clause =
    /(?:^|[ ,])((?:[Dd]er|[Dd]en|[Dd]ie|[Mm]eine|[Ss]eine|[Ii]hre|[Uu]nsere|[Dd]eine) )?((?:\p{Lu}|(?<=und |aber |oder )\p{Ll})[\p{L}-]+) (besucht|sieht|sah|trifft|traf|fragt|fragte|bittet|bat|ruft|rief|kennt|kannte|liebt|holt|holte|unterrichtet|prüft|versteht|grüßt|sucht|suchte|findet|fand|unterstützt|braucht|bezahlte?) ((?:der|den|die|meine|seine|ihre|unsere|deine) )?(\p{Lu}[\p{L}-]+)(?=[,.!?; ]|$)/gu;
  const roles = (s: string) =>
    Array.from(s.matchAll(clause), (m) => {
      const article = (t: string | undefined) =>
        /^de[rn] $/iu.test(t ?? "") ? t!.toLowerCase() : "";
      const left = article(m[1]),
        right = article(m[4]);
      return {
        key: m[2] + " " + m[3] + " " + m[5],
        role: left && right ? "" : left || right,
      };
    });
  const x = roles(a),
    y = roles(b);
  return (
    x.length === y.length &&
    x.some(
      ({ key, role }, i) =>
        role && y[i]!.role && key === y[i]!.key && role !== y[i]!.role,
    )
  );
}

// Dative plural -n can also be the only signal that the recipient
// changed. An ill-formed "den Schüler" before an added -n is different.
function changedRecipientCount(a: string, b: string) {
  const recipients = (s: string) =>
    Array.from(
      s.matchAll(
        /\b(dem|den) (?:\p{Ll}+en )?(\p{Lu}[\p{L}-]+)(?=[,.!?; ]|$)/gu,
      ),
      (m) => ({ article: m[1]!, word: m[2]! }),
    );
  const left = recipients(a),
    right = recipients(b);
  const pair = (single: string, many: string) =>
    single + "n" === many || (single.endsWith("n") && single === many);
  if (left.length !== right.length) return false;
  return left.some(({ article, word }, i) => {
    const next = right[i]!;
    return (
      article !== next.article &&
      (article === "dem" ? pair(word, next.word) : pair(next.word, word))
    );
  });
}

// Guard direction and deadlines with a local complement. Fusing zu dem
// into zum does not itself change the route.
function germanCircumstances(a: string, b: string) {
  const direction = (s: string) =>
    Array.from(
      s.matchAll(
        /\b(zur|zum|vom|zu de[mr]|von de[mr]) (\p{Lu}[\p{L}-]+)(?=\s|[,.!?;:]|$)/gu,
      ),
      (m) => ({ from: m[1]!.startsWith("v"), place: m[2] }),
    );
  const x = direction(a),
    y = direction(b);
  if (
    x.length === y.length &&
    x.some(({ place, from }, i) => place === y[i]!.place && from !== y[i]!.from)
  )
    return true;
  if (
    replaced(
      a,
      b,
      /\b(nach|in|vor|seit|für) (?=(?:\d+|[a-zäöüß]+) (?:Sekunden?|Minuten?|Stunden?|Tage?n?|Wochen?|Monate?n?|Jahren?)\b)/gu,
    )
  )
    return true;
  // Preserve reported speech and counterfactual mood across inflection
  // fixes. A direct person correction such as "ich hat" is not a report.
  if (
    replaced(
      a,
      b,
      /\b(hätt(?:e|en|est|et)|hatt(?:e|en|est|et)|wär(?:e|en|st|t)|war(?:en|st|t)?)\b/giu,
      (x, y) =>
        x[0]!.toLowerCase() === y[0]!.toLowerCase() &&
        x.includes("ä") !== y.includes("ä"),
    )
  )
    return true;
  if (
    replaced(
      a,
      b,
      /\b(sei|seien|ist|sind)\b/gu,
      (x, y) => /^sei/u.test(x) !== /^sei/u.test(y),
    )
  )
    return true;
  return replaced(
    a,
    b,
    /(?:\b(?:[Ee]r|[Ss]ie|[Ee]s|[Mm]an)|(?!Ich\b)\p{Lu}\p{Ll}{2,}) (habe|hat)\b/gu,
  );
}

function englishRelation(a: string, b: string) {
  if (
    switchedComplement(a, b) ||
    quantityReading(a, b) ||
    changedHeadNumber(a, b)
  )
    return true;
  // A definite count with a relative clause is not a request to choose
  // between plural and singular. Explicit cues like "two man" are different.
  if (
    replaced(
      a,
      b,
      /\b(?:the|my|his|her|your|our|their) (men|man|woman|women|child|children|people|person|mouse|mice)(?= (?:who|that|which|whom|whose)\b)/giu,
      (x, y) => x.toLowerCase() !== y.toLowerCase(),
    )
  )
    return true;
  if (
    replaced(
      a,
      b,
      /\b(?:and|but|or|that|while|if|because|when|since|although|whether|unless|until|after|before|whereas) (he|she|we|you|they|I|it)(?= [\p{L}’'-]+)/giu,
      (x, y) => x.toLowerCase() !== y.toLowerCase(),
    )
  )
    return true;
  // Numbers written in words also distinguish the amount from the result.
  if (
    replaced(
      a,
      b,
      /\b(by|to) (?=(?:\d+(?:[,.]\d+)?|(?:[a-z]+[- ])?[a-z]+) (?:per cent|percent|percentage points?|dollars?|euros?|pounds?|million|billion|thousand)\b)/gu,
    )
  )
    return true;
  return reversedRoute(a, b, "en");
}

function germanRelation(a: string, b: string) {
  if (
    exchangedActor(a, b) ||
    changedRecipientCount(a, b) ||
    germanCircumstances(a, b)
  )
    return true;
  // Sie and sie inside a sentence can address different people. Never
  // infer a switch to formal address from otherwise identical spelling.
  if (
    replaced(
      a,
      b,
      /\s([Ss]ie|[Ii]hnen|[Ii]hr(?:e|en|er|em|es)?)(?=$|[\s,.!?;:])/gu,
      (x, y) => x !== y && x.toLowerCase() === y.toLowerCase(),
    )
  )
    return true;
  if (
    replaced(
      a,
      b,
      /\b(?:und|oder|aber|weil|obwohl|wenn|dass|bevor|ob|während|nachdem) (er|sie|ich|wir|du|es|man)(?= \p{L})/giu,
      (x, y) => x.toLowerCase() !== y.toLowerCase(),
    )
  )
    return true;
  // A detached particle can reverse the event even with the same verb
  // stem. A movement into a subordinate clause is not a replacement.
  if (
    replaced(
      a,
      b,
      /\s(ein|aus|auf|um|an|ab|zu|weg|vor|nach|mit|zurück|hin|her|los|fort)(?=\s*(?:[,.!?;:]|$)| (?:und|aber|oder|weil|obwohl|wenn|dass|bevor) )/gu,
    )
  )
    return true;
  if (replaced(a, b, /\b(schon|schön)\b/gu)) return true;
  if (
    replaced(
      a,
      b,
      /\b(um|auf|von) (?=(?:\d+(?:[,.]\d+)?|\p{Ll}+) *(?:%|Prozent(?:punkte?)?|Euro|Dollar|Millionen|Milliarden))/gu,
    )
  )
    return true;
  return reversedRoute(a, b, "de") || reversedCase(a, b);
}

// Token-offset feedback can omit the language. In that case run both
// checks. Only compare readings inside the same original sentence.
export function changedRelationship(
  source: string,
  next: string,
  language?: Language,
) {
  return (
    (language !== "de" && englishRelation(source, next)) ||
    (language !== "en" && germanRelation(source, next))
  );
}
