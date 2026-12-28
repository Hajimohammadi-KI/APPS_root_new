// Older rules explain themselves in Persian and in the language they check.
// These sentences add the missing third help language: German for English
// rules and English for German ones. They decide nothing about an answer.
const german: Readonly<Record<string, string>> = {
  aSingular: "Nach a steht ein zählbares Nomen im Singular.",
  abilityBase: "Nach can steht die Grundform ohne to.",
  academicInversion:
    "Nach diesem Zeitsatz am Anfang steht im Hauptsatz das Modalverb vor dem Subjekt.",
  account: "Auf take into account folgt direkt das Objekt.",
  between: "Zwei verschiedene Begriffe vergleicht man hier mit between.",
  cityName:
    "Nach in steht hier ein Ortsname. Er beginnt mit einem großen Buchstaben.",
  componentCount:
    "Diese zählbaren Nomen stehen nach einer Zahl über eins im Plural.",
  componentPresent: "Zu diesem Subjekt im Singular gehört consists.",
  constituents: "Die Teile eines Ganzen nennt man mit consist of.",
  contradict: "Contradict hat ein direktes Objekt.",
  coordinatedBe: "Zu he oder she gehört in diesem Teilsatz is.",
  coordinatedHabit:
    "Das zweite Subjekt steht im Singular. In diesem Teilsatz steht das Verb in der dritten Person.",
  countedHave: "Zu diesem Subjekt gehört im Präsens have.",
  dailyStudy: "Bei dieser Person wird aus dem y am Ende im Simple Present ies.",
  demonstrativeNoun:
    "Das Demonstrativwort und are zeigen einen Plural an. Das Nomen steht deshalb auch im Plural.",
  eachOf:
    "Each ist das Subjekt und steht im Singular. Der Plural nach of ändert das Verb nicht.",
  eachOfGroup:
    "Vor dieser Gruppe heißt es each of the, oder each mit einem Nomen im Singular.",
  enter:
    "In dieser Bedeutung folgt der Ort direkt auf enter, ohne Präposition.",
  eventPresent:
    "Das Ereignis steht im Singular. Das Verb bekommt im Simple Present die Endung der dritten Person.",
  headAgreement:
    "Der Kern des Subjekts steht im Singular, auch wenn nach of ein Plural folgt.",
  insistOn: "Vor einer Form auf -ing heißt es insist on.",
  irregularLoan: "Die Vergangenheit von lend ist lent.",
  massQuantity: "Nach einer Menge fragt man mit how much.",
  negativeRequest:
    "Nach einer verneinten Aufforderung mit don't steht direkt die Grundform.",
  negativeSimple:
    "Vor dem Hauptverb steht do not. So bleibt der Satz verneint.",
  onePossession:
    "Vor einer einzelnen zählbaren Sache, die neu genannt wird, steht a.",
  origin: "Woher jemand kommt, sagt man im Simple Present.",
  possessiveBeforeNoun:
    "Direkt vor einem Nomen steht my, your, his, her, its, our oder their.",
  routineAfterTime:
    "Auch nach einer Zeitangabe steht bei diesem Subjekt die Grundform.",
  routineVerb:
    "Für die Gewohnheit einer einzelnen Person steht das Verb in der dritten Person Singular.",
  singularBe: "Für eine einzelne Person steht hier is.",
  stative: "Für diesen Zustand steht know im Simple Present.",
  subjectCase:
    "Dieses Pronomen ist das Subjekt des Satzes. Deshalb steht die Subjektform.",
  weekdayOn: "Vor einem Wochentag steht on.",
  wish: "Ein Wunsch über das gegenwärtige Wissen steht in der Vergangenheitsform.",
  EN_AGREE: "Agree ist ein Verb und folgt direkt auf das Subjekt.",
  EN_ARRIVE_AT:
    "Vor einem Gebäude oder einem Punkt auf der Reise steht arrive at.",
  EN_EVERY_SINGULAR: "Nach every und each steht das Nomen im Singular.",
  EN_FINISHED_TIME:
    "Yesterday und last year nennen eine abgeschlossene Zeit. Deshalb steht das Simple Past, nicht das Present Perfect.",
  EN_GOOD_AT:
    "Bei einem Fach oder einer Fähigkeit ist good at üblich. Von manchen hört man auch good in.",
  EN_IF_PRESENT:
    "In einer realen Bedingung steht nach if das Simple Present. Will gehört in die Folge.",
  EN_INSTITUTION:
    "Als eine Einrichtung hat das Subjekt meist has. Im britischen Englisch ist auch have möglich, wenn man an die Mitglieder denkt.",
  EN_ONE_OF: "One of wählt aus einer Gruppe aus. Das Nomen steht im Plural.",
  EN_ONE_OF_VERB:
    "Das Subjekt ist one. Im Simple Present steht das Verb in der dritten Person Singular.",
  EN_PEOPLE_PLURAL: "People steht im Plural und hat are oder were.",
  EN_THESE: "Vor einem Nomen im Plural wird this zu these.",
  EN_WANT_OBJECT:
    "Nach want steht die Person, danach to mit der Grundform: want someone to do something.",
  EN_BASE_AGREEMENT:
    "Mit I, you, we und they steht im Simple Present die Grundform.",
  EN_BE_AGREEMENT:
    "Be richtet sich nach dem Subjekt: I am, he, she oder it is, you, we oder they are. In der Vergangenheit heißt es was oder were.",
  EN_DOUBLE_COMPARATIVE:
    "Dieses Adjektiv steht schon im Komparativ. Lass more davor weg.",
  EN_INITIAL_SOUND:
    "Ob a oder an steht, entscheidet der erste Laut des nächsten Wortes, nicht der erste Buchstabe.",
  EN_MASS_NOUN:
    "Dieses Nomen hat in dieser Bedeutung keinen Plural. Es steht ohne -s und mit einem Verb im Singular.",
  EN_MODAL_BASE:
    "Nach einem Modalverb steht das Hauptverb in der Grundform, ohne -s und auch in der Frage.",
  EN_PLURAL_HEAD:
    "Das Subjekt vor of steht im Plural, also auch das Verb. Das Nomen nach of zählt dafür nicht.",
  EN_PRESENT_PERFECT:
    "Im Present Perfect folgt auf have oder has das Partizip.",
  EN_PROPER_NAME:
    "Orte, Sprachen, Wochentage und Monate schreibt man im Englischen groß.",
  EN_SUBJECT_AGREEMENT:
    "Das Verb richtet sich nach dem Subjekt. In der dritten Person Singular steht has oder ein Verb mit -s, sonst have oder die Grundform.",
  EN_VERB_COMPLEMENT:
    "Nach enjoy steht die Form auf -ing, kein Infinitiv mit to.",
  abilityQuestion:
    "Beginne die Frage mit Can. Danach folgen Subjekt und Grundform.",
  accustomed:
    "Eine Tätigkeit, an die man gewöhnt ist, steht nach be used to mit -ing.",
  afterSub:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  age: "Bei mehr als einem Jahr heißt es years old.",
  ageBe: "Das Alter gibt man mit be an, nicht mit have.",
  appreciateRequest:
    "In dieser höflichen Bitte steht nach appreciate zuerst it, dann der if-Satz.",
  arriveAt:
    "Ein bestimmtes Ziel wie ein Bahnhof oder ein Gebäude steht nach arrive at.",
  askQuestion: "Wer etwas wissen möchte, sagt ask a question.",
  becauseClause:
    "Because leitet einen Satz mit eigenem Subjekt und Verb ein. Because of steht vor einer Nomengruppe.",
  becauseOrder:
    "Nach because steht zuerst das Subjekt, dann be und danach das Adjektiv.",
  byTransport: "Vor einem Verkehrsmittel steht by ohne Artikel: by bus.",
  clauseAgree: "Agree ist ein Verb und braucht keine Form von be.",
  clauseArticle:
    "Der erste Laut des nächsten Wortes entscheidet über a oder an, auch wenn dieses Wort ein Adjektiv ist.",
  clauseBare:
    "Nach diesem Verb steht der Infinitiv ohne to. Lass to vor dem Hauptverb weg.",
  clauseCausative:
    "Nach make oder let und der handelnden Person steht die Grundform ohne to.",
  clauseDemonstrative: "Vor diesem Nomen im Plural steht these.",
  clauseDepend: "Wovon etwas abhängt, steht nach depend mit on.",
  clauseDirectObject:
    "Affect und influence haben als Verben ein direktes Objekt ohne on.",
  clauseFuture:
    "Vor dem Infinitiv heißt es will be going to oder einfach will mit der Grundform.",
  clauseGrowth: "Nach dem Adjektiv steht das Nomen growth. Grow ist das Verb.",
  clauseInfinitive: "In diesem Infinitiv steht die Grundform des Verbs.",
  clauseModifier:
    "Englische Adjektive haben auch vor einem Nomen im Plural keine Endung.",
  clausePast: "Ein abgeschlossenes Ereignis steht hier im Simple Past.",
  clausePopulation:
    "Personen oder Dinge, die man zählt, stehen hier im Plural.",
  clauseProgressive:
    "Für eine laufende Handlung folgt auf be die Form auf -ing.",
  clauseStop: "Bedeutet stop, dass eine Tätigkeit endet, steht sie mit -ing.",
  clauseThere:
    "Das Verb nach there richtet sich nach der Zahl des folgenden Nomens.",
  cleftResumption: "Der Satz mit what ist schon das Subjekt von is.",
  conditionResult:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  conditionalParticiple: "Nach would have steht das Partizip.",
  consonantArticle: "Dieses Wort beginnt mit einem Konsonanten. Davor steht a.",
  countedPlural:
    "Nach einer Zahl über eins steht dieses zählbare Nomen im Plural.",
  continuingProgress:
    "Eine Handlung, die damals begann und noch läuft, steht mit have oder has been und -ing.",
  contrastLink:
    "Although verbindet die Teilsätze schon. Der Hauptsatz beginnt ohne but.",
  datedStudy:
    "Ein abgeschlossenes Ereignis mit einer Jahreszahl steht im Simple Past.",
  day: "Vor einem Wochentag steht on.",
  degreeComparative: "Ein Komparativ wird mit much verstärkt, nicht mit very.",
  delayedInversion:
    "Im Hauptsatz steht das Hilfsverb vor dem Subjekt. Der Zeit- oder Bedingungssatz behält die normale Reihenfolge.",
  demonstrativePlural: "Vor diesem Nomen im Plural steht these oder those.",
  differ: "Beim Vergleich zweier Dinge heißt es differ from.",
  directQuestion:
    "In einer direkten Frage steht das Hilfsverb oder be vor dem Subjekt.",
  discuss: "Discuss hat hier ein direktes Objekt ohne about.",
  doHomework: "Hausaufgaben macht man im Englischen mit do.",
  durationFor: "Vor einer Dauer steht for, vor einem Anfangspunkt since.",
  durationSince:
    "Was seit diesem Zeitpunkt andauert, steht im Present Perfect.",
  embeddedEvent:
    "In der indirekten Frage steht das Ereignis vor seinem Verb. Die Zeitform bleibt gleich.",
  "enNoun.depend": "Hängt eines vom anderen ab, heißt es depend on.",
  "enNoun.according": "Vor einer Quelle oder Grundlage heißt es according to.",
  "enNoun.account":
    "Einen Anteil an der Gesamtmenge gibt man mit account for an.",
  "enNoun.attention": "Worauf man achtet, steht nach pay attention to.",
  "enNoun.change":
    "Die Größe einer Veränderung steht mit by, der Endwert mit to.",
  "enNoun.count":
    "Dieses zählbare Nomen im Singular braucht einen Artikel. Der erste Laut danach entscheidet über a oder an.",
  "enNoun.country": "Dieser Ländername steht mit dem bestimmten Artikel the.",
  "enNoun.countryside":
    "Für die ländliche Gegend schreibt man countryside als ein Wort.",
  "enNoun.definite": "In diesem Ausdruck steht vor dem Nomen the.",
  "enNoun.engaged":
    "Für die Beteiligung an einer Tätigkeit heißt es engaged in.",
  "enNoun.gap": "Die Lücke liegt zwischen zwei Gruppen. Davor steht between.",
  "enNoun.outdoors":
    "Outdoors sagt, wo man Zeit verbringt. Outdoor steht vor einem Nomen, zum Beispiel outdoor activities.",
  "enNoun.related": "Einen Zusammenhang drückt related to aus.",
  "enNoun.same": "Beim Vergleich zweier Werte heißt es the same as.",
  "enNoun.superlative":
    "Nach one of the steht der Superlativ und das Nomen im Plural.",
  enoughAfter: "Enough steht nach dem Adjektiv.",
  "essay.compare":
    "Beim Vergleich steht than. Then bedeutet meist danach oder dann.",
  "essay.past":
    "Eine Veränderung in einem abgeschlossenen Zeitraum steht im Simple Past.",
  "essay.population":
    "Die Gruppe, die dieser Prozentsatz zählt, steht im Plural.",
  "essay.possessive":
    "Its zeigt den Besitz an. It's ist die Kurzform von it is oder it has.",
  "essay.transition":
    "In einem formellen Text trennt ein Komma diese einleitende Wendung ab.",
  "essay.trend":
    "Steigt der Wert selbst, heißt es rose. Raised braucht normalerweise ein Objekt.",
  explain:
    "Es heißt explain something to someone: zuerst die Sache, dann die Person mit to.",
  finishedPast:
    "Bei einer abgeschlossenen Zeit wie yesterday steht das Simple Past.",
  finishedReport:
    "Ein gewöhnlicher Bericht über etwas Abgeschlossenes steht im Simple Past. Ein bewusst erzählendes Präsens kann bleiben.",
  forgottenPast:
    "Eine Schlussfolgerung über die Vergangenheit steht mit must have und dem Partizip.",
  frontedNegative:
    "Das Hilfsverb steht vor dem Subjekt. Mit do, does oder did folgt die Grundform.",
  frontedPair:
    "Das Hilfsverb steht vor dem Subjekt. Mit do, does oder did folgt die Grundform.",
  fullDateComma:
    "Nach einem vollständigen Datum mit Monat, Tag und Jahr steht ein Komma, bevor der Satz weitergeht.",
  futureProgress: "Vor der Form auf -ing steht will be.",
  heavyRain: "Starken Regen nennt man üblicherweise heavy rain.",
  home: "Home nennt hier schon die Richtung. Deshalb steht kein to davor.",
  howeverLink:
    "Trenne die beiden Sätze und setze nach dem verbindenden Adverb ein Komma.",
  ifOrder:
    "Nach if steht das Subjekt vor dem Verb. Nur ohne if kann das Hilfsverb vorn stehen.",
  imperativeObject:
    "Nach dieser Aufforderung steht die Objektform des Pronomens.",
  indirectPersonal:
    "In der eingebetteten Frage steht zuerst das Subjekt. Does entfällt und das Hauptverb bekommt seine Endung.",
  indirectSchedule:
    "In einer indirekten Frage steht das Subjekt vor dem Verb, und does entfällt.",
  individual:
    "Each und every one stehen im Singular, auch wenn nach of ein Plural folgt.",
  information: "Für Angaben und Fakten steht information ohne Plural.",
  interestedGerund: "Eine Tätigkeit steht nach interested in mit -ing.",
  interestedIn: "Vor einer Form auf -ing heißt es interested in.",
  introduceSelf:
    "Wer sich vorstellt, braucht nach introduce ein Reflexivpronomen.",
  inversion:
    "Nach einer Verneinung oder not only am Satzanfang steht das Hilfsverb vor dem Subjekt. Nach did folgt die Grundform.",
  knowSkill: "Eine Fähigkeit beschreibt know how to mit der Grundform.",
  knowSkillForm: "Bei einer Fähigkeit folgt auf how to die Grundform.",
  linkerOrder:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  linkerSpace:
    "Dieses verbindende Adverb schreibt man zusammen. Das Komma danach bleibt.",
  listen: "Was man hört, steht nach listen to.",
  little:
    "Das Hilfsverb steht vor dem Subjekt. Mit do, does oder did folgt die Grundform.",
  makeMistake: "Die übliche Verbindung ist make a mistake.",
  mannerAdverb:
    "Wie jemand etwas tut, sagt ein Adverb. Das Adverb zu good heißt well.",
  manyPlural: "Vor zählbaren Nomen im Plural steht many.",
  married: "Mit wem jemand verheiratet ist, steht nach married to.",
  mass: "Dieses nicht zählbare Nomen hat ein Verb im Singular.",
  modalBaseEn: "Direkt nach diesem Modalverb steht die Grundform.",
  modalPerfect: "Nach einem Modalverb und have steht das Partizip.",
  modalTag: "Das Frageanhängsel wiederholt das Modalverb.",
  negativeAgreement:
    "Wer einer verneinten Aussage zustimmt, stellt das Hilfsverb vor das Subjekt.",
  negativeBase: "Nach does not steht die Grundform des Hauptverbs.",
  negativePast:
    "Die Verneinung steht hier mit did not oder didn't. Danach folgt die Grundform.",
  negativeQuestion: "Das verneinte Hilfsverb steht vor dem Subjekt.",
  noSooner: "Zu no sooner gehört than.",
  notUntilDate:
    "Das Hilfsverb steht vor dem Subjekt. Mit do, does oder did folgt die Grundform.",
  objectRequest: "Nach diesem Verb steht die Objektform des Pronomens.",
  obligationBase: "Direkt nach must steht die Grundform.",
  occupation: "Vor einem Beruf im Singular steht a oder an.",
  oneSuperlative: "Das Adjektiv hat schon die Superlativendung. Lass most weg.",
  openingClauseComma:
    "Steht der Nebensatz vorn, trennt ein Komma ihn vom Hauptsatz.",
  ordinaryCoord:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  parallelIrregular:
    "Auch das zweite Verb steht in der Vergangenheit. Seine Form ist unregelmäßig.",
  parallelPast: "Beide Handlungen stehen in derselben abgeschlossenen Zeit.",
  parentheticalSubject:
    "Das Nomen vor dem Einschub ist schon das Subjekt. Ein zweites Pronomen entfällt.",
  particleObject: "Das Pronomen steht vor diesem abtrennbaren Teil des Verbs.",
  passivePerfect: "Im Passiv des Perfekts folgt auf been das Partizip.",
  pastEvent:
    "Ein Ereignis zu dieser abgeschlossenen Zeit steht im Simple Past.",
  pastInference: "Eine Vermutung über die Vergangenheit steht mit must have.",
  pastIrregular:
    "Dieses Verb hat in der Vergangenheit eine unregelmäßige Form.",
  perfectAgreement:
    "Zu diesem Subjekt im Singular gehört im Present Perfect has.",
  personalI: "Das Pronomen I schreibt man immer groß, auch mitten im Satz.",
  personalRelative:
    "Der Relativsatz beschreibt eine Person. Als Subjekt steht darin who.",
  plannedFuture: "Ein Plan mit going to braucht eine Form von be.",
  playAgreement: "Zu dieser einzelnen Person gehört im Simple Present plays.",
  pluralSubject:
    "Dieses Subjekt steht im Plural. Das gilt auch für zwei Personen mit and. Das Verb steht deshalb im Plural.",
  pluralThere: "Zu dieser Gruppe im Plural gehört are oder were.",
  progressNow: "Eine laufende Handlung steht mit be und der Form auf -ing.",
  progressiveOrder: "In dieser Aussage steht be vor dem Partizip.",
  questionDo:
    "Do bleibt das Hauptverb. Davor braucht die Frage noch ein Hilfsverb.",
  rainHeavily: "Wie stark es regnet, sagt heavily.",
  reasonBe:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  relativeHead:
    "Der Relativsatz bezieht sich auf das einzelne Nomen direkt davor.",
  relativeResumption:
    "Das Relativpronomen ist schon das Objekt von on. Ein zweites Pronomen entfällt.",
  relativeThing: "Für eine Sache steht ein Relativpronomen wie that.",
  repeatedWord: "Dieses kurze Wort steht zweimal hintereinander. Eines genügt.",
  reportGerund: "Nach denied oder admitted to steht die Form auf -ing.",
  restrictiveFront:
    "Nach only then am Anfang steht did vor dem Subjekt, danach folgt die Grundform.",
  since:
    "Was damals begann und bis heute dauert, steht im Present Perfect, oft mit -ing.",
  singularHead:
    "Das Verb richtet sich nach dem einzelnen Nomen vor of, nicht nach dem Plural danach.",
  singularPresent:
    "Das Subjekt ist eine Person. Im Simple Present steht das Verb in der dritten Person Singular.",
  singularThere:
    "Für eine Person oder Sache heißt es there is, in der Vergangenheit there was.",
  sooner: "Nach no sooner am Anfang folgt than.",
  speech: "Wird nicht gesagt, wer zuhört, heißt es said that.",
  subOrder:
    "In diesem Aussagesatz steht das Subjekt vor dem Verb. Das Bindewort ändert die Reihenfolge nicht.",
  suggest: "Nach suggest folgt that mit Subjekt und Grundform.",
  suggestAction: "Eine Tätigkeit, die man vorschlägt, steht mit -ing.",
  timeClause:
    "Im Zeitsatz steht für dieses künftige Ereignis das Simple Present.",
  timePair:
    "Das Hilfsverb steht vor dem Subjekt. Mit do, does oder did folgt die Grundform.",
  universityName: "Namen der Form University of … stehen mit the.",
  verbObject: "In diesem Satz steht das Verb vor seinem Objekt.",
  veryLike: "Vor like steht really, wenn man etwas sehr mag.",
  visitGerund: "Nach interested in steht vor dem Ort oder der Person visiting.",
  wait: "Auf wen man wartet, steht nach wait for.",
  waitForObject: "Vor der erwarteten Person oder Sache heißt es wait for.",
  youTag: "Hilfsverb und Pronomen im Anhängsel richten sich nach you are.",
};
const english: Readonly<Record<string, string>> = {
  acquaintance: "To know a person is kennen.",
  anticipate: "Sich auf etwas freuen means to look forward to something.",
  apply: "To apply for a job is sich um eine Stelle bewerben.",
  city: "These city names have no article here.",
  cityName: "Write the name of the place with a capital letter.",
  contrastDe: "The expression is im Gegensatz zu with the dative.",
  coordinatedV2: "After the time phrase the finite verb comes before ich.",
  dativeAdjective:
    "After mit einem or mit einer the adjective ends in -en here.",
  degree:
    "After umso or desto comes the comparative, and then the finite verb.",
  dependDe: "To depend on something is von etwas abhängen.",
  drinkNoun: "Write the name of the drink with a capital letter.",
  eventDative: "Taking part in an event needs an with the dative.",
  habitSecond:
    "In a main clause the finite verb follows ich, and the word for the frequency comes after it.",
  happySelf: "The verb is sich freuen and needs a reflexive pronoun.",
  hungerDe: "Hunger and Durst go with haben.",
  ich: "Within a sentence the pronoun ich is not capitalized.",
  insistDe: "To insist on something is auf etwas bestehen.",
  introduceNeuter: "To introduce one thing or person, ein fits here.",
  manSingular: "The pronoun man takes the third person singular.",
  modalInfinitive:
    "After the modal verb, the second verb goes to the end in the infinitive.",
  neuterSubject:
    "This noun is neuter in the singular. In the nominative its article is das.",
  obQuestion:
    "In an indirect question with ob the finite verb goes to the end.",
  objectIhn: "The direct object needs the accusative form ihn here.",
  originDe: "Where someone comes from takes aus with the dative here.",
  recall: "To remember something is sich an etwas erinnern.",
  secondDu: "The form with du is bist.",
  separateAufstehen:
    "In a main clause stehe follows ich, and auf goes to the end of the sentence.",
  thinkOf: "To have someone in mind is an jemanden denken.",
  weekdayAm: "A day of the week takes am here.",
  DE_ACCUSATIVE_VERB: "Fragen takes the person in the accusative.",
  DE_AGE:
    "The full form is Jahre alt. In conversation alt is sometimes left out.",
  DE_COMPARATIVE: "The comparative takes the ending -er, not mehr.",
  DE_COMPARE_ALS:
    "Standard German uses als after a comparative. Wie goes with so … wie.",
  DE_FEAR_VOR:
    "Angst takes vor and the dative when you name what frightens you.",
  DE_GEHEN_PARTICIPLE: "The past participle of gehen is gegangen.",
  DE_ICH_FORM: "The verb has to agree with the subject ich.",
  DE_KEIN: "A noun without an article is negated with kein.",
  DE_LANGUAGE_ENDING:
    "After für die, Sprache is in the accusative singular, so the adjective ends in -e.",
  DE_MODAL_LAST:
    "With a modal verb the infinitive goes to the end of the clause, after the object.",
  DE_NEUTER_ACC:
    "A neuter direct object takes ein, and the adjective keeps the ending -es.",
  DE_PAST_CONDITION:
    "These verbs form the Perfekt with sein, so this unreal condition needs a form of wäre.",
  DE_PERSON: "The verb has to agree with this subject in person and number.",
  DE_PLACE_DATIVE:
    "Wohnen names a place. In answer to the question wo?, in takes the dative.",
  DE_PLURAL_AGREEMENT:
    "The subject is plural, so the verb is in the third person plural.",
  DE_RELATIVE_AGREEMENT:
    "A relative pronoun as the subject agrees with its noun in gender and number.",
  DE_TEILNEHMEN:
    "Teilnehmen is separable and takes an with the dative. The part teil goes to the end of the clause.",
  DE_TERMIN_ACC:
    "Termin is masculine and the direct object here, so use einen in the accusative.",
  DE_TIME_TO:
    "After Zeit, use zum with the infinitive as a noun and a capital letter.",
  DE_ZU_INFINITIVE:
    "In this infinitive group, zu and the infinitive go to the end, after the object.",
  DE_ARTICLE_GENDER:
    "The article follows the gender of the noun. Learn each noun with its article.",
  DE_COMMA_DASS: "A comma goes before a clause with dass.",
  DE_COUNTRY_DATIVE:
    "Aus takes the dative: aus dem for masculine and aus der for feminine country names.",
  DE_DATIVE_VERB: "This verb takes the dative.",
  DE_HAVE_PERFECT:
    "This verb with a direct object forms the Perfekt with haben.",
  DE_MODAL_BASE:
    "After the modal verb, the whole infinitive of the main verb goes to the end of the clause.",
  DE_MODAL_FINAL:
    "In this subordinate clause the finite modal verb comes after the infinitive.",
  DE_NOUN_CAPITAL:
    "The article shows that this word is a noun. Write it with a capital letter.",
  DE_NOUN_GENDER_CASE:
    "The article has to match the gender and case of the noun.",
  DE_OBJECT_ACC:
    "This is the direct object, so it is in the accusative. In the singular a masculine determiner ends in -en, as in den or einen.",
  DE_PREPOSITION_CASE:
    "This preposition needs a different case of the pronoun here.",
  DE_RECIPIENT_DATIVE:
    "The person who receives something is in the dative. The masculine article is dem.",
  DE_RESEARCH_PLURAL:
    "The subject before the genitive phrase is plural, and the verb agrees with it.",
  DE_SUBORDINATE_FINAL:
    "In this subordinate clause the finite verb goes to the end.",
  DE_UM_ZU_COMMA: "Set off the infinitive group with um … zu with a comma.",
  DE_V2: "In a statement the finite verb is the second element.",
  DE_VOWEL_CHANGE:
    "This strong verb changes its stem vowel with du and with er, sie and es.",
  DE_WEAK_NOUN:
    "This weak masculine noun ends in -en everywhere except in the nominative singular.",
  adverbOrder:
    "The first element fills the opening position. The finite verb follows directly.",
  afterDependent:
    "The whole subordinate clause fills the first position, so the finite verb comes next.",
  ageDe: "Age with alt needs sein.",
  anticipateClause:
    "Before this infinitive group you need darauf, followed by a comma.",
  anticipateEvent: "To look forward to an event is sich auf etwas freuen.",
  anticipation:
    "Sich freuen auf takes the accusative. A masculine noun needs den here.",
  articleDas: "This neuter noun takes the article das with one s.",
  askDe: "To ask something is eine Frage stellen.",
  beverageAdjective:
    "Without an article the adjective ends in -en here: masculine accusative.",
  bleibenPerfect: "The Perfekt of bleiben is formed with sein and geblieben.",
  bothLanguages: "The second part of sowohl is als auch.",
  buildingPassive: "In this passive a past participle follows wird.",
  causePreposition: "A cause follows zurückführen with auf and the accusative.",
  classSpelling: "The noun Klasse ends in -e.",
  countedPlural: "After this number the countable noun is in the plural.",
  clockUm: "An exact time of day takes um.",
  closeInsertion: "The end of the inserted clause needs a comma as well.",
  clusterOrder:
    "With two infinitives at the end, the finite auxiliary stands before them.",
  comma: "No comma follows this opening prepositional phrase.",
  compareOrder:
    "The first element fills the opening position. The finite verb follows directly.",
  complementDass:
    "A clause of its own starts here. The conjunction dass has a double s.",
  concessiveOrder:
    "The first element fills the opening position. The finite verb follows directly.",
  conversationDative:
    "Mit takes the dative. With a feminine noun in the singular, die becomes der.",
  coordSubject:
    "After this conjunction the second statement starts with its subject.",
  correlativeDegree:
    "Start the second part with desto and the comparative. The verb follows.",
  dativeRecipient:
    "Whoever receives something here is in the dative. The article follows the gender of the noun.",
  decideCollocation: "A decision usually goes with treffen.",
  decideDe: "The usual expression is eine Entscheidung treffen.",
  dennStatement: "After denn the clause keeps the word order of a main clause.",
  dependentObject: "In this subordinate clause hat comes after the object.",
  dependentTime:
    "In this subordinate clause the finite verb comes after the time or the place.",
  dependentModal:
    "In this subordinate clause the modal verb comes after the infinitive.",
  dependentOrder: "In this subordinate clause the finite verb goes to the end.",
  directQuestionMark: "A direct question ends with a question mark.",
  directW:
    "The question word fills the first position. The finite verb follows directly.",
  doubleInfinitive:
    "A Perfekt with a modal verb has two infinitives here, for example helfen können.",
  embeddedQuestionVerb:
    "In an indirect question the finite verb goes to the end, after the subject.",
  essenParticiple:
    "Essen is irregular. With haben in the Perfekt its participle is gegessen.",
  evidencePreposition: "Beruhen goes with auf and the dative.",
  extendedSingular:
    "The participle belongs to a feminine singular subject and ends in -e here.",
  fahrenParticiple: "The participle of fahren ends in -en: gefahren.",
  femaleDative:
    "Mit takes the dative. With this feminine noun the article is der.",
  feminine:
    "This is a feminine noun in the nominative. Its determiner ends in -e.",
  feminineArticle: "Before this feminine noun the determiner ends in -e.",
  frontedV2:
    "The subordinate clause already fills the first position, so the finite verb comes next.",
  futureInfinitive:
    "After the finite form of werden, the infinitive goes to the end.",
  futurePerfectMotion:
    "These verbs form the Perfekt with sein, also in Futur II.",
  genericSubject:
    "The impersonal pronoun man has one n. Mann is a noun and means a man.",
  hat: "In a dass clause the finite verb goes to the end.",
  hurrySelf: "The verb is sich beeilen and needs a reflexive pronoun.",
  helpDe: "The person after helfen is in the dative.",
  impersonalPossibility:
    "The dass clause counts as one possibility, so es wäre is singular.",
  infinitive: "A comma goes before this extended infinitive group.",
  interest: "The expression is sich für etwas interessieren.",
  interestObject: "The expression is sich für etwas interessieren.",
  interestSelf: "Sich interessieren needs a reflexive pronoun.",
  joinOrder:
    "This conjunction joins two main clauses. Keep the order of a main clause.",
  knowFact: "Before a content clause or an indirect question, use wissen.",
  knowPerson: "To know a person is kennen.",
  lassenInfinitive: "After lassen the infinitive has no zu.",
  lesenPerfect: "The past participle of lesen is gelesen.",
  lowercaseIch: "Within a sentence the pronoun ich is not capitalized.",
  masculineEnding: "After einen the adjective ends in -en here.",
  masculineObject:
    "This masculine noun is the accusative object, so its article ends in -en.",
  masculineObjectArticle:
    "This masculine object is in the accusative, so its article ends in -en as well.",
  masculinePossessive:
    "Before this masculine object in the accusative, possessive and adjective both end in -en.",
  massAmount: "With this uncountable amount, viel and wenig have no ending.",
  mealPerfect: "The past participle of kochen is gekocht.",
  modalConsequence:
    "Könnte already expresses the possibility. The infinitive goes to the end.",
  modalDe: "After the modal verb the infinitive has no zu.",
  modalEnd:
    "After a modal verb the infinitive goes to the end of this main clause.",
  modalLanguage:
    "The modal verb is the finite one. Sprechen stands in the infinitive at the end.",
  modalMotion: "After the modal verb, use the infinitive here.",
  motion: "This movement without a direct object forms the Perfekt with sein.",
  modalStem:
    "The modal verb or würde is already the finite verb. The infinitive goes to the end.",
  neuter: "A neuter noun in the accusative takes ein here.",
  neuterObject:
    "This neuter object in the accusative takes ein. An adjective after it ends in -es.",
  neuterEnding: "After ein the adjective ends in -es here.",
  neuterSecondObject:
    "The second object is neuter and in the accusative. Its article is ein or das.",
  nominalPerson: "This word is used as a noun here and takes a capital letter.",
  obSeparable:
    "In the ob clause the separable verb stands together at the end.",
  order:
    "This is a masculine noun in the accusative. Its determiner ends in -en.",
  passiveWorden: "In the Perfekt of this passive, use worden.",
  possessive:
    "Before this feminine noun in the dative, the possessive ends in -er.",
  participleGroup:
    "Put the addition before the participle, and the participle directly before the noun.",
  pluralAfterRelative:
    "The subject before the relative clause is plural and decides the verb of the main clause.",
  pluralAnticipation:
    "Sich freuen auf takes the accusative. The definite article in the plural is die.",
  pluralIhrSein: "The subject ihr takes the form seid.",
  predicateComparison:
    "In a comparison with als this adjective needs the comparative.",
  preteritePassive:
    "In the passive, a past participle closes the clause after wurde or wurden.",
  proudOf: "The usual expression is stolz auf with the accusative.",
  purposeComma: "Set off the infinitive group with um … zu with a comma.",
  questionModalInfinitive:
    "In this question the modal verb is already the finite verb. The main verb goes to the end in the infinitive.",
  quotedThird: "For one other person the Konjunktiv I form is sei.",
  rainDe: "Intense rain is usually called stark.",
  readingNoun:
    "What is being read is a noun here. Write it with a capital letter.",
  reflexiveInfinitive:
    "The reflexive pronoun goes before zu and the infinitive.",
  reflexiveLohnen:
    "Something that is worth the effort lohnt sich. Löhnen means to pay.",
  reflexivePassive: "In this alternative to the passive, lassen needs sich.",
  regardingGenitive:
    "Hinsichtlich takes the genitive plural here, not the dative.",
  regularPerfect: "The past participle of wohnen is gewohnt.",
  relative:
    "Sich stützen, sich beziehen and sich verlassen take auf with the accusative.",
  relativeDatM:
    "The relative pronoun is the dative object of helfen or vertrauen here.",
  relativeDative: "In this relative clause mit takes the dative.",
  relativeFeminine:
    "With this verb and auf, the feminine relative pronoun is in the accusative.",
  relativeMasculine:
    "With this verb and auf, the masculine relative pronoun is in the accusative.",
  relativeOrder: "In this relative clause the finite verb goes to the end.",
  relativeSubjectGender:
    "The relative pronoun is the subject here. In the nominative it agrees with the noun it refers to.",
  responsibility: "The usual expression is Verantwortung übernehmen.",
  sentenceCase: "The first word of a sentence takes a capital letter.",
  separableInfinitive:
    "With a separable verb, zu goes between the prefix and the stem. Write it as one word.",
  singenParticiple: "The past participle of singen is gesungen.",
  singularHaben: "A subject in the third person singular takes hat.",
  singlePerson:
    "The subject is one person here. Use the third person singular.",
  sourceFirst:
    "After the reference to a source, the finite verb of the main clause comes before the subject.",
  specifyingColon: "A colon separates the announcement from its explanation.",
  subordinateBe: "In this subordinate clause the finite verb goes to the end.",
  substituteInfinitive:
    "With another infinitive, the Perfekt has müssen in the infinitive instead of a participle.",
  talkDe: "The usual expression is ein Gespräch führen.",
  temporalSecond:
    "The opening subordinate clause fills the first position. The verb of the main clause follows.",
  transport: "After mit, this means of transport takes dem.",
  untilClause: "Set off the full clause with bis with a comma.",
  visitPossessive:
    "Before a masculine object in the accusative the possessive ends in -en.",
  waitAtStop:
    "To wait for a bus or a train to arrive is auf den Bus or auf den Zug warten.",
  waitDe: "Warten auf takes the accusative here.",
  waitingParticiple:
    "Before this plural noun the present participle ends in -en.",
  weilPlace:
    "In written standard German, the modal verb comes after the infinitive in this clause with weil.",
  wissenSpelling: "The form for ich is weiß, in Switzerland weiss.",
  widersprechen: "Widersprechen takes the dative here.",
  writtenCopula:
    "In written standard German the finite verb goes to the end of this subordinate clause.",
  zu: "This infinitive group needs zu.",
};

const looksGerman =
  /[äöüß]|(?:^|[\s„(])(?:der|die|das|den|dem|des|ein|eine|einen|steht|hier|nach|mit|ist|und|oder|sich|wird|vor|im|nicht|zum|zur)(?=[\s,.“)])/iu;

/** The reason in a help language that the rule itself does not offer. */
export function thirdLanguage(
  { ruleId, message }: { readonly ruleId: string; readonly message: string },
  support: "fa" | "en" | "de",
) {
  // A rule that already speaks this language keeps its own words.
  if (support === "fa" || looksGerman.test(message) === (support === "de"))
    return;
  const table = support === "de" ? german : english;
  return Object.hasOwn(table, ruleId) ? table[ruleId] : undefined;
}
