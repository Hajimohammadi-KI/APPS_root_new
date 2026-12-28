import { expect, test } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";

const review = (response: string, supportLanguage: "fa" | "de" = "fa") =>
  buildCorrectionFeedback({
    response,
    language: "de",
    supportLanguage,
    openWriting: true,
    verdict: "not_assessed",
  });

const revisions = [
  ["Sie kommt um ein Paket zu holen.", "Sie kommt, um ein Paket zu holen."],
  [
    "Er bleibt zu Hause während ich arbeite.",
    "Er bleibt zu Hause, während ich arbeite.",
  ],
  [
    "Sie hat eine Katze die im Garten schläft.",
    "Sie hat eine Katze, die im Garten schläft.",
  ],
  [
    "Ich kenne einen Lehrer der sehr freundlich ist.",
    "Ich kenne einen Lehrer, der sehr freundlich ist.",
  ],
  [
    "Sie sucht ein Buch das sie im Urlaub lesen kann.",
    "Sie sucht ein Buch, das sie im Urlaub lesen kann.",
  ],
  [
    "Wir brauchen eine Wohnung die nicht zu teuer ist.",
    "Wir brauchen eine Wohnung, die nicht zu teuer ist.",
  ],
  [
    "Ich komme um dir beim Umzug zu helfen.",
    "Ich komme, um dir beim Umzug zu helfen.",
  ],
  [
    "Ich rufe an um einen neuen Termin zu vereinbaren.",
    "Ich rufe an, um einen neuen Termin zu vereinbaren.",
  ],
  [
    "Wir gehen früher um den Zug zu erreichen.",
    "Wir gehen früher, um den Zug zu erreichen.",
  ],
  [
    "Sie hat eine Freundin die in Leipzig wohnt.",
    "Sie hat eine Freundin, die in Leipzig wohnt.",
  ],
  [
    "Ich glaube das wir morgen fahren können.",
    "Ich glaube, dass wir morgen fahren können.",
  ],
  [
    "Ich dachte, das du schon in Hamburg bist.",
    "Ich dachte, dass du schon in Hamburg bist.",
  ],
  [
    "Sie hat gesagt das sie kommt morgen.",
    "Sie hat gesagt, dass sie morgen kommt.",
  ],
  ["Ich hoffe das du hast heute Zeit.", "Ich hoffe, dass du heute Zeit hast."],
  [
    "Es ist wichtig dass Sie die Rechnung bezahlen.",
    "Es ist wichtig, dass Sie die Rechnung bezahlen.",
  ],
  [
    "Wir sind sicher das alles gut geht.",
    "Wir sind sicher, dass alles gut geht.",
  ],
  [
    "Ich möchte wissen ob der Kurs im März beginnt.",
    "Ich möchte wissen, ob der Kurs im März beginnt.",
  ],
  [
    "Können Sie mir sagen wann der Zug abfährt?",
    "Können Sie mir sagen, wann der Zug abfährt?",
  ],
  [
    "Wir wissen nicht wo die Anmeldung stattfindet.",
    "Wir wissen nicht, wo die Anmeldung stattfindet.",
  ],
  [
    "Ich bleibe heute zu Hause weil ich morgen arbeiten muss.",
    "Ich bleibe heute zu Hause, weil ich morgen arbeiten muss.",
  ],
  [
    "Der Fahrer kommt später weil der Bus hat eine Panne.",
    "Der Fahrer kommt später, weil der Bus eine Panne hat.",
  ],
  [
    "Wir treffen uns wenn der Kurs zu Ende ist.",
    "Wir treffen uns, wenn der Kurs zu Ende ist.",
  ],
  [
    "Ich möchte gehen bevor es dunkel wird.",
    "Ich möchte gehen, bevor es dunkel wird.",
  ],
  [
    "Ich habe keine Zeit aber ich komme trotzdem.",
    "Ich habe keine Zeit, aber ich komme trotzdem.",
  ],
  [
    "Die Wohnung ist sehr schön aber zu teuer.",
    "Die Wohnung ist sehr schön, aber zu teuer.",
  ],
  [
    "Er spielt nicht nur Klavier sondern auch Geige.",
    "Er spielt nicht nur Klavier, sondern auch Geige.",
  ],
  [
    "Ich nehme den Bus um rechtzeitig zur Arbeit zu kommen.",
    "Ich nehme den Bus, um rechtzeitig zur Arbeit zu kommen.",
  ],
  [
    "Wir sparen Geld um nächstes Jahr umzuziehen.",
    "Wir sparen Geld, um nächstes Jahr umzuziehen.",
  ],
  [
    "Wenn ich Zeit habe komme ich gern vorbei.",
    "Wenn ich Zeit habe, komme ich gern vorbei.",
  ],
  [
    "Wenn du morgen Zeit hast wir können uns treffen.",
    "Wenn du morgen Zeit hast, können wir uns treffen.",
  ],
  [
    "Obwohl es heute regnet fährt sie mit dem Rad.",
    "Obwohl es heute regnet, fährt sie mit dem Rad.",
  ],
  [
    "Wenn ich habe Zeit, ich komme vorbei.",
    "Wenn ich Zeit habe, komme ich vorbei.",
  ],
  [
    "Ich denke, dass er möchte morgen nach Berlin fahren.",
    "Ich denke, dass er morgen nach Berlin fahren möchte.",
  ],
  [
    "Ich habe gehört, dass die Prüfung findet nächste Woche statt.",
    "Ich habe gehört, dass die Prüfung nächste Woche stattfindet.",
  ],
  [
    "Ich hoffe das der Zug kommt pünktlich aber ich bin nicht sicher.",
    "Ich hoffe, dass der Zug pünktlich kommt, aber ich bin nicht sicher.",
  ],
  [
    "Sie kommt nicht weil sie krank ist aber sie ruft uns an.",
    "Sie kommt nicht, weil sie krank ist, aber sie ruft uns an.",
  ],
  ["Ich habe dass Fahrrad verkauft.", "Ich habe das Fahrrad verkauft."],
  [
    "Wir brauchen dass Formular für die Anmeldung.",
    "Wir brauchen das Formular für die Anmeldung.",
  ],
  [
    "Ich hoffe, dass ich morgen kann länger bleiben.",
    "Ich hoffe, dass ich morgen länger bleiben kann.",
  ],
] as const;
for (const [draft, expected] of revisions)
  test("German open clauses / " + draft, () => {
    const result = review(draft);
    expect(result.correction).toBe(expected);
    expect(result.response).toBe(draft);
    expect(result.verdict).toBe("not_assessed");
    expect(review(expected).correction).toBeNull();
    expect(review(draft, "de").correction).toBe(expected);
    expect(
      result.points.some((p) => /\p{Script=Arabic}/u.test(p.explanation)),
    ).toBe(true);
  });

