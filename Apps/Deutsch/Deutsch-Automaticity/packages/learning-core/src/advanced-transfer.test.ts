import { expect, test } from "bun:test";
// Check all six types of German feedback before other rules can intervene.
import { germanAgreementReview } from "./german-agreement-review";
// Include the rendered title when a meaning check supplies no correction.
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// Synthetic transfer cases from new topics. These are engineering checks,
// not independent ratings of learner writing or evidence of CEFR mastery.
function review(
  language: "en" | "de",
  response: string,
  supportLanguage: "fa" | "en" | "de" = "fa",
) {
  const report = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    verdict: "not_assessed",
    supportLanguage,
  });
  expect(report.verdict).toBe("not_assessed");
  expect(report.response).toBe(response);
  return report;
}

// Recheck the suggested text on its own. Moving a verb must preserve
// the participants, punctuation, tense and all unrelated clauses.
for (const [language, level, response, reference] of [
  // The actual governor still requires the dative even when a quantity intervenes.
  [
    "de",
    "B2",
    "Wir arbeiten mit bis zu fünf Computer.",
    "Wir arbeiten mit bis zu fünf Computern.",
  ],
  [
    "de",
    "B2",
    "Sie können aus bis zu zehn Bücher auswählen.",
    "Sie können aus bis zu zehn Büchern auswählen.",
  ],
  [
    "de",
    "B2",
    "Die Lieferung hat eine Verspätung von bis zu fünf Tage.",
    "Die Lieferung hat eine Verspätung von bis zu fünf Tagen.",
  ],
  [
    "de",
    "B2",
    "Mit zwei Computer geht es schneller.",
    "Mit zwei Computern geht es schneller.",
  ],
  [
    "de",
    "B2",
    "Ich freue mich auf das nächstes Jahr.",
    "Ich freue mich auf das nächste Jahr.",
  ],
  [
    "de",
    "B2",
    "Die Planung für das nächstes Jahr beginnt bald.",
    "Die Planung für das nächste Jahr beginnt bald.",
  ],
  [
    "de",
    "B2",
    "Das nächstes Jahr wird sicher besser.",
    "Das nächste Jahr wird sicher besser.",
  ],
  [
    "de",
    "B2",
    "Wir fahren zu den kleinen Häuser im Wald.",
    "Wir fahren zu den kleinen Häusern im Wald.",
  ],
  [
    "de",
    "B2",
    "Wir wählen aus bis zu drei Angebote.",
    "Wir wählen aus bis zu drei Angeboten.",
  ],
  ["de", "B2", "Wir lernen mit fünf Bücher.", "Wir lernen mit fünf Büchern."],
  [
    "de",
    "B2",
    "Der Kurs begann mit zwei Filme.",
    "Der Kurs begann mit zwei Filmen.",
  ],
  [
    "de",
    "B2",
    "Mit drei neue Computer klappt es besser.",
    "Mit drei neuen Computern klappt es besser.",
  ],
  // Use other nouns and different subjects to check the same dependency.
  [
    "en",
    "B2",
    "Our neighbours insisted that we stayed in the cottage despite of the weather.",
    "Our neighbours insisted that we stayed in the cottage despite the weather.",
  ],
  [
    "en",
    "B2",
    "We would have missed the last train if the driver had not warn us in time.",
    "We would have missed the last train if the driver had not warned us in time.",
  ],
  [
    "en",
    "B2",
    "The minutes of last month's meeting has finally been circulated to all the tenants.",
    "The minutes of last month's meeting have finally been circulated to all the tenants.",
  ],
  [
    "en",
    "B2",
    "She asked me how much did the workshop cost when I first attended it.",
    "She asked me how much the workshop cost when I first attended it.",
  ],
  [
    "en",
    "B2",
    "I cannot afford taking unpaid leave while the children are still at school.",
    "I cannot afford to take unpaid leave while the children are still at school.",
  ],
  [
    "en",
    "B2",
    "The new tenant, which has just moved here from Bristol, works at a nearby clinic.",
    "The new tenant, who has just moved here from Bristol, works at a nearby clinic.",
  ],
  [
    "en",
    "C1",
    "Not until we reached the border we realised that the documents had expired.",
    "Not until we reached the border did we realise that the documents had expired.",
  ],
  [
    "en",
    "C1",
    "The more funding the local orchestra receives, more concerts it can give free of charge.",
    "The more funding the local orchestra receives, the more concerts it can give free of charge.",
  ],
  [
    "en",
    "C1",
    "The sudden closure of the two branches were a setback for the entire region.",
    "The sudden closure of the two branches was a setback for the entire region.",
  ],
  [
    "en",
    "C1",
    "The new software is expected to have installed by the technical support team before the end of May.",
    "The new software is expected to have been installed by the technical support team before the end of May.",
  ],
  [
    "en",
    "C1",
    "Had I been made aware of the risks, I would never have gave my consent.",
    "Had I been made aware of the risks, I would never have given my consent.",
  ],
  [
    "en",
    "C2",
    "Few of the objections raised at the hearing appear having been addressed in the revised draft.",
    "Few of the objections raised at the hearing appear to have been addressed in the revised draft.",
  ],
  [
    "en",
    "C2",
    "Scarcely the panel had begun its deliberations when a second witness came forward.",
    "Scarcely had the panel begun its deliberations when a second witness came forward.",
  ],
  [
    "en",
    "C2",
    "The extent to which the findings can be replicated remain a matter of conjecture.",
    "The extent to which the findings can be replicated remains a matter of conjecture.",
  ],
  [
    "en",
    "C2",
    "The discrepancy cannot be explained away merely by point to minor differences in methodology.",
    "The discrepancy cannot be explained away merely by pointing to minor differences in methodology.",
  ],
  [
    "en",
    "C2",
    "Under no circumstances the names of those involved may be disclosed to the press.",
    "Under no circumstances may the names of those involved be disclosed to the press.",
  ],
  [
    "de",
    "B2",
    "Die Kollegin hat mich gefragt, ob kann ich ihr morgen helfen.",
    "Die Kollegin hat mich gefragt, ob ich ihr morgen helfen kann.",
  ],
  [
    "de",
    "B2",
    "Die Schule bietet einen Kurs an, der ich auch neben der Arbeit besuchen kann.",
    "Die Schule bietet einen Kurs an, den ich auch neben der Arbeit besuchen kann.",
  ],
  [
    "de",
    "B2",
    "Ich fahre mit dem Rad zur Arbeit, um morgens Zeit sparen.",
    "Ich fahre mit dem Rad zur Arbeit, um morgens Zeit zu sparen.",
  ],
  [
    "de",
    "B2",
    "Auf dem Heimweg habe ich zufällig einer früheren Mitschülerin begegnet.",
    "Auf dem Heimweg bin ich zufällig einer früheren Mitschülerin begegnet.",
  ],
  [
    "de",
    "C1",
    "Wenn die Stadt rechtzeitig reagiert hätte, wären viele Schäden vermieden werden können.",
    "Wenn die Stadt rechtzeitig reagiert hätte, hätten viele Schäden vermieden werden können.",
  ],
  [
    "de",
    "C1",
    "Die Bedeutung der beiden Zusagen wurden in der Sitzung mehrfach hervorgehoben.",
    "Die Bedeutung der beiden Zusagen wurde in der Sitzung mehrfach hervorgehoben.",
  ],
  [
    "de",
    "C1",
    "Trotz der zahlreiche Rückfragen hielt der Verlag an seiner Entscheidung fest.",
    "Trotz der zahlreichen Rückfragen hielt der Verlag an seiner Entscheidung fest.",
  ],
  [
    "de",
    "C1",
    "Dem Bericht zufolge sei die Brücke bereits im Frühjahr gesperrt geworden.",
    "Dem Bericht zufolge sei die Brücke bereits im Frühjahr gesperrt worden.",
  ],
  [
    "de",
    "C1",
    "Wir sind überzeugt, dass der Einspruch noch einmal sollte geprüft werden.",
    "Wir sind überzeugt, dass der Einspruch noch einmal geprüft werden sollte.",
  ],
  [
    "de",
    "C1",
    "Der Verband hat angekündigt, die fehlenden Unterlagen bis Ende April nachzureichen zu.",
    "Der Verband hat angekündigt, die fehlenden Unterlagen bis Ende April nachzureichen.",
  ],
  [
    "de",
    "C2",
    "Die Frage, inwieweit die Befunde verallgemeinert werden können, bleiben ungeklärt.",
    "Die Frage, inwieweit die Befunde verallgemeinert werden können, bleibt ungeklärt.",
  ],
  [
    "de",
    "C2",
    "Die Annahme, auf der sich die gesamte Argumentation stützt, ist wenig überzeugend.",
    "Die Annahme, auf die sich die gesamte Argumentation stützt, ist wenig überzeugend.",
  ],
  [
    "de",
    "C2",
    "Die Empfehlungen werden den unterschiedlichen Bedürfnisse der betroffenen Gemeinden kaum gerecht.",
    "Die Empfehlungen werden den unterschiedlichen Bedürfnissen der betroffenen Gemeinden kaum gerecht.",
  ],
  [
    "de",
    "C2",
    "Es ist unbestritten, dass die Frist unter diesen Umständen eingehalten werden können hätte.",
    "Es ist unbestritten, dass die Frist unter diesen Umständen hätte eingehalten werden können.",
  ],
  [
    "de",
    "C2",
    "Es bedarf einen sorgfältigen Vergleich der Quellen, um diese Behauptung zu überprüfen.",
    "Es bedarf eines sorgfältigen Vergleichs der Quellen, um diese Behauptung zu überprüfen.",
  ],
  [
    "de",
    "C2",
    "Nicht zuletzt angesichts der Widersprüche eine erneute Anhörung erscheint unumgänglich.",
    "Nicht zuletzt angesichts der Widersprüche erscheint eine erneute Anhörung unumgänglich.",
  ],
  [
    "en",
    "B2",
    "Despite of all the delays, the timetable remains unchanged.",
    "Despite all the delays, the timetable remains unchanged.",
  ],
  [
    "en",
    "B2",
    "The concert went ahead despite of the heavy rain.",
    "The concert went ahead despite the heavy rain.",
  ],
  [
    "en",
    "B2",
    "If the staff had not inform them, they would have waited outside.",
    "If the staff had not informed them, they would have waited outside.",
  ],
  [
    "en",
    "C1",
    "The outcome might have been different if we had consult an expert first.",
    "The outcome might have been different if we had consulted an expert first.",
  ],
  [
    "en",
    "C1",
    "The records of the last session has been released to the public.",
    "The records of the last session have been released to the public.",
  ],
  [
    "en",
    "C1",
    "The unexpected loss of several clients were a blow to our company.",
    "The unexpected loss of several clients was a blow to our company.",
  ],
  [
    "en",
    "B2",
    "Do you know how much does the ticket cost?",
    "Do you know how much the ticket costs?",
  ],
  [
    "en",
    "B2",
    "We wondered how much do the lessons cost now.",
    "We wondered how much the lessons cost now.",
  ],
  [
    "en",
    "C1",
    "She wanted to find out how much did the repairs cost.",
    "She wanted to find out how much the repairs cost.",
  ],
  [
    "en",
    "B2",
    "We can't afford losing another week waiting for an answer.",
    "We can't afford to lose another week waiting for an answer.",
  ],
  [
    "en",
    "C1",
    "They could not afford paying the entire bill at once.",
    "They could not afford to pay the entire bill at once.",
  ],
  [
    "en",
    "B2",
    "My older sister, which has just moved to Hamburg, has two children.",
    "My older sister, who has just moved to Hamburg, has two children.",
  ],
  [
    "en",
    "C1",
    "The new tenant, which has just moved in, is studying medicine.",
    "The new tenant, who has just moved in, is studying medicine.",
  ],
  [
    "en",
    "C1",
    "Not until I read the letter I understood why she had left.",
    "Not until I read the letter did I understand why she had left.",
  ],
  [
    "en",
    "C1",
    "Only when they arrived at the station they noticed the delay.",
    "Only when they arrived at the station did they notice the delay.",
  ],
  [
    "en",
    "C1",
    "The more time we have, more people we can help.",
    "The more time we have, the more people we can help.",
  ],
  [
    "en",
    "C1",
    "The less money they spend, fewer jobs they can create.",
    "The less money they spend, the fewer jobs they can create.",
  ],
  [
    "en",
    "C1",
    "The new system is reported to have installed by our engineers.",
    "The new system is reported to have been installed by our engineers.",
  ],
  [
    "en",
    "C2",
    "The documents were believed to have forged by an external consultant.",
    "The documents were believed to have been forged by an external consultant.",
  ],
  [
    "en",
    "C2",
    "Several of the proposals seem having been rejected without explanation.",
    "Several of the proposals seem to have been rejected without explanation.",
  ],
  [
    "en",
    "C2",
    "Hardly we had arrived when the alarm went off.",
    "Hardly had we arrived when the alarm went off.",
  ],
  [
    "en",
    "C2",
    "Barely the negotiations had started when the strike began.",
    "Barely had the negotiations started when the strike began.",
  ],
  [
    "en",
    "C2",
    "The extent to which the results may be generalised remain unclear.",
    "The extent to which the results may be generalised remains unclear.",
  ],
  [
    "en",
    "C2",
    "It is not enough to defend the policy by refer to a previous decision.",
    "It is not enough to defend the policy by referring to a previous decision.",
  ],
  [
    "en",
    "C1",
    "We can limit the damage by warn the public immediately.",
    "We can limit the damage by warning the public immediately.",
  ],
  [
    "en",
    "C2",
    "On no account the details of the investigation should be shared with outsiders.",
    "On no account should the details of the investigation be shared with outsiders.",
  ],
  [
    "en",
    "C1",
    "At no point the results of the analysis were made public.",
    "At no point were the results of the analysis made public.",
  ],
  [
    "de",
    "B2",
    "Das ist der Film, der ich morgen sehen möchte.",
    "Das ist der Film, den ich morgen sehen möchte.",
  ],
  [
    "de",
    "C1",
    "Wir benötigen einen Bericht, der wir spätestens morgen einreichen müssen.",
    "Wir benötigen einen Bericht, den wir spätestens morgen einreichen müssen.",
  ],
  [
    "de",
    "B2",
    "Ich fahre früher los, um abends den Zug nicht verpassen.",
    "Ich fahre früher los, um abends den Zug nicht zu verpassen.",
  ],
  [
    "de",
    "B2",
    "Sie kommt nach Hause, um am Nachmittag ihre Kinder abholen.",
    "Sie kommt nach Hause, um am Nachmittag ihre Kinder abzuholen.",
  ],
  [
    "de",
    "B2",
    "Gestern habe ich meinem früheren Lehrer begegnet.",
    "Gestern bin ich meinem früheren Lehrer begegnet.",
  ],
  [
    "de",
    "C1",
    "In der Stadt haben wir einem alten Bekannten begegnet.",
    "In der Stadt sind wir einem alten Bekannten begegnet.",
  ],
  [
    "de",
    "C1",
    "Mit seiner Hilfe wäre der Fehler vermieden werden können.",
    "Mit seiner Hilfe hätte der Fehler vermieden werden können.",
  ],
  [
    "de",
    "C2",
    "Ohne rechtzeitige Warnung wären die Bewohner nicht informiert werden können.",
    "Ohne rechtzeitige Warnung hätten die Bewohner nicht informiert werden können.",
  ],
  [
    "de",
    "C1",
    "Die Tragweite der jüngsten Beschlüsse wurden gestern im Parlament unterschätzt.",
    "Die Tragweite der jüngsten Beschlüsse wurde gestern im Parlament unterschätzt.",
  ],
  [
    "de",
    "C1",
    "Wegen der wiederholte Nachfragen musste die Frist verlängert werden.",
    "Wegen der wiederholten Nachfragen musste die Frist verlängert werden.",
  ],
  [
    "de",
    "C1",
    "Ich glaube, dass der Vorschlag noch muss diskutiert werden.",
    "Ich glaube, dass der Vorschlag noch diskutiert werden muss.",
  ],
  [
    "de",
    "C1",
    "Es ist unklar, ob die Ergebnisse schon können veröffentlicht werden.",
    "Es ist unklar, ob die Ergebnisse schon veröffentlicht werden können.",
  ],
  [
    "de",
    "B2",
    "Er hat beschlossen, den Termin abzusagen zu.",
    "Er hat beschlossen, den Termin abzusagen.",
  ],
  [
    "de",
    "C1",
    "Die Redaktion versprach, die Quellen anzugeben zu.",
    "Die Redaktion versprach, die Quellen anzugeben.",
  ],
  [
    "de",
    "C2",
    "Die Frage, ob diese Methode tatsächlich funktioniert, bleiben offen.",
    "Die Frage, ob diese Methode tatsächlich funktioniert, bleibt offen.",
  ],
  [
    "de",
    "C2",
    "Die Studie, auf der sich der Artikel bezieht, ist noch nicht veröffentlicht.",
    "Die Studie, auf die sich der Artikel bezieht, ist noch nicht veröffentlicht.",
  ],
  [
    "de",
    "C2",
    "Die Quelle, auf der sich die Autorin beruft, ist zuverlässig.",
    "Die Quelle, auf die sich die Autorin beruft, ist zuverlässig.",
  ],
  [
    "de",
    "C2",
    "Dieser Entwurf wird den Wünsche der Anwohner nicht gerecht.",
    "Dieser Entwurf wird den Wünschen der Anwohner nicht gerecht.",
  ],
  [
    "de",
    "C2",
    "Niemand weiß, ob die Probleme früher gelöst werden müssen hätten.",
    "Niemand weiß, ob die Probleme früher hätten gelöst werden müssen.",
  ],
  [
    "de",
    "C1",
    "Es bedarf einen klaren Plan, um die Ziele zu erreichen.",
    "Es bedarf eines klaren Plans, um die Ziele zu erreichen.",
  ],
  [
    "de",
    "C2",
    "Die Entscheidung bedarf eine ausführliche Begründung.",
    "Die Entscheidung bedarf einer ausführlichen Begründung.",
  ],
  [
    "de",
    "C2",
    "Angesichts der Verzögerungen eine Überprüfung ist dringend erforderlich.",
    "Angesichts der Verzögerungen ist eine Überprüfung dringend erforderlich.",
  ],
  [
    "de",
    "C2",
    "Trotz der Bedenken ein Kompromiss bleibt möglich.",
    "Trotz der Bedenken bleibt ein Kompromiss möglich.",
  ],
  [
    "de",
    "B2",
    "Ich habe mich bei mein Bruder für seine Hilfe bedankt.",
    "Ich habe mich bei meinem Bruder für seine Hilfe bedankt.",
  ],
  [
    "de",
    "B2",
    "Er hat sich bei sein Vater für das Geschenk bedankt.",
    "Er hat sich bei seinem Vater für das Geschenk bedankt.",
  ],
  [
    "de",
    "B2",
    "Sie hat sich bei ihr Bruder für die Unterstützung bedankt.",
    "Sie hat sich bei ihrem Bruder für die Unterstützung bedankt.",
  ],
  [
    "de",
    "B2",
    "Er möchte sich bei sein Chef für den Fehler entschuldigen.",
    "Er möchte sich bei seinem Chef für den Fehler entschuldigen.",
  ],
  [
    "de",
    "B2",
    "Ich habe mich bei mein Onkel für die Verspätung entschuldigt.",
    "Ich habe mich bei meinem Onkel für die Verspätung entschuldigt.",
  ],
  [
    "de",
    "B2",
    "Wir haben uns bei unser Lehrer über die Hausaufgaben beschwert.",
    "Wir haben uns bei unserem Lehrer über die Hausaufgaben beschwert.",
  ],
  [
    "de",
    "B2",
    "Wir sind früher losgefahren, um den Anschluss nicht verpassen.",
    "Wir sind früher losgefahren, um den Anschluss nicht zu verpassen.",
  ],
  [
    "de",
    "B2",
    "Ich bin extra früh gekommen, um die Unterlagen abholen.",
    "Ich bin extra früh gekommen, um die Unterlagen abzuholen.",
  ],
  [
    "de",
    "B2",
    "Sie nimmt den Bus, um Zeit sparen.",
    "Sie nimmt den Bus, um Zeit zu sparen.",
  ],
  [
    "de",
    "B2",
    "Wir haben dich angerufen, um den Termin absagen.",
    "Wir haben dich angerufen, um den Termin abzusagen.",
  ],
  [
    "de",
    "B2",
    "Er ist zurückgegangen, um den Schlüssel holen.",
    "Er ist zurückgegangen, um den Schlüssel zu holen.",
  ],
  [
    "de",
    "B2",
    "Sie ist mitgekommen, um die anderen kennenlernen.",
    "Sie ist mitgekommen, um die anderen kennenzulernen.",
  ],
  [
    "de",
    "C1",
    "Wegen der steigende Kosten haben sich die Partner gegen einen Neubau entschieden.",
    "Wegen der steigenden Kosten haben sich die Partner gegen einen Neubau entschieden.",
  ],
  [
    "de",
    "C1",
    "Wegen der sinkende Einnahmen musste die Stadt sparen.",
    "Wegen der sinkenden Einnahmen musste die Stadt sparen.",
  ],
  [
    "de",
    "C1",
    "Aufgrund der zunehmende Beschwerden wurde der Vertrag gekündigt.",
    "Aufgrund der zunehmenden Beschwerden wurde der Vertrag gekündigt.",
  ],
  [
    "de",
    "C1",
    "Trotz der erhebliche Schwierigkeiten haben wir das Ziel erreicht.",
    "Trotz der erheblichen Schwierigkeiten haben wir das Ziel erreicht.",
  ],
  [
    "de",
    "C1",
    "Angesichts der wachsende Spannungen forderten alle Seiten eine Pause.",
    "Angesichts der wachsenden Spannungen forderten alle Seiten eine Pause.",
  ],
  [
    "de",
    "C1",
    "Die Behörde versäumte es, die betroffenen Anwohner rechtzeitig informieren.",
    "Die Behörde versäumte es, die betroffenen Anwohner rechtzeitig zu informieren.",
  ],
  [
    "de",
    "C1",
    "Die Stadt hat es versäumt, die Betroffenen früher warnen.",
    "Die Stadt hat es versäumt, die Betroffenen früher zu warnen.",
  ],
  [
    "de",
    "C1",
    "Er hat es versäumt, den Bericht pünktlich einreichen.",
    "Er hat es versäumt, den Bericht pünktlich einzureichen.",
  ],
  [
    "de",
    "C1",
    "Wir haben beschlossen, die Unterlagen erneut prüfen.",
    "Wir haben beschlossen, die Unterlagen erneut zu prüfen.",
  ],
  [
    "de",
    "C1",
    "Die Firma hat beschlossen, den Antrag zurückziehen.",
    "Die Firma hat beschlossen, den Antrag zurückzuziehen.",
  ],
  [
    "de",
    "C2",
    "Ungeachtet dieser erhebliche Einwände hielt der Ausschuss an seiner Entscheidung fest.",
    "Ungeachtet dieser erheblichen Einwände hielt der Ausschuss an seiner Entscheidung fest.",
  ],
  [
    "de",
    "C2",
    "Trotz dieser widersprüchliche Angaben wurde die Studie veröffentlicht.",
    "Trotz dieser widersprüchlichen Angaben wurde die Studie veröffentlicht.",
  ],
  [
    "de",
    "C2",
    "Angesichts dieser gewichtige Einwände mussten die Gutachter den Bericht überarbeiten.",
    "Angesichts dieser gewichtigen Einwände mussten die Gutachter den Bericht überarbeiten.",
  ],
  [
    "de",
    "C2",
    "Die Gesichtspunkte, auf denen sich die Kammer beruft, wurden bereits ausgiebig erörtert.",
    "Die Gesichtspunkte, auf die sich die Kammer beruft, wurden bereits ausgiebig erörtert.",
  ],
  [
    "de",
    "C2",
    "Die Urteile, auf denen sich der Anwalt beruft, sind noch nicht rechtskräftig.",
    "Die Urteile, auf die sich der Anwalt beruft, sind noch nicht rechtskräftig.",
  ],
  [
    "de",
    "C2",
    "Die Daten, auf denen sich die Studie stützt, wurden 2018 erhoben.",
    "Die Daten, auf die sich die Studie stützt, wurden 2018 erhoben.",
  ],
  [
    "de",
    "C2",
    "Die Regelung trägt den besonderen Bedürfnisse kleiner Betriebe kaum Rechnung.",
    "Die Regelung trägt den besonderen Bedürfnissen kleiner Betriebe kaum Rechnung.",
  ],
  [
    "de",
    "C2",
    "Der Ausschuss trägt den zahlreichen Einwände der Anwohner Rechnung.",
    "Der Ausschuss trägt den zahlreichen Einwänden der Anwohner Rechnung.",
  ],
  [
    "de",
    "C2",
    "Es ist fraglich, ob der Schaden vermieden werden hätte können.",
    "Es ist fraglich, ob der Schaden hätte vermieden werden können.",
  ],
  [
    "de",
    "C2",
    "Wir wissen nicht, ob der Fehler entdeckt werden hätte müssen.",
    "Wir wissen nicht, ob der Fehler hätte entdeckt werden müssen.",
  ],
  [
    "de",
    "C2",
    "Es bleibt offen, ob die Unterlagen geprüft werden hätten sollen.",
    "Es bleibt offen, ob die Unterlagen hätten geprüft werden sollen.",
  ],
  [
    "de",
    "C2",
    "Der Entwurf hätte vor seiner Veröffentlichung gründlicher geprüft geworden müssen.",
    "Der Entwurf hätte vor seiner Veröffentlichung gründlicher geprüft werden müssen.",
  ],
  [
    "de",
    "C2",
    "Die Daten hätten rechtzeitig erhoben geworden sollen.",
    "Die Daten hätten rechtzeitig erhoben werden sollen.",
  ],
  [
    "de",
    "C2",
    "Der Schaden hätte vollständig vermieden geworden können.",
    "Der Schaden hätte vollständig vermieden werden können.",
  ],
  [
    "de",
    "C2",
    "Die Tragweite der damals unter Vorbehalt getroffenen Entscheidungen wurden erst Jahre später erkennbar.",
    "Die Tragweite der damals unter Vorbehalt getroffenen Entscheidungen wurde erst Jahre später erkennbar.",
  ],
  [
    "de",
    "C2",
    "Die Bedeutung der neuen Zahlen werden oft unterschätzt.",
    "Die Bedeutung der neuen Zahlen wird oft unterschätzt.",
  ],
  [
    "en",
    "B2",
    "Please tell us when does the earliest ferry leave for the island.",
    "Please tell us when the earliest ferry leaves for the island.",
  ],
  [
    "en",
    "B2",
    "I wonder when does the train arrive at the final station.",
    "I wonder when the train arrives at the final station.",
  ],
  [
    "en",
    "B2",
    "Could you tell me where does the bus stop on Sundays?",
    "Could you tell me where the bus stops on Sundays?",
  ],
  [
    "en",
    "B2",
    "Do you know when did the meeting start yesterday?",
    "Do you know when the meeting started yesterday?",
  ],
  [
    "en",
    "B2",
    "We need to know why did the company cancel the order.",
    "We need to know why the company cancelled the order.",
  ],
  [
    "en",
    "B2",
    "I don't know when do the lessons start in the morning.",
    "I don't know when the lessons start in the morning.",
  ],
  [
    "en",
    "B2",
    "He wasn't able answer the last question, although he had prepared for days.",
    "He wasn't able to answer the last question, although he had prepared for days.",
  ],
  [
    "en",
    "B2",
    "They haven't been able find a cheaper place to stay.",
    "They haven't been able to find a cheaper place to stay.",
  ],
  [
    "en",
    "B2",
    "She isn't able attend the meeting in person.",
    "She isn't able to attend the meeting in person.",
  ],
  [
    "en",
    "B2",
    "Our new colleague was able solve the problem without help.",
    "Our new colleague was able to solve the problem without help.",
  ],
  [
    "en",
    "B2",
    "I have finally been able contact my tutor.",
    "I have finally been able to contact my tutor.",
  ],
  [
    "en",
    "B2",
    "The people who live opposite the old cinema is organising a summer festival.",
    "The people who live opposite the old cinema are organising a summer festival.",
  ],
  [
    "en",
    "B2",
    "The students who live near the library has asked for longer opening hours.",
    "The students who live near the library have asked for longer opening hours.",
  ],
  [
    "en",
    "B2",
    "The people who work at the community centre was pleased with the result.",
    "The people who work at the community centre were pleased with the result.",
  ],
  [
    "en",
    "B2",
    "I have completed my first programming course in 2017 while I was still at school.",
    "I completed my first programming course in 2017 while I was still at school.",
  ],
  [
    "en",
    "B2",
    "She has graduated from the university in 2014.",
    "She graduated from the university in 2014.",
  ],
  [
    "en",
    "B2",
    "I have finished my degree in 2018 and moved abroad in 2019.",
    "I finished my degree in 2018 and moved abroad in 2019.",
  ],
  [
    "en",
    "C1",
    "Only when our funding was withdrawn we realised how fragile the arrangement was.",
    "Only when our funding was withdrawn did we realise how fragile the arrangement was.",
  ],
  [
    "en",
    "C1",
    "Only after the results were published we understood how serious the problem was.",
    "Only after the results were published did we understand how serious the problem was.",
  ],
  [
    "en",
    "C1",
    "Only when the final report was released they discovered the mistake.",
    "Only when the final report was released did they discover the mistake.",
  ],
  [
    "en",
    "C1",
    "Only after the agreement was signed she learned the truth.",
    "Only after the agreement was signed did she learn the truth.",
  ],
  [
    "en",
    "C1",
    "All the local trains had been cancelled, what made the journey extremely difficult.",
    "All the local trains had been cancelled, which made the journey extremely difficult.",
  ],
  [
    "en",
    "C1",
    "The supplier refused to cooperate, what caused a considerable delay.",
    "The supplier refused to cooperate, which caused a considerable delay.",
  ],
  [
    "en",
    "C1",
    "Our request was rejected, what meant that we had to start again.",
    "Our request was rejected, which meant that we had to start again.",
  ],
  [
    "en",
    "C1",
    "It is essential that the final agreement is sign by both organisations.",
    "It is essential that the final agreement is signed by both organisations.",
  ],
  [
    "en",
    "C1",
    "It is vital that every application is review by a trained examiner.",
    "It is vital that every application is reviewed by a trained examiner.",
  ],
  [
    "en",
    "C1",
    "It is important that the information is check by an independent expert.",
    "It is important that the information is checked by an independent expert.",
  ],
  [
    "en",
    "C2",
    "Scarcely had the debate resumed than another procedural objection was raised.",
    "Scarcely had the debate resumed when another procedural objection was raised.",
  ],
  [
    "en",
    "C2",
    "No sooner had the discussions resumed when the chair intervened.",
    "No sooner had the discussions resumed than the chair intervened.",
  ],
  [
    "en",
    "C2",
    "Hardly had the hearing concluded than the lawyers lodged an appeal.",
    "Hardly had the hearing concluded when the lawyers lodged an appeal.",
  ],
  [
    "en",
    "C2",
    "The assumptions on what this line of reasoning rests are problematic in their own right.",
    "The assumptions on which this line of reasoning rests are problematic in their own right.",
  ],
  [
    "en",
    "C2",
    "The premise on what the whole argument depends is highly questionable.",
    "The premise on which the whole argument depends is highly questionable.",
  ],
  [
    "en",
    "C2",
    "The principles on what this framework is based remain controversial.",
    "The principles on which this framework is based remain controversial.",
  ],
  [
    "en",
    "C2",
    "The extent to which small fluctuations affect these estimates remain a matter of considerable debate.",
    "The extent to which small fluctuations affect these estimates remains a matter of considerable debate.",
  ],
  [
    "en",
    "C2",
    "The extent to which such changes influence our findings remain unclear.",
    "The extent to which such changes influence our findings remains unclear.",
  ],
  [
    "en",
    "C2",
    "The extent to which these errors distort the results remain unknown.",
    "The extent to which these errors distort the results remains unknown.",
  ],
  [
    "en",
    "C2",
    "The findings are widely believed to have misinterpreted by the original panel.",
    "The findings are widely believed to have been misinterpreted by the original panel.",
  ],
  [
    "en",
    "C2",
    "The figures are thought to have manipulated by senior officials.",
    "The figures are thought to have been manipulated by senior officials.",
  ],
  [
    "en",
    "C2",
    "The document is reported to have signed by the ambassador.",
    "The document is reported to have been signed by the ambassador.",
  ],
  [
    "de",
    "B2",
    "Wir haben vor zwei Jahren über Frankfurt nach Leipzig gefahren.",
    "Wir sind vor zwei Jahren über Frankfurt nach Leipzig gefahren.",
  ],
  [
    "de",
    "B2",
    "Ich habe gestern mit dem Zug nach Hamburg gefahren.",
    "Ich bin gestern mit dem Zug nach Hamburg gefahren.",
  ],
  [
    "de",
    "B2",
    "Meine Eltern haben letztes Jahr mit dem Bus nach Wien gefahren.",
    "Meine Eltern sind letztes Jahr mit dem Bus nach Wien gefahren.",
  ],
  [
    "de",
    "B2",
    "Meine Schwester und ihr Mann plant eine längere Reise nach Österreich.",
    "Meine Schwester und ihr Mann planen eine längere Reise nach Österreich.",
  ],
  [
    "de",
    "B2",
    "Mein Bruder und seine Frau lebt seit drei Jahren in Berlin.",
    "Mein Bruder und seine Frau leben seit drei Jahren in Berlin.",
  ],
  [
    "de",
    "B2",
    "Mein Vater und meine Mutter wohnt in einem ruhigen Viertel.",
    "Mein Vater und meine Mutter wohnen in einem ruhigen Viertel.",
  ],
  [
    "en",
    "B2",
    "They weren't able finish their work until after midnight.",
    "They weren't able to finish their work until after midnight.",
  ],
] as const) {
  test([language, level, "transfer", response].join(" "), () => {
    const report = review(language, response);
    expect(report.correction).toBe(reference);
    expect(report.points.length).toBeGreaterThan(0);
    for (const point of report.points) {
      expect(point.original.trim()).toBeTruthy();
      expect(point.corrected.trim()).toBeTruthy();
      expect(point.explanation).toMatch(/\p{Script=Arabic}/u);
    }
    expect(report.nextExercise).toBeTruthy();
    const after = review(language, reference);
    expect(after.correction).toBeNull();
    expect(after.points).toHaveLength(0);
    expect(after.draftHint).toBeUndefined();
  });
}

