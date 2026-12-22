import { expect, test } from "bun:test";
import { resolve } from "node:path";

// Use the canonical modules even before their copies are synced to the apps.
function render(language: "de" | "en") {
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
    import {mock} from "bun:test";
    import {createElement} from "react";
    import {renderToStaticMarkup} from "react-dom/server";
    import * as daily from "./shared/learning-core/src/automaticity/daily-coach";
    import * as diary from "./shared/learning-core/src/automaticity/coach-diary";
    import * as bank from "./shared/learning-core/src/automaticity/coach-bank";
    import * as policy from "./shared/learning-core/src/automaticity/coach-policy";
    mock.module("@automaticity/learning-core/automaticity",()=>({...daily,...diary,...bank,...policy}));
    const {CoachProgress}=await import("./shared/language-home/coach-progress");
    const day="2027-01-02", start="2026-12-31", language="${language}";
    const today=daily.createCoach(language,day,{minutes:45,goal:"Short talk",deadline:"2027-02-01",time:"16:00",available:315,starter:false});
    const render=(state,finalStage)=>renderToStaticMarkup(createElement(CoachProgress,{state,day,save:()=>false,finalStage}));
    const first=render(today,true);
    const closed=render(today,false);
    if(!first.includes("data-download"))throw Error("Final report is closed on first render");
    let s={...today,started:start};
    s=daily.trackCoachTime(s,start,0,85);
    s=daily.chooseCoachDay(s,day,true);
    s=daily.trackCoachTime(s,day,0,64);
    s=diary.savePracticeMinutes(s,day,19);
    const tasks=bank.coachBank;
    const attempt=(response)=>{const {task}=diary.currentQuestion(s,day,tasks);s=diary.train(s,day,tasks,task.id,response(task))};
    attempt(t=>({mode:"text",text:t.answer,latencyMs:null}));
    attempt(t=>({mode:"text",text:t.wrong,latencyMs:null}));
    attempt(t=>({mode:"text",text:t.answer,latencyMs:null}));
    attempt(t=>({mode:"speech",durationMs:3456}));
    console.log(JSON.stringify({first,closed,summary:render(s,true)}));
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
    first: string;
    closed: string;
    summary: string;
  };
}

for (const language of ["en", "de"] as const) {
  test(`W04 ${language} report distinguishes timer, plan, self-report, and independent results across a calendar boundary`, () => {
    const { first, closed, summary } = render(language);
    expect(first).toContain('open=""');
    expect(first).toContain("data-download");
    expect(first).toContain("00:00 / 45:00");
    expect(first).not.toContain("NaN");
    expect(closed).not.toContain("data-download");
    expect(summary).toContain(
      language === "de" ? "Ziel für morgen" : "Tomorrow’s goal",
    );
    expect(summary).toContain(
      language === "de" ? "Nächste Wiederholung" : "Next review",
    );
    expect(summary).toContain("2027-01-03");
    expect(summary).toContain("01:04 / 10:00");
    expect(summary).toContain("02:29 / 55:00");
    expect(summary).toContain("19 min");
    expect(summary.match(/data-report-day=/gu)).toHaveLength(7);
    expect(summary).toContain('data-report-day="2026-12-27"');
    expect(summary).toContain('data-report-day="2026-12-31"');
    expect(summary).toContain('data-report-day="2027-01-02"');
    expect(summary).toContain('aria-current="date"');
    expect(summary).toContain("1/2 · 50 %");
    expect(summary).toContain("01:25");
    expect(summary).not.toContain("1/4");
    expect(summary).not.toContain("data:audio");
  });
}
