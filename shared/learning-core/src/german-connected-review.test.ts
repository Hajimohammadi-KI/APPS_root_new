import { test, expect } from "bun:test";
import { buildCorrectionFeedback } from "./correction-feedback";
// Check the complete feedback pipeline. A model edit before a rule can
// change the meaning even when the clause parser itself is correct.
const check = (response: string) =>
  buildCorrectionFeedback({
    language: "de",
    response,
    verdict: "not_assessed",
    openWriting: true,
  });
// Test missing punctuation together with pronouns, contrasts and
// relative clauses, including clauses that precede the main verb.
for (const [input, output] of [
  [
    "Wenn mann viel lernt, hat mann Erfolg.",
    "Wenn man viel lernt, hat man Erfolg.",
  ],
  [
    "Ich denke dass mann mehr Zeit braucht.",
    "Ich denke, dass man mehr Zeit braucht.",
  ],
  ["Ich weiß nicht ob mann das darf.", "Ich weiß nicht, ob man das darf."],
  ["Hier kann mann viel lernen.", "Hier kann man viel lernen."],
  // A damaged conjunction and pronoun belong together. Capitalizing
  // the second token in isolation would create a different word.
  [
    "Ich weiß, das mann hier arbeiten kann.",
    "Ich weiß, dass man hier arbeiten kann.",
  ],
  [
    "Die Daten zeigen, das mann mehr lernen muss.",
    "Die Daten zeigen, dass man mehr lernen muss.",
  ],
  [
    "Er sagt das mann morgen arbeiten kann.",
    "Er sagt, dass man morgen arbeiten kann.",
  ],
  ["Ich kenne den mann von gestern.", "Ich kenne den Mann von gestern."],
  ["Der Aufwand löhnt sich.", "Der Aufwand lohnt sich."],
  ["Es löhnt sich, früher anzufangen.", "Es lohnt sich, früher anzufangen."],
  ["Ich finde, dass es sich löhnt.", "Ich finde, dass es sich lohnt."],
  [
    "Die Menschen die hier arbeiten, sind müde.",
    "Die Menschen, die hier arbeiten, sind müde.",
  ],
  [
    "Die Studenten die in Berlin wohnen, fahren mit der Bahn.",
    "Die Studenten, die in Berlin wohnen, fahren mit der Bahn.",
  ],
  [
    "Ich kenne die Frauen die dort arbeiten.",
    "Ich kenne die Frauen, die dort arbeiten.",
  ],
  [
    "Die Leute die hier wohnen sind freundlich.",
    "Die Leute, die hier wohnen, sind freundlich.",
  ],
  [
    "Ich kenne die Lehrer, die hier arbeiten und wohnen.",
    "Ich kenne die Lehrer, die hier arbeiten und wohnen.",
  ],
  ["Alles was du sagst, ist wichtig.", "Alles, was du sagst, ist wichtig."],
  ["Das ist alles was ich weiß.", "Das ist alles, was ich weiß."],
  [
    "Es gibt nichts was wir ändern können.",
    "Es gibt nichts, was wir ändern können.",
  ],
  [
    "Die Aufgabe ist schwierig aber wichtig.",
    "Die Aufgabe ist schwierig, aber wichtig.",
  ],
  [
    "Die Arbeit ist wichtig aber auch anstrengend.",
    "Die Arbeit ist wichtig, aber auch anstrengend.",
  ],
  ["Es ist teuer aber sehr praktisch.", "Es ist teuer, aber sehr praktisch."],
  ["Der Kurs war kurz aber hilfreich.", "Der Kurs war kurz, aber hilfreich."],
] as const)
  test("German connected revision / " + input, () => {
    const f = check(input);
    expect(f.response).toBe(input);
    expect(f.verdict).toBe("not_assessed");
    expect(f.correction).toBe(input === output ? null : output);
    expect(check(output).correction).toBeNull();
  });
// The article can belong to an infinitive, and aber can be a particle.
// Protect real nouns and accepted keyboard substitutions for umlauts.
for (const input of [
  "Ohne dem Leiter zu widersprechen, stellte sie eine Frage.",
  // The door or amount may be implicit. The dative noun names the
  // recipient, so it must not become the object of öffnen or zahlen.
  "Er ging, ohne dem Kind zu öffnen.",
  "Sie ging, ohne dem Mann zu zahlen.",
  "Er ging, ohne der Frau zu öffnen.",
  "Sie ging, ohne der Frau den Betrag zu bezahlen.",
  // The actual recipient can end at a clause boundary.
  "Ich zeige den Hund meinen Freunden, weil er süß ist.",
  "Ich zeige den Hund meinen Freunden; sie freuen sich.",
  "Sie ging, ohne dem Kind zu helfen.",
  "Ohne einem Freund zu danken, ging er.",
  "Der Mann kommt gleich.",
  "Wenn ein Mann viel arbeitet, braucht er Ruhe.",
  "Mein Mann hat heute Geburtstag.",
  "Die Firma löhnt ihre Mitarbeiter gut.",
  // A recipient can be the payer, especially with explicit "selbst".
  "Er löhnt sich selbst aus der Kasse.",
  "Ich weiß, dass er sich selbst löhnt.",
  "Er löhnt den Fahrer.",
  "Ich sehe die Kinder auf dem Platz spielen.",
  "Die Frauen tragen die Taschen nach Hause.",
  "Ich muss die Besucher die Unterlagen lesen lassen.",
  "Das ist aber schön!",
  "Die Aufgabe ist aber sehr schwierig.",
  "Das ist wirklich aber auch zu schön.",
  "Das ist alles andere als einfach.",
  "Wir koennen die Arbeit gemeinsam erledigen.",
  "Sie duerfen morgen kommen.",
  "Wir muessen heute arbeiten.",
  // Do not turn keyboard alternatives for umlauts into unrelated verbs.
  // In particular, führen and fuhren describe different actions.
  "Die neue Regel koennte zu Problemen fuehren.",
  "Die Kinder fuehren die Besucher durch das Haus.",
  "Die Kollegen fuehren ein Gespraech.",
  "Wir muessen die Frage klaeren.",
  "Sie duerften den Urlaub kuerzen.",
  "Wir fuhren gestern nach Hause.",
  "Wir haben viel gelernt, aber auch viel gelacht.",
  "Ich weiß, was du meinst.",
  // Lists of learning goals are often object + infinitive. The initial
  // noun is the object even if the same article could be nominative.
  "eine Entscheidung treffen; in Betracht ziehen",
  "eine Entscheidung treffen, Verantwortung übernehmen",
  "Eine Sprache lernen.",
  "Die Schule besuchen.",
  "Eine Wohnung suchen.",
  "Das Problem lösen.",
  "Die Arbeit machen.",
  "Die Familie unterstützen.",
  // The modal completes the embedded predicate and can coordinate
  // with another modal. It cannot serve as evidence of a main clause.
  "Ich kenne die Leute, die hier arbeiten müssen und keine Pause machen dürfen.",
  "Die Kinder, die hier spielen wollen und dürfen, sind da.",
  "Die Leute, die hier arbeiten müssen oder wollen, kommen früh.",
  "Ich kenne die Frauen, die hier arbeiten werden und bleiben wollen.",
])
  test("preserve German contrast / " + input, () =>
    expect(check(input).correction).toBeNull(),
  );
