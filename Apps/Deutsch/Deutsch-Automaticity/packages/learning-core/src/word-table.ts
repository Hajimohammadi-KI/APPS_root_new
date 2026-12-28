/**
 * A table that is asked with the learner's own words. A plain object would also
 * answer "constructor" or "toString", with a function instead of a word.
 */
export const wordTable = <T>(entries: Readonly<Record<string, T>>) =>
  Object.assign(Object.create(null) as object, entries) as Readonly<
    Record<string, T | undefined>
  >;
