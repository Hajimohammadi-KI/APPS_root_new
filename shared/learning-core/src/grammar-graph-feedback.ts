import type { Lang } from "./grammar-lexicon";
import {
  grammarGraph,
  conflictingRelations,
  compatibleGrammarEdit,
} from "./grammar-graph";
import {
  grammarExample,
  type GraphContext,
  type GraphSkill,
} from "./grammar-examples";

type Support = Lang | "fa";
// Topic cues select an illustration after analysis. They do not enter
// extraction or change the correction, a stored goal, or the user's score.
function topic(text: string, domain: GraphContext | undefined): GraphContext {
  if (
    /(?:\b(?:thesis|supervisor|knowledge graph|research question|methodology|conflicts?)\b|arbeit\b|betreuer|forschungsfrage|wissensgraph|konflikt|quelle)/iu.test(
      text,
    )
  )
    return "thesis";
  if (
    /(?:\b(?:algorithm|exam|model|dataset|lecture|professor|seminar|study|university|method|graph|results?|data|statistics)\b|algorithmus|prüfung|vorlesung|methode|modell|ergebnis|daten|statistik)/iu.test(
      text,
    )
  )
    return "study";
  if (
    /(?:\b(?:report|manager|office|colleague)\b|bericht|kolleg|büro)/iu.test(
      text,
    )
  )
    return "work";
  return domain ?? "everyday";
}
const why = {
  agreement: {
    fa: "فعل صرف‌شده را با شخص و شمار فاعل هماهنگ کن.",
    en: "Match the finite verb to the person and number of the subject.",
    de: "Das gebeugte Verb muss in Person und Zahl zum Subjekt passen.",
  },
  modal: {
    fa: "فعل وجهی صرف شده است. فعل اصلی را به شکل پایه بیاور.",
    en: "Use the base form of the main verb after the modal.",
    de: "Nach dem gebeugten Modalverb steht der Infinitiv.",
  },
  case: {
    fa: "این فعل ضمیر مفعولی می‌خواهد.",
    en: "Use the object form of the pronoun here.",
    de: "Nach dem Verb steht hier ein Objektpronomen.",
  },
  dat: {
    fa: "فعل helfen برای شخصی که کمک می‌گیرد داتیو می‌خواهد.",
    en: "The person receiving help takes the dative after helfen.",
    de: "Die Person, der du hilfst, steht im Dativ.",
  },
  acc: {
    fa: "در این جمله مفعول مستقیم آکوزاتیو است. حرف تعریف را با جنس و شمار اسم هماهنگ کن.",
    en: "Match the accusative article to the direct object’s gender and number.",
    de: "Der Artikel des Akkusativobjekts richtet sich nach Genus und Zahl.",
  },
  colleague: {
    fa: "اسم Kollege در آکوزاتیو مفرد پایانهٔ n می‌گیرد.",
    en: "Kollege takes an additional -n in the accusative singular.",
    de: "Kollege erhält im Akkusativ Singular die Endung -n.",
  },
  weak: {
    fa: "در این کاربرد Graph اسم مذکر ضعیف است و در آکوزاتیو مفرد پایانهٔ en می‌گیرد.",
    en: "Here Graph is a weak masculine noun. It takes -en in the accusative singular.",
    de: "Graph ist hier ein schwaches Maskulinum und bekommt im Akkusativ Singular die Endung -en.",
  },
  order: {
    fa: "در پرسش غیرمستقیم انگلیسی، فاعل پیش از فعل کمکی می‌آید.",
    en: "Put the subject before the auxiliary in an embedded question.",
    de: "In einer indirekten englischen Frage steht das Subjekt vor dem Hilfsverb.",
  },
  final: {
    fa: "در این بند وابسته، فعل صرف‌شده در پایان می‌آید. اگر مصدر هست، آن را پیش از فعل صرف‌شده بگذار.",
    en: "End the subordinate clause with the finite verb, after any infinitive.",
    de: "Stelle das gebeugte Verb ans Ende des Nebensatzes, nach einem möglichen Infinitiv.",
  },
  bracket: {
    fa: "در این جمله، فعل وجهی صرف می‌شود و مصدر در پایان می‌آید.",
    en: "Keep the finite modal in place and put the infinitive at the end.",
    de: "Das Modalverb ist gebeugt. Der Infinitiv steht am Ende.",
  },
  v2: {
    fa: "در جملهٔ خبری، بعد از عبارت آغازین، فعل صرف‌شده و سپس فاعل می‌آید.",
    en: "After the opening phrase, put the finite verb before the subject.",
    de: "Nach der ersten Angabe steht das gebeugte Verb vor dem Subjekt.",
  },
};
export function graphAdvice(
  text: string,
  language: Lang,
  support: Support,
  domain?: GraphContext,
) {
  const graph = grammarGraph(text, language);
  if (!graph.length) return;
  // A partial repair can enter the coach's recall loop. Only put a single
  // complete, rechecked reading there. Never infer mastery from a graph.
  const errors = graph.filter((c) => c.status === "conflict");
  if (graph.some((c) => c.status === "uncertain")) return null;
  if (!errors.length) return;
  // A corrected clause beside an unchecked sentence could otherwise be
  // presented for recall as if the entire turn had been checked.
  if (
    errors.length !== 1 ||
    text.split(/[.!?;\n\r]/u).filter((part) => part.trim()).length !==
      graph.length
  )
    return null;
  const clause = errors[0]!;
  if (!clause.revision) return null;
  const start = clause.scope;
  const end = clause.nodes.at(-1)!.end;
  const correction = text.slice(0, start) + clause.revision + text.slice(end);
  if (!compatibleGrammarEdit(text, correction, language)) return null;
  const checked = grammarGraph(correction, language).find(
    (c) => c.scope === start,
  );
  if (checked?.status !== "compatible") return null;
  const relations = conflictingRelations(clause);
  const node = (role: string) =>
    clause.nodes.find((n) => n.role === role)?.surface ?? "";
  const secondary =
    node("frame").includes(",") ||
    /^(weil|dass|wenn|obwohl)$/iu.test(node("frame"));
  const skill = relations[0]!.relation as GraphSkill;
  const explain = (key: string) => {
    // English and German both contrast embedded and direct questions.
    // Describe the direction of this edit, not just the presence of a wh-word.
    if (
      key === "order" &&
      /^(?:how|when|why|where|wie|wann|warum|wo)$/iu.test(node("frame"))
    ) {
      return {
        en: "In this direct question, put the finite verb before the subject.",
        de: "In dieser direkten Frage steht das gebeugte Verb vor dem Subjekt.",
        fa: "در این پرسش مستقیم، فعل صرف‌شده را بعد از واژهٔ پرسشی و پیش از فاعل بگذار.",
      }[support];
    }
    if (key === "order" && language === "de")
      return (
        secondary
          ? why.final
          : /^(heute|morgen|jetzt|dann|danach|deshalb)$/iu.test(node("frame"))
            ? why.v2
            : why.bracket
      )[support];
    if (key === "case" && language === "de")
      return (
        /^h(?:elf|ilf)/iu.test(node("verb"))
          ? why.dat
          : /Kollege$/u.test(node("object"))
            ? why.colleague
            : /graph$/iu.test(node("object"))
              ? why.weak
              : why.acc
      )[support];
    return why[key as GraphSkill][support];
  };
  const example = grammarExample(
    language,
    skill,
    topic(text.slice(start, end), domain),
    support,
    correction,
  );
  const graphRelations = relations.map((e) => ({
    from: e.from.surface,
    to: e.to.surface,
    rule: explain(e.relation),
  }));
  const points = relations
    .map((e) => {
      const order = e.relation === "order";
      const peer = checked.nodes.find((n) => n.role === e.to.role)!;
      return {
        category: { fa: "دستور جمله", en: "Grammar", de: "Grammatik" }[support],
        original: order ? text.slice(start, end) : e.to.surface,
        corrected: order ? clause.revision! : peer.surface,
        explanation: explain(e.relation),
      };
    })
    .filter(
      (p, i, all) =>
        all.findIndex(
          (v) => v.original === p.original && v.corrected === p.corrected,
        ) === i,
    );
  return {
    correction,
    points,
    model: false,
    example: example.example,
    exampleMeaningFa: example.meaningFa,
    followup: example.followup,
    graphRelations,
  };
}