// Valid uses of homographs, passive verbs, coordinated subjects, mixed
// conditionals and separable infinitives must survive without unsolicited help.
for (const [language, level, response] of [
  // The imperatives buch and film must not enter the singular noun table.
  ["de", "B2", "Das Hotel? Das buch bitte für Montag."],
  ["de", "B2", "Den Rückflug? Den buch am besten gleich."],
  ["de", "B2", "Den Film? Den film bitte morgen."],
  ["de", "B2", "Das Buch liegt auf dem Tisch."],
  // Stress upper limits, temporal phrases and similar-looking valid words.
  // Correct comparisons must never be treated as training targets.
  [
    "en",
    "C1",
    "The deification of national heroes can obscure their political failures.",
  ],
  [
    "en",
    "C1",
    "The historian traced the deification of the ruler to an earlier tradition.",
  ],
  ["en", "C1", "The dictionary distinguishes deification from edification."],
  [
    "en",
    "C1",
    "She moved laterally across the stage before turning towards the audience.",
  ],
  ["en", "C1", "The two plates slide laterally along the fault."],
  ["en", "C1", "The patient was diagnosed with miliary tuberculosis."],
  ["en", "C1", "The garden has a slatted wooden fence."],
  ["en", "C1", "They repaired the slatted roof first."],
  ["en", "C1", "Have it show the date and time in the local language."],
  ["en", "C1", "Have it display the final results after the vote ends."],
  ["en", "C1", "Have it tested by a specialist before you sign the contract."],
  ["en", "C1", "Have it sent directly to your office."],
  ["en", "C1", "Have her send me the entire report tomorrow."],
  ["en", "C1", "Have him check the figures before the meeting."],
  ["en", "C1", "Have it ready by noon."],
  ["en", "C1", "Have the team prepare an alternative proposal."],
  ["en", "C1", "Have I overlooked any important objections?"],
  ["en", "C1", "Have you ever considered what might happen next?"],
  ["en", "C1", "Please do not tell anyone Tom and I were here."],
  ["en", "C1", "She told me that my brother and I were mistaken."],
  ["en", "C1", "The officials knew that Tom and I were right."],
  ["en", "C1", "I can't tell whether Anna and I were at the same event."],
  ["en", "C1", "I was hoping that you and I were still on good terms."],
  ["en", "C1", "My colleague and I were both present at the meeting."],
  ["en", "C1", "I wonder if my sister and I were too young to notice."],
  ["en", "C1", "Neither my parents nor I was available to help."],
  ["en", "C1", "What I have seen so far has been disappointing."],
  [
    "en",
    "C1",
    "The software is expected to have been installed by an engineer.",
  ],
  [
    "en",
    "C1",
    "Had the agency approved the request, we might have received an answer.",
  ],
  ["en", "C1", "If he had leave that morning, he would have gone with us."],
  [
    "en",
    "C1",
    "The archaeologists worked point by point to separate the fragments.",
  ],
  ["en", "C1", "This fee covers the cost of swimming lessons."],
  ["en", "C1", "They could not afford driving lessons at the time."],
  ["de", "C1", "Ich warte hier, bis der Arzt kommt."],
  ["de", "C1", "Ich bleibe so lange, bis der Bus kommt."],
  ["de", "C1", "Wir warten, bis der Zug kommt."],
  ["de", "C1", "Ich kann erst gehen, wenn der Arzt kommt."],
  ["de", "C1", "Er bleibt hier, bis die Hilfe kommt."],
  ["de", "C1", "Das sind nächstes Jahr hundert Wohnungen mehr."],
  [
    "de",
    "C1",
    "Nach den neuesten Prognosen sind das nächstes Jahr fast zwanzig Prozent.",
  ],
  ["de", "C1", "Das kostet nächstes Jahr deutlich mehr."],
  [
    "de",
    "C1",
    "Wenn es so weitergeht, sind das nächstes Jahr hundert neue Wohnungen.",
  ],
  ["de", "C1", "Das Angebot gilt für bis zu fünf Computer."],
  ["de", "C1", "Wir haben Lizenzen für bis zu zehn Computer gekauft."],
  ["de", "C1", "Die Lizenz gilt für bis zu 5 Computer."],
  ["de", "C1", "Es ist weniger als eine Woche her, seit ich angefangen habe."],
  [
    "de",
    "C1",
    "Weniger als eine Woche, nachdem ich angefangen habe, kam die erste Anfrage.",
  ],
  ["de", "C1", "Ich habe damit aufgehört, nachdem ich damit angefangen habe."],
  ["de", "C1", "Ich bin optimistisch, weil ich mit dem Kurs angefangen habe."],
  ["de", "C1", "Ich bin der Meinung, dass wir zu spät angefangen haben."],
  [
    "de",
    "C1",
    "Ich bin nach Hause gegangen, nachdem ich die Prüfung bestanden habe.",
  ],
  ["de", "C1", "Ich bin froh, dass ich mit der Arbeit angefangen habe."],
  ["de", "C1", "Dies sind die Artikel, die im Januar verkauft wurden."],
  ["de", "C1", "Das sind die Häuser, die auch verkauft wurden."],
  [
    "de",
    "C1",
    "Die Ware ist für die Läden bestimmt, die gestern eröffnet wurden.",
  ],
  ["de", "C1", "Ich helfe bei der Arbeit mit, das habe ich dir versprochen."],
  [
    "de",
    "C1",
    "Ich habe dir gesagt, dass der Mann, der gestern hier war, heute später kommt.",
  ],
  ["de", "C1", "Sie ist eine der wenigen Frauen, die gestern befragt wurden."],
  [
    "de",
    "C1",
    "Die Fahrzeuge, die letztes Jahr verkauft wurden, sind gebraucht.",
  ],
  ["de", "C1", "Sie haben schon angefangen, als wir angekommen sind."],
  ["de", "C1", "Ich bin früher angekommen und habe sofort angefangen."],
  ["de", "C1", "Die Regeln sollen die Interessen der Anwohner schützen."],
  [
    "de",
    "C1",
    "Bis zu fünf Computer können gleichzeitig auf die Daten zugreifen.",
  ],
  ["de", "C1", "Bis zu zehn Computer lassen sich über das Kabel verbinden."],
  ["de", "C1", "Wir benötigen bis zu zwanzig Computer."],
  ["de", "C1", "Die Veranstaltung dauert bis zu drei Tage."],
  ["de", "C1", "Die Reparatur kann bis zu sechs Monate dauern."],
  ["de", "C1", "Die Kinder bleiben bis zu zwei Wochen in der Klinik."],
  ["de", "C1", "Das Verfahren dauert in manchen Fällen bis zu vier Jahre."],
  ["de", "C1", "Wir suchen bis zu zehn Mitarbeiter für den neuen Standort."],
  ["de", "C1", "Die Stadt kann bis zu zwei neue Krankenhäuser eröffnen."],
  ["de", "C1", "Die Firma will bis zu drei neue Standorte einrichten."],
  ["de", "C1", "In diesem Raum arbeiten bis zu zwanzig Mitarbeiter."],
  ["de", "C1", "Für bis zu drei Tage bleibt das Museum geschlossen."],
  ["de", "C1", "Ich möchte drei Fahrkarten für bis zu zwei Tage kaufen."],
  ["de", "C1", "Das Angebot gilt für bis zu zehn Schüler."],
  ["de", "C1", "Der Preis gilt für bis zu fünf Gäste."],
  ["de", "C1", "Die Gebühr gilt für bis zu vier Kinder."],
  ["de", "C1", "Das gilt auch für bis zu drei zusätzliche Anträge."],
  ["de", "C1", "Der Betrieb verleiht Geräte für bis zu zwei Monate."],
  ["de", "C1", "Die Stadt vermietet die Halle für bis zu drei Jahre."],
  ["de", "C1", "Das Programm läuft auf bis zu fünf Computern gleichzeitig."],
  ["de", "C1", "Man kann aus bis zu zehn Büchern auswählen."],
  ["de", "C1", "Der Kurs findet mit bis zu zwölf Schülern statt."],
  ["de", "C1", "Es kam zu Verspätungen von bis zu fünf Tagen."],
  ["de", "C1", "Ich ging bis zu den drei Häusern am Fluss."],
  ["de", "C1", "Die Mitarbeiter arbeiten mit bis zu drei Computern."],
  ["de", "C1", "Der Kurs richtet sich an bis zu zehn Teilnehmer."],
  ["de", "C1", "Die Firma beschäftigt bis zu fünf Berater."],
  ["de", "C1", "Wir bieten bis zu drei Zimmer für größere Familien an."],
  ["de", "C1", "Der Eintritt ist für bis zu sechs Kinder kostenlos."],
  ["de", "C1", "Er kann bis zu zehn Bücher tragen."],
  ["de", "C1", "Es gibt bis zu fünf Termine pro Person."],
  ["de", "C1", "Vor bis zu zwei Jahren war das noch anders."],
  ["de", "C1", "Wir machen das nächstes Jahr gemeinsam."],
  ["de", "C1", "Wird das nächstes Jahr wirklich anders sein?"],
  ["de", "C1", "Sie plant das nächstes Jahr erneut."],
  ["de", "C1", "Wir haben das letztes Jahr schon besprochen."],
  ["de", "C1", "Ich möchte das nächstes Wochenende erledigen."],
  ["de", "C1", "Ich habe das letztes Wochenende ausprobiert."],
  ["de", "C1", "Wir werden das nächstes Jahr zusammen prüfen."],
  ["de", "C1", "Ich plane das nächste Jahr im Voraus."],
  ["de", "C1", "Ich habe das letzte Jahr in Wien verbracht."],
  ["de", "C1", "Ich freue mich auf das nächste Jahr."],
  ["de", "C1", "Wie viele Termine sind das jedes Jahr?"],
  ["de", "C1", "Insgesamt waren das letztes Jahr schon sechzig Termine."],
  ["de", "C1", "Die Behörden haben das vergangenes Jahr bestätigt."],
  ["de", "C1", "Wir verschieben das auf nächstes Jahr."],
  ["de", "C1", "Für das nächste Jahr sind drei Änderungen vorgesehen."],
  ["de", "C1", "Wäre das nächstes Jahr möglich?"],
  ["de", "C1", "Er sagt, dass das nächstes Jahr wichtig wird."],
  ["de", "C1", "Ich würde das dieses Jahr noch abschließen."],
  [
    "de",
    "C1",
    "Wenn das letztes Jahr funktioniert hat, sollte es wieder möglich sein.",
  ],
  ["de", "C1", "So wird das nächstes Wochenende nichts."],
  ["de", "C1", "Die Stadt will das nächstes Mal früher ankündigen."],
  ["de", "C1", "Wir sollten das nächstes Mal besser planen."],
  ["de", "C1", "Wie viele Fälle waren das letztes Quartal?"],
  ["de", "C1", "Wir hatten das letztes Mal anders geplant."],
  ["de", "C1", "Wir kaufen das nächste Mal zwei Karten."],
  ["de", "C1", "Es ist das erste Mal, dass ich das sehe."],
  ["de", "C1", "Wir hatten das erste Mal Glück."],
  [
    "de",
    "C1",
    "Hätte ich das vergangenes Jahr gewusst, hätte ich anders gehandelt.",
  ],
  [
    "en",
    "C1",
    "I am not sure whether my colleague and I were both expected to attend.",
  ],
  ["en", "C1", "Have it show events in the order in which they occurred."],
  ["en", "C1", "Have it show events for the next seven days."],
  ["en", "C1", "Have it check whether the device has been updated."],
  ["en", "C1", "Please have it display the final figures before the vote."],
  [
    "en",
    "C1",
    "Why do you think it is useful to study the deification of rulers?",
  ],
  ["en", "C1", "The team observed that the particles were moving laterally."],
  ["en", "C1", "The roof was supported by a slatted frame."],
  ["en", "C1", "What I thought I had lost turned out to be in my bag."],
  ["en", "C1", "The officer knew that Tom and I were here."],
  ["de", "B2", "Das nächstes Jahr zu ändern, wird schwierig."],
  ["de", "B2", "Bis zu vier neue Filme laufen am Wochenende im Kino."],
  ["de", "B2", "Die Schule stellt bis zu fünf Bücher zur Verfügung."],
  ["de", "B2", "Für das nächste Jahr haben wir schon konkrete Pläne."],
  ["de", "B2", "Wir arbeiten mit zwei Filmen und drei Büchern."],
  ["de", "B2", "Der Bericht verweist auf das letzte Jahr."],
  ["de", "B2", "Für bis zu drei neue Bücher ist das Budget noch ausreichend."],
  ["de", "B2", "Kinder unter zwölf Jahren dürfen bis zu zwei Filme ausleihen."],
  ["de", "B2", "Wir arbeiten mit bis zu fünf Computern."],
  ["de", "B2", "Sie können aus bis zu zehn Büchern auswählen."],
  ["de", "B2", "Die Lieferung hat eine Verspätung von bis zu fünf Tagen."],
  ["de", "B2", "Mit zwei Computern geht es schneller."],
  ["de", "B2", "Die Planung für das nächste Jahr beginnt bald."],
  ["de", "B2", "Das nächste Jahr wird sicher besser."],
  ["de", "B2", "Wir fahren zu den kleinen Häusern im Wald."],
  ["de", "B2", "Wir wählen aus bis zu drei Angeboten."],
  ["de", "B2", "Wir lernen mit fünf Büchern."],
  ["de", "B2", "Der Kurs begann mit zwei Filmen."],
  ["de", "B2", "Mit drei neuen Computern klappt es besser."],
  // Protect valid direct questions, noun phrases and modal groups.
  [
    "en",
    "B2",
    "Our neighbours insisted that we stayed in the cottage despite the weather.",
  ],
  [
    "en",
    "B2",
    "We would have missed the last train if the driver had not warned us in time.",
  ],
  [
    "en",
    "B2",
    "The minutes of last month's meeting have finally been circulated to all the tenants.",
  ],
  [
    "en",
    "B2",
    "She asked me how much the workshop cost when I first attended it.",
  ],
  [
    "en",
    "B2",
    "I cannot afford to take unpaid leave while the children are still at school.",
  ],
  [
    "en",
    "B2",
    "The new tenant, who has just moved here from Bristol, works at a nearby clinic.",
  ],
  [
    "en",
    "C1",
    "Not until we reached the border did we realise that the documents had expired.",
  ],
  [
    "en",
    "C1",
    "The more funding the local orchestra receives, the more concerts it can give free of charge.",
  ],
  [
    "en",
    "C1",
    "The sudden closure of the two branches was a setback for the entire region.",
  ],
  [
    "en",
    "C1",
    "After having examined the records twice, the auditors discovered an unexplained payment.",
  ],
  [
    "en",
    "C1",
    "The new software is expected to have been installed by the technical support team before the end of May.",
  ],
  [
    "en",
    "C1",
    "Had I been made aware of the risks, I would never have given my consent.",
  ],
  [
    "en",
    "C2",
    "Few of the objections raised at the hearing appear to have been addressed in the revised draft.",
  ],
  [
    "en",
    "C2",
    "Scarcely had the panel begun its deliberations when a second witness came forward.",
  ],
  [
    "en",
    "C2",
    "The extent to which the findings can be replicated remains a matter of conjecture.",
  ],
  [
    "en",
    "C2",
    "The discrepancy cannot be explained away merely by pointing to minor differences in methodology.",
  ],
  [
    "en",
    "C2",
    "If it had not been for two independent sources, the account would have gone unchallenged.",
  ],
  [
    "en",
    "C2",
    "Under no circumstances may the names of those involved be disclosed to the press.",
  ],
  ["de", "B2", "Die Kollegin hat mich gefragt, ob ich ihr morgen helfen kann."],
  [
    "de",
    "B2",
    "Bevor ich die Wohnung besichtigen konnte, musste ich einen Termin vereinbaren.",
  ],
  [
    "de",
    "B2",
    "Wir haben uns bei unserem Nachbarn für die Unterstützung bedankt.",
  ],
  [
    "de",
    "B2",
    "Die Schule bietet einen Kurs an, den ich auch neben der Arbeit besuchen kann.",
  ],
  ["de", "B2", "Ich fahre mit dem Rad zur Arbeit, um morgens Zeit zu sparen."],
  [
    "de",
    "B2",
    "Auf dem Heimweg bin ich zufällig einer früheren Mitschülerin begegnet.",
  ],
  [
    "de",
    "C1",
    "Wenn die Stadt rechtzeitig reagiert hätte, hätten viele Schäden vermieden werden können.",
  ],
  [
    "de",
    "C1",
    "Die Bedeutung der beiden Zusagen wurde in der Sitzung mehrfach hervorgehoben.",
  ],
  [
    "de",
    "C1",
    "Trotz der zahlreichen Rückfragen hielt der Verlag an seiner Entscheidung fest.",
  ],
  [
    "de",
    "C1",
    "Dem Bericht zufolge sei die Brücke bereits im Frühjahr gesperrt worden.",
  ],
  [
    "de",
    "C1",
    "Wir sind überzeugt, dass der Einspruch noch einmal geprüft werden sollte.",
  ],
  [
    "de",
    "C1",
    "Der Verband hat angekündigt, die fehlenden Unterlagen bis Ende April nachzureichen.",
  ],
  [
    "de",
    "C2",
    "Die Frage, inwieweit die Befunde verallgemeinert werden können, bleibt ungeklärt.",
  ],
  [
    "de",
    "C2",
    "Die Annahme, auf die sich die gesamte Argumentation stützt, ist wenig überzeugend.",
  ],
  [
    "de",
    "C2",
    "Die Empfehlungen werden den unterschiedlichen Bedürfnissen der betroffenen Gemeinden kaum gerecht.",
  ],
  [
    "de",
    "C2",
    "Es ist unbestritten, dass die Frist unter diesen Umständen hätte eingehalten werden können.",
  ],
  [
    "de",
    "C2",
    "Es bedarf eines sorgfältigen Vergleichs der Quellen, um diese Behauptung zu überprüfen.",
  ],
  [
    "de",
    "C2",
    "Nicht zuletzt angesichts der Widersprüche erscheint eine erneute Anhörung unumgänglich.",
  ],
  ["en", "B2", "Despite all the delays, the timetable remains unchanged."],
  ["en", "B2", "The concert went ahead despite the heavy rain."],
  [
    "en",
    "B2",
    "If the staff had not informed them, they would have waited outside.",
  ],
  [
    "en",
    "C1",
    "The outcome might have been different if we had consulted an expert first.",
  ],
  [
    "en",
    "C1",
    "The records of the last session have been released to the public.",
  ],
  [
    "en",
    "C1",
    "The unexpected loss of several clients was a blow to our company.",
  ],
  ["en", "B2", "Do you know how much the ticket costs?"],
  ["en", "B2", "We wondered how much the lessons cost now."],
  ["en", "C1", "She wanted to find out how much the repairs cost."],
  ["en", "B2", "We can't afford to lose another week waiting for an answer."],
  ["en", "C1", "They could not afford to pay the entire bill at once."],
  [
    "en",
    "B2",
    "My older sister, who has just moved to Hamburg, has two children.",
  ],
  ["en", "C1", "The new tenant, who has just moved in, is studying medicine."],
  [
    "en",
    "C1",
    "Not until I read the letter did I understand why she had left.",
  ],
  [
    "en",
    "C1",
    "Only when they arrived at the station did they notice the delay.",
  ],
  ["en", "C1", "The more time we have, the more people we can help."],
  ["en", "C1", "The less money they spend, the fewer jobs they can create."],
  [
    "en",
    "C1",
    "After having reviewed the data, the committee requested more information.",
  ],
  [
    "en",
    "C1",
    "The new system is reported to have been installed by our engineers.",
  ],
  [
    "en",
    "C2",
    "The documents were believed to have been forged by an external consultant.",
  ],
  [
    "en",
    "C2",
    "Several of the proposals seem to have been rejected without explanation.",
  ],
  ["en", "C2", "Hardly had we arrived when the alarm went off."],
  ["en", "C2", "Barely had the negotiations started when the strike began."],
  [
    "en",
    "C2",
    "The extent to which the results may be generalised remains unclear.",
  ],
  [
    "en",
    "C2",
    "It is not enough to defend the policy by referring to a previous decision.",
  ],
  ["en", "C1", "We can limit the damage by warning the public immediately."],
  [
    "en",
    "C2",
    "If it had not been for the archive, the trail would have ended there.",
  ],
  [
    "en",
    "C2",
    "On no account should the details of the investigation be shared with outsiders.",
  ],
  ["en", "C1", "At no point were the results of the analysis made public."],
  ["de", "B2", "Wir mussten einen neuen Vertrag unterschreiben."],
  ["de", "B2", "Nach der Besichtigung musste er die Rechnung bezahlen."],
  [
    "de",
    "B2",
    "Sie hat sich bei ihrem Nachbarn für die Verspätung entschuldigt.",
  ],
  ["de", "B2", "Wir haben mit meinem Kollegen über die Pläne gesprochen."],
  ["de", "B2", "Das ist der Film, den ich morgen sehen möchte."],
  [
    "de",
    "C1",
    "Wir benötigen einen Bericht, den wir spätestens morgen einreichen müssen.",
  ],
  ["de", "B2", "Ich fahre früher los, um abends den Zug nicht zu verpassen."],
  ["de", "B2", "Sie kommt nach Hause, um am Nachmittag ihre Kinder abzuholen."],
  ["de", "B2", "Gestern bin ich meinem früheren Lehrer begegnet."],
  ["de", "C1", "In der Stadt sind wir einem alten Bekannten begegnet."],
  ["de", "C1", "Mit seiner Hilfe hätte der Fehler vermieden werden können."],
  [
    "de",
    "C2",
    "Ohne rechtzeitige Warnung hätten die Bewohner nicht informiert werden können.",
  ],
  [
    "de",
    "C1",
    "Die Tragweite der jüngsten Beschlüsse wurde gestern im Parlament unterschätzt.",
  ],
  [
    "de",
    "C1",
    "Wegen der wiederholten Nachfragen musste die Frist verlängert werden.",
  ],
  ["de", "C1", "Ich glaube, dass der Vorschlag noch diskutiert werden muss."],
  [
    "de",
    "C1",
    "Es ist unklar, ob die Ergebnisse schon veröffentlicht werden können.",
  ],
  ["de", "B2", "Er hat beschlossen, den Termin abzusagen."],
  ["de", "C1", "Die Redaktion versprach, die Quellen anzugeben."],
  [
    "de",
    "C2",
    "Die Frage, ob diese Methode tatsächlich funktioniert, bleibt offen.",
  ],
  [
    "de",
    "C2",
    "Die Studie, auf die sich der Artikel bezieht, ist noch nicht veröffentlicht.",
  ],
  ["de", "C2", "Die Quelle, auf die sich die Autorin beruft, ist zuverlässig."],
  ["de", "C2", "Dieser Entwurf wird den Wünschen der Anwohner nicht gerecht."],
  [
    "de",
    "C2",
    "Niemand weiß, ob die Probleme früher hätten gelöst werden müssen.",
  ],
  ["de", "C1", "Es bedarf eines klaren Plans, um die Ziele zu erreichen."],
  ["de", "C2", "Die Entscheidung bedarf einer ausführlichen Begründung."],
  [
    "de",
    "C2",
    "Angesichts der Verzögerungen ist eine Überprüfung dringend erforderlich.",
  ],
  ["de", "C2", "Trotz der Bedenken bleibt ein Kompromiss möglich."],
  ["en", "C1", "We continued in spite of the warning from the organisers."],
  ["en", "C1", "Despite the forecast, they held the festival in the open air."],
  [
    "en",
    "C1",
    "He acted in despite of the custom, according to the old chronicle.",
  ],
  ["en", "C1", "They agreed despite having read the report."],
  [
    "en",
    "C1",
    "She asked me how much the tickets had cost when I bought them.",
  ],
  ["en", "C1", "How much did the workshop cost last year?"],
  ["en", "C1", "She asked me, “How much did the workshop cost?”"],
  [
    "en",
    "C1",
    "She asked me how much time did matter to the other participants.",
  ],
  ["en", "C1", "Do you know how much longer the workshop will last?"],
  ["en", "C1", "Would you tell me how much the course does cost, then?"],
  ["en", "C1", "The minutes of the meeting have yet to be approved."],
  ["en", "C1", "The number of minutes in an hour has never changed."],
  [
    "en",
    "C1",
    "The terms of the agreement and the delivery schedule have been revised.",
  ],
  ["en", "C1", "The closure of the mine and the loss of jobs were a shock."],
  [
    "en",
    "C1",
    "The closure of the two branches we visited was announced yesterday.",
  ],
  [
    "en",
    "C1",
    "The effects of the closure of both factories were felt immediately.",
  ],
  ["en", "C1", "The arrival of several letters yesterday was a surprise."],
  ["en", "C1", "We had help from an independent adviser."],
  ["en", "C1", "I had my lawyer warn the company in writing."],
  ["en", "C1", "If we had time to warn them, we would do so."],
  ["en", "C1", "The manager had HR warn us about the deadline."],
  ["en", "C1", "I couldn't afford driving lessons at the time."],
  ["en", "C1", "She could not afford swimming lessons for both children."],
  ["en", "C1", "We cannot afford housing in this part of the city."],
  [
    "en",
    "C1",
    "The branch, which has just moved here from Liverpool, employs forty people.",
  ],
  [
    "en",
    "C1",
    "The new tenant, which is a limited company, pays rent every month.",
  ],
  ["en", "C1", "The family, which has lived here for many years, owns a farm."],
  ["en", "C1", "She became the first person to leave, which surprised us."],
  [
    "en",
    "C1",
    "Not until we reached the border did we realise what had happened.",
  ],
  ["en", "C1", "She did not say a word until we reached the border."],
  [
    "en",
    "C1",
    "It was not until we reached the border that we realised our mistake.",
  ],
  ["en", "C1", "Only the new tenant understood why we had to wait."],
  ["en", "C1", "The more I learn, the less certain I become."],
  ["en", "C1", "The more you listen, the more you understand."],
  ["en", "C1", "I asked for more time, more money and more advice."],
  [
    "en",
    "C1",
    "After the panel had examined the records, the hearing resumed.",
  ],
  ["en", "C1", "After having examined the evidence, we changed our minds."],
  [
    "en",
    "C1",
    "After the last person had left, I examined the documents again.",
  ],
  ["en", "C1", "The software appears to have installed itself automatically."],
  ["en", "C1", "The new system is reported to have failed by noon."],
  [
    "en",
    "C1",
    "The new software is expected to have been installed by Friday.",
  ],
  ["en", "C1", "The objections appear to have been taken seriously."],
  ["en", "C1", "The actors appear having been dressed for the second scene."],
  [
    "en",
    "C1",
    "The students had scarcely begun speaking when the chairs collapsed.",
  ],
  ["en", "C1", "Scarcely a day had passed without a complaint."],
  ["en", "C1", "Hardly anyone had expected a second vote."],
  ["en", "C1", "Scarcely had we settled in when the telephone rang."],
  [
    "en",
    "C1",
    "The extent to which the findings may be replicated and the implications remain unclear.",
  ],
  ["en", "C1", "She replied point by point to a series of objections."],
  ["en", "C1", "The route was marked point by point to guide the team."],
  ["en", "C1", "Work through the text line by line to check each example."],
  ["en", "C1", "We could reduce the risk by warning the public."],
  [
    "en",
    "C1",
    "If it were not for the archive, we would know nothing of the case.",
  ],
  [
    "en",
    "C1",
    "Had it not been for the neighbours, we would have lost everything.",
  ],
  [
    "en",
    "C1",
    "Under no circumstances may the names of those involved be disclosed.",
  ],
  ["en", "C1", "The names of those involved may be kept private."],
  ["en", "C1", "At no point in the investigation were the documents lost."],
  ["en", "C1", "On no account should the details be published."],
  ["de", "C1", "Sie musste den Termin bereits vereinbart haben."],
  ["de", "C1", "Die Rechnung musste spätestens gestern bezahlt werden."],
  ["de", "C1", "Nach der Besichtigung musste er die Rechnung bezahlt haben."],
  ["de", "C1", "Die Rechnung musste bezahlt sein, bevor er gehen durfte."],
  ["de", "C1", "Ich habe mich bei unseren Nachbarn für die Hilfe bedankt."],
  ["de", "C1", "Sie hat bei ihrem Nachbarn ein Fahrrad ausgeliehen."],
  ["de", "C1", "Wir haben mit meinen Kollegen über die Pläne gesprochen."],
  ["de", "C1", "Wir haben mit ihrem Kollegen gestern telefoniert."],
  ["de", "C1", "Das ist der Film, der gestern gezeigt wurde."],
  ["de", "C1", "Er kennt den Kurs, der am Montag anfängt."],
  ["de", "C1", "Das ist der Film, dessen Ende ich nicht verstanden habe."],
  ["de", "C1", "Sie zeigt uns die Fotos, die wir morgen sehen möchten."],
  ["de", "C1", "Die Schule bietet einen Kurs an, an dem ich teilnehmen kann."],
  ["de", "C1", "Wir sprechen darüber, wie wir morgens Zeit sparen können."],
  ["de", "C1", "Sie bittet uns um mehr Zeit für die Vorbereitung."],
  [
    "de",
    "C1",
    "Wir fahren früher los, um am Nachmittag die Kinder abholen zu können.",
  ],
  [
    "de",
    "C1",
    "Sie hat entschieden, am Nachmittag die Kinder selbst abzuholen.",
  ],
  ["de", "C1", "Der Bus fährt vorsichtig, um Kinder nicht zu gefährden."],
  ["de", "C1", "Auf dem Heimweg hatte ich eine ungewöhnliche Begegnung."],
  ["de", "C1", "Ich habe gehört, dass sie ihm gestern begegnet ist."],
  ["de", "C1", "Ich habe meinem früheren Lehrer begegnen wollen."],
  ["de", "C1", "Seitdem sind wir einander nicht mehr begegnet."],
  ["de", "C1", "Die Schäden wären bei besserer Planung vermieden worden."],
  ["de", "C1", "Die Schäden hätten vermieden werden können."],
  [
    "de",
    "C1",
    "Es wäre besser, wenn der Fehler hätte vermieden werden können.",
  ],
  ["de", "C1", "Der Fehler wäre ohne seine Hilfe nicht erkannt worden."],
  ["de", "C1", "Der Bericht hätte schon gestern veröffentlicht werden sollen."],
  [
    "de",
    "C1",
    "Die Bedeutung und die Reichweite der Beschlüsse wurden diskutiert.",
  ],
  ["de", "C1", "Die Zusagen der Verwaltung wurden mehrfach hervorgehoben."],
  [
    "de",
    "C1",
    "Die Zusagen, deren Bedeutung hervorgehoben wurde, gelten noch.",
  ],
  ["de", "C1", "Trotz zahlreicher Rückfragen blieb sie ruhig."],
  ["de", "C1", "Die zahlreichen Rückfragen wurden schriftlich beantwortet."],
  ["de", "C1", "Wegen der Verzögerung mussten wir den Termin verschieben."],
  [
    "de",
    "C1",
    "Er ist überzeugt, dass der Vorschlag geprüft worden sein muss.",
  ],
  ["de", "C1", "Die Ergebnisse können noch heute veröffentlicht werden."],
  [
    "de",
    "C1",
    "Ich bin sicher, dass der Einspruch noch einmal geprüft werden sollte.",
  ],
  [
    "de",
    "C1",
    "Sie versprach, die Unterlagen nachzureichen und die Gebühr zu bezahlen.",
  ],
  ["de", "C1", "Die Redaktion hat beschlossen, die Quelle anzugeben."],
  ["de", "C1", "Er hat versprochen, die Dokumente nachreichen zu lassen."],
  ["de", "C1", "Es besteht kein Grund, den Termin abzusagen."],
  ["de", "C1", "Die Fragen, die wir besprochen haben, bleiben offen."],
  ["de", "C1", "Die Frage, ob sie bleiben wollen, ist noch offen."],
  [
    "de",
    "C1",
    "Die Frage, ob sie bleiben, und die Frage, wer sie vertritt, bleiben offen.",
  ],
  ["de", "C1", "Die Daten, auf denen die Berechnung beruht, sind vertraulich."],
  ["de", "C1", "Die Annahme, auf der sein Modell basiert, ist umstritten."],
  [
    "de",
    "C1",
    "Die Studie, auf der das Verfahren beruht, ist schwierig zu lesen.",
  ],
  ["de", "C1", "Die Bank, auf der sich der Mann ausruht, ist aus Holz."],
  [
    "de",
    "C1",
    "Der Artikel, auf den sich unsere Analyse stützt, ist schon älter.",
  ],
  ["de", "C1", "Das Angebot wird den Bedürfnissen der Eltern gerecht."],
  ["de", "C1", "Sie werden die Bedürfnisse der Anwohner berücksichtigen."],
  ["de", "C1", "Das System wird den Anforderungen der Schule nicht gerecht."],
  ["de", "C1", "Der Entwurf wird den Interessen der Anwohner gerecht."],
  ["de", "C1", "Die Frage ist, ob der Termin hätte eingehalten werden können."],
  [
    "de",
    "C1",
    "Die Frist hätte eingehalten werden können, wenn der Antrag früher eingegangen wäre.",
  ],
  ["de", "C1", "Es gibt einen klaren Plan für die Umsetzung."],
  ["de", "C1", "Der Bedarf an einer weiteren Prüfung ist gering."],
  ["de", "C1", "Das Projekt erfordert einen gründlichen Vergleich der Daten."],
  ["de", "C1", "Die Sache bedarf einer eingehenden Prüfung."],
  [
    "de",
    "C1",
    "Angesichts der Verzögerungen ist eine neue Prüfung erforderlich.",
  ],
  [
    "de",
    "C1",
    "Sie räumte ein, dass angesichts der Bedenken ein Kompromiss möglich bleibt.",
  ],
  [
    "de",
    "C1",
    "Trotz der Bedenken und der ungeklärten Fragen ist ein Kompromiss möglich.",
  ],
  ["en", "B2", "If she had agreed, we could arrange the meeting now."],
  [
    "en",
    "B2",
    "If she had agreed, we could have arranged the meeting a week ago.",
  ],
  ["en", "B2", "I wouldn't have left if I had known you were coming."],
  ["en", "B2", "If we had more time, we would read the report again."],
  ["en", "B2", "If we had a second workshop, we could saw the timber indoors."],
  [
    "en",
    "B2",
    "If we had a larger classroom, the children could felt their own wool.",
  ],
  ["en", "B2", "If we had enough funding, we might found a second charity."],
  [
    "en",
    "B2",
    "If our parents had stayed abroad, we might never have understood their decision.",
  ],
  [
    "en",
    "B2",
    "If we had closed earlier, we might have been able to return the money.",
  ],
  [
    "en",
    "C1",
    "Had we left the door open, it could have been too cold to work.",
  ],
  [
    "en",
    "C1",
    "If there had been more volunteers, we could have sent someone else.",
  ],
  [
    "en",
    "C1",
    "Had the new assistant approved the request, we could now offer a later start.",
  ],
  [
    "en",
    "C1",
    "If we had a workshop at home, we could saw and sand the boards ourselves.",
  ],
  [
    "en",
    "C1",
    "If you had a larger budget, the students might found a new research centre.",
  ],
  ["en", "C1", "They might have seen the light before the alarm went off."],
  ["en", "C1", "We should have arranged an earlier appointment."],
  ["en", "C1", "If you had a spare copy, could I read it?"],
  [
    "en",
    "C2",
    "They could hardly have reached a different conclusion had the files been complete.",
  ],
  [
    "en",
    "C2",
    "If we had the resources, we would found an independent institute.",
  ],
  [
    "en",
    "C2",
    "I wonder if they had sufficient support to overturn the verdict.",
  ],
  [
    "en",
    "C2",
    "Had they taken action sooner, the works would have cost a good deal less.",
  ],
  [
    "en",
    "C2",
    "Had the engineers anticipated this, they would have put an escape route in place.",
  ],
  ["en", "C2", "Were it not for your offer, I would have left last week."],
  [
    "en",
    "C2",
    "The agreement would have been signed if the terms had been clearer.",
  ],
  ["de", "B2", "Die Tür ist mit den Jahren immer schwerer geworden."],
  [
    "de",
    "B2",
    "Die Leute sind älter geworden, aber ihre Ansichten haben sich kaum geändert.",
  ],
  ["de", "B2", "Die Tür war gestern schon geschlossen, als wir ankamen."],
  ["de", "B2", "Die Tür ist inzwischen geschlossen worden."],
  ["de", "B2", "Mein Bruder ist in letzter Zeit sehr verschlossen geworden."],
  ["de", "B2", "Meine Tante ist für ihre Arbeit bekannt geworden."],
  ["de", "B2", "Das ist der Brief, der gestern geschickt wurde."],
  ["de", "B2", "Das ist die Kollegin, die gestern angerufen wurde."],
  [
    "de",
    "B2",
    "Die Lehrer sind gestern über die neuen Regeln informiert worden.",
  ],
  ["de", "B2", "Der Zug wird nächste Woche pünktlich abfahren."],
  ["de", "B2", "Er ist immer wieder gefragt worden, ob er zurückkommen will."],
  ["de", "B2", "Ich bin mir sicher, dass der Brief morgen verschickt wird."],
  [
    "de",
    "B2",
    "Der Brief ist verschickt worden, aber die Rechnung wurde noch nicht bezahlt.",
  ],
  ["de", "B2", "Der Schaden hätte gestern gemeldet werden müssen."],
  [
    "de",
    "C1",
    "Sie sagte, die Unterlagen seien bereits im Mai geprüft worden.",
  ],
  ["de", "C1", "Wie kann es sein, dass das Dokument nie geprüft wurde?"],
  [
    "de",
    "C1",
    "Ich weiß nicht, ob die Rechnung inzwischen bezahlt worden ist.",
  ],
  [
    "de",
    "C1",
    "Dass der Vertrag unterschrieben wurde, war uns längst bekannt.",
  ],
  [
    "de",
    "C1",
    "Man kann davon ausgehen, dass der Vertrag in Kürze verlängert werden wird.",
  ],
  [
    "de",
    "C1",
    "Der Plan könnte inzwischen von beiden Seiten angenommen worden sein.",
  ],
  [
    "de",
    "C1",
    "Wir gehen davon aus, dass die Frage noch beantwortet werden kann.",
  ],
  [
    "de",
    "C1",
    "Ob die Frage jemals beantwortet werden wird, lässt sich nicht vorhersagen.",
  ],
  [
    "de",
    "C1",
    "Der Fall hätte schon im vergangenen Jahr untersucht werden sollen.",
  ],
  ["de", "C1", "Die Daten hätten rechtzeitig geprüft werden können."],
  [
    "de",
    "C1",
    "Es ist unklar, ob weitere Abweichungen hätten vermieden werden können.",
  ],
  [
    "de",
    "C1",
    "Sie erklärte, dass die Rechnung bis morgen bezahlt worden sein müsse.",
  ],
  [
    "de",
    "C1",
    "Einige Fachleute sind nach dieser Erfahrung zurückhaltender geworden.",
  ],
  [
    "de",
    "C1",
    "Es ist in letzter Zeit immer schwieriger geworden, eine Stelle zu finden.",
  ],
  [
    "de",
    "C1",
    "Der Ausschuss sollte, wenn der Termin eingehalten wird, früher tagen.",
  ],
  [
    "de",
    "C2",
    "Es ist fraglich, ob der Schaden hätte vermieden werden können.",
  ],
  [
    "de",
    "C2",
    "Die Gegenseite behauptet, die Entscheidung hätte früher getroffen werden müssen.",
  ],
  [
    "de",
    "C2",
    "Wäre der Antrag rechtzeitig gestellt worden, hätte er noch berücksichtigt werden können.",
  ],
  [
    "de",
    "C2",
    "Wir gehen davon aus, dass die Unterlagen bis Ende der Woche vollständig geprüft worden sein werden.",
  ],
  [
    "de",
    "C2",
    "Ungeachtet dieser erheblichen Einwände hielt der Ausschuss an seiner Entscheidung fest.",
  ],
  [
    "de",
    "C2",
    "Die Tragweite der damals unter Vorbehalt getroffenen Entscheidungen wurde erst Jahre später erkennbar.",
  ],
  [
    "de",
    "C2",
    "Die Regelung trägt den besonderen Bedürfnissen kleiner Betriebe kaum Rechnung.",
  ],
  [
    "de",
    "C2",
    "Die Gesichtspunkte, auf die sich die Kammer beruft, wurden schon erörtert.",
  ],
  ["de", "C2", "Die Stühle, auf denen die Mitglieder saßen, waren nummeriert."],
  [
    "de",
    "C2",
    "Das Unternehmen ist innerhalb weniger Jahre im Ausland anerkannt geworden.",
  ],
  ["de", "C2", "Er ist ein viel gefragter Experte geworden."],
  [
    "de",
    "C2",
    "Es ist anzunehmen, dass der Einwand bereits entkräftet worden wäre.",
  ],
  [
    "de",
    "C2",
    "Der Ausschuss wusste nicht, welche weiteren Einwände noch erhoben werden würden.",
  ],
  [
    "de",
    "C2",
    "Die geltende Regelung ist angesichts neuer Erkenntnisse fragwürdig geworden.",
  ],
  [
    "de",
    "C2",
    "Die Behörde ließ offen, ob das Verfahren jemals abgeschlossen werden wird.",
  ],
  ["de", "B2", "Sie stand neben ihrem Bruder und wartete auf ein Taxi."],
  ["de", "B2", "Ich möchte mich bei ihr für den Tipp bedanken."],
  ["de", "B2", "Ich möchte mich bei meinem Bruder für den Tipp bedanken."],
  ["de", "B2", "Ich weiß, dass bei ihr Vater und Mutter abwechselnd kochen."],
  ["de", "B2", "Das ist sein Bruder und daneben steht ihr Onkel."],
  ["de", "B2", "Sie entschuldigte sich bei ihrer Ärztin für die Verspätung."],
  ["de", "B2", "Wir sind früher aufgestanden, um nicht zu spät zu kommen."],
  ["de", "B2", "Die Zeit reicht nicht, um alle Fragen beantworten zu können."],
  ["de", "B2", "Der Mann fragt, um wie viel Uhr wir zurückkommen."],
  ["de", "B2", "Kannst du mir sagen, um welche Uhrzeit die Gäste eintreffen?"],
  [
    "de",
    "B2",
    "Ich möchte mich bei ihr bedanken und ihrem Bruder ein Geschenk schicken.",
  ],
  ["de", "B2", "Sie arbeitet hart, um sich den Urlaub leisten zu können."],
  ["de", "B2", "Der Bus fährt um zehn Uhr ab."],
  [
    "de",
    "B2",
    "Der erste Termin wurde verschoben, um den zweiten nicht absagen zu müssen.",
  ],
  [
    "de",
    "B2",
    "Sie versucht früher aufzustehen, um morgens mehr Zeit zu haben.",
  ],
  [
    "de",
    "B2",
    "Einige wollen den Termin verlegen, andere möchten ihn absagen.",
  ],
  ["de", "C1", "Trotz der steigenden Kosten haben wir das Ziel erreicht."],
  [
    "de",
    "C1",
    "Wegen der steigende Kosten verursachenden Verzögerungen musste das Unternehmen sparen.",
  ],
  ["de", "C1", "Wegen steigender Kosten wurde das Projekt zurückgestellt."],
  [
    "de",
    "C1",
    "Angesichts zunehmender Schwierigkeiten wurde der Plan aufgegeben.",
  ],
  [
    "de",
    "C1",
    "Die Behörde versäumte es, die Bewohner rechtzeitig zu informieren.",
  ],
  [
    "de",
    "C1",
    "Wir haben uns entschieden, den Vertrag nicht verlängern zu lassen.",
  ],
  ["de", "C1", "Er versuchte, seine Kolleginnen besser kennen zu lernen."],
  ["de", "C1", "Die Stadt hat beschlossen, die Straße sperren zu lassen."],
  ["de", "C1", "Es gelang ihnen, den Vorschlag noch einmal zu überarbeiten."],
  ["de", "C1", "Sie rieten uns, von dem Vorhaben Abstand zu nehmen."],
  [
    "de",
    "C1",
    "Der Ausschuss hat beschlossen, weiterzuarbeiten und die Kosten zu senken.",
  ],
  [
    "de",
    "C1",
    "Die Behörde erwähnte, die Betroffenen würden den Plan ablehnen.",
  ],
  [
    "de",
    "C1",
    "Wir haben beschlossen, dass alle Teilnehmer den Vertrag unterschreiben.",
  ],
  ["de", "C1", "Das Werk, dessen Kosten steigen, wird geschlossen."],
  [
    "de",
    "C2",
    "Wir tragen den unterschiedlichen Interessen unserer Mitglieder Rechnung.",
  ],
  [
    "de",
    "C2",
    "Sie vermutet, dass die Anträge erst morgen bearbeitet werden werden.",
  ],
  [
    "de",
    "C2",
    "Die Gesichtspunkte, auf denen die Argumentation beruht, wurden bereits erörtert.",
  ],
  [
    "de",
    "C2",
    "Das Urteil, auf das sich die Zeugin beruft, ist rechtskräftig.",
  ],
  ["de", "C2", "Die Stühle, auf denen sich die Gäste ausruhten, waren neu."],
  [
    "de",
    "C2",
    "Die Angaben, auf die sich der Ausschuss stützt, bleiben vertraulich.",
  ],
  [
    "de",
    "C2",
    "Die Unterlagen, auf denen sich die Unterschriften befinden, fehlen.",
  ],
  ["de", "C2", "Sie trägt den Interessen ihrer Kinder Rechnung."],
  ["de", "C2", "Er trägt den neuen Regeln in vollem Umfang Rechnung."],
  [
    "de",
    "C2",
    "Die Regierung trägt den besonderen Bedürfnissen der Regionen Rechnung.",
  ],
  ["de", "C2", "Das Gesetz trägt den Anliegen der Bürger kaum Rechnung."],
  ["de", "C2", "Das Verfahren wird bis zum Jahresende abgeschlossen werden."],
  [
    "de",
    "C2",
    "Die Verordnung wird in dieser Form wohl kaum verabschiedet werden.",
  ],
  [
    "de",
    "C2",
    "Es ist denkbar, dass das Material schon untersucht worden ist.",
  ],
  ["de", "C2", "Die Regeln hätten am Montag veröffentlicht werden sollen."],
  ["de", "C2", "Der Entwurf hätte gründlicher geprüft worden sein müssen."],
  ["de", "C2", "Sie könnte zur Vorsitzenden gewählt worden sein."],
  [
    "de",
    "C2",
    "Die Kosten hätten berücksichtigt werden müssen, wurden aber erst zu spät bekannt.",
  ],
  [
    "de",
    "C2",
    "Die Tragweite der Entscheidungen und ihre Folgen wurden zu spät erkannt.",
  ],
  ["de", "C2", "Die Bedeutung der Entscheidungen wird noch untersucht."],
  [
    "de",
    "C2",
    "Die Bedeutung der Zahlen und die Tragweite der Massnahmen werden diskutiert.",
  ],
  [
    "de",
    "C2",
    "Das Unternehmen wird sich an den entstehenden Kosten beteiligen.",
  ],
  [
    "de",
    "C2",
    "Der Entwurf ist von der Kommission als unzureichend bezeichnet worden.",
  ],
  [
    "de",
    "C2",
    "Wir vermuten, dass der Beschluss bereits gefasst worden sein muss.",
  ],
  [
    "de",
    "C2",
    "Es ist nicht bewiesen, dass die Risiken von allen hätten eingeschätzt werden können.",
  ],
  ["en", "B2", "Can you tell us when the earliest ferry leaves?"],
  ["en", "B2", "I don't know when the train arrives at the final station."],
  ["en", "B2", "When does the train arrive at the final station?"],
  ["en", "B2", "Do you know when the meeting started?"],
  ["en", "B2", "I know when the ferry does leave, but not when it returns."],
  ["en", "B2", "Tell me, when does the first train leave?"],
  ["en", "B2", "How do you know when the bus leaves?"],
  ["en", "B2", "Do you know what does the most damage to these plants?"],
  ["en", "B2", "He wasn't able to answer any of the questions."],
  ["en", "B2", "I don't think she will be able to attend the lecture."],
  ["en", "B2", "We were able to solve the problem by working together."],
  ["en", "B2", "The teacher asked an able student to read the next paragraph."],
  ["en", "B2", "The computer is used to record the results."],
  ["en", "B2", "Gloves are used to protect your hands."],
  ["en", "B2", "Dogs are used to find missing people."],
  ["en", "B2", "The microphone is used to hear what is being said outside."],
  ["en", "B2", "I used to work for that company."],
  ["en", "B2", "She used to drive to work every morning."],
  ["en", "B2", "I'm used to working six days a week."],
  ["en", "B2", "The people who live next door are very helpful."],
  ["en", "B2", "One of the people who live next door is a vet."],
  [
    "en",
    "B2",
    "The person who lives opposite the old cinema is organising a festival.",
  ],
  [
    "en",
    "B2",
    "The students who live near the library have asked for longer hours.",
  ],
  ["en", "B2", "I have completed several courses since 2017."],
  ["en", "B2", "I have completed the course that I started in 2017."],
  ["en", "B2", "I have just finished a report on what happened in 2018."],
  ["en", "B2", "He has finished his degree and plans to travel."],
  [
    "en",
    "C1",
    "It is essential that the final agreement be signed by all parties.",
  ],
  [
    "en",
    "C1",
    "It is essential that the final agreement is signed by all parties.",
  ],
  ["en", "C1", "She knew what made the journey extremely difficult."],
  ["en", "C1", "Please tell me what caused this delay."],
  [
    "en",
    "C1",
    "The samples were damaged, which meant that we had to start again.",
  ],
  ["en", "C1", "If the supplier refuses to cooperate, what will we do?"],
  ["en", "C1", "Given the limited resources, what made you change your mind?"],
  [
    "en",
    "C1",
    "I understand why they complained, what made them angry and how to fix it.",
  ],
  ["en", "C1", "She explained who had left, what had happened and why."],
  ["en", "C1", "We were asked to check the figures and to report any errors."],
  [
    "en",
    "C1",
    "We are responsible for monitoring the results and reporting any changes.",
  ],
  [
    "en",
    "C1",
    "We need to check the accounts and to analyse any discrepancies.",
  ],
  [
    "en",
    "C1",
    "Only when the data were published did they discover the mistake.",
  ],
  [
    "en",
    "C1",
    "It was only when the data were published that they realised the truth.",
  ],
  ["en", "C1", "Only when the data were published could we see the pattern."],
  ["en", "C1", "Only after the agreement was signed did we learn the details."],
  ["en", "C1", "The evidence shows that without help we might have failed."],
  [
    "en",
    "C2",
    "Scarcely had the debate resumed when another objection was raised.",
  ],
  ["en", "C2", "No sooner had the meeting started than the lights went out."],
  [
    "en",
    "C2",
    "I would sooner have the report reviewed than risk making a false claim.",
  ],
  [
    "en",
    "C2",
    "There was little agreement on what the final report should contain.",
  ],
  [
    "en",
    "C2",
    "The debate on what this means for future generations has only just begun.",
  ],
  ["en", "C2", "The argument rests on what the witnesses claim to have seen."],
  [
    "en",
    "C2",
    "The assumption on which the entire case depends is unjustified.",
  ],
  [
    "en",
    "C2",
    "The extent to which small fluctuations affect these estimates remains unknown.",
  ],
  [
    "en",
    "C2",
    "The extent to which the findings remain valid is open to question.",
  ],
  [
    "en",
    "C2",
    "The estimates remain highly sensitive to the assumptions we make.",
  ],
  [
    "en",
    "C2",
    "These findings are widely believed to have been misinterpreted by the original panel.",
  ],
  [
    "en",
    "C2",
    "The witnesses are believed to have misinterpreted the question.",
  ],
  [
    "en",
    "C2",
    "The company is thought to have increased its output by nearly thirty percent.",
  ],
  [
    "en",
    "C2",
    "The revised figures are said to have risen by more than a third.",
  ],
  [
    "en",
    "C2",
    "The original agreement was believed to have expired by the end of the year.",
  ],
  [
    "en",
    "C2",
    "No sooner had the vote taken place than signs of dissent appeared.",
  ],
  [
    "en",
    "C2",
    "Only when all the evidence had been heard did the judge hand down a verdict.",
  ],
  ["de", "B2", "Wir haben den neuen Wagen nach Leipzig gefahren."],
  ["de", "B2", "Sie hat ihre Mutter gestern nach Hamburg gefahren."],
  ["de", "B2", "Wir haben unsere Kinder mit dem Auto nach Hause gefahren."],
  ["de", "B2", "Die Fahrerin hat den Wagen zum Bahnhof gefahren."],
  ["de", "B2", "Ich bin früher oft mit dem Zug nach Stuttgart gefahren."],
  ["de", "B2", "Mein Bruder oder seine Frau fährt uns zum Bahnhof."],
  ["de", "B2", "Meine Schwester wohnt mit ihrem Mann in Salzburg."],
  ["en", "B2", "I've never been able to work with the radio on."],
  ["en", "B2", "This tool is used to measure changes over time."],
  ["en", "B2", "If he had a shed, he could saw the boards outside."],
  [
    "en",
    "B2",
    "If he had completed the course, he would be able to work abroad.",
  ],
  [
    "en",
    "B2",
    "If we had completed the course, we would have been able to work abroad.",
  ],
  ["en", "C1", "If she had agreed, we could have issued the permit."],
  [
    "en",
    "C1",
    "Had the lawyer read the file, he might have understood the request.",
  ],
  ["en", "C1", "Had they finished on time, they would now be free to leave."],
  ["en", "C1", "We would buy the tickets if we had any money."],
  ["en", "C1", "If I had the right tools, I would saw it in half."],
  ["en", "C1", "I wonder if they had read the contract before they signed it."],
  [
    "en",
    "C1",
    "If you had a grant, you could fund a project or found a new institute.",
  ],
  [
    "en",
    "C1",
    "If they had approved the idea, we could have arranged a meeting.",
  ],
  [
    "en",
    "C1",
    "Had he informed the secretary in time, she could have arranged for a replacement.",
  ],
  ["en", "C1", "I don't know when the last train does leave."],
  ["en", "C1", "Had they agreed, we might not have needed to ask for a loan."],
  ["en", "C1", "They wouldn't have asked if they had known the answer."],
  ["en", "C1", "If you had received the letter, you could have written back."],
  ["en", "C1", "If they had spoken up, the board might not have invited us."],
  [
    "en",
    "C1",
    "Had the result been different, we might have rejected the second offer.",
  ],
  ["en", "C1", "She works as a carpenter and would saw the timber if asked."],
  [
    "en",
    "C2",
    "If we had a second facility, the team could conduct a larger study.",
  ],
  [
    "en",
    "C2",
    "The committee could have reached a different conclusion had the files been complete.",
  ],
  [
    "en",
    "C2",
    "Had our other suggestions been adopted, the government could have prevented the loss.",
  ],
  [
    "en",
    "C2",
    "But for your advice, the delegation would have rejected the terms.",
  ],
  [
    "en",
    "C2",
    "Were it not for the results, we might have abandoned the project.",
  ],
  [
    "en",
    "C2",
    "The evidence suggests that the company could have chosen a better approach.",
  ],
  [
    "en",
    "C2",
    "If I had more time, I would have another look at that proposal.",
  ],
  ["en", "C2", "I am not sure if he had ever known they were related."],
  [
    "en",
    "C2",
    "The article addresses what might have happened if other options had been considered.",
  ],
  [
    "en",
    "C2",
    "If we had been aware of the risks, we could have prevented the accident.",
  ],
] as const) {
  test([language, level, "retain", response].join(" "), () => {
    const report = review(language, response);
    expect(report.correction).toBeNull();
    expect(report.points).toHaveLength(0);
    expect(report.draftHint).toBeUndefined();
    expect(report.spellingChoice).toBeUndefined();
  });
}

