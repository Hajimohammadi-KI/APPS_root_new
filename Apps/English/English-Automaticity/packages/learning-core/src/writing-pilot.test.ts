import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const samples = {
  en: [
    [
      "The teacher speak too quickly for me.",
      "The teacher speaks too quickly for me.",
    ],
    ["Did Amir called his brother?", "Did Amir call his brother?"],
    ["Please explain us the next step.", "Please explain the next step to us."],
    [
      "They should have written the letter before he arrive yesterday.",
      "They should have written the letter before he arrived yesterday.",
    ],
    [
      "She is interested to learning French.",
      "She is interested in learning French.",
    ],
    [
      "Every one of my colleagues are on leave.",
      "Every one of my colleagues is on leave.",
    ],
    [
      "The students was invited to speak.",
      "The students were invited to speak.",
    ],
    ["We are living here since 2020.", "We have been living here since 2020."],
    [
      "I look forward to seeing you in Monday.",
      "I look forward to seeing you on Monday.",
    ],
    [
      "My sister work at a bakery near the station.",
      "My sister works at a bakery near the station.",
    ],
    [
      "I have a appointment with the dentist tomorrow.",
      "I have an appointment with the dentist tomorrow.",
    ],
    [
      "Did you bought the tickets yesterday?",
      "Did you buy the tickets yesterday?",
    ],
    ["He can speaks three languages.", "He can speak three languages."],
    ["There is two cups on the table.", "There are two cups on the table."],
    [
      "She has lived in Berlin since five years.",
      "She has lived in Berlin for five years.",
    ],
    [
      "I am looking forward to meet your parents.",
      "I am looking forward to meeting your parents.",
    ],
    ["Please explain me the new rule.", "Please explain the new rule to me."],
    [
      "The information you sent me were helpful.",
      "The information you sent me was helpful.",
    ],
    [
      "I have finished the report yesterday.",
      "I finished the report yesterday.",
    ],
    [
      "If we had left earlier, we would have catch the train.",
      "If we had left earlier, we would have caught the train.",
    ],
    [
      "Neither of the proposals has been discuss in detail.",
      "Neither of the proposals has been discussed in detail.",
    ],
  ],
  de: [
    ["Heute ich treffe meine Freundin.", "Heute treffe ich meine Freundin."],
    ["Er muss heute früher aufsteht.", "Er muss heute früher aufstehen."],
    ["Ich sehe einen kleine Hund.", "Ich sehe einen kleinen Hund."],
    [
      "Wenn wir Zeit hätten, würden wir öfter reise.",
      "Wenn wir Zeit hätten, würden wir öfter reisen.",
    ],
    [
      "Das ist die Frau, die wir geholfen haben.",
      "Das ist die Frau, der wir geholfen haben.",
    ],
    ["Ich weiß, dass er hat ein Auto.", "Ich weiß, dass er ein Auto hat."],
    [
      "Meine Schwester arbeiten in einer Bäckerei.",
      "Meine Schwester arbeitet in einer Bäckerei.",
    ],
    ["Ich kaufe einen Brot.", "Ich kaufe ein Brot."],
    [
      "Gestern ich habe den Bus verpasst.",
      "Gestern habe ich den Bus verpasst.",
    ],
    ["Er kann drei Sprachen spricht.", "Er kann drei Sprachen sprechen."],
    [
      "Wir fahren mit den Zug nach Hamburg.",
      "Wir fahren mit dem Zug nach Hamburg.",
    ],
    [
      "Ich wohne seit zwei Jahre in Köln.",
      "Ich wohne seit zwei Jahren in Köln.",
    ],
    ["Ich hoffe, dass er kommt morgen.", "Ich hoffe, dass er morgen kommt."],
    [
      "Ich helfe meinen Bruder beim Kochen.",
      "Ich helfe meinem Bruder beim Kochen.",
    ],
    [
      "Sie hat gestern nach Leipzig gefahren.",
      "Sie ist gestern nach Leipzig gefahren.",
    ],
    [
      "Ich habe gestern ein interessante Buch gelesen.",
      "Ich habe gestern ein interessantes Buch gelesen.",
    ],
    [
      "Wenn ich mehr Zeit hätte, würde ich öfter schwimme.",
      "Wenn ich mehr Zeit hätte, würde ich öfter schwimmen.",
    ],
    [
      "Der Mann, den ich gestern geholfen habe, wohnt hier.",
      "Der Mann, dem ich gestern geholfen habe, wohnt hier.",
    ],
  ],
} as const;
function review(language: "en" | "de", response: string) {
  return buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
}
for (const language of ["en", "de"] as const) {
  for (const [problem, correct] of samples[language]) {
    test(
      "W29 open writing keeps the draft and offers a bounded correction: " +
        problem,
      () => {
        const result = review(language, problem);
        expect(result.verdict).toBe("not_assessed");
        expect(result.response).toBe(problem);
        expect(result.correction).toBe(correct);
        expect(result.points.length).toBeGreaterThan(0);
        expect(review(language, correct).correction).toBeNull();
      },
    );
  }
}
for (const [language, input, expected] of [
  ["en", "She has seen him last Friday.", "She saw him last Friday."],
  [
    "en",
    "My brother and I goes to school together.",
    "My brother and I go to school together.",
  ],
  [
    "en",
    "They are interested about studying abroad.",
    "They are interested in studying abroad.",
  ],
  ["en", "I usually go to work by a bus.", "I usually go to work by bus."],
  [
    "en",
    "I would like to know where is the library.",
    "I would like to know where the library is.",
  ],
  ["de", "Du hast sehr gut gesingt.", "Du hast sehr gut gesungen."],
  [
    "de",
    "Sie hat ein lange Reise gemacht.",
    "Sie hat eine lange Reise gemacht.",
  ],
  [
    "de",
    "Ich habe gestern zu Hause bleiben.",
    "Ich bin gestern zu Hause geblieben.",
  ],
  [
    "de",
    "Sie hat eine Schwester, die in München leben.",
    "Sie hat eine Schwester, die in München lebt.",
  ],
  [
    "de",
    "Heute bin ich früh aufgestanden, weil ich muss arbeiten.",
    "Heute bin ich früh aufgestanden, weil ich arbeiten muss.",
  ],
  ["de", "Wir haben heute hier bleiben.", "Wir sind heute hier geblieben."],
  ["en", "He has met her last weekend.", "He met her last weekend."],
  [
    "de",
    "Du weißt, dass ich heute muss lernen.",
    "Du weißt, dass ich heute lernen muss.",
  ],
  ["de", "Sattt zu lerenn, sah sie fern.", "Statt zu lernen, sah sie fern."],
  [
    "de",
    "Sattt zu spielne, blieb er hier.",
    "Statt zu spielen, blieb er hier.",
  ],
  [
    "en",
    "Our brother study at the library.",
    "Our brother studies at the library.",
  ],
  [
    "en",
    "There was three chairs in the hall.",
    "There were three chairs in the hall.",
  ],
  ["en", "We could have leave sooner.", "We could have left sooner."],
  [
    "en",
    "Both entries have been check twice.",
    "Both entries have been checked twice.",
  ],
  [
    "en",
    "The advice she gave us were useful.",
    "The advice she gave us was useful.",
  ],
  [
    "en",
    "Please explain her the basic rules.",
    "Please explain the basic rules to her.",
  ],
  ["de", "Mein Vater wohnen in Hamburg.", "Mein Vater wohnt in Hamburg."],
  ["de", "Wir kaufen einen Buch.", "Wir kaufen ein Buch."],
  ["de", "Du musst heute länger arbeitest.", "Du musst heute länger arbeiten."],
  [
    "de",
    "Sie fährt mit den Bus zur Schule.",
    "Sie fährt mit dem Bus zur Schule.",
  ],
  [
    "de",
    "Er sagt, dass sie arbeitet heute.",
    "Er sagt, dass sie heute arbeitet.",
  ],
  ["de", "Wir helfen unseren Vater.", "Wir helfen unserem Vater."],
  ["de", "Sie liest ein spannend Buch.", "Sie liest ein spannendes Buch."],
  ["de", "Er würde gerne länger bleibe.", "Er würde gerne länger bleiben."],
] as const)
  test("W29 transfer: " + input, () => {
    const result = review(language, input);
    expect(result.correction).toBe(expected);
    expect(result.response).toBe(input);
    expect(result.verdict).toBe("not_assessed");
    expect(review(language, expected).correction).toBeNull();
  });
