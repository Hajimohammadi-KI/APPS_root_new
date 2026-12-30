import type { Offer } from "./advanced-writing";

// Nur abgeschlossene Relativsätze mit einem eindeutig zählbaren Sachsubjekt
// und einem intransitiven Ankunftsprädikat. Keine Änderung der Personen.
export function reviewDeliveryAgreement(
  sentence: string,
  language: "en" | "de",
  offer: Offer,
) {
  if (language === "en") {
    const m =
      /^(The|This|These|Those|My|Our|Your|Her|His|Their) (parcel|parcels|package|packages|letter|letters|email|emails|message|messages|order|orders|shipment|shipments|delivery|deliveries) (?:that|which) (?:I|you|he|she|we|they|\p{Lu}\p{Ll}{1,23}) (?:sent|ordered|posted|mailed|shipped|dispatched) (?:last (?:week|month|year)|yesterday|on (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|two days ago) (has|have) (?:(?:not|already|just|finally|never|still|only|now) ){0,3}(?:arrived|come)(?: (?:yet|today|here|at last|safely|on time|too late|this morning))?$/du.exec(
        sentence,
      );
    if (m) {
      const plural = /s$/u.test(m[2]!);
      // Demonstrativa können selbst fehlerhaft sein; dann nicht raten.
      if (
        (m[1] === "This" && plural) ||
        ((m[1] === "These" || m[1] === "Those") && !plural)
      )
        return;
      offer("enHead", m.indices![3]![0], m[3]!, plural ? "have" : "has", m[2]);
    }
    // Ein explizites Leihobjekt hinter dem Perfekt sichert die Verblesart.
    // Negation, Modalität, Empfänger und Form des Objekts bleiben unverändert.
    for (const loan of sentence.matchAll(
      /\b(?:had|has|have) (?:(?:already|not|never|just) ){0,2}(lend) (?:the|a|an|my|your|his|her|our|their|its|this|that|these|those) (?:bicycle|bike|car|book|books|tool|tools|laptop|camera|umbrella|money|pen|pencil|dictionary) (?=to\b)/dgu,
    )) {
      offer("enPerfect", loan.indices![1]![0], "lend", "lent");
    }
    return;
  }
  const m =
    /^(Die|Eine|Diese|Meine|Unsere|Ihre|Seine|Der|Dieser|Mein|Unser|Ihr|Sein|Das|Dieses) (Jacke|Jacken|Tasche|Taschen|Bestellung|Bestellungen|Sendung|Sendungen|Lieferung|Lieferungen|Brief|Briefe|Nachricht|Nachrichten|Paket|Pakete|Buch|Bücher), (die|den|das) (?:ich|du|er|sie|wir|ihr|Sie|\p{Lu}\p{Ll}{1,23}) (?:(?:gestern|heute|letzte Woche|letzten Monat|vorgestern|am Montag|am Dienstag) )?(?:bestellt|gekauft|geschickt|versandt|verschickt|abgeschickt) (?:habe|hast|hat|haben|habt), (ist|sind) (?:(?:noch nicht|noch|nicht|schon|bereits|endlich|gerade|heute|gestern|nie) ){0,3}(?:angekommen|eingetroffen)(?: (?:heute|gestern|endlich|pünktlich|rechtzeitig|noch nicht|hier))?$/du.exec(
      sentence,
    );
  if (!m) return;
  const noun = m[2]!;
  const plural =
    /^(?:Jacken|Taschen|Bestellungen|Sendungen|Lieferungen|Briefe|Nachrichten|Pakete|Bücher)$/u.test(
      noun,
    );
  const masculine = noun === "Brief";
  const neuter = /^(?:Paket|Buch)$/u.test(noun);
  // Artikel und Relativpronomen müssen die Objektrolle übereinstimmend
  // belegen; eigene Fehler in diesem Rahmen bleiben bewusst unbehandelt.
  const allowed = plural
    ? /^(?:Die|Diese|Meine|Unsere|Ihre|Seine)$/u
    : masculine
      ? /^(?:Der|Dieser|Mein|Unser|Ihr|Sein)$/u
      : neuter
        ? /^(?:Das|Dieses|Mein|Unser|Ihr|Sein)$/u
        : /^(?:Die|Eine|Diese|Meine|Unsere|Ihre|Seine)$/u;
  const relative = masculine ? "den" : neuter ? "das" : "die";
  if (!allowed.test(m[1]!) || relative !== m[3]) return;
  offer(
    plural ? "deHead" : "deTopicHead",
    m.indices![4]![0],
    m[4]!,
    plural ? "sind" : "ist",
    noun,
  );
}