// The missing form cannot decide which time or relationship was intended.
// A clarification must be available in each selected support language.
for (const [language, level, response, kind] of [
  // Tense, actor and number may each change what the learner means.
  [
    "en",
    "C1",
    "After had examined the records twice, the auditors discovered an unexplained payment.",
    "actor",
  ],
  [
    "en",
    "C2",
    "If it were not been for two independent sources, the account would have gone unchallenged.",
    "referenceTime",
  ],
  [
    "de",
    "B2",
    "Bevor ich die Wohnung besichtigen konnte, musste ich einen Termin vereinbart.",
    "completion",
  ],
  [
    "de",
    "B2",
    "Wir haben uns bei unser Nachbarn für die Unterstützung bedankt.",
    "number",
  ],
  [
    "en",
    "C1",
    "After had reviewed the data, the committee requested more information.",
    "actor",
  ],
  [
    "en",
    "C2",
    "If it were not been for the archive, the trail would have ended there.",
    "referenceTime",
  ],
  ["de", "B2", "Wir mussten einen neuen Vertrag unterschrieben.", "completion"],
  [
    "de",
    "B2",
    "Nach der Besichtigung musste er die Rechnung bezahlt.",
    "completion",
  ],
  [
    "de",
    "B2",
    "Sie hat sich bei ihr Nachbarn für die Verspätung entschuldigt.",
    "number",
  ],
  [
    "de",
    "B2",
    "Wir haben mit mein Kollegen über die Pläne gesprochen.",
    "number",
  ],
  // An explicit date also licenses a future reading of the present.
  [
    "de",
    "C2",
    "Wir bezweifeln, dass das Verfahren bis zum Jahresende abgeschlossen wird werden.",
    "future",
  ],
  [
    "de",
    "C2",
    "Es ist unklar, ob der Bericht bis Freitag veröffentlicht wird werden.",
    "future",
  ],
  [
    "en",
    "B2",
    "If the office had been open, I would bought a day ticket.",
    "time",
  ],
  [
    "en",
    "B2",
    "Had my parents known about the strike, they could arranged a lift home.",
    "time",
  ],
  [
    "en",
    "B2",
    "If we had heard about the issue, we might not invited so many people.",
    "time",
  ],
  [
    "en",
    "B2",
    "If she hadn't trusted the driver, she could written a note to his manager.",
    "time",
  ],
  [
    "en",
    "B2",
    "If I had remembered your birthday, I wouldn't bought that cookbook for myself.",
    "time",
  ],
  [
    "en",
    "B2",
    "They could chosen a different venue if they had asked in advance.",
    "time",
  ],
  [
    "en",
    "C1",
    "Had he informed the secretary in time, she could arranged for a replacement.",
    "time",
  ],
  ["en", "C1", "Had you told me earlier, I might issued a statement.", "time"],
  [
    "en",
    "C1",
    "We would spent less on heating if we had installed new windows.",
    "time",
  ],
  [
    "en",
    "C1",
    "If the motion had been approved, the committee could changed the rules.",
    "time",
  ],
  [
    "en",
    "C1",
    "Had the manager known, she might explained the policy more clearly.",
    "time",
  ],
  [
    "en",
    "C1",
    "Had they read the evidence carefully, they could understood what was at stake.",
    "time",
  ],
  [
    "en",
    "C1",
    "If the terms had been clearer, the driver might not signed the contract.",
    "time",
  ],
  [
    "en",
    "C1",
    "If I had known how you felt, I would never asked you to speak.",
    "time",
  ],
  [
    "en",
    "C1",
    "Had they asked us, we might also contributed to the final draft.",
    "time",
  ],
  ["en", "C1", "If I had only known, I could been more careful.", "time"],
  [
    "en",
    "C2",
    "But for her intervention, the negotiations would collapsed well before the final round.",
    "time",
  ],
  [
    "en",
    "C2",
    "Were it not for his advice, we might accepted the offer.",
    "time",
  ],
  [
    "en",
    "C2",
    "Had the analysts taken the baseline into account, the estimates would differed substantially.",
    "time",
  ],
  [
    "en",
    "C2",
    "Had we anticipated this, we might not issued a second statement.",
    "time",
  ],
  [
    "en",
    "C2",
    "They could not agreed on a solution had they known the full cost.",
    "time",
  ],
  [
    "en",
    "C2",
    "Had she been consulted, the author might well rejected the proposed revision.",
    "time",
  ],
  [
    "en",
    "C2",
    "Had the outcome been different, we would not met the original target.",
    "time",
  ],
  [
    "en",
    "C2",
    "Had they had the figures, they might thought twice about doing so.",
    "time",
  ],
  [
    "en",
    "B2",
    "Most of my neighbours are used to hear trains go past their windows at night.",
    "habit",
  ],
  ["en", "B2", "I am used to work with young children.", "habit"],
  ["en", "B2", "She is used to drive on the other side of the road.", "habit"],
  ["en", "B2", "My parents are used to live in a much quieter area.", "habit"],
  [
    "en",
    "C1",
    "We are responsible for monitoring the results and to report any significant changes.",
    "scope",
  ],
  [
    "en",
    "C1",
    "The team is responsible for collecting the data and to analyse the results.",
    "scope",
  ],
] as const) {
  test([language, level, "clarify", kind, response].join(" "), () => {
    const hints = new Set<string>();
    for (const support of ["fa", "en", "de"] as const) {
      const r = review(language, response, support);
      expect(r.correction).toBeNull();
      expect(r.points).toHaveLength(0);
      expect(r.draftHint).toBeTruthy();
      // A useful clarification gives both alternatives and leaves the
      // learner responsible for deciding between them.
      if (kind === "actor") {
        expect(r.draftHint).toContain("After having");
        expect(r.draftHint).toContain("had ");
      }
      if (kind === "referenceTime") {
        expect(r.draftHint).toContain("were not for");
        expect(r.draftHint).toContain("had not been for");
      }
      if (kind === "number") {
        const [, possessive, noun] =
          /(?:bei|mit) (\w+) (Nachbarn|Kollegen)/u.exec(response)!;
        expect(r.draftHint).toContain(possessive + "em " + noun);
        expect(r.draftHint).toContain(possessive + "en " + noun);
      }
      if (kind === "completion") {
        expect(r.draftHint).toContain("haben");
        expect(r.draftHint).toContain(
          response.includes("vereinbart")
            ? "vereinbaren"
            : response.includes("unterschrieben")
              ? "unterschreiben"
              : "bezahlen",
        );
      }
      if (kind === "time") expect(r.draftHint).toContain("have ");
      if (kind === "habit") expect(r.draftHint).toContain("used to");
      if (kind === "future") expect(r.draftHint).toContain("werden wird");
      if (kind === "scope") expect(r.draftHint).toContain("ing");
      expect(/\p{Script=Arabic}/u.test(r.draftHint ?? "")).toBe(
        support === "fa",
      );
      hints.add(r.draftHint!);
    }
    expect(hints.size).toBe(3);
  });
}

