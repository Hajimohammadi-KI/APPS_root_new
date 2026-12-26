import type { WritingIssue } from "./writing-rules";

// A bare adjective may be an adverb ("neu gewonnene Erkenntnisse").
// Require both a governing preposition and an immediate, known plural noun.
// Do not infer the form of a name, an imported title, or an arbitrary stem.
const genitives = new Map(
  Object.entries({
    Gesetz: "Gesetzes",
    Ergebnis: "Ergebnisses",
    Beschluss: "Beschlusses",
    Nachweis: "Nachweises",
    Einfluss: "Einflusses",
    Verhältnis: "Verhältnisses",
    Prozess: "Prozesses",
    Ansatz: "Ansatzes",
    Ereignis: "Ereignisses",
  }),
);
// Ungeachtet also governs a genitive before a definite plural group.
const patterns = [
  /(?:^|[\s,(])(?:[Mm]it|[Vv]on|[Bb]ei|[Aa]us|[Nn]ach|[Zz]u)\s+den\s+(neu|schwierig|aktuell|wissenschaftlich|politisch|wirtschaftlich|finanziell|wichtig|unterschiedlich|relevant|vorläufig|weitreichend|rechtlich|gesetzlich|technisch)(?=\s+(?:Bedingungen|Erkenntnissen|Ergebnissen|Unterlagen|Schwierigkeiten|Unterschieden|Entscheidungen|Hinweisen|Berichten|Problemen|Maßnahmen|Vorschlägen|Regelungen|Änderungen|Folgen|Daten|Studien|Anträgen|Entwicklungen|Voraussetzungen|Anforderungen)(?:[\s,.;:!?)]|$))/dgu,
  /(?:^|[\s,(])(?:[Tt]rotz|[Ww]egen|[Aa]ufgrund|[Ww]ährend|[Aa]ngesichts|[Ii]nnerhalb|[Uu]ngeachtet)\s+der\s+(erheblich|neu|schwierig|aktuell|wissenschaftlich|politisch|wirtschaftlich|finanziell|wichtig|unterschiedlich|relevant|vorläufig|weitreichend|rechtlich|gesetzlich|technisch)(?=\s+(?:Bedingungen|Erkenntnisse|Ergebnisse|Unterlagen|Schwierigkeiten|Unterschiede|Entscheidungen|Hinweise|Berichte|Probleme|Maßnahmen|Vorschläge|Regelungen|Änderungen|Folgen|Daten|Studien|Anträge|Entwicklungen|Voraussetzungen|Anforderungen|Kosten)(?:[\s,.;:!?)]|$))/dgu,
];
// Both plural Kosten and the singular after ungeachtet need a known
// head. Keep adverbs in "erheblich gestiegene Kosten" unchanged.
const genitive =
  /(?:^|[\s,(])(?:[Tt]rotz|[Ww]egen|[Aa]ufgrund|[Ww]ährend|[Aa]ngesichts|[Ii]nnerhalb|[Aa]ußerhalb|[Uu]ngeachtet)\s+des\s+(?:(?:neuen|alten|geltenden|bisherigen|vorläufigen|wichtigen|aktuellen|ersten|letzten|unerwarteten|entscheidenden|erheblichen|direkten|ursprünglichen|starken|großen)\s+)?(\p{Lu}\p{Ll}+)(?=[\s,.;:!?)]|$)/dgu;
export function academicInflection(
  text: string,
  support: "de" | "fa" | "en",
): WritingIssue[] {
  const result: WritingIssue[] = [];
  if (text.length > 2400) return result;
  // These three constructions unambiguously require weak -en or the
  // genitive after des. Offsets refer to the unchanged, untrimmed text.
  for (const re of [...patterns, genitive])
    for (const match of text.matchAll(re)) {
      const [start, end] = match.indices![1]!;
      const original = match[1]!;
      const noun = re === genitive;
      const replacement = noun ? genitives.get(original) : original + "en";
      if (!replacement) continue;
      const message = (
        noun
          ? {
              en: "After “des”, this noun needs its genitive singular ending.",
              de: "Nach „des“ braucht dieses Nomen die Endung des Genitivs Singular.",
              fa: "بعد از «des» این اسم مفرد پسوند حالت اضافی می‌گیرد.",
            }
          : {
              en: "In this plural noun phrase the article already marks the case. The adjective takes -en.",
              de: "Hier zeigt der Artikel den Kasus der Pluralgruppe. Das Adjektiv endet auf -en.",
              fa: "در این گروه اسمیِ جمع، حرف تعریف حالت را نشان می‌دهد و صفت پسوند «en» می‌گیرد.",
            }
      )[support];
      result.push({
        start,
        end,
        original,
        replacement,
        ruleId: noun ? "academicGenitive" : "academicAdjective",
        message,
      });
    }
  return result;
}

// Count expressions in formal writing. Keep the vocabulary deliberately
// bounded and require a phrase boundary, so "three invoice numbers" stays put.
// A following "of" introduces a complement to the counted noun.
const counted =
  /(?:^|[\s,(])(?:[Tt]wo|[Tt]hree|[Ff]our|[Ff]ive|[Ss]everal|[Nn]umerous|[Mm]ultiple)\s+(?:(?:separate|additional|alternative|new|independent|different|possible|incompatible|distinct|competing|contradictory|similar|important|valid|relevant|related|unexpected)\s+){0,2}(invoice|finding|document|report|assumption|argument|example|solution|interpretation|conclusion|observation|proposal|request|explanation|question|response|application|measure|estimate|reason|restriction|hypothesis|analysis|criterion)(?=[.,:;!?)]|$|\s+(?:of|for|to|on|about|before|during|after|from|in|by|with|without|concerning|regarding|are|were|have)\b)/dgu;
