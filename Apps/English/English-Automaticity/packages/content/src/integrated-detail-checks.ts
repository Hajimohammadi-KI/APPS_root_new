import { advancedReceptive } from "./advanced-receptive";
import { levelReceptive } from "./level-receptive";
import { foundationDetailChecks } from "./foundation-detail-checks";

export interface IntegratedDetailCheck {
  readonly question: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly correctId: string;
  readonly explanation: string;
}

function detail(
  question: string,
  options: readonly [string, string, string],
  correct: 0 | 1 | 2,
  explanation: string,
): IntegratedDetailCheck {
  const ids = ["a", "b", "c"] as const;
  return {
    question,
    options: options.map((label, index) => ({ id: ids[index]!, label })),
    correctId: ids[correct],
    explanation,
  };
}

/** These questions check one authored detail; they do not certify a level. */
export const supplementalDetailChecks: Readonly<
  Record<
    string,
    Readonly<{
      listening: IntegratedDetailCheck;
      reading: IntegratedDetailCheck;
    }>
  >
> = {
  "a1-family": {
    listening: detail(
      "When do Sara and her sibling visit their parents?",
      ["On Saturday", "On Sunday", "On Monday"],
      0,
      "They visit their parents on Saturday.",
    ),
    reading: detail(
      "When is the family afternoon?",
      ["On Friday", "On Sunday", "On Saturday"],
      1,
      "The community centre's family afternoon is on Sunday.",
    ),
  },
  "a2-home-change": {
    listening: detail(
      "Why does the speaker now walk to work?",
      [
        "The bus no longer runs",
        "The new flat is closer to work",
        "The old flat was quieter",
      ],
      1,
      "The new flat is closer to work, so the speaker walks.",
    ),
    reading: detail(
      "How is Lila's new neighbourhood different?",
      ["It is noisier", "It has a lower rent", "It is quieter"],
      2,
      "Her new neighbourhood is quieter, although the rent is higher.",
    ),
  },
  "b1-travel-choice": {
    listening: detail(
      "Why does the speaker suggest the train?",
      [
        "It is the cheapest option",
        "It arrives earlier for the meeting",
        "It has no seats to book",
      ],
      1,
      "The train arrives an hour earlier, which helps with the nine o'clock meeting.",
    ),
    reading: detail(
      "Why did the group choose the train?",
      [
        "Two travellers needed to return early",
        "The coach was more expensive",
        "The train had no changes",
      ],
      0,
      "Two travellers needed an early return; the train was faster but required a change.",
    ),
  },
  "b2-health-policy": {
    listening: detail(
      "What staffing concern does the speaker raise?",
      [
        "The clinic has already closed",
        "The plan guarantees more nurses everywhere",
        "Staffing the clinic may draw nurses from existing services",
      ],
      2,
      "The speaker warns that staffing the new clinic may reduce capacity elsewhere.",
    ),
    reading: detail(
      "What will the pilot compare?",
      [
        "Attendance and follow-up rates",
        "Only the cost of buildings",
        "The number of buses in the city",
      ],
      0,
      "The proposed pilot will compare attendance and follow-up rates.",
    ),
  },
  "c1-policy-brief": {
    listening: detail(
      "Why does the speaker recommend a limited pilot?",
      [
        "The cheaper option depends on volunteers whose availability is uncertain",
        "Both proposals are already proven affordable",
        "The speaker wants to cancel all further review",
      ],
      0,
      "The cheaper option relies on volunteers, and their availability is uncertain.",
    ),
    reading: detail(
      "Which option may reach isolated households?",
      [
        "Extending existing routes",
        "A demand-responsive service",
        "Neither option",
      ],
      1,
      "The demand-responsive option may reach isolated households; feasibility is still unproven.",
    ),
  },
  "c2-expert-debate": {
    listening: detail(
      "What does the chair propose?",
      [
        "A permanent commitment without further evidence",
        "Stopping discussion because the experts disagree",
        "A reversible trial and a question about what evidence would change each view",
      ],
      2,
      "The chair proposes a reversible trial and asks what evidence would change each view.",
    ),
    reading: detail(
      "What remains disputed among the panel members?",
      [
        "Whether the current system has any weaknesses",
        "The remedy and timing of change",
        "Whether accountability matters at all",
      ],
      1,
      "They agree there are weaknesses and share a concern for accountability, but differ over the remedy and timing.",
    ),
  },
  "a1-home": {
    listening: detail(
      "Where is the desk?",
      ["Near the window", "In the garden", "Behind the kitchen"],
      0,
      "The speaker says the desk is near the window.",
    ),
    reading: detail(
      "Where is the bus stop?",
      ["Inside the kitchen", "Opposite the house", "Next to the desk"],
      1,
      "The notice says the bus stop is opposite the house.",
    ),
  },
  "a1-food": {
    listening: detail(
      "What does the speaker order to drink?",
      ["Tea", "Milk", "Water"],
      2,
      "The speaker asks for water; the friend wants tea.",
    ),
    reading: detail(
      "How much does the soup cost?",
      ["Four pounds", "Three pounds", "Eight pounds"],
      0,
      "The menu says the soup costs four pounds.",
    ),
  },
  "a1-directions": {
    listening: detail(
      "What is opposite the station?",
      ["The bank", "The park", "The school"],
      1,
      "The station is opposite the park.",
    ),
    reading: detail(
      "Where is the library?",
      [
        "Behind the bus stop",
        "Inside the school",
        "Between the bakery and the post office",
      ],
      2,
      "The library is between the bakery and the post office.",
    ),
  },
  "a1-weather": {
    listening: detail(
      "What is the weather like this morning?",
      ["Cold and rainy", "Hot and sunny", "Snowy and windy"],
      0,
      "The speaker says it is cold and rainy this morning.",
    ),
    reading: detail(
      "What temperature is given?",
      ["Twenty degrees", "Ten degrees", "Five degrees"],
      1,
      "The forecast gives ten degrees.",
    ),
  },
  "a1-health": {
    listening: detail(
      "Who does the speaker want to speak to?",
      ["A teacher", "A bus driver", "The pharmacist"],
      2,
      "The speaker asks to speak to the pharmacist.",
    ),
    reading: detail(
      "What should visitors bring?",
      ["A list of their medicines", "A train ticket", "A school book"],
      0,
      "The notice asks visitors to bring a list of medicines.",
    ),
  },
  "a1-free-time": {
    listening: detail(
      "When does the speaker enjoy walking by the river?",
      ["Saturday evening", "Sunday morning", "Monday afternoon"],
      1,
      "The speaker enjoys walking by the river on Sunday mornings.",
    ),
    reading: detail(
      "What time does the walking group start?",
      ["At nine", "At eleven", "At ten"],
      2,
      "The Saturday walk starts at ten.",
    ),
  },
  "a1-transport": {
    listening: detail(
      "Which platform does the next train use?",
      ["Platform three", "Platform one", "Platform five"],
      0,
      "The next train leaves from platform three.",
    ),
    reading: detail(
      "Where should passengers buy a ticket?",
      [
        "From the driver after arrival",
        "At the machine before boarding",
        "At the airport",
      ],
      1,
      "The notice says to buy a ticket at the machine before getting on.",
    ),
  },
  "a2-celebration": {
    listening: detail(
      "Who will make the food?",
      ["Sam", "The cousin", "The speaker"],
      2,
      "The speaker offers to make the food; Sam can bring drinks.",
    ),
    reading: detail(
      "What does Maya know about the birthday plan?",
      [
        "She does not know about it yet",
        "She booked the room herself",
        "She has cancelled the party",
      ],
      0,
      "The text says Maya does not know about the plan yet.",
    ),
  },
  "a2-learning": {
    listening: detail(
      "Where does the speaker review new words?",
      ["At the market", "On the bus", "At the cinema"],
      1,
      "The speaker reviews words on the bus and uses them in sentences later.",
    ),
    reading: detail(
      "How often does Amir now practise?",
      ["Only at weekends", "Once a month", "For fifteen minutes every morning"],
      2,
      "He now practises for fifteen minutes every morning.",
    ),
  },
  "a2-workday": {
    listening: detail(
      "What change does the speaker request for Tuesdays?",
      [
        "Starting thirty minutes later",
        "Leaving work permanently",
        "Working a shorter day",
      ],
      0,
      "The speaker asks to start thirty minutes later and offers to stay later.",
    ),
    reading: detail(
      "When is the shop's delivery now scheduled?",
      ["Monday", "Tuesday", "Friday"],
      1,
      "The delivery changed from Monday to Tuesday.",
    ),
  },
  "a2-technology": {
    listening: detail(
      "What does the speaker ask someone to check?",
      ["The screen colour", "The battery price", "The network password"],
      2,
      "The speaker asks whether the network password was entered correctly.",
    ),
    reading: detail(
      "What should be checked first if the printer does not respond?",
      [
        "Whether it is switched on",
        "Whether the paper is blue",
        "Whether the technician is at lunch",
      ],
      0,
      "The first instruction is to check that the printer is switched on.",
    ),
  },
  "a2-local-area": {
    listening: detail(
      "What does the speaker recommend visiting?",
      [
        "A museum near the station",
        "A market near the river",
        "A cinema outside town",
      ],
      1,
      "The speaker recommends the market near the river.",
    ),
    reading: detail(
      "What problem can visitors have at weekends?",
      [
        "The park has no paths",
        "The café is never open",
        "The car park fills quickly",
      ],
      2,
      "The car park fills quickly at weekends, although visitors can use the bus.",
    ),
  },
  "a2-news": {
    listening: detail(
      "What did workers find when they checked the bridge?",
      ["No damage", "A missing bus", "A new building"],
      0,
      "Workers checked the bridge and found no damage.",
    ),
    reading: detail(
      "What did families donate?",
      ["Two hundred bicycles", "More than two hundred books", "A new bus"],
      1,
      "Families donated more than two hundred books.",
    ),
  },
  "a2-environment": {
    listening: detail(
      "Where will the speaker leave a reusable bag?",
      ["On the bus", "At the market", "By the door"],
      2,
      "The speaker plans to leave a reusable bag by the door.",
    ),
    reading: detail(
      "Why did residents ask for clear labels?",
      [
        "The old signs were confusing",
        "The bins were too new",
        "They wanted fewer pictures",
      ],
      0,
      "Residents found the old signs confusing, so the new labels include pictures.",
    ),
  },
  "b1-community": {
    listening: detail(
      "What does the speaker ask the council to add?",
      ["A new car park", "Two benches", "A second supermarket"],
      1,
      "The speaker asks for two benches and a clear, accessible path.",
    ),
    reading: detail(
      "What will the council do before deciding on the lighting work?",
      [
        "Remove the hall",
        "Install every light immediately",
        "Survey the route and publish the estimated cost",
      ],
      2,
      "The council will survey the route and publish an estimated cost first.",
    ),
  },
  "b1-culture": {
    listening: detail(
      "When does the speaker's family share the special meal?",
      ["At the start of spring", "At the end of summer", "Every Monday"],
      0,
      "The family shares the meal at the start of spring.",
    ),
    reading: detail(
      "What do organisers say about customs?",
      [
        "Every family celebrates identically",
        "Customs vary between families and regions",
        "Visitors must not ask questions",
      ],
      1,
      "The organisers explain the activities and note that customs vary.",
    ),
  },
  "b1-money": {
    listening: detail(
      "Why will the speaker wait before buying the bicycle?",
      [
        "The bicycle is unavailable",
        "A friend forbids the purchase",
        "Buying now would leave too little for rent",
      ],
      2,
      "The speaker wants to protect the money needed for rent.",
    ),
    reading: detail(
      "Why did Nora choose the cheaper course?",
      [
        "It fit her budget without using emergency savings",
        "It was the only course offered",
        "Her transport became free",
      ],
      0,
      "The cheaper course fit after housing and transport without using emergency savings.",
    ),
  },
  "b1-media": {
    listening: detail(
      "What does the council notice actually mention?",
      [
        "The whole park closing permanently",
        "Repairs to one entrance",
        "A new sports centre",
      ],
      1,
      "The notice mentions repairs to one entrance, not closure of the whole park.",
    ),
    reading: detail(
      "What did the reader discover about the photograph?",
      [
        "It showed the same street that morning",
        "It had no caption",
        "It was taken in another city two years earlier",
      ],
      2,
      "The original caption placed the photograph in another city two years earlier.",
    ),
  },
  "b1-relationships": {
    listening: detail(
      "Why did the speaker cancel the meeting?",
      [
        "They had to take their mother to an appointment",
        "They forgot the day",
        "Their colleague moved away",
      ],
      0,
      "The speaker explains that their mother needed to attend an appointment.",
    ),
    reading: detail(
      "When will the colleagues discuss deadlines?",
      [
        "Only at the end of the year",
        "At the beginning of each week",
        "After every task is finished",
      ],
      1,
      "They agreed to discuss deadlines at the beginning of each week.",
    ),
  },
  "b1-public-service": {
    listening: detail(
      "What has the speaker not received?",
      [
        "A replacement passport",
        "A bus ticket",
        "Confirmation of the library-card application",
      ],
      2,
      "The speaker applied for a library card but has not received confirmation.",
    ),
    reading: detail(
      "What should residents bring to register?",
      [
        "Proof of address and photo identity",
        "Only a bank card",
        "A letter from a teacher",
      ],
      0,
      "The library asks for proof of address and a photo identity document.",
    ),
  },
  "b1-future-goal": {
    listening: detail(
      "What does the speaker plan to volunteer at?",
      ["A hospital", "A school", "A museum"],
      1,
      "The speaker plans to volunteer at a school while improving English.",
    ),
    reading: detail(
      "When will Ravi review his options?",
      ["Tomorrow", "After one week", "After six months"],
      2,
      "He plans to review his options after six months.",
    ),
  },
  "b2-education-change": {
    listening: detail(
      "What benefit of fewer exams does the speaker suggest?",
      [
        "More time for teachers to give feedback",
        "No need to assess progress",
        "An immediate end to all homework",
      ],
      0,
      "Fewer exams could give teachers more time for feedback, according to the speaker.",
    ),
    reading: detail(
      "What did teachers request for the portfolio plan?",
      [
        "Fewer students in every class",
        "Training and protected marking time",
        "A ban on final exams",
      ],
      1,
      "Teachers requested training and protected time to mark consistently.",
    ),
  },
  "b2-consumer-rights": {
    listening: detail(
      "What would the customer prefer?",
      ["A free meal", "A different receipt", "A replacement kettle"],
      2,
      "The customer prefers a replacement and is willing to discuss another remedy if needed.",
    ),
    reading: detail(
      "What did the shop offer during its investigation?",
      [
        "A temporary device",
        "A permanent refund immediately",
        "A new warranty for a car",
      ],
      0,
      "The shop offered a temporary device while it inspected the laptop.",
    ),
  },
  "b2-urban-life": {
    listening: detail(
      "What concern does the speaker connect with higher rents?",
      [
        "Trains will stop running",
        "Existing residents might be pushed away",
        "All public space will disappear",
      ],
      1,
      "The speaker warns that higher rents could displace existing residents.",
    ),
    reading: detail(
      "What is a trade-off between the two proposals?",
      [
        "One removes all housing",
        "Both preserve the same amount of open space",
        "More housing may mean less open space",
      ],
      2,
      "One plan provides more housing while reducing open space; the other preserves the square.",
    ),
  },
  "b2-culture-review": {
    listening: detail(
      "Why does the speaker find the ending effective?",
      [
        "It leaves the disagreement unresolved",
        "It explains every character's future",
        "It proves one character is right",
      ],
      0,
      "The unresolved ending gives viewers room to interpret both characters.",
    ),
    reading: detail(
      "What limitation does the reviewer mention?",
      [
        "There are no personal letters",
        "The captions give limited historical context",
        "The exhibition contains only official records",
      ],
      1,
      "The reviewer says limited captions make some historical context difficult to follow.",
    ),
  },
  "b2-risk": {
    listening: detail(
      "How does the speaker describe the delivery delay?",
      [
        "It is certain to happen",
        "It has already happened",
        "It is possible, but its likelihood is unknown",
      ],
      2,
      "A delay is possible, but the speaker says its likelihood is not yet known.",
    ),
    reading: detail(
      "What did the team prepare because it relies on one contractor?",
      [
        "A backup plan",
        "A second annual festival",
        "A promise that no delay is possible",
      ],
      0,
      "The team prepared a backup plan while seeking more information.",
    ),
  },
  "b2-collaboration": {
    listening: detail(
      "What does the speaker identify as the cause of late handovers?",
      [
        "One person refused all help",
        "Unclear responsibilities",
        "The office closed permanently",
      ],
      1,
      "The speaker attributes late handovers to unclear responsibilities.",
    ),
    reading: detail(
      "What misunderstanding did the team discover?",
      [
        "Nobody had a final file",
        "The deadline was a year away",
        "Two people each assumed the other would send the file",
      ],
      2,
      "Two people each assumed the other was responsible for sending the final file.",
    ),
  },
  "b2-data-story": {
    listening: detail(
      "What change in attendance is reported?",
      [
        "From forty to fifty",
        "From fifty to forty",
        "From twenty to one hundred",
      ],
      0,
      "Attendance rose from forty to fifty, but causation is not established.",
    ),
    reading: detail(
      "Why do the authors avoid attributing the trend to one cause?",
      [
        "There were no visit figures",
        "Opening hours also changed",
        "The library never opened",
      ],
      1,
      "Opening hours changed too, so the report avoids a single-cause claim.",
    ),
  },
  "c1-research-critique": {
    listening: detail(
      "What limits the study's generalisability?",
      [
        "A very large random sample",
        "The method was never described",
        "A small convenience sample",
      ],
      2,
      "The speaker identifies the small convenience sample as a limit.",
    ),
    reading: detail(
      "Why does the report avoid claiming causation?",
      [
        "There was no comparison group",
        "The programme was never run",
        "All participants refused to take part",
      ],
      0,
      "Without a comparison group, the authors treat the result as preliminary.",
    ),
  },
  "c1-conflict": {
    listening: detail(
      "What shared goal does the speaker identify?",
      ["Avoiding all delivery", "Reliable delivery", "Cancelling every review"],
      1,
      "Both teams want reliable delivery, while their priorities differ.",
    ),
    reading: detail(
      "How long will the teams test the revised handover?",
      ["One day", "One year", "One month"],
      2,
      "They agreed to test the revised handover for one month.",
    ),
  },
  "c1-ethics-case": {
    listening: detail(
      "What concern does the speaker raise about publishing the data?",
      [
        "Participants did not agree to the new use",
        "No research question exists",
        "All participants requested public release",
      ],
      0,
      "Participants did not agree to this new use, so the speaker considers less intrusive alternatives.",
    ),
    reading: detail(
      "What alternative does the review ask the project to consider?",
      [
        "Collecting every available personal detail",
        "Achieving the benefit with fewer personal data",
        "Ending the service without review",
      ],
      1,
      "The review asks whether fewer personal data could achieve the same benefit.",
    ),
  },
  "c1-public-talk": {
    listening: detail(
      "What limitation of the map analogy does the speaker mention?",
      [
        "Maps contain every feature",
        "A model cannot highlight anything",
        "A map cannot capture uncertainty in every prediction",
      ],
      2,
      "The speaker says the map analogy does not capture every prediction's uncertainty.",
    ),
    reading: detail(
      "What did the scientist retain in the public summary?",
      [
        "The range of uncertainty",
        "An unexplained acronym",
        "A claim that preliminary results were settled facts",
      ],
      0,
      "She retained the uncertainty while replacing an unexplained acronym.",
    ),
  },
  "c1-literary-view": {
    listening: detail(
      "What two interpretations of the closed door are offered?",
      [
        "Weather and geography",
        "Exclusion and a desire for privacy",
        "An agreed solution and a celebration",
      ],
      1,
      "The speaker offers exclusion and a desire for privacy as possible readings.",
    ),
    reading: detail(
      "How do the two reviewers use the same scene?",
      [
        "They agree on a single final interpretation",
        "They ignore it entirely",
        "They emphasise different details to support different readings",
      ],
      2,
      "Both use the same scene but emphasise different details.",
    ),
  },
  "c1-strategy": {
    listening: detail(
      "What scenario does the speaker suggest testing?",
      ["Lower demand", "Unlimited demand", "No budget at all"],
      0,
      "The speaker asks to test a lower-demand scenario before full expansion.",
    ),
    reading: detail(
      "What dependency prompted the company to revise its plan?",
      [
        "A forecast based on the weather alone",
        "Reliance on one major customer",
        "A shortage of meeting rooms",
      ],
      1,
      "The forecast depended on one major customer, so the plan was revised.",
    ),
  },
  "c1-cross-cultural": {
    listening: detail(
      "What interpretation of silence does the speaker caution against?",
      [
        "That colleagues are thinking",
        "That written questions may help",
        "That silence necessarily means agreement",
      ],
      2,
      "The speaker says silence may mean consideration and does not necessarily signal agreement.",
    ),
    reading: detail(
      "What did the team agree to do?",
      [
        "Offer several ways to give feedback",
        "Require every concern to be raised publicly",
        "Stop explaining decisions",
      ],
      0,
      "The team agreed on several ways to give feedback and explain decisions.",
    ),
  },
  "c2-legal-meaning": {
    listening: detail(
      "What uncertainty does the speaker identify in the clause?",
      [
        "Whether repairs can ever be discussed",
        "Who decides whether repairs are urgent",
        "Whether the parties have a meeting room",
      ],
      1,
      "The clause does not define who decides what is urgent; qualified advice is suggested.",
    ),
    reading: detail(
      "How does the review describe the notice exception?",
      [
        "It applies whenever notice is inconvenient",
        "It removes every record-keeping obligation",
        "It is narrower than simple inconvenience",
      ],
      2,
      "The exception concerns impracticability, which the review distinguishes from simple inconvenience.",
    ),
  },
  "c2-crisis": {
    listening: detail(
      "What has been confirmed so far?",
      [
        "The service is unavailable in one district",
        "The cause is definitely known",
        "Every district will reopen at six",
      ],
      0,
      "The disruption in one district is confirmed; the cause is still under investigation.",
    ),
    reading: detail(
      "What did the organisation avoid promising?",
      [
        "A further update",
        "A restoration time before assessment",
        "Any information about assistance",
      ],
      1,
      "It avoided promising a restoration time before engineers assessed the fault.",
    ),
  },
  "c2-satire": {
    listening: detail(
      "What does the presenter's exaggerated praise suggest?",
      [
        "Literal approval of every delay",
        "That no committee exists",
        "Criticism of delay",
      ],
      2,
      "The exaggerated praise suggests criticism of delay in the earlier context.",
    ),
    reading: detail(
      "What creates the irony in the column?",
      [
        "Calling a lengthy form simple",
        "Describing a short walk",
        "Reporting the weather literally",
      ],
      0,
      "The writer praises simplicity while describing a lengthy, complex form.",
    ),
  },
  "c2-multisource": {
    listening: detail(
      "What remains uncertain in the accounts?",
      [
        "Whether either source exists",
        "The meeting's precise chronology",
        "Whether lunch can be served",
      ],
      1,
      "The witness and email give different times; the calendar still needs checking.",
    ),
    reading: detail(
      "What does the third document leave unresolved?",
      [
        "The new date",
        "Whether the decision was postponed",
        "Who requested the delay",
      ],
      2,
      "The third document confirms the new date but does not identify the requester.",
    ),
  },
  "c2-diplomacy": {
    listening: detail(
      "What reservation does the speaker express?",
      [
        "Concern about the timetable",
        "Opposition to the broad aim",
        "A refusal to discuss alternatives",
      ],
      0,
      "The speaker shares the broad aim but has reservations about the timetable.",
    ),
    reading: detail(
      "What question did the delegation leave for further discussion?",
      [
        "The date of a past holiday",
        "Funding",
        "The spelling of the delegation's name",
      ],
      1,
      "The delegation identified an unresolved funding question and suggested further talks.",
    ),
  },
  "c2-creative-voice": {
    listening: detail(
      "What fact must stay the same when the message changes style?",
      [
        "The weather on every journey",
        "The speaker's job title",
        "The twenty-minute delay",
      ],
      2,
      "The speaker says the style may change but the delay must remain twenty minutes.",
    ),
    reading: detail(
      "What did both rewritten versions retain?",
      [
        "The cancellation date",
        "Exactly the same rhythm",
        "An identical relationship with the reader",
      ],
      0,
      "Both versions retained the cancellation date despite different styles.",
    ),
  },
  "c2-oral-defence": {
    listening: detail(
      "What limitation does the speaker acknowledge?",
      [
        "There was no claim to defend",
        "The sample limits generalisation",
        "The measurement did not exist",
      ],
      1,
      "The speaker accepts that the sample limits generalisation, while restricting the claim to the group studied.",
    ),
    reading: detail(
      "Why did the researcher propose a comparison?",
      [
        "To avoid explaining the limitation",
        "Because the data covered every possible site",
        "To gather evidence before extending a one-site conclusion",
      ],
      2,
      "The researcher proposed a comparison before extending a conclusion based on one site.",
    ),
  },
};

export function checkIntegratedDetail(
  check: IntegratedDetailCheck,
  selectedId: string,
): "unanswered" | "try_again" | "correct" {
  if (!check.options.some((option) => option.id === selectedId))
    return "unanswered";
  return selectedId === check.correctId ? "correct" : "try_again";
}

export function getIntegratedDetailChecks(
  unitId: string,
  skill: "reading" | "listening",
): readonly IntegratedDetailCheck[] {
  const levelMaterial = levelReceptive[unitId];
  if (levelMaterial) return levelMaterial.checks[skill];
  const advanced = advancedReceptive[unitId];
  if (advanced) return advanced.checks[skill];
  const check = supplementalDetailChecks[unitId]?.[skill];
  const foundation = foundationDetailChecks[unitId]?.[skill] ?? [];
  return check ? [check, ...foundation] : foundation;
}