// A time choice is meaningful only if it preserves the original modal,
// negation and adverb in both alternatives, including irregular verbs.
for (const [response, past, later] of [
  [
    "Had the notice arrived in time, I could arranged the meeting.",
    "could have arranged",
    "could arrange",
  ],
  [
    "If they hadn't complained, we might not written to the director.",
    "might not have written",
    "might not write",
  ],
  [
    "If I had known, I wouldn't bought a ticket.",
    "wouldn't have bought",
    "wouldn't buy",
  ],
  [
    "If I had known, I would never asked you to speak.",
    "would never have asked",
    "would never ask",
  ],
  [
    "Had they known the cost, the city might well rejected the plan.",
    "might well have rejected",
    "might well reject",
  ],
  [
    "We could not agreed on a solution had they known the full cost.",
    "could not have agreed",
    "could not agree",
  ],
] as const) {
  test("retain the modal in both readings " + response, () => {
    const r = review("en", response);
    expect(r.correction).toBeNull();
    expect(r.draftHint).toContain(past);
    expect(r.draftHint).toContain(later);
  });
}

// Pronouns can stand for tools, animals or an organisation. A direct
// object is evidence for the passive and should not prompt a habit lesson.
for (const response of [
  "They are used to work the soil before the crops are planted.",
  "They are used to drive the conveyor belt.",
  "They are used to hear the sound of bats at night.",
  "They are used to get the job done more quickly.",
  "They are used to study the effects of temperature on the soil.",
  "I am used to work that takes several hours.",
  "I am used to live music in the evenings.",
  "She is used to travelling at night.",
  "They are used to work in pairs by the trainer.",
  "We are used to work on the site by the contractor.",
  "They are used to work on difficult assignments by the director.",
]) {
  test("retain the purpose or noun reading " + response, () => {
    const report = review("en", response);
    expect(report.correction).toBeNull();
    expect(report.draftHint).toBeUndefined();
  });
}

