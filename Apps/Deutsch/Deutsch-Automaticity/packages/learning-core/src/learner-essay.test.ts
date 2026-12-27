import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
const check = (response: string) =>
  buildCorrectionFeedback({
    language: "en",
    response,
    supportLanguage: "fa",
    openWriting: true,
    verdict: "not_assessed",
  });
for (const [input, expected] of [
  [
    "Last year the school spent more then 500 dollars on books.",
    "Last year the school spent more than 500 dollars on books.",
  ],
  [
    "The rate was higher then the average for the whole region.",
    "The rate was higher than the average for the whole region.",
  ],
  [
    "The results were better then we expected.",
    "The results were better than we expected.",
  ],
  [
    "I would rather take the bus rather then wait here.",
    "I would rather take the bus rather than wait here.",
  ],
  [
    "The figure reached it's peak in July.",
    "The figure reached its peak in July.",
  ],
  ["Every office has it's own entrance.", "Every office has its own entrance."],
  [
    "The charity needs to explain it's purpose.",
    "The charity needs to explain its purpose.",
  ],
  [
    "It's location is better then the old one.",
    "Its location is better than the old one.",
  ],
  [
    "In conclusion the project needs more time.",
    "In conclusion, the project needs more time.",
  ],
  [
    "However the results were better then expected.",
    "However, the results were better than expected.",
  ],
  [
    "To sum up we need a cheaper option.",
    "To sum up, we need a cheaper option.",
  ],
  [
    "In 2004 the number of visitors has increased by 15 percent.",
    "In 2004 the number of visitors increased by 15 percent.",
  ],
  [
    "The number of students has risen in 2010.",
    "The number of students rose in 2010.",
  ],
  [
    "Sales have fallen by 20 percent last year.",
    "Sales fell by 20 percent last year.",
  ],
  [
    "The population has grown from 1995 to 2005.",
    "The population grew from 1995 to 2005.",
  ],
  [
    "The average price has reached its peak in 2015.",
    "The average price reached its peak in 2015.",
  ],
  [
    "Between 1980 and 1990 the rate of unemployment has decreased.",
    "Between 1980 and 1990 the rate of unemployment decreased.",
  ],
  [
    "Last year the price of gas has gone up.",
    "Last year the price of gas went up.",
  ],
] as const)
  test("essay review / " + input, () => {
    const f = check(input);
    expect(f.response).toBe(input);
    expect(f.verdict).toBe("not_assessed");
    expect(f.correction).toBe(expected);
    expect(check(expected).correction).toBeNull();
  });
for (const input of [
  "It was cheaper then than it is now.",
  "I grew up in the US and UK.",
  "The company invested in US, UK and European markets.",
  "The study was a comparison of UK, US and French law.",
  "The company invested in US, UK, Canadian and European markets.",
  "Sales could have risen in 2010.",
  "The market may have fallen last year.",
  "The population seems to have grown last year.",
  "Demand must surely have increased in 2010.",
  "The price could not have decreased last year.",
  "I expected sales to have fallen last year.",
  "The results might have risen and then fallen in 2005.",
  "The figure should have increased last year.",
  "We used to have more then.",
  "I knew her better then, before she left.",
  "If demand is higher then we can add another bus.",
  "If you want more then ask the manager.",
  "It's time for a break.",
  "It's our own decision.",
  "It's been a good year.",
  "I think it's better than before.",
  "It's peak season for tourism.",
  "It's basic research.",
  "It's purpose-built.",
  "It's part of the building.",
  "It's a well-known fact that the country has its own currency.",
  "However hard we try, we still need help.",
  "However the story ends, I hope he survives.",
  "To sum up the costs, use the last column.",
  "In conclusion to the letter, he thanked his family.",
  "Sales have risen since 2010.",
  "The number of students has grown in the last year.",
  "The company has grown since it opened in 2005.",
  "The number of houses built in 1990 has increased recently.",
  "The report has changed how we understand events in 2018.",
  "Prices have risen over the last year.",
  "Were it any colder, we would stay inside.",
  "Should you arrive early, please wait here.",
  "In 1990 the station opened and the population has grown ever since.",
  "The report that was published in 2009 has remained popular.",
  "The map shows how the city has changed since 2001.",
])
  test("preserve essay / " + input, () =>
    expect(check(input).correction).toBeNull(),
  );
