import type { IntegratedDetailCheck } from "./integrated-detail-checks";

function q(
  question: string,
  answer: string,
  other: string,
  third: string,
  explanation: string,
  position = 0,
): IntegratedDetailCheck {
  const labels = [other, third];
  labels.splice(position, 0, answer);
  return {
    question,
    options: labels.map((label, i) => ({ id: String(i), label })),
    correctId: String(position),
    explanation,
  };
}
interface AdvancedMaterial {
  reading: string;
  listening: string;
  checks: {
    reading: readonly IntegratedDetailCheck[];
    listening: readonly IntegratedDetailCheck[];
  };
}
/** Authored extended practice, with plausible distractors; not a calibrated C2 test. */
export const advancedReceptive: Readonly<Record<string, AdvancedMaterial>> = {
  "c2-ambiguity": {
    reading: `Editorial note: A laboratory report states that a researcher met her supervisor after she approved a revised protocol. The sentence does not identify the approving person. A later paragraph describes the supervisor's responsibility for safety, but responsibility alone does not establish who performed this particular approval.

Researcher's diary: I sent my proposed changes on Monday and met my supervisor on Wednesday. The diary records the meeting date but makes no reference to approval. It cannot resolve the pronoun merely because the researcher wrote it in the first person.

Revision request: Retain the established sequence, approval followed by the meeting, and identify the approver only after checking the signed record. If that record is unavailable, report the ambiguity explicitly. Replacing the pronoun with a guessed name would make the sentence clearer while making the account less reliable.`,
    listening: `Editor: The report says the researcher met her supervisor after she approved the revised protocol. I know that approval came first, but I cannot tell who approved it. The supervisor's safety responsibilities do not settle that question.

Researcher: My diary confirms a Wednesday meeting. It does not record the approval, so please do not treat my diary as evidence that I was the approver.

Editor: Then I will check the signed record before inserting a name. If we cannot obtain it, our revision will preserve the chronology and state what remains unclear. Readability matters, but it cannot justify adding an unsupported fact.`,
    checks: {
      reading: [
        q(
          "Which revision preserves both the evidence and its uncertainty?",
          "Identify the approver from the signed record, or state that the identity is unresolved.",
          "Name the supervisor because safety was her responsibility.",
          "Name the researcher because her diary is written in the first person.",
          "Neither responsibility nor narrative viewpoint identifies the approver.",
          1,
        ),
        q(
          "What is established despite the ambiguous pronoun?",
          "Approval preceded the meeting.",
          "The meeting preceded approval.",
          "The diary records both dates.",
          "The original after-clause fixes the sequence without fixing the pronoun's referent.",
          2,
        ),
      ],
      listening: [
        q(
          "Why does the researcher resist the editor's possible inference?",
          "The diary confirms the meeting but not who approved the protocol.",
          "The diary disputes the Wednesday meeting.",
          "The researcher denies that approval ever occurred.",
          "The diary's evidential scope is narrower than the proposed inference.",
        ),
        q(
          "What should the editor do if the signed record cannot be found?",
          "Keep the known order and acknowledge the unidentified approver.",
          "Remove the meeting because its date is uncertain.",
          "Treat the supervisor's role as a substitute for the missing record.",
          "The editor distinguishes a known sequence from an unresolved identity.",
          1,
        ),
      ],
    },
  },
  "c2-ethical-argument": {
    reading: `Proposal: A city wants to use detailed travel records to identify underserved bus routes. The planners argue that aggregate passenger totals conceal the needs of people who travel at unusual hours. They propose retaining individual records for a year so that seasonal patterns can be studied.

Community response: Residents support better services but question whether identifiable journeys are necessary. People escaping abuse, for example, may face risks that an average privacy estimate fails to capture. Consent would also be difficult to regard as freely given if using public transport required accepting the analysis.

Revised recommendation: Test a shorter retention period and less identifiable data before approving a wider programme. Publish which planning questions cannot be answered under those limits. This recommendation accepts the public benefit as a serious aim without assuming that every means of pursuing it is proportionate.`,
    listening: `Planner: We need to know which routes fail passengers at unusual times. Daily totals hide those journeys. A year of individual records would reveal seasonal patterns, although I accept that collecting more data creates risks.

Resident: Better buses matter to us too. My concern is that a journey can identify a vulnerable person. If people must accept monitoring to use the bus, calling that choice consent does not settle the ethical question.

Chair: Let us test shorter retention and less identifiable records. We should state which questions remain unanswered, rather than promise that privacy costs nothing or assume that a useful purpose justifies every method.`,
    checks: {
      reading: [
        q(
          "What is the central disagreement?",
          "Whether the proposed means are proportionate to an accepted public benefit.",
          "Whether any bus service should exist.",
          "Whether annual patterns can ever influence planning.",
          "The residents accept the goal while questioning data necessity and risk.",
          2,
        ),
        q(
          "What would the revised recommendation make explicit?",
          "The planning questions that limited data cannot answer.",
          "That reduced collection eliminates every privacy risk.",
          "That identifiable records are necessary for all planning decisions.",
          "The recommendation acknowledges a trade-off rather than claiming a cost-free solution.",
          1,
        ),
      ],
      listening: [
        q(
          "Why does the resident question the meaning of consent?",
          "Passengers may have no practical alternative to accepting monitoring.",
          "The planner has already prohibited all public transport.",
          "Individual records contain no information about vulnerable people.",
          "The objection concerns whether a necessary service offers a meaningful choice.",
        ),
        q(
          "Which position best represents the chair?",
          "Test less intrusive methods and disclose their limitations.",
          "Reject the service improvement because any trade-off is unacceptable.",
          "Approve the full data collection because the aim is useful.",
          "The chair neither rejects the aim nor treats it as sufficient justification.",
          2,
        ),
      ],
    },
  },
  "c2-genre-shift": {
    reading: `Internal finding: A three-month trial at one branch reduced the median waiting time by eight minutes. The analysts did not compare the branch with an untreated site, and staffing increased during the same period. They cannot isolate the effect of the new booking system.

Draft publicity: Our new system has transformed waiting times across the organisation. This sentence turns a local observation into an organisation-wide causal claim. Its confident tone does not compensate for the missing comparison or the changed staffing level.

Communication brief: Write a friendly customer message and a formal report using the same facts. The customer message may explain why a shorter wait matters; the report should describe the design limitation. Neither version may imply that every customer waited eight minutes less, since a change in the median is not an identical change for every person.`,
    listening: `Analyst: At the trial branch, the median wait fell by eight minutes over three months. Staffing also increased, and there was no comparison branch. We should not attribute the whole change to the booking system.

Communications officer: Customers need a clear message, rather than a methods lecture. Could I say that everyone now waits eight minutes less?

Analyst: No. The median describes the distribution, not every customer's experience. You can make the message warmer, but keep the location, period and uncertainty. A formal report and a friendly announcement can have different voices without making different factual promises.`,
    checks: {
      reading: [
        q(
          "Which feature must remain invariant across the two genres?",
          "The scope and uncertainty of the trial finding.",
          "Every sentence's rhythm and vocabulary.",
          "The publicity draft's causal certainty.",
          "Register changes do not permit changing the evidence.",
          1,
        ),
        q(
          "Why is the organisation-wide publicity claim unsupported?",
          "The observation comes from one branch without an untreated comparison.",
          "A median cannot be calculated for waiting times.",
          "Three months proves that no improvement occurred.",
          "A local, confounded observation does not establish a general causal effect.",
          2,
        ),
      ],
      listening: [
        q(
          "What does the analyst reject in the proposed customer message?",
          "The inference that every customer experienced the median reduction.",
          "Any attempt to communicate with customers.",
          "The recorded decrease at the trial branch.",
          "The analyst accepts the observation but rejects the universal interpretation.",
        ),
        q(
          "What additional change complicates attribution to the booking system?",
          "Staffing increased during the trial.",
          "The comparison branch closed during the trial.",
          "All waiting-time records were lost.",
          "Staffing is a concurrent change; no comparison branch was observed.",
          1,
        ),
      ],
    },
  },
  "c2-integrated-mastery": {
    reading: `First memo, Monday: The team expected to publish the audit on Friday, provided that a missing supplier record arrived by Wednesday. A preliminary total excluded that supplier and was labelled incomplete. The memo did not authorise public use of the total.

Update, Thursday: The record arrived one day later than requested. Reviewers found a duplicate entry and removed it, but two classifications still need checking. The audit lead has not set a new publication date. A separate email confirms that the public meeting will still take place on Friday.

Briefing task: Prepare a short account for the meeting. Distinguish a conditional publication plan from a confirmed meeting date, and a corrected duplicate from the unresolved classifications. Saying that the audit is ready because one error was repaired would collapse separate stages of the review and conceal what remains unknown.`,
    listening: `Lead: Monday's plan was conditional. We hoped to publish on Friday if the supplier record arrived by Wednesday. It arrived on Thursday, and the old preliminary total excluded it.

Reviewer: We removed a duplicate from the new record, but that does not finish the audit. Two classifications still need checking. I have not recommended a publication date.

Presenter: The public meeting is still on Friday. I will explain the corrected duplicate and the unfinished checks separately. I should not turn the meeting date into an announcement that the audit will be published, or present a preliminary total as if it had been authorised.`,
    checks: {
      reading: [
        q(
          "Which Friday event is confirmed?",
          "The public meeting.",
          "Publication of the completed audit.",
          "Authorisation to publish the preliminary total.",
          "Only the separate meeting confirmation survives the conditional publication plan.",
          2,
        ),
        q(
          "What remains unresolved after removal of the duplicate?",
          "Two classifications still need checking.",
          "Whether the supplier record arrived at all.",
          "Whether the meeting had ever been planned.",
          "Repairing one error does not complete the remaining review.",
        ),
      ],
      listening: [
        q(
          "Why is the Monday publication plan no longer a confirmed schedule?",
          "Its condition concerned a Wednesday delivery, but delivery occurred on Thursday.",
          "The public meeting has been cancelled.",
          "The supplier record arrived before the stated condition.",
          "The actual delivery did not satisfy the timetable condition.",
          1,
        ),
        q(
          "Which distinction does the presenter intend to preserve?",
          "A repaired error versus checks that are still unfinished.",
          "An authorised total versus a confirmed publication date.",
          "A cancelled meeting versus an approved final audit.",
          "The speaker explicitly separates completed and pending review work.",
          2,
        ),
      ],
    },
  },
  "c2-expert-debate": {
    reading: `Expert A: Delaying action has costs even when evidence is uncertain. She recommends a limited intervention now, arguing that waiting for a perfect estimate may leave the existing harm untouched. She does not claim that the intervention's effect is already established.

Expert B: A permanent commitment would be difficult to reverse and might displace resources from better services. He asks for independent evaluation before expansion. His objection concerns the scale and reversibility of the commitment, rather than a denial that the current system has weaknesses.

Chair's proposal: Run a reversible trial with published stopping conditions and an independent comparison. Before starting, ask both experts which results would change their recommendations. Agreement to this procedure would establish a way to investigate the disagreement; it would not show that the experts now agree about the likely effect or the eventual policy.`,
    listening: `First expert: Waiting is also a decision with consequences. I favour a limited intervention while we learn more; I am not claiming we already know its effect.

Second expert: My concern is a permanent commitment that consumes resources before independent evaluation. A reversible trial is different from immediate expansion. We agree that the current system has problems, but that does not settle the remedy.

Chair: I propose a comparison and explicit stopping conditions. Before we begin, each of you should name a result that would change your recommendation. Agreeing to investigate in this way is procedural agreement, not a claim that the substantive dispute has disappeared.`,
    checks: {
      reading: [
        q(
          "What would agreement to the chair's proposal establish?",
          "An agreed procedure for examining a continuing disagreement.",
          "Agreement that expansion is already justified.",
          "Proof that the intervention has no effect.",
          "A shared method does not imply a shared substantive conclusion.",
          1,
        ),
        q(
          "What does Expert B specifically resist?",
          "A difficult-to-reverse permanent commitment before evaluation.",
          "Any acknowledgment of problems in the current system.",
          "Any study that includes a comparison.",
          "His objection is conditional on commitment and evidence, not a denial of the problem.",
          2,
        ),
      ],
      listening: [
        q(
          "What common ground do the speakers identify?",
          "The current system has weaknesses.",
          "The proposed intervention has a proven effect.",
          "Resources cannot be displaced by expansion.",
          "They share a concern about the status quo without agreeing on the solution.",
        ),
        q(
          "Why does the chair ask for results that would change each recommendation?",
          "To make the disagreement testable rather than merely restating positions.",
          "To announce that both experts already support permanent expansion.",
          "To remove the need for a comparison.",
          "Predeclared revision conditions clarify how evidence can affect a position.",
          1,
        ),
      ],
    },
  },
  "c2-legal-meaning": {
    reading: `Draft clause: The institution may enter a closed workspace without advance notice when notice is impracticable and access is necessary to prevent immediate damage. This training example describes a proposed procedure; it is not a statement of applicable law.

Facilities note: A manager suggests using the exception whenever arranging notice would be inconvenient. The note records no immediate damage and does not explain why notice could not be given. The manager's preference therefore does not demonstrate that the draft's two conditions have been met.

Review comment: Define who assesses necessity, what evidence is recorded and when subsequent notice is provided. Clarifying those responsibilities would improve accountability, but it would not turn inconvenience into impracticability. Before the clause is relied on in practice, the parties should obtain qualified advice about its wording and their actual obligations. A clear procedure and a legally appropriate one are related but distinct questions.`,
    listening: `Facilities manager: Arranging advance notice takes time. Could we invoke the proposed exception whenever scheduling is inconvenient?

Reviewer: The draft is narrower. Notice must be impracticable, and access must be necessary to prevent immediate damage. Your note does not establish either condition simply by describing inconvenience.

Chair: We also need to say who makes that assessment and what is recorded afterwards. Those responsibilities should be clear, but we still need qualified advice before using this draft. We are discussing an example of institutional wording, not announcing a legal entitlement or deciding that every urgent-sounding request satisfies the clause.`,
    checks: {
      reading: [
        q(
          "Why does the facilities note fail to establish the exception?",
          "It substitutes inconvenience for the draft's narrower conditions.",
          "It shows that immediate damage has already been prevented.",
          "It proves that notice is always legally unnecessary.",
          "The note establishes neither impracticability nor necessity to prevent immediate damage.",
          2,
        ),
        q(
          "What would clearer decision responsibilities achieve?",
          "Better accountability without automatically widening the exception.",
          "Permission to treat all inconvenience as impracticability.",
          "A substitute for qualified advice about actual obligations.",
          "Procedure clarification and substantive permission are separate issues.",
          1,
        ),
      ],
      listening: [
        q(
          "How many substantive conditions does the reviewer identify in the draft?",
          "Two: impracticable notice and necessary access to prevent immediate damage.",
          "One: a manager describes scheduling as inconvenient.",
          "Three: inconvenience, a closed workspace and a verbal request.",
          "Both stated conditions must be considered together.",
        ),
        q(
          "What does the chair avoid claiming?",
          "That this training discussion creates a legal entitlement.",
          "That decision responsibilities should be recorded.",
          "That the draft needs further advice before use.",
          "The chair limits the discussion to the proposed example rather than applicable rights.",
          1,
        ),
      ],
    },
  },
  "c2-crisis": {
    reading: `Service statement, 14:00: Water service is interrupted in the eastern district. Engineers have isolated a damaged pipe, but they have not confirmed whether the damage explains reports from a neighbouring district. Assistance points are open at two schools. The next statement is due at 18:00, even if the investigation remains incomplete.

Internal note, 15:00: Repair access is taking longer than expected. A preliminary estimate assumed immediate access and should not be repeated as a restoration promise. The note contains no replacement estimate and does not say that assistance points will close at 18:00.

Public response task: Distinguish the confirmed interruption, the unresolved wider reports and the update schedule. A commitment to communicate at a particular time is not a commitment to restore service by that time. A useful message should explain what people can do now while acknowledging which practical questions cannot yet be answered.`,
    listening: `Spokesperson: The eastern district has a confirmed interruption. Engineers have isolated a damaged pipe, but we cannot yet connect that finding to every report from the neighbouring district. Assistance is available at two schools.

Reporter: Does your six o'clock statement mean the water will be back by six? An earlier estimate suggested that repairs would be quick.

Spokesperson: No. Six is our next communication time. The earlier estimate assumed immediate access, which has not been possible. I have no replacement restoration estimate. We will explain what has changed at six, including the questions that remain unanswered, rather than repeat a timetable whose assumption no longer holds.`,
    checks: {
      reading: [
        q(
          "Which commitment remains valid despite the repair uncertainty?",
          "A further public statement at 18:00.",
          "Restoration of every affected district by 18:00.",
          "Closure of assistance points at 18:00.",
          "The statement commits to an update, not restoration or closure.",
          1,
        ),
        q(
          "Why should the preliminary repair estimate not be repeated as a promise?",
          "Its assumption of immediate access has not held.",
          "Engineers have ruled out a damaged pipe.",
          "The neighbouring reports have all been confirmed.",
          "The internal note invalidates an assumption without supplying a new estimate.",
          2,
        ),
      ],
      listening: [
        q(
          "What assumption does the reporter invite the spokesperson to correct?",
          "That the time of the next update is a restoration deadline.",
          "That assistance points are already open.",
          "That the eastern district has a confirmed interruption.",
          "The spokesperson distinguishes communication timing from operational completion.",
        ),
        q(
          "How does the spokesperson treat reports from the neighbouring district?",
          "As reports not yet linked to the confirmed pipe damage.",
          "As proven consequences of the same damaged pipe.",
          "As claims already disproved by engineers.",
          "The cause of the wider reports remains unresolved.",
          2,
        ),
      ],
    },
  },
  "c2-satire": {
    reading: `Administrative announcement: To reduce the burden of unnecessary forms, every department must complete a twelve-page form explaining which forms it considers unnecessary. Requests to shorten the new form must be submitted on a separate form. The announcement calls this a decisive victory for simplicity.

Columnist's response: At last, the institution has discovered that the shortest route to fewer documents is a longer document. Its new committee will prevent duplication by reviewing the work of the existing committee, which will review the new committee's conclusions. One can only admire the efficiency of giving the same task two addresses.

Editorial context: The columnist is not providing literal praise or denying that coordination is needed. The exaggerated approval exposes a mismatch between the institution's stated aim and its proposed method. A fair interpretation should identify that contradiction without attributing to the writer an unsupported claim that every administrative document is useless.`,
    listening: `Presenter: Wonderful news: the committee dedicated to reducing paperwork has produced a twelve-page form about unnecessary forms. Anyone wishing to shorten it can simply complete another form. Simplicity has clearly never been so thorough.

Interviewer: Are you saying the institution needs no administration at all?

Presenter: No. My exaggerated praise targets the contradiction in this proposal. A useful process can require records. But this committee promises fewer documents while creating additional layers of approval. Calling that efficient should make listeners question the claim, provided they recognise the earlier promise. Without that context, they could mistake the praise for a literal endorsement.`,
    checks: {
      reading: [
        q(
          "What is the primary target of the irony?",
          "The contradiction between reducing paperwork and creating more approval layers.",
          "The existence of any record-keeping whatsoever.",
          "The claim that departments have different postal addresses.",
          "The praise exposes a specific mismatch rather than condemning all administration.",
          2,
        ),
        q(
          "Why would literal acceptance of the columnist's praise misread the passage?",
          "The surrounding details contradict the claimed simplicity and efficiency.",
          "The columnist supplies measured proof of improved processing times.",
          "The editorial context says all forms have been abolished.",
          "Interpretation depends on the contrast between approving language and the described process.",
          1,
        ),
      ],
      listening: [
        q(
          "What does the interviewer incorrectly infer from the satire?",
          "That the presenter rejects administration entirely.",
          "That the presenter questions the new proposal's efficiency.",
          "That the presenter relies on an earlier promise as context.",
          "The presenter explicitly narrows the criticism to this contradictory proposal.",
        ),
        q(
          "Which listener is most likely to miss the irony?",
          "One who hears the praise without knowing the proposal's stated aim.",
          "One who notices the extra form and approval layers.",
          "One who compares the promise with the procedure.",
          "The earlier promise supplies the contrast that makes the praise ironic.",
          1,
        ),
      ],
    },
  },
  "c2-multisource": {
    reading: `Witness account: I remember the chair mentioning a postponement before lunch on Monday. I assumed that the technical failure caused it because the screen had gone blank. I did not hear who requested the change, and I did not see a formal decision being entered.

Email, Monday 15:40: We have been asked to move the decision to Thursday because the supporting papers are incomplete. The sender does not identify who made the request. The message describes a reason supplied to the sender; it does not independently rule out a technical difficulty or prove the precise time of a formal decision.

Decision log: Tuesday's entry confirms that the decision will be taken on Thursday. It records neither the original requester nor the cause of postponement. The sources jointly support a changed schedule. They do not establish one unique cause, and the witness's recollection of a discussion should not be silently converted into a timestamp for the formal decision.`,
    listening: `Witness: Before lunch on Monday, I heard the chair mention moving the decision. The screen had failed, so I assumed that was why. I did not hear who asked for the change or see a formal decision recorded.

Email reader: At three forty on Monday, an email said the supporting papers were incomplete and that someone had requested Thursday. It did not name the requester. That is a reported reason, not an independent account of every difficulty.

Archivist: Tuesday's log confirms Thursday as the new date. It gives no cause and no requester. We can confirm the rescheduling while keeping the cause, the requester and the exact formal-decision time open.`,
    checks: {
      reading: [
        q(
          "Which account of the cause is justified by the combined sources?",
          "Different explanations appear, but a unique cause is not established.",
          "The technical failure is independently confirmed as the sole cause.",
          "The log proves that incomplete papers played no role.",
          "The witness makes an inference, the email reports a reason and the log settles neither.",
          1,
        ),
        q(
          "What can the decision log confirm without resolving who requested the delay?",
          "Thursday is the new decision date.",
          "The chair formally approved the delay before lunch on Monday.",
          "The email sender personally requested the delay.",
          "The log confirms the date but records neither requester nor original decision time.",
          2,
        ),
      ],
      listening: [
        q(
          "Which part of the witness account is explicitly an inference?",
          "That the failed screen caused the postponement.",
          "That the chair mentioned a change before lunch.",
          "That the witness did not hear the requester's identity.",
          "The witness says the failure led to an assumption, not a verified cause.",
        ),
        q(
          "What distinction does the archivist insist on?",
          "A confirmed new date versus unresolved cause, requester and formal-decision time.",
          "A confirmed technical cause versus an unresolved new date.",
          "An identified requester versus a disproved email.",
          "The log has narrower evidential scope than a complete reconstruction.",
          1,
        ),
      ],
    },
  },
  "c2-diplomacy": {
    reading: `Initial proposal: The partners are invited to endorse a regional research programme this month. A supporting paper identifies an urgent problem and a shared long-term objective, but leaves the funding formula and responsibility for overruns to later negotiation.

Delegation's draft response: We recognise the urgency and share the broad objective. Nevertheless, an endorsement at this stage could be read as acceptance of financial obligations that have not yet been defined. We would welcome talks on a phased approach, including a limited preparatory stage with an explicit spending ceiling.

Chair's interpretation: The delegation has neither rejected the objective nor accepted the unresolved funding terms. Its proposal keeps negotiations open while limiting what current agreement would mean. A summary that reports unconditional support would overstate the response; a summary that reports categorical opposition would erase the common ground on which further discussion depends.`,
    listening: `Host: Can I announce that your delegation supports the programme? We all agree the problem is urgent, and the partners want an endorsement this month.

Delegate: We share the broad objective. Our reservation concerns undefined financial obligations, not the importance of the work. A limited preparatory stage with a clear spending ceiling may allow progress while funding and overruns are negotiated.

Host: So you have not rejected the programme, but I should not describe this as unconditional endorsement.

Delegate: Exactly. We are proposing further discussion and a bounded first stage. Recognising urgency should not be interpreted as accepting every commitment in a proposal whose financial terms remain open.`,
    checks: {
      reading: [
        q(
          "What does the response combine?",
          "Agreement on the objective with reservations about undefined commitments.",
          "Rejection of the urgent problem with acceptance of all funding terms.",
          "Unconditional endorsement with a request to end negotiations.",
          "Its diplomatic stance preserves common ground while withholding undefined obligations.",
          2,
        ),
        q(
          "What role does the proposed spending ceiling play?",
          "It bounds the preparatory commitment before wider financial terms are settled.",
          "It establishes that overruns can never occur.",
          "It proves the existing funding formula has been accepted.",
          "A bounded first stage allows limited progress without assuming broader agreement.",
          1,
        ),
      ],
      listening: [
        q(
          "What announcement does the delegate caution against?",
          "Unconditional endorsement of the programme.",
          "Acknowledgment that the delegation shares the broad aim.",
          "An invitation to discuss the unresolved funding.",
          "The reservation concerns the scope of commitment, not the shared aim.",
        ),
        q(
          "What remains open after the proposed first stage is discussed?",
          "Funding terms and responsibility for overruns.",
          "Whether the delegation recognises urgency.",
          "Whether the preparatory stage should have a spending limit.",
          "The delegate distinguishes a bounded stage from unresolved wider obligations.",
          1,
        ),
      ],
    },
  },
  "c2-creative-voice": {
    reading: `Source notice: The evening performance on 12 May has been cancelled because the venue's electrical system needs inspection. Tickets remain valid for the replacement performance on 19 May. People unable to attend may request a refund by 16 May. The notice gives no assurance that every requested refund will be processed before 19 May.

Personal version: I had already pictured our evening at the theatre when the cancellation arrived. We can still go a week later, but if that date is impossible, we need to ask for a refund by the sixteenth. The change of voice introduces a personal reaction without moving the event or the deadline.

Review brief: A vivid narrative may reshape rhythm and viewpoint, but it must retain the distinction between requesting a refund and receiving it. Adding a reassuring payment date would create a factual promise absent from the source, even if it made the message sound more considerate.`,
    listening: `Announcer: The performance on the twelfth of May is cancelled for an electrical inspection. Tickets are valid on the nineteenth. If you cannot attend, request a refund by the sixteenth. We have not promised that payment will arrive before the replacement performance.

Writer: I want to turn that notice into a personal story. I can describe the disappointment and the decision about our evening, but I must retain the dates.

Editor: Keep the distinction between applying and receiving, too. A warmer voice does not authorise a new payment promise. You can change the rhythm, perspective and emotional texture while keeping those practical constraints intact.`,
    checks: {
      reading: [
        q(
          "Which addition would alter the source's commitments?",
          "A guarantee that refund payment arrives before 19 May.",
          "A description of the writer's disappointment.",
          "A reminder to request the refund by 16 May.",
          "The source specifies a request deadline, not a guaranteed payment date.",
          1,
        ),
        q(
          "What factual relation survives in the personal version?",
          "The replacement performance is one week after the cancelled performance.",
          "Refund requests remain open until after the replacement performance.",
          "Tickets become invalid unless a refund is requested.",
          "The dates retain the one-week shift and the earlier request deadline.",
          2,
        ),
      ],
      listening: [
        q(
          "What does the editor add to the writer's focus on dates?",
          "The distinction between requesting money and receiving it.",
          "Permission to guarantee a payment date for a warmer tone.",
          "A requirement to remove every personal reaction.",
          "Register and rhythm may change; practical commitments must remain stable.",
        ),
        q(
          "Why can the personal story include disappointment?",
          "It changes viewpoint without contradicting the practical facts.",
          "It proves the inspection was unnecessary.",
          "It extends the refund deadline automatically.",
          "A narrative reaction is compatible with retaining the stated constraints.",
          1,
        ),
      ],
    },
  },
  "c2-oral-defence": {
    reading: `Study report: A voluntary training programme at one site was followed by improved performance on a local assessment. Participants selected themselves into the programme. The report does not contain comparable outcomes for people who declined participation or for a second site.

Examiner's challenge: Motivation may account for part of the difference. A narrow sample also limits generalisation. These objections question causal attribution and the reach of the conclusion; they do not, by themselves, show that the recorded local improvement is false.

Researcher's response: I retain the descriptive finding for the observed participants, while withdrawing a stronger claim that the programme caused improvement everywhere. A comparison with eligible non-participants and replication elsewhere would address different uncertainties. The first concerns attribution within a setting; the second concerns whether a result travels. Neither should be presented as already completed, and acknowledging both does not require pretending that the initial observation never occurred.`,
    listening: `Examiner: Your participants volunteered. How can you know that motivation, rather than the programme, caused the improvement? And why should a finding at one site apply elsewhere?

Researcher: Those are distinct limitations. I can describe the recorded improvement among these participants, but I cannot isolate causation from motivation or claim that the result generalises. I would compare eligible non-participants and seek replication at another site.

Examiner: So you are withdrawing the original observation?

Researcher: No. I am narrowing the interpretation. The local observation remains; the causal and wider claims need further evidence. Proposed comparisons are next steps, not completed results that can already support my conclusion.`,
    checks: {
      reading: [
        q(
          "Which claim does the researcher retain?",
          "A descriptive improvement among observed participants at the studied site.",
          "A causal benefit established across all sites.",
          "Equal motivation in participants and non-participants.",
          "The response separates the observation from stronger causal and general claims.",
          2,
        ),
        q(
          "Why are non-participant comparison and replication distinct next steps?",
          "They address attribution and transport to another setting, respectively.",
          "Both have already proved the programme works everywhere.",
          "Neither concerns an uncertainty raised by the examiner.",
          "The proposed designs target different limits and have not yet been completed.",
          1,
        ),
      ],
      listening: [
        q(
          "What does the examiner's final question misunderstand?",
          "Narrowing an interpretation as withdrawing the recorded observation.",
          "The absence of a completed second-site replication.",
          "The researcher's acknowledgment of self-selection.",
          "The researcher retains the local observation while limiting its interpretation.",
        ),
        q(
          "Which statement would overstate the defence?",
          "The proposed comparisons already establish a causal effect.",
          "Volunteer motivation may confound attribution.",
          "A single site limits generalisation.",
          "Future study proposals are not existing evidence.",
          1,
        ),
      ],
    },
  },
};