// A change in the intended meaning is a question for the learner. Do
// not label it as a grammar correction or invent a corrected sentence.
for (const [language, response] of [
  ["en", "You must show identification to enter."],
  ["de", "Du musst beim Eintritt einen Ausweis zeigen."],
] as const) {
  test(
    language + " distinguish a meaning comparison from a grammar edit",
    () => {
      for (const [supportLanguage, heading] of [
        ["fa", "مقایسه با منظورت"],
        ["en", "Check your meaning"],
        ["de", "Bedeutung prüfen"],
      ] as const) {
        const report = buildCorrectionFeedback({
          supportLanguage,
          language,
          response,
          intendedMeaningFa: "لازم نیست برای ورود کارت شناسایی نشان بدهی.",
          verdict: "not_assessed",
          openWriting: true,
        });
        const output = renderCorrectionFeedback(report);
        expect(report.response).toBe(response);
        expect(report.correction).toBeNull();
        expect(report.verdict).toBe("not_assessed");
        // A screen reader must pronounce the explanation in the selected
        // language even when the learner's sentence uses the other one.
        expect(output).toContain(
          '<p lang="' +
            supportLanguage +
            '" dir="' +
            (supportLanguage === "fa" ? "rtl" : "ltr") +
            '">' +
            (supportLanguage === "de"
              ? "Vergleiche die Aussage"
              : supportLanguage === "en"
                ? "Check the meaning"
                : "معنی را با منظورت"),
        );
        expect(output).toContain('data-meaning-kind="obligation"');
        expect(output).toContain(
          '<h3 lang="' +
            supportLanguage +
            '" dir="' +
            (supportLanguage === "fa" ? "rtl" : "ltr") +
            '">' +
            heading +
            "</h3>",
        );
        // A meaning check alone must not expand into a grammar error list.
        expect(output).not.toContain('class="correction-sentence"');
        expect(output).not.toContain('data-correction-section="errors"');
        expect(output).toContain('data-correction-section="next"');
      }
    },
  );
}

