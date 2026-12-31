// German correspondence and longer reports. Every dependency is read
// against the same sentence. A later comma, tense or case edit cannot
// silently move the span belonging to another issue.
import type { Offer } from "./advanced-writing";
import {
  dayOfMonth,
  intendedParticiple,
  examSittingContext,
} from "./german-participles";
import { relativeDas } from "./german-relative-das";

// Indirect questions keep the learner's question word and speaker.
// Require a reporting frame, not just a question after the word und.
function requests(s: string, add: Offer) {
  const governs =
    /(?:^| )(?:sagen|sagst|sagt|sagte|fragte|wissen|erfahren|erklären|erklärt|mitteilen|frage mich|weiß|gefragt|gesagt|interessiert mich)(?: mir| mich| uns| Ihnen| dir| auch| bitte| noch| leider| nicht| genau){0,4}(,?) (ob|wann|wo|wie viel|wie lange|wie oft|wann genau|warum|wohin|wie) /u.exec(
      s,
    );
  if (!governs || /^(?:Wer|Wann|Was|Wo|Wie|Wohin|Warum) /u.test(s)) return;
  const initial = governs.index + governs[0].length - governs[2]!.length - 1;
  const ask = s.slice(initial);
  // The second question can be coordinated with a correct ob clause.
  // Keep the modal and its infinitive together, in subordinate order.
  for (const m of ask.matchAll(
    /(?:^| (?:und|oder) )(wann|wo|wie viel|wie lange|wie oft|wann genau|warum|wohin|wie) ((beginnt|endet|dauert|kostet|kosten|findet|fängt|hört|fährt|geht|kommt|öffnet|schließt|kann|können|darf|dürfen|soll|sollen|muss|müssen) ((?:der|die|das|mein|meine|unser|unsere) (?:nächste |nächster |neue |erster |erste |letzte |geplante |gebuchte )?(?:Kurs|Termin|Prüfung|Fahrt|Reise|Zug|Bus|Schule|Unterricht|Seminar|Konzert|Veranstaltung|Treffen|Veranstaltungen|Karte|Eintritt|Ticket|Zimmer|Hotel|Anmeldung|Büro|Bibliothek|Sprachkurs|Deutschkurs|Ausflug|Karten|Tickets|Gebühren)|ich|du|er|sie|es|wir|ihr|Sie|man)(?: ((?:(?:dort|hier|heute|morgen|jetzt|noch|schon|auch|bitte|mich|uns|online|dafür|am besten|damit) ){0,3}(?:anmelden|beginnen|anfangen|kommen|bezahlen|teilnehmen|eintreffen|anrufen|abholen|abfahren|buchen|überweisen|vorbeikommen|arbeiten|lernen|fahren|gehen|machen|starten|abgeben|statt|an|ab|auf)))?)(?= (?:und|oder) (?:wann|wie|wo|was|ob|warum)|,|$)/dgu,
  )) {
    const [whole, wh, span, v, subject, extra] = m;
    if (
      m.index &&
      (!/^ (?:und|oder) /u.test(whole) ||
        !/^(?:ob|wann|wie|wo|warum)/u.test(ask))
    )
      continue;
    const modal = /^(?:kann|können|darf|dürfen|soll|sollen|muss|müssen)$/u.test(
      v!,
    );
    const split = extra && /^(?:statt|an|ab|auf)$/u.test(extra);
    if ((modal && !extra) || (modal && split) || (!modal && extra && !split))
      continue;
    if (
      split &&
      !/^(?:stattfindet|anfängt|abfährt|aufhört|abgeht|ankommt|aufgeht|aufmacht)$/u.test(
        extra + v,
      )
    )
      continue;
    if (!governs[1] && !m.index) add("deBoundary", initial - 1, " ", ", ", wh);
    add(
      "deEmbedded",
      initial + m.indices![2]![0],
      span!,
      subject + " " + (extra ? (split ? extra : extra + " ") : "") + v,
      wh,
    );
  }
}

