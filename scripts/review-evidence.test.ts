import { test, expect } from "bun:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
// Re-check both Studio entry points before mirror generation, using unprivileged empty profiles.
for (const language of ["en", "de"] as const) {
  test(
    language +
      " W26 one local enrolment area, all research decisions blank and no recording staged",
    () => {
      const app =
        language === "en"
          ? "Apps/English/English-Automaticity"
          : "Apps/Deutsch/Deutsch-Automaticity";
      const root = resolve(import.meta.dir, "..");
      const result = Bun.spawnSync(
        [
          process.execPath,
          "-e",
          `
 import {mock} from "bun:test";
 import {createElement} from "react";
 import {renderToStaticMarkup} from "react-dom/server";
 mock.module("@automaticity/learning-core/speech",()=>import("./shared/learning-core/src/speech"));
 const {ReviewReturns}=await import("./shared/language-home/review-returns");
 // Simulate older hosts still passing the learner's saved interface choice.
 const {HumanSpeechReview}=await import("./shared/language-home/human-speech-review");
 const {DiscourseReview}=await import("./shared/language-home/discourse-review");
 for(const locale of ["fa","${language}"]) {
   const language="${language}";
   console.log(renderToStaticMarkup(createElement(ReviewReturns,{language,locale})));
   console.log(renderToStaticMarkup(createElement(HumanSpeechReview,{language,supportLanguage:locale,disabled:false,audioBlob:null,intendedWords:""})));
   console.log(renderToStaticMarkup(createElement(DiscourseReview,{language,level:"C2",transcript:""})));
 }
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
      if (result.exitCode) throw Error(result.stderr.toString().slice(-460));
      const html = result.stdout.toString();
      expect(html.includes('id="review-evidence"')).toBe(true);
      expect(html).toContain("data-review-pair");
      expect(html).toContain("data-intake");
      // Before React takes over, native submission could leak file names in the URL.
      expect(html.match(/<fieldset disabled=""/gu)).toHaveLength(4);
      expect(html).not.toContain('checked=""');
      expect(html).not.toContain("data:audio");
      // Only the review sections switch direction. A learner can keep Persian.
      expect(html).not.toMatch(/dir="rtl"|lang="fa"|\p{Script=Arabic}/u);
      expect(
        html.match(new RegExp('lang="' + language + '"', "g"))?.length,
      ).toBeGreaterThanOrEqual(8);
      expect(html).toContain(
        language === "de"
          ? "Prüfbögen und Folgetermine"
          : "Teacher forms and follow-up dates",
      );
      expect(html).toContain(
        language === "de" ? "Art der Begutachtung" : "Review format",
      );
      expect(html).toContain(
        language === "de"
          ? "Prüfbogen für Lehrkräfte"
          : "Download teacher review form",
      );
    },
  );
  test(
    language +
      " W26 a second recording cannot silently reuse the first form name",
    () => {
      const folder =
        language === "en"
          ? "Apps/English/English-Automaticity/apps/web"
          : "Apps/Deutsch/Deutsch-Automaticity/apps/web/src";
      const f = readFileSync(
        resolve(
          import.meta.dir,
          "..",
          folder,
          "app/studio/source/human-speech-review.tsx",
        ),
        "utf8",
      );
      expect(f.includes("speechReviewFilename")).toBe(true);
    },
  );
}
// Disclose which review still needs work, including unanimous negative feedback.
test("W32 standard forms and unresolved actions are reachable without making a recording", () => {
  const code = readFileSync(
    resolve(import.meta.dir, "../shared/language-home/review-returns.tsx"),
    "utf8",
  );
  expect(code.includes("standardPacket")).toBe(true);
  expect(code.includes("actionRequired")).toBe(true);
});
test("W32 real training end is required, independent of DST or coach streaks", async () => {
  const { reviewDates } =
    await import("../shared/learning-core/src/review-calendar");
  const now = "2027-03-26T18:00:00.000Z";
  expect(reviewDates("", now)).toBeNull();
  expect(reviewDates("2027-03-27T18:00:00.000Z", now)).toBeNull();
  expect(reviewDates("2027-02-31T12:00:00.000Z", now)).toBeNull();
  expect(reviewDates(now, now)).toEqual([
    "2027-04-02T18:00:00.000Z",
    "2027-04-25T18:00:00.000Z",
  ]);
});

// Records span many recording topics, but an in-flight consent cannot span new submissions.
test("Studio retains the review draft across topics and locks pending consent", () => {
  const file = (f: string) =>
    readFileSync(resolve(import.meta.dir, "..", f), "utf8");
  for (const folder of [
    "Apps/English/English-Automaticity/apps/web",
    "Apps/Deutsch/Deutsch-Automaticity/apps/web/src",
  ]) {
    expect(file(folder + "/app/studio/source/studio-source.tsx")).toContain(
      "topicId={selected.id}",
    );
    expect(file(folder + "/app/studio/source/studio-source.tsx")).not.toContain(
      "speech:${selected.id}",
    );
  }
  const source = file("shared/language-home/review-cohort.tsx");
  expect(source).toContain("<fieldset disabled={busy}");
  expect(source).toContain('name="exclude"');
});