// An English explanation on the German course must teach the same
// grammar with the same edits as the German and Persian explanations.
for (const [response, explanation] of [
  [
    "Ich muß heute länger bleiben.",
    "Keep the tense and use the modern spelling of the verb.",
  ],
  [
    "Viele Studenten hat heute frei.",
    "Match the finite verb to the person and number of the subject.",
  ],
  [
    "Viele Eltern wurde sagen, dass die Fahrt zu teuer ist.",
    "To express a possibility with an infinitive, use the Konjunktiv II form of werden here.",
  ],
  [
    "Ich muss morgen früh aufgestanden.",
    "Conjugate the modal verb and use the infinitive of the second verb.",
  ],
  [
    "Ich habe gestern mit dem Zug nach Hamburg gefahren.",
    "For this movement towards a destination, form the Perfekt with sein.",
  ],
  [
    "Gestern habe ich einen Termin vergesst.",
    "The auxiliary verb takes the past participle (Partizip II) of the main verb here.",
  ],
] as const) {
  test("German grammar in English " + response, () => {
    const issue = germanAgreementReview(response, "en")[0];
    expect(issue?.message).toBe(explanation);
    for (const language of ["fa", "de"] as const) {
      const localized = germanAgreementReview(response, language)[0];
      expect(localized?.replacement).toBe(issue?.replacement);
      expect(localized?.message).not.toBe(explanation);
    }
  });
}
// Check the learner-facing report as well as the rule output.
test("travel feedback respects the language of the explanation", () => {
  const report = review(
    "de",
    "Ich habe gestern mit dem Zug nach Hamburg gefahren.",
    "en",
  );
  expect(report.points[0]?.explanation).toContain("form the Perfekt with sein");
  expect(report.correction).toBe(
    "Ich bin gestern mit dem Zug nach Hamburg gefahren.",
  );
});

