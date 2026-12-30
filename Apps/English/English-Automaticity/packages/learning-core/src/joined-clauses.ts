import { englishReading } from "./english-verb-table";
import { germanVerbForms } from "./german-verb-table";

// "Er liest und du sucht deine Brille": each half is a sentence of its own,
// so whatever is wrong in it is wrong here too. Find such halves. Wherever
// the words after und may still belong to the first half ("Ich will den Bus
// und die Bahn nehmen"), the sentence stays in one piece.
export interface JoinedClause {
  readonly start: number;
  readonly end: number;
}
export interface Token {
  readonly w: string;
  readonly at: number;
}
export const sentenceTokens = (text: string): Token[] =>
  [
    ...text.matchAll(
      /[\p{L}\p{M}\d]+(?:['’-][\p{L}\p{M}\d]+)*|[^\s\p{L}\p{M}\d]/gu,
    ),
  ].map((m) => ({ w: m[0], at: m.index }));

/**
 * "… und meine Frau und ich waren müde", "… and Tom and I are late": the word
 * before ich or I joins two halves of one subject, and the verb counts both.
 */
function halfSubject(
  all: readonly Token[],
  at: number,
  joins: RegExp,
  group: (
    s: readonly Token[],
    at: number,
  ) => { readonly next: number } | undefined,
) {
  let start = at;
  while (
    start > 0 &&
    all[start - 1]!.w !== "," &&
    !joins.test(all[start - 1]!.w)
  )
    start--;
  return (
    start < at &&
    (group(all, start)?.next === at ||
      (at - start <= 2 &&
        all.slice(start, at).every((t) => /^\p{Lu}\p{Ll}+$/u.test(t.w))))
  );
}

// --- German -----------------------------------------------------------------
const deJoin = /^(?:und|oder|aber|denn|doch)$/u;
const deNominative = /^(?:ich|du|er|wir|man)$/iu;
const dePronoun =
  /^(?:ich|du|er|sie|es|wir|ihr|man|das|dies|niemand|jemand|keiner|alles)$/iu;
const deDeterminer =
  /^(?:der|die|das|ein|eine|kein|keine|(?:mein|dein|sein|unser|euer|ihr)|(?:meine|deine|seine|unsere|eure|ihre)|dieser|diese|dieses|jeder|jede|jedes|alle|viele|einige|manche|beide|zwei|drei|vier|fünf)$/iu;
const deLead =
  /^(?:heute|gestern|morgen|jetzt|dann|danach|später|dort|hier|deshalb|deswegen|darum|trotzdem|manchmal|oft|abends|morgens|nachts|leider|vielleicht)$/iu;
const deOpener =
  /^(?:dass|daß|weil|ob|wenn|falls|obwohl|bevor|nachdem|während|damit|sodass|als|bis|seit|seitdem|sobald|solange|da|wer|was|wo|wie|wann|warum|wem|wen|wessen|wo(?:hin|her|zu|bei|mit|von|für|durch|nach|gegen|r\p{Ll}{2,})|welche[mnrs]?|der|die|das|den|dem|deren|dessen|denen)$/iu;
// The rest of the predicate may follow at the end of the clause.
const deOpen = new Set(
  "haben sein werden können müssen dürfen sollen wollen mögen lassen sehen hören gehen lernen helfen bleiben fühlen spüren finden".split(
    " ",
  ),
);
const deHelper = new Set(
  "haben sein werden können müssen dürfen sollen wollen mögen".split(" "),
);
// du gebst, er esst, er fahrt: a strong verb with a regular ending.
const deVerbs = (word: string) => {
  const w = word.toLowerCase();
  const known = germanVerbForms(w);
  if (known.length) return known;
  const stem = /^(\p{L}{2,}?)(?:e?st|e?t|e)$/u.exec(w)?.[1];
  return stem
    ? germanVerbForms(stem + "en").filter((r) => r[1] === "infinitive")
    : [];
};
const deFinite = (word: string | undefined) =>
  !!word &&
  /^\p{Ll}/u.test(word) &&
  !/^(?:eine[mnrs]?|meine[mnrs]?|seine[mnrs]?|weg|teil|laut|fest|statt|gut|bereit|bekannt|beliebt|verheiratet|geehrt|heute|weit|leicht|spät|alt|kalt|rot|bunt|nett|echt|dicht|recht|zuerst|erst|meist|fast|sonst|selbst|längst|höchst|nicht|seit|mit|dort|satt|matt|glatt|platt|breit|gesamt)$/u.test(
    word,
  ) &&
  deVerbs(word).some(
    (r) => r[1] !== "participle" || /^(?:be|ver|er|ent|zer)/u.test(word),
  );
const deCloses = (word: string | undefined, only?: "participle") =>
  !!word &&
  (deVerbs(word).some(
    (r) => r[1] === "participle" || (r[1] === "infinitive" && !only),
  ) ||
    /^ge\p{Ll}{2,}(?:t|en)$|\p{Ll}ge\p{Ll}{2,}(?:t|en)$/u.test(word));

interface Subject {
  readonly from: number;
  readonly next: number;
  /** ich, du, er, wir: never an object. */
  readonly sure: boolean;
}
function deSubject(s: readonly Token[], at: number): Subject | undefined {
  const first = deGroup(s, at);
  if (!first) return;
  // Mein Vater und meine Mutter gehen
  let next = first.next;
  while (/^(?:und|oder)$/u.test(s[next]?.w ?? "")) {
    const more = deGroup(s, next + 1);
    if (!more) break;
    next = more.next;
  }
  return next === first.next ? first : { ...first, next, sure: false };
}
function deGroup(s: readonly Token[], at: number): Subject | undefined {
  const w = s[at]?.w;
  if (!w) return;
  if (dePronoun.test(w) && !/^\p{Lu}/u.test(s[at + 1]?.w ?? ""))
    return { from: at, next: at + 1, sure: deNominative.test(w) };
  if (deDeterminer.test(w)) {
    let i = at + 1;
    while (i < at + 3 && /^\p{Ll}+(?:e|en|er|es)$/u.test(s[i]?.w ?? "")) i++;
    if (/^\p{Lu}\p{Ll}/u.test(s[i]?.w ?? ""))
      return { from: at, next: i + 1, sure: false };
  }
  return;
}
// "Alle wollen das Fenster öffnen": alle is the subject, not das Fenster.
const deSeveral =
  /^(?:alle|viele|beide|einige|manche|mehrere|andere|wenige)$/iu;
/** Can this verb belong to das Fenster, or does it need several people? */
function fits(verb: string, subject: Subject, s: readonly Token[]) {
  const readings = germanVerbForms(verb.toLowerCase()).filter(
    (r) => r[1] === "present" || r[1] === "past",
  );
  return !(
    /^(?:das|der|ein|dieses|dieser|jedes|jeder|(?:k|m|d|s)ein|unser|ihr)$/iu.test(
      s[subject.from]!.w,
    ) &&
    subject.next - subject.from > 1 &&
    readings.length > 0 &&
    readings.every((r) => r[2] === "many")
  );
}
/** Subject and verb at the start of a main clause; the verb comes second. */
function deMain(s: readonly Token[], at: number) {
  if (
    deSeveral.test(s[at]?.w ?? "") &&
    deFinite(s[at + 1]?.w) &&
    /n$/u.test(s[at + 1]!.w)
  )
    return {
      subject: { from: at, next: at + 1, sure: false },
      verb: at + 1,
      inverted: false,
    };
  const led = deLead.test(s[at]?.w ?? "");
  const from = at + Number(led);
  if (led && deFinite(s[from]?.w)) {
    const subject = deSubject(s, from + 1);
    return subject && { subject, verb: from, inverted: true };
  }
  const subject = deSubject(s, from);
  if (subject && deFinite(s[subject.next]?.w))
    return { subject, verb: subject.next, inverted: false };
  // Im Park spielen die Kinder, Kommt er
  if (!led && at < 1)
    for (let i = 0; i < Math.min(5, s.length); i++)
      if (deFinite(s[i]!.w)) {
        const later = deSubject(s, i + 1);
        if (later && fits(s[i]!.w, later, s))
          return { subject: later, verb: i, inverted: true };
      }
  return;
}
function german(all: readonly Token[]) {
  const cuts: number[] = [];
  let from = 0;
  for (let i = 2; i < all.length - 2; i++) {
    if (!deJoin.test(all[i]!.w)) continue;
    const comma = all[i - 1]!.w === ",";
    const stop = i - Number(comma);
    // Only the last part before und decides: "…, weil ich Durst habe und …"
    let begin = from;
    for (let k = from; k < stop; k++)
      if (/^[,;:–—]$/u.test(all[k]!.w)) begin = k + 1;
    const left = all.slice(begin, stop);
    if (!left.length) continue;
    let end = all.length;
    for (let k = i + 1; k < all.length; k++)
      if (/^[,;:–—.!?]$/u.test(all[k]!.w) || deJoin.test(all[k]!.w)) {
        end = k;
        break;
      }
    const right = all.slice(i + 1, end);
    const next = deMain(right, 0);
    // "…, wie kann man sich anpassen und woran muss man denken"
    if (!next || (deOpener.test(right[0]!.w) && !deSubject(right, 0))) continue;
    const counts = deVerbs(right[next.verb]!.w).filter(
      (r) => r[1] === "present" || r[1] === "past" || r[1] === "hypothetical",
    );
    if (
      !next.inverted &&
      /^(?:und|oder)$/u.test(all[i]!.w) &&
      counts.some((r) => r[2] === "many" || r[2] === "ihr") &&
      !counts.some(
        (r) => r[2] === (/^du$/iu.test(right[0]!.w) ? "du" : "one"),
      ) &&
      halfSubject(all, i, deJoin, deGroup)
    )
      continue;
    // "Dann besuche ich ihn und gebe Sie den Schlüssel": the verb goes with
    // the first ich, so Sie is no subject.
    if (
      next.verb === 0 &&
      [
        ["ich", /e$/u],
        ["du", /st$/u],
      ].some(
        ([who, ending]) =>
          (ending as RegExp).test(right[0]!.w) &&
          right[1]?.w.toLowerCase() !== who &&
          left.some((t) => t.w.toLowerCase() === who),
      )
    )
      continue;
    // "und er fragt, ob …": the clause ends right after its verb.
    const short = next.verb === right.length - 1;
    const firm = next.subject.sure || /^(?:aber|denn|doch)$/u.test(all[i]!.w);
    const last = right.at(-1)!.w;
    const lead = left[0]?.w ?? "";
    // "Wir müssen aber die Frage stellen": here aber joins nothing.
    if (!comma && /^(?:aber|denn|doch)$/u.test(all[i]!.w) && !next.subject.sure)
      continue;
    // "… Aufsätze schreiben und viele Prüfungen machen muss": a verb at the
    // very end belongs to a clause that began earlier.
    const second = right[next.verb]!.w;
    const helped = germanVerbForms(second).some(([verb]) => deHelper.has(verb));
    if (!short && !helped && deFinite(last) && !deCloses(last)) continue;
    const subordinate = deOpener.test(lead) && (begin > 0 || !deMain(left, 0));
    if (subordinate) {
      // "Weil er müde ist und das Kind schläft, gehen wir": still one part.
      if (
        short &&
        (all[end]?.w !== "," ||
          begin === 0 ||
          !dePronoun.test(right[0]!.w) ||
          deFinite(all[end + 1]?.w))
      )
        continue;
      // "weil er müde ist und das Kind schlafen soll" goes on behind weil.
      if (!left.some((t, k) => k > 0 && deFinite(t.w))) continue;
      // weil der Vater und die Kinder …: the first part has no verb yet.
      if (!next.subject.sure && !deFinite(left.at(-1)!.w)) {
        const own = left.findIndex((t, k) => k > 0 && deFinite(t.w));
        if (own < 0 || own === left.length - 1) continue;
      }
    } else {
      const main = deMain(left, 0);
      if (!main) {
        // "Ich hoffe, bald zu gehen und ich …": an infinitive group ends here.
        const group =
          begin > 0 &&
          (left.at(-2)?.w === "zu" ||
            /\p{Ll}zu\p{Ll}+n$/u.test(left.at(-1)!.w)) &&
          !!deMain(all.slice(from, begin - 1), 0);
        if (!group || !next.subject.sure || short) continue;
        cuts.push(i);
        from = i + 1;
        continue;
      }
      // "Gestern haben mein Bruder und meine Schwester …": one subject.
      if (main.inverted && main.subject.next >= left.length) continue;
      const verbs = germanVerbForms(left[main.verb]!.w);
      const open = verbs.some(([verb]) => deOpen.has(verb));
      // "Du musst den Brief liest und das Kind schläft": liest stands for the
      // infinitive that closes the first half.
      const closed =
        !open ||
        deCloses(left.at(-1)!.w) ||
        (left.length - 1 > main.verb + 1 && deFinite(left.at(-1)!.w));
      // haben and sein wait for a participle, modal verbs for an infinitive.
      const waits = (word: string) =>
        verbs.some(([verb]) =>
          /^(?:haben|sein)$/u.test(verb)
            ? deCloses(word, "participle")
            : deCloses(word),
        );
      if (short && !firm && !closed) continue;
      // "Er will das Haus bauen und die Bahn nehmen": will reaches the end. But
      // "meine Eltern haben zu Hause gegessen" is complete.
      const complete = !short && helped && deCloses(last);
      if (
        open &&
        !next.subject.sure &&
        !complete &&
        waits(last) &&
        waits(second)
      )
        continue;
    }
    cuts.push(i);
    from = i + 1;
  }
  return cuts;
}

// --- English ----------------------------------------------------------------
const enJoin = /^(?:and|but|or|so|yet|because|although|though)$/iu;
const enSure = /^(?:i|he|she|we|they)$/iu;
const enPronoun = /^(?:i|you|he|she|it|we|they|there|this|that|these|those)$/iu;
const enDeterminer =
  /^(?:the|a|an|my|your|his|her|its|our|their|this|that|these|those|some|many|most|all|both|every|each|no|one|two|three|four|five|\d+)$/iu;
const enHelper =
  /^(?:am|is|are|was|were|have|has|had|do|does|did|can|could|will|would|shall|should|may|might|must|(?:do|does|did|is|are|was|were|have|has|had|ca|could|wo|would|should|must)n['’]t)$/iu;
const enAdverb =
  /^(?:always|usually|often|sometimes|never|also|just|really|still|already|only|now|soon|probably|hardly|not)$/iu;
const enOpener =
  /^(?:if|unless|whether|that|who|which|whose|whom|what|where|why|how|when|while|as|than|until|till|before|after|since|because|although|though|once|lest)$/iu;
// "I know my mother and my sister have a dog", "I saw him and his sister go":
// the words after and may still depend on this verb.
export const enTakesClause =
  /^(?:think|know|believe|hope|say|guess|suppose|feel|hear|see|wish|mean|understand|remember|forget|bet|suggest|recommend|insist|demand|request|propose|require|ask|advise|make|let|help|watch|notice|observe|find|imagine|expect|decide|realise|realize|learn|show|tell|prefer|want|need|dream|claim|admit|agree|fear|doubt|assume|discover|explain|promise|write|read|guarantee|confirm|prove|ensure|swear|indicate|warn|mention|report|state|predict|conclude|complain|reply|answer|argue|estimate|regret|pretend|recall|announce|declare|mind|care|check|judge|note|point|observe|reveal|sense|suspect|trust|teach|inform|convince|persuade|remind|assure|have|keep|leave|catch|consider)$/u;
const verbLike = (word: string | undefined) =>
  !!word && (enHelper.test(word) || !!englishReading(word));
function enGroup(s: readonly Token[], at: number) {
  const w = s[at]?.w;
  if (!w) return;
  if (enPronoun.test(w) && (!enDeterminer.test(w) || verbLike(s[at + 1]?.w)))
    return { next: at + 1, pronoun: true };
  if (!enDeterminer.test(w)) return;
  // the noun, with up to two words in front of it
  let i = at + 2;
  while (
    i < at + 5 &&
    s[i] &&
    !/^(?:and|or)$/iu.test(s[i]!.w) &&
    !enHelper.test(s[i]!.w) &&
    !enAdverb.test(s[i]!.w)
  ) {
    const reading = englishReading(s[i]!.w);
    if (reading && ![...reading.forms].every((f) => f === "ing")) break;
    i++;
  }
  return { next: i, pronoun: false };
}
function enMain(s: readonly Token[], at: number) {
  const w = s[at]?.w;
  const first = enGroup(s, at);
  if (!w || !first) return;
  let { next, pronoun } = first;
  // My mother and my sister have …
  while (/^(?:and|or)$/iu.test(s[next]?.w ?? "")) {
    const more = enGroup(s, next + 1);
    if (!more) break;
    next = more.next;
    pronoun = false;
  }
  let verb = next;
  while (enAdverb.test(s[verb]?.w ?? "")) verb++;
  if (!verbLike(s[verb]?.w)) return;
  return { subject: at, next, verb, sure: enSure.test(w), pronoun };
}
/** Yesterday we were …, Last week she had …: the time stands before all. */
export function leadingTime(s: readonly Token[]) {
  const [first, second] = [s[0]?.w ?? "", s[1]?.w ?? ""];
  const skip = /^(?:yesterday|today|tomorrow|now|then|sometimes)$/iu.test(first)
    ? 1
    : /^(?:last|this|next|every)$/iu.test(first) &&
        /^(?:week|month|year|night|weekend|morning|evening|afternoon|summer|winter|day|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/iu.test(
          second,
        )
      ? 2
      : 0;
  return skip && enGroup(s, skip) ? skip : 0;
}
function english(all: readonly Token[]) {
  const cuts: number[] = [];
  let from = 0;
  for (let i = 2; i < all.length - 2; i++) {
    if (!enJoin.test(all[i]!.w)) continue;
    const comma = all[i - 1]!.w === ",";
    const stop = i - Number(comma);
    let begin = from;
    for (let k = from; k < stop; k++)
      if (/^[,;:–—]$/u.test(all[k]!.w)) begin = k + 1;
    const whole = all.slice(begin, stop);
    const left = whole.slice(leadingTime(whole));
    if (!left.length) continue;
    // than that bag: here that points at a noun.
    const opens = (t: Token, k: number) =>
      /^(?:if|whether|wish)$/iu.test(t.w) ||
      (/^(?:that|who|which)$/iu.test(t.w) &&
        k > 0 &&
        (enPronoun.test(left[k + 1]?.w ?? "") ||
          enDeterminer.test(left[k + 1]?.w ?? "") ||
          enHelper.test(left[k + 1]?.w ?? "") ||
          !!englishReading(left[k + 1]?.w ?? "")));
    if (enOpener.test(left[0]?.w ?? "") || left.some(opens)) continue;
    const main = enMain(left, 0);
    if (!main) continue;
    const right = all.slice(i + 1);
    const time = leadingTime(right);
    const next = enMain(right.slice(time), 0);
    if (!next) continue;
    const count = right[time + next.verb]!.w;
    const forms = englishReading(count)?.forms;
    if (
      /^(?:and|or)$/iu.test(all[i]!.w) &&
      (/^(?:are|were|aren['’]t|weren['’]t)$/iu.test(count) ||
        (!/^(?:i|you|we|they)$/iu.test(right[time]!.w) &&
          (/^(?:have|do|haven['’]t|don['’]t)$/iu.test(count) ||
            (!!forms?.has("base") && !forms.has("past"))))) &&
      halfSubject(all, i, enJoin, enGroup)
    )
      continue;
    const verb = left[main.verb]!.w;
    if (!main.pronoun && !enHelper.test(verb) && !comma) {
      // The man with the watch and his wife have …
      const forms = englishReading(verb)?.forms;
      // Bei einem klar erkennbaren Subjektpronomen nach der Konjunktion
      // kann auch der erste finite Präsenssatz einen eigenen Satz bilden.
      // Weitere Schranken (z. B. Verben mit Satzobjekt) bleiben bestehen.
      if (!forms?.has("past") && !next.sure) continue;
    }
    // Do you and your brother …
    if (enHelper.test(left[0]!.w)) continue;
    const helper = enHelper.test(verb);
    const lexical = helper
      ? left.slice(main.verb + 1).find((t) => englishReading(t.w))
      : left[main.verb];
    const word = lexical && englishReading(lexical.w)?.verb;
    if (
      word &&
      enTakesClause.test(word) &&
      !(
        comma ||
        (next.sure &&
          /^(?:because|although|though|but|so|yet)$/iu.test(all[i]!.w))
      )
    )
      continue;
    cuts.push(i);
    from = i + 1;
  }
  return cuts;
}

/** Subject and verb at the start of a clause, as positions in the tokens. */
export function startOfClause(clause: readonly Token[], language: "en" | "de") {
  if (language === "de") {
    if (deOpener.test(clause[0]?.w ?? "") && !deSubject(clause, 0)) return;
    const main = deMain(clause, 0);
    return (
      main && {
        from: main.subject.from,
        next: main.subject.next,
        verb: main.verb,
        sure: main.subject.sure,
      }
    );
  }
  if (enOpener.test(clause[0]?.w ?? "")) return;
  const skip = leadingTime(clause);
  const main = enMain(clause.slice(skip), 0);
  return (
    main && {
      from: skip + main.subject,
      next: skip + main.next,
      verb: skip + main.verb,
      sure: main.sure,
    }
  );
}

/**
 * The independent halves of one sentence, each from its first word to its last.
 * Undefined when there is only one.
 */
export function joinedClauses(
  sentence: string,
  language: "en" | "de",
): JoinedClause[] | undefined {
  if (sentence.length > 400) return;
  const all = sentenceTokens(sentence);
  // A quotation or a list in brackets has its own order.
  if (all.length < 6 || all.some((t) => /^["“”„»«()[\]/]$/u.test(t.w))) return;
  const cuts = language === "de" ? german(all) : english(all);
  if (!cuts.length) return;
  const parts: JoinedClause[] = [];
  let from = 0;
  for (const cut of [...cuts, all.length]) {
    let last = cut - 1;
    while (last > from && /^[,.;:!?–—]$/u.test(all[last]!.w)) last--;
    parts.push({
      start: all[from]!.at,
      end: all[last]!.at + all[last]!.w.length,
    });
    from = cut + 1;
  }
  return parts;
}