for (const [language, input] of [
  ["en", "My sister read in the library yesterday."],
  ["en", "The teacher read to us."],
  ["en", "I saw a man standing by a bus."],
  ["en", "She has seen him since last Friday."],
  ["en", "I want to know where the library is."],
  ["en", "Where is the library?"],
  ["en", "My sister and I went there yesterday."],
  ["de", "Sie hat eine Schwester und eine Tante, die in München leben."],
  ["de", "Ich habe gestern zu Hause bleiben müssen."],
  ["de", "Ich warte für meine Freundin in der Schlange."],
  ["de", "Ich habe ein langes Buch gelesen."],
  ["de", "Ich möchte wissen, ob ich hier bleiben muss."],
  ["de", "Satt zu sein, macht mich glücklich."],
  ["de", "Ich bin satt und müde."],
  ["de", "Statt zu lesen, schlief sie."],
  ["de", "Sattt zu werden, ist hier einfach."],
  ["de", "Sie fährt mit den Zügen."],
  ["de", "Ich helfe meinen Brüdern."],
  ["de", "Ich helfe meinen Nachbarn."],
  ["de", "Ich sehe einen kleinen Hund."],
  ["de", "Das ist die Frau, die wir gesehen haben."],
  ["de", "Ich weiß, dass er ein Auto hat."],
  ["de", "Ich bin mir sicher, dass er morgen kommt."],
  ["en", "My supervisor says every one of them matters."],
  ["en", "Every one of my colleagues and I are on leave."],
  ["en", "We could have leave."],
  ["en", "She is interested in learning French."],
  ["en", "I am living here since my apartment is being repaired."],
  ["en", "She has been complete since May."],
  ["en", "The records have been complete for years."],
  ["en", "The work has been complete."],
  ["en", "It has been check-in time for a while."],
  ["en", "They would have a catch after dinner."],
  ["en", "I am looking forward to meeting you on Monday."],
  ["en", "She is interested to learn the result."],
  ["en", "The class was invited to speak."],
  ["de", "Ich freue mich, dass er das Buch hat."],
  ["de", "Ich möchte einen guten Freund besuchen."],
  ["en", "Are the students in Monday's class?"],
  ["en", "Did May call the office?"],
  ["en", "The students were writing an essay."],
  ["de", "Wir helfen unseren Freunden."],
  ["de", "Wir kaufen einen Apfel."],
  ["de", "Meine Schwestern arbeiten in Berlin."],
  ["de", "Ich hoffe, dass er morgen kommt."],
  ["de", "Er würde bleiben, wenn er könnte."],
  ["de", "Er kann sie sehen, wenn sie spricht."],
  ["de", "Ich kaufe ein interessantes Buch."],
  ["en", "My sister and I work in London."],
  ["en", "My sisters work in London."],
  ["en", "My sister work schedule is wrong."],
  ["en", "There is a cup and two spoons."],
  ["en", "There is two years' worth of material."],
  ["en", "There is two hundred dollars in the account."],
  ["en", "The information and advice you sent me were useful."],
  ["en", "They would have lunch at noon."],
  ["en", "We could have work to do."],
  ["en", "It would have been better to wait."],
  ["en", "The books have been discussed twice."],
  ["en", "Please explain the new rule to me."],
  ["en", "The words “there is two cups” are quoted."],
] as const)
  test("W29 preserve controls: " + input, () => {
    const result = review(language, input);
    if (input.startsWith("Sattt"))
      expect(result.correction ?? "").not.toContain("Statt");
    else expect(result.correction).toBeNull();
  });

// Load one fresh document per role. Sharing a device with a Persian-speaking
// learner must not change the reviewer's course language or rewrite the preference.
test("The private writing review and the learner's guide choose independent languages", () => {
  for (const language of ["en", "de"] as const) {
    for (const mode of ["teacher", "writer"] as const) {
      const command = `
        globalThis.document={documentElement:{lang:"${language}"},body:{dataset:{mode:"${mode}"}},querySelector:()=>null};
        let reads=0;
        Object.defineProperty(globalThis,"localStorage",{value:{getItem:()=>{reads++;return "fa"},setItem:()=>{throw Error("saved choice was overwritten")}}});
        const {support,t}=await import("./automaticity/writing-pilot-dom");
        console.log(JSON.stringify({support,reads,label:t("en","de","fa")}));
      `;
      const probe = Bun.spawnSync([process.execPath, "-e", command], {
        cwd: import.meta.dir,
      });
      if (probe.exitCode) throw Error(probe.stderr.toString().slice(-300));
      const expected = mode === "teacher" ? language : "fa";
      expect(JSON.parse(probe.stdout.toString())).toEqual({
        support: expected,
        reads: mode === "teacher" ? 0 : 1,
        label: expected,
      });
    }
  }
});