// Follow the confirmed first edit across local suggestions, clause checks
// and indirect questions. The example must stand on its own and the new
// task must practise a specific form in all three support languages.
for (const [language, response, target] of [
  // Contrast the temporal use with the noun phrase governed by für.
  [
    "de",
    "Wir arbeiten mit bis zu fünf Computer.",
    "Wir arbeiten mit bis zu fünf Computern.",
  ],
  [
    "de",
    "Die Planung für das nächstes Jahr beginnt bald.",
    "Die Planung für das nächste Jahr beginnt bald.",
  ],
  ["de", "Wir lernen mit fünf Bücher.", "Wir lernen mit fünf Büchern."],
  [
    "en",
    "I cannot find the receipt. I must have gave it to my sister.",
    "I cannot find the receipt. I must have given it to my sister.",
  ],
  [
    "en",
    "They could have saw us, but nobody waved.",
    "They could have seen us, but nobody waved.",
  ],
  [
    "en",
    "Could you tell me where is the station?",
    "Could you tell me where the station is?",
  ],
  [
    "de",
    "Kannst du mir sagen, wann fährt der Zug?",
    "Kannst du mir sagen, wann der Zug fährt?",
  ],
  [
    "de",
    "Das Ergebnis darf nicht ohne Weiteres verallgemeinert wird.",
    "Das Ergebnis darf nicht ohne Weiteres verallgemeinert werden.",
  ],
  [
    "en",
    "We didn't knew that the last tickets had already been sell.",
    "We didn't know that the last tickets had already been sold.",
  ],
  [
    "en",
    "The evidence suggest that the delay may have been cause by unexpectedly heavy traffic.",
    "The evidence suggests that the delay may have been caused by unexpectedly heavy traffic.",
  ],
  [
    "de",
    "Ich habe den Termin verpasst, weil ich hatte den Brief vergessen.",
    "Ich habe den Termin verpasst, weil ich den Brief vergessen hatte.",
  ],
  [
    "de",
    "Die Züge wurde rechtzeitig angekündigt, aber sie sind noch nicht ankommen.",
    "Die Züge wurden rechtzeitig angekündigt, aber sie sind noch nicht angekommen.",
  ],
  [
    "en",
    "Before we book the room, could you give me an advice about local transport?",
    "Before we book the room, could you give me some advice about local transport?",
  ],
  [
    "en",
    "I received several useful informations from the office, but none about housing.",
    "I received several useful pieces of information from the office, but none about housing.",
  ],
  [
    "en",
    "My ticket should have been send by email, yet it never arrived.",
    "My ticket should have been sent by email, yet it never arrived.",
  ],
  [
    "en",
    "We look forward to receive your comments on the draft, particularly those on costs.",
    "We look forward to receiving your comments on the draft, particularly those on costs.",
  ],
  [
    "en",
    "The number of objections have increased considerably since the revised estimates were published.",
    "The number of objections has increased considerably since the revised estimates were published.",
  ],
  [
    "de",
    "Der Ausschuss hat sich für einem anderen Vorschlag ausgesprochen, dessen Folgen noch unklar sind.",
    "Der Ausschuss hat sich für einen anderen Vorschlag ausgesprochen, dessen Folgen noch unklar sind.",
  ],
  [
    "en",
    "My uncle asked me why was I still at work so late.",
    "My uncle asked me why I was still at work so late.",
  ],
  [
    "de",
    "Ich habe den Brief gestern geschreibt, aber noch nicht abgeschickt.",
    "Ich habe den Brief gestern geschrieben, aber noch nicht abgeschickt.",
  ],
  [
    "de",
    "Als der Zug endlich ankam, wir waren bereits auf dem Heimweg.",
    "Als der Zug endlich ankam, waren wir bereits auf dem Heimweg.",
  ],
  [
    "en",
    "Had we knew about the strike, we would have taken a taxi.",
    "Had we known about the strike, we would have taken a taxi.",
  ],
  [
    "en",
    "My brother works as a engineer in a hospital. He don't work nights.",
    "My brother works as an engineer in a hospital. He doesn't work nights.",
  ],
  [
    "en",
    "They did not wanted the article to be published before the election.",
    "They did not want the article to be published before the election.",
  ],
  [
    "en",
    "Despite of the severe restrictions, the clinic was able to stay open.",
    "Despite the severe restrictions, the clinic was able to stay open.",
  ],
  [
    "de",
    "Wir haben gestern nach Hamburg gefahren, weil meine Schwester dort eine neue Stelle haben.",
    "Wir sind gestern nach Hamburg gefahren, weil meine Schwester dort eine neue Stelle hat.",
  ],
  [
    "de",
    "Die Frau, die ich gestern geholfen habe, hat mir heute eine Karte geschickt.",
    "Die Frau, der ich gestern geholfen habe, hat mir heute eine Karte geschickt.",
  ],
  [
    "de",
    "Ich freue mich dass du im Herbst nach Deutschland kommen kannst.",
    "Ich freue mich, dass du im Herbst nach Deutschland kommen kannst.",
  ],
  [
    "de",
    "Trotz des neuen Gesetz hat sich die Situation für viele Familien nicht verbessert.",
    "Trotz des neuen Gesetzes hat sich die Situation für viele Familien nicht verbessert.",
  ],
  [
    "en",
    "There is several reasons why I prefer working from home.",
    "There are several reasons why I prefer working from home.",
  ],
  [
    "de",
    "Wir fahren mit die Bahn und treffen uns vor dem Eingang. Ich habe ein neuen Rucksack gekauft.",
    "Wir fahren mit der Bahn und treffen uns vor dem Eingang. Ich habe einen neuen Rucksack gekauft.",
  ],
  [
    "de",
    "Ich habe gestern mit dem Zug nach Hamburg gefahren.",
    "Ich bin gestern mit dem Zug nach Hamburg gefahren.",
  ],
  [
    "en",
    "The discrepancy cannot be explained away merely by point to minor differences in methodology.",
    "The discrepancy cannot be explained away merely by pointing to minor differences in methodology.",
  ],
] as const) {
  test(language + " teach the first change " + response, () => {
    const examples = new Set<string>(),
      retries = new Set<string>(),
      reasons = new Set<string>();
    for (const help of ["fa", "en", "de"] as const) {
      const lesson = review(language, response, help);
      expect(lesson.correction).toBe(target);
      expect(lesson.example).toBeTruthy();
      expect(lesson.example).not.toBe(lesson.correction);
      examples.add(lesson.example!);
      expect(lesson.nextExercise).not.toMatch(
        /^با همین ساختار|^Write one new sentence using this pattern|^Schreibe mit diesem Muster einen neuen Satz/u,
      );
      retries.add(lesson.nextExercise);
      reasons.add(lesson.points[0]?.explanation ?? "");
      const html = renderCorrectionFeedback(lesson);
      const dir = help === "fa" ? "rtl" : "ltr";
      expect(html).toContain(
        '<td lang="' +
          help +
          '" dir="' +
          dir +
          '"><span class="correction-cell-label" lang="' +
          help +
          '" dir="' +
          dir +
          '" aria-hidden="true">' +
          { fa: "چرا؟", en: "Why?", de: "Warum?" }[help] +
          "</span>",
      );
      expect(html).toContain(
        '</h3><p lang="' +
          help +
          '" dir="' +
          dir +
          '">' +
          (help === "fa" ? "" : lesson.nextExercise.slice(0, 5)),
      );
      if (response.includes("a engineer")) {
        expect(lesson.example).toMatch(/\ban /u);
        expect(lesson.example).not.toContain("does not");
      }
      if (response.includes("by point")) {
        expect(lesson.example).toContain("by ");
        expect(lesson.nextExercise).toContain("by");
      }
    }
    expect(examples.size).toBe(1);
    expect(retries.size).toBe(3);
    expect(reasons.size).toBe(3);
    const control = review(language, [...examples][0]!);
    expect(control.correction).toBeNull();
    expect(control.draftHint).toBeUndefined();
  });
}

