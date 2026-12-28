import {
  classOf,
  fold,
  functional,
  inflected,
  letterDistance,
} from "./meaning-words";

// The words of a draft and of a suggestion side by side.
type Language = "en" | "de";
export interface Sentence {
  readonly text: string;
  readonly words: readonly string[];
  /** Punctuation stands before the word with this index. */
  readonly stops: ReadonlySet<number>;
  /** A new sentence starts with the word with this index. */
  readonly starts: ReadonlySet<number>;
}
export interface Edit {
  /** Place in the draft, or -1 for a new word. */
  readonly at: number;
  /** Place in the suggestion, or -1 for a removed word. */
  readonly to: number;
  readonly from: string;
  readonly into: string;
}
const short: Record<string, string> = {
  "n't": "not",
  "'ll": "will",
  "'re": "are",
  "'ve": "have",
  "'m": "am",
  "'s": "'s",
  "'d": "'d",
};
export function splitSentence(language: Language, text: string): Sentence {
  const words: string[] = [];
  const stops = new Set<number>(),
    starts = new Set<number>([0]);
  for (const m of text
    .replace(/[’‘´`]/gu, "'")
    .matchAll(
      /[\p{L}\p{N}]+(?:[.:,]\p{N}+)*(?:['-][\p{L}\p{N}]+)*|[,;:.!?…()–—"„“]/gu,
    )) {
    const w = m[0];
    if (/^[^\p{L}\p{N}]/u.test(w)) {
      stops.add(words.length);
      if (/[.!?…]/u.test(w)) starts.add(words.length);
      continue;
    }
    const low = w.toLowerCase();
    if (language === "en") {
      const bare =
        /^(did|does|do|is|was|are|were|has|have|had|would|could|should|must)nt$/u.exec(
          low,
        )?.[1];
      if (/^(?:cannot|can't|cant)$/u.test(low)) words.push("can", "not");
      else if (/^won'?t$/u.test(low) && low !== "wont")
        words.push("will", "not");
      else if (bare) words.push(bare, "not");
      else {
        const cut =
          /^(\p{L}+?)(n't|'(?:ll|re|ve|m|d))$/iu.exec(w) ??
          /^(it|he|she|that|there|what|who|where|how|here|let)('s)$/iu.exec(w);
        if (cut) words.push(cut[1]!, short[cut[2]!.toLowerCase()]!);
        else words.push(w);
      }
      continue;
    }
    const cut = /^(\p{L}+)'s$/iu.exec(w);
    if (cut && /^(?:geht|gibt|ist|war|hat|wie|wenn|ob|ich)$/iu.test(cut[1]!))
      words.push(cut[1]!, "es");
    else words.push(w);
  }
  return { text, words, stops, starts };
}
/** Word pairs that differ. A word that only moved is no difference. */
export function differences(language: Language, s: Sentence, t: Sentence) {
  const a = s.words.map((w) => w.toLowerCase()),
    b = t.words.map((w) => w.toLowerCase());
  const n = a.length,
    m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i]![j] =
        a[i] === b[j]
          ? L[i + 1]![j + 1]! + 1
          : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const gone: number[] = [],
    added: number[] = [],
    kept: [number, number][] = [];
  for (let i = 0, j = 0; i < n || j < m;)
    if (i < n && j < m && a[i] === b[j]) kept.push([i++, j++]);
    else if (j >= m || (i < n && L[i + 1]![j]! >= L[i]![j + 1]!))
      gone.push(i++);
    else added.push(j++);
  const moved: [number, number][] = [];
  for (const i of [...gone]) {
    // An article or a pronoun only moves together with its neighbour.
    const small =
      functional(language, a[i]!) ||
      classOf(language, a[i]!).some((v) => v.startsWith("person/"));
    const j = added.find(
      (x) =>
        a[i] === b[x] &&
        (!small || a[i + 1] === b[x + 1] || (i > 0 && a[i - 1] === b[x - 1])),
    );
    if (j === undefined) continue;
    moved.push([i, j]);
    gone.splice(gone.indexOf(i), 1);
    added.splice(added.indexOf(j), 1);
  }
  const cost = (i: number, j: number) => {
    const x = a[i]!,
      y = b[j]!;
    const close =
      letterDistance(fold(x), fold(y)) / Math.max(x.length, y.length);
    const kin =
      classOf(language, x).some((v) => classOf(language, y).includes(v)) ||
      inflected(language, x, y) ||
      // fährt … ab, abfährt
      (language === "de" &&
        Math.min(x.length, y.length) > 3 &&
        (x.endsWith(y) || y.endsWith(x)));
    const mixed = functional(language, x) !== functional(language, y);
    return (
      Math.min(1, close) +
      Math.min(1, Math.abs(i / n - j / m) * 1.5) -
      (kin ? 0.6 : 0) +
      (mixed ? 0.3 : 0) +
      // The same small word in another place: Der Hund … den, Den Hund … der
      (x === y ? 1 : 0)
    );
  };
  const pairs = gone
    .flatMap((i) => added.map((j) => ({ i, j, cost: cost(i, j) })))
    .sort((x, y) => x.cost - y.cost);
  const edits: Edit[] = [];
  const usedA = new Set<number>(),
    usedB = new Set<number>();
  for (const { i, j } of pairs) {
    if (usedA.has(i) || usedB.has(j)) continue;
    usedA.add(i);
    usedB.add(j);
    edits.push({ at: i, to: j, from: s.words[i]!, into: t.words[j]! });
  }
  for (const i of gone)
    if (!usedA.has(i))
      edits.push({ at: i, to: -1, from: s.words[i]!, into: "" });
  for (const j of added)
    if (!usedB.has(j))
      edits.push({ at: -1, to: j, from: "", into: t.words[j]! });
  // sie, Sie: the same letters, another person
  const cased = kept
    .filter(([i, j]) => s.words[i] !== t.words[j])
    .map(([i, j]) => ({ at: i, to: j, from: s.words[i]!, into: t.words[j]! }));
  // The place in the draft of each word of the suggestion.
  const origin = new Map<number, number>();
  for (const [i, j] of [...kept, ...moved]) origin.set(j, i);
  for (const e of edits) if (e.at >= 0 && e.to >= 0) origin.set(e.to, e.at);
  return { edits: edits.sort((x, y) => x.at - y.at), moved, cased, origin };
}
/** A connective or only that now stands before other words. */
export function conjunctionMoved(language: Language, a: Sentence, b: Sentence) {
  const places = (s: Sentence) =>
    s.words
      .map((w, i) => ({ w: w.toLowerCase(), i }))
      .filter(({ w }) =>
        classOf(language, w).some(
          (v) => v.startsWith("relation/") || v === "amount/only",
        ),
      );
  const before = places(a),
    after = places(b);
  for (const { w, i } of before) {
    const same = after.filter((p) => p.w === w);
    if (same.length !== 1 || before.filter((p) => p.w === w).length !== 1)
      continue;
    // The words of its clause that carry the meaning
    const next = (s: Sentence, at: number) => {
      let end = at + 1;
      while (end < s.words.length && !s.stops.has(end)) end++;
      return s.words
        .slice(at + 1, end)
        .filter((x) => !functional(language, x) && !classOf(language, x).length)
        .slice(0, 3)
        .map((x) => fold(x));
    };
    const place = same[0]!.i;
    const near = (p: string, q: string) =>
      p === q ||
      inflected(language, p, q) ||
      letterDistance(p, q) <= 2 ||
      (Math.min(p.length, q.length) > 3 && (p.endsWith(q) || q.endsWith(p)));
    if (/^(?:only|nur)$/u.test(w)) {
      const x = a.words[i + 1],
        y = b.words[place + 1];
      if (
        x &&
        y &&
        !near(fold(x), fold(y)) &&
        a.words.some((v) => fold(v) === fold(y))
      )
        return w;
      continue;
    }
    const x = next(a, i),
      y = next(b, place);
    if (
      x.length &&
      y.length &&
      !y.some((q) => near(x[0]!, q)) &&
      !x.some((p) => near(p, y[0]!))
    )
      return w;
  }
  return undefined;
}
