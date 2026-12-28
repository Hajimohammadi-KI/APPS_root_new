const compiled = new WeakMap<RegExp, RegExp>();
/** Every place where a rule fits, read with one compiled pattern. */
export function* matchesOf(pattern: RegExp, text: string) {
  let search = compiled.get(pattern);
  if (!search)
    compiled.set(
      pattern,
      (search = new RegExp(pattern.source, pattern.flags + "g")),
    );
  search.lastIndex = 0;
  for (let m = search.exec(text); m; m = search.exec(text)) {
    const next = m[0] ? search.lastIndex : search.lastIndex + 1;
    // A dash or three dots end the clause, so no rule reads across them.
    if (!/\s[-–—]\s|…|\.\.\./u.test(m[0])) yield m;
    search.lastIndex = next;
  }
}
