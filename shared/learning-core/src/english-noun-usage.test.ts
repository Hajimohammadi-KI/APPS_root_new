import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
import { englishNounUsage } from "./english-noun-usage";

const check = (response: string) =>
  buildCorrectionFeedback({
    language: "en",
    response,
    supportLanguage: "fa",
    openWriting: true,
    verdict: "not_assessed",
  });

for (const [draft, reference] of [
  [
    "Our cousins moved to United States last summer.",
    "Our cousins moved to the United States last summer.",
  ],
  [
    "I live in United Kingdom, but often work in Netherlands.",
    "I live in the United Kingdom, but often work in the Netherlands.",
  ],
  [
    "The study covered Canada, UK and USA.",
    "The study covered Canada, the UK and the USA.",
  ],
  [
    "We visited France, Germany, United States and Spain.",
    "We visited France, Germany, the United States and Spain.",
  ],
  [
    "The interviews took place in UK and in Japan.",
    "The interviews took place in the UK and in Japan.",
  ],
  [
    "United States is a major market for this product.",
    "The United States is a major market for this product.",
  ],
  ["UK has a growing population.", "The UK has a growing population."],
  [
    "The value in USA was lower than in UK.",
    "The value in the USA was lower than in the UK.",
  ],
  [
    "The report compares employment in France and United Kingdom.",
    "The report compares employment in France and the United Kingdom.",
  ],
  ["We bill on hourly basis.", "We bill on an hourly basis."],
  [
    "She was on temporary basis for six months.",
    "She was on a temporary basis for six months.",
  ],
  [
    "In modern world, many tasks require computers.",
    "In the modern world, many tasks require computers.",
  ],
  ["They meet on weekly basis.", "They meet on a weekly basis."],
  [
    "On annual basis, we revise every contract.",
    "On an annual basis, we revise every contract.",
  ],
  [
    "He checks the equipment on a daily basis, but she checks it on regular basis.",
    "He checks the equipment on a daily basis, but she checks it on a regular basis.",
  ],
  [
    "Good teachers play important role in education.",
    "Good teachers play an important role in education.",
  ],
  [
    "The environment plays significant role in our lives.",
    "The environment plays a significant role in our lives.",
  ],
  [
    "They spend huge amount of money on repairs.",
    "They spend a huge amount of money on repairs.",
  ],
  [
    "She received enormous amount of support.",
    "She received an enormous amount of support.",
  ],
  ["This photograph is work of art.", "This photograph is a work of art."],
  [
    "A change in temperature can make big difference.",
    "A change in temperature can make a big difference.",
  ],
  [
    "This is one of best ways to save time.",
    "This is one of the best ways to save time.",
  ],
  [
    "It was one of most important lessons we learned.",
    "It was one of the most important lessons we learned.",
  ],
  [
    "On other hand, we still have time.",
    "On the other hand, we still have time.",
  ],
  [
    "The volunteers accounted 35% of the total.",
    "The volunteers accounted for 35% of the total.",
  ],
  [
    "Imports account 12 percent of the total.",
    "Imports account for 12 percent of the total.",
  ],
  ["The price depends of the location.", "The price depends on the location."],
  [
    "Our staff should pay more attention on the instructions.",
    "Our staff should pay more attention to the instructions.",
  ],
  [
    "Graduates play vital role in the economy and account 30% of new hires.",
    "Graduates play a vital role in the economy and account for 30% of new hires.",
  ],
  ["Travel accounted 22 percent.", "Travel accounted for 22 percent."],
  [
    "According the latest report, fewer people drive.",
    "According to the latest report, fewer people drive.",
  ],
  [
    "They changed their plans according their budget.",
    "They changed their plans according to their budget.",
  ],
  [
    "It was the same to the figure for May.",
    "It was the same as the figure for May.",
  ],
  [
    "Screen time fell for about 12 percent last month.",
    "Screen time fell by about 12 percent last month.",
  ],
  ["Sales dropped for 13% in June.", "Sales dropped by 13% in June."],
  [
    "The gap in men and women is shrinking.",
    "The gap between men and women is shrinking.",
  ],
  [
    "Stories play major role in child's development.",
    "Stories play a major role in a child's development.",
  ],
  [
    "It can affect many aspects of child's life.",
    "It can affect many aspects of a child's life.",
  ],
  [
    "The percentage was same as before.",
    "The percentage was the same as before.",
  ],
  ["They arrived at same time.", "They arrived at the same time."],
  [
    "We need to find solution to this problem.",
    "We need to find a solution to this problem.",
  ],
  [
    "They spend time with relatives in US.",
    "They spend time with relatives in the US.",
  ],
  [
    "Many people are engaged into volunteer work.",
    "Many people are engaged in volunteer work.",
  ],
  [
    "The project is related with this issue.",
    "The project is related to this issue.",
  ],
] as const)
  test("article and preposition suggestions / " + draft, () => {
    const first = check(draft);
    expect(first.correction).toBe(reference);
    expect(first.verdict).toBe("not_assessed");
    expect(first.response).toBe(draft);
    expect(check(reference).correction).toBeNull();
    for (const issue of englishNounUsage(draft, "fa")) {
      expect(issue.original).toBe(draft.slice(issue.start, issue.end));
      expect(issue.message).toMatch(/\p{Script=Arabic}/u);
    }
  });

for (const draft of [
  "I live in the United Kingdom.",
  "It was created by United States Steel.",
  "We work with UK companies.",
  "The seminar on UK and EU law is starting.",
  "It was a summit on UK and Irish relations.",
  "There is a large investment in UK and European markets.",
  "The survey focused on UK, German and French consumers.",
  "A study of US and Canadian households appeared recently.",
  "The lecture covered UK health policy.",
  "They lived in New York and moved to USA Today.",
  "On the other hand, this could work.",
  "The value dropped for 15% of workers.",
  "Attendance fell for three consecutive years.",
  "The balance stayed the same to the nearest dollar.",
  "It all looks the same to me.",
  "The contractors are related by marriage.",
  "The story was related with care.",
  "The piano recital was a large part of his child's life.",
  "She rested in child's pose.",
  "Our library has a book on United States history.",
  "He was born in the United States of America.",
  "Our export markets include Canada, UK firms and Spanish companies.",
  "The label says USA.",
  "Team USA won the event.",
  "USA Today reported the news.",
  "UK residents are eligible.",
  "The talks covered US and UK politics.",
  "The buses run on a regular basis.",
  "The article focuses on modern world history.",
  "UK is an abbreviation for the United Kingdom.",
  "USA is short for the United States of America.",
  "The abbreviation for United Kingdom is UK.",
  "The charts compare US, UK and German spending.",
  "It depends, of course, on the forecast.",
  "Please take into account 25% of these sales.",
  "Education plays an important role in the region.",
  "They play important roles in this project.",
  "We saw a display of works of art.",
  "A considerable amount of money was lost.",
  "The firms accounted for a third of all sales.",
  "Take into account 15% for taxes.",
  "This account belongs to a teacher.",
  "She paid attention on the train.",
  "Please pay attention on your way home.",
  "The duty depends on the product.",
  "What is the best approach to this issue?",
  "The information is important.",
])
  test("preserve noun usage / " + draft, () => {
    expect(englishNounUsage(draft, "en")).toEqual([]);
    expect(check(draft).correction).toBeNull();
  });