// No reliable change is not a verdict. Rehearsal should use a different
// sentence, never the task's model answer or a fictitious grammar error.
for (const [language, response] of [
  [
    "en",
    "My advisor wondered whether the committee thinked about the applicants.",
  ],
  ["de", "Wir würden gern wissen, ob die Unterlagen morgen vorliegen."],
] as const) {
  test(language + " guide a self-check without claiming success", () => {
    for (const help of ["fa", "en", "de"] as const) {
      const report = review(language, response, help),
        out = renderCorrectionFeedback(report);
      expect(report.correction).toBeNull();
      expect(report.points.length).toBe(0);
      expect(out).toContain("data-self-review");
      expect(out).toContain(
        language === "en" ? "where the train stops" : "wann der Zug abfährt",
      );
      expect(out).toContain(
        {
          fa: "خودت بررسی کن",
          en: "Check your draft",
          de: "Prüfe deinen Entwurf",
        }[help],
      );
      expect(out).not.toContain('data-correction-section="errors"');
      expect(out).not.toContain("correction-sentence");
      expect(out).toContain(response);
    }
  });
}

// A self-check can ask a learner to inspect an actual structure. It
// cannot silently hide written feedback or turn approved work into a quiz.
test("keep task feedback and guidance outside the optional self-check", () => {
  const base = {
    language: "de",
    response: "Sie wartet noch auf das Ergebnis.",
    supportLanguage: "en",
    verdict: "not_assessed",
    openWriting: true,
    feedback: "Keep the second example.",
    nextExercise: "Write a letter of enquiry.",
    reminders: ["Keep the original tense."],
  } as const;
  const plain = renderCorrectionFeedback(buildCorrectionFeedback(base));
  expect(plain).toContain("Keep the second example.");
  expect(plain).toContain("Write a letter of enquiry.");
  expect(plain).toContain("Keep the original tense.");
  expect(plain).not.toContain('data-correction-section="errors"');
  expect(plain).toContain("data-self-review");
  for (const changed of [
    { openWriting: false },
    { verdict: "pass" },
    { verdict: "needs_repair" },
    { source: "human" },
    { source: "ai" },
  ] as const) {
    const fixed = renderCorrectionFeedback(
      buildCorrectionFeedback({ ...base, ...changed }),
    );
    expect(fixed).not.toContain("data-self-review");
  }
});

// In a mixed model-and-rule draft the secondary reason can be the only
// explanation of the second error. Check both choices of Latin-script help.
for (const [response, phrase] of [
  [
    "My brother works as a engineer in a hospital. He don't work nights.",
    "does not",
  ],
  [
    "My sister has moved to Edinburgh last April. She live near the castle now.",
    "Endung",
  ],
] as const) {
  test("secondary guidance in German · " + response, () => {
    const de = review("en", response, "de");
    const en = review("en", response, "en");
    expect(de.correction).toEqual(en.correction);
    expect(de.points).toHaveLength(2);
    expect(de.points[1]!.explanation).not.toEqual(en.points[1]!.explanation);
    expect(de.points[1]!.explanation).toContain(phrase);
    expect(de.points[1]!.explanation).toContain("Grundform");
  });
}

// A stock practice notice follows the selected language. Only the known,
// ungraded default is translated. A teacher's own words remain unchanged.
const notices = {
  en: "Saved for practice. This open response needs a suitable grammar review before it can count as checked evidence. Check whether your message answers the task and uses the requested pattern.",
  de: "Als Übung gespeichert. Diese offene Antwort benötigt eine passende Grammatikprüfung, bevor sie als geprüfter Nachweis zählt. Prüfe, ob deine Antwort zur Aufgabe passt und das gefragte Muster verwendet.",
};
for (const [language, supportLanguage, response] of [
  [
    "en",
    "de",
    "My brother works as a engineer in a hospital. He don't work nights.",
  ],
  ["de", "en", "Ich habe gestern mit dem Zug nach Hamburg gefahren."],
  ["en", "de", "I wonder whether this choice still makes sense."],
  ["de", "en", "Wir würden gern wissen, ob die Unterlagen morgen vorliegen."],
] as const) {
  const draft = {
    language,
    response,
    supportLanguage,
    verdict: "not_assessed",
    openWriting: true,
    feedback: notices[language],
  } as const;
  test("stock practice notice in selected language · " + response, () => {
    const r = buildCorrectionFeedback(draft);
    const html = renderCorrectionFeedback(r);
    expect(html).toContain(
      'class="correction-summary" lang="' +
        supportLanguage +
        '" dir="ltr">' +
        notices[supportLanguage],
    );
    expect(html).not.toContain(notices[language]);
    expect(r.feedback).toEqual(notices[language]);
  });
  test("retain teacher text and bespoke notes · " + response, () => {
    for (const entry of [
      { ...draft, source: "human" as const },
      { ...draft, feedback: draft.feedback + " (2)" },
    ]) {
      const html = renderCorrectionFeedback(buildCorrectionFeedback(entry));
      expect(html).toContain(entry.feedback);
      expect(html).not.toContain(notices[supportLanguage]);
    }
  });
}
