// Use different vocabulary and clause orders to test a rule, not a stored
// sentence. Every correct contrast must stay completely unedited.
import { expect, test } from "bun:test";
import { buildCorrectionFeedback as feedback } from "./correction-feedback";

const inspect = (language: "en" | "de", response: string) =>
  feedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage: "en",
  });

// In "people who believe it", it can be an object. In a coordinated
// subject, a plural predicate can follow "and he" or "and she".
for (const response of [
  "Those who believe it have not read the report.",
  "People who believe it live in a different world.",
  "People who believe it work here.",
  "Those who think it have a reason.",
  "People who know it work in the lab.",
  "Those who believe it need a moment.",
  "Students who believe it seem happy.",
  "All those who believe it study hard.",
  "The teachers who think it like it.",
  "Those who told me it have made a mistake.",
  "I know my friends and he study at the same college.",
  "I think my parents and he live here.",
  "I know John and he work at the station.",
  "I believe my wife and he go to the same school.",
  "I think my neighbours and she have a cat.",
  "The people who like it and he have a problem.",
  "My parents, their friends, and he work here.",
  "The nurse, the dentist, and she study at home.",
]) {
  test("object and coordinated subject contrast / " + response, () => {
    const f = inspect("en", response);
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
    expect(f.verdict).toBe("not_assessed");
  });
}

// Check each predicate against its own subject in a connected response.
// A second pass must not find another repair in the proposed answer.
for (const [response, goal] of [
  ["I am agree that she work hard.", "I agree that she works hard."],
  [
    "I look forward to hear from you, and he have a question.",
    "I look forward to hearing from you, and he has a question.",
  ],
  [
    "I believe that it depend on us and it seem reasonable.",
    "I believe that it depends on us and it seems reasonable.",
  ],
  [
    "My brother live here and he work at the station.",
    "My brother lives here and he works at the station.",
  ],
  [
    "He have two sister and he live alone.",
    "He has two sisters and he lives alone.",
  ],
  [
    "I think she like it but he prefer tea.",
    "I think she likes it but he prefers tea.",
  ],
  [
    "She say that he do not know what it mean.",
    "She says that he does not know what it means.",
  ],
  [
    "When she go home, she write to her mother.",
    "When she goes home, she writes to her mother.",
  ],
  [
    "She study hard and she hope to pass the test.",
    "She studies hard and she hopes to pass the test.",
  ],
  [
    "They likes it because it save time and reduce costs.",
    "They like it because it saves time and reduces costs.",
  ],
  [
    "I was surprised that she have already seen it and he have not.",
    "I was surprised that she has already seen it and he has not.",
  ],
  [
    "The report suggest that he is at risk because he work long hours.",
    "The report suggests that he is at risk because he works long hours.",
  ],
  [
    "She told me that he work here and she live nearby.",
    "She told me that he works here and she lives nearby.",
  ],
  [
    "This is the reason why it happen and why it affect everyone.",
    "This is the reason why it happens and why it affects everyone.",
  ],
] as const) {
  test("connected predicates / " + response, () => {
    const f = inspect("en", response);
    expect(f.response).toBe(response);
    expect(f.correction).toBe(goal);
    expect(f.verdict).toBe("not_assessed");
    expect(f.points.length).toBeGreaterThanOrEqual(2);
    expect(inspect("en", goal).correction).toBeNull();
  });
}

// Preserve the mandative subjunctive, object readings and compound nouns.
for (const response of [
  "They insist that he work hard.",
  "It is vital that she have a chance.",
  "They would rather he work at home.",
  "I recommend that he stay here and she work abroad.",
  "We request that it remain confidential.",
  "The committee voted that he work at home.",
  "I suggest that she work here because it saves time.",
  "His advice was that she study hard.",
  "We heard the bell and it made us laugh.",
  "I saw both the train and it move.",
  "The proposal is that he work here and she live nearby.",
  "I expect that she works hard, but he prefers tea.",
  "How does it work and what does it mean?",
  "He says that she can study here.",
  "If he were here, he would know why it matters.",
  "Please let him go home and work at the station.",
  "If he work hard, let him rest.",
  "The rules require that he go home.",
  "She asked that it happen quietly.",
  "He wants to know what it means and how it works.",
  "They demand that she save time and reduce costs.",
  "I insist that one sister and he work together.",
  "My two sister companies are hiring.",
  "My two sister cities are growing.",
  "You know how she works when she has time.",
]) {
  test("preserve embedded reading / " + response, () => {
    const f = inspect("en", response);
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
    expect(f.verdict).toBe("not_assessed");
  });
}

