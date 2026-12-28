import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// These examples model the kinds of extra edits found in the prior
// benchmark. Keep the spelling comparison separate from the full advice.
const review = (response: string) =>
  buildCorrectionFeedback({
    language: "en",
    response,
    supportLanguage: "en",
    openWriting: true,
    verdict: "not_assessed",
  });
for (const [draft, spelling, full] of [
  [
    "Our goverment deals with this issues.",
    "Our government deals with this issues.",
    "Our government deals with these issues.",
  ],
  [
    "He did it on regular basis with a diffrent group.",
    "He did it on regular basis with a different group.",
    "He did it on a regular basis with a different group.",
  ],
  [
    "The differnt methods were used in UK.",
    "The different methods were used in UK.",
    "The different methods were used in the UK.",
  ],
  [
    "but the goverment disagreed.",
    "but the government disagreed.",
    "But the government disagreed.",
  ],
  [
    "To sum up I believe this methhod is useful.",
    "To sum up I believe this method is useful.",
    "To sum up, I believe this method is useful.",
  ],
  [
    "Last year i moved to a differnt city.",
    "Last year i moved to a different city.",
    "Last year I moved to a different city.",
  ],
  [
    "Our goverment spent more then a million dollars.",
    "Our government spent more then a million dollars.",
    "Our government spent more than a million dollars.",
  ],
] as const)
  test("spelling comparison / " + draft, () => {
    const f = review(draft);
    expect(f.response).toBe(draft);
    expect(f.verdict).toBe("not_assessed");
    expect(f.correction).toBe(full);
    expect(f.spellingRevision).toBe(spelling);
    expect(renderCorrectionFeedback(f)).toContain("Spelling changes only");
    expect(review(full).correction).toBeNull();
  });

// A single spelling edit needs no second copy. Never attach the partial
// draft to a graded exercise, an authored correction or a quoted example.
test("keep the spelling comparison out of scored and ambiguous feedback", () => {
  for (const draft of [
    "The goverment agreed.",
    "I went to school.",
    'She said, "i made a mistkae."',
  ])
    expect(review(draft).spellingRevision).toBeUndefined();
  for (const verdict of ["pass", "needs_repair"] as const)
    expect(
      buildCorrectionFeedback({
        language: "en",
        response: "but the goverment disagreed.",
        verdict,
        openWriting: true,
      }).spellingRevision,
    ).toBeUndefined();
});

// Technical nouns can be less frequent than their neighbours. A single
// missing vowel must not turn a step on a scale into an academic ceremony.
for (const text of [
  "The painter used subtle gradations of blue.",
  "The chart shows a gradation in colour.",
  "A gradation is visible in the image.",
  "The students celebrated their graduations.",
])
  test("keep distinct nouns / " + text, () =>
    expect(review(text).correction).toBeNull(),
  );

// A lowercase i between a subject and an adjective can be a damaged
// copula. It remains a pronoun before a verb, even in a relative clause.
for (const [draft, expected] of [
  ["The town i famous for its market.", "The town is famous for its market."],
  [
    "The figure i higher than last year.",
    "The figure is higher than last year.",
  ],
  [
    "The new device i useful for students.",
    "The new device is useful for students.",
  ],
  ["The plan i proposed was simple.", "The plan I proposed was simple."],
  ["The course i chose is popular.", "The course I chose is popular."],
  [
    "In this survey, i use the same scale.",
    "In this survey, I use the same scale.",
  ],
  ["The solution i found was useful.", "The solution I found was useful."],
  // Close can be an action by the writer, including before "to".
  [
    "The room i close to visitors is upstairs.",
    "The room I close to visitors is upstairs.",
  ],
  [
    "The project i close to new applicants will be archived.",
    "The project I close to new applicants will be archived.",
  ],
] as const)
  test("recognize subject and predicate / " + draft, () =>
    expect(review(draft).correction).toBe(expected),
  );

// Spelling examples are untrusted learner text, including when a
// previously saved report is displayed again. Keep the summary native.
test("render the optional spelling draft as plain text", () => {
  const f = review("but the goverment disagreed.");
  const html = renderCorrectionFeedback({
    ...f,
    spellingRevision: "<img src=x> & test",
  });
  expect(html).toContain("<summary>Spelling changes only</summary>");
  expect(html).not.toContain("<img src=x>");
  expect(html).toContain("&lt;img src=x&gt; &amp; test");
});

