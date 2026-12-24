import type { Language } from "./contracts";
import type { SupportLanguage } from "./support-language";

// The warm-up is optional. Only the original task goes to the recording flow.
export const rehearsalModels: Record<
  Language,
  Readonly<Record<string, string>>
> = {
  en: {
    "Introducing yourself": "My name is Sara.",
    "Family and relationships": "My brother lives nearby.",
    "My home and neighbourhood": "I live near the park.",
    "Daily routines": "I get up at seven.",
    "Food and meals": "I like rice with vegetables.",
    "Buying everyday items": "How much is this bag?",
    "Transport and directions": "Where is the bus stop?",
    "Basic health and appointments": "I need an appointment.",
    "Jobs and workplaces": "I work in a shop.",
    "School and study": "I study in the evening.",
    "Hobbies and weekends": "I play tennis on Sundays.",
    "Weather and seasons": "It is sunny today.",
    "A memorable day": "Last year, I saw the sea for the first time.",
    "Planning a trip": "We want to take the train to Hamburg.",
    "Healthy habits": "I often walk home after work.",
    "Technology in daily life": "I use my phone to check the weather.",
    "Helping in the community": "I helped my neighbour carry her bags.",
    "A typical workday": "My shift starts at eight and ends at four.",
    "Learning a new skill": "I learned to swim last summer.",
    "Festivals and traditions":
      "We always bake bread together for the holiday.",
    "Saving energy at home": "I turn off the light when I leave the room.",
    "Films, music and books": "Yesterday I watched a film about Berlin.",
    "At a bank or post office": "I'd like to send this parcel to Vienna.",
    "Solving an everyday problem": "I missed the bus, so I took a taxi.",
    "Online and classroom learning":
      "I prefer a classroom because I can ask questions right away.",
    "Technology and learning":
      "When I forget a word, I look it up on my phone.",
    "Skills for future jobs":
      "I think learning to work in a team will be useful.",
    "Stress and well-being":
      "After a busy day, I like to spend an hour outside.",
    "Reducing waste": "We could buy less food so that we waste less.",
    "Volunteering and social responsibility":
      "I volunteer at a café where older people meet.",
    "Social media habits": "I put my phone away before I have dinner.",
    "Traditions in a changing world":
      "Our family still celebrates together, even though we live far apart.",
    "Responsible tourism": "When we travel, we try to support local shops.",
    "Useful inventions": "The invention I use most is the bicycle.",
    "Small businesses and customers":
      "I go back to that shop because they know my name.",
    "Motivation and goals": "If I set a small goal, I find it easier to start.",
    "Artificial intelligence in education":
      "A tutor could use AI to offer more than one explanation.",
    "Reliable information online":
      "Before sharing a claim, I check where it came from.",
    "Fair assessment at university":
      "A single exam may overlook skills that a project would reveal.",
    "Remote work and productivity":
      "I can concentrate better at home, provided I have a quiet room.",
    "Climate choices and policy":
      "Cheaper train tickets could make driving less attractive.",
    "Public health and prevention":
      "Prevention programmes should also reach people who work shifts.",
    "Urban life and quality of life":
      "A new park would benefit residents who have no garden.",
    "Scientific uncertainty":
      "These results are promising, but the sample is small.",
    "Language and identity":
      "I express myself differently depending on which language I speak.",
    "Ethical business decisions":
      "Even if the cheaper option is legal, is it fair to the workers?",
    "Evidence and limitations":
      "The survey tells us little about people who chose not to respond.",
    "Decision-making and bias":
      "Knowing the outcome can affect how we judge a decision.",
    "Interpreting evidence and limitations":
      "The apparent trend may reflect how the sample was selected.",
    "Freedom and social responsibility":
      "Freedom of expression need not exclude consideration for others.",
    "Inequality and opportunity":
      "A scholarship alone may not cover the cost of moving away.",
    "AI, employment and regulation":
      "Rules should clarify who is accountable for automated hiring decisions.",
    "Climate policy trade-offs":
      "A higher fuel tax could hit rural households disproportionately hard.",
    "Persuasion, bias and public opinion":
      "The way a question is framed may influence the responses it elicits.",
    "Access, quality and academic success":
      "Wider access would mean little without adequate academic support.",
    "Risk, uncertainty and public trust":
      "Acknowledging uncertainty can make an estimate more credible.",
    "Migration, language and identity":
      "Changing languages need not mean giving up a sense of belonging.",
    "Healthcare priorities":
      "How should limited funds be allocated between prevention and treatment?",
    "Participation and democratic debate":
      "Public consultations can overlook those who lack time to participate.",
    "Innovation and ethical responsibility":
      "It is worth asking who bears the risks of a new technology.",
    "What counts as reliable knowledge":
      "A claim gains credibility when independent methods yield converging results.",
    "Balancing rights and collective welfare":
      "Any restriction of individual rights warrants close scrutiny of its proportionality.",
    "Governance of autonomous systems":
      "Delegating a decision to a system does not settle the question of accountability.",
    "Growth, sustainability and distribution":
      "Aggregate growth can obscure disparities in how its benefits are distributed.",
    "Intergenerational climate justice":
      "Deferring action effectively shifts the burden to those who have no say today.",
    "Information ecosystems and polarization":
      "Selective exposure may reinforce divisions that predate social media.",
    "The purpose of higher education":
      "How far should labour market demands shape the aims of higher education?",
    "Limits of prediction and explanation":
      "Even an accurate forecast may shed little light on the underlying mechanism.",
    "Globalization and cultural continuity":
      "Adapting a tradition can be one way of keeping it alive.",
    "Regulation, proportionality and unintended effects":
      "A well-intentioned rule may burden the very people it was meant to protect.",
    "Causality, replication and generalization":
      "Replicating a finding does not establish that it holds in other settings.",
    "Institutional trust and social cohesion":
      "Institutional trust may hinge as much on fair procedures as on outcomes.",
  },
  de: {
    "Sich vorstellen": "Ich heiße Sara.",
    "Familie und Beziehungen": "Mein Bruder wohnt in der Nähe.",
    "Wohnung und Nachbarschaft": "Ich wohne am Park.",
    Tagesablauf: "Ich stehe um sieben auf.",
    "Essen und Mahlzeiten": "Ich esse gern Reis mit Gemüse.",
    "Alltägliche Einkäufe": "Wie viel kostet diese Tasche?",
    "Verkehr und Wegbeschreibung": "Wo ist die Bushaltestelle?",
    "Arzttermin und Beschwerden": "Ich brauche einen Termin.",
    "Berufe und Arbeitsplatz": "Ich arbeite in einem Laden.",
    "Schule und Lernen": "Ich lerne abends.",
    "Hobbys und Wochenende": "Sonntags spiele ich Tennis.",
    "Wetter und Jahreszeiten": "Heute ist es sonnig.",
    "Ein besonderer Tag":
      "Letztes Jahr habe ich zum ersten Mal das Meer gesehen.",
    "Eine Reise planen": "Wir möchten mit dem Zug nach Hamburg fahren.",
    "Gesunde Gewohnheiten": "Nach der Arbeit gehe ich oft zu Fuß nach Hause.",
    "Technik im Alltag": "Ich sehe mir das Wetter auf dem Handy an.",
    "In der Nachbarschaft helfen":
      "Ich habe meiner Nachbarin die Taschen getragen.",
    "Ein typischer Arbeitstag":
      "Meine Schicht beginnt um acht und endet um vier.",
    "Eine neue Fähigkeit lernen": "Letzten Sommer habe ich schwimmen gelernt.",
    "Feste und Traditionen": "Zum Fest backen wir immer zusammen Brot.",
    "Zu Hause Energie sparen":
      "Ich mache das Licht aus, wenn ich das Zimmer verlasse.",
    "Filme, Musik und Bücher":
      "Gestern habe ich einen Film über Berlin gesehen.",
    "Bank, Post und Behörden": "Ich möchte dieses Paket nach Wien schicken.",
    "Ein Alltagsproblem lösen":
      "Ich habe den Bus verpasst, deshalb habe ich ein Taxi genommen.",
    "Online- und Präsenzlernen":
      "Ich lerne lieber im Kursraum, weil ich sofort Fragen stellen kann.",
    "Technik und Lernen":
      "Wenn ich ein Wort vergesse, schlage ich es auf dem Handy nach.",
    "Kompetenzen für zukünftige Berufe":
      "Ich glaube, dass Teamarbeit in Zukunft wichtig sein wird.",
    "Stress und Wohlbefinden":
      "Nach einem anstrengenden Tag bin ich gern eine Stunde draußen.",
    "Abfall reduzieren":
      "Wir könnten weniger einkaufen, damit wir weniger wegwerfen.",
    "Ehrenamt und Verantwortung":
      "Ich helfe in einem Café, in dem sich ältere Menschen treffen.",
    "Soziale Medien im Alltag":
      "Ich lege mein Handy weg, bevor ich zu Abend esse.",
    "Traditionen im Wandel":
      "Wir feiern immer noch zusammen, obwohl wir weit voneinander entfernt wohnen.",
    "Verantwortungsvoller Tourismus":
      "Auf Reisen versuchen wir, in kleinen Läden vor Ort einzukaufen.",
    "Nützliche Erfindungen":
      "Die Erfindung, die ich am meisten nutze, ist das Fahrrad.",
    "Kleine Unternehmen und Kunden":
      "Ich gehe gern wieder in den Laden, weil man dort meinen Namen kennt.",
    "Motivation und Ziele":
      "Wenn ich mir ein kleines Ziel setze, fällt mir der Anfang leichter.",
    "Künstliche Intelligenz in der Bildung":
      "Eine Lehrkraft könnte mithilfe von KI mehrere Erklärungen anbieten.",
    "Verlässliche Informationen im Internet":
      "Bevor ich eine Behauptung weitergebe, prüfe ich die Quelle.",
    "Faire Prüfungen an Hochschulen":
      "Eine einzelne Prüfung zeigt womöglich weniger als eine Projektarbeit.",
    "Homeoffice und Produktivität":
      "Zu Hause kann ich mich besser konzentrieren, sofern ich Ruhe habe.",
    "Klimaschutz und politische Maßnahmen":
      "Günstigere Bahntickets könnten Autofahrten weniger attraktiv machen.",
    "Prävention und öffentliche Gesundheit":
      "Präventionsangebote sollten auch Menschen im Schichtdienst erreichen.",
    "Stadtleben und Lebensqualität":
      "Ein neuer Park käme Menschen ohne eigenen Garten zugute.",
    "Wissenschaftliche Unsicherheit":
      "Die Ergebnisse sind vielversprechend, doch die Stichprobe ist klein.",
    "Sprache und Identität":
      "Je nachdem, welche Sprache ich spreche, drücke ich mich anders aus.",
    "Ethische Unternehmensentscheidungen":
      "Selbst wenn die günstigere Lösung legal ist, ist sie auch fair?",
    "Evidenz und Grenzen":
      "Über Menschen, die nicht teilgenommen haben, sagt die Umfrage wenig aus.",
    "Entscheidungen und Verzerrungen":
      "Wer das Ergebnis kennt, beurteilt die Entscheidung möglicherweise anders.",
    "Evidenz und methodische Grenzen":
      "Der scheinbare Trend könnte auf die Auswahl der Stichprobe zurückgehen.",
    "Freiheit und soziale Verantwortung":
      "Meinungsfreiheit und Rücksichtnahme schließen einander keineswegs aus.",
    "Ungleichheit und Chancen":
      "Ein Stipendium allein dürfte die Kosten eines Umzugs kaum decken.",
    "KI, Arbeit und Regulierung":
      "Es sollte klar geregelt sein, wer für automatisierte Personalentscheidungen haftet.",
    "Zielkonflikte der Klimapolitik":
      "Eine höhere Kraftstoffsteuer könnte ländliche Haushalte übermäßig belasten.",
    "Überzeugung, Bias und Öffentlichkeit":
      "Schon die Formulierung einer Frage kann die Antworten beeinflussen.",
    "Zugang und Qualität der Hochschulbildung":
      "Ein breiterer Zugang allein bringt wenig, wenn die Betreuung fehlt.",
    "Risiko, Unsicherheit und Vertrauen":
      "Wer Unsicherheit offen benennt, kann die Glaubwürdigkeit einer Schätzung erhöhen.",
    "Migration, Sprache und Identität":
      "Ein Sprachwechsel muss das Zugehörigkeitsgefühl keineswegs schwächen.",
    "Prioritäten im Gesundheitssystem":
      "Wie sollten begrenzte Mittel auf Prävention und Behandlung verteilt werden?",
    "Partizipation und demokratische Debatte":
      "Wer zu wenig Zeit hat, kommt bei Bürgerbefragungen womöglich kaum zu Wort.",
    "Innovation und Verantwortung":
      "Es stellt sich die Frage, wer die Risiken einer neuen Technik trägt.",
    "Was als verlässliches Wissen gilt":
      "Ein Befund gewinnt an Gewicht, wenn unabhängige Verfahren ihn bestätigen.",
    "Rechte und Gemeinwohl abwägen":
      "Jeder Eingriff in individuelle Rechte bedarf einer sorgfältigen Prüfung der Verhältnismäßigkeit.",
    "Regulierung autonomer Systeme":
      "Mit der Übertragung einer Entscheidung auf ein System ist die Frage der Verantwortung keineswegs geklärt.",
    "Wachstum, Nachhaltigkeit und Verteilung":
      "Gesamtwirtschaftliches Wachstum kann Verteilungsunterschiede verdecken.",
    "Klimagerechtigkeit zwischen Generationen":
      "Wer heute Maßnahmen aufschiebt, verlagert die Last auf jene, die noch kein Mitspracherecht haben.",
    "Informationsräume und Polarisierung":
      "Die selektive Mediennutzung könnte bereits bestehende Gegensätze verschärfen.",
    "Zweck und Zukunft der Hochschule":
      "Inwieweit sollte der Arbeitsmarkt die Ziele der Hochschulbildung bestimmen?",
    "Grenzen von Vorhersage und Erklärung":
      "Selbst eine präzise Prognose lässt den zugrunde liegenden Mechanismus womöglich offen.",
    "Globalisierung und kulturelle Kontinuität":
      "Gerade der Wandel einer Tradition kann zu ihrem Fortbestand beitragen.",
    "Verhältnismäßigkeit und Nebenfolgen":
      "Eine gut gemeinte Regel kann ausgerechnet jene belasten, die sie schützen soll.",
    "Kausalität, Replikation und Generalisierung":
      "Ein wiederholter Befund ist nicht ohne Weiteres auf andere Kontexte übertragbar.",
    "Institutionelles Vertrauen und Zusammenhalt":
      "Vertrauen in Institutionen dürfte ebenso von fairen Verfahren wie von Ergebnissen abhängen.",
    "Akademischen Vortrag zusammenfassen":
      "Im Mittelpunkt des Vortrags steht die Frage nach den Ursachen.",
    "Nominalstil und Verknüpfungen":
      "Trotz der hohen Kosten wurde das Vorhaben fortgesetzt.",
    "Grafikgestützte Stellungnahme":
      "Aus der Grafik allein lässt sich kein ursächlicher Zusammenhang ableiten.",
    "Universitäre Entscheidung":
      "Für eine längere Öffnung der Bibliothek spricht die hohe Nachfrage.",
    "Studienorganisation und Beratung":
      "Könnten Sie mir erklären, wie ich mich für das Seminar anmelde?",
    "Notizen aus einer Vorlesung":
      "Als zweiten Schwerpunkt hat die Dozentin die Methode genannt.",
    "Ein Seminarreferat strukturieren":
      "Zunächst skizziere ich die Fragestellung, dann erläutere ich die Ergebnisse.",
  },
};
const cues = {
  fa: [
    "نمونه را بخوان یا گوش کن.",
    "جمله را یک بار بلند تکرار کن.",
    "یک بخش را عوض کن و دوباره بگو.",
    "حالا جملهٔ خودت را از حفظ بگو.",
    "با کلمات خودت به سؤال پاسخ بده.",
  ],
  en: [
    "Read or listen to the example.",
    "Repeat it aloud once.",
    "Change one detail and say it again.",
    "Say your sentence from memory.",
    "Answer the prompt in your own words.",
  ],
  de: [
    "Lies oder höre das Beispiel.",
    "Sprich den Satz einmal laut nach.",
    "Ändere ein Detail und sprich den Satz erneut.",
    "Sag deinen Satz aus dem Gedächtnis.",
    "Antworte jetzt mit eigenen Worten.",
  ],
};
export function rehearsal(
  language: Language,
  support: SupportLanguage,
  topic: string,
  task: string,
  requested: number,
) {
  const lang = support === "fa" ? "fa" : language;
  const model = Object.hasOwn(rehearsalModels[language], topic)
    ? rehearsalModels[language][topic]
    : undefined;
  const step =
    model && Number.isInteger(requested) && requested >= 1 && requested <= 5
      ? requested
      : 5;
  const labels = {
    fa: ["مرحلهٔ بعد", "مستقیم به سؤال", "تمرین دوباره", "شنیدن نمونه"],
    en: ["Next step", "Skip to prompt", "Practise again", "Hear example"],
    de: ["Weiter", "Direkt zur Aufgabe", "Nochmal üben", "Beispiel anhören"],
  } as const;
  const [next, skip, reset, listen] = labels[lang];
  return {
    step,
    cue: cues[lang][step - 1]!,
    model: step === 5 ? task : step === 4 ? null : (model ?? null),
    next,
    skip,
    reset,
    listen,
    canRepeat: Boolean(model),
    lang,
  };
}
