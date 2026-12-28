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
  ["i dont understand the timetable", "I don't understand the timetable."],
  ["he dont likes his new job", "He doesn't like his new job."],
  ["i didnt knew she had already left", "I didn't know she had already left."],
  ["my brother doesnt wants to drive", "My brother doesn't want to drive."],
  ["we havent seen the new office yet", "We haven't seen the new office yet."],
  [
    "Im working late because i missed the train",
    "I'm working late because I missed the train.",
  ],
  [
    "i'm waiting for the bus, but it hasnt arrived",
    "I'm waiting for the bus, but it hasn't arrived.",
  ],
  ["i’ve already finished my work", "I’ve already finished my work."],
  ["yes, i think you're right", "Yes, I think you're right."],
  ["its a long walk to the station", "It's a long walk to the station."],
  ["i think its time to leave", "I think it's time to leave."],
  ["what do you do after school", "What do you do after school?"],
  ["why didnt you tell me about it", "Why didn't you tell me about it?"],
  ["can you explain how this works", "Can you explain how this works?"],
  ["where are you going after lunch.", "Where are you going after lunch?"],
  ["i like reading. she prefers films.", "I like reading. She prefers films."],
  ["thanks for helping me today", "Thanks for helping me today."],
  ["we have a meeting on monday.", "We have a meeting on Monday."],
  ["They speak english at work.", "They speak English at work."],
  [
    "they couldnt find a room because they didnt book ahead",
    "They couldn't find a room because they didn't book ahead.",
  ],
  ["I dont know why she left.", "I don't know why she left."],
  ["i  dont know where i left my coat", "I  don't know where I left my coat."],
] as const)
  test("review learner writing / " + input, () => {
    const f = check(input);
    expect(f.response).toBe(input);
    expect(f.verdict).toBe("not_assessed");
    expect(f.correction).toBe(expected);
    expect(f.points.length).toBeGreaterThan(0);
    expect(check(expected).correction).toBeNull();
  });
for (const input of [
  "I can see its reflection in the lake.",
  "Do your best.",
  "How much money do you have?",
  "How much money have they saved?",
  "How much money do we need for tickets?",
  "on the table.",
  "for two years",
  "have been working.",
  "will be travelling.",
  "will have finished.",
  "on which we relied.",
  "in a quiet room",
  "have already been told",
  "in the morning",
  "Somebody help me!",
  "Everybody take a seat.",
  "Nobody move!",
  "Everyone have a nice day!",
  "He works on this jobs board.",
  "There is more workers' compensation available now.",
  "There has been more students' work on display this month.",
  "Do the dishes today.",
  "Have a quick lunch before class.",
  "Have your breakfast before school.",
  "Have the new car checked.",
  "The team took its time to prepare.",
  "I saw Professor Im at the conference.",
  "We talked about the whys and hows of language acquisition.",
  "I met Im at the bus stop.",
  "I watched as Jonathan Ive made a model.",
  "The editor asked about the whats and whys of the decision.",
  "Professor Im from Seoul wrote the report.",
  "Will Smith came to the event.",
  "Do this for me.",
  "I need to find i given the value of x.",
  "Its blue cover has faded.",
  "This is its first trip abroad.",
  "They found its own hiding place.",
  "Its time in the sun was short.",
  "The dog wagged its tail.",
  "I have an appointment in May.",
  "We may meet in March.",
  "I can march all day.",
  "I feel ill after lunch.",
  "He eats well and sleeps well.",
  "Were you there when it happened?",
  "The firm hired Will last year.",
  "Your work is ready.",
  "The function returns i when the loop ends.",
  "Please open the file i.txt.",
  "The variable i is a counter.",
  "I liked the last part",
  "I know what you mean",
  "How I wish you were here.",
  "What a beautiful day it is.",
  "It was a good day.",
  "The initials are I. M. Smith.",
  "See https://example.com/what",
  "you@example.org",
  "She said, “i dont know.”",
  "Im Sommer arbeite ich hier.",
  "I saw a sign that said 'dont touch'.",
  "How do you know that?",
  "I wonder what he was thinking.",
  "He asked why do you think that matters.",
  "I don't remember whether it was Monday or Tuesday.",
  "We called the new app iLearn.",
  "Its a cappella choir won the prize.",
  "They are studying the history of English.",
])
  test("preserve learner control / " + input, () =>
    expect(check(input).correction).toBeNull(),
  );
test("keep edits away from grading", () => {
  for (const verdict of ["pass", "needs_repair"] as const)
    expect(
      buildCorrectionFeedback({
        language: "en",
        response: "he dont likes rain",
        verdict,
        openWriting: true,
      }).correction,
    ).toBeNull();
});
test("match repeated contractions to their own subjects", () => {
  const f = check("i dont know why he dont like it");
  expect(f.correction).toBe("I don't know why he doesn't like it.");
  expect(
    f.points.filter((p) => p.original === "dont").map((p) => p.corrected),
  ).toEqual(["don't", "doesn't"]);
});
test("review both verbs after restoring contractions", () => {
  expect(
    check("she dont likes movies and he dont likes cricket").correction,
  ).toBe("She doesn't like movies and he doesn't like cricket.");
});
