import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const review = (response: string, supportLanguage: "fa" | "en" = "fa") =>
  buildCorrectionFeedback({
    response,
    language: "en",
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });

const drafts = [
  ["I'm interested in visit Japan.", "I'm interested in visiting Japan."],
  [
    "We're interested in visit Berlin next year.",
    "We're interested in visiting Berlin next year.",
  ],
  [
    "They arrived to the airport an hour early.",
    "They arrived at the airport an hour early.",
  ],
  [
    "We arrived to the station 15 minutes late.",
    "We arrived at the station 15 minutes late.",
  ],
  [
    "My brother drive to work every day.",
    "My brother drives to work every day.",
  ],
  ["Her aunt usually cycle to school.", "Her aunt usually cycles to school."],
  [
    "My father wash the car every Sunday.",
    "My father washes the car every Sunday.",
  ],
  [
    "His niece brush her teeth after lunch.",
    "His niece brushes her teeth after lunch.",
  ],
  ["Can you helps me with my suitcase?", "Can you help me with my suitcase?"],
  ["Could she opens the window?", "Could she open the window?"],
  ["Will he carries the bags for us?", "Will he carry the bags for us?"],
  ["Should we watches the children?", "Should we watch the children?"],
  ["He has broke his glasses again.", "He has broken his glasses again."],
  ["They have just chose a new name.", "They have just chosen a new name."],
  ["I have forgot my passport.", "I have forgotten my passport."],
  [
    "There are a small shop near my flat.",
    "There is a small shop near my flat.",
  ],
  [
    "There were an empty seat on the bus.",
    "There was an empty seat on the bus.",
  ],
  [
    "There are a new bakery on our street.",
    "There is a new bakery on our street.",
  ],
  [
    "There are an old fountain in the square.",
    "There is an old fountain in the square.",
  ],
  ["I'm interested in learn German.", "I'm interested in learning German."],
  ["She is interested in play chess.", "She is interested in playing chess."],
  [
    "They're interested in write stories.",
    "They're interested in writing stories.",
  ],
  [
    "Are you interested in swim with us?",
    "Are you interested in swimming with us?",
  ],
  [
    "Ali is interested in learn programming.",
    "Ali is interested in learning programming.",
  ],
  ["I'm interested in write code.", "I'm interested in writing code."],
  ["I'm interested in run with you.", "I'm interested in running with you."],
  ["I'm interested in study history.", "I'm interested in studying history."],
  [
    "We are interested in study chemistry.",
    "We are interested in studying chemistry.",
  ],
  ["We arrived to the airport at noon.", "We arrived at the airport at noon."],
  [
    "I arrived to the museum before noon.",
    "I arrived at the museum before noon.",
  ],
  [
    "Our bus arrives to the station at seven.",
    "Our bus arrives at the station at seven.",
  ],
  ["She speaks French very good.", "She speaks French very well."],
  ["He sings very beautiful.", "He sings very beautifully."],
  ["They dance really graceful.", "They dance really gracefully."],
  ["He plays guitar very good.", "He plays guitar very well."],
  ["The children are more taller than me.", "The children are taller than me."],
  ["This road is more wider than ours.", "This road is wider than ours."],
  [
    "Our car was much more faster than yours.",
    "Our car was much faster than yours.",
  ],
  [
    "Do you know where does your cousin work?",
    "Do you know where your cousin works?",
  ],
  [
    "Can you tell me where does her niece study?",
    "Can you tell me where her niece studies?",
  ],
  ["I wonder when does he go home.", "I wonder when he goes home."],
  ["Tell me what does your father do.", "Tell me what your father does."],
  ["He gave me two useful advices.", "He gave me two useful pieces of advice."],
  [
    "We received three important informations.",
    "We received three important pieces of information.",
  ],
  [
    "She offered us four helpful advices.",
    "She offered us four helpful pieces of advice.",
  ],
  [
    "I received five detailed informations.",
    "I received five detailed pieces of information.",
  ],
  [
    "They sent us six useful informations.",
    "They sent us six useful pieces of information.",
  ],
  [
    "I found two useful informations online.",
    "I found two useful pieces of information online.",
  ],
  [
    "I received four practical advices yesterday.",
    "I received four practical pieces of advice yesterday.",
  ],
  [
    "I need two informations about the course.",
    "I need two pieces of information about the course.",
  ],
  ["The list of names are on my desk.", "The list of names is on my desk."],
  [
    "The price of these tickets are too high.",
    "The price of these tickets is too high.",
  ],
  ["The cost of our flights were low.", "The cost of our flights was low."],
  [
    "A list of questions are on the table.",
    "A list of questions is on the table.",
  ],
  [
    "The report was prepare by our team.",
    "The report was prepared by our team.",
  ],
  ["The tickets were sell online.", "The tickets were sold online."],
  [
    "These letters were write in pencil.",
    "These letters were written in pencil.",
  ],
  ["My bike was repair yesterday.", "My bike was repaired yesterday."],
  [
    "The room was clean by a professional.",
    "The room was cleaned by a professional.",
  ],
  ["The bike was fix by a mechanic.", "The bike was fixed by a mechanic."],
  [
    "The woman which lives upstairs is a nurse.",
    "The woman who lives upstairs is a nurse.",
  ],
  [
    "The man which works here is my uncle.",
    "The man who works here is my uncle.",
  ],
  [
    "A teacher which speaks Italian helped me.",
    "A teacher who speaks Italian helped me.",
  ],
] as const;

