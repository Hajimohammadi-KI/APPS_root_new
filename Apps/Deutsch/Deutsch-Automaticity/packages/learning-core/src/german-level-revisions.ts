import type { Rule } from "./revision-patterns";

// The article or pronoun anchors the entire local phrase. Restrict changes
// to the written construction in the text, never an inferred intention.
const swap = (s: string) => s.split(" ").reverse().join(" ");
// A technical comparison identifies the noun Klasse without touching a surname.
export const levelGermanQuestions: readonly Rule[] = [
  [
    /^Was ist der [Uu]nterschied zwi(?:s)?chen einer (Klass) und (?:einer (?:Struktur|Funktion|Methode)|einem Objekt)$/du,
    "classSpelling",
    "Das Nomen Klasse endet auf e.",
    () => "Klasse",
    "املای اسم Klasse در این مقایسه با e تمام می‌شود.",
  ],
];
export const levelGerman: readonly Rule[] = [
  // A2. A completed meal, an article ending and an infinitive each carry
  // independent evidence. Exclude Ersatzinfinitiv and larger noun groups.
  [
    /^(?:Ich habe|Er hat|Sie hat|Wir haben|Du hast) (?:gestern|heute|am Montag) (?:Suppe|Reis|Nudeln|Gemüse|Kartoffeln|das Essen) (kochen)$/du,
    "mealPerfect",
    "Im Perfekt von kochen steht hier das Partizip gekocht.",
    () => "gekocht",
    "برای گذشتهٔ کامل گفتاریِ kochen اینجا از gekocht استفاده کن.",
  ],
  [
    /^(?:Ich (?:trage|kaufe|suche|brauche)|(?:Er|Sie) (?:trägt|kauft|sucht|braucht)) einen (warme|kalte|blaue|grüne|schwarze|neue|alte|rote|dicke) (?:Mantel|Pullover|Schal|Hut|Rock)$/du,
    "masculineEnding",
    "Nach einen braucht das Adjektiv hier die Endung -en.",
    (v) => v + "n",
    "بعد از einen صفت در این گروه اسمی به en ختم می‌شود.",
  ],
  [
    /^(?:Ich werde|Du wirst|(?:Er|Sie) wird|Wir werden) (?:morgen |heute |zu Hause )?(arbeite|lerne|spiele|komme|fahre|bleibe|reise|koche)$/du,
    "futureInfinitive",
    "Nach dem gebeugten werden steht der Infinitiv am Ende.",
    (v) => v + "n",
    "برای آینده، فعل اصلی را در پایان جمله به صورت مصدر بیاور.",
  ],
  [
    /^(?:Ich (?:weiß nicht|frage mich)|(?:Er|Sie) fragt), ob ((?:kommt|geht|bleibt|arbeitet|lernt) (?:er|sie) (?:heute|morgen|hier))$/du,
    "obQuestion",
    "In der indirekten Frage mit ob steht das finite Verb am Ende.",
    (v) => v.split(" ").slice(1).join(" ") + " " + v.split(" ")[0],
    "پس از ob در پرسش غیرمستقیم، فعل صرف‌شده را به پایان ببر.",
  ],
  [
    /^(?:Ich (?:weiß nicht|frage mich)|(?:Er|Sie) fragt), ob (findet (?:der Kurs|die Sitzung|das Treffen|die Prüfung)(?: heute| morgen)? statt)$/du,
    "obSeparable",
    "Im ob-Satz steht das trennbare Verb zusammen am Ende.",
    (v) => v.slice(7, -6) + " stattfindet",
    "در جملهٔ وابسته با ob، دو بخش فعل جداشدنی در پایان به هم می‌پیوندند.",
  ],
  // B1. The relative pronoun belongs to the preposition. Keep the case of
  // the antecedent separate from the case inside the relative clause.
  [
    /^Die (?:Frau|Lehrerin|Kollegin|Ärztin), mit (die) (?:ich (?:spreche|arbeite|lerne)|wir (?:sprechen|arbeiten|lernen)), (?:ist|wohnt|arbeitet|kommt) [\p{L} ]+$/du,
    "relativeDative",
    "Mit verlangt im Relativsatz den Dativ.",
    () => "der",
    "در جملهٔ موصولی بعد از mit ضمیر داتیو می‌آید.",
  ],
  [
    /^(?:Ich lasse|Wir lassen|Er lässt|Sie lässt) (?:mein|ihr|sein|das|unser) (?:Fahrrad|Auto|Handy|Fenster|Radio) (zu (?:reparieren|prüfen|reinigen|waschen))$/du,
    "lassenInfinitive",
    "Nach lassen steht der Infinitiv ohne zu.",
    (v) => v.slice(3),
    "فعل دوم پس از lassen بدون zu می‌آید.",
  ],
  [
    /^(?:Das (?:Haus|Gebäude)|Die (?:Brücke|Schule|Halle)|Der (?:Bahnhof|Turm)) wird (?:gerade |jetzt )?(bauen|renovieren|reparieren)$/du,
    "buildingPassive",
    "Für das Vorgangspassiv folgt auf wird das Partizip II.",
    (v) => (v === "bauen" ? "gebaut" : v.slice(0, -2) + "t"),
    "برای بیان مجهول با wird شکل Partizip II لازم است.",
  ],
  [
    /^(?:Das (?:Haus|Gebäude)|Die (?:Brücke|Schule|Halle)|Der (?:Bahnhof|Turm)) ist (?:(?:19|20)[0-9]{2}|gestern|letztes Jahr) (?:gebaut|eröffnet|renoviert|repariert) (geworden)$/du,
    "passiveWorden",
    "Im Perfekt des Vorgangspassivs heißt es worden.",
    () => "worden",
    "در گذشتهٔ Perfekt مجهولِ فرایندی، worden به کار می‌رود.",
  ],
  [
    /^(?:Er|Sie) (?:ging|kam|blieb|verschwand)(?: nach Hause| hier| dort)?, ohne (zu sich) (?:verabschieden|melden|bedanken|entschuldigen)$/du,
    "reflexiveInfinitive",
    "Das Reflexivpronomen steht vor zu und dem Infinitiv.",
    swap,
    "ضمیر انعکاسی را پیش از zu و مصدر قرار بده.",
  ],
  [
    /^(?:Ich bin|Er ist|Sie ist|Wir sind|Du bist) stolz (über) (?:meinen|seinen|ihren|unseren|deinen|den) (?:Fortschritt|Erfolg|Abschluss)$/du,
    "proudOf",
    "Die übliche Verbindung ist stolz auf mit Akkusativ.",
    () => "auf",
    "برای بیان افتخار به یک دستاورد، ترکیب stolz auf معمول است.",
  ],
  // B2. Retain the temporal clause, the source of comparison and the
  // singular head of a governed noun phrase when changing word order.
  [
    /^Sobald (?:die (?:Ergebnisse|Daten|Zahlen) vorliegen|der (?:Bericht|Entwurf) vorliegt|die Sitzung endet), (wir (?:informieren|benachrichtigen|fragen|treffen|besuchen)) (?:alle Beteiligten|die Leitung|das Team|die Gruppe|unsere Gäste|Sie)$/du,
    "temporalSecond",
    "Der vorangestellte Nebensatz besetzt das Vorfeld. Danach folgt das Verb des Hauptsatzes.",
    swap,
    "پس از جملهٔ وابستهٔ آغازین، فعل صرف‌شدهٔ جملهٔ اصلی باید قبل از wir بیاید.",
  ],
  [
    /^Je mehr ich (?:übe|lerne|lese), (ich (?:spreche|lese|schreibe|lerne) (?:sicherer|schneller|besser|leichter))$/du,
    "correlativeDegree",
    "Beginne den zweiten Teil mit desto und dem Komparativ. Danach folgt das Verb.",
    (v) => "desto " + v.split(" ").reverse().join(" "),
    "در بخش دوم ابتدا desto و صفت تفضیلی، سپس فعل و فاعل را بیاور.",
  ],
  [
    /^(?:(?:Er|Sie) spricht|Ich spreche|Wir sprechen) sowohl (?:Deutsch|Englisch|Spanisch|Französisch|Persisch|Italienisch) (und) (?:Deutsch|Englisch|Spanisch|Französisch|Persisch|Italienisch)$/du,
    "bothLanguages",
    "Der zweite Teil von sowohl lautet als auch.",
    () => "als auch",
    "بخش دوم ساختار sowohl با als auch آغاز می‌شود.",
  ],
  [
    /^Die (warten) (?:Gäste|Kunden|Reisenden|Kinder) (?:sitzen|stehen|lesen|bleiben) (?:hier|dort|im Foyer|am Bahnhof|vor der Tür|im Flur)$/du,
    "waitingParticiple",
    "Vor dem Pluralnomen braucht das Partizip I hier die Endung -en.",
    () => "wartenden",
    "پیش از این اسم جمع، صفت ساخته‌شده از warten به شکل wartenden می‌آید.",
  ],
  [
    /^Hinsichtlich (den (?:Ergebnissen|Berichten|Vorschlägen|Anträgen|Verträgen)) (?:bleiben|sind|bestehen|gibt es) (?:noch )?(?:mehrere |einige )?Fragen(?: offen)?$/du,
    "regardingGenitive",
    "Hinsichtlich verlangt hier den Genitiv Plural statt des Dativs.",
    (v) => "der " + v.slice(4, -1),
    "پس از hinsichtlich در این عبارت، گروه اسمی جمع به حالت اضافی Genitiv می‌آید.",
  ],
  [
    /^(?:Wir|Sie|Die Beteiligten) (?:müssen|wollen|sollten|können) (?:heute |morgen |jetzt |noch )?eine (?:wichtige |neue )?Entscheidung (machen)$/du,
    "decideCollocation",
    "Eine Entscheidung verbindet man üblicherweise mit treffen.",
    () => "treffen",
    "برای بیان تصمیم‌گیری، ترکیب eine Entscheidung treffen رایج است.",
  ],
  [
    /^Bis (?:morgen|heute Abend|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag) (?:wird (?:er|sie)|werden (?:sie|wir)|werde ich) (?:angekommen|abgereist|zurückgekehrt|eingeschlafen) (haben)$/du,
    "futurePerfectMotion",
    "Diese Verben bilden das Perfekt mit sein, auch im Futur II.",
    () => "sein",
    "این فعل در Futur II هم با مصدر sein ساخته می‌شود.",
  ],
  [
    /^(?:Viele|Einige|Alle) (lernende|beteiligte|studierende|teilnehmende) (?:wünschen sich|möchten|brauchen|erhalten|haben) (?:mehr Zeit|eine Pause|eine Einladung|Hilfe|Unterstützung|eine Frage)$/du,
    "nominalPerson",
    "Das Wort steht hier selbst als Nomen und beginnt groß.",
    (v) => v[0]!.toUpperCase() + v.slice(1),
    "این واژه به‌جای اسم به کار رفته است و با حرف بزرگ شروع می‌شود.",
  ],
  // C1. Restrict changes to named predicates. Preserve tense and the reporting
  // source, including author names with a parenthesized publication year.
  [
    /^(?:Das Problem|Die Aufgabe|Der Konflikt|Diese Frage) lässt (lösen|beheben|klären|vermeiden|erklären)$/du,
    "reflexivePassive",
    "Bei dieser Passiversatzform steht lassen mit sich.",
    (v) => "sich " + v,
    "برای بیان امکان انجام کار با lassen، ضمیر sich لازم است.",
  ],
  [
    /^(?:Die (?:Studie|Analyse|Schätzung|Annahme)|Der (?:Bericht|Befund)|Das Ergebnis) beruht (von) (?:(?:sorgfältig |gut )?(?:dokumentierten|aktuellen|neuen|früheren|falschen|unvollständigen) )?(?:Daten|Annahmen|Angaben|Beobachtungen|Zahlen|Messungen)$/du,
    "evidencePreposition",
    "Beruhen steht mit auf und Dativ.",
    () => "auf",
    "فعل beruhen با حرف اضافهٔ auf و حالت داتیو می‌آید.",
  ],
  [
    /^Wie (?:die (?:Autorin|Studie|Analyse)|der (?:Autor|Bericht)|\p{Lu}\p{Ll}+ \([12][0-9]{3}\)) (?:zeigt|erläutert|erklärt|berichtet), ((?:die (?:Genauigkeit|Wirkung|Qualität)|der (?:Erfolg|Effekt)|das Ergebnis) hängt) (?:vom (?:Kontext|Umfeld|Verfahren|Zeitpunkt)|von der (?:Methode|Auswahl|Stichprobe)) ab$/du,
    "sourceFirst",
    "Nach dem Quellenhinweis folgt das finite Verb des Hauptsatzes vor dem Subjekt.",
    (v) => "hängt " + v.slice(0, -6),
    "پس از بندِ معرفی منبع، فعل صرف‌شده را پیش از فاعل جملهٔ اصلی قرار بده.",
  ],
  [
    /^(?:Ein|Das|Dieses) (?:Ergebnis|Merkmal) blieb (stabil) (?:die (?:hohe |niedrige )?(?:Präzision|Genauigkeit|Fehlerquote)|der (?:Preis|Durchschnitt))$/du,
    "specifyingColon",
    "Ein Doppelpunkt trennt die Ankündigung von ihrer Erläuterung.",
    (v) => v + ":",
    "پیش از توضیحی که نتیجه را مشخص می‌کند می‌توانی دونقطه بگذاری.",
  ],
  [
    /^(?:(?:Er|Sie) hat|Ich habe|Wir haben|Du hast) (?:heute |gestern |lange |damals |früher )?(?:arbeiten|warten|bleiben|lernen|gehen|fahren|helfen|zahlen) (gemusst)$/du,
    "substituteInfinitive",
    "Mit einem anderen Infinitiv steht im Perfekt der Ersatzinfinitiv müssen.",
    () => "müssen",
    "در Perfekt وقتی فعل دیگری به صورت مصدر آمده، فعل وجهی هم به شکل مصدر müssen می‌آید.",
  ],
  [
    /^(?:Der Befund|Das Ergebnis|Der Unterschied|Der Rückgang|Die Veränderung) lässt sich (?:teilweise |vermutlich |auch )?(an) (?:die (?:veränderte|kleine|neue|andere) (?:Stichprobe|Methode|Auswahl)|den (?:Zeitpunkt|Versuchsaufbau)) zurückführen$/du,
    "causePreposition",
    "Eine Ursache wird mit auf und Akkusativ an zurückführen angeschlossen.",
    () => "auf",
    "برای نسبت دادن نتیجه به یک علت از auf در ترکیب zurückführen استفاده کن.",
  ],
  [
    /^(?:Die (?:Sprecherin|Autorin|Leiterin|Lehrerin)|Er|Sie|\p{Lu}\p{Ll}+) (?:sagt|sagte|berichtet|erklärte), (?:sie|er) (seist) (?:krank|bereit|müde|schon da|anwesend|unterwegs)$/du,
    "quotedThird",
    "Für eine einzelne dritte Person lautet der Konjunktiv I sei.",
    () => "sei",
    "برای سوم شخص مفرد در نقل غیرمستقیم از sei استفاده کن.",
  ],
  [
    /^(?:Wir|Sie) (?:analysieren|prüfen|vergleichen) die ((?:erhobenen|gesammelten|erfassten) im Rahmen der (?:Studie|Umfrage|Untersuchung)) (?:Daten|Zahlen|Antworten)$/du,
    "participleGroup",
    "Stelle die Ergänzung vor das Partizip und dieses direkt vor das Nomen.",
    (v) => v.slice(v.indexOf(" ") + 1) + " " + v.split(" ")[0],
    "توضیحِ صفت را پیش از آن و خودِ صفت را درست قبل از اسم بیاور.",
  ],
  // C2. The main subject is outside both commas. Never take the noun in
  // the relative clause as the agreement controller of the following verb.
  [
    /^Die (?:Ergebnisse|Daten|Befunde|Zahlen|Berichte|Beispiele), die (?:wir|sie) (?:gestern |heute |zuvor )?(?:präsentiert|erhoben|vorgestellt|geprüft|verglichen|ausgewertet) haben, (überzeugt|bestätigt|widerlegt|erklärt|überrascht) (?:alle Beteiligten|den Verdacht|das Ergebnis|die Annahme|die These|die Abweichung|uns|niemanden)$/du,
    "pluralAfterRelative",
    "Das Subjekt vor dem Relativsatz steht im Plural. Es bestimmt die Verbform im Hauptsatz.",
    (v) => v.slice(0, -1) + "en",
    "فاعل جملهٔ اصلی پیش از دو ویرگول جمع است. فعل اصلی را با همان فاعل هماهنگ کن.",
  ],
  [
    /^Es (wären) (?:denkbar|möglich|vorstellbar|wahrscheinlich|wünschenswert), dass [\p{L} ]+$/du,
    "impersonalPossibility",
    "Der dass-Satz steht als eine Möglichkeit. Es wäre steht im Singular.",
    () => "wäre",
    "برای بیان این احتمال با Es و یک جملهٔ وابسته، شکل مفرد wäre مناسب است.",
  ],
  [
    /^(?:Die (?:Maßnahme|Reform|Änderung|Entscheidung)|Das (?:Verfahren|Projekt|Modell)) könnte (?:unbeabsichtigte|negative|positive|weitreichende|ernste) (?:Folgen|Auswirkungen|Konsequenzen) (hat)$/du,
    "modalConsequence",
    "Könnte drückt die Möglichkeit bereits aus. Am Ende steht der Infinitiv.",
    () => "haben",
    "könnte احتمال را بیان می‌کند. در پایان جمله مصدر haben لازم است.",
  ],
  [
    /^(?:Dieses Ergebnis|Dieser Befund|Diese Aussage|Das Ergebnis|Der Befund|Die Aussage), das muss ((?:betont|erwähnt|hervorgehoben) werden) (?:ist|bleibt) (?:vorläufig|umstritten|offen|wichtig|unsicher)$/du,
    "closeInsertion",
    "Auch das Ende des Einschubs wird durch ein Komma markiert.",
    (v) => v + ",",
    "پایان عبارت معترضه را هم با ویرگول مشخص کن.",
  ],
  [
    /^(?:Wir|Sie) (?:müssen|wollen|sollten) (?:jetzt |heute |dafür |selbst )?Verantwortung (nehmen)$/du,
    "responsibility",
    "Die übliche Verbindung lautet Verantwortung übernehmen.",
    () => "übernehmen",
    "برای مسئولیت پذیرفتن از ترکیب Verantwortung übernehmen استفاده کن.",
  ],
  [
    /^Obwohl die (?:Studie|Untersuchung|Stichprobe) (?:klein|kurz|begrenzt) war, überzeugte (?:ihre|die) (?:Methode|Analyse), weil sie (war (?:transparent|genau|gut|ausführlich) dokumentiert)$/du,
    "writtenCopula",
    "Im geschriebenen weil-Satz steht das finite Verb üblicherweise am Ende.",
    (v) => v.slice(4) + " war",
    "در نوشتار معیار، فعل صرف‌شدهٔ بند weil معمولاً در پایان می‌آید.",
  ],
  [
    /^Die nach (?:mehrfacher|erneuter|genauer|sorgfältiger) (?:Prüfung|Kontrolle|Auswertung) (bestätigten|festgestellten|ermittelten) (?:Abweichung|Änderung|Differenz|Ursache) (?:erfordert|bleibt|ist|verlangt) [\p{L} ]+$/du,
    "extendedSingular",
    "Das Partizip gehört zum femininen Subjekt im Singular und endet hier auf -e.",
    (v) => v.slice(0, -1),
    "صفت را با اسم مؤنث مفردِ فاعل هماهنگ کن. اینجا پسوند e لازم است.",
  ],
];