for (const draft of [
  "Die Maschine arbeitet, ohne dass wir eingreifen müssen.",
  "Wir gehen nach Hause, ohne dass jemand etwas merkt.",
  "Sie kommt zu spät, ohne dass ihre Eltern etwas wissen.",
  "Ich gehe früher, statt dass die Kinder alleine sind.",
  "Wir bleiben zu Hause, einfach weil es zu kalt ist.",
  "Er ist rechtzeitig gekommen, um um Hilfe zu bitten.",
  "Sie versucht, sich um die Gäste zu kümmern.",
  "Ich habe mich entschieden, mich um eine Stelle zu bewerben.",
  "Er beginnt um acht zu arbeiten.",
  "Wir versuchen um sieben zu kommen.",
  "Der Vater zeigt seinem Sohn die neue Wohnung.",
  "Wir bleiben hier, sogar wenn der Wind noch stärker wird.",
  "Das ist gut, bloß dass die Zeit fehlt.",
  "Ich muss damit die Miete bezahlen.",
  "Wir gehen während der Woche arbeiten.",
  "Wir müssen während der Ferien lernen.",
  "Wir fahren, selbst wenn es regnet.",
  "Wir müssen heute aber die Rechnung bezahlen.",
  "Sie will heute aber die Kinder besuchen.",
  "Wir wollen heute aber sie treffen.",
  "Gestern wollte ich aber die Wohnung sehen.",
  "Er hat sich aber die Frage gestellt.",
  "Heute müssen wir aber noch einkaufen.",
  "Ich werde morgen aber die neue Wohnung suchen.",
  "Man soll die Straße aber auch nicht vergessen.",
  "Wegen des Wetters haben wir aber das Auto genommen.",
  "Wir sind gestern trotzdem gekommen, auch wenn sie abgesagt hat.",
  "Ich kaufe meiner Tochter das Fahrrad.",
  "Wir wollen der Familie die alte Wohnung zeigen.",
  "Er bringt der Lehrerin die in der Schule vergessene Tasche.",
  "Ich finde, dass sie mich um Hilfe bitten kann.",
  "Sie muss sich um ihre Familie kümmern.",
  "Ich reise, ohne dass die Kinder davon wissen.",
  "Sie hat gefragt, ob wir kommen und wann wir das Flugzeug nehmen.",
  "Ich glaube, dass er nicht nur gut singt, sondern auch sehr gut tanzt.",
  "Die Bitte, sich um das Problem zu kümmern, kam zu spät.",
  "Es handelt sich um das Recht, frei zu sprechen.",
  "Sie ist älter, als ich gedacht habe.",
  "Das ist genau das, was ich mir vorgestellt habe.",
  "Ich weiß, das ist keine gute Idee.",
  "Ich weiß das schon lange.",
  "Ich glaube das nicht.",
  "Sie sagt das, weil sie müde ist.",
  "Er hat das Buch, das ich gekauft habe.",
  "Das Auto, das du gesehen hast, ist neu.",
  "Ich weiß, dass Peter morgen kommt.",
  "Das ist aber ein schönes Zimmer.",
  "Ich würde aber gerne mitfahren.",
  "Du kommst aber heute, oder?",
  "Kann ich aber trotzdem teilnehmen?",
  "Das stimmt zwar, aber ich bleibe hier.",
  "Noch bevor die Schule beginnt, wartet er draußen.",
  "Auch wenn die Wohnung schön ist, ist sie zu teuer.",
  "Ich komme nur, wenn du auch kommst.",
  "Wir wissen nicht, ob und wann er kommt.",
  "Man fragt sich, ob das stimmt und ob alle informiert sind.",
  "Ich gehe um acht Uhr zur Arbeit.",
  "Wir treffen uns um fünf zu Hause.",
  "Es geht um das Recht zu arbeiten.",
  "Sie bittet ihn um Hilfe.",
  "Er arbeitet als Arzt.",
  "Wir fahren schneller als letztes Jahr.",
  "Damit fahre ich jeden Tag zur Arbeit.",
  "Seitdem wohne ich in Berlin.",
  "Da ist er ja.",
  "Wir hoffen, dass wir das Problem hätten lösen können.",
  "Er hat gesagt, dass sie heute kommen wird.",
  "Ich weiß, dass er hat arbeiten müssen.",
  "Ich weiß, dass er krank ist und zu Hause bleibt.",
  "Wir wissen, dass er immer kommt, wenn er Zeit hat.",
  "Wenn du Zeit hast, dann komm doch mit.",
  "Wenn ich Zeit habe, lese ich gern.",
  "Wenn du mir sagst, wann du kommst, hole ich dich ab.",
  "Wenn ich könnte, würde ich helfen.",
  "Als ich ihn traf, war ich froh.",
  "Ich überlege, ob ich bleibe oder gehe.",
  "Weil ich müde bin.",
  "Ich komme, weil ich müde bin.",
  "Ich kenne das Wort „dass“.",
  "Kannst du mir erklären, wie das geht?",
  "Ich weiß nicht, was ich machen soll.",
  "Das Buch ist genauso gut wie der Film.",
  "Er hat mehr Geld, als ich gedacht habe.",
  "Sie hat gefragt, ob der Zug am Bahnhof hält.",
  "Wir sind sicher, dass das stimmt.",
  "Wir hoffen, dass wir Ihnen bald helfen können.",
  "Sie sagt, dass wir morgen Zeit haben werden.",
  "Ich sage dir, dass wir gehen, sobald er fertig ist.",
])
  test("German open clause controls / " + draft, () =>
    expect(review(draft).correction).toBeNull(),
  );
