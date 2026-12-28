import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const review = (response: string, supportLanguage: "en" | "fa" = "en") =>
  buildCorrectionFeedback({
    language: "en",
    response,
    supportLanguage,
    verdict: "not_assessed",
    openWriting: true,
  });

// A projected range does not establish a completed event. With the
// intended future construction unknown, leave the base verb for review.
const currentYear = new Date().getUTCFullYear();
for (const draft of [
  // The range closes only when the entire final year has elapsed.
  "The number of students rise between 1990 and " + currentYear + ".",
  "Between 2030 and 2040, the number of people increase.",
  "The number of students rise between 2030 and 2040.",
  "The number of visitors grow from 500 in 2040 to 700 in 2050.",
  "The number of people increase between 2000 and 2045.",
  "From 2040 to 2010, the number of visitors fall.",
  "The number of students will rise between 2030 and 2040.",
  "Between 1990 and 2020, the number of visitors increased.",
])
  test("avoid inferring a past tense from projections / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );

// An indefinite pronoun can address a group in a command. An ordinary
// declarative statement with agrees should also remain unchanged.
for (const draft of [
  "Everyone finish your homework!",
  "Everybody finish your tests!",
  "Everyone agree on a plan!",
  "Everyone agrees that the class should continue.",
  "Everyone finish the assignment before lunch.",
  "Everybody please finish your homework!",
])
  test("preserve group instructions / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );

// After a do-cleft, a bare verb is a complement of the entire frame.
// The same verb and adverb can form a progressive elsewhere.
for (const draft of [
  "All I can do is grow slowly.",
  "What I need to do is grow steadily.",
  "All we did was increase gradually.",
  "All they have done is decline steadily.",
  "All she does is grow rapidly.",
])
  test("preserve bare complements of do / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );

const revisions = [
  // Distinguish an individual member from the set after "one of",
  // and a continuous trend from an irregular completed event.
  [
    "One of the main problem is the cost of housing.",
    "One of the main problems is the cost of housing.",
  ],
  [
    "This is one of the most important reason to stay.",
    "This is one of the most important reasons to stay.",
  ],
  [
    "One of the biggest challenge for visitors is transport.",
    "One of the biggest challenges for visitors is transport.",
  ],
  [
    "The chart compares urban and rural household in two regions.",
    "The chart compares urban and rural households in two regions.",
  ],
  [
    "Rural household internet access were improving steadily.",
    "Rural household internet access was improving steadily.",
  ],
  [
    "Urban internet access was rise steadily last year.",
    "Urban internet access was rising steadily last year.",
  ],
  [
    "The number of students was increase slowly last year.",
    "The number of students was increasing slowly last year.",
  ],
  [
    "There was a noticeable grow during the summer.",
    "There was a noticeable growth during the summer.",
  ],
  ["We need to stop destroy it.", "We need to stop destroying it."],
  [
    "Social media can influence on us in different ways.",
    "Social media can influence us in different ways.",
  ],
  ["He growned up in a small village.", "He grew up in a small village."],
  ["My parents has growned up abroad.", "My parents have grown up abroad."],
  [
    "They live in a city where nobody notice them.",
    "They live in a city where nobody notices them.",
  ],
  [
    "Important information about local schools are available online.",
    "Important information about local schools is available online.",
  ],
  // Essay feedback must repair both the statistic and its surrounding
  // clause without turning a plural population into a plural statistic.
  [
    "The proportion of urban households were growing, but only a few people had a computer.",
    "The proportion of urban households was growing, but only a few people had a computer.",
  ],
  [
    "The number of rural household with internet access were increasing.",
    "The number of rural households with internet access was increasing.",
  ],
  [
    "The percentage of families in urban areas have risen since 2007.",
    "The percentage of families in urban areas has risen since 2007.",
  ],
  [
    "The number of people with access to the Internet are increasing every year.",
    "The number of people with access to the Internet is increasing every year.",
  ],
  [
    "The number of students in rural areas have risen since January.",
    "The number of students in rural areas has risen since January.",
  ],
  [
    "The number of student rose sharply between 2000 and 2010.",
    "The number of students rose sharply between 2000 and 2010.",
  ],
  [
    "The chart shows the percentage of household with computers.",
    "The chart shows the percentage of households with computers.",
  ],
  [
    "The table shows the number of student who passed the exam.",
    "The table shows the number of students who passed the exam.",
  ],
  [
    "In 2004, rural households was less likely to have access to the internet.",
    "In 2004, rural households were less likely to have access to the internet.",
  ],
  [
    "Urban households has more computers than rural households.",
    "Urban households have more computers than rural households.",
  ],
  [
    "Internet access were limited in small towns.",
    "Internet access was limited in small towns.",
  ],
  [
    "The number of visitors growed rapidly from 2012 to 2019.",
    "The number of visitors grew rapidly from 2012 to 2019.",
  ],
  [
    "Between 2001 and 2010, the number of visitors increase by thirty percent.",
    "Between 2001 and 2010, the number of visitors increased by thirty percent.",
  ],
  [
    "The percentage of households rise from 24% in 2002 to 71% in 2008.",
    "The percentage of households rose from 24% in 2002 to 71% in 2008.",
  ],
  [
    "The proportion of households has growed considerably since 2001.",
    "The proportion of households has grown considerably since 2001.",
  ],
  [
    "The number of visitors had rosen before the museum closed.",
    "The number of visitors had risen before the museum closed.",
  ],
  [
    "There was a dramatic grow in the number of visitors last year.",
    "There was a dramatic growth in the number of visitors last year.",
  ],
  // The complement changes according to the governing verb. A modal,
  // causative and stop each require a different form.
  [
    "Some parents make their children spends too much time indoors.",
    "Some parents make their children spend too much time indoors.",
  ],
  [
    "The teacher makes her students to read aloud every morning.",
    "The teacher makes her students read aloud every morning.",
  ],
  [
    "We should let children plays outside more often.",
    "We should let children play outside more often.",
  ],
  [
    "I believe that parents should make children to think for themselves.",
    "I believe that parents should make children think for themselves.",
  ],
  [
    "Our schools must stop use disposable cups.",
    "Our schools must stop using disposable cups.",
  ],
  [
    "We need to stop destroy the environment.",
    "We need to stop destroying the environment.",
  ],
  [
    "She must had been tired after her trip.",
    "She must have been tired after her trip.",
  ],
  [
    "They could has finished the project before the deadline.",
    "They could have finished the project before the deadline.",
  ],
  [
    "Success depends from the support we receive.",
    "Success depends on the support we receive.",
  ],
  [
    "Students often depend from their parents for money.",
    "Students often depend on their parents for money.",
  ],
  [
    "The cost will depend from the size of the room.",
    "The cost will depend on the size of the room.",
  ],
  [
    "The Internet can influence on the way people study.",
    "The Internet can influence the way people study.",
  ],
  [
    "Air pollution can affect on our health.",
    "Air pollution can affect our health.",
  ],
  [
    "I believe that someone is think about the problem.",
    "I believe that someone is thinking about the problem.",
  ],
  [
    "Everyone is agree that children should play outside.",
    "Everyone agrees that children should play outside.",
  ],
  [
    "We should consider both of this options carefully.",
    "We should consider both of these options carefully.",
  ],
  [
    "All this actions affect children in different ways.",
    "All these actions affect children in different ways.",
  ],
  // Related edits in the same response should survive the second pass.
  [
    "The graph show that the number of people in cities have grown.",
    "The graph shows that the number of people in cities has grown.",
  ],
  [
    "Some parents wants to make their children spends less time online.",
    "Some parents want to make their children spend less time online.",
  ],
  [
    "Teachers believes that social media can affect on our health.",
    "Teachers believe that social media can affect our health.",
  ],
  [
    "We must had been wrong because the number of household fell.",
    "We must have been wrong because the number of households fell.",
  ],
  [
    "The number of students with computers grow from 300 in 1990 to 600 in 2000.",
    "The number of students with computers grew from 300 in 1990 to 600 in 2000.",
  ],
  [
    "The percentage of households in rural areas has rose since 2004.",
    "The percentage of households in rural areas has risen since 2004.",
  ],
  [
    "The line graph show the amount of energy used by local businesses.",
    "The line graph shows the amount of energy used by local businesses.",
  ],
  [
    "The pie chart represent three different groups of people.",
    "The pie chart represents three different groups of people.",
  ],
  [
    "Both charts shows how the population has changed.",
    "Both charts show how the population has changed.",
  ],
  [
    "The charts illustrates the distribution of jobs in three regions.",
    "The charts illustrate the distribution of jobs in three regions.",
  ],
  [
    "The two tables presents information about workers in the city.",
    "The two tables present information about workers in the city.",
  ],
  [
    "The graph compare the results of both surveys.",
    "The graph compares the results of both surveys.",
  ],
  [
    "The graph and the table illustrates the results of the study.",
    "The graph and the table illustrate the results of the study.",
  ],
  [
    "The table shows that money are important for many people.",
    "The table shows that money is important for many people.",
  ],
  [
    "Money have become more important to them.",
    "Money has become more important to them.",
  ],
  ["Everyone want to have a good job.", "Everyone wants to have a good job."],
  [
    "Everybody need support from time to time.",
    "Everybody needs support from time to time.",
  ],
  [
    "I believe that someone have made a mistake.",
    "I believe that someone has made a mistake.",
  ],
  [
    "Money is important, but not everyone share this opinion.",
    "Money is important, but not everyone shares this opinion.",
  ],
  [
    "I think that some companies has begun to reduce costs.",
    "I think that some companies have begun to reduce costs.",
  ],
  [
    "Some advantages does not apply to everyone.",
    "Some advantages do not apply to everyone.",
  ],
  [
    "Many people lives in large cities because there are more jobs.",
    "Many people live in large cities because there are more jobs.",
  ],
  [
    "We need to discuss this global issues.",
    "We need to discuss these global issues.",
  ],
  [
    "It is difficult to deal with this problems.",
    "It is difficult to deal with these problems.",
  ],
  [
    "Many people needs better access to information.",
    "Many people need better access to information.",
  ],
  [
    "There has been several changes since we last met.",
    "There have been several changes since we last met.",
  ],
  [
    "There have been a significant increase in traffic.",
    "There has been a significant increase in traffic.",
  ],
  [
    "The number of students has falled since last year.",
    "The number of students has fallen since last year.",
  ],
  [
    "The number of cars falled during the winter.",
    "The number of cars fell during the winter.",
  ],
  [
    "Many people thinks we should have more time.",
    "Many people think we should have more time.",
  ],
  [
    "Some parents believes that homework is useful.",
    "Some parents believe that homework is useful.",
  ],
  [
    "Both students is coming after the meeting.",
    "Both students are coming after the meeting.",
  ],
  [
    "Many workers has two jobs because the rent is high.",
    "Many workers have two jobs because the rent is high.",
  ],
  [
    "Students wants more time to finish the test.",
    "Students want more time to finish the test.",
  ],
  [
    "People needs better access to health care.",
    "People need better access to health care.",
  ],
  [
    "My friends likes playing football after school.",
    "My friends like playing football after school.",
  ],
  [
    "Some children finds the homework too difficult.",
    "Some children find the homework too difficult.",
  ],
  [
    "Teachers says that students needs extra practice.",
    "Teachers say that students need extra practice.",
  ],
  [
    "People in the city likes going to the cinema.",
    "People in the city like going to the cinema.",
  ],
  [
    "Most students can improves their reading skills.",
    "Most students can improve their reading skills.",
  ],
  [
    "Working at home will gives me extra time.",
    "Working at home will give me extra time.",
  ],
  [
    "Taking notes can improves your memory.",
    "Taking notes can improve your memory.",
  ],
  [
    "The price of food might goes up again.",
    "The price of food might go up again.",
  ],
  [
    "Our classmates can to do their homework after school.",
    "Our classmates can do their homework after school.",
  ],
  [
    "Some teachers should to explain the rules again.",
    "Some teachers should explain the rules again.",
  ],
  [
    "We will going to study together next week.",
    "We will be going to study together next week.",
  ],
  [
    "She has being studying at this university since June.",
    "She has been studying at this university since June.",
  ],
  [
    "The students have being working all afternoon.",
    "The students have been working all afternoon.",
  ],
  [
    "The changes has being discussed since Tuesday.",
    "The changes have been discussed since Tuesday.",
  ],
  [
    "I believe that many people has being waiting for the bus.",
    "I believe that many people have been waiting for the bus.",
  ],
  ["This changes are temporary.", "These changes are temporary."],
  [
    "This rules are useful, but they has being ignored.",
    "These rules are useful, but they have been ignored.",
  ],
  [
    "We need to discuss all this problems before Friday.",
    "We need to discuss all these problems before Friday.",
  ],
  [
    "I spoke to several differents teachers about my schedule.",
    "I spoke to several different teachers about my schedule.",
  ],
  [
    "The number of students increase every year.",
    "The number of students increases every year.",
  ],
  [
    "The percentage of students increase every year.",
    "The percentage of students increases every year.",
  ],
  [
    "The percentage of students have increased since January.",
    "The percentage of students has increased since January.",
  ],
  [
    "While one group is ready, there is more courses available online.",
    "While one group is ready, there are more courses available online.",
  ],
  [
    "There was many people outside when we arrived.",
    "There were many people outside when we arrived.",
  ],
  [
    "While we were eating, my daughter find the phone she had lose.",
    "While we were eating, my daughter found the phone she had lost.",
  ],
  [
    "The customer didn't called because he think the office was closed.",
    "The customer didn't call because he thought the office was closed.",
  ],
  [
    "My mother often takes the train, but yesterday she drive.",
    "My mother often takes the train, but yesterday she drove.",
  ],
  [
    "When the teacher ask us yesterday, we had already chose a book.",
    "When the teacher asked us yesterday, we had already chosen a book.",
  ],
  [
    "I didn't realize that the people who came early didn't had a ticket.",
    "I didn't realize that the people who came early didn't have a ticket.",
  ],
  [
    "Two colleagues who didn't knew her were surprised.",
    "Two colleagues who didn't know her were surprised.",
  ],
  [
    "We had already left when the driver arrive yesterday.",
    "We had already left when the driver arrived yesterday.",
  ],
  [
    "I didn't realize how much the tickets costs.",
    "I didn't realize how much the tickets cost.",
  ],
  [
    "My colleagues don't know how much the courses costs.",
    "My colleagues don't know how much the courses cost.",
  ],
  [
    "The library close early because the computers is broken.",
    "The library closes early because the computers are broken.",
  ],
  [
    "When the instructor start last week, the courses was full.",
    "When the instructor started last week, the courses were full.",
  ],
  [
    "The museum don't open until the staff arrive.",
    "The museum doesn't open until the staff arrive.",
  ],
  [
    "I don't know how the new phones works.",
    "I don't know how the new phones work.",
  ],
  [
    "We haven't saw them since they move to Paris in 2018.",
    "We haven't seen them since they moved to Paris in 2018.",
  ],
  [
    "When she asked how the machine work, the student didn't answered.",
    "When she asked how the machine works, the student didn't answer.",
  ],
  [
    "I can't remember when my sister first arrive last month.",
    "I can't remember when my sister first arrived last month.",
  ],
  [
    "If we had knew the answer, we would have took the earlier bus.",
    "If we had known the answer, we would have taken the earlier bus.",
  ],
  [
    "The mechanic hasn't came yet, although we have already wrote to him.",
    "The mechanic hasn't come yet, although we have already written to him.",
  ],
  [
    "We haven't saw the email because the assistant didn't sent it.",
    "We haven't seen the email because the assistant didn't send it.",
  ],
  [
    "I didn't understood why my phone was broken.",
    "I didn't understand why my phone was broken.",
  ],
  [
    "My colleagues haven't spoke to the editor since he left.",
    "My colleagues haven't spoken to the editor since he left.",
  ],
  [
    "The teacher haven't gave us the grades yet.",
    "The teacher hasn't given us the grades yet.",
  ],
  [
    "The assistant couldn’t found the letter because the editor had lose it.",
    "The assistant couldn’t find the letter because the editor had lost it.",
  ],
  [
    "Have her son ever rode a horse before?",
    "Has her son ever ridden a horse before?",
  ],
  [
    "Has the students chose their courses?",
    "Have the students chosen their courses?",
  ],
  [
    "How long have this machine be in the office?",
    "How long has this machine been in the office?",
  ],
  [
    "Why does those customers wants to speak to the manager?",
    "Why do those customers want to speak to the manager?",
  ],
  [
    "Do this form asks for your address?",
    "Does this form ask for your address?",
  ],
  [
    "Did the instructor forgot to sent the notes?",
    "Did the instructor forget to send the notes?",
  ],
  [
    "Could she brings the receipt before the office close?",
    "Could she bring the receipt before the office closes?",
  ],
  [
    "She has never chose her own courses.",
    "She has never chosen her own courses.",
  ],
  [
    "When we arrived at the station, we had already ate breakfast.",
    "When we arrived at the station, we had already eaten breakfast.",
  ],
  [
    "My parents doesn’t know where the office is.",
    "My parents don’t know where the office is.",
  ],
  [
    "If he want to returned the books, he can calls the library.",
    "If he wants to return the books, he can call the library.",
  ],
  [
    "We weren't able to attended the meeting because the computers was broken.",
    "We weren't able to attend the meeting because the computers were broken.",
  ],
  [
    "She had to came back because she had leave her phone in the car.",
    "She had to come back because she had left her phone in the car.",
  ],
  [
    "I didn't know that the museum open at ten.",
    "I didn't know that the museum opens at ten.",
  ],
  [
    "The manager asked if I had ever broke a promise.",
    "The manager asked if I had ever broken a promise.",
  ],
  [
    "He told me how to fixed the lock after I had broke it.",
    "He told me how to fix the lock after I had broken it.",
  ],
  [
    "We should have receive the books yesterday, but the courier didn't arrived.",
    "We should have received the books yesterday, but the courier didn't arrive.",
  ],
  [
    "We’ve ate lunch, but we haven’t drank the coffee.",
    "We’ve eaten lunch, but we haven’t drunk the coffee.",
  ],
  [
    "Our driver didn't expected the trip to takes so long.",
    "Our driver didn't expect the trip to take so long.",
  ],
  [
    "If the repairs was too expensive, she couldn't paid the invoice.",
    "If the repairs were too expensive, she couldn't pay the invoice.",
  ],
  [
    "I wish I had wrote down the number.",
    "I wish I had written down the number.",
  ],
  [
    "We need a extra copy before the branch close for the weekend.",
    "We need an extra copy before the branch closes for the weekend.",
  ],
  [
    "Please let me to know whether the assistant can picks up the forms.",
    "Please let me know whether the assistant can pick up the forms.",
  ],
  [
    "She should to ask the director before she send the package.",
    "She should ask the director before she sends the package.",
  ],
  [
    "We have finished the work, and the customer have approved the invoice.",
    "We have finished the work, and the customer has approved the invoice.",
  ],
  [
    "They should have written the letter before he arrive yesterday.",
    "They should have written the letter before he arrived yesterday.",
  ],
  [
    "Yesterday, she write the report before the workshop.",
    "Yesterday, she wrote the report before the workshop.",
  ],
  ["We met after she leave yesterday.", "We met after she left yesterday."],
  [
    "Although she left yesterday, the professor still need her notes.",
    "Although she left yesterday, the professor still needs her notes.",
  ],
  [
    "The manager need more time because the order arrived yesterday.",
    "The manager needs more time because the order arrived yesterday.",
  ],
  [
    "When we hired a educator, she designed a engaging workshop.",
    "When we hired an educator, she designed an engaging workshop.",
  ],
  [
    "Our department asked an professor to review the course.",
    "Our department asked a professor to review the course.",
  ],
  [
    "The organizers chose an website for registration.",
    "The organizers chose a website for registration.",
  ],
  [
    "Although the supplier have sent the invoice, the manager still need a copy.",
    "Although the supplier has sent the invoice, the manager still needs a copy.",
  ],
  [
    "If the client approve the proposal, we can starts the project tomorrow.",
    "If the client approves the proposal, we can start the project tomorrow.",
  ],
  [
    "When the meeting end, she usually send the notes to the team.",
    "When the meeting ends, she usually sends the notes to the team.",
  ],
  [
    "The students was ready, but the instructor were still marking the exams.",
    "The students were ready, but the instructor was still marking the exams.",
  ],
  [
    "My supervisor don't agree with the figures because the results is incomplete.",
    "My supervisor doesn't agree with the figures because the results are incomplete.",
  ],
  [
    "The report have been send to the editor, but the figures still needs work.",
    "The report has been sent to the editor, but the figures still need work.",
  ],
  [
    "The proposal was approve yesterday, although the reviewers had wrote a detailed objection.",
    "The proposal was approved yesterday, although the reviewers had written a detailed objection.",
  ],
  [
    "If she had took the earlier train, she would have arrive on time.",
    "If she had taken the earlier train, she would have arrived on time.",
  ],
  [
    "We could have wrote a better report if we had knew about the changes.",
    "We could have written a better report if we had known about the changes.",
  ],
  [
    "He has already gave us an update, but we have not saw the final budget.",
    "He has already given us an update, but we have not seen the final budget.",
  ],
  [
    "The analyst did not checked the figures before she submitted the report.",
    "The analyst did not check the figures before she submitted the report.",
  ],
  [
    "Our customers doesn't receive the receipt unless the cashier prints it.",
    "Our customers don't receive the receipt unless the cashier prints it.",
  ],
  [
    "The student who wrote this article have also published a review.",
    "The student who wrote this article has also published a review.",
  ],
  [
    "The files that you sent yesterday is missing from the archive.",
    "The files that you sent yesterday are missing from the archive.",
  ],
  [
    "The results of the survey shows that the policy need more work.",
    "The results of the survey show that the policy needs more work.",
  ],
  [
    "The cost of these changes have increased because the supplier charge more.",
    "The cost of these changes has increased because the supplier charges more.",
  ],
  [
    "We need a updated estimate before the director can signs the contract.",
    "We need an updated estimate before the director can sign the contract.",
  ],
  [
    "She sent a urgent request, but the company did not responded.",
    "She sent an urgent request, but the company did not respond.",
  ],
  [
    "Although the report is ready, we still need an written explanation.",
    "Although the report is ready, we still need a written explanation.",
  ],
  [
    "The documents has been reviewed and the client have accepted our terms.",
    "The documents have been reviewed and the client has accepted our terms.",
  ],
  [
    "The report was reviewed, but it doesn't explains why the costs have risen.",
    "The report was reviewed, but it doesn't explain why the costs have risen.",
  ],
  [
    "Unless the customer confirms the address, the package cannot be deliver on time.",
    "Unless the customer confirms the address, the package cannot be delivered on time.",
  ],
  [
    "The final report will be publish after the reviewers has approved it.",
    "The final report will be published after the reviewers have approved it.",
  ],
] as const;
for (const draft of [
  "She described how the number of those who do exercise has changed.",
  "Not everyone who has children lives in the city.",
  "Everyone I know shares this opinion.",
  "The chart and the table of contents have been revised.",
  "More than one person has asked for help.",
  "The advantage of these changes is clear.",
  "The report explains why this changes the results.",
  "He knows that this works well.",
  "This shows the difference between the two countries.",
  "This increases the number of users.",
  "All this work takes time.",
  "I worry that this kind of question is difficult.",
  "Money and time are both important.",
  "The share of workers who live here has increased.",
  "There have been a number of changes in the city.",
  "There have been a lot of people waiting.",
  "There have been a few changes.",
  "There has been a series of improvements.",
  "These charts show what happened.",
  "The bar chart shows how much money was spent.",
  "Taking the can gives me an idea.",
  "Taking the old can gives me an idea.",
  // A noun can qualify another noun. Protect compounds and coordinated
  // subjects from corrections that depend on the head alone.
  "One of the main problem areas is pronunciation.",
  "One of the biggest challenge awards was presented yesterday.",
  "Household internet access and travel costs were falling.",
  "Where access were to be denied, an appeal would be possible.",
  "The report explains how broadband and internet access were measured.",
  "The purpose of a conference was to increase participation.",
  "Population growth was rising steadily.",
  "We should know what can influence us.",
  "The price of goods may depend from day to day on supply.",
  // These near misses use legitimate noun compounds, relative clauses
  // and collective readings where proximity alone gives the wrong number.
  "The number of household appliances rose in 2001.",
  "The number of student applications has increased.",
  "The number of student loan applications was lower than expected.",
  "A number of students in rural areas have new computers.",
  "A high percentage of households are connected.",
  "A large proportion of students live at home.",
  "The proportion of households with children and the number of cars have risen.",
  "The percentage of people who live in cities has increased.",
  "The number of families who have computers is rising.",
  "The number of households with access to the Internet was lower in 1997.",
  "The number of people with children and jobs is hard to measure.",
  "The number of visitors may rise from March to May.",
  "The number of students is expected to increase between 2026 and 2030.",
  "Between 1994 and 1998, the number of new cars did not grow.",
  "The growth of cities affects nearby villages.",
  "Internet access and transport were limited.",
  "Rural household income was higher last year.",
  "What does internet access mean to you?",
  "City households have more money than rural ones.",
  "Internet access was difficult in the countryside.",
  "People who had Internet access were more likely to travel.",
  "How many families with Internet access were surveyed?",
  "I know that people with Internet access were able to apply.",
  "This means that internet access is necessary.",
  "The report explains how the number of student visas has changed.",
  "My children make friends to learn new languages.",
  // A passive causative permits to, stop can express purpose, and
  // influence can be a noun. Keep these alternate analyses available.
  "The teachers were made to work on Sunday.",
  "The students were made to read a book.",
  "Having children makes parents more patient.",
  "I made my children sandwiches for lunch.",
  "We want to make children bookshelves for their rooms.",
  "You must stop to think before you speak.",
  "She stopped to read a newspaper.",
  "We decided to stop using plastic bags.",
  "Please stop waste from entering the river.",
  "We need to stop people from destroying trees.",
  "The weather could have been better.",
  "The first person to arrive must have had a key.",
  "The size of a reading group can vary from day to day.",
  "The outcome can depend from time to time on luck.",
  "Children depend on their parents.",
  "The influence on our lives has been significant.",
  "We should consider the influence on our environment.",
  "People have a positive influence on society.",
  "The effect on children is important.",
  "These policies may affect only a few people.",
  "Children have to think for themselves.",
  "I wonder if children will spend more time on the beach.",
  "Are you going to stop to buy some water?",
  "All this work takes time.",
  "I hope all this changes soon.",
  "The people whose lives we affect on a daily basis need support.",
  "Some school trips can affect on-campus activities.",
  "The table shows the number of daily visitors to the centre.",
  "The share of urban households has steadily risen since 1990.",
  "The one thing we must do is agree on a plan.",
  "What they need to do is think about the problem.",
  "One of the biggest challenges is thinking about the future.",
  "If internet access were free, everyone could study at home.",
  "Reading a living will gives us a sense of the patient's wishes.",
  "People is available in stores.",
  "The people is a concept in legal theory.",
  "I want to know whether someone is present.",
  "He is present when everyone is here.",
  "I believe that someone is present in the hall.",
  "Reading the will gives me a headache.",
  "Anyone who wishes to apply should contact the office.",
  "Most people say that money is important.",
  "Both companies are expanding.",
  "This research shows how the number of people who read books has fallen.",
  "I suggest that everyone have a chance to speak.",
  "I recommend that everyone share their ideas.",
  "It is essential that everyone be given a chance.",
  "Many students study during the week.",
  "She asked if everyone were ready.",
  "She wants to see whether everyone has arrived.",
  "My friends like playing tennis.",
  "That people have different interests is no surprise.",
  "Both the teacher and the student have agreed.",
  "People who work at night need quiet in the morning.",
  "What many people think is important to me.",
  "The number of people is growing.",
  "A number of students are waiting.",
  "One of my friends lives abroad.",
  "One of these problems is still unsolved.",
  "A group of people has gathered outside.",
  "The use of mobile phones has increased.",
  "The news is surprising.",
  "I told two students that school was closed.",
  "One of the students wants to join us.",
  "One of the people has been here before.",
  "Many people's lives have changed.",
  "Students' work is on display.",
  "People like to travel.",
  "Studying the habits of people is interesting.",
  "This changes everything.",
  "This shows how the software works.",
  "I believe that students are working hard.",
  "I hope that people will come.",
  "They know that rules are important.",
  "This means that the rules have changed.",
  "The metal can holds two litres.",
  "Every can has its own label.",
  "The will gives each child a share.",
  "Will taking notes improve my memory?",
  "Can taking notes improve my memory?",
  "What has being a teacher taught you?",
  "What has being ignored taught you about yourself?",
  "Being loved is a wonderful feeling.",
  "Students can do whatever they can to help.",
  "I did everything I could to convince them.",
  "I will do what I can to support the class.",
  "Every student's application has been accepted.",
  "There is more information in the book.",
  "There is more than one problem in the draft.",
  "The percentage of people who disagree has fallen.",
  "A large percentage of workers are happy.",
  "Most students go to school during the week.",
  "I hope these students get good grades.",
  "Students can volunteer to help other people.",
  "One in five students is left-handed.",
  "One in ten people has an allergy.",
  "How many people does this policy affect?",
  "Is there more time for questions?",
  "An increasing number of adults are working at home.",
  "The technical staff work in different rooms.",
  "School rules apply to everyone.",
  "Many people read the book last year.",
  "We heard that many students wanted to attend.",
  "The more people arrive, the worse the queues get.",
  "I want to know what kind of people he likes.",
])
  test("preserve learner constructions / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );
for (const [draft, expected] of revisions) {
  test("English clause review / " + draft, () => {
    const result = review(draft);
    expect(result.correction).toBe(expected);
    expect(result.response).toBe(draft);
    expect(result.verdict).toBe("not_assessed");
    expect(review(expected).correction).toBeNull();
    const translated = review(draft, "fa");
    expect(translated.correction).toBe(expected);
    expect(
      translated.points.every((p) => /\p{Script=Arabic}/u.test(p.explanation)),
    ).toBe(true);
  });
}
for (const clean of [
  "Do the bus drivers work here?",
  "Do the office workers know it?",
  "Do the train tickets cost more?",
  "Does the students' union sell books?",
  "They didn't found the company.",
  "They didn't felt the wool.",
  "Did they found the university?",
  "The report states that the students have paid leave.",
  "Have the student loans been paid?",
  "I can guarantee the manager and the director are both here.",
  "I have heard my sister and her husband are moving.",
  "I believe the manager and the director have both arrived.",
  "The class were talking when the bell rang.",
  "The class have completed the test, but they need more time.",
  "Have the staff taken their lunch break yet?",
  "We have leave this month.",
  "She had leave to travel.",
  "Did you saw the wood?",
  "Can the student passes still be used next month?",
  "Do the customer reviews help you make a decision?",
  "What does the report say about the new policy?",
  "Which documents has the client sent?",
  "Do your parents have paid leave?",
  "I have work and she has time.",
  "She can't saw the boards because the workshop is locked.",
  "They agreed to use the old system.",
  "The supervisor recommended that we leave early.",
  "Our team haven't received the documents yet.",
  "Did the student who wrote this article win a prize?",
  "You should go to work before the rain starts.",
  "She has to work late if the deadline changes.",
  "I wonder whether the office and the school are open.",
  "Although she is ready, the report and the invoice are overdue.",
  "If the report is correct, the manager and the director have a problem.",
  "The report, the invoice, and the contract are ready.",
  "The reason is that the manager and the customer have agreed.",
  "She is ready. The editor and the writer are here.",
  "It cost me a lot, but I bought it anyway.",
  "After I got home, she read the email aloud.",
  "The manager read the report and wrote to the director.",
  "We will have work to do if they change the schedule.",
  "She will have leave in May if she requests it.",
  "The updated report and the invoice have arrived.",
  "Despite the delay, the student work on display impressed me.",
  "The student drive for donations raised money and attracted volunteers.",
  "The problem is process, not technology.",
  "They have a saw in the workshop and they also have wood.",
  "She needs an MRI and a USB cable.",
  "The office is on a one-way street, near a European restaurant.",
  "The client needs an honest answer and a useful solution.",
  "If she were in charge, she would change the policy.",
  "I wish the report were available today.",
  "The supervisor and the manager have agreed on a solution.",
  "The students and I were ready when the call came.",
  "The class were discussing their different views.",
  "The research team have submitted their findings.",
  "The student work on display impressed the visitors.",
  "The project lead will publish an update tomorrow.",
  "The report covers both years and the figures support its claims.",
  "The department recommends that the student submit a new draft.",
  "It is essential that he attend the meeting.",
  "What she does need is more time.",
  "The documents we have sent are out of date.",
  "The author who the students admire is here.",
  "They have written reports and several other documents on file.",
  "We have paid staff and trained volunteers.",
  "The company can process an order today.",
  "The analyst will have access to the data tomorrow.",
  "I have read the book and she has read it too.",
  "They have red tape in their office.",
  "We do research, but they do interviews.",
  "She is responsible for a university project and an honest review.",
  "If the information is useful, we can use it in the proposal.",
  "A number of applicants have asked for an extension.",
  "The number of participants has increased.",
  "They can saw the boards if they have time.",
  "The company is complete by design.",
  "An employee’s rights are protected under this policy.",
  "I would have the report reviewed before we submit it.",
  "The students who attend the seminar are tired.",
  "The employees who work at the bank have arrived.",
  "What the professor and the student have in common is curiosity.",
  "You and she have a lot in common.",
  "The results of the survey and the cost of the study have both been published.",
])
  test("English clause review preserves / " + clean, () => {
    expect(review(clean).correction).toBeNull();
  });

// A restrictive relative clause can contain a distinct nominal subject and
// a finished time adjunct. The matrix verb belongs to the matrix head.
test("relative clause with independent nominal subject and time adjunct", () => {
  expect(
    review(
      "The report that my colleagues wrote last week contain several mistake.",
    ).correction,
  ).toBe(
    "The report that my colleagues wrote last week contains several mistakes.",
  );
  expect(
    review(
      "The reports that my colleagues wrote last week contain several mistakes.",
    ).correction,
  ).toBeNull();
  expect(
    review(
      "The report that my colleagues wrote last week contains several mistakes.",
    ).correction,
  ).toBeNull();
});
