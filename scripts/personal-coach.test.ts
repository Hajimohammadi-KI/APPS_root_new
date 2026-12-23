import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
// Exercise the canonical learner UI before copying it to the two app workspaces.
for (const language of ["de", "en"]) {
  test(
    language +
      " W32 has an explicit entry, one empty prompt and private progress without teaching answers",
    () => {
      const root = resolve(import.meta.dir, "..");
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
 // Load the complete shared surface so the deep link is tested in the real coach.
 import * as daily from "./shared/learning-core/src/automaticity/index";
 const checks=daily;
 mock.module("@automaticity/learning-core/automaticity",()=>daily);
 const {AdaptiveCoach}=await import("./shared/language-home/adaptive-coach");
 const {PersonalCheck}=await import("./shared/language-home/personal-check");
 const language="${language}",day="2027-01-02",now=Date.parse(day+"T12:00Z");
 const start=daily.createCoach(language,day,{minutes:45,goal:"Short talk",deadline:"2027-02-01",time:"16:00",available:315,starter:false});
 const show=(state)=>renderToStaticMarkup(createElement(PersonalCheck,{state,day,save:()=>false,now,question:checks.personalPrompt(state,day,now)}));
 const state=checks.personalPreference(start,true);
 const question=checks.personalPrompt(state,day,now);
 const quiz=show(state);
 // The status attribute data-personal-enabled cannot substitute for an actual consent button.
 const consent='data-personal-enable=""';
 if(!show(start).includes(consent)||!quiz.includes('data-personal-phase="pre"')||!quiz.includes("data-personal-answer")||quiz.includes(question.item.answers[0])||!quiz.includes('dir="rtl"'))throw Error("Missing check or premature answer");
 const first=checks.answerPersonal(state,day,now,question.key,"Private secret words",false);
 const second=checks.personalPrompt(first,day,now);
 const complete=checks.answerPersonal(first,day,now,second.key,second.item.answers[0],false);
 const report=show(complete);
 if(!report.includes("data-personal-history")||!report.includes('data-matches="1"')||report.includes("Private secret words"))throw Error("Report must only contain measured results");

 // Existing non-45-minute plans used to lose the #personal-check destination.
 const regular=daily.createCoach(language,day,{...start.prefs,minutes:30});
 const short=daily.chooseCoachDay(regular,day,true);
 const visit=(state,hash="#personal-check")=>{
   globalThis.window={location:{hash}};
   return renderToStaticMarkup(createElement(AdaptiveCoach,{state,day,save:()=>{throw Error("Opening a link must never change a plan")}}));
 };
 for(const existing of [regular,short]){
   if(visit(existing,"").includes('id="personal-check"')) throw Error("Ordinary short plan must stay compact");
   const entry=visit(existing);
   if(entry.split('id="personal-check"').length!==2||!entry.includes("data-personal-plan")||entry.includes(consent)) throw Error("No entry for a shorter plan");
   const chosen=daily.useGuidedDay(existing,day);
   if(chosen.prefs.minutes!==30||chosen.personal||!visit(chosen).includes(consent)) throw Error("A one-day switch must preserve the usual plan and ask before enabling checks");
 }
 // A started plan cannot supply evidence of ability before practice.
 const locked=visit(daily.trackCoachTime(short,day,0,9));
 if(!locked.includes('id="personal-check"')||!locked.includes("data-personal-started")||locked.includes("data-personal-plan")||locked.includes(consent))throw Error("Do not switch a started day or invent a late baseline");
 `,
        ],
        {
          cwd: root,
          env: {
            ...process.env,
            NODE_PATH: [
              resolve(root, app, "apps/web/node_modules"),
              resolve(root, app, "node_modules"),
            ].join(process.platform === "win32" ? ";" : ":"),
          },
        },
      );
      if (result.exitCode) throw Error(result.stderr.toString().slice(-440));
      const home = resolve(root, "shared/language-home");
      expect(
        readFileSync(resolve(home, "adaptive-coach.tsx"), "utf8"),
      ).toContain("<PersonalCheck");
      expect(
        readFileSync(resolve(home, "coach-progress.tsx"), "utf8"),
      ).toContain("personalReportLines");
    },
  );
}

// A temporary switch away from 45 minutes must not reset an explicit opt-in or opt-out.
test("First use retains the chosen check preference when the checkbox remounts", () => {
  const form = readFileSync(
    resolve(import.meta.dir, "../shared/language-home/coach-sections.tsx"),
    "utf8",
  );
  expect(form).toMatch(/name="personal"\s+checked=\{personal\}/u);
});
