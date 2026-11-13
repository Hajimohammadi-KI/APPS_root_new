import {
  groundedQuestion as q,
  type LevelReceptiveMaterial,
} from "./level-receptive-types";

/** موقعیت‌های تألیفی مستقل؛ خواندن و شنیدن، اطلاعات و سؤال‌های جدا دارند. */
export const b2Receptive: Readonly<Record<string, LevelReceptiveMaterial>> = {
  "b2-ai-learning": {
    reading: `A college tested a writing assistant in two evening classes. Learners could ask it for possible outlines, but they had to write their final messages independently. Each submission included a short note explaining what assistance had been used. Teachers compared the messages with an unaided classroom task rather than assuming that a polished document demonstrated independent ability.

The trial reduced time spent searching for examples. However, some learners repeated explanations without checking whether they applied to their own sentences. The report recommends keeping the tool for planning, with a verification stage before submission. It does not recommend replacing teacher feedback or allowing hidden automated writing. A follow-up will examine whether learners can explain and use a correction a week later, when the assistant is unavailable.`,
    listening: `Teacher: I would keep the assistant for brainstorming. Yesterday it suggested three useful outlines, but one explanation did not fit the learner's sentence. We should ask learners to verify suggestions before using them.

Learner: Immediate help is useful when I study after work. Still, I sometimes accept the first answer because it sounds confident. Could we practise checking one explanation together?

Teacher: Yes. Next lesson, bring a suggestion and show us how you checked it. Your final paragraph will be written without assistance, and you will disclose any planning help. We are testing whether the tool supports learning, not merely whether it produces tidy paragraphs.`,
    checks: {
      reading: [
        q(
          "How was independent writing checked?",
          [
            "With an unaided classroom task",
            "By counting generated outlines",
            "By judging document appearance",
          ],
          0,
          "an unaided classroom task",
          "The teachers compared submitted messages with writing completed without assistance.",
        ),
        q(
          "Why does the report require verification?",
          [
            "Every suggestion was incorrect",
            "Explanations may not fit a sentence",
            "Learners could not write outlines",
          ],
          1,
          "whether they applied to their own sentences",
          "Some learners copied explanations without checking their relevance.",
        ),
        q(
          "What remains for the follow-up to establish?",
          [
            "Whether disclosure was required",
            "Whether examples were available",
            "Whether corrections can be used later unaided",
          ],
          2,
          "a week later, when the assistant is unavailable",
          "The later task tests use without access to the assistant.",
        ),
      ],
      listening: [
        q(
          "What does the teacher want learners to verify?",
          [
            "Whether suggestions fit their sentences",
            "Whether evening classes exist",
            "Whether all outlines are identical",
          ],
          0,
          "verify suggestions before using them",
          "A confident suggestion may still be unsuitable for the learner's sentence.",
        ),
        q(
          "Why does the learner sometimes accept the first answer?",
          [
            "The teacher requires it",
            "It sounds confident",
            "It always includes evidence",
          ],
          1,
          "because it sounds confident",
          "The learner describes confidence as a reason for accepting an answer.",
        ),
        q(
          "What will happen to the final paragraph?",
          [
            "The assistant will write it",
            "It will remain undisclosed",
            "It will be written without assistance",
          ],
          2,
          "written without assistance",
          "Planning support is disclosed, while the final paragraph is written independently.",
        ),
      ],
    },
  },
  "b2-remote-work": {
    reading: `A design team introduced a six-week flexible-work trial after staff requested fewer journeys to the office. Employees could work remotely on Tuesday and Thursday, while Monday remained a shared planning day. The agreement specified a daily period when everyone had to be available. Outside that period, staff could arrange focused work around their other responsibilities.

The manager rejected keyboard activity as a measure of productivity. Instead, the team recorded completed tasks, delays at handover and feedback from colleagues who depended on those tasks. Early results showed fewer interruptions for designers, but slower answers to unexpected client questions. The team therefore added a named contact for urgent requests. No permanent policy was approved: the review date remained in place so that benefits and coordination costs could be considered together.`,
    listening: `Employee: Could I work remotely three days a week? My commute is long, and I concentrate better at home when I am preparing drawings.

Manager: I understand the benefit, but clients sometimes need an immediate answer. I suggest two remote days during the trial, with a shared availability window and one person responsible for urgent messages.

Employee: That seems workable. Can we measure finished tasks rather than the amount of time that our computers are active?

Manager: Yes, and we should also ask colleagues whether handovers arrive on time. We will review the arrangement after six weeks. A successful trial would support a longer agreement; it would not automatically justify every employee having the same timetable.`,
    checks: {
      reading: [
        q(
          "Which day remained for shared planning?",
          ["Monday", "Tuesday", "Thursday"],
          0,
          "Monday remained a shared planning day",
          "The agreement preserves Monday for the whole team's planning.",
        ),
        q(
          "How was productivity assessed?",
          [
            "Keyboard activity alone",
            "Completed tasks and coordination evidence",
            "Length of the commute",
          ],
          1,
          "completed tasks, delays at handover",
          "The team chose outcomes and coordination measures rather than computer activity.",
        ),
        q(
          "What did the early findings lead to?",
          [
            "Immediate permanent approval",
            "Cancellation of all remote days",
            "A named contact for urgent requests",
          ],
          2,
          "added a named contact for urgent requests",
          "The additional contact responds to slower answers during the trial.",
        ),
      ],
      listening: [
        q(
          "What compromise does the manager propose?",
          [
            "Two remote days during a trial",
            "Three days permanently",
            "No shared availability period",
          ],
          0,
          "two remote days during the trial",
          "The manager offers fewer days initially, with coordination safeguards.",
        ),
        q(
          "Which measure does the employee prefer?",
          ["Computer activity", "Finished tasks", "Office attendance alone"],
          1,
          "measure finished tasks",
          "The employee asks for an outcome measure instead of activity time.",
        ),
        q(
          "What would success establish?",
          [
            "An identical timetable for everyone",
            "No need for further agreement",
            "Support for a longer agreement",
          ],
          2,
          "support a longer agreement",
          "Success supports further agreement but does not settle every timetable.",
        ),
      ],
    },
  },
  "b2-public-information": {
    reading: `Two headlines appeared to disagree about the town's bus service. One reported that passenger numbers had risen by twelve per cent; the other said they had barely changed. Before choosing which account to trust, a local reporter requested the underlying tables. The first headline compared the latest month with the same month a year earlier. The second compared the whole year's total with the previous year's total.

Both calculations were accurate, but neither headline explained its time period clearly. A temporary rail closure had increased bus use during the latest month, while earlier months had been quieter. The reporter published both figures with their dates and described the disruption as a possible explanation, not a proven cause. She also noted that passenger journeys and individual passengers were different measures: one person could make several journeys.`,
    listening: `Presenter: One guest says the service is growing rapidly, and another says annual growth is modest. Are they describing opposite trends?

Analyst: Not necessarily. The first guest is looking at a recent month, while the second uses twelve months. Both figures show an increase, but the size depends on the period selected.

Presenter: Should we conclude that the recent increase will continue?

Analyst: We cannot tell from these figures alone. The railway was closed for part of that month, which may have affected journeys. I would show the monthly series, identify changes in service and check whether the counting method stayed the same. A clear comparison needs context as well as a headline number.`,
    checks: {
      reading: [
        q(
          "Why did the headlines seem inconsistent?",
          [
            "They used different time periods",
            "Both tables were invented",
            "They counted the same year twice",
          ],
          0,
          "latest month with the same month a year earlier",
          "One comparison concerns a month, while the other concerns annual totals.",
        ),
        q(
          "How is the railway closure described?",
          [
            "As the proven sole cause",
            "As a possible explanation",
            "As unrelated by definition",
          ],
          1,
          "a possible explanation, not a proven cause",
          "The report avoids treating a plausible explanation as established causation.",
        ),
        q(
          "Why distinguish journeys from passengers?",
          [
            "Journeys never repeat",
            "Passenger totals are always higher",
            "One person may make several journeys",
          ],
          2,
          "one person could make several journeys",
          "Repeated journeys mean the two measures need not represent the same number.",
        ),
      ],
      listening: [
        q(
          "Do the two figures point in opposite directions?",
          [
            "No; both show an increase",
            "Yes; one shows a decrease",
            "Neither describes a direction",
          ],
          0,
          "Both figures show an increase",
          "The disagreement concerns the size and period of growth, not its direction.",
        ),
        q(
          "What can the figures establish about future growth?",
          [
            "That rapid growth is permanent",
            "They cannot settle it alone",
            "That all growth will stop",
          ],
          1,
          "We cannot tell from these figures alone",
          "The analyst declines to predict continuation from these figures.",
        ),
        q(
          "What additional check does the analyst suggest?",
          [
            "Replacing tables with headlines",
            "Ignoring service changes",
            "Checking whether the counting method changed",
          ],
          2,
          "whether the counting method stayed the same",
          "Comparable counts require a consistent method alongside contextual information.",
        ),
      ],
    },
  },
  "b2-community-policy": {
    reading: `Residents asked the council to keep the library open later so that people working ordinary office hours could use it. Library staff supported wider access but warned that evening opening required two staff members, not one, because of safety arrangements. The original proposal had included only the cost of electricity and cleaning, so its budget was incomplete.

The revised proposal offers a six-week pilot on two evenings each week. Visitors will be counted, but staff will also ask which services they use and whether they could have visited at another time. This matters because a busy room alone does not show who gained access. The council will publish attendance, staffing costs and anonymous comments before deciding on a longer arrangement. Approval of the pilot is permission to investigate, rather than a commitment to permanent late opening.`,
    listening: `Resident: I support later library hours. I finish work at six, and the building is usually closed before I get there.

Librarian: Wider access is important, but we need two staff members for each evening shift. We cannot cover the extra hours simply by asking the same people to stay late every day.

Councillor: Then let us try two evenings a week for six weeks. We will record visits, costs and the services people use. We should ask whether the pilot reaches residents who were previously excluded, as well as whether the building looks busy. When the evidence is published, we can compare continuing the pilot with other ways of improving access.`,
    checks: {
      reading: [
        q(
          "What cost had the original budget omitted?",
          ["Additional staffing", "Electricity", "Cleaning"],
          0,
          "included only the cost of electricity and cleaning",
          "Evening staffing requirements were missing from the first calculation.",
        ),
        q(
          "Why ask whether visitors could attend at another time?",
          [
            "To discourage all visitors",
            "To identify additional access",
            "To avoid counting visits",
          ],
          1,
          "does not show who gained access",
          "The question helps distinguish new access from visits moved from other times.",
        ),
        q(
          "What does pilot approval commit the council to?",
          [
            "Permanent evening opening",
            "Every proposed service",
            "Investigation before a longer decision",
          ],
          2,
          "permission to investigate",
          "The pilot gathers evidence rather than guaranteeing a permanent policy.",
        ),
      ],
      listening: [
        q(
          "What prevents the resident visiting after work?",
          [
            "The building closes too early",
            "The resident lives abroad",
            "All services require appointments",
          ],
          0,
          "closed before I get there",
          "The resident's work schedule conflicts with current opening hours.",
        ),
        q(
          "What staffing arrangement is required?",
          [
            "One person whenever available",
            "Two staff for each evening shift",
            "The same staff staying late daily",
          ],
          1,
          "two staff members for each evening shift",
          "The librarian identifies a specific staffing requirement.",
        ),
        q(
          "What should the pilot reveal beyond busy rooms?",
          [
            "Whether all alternatives are impossible",
            "Whether costs can be hidden",
            "Whether previously excluded residents gain access",
          ],
          2,
          "reaches residents who were previously excluded",
          "The council wants evidence of equitable access, not attendance alone.",
        ),
      ],
    },
  },
  "b2-health-policy": {
    reading: `A rural council is considering a mobile clinic that would visit three villages each month. Supporters argue that residents without cars would spend less time travelling for routine appointments. A survey supports this concern, although it includes only people who already use the district's health services. Residents who have stopped seeking care may face different barriers and are not represented in those responses.

The proposed pilot will record attendance and whether patients complete recommended follow-up appointments. Its organisers must also explain where the nursing staff will come from. Moving nurses from the existing clinic could improve access in one place while reducing capacity elsewhere. The committee has requested a staffing plan and interviews with non-users before approving the pilot. A shorter journey would be valuable, but it would not by itself demonstrate better continuity of care.`,
    listening: `Coordinator: The mobile clinic could shorten journeys, especially for residents who do not drive. We propose one visit to each village every month.

Nurse: That would help with routine appointments, but what happens between visits? If a patient needs a follow-up, the team should explain how it will be arranged. We also need to know whether our current clinic would lose staff.

Coordinator: Those questions will go into the pilot plan. Attendance alone will not be our main outcome; we will track follow-up as well. Before deciding, we will speak to residents who do not currently attend any clinic. Their reasons may differ from those reported in our original survey.`,
    checks: {
      reading: [
        q(
          "Who is missing from the original survey?",
          [
            "People who no longer seek care",
            "Current service users",
            "All residents without cars",
          ],
          0,
          "people who already use the district's health services",
          "The survey excludes residents who are outside current health-service use.",
        ),
        q(
          "What trade-off concerns staffing?",
          [
            "All nurses would gain free time",
            "One service may lose capacity",
            "The villages need no nurses",
          ],
          1,
          "reducing capacity elsewhere",
          "Moving existing nurses could weaken another part of the service.",
        ),
        q(
          "What would shorter journeys fail to prove alone?",
          [
            "That distance can matter",
            "That appointments exist",
            "Improved continuity of care",
          ],
          2,
          "better continuity of care",
          "Travel time is only one part of a continuing care arrangement.",
        ),
      ],
      listening: [
        q(
          "How often would each village be visited?",
          ["Once a month", "Every morning", "Twice a year"],
          0,
          "one visit to each village every month",
          "The coordinator proposes monthly visits to each village.",
        ),
        q(
          "Which outcome will be tracked alongside attendance?",
          [
            "Car ownership alone",
            "Completion of follow-up",
            "The number of proposals written",
          ],
          1,
          "track follow-up as well",
          "The plan includes follow-up rather than relying solely on initial attendance.",
        ),
        q(
          "Why consult people who do not attend clinics?",
          [
            "Their needs are already fully known",
            "Their views replace all staff views",
            "They may report different barriers",
          ],
          2,
          "Their reasons may differ",
          "Non-users may reveal barriers not represented in the original survey.",
        ),
      ],
    },
  },
  "b2-education-change": {
    reading: `A secondary school plans to assess part of its language course through portfolios rather than a single final examination. Each portfolio would include an early draft, a revised version and a short explanation of the learner's decisions. The school hopes that this will make development visible and encourage students to use feedback during the term.

Teachers welcome that aim but question whether portfolios from different classes would receive consistent marks. One department already allows extensive support at home, while another expects all work to be completed in class. Comparing the final products without recording that assistance would be unfair. The pilot therefore includes shared marking examples, training time and a common statement of permitted support. Final examinations will remain during the trial. The review will consider marking workload and independent classroom performance before recommending how much weight portfolios should receive.`,
    listening: `Head teacher: We are proposing portfolios because a single exam cannot show every stage of a learner's development. The portfolio would include drafts and a reflection on how feedback was used.

Teacher: I support the idea, but the workload matters. We need protected time to compare samples and agree what the marking criteria mean. Otherwise, two similar portfolios might receive very different marks.

Student: Will the final examination disappear immediately?

Head teacher: No. It will stay during the pilot. We also need a clear rule about help from family members or digital tools. The trial should show whether portfolios add useful evidence, rather than simply adding another large piece of work.`,
    checks: {
      reading: [
        q(
          "What must each portfolio include besides revised work?",
          [
            "An early draft and an explanation",
            "Only a final exam score",
            "A parent's assessment",
          ],
          0,
          "an early draft, a revised version",
          "The portfolio documents change and the learner's decisions, not only a polished product.",
        ),
        q(
          "Why record assistance?",
          [
            "All assistance is forbidden",
            "Different support can affect fairness",
            "Only home work counts",
          ],
          1,
          "without recording that assistance would be unfair",
          "Unequal support makes unqualified comparison of final products problematic.",
        ),
        q(
          "What happens to final examinations during the pilot?",
          [
            "They determine no outcomes",
            "They are removed immediately",
            "They remain in place",
          ],
          2,
          "Final examinations will remain during the trial",
          "The school retains examinations while investigating the additional portfolio evidence.",
        ),
      ],
      listening: [
        q(
          "What does the portfolio aim to reveal?",
          [
            "Stages of development",
            "Only performance on one day",
            "Family members' writing ability",
          ],
          0,
          "every stage of a learner's development",
          "The head teacher contrasts development over time with one examination.",
        ),
        q(
          "What support do teachers request?",
          [
            "No marking criteria",
            "Time to compare and discuss samples",
            "Identical marks for all portfolios",
          ],
          1,
          "protected time to compare samples",
          "Teachers need time for shared interpretation of marking criteria.",
        ),
        q(
          "What question should the trial answer?",
          [
            "Whether all homework should stop",
            "Whether digital help is always reliable",
            "Whether portfolios add useful evidence",
          ],
          2,
          "whether portfolios add useful evidence",
          "The proposed benefit must justify adding a substantial task.",
        ),
      ],
    },
  },
  "b2-consumer-rights": {
    reading: `A customer returned a laptop after the screen failed again, two weeks after a repair. She brought the original receipt, the repair record and a copy of her earlier messages. The shop's written policy offered an inspection before a decision on replacement or refund. The assistant arranged a temporary device so that she could continue her work while the fault was investigated.

The customer requested a replacement because the repeated failure had disrupted two deadlines. The manager acknowledged the inconvenience but did not promise a particular outcome before the inspection. They agreed on a response date and put it in writing. This was progress towards resolving the complaint, although accepting a temporary laptop did not mean that the customer had accepted the repair as successful. The account describes this shop's procedure; it does not establish what every retailer must offer.`,
    listening: `Customer: The kettle stopped working after three weeks. I have the receipt and a short video showing that it will not switch on. I would prefer a replacement because I need it every day.

Assistant: We can record the fault today and inspect the kettle. Under our stated procedure, we will contact you within two working days. Please keep this reference number.

Customer: If the same model is unavailable, could we discuss a different suitable remedy? I would also like confirmation of the response date by email.

Assistant: Certainly. I will record your preference and send the date in writing. The inspection team will explain the options after checking the fault.`,
    checks: {
      reading: [
        q(
          "What did the customer bring?",
          [
            "Receipt, repair record and messages",
            "Only a new warranty request",
            "A replacement screen she installed",
          ],
          0,
          "the original receipt, the repair record",
          "She preserved documents showing the purchase, repair and earlier complaint.",
        ),
        q(
          "What did accepting the temporary device mean?",
          [
            "The original repair was accepted",
            "She could work during investigation",
            "The refund was guaranteed",
          ],
          1,
          "continue her work while the fault was investigated",
          "The temporary device addresses an immediate need without resolving the complaint.",
        ),
        q(
          "What limits the scope of the account?",
          [
            "It covers every retailer's duties",
            "It proves the inspection result",
            "It describes one shop's procedure",
          ],
          2,
          "this shop's procedure",
          "The account is a specific process rather than a universal rule.",
        ),
      ],
      listening: [
        q(
          "What remedy does the customer initially prefer?",
          ["A replacement", "A second receipt", "An indefinite inspection"],
          0,
          "I would prefer a replacement",
          "The customer states a preference while leaving alternatives open.",
        ),
        q(
          "When is contact promised?",
          [
            "At an unknown later date",
            "Within two working days",
            "Exactly three weeks later",
          ],
          1,
          "within two working days",
          "The assistant gives a response period under the shop's stated procedure.",
        ),
        q(
          "What will the assistant put in writing?",
          [
            "A guaranteed inspection result",
            "A refusal of all alternatives",
            "The preference and response date",
          ],
          2,
          "record your preference and send the date in writing",
          "Written confirmation concerns the process, not a predetermined remedy.",
        ),
      ],
    },
  },
  "b2-urban-life": {
    reading: `A town is comparing two plans for land beside its railway station. The first would provide sixty flats and retain the whole public square. The second would provide ninety flats but reduce the square by a third. Both could shorten some residents' journeys to work, although neither plan has yet explained how many flats would be affordable to people already living nearby.

The developer argues that more homes would help meet demand. Residents accept that housing is needed but question whether higher rents would force existing households to leave. The planning committee has requested independent cost estimates, details of rent conditions and a study of the square's current use. It will compare the benefits and losses before choosing a plan. The number of flats matters, but it cannot answer questions about who can live in them or which public activities might disappear.`,
    listening: `Planner: Building near the station could reduce car journeys and provide more homes. The larger proposal offers thirty additional flats compared with the smaller one.

Resident: I understand the housing need, but our square hosts the weekly market and gives children somewhere to play. If it becomes smaller, where will those activities go?

Planner: That has not been settled. We have asked the developer to show how the remaining space would work and to specify affordable rents.

Resident: Then I would prefer to compare those details before supporting either design. A station location is useful, but it will not help existing residents if they can no longer afford the area.`,
    checks: {
      reading: [
        q(
          "Which plan retains the whole square?",
          ["The sixty-flat plan", "The ninety-flat plan", "Neither plan"],
          0,
          "sixty flats and retain the whole public square",
          "The smaller housing proposal preserves all of the square.",
        ),
        q(
          "What information is still missing?",
          [
            "The station's existence",
            "The number of affordable flats",
            "Whether housing is proposed",
          ],
          1,
          "how many flats would be affordable",
          "Neither plan has specified affordability for local households.",
        ),
        q(
          "Why is the number of flats insufficient?",
          [
            "It proves everyone benefits",
            "It settles every public-space question",
            "It says little about access and lost uses",
          ],
          2,
          "who can live in them",
          "Housing totals alone do not establish affordability or the effects on public activities.",
        ),
      ],
      listening: [
        q(
          "How many additional flats does the larger plan offer?",
          ["Thirty", "Sixty", "Ninety"],
          0,
          "thirty additional flats",
          "The planner states the difference between the two proposals.",
        ),
        q(
          "What concerns the resident about the square?",
          [
            "Its distance from the railway",
            "The future of existing activities",
            "An increase in empty land",
          ],
          1,
          "where will those activities go",
          "The resident asks how the market and play space would be accommodated.",
        ),
        q(
          "What is the resident's current position?",
          [
            "Support the larger design immediately",
            "Reject any housing near stations",
            "Wait for affordability and space details",
          ],
          2,
          "compare those details before supporting either design",
          "Support is conditional on information that has not yet been supplied.",
        ),
      ],
    },
  },
  "b2-culture-review": {
    reading: `The exhibition places personal letters beside official records from the same neighbourhood. At first, the arrangement seems to offer a simple contrast between private experience and public history. Its strongest section complicates that contrast: two neighbours describe the same street event differently, while a council document leaves out the disagreement altogether. Visitors are invited to consider why each source selected particular details.

The presentation is visually effective, but the captions assume considerable knowledge of local history. Several people at the opening could follow the emotional content of the letters without understanding the decisions mentioned in the records. Longer captions would not automatically solve this problem; a short timeline might give clearer support. Despite this limitation, the exhibition makes a valuable argument for reading sources together. It offers competing perspectives rather than identifying one document as the complete truth.`,
    listening: `Reviewer: I found the film's quiet ending effective. The characters stop arguing, but the final scene does not tell us that their disagreement has been solved. We see them share a small practical task instead.

Interviewer: Some viewers have called that ending disappointing. Do you think they missed the point?

Reviewer: Not necessarily. Anyone expecting a clear resolution may find the restraint frustrating. My reading is that the shared task creates a possibility of change without guaranteeing it. The earlier scenes support that interpretation, although they also leave room for a more pessimistic view. I would recommend the film to viewers who enjoy interpreting pauses and gestures as well as dialogue.`,
    checks: {
      reading: [
        q(
          "What makes the strongest section complex?",
          [
            "Sources describe the event differently",
            "Every source agrees completely",
            "The letters contain no events",
          ],
          0,
          "two neighbours describe the same street event differently",
          "The section challenges a single account by placing conflicting descriptions together.",
        ),
        q(
          "What support might help visitors?",
          [
            "Removing all historical records",
            "A short timeline",
            "Only longer emotional letters",
          ],
          1,
          "a short timeline might give clearer support",
          "The reviewer suggests concise context instead of simply extending captions.",
        ),
        q(
          "What position does the exhibition encourage?",
          [
            "One document contains the whole truth",
            "Personal sources should be ignored",
            "Compare competing perspectives",
          ],
          2,
          "competing perspectives",
          "Its value lies in reading sources together without assuming completeness.",
        ),
      ],
      listening: [
        q(
          "What does the ending explicitly show?",
          [
            "A shared practical task",
            "A fully resolved disagreement",
            "A final explanatory speech",
          ],
          0,
          "share a small practical task",
          "The characters act together, while resolution remains unstated.",
        ),
        q(
          "How does the reviewer treat disappointed viewers?",
          [
            "As necessarily mistaken",
            "As having a different expectation",
            "As unable to understand dialogue",
          ],
          1,
          "expecting a clear resolution",
          "The reviewer allows that a preference for resolution affects the response.",
        ),
        q(
          "How certain is the reviewer's interpretation?",
          [
            "It excludes any pessimistic view",
            "It is confirmed by the director",
            "It is supported but not exclusive",
          ],
          2,
          "leave room for a more pessimistic view",
          "The reviewer argues for one reading while acknowledging another.",
        ),
      ],
    },
  },
  "b2-risk": {
    reading: `A project team depends on a single supplier for a component needed in its final testing stage. The latest delivery message says the shipment may be late, but gives no revised arrival date. The team has recorded the potential impact as serious because testing cannot begin without the component. It has not described a delay as certain or assigned a percentage without evidence.

The project lead has asked for an update by Friday and identified an alternative supplier. Ordering immediately from the alternative would reduce one risk but create extra cost and possible compatibility problems. The team therefore agreed a decision point: if the original supplier cannot confirm a workable date by Friday, the alternative will be assessed. This makes the response proportionate to the information available. The risk record will be revised when new evidence arrives, rather than treated as a permanent prediction.`,
    listening: `Project lead: We may miss the testing date if the component does not arrive next week. At present, we know that the supplier is concerned, but we do not know how likely a delay is.

Colleague: Should we order a replacement now?

Project lead: Not yet. The alternative component needs a compatibility check, and an unnecessary order would be expensive. Please obtain an updated delivery estimate by Friday while I ask the technical team to examine the alternative.

Colleague: So we are preparing a backup without saying the original delivery will fail?

Project lead: Exactly. We should separate the possible consequence from the evidence about its probability, and explain both when we update the client.`,
    checks: {
      reading: [
        q(
          "Why is the potential impact serious?",
          [
            "Testing needs the component",
            "The team has ordered twice",
            "The client cancelled the project",
          ],
          0,
          "testing cannot begin without the component",
          "The component is a dependency for the next project stage.",
        ),
        q(
          "Why not order immediately from the alternative?",
          [
            "There is no alternative supplier",
            "Cost and compatibility require checking",
            "The original delay is proven impossible",
          ],
          1,
          "extra cost and possible compatibility problems",
          "A response to one risk could create other problems.",
        ),
        q(
          "What triggers assessment of the alternative?",
          [
            "Any concerned message",
            "A fixed claim of certainty",
            "No workable date confirmed by Friday",
          ],
          2,
          "cannot confirm a workable date by Friday",
          "The agreed decision point links action to specific new information.",
        ),
      ],
      listening: [
        q(
          "What is currently unknown?",
          [
            "The likelihood of a delay",
            "Whether a component is needed",
            "Whether testing is planned",
          ],
          0,
          "we do not know how likely a delay is",
          "The team knows the possible consequence but lacks a probability estimate.",
        ),
        q(
          "What should happen before Friday?",
          [
            "An unconditional duplicate order",
            "An updated delivery estimate",
            "A claim that failure is certain",
          ],
          1,
          "an updated delivery estimate by Friday",
          "The colleague is asked to obtain information before the decision.",
        ),
        q(
          "How should the client be informed?",
          [
            "With consequences alone",
            "With invented percentages",
            "By separating consequence from probability evidence",
          ],
          2,
          "separate the possible consequence",
          "A responsible update distinguishes impact from likelihood.",
        ),
      ],
    },
  },
  "b2-collaboration": {
    reading: `After three late handovers, a small research team reviewed the route from data collection to the final report. At first, the discussion focused on who had worked hardest. Mapping the process revealed a more useful explanation: the analyst believed the coordinator would send the final file, while the coordinator expected the analyst to do so. Neither had been given clear ownership of the handover.

The team agreed that the analyst would prepare the file and the coordinator would confirm receipt before the deadline. A shared checklist now records both actions. They also introduced a short weekly conversation about blocked tasks, so that difficulties could be raised before they affected another person's work. The change does not remove individual accountability. It makes accountability specific and visible, while reducing the temptation to explain every late result as a lack of effort.`,
    listening: `Coordinator: Our last handover was late again. I thought you would send the final file after checking the numbers.

Analyst: I checked the numbers, but I believed you were combining the sections and sending the report. I should have asked instead of assuming.

Coordinator: Let us make the process explicit. You will prepare the checked file by Thursday afternoon, and I will confirm that I have received it. If either of us sees a problem, we will raise it before the deadline.

Analyst: Agreed. Could we also use the weekly meeting to identify blocked tasks? A named owner will help, but the owner must have a way to report that something is preventing progress.`,
    checks: {
      reading: [
        q(
          "What explained the missed handover?",
          [
            "Conflicting assumptions about ownership",
            "An explicit refusal to work",
            "A shortage of collected data",
          ],
          0,
          "Neither had been given clear ownership",
          "Process mapping exposed unclear responsibility rather than proving lack of effort.",
        ),
        q(
          "What does the checklist record?",
          [
            "Only hours worked",
            "Preparation and confirmed receipt",
            "Only the final deadline",
          ],
          1,
          "records both actions",
          "The handover requires preparation by one role and confirmation by another.",
        ),
        q(
          "How does the change affect accountability?",
          [
            "It removes it entirely",
            "It assigns blame without evidence",
            "It makes responsibility specific",
          ],
          2,
          "makes accountability specific and visible",
          "Clear actions and roles help people take responsibility without unsupported blame.",
        ),
      ],
      listening: [
        q(
          "What had the analyst assumed?",
          [
            "The coordinator would send the report",
            "The figures needed no checking",
            "No deadline had been set",
          ],
          0,
          "you were combining the sections and sending the report",
          "The analyst's assumption differed from the coordinator's expectation.",
        ),
        q(
          "What is the new preparation deadline?",
          [
            "Friday evening",
            "Thursday afternoon",
            "The following monthly meeting",
          ],
          1,
          "by Thursday afternoon",
          "The new arrangement names a concrete time for preparing the checked file.",
        ),
        q(
          "Why discuss blocked tasks weekly?",
          [
            "To eliminate named owners",
            "To wait until deadlines pass",
            "To reveal obstacles before they cause delays",
          ],
          2,
          "something is preventing progress",
          "An owner needs a way to raise obstacles in time for others to respond.",
        ),
      ],
    },
  },
  "b2-data-story": {
    reading: `A library report states that attendance at its evening events rose from forty people in March to fifty in April. That is ten additional attendees, or a twenty-five per cent increase from the March figure. The chart begins at zero, making the change visible without exaggerating its size. A footnote explains that the April programme included an extra event.

The organisers also moved the start time and advertised through a new community newsletter. Since several things changed together, the report does not claim that the new start time caused the increase. It recommends recording attendance per event, repeat visits and reasons for attending during the next period. These measures would help distinguish a larger programme from greater interest in each event. The initial figures are encouraging, but they do not by themselves identify the most effective change.`,
    listening: `Organiser: Attendance increased from forty to fifty after we changed the timetable. I would like to tell the committee that the later start time was a success.

Analyst: The increase is real, but the cause is not settled. We also added an event and placed an advert in the newsletter. Those changes happened in the same month.

Organiser: What should we say instead?

Analyst: Report the ten additional attendees and explain the other changes. Then compare attendance per event over a longer period and ask visitors why they came. We should keep the encouraging result while being careful about what it can demonstrate. A correlation gives us a question to investigate, not an answer about cause.`,
    checks: {
      reading: [
        q(
          "What percentage increase is reported?",
          ["Twenty-five per cent", "Ten per cent", "Fifty per cent"],
          0,
          "a twenty-five per cent increase",
          "Ten additional attendees are twenty-five per cent of the original forty.",
        ),
        q(
          "Why compare attendance per event?",
          [
            "To hide total attendance",
            "April included an extra event",
            "March figures are unavailable",
          ],
          1,
          "the April programme included an extra event",
          "Per-event counts help distinguish more events from increased interest in each.",
        ),
        q(
          "What do the figures leave unresolved?",
          [
            "Whether attendance rose",
            "Whether a report exists",
            "Which change caused the rise",
          ],
          2,
          "do not by themselves identify the most effective change",
          "Several simultaneous changes prevent attribution to a single cause.",
        ),
      ],
      listening: [
        q(
          "What happened alongside the timetable change?",
          [
            "An extra event and newsletter advert",
            "A complete cancellation",
            "A decrease to forty attendees",
          ],
          0,
          "added an event and placed an advert",
          "The analyst identifies other changes that could have affected attendance.",
        ),
        q(
          "What does the analyst recommend reporting now?",
          [
            "A proven timetable effect",
            "The increase with contextual changes",
            "No attendance figures",
          ],
          1,
          "Report the ten additional attendees",
          "The result can be reported accurately without claiming its cause is known.",
        ),
        q(
          "How does the analyst describe correlation?",
          [
            "As proof of causation",
            "As an invalid observation",
            "As a question for investigation",
          ],
          2,
          "a question to investigate",
          "The observed association motivates further checks rather than settling causation.",
        ),
      ],
    },
  },
};
