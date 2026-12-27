import { isRecord } from "../../shared/learning-core/src/automaticity/contracts";
export type Language = "en" | "de";
export type Level = "B2" | "C1" | "C2";
export interface Item {
  id: string;
  language: Language;
  level: Level;
  text: string;
  reference: string;
  clean: boolean;
  edits: number;
  partials: string[];
  protected: string[];
}

// Normalize presentation only. Case, punctuation and all lexical choices still count.
const normal = (s: string) => s.normalize("NFC").trim().replace(/\s+/gu, " ");
const countAnchor = (s: string, anchor: string) =>
  Array.from(
    s.matchAll(
      new RegExp(
        "(?<![\\p{L}\\p{M}\\p{N}])" +
          anchor.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, "\\$&") +
          "(?![\\p{L}\\p{M}\\p{N}])",
        "gu",
      ),
    ),
  ).length;

// Mark mandatory edits with {old|new} and protected spans with [text]. Each partial
// match must replace a strict subset of the marked spans without touching any other word.
export function makePair(
  language: Language,
  level: Level,
  index: number,
  authored: string,
): [Item, Item] {
  const anchors = Array.from(
    authored.matchAll(/\[([^\[\]]+)\]/gu),
    (m) => m[1]!,
  );
  const body = authored.replace(/\[([^\[\]]+)\]/gu, "$1");
  const slots = /\{([^{}|]*)\|([^{}|]*)\}/gu;
  const edits = Array.from(body.matchAll(slots)).length;
  if (!edits || edits > 5) throw Error("Expected one to five mandatory edits");
  const forms = Array.from({ length: 2 ** edits }, (_, bits) => {
    let slot = 0;
    return normal(
      body.replace(slots, (_m: string, wrong: string, right: string) =>
        bits & (1 << slot++) ? right : wrong,
      ),
    );
  });
  const text = forms[0]!,
    reference = forms[forms.length - 1]!;
  if (
    new Set(forms).size !== forms.length ||
    forms.some((f) => !f || /[\[\]{}|]/u.test(f)) ||
    anchors.some(
      (a) =>
        countAnchor(text, a) === 0 ||
        countAnchor(text, a) !== countAnchor(reference, a),
    )
  )
    throw Error("Ambiguous edits or anchor in " + authored);
  const id = language + "-" + level + "-" + index;
  const shared = { language, level, reference, edits, protected: anchors };
  return [
    {
      ...shared,
      id: id + "-repair",
      text,
      clean: false,
      partials: forms.slice(1, -1),
    },
    {
      ...shared,
      id: id + "-control",
      text: reference,
      clean: true,
      partials: [],
    },
  ];
}

// Project explicitly: reference, CEFR level, task identifiers and anchors stay with the scorer.
export const modelInput = ({ language, text }: Item) => ({
  language,
  response: text,
});

// Invalid responses receive no credit, even when the input happens to be correct.
// "Other" can be a valid alternative or a harmful rewrite and needs adjudication.
export type Outcome =
  | "invalid"
  | "unsure"
  | "kept"
  | "miss"
  | "overedit"
  | "exact"
  | "partial"
  | "other";
export function score(item: Item, proposal: unknown) {
  const result = (outcome: Outcome, protectedChange = false) => ({
    id: item.id,
    clean: item.clean,
    language: item.language,
    level: item.level,
    multiple: item.edits > 1,
    outcome,
    protectedChange,
  });
  if (
    !isRecord(proposal) ||
    Object.keys(proposal).sort().join() !== "action,replacement" ||
    typeof proposal.replacement !== "string"
  )
    return result("invalid");
  const { action, replacement } = proposal;
  if (action === "keep" || action === "unsure") {
    if (replacement !== "") return result("invalid");
    return result(
      action === "unsure" ? "unsure" : item.clean ? "kept" : "miss",
    );
  }
  const change = normal(replacement);
  if (
    action !== "edit" ||
    !change ||
    change === item.text ||
    change.length > 1500
  )
    return result("invalid");
  const altered = item.protected.some(
    (p) => countAnchor(change, p) !== countAnchor(item.text, p),
  );
  return result(
    item.clean
      ? "overedit"
      : change === item.reference
        ? "exact"
        : item.partials.includes(change)
          ? "partial"
          : "other",
    altered,
  );
}

// Count all attempts, including failed calls. A protected-span check is only a mechanical
// alert; it cannot establish that the overall meaning of a sentence was preserved.
export function summarise(rows: ReturnType<typeof score>[]) {
  const n = (label: Outcome) => rows.filter((r) => r.outcome === label).length;
  return {
    flawed: rows.filter((r) => !r.clean).length,
    clean: rows.filter((r) => r.clean).length,
    exact: n("exact"),
    partial: n("partial"),
    other: n("other"),
    miss: n("miss"),
    kept: n("kept"),
    overedit: n("overedit"),
    unsure: n("unsure"),
    invalid: n("invalid"),
    protectedChanges: rows.filter((r) => r.protectedChange).length,
    multiple: rows.filter((r) => !r.clean && r.multiple).length,
    multipleExact: rows.filter((r) => r.multiple && r.outcome === "exact")
      .length,
  };
}
