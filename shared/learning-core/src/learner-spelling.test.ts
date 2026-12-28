import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const check = (response: string) =>
  buildCorrectionFeedback({
    language: "en",
    response,
    openWriting: true,
    verdict: "not_assessed",
  });
for (const [draft, expected] of [
  ["We attended two evening cources.", "We attended two evening courses."],
  [
    "The safety checks are crusial for our crew.",
    "The safety checks are crucial for our crew.",
  ],
  [
    "The activity is benefitial for both groups.",
    "The activity is beneficial for both groups.",
  ],
  [
    "I use online resourses to study geology.",
    "I use online resources to study geology.",
  ],
  ["The sience fair starts tomorrow.", "The science fair starts tomorrow."],
  [
    "The persentage of visitors rose sharply.",
    "The percentage of visitors rose sharply.",
  ],
  ["The percantage was stable.", "The percentage was stable."],
  ["The price rose by ten persent.", "The price rose by ten percent."],
  [
    "At the begining we had very little money.",
    "At the beginning we had very little money.",
  ],
  [
    "I will definately make time for your visit.",
    "I will definitely make time for your visit.",
  ],
  [
    "The sheets should be devided into two sets.",
    "The sheets should be divided into two sets.",
  ],
  ["The teams drew parellel lines.", "The teams drew parallel lines."],
  [
    "I wrote my essey on public transport.",
    "I wrote my essay on public transport.",
  ],
  [
    "They were told to deside by Monday.",
    "They were told to decide by Monday.",
  ],
  [
    "The early signs of the new econemy were mixed.",
    "The early signs of the new economy were mixed.",
  ],
  ["We recruited fourty new members.", "We recruited forty new members."],
  [
    "That policy affects the wider comunity.",
    "That policy affects the wider community.",
  ],
  [
    "We made a comparision of the figures.",
    "We made a comparison of the figures.",
  ],
  [
    "They are studing ancient languages.",
    "They are studying ancient languages.",
  ],
  ["They are prefering paper copies.", "They are preferring paper copies."],
  [
    "The audience prefered the original version.",
    "The audience preferred the original version.",
  ],
  [
    "Your colleague is refering to another article.",
    "Your colleague is referring to another article.",
  ],
  ["I reached the wrong coclusion.", "I reached the wrong conclusion."],
  [
    "We disagree about the goverment budget.",
    "We disagree about the government budget.",
  ],
  ["The change has an enourmous impact.", "The change has an enormous impact."],
  [
    "We had a similiar problem last spring.",
    "We had a similar problem last spring.",
  ],
  [
    "The number of applications dicreased.",
    "The number of applications decreased.",
  ],
  [
    "I studied the differencies between the charts.",
    "I studied the differences between the charts.",
  ],
  [
    "They need more resourses for their reasearch.",
    "They need more resources for their research.",
  ],
  [
    "We discussed the goverment report at the begining of class.",
    "We discussed the government report at the beginning of class.",
  ],
] as const)
  test("English learner spelling / " + draft, () => {
    const feedback = check(draft);
    expect(feedback.response).toBe(draft);
    expect(feedback.verdict).toBe("not_assessed");
    expect(feedback.correction).toBe(expected);
    expect(check(expected).correction).toBeNull();
  });
for (const draft of [
  "I sent an email to Professor Cource.",
  "We met Dr. Similiar last week.",
  "The programme favours travelling by train.",
  "The committee is organising a neighbourhood defence programme.",
  "The fund analyses bonds denominated in euros.",
  "Our adviser travelled to a conference on modelling.",
  "They studied the economic consequences of ageing.",
  "My adviser specialises in applied mathematics.",
  "The two advisers wrote parallel reports.",
  "I am hoping to join the programme.",
  "A doctor is practising in the neighbourhood.",
  "The lecturer is writing about the sovereign state.",
  "A few guests were present at the meeting.",
  "A participant is presenting this evening.",
  "He was transferring files from the central database.",
  "I prefer labelled folders in the theatre.",
  "The benefits of fulfilment are significant.",
  "She is dyeing fabric by hand.",
  "He is planing a piece of timber.",
  "We have sources in both counties.",
  "We gave her a present.",
  "The project is beginning to take shape.",
  "The behaviour of the centre staff was excellent.",
  "He is canoeing down the river.",
  "They are offering a course on ageing.",
  "The engine is powering a small pump.",
  "The show featured a travelling modeller.",
  "I was studying medieval literature.",
  "The client chose an alternative colour scheme.",
  "They are favouring a progressive approach.",
  "Our organisation specialises in scholarships.",
  "They are differing in their opinions.",
  "The research archive is open to everyone.",
  "An account of life in the country is forthcoming.",
  "Their performance was marvellous.",
  "Our neighbours are doing a feasibility study.",
])
  test("preserve English spelling / " + draft, () =>
    expect(check(draft).correction).toBeNull(),
  );
