import {
  groundedQuestion as q,
  type GroundedDetailCheck,
} from "./level-receptive-types";

/** سؤال‌های افزوده فقط اطلاعات متن فعلی را می‌پرسند؛ اولین سؤال تکمیلی قدیمی جدا حفظ می‌شود. */
export const foundationDetailChecks: Readonly<
  Record<
    string,
    {
      readonly reading: readonly GroundedDetailCheck[];
      readonly listening: readonly GroundedDetailCheck[];
    }
  >
> = {
  "a1-introductions": {
    reading: [
      q(
        "Where does Mina live?",
        ["Berlin", "Oxford", "London"],
        0,
        "She lives in Berlin",
        "The text says that Mina lives in Berlin.",
      ),
      q(
        "When does Mina study?",
        ["After dinner", "Before breakfast", "At midnight"],
        1,
        "studies before breakfast",
        "Mina studies before breakfast, not after dinner.",
      ),
    ],
    listening: [
      q(
        "What is the speaker's name?",
        ["Sara", "Nora", "Mina"],
        2,
        "my name is Mina",
        "The speaker introduces herself as Mina.",
      ),
      q(
        "Who lives with Mina?",
        ["Her sister", "Her teacher", "Her daughter"],
        0,
        "with my sister",
        "Mina says she lives in Berlin with her sister.",
      ),
    ],
  },
  "a1-routines": {
    reading: [
      q(
        "How does Sam travel?",
        ["By train", "By bus", "By bicycle"],
        1,
        "travels by bus",
        "Sam travels by bus as part of his weekday routine.",
      ),
      q(
        "What does Sam do after dinner?",
        ["He starts work", "He prepares breakfast", "He reads quietly"],
        2,
        "quiet reading time begins after dinner",
        "The text places his quiet reading time after dinner.",
      ),
    ],
    listening: [
      q(
        "What time does Sam take the bus?",
        ["At eight", "At four", "At half past six"],
        0,
        "takes the bus at eight",
        "Sam takes the bus at eight; half past six is his waking time.",
      ),
      q(
        "Who does Sam call after dinner?",
        ["His manager", "His daughter", "His sister"],
        1,
        "he calls his daughter",
        "The speaker says Sam calls his daughter after dinner.",
      ),
    ],
  },
  "a1-shopping": {
    reading: [
      q(
        "How much is a large notebook?",
        ["Four euros", "Eight euros", "Six euros"],
        2,
        "large notebooks are six euros",
        "The offer lists the large notebooks at six euros.",
      ),
      q(
        "Which notebook colours are available?",
        ["Blue and black", "Red and green", "Only blue"],
        0,
        "Blue and black are available",
        "The notice offers notebooks in both blue and black.",
      ),
    ],
    listening: [
      q(
        "Which notebook does the customer choose?",
        ["The smaller one", "The larger one", "Neither notebook"],
        1,
        "chooses the larger one",
        "The customer chooses the larger notebook after hearing both prices.",
      ),
      q(
        "How does the customer pay?",
        ["With cash", "With a cheque", "By card"],
        2,
        "pays by card",
        "The final statement says the customer pays by card.",
      ),
    ],
  },
  "a1-appointments": {
    reading: [
      q(
        "When is the appointment?",
        ["Friday at 10:30", "Thursday at 10:30", "Friday at 9:00"],
        0,
        "Friday, 9 August, 10:30",
        "The confirmation gives Friday, 9 August, at 10:30.",
      ),
      q(
        "What should the visitor bring?",
        ["A notebook", "Identification", "A medicine list"],
        1,
        "bring your identification",
        "The appointment confirmation asks the visitor to bring identification.",
      ),
    ],
    listening: [
      q(
        "What time should the visitor arrive?",
        ["10:40", "10:30", "10:20"],
        2,
        "arrive ten minutes early",
        "Ten minutes before the 10:30 appointment is 10:20.",
      ),
      q(
        "What is next to the office?",
        ["The pharmacy", "The station", "The library"],
        0,
        "next to the pharmacy",
        "The speaker locates the office next to the pharmacy.",
      ),
    ],
  },
  "a1-family": {
    reading: [
      q(
        "How much does the family event cost?",
        ["Two pounds", "Nothing; it is free", "Ten pounds"],
        1,
        "starts at two and is free",
        "Two is the starting time; the event itself is free.",
      ),
    ],
    listening: [
      q(
        "When does the brother join the family?",
        ["Before breakfast", "At lunchtime", "In the evening"],
        2,
        "he joins us in the evening",
        "The brother works that day and joins the others in the evening.",
      ),
    ],
  },
  "a1-home": {
    reading: [
      q(
        "What does the advert say about the kitchen?",
        [
          "It is shared",
          "It belongs only to the tenant",
          "There is no kitchen",
        ],
        0,
        "the kitchen is shared",
        "The advert explicitly states that the kitchen is shared.",
      ),
    ],
    listening: [
      q(
        "How many plants are on the table?",
        ["One", "Two", "Three"],
        1,
        "two plants on the table",
        "The speaker describes two plants on the table.",
      ),
    ],
  },
  "a1-food": {
    reading: [
      q(
        "What can customers have for free?",
        ["The soup", "The sandwich", "Water"],
        2,
        "water is free",
        "Water is free; the soup has a stated price.",
      ),
    ],
    listening: [
      q(
        "What food does the speaker's friend want?",
        ["A cheese sandwich", "Tomato soup", "A bowl of rice"],
        0,
        "My friend wants a cheese sandwich",
        "The friend wants a cheese sandwich, while the speaker orders soup and bread.",
      ),
    ],
  },
  "a1-directions": {
    reading: [
      q(
        "Which way should you go from the bus stop?",
        ["Left", "Right", "Back to the park"],
        1,
        "From the bus stop, go right",
        "The directions begin with going right from the bus stop.",
      ),
    ],
    listening: [
      q(
        "What should you do when you reach the bank?",
        ["Turn right", "Stop at the park", "Turn left"],
        2,
        "to the bank, then turn left",
        "The speaker says to walk to the bank and then turn left.",
      ),
    ],
  },
  "a1-weather": {
    reading: [
      q(
        "When is rain expected?",
        ["In the morning", "Only at night", "In the afternoon"],
        0,
        "Rain in the morning",
        "The forecast gives rain in the morning and sun in the afternoon.",
      ),
    ],
    listening: [
      q(
        "What is in the speaker's bag?",
        ["A jacket", "An umbrella", "A blue coat"],
        1,
        "an umbrella in my bag",
        "The speaker is wearing the coat and has an umbrella in the bag.",
      ),
    ],
  },
  "a1-health": {
    reading: [
      q(
        "When is the health centre open?",
        ["Every night", "Only on Sundays", "Weekdays from nine to five"],
        2,
        "weekdays from nine to five",
        "The notice gives weekday opening hours of nine to five.",
      ),
    ],
    listening: [
      q(
        "How does the speaker feel today?",
        [
          "Tired, with a headache",
          "Cold, with a sore throat",
          "Well, with no problem",
        ],
        0,
        "a headache and I feel tired",
        "The speaker describes tiredness and a headache.",
      ),
    ],
  },
  "a1-free-time": {
    reading: [
      q(
        "Where does the walking group meet?",
        ["Inside the café", "At the park gate", "At the station"],
        1,
        "meets at the park gate",
        "The meeting place is the park gate, not a café or station.",
      ),
    ],
    listening: [
      q(
        "What do the friends sometimes do after walking?",
        ["Visit the market", "Play football", "Go to a concert"],
        2,
        "go to a concert after our walk",
        "The friend likes music, and they sometimes attend a concert after walking.",
      ),
    ],
  },
  "a1-transport": {
    reading: [
      q(
        "Which stop does the airport bus leave from?",
        ["Stop B", "Stop A", "Platform three"],
        0,
        "leaves from stop B",
        "The airport bus leaves from stop B; the notice does not name a platform.",
      ),
    ],
    listening: [
      q(
        "What kind of ticket does the speaker request?",
        ["A single to the airport", "A return to Oxford", "A return to Berlin"],
        1,
        "A return ticket to Oxford",
        "The speaker asks for a return ticket to Oxford.",
      ),
    ],
  },
  "a2-past-event": {
    reading: [
      q(
        "What changed Nora's afternoon?",
        ["An early train", "A closed gallery", "A delayed journey"],
        2,
        "A delayed journey changed Nora’s afternoon",
        "The delay changed Nora's plans for the afternoon.",
      ),
      q(
        "How did Nora feel about the unexpected visit?",
        [
          "It was the best part of her day",
          "It ruined the whole day",
          "She wished she had given up",
        ],
        0,
        "became the best part of her day",
        "The unexpected gallery visit turned out to be a positive experience.",
      ),
    ],
    listening: [
      q(
        "Where did Nora go after the bus broke down?",
        ["Back home", "A nearby small gallery", "The same museum by taxi"],
        1,
        "a small gallery nearby instead",
        "Nora changed her plan and walked to a gallery nearby.",
      ),
      q(
        "What did Nora decide to do later?",
        ["Avoid the gallery", "Travel only by train", "Return with a friend"],
        2,
        "return with a friend",
        "Because she enjoyed the gallery, Nora decided to return with a friend.",
      ),
    ],
  },
  "a2-travel-plan": {
    reading: [
      q(
        "Which option is cheaper?",
        ["Option A at 18 euros", "Option B at 25 euros", "Both cost the same"],
        0,
        "Option A leaves at 08:00 and costs 18 euros",
        "Option A costs 18 euros, compared with 25 euros for Option B.",
      ),
      q(
        "Why does Option B arrive earlier?",
        ["It leaves at 08:00", "It has no changes", "It costs less"],
        1,
        "arrives earlier because it has no changes",
        "The direct journey allows Option B to arrive earlier despite departing later.",
      ),
    ],
    listening: [
      q(
        "How does the bus journey compare with the train?",
        [
          "It costs more and is shorter",
          "It takes the same time",
          "It is cheaper but two hours longer",
        ],
        2,
        "cheaper, but it takes two hours longer",
        "The bus saves money but requires two more hours of travel.",
      ),
      q(
        "How many train seats do the travellers reserve?",
        ["Two", "One", "Three"],
        0,
        "reserve two seats",
        "The travellers choose the train and reserve two seats.",
      ),
    ],
  },
  "a2-health": {
    reading: [
      q(
        "What does the note say about medicine?",
        [
          "Ignore the instructions",
          "Follow the instructions",
          "Take more when tired",
        ],
        1,
        "follow the medicine instructions",
        "The note explicitly says to follow the medicine instructions.",
      ),
      q(
        "When does the note say to seek professional help?",
        [
          "Only after a full week",
          "Only before drinking water",
          "If symptoms become severe",
        ],
        2,
        "if symptoms become severe",
        "The note identifies severe symptoms as the condition for seeking professional help.",
      ),
    ],
    listening: [
      q(
        "What does the pharmacist advise the customer to avoid?",
        ["Bright screens", "All water", "Resting in a quiet room"],
        0,
        "avoid bright screens",
        "The pharmacist recommends rest and water while advising against bright screens.",
      ),
      q(
        "What should happen if the headache becomes worse?",
        [
          "Wait without seeking help",
          "Contact a doctor",
          "Continue staring at the screen",
        ],
        1,
        "should contact a doctor",
        "The pharmacist says to contact a doctor if the headache becomes worse.",
      ),
    ],
  },
  "a2-service-problem": {
    reading: [
      q(
        "What alternatives does customer service offer?",
        [
          "A larger order or a discount",
          "Only an apology",
          "A replacement or return of the item cost",
        ],
        2,
        "a replacement within three working days or return the item cost",
        "The reply offers either a replacement or reimbursement of the item's cost.",
      ),
      q(
        "How soon can a replacement be sent?",
        [
          "Within three working days",
          "In three months",
          "Only after the next order",
        ],
        0,
        "within three working days",
        "The stated replacement period is three working days.",
      ),
    ],
    listening: [
      q(
        "What item is missing?",
        ["A notebook", "A lamp", "A chair"],
        1,
        "a missing lamp",
        "The customer reports that a lamp is missing from the order.",
      ),
      q(
        "Which solution does the customer accept?",
        [
          "Cancelling the whole order",
          "A refund next month",
          "A replacement on Tuesday",
        ],
        2,
        "a replacement on Tuesday",
        "The assistant offers a Tuesday replacement, and the customer accepts it.",
      ),
    ],
  },
  "a2-home-change": {
    reading: [
      q(
        "What is a disadvantage of Lila's new home?",
        [
          "The rent is slightly higher",
          "It is above a busy shop",
          "There is no park nearby",
        ],
        0,
        "the rent is slightly higher than before",
        "The quieter location comes with slightly higher rent.",
      ),
    ],
    listening: [
      q(
        "What was bigger in the old flat?",
        ["The bedroom", "The kitchen", "The balcony"],
        1,
        "old flat had a bigger kitchen",
        "The speaker says the old flat's kitchen was bigger.",
      ),
    ],
  },
  "a2-celebration": {
    reading: [
      q(
        "Who will decorate the birthday room?",
        ["Maya herself", "Her friends", "Her brother"],
        2,
        "Her brother will decorate it",
        "Maya's brother is responsible for decorating the room.",
      ),
    ],
    listening: [
      q(
        "Why do they suggest Friday evening?",
        [
          "Most guests are free then",
          "The cousin leaves on Thursday",
          "Sam cannot bring drinks",
        ],
        0,
        "because most guests are free then",
        "Friday evening is suggested because it suits most guests.",
      ),
    ],
  },
  "a2-learning": {
    reading: [
      q(
        "How does Amir describe shorter sessions?",
        ["Harder to organise", "Easier to keep", "Useful only at weekends"],
        1,
        "shorter sessions easier to keep",
        "Amir finds short, regular study sessions easier to maintain.",
      ),
    ],
    listening: [
      q(
        "What does the learner do with each word later?",
        [
          "Avoids using it",
          "Only copies its spelling",
          "Uses it in a sentence",
        ],
        2,
        "use each word in a sentence later",
        "The learner connects word review with later use in a sentence.",
      ),
    ],
  },
  "a2-workday": {
    reading: [
      q(
        "Why does the team need a new schedule?",
        [
          "Two workers cannot change their shifts",
          "All workers want a holiday",
          "The shop has stopped deliveries",
        ],
        0,
        "Two workers could not change their shifts",
        "The delivery change conflicts with two workers' existing shifts.",
      ),
    ],
    listening: [
      q(
        "Why is the current starting time difficult?",
        [
          "The shop opens at eight",
          "The first bus arrives after the shift starts",
          "The speaker wants to leave early",
        ],
        1,
        "first bus arrives at ten past",
        "The shift starts at seven, but the first bus arrives at ten past seven.",
      ),
    ],
  },
  "a2-technology": {
    reading: [
      q(
        "What should be checked after the printer's power?",
        [
          "The internet password",
          "The shop's opening hours",
          "A paper warning on the screen",
        ],
        2,
        "Then look for a paper warning on the screen",
        "The instructions place the paper-warning check after checking the power.",
      ),
    ],
    listening: [
      q(
        "What has the speaker already tried?",
        [
          "Restarting the phone once",
          "Changing to a new phone",
          "Replacing the screen",
        ],
        0,
        "I have restarted it once",
        "The speaker has already restarted the phone once before asking for help.",
      ),
    ],
  },
  "a2-local-area": {
    reading: [
      q(
        "What alternative to driving is mentioned?",
        ["Walking from another city", "Taking the bus", "Taking a ferry"],
        1,
        "reach it by bus",
        "The text says visitors can reach the park by bus.",
      ),
    ],
    listening: [
      q(
        "When does the speaker recommend going to the market?",
        ["Late on Sunday", "On Friday evening", "Early on Saturday"],
        2,
        "Go early on Saturday",
        "The recommendation names early Saturday as the time to visit.",
      ),
    ],
  },
  "a2-news": {
    reading: [
      q(
        "What did volunteers do with the donated books?",
        ["Sorted them", "Sold them all", "Sent them back"],
        0,
        "volunteers sorted them",
        "After families donated the books, volunteers sorted them.",
      ),
    ],
    listening: [
      q(
        "When did buses begin using the bridge again?",
        [
          "Before the inspection",
          "Before the evening rush",
          "The following week",
        ],
        1,
        "before the evening rush",
        "Buses returned after the checks and before the evening rush.",
      ),
    ],
  },
  "a2-environment": {
    reading: [
      q(
        "What do the new bin labels include?",
        ["Only longer numbers", "No signs at all", "Pictures"],
        2,
        "new labels include pictures",
        "The new labels include pictures to make the bins clearer.",
      ),
    ],
    listening: [
      q(
        "What is the purpose of taking reusable bags?",
        [
          "Avoid buying a new bag each visit",
          "Buy more bags each time",
          "Replace all market baskets",
        ],
        0,
        "instead of buying a new bag each time",
        "The proposed habit reduces the need to buy a bag on each market visit.",
      ),
    ],
  },
  "b1-learning": {
    reading: [
      q(
        "Which three elements does the plan combine?",
        [
          "Speed, guessing and copying",
          "Retrieval, feedback and repetition",
          "Exams, translation and long sessions",
        ],
        1,
        "retrieval, feedback, and repetition",
        "The text names retrieval, feedback and repetition as parts of a useful plan.",
      ),
      q(
        "What distinction does the text make about study sessions?",
        [
          "Feeling productive always proves recall",
          "Longer sessions always work best",
          "Regular short sessions can support more stable recall",
        ],
        2,
        "shorter sessions repeated over time",
        "The text distinguishes the feeling of productivity from stable recall over time.",
      ),
    ],
    listening: [
      q(
        "Which benefit does one learner value?",
        ["Flexibility", "A fixed classroom timetable", "Extra examinations"],
        0,
        "One values flexibility",
        "One learner values flexibility, while the other needs immediate feedback.",
      ),
      q(
        "What do both learners agree matters most?",
        [
          "Choosing the same format",
          "Regular practice",
          "Avoiding all feedback",
        ],
        1,
        "regular practice matters more than the format",
        "Their shared conclusion gives priority to regular practice rather than study format.",
      ),
    ],
  },
  "b1-workplace": {
    reading: [
      q(
        "When is the first draft due?",
        ["Thursday at three", "Wednesday morning", "Wednesday at three"],
        2,
        "due Wednesday at three",
        "The project update states Wednesday at three as the first-draft deadline.",
      ),
      q(
        "Which part should be prioritised?",
        ["The data table", "Additional examples", "Thursday's invitation"],
        0,
        "The data table is the priority",
        "The update prioritises the data table, leaving extra examples for later review.",
      ),
    ],
    listening: [
      q(
        "What do they consult to resolve the deadline difference?",
        ["A new calendar guess", "The original email", "An unrelated report"],
        1,
        "check the original email",
        "They check the original email instead of choosing a deadline from memory.",
      ),
      q(
        "What deadline do they agree on?",
        ["Thursday morning", "Friday at noon", "Wednesday afternoon"],
        2,
        "agree on Wednesday afternoon",
        "The discussion ends with agreement on Wednesday afternoon and division of the work.",
      ),
    ],
  },
  "b1-wellbeing": {
    reading: [
      q(
        "How does the text interpret missing one day?",
        [
          "It is not failure",
          "It ends the whole routine",
          "It requires punishment",
        ],
        0,
        "Missing one day is not failure",
        "The text explicitly says that a missed day does not amount to failure.",
      ),
      q(
        "What action matters after a missed day?",
        [
          "Adding several harder habits",
          "Returning without punishment",
          "Waiting for a perfect month",
        ],
        1,
        "returning to the routine without adding punishment",
        "The recommended response is to resume the routine without imposing punishment.",
      ),
    ],
    listening: [
      q(
        "What does the coach recommend?",
        [
          "Five difficult changes at once",
          "Avoiding every daily routine",
          "One manageable change",
        ],
        2,
        "one manageable change",
        "The coach favours a manageable change over five difficult changes.",
      ),
      q(
        "What does the learner decide to protect?",
        [
          "Twelve quiet minutes each morning",
          "Two hours every evening",
          "One full day every month",
        ],
        0,
        "quiet twelve-minute period each morning",
        "The learner chooses a specific, short morning period.",
      ),
    ],
  },
  "b1-information": {
    reading: [
      q(
        "What information normally supports a reliable claim?",
        [
          "A confident voice alone",
          "Author, date, evidence and limits",
          "Only the number of shares",
        ],
        1,
        "the author, date, evidence, and limits",
        "The text lists information that helps a reader evaluate a claim.",
      ),
      q(
        "Why is a confident tone insufficient?",
        [
          "It proves the author is dishonest",
          "It guarantees the evidence is old",
          "Confidence alone does not establish trustworthiness",
        ],
        2,
        "alone does not make a claim trustworthy",
        "The text separates how certain a claim sounds from how well it is supported.",
      ),
    ],
    listening: [
      q(
        "What does the host ask about the study?",
        [
          "Who conducted it and the number of participants",
          "Only whether its title is short",
          "The guest's favourite radio station",
        ],
        0,
        "who conducted it and how many people participated",
        "The host asks about the source and the participant count.",
      ),
      q(
        "What limitation is revealed in the interview?",
        [
          "The study has no participants",
          "The guest cannot answer all the questions",
          "The host refuses to ask about evidence",
        ],
        1,
        "cannot answer every question",
        "The guest's incomplete answers leave some requested information unresolved.",
      ),
    ],
  },
  "b1-travel-choice": {
    reading: [
      q(
        "How does the text describe the coach route?",
        [
          "More expensive with a change",
          "Shorter than the train",
          "Cheaper and direct",
        ],
        2,
        "The coach was cheaper and direct",
        "The coach offers a lower price and no change, although the group selects the train.",
      ),
    ],
    listening: [
      q(
        "How much earlier does the train arrive?",
        ["One hour", "Two hours", "Half an hour"],
        0,
        "arrives an hour earlier",
        "The train costs more but arrives one hour earlier than the coach.",
      ),
    ],
  },
  "b1-community": {
    reading: [
      q(
        "Has the lighting work already been approved?",
        [
          "Yes, work is finished",
          "No; a decision follows the survey and cost estimate",
          "Yes, without considering cost",
        ],
        1,
        "before deciding on the work",
        "The council commits to investigation and a published estimate before deciding on the work.",
      ),
    ],
    listening: [
      q(
        "Why does the speaker want the path kept clear?",
        [
          "To add more parking",
          "To prevent all playground visits",
          "To allow wheelchair access",
        ],
        2,
        "keep the path clear for wheelchairs",
        "The request links a clear path specifically to wheelchair access.",
      ),
    ],
  },
  "b1-culture": {
    reading: [
      q(
        "Who is welcomed at the festival?",
        [
          "Long-term residents and newcomers",
          "Only organisers' families",
          "Only people from one region",
        ],
        0,
        "both long-term residents and newcomers",
        "The festival is described as welcoming established residents as well as newcomers.",
      ),
    ],
    listening: [
      q(
        "What does each person bring to the meal?",
        ["A book", "A dish", "A musical instrument"],
        1,
        "Each person brings a dish",
        "Each person contributes a dish to the shared family meal.",
      ),
    ],
  },
  "b1-money": {
    reading: [
      q(
        "Which savings does Nora keep untouched when paying for the course?",
        ["Holiday savings", "Car-repair savings", "Emergency savings"],
        2,
        "without using her emergency savings",
        "Choosing the affordable course allows Nora to preserve her emergency savings.",
      ),
    ],
    listening: [
      q(
        "What will the speaker compare before buying?",
        ["Repair costs", "Course fees", "Train timetables"],
        0,
        "compare repair costs first",
        "The speaker plans to save more and compare bicycle repair costs before purchase.",
      ),
    ],
  },
  "b1-media": {
    reading: [
      q(
        "What helped the reader check the photograph's context?",
        [
          "The new story's headline alone",
          "Its original caption",
          "The number of online comments",
        ],
        1,
        "checked its original caption",
        "The original caption revealed where and when the photograph had been taken.",
      ),
    ],
    listening: [
      q(
        "What does the speaker propose before sharing the headline?",
        [
          "Share it immediately",
          "Assume the whole park is closed",
          "Check the date and full announcement",
        ],
        2,
        "check the date and read the full announcement",
        "The speaker asks for verification of the complete notice before further sharing.",
      ),
    ],
  },
  "b1-relationships": {
    reading: [
      q(
        "What should the colleagues do if a task may take longer?",
        [
          "Tell each other early",
          "Wait until the deadline passes",
          "Stop discussing their work",
        ],
        0,
        "tell each other early",
        "Their agreement includes early notice of possible delays, not only weekly deadline discussions.",
      ),
    ],
    listening: [
      q(
        "What new meeting days does the speaker offer?",
        ["Monday or Tuesday", "Thursday or Friday", "Saturday only"],
        1,
        "Thursday instead, or would Friday suit you better",
        "The speaker offers Thursday and checks whether Friday would be better.",
      ),
    ],
  },
  "b1-public-service": {
    reading: [
      q(
        "What support can staff provide?",
        [
          "Waive every document requirement",
          "Charge for the card",
          "Help with the online form",
        ],
        2,
        "help people who cannot complete the online form",
        "Staff can assist people who have difficulty completing the online registration form.",
      ),
    ],
    listening: [
      q(
        "When did the speaker apply for the library card?",
        ["Last week", "This morning", "Six months ago"],
        0,
        "online last week",
        "The speaker says the application was made online last week.",
      ),
    ],
  },
  "b1-future-goal": {
    reading: [
      q(
        "What limits how quickly Ravi can change careers?",
        [
          "He has no interest in courses",
          "He cannot leave his current job immediately",
          "He has already changed jobs",
        ],
        1,
        "cannot leave his current job immediately",
        "Ravi's current employment means that the career change must be gradual.",
      ),
    ],
    listening: [
      q(
        "What does the speaker need to improve first?",
        ["The school's timetable", "Bicycle repair skills", "English"],
        2,
        "First I need to improve my English",
        "The speaker identifies English improvement as a first step towards training.",
      ),
    ],
  },
};