// Number is local to the counted noun, an independent predicate or a
// relative pronoun. A nearby plural cannot vote for all the verbs.
for (const [source, goal] of [
  [
    "She received six invitation and two reply.",
    "She received six invitations and two replies.",
  ],
  [
    "My friend don't watches TV, but he enjoy reading.",
    "My friend doesn't watch TV, but he enjoys reading.",
  ],
  [
    "I booked three flight and two hotel for the trip.",
    "I booked three flights and two hotels for the trip.",
  ],
  [
    "The policy affect workers and the new rule apply to visitors.",
    "The policy affects workers and the new rule applies to visitors.",
  ],
  [
    "The interviews, which was recorded yesterday, reveals several problem.",
    "The interviews, which were recorded yesterday, reveal several problems.",
  ],
  [
    "She wants to know where is the station and when does the train leave.",
    "She wants to know where the station is and when the train leaves.",
  ],
  [
    "We are interested on learning Spanish and we can discusses our plans tomorrow.",
    "We are interested in learning Spanish and we can discuss our plans tomorrow.",
  ],
  [
    "The manager explained us the decision and answered three question.",
    "The manager explained the decision to us and answered three questions.",
  ],
  [
    "I studied for five year and wrote several short article.",
    "I studied for five years and wrote several short articles.",
  ],
  [
    "Even though the project seem simple it require two independent review.",
    "Even though the project seems simple, it requires two independent reviews.",
  ],
  [
    "The applicants who lives abroad has submitted two form.",
    "The applicants who live abroad have submitted two forms.",
  ],
  [
    "They found several error that was easy to fix.",
    "They found several errors that were easy to fix.",
  ],
  [
    "The rule applies to two child and three adult.",
    "The rule applies to two children and three adults.",
  ],
  [
    "They have sent three message to two different address.",
    "They have sent three messages to two different addresses.",
  ],
] as const)
  test("connected English / " + source, () => {
    const f = inspect("en", source);
    expect(f.correction).toBe(goal);
    expect(f.verdict).toBe("not_assessed");
    expect(f.points.length).toBeGreaterThan(1);
    expect(inspect("en", goal).correction).toBeNull();
  });

// Attributive singulars, names, passives, polite requests, conditionals,
// technical plurals, commands and an alternative reading of a relative clause.
for (const text of [
  "I bought two train tickets and two bus passes.",
  "We booked three hotel rooms and four flight tickets.",
  "There are three day trips to choose from.",
  "I need two email addresses and several job application forms.",
  "They ordered four 10-year bonds and three seven-day passes.",
  "The first two year groups won prizes.",
  "They need four child seats for the trip.",
  "The building has three fire exits and two emergency doors.",
  "We have two hundred volunteers and three dozen oranges.",
  "I paid three euro for the ticket.",
  "It is five years since we moved here.",
  "Three years is a long time.",
  "One of my friends is a software engineer.",
  "He suggested that the policy apply to all contractors.",
  "I insist that the manager explain the issue.",
  "I recommended that the director keep the results private.",
  "The authors and the editor have agreed.",
  "The students and the manager need more time.",
  "My friend and my sister don't drive.",
  "The team have decided to leave.",
  "The police have collected the evidence.",
  "He kept the two ticket stubs in a drawer.",
  "Might the effect persist for two years?",
  "The policy change affects two groups.",
  "I know that she can discuss that proposal.",
  "If the train were late, she would wait.",
  "I wonder who was at the door.",
  "She explained to me why the train was late.",
  "The committee asked that the report remain confidential.",
  "The crown filed two criminal informations.",
  "The payment advices were sent to the bank.",
  "She asked, 'Where is the office?'",
  "The results, which the author has reviewed, are public.",
  "The analyst who the authors trust has retired.",
  "Both the editor and the writer have read the story.",
  "Although it looks simple, it is hard to learn.",
  "Neither the director nor the assistants know where the files are.",
  "That these measures work is still unclear.",
  "I don't know when the train leaves or where the station is.",
  "I have always been interested in using public transport.",
  "These are the rules that the committee has approved.",
  "Please explain how to do it.",
  "If I were you, I would ask a friend.",
  "The staff insist on two short breaks.",
  "They can watch the birds fly.",
  "I am committed to reducing emissions and to improving safety.",
  "The two most important issues are time and money.",
  "We asked what was wrong and why it mattered.",
  "The evidence on which these claims rest is contested.",
])
  test("preserve English contrast / " + text, () => {
    const f = inspect("en", text);
    expect(f.correction).toBeNull();
    expect(f.points).toHaveLength(0);
  });
