const compiled = new WeakMap<RegExp, RegExp>();

// V8 folds both Unicode case properties under /iu. A German rule would then
// read a noun as a verb ("Interessen der Frauen geholfen") or reject every
// following word as a capitalized name. Scope the flag to keep literal words
// case-insensitive and the explicit uppercase/lowercase tests case-sensitive.
const foldedProperties = /\p{Lu}/iu.test("a");
function acceptsScopedFlags() {
  try {
    // Construct at runtime so older browsers can still load the application.
    return !new RegExp("(?-i:\\p{Lu})", "iu").test("a");
  } catch {
    return false;
  }
}
const scopedFlags = foldedProperties && acceptsScopedFlags();

function compileRule(pattern: RegExp) {
  const flags = pattern.flags + "g";
  // This includes named noun captures followed by a negative case test
  // ("im Sommer" followed by a verb). Name suffixes remain independent.
  if (
    !foldedProperties ||
    !pattern.ignoreCase ||
    !(
      pattern.source.includes("(?<n>\\p{Lu}") ||
      (pattern.source.includes("(?<n>") && pattern.source.includes(" \\p{Lu})"))
    )
  )
    return new RegExp(pattern.source, flags);
  // Only standalone properties are atoms. Leave a bracket expression intact.
  const source = scopedFlags
    ? pattern.source.replace(/\[(?:\\.|[^\]\\])*\]|\\p\{L[ul]\}/gu, (atom) =>
        atom.startsWith("[") ? atom : "(?-i:" + atom + ")",
      )
    : pattern.source;
  return new RegExp(source, flags);
}

// A negative lookahead can backtrack from "Preise" to "Preis". Discard
// the whole match (including its article) instead of replacing a fragment.
function completeNoun(match: RegExpExecArray, text: string) {
  const range = match.indices?.groups?.n;
  if (!range || !/^\p{Lu}/u.test(match.groups?.n ?? "")) return true;
  const [start, end] = range;
  return !/[\p{L}\p{M}\d‑-]/u.test((text[start - 1] ?? "") + (text[end] ?? ""));
}

/** Every place where a rule fits, read with one compiled pattern. */
export function* matchesOf(pattern: RegExp, text: string) {
  let search = compiled.get(pattern);
  if (!search) compiled.set(pattern, (search = compileRule(pattern)));
  search.lastIndex = 0;
  for (let m = search.exec(text); m; m = search.exec(text)) {
    const next = m[0] ? search.lastIndex : search.lastIndex + 1;
    // A dash or three dots end the clause, so no rule reads across them.
    if (
      !/\s[-–—]\s|…|\.\.\./u.test(m[0]) &&
      (!pattern.source.includes("(?<n>\\p{Lu}") || completeNoun(m, text))
    )
      yield m;
    search.lastIndex = next;
  }
}
