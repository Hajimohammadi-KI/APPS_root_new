import { personWord } from "./german-subjects";
import { tokenizeText, type TextToken } from "./text";
import {
  germanArticle,
  lookupVerb,
  modals,
  nominal,
  pluralReading,
  subjectPerson,
  technicalTerm,
  verbs,
  type Lang,
} from "./grammar-lexicon";

type Role =
  | "frame"
  | "subject"
  | "modal"
  | "verb"
  | "object"
  | "recipient"
  | "negative"
  | "courtesy";
type Relation =
  | "agreement"
  | "modal"
  | "case"
  | "order"
  | "object"
  | "recipient"
  | "polarity"
  | "frame"
  | "courtesy";
export interface GrammarNode {
  readonly id: string;
  readonly role: Role;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
}
export interface GrammarEdge {
  readonly from: string;
  readonly to: string;
  readonly relation: Relation;
  // A missing value is not a negative fact. Relations without a form
  // constraint still connect the participants to their own predicate.
  readonly allowed: readonly string[] | null;
  readonly outcome: "compatible" | "conflict" | "uncertain";
}
export interface GrammarClause {
  readonly scope: number;
  readonly nodes: readonly GrammarNode[];
  readonly edges: readonly GrammarEdge[];
  readonly status: "compatible" | "conflict" | "uncertain";
  readonly revision: string | null;
}
type Unit = { start: number; end: number; text: string; questionMark: boolean };
const folded = (v: string) => v.toLowerCase().replaceAll("’", "'");
const dedupe = (v: readonly string[]) => [...new Set(v)];
const normalize = (v: string) =>
  v.trim().replace(/\s+/gu, " ").normalize("NFC");
const skillRoles = new Set<Relation>(["agreement", "modal", "case", "order"]);

