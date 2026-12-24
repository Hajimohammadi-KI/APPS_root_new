import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { levels, expand } from "./measure-local-writing.mjs";
// Synthetic writing prompts. Level refers to the scenario, not a learner score.
// One marked typo per sentence. Check both readings and the isolated word.
export const spellingRows = {
  en: [
    [
      "This is my freind.|freind|friend",
      "Pleaes open the door.|Pleaes|Please",
      "I have a brtoher.|brtoher|brother",
      "I like this yelow bag.|yelow|yellow",
      "The wtaer is cold.|wtaer|water",
      "My family lives in a samll house.|samll|small",
      "We eat brread at home.|brread|bread",
      "She works in a hostipal.|hostipal|hospital",
      "My favourite cloour is red.|cloour|colour",
      "That is my fahter's bike.|fahter|father",
      "I bought two appples.|appples|apples",
      "We meet on Satruday.|Satruday|Saturday",
    ],
    [
      "Nothnig is open here today.|Nothnig|Nothing",
      "We will leave tomorow after lunch.|tomorow|tomorrow",
      "My neighbuor has a dog.|neighbuor|neighbour",
      "Becuase it was hot, we stayed inside.|Becuase|Because",
      "She is waitting at the bus stop.|waitting|waiting",
      "He bougth a new bicycle.|bougth|bought",
      "The weather was beutiful last week.|beutiful|beautiful",
      "Do you remeber the address?|remeber|remember",
      "Mnoday is my day off.|Mnoday|Monday",
      "We are going on hoilday in June.|hoilday|holiday",
      "I have to clean the kitcen.|kitcen|kitchen",
      "You sholud call your aunt.|sholud|should",
    ],
    [
      "She did not recieve the parcel I sent.|recieve|receive",
      "My application was late becuase the post office was shut.|becuase|because",
      "I need a new pasport before we leave.|pasport|passport",
      "We finally found a comfortble hotel near the airport.|comfortble|comfortable",
      "I study Englsh to speak with customers.|Englsh|English",
      "Could you explain the diffrence between those prices?|diffrence|difference",
      "Waiting in a queue is especialy hard for him.|especialy|especially",
      "We made a seperate list of things to buy.|seperate|separate",
      "We couln't find the tickets you booked.|couln't|couldn't",
      "Even the most expencive seat was too small.|expencive|expensive",
      "I asked her to describe her experiance abroad.|experiance|experience",
      "Every student needs a dictonary in class.|dictonary|dictionary",
    ],
    [
      "We had to find accomodation before the conference began.|accomodation|accommodation",
      "Is it neccessary to explain why the experiment failed?|neccessary|necessary",
      "We tried to persuade the goverment to revise its policy.|goverment|government",
      "The scientist's discovery had an immedaite impact on the region.|immedaite|immediate",
      "Although the crowd was quiet, the speaker seemed embarassed.|embarassed|embarrassed",
      "Their enviroment changed faster than anyone expected.|enviroment|environment",
      "She had an oppotunity to speak, yet she chose to listen.|oppotunity|opportunity",
      "It is hard to stay independant when rents are rising.|independant|independent",
      "Unless we act now, the consequences could be seriuos.|seriuos|serious",
      "We want to make the training more accesible to adults.|accesible|accessible",
      "I cannot say with certainty that the plan will be succesful.|succesful|successful",
      "They argued that public transport was more convinient.|convinient|convenient",
    ],
    [
      "Desipte the mounting criticism, the board refused to reconsider.|Desipte|Despite",
      "The committee questioned the feasibilty of a second trial.|feasibilty|feasibility",
      "Rarely has a single occurence prompted such a heated debate.|occurence|occurrence",
      "If we wish to restore confidence, we must act transparenlty.|transparenlty|transparently",
      "It would be irresponsible to underestimate the significnace of the findings.|significnace|significance",
      "She disputed the claim that access alone guarantees equailty.|equailty|equality",
      "No one could explain the discrepency between the two estimates.|discrepency|discrepancy",
      "Acknowlegding these constraints is essential to a fair assessment.|Acknowlegding|Acknowledging",
      "Their reluctance to cooperate was entirely understanadble.|understanadble|understandable",
      "The panel's recomendation was endorsed without further debate.|recomendation|recommendation",
      "The initial findings were consistent with our hypotthesis.|hypotthesis|hypothesis",
      "Although they disagreed, each recognised the other's committment.|committment|commitment",
    ],
    [
      "The essay's apparent simplicity belies its conceptual sophisticaiton.|sophisticaiton|sophistication",
      "To describe this arrangement as permanent would be miselading.|miselading|misleading",
      "An ostensbily impartial review obscured a conflict of interest.|ostensbily|ostensibly",
      "His argument presupposes a degree of unanimtiy that never existed.|unanimtiy|unanimity",
      "Nevertheless, it would be presumptous to dismiss the alternative outright.|presumptous|presumptuous",
      "Had the distinction been unequivcoal, the appeal might have failed.|unequivcoal|unequivocal",
      "The very ambiguity she deplored was indispensible to the compromise.|indispensible|indispensable",
      "What lends the narrative credibility is its deliberate restarint.|restarint|restraint",
      "The apparently paradoxical outcome is, in retrospect, unsurprisnig.|unsurprisnig|unsurprising",
      "Their acquiescense should hardly be mistaken for informed consent.|acquiescense|acquiescence",
      "The intervention inadvertently reinforced the heirarchy it sought to dismantle.|heirarchy|hierarchy",
      "Were the evidence less ambiguos, I might concede the point.|ambiguos|ambiguous",
    ],
  ],
  de: [
    [
      "Das ist mein Fruend.|Fruend|Freund",
      "Ich trinke gern Waser.|Waser|Wasser",
      "Meine Mutetr ist hier.|Mutetr|Mutter",
      "Ich kaufe heute ein Brott.|Brott|Brot",
      "Wir lernen zusamen.|zusamen|zusammen",
      "Mein Fahhrad ist rot.|Fahhrad|Fahrrad",
      "Ich esse einen Apfle.|Apfle|Apfel",
      "Ich brauche meine Brile.|Brile|Brille",
      "Ich wohne in einer Wonhung.|Wonhung|Wohnung",
      "Wo ist die Küceh?|Küceh|Küche",
      "Huete ist es warm.|Huete|Heute",
      "Mein Vtaer ist müde.|Vtaer|Vater",
    ],
    [
      "Am Mitwoch gehe ich zum Arzt.|Mitwoch|Mittwoch",
      "Kann ich hier mit Karte bezhalen?|bezhalen|bezahlen",
      "Die Haltestele liegt gleich um die Ecke.|Haltestele|Haltestelle",
      "Wir gehen am Wochenende einkauffen.|einkauffen|einkaufen",
      "Ich muss für die Prufung lernen.|Prufung|Prüfung",
      "Wir warten noch auf den Autobuss.|Autobuss|Autobus",
      "Nach der Arbeit besuche ich meine Schwseter.|Schwseter|Schwester",
      "Die Kidner spielen draußen.|Kidner|Kinder",
      "Mein Schlüssel liegt im Schlafzimer.|Schlafzimer|Schlafzimmer",
      "Wegen des Wetters bleiben wir zu Huase.|Huase|Hause",
      "Der Zug kommt funf Minuten später.|funf|fünf",
      "Am Wochennende schlafen wir länger.|Wochennende|Wochenende",
    ],
    [
      "Ich habe die Rechung bezahlt, obwohl sie zu hoch war.|Rechung|Rechnung",
      "Wir hoffen, dass die Bestatigung bald kommt.|Bestatigung|Bestätigung",
      "Das ist der Kollege, der mir gsetern geholfen hat.|gsetern|gestern",
      "Sie braucht eine Erlaubniss, um hier zu arbeiten.|Erlaubniss|Erlaubnis",
      "Ich habe den Sprachkusr gebucht, den du empfohlen hast.|Sprachkusr|Sprachkurs",
      "Wenn die Heizung ausfällt, rufe ich den Hausmeitser an.|Hausmeitser|Hausmeister",
      "Wir müssen die Besprechnung auf morgen verschieben.|Besprechnung|Besprechung",
      "Trotz der Verspatung haben wir den Anschluss erreicht.|Verspatung|Verspätung",
      "Ich würde gern wissen, ob die Bücherei geöfnet ist.|geöfnet|geöffnet",
      "Sie sucht eine neue Arbeiststelle in der Nähe.|Arbeiststelle|Arbeitsstelle",
      "Bitte sagen Sie mir, wann das Vorstellungsgespäch beginnt.|Vorstellungsgespäch|Vorstellungsgespräch",
      "Wir brauchen eine günstigere Verbidnung nach Köln.|Verbidnung|Verbindung",
    ],
    [
      "Die Vorausetzung für die Teilnahme ist ein gültiger Ausweis.|Vorausetzung|Voraussetzung",
      "Obwohl der Antrag abgelehnt wurde, blieb sie zuversichtilch.|zuversichtilch|zuversichtlich",
      "Die Stadt will den öffenltichen Verkehr ausbauen.|öffenltichen|öffentlichen",
      "Unser Unternehmen übernimmt die Verantworung für den Schaden.|Verantworung|Verantwortung",
      "Ich bezweifle, dass diese Maßname ausreicht.|Maßname|Maßnahme",
      "Eine gute Krankenversichreung ist im Ausland wichtig.|Krankenversichreung|Krankenversicherung",
      "Wir setzen uns dafür ein, dass die Umwelt besser geschüzt wird.|geschüzt|geschützt",
      "Wir sollten das Risiko berucksichtigen, bevor wir unterschreiben.|berucksichtigen|berücksichtigen",
      "Die Grupppe konnte sich trotz der Probleme einigen.|Grupppe|Gruppe",
      "Die Frage ist, ob sich diese Investitoin langfristig lohnt.|Investitoin|Investition",
      "Wer Fragen hat, kann sich an die Beratungsstele wenden.|Beratungsstele|Beratungsstelle",
      "Die Schwierigkeit besteht darin, eine einheitliche Löusng zu finden.|Löusng|Lösung",
    ],
    [
      "Ob sich der Aufwand lohnt, hängt von der Wirksmakeit der Methode ab.|Wirksmakeit|Wirksamkeit",
      "Die Wissenschaftlerin forderte eine nachvollziehbare Begündung ihrer Entscheidung.|Begündung|Begründung",
      "Die Ergebnisse lassen sich nur unter Vorbehalt verallgemeinren.|verallgemeinren|verallgemeinern",
      "Diese Einschatzung greift zu kurz, weil sie die Folgekosten ausblendet.|Einschatzung|Einschätzung",
      "Die Kommission betonte die Notwendigket weiterer Verhandlungen.|Notwendigket|Notwendigkeit",
      "Je länger die Untersuchung dauert, desto geringer wird die Wahrschienlichkeit eines Erfolgs.|Wahrschienlichkeit|Wahrscheinlichkeit",
      "Trotz erheblicher Einschränkungen blieb die Wettbewerbsfähgikeit erhalten.|Wettbewerbsfähgikeit|Wettbewerbsfähigkeit",
      "Das Ziel ist eine gerechtere Verteilug der vorhandenen Mittel.|Verteilug|Verteilung",
      "Die Stadt plant, den Fachkräftemagnel gezielt zu bekämpfen.|Fachkräftemagnel|Fachkräftemangel",
      "Die Entscheidung hat weitriechende Folgen für den gesamten Bereich.|weitriechende|weitreichende",
      "Hätte man die Risiken rechtzetig erkannt, wäre der Schaden geringer gewesen.|rechtzetig|rechtzeitig",
      "Ihre Argumentation beruht auf einer unzulässigen Vereinfahcung.|Vereinfahcung|Vereinfachung",
    ],
    [
      "Die vermeintliche Eindeutigkiet erweist sich bei näherer Betrachtung als trügerisch.|Eindeutigkiet|Eindeutigkeit",
      "Seine Haltung zeugt von einem ausgeprägten Verantwortungsbewusstein.|Verantwortungsbewusstein|Verantwortungsbewusstsein",
      "Dass der Vorschlag durchsetzbar sei, ist eine fragwürdige Unterstelung.|Unterstelung|Unterstellung",
      "Ihre Kritik galt der mangelnden Verhältnismäßigkiet des Eingriffs.|Verhältnismäßigkiet|Verhältnismäßigkeit",
      "Die behauptete Unvereinbarkiet beider Prinzipien ist keineswegs erwiesen.|Unvereinbarkiet|Unvereinbarkeit",
      "Die Rechtsprechung setzt der Vertragsfreihet enge Grenzen.|Vertragsfreihet|Vertragsfreiheit",
      "Die viel beschworene Unabhängikeit blieb ein leeres Versprechen.|Unabhängikeit|Unabhängigkeit",
      "Die unterstellte Selbstverständlihckeit hält einer Prüfung kaum stand.|Selbstverständlihckeit|Selbstverständlichkeit",
      "Die Auswirkungen lassen sich angesichts der Wechselwirkugnen kaum isolieren.|Wechselwirkugnen|Wechselwirkungen",
      "Die Maßnahme wurde ungeachtet ihrer Widersprüchlichkiet verteidigt.|Widersprüchlichkiet|Widersprüchlichkeit",
      "Von einer grundlegenden Neuorientierug kann kaum die Rede sein.|Neuorientierug|Neuorientierung",
      "So einleuchtend die These wirkt, so lückenhaft ist die Beweisfühung.|Beweisfühung|Beweisführung",
    ],
  ],
};