// A fixed time expression already occupies the first position. Require
// a finite form compatible with the following subject, not a quotation.
function front(s: string, add: Offer) {
  const topic =
    /^(Jeden (?:Morgen|Abend|Tag|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|Jede Woche|Am (?:Morgen|Abend|Nachmittag|Wochenende|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)|Letzte Woche|Letzten (?:Monat|Sommer|Winter|Freitag)|Nächste Woche|In meiner Freizeit|Meiner Meinung nach|Aus meiner Sicht|Seit (?:zwei|drei|vier|fünf|sechs|vielen) (?:Jahren|Monaten|Wochen)) ((ich|wir|man|er|sie|die (?:Kinder|Eltern|Schüler|Schülerinnen|Menschen|Leute|Studenten|Familien|Arbeitnehmer|Teilnehmer|Firmen|Unternehmen)|viele (?:Menschen|Leute|Studenten|Schüler|Kinder)) ([\p{Ll}]+)) /du.exec(
      s,
    );
  if (topic) {
    const who = topic[3]!,
      v = topic[4]!;
    const ok =
      who === "ich"
        ? /^(?:gehe|fahre|schreibe|lese|stehe|mache|arbeite|lerne|spiele|spreche|besuche|treffe|habe|bin|kann|möchte|muss|sollte|soll|war|konnte|bleibe|laufe|wohne|komme|verbringe)$/u
        : /^(?:er|man|sie)$/u.test(who)
          ? /^(?:geht|fährt|schreibt|liest|steht|macht|arbeitet|lernt|spielt|spricht|besucht|trifft|hat|ist|kann|möchte|muss|sollte|soll|war|konnte|bleibt|läuft|wohnt|kommt|verbringt)$/u
          : /^(?:gehen|fahren|schreiben|lesen|stehen|machen|arbeiten|lernen|spielen|sprechen|besuchen|treffen|haben|sind|können|möchten|müssen|sollten|sollen|waren|konnten|bleiben|laufen|wohnen|kommen|verbringen)$/u;
    if (ok.test(v))
      add(
        "dePositionTwo",
        topic.indices![2]![0],
        topic[2]!,
        v + " " + who,
        topic[1],
      );
  }
  // The writer may already have moved the main verb. A time clause
  // with an explicit finite end still needs a comma before that verb.
  const temporal =
    /^(Seit|Seitdem|Weil|Wenn|Obwohl|Als|Bevor|Nachdem|Solange|Sobald|Falls) (?:ich|wir|sie|er|es|man|du) (?:(?:in \p{Lu}[\p{L}-]+|an der Universität|in der Stadt|auf dem Land|zu Hause|von zu Hause|hier|dort|wieder|heute|schon|länger|allein|noch|nicht|mehr|weniger|oft|zusammen|viel|genug|Zeit|Geld|Deutsch|Englisch|müde|krank|fertig) ){1,6}(wohne|wohnen|wohnt|lebe|leben|lebt|war|waren|bin|sind|hatte|hatten|hätte|hätten|ist|hat|habe|haben|lerne|lernen|arbeite|arbeiten|kam|komme|kamen|kommen|gehe|gehen) (?=(?:konnte|könnte|können|konnten|kann|muss|müssen|möchte|möchten|habe|haben|hat|bin|ist|sind|hatte|war|werde|werden|würde|würden|fahre|fahren|gehe|gehen|spreche|sprechen|lerne|lernen|arbeite|arbeiten|mache|machen|trinke|bleibe|bleiben|esse|will|wollen) (?:ich|wir|er|sie|man|es|du)\b)/du.exec(
      s,
    );
  if (temporal)
    add("deIntroBoundary", temporal.indices![2]![1], " ", ", ", temporal[1]);
  const time =
    /^(Weil|Wenn|Obwohl|Seit|Seitdem|Bevor|Nachdem|Als|Falls|Sobald) (?:ich|wir|sie|er|es|man) (?:[\p{L}-]+ ){1,9}?(wohne|wohnen|lebe|leben|war|waren|bin|sind|hatte|hatten|hätte|hätten|ist|hat|habe|haben|lerne|lernen|arbeite|arbeiten|kam|komme|kamen|kommen|gehe|gehen)(,?) ((ich|wir|er|sie|man) (konnte|könnte|können|konnten|kann|muss|müssen|möchte|möchten|habe|haben|hat|bin|ist|sind|hatte|war|werde|werden|würde|würden|fahre|fahren|gehe|gehen|spreche|sprechen|lerne|lernen|arbeite|arbeiten|mache|machen|trinke|bleibe|bleiben|esse|will|wollen)) /du.exec(
      s,
    );
  if (
    time &&
    !/\b(?:und|oder|ob|dass|weil|wenn)\b/u.test(
      time[0].slice(time[1]!.length + 1),
    )
  ) {
    if (!time[3])
      add("deIntroBoundary", time.indices![2]![1], " ", ", ", time[1]);
    add(
      "deInitial",
      time.indices![4]![0],
      time[4]!,
      time[6] + " " + time[5],
      time[1],
    );
  }
  // Only name a language in the explicit setting where it is learnt
  // or used daily. Leave adverbial deutsch and adjective phrases alone.
  const name =
    /\b(?:in (Deutschland|England|Frankreich|Italien|Spanien|Österreich) (?:lebe|wohne|arbeite|bin|studiere),? (?:ich spreche|spreche ich)|(?:lerne|lernt|lernen) (?:jetzt|hier|dort)) (?:jeden Tag |täglich |fast jeden Tag |auch |nur )?(deutsch|englisch|französisch|italienisch|spanisch)$/du.exec(
      s,
    );
  if (name) {
    const word = name[2]!;
    add(
      "deLanguageNoun",
      name.indices![2]![0],
      word,
      word[0]!.toUpperCase() + word.slice(1),
      word[0]!.toUpperCase() + word.slice(1),
    );
  }
}

// Distinguish E-Mail from a coating of Email. Restrict changes to
// correspondence and use the explicit auxiliary to identify a participle.
function correspondence(s: string, add: Offer) {
  const letter =
    /(?:[Dd]anke für|[Dd]ank für|geschrieben|[Ss]ie erhalten|[Ss]chicken Sie|[Ss]enden Sie|[Ss]chick mir|[Ss]chreiben Sie|antworte auf|[Hh]abe|[Hh]aben) (?:mir |uns |Ihnen |dir |euch |gestern |heute |schon ){0,3}(?:Ihre|deine|die|meine|unsere|eine|seine|ihre|eure|eine kurze|eine neue|eine weitere|eine lange) (Email)(?=,|$| (?:von|an|über|mit|geschrieben|gesendet|geschickt|erhalten|gelesen|bekommen|beantwortet|und|zu|vom)\b)/du.exec(
      s,
    );
  // A later correspondence verb also disambiguates the word when the
  // sentence opens with a modal. Keep references to enamel unchanged.
  const message =
    letter ??
    /(?:^| )(?:eine|die|Ihre|eine kurze|eine neue|meine|deine|unsere) (Email)(?= (?:schreiben|versenden|beantworten|weiterleiten|lesen|verfassen|öffnen|löschen|ausdrucken)(?:$|[ ,]))/du.exec(
      s,
    );
  if (message) add("deMail", message.indices![1]![0], "Email", "E-Mail");
  const verbs: Record<string, string> = {
    angeruft: "angerufen",
    angeruffen: "angerufen",
    eingeladet: "eingeladen",
    eingeladt: "eingeladen",
    geschreibt: "geschrieben",
    geschriebt: "geschrieben",
    genohmen: "genommen",
    getrinkt: "getrunken",
    gefahrt: "gefahren",
    getrefft: "getroffen",
    abgefahrt: "abgefahren",
    aufgesteht: "aufgestanden",
    angefangt: "angefangen",
    angefanget: "angefangen",
    gesprecht: "gesprochen",
    geseht: "gesehen",
    gelest: "gelesen",
    gegeht: "gegangen",
    gekommt: "gekommen",
  };
  for (const m of s.matchAll(
    /(?:^| )([a-zäöüß]+)(?=$|,| (?:und|aber|oder|weil|obwohl|als|habe|hat|haben|hast|bin|ist|sind|hatte|hatten|war|waren|wurde|wurden|wird|werden)\b)/dgu,
  )) {
    const word = m[1]!;
    // Keine wörtliche Sitz-Korrektur für Prüfungen: Die Rückfrage im
    // freien Schreiben entscheidet erst, ob schreiben oder ablegen passt.
    if (word === "gesitzt" && examSittingContext(s)) continue;
    const listed = Object.hasOwn(verbs, word);
    const form = listed
      ? null
      : intendedParticiple(
          word,
          s.slice(0, m.indices![1]![0]),
          s.slice(m.indices![1]![1]),
        );
    // A second finite verb after und may only look like a participle.
    // "gesitzt" cannot be a finite verb. The exam reading was excluded above.
    if (
      form &&
      word !== "gesitzt" &&
      /(?:^| )(?:und|oder|aber|denn|sondern) (?:[\p{L}-]+ ){0,4}$/u.test(
        s.slice(0, m.indices![1]![0]).split(/[,;:]/u).at(-1)!,
      ) &&
      !/(?:^| )(?:hab(?:e|en|t)|hat|hast|hatten?|bin|bist|ist|sind|seid|war|waren) (?:(?!(?:und|oder|aber|denn|sondern) )[\p{L}-]+ ){0,8}$/u.test(
        s.slice(0, m.indices![1]![0]),
      )
    )
      continue;
    if (
      (!listed && !form) ||
      (!/(?:^| )(?:hab(?:e|en|t)|hat|hast|hatte|hatten|bin|bist|ist|sind|seid|war|waren|hätte|hätten|wurde|wurden|werden|wird) (?:[\p{L}-]+ ){0,10}$/iu.test(
        s.slice(0, m.indices![1]![0]).replace(dayOfMonth, "Tag"),
      ) &&
        !/^ (?:habe|hat|haben|hast|bin|ist|sind|hatte|hatten|war|waren|wurde|wurden|wird|werden)\b/u.test(
          s.slice(m.indices![1]![1]),
        ))
    )
      continue;
    const right = form?.right ?? verbs[word]!;
    add(
      form?.weak ? "deWeakParticiple" : "dePart",
      m.indices![1]![0],
      word,
      right,
      right,
    );
  }
}

// Separate the signal for a content clause from a relative pronoun.
// A complete subject and a final predicate are required after das/dass.
function clauses(s: string, add: Offer) {
  for (const m of s.matchAll(
    /(?:^| )(glauben|glaubt|denke|denken|wissen|weiß|sagt|sagen|hoffe|hoffen|zeigt|zeigen|festgestellt|herausgefunden|berichtet|gesagt|gewusst|fest|besteht darin|liegt darin|ist wichtig|ist klar|ist bekannt|hat gezeigt|zum Ergebnis|zu (?:dem|den|diesem|einem) (?:Ergebnis|Schluss)|lässt sich nicht ausschließen|ausschließen|[Ee]in (?:Vor|Nach)teil ist|[Dd]as Problem ist|[Dd]ie Tatsache)(,?) (das|dass) ((?:man|er|sie|es|ich|wir|ihr|Sie|du|(?:die|der|das|mein|meine|unsere|ein|eine|viele|alle|mehrere|immer mehr|die meisten) (?:[\p{Ll}]+ )?\p{Lu}[\p{L}-]*) (?:[\p{L}-]+ ){0,11}?(?:ist|sind|war|waren|kann|können|muss|müssen|wird|werden|hat|haben|hatte|hatten|soll|sollen|gibt|fehlt|fehlen|kostet|kosten|ausreichen|ausreicht|beruht|beruhen|studieren|arbeiten|lernen|leben|brauchen|bleibt|kommt|kommen|wohnt|wohnen|steigt|steigen|sinkt|sinken|stimmt|stimmen|hilft|helfen|wäre|hätte|funktioniert|funktionieren))(?=,|$| (?:und|aber|zeigt|zeigen|bleibt|bedeutet|macht|führt)\b)/dgu,
  )) {
    const hook = m[1]!,
      word = m[3]!,
      i = m.indices![3]![0];
    // Das as an object can head a relative clause after a neuter noun.
    if (
      word === "das" &&
      ((/\bErgebnis$/u.test(hook) &&
        !/^die (?:Ergebnisse|Daten|Zahlen|Maßnahmen|Kosten|Methoden) (?:nicht |noch |wirklich |bereits )?(?:ausreichen|steigen|sinken|stimmen|funktionieren|fehlen)$/u.test(
          m[4]!,
        )) ||
        /^(?:man|ich|wir|er|sie|du) (?:gesehen|gehabt|gekauft|gemeint|bestellt|vermisst|besucht|gesucht|gefunden|erwartet|verstanden|gewollt|bekommen|gemacht|gesagt|gewusst|gelesen|gehört|braucht|brauchen|kennt|kennen|mag|liebt|sieht|sehen|meint|versteht|verstehen|will|wollen|habe|hat|haben|ist|sind)\b/u.test(
          m[4]!,
        ))
    )
      continue;
    // "zu dem Ergebnis, das": the noun itself announces the content. Behind
    // a verb, das can still go back to an object in front of it.
    if (
      word === "das" &&
      /^(?:hat )?\p{Ll}+$/u.test(hook) &&
      relativeDas(s.slice(0, i).replace(/,? $/u, ""), m[4]!)
    )
      continue;
    if (word === "das")
      add(
        "deContentClause",
        m[2] ? i : i - 1,
        m[2] ? "das" : " das",
        m[2] ? "dass" : ", dass",
        hook,
      );
    else if (!m[2]) add("deBoundary", i - 1, " ", ", ", "dass");
  }
  // Neither optional relative commas nor a conjunction between two
  // questions is introduced by this narrowly scoped reporting check.
  for (const m of s.matchAll(
    /(?:^| )(?:[Ff]rage (?:ist|bleibt)|[Ff]rage beschäftigen|[Ff]rage befasst|[Ff]rage beantwortet|[Ff]rage stellen|[Ff]rage klären|[Gg]ründe|[Gg]rund|zeigen|zeigt|weiß|wissen|wusste|verstanden|erklärt|erklären) (wie|warum|ob|wann|wo|wer|welche|wohin) (?=(?:[\p{L}-]+ ){1,11}(?:ist|sind|hat|haben|gibt|war|waren|kann|können|werden|wird|soll|sollen|muss|müssen|kommt|kommen|zieht|ziehen|überwiegt|überwiegen|steigt|steigen|arbeiten|leben|wohnen|studieren|bleiben|hilft|helfen|macht|machen|verdient|verdienen|kostet|kosten|anbietet|bekommt|lernen|besuchen|eintritt|beginnt|endet|dauert|stimmt|lohnt)(?:$|,))/dgu,
  )) {
    // Wie can be a short comparison. A reporting phrase and an adjective
    // or an explicit subject identify the indirect question here.
    const wh = m[1]!,
      body = s.slice(m.indices![1]![1] + 1);
    if (
      wh === "wie" &&
      !/^(?:(?:wichtig|viel|schnell|oft|groß|gut|sinnvoll|teuer|schwierig|notwendig|lange|weit|stark|man|wir|er|sie|es|ich|die|der|das|viele) )/u.test(
        body,
      )
    )
      continue;
    if (/^(?:[Gg]ründe?| [Gg]ründe?) /u.test(m[0]) && wh !== "warum") continue;
    add("deBoundary", m.indices![1]![0] - 1, " ", ", ", wh);
  }
  // Complete comparisons contain their own finite verb. Preserve a short
  // comparison (mehr Plätze als erwartet) and an als time phrase.
  for (const m of s.matchAll(
    / (als) (?=(?:ich|wir|man|er|sie|du) (?:es |zuvor |ursprünglich |zunächst |damals |eigentlich |selbst |je |noch )*(?:erwartet|gedacht|vermutet|angenommen|geplant|gehofft|geglaubt|befürchtet|geschätzt|vorgesehen|gewollt) (?:hatte|hatten|haben|hast|hat|hätte|hätten|habe)(?:$|,))/dgu,
  )) {
    if (
      s[m.index! - 1] !== "," &&
      /\b(?:mehr|weniger|größer|kleiner|schwieriger|einfacher|besser|schlechter|schneller|langsamer|teurer|günstiger|früher|später|häufiger|höher|länger|kürzer|leichter|schwerer)\b[^,]{0,88}$/u.test(
        s.slice(0, m.index),
      )
    )
      add("deCompared", m.index!, " als", ", als", "als");
  }
  // In a conditional without wenn, the outer result follows the last
  // verb of the embedded content clause, not the first participle.
  // A second-person predicate terminates the complement in exactly
  // the same position as a third-person verb in a conditional.
  const past =
    /^(?:Hätte|Hätten|Wäre|Wären) (?:ich|wir|er|sie|man|du) (?:[\p{Ll}]+ ){0,4}(?:gewusst|gedacht|erfahren|gesehen|gehört|geahnt|erkannt|gelesen|verstanden),? (dass|ob|wie|wann) (?:[\p{L}-]+ ){1,11}(?:ist|war|wäre|hatte|sind|hat|wird|waren|kommt|kommst|kommen|bist|warst|hast|hattest|willst|kannst|musst|wirst|bleibst|gehst|arbeitest|brauchst|beginnt|dauert|kostet|würde|kann|muss)(,?) (hätte|hätten|wäre|wären|würde|würden) (?:ich|wir|er|sie|man|du) /du.exec(
      s,
    );
  if (past) {
    // Restore either or both sides without duplicating an existing comma.
    const a = past.indices![1]![0] - 1;
    if (s[a - 1] !== ",") add("deBoundary", a, " ", ", ", past[1]);
    if (!past[2])
      add("deClosingGroup", past.indices![3]![0] - 1, " ", ", ", past[1]);
  }
}

// Capture only complete expanded infinitives. Retain joined and separate
// spellings of kennenlernen. Never split the verb of a modal construction.
function infinitives(s: string, add: Offer) {
  const purpose =
    /^(Um|Ohne|Statt|Anstatt) (?:[\p{L}-]+ ){1,11}(?:zu [\p{Ll}]+n|(?:vor|ab|an|mit|um|aus|auf|ein|zurück|weiter)zu[\p{Ll}]+n) (muss|müssen|kann|können|könnte|könnten|soll|sollen|sollte|sollten|ist|sind|hat|haben|braucht|brauchen|wird|werden|würden|würde|will|wollen|gehe|gehen|lerne|lernen|arbeitet|arbeiten|empfiehlt) /du.exec(
      s,
    );
  // "Um acht Uhr zu frühstücken ist schön": here the infinitive is the subject
  // and um belongs to the time. Only a subject of its own proves a second clause.
  const ownSubject =
    /^(?:ich|du|er|sie|es|wir|ihr|man|Sie|jeder|jede|alle|niemand|keiner|jemand|viele|einige)(?!\p{L})|^(?:(?:der|die|das|k?eine?|(?:mein|dein|sein|ihr|unser|euer|unsr|eur)e?|diese[rs]?|viele?|mehr|genug) )?(?:\p{Ll}+e[nrs]? )*\p{Lu}[\p{L}-]+ (?!(?:von|für|aus|mit|in|an|auf|und|oder|zu|als|wie)(?!\p{L}))\p{L}/u;
  if (
    purpose &&
    (purpose[1] !== "Um" ||
      !/^(?:ist|sind|wird|kann|könnte|soll|sollte)$/u.test(purpose[2]!) ||
      ownSubject.test(s.slice(purpose[0].length)))
  )
    add("deIntroBoundary", purpose.indices![2]![0] - 1, " ", ", ", purpose[1]);
  for (const m of s.matchAll(
    /(?:^| )((?:[Ii]ch freue mich|[Ww]ir freuen uns|freue mich|freuen uns)|(?:mich|uns|sich) entschieden|(?:mich|uns|sich) entschlossen|beschlossen|entschieden|geplant|vorgenommen|vergessen|versucht|versprochen|[Pp]lane|[Pp]lanen|[Vv]ersuche|[Vv]ersuchen|(?:ist|war|wäre|bleibt) (?:sehr |besonders |nicht |wirklich |auch )?(?:wichtig|schwierig|einfach|sinnvoll|leicht|möglich|unmöglich|notwendig|besser|schwer|richtig|schön|gut|hilfreich|ratsam|entscheidend|nötig)|(?:wichtig|schwierig|leicht|notwendig|gut|einfach|sinnvoll|schwer|besser|möglich) ist|fällt (?:es )?(?:einem|uns|mir|ihm|ihr|ihnen)(?: schwer| leicht)?)(,?) ((?:[\p{L}-]+ ){1,9}?(?:zu [\p{Ll}]+n|(?:vor|ab|an|nach|mit|um|aus|auf|ein|zurück|kennen|weiter)zu[\p{Ll}]+n))(?=$|,| (?:weil|wenn|obwohl|die|der|das|und (?:hoffe|freue|möchte|bedanke|wünsche|werde|bitte|warte|danke|schreibe|hoffen|freuen|möchten|werden|bedanken|bitten|danken|wünschen))\b)/dgu,
  )) {
    const cue = m[1]!,
      body = m[3]!;
    // In "Wie schwer ist es eine Arbeit zu finden?" the pronoun es still
    // belongs to the first clause, so the boundary is not before it.
    if (/ ist$/u.test(cue) && /^es /u.test(body)) continue;
    // "Was planen Sie zu tun?": the question word belongs to the zu verb.
    if (
      /^\s*(?:Was|Wen|Wem|Wo|Wohin|Woher|Wann|Wie|Welche[nmrs]?)\b[^,]*$/u.test(
        s.slice(0, m.index! + m[0].length),
      )
    )
      continue;
    // "Die Realität ist schwer von der Welt der Träume zu unterscheiden":
    // the subject is what one distinguishes. Only es announces a zu clause.
    if (
      /(?:^| )(?:schwer|leicht|einfach|schwierig|gut|angenehm|kaum|interessant)$/iu.test(
        cue,
      ) &&
      !/(?:^|[ ,])es(?= )/iu.test(s.slice(0, m.index! + m[0].length))
    )
      continue;
    // "Besonders gut ist der Turm bei Nacht zu sehen" has one clause: ist
    // and zu sehen form its predicate.
    if (
      / ist$/u.test(cue) &&
      / zu (?:sehen|hören|finden|spüren|merken|erkennen|verstehen|erreichen|lesen|sprechen|bemerken|beobachten|erklären)$/u.test(
        body,
      )
    )
      continue;
    // With versuchen and versprechen the infinitive can form part of
    // a complex predicate (§73 E4). Preserve either reading. Close an
    // already marked clause only when the following predicate is clear.
    if (!m[2] && /^(?:versuch(?:t|e|en)|versprochen)$/iu.test(cue)) continue;
    // In "freue mich auf ..." the governing preposition may need its
    // own pronominal adverb. Never place the comma before the preposition.
    if (/freu(?:e|en) (?:mich|uns)$/u.test(cue) && /^(?:auf|über) /u.test(body))
      continue;
    if (
      /\b(?:hat|habe|haben|hatte|hatten|ist|sind|war|waren|wird|werden|kann|muss|weil|oder|ob|dass|wenn|damit|um|und|zu)\b/u.test(
        body.split(/ zu /u)[0]!,
      )
    )
      continue;
    // Do not separate a predicate from its own complement in "Das ist
    // schwer zu verstehen" or a subject in a straightforward inversion.
    if (
      !/^(?:ein[e]?(?:n|m|r|s)? |mein(?:e|en|em|er|es)? |unsere?n? |Ihre?n? |das |die |den |dem |der |diese[snrm]? |etwas |nichts |alles |mehr |weniger |keine? |ih[nm] |ihnen |ihr |mich |uns |euch |es |Sie |sie |sich |dich |dir |mir |Ihnen |dort |hier |nach |für |im |in |zu Hause |mit |auf |an |von |ohne |am |ab |jeden |jede |neue |morgen |heute |regelmäßig |pünktlich |[A-ZÄÖÜ]\p{Ll}+ )/u.test(
        body,
      )
    )
      continue;
    const [a, b] = m.indices![3]!;
    if (!m[2]) add("deInfinitiveGroup", a - 1, " ", ", ", cue);
    if (
      /^ und (?:hoffe|freue|möchte|bedanke|wünsche|werde|bitte|warte|danke|schreibe|hoffen|freuen|möchten|werden|bedanken|bitten|danken|wünschen)\b/u.test(
        s.slice(b),
      ) &&
      !/^,(?:[^,]+)$/u.test(s.slice(b))
    )
      add("deClosingGroup", b, " ", ", ", "zu");
  }
  const relative =
    /\b(ein(?:e|en|em)?|die|den|das) (?:[\p{Ll}]+ )?(?:Wohnung|Arbeit|Stelle|Unterkunft|Schule|Lösung|Methode|Person|Aufgabe|Haus|Zimmer|Hotel|Auto|Angebot|Projekt|Buch|Praktikum|Kurs|Arzt|Termin|Job|Freund) zu (?:finden|bekommen|mieten|kaufen|wählen|buchen) (die|der|das) (?=(?:nicht |auch |wirklich |sehr |noch |zu |besonders |für [\p{L}]+ ){0,4}(?:teuer|gut|günstig|schwierig|geeignet|wichtig|groß|klein|einfach|bezahlbar|interessant|passend|sicher|attraktiv|möglich) (?:ist|wäre|war|bleibt)$)/du.exec(
      s,
    );
  if (relative)
    add("deBoundary", relative.indices![2]![0] - 1, " ", ", ", relative[2]);
}

// Separate the noun governing the main verb from the subject of a
// subordinate clause. Multiple local forms must keep the original tense.
function changes(s: string, add: Offer) {
  // A fronted object may have an unrelated singular subject. Require an
  // explicit past passive with a plural subject and no intervening noun.
  for (const m of s.matchAll(
    /(?:^|(?:,? (?:aber|und|doch|sondern) ))((?:[Dd]ie|[Dd]iese|[Uu]nsere|[Ii]hre|[Mm]eine) (?:neuen |ersten |letzten |wichtigsten |vorliegenden )?(?:Daten|Zahlen|Berichte|Pläne|Ergebnisse|Vorschläge|Maßnahmen|Regeln|Informationen|Entscheidungen|Änderungen|Fragen|Unterlagen|Anträge|Dokumente|Briefe|Bücher|Kurse|Nachrichten|Termine|Projekte|Antworten|Bewerbungen)) (wurde) (?=(?:(?:schon|bereits|noch|nicht|gestern|heute|bisher|endlich|leider|erst|nie|später|dann|inzwischen|kürzlich|sorgfältig) ){0,4}(?:ausgewertet|erhoben|analysiert|bearbeitet|veröffentlicht|geprüft|beschlossen|beantwortet|empfohlen|vorgelegt|genehmigt|abgelehnt|besprochen|abgesagt|verschoben|abgeschickt|eingeführt|eingereicht|geschrieben|verglichen|überarbeitet|gesammelt|vorgestellt|vorgeschlagen|genannt|untersucht|gefunden|gemacht|gelesen|gelöscht|gespeichert)(?=$|,| (?:aber|und|doch|obwohl|weil)\b))/dgu,
  )) {
    add("deVerbNumber", m.indices![2]![0], m[2]!, "wurden", m[1]);
  }
  const number: Record<string, string> = {
    fährt: "fahren",
    zieht: "ziehen",
    geht: "gehen",
    lebt: "leben",
    wohnt: "wohnen",
    arbeitet: "arbeiten",
    lernt: "lernen",
    spricht: "sprechen",
    sucht: "suchen",
    verbringt: "verbringen",
    ist: "sind",
    war: "waren",
    hat: "haben",
    will: "wollen",
    muss: "müssen",
    kann: "können",
    überwiegt: "überwiegen",
    macht: "machen",
    studiert: "studieren",
    bleibt: "bleiben",
  };
  for (const m of s.matchAll(
    /(?:^| (?:dass|das|weil|obwohl|ob|wenn|warum|daher|da) )((?:[Dd]ie meisten|[Ii]mmer mehr|[Vv]iele|[Mm]ehrere|[Ee]inige|[Aa]lle|[Zz]ahlreiche|[Mm]anche|[Ww]enige) (?:junge |ältere |neue |andere )?(?:Menschen|Leute|Personen|Kinder|Bewohner|Familien|Studenten|Studierende|Arbeitnehmer|Schüler|Teilnehmer|Kunden|Mitglieder|Eltern|Freunde)) ((?:(?:in (?:der|meiner|dieser|unserer|seiner|ihrer|einer) (?:Stadt|Region|Schule|Gruppe|Klasse|Familie|Firma|Straße|Nähe)|in (?:Deutschland|Berlin|Hamburg|Österreich)|auf dem Land|in die Stadt|in eine (?:andere |neue )?Stadt|im Ausland|ins Ausland|von zu Hause|nach Hause|zu Hause|nicht|mehr|hier|dort|immer|heute|oft|auch|noch|kein Geld|genug Geld|ausreichend Geld|Zeit|viel Zeit|genug Zeit) ){0,4})(fährt|zieht|geht|lebt|wohnt|arbeitet|lernt|spricht|sucht|verbringt|ist|war|hat|will|muss|kann|macht|studiert|bleibt)(?= |,|$)/dgu,
  )) {
    const [offset, end] = m.indices![3]!,
      body = s.slice(end),
      head = m[1]!,
      v = m[3]!;
    // Inverted object and impersonal clauses can carry a singular subject.
    if (
      m.index === 0 &&
      !/^ (?:mit |an |auf |in |zu |von |zur |zum |heute |täglich |gern |regelmäßig |nicht |gern$|am |zurück|dort|hier|jedes |über |mehr |bei |jeden |nach |für |oft |aus |unter |eine? |[a-z]+en$)/u.test(
        body,
      )
    )
      continue;
    if (
      m.index !== 0 &&
      !/^(?:$|,| (?:und|aber|weil|obwohl|wenn|dass)\b)/u.test(body)
    )
      continue;
    add("deVerbNumber", offset, v, number[v]!, head);
  }
  for (const m of s.matchAll(
    /(?:^| )(?:[Dd]ass?|[Ww]eil|[Oo]bwohl|[Ww]enn|[Oo]b) (man) (?:[\p{L}-]+ ){1,9}?(?:lernen|machen|verbessern|sprechen|verstehen|arbeiten|studieren|erreichen|nutzen|finden|sehen|kaufen|bleiben|kommen|fahren|helfen|bekommen|bezahlen) (können|müssen|sollen|dürfen|wollen)(?=$|,| (?:und|aber) )/dgu,
  )) {
    if (
      // "dass man hier habe fahren können": the auxiliary comes first there.
      /\b(?:und|oder|wird|werde|werden|würde|kann|muss|soll|sollte|hat|habe|hatte|hätte|ließ|lässt)\b/u.test(
        m[0],
      )
    )
      continue;
    const form: Record<string, string> = {
      können: "kann",
      müssen: "muss",
      sollen: "soll",
      dürfen: "darf",
      wollen: "will",
    };
    add("deVerbNumber", m.indices![2]![0], m[2]!, form[m[2]!]!, "man");
  }
  // A reciprocal comparison has two plural noun groups in either order.
  for (const m of s.matchAll(
    /(?:^| )(?:ob|dass|das|wenn|weil) (die (?:Vorteile|Nachteile|Risiken|Chancen|Kosten|Einnahmen|Ausgaben)) (?:die (?:Vorteile|Nachteile|Risiken|Chancen|Kosten|Einnahmen|Ausgaben) )?(?:deutlich |hier |insgesamt )?(überwiegt)(?=$|,)/dgu,
  ))
    add("deVerbNumber", m.indices![2]![0], "überwiegt", "überwiegen", m[1]);
  for (const m of s.matchAll(
    /(?:^| )(?:dass|weil|ob|das|obwohl) ((?:die (?:Situation|Lage|Zahl|Nachfrage|Qualität|Regierung|Gesellschaft|Stadt|Wirtschaft)|das (?:Leben|Wetter|Ergebnis|Verhalten)|der (?:Markt|Preis|Zustand))) sich (?:[\p{L}-]+ ){0,8}(?:verschlechtert|verbessert|geändert|entwickelt|verändert|erhöht|verringert|verdoppelt|stabilisiert|erholt) (haben|hatten)(?=$|,)/dgu,
  )) {
    if (!/\b(?:und|oder|wird|werden|muss|kann|könnte)\b/u.test(m[0]))
      add(
        "deVerbNumber",
        m.indices![2]![0],
        m[2]!,
        m[2] === "haben" ? "hat" : "hatte",
        m[1],
      );
  }
  // The preposition of beruht/basiert is not that of sich stützen.
  for (const m of s.matchAll(
    /(?:^| )auf ((?:falsch|richtig|neu|unvollständig|zuverlässig|wissenschaftlich|ungenau|sicher|unsicher|aktuell|unterschiedlich|fragwürdig|empirisch|konkret|alt|unbewiesen|unzutreffend|veraltet|persönlich)e) (?:Annahmen|Daten|Vermutungen|Ergebnissen|Fakten|Informationen|Erfahrungen|Aussagen|Studien|Zahlen|Beobachtungen|Schätzungen|Gründen) (beruht|beruhen|basiert|basieren|basierte|basierten|beruhte|beruhten)(?=$|,)/dgu,
  )) {
    add("deBasedOn", m.indices![1]![0], m[1]!, m[1] + "n", m[2]);
  }
}

function relativeClauses(s: string, add: Offer) {
  // Two neighbouring predicates give the boundaries of a short relative
  // clause. A missing comma cannot by itself establish either predicate.
  const rel =
    /^((?:(?:[Dd]ie|[Ee]ine|[Mm]eine|[Uu]nsere|[Dd]iese) (?:Frau|Nachbarin|Freundin|Kollegin|Lehrerin|Mitarbeiterin|Ärztin)|(?:Der|Ein|Mein|Unser|Dieser) (?:Mann|Nachbar|Freund|Kollege|Lehrer|Mitarbeiter|Arzt)))(,?) (die|der) ((?:(?:neben|bei|mit|über|unter|gegenüber von) (?:mir|dir|uns|euch|ihm|ihr)|hier|dort|nebenan|in der Nähe|im Ausland|in der Stadt|in \p{Lu}\p{Ll}+|seit Jahren) (?:wohnt|arbeitet|lebt|sitzt|steht|studiert))(,?) (?=(?:ist|war|hat|hatte|kann|hilft|half|arbeitet|wohnt|sagt|sagte|kommt|möchte|macht|fährt|braucht|heißt) (?!er |sie |wir |es |der |die |das ))/du.exec(
      s,
    );
  const object =
    /^((?:Das|Dieses|Ein|Mein|Unser) (?:Buch|Geschenk|Bild|Hotel|Angebot|Restaurant|Spiel|Programm|Modell|Produkt|Projekt|Gerät|Auto|Haus|Zimmer|Thema|Problem))(,?) (das) ((?:du (?:mir |uns |ihm |ihr )?(?:gestern |neulich |damals |schon )?(?:empfohlen|gegeben|gezeigt|gekauft|geschickt|geschenkt|erklärt|vorgeschlagen|beschrieben|genannt|erwähnt) hast|(?:ich|wir|er|sie) (?:dir |Ihnen |euch |ihm |ihr |mir |uns )?(?:gestern |neulich |damals |schon )?(?:empfohlen|gegeben|gezeigt|gekauft|geschickt|gelesen|gesehen|gebucht|vorgeschlagen|erwähnt) (?:habe|hat|haben)))(,?) (?=(?:ist|war|hat|hatte|gefällt|gefallen|gefiel|liegt|kostet|funktioniert|steht|bleibt|passt) (?!er |sie |wir |es |der |die |das ))/du.exec(
      s,
    );
  const segment = rel ?? object;
  if (segment) {
    if (!segment[2])
      add("deParenthesis", segment.indices![1]![1], " ", ", ", segment[3]);
    if (!segment[5])
      add("deParenthesis", segment.indices![4]![1], " ", ", ", segment[3]);
  }
  const people =
    /^((?:Die Zahl der |Die Anzahl der |Die |Viele |Alle |Einige |Unsere |Meine )(?:Menschen|Leute|Kinder|Personen|Schüler|Studenten|Mitglieder|Teilnehmer|Eltern|Bewohner|Frauen|Männer|Gäste|Arbeitnehmer|Kollegen|Mitarbeiter))(,?) die ((?:(?:im Ausland|in der Stadt|auf dem Land|zu Hause|von zu Hause|in Deutschland|in Berlin|an der Universität|in dieser Region|in der Nähe|in der Schule|bei uns|hier|dort|heute|oft|noch|immer|zusammen|nicht|allein|gern|gut|mehr|jeden Tag) ){1,5})(lebt|leben|arbeitet|arbeiten|wohnt|wohnen|spielt|spielen|studiert|studieren|bleibt|bleiben|fährt|fahren|lernt|lernen|ist|sind)(,?) (ist|sind|war|waren|hat|haben|brauchen|wollen|können|finden|fahren|bekommen|spielen|nehmen|gehen|leben|verbringen|arbeiten|bleiben|lernen) /du.exec(
      s,
    );
  if (people) {
    const inner = people[4]!,
      outer = people[6]!,
      at = people.indices![6]![0],
      head = people[1]!;
    // A modal such as wollen can still be part of the relative
    // clause. Require explicit closure or a non-modal main predicate.
    if (
      !people[5] &&
      /^(?:wollen|können|bleiben|gehen|lernen|fahren|haben)$/u.test(outer) &&
      (/^(?:wollen|können|bleiben|gehen|lernen|fahren)$/u.test(outer) ||
        /^ (?:und|oder)\b|^[^,]{1,35}, (?:haben|sind|war|kann|werden)\b/u.test(
          s.slice(at + outer.length),
        ))
    )
      return;
    if (!people[2]) add("deParenthesis", head.length, " ", ", ", "die");
    if (!people[5]) add("deParenthesis", at - 1, " ", ", ", "die");
    const plural: Record<string, string> = {
      lebt: "leben",
      arbeitet: "arbeiten",
      wohnt: "wohnen",
      spielt: "spielen",
      studiert: "studieren",
      bleibt: "bleiben",
      fährt: "fahren",
      lernt: "lernen",
      ist: "sind",
    };
    if (plural[inner])
      add(
        "deVerbNumber",
        people.indices![4]![0],
        inner,
        plural[inner]!,
        head.split(" ").at(-1),
      );
    if (
      /^Die (An)?[zZ]ahl der /u.test(head) &&
      /^ (?:stark |deutlich |erheblich |wieder |weiter |leicht |schnell |langsam |inzwischen |spürbar |stetig |ständig )*(?:gestiegen|gesunken|gewachsen|zurückgegangen|gefallen|höher|niedriger|kleiner|größer)/u.test(
        s.slice(at + outer.length),
      )
    ) {
      const singular: Record<string, string> = {
        sind: "ist",
        waren: "war",
        haben: "hat",
      };
      if (singular[outer])
        add(
          "deHead",
          at,
          outer,
          singular[outer]!,
          head.split(" ").slice(0, 2).join(" "),
        );
    }
  }
  const fact =
    /^(Die Tatsache|Die Annahme|Die Behauptung|Die Vermutung|Die Beobachtung),? (das|dass) (?:[\p{L}-]+ ){1,10}?(?:studieren|leben|arbeiten|lernen|kommen|bleiben|gehen|fahren|ziehen|wollen|können|müssen|werden|hat|sind|haben|ist|steigt|steigen|sinkt|sinken)(,?) (zeigt|zeigen|bestätigt|bestätigen|erklärt|erklären|belegt|belegen)(?=,? (?:wie|warum|ob|dass|weshalb) )/du.exec(
      s,
    );
  if (fact) {
    const at = fact.indices![4]![0],
      v = fact[4]!;
    if (!fact[3]) add("deClosingGroup", at - 1, " ", ", ", "dass");
    if (v.endsWith("en")) add("deHead", at, v, v.slice(0, -2) + "t", fact[1]);
  }
  // A relative clause modifying a preceding plural passive. Stop before a
  // determiner with its own noun or a further main-clause subject.
  const relative =
    /\b(?:Maßnahmen|Regelungen|Bedingungen|Lösungen|Angebote|Projekte|Regeln|Programme|Kurse|Produkte|Arbeitsplätze|Möglichkeiten) (?:getroffen|ergriffen|geschaffen|angeboten|entwickelt|vorgeschlagen|eingeführt|gefunden|umgesetzt|geplant|verabschiedet|beschlossen|finanziert) (?:werden|wurden|worden|worden sind) (die) (?=(?:allen|uns|jedem|vielen|den Kindern|ihnen|den Menschen|niemandem|der Umwelt) (?:dauerhaft |wirklich |auch |weiter )?(?:helfen|zugutekommen|nützen|schaden|gefallen|fehlen)$)/du.exec(
      s,
    );
  if (relative)
    add("deBoundary", relative.indices![1]![0] - 1, " ", ", ", "die");
  const degree =
    /^Je (?:[\p{L}-]+ ){1,10}(desto|umso) (?:[\p{Ll}]+er|mehr|weniger) /du.exec(
      s,
    );
  if (degree) add("deBoundary", degree.indices![1]![0] - 1, " ", ", ", "je");
}

// Each checker is independent. The collector deduplicates identical
// consequences and vetoes unresolved overlaps before the student sees them.
export function germanWritingFrames(s: string, add: Offer) {
  requests(s, add);
  front(s, add);
  correspondence(s, add);
  clauses(s, add);
  infinitives(s, add);
  changes(s, add);
  relativeClauses(s, add);
}
