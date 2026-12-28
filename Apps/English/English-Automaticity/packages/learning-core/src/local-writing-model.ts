// Shared by the offline trainer and inference. Frequencies are log2 buckets.
// The exported statistics contain no sentences, contributor identifiers or learner text.
export type WritingLanguage = "en" | "de";
export interface WritingData {
  words: string;
  frequencies: string;
  pairs: string;
  protectedWords: string;
  genders: string;
  rare: string;
  windows: string;
}
export interface EditNetwork {
  hidden: number[][];
  output: number[];
}
export const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export const pairBase = 16384;
export const protectionSize = 1 << 20;
export function hashes(word: string) {
  let h = 2166136261,
    b = 5381;
  for (let i = 0; i < word.length; i++) {
    h = Math.imul(h ^ word.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ word.charCodeAt(i);
  }
  return [h, b, h + b, h + 2 * b].map((v) => v & (protectionSize - 1));
}

// Four-letter windows include one word boundary on either side. An unseen
// window is evidence for an edit, never evidence of a wrong answer.
export const symbols = "_abcdefghijklmnopqrstuvwxyzäöüß";
export function windowsOf(word: string) {
  const padded = "_" + word + "_";
  const windows: number[] = [];
  let n = 0;
  for (let i = 0; i < padded.length; i++) {
    n =
      (n * symbols.length + symbols.indexOf(padded[i]!)) % symbols.length ** 4;
    if (i >= 3) windows.push(n);
  }
  return windows;
}
export function lookup(
  data: WritingData,
  misspelled?: ReadonlyMap<string, string>,
) {
  const words = [...data.words.split(" "), ...data.rare.split(" ")];
  const ids = new Map(words.map((w, i) => [w.toLowerCase(), i]));
  for (const w of misspelled?.keys() ?? []) ids.delete(w);
  const counts = [...data.frequencies].map((c) => alphabet.indexOf(c));
  const pairs = new Map<number, number>();
  for (const record of data.pairs.split(" ")) {
    const n = parseInt(record, 36);
    pairs.set(Math.floor(n / 16), n % 16);
  }
  function protectedWord(w: string) {
    if (misspelled?.has(w)) return false;
    return (
      ids.has(w) ||
      hashes(w).every(
        (i) =>
          (alphabet.indexOf(data.protectedWords[Math.floor(i / 6)]!) &
            (1 << (i % 6))) !==
          0,
      )
    );
  }
  function association(i: number, j: number) {
    return i < 0 || j < 0 || i >= pairBase || j >= pairBase
      ? 0
      : (pairs.get(i * pairBase + j) ?? 0);
  }
  function frequency(i: number) {
    return counts[i] ?? (i >= pairBase ? 2 : 0);
  }
  function id(w: string) {
    return ids.get(w) ?? -1;
  }
  function gender(w: string) {
    return data.genders[id(w)];
  }
  function unseenWindows(w: string) {
    return windowsOf(w).flatMap((key, i) =>
      (alphabet.indexOf(data.windows[Math.floor(key / 6)]!) &
        (1 << (key % 6))) ===
      0
        ? [i - 1]
        : [],
    );
  }
  return {
    words,
    id,
    frequency,
    protectedWord,
    association,
    gender,
    unseenWindows,
  };
}
export type Lexicon = ReturnType<typeof lookup>;
export type EditType =
  "transpose" | "double" | "insert" | "remove" | "substitute" | "grammar";
export function signals(
  lex: Lexicon,
  left: string,
  original: string,
  right: string,
  candidate: string,
  kind: EditType,
) {
  const old = lex.id(original),
    target = lex.id(candidate),
    l = lex.id(left),
    r = lex.id(right);
  const a = lex.association(l, target),
    b = lex.association(target, r);
  const c = lex.association(l, old),
    d = lex.association(old, r);
  const f = lex.frequency(target),
    g = lex.frequency(old);
  return [
    Math.min(original.length, 12) / 12,
    f / 20,
    g / 20,
    a / 12,
    b / 12,
    c / 12,
    d / 12,
    +(a > 0),
    +(b > 0),
    +(c > 0),
    +(d > 0),
    +lex.protectedWord(original),
    +(kind === "grammar"),
    +(kind === "transpose"),
    +(kind === "double"),
    +(kind === "substitute"),
    (Math.max(a, b) - Math.max(c, d)) / 12,
    (Math.min(a, b) - Math.min(c, d)) / 12,
  ];
}
export function linear(inputs: number[], weights: number[]) {
  let sum = weights[inputs.length]!;
  for (let i = 0; i < inputs.length; i++) sum += inputs[i]! * weights[i]!;
  return sum;
}
export function confidence(
  net: EditNetwork,
  x: number[],
  hidden: number[] = [],
) {
  for (let i = 0; i < net.hidden.length; i++)
    hidden[i] = Math.tanh(linear(x, net.hidden[i]!));
  return 1 / (1 + Math.exp(-linear(hidden, net.output)));
}
