import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test.each([
  [
    "en",
    "../Apps/English/English-Automaticity/apps/web/public/replacements/en/grammar.html",
    "Library exercises are counted separately",
  ],
  [
    "de",
    "../Apps/Deutsch/Deutsch-Automaticity/apps/web/public/replacements/de/grammatik.html",
    "Übungen im Grammatiklabor werden getrennt",
  ],
])(
  "%s explains the separate library counter and links to the learning path",
  (_language, path, copy) => {
    const html = readFileSync(new URL(path, import.meta.url), "utf8");
    expect(html).toContain(copy);
    expect(html).toMatch(/data-library-progress-note[\s\S]*?href="\/practice"/);
  },
);
