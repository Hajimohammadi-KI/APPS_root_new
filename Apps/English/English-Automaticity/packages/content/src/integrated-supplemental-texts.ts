/** Original, distinct passages for the eight supplementary units at each level. */
const pair = (listening: string, reading: string) => ({ listening, reading });

export const supplementalSkillTexts: Readonly<
  Record<string, Readonly<{ listening: string; reading: string }>>
> = {
  "a1-family": pair(
    "My sister Sara lives near me. On Saturday we visit our parents and cook lunch together. My brother works that day, but he joins us in the evening.",
    "The community centre has a family afternoon on Sunday. Children can play games, and parents can meet their neighbours. The event starts at two and is free.",
  ),
  "a1-home": pair(
    "Welcome to my home. The kitchen is next to the living room, and my desk is near the window. There are two plants on the table.",
    "Room for rent: The room is small but bright. It has a bed and a desk. The bus stop is opposite the house, and the kitchen is shared.",
  ),
  "a1-food": pair(
    "Hello. I would like a bowl of soup and some bread, please. Can I have water too? My friend wants a cheese sandwich and tea.",
    "Today's café menu has tomato soup, rice and a vegetable sandwich. Soup costs four pounds. The café is open from eight until three, and water is free.",
  ),
  "a1-directions": pair(
    "Excuse me, where is the station? Walk straight to the bank, then turn left. The station is opposite the park, next to the small supermarket.",
    "The library is on King Street. From the bus stop, go right and walk past the school. The library is between the bakery and the post office.",
  ),
  "a1-weather": pair(
    "It is cold and rainy this morning, so I am wearing my blue coat. The weather may be sunny later, but I have an umbrella in my bag.",
    "Today's weather: Rain in the morning and sun in the afternoon. The temperature is ten degrees. Take a jacket if you go outside early.",
  ),
  "a1-health": pair(
    "Hello, I have a headache and I feel tired today. Can I speak to the pharmacist? I want to ask which medicine is suitable for me.",
    "The health centre is open on weekdays from nine to five. Call the reception desk to make an appointment. Bring a list of your medicines with you.",
  ),
  "a1-free-time": pair(
    "I enjoy walking by the river on Sunday mornings. My friend likes music, so we sometimes go to a concert after our walk. Would you like to join us?",
    "The town walking group meets at the park gate every Saturday. The walk starts at ten and takes one hour. New members are welcome; please bring water.",
  ),
  "a1-transport": pair(
    "A return ticket to Oxford, please. The next train leaves from platform three at ten thirty. Thank you; I will wait by the information board.",
    "The bus to the airport leaves from stop B at half past nine. Buy your ticket at the machine before you get on. The journey takes forty minutes.",
  ),
  "a2-home-change": pair(
    "We moved to a smaller flat last month. It is closer to my work, so I now walk instead of taking the bus. Our old flat had a bigger kitchen.",
    "Before her move, Lila lived above a busy shop. Her new neighbourhood is quieter and has a park nearby, although the rent is slightly higher than before.",
  ),
  "a2-celebration": pair(
    "Let's have the party on Friday evening because most guests are free then. I'll make the food, and Sam can bring drinks. Please invite your cousin too.",
    "For Maya's birthday, the family booked a room for Saturday afternoon. Her brother will decorate it, while her friends will bring cakes. Maya does not know about the plan yet.",
  ),
  "a2-learning": pair(
    "I write new words in a small notebook and review them on the bus. This helps me remember them because I use each word in a sentence later.",
    "Amir used to study only at weekends. Now he practises for fifteen minutes every morning and checks difficult words again after a few days. He finds the shorter sessions easier to keep.",
  ),
  "a2-workday": pair(
    "My shift starts at seven, but the first bus arrives at ten past. Could I start thirty minutes later on Tuesdays? I can stay later to finish my work.",
    "The shop changed its delivery time from Monday to Tuesday. Two workers could not change their shifts, so the manager asked the team to make a new schedule together.",
  ),
  "a2-technology": pair(
    "My phone cannot connect to the internet, although the screen shows the network. I have restarted it once. Could you check whether I entered the correct password?",
    "If the printer does not respond, first check that it is switched on. Then look for a paper warning on the screen. If the problem continues, ask the office technician.",
  ),
  "a2-local-area": pair(
    "You should visit the market near the river. It is smaller than the city market, but the sellers are friendly and the vegetables are fresh. Go early on Saturday.",
    "The town park has a new playground and a café. Families like its quiet paths, but the car park fills quickly at weekends. Visitors can also reach it by bus.",
  ),
  "a2-news": pair(
    "Yesterday a storm closed the bridge for two hours. Workers checked it in the afternoon and found no damage. Buses started using the bridge again before the evening rush.",
    "A local school collected books for a new reading room. First, families donated more than two hundred books. Later, volunteers sorted them and invited children to choose their favourites.",
  ),
  "a2-environment": pair(
    "We could take reusable bags to the market instead of buying a new bag each time. I already have two at home, so I'll leave one by the door.",
    "The apartment building now has separate bins for paper and food waste. Residents asked for clear labels because the old signs were confusing. The new labels include pictures.",
  ),
  "b1-travel-choice": pair(
    "The train costs more than the coach, but it arrives an hour earlier. Since the meeting begins at nine, I suggest taking the train and booking tickets together.",
    "A group compared two routes to the coast. The coach was cheaper and direct, while the train required one change but offered a shorter journey. They chose the train because two travellers needed to return early.",
  ),
  "b1-community": pair(
    "The playground is popular, but there are no seats for parents or older residents. Could the council add two benches and keep the path clear for wheelchairs?",
    "Residents asked for better lighting on the path to the community hall. The council agreed to survey the route first and publish the estimated cost before deciding on the work.",
  ),
  "b1-culture": pair(
    "In my family we share a special meal at the start of spring. Each person brings a dish, and we tell stories about the past year. Other families may celebrate differently.",
    "A local festival welcomes both long-term residents and newcomers. Its organisers explain the meaning of each activity, while reminding visitors that customs vary between families and regions.",
  ),
  "b1-money": pair(
    "I can afford the bicycle if I wait until next month, but buying it now would leave too little for rent. I'll save a little more and compare repair costs first.",
    "Nora listed her monthly expenses before choosing an evening course. After paying for housing and transport, she found that the cheaper course fit her budget without using her emergency savings.",
  ),
  "b1-media": pair(
    "The headline says the park will close, but the council's notice only mentions repairs to one entrance. Let's check the date and read the full announcement before sharing it.",
    "A photograph of a flooded street appeared beside a story about the town. A reader checked its original caption and discovered that the picture was taken in another city two years earlier.",
  ),
  "b1-relationships": pair(
    "I'm sorry I cancelled our meeting without explaining. I had to take my mother to an appointment. Could we meet on Thursday instead, or would Friday suit you better?",
    "After a misunderstanding, two colleagues agreed to discuss deadlines at the beginning of each week. They also decided to tell each other early when a task might take longer than expected.",
  ),
  "b1-public-service": pair(
    "I applied for a library card online last week, but I haven't received a confirmation. Could you tell me whether you need another document or whether I should simply wait?",
    "To register at the local library, residents bring proof of address and a photo identity document. The card is free, and staff can help people who cannot complete the online form.",
  ),
  "b1-future-goal": pair(
    "I want to train as a teaching assistant next year. First I need to improve my English, so I have joined a weekly class and will volunteer at a school.",
    "Ravi plans to change careers, but he cannot leave his current job immediately. He will attend an evening course, talk to people in the field, and review his options after six months.",
  ),
  "b2-health-policy": pair(
    "The proposed clinic would shorten journeys for some residents, but staffing it may draw nurses away from existing services. Before approving the plan, we need evidence about both access and capacity.",
    "A council is considering a mobile clinic for rural areas. Supporters expect shorter travel times, while critics question whether occasional visits would provide continuity of care. A pilot will compare attendance and follow-up rates.",
  ),
  "b2-education-change": pair(
    "Reducing the number of exams could give teachers more time for feedback. However, we should ask students and staff how progress would be assessed before replacing the current system.",
    "A school plans to combine final exams with a portfolio of work. Families welcomed the broader evidence, but teachers requested training and protected time to mark portfolios consistently.",
  ),
  "b2-consumer-rights": pair(
    "The kettle stopped working after three weeks, and I have the receipt. I would prefer a replacement, but if that is unavailable, could we discuss another suitable remedy?",
    "A customer reported that a repaired laptop failed again. The shop asked to inspect it and offered a temporary device while investigating. The customer kept copies of the receipt and correspondence.",
  ),
  "b2-urban-life": pair(
    "Building near the station could reduce car journeys, but higher rents might push existing residents away. Any plan should consider affordable housing alongside transport and public space.",
    "Two proposals would add homes to the town centre. One preserves a public square but provides fewer flats; the other adds more housing while reducing open space. Residents have asked for independent cost estimates.",
  ),
  "b2-culture-review": pair(
    "The film's quiet ending is effective because it leaves the disagreement unresolved. Some viewers may find that frustrating, but the restraint gives the audience room to interpret both characters.",
    "The exhibition pairs personal letters with official records. Its strongest section shows where the accounts disagree, although the limited captions make some historical context difficult for visitors to follow.",
  ),
  "b2-risk": pair(
    "A delay is possible if the supplier misses its next delivery, but we do not yet know how likely that is. We should prepare an alternative without describing the risk as certain.",
    "A project team identified a dependency on one contractor. It recorded the potential impact, asked for a delivery update, and prepared a backup plan. The assessment will be revised when more information arrives.",
  ),
  "b2-collaboration": pair(
    "Our handovers have been late because responsibilities were unclear, not because one person refused to help. Let's agree who owns each task and raise problems before the deadline.",
    "After repeated missed handovers, a team mapped its workflow. Members discovered that two people assumed the other would send the final file. They introduced a named owner and a short weekly check-in.",
  ),
  "b2-data-story": pair(
    "Attendance rose from forty to fifty people after the timetable changed. That is an increase, but the numbers alone do not show whether the new timetable caused it.",
    "A report shows that library visits increased in spring and fell slightly in summer. The authors note that opening hours also changed, so they avoid attributing the trend to a single cause.",
  ),
  "c1-policy-brief": pair(
    "Both proposals could improve access, but the cheaper option depends on volunteers whose availability is uncertain. I recommend a limited pilot, with clear staffing costs and a review before any expansion.",
    "A briefing compares extending existing bus routes with introducing a demand-responsive service. The first offers predictable timetables; the second may reach isolated households. Neither proposal has yet demonstrated long-term financial feasibility.",
  ),
  "c1-research-critique": pair(
    "The study uses a transparent method, but its small convenience sample limits the conclusions. A replication with participants from other settings would help establish whether the pattern is more general.",
    "Researchers reported improved performance after a short training programme. Because there was no comparison group, the report treats the result as preliminary and calls for a controlled follow-up rather than claiming causation.",
  ),
  "c1-conflict": pair(
    "Both teams want reliable delivery, although one prioritises speed and the other needs more review time. Could we agree on a small set of urgent cases and a shared escalation process?",
    "A mediator summarised the disagreement without assigning blame. The teams then separated their common goal from their different concerns and agreed to test a revised handover for one month.",
  ),
  "c1-ethics-case": pair(
    "Publishing the data might benefit research, but participants did not agree to this new use. We should examine whether a less intrusive approach could answer the question before seeking renewed consent.",
    "A project can improve access to a service, but its proposed monitoring may collect more information than necessary. The review asks whether the same benefit can be achieved with fewer personal data.",
  ),
  "c1-public-talk": pair(
    "Think of the model as a map: it highlights some features but leaves others out. That analogy helps explain its limits, although a map cannot capture the uncertainty in every prediction.",
    "A scientist rewrote a technical summary for a public meeting. She replaced an unexplained acronym, retained the range of uncertainty, and added an example without presenting the preliminary result as a settled fact.",
  ),
  "c1-literary-view": pair(
    "The repeated image of a closed door may suggest exclusion, though it could also reflect the narrator's desire for privacy. The final paragraph supports both readings without resolving the tension.",
    "A reviewer interprets the story's shifting viewpoint as a challenge to the narrator's certainty. Another reading sees it as a record of changing memory. Both draw on the same scene but emphasise different details.",
  ),
  "c1-strategy": pair(
    "The proposal assumes demand will rise steadily, yet its budget contains no provision for a downturn. Could we test a lower-demand scenario before committing to the full expansion?",
    "A company delayed a planned expansion after finding that its forecast depended on one major customer. The revised plan uses smaller stages and identifies what evidence would justify each decision.",
  ),
  "c1-cross-cultural": pair(
    "Silence in the meeting may mean that colleagues are considering the proposal, not necessarily that they agree. Let's invite written questions as well as leaving time for discussion.",
    "An international team noticed that some members raised concerns privately rather than in meetings. Instead of treating one approach as correct, they agreed on several ways to give feedback and explain decisions.",
  ),
  "c2-expert-debate": pair(
    "One speaker argues that early action limits long-term risk; another says the evidence is too uncertain to justify a permanent commitment. The chair proposes a reversible trial and asks what result would change each expert's view.",
    "The panel agreed that the current system has weaknesses but disagreed on the remedy. One member favoured immediate reform, while another requested independent evaluation first. Their shared concern was accountability, not agreement about the timing of change.",
  ),
  "c2-legal-meaning": pair(
    "The proposed clause permits access for urgent repairs, but the exception does not define who decides what is urgent. Before relying on it, the parties should clarify that decision process with qualified advisers.",
    "A draft agreement allows an exception when advance notice is impracticable. The review notes that this condition is narrower than simple inconvenience and recommends defining how the decision and subsequent notice will be recorded.",
  ),
  "c2-crisis": pair(
    "We have confirmed that the service is unavailable in one district, but the cause remains under investigation. Teams are checking the wider network, and we will provide another update at six even if some details are still uncertain.",
    "An organisation's first statement distinguished verified disruption from unconfirmed reports. It explained what assistance was available, named the team responsible for updates, and avoided promising a restoration time before engineers had assessed the fault.",
  ),
  "c2-satire": pair(
    "The presenter praises a committee for solving a problem by forming another committee. Her exaggerated approval suggests criticism of delay, although listeners need the earlier context to understand the irony.",
    "In a satirical column, a writer calls a lengthy form a triumph of simplicity. The contrast between that praise and the form's complexity invites readers to question the institution's claim, rather than accept it literally.",
  ),
  "c2-multisource": pair(
    "The first witness places the meeting before lunch, whereas the email gives a later time. Until the calendar record is checked, we can report the disagreement but should not invent a single chronology.",
    "Two reports agree that a decision was postponed but differ about who requested the delay. A third document confirms the new date without identifying the requester, leaving that part of the account unresolved.",
  ),
  "c2-diplomacy": pair(
    "We recognise the urgency behind the proposal and share its broad aim. We do, however, have reservations about the timetable and would welcome a discussion of a phased approach before endorsing it.",
    "A delegation responded to a draft without rejecting the overall objective. It acknowledged the other party's concerns, identified an unresolved funding question, and suggested further talks before any binding commitment.",
  ),
  "c2-creative-voice": pair(
    "For the report, say that the train was delayed by twenty minutes. In a story, the same fact might become a tense wait on a cold platform; the change in voice must not turn twenty minutes into an hour.",
    "A writer recast a plain announcement as a brief dialogue and then as a formal notice. Both versions retained the same cancellation date, even though their rhythm, vocabulary, and relationship with the reader differed.",
  ),
  "c2-oral-defence": pair(
    "Your objection concerns the sample rather than the measurement itself. I accept that the sample limits generalisation, but the claim was deliberately restricted to this group; a broader claim would require further evidence.",
    "During a thesis defence, a researcher distinguished a limitation from a contradiction. She acknowledged that the data came from one site, explained why that mattered, and proposed a comparison before extending her conclusion.",
  ),
};
