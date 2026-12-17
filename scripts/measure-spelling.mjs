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
export const lastRound = Object.fromEntries(
  Object.entries(finalSentences).map(([lang, sets]) => [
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
export function spellingPairs(language, index, rows = spellingRows) {
  return rows[language][index].flatMap((row) => [
    expand(row),
    row.split("|").slice(1),
  ]);
}
// The previous diagnostic took 20,000 evenly spaced rows of the withheld
// partition. Exclude every corresponding text (including duplicates) here.
function unseen(language, check, dir) {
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
    const m = [
      ...s.matchAll(/(?<![\p{L}'’\d-])[a-zA-ZäöüÄÖÜß]{5,25}(?![\p{L}'’\d-])/gu),
    ].sort((a, b) => b[0].length - a[0].length)[0];
    if (m) {
      const w = m[0],
        slot = stats.reduce((v, r) => v + r.n, 0) % 4,
        index = 1 + ((n * 17) % (w.length - 2)),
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
function run(file) {
  const box = {};
  runInNewContext(readFileSync(file, "utf8"), box);
  for (const language of ["en", "de"]) {
    const last = process.argv.includes("--final");
    const second = last || process.argv.includes("--confirmation");
    const check = (response) => {
      const r = box.AutomaticityText.buildCorrectionFeedback({
        language,
        response,
        openWriting: true,
        verdict: "not_assessed",
      });
      assert.equal(r.verdict, "not_assessed");
      assert.equal(r.response, response);
      return r.correction;
    };
    const all = levels.map((level, i) => {
      const stats = [0, 1].map(() => ({
        n: 0,
        exact: 0,
        other: 0,
        cleanChanges: 0,
      }));
      for (const [j, [bad, good]] of spellingPairs(
        language,
        i,
        last ? lastRound : second ? confirmation : spellingRows,
      ).entries()) {
        assert.notEqual(bad, good);
        const a = check(bad),
          b = check(good),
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
      const sum = { n: 0, exact: 0, other: 0, cleanChanges: 0 };
      for (const one of all)
        for (const k of Object.keys(sum)) sum[k] += one[i][k];
      console.log("total", language, name, JSON.stringify(sum));
      if (sum.other || sum.cleanChanges) process.exitCode = 1;
    }
    if (!second && process.env.WRITING_CORPUS)
      unseen(language, check, process.env.WRITING_CORPUS);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run(
    process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
      new URL("../shared/learning-core/browser/text.js", import.meta.url),
  );
