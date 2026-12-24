import { expect, test } from "bun:test";
import { resolve } from "node:path";

// Render the unsynced shared module using each workspace's React installation.
function renderQuestions(language: "de" | "en") {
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
 import {CoachConversation} from "./shared/language-home/coach-conversation";
 import {coachBank} from "./shared/learning-core/src/automaticity/coach-bank";
 const rows=[];
 for(const domain of ["study","thesis","work","life"]){
 const task=coachBank.find(t=>t.domain===domain && t.language==="${language}");
 const turns=Array.from({length:6},(_,round)=>renderToStaticMarkup(createElement(CoachConversation,{task,round,onAnswer:()=>false,onBusy:()=>{}})));
 // Uncertainty deserves a clarification, not the next canned scenario.
 const clarification=renderToStaticMarkup(createElement(CoachConversation,{task,round:1,cue:"uncertain",onAnswer:()=>false,onBusy:()=>{}}));
 rows.push({task,turns,clarification});
 }
 console.log(JSON.stringify(rows));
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
  return JSON.parse(result.stdout.toString()) as {
    task: {
      domain: string;
      title: string;
      answer: string;
      wrong: string;
      prompt: string;
      promptFa: string;
      chunk: string;
    };
    turns: string[];
    clarification: string;
  }[];
}
for (const language of ["en", "de"] as const) {
  test(
    "W04 one ungraded, bilingual speaking prompt across five turns and a fresh situation in " +
      language,
    () => {
      const items = renderQuestions(language);
      const topics = new Set<string>();
      for (const { turns, task, clarification } of items) {
        expect(clarification).not.toBe(turns[1]);
        expect(clarification).toContain(
          language === "de" ? "klären" : "clarify",
        );
        const questions = new Set<string>();
        for (const [round, html] of turns.entries()) {
          expect(html).toContain("data-conversation=");
          expect(html).toContain(`lang="${language}" dir="ltr"`);
          expect(html).toContain('lang="fa" dir="rtl"');
          expect(html).toContain("data-conversation-response=");
          expect(html).toContain("data-conversation-send=");
          expect(html).toContain('aria-describedby="conversation-question"');
          expect(html).toContain(task.title);
          expect(html.match(/<h2\b/g)).toHaveLength(1);
          expect(html.match(/\?/g)).toHaveLength(1);
          const question = html.match(/<h2[^>]*>([^<]+)<\/h2>/)?.[1] ?? "";
          expect(question).toContain("?");
          for (const answer of [
            task.answer,
            task.wrong,
            task.prompt,
            task.promptFa,
            task.chunk,
          ])
            expect(html).not.toContain(answer);
          expect(html).not.toContain("data-verdict");
          expect(html).not.toContain("data-reference");
          questions.add(question);
          if (round < 5) topics.add(question);
          if (round === 0)
            expect(html).toContain(`data-domain="${task.domain}"`);
          if (round === 5)
            expect(html).not.toContain(`data-domain="${task.domain}"`);
        }
        expect(questions.size).toBe(6);
      }
      expect(topics.size).toBe(20);
    },
  );
}
