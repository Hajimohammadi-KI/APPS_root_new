import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { delimiter, resolve } from "node:path";

const source = (file: string) =>
  readFileSync(
    resolve(import.meta.dir, "../shared/language-home", file),
    "utf8",
  );

// The same submit handler accepts two writing modes and optional voice transcripts.
// Verify every editor is wired, including the microphone path unavailable to offline CI.
test("R04 answer errors are linked to the submitted field in all three modes", () => {
  const coach = source("adaptive-coach.tsx");
  const voice = source("coach-voice.tsx");
  const free = source("coach-conversation.tsx");
  expect(coach.includes('useAnswerError("ac-question")')).toBe(true);
  expect(free.includes('useAnswerError("conversation-question")')).toBe(true);
  expect(voice.includes("const error = useAnswerError()")).toBe(true);
  expect(coach.includes("coachSentence(response.text)")).toBe(true);
  expect(coach.includes("onInputCapture")).toBe(false);
});

// Render both fields together without asking for microphone permission. A rejected
// transcript must not mark the read-only text editor as invalid or duplicate the alert.
for (const app of [
  "English/English-Automaticity",
  "Deutsch/Deutsch-Automaticity",
]) {
  test(`R04 ${app} exposes exactly one actionable error per invalid attempt`, () => {
    const cwd = resolve(import.meta.dir, "..");
    const root = resolve(cwd, "Apps", app);
    const run = Bun.spawnSync(
      [
        process.execPath,
        "-e",
        `
      import {createElement as h, Fragment} from "react";
      import {renderToStaticMarkup as render} from "react-dom/server";
      import {AnswerErrorContext,useAnswerError} from "./shared/language-home/coach-voice";
      function Field({question}){
        const {attributes,message}=useAnswerError(question);
        return h(Fragment,null,h("textarea",attributes),message);
      }
      const renderFields=value=>render(h(AnswerErrorContext.Provider,{value},
        h(Field,{question:"ac-question"}),h(Field,{})));
      console.log(JSON.stringify([null,"written","transcript"].map(renderFields)));
    `,
      ],
      {
        cwd,
        env: {
          ...process.env,
          NODE_PATH: [
            resolve(root, "apps/web/node_modules"),
            resolve(root, "node_modules"),
          ].join(delimiter),
        },
      },
    );
    if (run.exitCode) throw Error(run.stderr.toString());
    const [clean, written, transcript] = JSON.parse(run.stdout.toString()) as [
      string,
      string,
      string,
    ];
    expect(clean).not.toContain("ac-validation");
    expect(clean).not.toContain("aria-invalid");
    for (const html of [written, transcript]) {
      expect(html.match(/aria-invalid="true"/gu)).toHaveLength(1);
      expect(html.match(/id="ac-validation"/gu)).toHaveLength(1);
    }
    expect(written).toContain('aria-describedby="ac-question ac-validation"');
    expect(transcript).toContain('aria-describedby="ac-question"');
    expect(transcript).toContain('aria-describedby="ac-validation"');
  });
}

test("R04 both kinds of feedback and questions are programmatically focusable without adding tab stops", () => {
  for (const file of [
    "coach-analysis",
    "coach-transfer",
    "adaptive-coach",
    "coach-conversation",
  ]) {
    expect(
      /<h2[^>]*data-coach-heading[^>]*tabIndex=\{-1\}/u.test(
        source(file + ".tsx"),
      ),
    ).toBe(true);
  }
  expect(source("daily-coach.css").includes("[data-coach-heading]")).toBe(true);
});

test("R04 deferring placement leaves a keyboard target when Later disappears", () => {
  expect(source("placement.tsx").includes("entryButton.current?.focus(")).toBe(
    true,
  );
});