// Tokens remain anchored to the original draft. A second occurrence, even
// of an identical phrase, belongs to its own scope and cannot cast a vote.
function spans(source: string) {
  const result: Unit[] = [];
  for (const m of source.matchAll(/[^.!?;\n\r]+/gu)) {
    const text = m[0].trim();
    if (!text) continue;
    const start = m.index! + m[0].indexOf(text);
    result.push({
      start,
      end: start + text.length,
      text,
      questionMark: source[m.index! + m[0].length] === "?",
    });
  }
  return result;
}
const framing = {
  en: /^(?:(?:Do you know|Can you tell me|Could you tell me|I wonder|I don't know|I don’t know|I do not know) (?:how|why|when|where|whether|if)|(?:I think|I know) that|(?:because|although|if)) /iu,
  de: /^(?:(?:Weißt du|Wissen Sie|Kannst du mir sagen|Können Sie mir sagen|Ich weiß nicht|Ich möchte wissen|Ich frage mich), (?:wie|wann|wo|warum|ob)|(?:Ich glaube|Ich denke|Ich weiß), dass|(?:weil|obwohl|wenn|dass)) /iu,
};
const initial = {
  en: /^(?:Today|Tomorrow|Now|Then|How|When|Why|Where) /iu,
  de: /^(?:Heute|Morgen|Jetzt|Dann|Wie|Wann|Warum|Wo|Deshalb|Danach) /iu,
};
const objectPronouns = new Map([
  ["i", "me"],
  ["he", "him"],
  ["she", "her"],
  ["we", "us"],
  ["they", "them"],
  ["you", "you"],
  ["it", "it"],
  ["me", "me"],
  ["him", "him"],
  ["her", "her"],
  ["us", "us"],
  ["them", "them"],
]);
const datives = new Map([
  ["mich", "mir"],
  ["dich", "dir"],
  ["ihn", "ihm"],
  ["mir", "mir"],
  ["dir", "dir"],
  ["ihm", "ihm"],
  ["ihr", "ihr"],
  ["uns", "uns"],
  ["euch", "euch"],
  ["Ihnen", "Ihnen"],
]);

// Extract only complete frames. Unknown words, quotations, links,
// coordinated subjects and extra clauses are left to other reviewers.
function extract(unit: Unit, lang: Lang): GrammarClause | undefined {
  const { text, start: scope } = unit;
  if (text.length > 360 || /[^\p{L}\p{M} ’',\-]/u.test(text)) return;
  const de = lang === "de";
  const words = tokenizeText(text);
  if (words.length < 3 || words.length > 27) return;
  const lead = framing[lang].exec(text)?.[0];
  const prefix = lead ?? initial[lang].exec(text)?.[0] ?? "";
  const offset = prefix ? words.findIndex((t) => t.start >= prefix.length) : 0;
  if (offset < 0) return;
  const nodes: GrammarNode[] = [];
  function capture(role: Role, list: TextToken[]) {
    const start = list[0]!.start,
      end = list.at(-1)!.end;
    const n = {
      id: scope + "/" + role,
      role,
      surface: text.slice(start, end),
      start: scope + start,
      end: scope + end,
    };
    nodes.push(n);
    return n;
  }
  const frame = offset ? capture("frame", words.slice(0, offset)) : null;
  const body = words.slice(offset);
  if (body.some((w) => w.kind !== "word")) return;
  const key = (i: number) => folded(body[i]?.text ?? "");
  const verbAt = body.findIndex((t) => lookupVerb(verbs[lang], folded(t.text)));
  if (
    verbAt < 0 ||
    body.some((t, i) => i !== verbAt && lookupVerb(verbs[lang], folded(t.text)))
  )
    return;
  const predicate = lookupVerb(verbs[lang], key(verbAt))!;
  const modalAt = body.findIndex((t) =>
    lookupVerb(modals[lang], folded(t.text)),
  );
  const modal = lookupVerb(modals[lang], key(modalAt));
  if (
    body.some(
      (t, i) => i !== modalAt && lookupVerb(modals[lang], folded(t.text)),
    )
  )
    return;
  // A finite main verb in initial position might be an imperative. Only
  // treat a fronted auxiliary as a question when the frame warrants it.
  const question =
    !!modal &&
    !lead &&
    (modalAt === 0 ||
      /^(?:how|when|why|where|wie|wann|warum|wo) /iu.test(prefix)) &&
    !/^(?:heute|morgen|jetzt|dann|deshalb|danach) /iu.test(prefix);
  if (!modal && verbAt === 0 && !frame) return;
  if (!de && !modal && /^(?:how|when|why|where) /iu.test(prefix)) return;
  const actorAt = modalAt === 0 || (!modal && verbAt === 0) ? 1 : 0;
  const actor = body[actorAt];
  if (!actor) return;
  let persons = subjectPerson(key(actorAt), lang);
  let actorEnd = actorAt + 1;
  let possibleFrontedObject = false;
  const pronounBehindVerb =
    de &&
    /^(?:sie|es)$/iu.test(actor.text) &&
    actorAt > (modalAt < 0 ? verbAt : modalAt);
  if (!persons) {
    // Include a recognised modifier in the subject span while checking
    // agreement against the head. Never skip an arbitrary intervening word.
    if (!de && technicalTerm(key(actorEnd), key(actorEnd + 1))) actorEnd++;
    const noun = body[actorEnd]?.text;
    if (!noun) return;
    const title = key(actorAt);
    const gender = de && pluralReading(noun, title) ? "p" : nominal(noun, lang);
    if (
      !gender ||
      (!de && (folded(noun) === "data" || folded(noun) === "team"))
    )
      return;
    if (
      de
        ? germanArticle(title, gender, "nom") !== title
        : !/^(?:the|my|our|your|his|her|their)$/u.test(title)
    )
      return;
    persons = gender === "p" ? [3] : [2];
    // A time adverb or reporting frame does not force the first nominal
    // constituent to be the subject of the remaining German clause.
    possibleFrontedObject = de && germanArticle(title, gender, "acc") === title;
    actorEnd++;
  }
  if (de && actor.text === "Sie" && actor.start > 0) persons = [3];
  if (!de && key(actorAt) === "i" && actor.text !== "I") return;
  if (
    (verbAt >= actorAt && verbAt < actorEnd) ||
    (modalAt >= actorAt && modalAt < actorEnd)
  )
    return;
  const subject = capture("subject", body.slice(actorAt, actorEnd));
  const verb = capture("verb", [body[verbAt]!]);
  const auxiliary = modal ? capture("modal", [body[modalAt]!]) : null;
  const finite = auxiliary ?? verb;
  const extras = body.filter(
    (_, i) => !(i >= actorAt && i < actorEnd) && i !== verbAt && i !== modalAt,
  );
  function optional(role: Role, word: string) {
    const pos = extras.findIndex((t) => folded(t.text) === word);
    return pos < 0 ? null : capture(role, extras.splice(pos, 1));
  }
  const negative = optional("negative", de ? "nicht" : "not");
  const courtesy = optional("courtesy", de ? "bitte" : "please");
  if (!de && negative && !modal) return;
  const recipientEligible = de
    ? /^(?:zeigen|erklären|schicken)$/u.test(predicate.lemma)
    : /^(?:show|send)$/u.test(predicate.lemma);
  let recipient: GrammarNode | null = null;
  if (
    recipientEligible &&
    extras.length >= 2 &&
    (de
      ? /^(?:mir|dir|ihm|ihr|uns|euch|Ihnen)$/u
      : /^(?:me|you|him|her|us|them)$/u
    ).test(extras[0]!.text)
  ) {
    recipient = capture("recipient", extras.splice(0, 1));
  }
  if (!extras.length || extras.length > 3) return;
  const object = capture("object", extras);
  // An unaccounted token between the determiner and noun is evidence
  // against this reading, even if removing it would produce a familiar pair.
  if (normalize(object.surface) !== extras.map((t) => t.text).join(" ")) return;
  const obj = folded(object.surface);
  let demanded = object.surface;
  const personObject = /^(?:help|call|helfen)$/u.test(predicate.lemma);
  let objectFirstReading = false;
  const head = extras.at(-1)!.text;
  if (personObject && extras.length === 1) {
    const pronoun = de ? datives.get(head) : objectPronouns.get(obj);
    if (!pronoun) return;
    demanded = pronoun;
  } else if (de) {
    if (extras.length !== 2) return;
    const article = extras[0]!.text;
    let gender = pluralReading(head, article)
      ? ("p" as const)
      : nominal(head, lang);
    let required = head;
    // The accusative singular of Kollege carries -n. Its plural shares
    // that spelling, so do not strip the ending to derive the number.
    if (!personObject && /^Kollegen?$/u.test(head)) {
      if (head === "Kollegen" && germanArticle(article, "p", "acc") === article)
        gender = "p";
      else gender = "m";
      required = "Kollegen";
    }
    if (
      !personObject &&
      /^(?:Wissensgraph|Graph)(?:en)?$/u.test(head) &&
      !/^(?:die|meine|deine|unsere|ihre|seine)$/u.test(article)
    ) {
      gender = "m";
      required = head.replace(/(?:en)?$/u, "en");
    }
    if (
      !gender ||
      (personObject &&
        (gender === "p" ||
          !/^(?:Betreuer|Betreuerin|Professor|Professorin|Kollegin)$/u.test(
            head,
          )))
    )
      return;
    const form = germanArticle(article, gender, personObject ? "dat" : "acc");
    if (!form) return;
    // Both noun phrases may admit a subject reading. A reversed reading
    // matters if it changes the required number or case. Two plural phrases
    // with identical nominative/accusative forms require the same verb either way.
    objectFirstReading =
      (possibleFrontedObject ||
        // "Wann untersucht sie ein Kollege?": sie can be the patient.
        (pronounBehindVerb && personWord(head))) &&
      germanArticle(article, gender, "nom") === article &&
      (form !== article ||
        required !== head ||
        !persons.includes(gender === "p" ? 3 : 2)) &&
      (modal ?? predicate).forms[gender === "p" ? 3 : 2] ===
        folded(finite.surface);
    demanded = form + " " + required;
  } else {
    const noun = nominal(head, lang);
    if (
      !noun ||
      (personObject &&
        !/^(?:supervisor|student|professor|manager|colleague)$/u.test(
          folded(head),
        ))
    )
      return;
    // Subject and object readings must accept the same technical terms,
    // otherwise a change of topic could escape the correction guard.
    const term = extras.length > 1 && technicalTerm(extras.at(-2)!.text, head);
    const bare = extras.length === (term ? 2 : 1);
    if (bare && noun !== "p") return;
    if (
      !bare &&
      (extras.length !== (term ? 3 : 2) ||
        !/^(?:the|my|our|your|their|his|her|a|an) /u.test(obj))
    )
      return;
    if (
      /^(?:a|an) /u.test(obj) &&
      (noun === "p" ||
        obj.startsWith("an ") !== /^[aeiou]/u.test(obj.split(" ")[1]!))
    )
      return;
  }

  const edges: GrammarEdge[] = [];
  // Compare only observations of the same role in this clause. Keep every
  // permitted reading; no preferred gender/person wins by a majority vote.
  const link = (
    from: GrammarNode,
    to: GrammarNode,
    relation: Relation,
    allowed: readonly string[] | null = null,
  ) => {
    const outcome =
      relation === "order"
        ? from.end <= to.start
          ? "compatible"
          : "conflict"
        : !allowed || allowed.includes(normalize(to.surface))
          ? "compatible"
          : allowed.length === 1
            ? "conflict"
            : "uncertain";
    edges.push({ from: from.id, to: to.id, relation, allowed, outcome });
  };
  const casing = (form: string, n: GrammarNode) =>
    n.start === scope && /^\p{Lu}/u.test(n.surface)
      ? form[0]!.toUpperCase() + form.slice(1)
      : form;
  const inflection = dedupe(
    persons.map((p) => {
      const form = (modal ?? predicate).forms[p]!;
      return form === folded(finite.surface)
        ? finite.surface
        : casing(form, finite);
    }),
  );
  // The unmarked written past of read and its base form are identical.
  if (!de && !modal && key(verbAt) === "read") inflection.push(verb.surface);
  link(subject, finite, "agreement", inflection);
  if (auxiliary) link(auxiliary, verb, "modal", [predicate.lemma]);
  link(verb, object, "object");
  if (de || personObject) link(verb, object, "case", [demanded]);
  if (recipient) link(verb, recipient, "recipient");
  if (negative) link(verb, negative, "polarity");
  if (frame) link(frame, finite, "frame");
  if (courtesy) link(finite, courtesy, "courtesy");

  // The clause type supplies precedence edges. Only an unambiguous chain
  // is linearized, and the repaired text must subsequently parse again.
  const startInverted = question || (de && !!frame && !lead);
  const front = startInverted ? [finite, subject] : [subject, finite];
  const observedNeg = negative && negative.start < object.start;
  const delayedCourtesy = courtesy && courtesy.start > object.end;
  const sequence = de
    ? [
        frame,
        ...(lead ? [subject] : front),
        recipient,
        delayedCourtesy ? null : courtesy,
        observedNeg ? negative : null,
        object,
        delayedCourtesy ? courtesy : null,
        !observedNeg ? negative : null,
        auxiliary ? verb : null,
        lead ? finite : null,
      ]
    : [
        frame,
        ...front,
        negative,
        courtesy,
        auxiliary ? verb : null,
        recipient,
        object,
      ];
  const order = sequence.filter((n): n is GrammarNode => n !== null);
  if (new Set(order).size !== nodes.length || order.length !== nodes.length)
    return;
  for (let i = 1; i < order.length; i++)
    link(order[i - 1]!, order[i]!, "order");
  // Misplaced negation, a movable courtesy phrase or a preposed object
  // may express a different focus. They are never shuffled by this parser.
  const moves = edges.some(
    (e) => e.relation === "order" && e.outcome === "conflict",
  );
  const personal = folded(subject.surface);
  const target = recipient?.surface ?? demanded;
  const repeated =
    !de &&
    ((personal === "i" && target === "me") ||
      (personal === "we" && target === "us") ||
      (personal === "you" && target === "you"));
  const uncertain =
    // A heading or an answer fragment can begin with a question word
    // without asking a question. Do not manufacture inversion from it.
    (moves &&
      !unit.questionMark &&
      !lead &&
      /^(?:how|when|why|where|wie|wann|warum|wo) /iu.test(prefix)) ||
    objectFirstReading ||
    edges.some((e) => e.outcome === "uncertain") ||
    repeated ||
    (moves && !!(negative || courtesy)) ||
    (moves &&
      ((!de && !lead && !modal) || (de && !lead && !modal && !prefix))) ||
    (!!auxiliary &&
      !inflection.includes(auxiliary.surface) &&
      (question || !!lead)) ||
    (!de && !!negative && /^(?:cannot|.*n't)$/u.test(modal?.lemma ?? ""));
  const solved = solve(order, edges, uncertain);
  return {
    scope,
    nodes: nodes.sort((a, b) => a.start - b.start),
    edges,
    ...solved,
  };
}

function solve(
  order: GrammarNode[],
  edges: readonly GrammarEdge[],
  ambiguous: boolean,
) {
  const undecided = { status: "uncertain", revision: null } as const;
  if (ambiguous) return undecided;
  if (!edges.some((e) => e.outcome === "conflict"))
    return { status: "compatible", revision: null } as const;
  const result: string[] = [];
  for (const node of order) {
    const constraints = edges.filter(
      (e) => e.to === node.id && e.allowed !== null,
    );
    const domain = constraints[0]?.allowed;
    const choices = domain?.filter((v) =>
      constraints.every((e) => e.allowed!.includes(v)),
    ) ?? [node.surface];
    if (choices.includes(node.surface)) result.push(node.surface);
    else if (choices.length === 1) result.push(choices[0]!);
    else return undecided;
  }
  return { status: "conflict", revision: result.join(" ") } as const;
}

export function grammarGraph(text: string, language: Lang) {
  if (text.length > 12000) return [];
  return spans(text).flatMap((unit) => extract(unit, language) ?? []);
}

// Konjunktiv I can be the *only* modal after a redundant final kann is
// removed. Use an exact signature of this narrow reported construction.
// The two optional finite duplicates are the only tokens that can differ.
function reportedModal(text: string, language: Lang) {
  if (language !== "de" || text.length > 600) return;
  const m =
    /^([^,;:]{1,130}, (?:er|sie|man) (?:habe (?:\p{L}+ ){1,10}?(?:hat )?und )?könne (?:\p{L}+ ){0,9}\p{Ll}+en)( kann)?$/u.exec(
      text,
    );
  if (!m) return;
  // No added duplicate may pass the check in reverse. Preserve the full
  // predicate and every speaker, time and negation marker in the key.
  return {
    key: m[1]!.replace(/ hat und könne /u, " und könne "),
    duplicate: !!m[2] || m[1]!.includes(" hat und könne "),
  };
}

// An adverb or a longer object may prevent a complete reading. A missing
// object edge cannot authorize changing an explicit speaker or polarity.
function partialFacts(text: string, language: Lang) {
  const tokens = tokenizeText(text).map((t) => folded(t.text));
  const modal = tokens.findIndex((w) => lookupVerb(modals[language], w));
  // A report with könne still has modality and its negation must match.
  if (modal < 0 && !reportedModal(text, language)) return;
  const actor = [tokens[modal - 1], tokens[modal + 1]].find(
    (w) => w && subjectPerson(w, language),
  );
  const negative = tokens.filter((w) =>
    language === "de"
      ? /^(?:nicht|nie|kein(?:e|en|em|er|es)?)$/u.test(w)
      : // Missing apostrophes in an earlier clause are still negative.
        // Keep ambiguous lexical forms such as cant and wont out.
        /^(?:not|never|cannot|[a-z]+n't|(?:do|does|did|has|have|had|is|are|was|were|should|could|would|must|need)nt)$/u.test(
          w,
        ),
  ).length;
  return { actor, negative };
}

// Dropping will from a condition ("If it will rain, we will…") leaves the
// main clause as the first modal. Compare that clause with itself, but only
// while the subject of the condition stays the same.
function withoutConditionalWill(text: string, next: string) {
  const subject = /^If (I|we|they|it) will [a-z]+[^,]*, /u.exec(text)?.[1];
  return subject &&
    next.startsWith("If " + subject + " ") &&
    !next.startsWith("If " + subject + " will ")
    ? text.replace(" will ", " ")
    : text;
}

// Match on the same sentence occurrence, with the original wording of
// the participants and negation. An unknown parse is never a clean grade.
export function compatibleGrammarEdit(
  original: string,
  corrected: string,
  language?: Lang,
) {
  if (original === corrected) return true;
  if (original.length > 12000 || corrected.length > 24000) return false;
  const a = spans(original),
    b = spans(corrected);
  for (const lang of language ? [language] : (["en", "de"] as const)) {
    if (a.length !== b.length) {
      // Splitting or merging an indirect report makes its actors and
      // polarity impossible to align against the original sentence.
      if (
        a.some((x) => extract(x, lang) || reportedModal(x.text, lang)) ||
        b.some((x) => extract(x, lang) || reportedModal(x.text, lang))
      )
        return false;
      continue;
    }
    for (const [index, unit] of a.entries()) {
      const next = b[index]!;
      const sourceMark = original[unit.end],
        targetMark = corrected[next.end];
      const changeOfIntent =
        (sourceMark === "?" && targetMark === ".") ||
        (sourceMark === "." && targetMark === "?");
      if (unit.text === next.text && !changeOfIntent) continue;
      const before = extract(unit, lang);
      const after = extract(next, lang);
      // In an identified modal report, require the very same claim.
      // Keep every existing graph and polarity check below in force.
      const sourceReport = reportedModal(unit.text, lang);
      const targetReport = reportedModal(next.text, lang);
      if (
        (sourceReport || targetReport) &&
        (changeOfIntent ||
          sourceReport?.key !== targetReport?.key ||
          targetReport?.duplicate)
      )
        return false;
      if (!before) {
        const left = partialFacts(
            withoutConditionalWill(unit.text, next.text),
            lang,
          ),
          right = partialFacts(next.text, lang);
        if (
          left &&
          right &&
          (left.negative !== right.negative ||
            (left.actor && right.actor && left.actor !== right.actor))
        )
          return false;
        if (left?.negative && !right) return false;
      }
      if (changeOfIntent && (before || after)) return false;
      if (before) {
        // For a known German clause opener, allow only its first letter
        // to be capitalized on top of the exact verified revision. Do not
        // fold names, Sie, nouns or the rest of the text to lowercase.
        const reading =
          before.status === "compatible" ? unit.text : before.revision;
        if (
          lang === "de" &&
          unit.start === 0 &&
          reading &&
          after?.status === "compatible" &&
          /^(?:ich|wir|er|es|man|heute|morgen|jetzt|gestern|danach|dann|zuerst|leider|deshalb|hier|dort) /u.test(
            unit.text,
          ) &&
          reading[0] === unit.text[0] &&
          reading[0]!.toUpperCase() + reading.slice(1) === next.text
        )
          continue;
        if (
          !before.revision ||
          normalize(before.revision) !== normalize(next.text) ||
          after?.status !== "compatible"
        )
          return false;
      } else if (after && after.status !== "compatible") return false;
    }
  }
  return true;
}

export function conflictingRelations(clause: GrammarClause) {
  return clause.edges
    .filter((e) => skillRoles.has(e.relation) && e.outcome === "conflict")
    .map((edge) => ({
      from: clause.nodes.find((n) => n.id === edge.from)!,
      to: clause.nodes.find((n) => n.id === edge.to)!,
      relation: edge.relation,
    }));
}
