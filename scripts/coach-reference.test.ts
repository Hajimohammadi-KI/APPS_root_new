import { expect, test } from "bun:test";
import { resolve } from "node:path";

// Scope module resolution to this render. The shared sources have no
// node_modules of their own and run in each app's React installation.
function reference(language: "en" | "de") {
  const cwd = resolve(import.meta.dir, "..");
  const app =
    language === "de"
      ? "Apps/Deutsch/Deutsch-Automaticity"
      : "Apps/English/English-Automaticity";
  const result = Bun.spawnSync(
    [
      process.execPath,
      "-e",
      `
    import {createElement} from "react";
    import {renderToStaticMarkup} from "react-dom/server";
    import {CoachReference} from "./shared/language-home/coach-reference";
    console.log(renderToStaticMarkup(createElement(CoachReference,{language:"${language}"})));
  `,
    ],
    {
      cwd,
      env: {
        ...process.env,
        NODE_PATH: [
          resolve(cwd, app, "apps/web/node_modules"),
          resolve(cwd, app, "node_modules"),
        ].join(process.platform === "win32" ? ";" : ":"),
      },
    },
  );
  if (result.exitCode) throw Error(result.stderr.toString());
  const html = result.stdout.toString();
  expect(html).toContain("data-reference");
  expect(html).toContain('lang="fa" dir="rtl"');
  expect(html).toContain('lang="' + language + '" dir="ltr"');
  expect(html).toContain('scope="row"');
  expect(html).toContain('scope="col"');
  expect(html).not.toContain("<details");
  return html;
}

test("W04 post-attempt German reference retains grammatical gender and all cases", () => {
  const html = reference("de");
  for (const name of ["Nominativ", "Akkusativ", "Dativ", "Genitiv"])
    expect(html).toContain(name);
  const section = html
    .split('data-reference-table="articles"')[1]!
    .split("</table>")[0]!;
  const articles = [
    ...section.matchAll(/<td data-gender="([mfnp])">([\s\S]*?)<\/td>/gu),
  ].map(
    (row) =>
      row[1] +
      " " +
      row[2]
        ?.replace(/<[^>]+>/gu, " ")
        .trim()
        .replace(/\s+/gu, " "),
  );
  expect(articles).toEqual([
    "m der ein kein mein",
    "f die eine keine meine",
    "n das ein kein mein",
    "p die — keine meine",
    "m den einen keinen meinen",
    "f die eine keine meine",
    "n das ein kein mein",
    "p die — keine meine",
    "m dem einem keinem meinem",
    "f der einer keiner meiner",
    "n dem einem keinem meinem",
    "p den — keinen meinen",
    "m des eines keines meines",
    "f der einer keiner meiner",
    "n des eines keines meines",
    "p der — keiner meiner",
  ]);
  const ending = html
    .split('data-reference-table="endings"')[1]!
    .split("</table>")[0]!;
  const endings = [...ending.matchAll(/<td>([\s\S]*?)<\/td>/gu)].map((row) =>
    [...row[1]!.matchAll(/data-ending="">([a-z]+)<\/span>/gu)]
      .map((e) => e[1])
      .join("/"),
  );
  // Strong, weak and mixed, in that order.
  expect(endings).toEqual([
    "er/e/er",
    "e/e/e",
    "es/e/es",
    "e/en/en",
    "en/en/en",
    "e/e/e",
    "es/e/es",
    "e/en/en",
    "em/en/en",
    "er/en/en",
    "em/en/en",
    "en/en/en",
    "en/en/en",
    "er/en/en",
    "en/en/en",
    "er/en/en",
  ]);
  expect(html).toContain('data-ending=""');
  expect(html).not.toContain('data-ending="">meinen');
});

test("W04 English reference distinguishes determiner, pronoun, adjective, subject and embedded question", () => {
  const html = reference("en");
  for (const text of [
    "mine",
    "theirs",
    "my",
    "its",
    "an hour",
    "a university",
    "new books",
    "where she works",
    "does she work",
    "because",
  ])
    expect(html).toContain(text);
  expect(html).not.toContain("it's books");
  expect(html).not.toContain("Kasus");
});