// "Several report on the study" is a complete clause. Treat a word
// with a common verbal use as a counted noun only when an adjective or
// a governing object-taking verb establishes the noun phrase.
const alsoVerbs = new Set([
  "invoice",
  "document",
  "report",
  "request",
  "question",
  "measure",
  "estimate",
  "reason",
]);
const governsCount =
  /\b(?:submitted|received|filed|reviewed|prepared|published|presented|compared|drafted|analysed|analyzed|rejected|collected|included|contained|listed|sent|approved|attached|obtained|read|wrote|answered)$/iu;
const plurals = new Map([
  ["hypothesis", "hypotheses"],
  ["analysis", "analyses"],
  ["criterion", "criteria"],
]);
// Restrict comparisons to explicit contrasts. "More reliable as a backup"
// describes a role, and "it is more important that ..." is a content clause.
// A short to-infinitive can qualify the comparison, e.g. "easier to use than".
const stronger =
  /\b(?:is|are|was|were|seems?|appears?|seemed|appeared|looks?|looked)\s+(?:(?:much|far|even|considerably)\s+)?(more (?:clearer|simpler|easier|better|worse|faster|slower|higher|lower|larger|smaller|stronger|weaker|safer|cheaper|closer|subtler))(?=(?:\s+to\s+(?:read|use|follow|identify|verify|understand|explain|interpret|detect|apply))?\s+than\b)/dgu;
// Require an expectation verb after then/that. Preserve temporal "then"
// before punctuation or a second comparison ("then than they are today").
const comparison =
  /\b(?:is|are|was|were|seems?|appears?|seemed|appeared|looks?|looked)\s+(?:(?:far|even|much|considerably|slightly|substantially)\s+)?(?:more|less)\s+(?:reliable|convincing|significant|effective|expensive|accurate|useful|successful|efficient|persuasive|complex|predictable|robust)\s+(?:(as)(?=\s+the other(?: one)?[.!?]?$)|(that|then)(?=\s+(?:the (?:authors|researchers|reviewers|analysts|participants|team|committee)|I|we|they|he|she)\s+(?:had\s+)?(?:expected|anticipated|predicted|assumed|estimated)(?:[.!?,;]|$)))/dgu;
export function englishInflection(
  text: string,
  support: "de" | "fa" | "en",
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  if (text.length > 2400) return issues;
  for (const re of [counted, stronger, comparison])
    for (const m of text.matchAll(re)) {
      const [start, end] = (m.indices![1] ?? m.indices![2])!;
      const original = text.slice(start, end);
      // Look at the local phrase, without crossing a sentence boundary.
      // Keep bare numerals available as subjects of verbs such as report.
      const prefix = text.slice(0, m.index);
      if (re === counted && alsoVerbs.has(original)) {
        const phrase = text.slice(m.index, start);
        const bareNumber = !/\s/u.test(phrase.trim());
        if (bareNumber && !governsCount.test(prefix.trimEnd())) continue;
      }
      // "As the other" can describe a role. Require two alternatives
      // and an explicit choice of one of them before changing the comparison.
      if (
        re === comparison &&
        original === "as" &&
        !/\b(?:of|between)\s+(?:the\s+)?two(?:\s+[\p{L}-]+){0,3},\s+(?:(?:this|that)\s+one|the\s+(?:first|second|former|latter))\s+$/iu.test(
          prefix,
        )
      )
        continue;
      // Avoid impersonal content clauses and parenthetical continuations,
      // e.g. "It therefore seems more significant that they expected, ...".
      if (
        re === comparison &&
        original !== "as" &&
        (/\b(?:it|nothing|something|everything|what)\b[^.!?;]{0,80}$/iu.test(
          prefix,
        ) ||
          !/^(?:\s+[\p{L}-]+){2,4}(?:[.!?;]|$)/u.test(text.slice(end)))
      )
        continue;
      const noun = re === counted;
      const replacement = noun
        ? (plurals.get(original) ?? original + "s")
        : re === stronger
          ? original.slice(5)
          : "than";
      const message = (
        noun
          ? {
              en: "This expression counts several things. Use the plural noun.",
              de: "Hier sind mehrere Dinge gemeint. Verwende den Plural des Nomens.",
              fa: "اینجا از چند مورد صحبت می‌کنی. اسم را به شکل جمع بنویس.",
            }
          : re === stronger
            ? {
                en: "This adjective already expresses a comparison. Leave out “more”.",
                de: "Das Adjektiv steht schon im Komparativ. Lass „more“ weg.",
                fa: "خود صفت حالت مقایسه‌ای دارد. «more» را حذف کن.",
              }
            : {
                en: "Use “than” to introduce the second part of this comparison.",
                de: "Leite den zweiten Teil dieses Vergleichs mit „than“ ein.",
                fa: "برای آوردن بخش دوم این مقایسه از «than» استفاده کن.",
              }
      )[support];
      issues.push({
        start,
        end,
        original,
        replacement,
        ruleId: noun ? "countedNoun" : "comparative",
        message,
      });
    }
  return issues;
}
