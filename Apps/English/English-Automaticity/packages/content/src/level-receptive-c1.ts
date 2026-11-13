import {
  groundedQuestion as q,
  type LevelReceptiveMaterial,
} from "./level-receptive-types";

/** متن‌های تألیفی با شاهد قابل‌ردیابی؛ دامنه و عدم‌قطعیت بخشی از سؤال‌اند. */
export const c1Receptive: Readonly<Record<string, LevelReceptiveMaterial>> = {
  "c1-research-synthesis": {
    reading: `A review compared three studies of flexible working and employee wellbeing. All three found an association between greater control over working hours and higher reported satisfaction. However, the studies differed in how participants entered the programmes. In two, staff volunteered; in the third, departments introduced flexibility at different times for administrative reasons. Treating these designs as equivalent would conceal important differences in what can be inferred.

The strongest claim supported across the studies is that flexibility and satisfaction were related in the groups observed. The review cannot establish that flexibility alone caused the difference. Volunteers may already have had supportive managers, and departmental changes may have coincided with other improvements. Nor does agreement between studies automatically remove a bias they might share.

The authors recommend replication with clearer baseline measures and a comparison group. They also suggest reporting outcomes for staff whose roles allow little flexibility, rather than allowing a favourable overall average to hide unequal benefits. Their conclusion is cautiously positive: the findings justify further investigation and a bounded pilot, while leaving causal explanations and wider applicability open.`,
    listening: `Researcher: The three papers point in the same direction, but I would not combine their results without describing their different designs. Two recruited volunteers, whereas the third followed departments whose policies changed at different times.

Colleague: If all three report greater satisfaction, is that not a robust conclusion?

Researcher: It is evidence of a repeated association. It is not yet a clean estimate of what flexibility itself causes. The volunteers might have more supportive managers, and the departments might have changed other things at the same time.

Colleague: So what should our recommendation be?

Researcher: Try a limited programme with baseline measures and a meaningful comparison. Report benefits and difficulties separately for different roles. I would preserve the encouraging pattern while explaining why neither repetition nor a large combined sample can, by itself, settle the causal question.`,
    checks: {
      reading: [
        q(
          "How did recruitment differ across the studies?",
          [
            "Two used volunteers; one followed departmental changes",
            "All randomly assigned individual staff",
            "All recruited only dissatisfied managers",
          ],
          0,
          "In two, staff volunteered",
          "The designs differ in how staff entered flexible-working arrangements.",
        ),
        q(
          "Why can agreement fail to remove uncertainty?",
          [
            "Any agreement proves a shared cause",
            "Studies may share the same bias",
            "Repeated findings contain no information",
          ],
          1,
          "a bias they might share",
          "Consistent results do not eliminate a limitation common to every design.",
        ),
        q(
          "What stance does the conclusion support?",
          [
            "Universal implementation without review",
            "Rejection of any further investigation",
            "A bounded pilot with open causal questions",
          ],
          2,
          "further investigation and a bounded pilot",
          "The review is encouraging but restricts both its causal and population claims.",
        ),
      ],
      listening: [
        q(
          "What distinction does the researcher insist on?",
          [
            "Association versus a causal estimate",
            "Staff versus all human beings",
            "Satisfaction versus any measurable outcome",
          ],
          0,
          "a repeated association",
          "The repeated pattern is distinguished from estimating the effect of flexibility itself.",
        ),
        q(
          "Why mention supportive managers?",
          [
            "To prove managers caused everything",
            "To identify a possible alternative explanation",
            "To exclude all volunteers automatically",
          ],
          1,
          "might have more supportive managers",
          "Supportive management could be related to both participation and satisfaction.",
        ),
        q(
          "What reporting choice does the researcher recommend?",
          [
            "Only a combined satisfaction average",
            "Only the largest department's outcome",
            "Separate findings for different roles",
          ],
          2,
          "separately for different roles",
          "Separate reporting can reveal benefits or difficulties hidden by an overall result.",
        ),
      ],
    },
  },
  "c1-leadership-decision": {
    reading: `The director of a community advice service had to choose between opening a new branch immediately and strengthening the existing telephone service. Demand had increased, and several neighbourhood groups had argued that a physical office would make support more accessible. Yet the organisation could recruit only two additional advisers that year. Opening a branch would therefore leave the telephone team with its present staffing, despite increasingly long waits.

In her decision note, the director selected a six-month expansion of telephone hours, accompanied by a weekly appointment service in a borrowed community room. She acknowledged that this arrangement would not fully meet the need for a permanent local office. Her justification was that it could reduce current waiting times while gathering evidence about the location and timing of demand.

The note distinguished a resource constraint from a judgement about whose needs mattered. It set a review date and named the information required for reconsideration: waiting times, unmet appointment requests and access difficulties reported by people unable to use the phone. The decision was presented as a revisable allocation under constraints, rather than proof that the rejected option lacked value.`,
    listening: `Director: I am recommending longer telephone hours for six months, with a weekly appointment session in the community room. This is not the permanent branch that some residents requested, and I want to make that limitation explicit.

Trustee: Are we prioritising convenience for the organisation over people who cannot use the phone?

Director: That is a legitimate concern. We can recruit only two advisers this year. A full branch would use both, leaving the current waiting times unchanged. The appointment session gives us a limited face-to-face route while we record requests we cannot meet.

Trustee: What would lead you to reconsider?

Director: Evidence of persistent access barriers, unmet appointments and the distribution of demand. We will publish those findings at the review. The constraint explains the trade-off; it does not make the loss to some residents disappear.`,
    checks: {
      reading: [
        q(
          "What resource constraint shapes the decision?",
          [
            "Only two additional advisers can be recruited",
            "No community rooms exist",
            "Telephone demand has disappeared",
          ],
          0,
          "only two additional advisers that year",
          "The staffing limit creates a trade-off between expanding different services.",
        ),
        q(
          "Why collect unmet appointment requests?",
          [
            "To prove every resident prefers phones",
            "To assess needs the temporary arrangement misses",
            "To avoid reconsidering the choice",
          ],
          1,
          "unmet appointment requests",
          "Unmet requests help identify limits of the chosen access route.",
        ),
        q(
          "How is the rejected branch option characterised?",
          [
            "As worthless in principle",
            "As already delivered in full",
            "As valuable but currently constrained",
          ],
          2,
          "rather than proof that the rejected option lacked value",
          "The director distinguishes a temporary allocation from a judgement about the option's worth.",
        ),
      ],
      listening: [
        q(
          "What temporary face-to-face route is proposed?",
          [
            "A weekly community-room session",
            "A permanent fully staffed branch",
            "Daily home visits to everyone",
          ],
          0,
          "a weekly appointment session",
          "The recommendation includes limited appointments alongside telephone expansion.",
        ),
        q(
          "How does the director respond to the trustee's challenge?",
          [
            "By denying any access problem",
            "By acknowledging a legitimate concern",
            "By claiming all residents use phones",
          ],
          1,
          "That is a legitimate concern",
          "The response recognises the concern while explaining the staffing trade-off.",
        ),
        q(
          "What does the final remark imply?",
          [
            "A constraint cancels every disadvantage",
            "The decision cannot be revised",
            "A justified trade-off can still impose losses",
          ],
          2,
          "does not make the loss to some residents disappear",
          "Explaining a choice does not erase its uneven consequences.",
        ),
      ],
    },
  },
  "c1-public-debate": {
    reading: `An opinion column argued that automated systems should be removed from public-service decisions because some applicants had received unexplained refusals. Its central concern was legitimate: people affected by a decision need a meaningful explanation and a way to challenge an error. However, the argument moved from evidence about one poorly governed system to a conclusion about every automated tool, without distinguishing their functions.

A response separated systems that make final eligibility decisions from tools that help staff check whether documents are missing. A checklist can still be badly designed, but its risks and appropriate safeguards need not be identical to those of a system deciding access to housing. The response offered this distinction as a counterexample to the column's universal claim, rather than a defence of the system that had failed.

The writer conceded that human involvement is not sufficient protection if staff merely accept a machine's recommendation. She proposed testing explanation quality, appeal routes and staff authority to override errors. Her position was conditional: a tool should remain only if its particular purpose, risks and accountability can be justified. The disagreement concerned the scope of the conclusion, not whether unexplained refusals matter.`,
    listening: `Chair: The proposal says that because one automated eligibility system produced unexplained refusals, all automated tools should be removed. How would you respond without dismissing the harm?

Speaker: I would start by agreeing that an affected person deserves an explanation and an effective appeal. Then I would ask whether the conclusion treats different functions as if they were the same. Checking that a form contains a signature is not identical to deciding whether someone receives housing.

Chair: Would adding a human reviewer solve the problem?

Speaker: Only if that reviewer can understand and challenge the result. A person who automatically approves a recommendation provides little protection. I am not arguing for keeping the failed system. I am arguing for assessing each use against its risks, and for withdrawing any use whose safeguards cannot be demonstrated.`,
    checks: {
      reading: [
        q(
          "What concern does the response accept?",
          [
            "People need explanations and appeal routes",
            "All automated functions are identical",
            "A failed system must stay in use",
          ],
          0,
          "a meaningful explanation and a way to challenge an error",
          "The response preserves the underlying concern about accountability.",
        ),
        q(
          "What does the checklist example challenge?",
          [
            "The existence of the reported harm",
            "The universal scope of the conclusion",
            "The value of any missing document",
          ],
          1,
          "a counterexample to the column's universal claim",
          "Different functions undermine an inference that all tools require the same response.",
        ),
        q(
          "What condition governs the writer's support?",
          [
            "The presence of any staff member",
            "The age of the technology",
            "A justified purpose, risk and accountability",
          ],
          2,
          "purpose, risks and accountability can be justified",
          "Support depends on safeguards for a specific use rather than a general endorsement.",
        ),
      ],
      listening: [
        q(
          "How would the speaker begin the response?",
          [
            "By recognising explanation and appeal needs",
            "By denying that harm occurred",
            "By claiming the system is infallible",
          ],
          0,
          "start by agreeing",
          "The speaker first acknowledges the legitimate concern.",
        ),
        q(
          "When can a human reviewer help?",
          [
            "Whenever a person appears in the process",
            "When able to understand and challenge results",
            "Only when accepting every recommendation",
          ],
          1,
          "understand and challenge the result",
          "Human presence matters only if it includes meaningful authority and understanding.",
        ),
        q(
          "What is the speaker's final position?",
          [
            "Keep the failed system unconditionally",
            "Remove only paper forms",
            "Withdraw uses without demonstrable safeguards",
          ],
          2,
          "withdrawing any use whose safeguards cannot be demonstrated",
          "The proposed assessment can lead to withdrawal as well as conditional retention.",
        ),
      ],
    },
  },
  "c1-register": {
    reading: `A museum had to announce that its reading room would close for repairs from 4 to 18 May. The operational facts were settled, but the communication team needed two versions: an email to regular researchers and a notice for first-time visitors. The researchers needed details about requesting material in advance; visitors needed a clear account of which services remained available.

The first draft described the closure as a temporary enhancement of the visitor experience. Although intended to sound positive, that phrase concealed the immediate loss of access and made the notice harder to understand. The editor replaced it with a direct statement of dates and purpose, followed by practical alternatives. The researchers' email retained a more formal register and included the request procedure, while the public notice used shorter sentences.

Both versions stated that reopening was planned for 19 May, subject to the final safety check. Removing that qualification from the shorter notice would have changed the commitment, not merely simplified the language. The team therefore treated accessibility and precision as joint requirements. Adapting to an audience meant selecting relevant detail and appropriate tone while preserving the same operational facts and uncertainty.`,
    listening: `Editor: Our public notice needs to say plainly that the reading room closes from 4 to 18 May. Calling it an enhancement may sound diplomatic, but it hides what visitors need to know.

Colleague: The researchers' email is much longer. Can we remove all the qualifications from the short notice?

Editor: We can remove the detailed material-request procedure because it is not relevant to every visitor. We must retain the reopening condition: 19 May is planned, subject to the safety check. Otherwise the short version promises something the longer version does not.

Colleague: So the distinction is between unnecessary detail and information that changes the meaning?

Editor: Exactly. Shorter sentences and a direct tone can improve accessibility without increasing certainty. Both audiences should understand the closure, their alternatives and what remains conditional.`,
    checks: {
      reading: [
        q(
          "What differed between the audiences' needs?",
          [
            "Researchers needed the material-request procedure",
            "Visitors required no closure dates",
            "Researchers were promised different reopening dates",
          ],
          0,
          "requesting material in advance",
          "Audience adaptation concerned relevant practical detail, not different facts.",
        ),
        q(
          "Why was the positive phrase removed?",
          [
            "It was grammatically impossible",
            "It concealed the immediate loss of access",
            "It gave too many repair dates",
          ],
          1,
          "concealed the immediate loss of access",
          "An apparently diplomatic label reduced clarity about the actual closure.",
        ),
        q(
          "Why retain the safety qualification?",
          [
            "Every notice must be equally long",
            "It is only decorative formality",
            "Removing it changes the commitment",
          ],
          2,
          "changed the commitment",
          "The qualification limits certainty and therefore belongs in both registers.",
        ),
      ],
      listening: [
        q(
          "What can be removed from the general notice?",
          [
            "The detailed request procedure",
            "The closure dates",
            "The conditional reopening information",
          ],
          0,
          "remove the detailed material-request procedure",
          "That procedure is not relevant to all visitors, unlike the main closure facts.",
        ),
        q(
          "What would omitting the safety condition do?",
          [
            "Only shorten the sentence",
            "Create a stronger promise",
            "Correct an incorrect date",
          ],
          1,
          "promises something the longer version does not",
          "Without the condition, the short notice communicates greater certainty.",
        ),
        q(
          "What principle guides accessible rewriting?",
          [
            "Hide inconvenient operational facts",
            "Replace uncertainty with confidence",
            "Simplify expression while preserving meaning",
          ],
          2,
          "without increasing certainty",
          "Accessibility should not change the evidence or the degree of commitment.",
        ),
      ],
    },
  },
  "c1-policy-brief": {
    reading: `A policy brief examines whether a town should introduce reduced-price evening bus tickets for workers leaving late shifts. The transport department's model predicts increased use, but its estimate assumes that existing routes already serve the workplaces concerned. Interviews with hospital and warehouse staff suggest that this assumption does not hold in every district. A lower fare would not help someone whose last bus leaves before the shift ends.

The brief recommends a limited pilot combining a fare reduction with two timetable adjustments. It proposes separate criteria for uptake, additional access and cost per useful journey. Counting all discounted tickets as new travel would overstate the benefit, since some buyers would otherwise have paid the ordinary fare. The evaluation should therefore ask what travellers would have done without the offer.

Several stakeholders favour different measures: the operator emphasises ticket sales, workers emphasise getting home, and the council must consider the budget. The brief does not collapse these into one success figure. It asks decision-makers to state which trade-offs they accept, and warns that the pilot's findings should not be extended to districts with substantially different routes without further evidence.`,
    listening: `Adviser: The fare model is useful, but it assumes that a suitable bus is already available after the late shift. Some interviewees said that their final bus leaves before they finish work.

Councillor: Would you therefore reject the ticket proposal?

Adviser: No. I would combine a limited discount with two timetable changes and evaluate them separately where possible. We should record sales, but also ask whether the offer made a journey possible or merely made an existing journey cheaper.

Councillor: The operator wants one clear measure of success.

Adviser: A single total could hide the trade-off. More discounted sales might mean useful new access, or revenue lost on journeys people already made. We need criteria tied to the policy's purpose, a budget limit and a clear account of which districts the findings can reasonably represent.`,
    checks: {
      reading: [
        q(
          "What assumption does the model make?",
          [
            "Existing routes already serve the relevant workplaces",
            "All workers finish before evening",
            "Discounted tickets cannot affect demand",
          ],
          0,
          "existing routes already serve the workplaces concerned",
          "The model relies on route suitability that interviews call into question.",
        ),
        q(
          "Why ask about travel without the offer?",
          [
            "To prevent any ticket purchases",
            "To distinguish new access from cheaper existing journeys",
            "To replace every budget calculation",
          ],
          1,
          "what travellers would have done without the offer",
          "The comparison helps avoid treating every discounted ticket as additional travel.",
        ),
        q(
          "What is the brief's position on one success figure?",
          [
            "It resolves all stakeholder priorities",
            "It is required regardless of purpose",
            "It may conceal distinct goals and trade-offs",
          ],
          2,
          "does not collapse these into one success figure",
          "Separate criteria keep access, sales and budget priorities visible.",
        ),
      ],
      listening: [
        q(
          "What problem do some interviewees report?",
          [
            "The last bus leaves before their shift ends",
            "Tickets have no stated price",
            "Every route serves the hospital",
          ],
          0,
          "before they finish work",
          "A fare reduction alone cannot solve the absence of a usable departure.",
        ),
        q(
          "What should be distinguished in evaluation?",
          [
            "Only morning and evening sales",
            "Newly possible versus merely cheaper journeys",
            "All workers versus every visitor",
          ],
          1,
          "made a journey possible or merely made an existing journey cheaper",
          "The adviser links measurement to additional access rather than sales alone.",
        ),
        q(
          "How broad should the conclusion be?",
          [
            "Automatically national",
            "Independent of district characteristics",
            "Limited to districts reasonably represented",
          ],
          2,
          "which districts the findings can reasonably represent",
          "The adviser asks for an explicit boundary to generalisation.",
        ),
      ],
    },
  },
  "c1-research-critique": {
    reading: `A study reported that participants using a new vocabulary app improved more than those using printed exercises. The headline described the app as the cause of the improvement. The methods section, however, states that participants chose their own group. App users were also more likely to report daily independent study before the trial began. This baseline difference provides an alternative explanation for at least part of the final gap.

There was a second difficulty: a third of the printed-exercise group did not complete the final assessment. Their reasons were not recorded. Analysing only those who remained may distort the comparison if leaving was related to difficulty or progress. The app group's higher completion rate is worth investigating, but it does not tell us how absent participants would have performed.

A replication should define the main outcome in advance, use comparable assessment tasks and explain how missing results will be handled. Random allocation would strengthen a causal comparison, although it would not remove every concern about measurement or generalisation. The critique therefore challenges the strength of the headline, while recognising that the observed improvement and completion patterns are legitimate findings requiring a more careful explanation.`,
    listening: `Reviewer: The paper's headline makes a causal claim, but the participants selected their own study group. Those choosing the app already reported more independent practice at the start.

Researcher: Could we correct that by comparing only participants with similar starting scores?

Reviewer: That would address one measured difference, not every reason people chose a group. Motivation or support may still differ. We should also examine the missing assessments: one third of the printed-exercise group did not complete the final test.

Researcher: Then should we discard the result?

Reviewer: No. Report the observed difference and the completion rates, but qualify the explanation. A replication with a specified outcome, a stronger comparison design and a plan for missing data would help us judge whether the app itself contributes to improvement.`,
    checks: {
      reading: [
        q(
          "What baseline difference complicates the comparison?",
          [
            "App users reported more prior independent study",
            "Print users had no initial assessment",
            "Every participant had identical habits",
          ],
          0,
          "daily independent study before the trial began",
          "A pre-existing practice difference may explain part of the final performance gap.",
        ),
        q(
          "Why does non-completion matter?",
          [
            "Missing scores equal zero by definition",
            "Leaving may relate to difficulty or progress",
            "Only app results can be measured",
          ],
          1,
          "leaving was related to difficulty or progress",
          "An analysis of completers can be biased if missingness is related to outcomes.",
        ),
        q(
          "What does the critique reject?",
          [
            "The existence of every observed improvement",
            "The need for comparable tasks",
            "The headline's strong causal interpretation",
          ],
          2,
          "challenges the strength of the headline",
          "The critique preserves findings while restricting what they establish about cause.",
        ),
      ],
      listening: [
        q(
          "How were the study groups formed?",
          [
            "Participants selected them",
            "Every person was randomly assigned",
            "Only teachers chose them",
          ],
          0,
          "participants selected their own study group",
          "Self-selection leaves potential differences beyond the app itself.",
        ),
        q(
          "What would matching starting scores fail to settle?",
          [
            "Whether scores were measured",
            "Unmeasured reasons for choosing a group",
            "Every visible baseline difference",
          ],
          1,
          "not every reason people chose a group",
          "Measured similarity does not eliminate unmeasured selection differences.",
        ),
        q(
          "What does the reviewer recommend now?",
          [
            "Discard every reported number",
            "Declare the app's causal effect proven",
            "Report findings with qualified explanations",
          ],
          2,
          "qualify the explanation",
          "The reviewer supports transparent reporting and a stronger replication.",
        ),
      ],
    },
  },
  "c1-conflict": {
    reading: `A product team and a support team disagreed about the release date for a new booking system. Product staff feared losing a promised launch slot; support staff feared being held responsible for problems they had not been trained to handle. In the first meeting, each side interpreted the other's position as a lack of cooperation. The mediator asked them to separate their preferred solution from the concern it was intended to protect.

Both teams wanted a reliable launch, but reliability meant different things in their daily work. The mediator proposed a smaller initial release to a named group of customers, with training completed beforehand and a clear route for urgent problems. This retained a limited launch date while avoiding an unsupported promise of readiness for every customer.

The agreement named responsibilities, escalation conditions and a review point after the first week. It did not require the teams to agree that their earlier accusations had been fair. Instead, it gave them observable actions through which trust might be rebuilt. Calling the outcome a compromise would be incomplete without explaining which underlying concerns had been addressed and which risks remained.`,
    listening: `Mediator: I hear a deadline on one side and a training requirement on the other. Before choosing a date, can we explain what each condition protects?

Product lead: We committed to a launch window, and another project will take the slot if we miss it.

Support lead: My team will receive the calls. We need enough training to recognise urgent faults and know who can resolve them. I am not asking to postpone indefinitely.

Mediator: Could we start with a limited customer group after the training session, then review the first week's incidents before expanding?

Product lead: I could support that if the group and review date are explicit.

Support lead: And if someone is responsible for urgent technical escalation. A smaller launch helps only if it changes the support risk rather than simply changing the announcement.`,
    checks: {
      reading: [
        q(
          "What did the mediator initially separate?",
          [
            "Preferred solutions from underlying concerns",
            "Every employee from their team",
            "All deadlines from all responsibility",
          ],
          0,
          "preferred solution from the concern",
          "The mediation reframed positions in terms of what each side needed to protect.",
        ),
        q(
          "Why limit the first customer group?",
          [
            "To claim universal readiness immediately",
            "To retain a launch while reducing unsupported scope",
            "To remove the need for training",
          ],
          1,
          "a limited launch date",
          "The smaller release meets part of the deadline concern without claiming full readiness.",
        ),
        q(
          "What does the agreement leave open?",
          [
            "Whether responsibilities exist",
            "Whether the launch has any review point",
            "Whether every accusation was fair",
          ],
          2,
          "did not require the teams to agree",
          "The practical agreement does not settle their earlier interpretations of each other.",
        ),
      ],
      listening: [
        q(
          "What does the support lead need training for?",
          [
            "Recognising faults and locating help",
            "Writing the launch advertisement",
            "Replacing the product team entirely",
          ],
          0,
          "recognise urgent faults",
          "The support concern is operational readiness for problems customers may report.",
        ),
        q(
          "What condition does the product lead add?",
          [
            "No customer group should be named",
            "Explicit group and review date",
            "An indefinite postponement",
          ],
          1,
          "the group and review date are explicit",
          "The product lead accepts a bounded release with clear scope and timing.",
        ),
        q(
          "When would a smaller launch fail to help?",
          [
            "When it includes technical escalation",
            "When it follows training",
            "When it only changes the announcement",
          ],
          2,
          "simply changing the announcement",
          "The support lead wants a real reduction in risk, not merely different wording.",
        ),
      ],
    },
  },
  "c1-ethics-case": {
    reading: `A transport company considered using wearable sensors to detect fatigue among night-shift staff. The safety team argued that early warnings could prevent accidents, while employee representatives questioned who would see the readings and whether they might later be used in disciplinary decisions. A proposal described participation as voluntary, but supervisors would distribute the devices and record who declined. This made the practical freedom to refuse uncertain.

The ethics panel did not treat safety and autonomy as concerns that could be resolved by choosing only one. It requested evidence that the system could identify the relevant risk, a less intrusive alternative where possible and a clear separation between safety support and employment decisions. It also asked why individual readings needed to be retained after the immediate safety check.

The revised pilot minimised retained data and allowed staff to enrol privately through an independent contact. Its approval remained conditional on a review of false alerts, missed risks and employees' experience of refusing. Consent on a form was considered necessary but insufficient: the surrounding power relationship could still affect whether participation was meaningfully voluntary.`,
    listening: `Safety lead: A fatigue warning could help prevent an accident. I do not want privacy concerns to mean that we ignore a serious safety risk.

Employee representative: Nor do I. My concern is whether refusing a sensor will be treated as refusing to work safely. If a supervisor knows every person who declines, the word voluntary may offer little reassurance.

Chair: We need to examine both the effectiveness of the warning and the conditions of participation. Can enrolment take place through an independent contact, with only the data needed for the immediate safety purpose?

Safety lead: That seems possible, provided urgent warnings still reach the relevant worker.

Chair: Then the pilot should test that arrangement and record false alerts and missed risks. We should not assume that a signed consent form settles either the ethical issue or the reliability of the technology.`,
    checks: {
      reading: [
        q(
          "What weakens the initial voluntary-participation claim?",
          [
            "Supervisors record who declines",
            "Workers enrol privately",
            "No individual data are collected",
          ],
          0,
          "record who declined",
          "Refusal may feel risky when supervisors can identify people who decline.",
        ),
        q(
          "Why question retention after the safety check?",
          [
            "To deny any safety purpose",
            "To assess whether data storage is necessary",
            "To require permanent individual profiles",
          ],
          1,
          "why individual readings needed to be retained",
          "The panel asks whether continued retention is proportionate to the stated purpose.",
        ),
        q(
          "What is the panel's view of signed consent?",
          [
            "It guarantees voluntary choice",
            "It is unnecessary in every case",
            "It matters but does not settle power concerns",
          ],
          2,
          "necessary but insufficient",
          "Formal consent does not remove the effect of employment power relationships.",
        ),
      ],
      listening: [
        q(
          "What concern do both speakers acknowledge?",
          [
            "The seriousness of safety risk",
            "The absence of any privacy issue",
            "The certainty of sensor accuracy",
          ],
          0,
          "Nor do I. My concern",
          "The representative agrees that safety should not be ignored while questioning participation conditions.",
        ),
        q(
          "What arrangement does the chair suggest?",
          [
            "Public lists of all refusals",
            "Independent enrolment and limited data",
            "Automatic disciplinary use",
          ],
          1,
          "through an independent contact",
          "Independent enrolment and data limits address the participation concern.",
        ),
        q(
          "What must the pilot evaluate besides consent?",
          [
            "Only whether forms were signed",
            "Only the number of devices issued",
            "False alerts and missed risks",
          ],
          2,
          "false alerts and missed risks",
          "Approval requires evidence about system reliability as well as participation.",
        ),
      ],
    },
  },
  "c1-public-talk": {
    reading: `A scientist preparing a public talk described a forecasting model as a map. The analogy was useful because a map selects features for a purpose: a walking map and a railway map can represent the same place differently without either attempting to reproduce every detail. In the same way, a model can be helpful while leaving out processes that are irrelevant to its intended question.

During rehearsal, however, a colleague noticed that the speaker used the analogy to imply that the forecast showed a fixed route to the future. That implication went beyond the comparison. Unlike a printed railway line, a forecast depends on uncertain inputs and assumptions that may change. The revised talk therefore introduced a range of possible outcomes and explained which assumptions mattered most to that range.

The scientist kept the map image but explicitly marked its limit. Audience members were invited to ask what question the model addressed and what it could not establish. Making the explanation accessible did not require removing uncertainty. It required giving listeners a way to understand why uncertainty remained and how it affected a practical decision.`,
    listening: `Speaker: Think of the model as a map. It highlights features that matter for a particular journey and leaves out details that would make that journey harder to understand.

Audience member: Does that mean your forecast shows the route we will actually follow?

Speaker: That is where the analogy stops being helpful. The forecast depends on assumptions about future behaviour, so we show a range rather than a fixed destination. If those assumptions change, the range can change too.

Audience member: Should we avoid using it for a decision, then?

Speaker: Not necessarily. We can ask whether the decision still makes sense across several plausible outcomes. The model helps us explore that question. It does not remove the need to judge which risks we are prepared to accept or to revise the decision when better information becomes available.`,
    checks: {
      reading: [
        q(
          "What does the map analogy initially explain?",
          [
            "Purposeful selection of relevant features",
            "A guaranteed future route",
            "The removal of every assumption",
          ],
          0,
          "selects features for a purpose",
          "A model can omit detail while remaining useful for a particular question.",
        ),
        q(
          "Why was the rehearsal version revised?",
          [
            "The audience already knew every input",
            "It implied a fixed future route",
            "Maps cannot describe any place",
          ],
          1,
          "a fixed route to the future",
          "The fixed-route implication misrepresented forecast uncertainty.",
        ),
        q(
          "What does accessibility require here?",
          [
            "Suppressing all uncertainty",
            "Presenting one certain prediction",
            "Explaining uncertainty and its consequences",
          ],
          2,
          "why uncertainty remained",
          "The revised explanation helps listeners understand rather than conceals uncertainty.",
        ),
      ],
      listening: [
        q(
          "Where does the speaker limit the analogy?",
          [
            "At the suggestion of a fixed route",
            "At the existence of a map",
            "At the need to select information",
          ],
          0,
          "the analogy stops being helpful",
          "The analogy is limited when a listener interprets the forecast as a fixed route.",
        ),
        q(
          "What could change the forecast range?",
          [
            "The mere existence of a chart",
            "Changes in assumptions",
            "Any question from the audience",
          ],
          1,
          "If those assumptions change",
          "The forecast is conditional on inputs and behavioural assumptions.",
        ),
        q(
          "How can an uncertain model still inform action?",
          [
            "By guaranteeing the preferred outcome",
            "By replacing every value judgement",
            "By testing decisions across plausible outcomes",
          ],
          2,
          "across several plausible outcomes",
          "Exploring several outcomes supports judgement without eliminating risk or revision.",
        ),
      ],
    },
  },
  "c1-literary-view": {
    reading: `In the story's opening scene, the narrator describes a closed door as proof that a neighbour wants no contact. Later, the same door appears in a memory of a family celebration, when it was closed to keep music from waking a child. The repeated image therefore carries more than one possible meaning. A reviewer who treats it only as a symbol of exclusion must explain why the later context complicates that interpretation.

Another reading focuses on the narrator's changing confidence. Early descriptions state what the neighbour intends; later passages distinguish what the narrator saw from what was assumed. The shift may suggest growing awareness of the limits of interpretation. It does not establish that every early judgement was false, nor does it tell us the neighbour's private thoughts directly.

The final paragraph returns to the doorway without showing whether anyone opens it. This ending supports tension between a desire for connection and a desire for privacy. A persuasive interpretation should trace the motif across its contexts and consider a counterreading. Naming a symbol is a starting point for analysis, rather than a substitute for attending to how the text changes its significance.`,
    listening: `Critic: The closed door can suggest exclusion, but I am uneasy about treating that as its single meaning. In the remembered celebration, the door protects a sleeping child rather than keeping a neighbour away.

Interviewer: Does that later scene prove the narrator's opening judgement was wrong?

Critic: It shows that the image can carry another meaning. More importantly, the narrator's language becomes less certain. The later account separates observation from assumption, which may invite us to reconsider the earlier confidence.

Interviewer: And what about the final doorway?

Critic: We never see it open or close. I read that as leaving connection and privacy in tension, although a reader could place greater emphasis on isolation. Either interpretation needs to explain the earlier scenes; the final image cannot simply be detached from the rest of the narrative.`,
    checks: {
      reading: [
        q(
          "What function does the door have in the celebration?",
          [
            "Keeping music from waking a child",
            "Proving the neighbour dislikes everyone",
            "Ending all contact permanently",
          ],
          0,
          "keep music from waking a child",
          "The remembered context gives the repeated image a different practical meaning.",
        ),
        q(
          "What changes in the narrator's language?",
          [
            "Every judgement becomes proven false",
            "Observation becomes distinct from assumption",
            "Private thoughts become directly known",
          ],
          1,
          "what the narrator saw from what was assumed",
          "The shift qualifies earlier confidence without resolving every judgement.",
        ),
        q(
          "What should a persuasive interpretation do?",
          [
            "Choose one label without context",
            "Ignore alternative readings",
            "Trace contexts and address a counterreading",
          ],
          2,
          "consider a counterreading",
          "Analysis must explain changing uses of the motif and competing interpretations.",
        ),
      ],
      listening: [
        q(
          "Why does the critic resist a single meaning?",
          [
            "The celebration gives the door another role",
            "The door appears only once",
            "The narrator explains every intention",
          ],
          0,
          "protects a sleeping child",
          "The later context complicates an exclusively exclusion-based reading.",
        ),
        q(
          "What does the later scene establish?",
          [
            "All initial events were invented",
            "The image can carry another meaning",
            "The neighbour's intention is certain",
          ],
          1,
          "the image can carry another meaning",
          "An alternative meaning does not by itself prove the opening judgement false.",
        ),
        q(
          "What must either final interpretation explain?",
          [
            "Only the final isolated image",
            "The critic's personal biography",
            "The earlier narrative scenes",
          ],
          2,
          "explain the earlier scenes",
          "A reading of the ending needs to account for the motif's development.",
        ),
      ],
    },
  },
  "c1-strategy": {
    reading: `A small manufacturer proposed opening a second production site because demand had risen for three consecutive quarters. The forecast treated the increase as a stable trend. During review, an analyst found that one customer accounted for most of the additional orders and that its contract would be reconsidered before the new site opened. The proposed investment therefore depended on an assumption that the headline growth figure did not make visible.

The revised strategy divides expansion into stages. The first stage improves capacity at the existing site; the second requires a renewed contract or sufficient orders from other customers. This does not eliminate risk, and delaying the second site could mean losing some future opportunities. It does, however, make the decision responsive to evidence rather than committing the whole budget at once.

The board also requested a lower-demand scenario and an explicit contingency for unused capacity. It would judge the plan by whether the organisation could withstand plausible adverse conditions, not simply whether the preferred forecast looked attractive. A resilient strategy was understood as one with credible options under uncertainty, rather than a prediction that no disruption would occur.`,
    listening: `Analyst: The demand forecast assumes that the recent rise will continue, but most of the additional orders came from one customer. Its contract will be reviewed before the second site opens.

Director: We could still lose opportunities if we wait. Are you recommending that we abandon expansion?

Analyst: I am recommending stages, not abandonment. Increase capacity at the existing site first. Make the second commitment conditional on a renewed contract or enough demand from other customers. We should also test what happens if orders fall.

Director: That could make the plan less impressive to investors.

Analyst: Perhaps, but a convincing strategy should explain dependencies and contingencies. The question is not only whether growth is possible. It is whether we can absorb a plausible setback without sacrificing the services and commitments we already have.`,
    checks: {
      reading: [
        q(
          "What hidden dependency did the review identify?",
          [
            "Most extra orders came from one customer",
            "Every customer had renewed indefinitely",
            "The existing site had already closed",
          ],
          0,
          "one customer accounted for most",
          "The apparent general trend depends heavily on one contract.",
        ),
        q(
          "What does staged investment achieve?",
          [
            "It removes all risk",
            "It links later commitment to new evidence",
            "It guarantees every future opportunity",
          ],
          1,
          "responsive to evidence",
          "Stages preserve options while acknowledging that delay also has costs.",
        ),
        q(
          "How does the board define resilience?",
          [
            "An attractive preferred forecast alone",
            "A promise of no disruption",
            "Credible options under adverse uncertainty",
          ],
          2,
          "credible options under uncertainty",
          "Resilience concerns handling plausible setbacks rather than forecasting uninterrupted growth.",
        ),
      ],
      listening: [
        q(
          "What occurs before the second site opens?",
          [
            "The major customer's contract review",
            "Guaranteed renewal of every order",
            "The closure of both production sites",
          ],
          0,
          "before the second site opens",
          "The contract's timing creates uncertainty before the full investment pays off.",
        ),
        q(
          "What does the analyst recommend?",
          [
            "Immediate abandonment",
            "Staged and conditional expansion",
            "Ignoring lower-demand possibilities",
          ],
          1,
          "Make the second commitment conditional",
          "The recommendation preserves expansion while limiting unconditional commitment.",
        ),
        q(
          "What is the final strategic test?",
          [
            "Whether every investor likes the wording",
            "Whether growth can be imagined",
            "Whether a setback can be absorbed",
          ],
          2,
          "absorb a plausible setback",
          "The analyst prioritises robustness alongside opportunity.",
        ),
      ],
    },
  },
  "c1-cross-cultural": {
    reading: `An international project team noticed that concerns raised privately after meetings were often absent from the meeting record. Some members preferred to think before responding; others worried that public disagreement would damage a working relationship. A manager initially explained the pattern through national cultural differences, but interviews revealed substantial variation among colleagues from the same country. Role, confidence in the working language and previous experience also mattered.

The team introduced three routes for questions: discussion in the meeting, a short written response afterwards and a private conversation that could be summarised with permission. Before closing a decision, the chair stated what had been agreed and invited corrections through any of these routes. Silence was no longer recorded automatically as approval.

These changes did not assume that one communication style was universally preferable. They made expectations explicit and reduced the cost of using different styles. The team still needed deadlines for decisions, so it agreed a clear response period rather than waiting indefinitely. Its approach treated cultural knowledge as a possible source of questions, not as a fixed explanation of what every individual intended.`,
    listening: `Chair: Nobody objected during the meeting, but two colleagues sent concerns afterwards. I realise that I treated silence as agreement without checking what it meant.

Colleague: For me, the issue was time to think in the working language. Someone else might have wanted to avoid challenging a senior person publicly. We should ask rather than assign one cultural explanation to everyone.

Chair: Could we invite written questions until tomorrow afternoon, then summarise the decision and any remaining objections?

Colleague: Yes, provided people know how their comments will be used. A private concern should not be quoted with a name attached without permission.

Chair: Agreed. We need a clear decision deadline, but also more than one way to respond. I will make both expectations explicit in the next invitation rather than assuming everyone shares the same meeting conventions.`,
    checks: {
      reading: [
        q(
          "What undermined the initial national explanation?",
          [
            "Variation within the same country",
            "Identical experiences for all staff",
            "The absence of any language differences",
          ],
          0,
          "variation among colleagues from the same country",
          "Individual roles, language confidence and experience complicate national categories.",
        ),
        q(
          "Why were several response routes introduced?",
          [
            "To prevent decisions indefinitely",
            "To make different communication styles usable",
            "To remove every meeting record",
          ],
          1,
          "reduced the cost of using different styles",
          "Explicit routes allow concerns to be raised without imposing one preferred style.",
        ),
        q(
          "How should cultural knowledge be used?",
          [
            "As a fixed account of each person's intention",
            "As a reason to ignore individual variation",
            "As a source of questions to investigate",
          ],
          2,
          "a possible source of questions",
          "The account advocates inquiry rather than assigning intentions from group membership.",
        ),
      ],
      listening: [
        q(
          "What assumption does the chair reconsider?",
          [
            "Silence meant agreement",
            "Written questions are always objections",
            "Every concern was raised publicly",
          ],
          0,
          "treated silence as agreement",
          "The chair recognises that an absence of public objections is ambiguous.",
        ),
        q(
          "What condition applies to private comments?",
          [
            "They must always include names",
            "Attribution requires permission",
            "They cannot influence the decision",
          ],
          1,
          "without permission",
          "A private concern should not automatically become a named quotation.",
        ),
        q(
          "What balance does the final plan seek?",
          [
            "No deadlines and one response style",
            "Immediate decisions without questions",
            "A clear deadline and several response routes",
          ],
          2,
          "a clear decision deadline",
          "The proposal combines workable timing with explicit alternatives for participation.",
        ),
      ],
    },
  },
};