// Additional scenarios first run after the spelling policy was frozen.
// The first run exposed final-key errors. Subsequent runs are regression checks.
export const confirmation = {
  en: [
    [
      "The window is openn.|openn|open",
      "I have a new penciil.|penciil|pencil",
      "Where is my jakcet?|jakcet|jacket",
      "She likes chese.|chese|cheese",
      "We eat rice for dinenr.|dinenr|dinner",
      "My unlce lives near us.|unlce|uncle",
    ],
    [
      "My luggage is too haevy to carry.|haevy|heavy",
      "Can I borrow your umbrellla?|umbrellla|umbrella",
      "The hairdresser is next to the pharamcy.|pharamcy|pharmacy",
      "I left my glasses in the batroom.|batroom|bathroom",
      "We planned a surpirse for her birthday.|surpirse|surprise",
      "I need to buy some vegtables for dinner.|vegtables|vegetables",
    ],
    [
      "I had to cancel my reservatoin because my train was late.|reservatoin|reservation",
      "He went back to the office to collect his documments.|documments|documents",
      "We missed the beginnig of the film because the bus broke down.|beginnig|beginning",
      "We joined a group of volnteers who clean the park every month.|volnteers|volunteers",
      "I tried to avoid the busiest part of the motorwqy.|motorwqy|motorway",
      "Could you tell me which platform the train leaves from on Tuesdya?|Tuesdya|Tuesday",
    ],
    [
      "We never found out who was resposnible for the delay.|resposnible|responsible",
      "Taking a longer route would reduce our fuel consumpton.|consumpton|consumption",
      "The board asked for a detailled account of the incident.|detailled|detailed",
      "There is considerable presxure to keep prices low.|presxure|pressure",
      "The researchers questioned the reliablity of the survey.|reliablity|reliability",
      "She took a risk by sharing confidential informatiob with the press.|informatiob|information",
    ],
    [
      "We have yet to determine whether the figures are represenative.|represenative|representative",
      "His decision conflicted with the organisation's stated obejctives.|obejctives|objectives",
      "There is no consensus on the long-term implications of the legislatoin.|legislatoin|legislation",
      "Her findings challenge a deeply rooted assumptiom about motivation.|assumptiom|assumption",
      "Whatever the outcome, the inquiry must be conducted indepedently.|indepedently|independently",
      "The justification for the exemption remains unconvincnig.|unconvincnig|unconvincing",
    ],
    [
      "The speaker's measured tone lent undue authorrity to a dubious claim.|authorrity|authority",
      "What appeared to be a concession was in fact a rhetorical manoevre.|manoevre|manoeuvre",
      "Her memoir resists any simplistci distinction between memory and invention.|simplistci|simplistic",
      "Their ostensibly generous offer concealed an ulteroir motive.|ulteroir|ulterior",
      "The review exposed a series of methodologcial inconsistencies.|methodologcial|methodological",
      "The historian questioned the authentcity of the unsigned correspondence.|authentcity|authenticity",
    ],
  ],
  de: [
    [
      "Ich esse gern Oragnen.|Oragnen|Orangen",
      "Das ist mein Zimmmer.|Zimmmer|Zimmer",
      "Wir spielen im Gartem.|Gartem|Garten",
      "Das ist ein Stuhl aus Hloz.|Hloz|Holz",
      "Ich trinke eine Tase Tee.|Tase|Tasse",
      "Meine Eltren sind hier.|Eltren|Eltern",
    ],
    [
      "Der Bahnof liegt neben dem Hotel.|Bahnof|Bahnhof",
      "Meine Tasche ist leider kaputtt.|kaputtt|kaputt",
      "Wir brauchen noch eine Fahrkrate.|Fahrkrate|Fahrkarte",
      "Ich habe meinen Schlüsel verloren.|Schlüsel|Schlüssel",
      "Dort kann man frisches Gemuse kaufen.|Gemuse|Gemüse",
      "Ich nehme immer eine Flasche Wasswr mit.|Wasswr|Wasser",
    ],
    [
      "Ich bin umgezogen, weil die alte Miete zu teeur war.|teeur|teuer",
      "Sie möchte wissen, wann die Austellung beginnt.|Austellung|Ausstellung",
      "Gestern habe ich ein Paket von der Nachbairn bekommen.|Nachbairn|Nachbarin",
      "Das Formular muss bis Freitga ausgefüllt werden.|Freitga|Freitag",
      "Wenn die Schule geschlossen ist, brauche ich eine Kinderbetreung.|Kinderbetreung|Kinderbetreuung",
      "Nach dem Essen sind wir am Fluss spazieren gegngen.|gegngen|gegangen",
    ],
    [
      "Die Firma übernimmt die Kosten für die Fortbidlung.|Fortbidlung|Fortbildung",
      "Trotz des Sturms waren fast alle Teilnehmwr pünktlich.|Teilnehmwr|Teilnehmer",
      "Wir müssen die Lieferfristen überprüfen, bevor der Vertrag in Kraft trittt.|trittt|tritt",
      "Sie fragte, welche Unteralgen sie noch einreichen müsse.|Unteralgen|Unterlagen",
      "Die Arbeitsbedingugen haben sich seitdem deutlich verbessert.|Arbeitsbedingugen|Arbeitsbedingungen",
      "Die Zeitung berichtete über die Folgen des Klimawandles.|Klimawandles|Klimawandels",
    ],
    [
      "Es ist fraglich, ob sich diese Entwicklung langfristig aufhlaten lässt.|aufhlaten|aufhalten",
      "Die Studie untersucht, inwiefern soziale Herkunft die Bildungschancem beeinflusst.|Bildungschancem|Bildungschancen",
      "Die Kommission äußerte Zweifel an der Glaubwürdikeit des Zeugen.|Glaubwürdikeit|Glaubwürdigkeit",
      "Die vorgeschlagene Regelung lässt erhebliichen Spielraum für Ausnahmen.|erhebliichen|erheblichen",
      "In der Debatte wurde die finanzielle Belastunh der Gemeinden unterschätzt.|Belastunh|Belastung",
      "Über die langfristigen Auswikrungen bestand keine Einigkeit.|Auswikrungen|Auswirkungen",
    ],
    [
      "Der Autor lässt offen, inwiefern diese Deutung einer kritischen Prüfung standhalt.|standhalt|standhält",
      "Wer aus Schweigen Zustimmung ableitet, verkennt die Vielschichtgkeit der Situation.|Vielschichtgkeit|Vielschichtigkeit",
      "Die behauptete Alternativlosigkiet lässt sich kaum rechtfertigen.|Alternativlosigkiet|Alternativlosigkeit",
      "Die Stellungnahme offenbart ein bemerkenswetres Maß an Zurückhaltung.|bemerkenswetres|bemerkenswertes",
      "Es wäre voreilig, aus dieser Randbemerkung auf die Absichtem der Verfasserin zu schließen.|Absichtem|Absichten",
      "Die Ausführungen zeichnen sich durch außergewöhnliche Präzisionn aus.|Präzisionn|Präzision",
    ],
  ],
};
// Final comparison after the spelling policy was fixed. Each clean sentence
// supplies the same marked target in isolation and in its original context.
const finalSentences = {
  en: [
    [
      "My [sister] is at home.",
      "I see a [rabbit].",
      "The [door] is blue.",
      "She drinks [milk].",
      "We take the [train].",
      "I have a [pocket] in my coat.",
    ],
    [
      "My [parents] came home late.",
      "Could you close the [window] for me?",
      "I need a [blanket] for the night.",
      "We washed the [dishes] after dinner.",
      "I forgot my [wallet] at home.",
      "We made a [sandwich] before school.",
    ],
    [
      "I could not find the [entrance] to the museum.",
      "The [suitcase] that I bought last week is broken.",
      "She took a taxi to the [airport] because she was late.",
      "I have been looking for a new [apartment] since April.",
      "We visited the [castle] where the film was made.",
      "I borrowed a [camera] so that I could take better photos.",
    ],
    [
      "The new [equipment] proved more expensive than we had expected.",
      "I wish I had asked for [permission] before publishing the interview.",
      "The council delayed its [decision] until residents had been consulted.",
      "She objected to the [proposal] on practical grounds.",
      "The air quality has improved [considerably] since the factory closed.",
      "Employees can attend a [workshop] unless they are on duty.",
    ],
    [
      "Even if we accept that premise, the [conclusion] does not follow.",
      "That interpretation rests on a [questionable] distinction between intent and outcome.",
      "The report exposed a serious [shortcoming] in how funding was allocated.",
      "Few observers anticipated the [magnitude] of the economic recovery.",
      "The lawyer challenged the [validity] of the agreement on procedural grounds.",
      "Public support declined as the [uncertainty] surrounding the reform grew.",
    ],
    [
      "The narrator's studied [indifference] conceals a profound sense of loss.",
      "No amount of [eloquence] can compensate for the absence of evidence.",
      "The policy owes its longevity to an [unlikely] alliance of bitter rivals.",
      "What makes the passage so [compelling] is precisely what defies translation.",
      "The argument hinges on a subtle [distinction] between omission and distortion.",
      "Their professed neutrality was hardly [compatible] with the commitments they had made.",
    ],
  ],
  de: [
    [
      "Ich sehe eine [Katze].",
      "Meine [Tasche] ist blau.",
      "Das [Fenster] ist offen.",
      "Ich lese ein [Buch].",
      "Die [Blume] ist rot.",
      "Meine [Schuhe] sind neu.",
    ],
    [
      "Wir warten vor dem [Museum].",
      "Die [Bäckerei] ist heute geschlossen.",
      "Sie hat ihren [Mantel] im Zug vergessen.",
      "Kannst du die [Flasche] öffnen?",
      "Ich möchte ein [Paket] abholen.",
      "Wir besuchen morgen unseren [Großvater].",
    ],
    [
      "Ich bleibe zu Hause, weil die [Heizung] kaputt ist.",
      "Ich suche die [Adresse], die du mir gestern gegeben hast.",
      "Bevor wir losfahren, müssen wir die [Koffer] packen.",
      "Sie hat einen [Nebenjob] gefunden, um Geld zu sparen.",
      "Wenn du möchtest, können wir am [Sonntag] wandern gehen.",
      "Ich freue mich auf die [Ferien], weil ich endlich Zeit zum Lesen habe.",
    ],
    [
      "Wir sollten die [Kosten] überprüfen, bevor wir den Auftrag erteilen.",
      "Obwohl die [Nachfrage] gestiegen ist, bleiben die Preise stabil.",
      "Es wird erwartet, dass der [Verbrauch] weiter sinkt.",
      "Die [Veranstaltung] musste wegen des Sturms abgesagt werden.",
      "Wir haben erfahren, dass sich die [Lieferung] verzögert.",
      "Die [Rückkehr] ins Büro fiel ihr schwerer als erwartet.",
    ],
    [
      "Die [Auswertung] der Daten lässt keine eindeutigen Schlüsse zu.",
      "Es bleibt abzuwarten, ob die [Reform] die erhoffte Wirkung erzielt.",
      "Was den [Zeitaufwand] betrifft, sind die Angaben wenig verlässlich.",
      "Die [Bevölkerung] wurde erst informiert, nachdem die Entscheidung gefallen war.",
      "Die Kritik richtet sich vor allem gegen die [Umsetzung] des Vorhabens.",
      "Der [Zusammenhang] zwischen diesen Befunden bedarf einer genaueren Analyse.",
    ],
    [
      "Die Schärfe seiner [Kritik] steht in auffälligem Gegensatz zum versöhnlichen Schluss.",
      "Der [Wortlaut] der Klausel lässt mehrere einander widersprechende Deutungen zu.",
      "Die [Anspielung] erschließt sich nur bei genauer Kenntnis der Vorgeschichte.",
      "So schlüssig der Entwurf wirkt, so fraglich bleibt seine [Tragfähigkeit].",
      "Die Autorin spielt mit der [Erwartung], dass sich die Widersprüche auflösen lassen.",
      "Der [Einwand] beruht auf einer Unterscheidung, die der Text selbst unterläuft.",
    ],
  ],
};
const contextSentences = {
  en: [
    [
      "My [mother] works here.",
      "The [table] is round.",
      "Our [garden] is small.",
      "This is a [yellow] cup.",
      "The [pencil] is red.",
      "I need a [ticket].",
      "I drink [orange] juice.",
      "I like this [shirt].",
    ],
    [
      "I [borrowed] a book from Sam.",
      "We waited outside the [cinema].",
      "There is a [market] near my flat.",
      "My [cousin] visited us on Friday.",
      "The [weather] was lovely all week.",
      "I left my [jacket] on the bus.",
      "She bought a warm [blanket].",
      "My [parents] arrive tomorrow.",
    ],
    [
      "I changed my [password] because I forgot the old one.",
      "Although it was raining, nobody opened an [umbrella].",
      "If we leave now, we can catch the [earlier] train.",
      "While we were away, our [neighbors] fed the cat.",
      "She was [surprised] to find a letter in the box.",
      "I decided to attend the [meeting] after all.",
      "The driver gave us clear [directions] to the lake.",
      "I returned the [camera] that had stopped working.",
    ],
    [
      "The team postponed the [launch] until the tests were complete.",
      "I would have applied if I had known about the [vacancy].",
      "The new [schedule] allows us to spend more time outdoors.",
      "A better [balance] between work and rest may help.",
      "They reached an [agreement] despite their initial doubts.",
      "She gained [confidence] by giving short talks at work.",
      "The [committee] rejected the plan, although the cost was low.",
      "His [argument] sounded convincing until I checked the figures.",
    ],
    [
      "The [evidence] on which the entire case rested proved unreliable.",
      "Under no circumstances should [personal] data be disclosed without consent.",
      "The claim is based on an [assumption] that deserves closer scrutiny.",
      "The [proportion] of households affected varies considerably across regions.",
      "Few analysts had [anticipated] how quickly the market would recover.",
      "Only after the deadline had passed did the [editor] explain the delay.",
      "The [distinction] between intent and outcome is particularly important here.",
      "A [reasonable] compromise would have prevented months of litigation.",
    ],
    [
      "What might appear to be [neutrality] can, in practice, perpetuate an imbalance.",
      "The report's [conclusion] rests on a premise that few specialists would endorse.",
      "Had the [objections] been aired sooner, the dispute might have been resolved.",
      "The striking [similarity] between the accounts hardly rules out coincidence.",
      "The [interpretation] she advances is persuasive only in a narrow sense.",
      "The [contradiction] becomes apparent once the underlying assumptions are made explicit.",
      "Whether the [intervention] was justified remains open to debate.",
      "The author uses [ambiguity] to undermine our confidence in the narrator.",
    ],
  ],
  de: [
    [
      "Meine [Mutter] ist hier.",
      "Der [Tisch] ist rund.",
      "Unser [Garten] ist klein.",
      "Ich kaufe eine [Lampe].",
      "Mein [Bleistift] ist rot.",
      "Ich brauche eine [Fahrkarte].",
      "Das [Fenster] ist offen.",
      "Das ist mein [Zimmer].",
    ],
    [
      "Ich kaufe jeden Samstag [Brötchen].",
      "Wir stehen vor dem [Theater].",
      "In der Nähe ist ein [Markt].",
      "Meine [Cousine] besucht uns am Freitag.",
      "Gestern war das [Wetter] schön.",
      "Meine [Jacke] liegt im Bus.",
      "Wir brauchen eine warme [Decke].",
      "Meine [Eltern] kommen morgen.",
    ],
    [
      "Ich habe mein [Passwort] geändert, weil ich es vergessen hatte.",
      "Obwohl es regnete, nahm er keinen [Regenschirm] mit.",
      "Wenn wir jetzt gehen, erreichen wir den [früheren] Zug.",
      "Als wir im Urlaub waren, fütterten die [Nachbarn] unsere Katze.",
      "Sie war [überrascht], als sie den Brief fand.",
      "Ich komme zur [Besprechung], falls der Zug pünktlich ist.",
      "Der Fahrer hat uns die [Richtung] gezeigt.",
      "Die [Kamera], die ich gekauft habe, ist kaputt.",
    ],
    [
      "Wir verschieben die [Reise], bis alle wieder gesund sind.",
      "Ich hätte mich beworben, wenn ich von der [Stelle] gewusst hätte.",
      "Der neue [Stundenplan] lässt genügend Zeit für Pausen.",
      "Die [Verbindung] wurde trotz der Bauarbeiten nicht unterbrochen.",
      "Sie erzielten eine [Einigung], obwohl ihre Ziele verschieden waren.",
      "Durch die Vorträge gewann sie an [Selbstvertrauen].",
      "Der [Ausschuss] lehnte den Antrag trotz geringer Kosten ab.",
      "Sein [Argument] überzeugte mich, bis ich die Zahlen sah.",
    ],
    [
      "Die [Beweise], auf denen das Urteil beruhte, waren unzuverlässig.",
      "Unter keinen Umständen dürfen [persönliche] Daten weitergegeben werden.",
      "Diese [Annahme] bedarf einer eingehenden Prüfung.",
      "Der [Anteil] der betroffenen Haushalte schwankt je nach Region.",
      "Kaum jemand hatte mit einer so schnellen [Erholung] gerechnet.",
      "Erst nach Ablauf der Frist wurde die [Verzögerung] bekannt.",
      "Die [Unterscheidung] zwischen Absicht und Wirkung ist hier entscheidend.",
      "Ein [Kompromiss] hätte den monatelangen Streit verhindert.",
    ],
    [
      "Was wie [Neutralität] erscheint, kann bestehende Ungleichheiten verstärken.",
      "Die [Schlussfolgerung] beruht auf einer Prämisse, die kaum jemand teilt.",
      "Hätte man die [Einwände] früher gehört, wäre der Streit vermeidbar gewesen.",
      "Die [Ähnlichkeit] der Berichte schließt einen Zufall keineswegs aus.",
      "Diese [Auslegung] überzeugt nur unter bestimmten Voraussetzungen.",
      "Der [Widerspruch] tritt erst bei genauerer Betrachtung zutage.",
      "Ob der [Eingriff] gerechtfertigt war, bleibt umstritten.",
      "Die [Mehrdeutigkeit] des Textes erschwert eine eindeutige Zuordnung.",
    ],
  ],
};
// New targets distinct from all four earlier sets. Keep this round separate
// so it can also be replayed against the previous offline bundle.
export const transferRound = typedRows({
  en: [
    [
      "My [hamster] is white.",
      "She has a [purple] hat.",
      "I eat [grapes] every day.",
      "His [trousers] are black.",
      "That [monkey] is small.",
      "She reads a [comic].",
    ],
    [
      "I [invited] the whole class to my party.",
      "Can you pass me the [butter], please?",
      "We had a [picnic] by the river.",
      "She forgot to bring a [towel].",
      "He sells fruit at the [corner] shop.",
      "I usually have [cereal] before work.",
    ],
    [
      "Once we had crossed the [bridge], we could see the tower.",
      "They replaced the [battery] because the phone stopped working.",
      "I had to choose between two [courses].",
      "If the [printer] breaks again, let me know.",
      "She was [nervous] about driving alone.",
      "The [gardener] offered to water the plants.",
    ],
    [
      "The short [survey] revealed how the residents felt about the park.",
      "Unless the [budget] increases, the plan will fail.",
      "He sent a written [apology] after the misunderstanding.",
      "I would rather discuss this in [private].",
      "The [director] set a deadline that few of us could meet.",
      "The museum's new [exhibition] attracted visitors despite the rain.",
    ],
    [
      "The testimony was dismissed on the grounds that it lacked [credibility].",
      "Far from being [inevitable], the outcome was the result of a deliberate choice.",
      "The [transition] was smoother than anyone had anticipated.",
      "A lack of [funding] has hampered efforts to replicate the study.",
      "The results depend on the [accuracy] of the original estimates.",
      "What matters is whether the measures are [sustainable] in the long term.",
    ],
    [
      "The [paradox] is that efforts to reduce risk can end up increasing it.",
      "The distinction is subtle enough to escape a [casual] reader.",
      "The [consensus] that emerged was fragile at best.",
      "The author's [reluctance] to draw a firm conclusion is entirely understandable.",
      "It is the [subtlety] of her response that gives the scene its force.",
      "Even a modest change in the [threshold] would have altered the outcome.",
    ],
  ],
  de: [
    [
      "Mein [Kaninchen] ist weiß.",
      "Sie hat eine [Mütze].",
      "Ich esse gern [Käse].",
      "Das ist meine [Hose].",
      "Der kleine [Vogel] singt.",
      "Ich lese ein [Heft].",
    ],
    [
      "Ich habe meine ganze [Klasse] eingeladen.",
      "Kannst du mir die [Butter] geben?",
      "Wir machen am Fluss ein [Picknick].",
      "Sie hat ihr [Handtuch] vergessen.",
      "Er arbeitet in einem kleinen [Laden].",
      "Wir essen morgens [Müsli] mit Obst.",
    ],
    [
      "Nachdem wir die [Brücke] überquert hatten, sahen wir den Turm.",
      "Wir haben die [Batterie] gewechselt, weil das Radio nicht mehr lief.",
      "Ich muss zwischen zwei [Kursen] wählen.",
      "Falls der [Drucker] wieder kaputtgeht, sag mir Bescheid.",
      "Sie war [nervös], weil sie allein fahren musste.",
      "Der [Gärtner] bot an, die Blumen zu gießen.",
    ],
    [
      "Die [Umfrage] zeigte, wie unterschiedlich die Interessen waren.",
      "Wenn der [Haushalt] gekürzt wird, müssen wir den Plan ändern.",
      "Nach dem Streit schrieb er eine [Entschuldigung].",
      "Ich würde das lieber [persönlich] besprechen.",
      "Die [Leitung] setzte eine Frist, die kaum einzuhalten war.",
      "Trotz des Regens besuchten viele Menschen die [Buchmesse].",
    ],
    [
      "Die [Aussage] des Zeugen war kaum noch glaubwürdig, als neue Fakten bekannt wurden.",
      "Der Ausgang war keineswegs [unvermeidlich], wie man später behauptete.",
      "Der [Übergang] verlief reibungsloser als erwartet.",
      "Die [Finanzierung] des Vorhabens ist nach wie vor ungeklärt.",
      "Der Erfolg hängt von der [Genauigkeit] der Angaben ab.",
      "Ob diese Maßnahmen langfristig [tragfähig] sind, ist fraglich.",
    ],
    [
      "Das eigentliche [Paradox] besteht darin, dass jede Absicherung neue Risiken birgt.",
      "Der feine [Unterschied] dürfte vielen Lesern entgangen sein.",
      "Der mühsam erzielte [Konsens] erwies sich als brüchig.",
      "Die [Zurückhaltung] der Forscher lässt sich durchaus nachvollziehen.",
      "Die [Ironie] seiner Bemerkung blieb den meisten verborgen.",
      "Eine geringfügige Änderung des [Grenzwertes] hätte das Ergebnis umgekehrt.",
    ],
  ],
});
// Separate vocabulary and sentences for transfer checks at all six levels.
// Use the same corruption schedule as prior rounds for a paired comparison.
export const generalizationRound = typedRows({
  en: [
    [
      "My [mouse] is small.",
      "She has a red [spoon].",
      "My [aunt] is here.",
      "I see a [school] bus.",
      "I drink [lemon] juice.",
      "We have a [house].",
    ],
    [
      "We bought a new [pillow] yesterday.",
      "I need a [backpack] for this trip.",
      "My [daughter] works at a hotel.",
      "She forgot her [scarf] on the train.",
      "We had a [barbecue] on Sunday.",
      "The [dentist] is busy today.",
    ],
    [
      "The [passenger] asked if the seat was free.",
      "They took a [shortcut] to avoid the traffic.",
      "The [forecast] said it would rain.",
      "Our [landlord] promised to fix the window.",
      "He received a [refund] after he complained.",
      "She gave us a [receipt] for the tickets.",
    ],
    [
      "The committee called for more [proof] before voting.",
      "The change in the [timetable] caught us by surprise.",
      "The report highlights a [shortage] of skilled workers.",
      "Even a modest [discount] could attract new customers.",
      "The museum reopened after a lengthy [renovation].",
      "His [explanation] failed to win public support.",
    ],
    [
      "The mayor faced [criticism] for ignoring the warnings.",
      "The review identified a [gap] between the two figures.",
      "The [incentive] proved less effective than expected.",
      "The dispute was settled through [mediation].",
      "Despite initial [resistance], the changes were approved.",
      "We questioned the [clarity] of the comparison.",
    ],
    [
      "Her [rhetoric] belied how little she knew about the subject.",
      "His apparent [detachment] concealed a growing sense of unease.",
      "The speaker's [irony] invited several conflicting interpretations.",
      "Few observers anticipated the [repercussions] of that decision.",
      "He exposed the [hypocrisy] inherent in the proposal.",
      "The account lacked the [sensitivity] that the circumstances demanded.",
    ],
  ],
  de: [
    [
      "Mein [Bruder] ist hier.",
      "Ich esse eine [Banane].",
      "Das [Pferd] ist braun.",
      "Ich sehe eine [Orange].",
      "Das [Kleid] ist neu.",
      "Der [Kuchen] ist gut.",
    ],
    [
      "Sie braucht einen [Schirm] für die Reise.",
      "Ich habe meinen [Ausweis] verloren.",
      "Der [Supermarkt] ist heute geschlossen.",
      "Er wartet vor der [Apotheke].",
      "Das [Frühstück] ist schon fertig.",
      "Ich habe die [Einladung] vergessen.",
    ],
    [
      "Die [Abfahrt] wurde wegen der Baustelle verlegt.",
      "Ich habe eine [Quittung] für das Fahrrad bekommen.",
      "Der [Vermieter] will die Wohnung renovieren.",
      "Er nahm eine [Abkürzung], weil er spät dran war.",
      "Ich habe die [Anleitung] zweimal gelesen.",
      "Sie hat eine [Nachricht] per Post erhalten.",
    ],
    [
      "Der [Vortrag] war trotz der Hitze gut besucht.",
      "Wir brauchen einen [Nachweis] für die Zahlung.",
      "Die [Mehrheit] stimmte dem Vorschlag zu.",
      "Der [Aufwand] war größer als erwartet.",
      "Die [Stichprobe] zeigte deutliche Unterschiede.",
      "Zum Glück ließ sich der [Schaden] begrenzen.",
    ],
    [
      "Die [Erklärung] überzeugte selbst die Kritiker.",
      "Er betonte die [Dringlichkeit] der Reform.",
      "Die [Analyse] der Daten nahm Monate in Anspruch.",
      "Die [Zuständigkeit] war lange umstritten.",
      "Die [Vermutung] erwies sich als unbegründet.",
      "Das [Ergebnis] blieb jedoch umstritten.",
    ],
    [
      "Seine [Gelassenheit] wurde fälschlich als Zustimmung gedeutet.",
      "Der Text gewinnt durch seine sprachliche [Schärfe].",
      "Die [Vieldeutigkeit] des Begriffs erschwert den Vergleich.",
      "Ihr fehlte das [Fingerspitzengefühl], um den Streit zu schlichten.",
      "Die [Tragweite] des Urteils zeigte sich erst Jahre später.",
      "Die Rede ließ jede [Sachlichkeit] vermissen.",
    ],
  ],
});
// Further development round. The first run exposed errors in abstract nouns.
export const auditRound = typedRows({
  en: [
    [
      "I see an [elephant].",
      "The [tiger] is big.",
      "She is a [doctor].",
      "I have a [tomato].",
    ],
    [
      "There is a [village] near the lake.",
      "He sent a [postcard] from Rome.",
      "I bought a [sweater] for my son.",
      "They waited on the [platform].",
    ],
    [
      "We sent the [envelope] by post.",
      "If you miss the [deadline], you can still apply next year.",
      "The [farmer] offered to show us around.",
      "The hotel provides a free [toothbrush] on request.",
    ],
    [
      "The [findings] cast doubt on the original theory.",
      "Their [estimates] proved too optimistic.",
      "The [framework] is flexible enough to accommodate change.",
      "The latest [results] suggest that demand has fallen.",
    ],
    [
      "It was a minor [concession] in a much larger dispute.",
      "Her [curiosity] prompted her to challenge the assumption.",
      "The essay offers a rare [insight] into village life.",
      "The judge expressed [contempt] for the practice.",
    ],
    [
      "His [tenacity] eventually wore down even his fiercest critics.",
      "The novel captures every [nuance] of the encounter.",
      "Voter [apathy] proved a greater obstacle than opposition.",
      "The prose is remarkable for its [wit] in the face of tragedy.",
    ],
  ],
  de: [
    [
      "Das [Hemd] ist blau.",
      "Der [Stuhl] ist klein.",
      "Ich trinke [Milch].",
      "Wir haben einen [Hund].",
    ],
    [
      "Wir treffen uns vor dem [Rathaus].",
      "Hast du meinen [Geldbeutel] gesehen?",
      "Ich möchte einen [Termin] vereinbaren.",
      "Der [Fahrplan] ist neu.",
    ],
    [
      "Die [Werkstatt] holt das Auto morgen ab.",
      "Der [Nachbar] hat mich zum Essen eingeladen.",
      "Bei einem [Gewitter] bleiben wir zu Hause.",
      "Die [Ankunft] des Zuges verzögert sich um zehn Minuten.",
    ],
    [
      "Vor der [Bewerbung] sollte man die Anforderungen prüfen.",
      "Das [Verfahren] ist zeitaufwendig, aber zuverlässig.",
      "Die [Beratung] ist für alle kostenlos.",
      "Die [Ersparnis] ist geringer als erwartet.",
    ],
    [
      "Die [Darstellung] widerspricht den bisherigen Erkenntnissen.",
      "Ihre [Beurteilung] fiel überraschend positiv aus.",
      "Diese [Deutung] ist keineswegs unumstritten.",
      "Seine [Rechtfertigung] stieß auf heftige Kritik.",
    ],
    [
      "Ihre [Besonnenheit] verhinderte eine Eskalation.",
      "Die [Nüchternheit] des Berichts irritierte die Betroffenen.",
      "Dennoch ist die [Angemessenheit] der Maßnahme zweifelhaft.",
      "Die Entscheidung erforderte ein hohes Maß an [Feingefühl].",
    ],
  ],
});
// This former holdout exposed an ambiguous verb. Treat repeats as regression
// checks. Use --reserve with WRITING_CORPUS for the independent sample.
export const holdoutRound = typedRows({
  en: [
    [
      "I can [swim].",
      "The [gate] is open.",
      "We play [music].",
      "She has a [white] cat.",
    ],
    [
      "The baby is [sleeping].",
      "It was [windy] yesterday.",
      "We [visited] our friends on Sunday.",
      "The [driver] opened the door.",
    ],
    [
      "He [promised] to call me as soon as he arrived.",
      "I felt [lonely] when I moved to a new city.",
      "The hotel [offers] free parking to guests.",
      "The train was [crowded] but we found seats.",
    ],
    [
      "The landlord [refused] to explain why the rent had risen.",
      "The two proposals are [similar] in several respects.",
      "We need a more [flexible] approach to working hours.",
      "Our team [managed] to finish the project on time.",
    ],
    [
      "The author [acknowledges] the limitations of her research.",
      "The results were [inconsistent] across age groups.",
      "Their accounts [contradict] each other on a crucial point.",
      "The letter was [deliberately] vague about the consequences.",
    ],
    [
      "The distinction may seem [negligible] until its implications become clear.",
      "Her response [undermined] the very principle she had defended.",
      "The satire is [subversive] precisely because it seems so innocent.",
      "The passage is [reminiscent] of an earlier work by the same author.",
    ],
  ],
  de: [
    [
      "Das Auto ist [rot].",
      "Wir [spielen] im Park.",
      "Ich [trinke] Tee.",
      "Die Tür ist [offen].",
    ],
    [
      "Das Kind [schläft] noch.",
      "Heute ist es [windig].",
      "Wir [besuchen] unsere Freunde.",
      "Der Film war [lustig].",
    ],
    [
      "Sie hat mir [versprochen], dass sie anruft.",
      "Der Zug war so [voll], dass wir stehen mussten.",
      "Ich fühle mich [einsam], seit ich umgezogen bin.",
      "Das Hotel [bietet] einen kostenlosen Parkplatz an.",
    ],
    [
      "Er [weigerte] sich, die Entscheidung zu begründen.",
      "Die Entwürfe sind sich [ähnlich], obwohl sie unabhängig entstanden.",
      "Wir müssen trotz der Frist [flexibel] bleiben.",
      "Es ist uns [gelungen], die Kosten zu senken.",
    ],
    [
      "Die Ergebnisse sind [widersprüchlich] und schwer zu deuten.",
      "Die Studie [berücksichtigt] regionale Unterschiede.",
      "Er formulierte seine Antwort [absichtlich] vage.",
      "Die Zahlen [bestätigen] unsere ursprüngliche Annahme.",
    ],
    [
      "Der Unterschied erscheint auf den ersten Blick [belanglos].",
      "Ihr Einwand [untergräbt] die Grundlage seiner Argumentation.",
      "Diese Lesart wäre mit dem Wortlaut kaum [vereinbar].",
      "Die Begründung wirkt [fadenscheinig], sobald man die Akten kennt.",
    ],
  ],
});
export const lastRound = typedRows(finalSentences);
export const contextRound = typedRows(contextSentences);
function typedRows(source) {
  return Object.fromEntries(
    Object.entries(source).map(([lang, sets]) => [
      lang,
      sets.map((rows, i) =>
        rows.map((sentence, j) => {
          const [, word] = sentence.match(/\[([^\]]+)\]/u);
          const letters = Array.from(word);
          let index = 1 + ((i + 3 * j) % (word.length - 2));
          const kind = (i * rows.length + j) % 4;
          if (kind === 0) {
            if (letters[index] === letters[index + 1]) index--;
            [letters[index], letters[index + 1]] = [
              letters[index + 1],
              letters[index],
            ];
          } else if (kind === 1) letters.splice(index, 1);
          else if (kind === 2) letters.splice(index, 0, letters[index]);
          else {
            const keys =
              lang === "en"
                ? "qwertyuiopasdfghjklzxcvbnm"
                : "qwertzuiopüasdfghjklöäyxcvbnm";
            const n = keys.indexOf(letters[index]);
            letters[index] = keys[n + 1] ?? keys[n - 1];
          }
          const wrong = letters.join("");
          assert.notEqual(wrong, word);
          return [sentence.replace("[" + word + "]", wrong), wrong, word].join(
            "|",
          );
        }),
      ),
    ]),
  );
}
export function spellingPairs(language, index, rows = spellingRows) {
  return rows[language][index].flatMap((row) => [
    expand(row),
    row.split("|").slice(1),
  ]);
}
// The previous diagnostic took 20,000 evenly spaced rows of the withheld
// partition. Exclude every corresponding text (including duplicates) here.
// Neither earlier 8,000-text pass used these rows. There are considerably
// fewer unused German than English texts, so take 60 in each language.
// Each base sentence contributes four related edits, not four learners.
function reserve(texts, excluded, report, neighbour, language) {
  const sums = { bases: 0, alerts: 0, exact: 0, choice: 0, other: 0, skip: 0 };
  const seen = new Set(excluded);
  let rows = 0;
  for (const sentence of texts) {
    if (!sentence || seen.has(sentence) || !sentence.includes(" ")) continue;
    seen.add(sentence);
    if (++rows <= 8000) continue;
    const words = [
      ...sentence.matchAll(
        /(?<![\p{L}'’\d-])[a-zA-ZäöüÄÖÜß]{5,25}(?![\p{L}'’\d-])/gu,
      ),
    ];
    if (!words.length) continue;
    const token = words[rows % words.length],
      word = token[0];
    const slots = Array.from(
      { length: word.length - 2 },
      (_, i) => i + 1,
    ).filter((i) => word[i] !== word[i + 1]);
    if (!slots.length) continue;
    const pos = slots[(rows * 13) % slots.length],
      c = word[pos],
      d = word[pos + 1],
      tail = word.slice(pos + 1);
    const clean = report(sentence);
    if (clean.correction || clean.spellingChoice) sums.alerts++;
    for (const suffix of [
      d + c + tail.slice(1),
      tail,
      c + c + tail,
      neighbour(c, rows + pos) + tail,
    ]) {
      const typo = word.slice(0, pos) + suffix;
      assert.notEqual(typo, word);
      const input =
        sentence.slice(0, token.index) +
        typo +
        sentence.slice(token.index + word.length);
      const trial = report(input);
      if (trial.correction === sentence) sums.exact++;
      else if (
        trial.spellingChoice?.original === typo &&
        trial.spellingChoice.options.some((o) => o.word === word)
      )
        sums.choice++;
      else if (trial.correction || trial.spellingChoice) {
        sums.other++;
        if (process.env.WRITING_DETAILS)
          console.log(
            "difference",
            language,
            typo,
            word,
            trial.correction ?? trial.spellingChoice.options.map((o) => o.word),
          );
      } else sums.skip++;
    }
    if (++sums.bases === 60) break;
  }
  assert.equal(sums.bases, 60);
  assert.equal(
    sums.exact + sums.choice + sums.other + sums.skip,
    4 * sums.bases,
  );
  console.log("reserve", language, JSON.stringify(sums));
}
function unseen(language, report, dir) {
  const check = (input) => report(input).correction;
  // A second deterministic stress pass on the same held-out texts. Vary
  // both the token (where possible) and the position, without new downloads.
  const alternate = process.argv.includes("--alternate");
  const file = resolve(
    dir,
    (language === "en" ? "eng" : "deu") + "_sentences.tsv",
  );
  const texts = readFileSync(file, "utf8")
    .split("\n")
    .filter((s) => parseInt(s, 10) % 23 === 0)
    .map((s) => s.split("\t")[2]?.trim());
  const seen = new Set(
    Array.from(
      { length: 20000 },
      (_, i) => texts[Math.floor((i * texts.length) / 20000)],
    ),
  );
  // The last 6,000 distinct eligible texts were used for development only.
  const excluded = new Set(seen);
  for (const s of texts.slice().reverse()) {
    if (s && s.includes(" ")) excluded.add(s);
    if (excluded.size === seen.size + 6000) break;
  }
  const keys =
    language === "en"
      ? "qwertyuiop asdfghjkl zxcvbnm"
      : "qwertzuiopü asdfghjklöä yxcvbnm";
  function neighbour(c, i) {
    const key = keys.indexOf(c);
    // ß is next to zero. Use another letter rather than introducing a digit.
    if (key < 0) return "s";
    const step = i % 2 === 0 ? 1 : -1;
    return keys[key + step]?.trim() || keys[key - step];
  }
  if (process.argv.includes("--reserve"))
    return reserve(texts, excluded, report, neighbour, language);
  const kinds = ["swap", "drop", "repeat", "replace"],
    stats = kinds.map((kind) => ({ kind, n: 0, exact: 0, other: 0 }));
  let alerts = 0,
    n = 0;
  for (const s of texts) {
    if (!s || excluded.has(s) || seen.has(s) || !s.includes(" ")) continue;
    seen.add(s);
    n++;
    if (check(s)) {
      alerts++;
      if (process.env.WRITING_DETAILS)
        console.log("alert", language, s, check(s));
    }
    const eligible = [
      ...s.matchAll(/(?<![\p{L}'’\d-])[a-zA-ZäöüÄÖÜß]{5,25}(?![\p{L}'’\d-])/gu),
    ].sort((a, b) => b[0].length - a[0].length);
    const m =
      eligible[
        alternate && eligible.length > 1 ? 1 + (n % (eligible.length - 1)) : 0
      ];
    if (m) {
      const w = m[0],
        slot = stats.reduce((v, r) => v + r.n, 0) % 4,
        index = 1 + ((alternate ? n * 31 + 1 : n * 17) % (w.length - 2)),
        c = w[index],
        d = w[index + 1],
        tail = w.slice(index + 1);
      const typo =
        w.slice(0, index) +
        [
          d + c + tail.slice(1),
          tail,
          c + c + tail,
          neighbour(c, n + index) + tail,
        ][slot];
      const r = stats[slot];
      if (typo !== w && r.n < 1000) {
        const result = check(
          s.slice(0, m.index) + typo + s.slice(m.index + w.length),
        );
        r.n++;
        if (result === s) r.exact++;
        else if (result) r.other++;
      }
    }
    if (n === 8000) break;
  }
  assert.equal(n, 8000);
  assert.ok(stats.every((r) => r.n === 1000));
  console.log("separate", language, JSON.stringify({ n, alerts, stats }));
}
// Multiple independent mistakes per draft. Mark each erroneous token with
// its intended spelling, then check the complete sentence and its clean twin.
const multiRows = {
  en: [
    [
      "My brther[brother] and I eat brekfast[breakfast] at the tble[table].",
      "Our techer[teacher] has a smal[small] yelow[yellow] bag.",
      "The studnet[student] goes to the shcool[school] each moring[morning].",
      "My freind[friend] drinks wtaer[water] in the kithcen[kitchen].",
      "I like aplpes[apples], bannanas[bananas] and oragnes[oranges].",
      "Our famliy[family] eats dinnner[dinner] togetehr[together] on Satruday[Saturday].",
      "My parnets[parents] live in a samll[small] huose[house].",
      "I have two sistres[sisters] and one borther[brother].",
      "The store sells banans[bananas], carots[carrots] and patotoes[potatoes].",
      "She takes a showre[shower] every morinng[morning].",
    ],
    [
      "I bouthg[bought] fresch[fresh] vegtables[vegetables] at the makret[market].",
      "The weahter[weather] was beutiful[beautiful] yestarday[yesterday] afternon[afternoon].",
      "The trian[train] leaves the staion[station] early tomorow[tomorrow].",
      "Every moring[morning] the teahcer[teacher] reads a newspaer[newspaper] before breakfest[breakfast].",
      "We visitted[visited] an intersting[interesting] musem[museum] last wekend[weekend].",
      "My neigbour[neighbour] works at a resturant[restaurant] near the libary[library].",
      "I left my jackte[jacket] on the chari[chair] near the windwo[window].",
      "The childrne[children] visited their grandmoter[grandmother] on Sundya[Sunday].",
      "We enjoy lisetning[listening] to musci[music] after dinenr[dinner].",
      "I bougth[bought] a presnet[present] for my firend[friend] at the airprot[airport].",
    ],
    [
      "I forgot my pasport[passport] and almost misssed[missed] my fligth[flight] to London.",
      "I will definitly[definitely] send a mesage[message] when I receve[receive] the ticktes[tickets].",
      "My colleage[colleague] has an appoinment[appointment] with the maneger[manager] on Wendesday[Wednesday].",
      "We neeed[need] to prapare[prepare] for the meetting[meeting] becuase[because] the dealdine[deadline] is close.",
      "The adress[address] on the envlope[envelope] was diffrent[different] from the one in the emaill[email].",
      "I usualy[usually] practise Englsh[English] by waching[watching] short vidios[videos].",
      "I have alraedy[already] booked a doube[double] room for our holiady[holiday].",
      "Could you please explian[explain] the probelm[problem] more clealry[clearly]?",
      "My neigbhor[neighbor] has just strated[started] a new bussiness[business].",
      "I lost my walet[wallet] on the way to the hospitl[hospital] last Thrusday[Thursday].",
    ],
    [
      "The goverment[government] has announced a seperate[separate] plan to improve public tranpsort[transport].",
      "It is necesary[necessary] to compare the advatnages[advantages] and disadvatnages[disadvantages] of the proposal.",
      "The reseachers[researchers] found a signifcant[significant] diffrence[difference] between the two grups[groups].",
      "The comittee[committee] will dicuss[discuss] the finanical[financial] impact of the decison[decision].",
      "Our custmoers[customers] expect releiable[reliable] service and accurte[accurate] infomation[information].",
      "I would apprecaite[appreciate] it if you could confrim[confirm] the arrangments[arrangements] in writting[writing].",
      "The invitatoin[invitation] included detailde[detailed] directions to the conferecne[conference] centre.",
      "It is importnat[important] to recongise[recognise] the diffrences[differences] between these two systmes[systems].",
      "We arranged an interveiw[interview] to discuss the responsibilites[responsibilities] of the positoin[position].",
      "A lack of communciation[communication] caused a serious misuderstanding[misunderstanding].",
    ],
    [
      "Although the evidnce[evidence] appears convinicng[convincing], its relavance[relevance] remains questionnable[questionable].",
      "The initial assesment[assessment] failed to take enviromental[environmental] risks into acccount[account].",
      "The new guidlines[guidelines] are intnded[intended] to strenghten[strengthen] accountablity[accountability] and transparancy[transparency].",
      "The orgnaisation[organisation] cannot guarentee[guarantee] the confidnetiality[confidentiality] of these documetns[documents].",
      "The resarch[research] team independantly[independently] evaluated the consquences[consequences] of the intervetnion[intervention].",
      "The author's argumnt[argument] relies on a fundamnetal[fundamental] misundrestanding[misunderstanding] of the source.",
      "The artilce[article] examines the relatonship[relationship] between educatoin[education] and social mobilty[mobility].",
      "It seems resonable[reasonable] to exepct[expect] a more consistnet[consistent] approach.",
      "Despite the criticsim[criticism], the directors remained commited[committed] to the orignal[original] strategy.",
      "The survey revealed substancial[substantial] differnces[differences] in politcal[political] attitudes.",
    ],
    [
      "The apparent contradiciton[contradiction] stems from an ambigous[ambiguous] interpreation[interpretation] of the provsion[provision].",
      "The panel reached a consesnus[consensus] despite considreable[considerable] disagreeement[disagreement] over the methodolgy[methodology].",
      "Had the assmuptions[assumptions] been made explcit[explicit], the discrepacny[discrepancy] might have been avoidable.",
      "The editor questioned the plausiblity[plausibility] of the hypothseis[hypothesis] and the cohernece[coherence] of the explantion[explanation].",
      "The recomendation[recommendation] rests on an insufficent[insufficient] appreciation of the underlyng[underlying] uncetainty[uncertainty].",
      "What seems inconsequental[inconsequential] in isoltaion[isolation] may have disproportioante[disproportionate] effects in practcie[practice].",
      "The distinciton[distinction] between correlation and causaton[causation] is often overloooked[overlooked].",
      "Her eloqunet[eloquent] rebuttal exposed a subtel[subtle] inconsistnecy[inconsistency] in the reasoning.",
      "The findings are susceptilbe[susceptible] to a varitey[variety] of competnig[competing] interpretations.",
      "Unless the proposla[proposal] is amended, its implemenation[implementation] could exacerabte[exacerbate] existing inequalties[inequalities].",
    ],
  ],
  de: [
    [
      "Mein Brduer[Bruder] trinkt jeden Mogen[Morgen] eine Tase[Tasse] Kaffe[Kaffee].",
      "Meine Muter[Mutter] isst ein Brötcen[Brötchen] zum Frühstük[Frühstück].",
      "Ich geeh[gehe] mit meiner Schwster[Schwester] in die Schuhle[Schule].",
      "Der Leherr[Lehrer] liest ein Bcuh[Buch] auf dem Stuhl.",
      "Die Kidner[Kinder] speilen[spielen] heute im Graten[Garten].",
      "Ich kaufe Äfple[Äpfel], Brto[Brot] und Mlich[Milch] im Supermakrt[Supermarkt].",
      "Mein Vtaer[Vater] und meine Schwestre[Schwester] sind zu Hause.",
      "Ich fahre mit dem Fahrard[Fahrrad] zur Shcule[Schule].",
      "Heute kaufe ich Bananen, Tomtaen[Tomaten] und Katroffeln[Kartoffeln].",
      "Auf dem Tishc[Tisch] liegen ein Bleistfit[Bleistift] und ein Buch.",
    ],
    [
      "Wir fahern[fahren] am Wochennede[Wochenende] mit dem Zgu[Zug] nach Berlin.",
      "Das Wetetr[Wetter] war gestren[gestern] wirklcih[wirklich] schöön[schön].",
      "Ich habe meine Hausaufgben[Hausaufgaben] in der Bibilothek[Bibliothek] gemahct[gemacht].",
      "Meine Freudin[Freundin] arbeitet in einem Restaruant[Restaurant] neben dem Banhhof[Bahnhof].",
      "Die Wohnng[Wohnung] hat eine Küce[Küche], ein Schalfzimmer[Schlafzimmer] und einen Blakon[Balkon].",
      "Ich brauhce[brauche] einen Temrin[Termin] bei der Ärtzin[Ärztin] am Mitwoch[Mittwoch].",
      "Wir besuhcen[besuchen] am Samtsag[Samstag] unsere Großeltren[Großeltern].",
      "Am Haltepunkt warteten drei Persnoen[Personen] auf den nächsetn[nächsten] Bus.",
      "Ich habe meine Tacshe[Tasche] und meinen Schlüsel[Schlüssel] im Büor[Büro] vergessen.",
      "Zum Mittagessen bestelle ich eine Suppe, einen Salta[Salat] und ein Gals[Glas] Wasser.",
    ],
    [
      "Ich habe meinen Reisepas[Reisepass] und meine Fahrkatrte[Fahrkarte] zu Huase[Hause] vergesssen[vergessen].",
      "Bitte schiken[schicken] Sie die Rechung[Rechnung] an meine neue Adrese[Adresse].",
      "Wir möcthen[möchten] nächste Wcohe[Woche] unsere Nachabern[Nachbarn] zum Abendesen[Abendessen] einladen.",
      "Ich habe mich für den Deutscchkurs[Deutschkurs] angemedlet[angemeldet], weil ich meine Ausprache[Aussprache] verbessern möchte.",
      "Die Kinnder[Kinder] hörten der Geschihcte[Geschichte] mit wissbegiergen[wissbegierigen] Blciken[Blicken] zu.",
      "Weil der Bus Verspätug[Verspätung] hatte, bin ich zu spät zum Untericht[Unterricht] gekomemn[gekommen].",
      "Können Sie mir den Unterschid[Unterschied] zwischen diesen Wörtern erlkären[erklären]?",
      "Wir haben eine günstgie[günstige] Unterknuft[Unterkunft] für den Somemr[Sommer] gefunden.",
      "Der neue Mietverrtag[Mietvertrag] beginnt am eersten[ersten] Novmeber[November].",
      "Ich würde gerne ein Gespäch[Gespräch] mit meiner Kollegni[Kollegin] vereinabren[vereinbaren].",
    ],
    [
      "Die Regierng[Regierung] will den öffentlcihen[öffentlichen] Verkher[Verkehr] in der Regoin[Region] verbessern.",
      "Ich wäre Ihnen dankabr[dankbar], wenn Sie mir den Terimn[Termin] schriftlcih[schriftlich] bestätgien[bestätigen] könnten.",
      "Die Ergbnisse[Ergebnisse] der Untersuhcung[Untersuchung] waren überraschend eideutig[eindeutig].",
      "Die Teilnemher[Teilnehmer] haben die Vortiele[Vorteile] und Nachteiel[Nachteile] gründlcih[gründlich] diskutiert.",
      "Wir warten auf eine Antwrot[Antwort] der Versichrung[Versicherung], bevor wir eine Entschiedung[Entscheidung] treffen.",
      "Trotz der Schwierigketien[Schwierigkeiten] hat das Unternehemn[Unternehmen] seine Ziele erreicth[erreicht].",
      "Die Behödre[Behörde] hat meinen Anrtag[Antrag] auf Verlängerug[Verlängerung] abgelehnt.",
      "Obwohl die Frsit[Frist] schon abgelaufen ist, fehlt noch die Bestätgung[Bestätigung].",
      "Durch die Zusamenarbeit[Zusammenarbeit] konnten mehrere Probelme[Probleme] gelöst werden.",
      "Es ist sinnvol[sinnvoll], die einzelenn[einzelnen] Schritte sorgfätlig[sorgfältig] zu planen.",
    ],
    [
      "Die Auswirkugnen[Auswirkungen] der Maßnhamen[Maßnahmen] wurden in einem ausführlcihen[ausführlichen] Berciht[Bericht] erläutert.",
      "Die Forschre[Forscher] hielten die Erklärng[Erklärung] für plausiebl[plausibel], aber nicht für bewiesen.",
      "Die Bewerbug[Bewerbung] scheiterte an den formalen Vorraussetzungen[Voraussetzungen] für die Zulasssung[Zulassung].",
      "Die Kommisison[Kommission] bezweifelt die Zuverlässgikeit[Zuverlässigkeit] der vorliegednen[vorliegenden] Daten.",
      "Von einem wissbeigergen[wissbegierigen] Pubilkum[Publikum] wurden zahlreihce[zahlreiche] Fragnen[Fragen] gestellt.",
      "Die wirtschafltiche[wirtschaftliche] Entwickung[Entwicklung] ist eng mit der Verfügbarkiet[Verfügbarkeit] von Rohstoffen verknüpft.",
      "Die Entscheidugn[Entscheidung] sollte auf nachprüfbaren Infomrationen[Informationen] beruhen.",
      "Trotz erheblicher Bedenekn[Bedenken] einigte sich der Ausschuss auf einen Kompromis[Kompromiss].",
      "Die Verantwotung[Verantwortung] für die Umsetzug[Umsetzung] liegt bei der Geschäftsfürhung[Geschäftsführung].",
      "Eine enge Abstimmug[Abstimmung] mit allen Beteilgten[Beteiligten] ist unerläslich[unerlässlich].",
    ],
    [
      "Die Argumenattion[Argumentation] beruht auf einer unzulässgien[unzulässigen] Verallgemienerung[Verallgemeinerung].",
      "Der augenschienliche[augenscheinliche] Widerspruhc[Widerspruch] lässt sich durch eine differenzietre[differenzierte] Betrachtung auflösen.",
      "Die Verhältnismäßgikeit[Verhältnismäßigkeit] des Eingirffs[Eingriffs] bleibt angesichts der dürftgien[dürftigen] Beweislage fraglich.",
      "Die wissenschafltiche[wissenschaftliche] Auseinandersetznug[Auseinandersetzung] erfordert methodische Sorgfalt und intellektuele[intellektuelle] Redlichkeit.",
      "Was zunächst nebensäclhich[nebensächlich] erschien, erwies sich rückblickned[rückblickend] als ausschlaggebned[ausschlaggebend].",
      "Die Schlussflogerung[Schlussfolgerung] wäre nur unter erheblcihen[erheblichen] Einschärnkungen[Einschränkungen] nachvollziehabr[nachvollziehbar].",
      "Die Vereinbarkiet[Vereinbarkeit] der Regelung mit dem Grundgestez[Grundgesetz] bleibt umstritten.",
      "Seine Darstelung[Darstellung] beruht auf einer unzuriechenden[unzureichenden] Kenntnis der Quelen[Quellen].",
      "Der Ausschuss verknüpfte seine Zustimung[Zustimmung] mit weitreichenden Verpflichutngen[Verpflichtungen].",
      "Die Annahme, das Verfharen[Verfahren] sei verhältnsimäßig[verhältnismäßig], hält einer genauen Überprüfng[Überprüfung] kaum stand.",
    ],
  ],
};
export function multiSpellingPairs(language, index) {
  return multiRows[language][index].map((row) => {
    const token = /(\p{L}+)\[(\p{L}+)\]/gu;
    const source = row.replace(token, "$1"),
      expected = row.replace(token, "$2");
    const edits = Array.from(row.matchAll(token), (m) => [m[1], m[2]]);
    assert.ok(edits.length >= 2 && !source.includes("["));
    return [source, expected, edits];
  });
}
function verifyMulti(language, report) {
  let failed = 0;
  for (const [i, level] of levels.entries()) {
    const pairs = multiSpellingPairs(language, i);
    let exact = 0,
      matched = 0,
      n = 0;
    for (const [draft, expected, edits] of pairs) {
      const checked = report(draft),
        clean = report(expected);
      assert.equal(clean.correction, null, expected);
      assert.equal(clean.spellingChoice, undefined, expected);
      assert.equal(clean.draftHint, undefined, expected);
      const pending = edits.slice();
      for (const point of checked.points) {
        const at = pending.findIndex(
          ([from, to]) => point.original === from && point.corrected === to,
        );
        assert.notEqual(
          at,
          -1,
          "Unexpected change in " + draft + " -> " + point.corrected,
        );
        pending.splice(at, 1);
      }
      n += edits.length;
      matched += edits.length - pending.length;
      if (
        checked.correction === expected &&
        !checked.spellingChoice &&
        !pending.length
      )
        exact++;
      else {
        failed++;
        console.error(
          "Missed",
          language,
          level,
          pending,
          checked.spellingChoice?.original ?? "",
        );
      }
    }
    console.log("multi", language, level, {
      sentences: pairs.length,
      exact,
      typos: n,
      matched,
    });
  }
  if (failed) process.exitCode = 1;
}