for (const [response, expected] of drafts) {
  test("English draft suggestion / " + response, () => {
    const result = review(response);
    expect(result.response).toBe(response);
    expect(result.verdict).toBe("not_assessed");
    expect(result.correction).toBe(expected);
    expect(result.points[0]?.explanation).toMatch(/\p{Script=Arabic}/u);
    expect(review(response, "en").points[0]?.explanation).toMatch(/[A-Za-z]/u);
    expect(review(expected).correction).toBeNull();
  });
}

for (const response of [
  "My brother and I drive to work every day.",
  "I insist that my sister drive to school.",
  "I saw my father drive away.",
  "My father figure is kind.",
  "The teacher next door says hello.",
  "The student work in the gallery is impressive.",
  "The student drive for donations was a success.",
  "The student drive for donations raised thousands of dollars.",
  "The student drive for charity ended yesterday.",
  "The student shop on campus sells snacks.",
  "The teacher pay in this state lags behind the national average.",
  "The student dance at school went well.",
  "The student work on display impressed me.",
  "The teacher pay in London remains low.",
  "Can the student passes still be used?",
  "Can the student books be shared?",
  "Can the student works be displayed together?",
  "She has broke friends.",
  "There are a few books on the table.",
  "There are a lot of shops here.",
  "There are a cafe and a restaurant here.",
  "There are a number of reasons for this.",
  "I am interested in play therapy.",
  "I'm interested in play and learning.",
  "I'm interested in study abroad.",
  "I'm interested in study groups.",
  "I'm interested in study methods.",
  "I'm interested in study skills.",
  "I'm interested in travel to Japan.",
  "I'm interested in work with children.",
  "I'm interested in travel writing.",
  "I'm interested in dance and music.",
  "I am interested in dance music.",
  "She is interested in dance history.",
  "I'm interested in work abroad.",
  "They are interested in travel.",
  "I arrived to help with the move.",
  "We arrived to the sound of music.",
  "I arrived to the station manager's surprise.",
  "He speaks very good French.",
  "They sing very beautiful songs.",
  "The stream runs clear.",
  "The water runs clear.",
  "The water ran clear after a minute.",
  "They sang loud and clear.",
  "She looks very good.",
  "The children are more experienced than us.",
  "There are more taller students than before.",
  "Where does your cousin work?",
  "Do you know where your cousin works?",
  "I wonder where she does her homework.",
  "I know what my father does.",
  "The prosecutor filed two informations.",
  "The bank sent us two payment advices.",
  "The bank sent us two advices of payment.",
  "The court received two informations.",
  "We received two informations from the prosecutor.",
  "A number of books are missing.",
  "A total of ten tickets are left.",
  "A total of five students have arrived.",
  "The prices of these tickets are too high.",
  "The list of names and dates is here.",
  "All I did was prepare the room.",
  "The kitchen was clean.",
  "The kitchen is clean by the staff entrance.",
  "The hall was clean by the staff room.",
  "The living room is clean today.",
  "The room was clean by noon.",
  "The children are clean.",
  "The report is complete.",
  "My work was complete by then.",
  "The room was clean by the afternoon.",
  "The room was clean by the next day.",
  "The next step is repair.",
  "Their main concern is damage.",
  "The final stage was review by the committee.",
  "The assignment is design.",
  "The plan was simple.",
  "The shop was open by nine.",
  "I asked the woman which book she liked.",
  "We asked the man which works he liked best.",
  "The robot which works here needs repairs.",
]) {
  test("English draft abstention / " + response, () => {
    expect(review(response).correction).toBeNull();
  });
}
