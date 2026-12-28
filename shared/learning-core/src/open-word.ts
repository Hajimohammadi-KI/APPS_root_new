// One word of a draft can be open: waiters or writers? The other mistakes of
// the sentence do not depend on it, so their corrections stay. A change that
// touches the open word or stands right beside it does depend on it.
const words = (text: string) =>
  text.match(/[\p{L}\p{M}\p{N}'’-]+|[^\s]/gu) ?? [];

/** Is this change at an open word or right beside it? */
export function besideOpen(
  open: readonly string[],
  text: string,
  { start, end }: { readonly start: number; readonly end: number },
) {
  const before = /([\p{L}\p{M}'’-]+)\s*$/u.exec(text.slice(0, start))?.[1];
  const after = /^\s*([\p{L}\p{M}'’-]+)/u.exec(text.slice(end))?.[1];
  return [before, after, ...words(text.slice(start, end))].some(
    (word) => word !== undefined && open.includes(word),
  );
}

/** Does every change in `after` keep its distance from the open words? */
export function independentOf(
  open: readonly string[],
  before: string,
  after: string,
) {
  const [a, b] = [words(before), words(after)];
  const same: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      same[i]![j] =
        a[i] === b[j]
          ? same[i + 1]![j + 1]! + 1
          : Math.max(same[i + 1]![j]!, same[i]![j + 1]!);
  const touched = new Set<number>();
  let i = 0,
    j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (
      j >= b.length ||
      (i < a.length && same[i + 1]![j]! >= same[i]![j + 1]!)
    )
      touched.add(i++);
    else {
      // An insertion lies between two words of the draft.
      touched.add(i - 1).add(i);
      j++;
    }
  }
  return a.every(
    (word, at) =>
      !open.includes(word) ||
      ![at - 1, at, at + 1].some(
        (k) => touched.has(k) && (k === at || /\p{L}/u.test(a[k] ?? "")),
      ),
  );
}