// Combine number, comparison and tense. Rechecking the revised sentence
// should never ask the learner to undo a preceding suggestion.
for (const [draft, expected] of [
  [
    "About 30 percent of household had a car.",
    "About 30 percent of households had a car.",
  ],
  ["Over 40% of student were absent.", "Over 40% of students were absent."],
  [
    "Around 20 per cent of worker have a second job.",
    "Around 20 per cent of workers have a second job.",
  ],
  [
    "The percentage of households raised from 20 to 30 percent.",
    "The percentage of households rose from 20 to 30 percent.",
  ],
  [
    "The rate raised from 20 to 30 percent.",
    "The rate rose from 20 to 30 percent.",
  ],
  [
    "Prices raised from 10 to 15 dollars last year.",
    "Prices rose from 10 to 15 dollars last year.",
  ],
  [
    "The share of household raised from 10 to 25 percent.",
    "The share of households rose from 10 to 25 percent.",
  ],
  ["The price rose more then twofold.", "The price rose more than twofold."],
  [
    "I read more then twice as many books as last year.",
    "I read more than twice as many books as last year.",
  ],
  [
    "The children were taller then their parents.",
    "The children were taller than their parents.",
  ],
  [
    "More then 30 percent of household had a car.",
    "More than 30 percent of households had a car.",
  ],
] as const)
  test("quantities and comparisons / " + draft, () => {
    const f = review(draft);
    expect(f.verdict).toBe("not_assessed");
    expect(f.correction).toBe(expected);
    expect(review(expected).correction).toBeNull();
  });

// Singular nouns can modify income or debt. Passive or transitive raise
// and temporal then are valid, even alongside numbers or comparisons.
for (const draft of [
  "I spent 20 percent of household income on food.",
  "More than 30 percent of student debt was repaid.",
  "The price was raised from 20 to 30 dollars.",
  "The money raised from 10 to 15 donors was enough.",
  "Prices raised from 10 to 15 dollars were unpopular.",
  // A decimal point is part of the price, even in a reduced relative.
  "Prices raised from 10 to 15.50 dollars were unpopular.",
  "The shop raised prices from 10 to 15 dollars.",
  "The rate was higher then than now.",
  "I was taller then than I am today.",
  "If the fee is higher then the customer can cancel.",
])
  test("preserve quantities and timing / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );

// Check noun phrases in context, including two independent repairs.
// The optional spelling view must never turn an article into a typo.
for (const [draft, expected] of [
  [
    "We moved to countryside last year.",
    "We moved to the countryside last year.",
  ],
  ["I grew up in the country side.", "I grew up in the countryside."],
  ["I enjoy living in countryside.", "I enjoy living in the countryside."],
  [
    "The children spend their time outdoor.",
    "The children spend their time outdoors.",
  ],
  [
    "She spent less time outdoor than her brother.",
    "She spent less time outdoors than her brother.",
  ],
  ["I prefer spending time outdoor.", "I prefer spending time outdoors."],
  [
    "We lived in countryside and spent most of our time outdoor.",
    "We lived in the countryside and spent most of our time outdoors.",
  ],
  ["We went for walk in the park.", "We went for a walk in the park."],
  ["He lives in big city.", "He lives in a big city."],
  [
    "My parents moved to small town in June.",
    "My parents moved to a small town in June.",
  ],
  [
    "We need to find good solution to this problem.",
    "We need to find a good solution to this problem.",
  ],
  [
    "It is necessary element of daily life.",
    "It is a necessary element of daily life.",
  ],
  [
    "Diet is important part of a healthy lifestyle.",
    "Diet is an important part of a healthy lifestyle.",
  ],
  [
    "From biological point of view, it makes sense.",
    "From a biological point of view, it makes sense.",
  ],
  [
    "From economic point of view, the plan was sound.",
    "From an economic point of view, the plan was sound.",
  ],
  ["We need to protect environment.", "We need to protect the environment."],
  [
    "Children learn to use Internet at school.",
    "Children learn to use the Internet at school.",
  ],
  [
    "They had access to Internet in the library.",
    "They had access to the Internet in the library.",
  ],
  [
    "More then 40 percent of household had access to Internet.",
    "More than 40 percent of households had access to the Internet.",
  ],
  ["It was common in 20th century.", "It was common in the 20th century."],
  [
    "I am looking for apartment in the city.",
    "I am looking for an apartment in the city.",
  ],
  ["She is looking for new job.", "She is looking for a new job."],
] as const)
  test("articles in a draft / " + draft, () => {
    const f = review(draft);
    expect(f.verdict).toBe("not_assessed");
    expect(f.response).toBe(draft);
    expect(f.correction).toBe(expected);
    expect(review(expected).correction).toBeNull();
  });

// Adjectives, noun modifiers, mass nouns and established expressions
// survive similar neighbouring words. A distance can be countryside.
for (const draft of [
  "I enjoy outdoor activities.",
  "The outdoor pool is closed.",
  "The children spend time outdoor rock climbing.",
  "I grew up in beautiful countryside.",
  "The city is surrounded by countryside.",
  "We invested in countryside protection.",
  "They work in big city hospitals.",
  "The town is looking for apartment buildings.",
  "We are looking for work.",
  // Room and opportunity can describe an uncountable resource.
  "We are looking for room to grow.",
  "We are looking for room for improvement.",
  "We are looking for room in the budget.",
  "They are looking for opportunity in a new country.",
  "I am looking for better job opportunities.",
  "Children use Internet resources at school.",
  "The town has access to Internet services.",
  "She studied 20th century art.",
  "They live in the countryside and work outdoors.",
  "We stayed on the country side of the border.",
  "They support efforts to protect environmental rights.",
  "I plan to study medicine in future.",
])
  test("retain the noun phrase / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );
