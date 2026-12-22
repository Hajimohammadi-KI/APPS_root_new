import type { PersonalItem } from "./personal-items";

// A cue constrains the requested form without displaying a model completion.
// Enumerate accepted variants explicitly so a loose word match never earns credit.
function gap(
  frame: string,
  answer: string,
  cue: string,
  ...variants: string[]
): PersonalItem {
  return { frame, answers: [answer, ...variants], cue };
}

// Keep adjacent pairs comparable for the four checks. New situations separate
// retrieval of the same pattern from recall of a sentence used in training.
export const personalEN: Record<string, readonly PersonalItem[]> = {
  // The first position is already occupied. Check whether the learner keeps normal subject–verb order.
  order: [
    gap(
      "After class, ___ in the lab.",
      "we will test the code",
      "the code / will / we / test",
    ),
    gap(
      "Tomorrow ___ at noon.",
      "I will call the bank",
      "call / the bank / I / will",
    ),
    gap(
      "After lunch, ___ in the office.",
      "I will check the figures",
      "the figures / check / will / I",
    ),
    gap(
      "Next week ___ by email.",
      "we will send the invitations",
      "the invitations / we / send / will",
    ),
    gap(
      "On Friday ___ with our group.",
      "we will discuss the paper",
      "discuss / we / the paper / will",
    ),
    gap(
      "Later ___ at the market.",
      "I will buy the fruit",
      "buy / I / will / the fruit",
    ),
    gap(
      "This evening ___ at home.",
      "I will finish the slides",
      "finish / will / the slides / I",
    ),
    gap(
      "On Monday ___ at reception.",
      "we will collect the badges",
      "the badges / collect / we / will",
    ),
  ],
  // Keep the connector outside the gap so that the learner supplies the full dependent clause.
  subordinate: [
    gap(
      "I stayed late because ___.",
      "the lab was busy",
      "busy / the lab / was",
    ),
    gap("If ___, we will walk home.", "the bus is full", "is / full / the bus"),
    gap(
      "We paused because ___.",
      "the screen was blank",
      "was / the screen / blank",
    ),
    gap(
      "If ___, I will take a taxi.",
      "the train is late",
      "late / is / the train",
    ),
    gap(
      "If ___, we can print the posters.",
      "the shop is open",
      "is / the shop / open",
    ),
    gap(
      "I called a colleague because ___.",
      "the file was missing",
      "missing / was / the file",
    ),
    gap(
      "We bought a map because ___.",
      "the route was unclear",
      "unclear / the route / was",
    ),
    gap(
      "If ___, we can start the interview.",
      "the room is free",
      "free / is / the room",
    ),
  ],
  // Require the auxiliary as well as the participle, alternating singular and plural subjects.
  bracket: [
    gap(
      "Our tutor ___ a new textbook.",
      "has written",
      "write · present perfect",
    ),
    gap("We ___ the final draft.", "have sent", "send · present perfect"),
    gap("I ___ my ticket at home.", "have left", "leave · present perfect"),
    gap(
      "The manager ___ a new date.",
      "has chosen",
      "choose · present perfect",
    ),
    gap("My sister ___ the last train.", "has taken", "take · present perfect"),
    gap("They ___ the missing files.", "have found", "find · present perfect"),
    gap(
      "We ___ permission to start.",
      "have received",
      "receive · present perfect",
    ),
    gap(
      "The research team ___ its goal.",
      "has reached",
      "reach · present perfect",
    ),
  ],
  // Contrast a subject with an object so a single pronoun strategy cannot pass both prompts.
  case: [
    gap("The library sent ___ a reminder.", "me", "I · personal pronoun"),
    gap(
      "The passes are on the desk. ___ are valid until May.",
      "They",
      "Replace the passes with a pronoun.",
    ),
    gap("My classmates waited for ___.", "us", "we · personal pronoun"),
    gap(
      "The printer is broken. ___ needs a new part.",
      "It",
      "Replace the printer with a pronoun.",
    ),
    gap(
      "The project begins tomorrow. ___ lasts six weeks.",
      "It",
      "Replace the project with a pronoun.",
    ),
    gap("The supervisor congratulated ___.", "her", "she · personal pronoun"),
    gap("I invited ___ to the workshop.", "them", "they · personal pronoun"),
    gap(
      "Mia and I are partners. ___ work together.",
      "We",
      "Replace Mia and I with a pronoun.",
    ),
  ],
  // Include sound-based exceptions such as hour and university alongside possessives.
  article: [
    gap("I need ___ hour to review the notes.", "an", "Indefinite article"),
    gap("She forgot ___ library card.", "her", "she · possessive"),
    gap("We sent ___ final report yesterday.", "our", "we · possessive"),
    gap("The team needs ___ useful example.", "a", "Indefinite article"),
    gap("I signed up for ___ university course.", "a", "Indefinite article"),
    gap("They locked ___ bicycles outside.", "their", "they · possessive"),
    gap("He uploaded ___ revised abstract.", "his", "he · possessive"),
    gap("We received ___ urgent request.", "an", "Indefinite article"),
  ],
  // Singular and plural head nouns both require the same uninflected adjective.
  adjective: [
    gap("The article contains two ___.", "clear examples", "example / clear"),
    gap("I need a ___ for the interview.", "quiet room", "room / quiet"),
    gap("We used a ___ to check the data.", "simple method", "method / simple"),
    gap("The café has three ___.", "small tables", "table / small"),
    gap(
      "I found several ___ in the archive.",
      "useful documents",
      "document / useful",
    ),
    gap("We hired a ___ for the trip.", "local guide", "guide / local"),
    gap(
      "The presenter drew a ___ on the board.",
      "large circle",
      "circle / large",
    ),
    gap("The team fixed two ___.", "minor problems", "problem / minor"),
  ],
  // Vary the number in the sentence instead of asking the learner to repeat the cue.
  declension: [
    gap("We tested two ___ today.", "batteries", "battery"),
    gap("I bought one ___ for my desk.", "box", "boxes"),
    gap("There is one ___ left to inspect.", "device", "devices"),
    gap("The city has three public ___.", "libraries", "library"),
    gap("I met two ___ at the conference.", "researchers", "researcher"),
    gap("Only one ___ was late.", "delivery", "deliveries"),
    gap("Our team needs one more ___.", "copy", "copies"),
    gap("We checked three ___ before the trip.", "addresses", "address"),
  ],
  // Allow both on and upon where they preserve the intended collocation.
  preposition: [
    gap(
      "The final grade depends ___ the project.",
      "on",
      "Complete the verb with a preposition.",
      "upon",
    ),
    gap(
      "I applied ___ a scholarship.",
      "for",
      "Complete the verb with a preposition.",
    ),
    gap(
      "We listened ___ the instructions.",
      "to",
      "Complete the verb with a preposition.",
    ),
    gap(
      "She insisted ___ paying for dinner.",
      "on",
      "Complete the verb with a preposition.",
      "upon",
    ),
    gap(
      "I apologised ___ the delay.",
      "for",
      "Complete the verb with a preposition.",
    ),
    gap(
      "He specialises ___ data analysis.",
      "in",
      "Complete the verb with a preposition.",
    ),
    gap(
      "These headphones belong ___ my flatmate.",
      "to",
      "Complete the verb with a preposition.",
    ),
    gap(
      "We succeeded ___ finding a quieter room.",
      "in",
      "Complete the verb with a preposition.",
    ),
  ],
  // Require the object pronoun in the middle, not merely the correct particle.
  separable: [
    gap("Here is the form. Please ___.", "fill it in", "fill in · use it"),
    gap(
      "The parcels are ready. Can you ___?",
      "pick them up",
      "pick up · use them",
    ),
    gap(
      "The music is too loud. Please ___.",
      "turn it down",
      "turn down · use it",
    ),
    gap(
      "The files are important. We should ___.",
      "back them up",
      "back up · use them",
    ),
    gap(
      "The cups are clean. Please ___.",
      "put them away",
      "put away · use them",
    ),
    gap(
      "The project needs a plan. Can you ___?",
      "draw it up",
      "draw up · use it",
    ),
    gap(
      "The lights are still on. Please ___.",
      "switch them off",
      "switch off · use them",
    ),
    gap(
      "I do not know that word. I will ___.",
      "look it up",
      "look up · use it",
    ),
  ],
  // An inflected cue forces a return to the bare verb rather than direct copying.
  modal: [
    gap(
      "The team must ___ the report today.",
      "submit",
      "submits · use the right verb form",
    ),
    gap(
      "You should ___ an earlier train.",
      "take",
      "taking · use the right verb form",
    ),
    gap(
      "We might ___ more time for the test.",
      "need",
      "needs · use the right verb form",
    ),
    gap(
      "The assistant must ___ the door.",
      "close",
      "closed · use the right verb form",
    ),
    gap(
      "The manager may ___ the proposal.",
      "accept",
      "accepted · use the right verb form",
    ),
    gap(
      "I should ___ the appointment.",
      "confirm",
      "confirming · use the right verb form",
    ),
    gap(
      "We must ___ these results carefully.",
      "check",
      "checked · use the right verb form",
    ),
    gap(
      "The bus might ___ late.",
      "arrive",
      "arrives · use the right verb form",
    ),
  ],
  // Each pair combines past do-support and inversion of an existing modal.
  connector: [
    gap(
      "Only after the lecture ___ the diagram.",
      "did I understand",
      "I / understand · simple past",
    ),
    gap(
      "Only with this key ___ the gate.",
      "can we unlock",
      "we / unlock / can",
    ),
    gap(
      "Only then ___ the missing page.",
      "did we notice",
      "we / notice · simple past",
    ),
    gap("Only on Fridays ___ early.", "can I leave", "I / leave / can"),
    gap("Only with a permit ___ here.", "can you park", "park / can / you"),
    gap(
      "Only after the trial ___ the problem.",
      "did the team identify",
      "the team / identify · simple past",
    ),
    gap(
      "Only at the station ___ my mistake.",
      "did I realise",
      "I / realise · simple past",
      "did I realize",
    ),
    gap(
      "Only by comparing the groups ___ the effect.",
      "can we measure",
      "measure / we / can",
    ),
  ],
  // A completed relative clause needs exactly one subject and one occurrence of its object.
  relative: [
    gap(
      "This is the tutor ___ statistics.",
      "who teaches",
      "She teaches statistics. Join with who.",
    ),
    gap(
      "Here is the draft ___ yesterday.",
      "that I submitted",
      "I submitted it yesterday. Join with that.",
    ),
    gap(
      "The bike ___ has a flat tyre.",
      "that I borrowed",
      "I borrowed it. Join with that.",
    ),
    gap(
      "I thanked the colleague ___ the workshop.",
      "who organised",
      "He organised the workshop. Join with who.",
      "who organized",
    ),
    gap(
      "The student ___ French lives nearby.",
      "who studies",
      "She studies French. Join with who.",
    ),
    gap(
      "This is the camera ___ last week.",
      "that we bought",
      "We bought it last week. Join with that.",
    ),
    gap(
      "The paper ___ has been accepted.",
      "that we revised",
      "We revised it. Join with that.",
    ),
    gap(
      "I know a nurse ___ at the clinic.",
      "who works",
      "He works at the clinic. Join with who.",
    ),
  ],
  // Pair a question with do-support and a question with be to test both transformations.
  indirect: [
    gap(
      "Do you know when ___?",
      "the library opens",
      "When does the library open?",
    ),
    gap("I wonder where ___.", "my keys are", "Where are my keys?"),
    gap(
      "Please tell me how much ___.",
      "the ticket costs",
      "How much does the ticket cost?",
    ),
    gap(
      "I am not sure when ___.",
      "the interview is",
      "When is the interview?",
    ),
    gap(
      "Can you tell me where ___?",
      "the lecture hall is",
      "Where is the lecture hall?",
    ),
    gap("I forget when ___.", "the shop closes", "When does the shop close?"),
    gap(
      "Could you explain how ___?",
      "the filter works",
      "How does the filter work?",
    ),
    gap("I wonder why ___.", "the office is empty", "Why is the office empty?"),
  ],
  // Use common collocations with explicit lexical constraints where several verbs would fit.
  wording: [
    gap(
      "We need to ___ before the deadline.",
      "make a decision",
      "decision · use the usual verb and an article",
      "take a decision",
    ),
    gap(
      "I need to ___ for the seminar.",
      "do some research",
      "some research · supply the usual verb",
      "conduct some research",
      "carry out some research",
    ),
    gap(
      "We hope to ___ on the new schedule.",
      "reach an agreement",
      "agreement · use the verb beginning with r and an article",
    ),
    gap(
      "Please ___ of the new address.",
      "make a note",
      "note · use the verb beginning with m and an article",
    ),
    gap(
      "Can we ___ before the next interview?",
      "take a break",
      "break · use the verb beginning with t and an article",
    ),
    gap(
      "I would like to ___ for Friday.",
      "make a reservation",
      "reservation · use the verb beginning with m and an article",
    ),
    gap(
      "Please ___ to the units in this table.",
      "pay attention",
      "attention · supply the usual verb",
    ),
    gap(
      "We need to ___ before the trial.",
      "make a prediction",
      "prediction · use the verb beginning with m and an article",
    ),
  ],
  // Placement can choose these narrower topics on the very first day.
  // Keep their level-specific constructions visible in each of the four pairs.
  // Require both can and the bare infinitive in short everyday statements.
  ability: [
    gap(
      "I ___ across the pool.",
      "can swim",
      "swim · say what is possible with can",
    ),
    gap("She ___ a bike.", "can ride", "ride · say what is possible with can"),
    gap(
      "He ___ my name.",
      "can spell",
      "spell · say what is possible with can",
    ),
    gap(
      "We ___ the bags.",
      "can carry",
      "carry · say what is possible with can",
    ),
    gap(
      "They ___ the piano.",
      "can play",
      "play · say what is possible with can",
    ),
    gap("I ___ the board.", "can see", "see · say what is possible with can"),
    gap("You ___ the map.", "can read", "read · say what is possible with can"),
    gap(
      "My friend ___ dinner.",
      "can cook",
      "cook · say what is possible with can",
    ),
  ],
  // Balance a count noun with a mass noun in each check.
  quantity: [
    gap(
      "How ___ do you have in your bag?",
      "many receipts",
      "receipt · ask for the number",
    ),
    gap(
      "How ___ do we need for the soup?",
      "much water",
      "water · ask for the amount",
    ),
    gap(
      "How ___ is left before class?",
      "much time",
      "time · ask for the amount",
    ),
    gap(
      "How ___ are in the report?",
      "many pages",
      "page · ask for the number",
    ),
    gap(
      "How ___ are free in the office?",
      "many desks",
      "desk · ask for the number",
    ),
    gap(
      "How ___ do you want in your tea?",
      "much milk",
      "milk · ask for the amount",
    ),
    gap(
      "How ___ can we spend on books?",
      "much money",
      "money · ask for the amount",
    ),
    gap(
      "How ___ did you invite to the meeting?",
      "many classmates",
      "classmate · ask for the number",
    ),
  ],
  // Keep the required tense explicit so optional backshift cannot affect the comparison.
  reported: [
    gap(
      "My tutor asked why ___ the topic.",
      "I had changed",
      "change / I · past perfect",
    ),
    gap(
      "She asked where ___ the car.",
      "we had parked",
      "park / we · past perfect",
    ),
    gap(
      "The manager asked when ___ the contract.",
      "they had signed",
      "sign / they · past perfect",
    ),
    gap(
      "He asked why ___ the lecture.",
      "I had missed",
      "miss / I · past perfect",
    ),
    gap(
      "My neighbour asked where ___ the parcel.",
      "she had left",
      "leave / she · past perfect",
    ),
    gap(
      "The examiner asked how ___ the samples.",
      "we had selected",
      "select / we · past perfect",
    ),
    gap(
      "She asked why ___ the order.",
      "he had cancelled",
      "cancel / he · past perfect",
      "he had canceled",
    ),
    gap("They asked where ___ the key.", "I had put", "put / I · past perfect"),
  ],
  // A fronted negative tests inversion as well as the participle, across different subjects.
  negative: [
    gap(
      "Never before ___ such a detailed map.",
      "have I seen",
      "see / I · present perfect",
    ),
    gap(
      "Never before ___ such an early start.",
      "have we made",
      "make / we · present perfect",
    ),
    gap(
      "Never before ___ such a complex report.",
      "have I written",
      "write / I · present perfect",
    ),
    gap(
      "Never before ___ so many applications.",
      "have they received",
      "receive / they · present perfect",
    ),
    gap(
      "Never before ___ such a steep hill.",
      "have we climbed",
      "climb / we · present perfect",
    ),
    gap(
      "Never before ___ such a large class.",
      "has she taught",
      "teach / she · present perfect",
    ),
    gap(
      "Never before ___ such a low error rate.",
      "has he achieved",
      "achieve / he · present perfect",
    ),
    gap(
      "Never before ___ so far in one day.",
      "have I travelled",
      "travel / I · present perfect",
      "have I traveled",
    ),
  ],
  // Set the quantity in the cue, leaving the full partitive relative phrase for recall.
  partitive: [
    gap(
      "The six essays, ___ were anonymous, arrived on Monday.",
      "two of which",
      "Two were anonymous. Use a relative clause and spell out the number.",
    ),
    gap(
      "The five houses, ___ have gardens, are for sale.",
      "three of which",
      "Three have gardens. Use a relative clause and spell out the number.",
    ),
    gap(
      "The four files, ___ were damaged, have been recovered.",
      "two of which",
      "Two were damaged. Use a relative clause and spell out the number.",
    ),
    gap(
      "The six buses, ___ run at night, stop here.",
      "four of which",
      "Four run at night. Use a relative clause and spell out the number.",
    ),
    gap(
      "The seven trials, ___ failed, took a month.",
      "three of which",
      "Three failed. Use a relative clause and spell out the number.",
    ),
    gap(
      "The five shops, ___ sell fruit, open at eight.",
      "two of which",
      "Two sell fruit. Use a relative clause and spell out the number.",
    ),
    gap(
      "The eight charts, ___ show growth, are in the appendix.",
      "five of which",
      "Five show growth. Use a relative clause and spell out the number.",
    ),
    gap(
      "The nine flights, ___ were delayed, have all arrived.",
      "four of which",
      "Four were delayed. Use a relative clause and spell out the number.",
    ),
  ],
  // Removing if requires inversion and the past participle in every example.
  counterfactual: [
    gap(
      "___ the notice, I would have joined the seminar.",
      "Had I seen",
      "see / I · omit if",
    ),
    gap(
      "___ earlier, we would have caught the train.",
      "Had we left",
      "leave / we · omit if",
    ),
    gap(
      "___ the error, they would have stopped the test.",
      "Had they noticed",
      "notice / they · omit if",
    ),
    gap(
      "___ her phone, she would have called us.",
      "Had she brought",
      "bring / she · omit if",
    ),
    gap(
      "___ my notes, I would have remembered the date.",
      "Had I checked",
      "check / I · omit if",
    ),
    gap(
      "___ the route, he would have walked.",
      "Had he known",
      "know / he · omit if",
    ),
    gap(
      "___ a backup, we would have saved hours.",
      "Had we made",
      "make / we · omit if",
    ),
    gap(
      "___ the warning, they would have stayed home.",
      "Had they heard",
      "hear / they · omit if",
    ),
  ],
  // Pair the fixed expression with a new use of the gerund after without.
  idiom: [
    gap(
      "It ___ that exam papers must be kept secure.",
      "goes without saying",
      "Express the obvious with go and say.",
    ),
    gap(
      "She left the meeting without ___ a word.",
      "saying",
      "say · use the required form",
    ),
    gap(
      "We cannot publish the figures without ___ the source.",
      "checking",
      "check · use the required form",
    ),
    gap(
      "It ___ that a promise matters only if you keep it.",
      "goes without saying",
      "Express the obvious with go and say.",
    ),
    gap(
      "It ___ that a referee should be impartial.",
      "goes without saying",
      "Express the obvious with go and say.",
    ),
    gap(
      "He approved the plan without ___ the costs.",
      "considering",
      "consider · use the required form",
    ),
    gap(
      "The team changed the settings without ___ us.",
      "consulting",
      "consult · use the required form",
    ),
    gap(
      "It ___ that guests should respect the house rules.",
      "goes without saying",
      "Express the obvious with go and say.",
    ),
  ],
  // The intervening clause separates the subject from its predicate. Do not repeat the subject.
  embedding: [
    gap(
      "I wonder whether the panel, whose chair is ill, ___ today.",
      "will meet",
      "meet · use will",
    ),
    gap(
      "We asked whether the café, which had just reopened, ___ open late.",
      "would stay",
      "stay · use would",
    ),
    gap(
      "No one knows whether the firm, whose sales have fallen, ___ new staff.",
      "will hire",
      "hire · use will",
    ),
    gap(
      "I asked whether the tutor, who was on leave, ___ the marking.",
      "would finish",
      "finish · use would",
    ),
    gap(
      "We wondered whether the flight, which was delayed, ___ before midnight.",
      "would arrive",
      "arrive · use would",
    ),
    gap(
      "It is unclear whether the lab, whose funding has doubled, ___ next year.",
      "will expand",
      "expand · use will",
    ),
    gap(
      "Can you tell me whether the team, which won last year, ___ again?",
      "will compete",
      "compete · use will",
    ),
    gap(
      "We asked whether the client, whose order was lost, ___ a refund.",
      "would accept",
      "accept · use would",
    ),
  ],
};