// Untuned stress sample. Rotate the eligible words and the swap position
// deterministically, without asking the corrector which words it recognises.
function curriculumMulti(language, level) {
  const project =
    language === "en"
      ? "English/English-Automaticity"
      : "Deutsch/Deutsch-Automaticity";
  const pack = JSON.parse(
    readFileSync(
      new URL(
        "../Apps/" +
          project +
          "/apps/web/public/learning-core/curriculum-" +
          language +
          ".json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const sentences = new Set(
    pack.units
      .filter((u) => u.level === level)
      .flatMap((u) => [
        ...u.examples,
        ...u.tasks.flatMap((t) => t.acceptedAnswers),
      ]),
  );
  const candidates = [];
  for (const text of sentences) {
    if (!text) continue;
    const words = [...text.matchAll(/\p{Script=Latin}{5,}/gu)].filter(
      (m) =>
        !/^['’-]$/u.test(text[m.index - 1] ?? "") &&
        !/^['’-]$/u.test(text[m.index + m[0].length] ?? ""),
    );
    let source = text;
    const changes = [];
    for (const [j, m] of words.entries()) {
      const word = m[0],
        indices = [];
      for (let i = 1; i < word.length - 2; i++)
        if (word[i] !== word[i + 1]) indices.push(i);
      if (!indices.length) continue;
      const i = indices[(m.index + word.length + j) % indices.length];
      const typo = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
      source =
        source.slice(0, m.index) + typo + source.slice(m.index + word.length);
      changes.push([typo, word]);
      if (changes.length >= 4) break;
    }
    if (changes.length >= 2) candidates.push([source, text, changes]);
  }
  const n = Math.min(20, candidates.length);
  return Array.from(
    { length: n },
    (_, i) => candidates[Math.floor((i * candidates.length) / n)],
  );
}
function measureMultiCurriculum(language, report) {
  for (const level of levels) {
    const stats = {
      n: 0,
      typos: 0,
      matched: 0,
      exact: 0,
      partial: 0,
      choices: 0,
      none: 0,
      other: 0,
      cleanChanges: 0,
    };
    for (const [draft, expected, edits] of curriculumMulti(language, level)) {
      const checked = report(draft),
        clean = report(expected);
      assert.equal(clean.correction, null, expected);
      if (clean.spellingChoice) stats.cleanChanges++;
      const pending = edits.slice();
      let wrong = false;
      for (const point of checked.points) {
        const at = pending.findIndex(
          ([from, to]) => point.original === from && point.corrected === to,
        );
        if (at < 0) wrong = true;
        else pending.splice(at, 1);
      }
      stats.n++;
      stats.typos += edits.length;
      stats.matched += edits.length - pending.length;
      const mode = wrong
        ? "other"
        : checked.correction === expected
          ? "exact"
          : checked.spellingChoice
            ? "choices"
            : checked.correction
              ? "partial"
              : "none";
      stats[mode]++;
      if (process.env.WRITING_DETAILS && mode !== "exact")
        console.log(
          "multi-review",
          language,
          level,
          mode,
          JSON.stringify([pending, draft, checked.correction]),
        );
    }
    console.log("multi-curriculum", language, level, JSON.stringify(stats));
  }
}

function run(file) {
  const box = {};
  runInNewContext(readFileSync(file, "utf8"), box);
  const rounds = [
    ["--holdout", holdoutRound],
    ["--audit", auditRound],
    ["--generalization", generalizationRound],
    ["--transfer", transferRound],
    ["--context", contextRound],
    ["--final", lastRound],
    ["--confirmation", confirmation],
  ];
  const selected =
    rounds.find(([flag]) => process.argv.includes(flag))?.[1] ?? spellingRows;
  const second = selected !== spellingRows;
  for (const language of ["en", "de"]) {
    const report = (response) => {
      const r = box.AutomaticityText.buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
      });
      assert.equal(r.verdict, "not_assessed");
      assert.equal(r.response, response);
      return r;
    };
    if (process.argv.includes("--multi-curriculum")) {
      measureMultiCurriculum(language, report);
      continue;
    }
    if (process.argv.includes("--multi")) {
      verifyMulti(language, report);
      continue;
    }
    const all = levels.map((level, i) => {
      const stats = [0, 1].map(() => ({
        n: 0,
        exact: 0,
        choices: 0,
        other: 0,
        cleanChanges: 0,
      }));
      for (const [j, [bad, good]] of spellingPairs(
        language,
        i,
        selected,
      ).entries()) {
        assert.notEqual(bad, good);
        const trial = report(bad),
          control = report(good),
          a = trial.correction,
          b = control.correction ?? control.spellingChoice,
          v = stats[j % 2];
        v.n++;
        // These isolated inputs can also mean kitten or Hüte. Do not penalise
        // abstention unless the surrounding sentence disambiguates the word.
        const ambiguous =
          j % 2 === 1 &&
          ((language === "en" && bad === "kitcen") ||
            (language === "de" && bad === "Huete"));
        if (!second && process.argv.includes("--strict") && !ambiguous)
          assert.equal(a, good, bad);
        if (a === good) v.exact++;
        else if (a) v.other++;
        else if (trial.spellingChoice) {
          const { original, options } = trial.spellingChoice;
          assert.ok(
            options.some(({ word }) => bad.replace(original, word) === good),
            bad,
          );
          v.choices++;
        }
        if (b) v.cleanChanges++;
        if (process.env.WRITING_DETAILS && (a !== good || b))
          console.log(
            language,
            level,
            j % 2 ? "word" : "sentence",
            bad,
            "=>",
            a,
            "clean",
            b,
          );
      }
      console.log(language, level, JSON.stringify(stats));
      return stats;
    });
    for (const [i, name] of ["sentence", "word"].entries()) {
      const sum = { n: 0, exact: 0, choices: 0, other: 0, cleanChanges: 0 };
      for (const one of all)
        for (const k of Object.keys(sum)) sum[k] += one[i][k];
      console.log("total", language, name, JSON.stringify(sum));
      if (sum.other || sum.cleanChanges) process.exitCode = 1;
    }
    if (!second && process.env.WRITING_CORPUS)
      unseen(language, report, process.env.WRITING_CORPUS);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run(
    process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
      new URL("../shared/learning-core/browser/text.js", import.meta.url),
  );
