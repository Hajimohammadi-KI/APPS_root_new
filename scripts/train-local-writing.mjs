// bun scripts/train-local-writing.mjs <directory of decompressed UTF-8 TSVs>
// Input: https://downloads.tatoeba.org/exports/per_language/{eng,deu}/{code}_sentences.tsv.bz2
// Text by Tatoeba contributors (https://tatoeba.org), CC BY 2.0 FR.
// https://creativecommons.org/licenses/by/2.0/fr/ . Snapshot 2026-12-12.
// This script never downloads text. It writes aggregate word/adjacency statistics
// and weights. No learner, app curriculum, evaluation or staff files are read.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  alphabet,
  symbols,
  windowsOf,
  protectionSize,
  hashes,
  pairBase,
  lookup,
  signals,
  confidence,
} from "../shared/learning-core/src/local-writing-model.ts";
const expected = {
  en: "39080818f25ad6d79294348dc7e62ab37d385daab3d953579d7fd417f3dad7a9",
  de: "76691d35a863144631eb30405b513b404e4b628b403ba140188a74082db950e5",
};
if (!process.argv[2])
  throw Error(
    "Supply a directory containing eng_sentences.tsv and deu_sentences.tsv",
  );
const dir = resolve(import.meta.dirname, "../shared/learning-core/src");
let state = 971;
const rand = () =>
  (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
function build(lang) {
  const code = lang === "en" ? "eng" : "deu";
  const raw = readFileSync(resolve(process.argv[2], code + "_sentences.tsv"));
  if (createHash("sha256").update(raw).digest("hex") !== expected[lang])
    throw Error("Unexpected training snapshot: " + code);
  // Keep an untouched slice for out-of-sample diagnostics, including vocabulary.
  const rows = raw
    .toString("utf8")
    .split("\n")
    .filter((row) => parseInt(row, 10) % 23 !== 0);
  const tokens = (s) =>
    s
      .slice(s.indexOf("\t", s.indexOf("\t") + 1) + 1)
      .match(/[A-Za-zäöüßÄÖÜẞ]+(?:['’][A-Za-z]+)?|[.,?!;:]/gu) ?? [];
  const counts = new Map(),
    caps = new Map();
  const inc = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
  let n = 0;
  for (const row of rows) {
    if (!row || row.length > 500) continue;
    n++;
    for (const [i, t] of tokens(row).entries()) {
      const w = t.toLowerCase();
      if (!/^[a-zäöüß]+$/u.test(w)) continue;
      inc(counts, w);
      if (i && t !== w) inc(caps, w);
    }
  }
  const sorted = [...counts]
    .filter(([w, c]) => c >= 8 && w.length <= 23)
    .sort((a, b) => b[1] - a[1])
    .slice(0, pairBase);
  const ids = new Map(sorted.map(([w], i) => [w, i]));
  const words = sorted.map(([w, c]) =>
    (caps.get(w) ?? 0) > c * 0.52 ? w[0].toUpperCase() + w.slice(1) : w,
  );
  const bits = new Uint8Array(Math.ceil(protectionSize / 6));
  for (const [w, c] of counts)
    if (c >= 2 && !ids.has(w))
      for (const h of hashes(w)) bits[Math.floor(h / 6)] |= 1 << (h % 6);
  const pairs = new Map(),
    samples = [];
  for (const row of rows) {
    if (!row || row.length > 500) continue;
    const seq = tokens(row.toLowerCase());
    let prev;
    for (let i = 0; i < seq.length; i++) {
      const w = seq[i],
        id = ids.get(w);
      if (id !== undefined && prev !== undefined)
        inc(pairs, prev * pairBase + id);
      if (
        id !== undefined &&
        prev !== undefined &&
        i < seq.length - 1 &&
        rand() < 0.022
      )
        samples.push([seq[i - 1], w, seq[i + 1]]);
      prev = id;
    }
  }
  const pack = (n) => Math.min(15, Math.round(Math.log2(n + 1)));
  const records = [...pairs]
    .filter(([, n]) => n >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 48000);
  // Learn high-support German singular determiner classes. A noun whose
  // case or number is ambiguous is kept outside the correction vocabulary.
  const genders =
    lang === "en"
      ? ""
      : words
          .map((w, i) => {
            if (w[0] === w[0].toLowerCase()) return "-";
            const after = (a) => pairs.get(ids.get(a) * pairBase + i) ?? 0;
            const f = after("eine"),
              m = after("einen"),
              n = after("das");
            if (f >= 3 && after("die") >= 4 && f > 5 * (m + n)) return "f";
            if (m >= 3 && after("der") >= 4 && m > 5 * (f + n)) return "m";
            if (n >= 4 && after("ein") >= 2 && n > 5 * (m + f)) return "n";
            return "-";
          })
          .join("");
  const rareForms = [...counts]
    .filter(
      ([w, c]) => c >= 2 && w.length >= 6 && w.length <= 26 && !ids.has(w),
    )
    .sort((a, b) => b[1] - a[1]);
  // Keep the original ranking features and pair IDs fixed. Extend only
  // the inference vocabulary after constructing the training examples.
  const forms = (list) =>
    list
      .filter(([w, c]) => lang === "de" || (caps.get(w) ?? 0) < c * 0.25)
      .map(([w, c]) =>
        (caps.get(w) ?? 0) > c * 0.55 ? w[0].toUpperCase() + w.slice(1) : w,
      );
  // Include even singleton spellings when estimating which letter sequences
  // are plausible. The held-out sentences are excluded above, before tokenisation.
  const windows = new Uint8Array(Math.ceil(symbols.length ** 4 / 6));
  for (const w of counts.keys())
    for (const n of windowsOf(w)) windows[Math.floor(n / 6)] |= 1 << (n % 6);
  const data = {
    windows: Array.from(windows, (b) => alphabet[b]).join(""),
    rare: forms(
      rareForms
        .filter(([w, c]) => c >= 3 && w.length >= 8 && w.length <= 18)
        .slice(0, 17000),
    ).join(" "),
    genders,
    words: words.join(" "),
    frequencies: sorted
      .map(([, n]) => alphabet[Math.round(Math.log2(n + 1))])
      .join(""),
    protectedWords: Array.from(bits, (b) => alphabet[b]).join(""),
    pairs: records.map(([k, n]) => (k * 16 + pack(n)).toString(36)).join(" "),
  };
  console.log(
    lang,
    n,
    "sentences",
    words.length,
    "words",
    records.length,
    "bigrams",
  );
  const lex = lookup(data);
  const rowsForTraining = [];
  const add = (l, x, r, y, type, label) =>
    rowsForTraining.push([signals(lex, l, x, r, y, type), label]);
  const confusions = (
    lang === "en"
      ? [
          "at in on for by of with from to about into out",
          "the an a",
          "did do does",
          "had have has",
          "were was is are am be",
          "written wrote write writes",
          "been went gone go goes",
          "us we them they me I him he her she",
        ]
      : [
          "für in auf mit an zu von über um aus bei nach",
          "die der dem das den des",
          "ein eine einem einen einer eines",
          "war ist bin bist waren sind seid",
          "haben hat hatte habe hast",
          "dich dir ich mich mir er ihm ihn sie ihr",
        ]
  ).map((t) => t.toLowerCase().split(" "));
  for (let i = samples.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [samples[i], samples[j]] = [samples[j], samples[i]];
  }
  let syntax = 0,
    spelling = 0;
  for (const [l, y, r] of samples) {
    if (syntax < 9000) {
      const group = confusions.find((list) => list.includes(y));
      if (group) {
        const x = group[Math.floor(rand() * group.length)];
        if (x !== y) {
          add(l, x, r, y, "grammar", 1);
          add(l, y, r, x, "grammar", 0);
          syntax++;
        }
      }
    }
    if (spelling < 15000 && y.length >= 5) {
      const i = 1 + Math.floor(rand() * (y.length - 2)),
        c = y[i],
        a = y.slice(0, i),
        b = y.slice(i + 1);
      const [x, t] = [
        [a + b, "insert"],
        [a + b[0] + c + b.slice(1), "transpose"],
        [a + c + c + b, "double"],
        [a + "e" + b, "substitute"],
        [a + "s" + c + b, "remove"],
      ][Math.floor(rand() * 5)];
      if (x === y) continue;
      add(l, x, r, y, t, 1);
      // Negative controls include valid words as well as a competing proposal
      // drawn from another context with the same error class.
      const rival = words[Math.floor(rand() * words.length)].toLowerCase();
      if (rival !== y && rival.length >= 4) add(l, x, r, rival, t, 0);
      if (i > 1) add(l, y, r, rival, t, 0);
      spelling++;
    }
    if (spelling >= 15000 && syntax >= 9000) break;
  }
  data.rare = forms(rareForms).join(" ");
  return { data, rows: rowsForTraining };
}
function fit(rows) {
  const init = (n) => Array.from({ length: n + 1 }, () => rand() * 0.4 - 0.2);
  const net = {
    hidden: Array.from({ length: 12 }, () => init(rows[0][0].length)),
    output: init(12),
  };
  const h = [];
  for (let epoch = 0; epoch < 14; epoch++) {
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    const rate = 0.026 / (1 + epoch * 0.25);
    for (const [x, y] of rows) {
      const grad = (y - confidence(net, x, h)) * rate;
      for (let j = 0; j < h.length; j++) {
        const u = grad * net.output[j] * (1 - h[j] * h[j]),
          layer = net.hidden[j];
        for (let k = 0; k < x.length; k++) layer[k] += u * x[k];
        layer[x.length] += u;
        net.output[j] += grad * h[j];
      }
      net.output[h.length] += grad;
    }
  }
  return JSON.parse(
    JSON.stringify(net, (_, v) =>
      typeof v === "number" ? Number(v.toFixed(7)) : v,
    ),
  );
}
const en = build("en"),
  de = build("de"),
  training = [...en.rows, ...de.rows],
  model = fit(training);
console.log(training.length, "contrastive examples");
for (const [name, value] of Object.entries({
  en: en.data,
  de: de.data,
  network: model,
})) {
  const heading =
    "// Generated by scripts/train-local-writing.mjs from Tatoeba (CC BY 2.0 FR), 2026-12-12.\n// Aggregate statistical features only. https://tatoeba.org/en/downloads\n// prettier-ignore\n";
  writeFileSync(
    resolve(dir, "local-writing-" + name + ".ts"),
    heading + "export const " + name + " = " + JSON.stringify(value) + ";\n",
  );
}
