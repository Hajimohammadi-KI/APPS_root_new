import { test, expect } from "bun:test";
import {
  buildCorrectionFeedback as make,
  renderCorrectionFeedback as html,
} from "./correction-feedback";
function result(
  language: "en" | "de",
  response: string,
  intendedMeaningFa = "",
) {
  return make({
    language,
    response,
    openWriting: true,
    intendedMeaningFa,
    verdict: "not_assessed",
  });
}
test("W29 ordinary offline review repairs missed constructions with different subjects and objects", () => {
  for (const [language, input, expected] of [
    ["en", "Her father have a bicycle.", "Her father has a bicycle."],
    ["en", "They arrived in Tuesday.", "They arrived on Tuesday."],
    ["en", "He might visits the library.", "He might visit the library."],
    ["en", "She is eleven year old.", "She is eleven years old."],
    ["en", "She has lived in Rome since 2019.", ""],
    ["en", "Rarely they see the sea.", "Rarely do they see the sea."],
    ["de", "Ich sein aus Bern.", "Ich bin aus Bern."],
    [
      "de",
      "Wir wohnen seit drei Jahr hier.",
      "Wir wohnen seit drei Jahren hier.",
    ],
    [
      "de",
      "Die Frau, der dort arbeitet, kennt mich.",
      "Die Frau, die dort arbeitet, kennt mich.",
    ],
    [
      "de",
      "Er hofft, dass wir können gehen.",
      "Er hofft, dass wir gehen können.",
    ],
    [
      "de",
      "Obwohl sie wartete, wir fuhren weiter.",
      "Obwohl sie wartete, fuhren wir weiter.",
    ],
    [
      "de",
      "Wäre sie früher angekommen, sie hätte mehr Zeit gehabt.",
      "Wäre sie früher angekommen, hätte sie mehr Zeit gehabt.",
    ],
  ] as const) {
    const r = result(language, input);
    expect(r.correction, input).toBe(expected || null);
    expect(r.verdict).toBe("not_assessed");
    if (expected)
      expect(result(language, expected).correction, expected).toBeNull();
  }
});
test("no speculative repairs in questions, quotation, comparison or noun phrases", () => {
  for (const [language, input] of [
    ["en", "I insist that my brother have a choice."],
    ["en", "Did my mother have a red car?"],
    ["en", "My mother and father have a car."],
    ["en", "She is one year old."],
    ["en", "When we arrived in Friday Harbor, it was sunny."],
    ["en", "We had a two-year-old dog."],
    ["en", "I wish I would stop worrying."],
    ["de", "Wir sind seit einem Jahr hier."],
    ["de", "Ich weiß, dass wir kommen können."],
    ["de", "Wäre er hier, hätten wir Zeit."],
    ["de", "Ich freue mich für meine Schwester."],
    ["de", "Er sagte: „Ich sein aus Bern.“"],
    ["de", "Ich möchte ich sein."],
  ] as const)
    expect(result(language, input).correction, input).toBeNull();
});
test("W29 local meaning contrasts distinguish roles, scopes and changed conditions from paraphrases", () => {
  for (const [lang, fa, bad, good, kind] of [
    [
      "en",
      "مدیر از سارا خواست گزارش را پیش از جلسه بفرستد.",
      "Sara asked the manager to send the report before the meeting.",
      "Sara was asked by the manager to send the report before the meeting.",
      "roles",
    ],
    [
      "de",
      "مدیر از سارا خواست گزارش را بفرستد.",
      "Sara bat die Managerin, den Bericht zu senden.",
      "Die Managerin bat Sara, den Bericht zu schicken.",
      "roles",
    ],
    [
      "en",
      "اگر باران ببارد، سفر را لغو می‌کنیم.",
      "We won't cancel our trip if it rains.",
      "We will call off the trip if it rains.",
      "polarity",
    ],
    [
      "de",
      "اگر باران نبارد، سفر را لغو می‌کنیم.",
      "Wenn es regnet, sagen wir die Reise ab.",
      "Wir sagen die Reise ab, wenn es nicht regnet.",
      "polarity",
    ],
    [
      "de",
      "اگر فایل را ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
      "Hätte ich die Datei gespeichert, hätte ich meine Arbeit verloren.",
      "Wenn ich die Datei gespeichert hätte, hätte ich meine Arbeit nicht verloren.",
      "polarity",
    ],
    [
      "en",
      "اگر فایل را ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
      "If I had saved the file, I would have lost my work.",
      "I wouldn't have lost my work if I had saved the file.",
      "polarity",
    ],
    [
      "de",
      "با اینکه خسته‌ام، شاید بیایم.",
      "Obwohl ich müde bin, komme ich bestimmt.",
      "Obwohl ich müde bin, komme ich vielleicht.",
      "certainty",
    ],
    [
      "en",
      "پیش از جلسه با علی تماس گرفتم.",
      "I called Ali after the meeting.",
      "I called Ali before the meeting.",
      "time",
    ],
    [
      "de",
      "من ۱۵ بلیت خریدم.",
      "Ich habe 50 Karten gekauft.",
      "Ich habe fünfzehn Karten gekauft.",
      "quantity",
    ],
    [
      "en",
      "لازم نیست فردا کار کنی.",
      "You must not work tomorrow.",
      "You don't have to work tomorrow.",
      "obligation",
    ],
    [
      "en",
      "فقط بعضی از دانشجویان قبول شدند.",
      "None of the students passed.",
      "Not all the students passed.",
      "quantifier",
    ],
    [
      "de",
      "قیمت افزایش یافت.",
      "Der Preis ist gesunken.",
      "Der Preis ist gestiegen.",
      "action",
    ],
  ] as const) {
    const report = result(lang, bad, fa);
    expect(report.verdict).toBe("not_assessed");
    expect(html(report), bad).toContain('data-meaning-kind="' + kind + '"');
    expect(html(result(lang, good, fa)), good).not.toContain(
      "data-meaning-kind",
    );
  }
});
test("never assign semantic evidence to closed, imported, conflicting or missing intent", () => {
  const input = {
    language: "en",
    response: "We must not go.",
    intendedMeaningFa: "لازم نیست برویم.",
    verdict: "not_assessed",
  } as const;
  for (const x of [
    input,
    { ...input, openWriting: true, source: "human" as const },
    { ...input, openWriting: true, verdict: "pass" as const },
    { ...input, openWriting: true, intendedMeaningFa: "" },
    { ...input, openWriting: true, response: "I wrote “you must not go”." },
  ])
    expect(html(make(x))).not.toContain("data-meaning-kind");
});

test("preserve scope across reordered clauses, past hypotheticals, and double negatives", () => {
  for (const [lang, fa, bad, good, kind] of [
    [
      "en",
      "اگر فایل را ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
      "If I save the file, I will not lose my work.",
      "Had I saved the file, I would not have lost my work.",
      "hypothesis",
    ],
    [
      "de",
      "اگر بیشتر درس خوانده بودم، در امتحان قبول می‌شدم.",
      "Wenn ich mehr lerne, werde ich die Prüfung bestehen.",
      "Hätte ich mehr gelernt, hätte ich die Prüfung bestanden.",
      "hypothesis",
    ],
    [
      "en",
      "اگر باران نبارد، می‌رویم.",
      "We will go if it rains.",
      "We will go unless it rains.",
      "polarity",
    ],
    [
      "de",
      "چون باران بارید، در خانه ماندیم.",
      "Obwohl es geregnet hat, sind wir zu Hause geblieben.",
      "Wir sind zu Hause geblieben, weil es geregnet hat.",
      "relation",
    ],
    [
      "en",
      "پیش از اینکه گزارش را بفرستم، به علی زنگ زدم.",
      "I called Ali after I sent the report.",
      "I sent the report after I called Ali.",
      "time",
    ],
    [
      "de",
      "بعد از اینکه کار را تمام کردم، به سارا زنگ زدم.",
      "Bevor ich die Arbeit beendet hatte, rief ich Sara an.",
      "Ich beendete die Arbeit, bevor ich Sara anrief.",
      "time",
    ],
    [
      "en",
      "اگر دیر برسیم، جلسه را لغو می‌کنیم.",
      "If we cancel the meeting, we will arrive late.",
      "We will cancel the meeting if we arrive late.",
      "relation",
    ],
    [
      "de",
      "اگر به موقع برسیم، می‌رویم.",
      "Wenn wir gehen, kommen wir rechtzeitig an.",
      "Wir gehen, wenn wir rechtzeitig ankommen.",
      "relation",
    ],
    [
      "en",
      "او فردا نمی‌آید.",
      "She isn't coming yesterday.",
      "She isn't coming tomorrow.",
      "date",
    ],
    [
      "de",
      "سارا نمی‌تواند امروز بیاید.",
      "Sara kann heute kommen.",
      "Sara kann heute nicht kommen.",
      "polarity",
    ],
    [
      "en",
      "او نمی‌تواند امروز بیاید.",
      "He can come today.",
      "He cannot come today.",
      "polarity",
    ],
    [
      "en",
      "هیچ‌کس گزارش را نخواند.",
      "Everyone read the report.",
      "Nobody read the report.",
      "quantifier",
    ],
    [
      "de",
      "فقط اگر کار را تمام کنم، می‌آیم.",
      "Wenn ich die Arbeit beende, komme ich.",
      "Ich komme nur, wenn ich die Arbeit beende.",
      "condition",
    ],
  ] as const) {
    const r = result(lang, bad, fa);
    expect(r.meaningIssues?.map((x) => x.kind) ?? [], bad).toContain(kind);
    for (const note of r.meaningIssues ?? [])
      expect(note.evidence).toBeTruthy();
    expect(result(lang, good, fa).meaningIssues, good).toBeUndefined();
  }
  const both = result(
    "en",
    "If it rains, we won't cancel our trip.",
    "اگر باران نبارد، سفر را لغو می‌کنیم.",
  );
  expect(both.meaningIssues?.map((i) => i.kind)).toEqual([
    "polarity",
    "polarity",
  ]);
});
test("no interpretation of an ambiguous scope or an alternative expression with the same meaning", () => {
  for (const [lang, fa, s] of [
    ["en", "ما دو هفته کار کردیم.", "We worked for fourteen days."],
    ["en", "اگر باران نبارد، می‌رویم.", "We will go if it doesn't rain."],
    [
      "en",
      "او نه فقط کار می‌کند، بلکه درس هم می‌خواند.",
      "She not only works but also studies.",
    ],
    ["de", "او کار می‌کند.", "Er arbeitet nicht nur hier."],
    ["en", "اگر او بیاید، می‌روم.", "I will go provided that he comes."],
    ["en", "من دیروز تماس نگرفتم.", "I didn't call yesterday."],
    [
      "en",
      "مدیر از سارا خواست گزارش را ارسال کند.",
      "Sara was asked to send the report by the manager.",
    ],
    [
      "de",
      "مدیر از سارا خواست فردا بیاید.",
      "Sara wurde von der Managerin gebeten, morgen zu kommen.",
    ],
    ["en", "علی به سارا نامه فرستاد.", "Sara received a letter from Ali."],
    [
      "en",
      "سفر را بدون پرداخت هزینه لغو کردم.",
      "I cancelled the trip without paying a fee.",
    ],
    ["en", "باران نبارید.", "It never rained."],
    ["en", "اگر باران ببارد، می‌رویم.", "We won't stay if it rains."],
    ["de", "همه باید بروند.", "Alle müssen gehen."],
    ["en", "همهٔ افراد نیامدند.", "Not everyone came."],
  ] as const)
    expect(result(lang, s, fa).meaningIssues, s).toBeUndefined();
});

test("condition clauses without a comma and swapped numbers remain distinct", () => {
  for (const [lang, fa, bad, good, kind] of [
    [
      "de",
      "اگر باران ببارد سفر را لغو نمی‌کنیم",
      "Wenn es regnet, sagen wir die Reise ab.",
      "Wir sagen die Reise nicht ab, wenn es regnet.",
      "polarity",
    ],
    [
      "en",
      "اگر او بیاید من نمی‌روم",
      "If she comes I will go.",
      "If she comes I will not go.",
      "polarity",
    ],
    [
      "de",
      "اگر نیامد، به من زنگ بزن.",
      "Wenn er kommt, ruf mich an.",
      "Wenn er nicht kommt, ruf mich an.",
      "polarity",
    ],
    [
      "en",
      "اگر ۵ روز بمانیم، باید ۳ بلیت بخریم.",
      "If we stay for three days, we must buy five tickets.",
      "We must buy three tickets if we stay for five days.",
      "quantity",
    ],
    [
      "en",
      "با اینکه باران می‌بارید، علی رفت.",
      "Ali left because it was raining.",
      "Ali left although it was raining.",
      "relation",
    ],
    [
      "de",
      "اگر آنا کمک نکند، کار را تمام نمی‌کنم.",
      "Wenn Anna hilft, beende ich die Arbeit nicht.",
      "Wenn Anna nicht hilft, beende ich die Arbeit nicht.",
      "polarity",
    ],
    [
      "en",
      "اگر او جواب بدهد، حتماً می‌آیم.",
      "If he answers, I may come.",
      "If he answers, I will definitely come.",
      "certainty",
    ],
    [
      "en",
      "اگر قبول کنیم، قیمت‌ها کاهش می‌یابند.",
      "If we agree, prices will rise.",
      "If we agree, prices will decline.",
      "action",
    ],
  ] as const) {
    expect(
      result(lang, bad, fa).meaningIssues?.map((x) => x.kind) ?? [],
      bad,
    ).toContain(kind);
    expect(result(lang, good, fa).meaningIssues, good).toBeUndefined();
  }
  expect(
    result("en", "If she comes, I won't go.", "اگر او بیاید، من می‌روم.")
      .meaningIssues?.[0]?.alternative,
  ).toBe("I will go");
});
test("avoid meaning alerts for passage of time, negated bounds and explicit exceptions", () => {
  for (const [lang, fa, s] of [
    ["de", "امروز صبح می‌رویم.", "Heute Morgen gehen wir."],
    ["en", "حداکثر ۴ روز می‌مانیم.", "We will stay no more than four days."],
    ["en", "او کار را تمام نکرد.", "He did not finish the work."],
    ["en", "فردا به او زنگ می‌زنم.", "I'll phone her tomorrow."],
    ["de", "امروز صبح می‌روم.", "Ich gehe heute am frühen Morgen."],
    [
      "en",
      "اگر فراموش نکنم، حتماً می‌آیم.",
      "If I remember, I will definitely come.",
    ],
    ["en", "امروز هیچ‌کس نمی‌آید.", "Nobody is coming today."],
    ["en", "او گزارش را نخریده بود.", "She had not bought the report."],
    ["de", "ما کاری نکردیم.", "Wir haben nichts gemacht."],
  ] as const)
    expect(result(lang, s, fa).meaningIssues, s).toBeUndefined();
});

test("sentence-initial discourse markers can be fixed without guessing proper names", () => {
  for (const [draft, expected] of [
    [
      "It was late. Neverhteless, we continued.",
      "It was late. Nevertheless, we continued.",
    ],
    [
      "It was late. Furthremore, we were exhausted.",
      "It was late. Furthermore, we were exhausted.",
    ],
    ["I met Furthremore in the park.", ""],
  ])
    expect(result("en", draft!).correction, draft).toBe(expected || null);
});
test("separable predicates, amounts and hypotheticals with multiword results", () => {
  for (const [lang, fa, bad, good, kind] of [
    [
      "de",
      "فقط اگر آزمون را قبول شوم، به او زنگ می‌زنم.",
      "Ich rufe ihn an, wenn ich die Prüfung bestehe.",
      "Ich rufe ihn nur an, wenn ich die Prüfung bestehe.",
      "condition",
    ],
    [
      "en",
      "حداکثر ۶ روز کار می‌کنیم.",
      "We will work at least six days.",
      "We will work no more than six days.",
      "bound",
    ],
    [
      "en",
      "من کیفم را پیدا نکردم.",
      "I found my bag.",
      "I couldn't find my bag.",
      "polarity",
    ],
    [
      "de",
      "علی شماره را پیدا نکرد.",
      "Ali hat die Nummer gefunden.",
      "Ali konnte die Nummer nicht finden.",
      "polarity",
    ],
    [
      "en",
      "اگر فایل را ذخیره کرده بودم، مجبور نمی‌شدم دوباره شروع کنم.",
      "If I save the file, I will not need to start again.",
      "If I had saved the file, I wouldn't have needed to start again.",
      "hypothesis",
    ],
    [
      "en",
      "بعد از اینکه کار را شروع کردیم، به او زنگ زدیم.",
      "Before we started work, we called him.",
      "We called him after we started work.",
      "time",
    ],
  ] as const) {
    expect(
      result(lang, bad, fa).meaningIssues?.map((x) => x.kind) ?? [],
      bad,
    ).toContain(kind);
    expect(result(lang, good, fa).meaningIssues, good).toBeUndefined();
  }
});
test("local repairs should abstain from ambiguous complements", () => {
  for (const [lang, bad, expected] of [
    ["de", "Ich möchte ein Saft.", "Ich möchte einen Saft."],
    [
      "de",
      "Ich hoffe, dass sie hat genug Zeit.",
      "Ich hoffe, dass sie genug Zeit hat.",
    ],
    [
      "de",
      "Die Ergebnisse, auf denen sich der Bericht stützt, fehlen.",
      "Die Ergebnisse, auf die sich der Bericht stützt, fehlen.",
    ],
    [
      "en",
      "No sooner had she left when it started to rain.",
      "No sooner had she left than it started to rain.",
    ],
    ["en", "He insisted that she works there.", ""],
    ["de", "Ich möchte ein Teehaus besuchen.", ""],
    ["de", "Die Grundlagen, auf denen das Modell beruht, sind bekannt.", ""],
  ] as const) {
    expect(result(lang, bad).correction, bad).toBe(expected || null);
    if (expected)
      expect(result(lang, expected).correction, expected).toBeNull();
  }
});
test("a time adjunct inside a conditional does not hide the opposite outcome", () => {
  const p =
    "اگر قبل از خرابی رایانه فایل را ذخیره کرده بودم، کارم را از دست نمی‌دادم.";
  const wrong =
    "If I had saved the file before my computer crashed, I would have lost my work.";
  expect(result("en", wrong, p).meaningIssues?.[0]?.kind).toBe("polarity");
  expect(
    result("en", wrong.replace("would", "would not"), p).meaningIssues,
  ).toBeUndefined();
});
test("Persian complex predicates distinguish finding from a change of state", () => {
  for (const [lang, bad, good] of [
    ["de", "Die Kosten sind gestiegen.", "Die Kosten sind gesunken."],
    ["en", "Expenses increased.", "Expenses decreased."],
  ] as const) {
    const p = "هزینه‌ها کاهش پیدا کرد.";
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind).toBe("action");
    expect(result(lang, good, p).meaningIssues).toBeUndefined();
  }
});
test("strict inequalities differ from inclusive bounds and missed events from missing a person", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "de",
      "کمتر از ۴ ساعت وقت داشتیم.",
      "Wir hatten mehr als vier Stunden Zeit.",
      "Wir hatten weniger als vier Stunden Zeit.",
      "bound",
    ],
    [
      "en",
      "بیش از سه مقاله نوشتیم.",
      "We wrote fewer than three articles.",
      "We wrote more than three articles.",
      "bound",
    ],
    [
      "de",
      "قطار را از دست ندادم.",
      "Ich habe den Zug verpasst.",
      "Ich habe den Zug nicht verpasst.",
      "polarity",
    ],
    [
      "en",
      "پرواز را از دست ندادم.",
      "I missed the flight.",
      "I did not miss the flight.",
      "polarity",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  expect(
    result("en", "I miss my sister.", "خواهرم را از دست ندادم.").meaningIssues,
  ).toBeUndefined();
  expect(
    result(
      "en",
      "No more than four delegates may attend.",
      "حداکثر چهار نماینده می‌توانند شرکت کنند.",
    ).meaningIssues,
  ).toBeUndefined();
});
test("use local complements and determiners without changing plurals or adding facts", () => {
  for (const [lang, bad, expected] of [
    ["en", "They told that we were early.", "They said that we were early."],
    ["en", "The furniture are new.", "The furniture is new."],
    ["de", "Sie kauft eine Buch.", "Sie kauft ein Buch."],
    [
      "de",
      "Es ist wichtig, die Briefe beantworten.",
      "Es ist wichtig, die Briefe zu beantworten.",
    ],
    ["en", "He told that story twice.", ""],
    ["en", "The equipment and the software are ready.", ""],
    ["de", "Sie kauft eine Buchhandlung.", ""],
  ] as const)
    expect(result(lang, bad).correction, bad).toBe(expected || null);
});
test("avoid inner-word cues in Persian, cover every and German negative determiners", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "de",
      "علی به مدرسه نمی‌رود.",
      "Ali geht zur Schule.",
      "Ali geht nicht zur Schule.",
      "polarity",
    ],
    [
      "en",
      "فردا به مدرسه می‌رویم.",
      "We won't go to school tomorrow.",
      "We'll go to school tomorrow.",
      "polarity",
    ],
    [
      "de",
      "نباید از کسی پول بگیری.",
      "Du musst kein Geld annehmen.",
      "Du darfst kein Geld annehmen.",
      "obligation",
    ],
    [
      "en",
      "فقط بعضی از اعضا ثبت نام کردند.",
      "Every member registered.",
      "Only some members registered.",
      "quantifier",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  expect(result("de", "Morgen wir reisen nach Leipzig.").correction).toBe(
    "Morgen reisen wir nach Leipzig.",
  );
  expect(result("en", "Their views differ to one another.").correction).toBe(
    "Their views differ from one another.",
  );
  expect(result("de", "Morgen reisen wir nach Leipzig.").correction).toBeNull();
  expect(
    result("en", "The two solutions differ to a large extent.").correction,
  ).toBeNull();
});
test("ignore embedded tokens, distinguish time complements and review an outcome separately", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "de",
      "احتمالا امروز می‌آید.",
      "Sie kommt heute bestimmt.",
      "Heute kommt sie vermutlich.",
      "certainty",
    ],
    [
      "en",
      "او احتمالاً پیشنهاد را می‌پذیرد.",
      "He will undoubtedly accept the offer.",
      "He may accept the offer.",
      "certainty",
    ],
    [
      "de",
      "من نامه را ارسال نکردم.",
      "Ich schickte den Brief.",
      "Ich habe den Brief nicht geschickt.",
      "polarity",
    ],
    [
      "en",
      "اگر پیش از پایان روز به او کمک کرده بودم، خوشحال می‌شد.",
      "If I help her before the end of the day, she will be happy.",
      "Had I helped her before the end of the day, she would have been happy.",
      "hypothesis",
    ],
    [
      "de",
      "با اینکه وقت داشتیم، مدارک را بررسی نکردیم.",
      "Obwohl wir Zeit hatten, haben wir die Unterlagen geprüft.",
      "Obwohl wir Zeit hatten, haben wir die Unterlagen nicht geprüft.",
      "polarity",
    ],
    [
      "en",
      "من قهوه نمی‌نوشم.",
      "I drink coffee.",
      "I don't drink coffee.",
      "polarity",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  expect(result("de", "Seit drei Monate arbeite ich hier.").correction).toBe(
    "Seit drei Monaten arbeite ich hier.",
  );
  expect(result("en", "They explained us the procedure.").correction).toBe(
    "They explained the procedure to us.",
  );
  expect(
    result("en", "They explained us to the new team.").correction,
  ).toBeNull();
  expect(
    result("de", "Ich rief ihn an.", "من زنگ نزدم.").meaningIssues?.[0]?.kind,
  ).toBe("polarity");
});
test("negative ability, failure and negative concord must not trigger positive-event warnings", () => {
  const p = "با اینکه مدارک آماده بود، نتوانستیم همه را بررسی کنیم.";
  for (const s of [
    "Although the files were ready, we were unable to review them all.",
    "We couldn't examine them all although the documents were ready.",
    "Although the documents were ready, we failed to inspect them all.",
  ]) {
    expect(result("en", s, p).meaningIssues, s).toBeUndefined();
  }
  expect(
    result("en", "Although the files were ready, we examined them all.", p)
      .meaningIssues?.[0]?.kind,
  ).toBe("polarity");
});
// Failed held-out cases from .10. Verify the kind, not just a generic cue.
for (const [lang, p, bad, good, kind, fragment] of [
  [
    "en",
    "من پیش از صبحانه کار کردم.",
    "I worked after breakfast.",
    "Before breakfast I worked.",
    "time",
    "before breakfast",
  ],
  [
    "de",
    "من پیش از صبحانه کار کردم.",
    "Ich habe nach dem Frühstück gearbeitet.",
    "Vor dem Frühstück habe ich gearbeitet.",
    "time",
    "vor dem Frühstück",
  ],
  [
    "en",
    "ما دیشب تلویزیون تماشا نکردیم.",
    "We watched TV last night.",
    "We didn't watch TV last night.",
    "polarity",
    "We did not watch TV last night",
  ],
  [
    "de",
    "ما دیشب تلویزیون تماشا نکردیم.",
    "Wir haben gestern Abend ferngesehen.",
    "Gestern Abend haben wir nicht ferngesehen.",
    "polarity",
    "Wir haben gestern Abend nicht ferngesehen",
  ],
  [
    "en",
    "بعید است که اجرای طرح به تنهایی مشکل را حل کند.",
    "Implementing the plan alone is certain to resolve the problem.",
    "The plan alone is unlikely to resolve the problem.",
    "certainty",
    "is unlikely to",
  ],
  [
    "de",
    "بعید است که اجرای طرح به تنهایی مشکل را حل کند.",
    "Die Umsetzung des Plans allein wird das Problem mit Sicherheit lösen.",
    "Es ist unwahrscheinlich, dass die Umsetzung des Plans allein das Problem löst.",
    "certainty",
    "wahrscheinlich nicht",
  ],
] as const)
  test("W29 .10 regression " + lang + " " + kind, () => {
    const r = result(lang, bad, p);
    expect(r.meaningIssues?.map((i) => i.kind)).toEqual([kind]);
    expect(r.meaningIssues?.[0]?.alternative).toBe(fragment);
    expect(r.response).toBe(bad);
    expect(r.verdict).toBe("not_assessed");
    expect(result(lang, good, p).meaningIssues).toBeUndefined();
  });
test("W29 restore the comma on an expanded infinitive without changing the learner's words", () => {
  for (const [draft, expected] of [
    [
      "Ich habe vergessen das Licht zu löschen.",
      "Ich habe vergessen, das Licht zu löschen.",
    ],
    [
      "Du hast vergessen den neuen Schlüssel abzuholen.",
      "Du hast vergessen, den neuen Schlüssel abzuholen.",
    ],
    [
      "Wir hatten vergessen die Dokumente zu unterschreiben.",
      "Wir hatten vergessen, die Dokumente zu unterschreiben.",
    ],
    [
      "Sie hat vergessen das Licht auszuschalten.",
      "Sie hat vergessen, das Licht auszuschalten.",
    ],
    [
      "Er hat vergessen das Fenster zu schließen.",
      "Er hat vergessen, das Fenster zu schließen.",
    ],
  ] as const) {
    const r = result("de", draft);
    expect(r.correction, draft).toBe(expected);
    expect(r.verdict).toBe("not_assessed");
    expect(result("de", expected).correction).toBeNull();
  }
  for (const s of [
    "Ich habe das Licht zu Hause vergessen.",
    "Ich habe vergessen, das Licht zu löschen.",
    "Ich habe vergessen zu bezahlen.",
    "Sie hat vergessen, was sie sagen wollte.",
    "Er zitierte: „Ich habe vergessen das Licht zu löschen.“",
    "Sie hat vergessen den Weg zu Fuß.",
  ])
    expect(result("de", s).correction, s).toBeNull();
});
test("certainty stays inside the clause that supplies the claim", () => {
  for (const [lang, p, bad, good] of [
    [
      "en",
      "با اینکه باران می‌بارد، بعید است که مسابقه لغو شود.",
      "Even though it is raining, the match will definitely be cancelled.",
      "Even though it is raining, the match is unlikely to be cancelled.",
    ],
    [
      "de",
      "بعید است که او فردا بیاید، چون بیمار است.",
      "Sie wird mit Sicherheit morgen kommen, weil sie krank ist.",
      "Sie kommt vermutlich nicht, weil sie krank ist.",
    ],
    [
      "en",
      "اگر قیمت‌ها افزایش یابد، احتمال کمی دارد که فروش بیشتر شود.",
      "If prices increase, sales are bound to rise.",
      "If prices increase, sales are unlikely to rise.",
    ],
    [
      "de",
      "بعید است که قطار قبل از جلسه برسد.",
      "Der Zug wird vor der Sitzung ganz sicher ankommen.",
      "Der Zug kommt vor der Sitzung wohl kaum an.",
    ],
    [
      "en",
      "او حتماً در آزمون موفق می‌شود.",
      "She is unlikely to pass the test.",
      "She will certainly pass the test.",
    ],
    [
      "de",
      "این کار قطعاً موفق می‌شود.",
      "Der Erfolg ist unwahrscheinlich.",
      "Das wird mit Sicherheit gelingen.",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(
      "certainty",
    );
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
});
test("abstain on uncertain polarity, non-equivalent anchors, and double negation", () => {
  for (const [lang, p, good] of [
    ["en", "بعید نیست فردا بیاید.", "He is certain to come tomorrow."],
    [
      "en",
      "بعید است قطار به موقع برسد.",
      "The train is not certain to arrive on time.",
    ],
    [
      "en",
      "بعید است قطار به موقع برسد.",
      "The train almost certainly won't be on time.",
    ],
    ["en", "بعید است طرح شکست نخورد.", "The plan is certain to fail."],
    [
      "de",
      "بعید است که سفر لغو شود.",
      "Die Reise wird mit Sicherheit nicht abgesagt.",
    ],
    ["de", "بعید است که او قبول کند.", "Es ist nicht sicher, ob er zustimmt."],
    [
      "en",
      "من قبلاً تلویزیون تماشا می‌کردم.",
      "I used to watch TV but no longer do.",
    ],
    [
      "de",
      "من دیشب تلویزیون تماشا نکردم.",
      "Ich habe gestern Abend den Fernseher nicht eingeschaltet.",
    ],
    [
      "en",
      "پیش از صبحانه و پس از کلاس کار کردم.",
      "After class and before breakfast I worked.",
    ],
    ["en", "بعد از صبحانه کار کردم.", "I worked before lunch."],
    ["de", "قبل از جلسه تماس گرفتم.", "Ich rief nach dem Unterricht an."],
    ["en", "من قبل از شام کار کردم.", "I did not work after dinner."],
    [
      "de",
      "بعد از شام تلویزیون دیدیم.",
      "Wir sahen erst nach dem Abendessen fern.",
    ],
    [
      "en",
      "بعید است که او بیاید.",
      "I am certain that it is unlikely that he will come.",
    ],
    ["en", "شاید او دیر برسد.", "She is certainly not guaranteed to be late."],
    [
      "en",
      "ما نه تنها تلویزیون تماشا کردیم، بلکه درس خواندیم.",
      "We not only watched TV but also studied.",
    ],
  ] as const)
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
});
test("recognize TV, film, and the separated German verb without negating another clause", () => {
  for (const [lang, p, bad, good] of [
    [
      "de",
      "امشب تلویزیون نمی‌بینم.",
      "Ich sehe heute Abend fern.",
      "Ich sehe heute Abend nicht fern.",
    ],
    [
      "en",
      "ما دیشب فیلم ندیدیم.",
      "We watched a movie last night.",
      "We didn't see a movie last night.",
    ],
    [
      "de",
      "اگر باران ببارد، تلویزیون تماشا نمی‌کنیم.",
      "Wenn es regnet, sehen wir fern.",
      "Wir sehen nicht fern, wenn es regnet.",
    ],
    [
      "en",
      "وقتی خانه هستم تلویزیون نمی‌بینم.",
      "I watch television at home.",
      "I don't watch television at home.",
    ],
    [
      "en",
      "با اینکه خسته بودیم، فیلم را تماشا کردیم.",
      "Although we were tired, we didn't watch the film.",
      "We watched the film although we were tired.",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe("polarity");
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
});
test("ambiguous pronouns, group negation and double negation ask a short question without an error", () => {
  for (const [lang, p, s, hint] of [
    [
      "en",
      "علی به رضا گفت که او دیر می‌رسد.",
      "Ali told Reza that he would arrive late.",
      "رضا",
    ],
    [
      "de",
      "سارا به مریم گفت که او برنده شده است.",
      "Sara sagte Maryam, dass sie gewonnen hat.",
      "مریم",
    ],
    ["en", "همهٔ کارمندان نیامدند.", "Not all the employees came.", "هیچ‌کس"],
    ["en", "همه نیامدند.", "Nobody came.", "هیچ‌کس"],
    ["en", "همه نیامدند.", "None of them came.", "هیچ‌کس"],
    ["de", "همه نیامدند.", "Niemand kam.", "هیچ‌کس"],
    ["de", "همه نیامدند.", "Keiner ist gekommen.", "هیچ‌کس"],
    ["en", "همه نیامدند.", "Not everyone came.", "هیچ‌کس"],
    ["de", "همه نیامدند.", "Nicht alle kamen.", "هیچ‌کس"],
    [
      "de",
      "همه در جلسه شرکت نکردند.",
      "Nicht alle waren bei der Sitzung dabei.",
      "هیچ‌کس",
    ],
    [
      "en",
      "بعید نیست که فردا باران ببارد.",
      "It is not unlikely that it will rain tomorrow.",
      "بعید نیست",
    ],
    [
      "de",
      "بعید نیست که او فردا بیاید.",
      "Es ist nicht unwahrscheinlich, dass er morgen kommt.",
      "بعید نیست",
    ],
  ] as const) {
    const r = result(lang, s, p);
    expect(r.meaningIssues, s).toBeUndefined();
    expect(r.verdict).toBe("not_assessed");
    expect(html(r), s).toContain("data-meaning-clarification");
    expect(html(r)).toContain(hint);
    expect(html(r)).not.toContain("data-meaning-kind");
  }
  const p = "علی به رضا گفت که او دیر می‌رسد.";
  for (const s of [
    "Ali told Reza that Ali would be late.",
    "Ali told Reza to come early.",
    "Ali told Reza that <script>he</script> would be late.",
  ]) {
    expect(html(result("en", s, p)), s).not.toContain(
      "data-meaning-clarification",
    );
  }
  const base = {
    language: "en",
    response: "Ali told Reza that he would be late.",
    intendedMeaningFa: p,
    verdict: "not_assessed",
  } as const;
  for (const x of [
    base,
    { ...base, openWriting: true, source: "human" as const },
    { ...base, openWriting: true, verdict: "pass" as const },
    { ...base, openWriting: true, intendedMeaningFa: "" },
  ])
    expect(html(make(x))).not.toContain("data-meaning-clarification");
});
test("preserve embedded dass complements, scoped negatives and tight verb frames", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "de",
      "اگر باران ببارد، بعید است که بازی ادامه پیدا کند.",
      "Wenn es regnet, ist es sicher, dass das Spiel weitergeht.",
      "Wenn es regnet, ist es unwahrscheinlich, dass das Spiel weitergeht.",
      "certainty",
    ],
    [
      "de",
      "با اینکه جلسه طولانی بود، بعید است که او خسته شده باشد.",
      "Obwohl die Sitzung lang war, steht fest, dass er müde ist.",
      "Obwohl die Sitzung lang war, ist es unwahrscheinlich, dass er müde ist.",
      "certainty",
    ],
    [
      "de",
      "اگر نتیجه مثبت باشد، لازم نیست در دوره شرکت کنید.",
      "Wenn das Ergebnis positiv ist, dürfen Sie an dem Kurs nicht teilnehmen.",
      "Wenn das Ergebnis positiv ist, müssen Sie an dem Kurs nicht teilnehmen.",
      "obligation",
    ],
    [
      "en",
      "اگر خرید کنم، فقط بعضی از کتاب‌ها را می‌خوانم.",
      "If I buy them, I'll read all of the books.",
      "If I buy them, I will read only some of the books.",
      "quantifier",
    ],
    [
      "en",
      "بعید است که او در جلسه بماند.",
      "There is no doubt that she will stay for the meeting.",
      "It is doubtful that she will stay for the meeting.",
      "certainty",
    ],
    [
      "en",
      "اگر باران نبارد، بعید است که برنامه لغو شود.",
      "If it doesn't rain, the event is certain to be cancelled.",
      "If it doesn't rain, it is unlikely that the event will be cancelled.",
      "certainty",
    ],
    [
      "de",
      "فقط بعضی از نمایندگان آمدند.",
      "Es kamen alle Abgeordneten.",
      "Es kamen nur einige Abgeordnete.",
      "quantifier",
    ],
  ] as const) {
    expect(
      result(lang, bad, p).meaningIssues?.map((x) => x.kind) ?? [],
      bad,
    ).toContain(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  for (const [lang, p, s] of [
    [
      "en",
      "فقط بعضی از دانشجویان به همهٔ سوال‌ها پاسخ دادند.",
      "Only some students answered all the questions.",
    ],
    [
      "en",
      "فقط بعضی از همکاران به همه کمک کردند.",
      "Some of the colleagues helped all of them.",
    ],
    [
      "de",
      "برای این کار مجبور نیستی در خانه بمانی.",
      "Du musst dafür nicht zu Hause bleiben.",
    ],
    [
      "en",
      "اگر تلاش کنیم، بعید است که شکست بخوریم.",
      "If we try, there is no doubt that we will not fail.",
    ],
    [
      "de",
      "اگر هوا خوب باشد، بعید است که سفر لغو شود.",
      "Wenn das Wetter gut ist, ist es nicht sicher, dass die Reise abgesagt wird.",
    ],
    [
      "de",
      "اگر باران ببارد، بعید است که سیل بیاید.",
      "Wenn es regnet, kann man nicht mit Sicherheit sagen, dass es eine Überschwemmung geben wird.",
    ],
    [
      "en",
      "بعید است که قیمت‌ها تغییر کند.",
      "There is no certainty that prices will change.",
    ],
  ] as const)
    expect(result(lang, s, p).meaningIssues, s).toBeUndefined();
});
test("certainty of an inference differs from a necessary conclusion, including negation scope", () => {
  for (const [lang, p, bad, good] of [
    [
      "en",
      "این شواهد لزوماً ثابت نمی‌کند که او مقصر است.",
      "This evidence conclusively proves that he is at fault.",
      "The evidence does not necessarily prove that he is at fault.",
    ],
    [
      "de",
      "این مشاهدات لزوماً نشان نمی‌دهد که روش اشتباه است.",
      "Diese Beobachtungen zeigen zweifelsfrei, dass das Verfahren falsch ist.",
      "Diese Beobachtungen zeigen nicht zwangsläufig, dass das Verfahren falsch ist.",
    ],
    [
      "en",
      "نتایج لزوماً نشان نمی‌دهد که پروژه شکست خورده است.",
      "The results definitely show that the project failed.",
      "The results don't necessarily show that the project failed.",
    ],
    [
      "de",
      "این نتیجه لزوماً به این معنی نیست که روش مؤثر بوده است.",
      "Dieses Ergebnis bedeutet eindeutig, dass die Methode wirksam war.",
      "Dieses Ergebnis bedeutet nicht unbedingt, dass die Methode wirksam war.",
    ],
    [
      "en",
      "این به این معنا نیست که گزارش درست است.",
      "This necessarily means that the report is accurate.",
      "This does not mean that the report is accurate.",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(
      "certainty",
    );
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  for (const [lang, p, s] of [
    [
      "en",
      "این لزوماً ثابت نمی‌کند که تحلیل غلط است.",
      "This does not conclusively prove that the analysis is wrong.",
    ],
    [
      "en",
      "این لزوماً نشان نمی‌دهد که او بی‌گناه است.",
      "This doesn't prove that he is definitely innocent.",
    ],
    [
      "de",
      "این لزوماً نشان نمی‌دهد که نتیجه غلط است.",
      "Das zeigt nicht, dass die Schlussfolgerung zweifelsfrei falsch ist.",
    ],
  ] as const)
    expect(result(lang, s, p).meaningIssues, s).toBeUndefined();
});
test("distinguish a direct object of discuss from approximate quantities, and the dative after widersprechen", () => {
  for (const [lang, s, correct] of [
    ["en", "We discussed about the budget.", "We discussed the budget."],
    [
      "en",
      "She often discusses about her work.",
      "She often discusses her work.",
    ],
    ["en", "They discussed about ten examples.", ""],
    ["en", "The book we discussed about the Alps is fascinating.", ""],
    [
      "de",
      "Die Autorin widersprach die Aussage.",
      "Die Autorin widersprach der Aussage.",
    ],
    [
      "de",
      "Er widerspricht die Vorschrift.",
      "Er widerspricht der Vorschrift.",
    ],
    ["de", "Der Ansicht widersprach die Lehrerin.", ""],
    ["de", "Die Zeugin widersprach den Aussagen.", ""],
  ] as const) {
    expect(result(lang, s).correction, s).toBe(correct || null);
    if (correct) expect(result(lang, correct).correction).toBeNull();
  }
});
test("align a separable on/off event with a second event even if both clauses are reversed", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "en",
      "قبل از اینکه نمایش شروع شود، تلویزیون را خاموش کردم.",
      "I turned the TV off after the show began.",
      "I switched off the TV before the show started.",
      "time",
    ],
    [
      "de",
      "قبل از اینکه نمایش شروع شود، تلویزیون را خاموش کردم.",
      "Ich habe den Fernseher ausgeschaltet, nachdem die Sendung angefangen hatte.",
      "Bevor die Sendung begann, schaltete ich den Fernseher aus.",
      "time",
    ],
    [
      "en",
      "بعد از اینکه کار را تمام کردم، رایانه را خاموش کردم.",
      "I switched off the computer before I finished work.",
      "I finished work before I switched the computer off.",
      "time",
    ],
    [
      "de",
      "پیش از اینکه فیلم شروع شود، چراغ را روشن کردم.",
      "Nachdem der Film begonnen hatte, schaltete ich das Licht ein.",
      "Der Film begann, nachdem ich das Licht eingeschaltet hatte.",
      "time",
    ],
    [
      "de",
      "تلویزیون را روشن کردم.",
      "Ich schaltete den Fernseher aus.",
      "Ich habe den Fernseher eingeschaltet.",
      "action",
    ],
    [
      "en",
      "قبل از اینکه فیلم شروع شود، چراغ را خاموش کردم.",
      "Before the film started, I turned on the light.",
      "I turned the light off before the film began.",
      "action",
    ],
  ] as const) {
    expect(result(lang, bad, p).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  for (const [lang, p, s] of [
    [
      "de",
      "دیشب تلویزیون نگاه نکردم.",
      "Ich habe den Fernseher ausgeschaltet.",
    ],
    ["en", "تلویزیون را خاموش کردم.", "I didn't watch TV."],
    ["en", "چراغ را روشن کردم.", "I turned off the main road."],
    ["de", "چراغ را خاموش کردم.", "Ich schaltete den ersten Gang ein."],
  ] as const)
    expect(result(lang, s, p).meaningIssues, s).toBeUndefined();
});
test("a phone can be a device, while phone as a verb still means to call", () => {
  for (const [p, bad, good, kind] of [
    [
      "بعد از اینکه جلسه شروع شد، گوشی را خاموش کردم.",
      "Before the meeting started, I turned off my phone.",
      "I switched my phone off after the meeting began.",
      "time",
    ],
    [
      "پیش از اینکه فیلم شروع شود، گوشی را روشن کردم.",
      "I switched the phone on after the movie began.",
      "The film started after I turned on my phone.",
      "time",
    ],
    [
      "گوشی را خاموش کردم.",
      "I turned on the phone.",
      "I switched my phone off.",
      "action",
    ],
    [
      "به مریم زنگ نزدم.",
      "I phoned Maryam.",
      "I did not phone Maryam.",
      "polarity",
    ],
  ] as const) {
    expect(result("en", bad, p).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result("en", good, p).meaningIssues, good).toBeUndefined();
  }
  for (const s of [
    "I bought a phone.",
    "I used my phone.",
    "I need a telephone.",
  ])
    expect(
      result("en", s, "به مریم زنگ نزدم.").meaningIssues,
      s,
    ).toBeUndefined();
});
test("no sooner with a noun phrase as the subject of an event", () => {
  for (const [input, output] of [
    [
      "No sooner had the review begun when a new objection emerged.",
      "No sooner had the review begun than a new objection emerged.",
    ],
    [
      "No sooner had the meeting ended when the lights went out.",
      "No sooner had the meeting ended than the lights went out.",
    ],
    [
      "No sooner had a concert started when it began to rain.",
      "No sooner had a concert started than it began to rain.",
    ],
    ["The review had barely begun when the chair spoke.", ""],
    ["They asked when the concert had started.", ""],
    [
      "No sooner had we decided when the review should begin than the schedule changed.",
      "",
    ],
  ] as const) {
    expect(result("en", input).correction, input).toBe(output || null);
    if (output) expect(result("en", output).correction, output).toBeNull();
  }
});

test("offer a formal request after insist, keeping an assertion and the draft intact", () => {
  const draft = "She insisted that he goes there in person.";
  for (const [s, p, correct] of [
    [draft, "", "She insisted that he go there in person."],
    [
      draft,
      "او اصرار کرد که او شخصاً به آنجا برود.",
      "She insisted that he go there in person.",
    ],
    [
      "The director insists that she signs the contract by noon.",
      "",
      "The director insists that she sign the contract by noon.",
    ],
    [
      "We insisted that he attends the hearing.",
      "ما اصرار کردیم که او در جلسه حاضر شود.",
      "We insisted that he attend the hearing.",
    ],
    [
      "They insist that she comes immediately.",
      "",
      "They insist that she come immediately.",
    ],
  ] as const) {
    const r = result("en", s, p);
    expect(r.correction, s).toBe(correct);
    expect(r.response).toBe(s);
    expect(r.verdict).toBe("not_assessed");
    expect(r.points[0]?.kind).toBe("style");
    expect(html(r)).toContain("اگر منظور درخواست است");
    expect(html(r)).not.toContain("اشتباه شما");
    expect(html(r)).not.toContain("تحلیل خطاها");
    expect(r.points[0]?.explanation).toContain("واقعیت");
    expect(result("en", correct, p).correction).toBeNull();
  }
  for (const [text, plan] of [
    [draft, "او تأکید کرد که او شخصاً به آنجا می‌رود."],
    [draft, "او ادعا داشت که او هر بار شخصاً به آنجا می‌رود."],
    ["He insists that she goes there in person every Tuesday.", ""],
    ["She insisted that he should go there in person.", ""],
    ["He insisted that she works there.", ""],
    ["We insist that he goes there regularly.", ""],
    ["I insist that he goes on holiday there every year.", ""],
    ["They insisted that he does not go there in person.", ""],
    ["She insisted that he goes there in person and checks the address.", ""],
    ['"She insisted that he goes there in person."', ""],
  ] as const)
    expect(result("en", text, plan).correction, text).toBeNull();
  for (const supplied of [
    { openWriting: false },
    { openWriting: true, source: "human" as const },
    { openWriting: true, source: "ai" as const },
  ]) {
    expect(
      make({
        language: "en",
        response: draft,
        verdict: "not_assessed",
        ...supplied,
      }).correction,
    ).toBeNull();
  }
  for (const supportLanguage of ["en", "de"] as const) {
    const report = make({
      language: "en",
      response: draft,
      supportLanguage,
      verdict: "not_assessed",
      openWriting: true,
    });
    expect(report.correction).toBe("She insisted that he go there in person.");
    expect(html(report)).not.toContain('data-correction-kind="error"');
  }
});
test("repair an accidental space inside a sentence-initial linking adverb only in context", () => {
  for (const [s, fragment, joined] of [
    [
      "The argument is coherent. Nevertheles s, the claim remains unproven.",
      "Nevertheles s",
      "Nevertheless",
    ],
    [
      "We checked twice. Never theless, the two totals differed.",
      "Never theless",
      "Nevertheless",
    ],
    [
      "Further more, the schedule is unrealistic.",
      "Further more",
      "Furthermore",
    ],
    [
      "The samples differed. Conseque  ntly, we repeated the trial.",
      "Conseque  ntly",
      "Consequently",
    ],
    [
      "The road was busy. Neverthe less, we arrived on time.",
      "Neverthe less",
      "Nevertheless",
    ],
  ] as const) {
    const r = result("en", s),
      good = s.replace(fragment, joined);
    expect(r.correction, s).toBe(good);
    expect(r.response).toBe(s);
    expect(r.verdict).toBe("not_assessed");
    expect(r.points[0]?.original).toBe(fragment);
    expect(r.points[0]?.corrected).toBe(joined);
    expect(r.points[0]?.explanation).toContain("فاصله");
    expect(result("en", good).correction).toBeNull();
  }
  for (const text of [
    "You need to look further. More evidence is required.",
    "Move further, please.",
    "We met Never Theless, a painter.",
    "The label says Nevertheles s, in blue.",
    "Nevertheles s is the label.",
    "Mean while, as a verb, is rare.",
    'He wrote "Nevertheles s, we tried."',
    "More over, please.",
    "There fore, we waited.",
    "Nevertheles\ns, we left.",
  ])
    expect(result("en", text).correction, text).toBeNull();
});

test("language-specific clause markers keep the English verb falls distinct from German falls", () => {
  for (const [language, fa, bad, good, kind] of [
    [
      "en",
      "فقط اگر هزینه کاهش پیدا کند، پیشنهاد را می‌پذیریم.",
      "We'll accept the proposal if the cost falls.",
      "We'll accept the proposal only if the cost falls.",
      "condition",
    ],
    [
      "en",
      "فقط اگر قیمت کاهش یابد، سفارش می‌دهم.",
      "If the price falls, I will place an order.",
      "I will place an order only if the price falls.",
      "condition",
    ],
    [
      "de",
      "اگر باران ببارد، سفر را لغو نمی‌کنیم.",
      "Falls es regnet, sagen wir die Reise ab.",
      "Falls es regnet, sagen wir die Reise nicht ab.",
      "polarity",
    ],
    [
      "en",
      "پیش از اینکه فیلم شروع شود، تلفن را خاموش کردم.",
      "I turned off my phone after the film began.",
      "I turned my phone off before the film started.",
      "time",
    ],
    [
      "de",
      "پیش از اینکه فیلم شروع شود، تلفن را خاموش کردم.",
      "Nachdem der Film begonnen hatte, schaltete ich mein Handy aus.",
      "Der Film begann, nachdem ich mein Handy ausgeschaltet hatte.",
      "time",
    ],
  ] as const) {
    expect(result(language, bad, fa).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result(language, good, fa).meaningIssues, good).toBeUndefined();
  }
});
test("German article agreement accepts modifiers but does not rewrite a location or another noun", () => {
  for (const [s, good] of [
    [
      "Ich brauche eine Buch für die Schule.",
      "Ich brauche ein Buch für die Schule.",
    ],
    [
      "Ich brauche eine Fahrrad für den Weg zur Schule.",
      "Ich brauche ein Fahrrad für den Weg zur Schule.",
    ],
    [
      "Ich kaufe eine Geschenk für meine Mutter.",
      "Ich kaufe ein Geschenk für meine Mutter.",
    ],
    ["Ich möchte eine Fahrradkarte für die Fahrt.", ""],
    ["Sie braucht eine Schule für die Kinder.", ""],
    ["Ich brauche ein Buch für den Urlaub.", ""],
  ] as const) {
    expect(result("de", s).correction, s).toBe(good || null);
    if (good) expect(result("de", good).correction, good).toBeNull();
  }
});
test("German temporal adjuncts retain their position relative to the verb and object", () => {
  for (const [s, good] of [
    [
      "Am Montag wir fahren nach Dresden.",
      "Am Montag fahren wir nach Dresden.",
    ],
    ["Morgen wir fahren ans Meer.", "Morgen fahren wir ans Meer."],
    [
      "Ich hoffe, dass er hat morgen Zeit.",
      "Ich hoffe, dass er morgen Zeit hat.",
    ],
    [
      "Sie glaubt, dass er hat heute genug Zeit.",
      "Sie glaubt, dass er heute genug Zeit hat.",
    ],
    ["Ich hoffe, dass er morgen Zeit hat.", ""],
    ["Ich hoffe, dass sie morgen Zeit haben.", ""],
    ["Am Montag fahren wir nach Köln.", ""],
  ] as const) {
    expect(result("de", s).correction, s).toBe(good || null);
    if (good) expect(result("de", good).correction, good).toBeNull();
  }
});
test("German auf with a masculine singular relative pronoun and a governed accusative", () => {
  for (const [s, good] of [
    [
      "Der Bericht, auf dem sich die Studie bezieht, wurde zurückgezogen.",
      "Der Bericht, auf den sich die Studie bezieht, wurde zurückgezogen.",
    ],
    [
      "Der Entwurf, auf dem sich die Analyse stützt, ist umstritten.",
      "Der Entwurf, auf den sich die Analyse stützt, ist umstritten.",
    ],
    ["Der Stuhl, auf dem sich die Katze ausruht, ist blau.", ""],
    ["Der Bericht, auf dem die Studie beruht, ist noch geheim.", ""],
    ["Der Bericht, auf den sich die Studie bezieht, fehlt.", ""],
  ] as const) {
    expect(result("de", s).correction, s).toBe(good || null);
    if (good) expect(result("de", good).correction, good).toBeNull();
  }
});

test("formal requests use the full base form and separate Persian reporting verbs from assertions", () => {
  for (const [draft, plan, expected] of [
    [
      "The coach insists that she finishes the race in person.",
      "",
      "The coach insists that she finish the race in person.",
    ],
    [
      "He insists that she comes to the office.",
      "او اصرار می‌کند که او به اداره بیاید.",
      "He insists that she come to the office.",
    ],
    [
      "He insists that she comes in person.",
      "او اصرار می‌کند که او همیشه حضوری می‌آید.",
      "",
    ],
    [
      "She insists that he goes there in person.",
      "او اصرار داشت که او شخصاً می رود.",
      "",
    ],
    [
      "She insists that he goes there in person.",
      "او می‌گوید که او برای خرید حضوری به آنجا می‌رود.",
      "",
    ],
    [
      "They insisted that he submits the report in person.",
      "آنها اصرار داشتند که او گزارش را تحویل ندهد.",
      "",
    ],
  ] as const)
    expect(result("en", draft, plan).correction, draft).toBe(expected || null);
});

test("distinguish travelling to a destination from going to plus an infinitive", () => {
  const p = "من امروز به موزه نمی‌روم.";
  expect(
    result("en", "I am going to the museum today.", p).meaningIssues?.[0]?.kind,
  ).toBe("polarity");
  expect(
    result("en", "I'm not going to the museum today.", p).meaningIssues,
  ).toBeUndefined();
  expect(
    result(
      "en",
      "I'm going to my office today.",
      "من امروز به اداره‌ام نمی‌روم.",
    ).meaningIssues?.[0]?.kind,
  ).toBe("polarity");
  for (const s of [
    "I am going to park the car.",
    "I am going to bank the cheque.",
    "I am going to paint today.",
    "I am going to visit the museum today.",
    "I'm going to call a taxi.",
  ])
    expect(result("en", s, p).meaningIssues, s).toBeUndefined();
});
test("read a document as the condition for a hypothetical outcome", () => {
  for (const [language, p, bad, good] of [
    [
      "en",
      "اگر گزارش را پیش از جلسه خوانده بودم، اشتباه را پیدا می‌کردم.",
      "If I read the report before the meeting, I will find the mistake.",
      "Had I read the report before the meeting, I would have found the mistake.",
    ],
    [
      "de",
      "اگر گزارش را پیش از جلسه خوانده بودم، اشتباه را پیدا می‌کردم.",
      "Wenn ich den Bericht vor der Sitzung lese, werde ich den Fehler finden.",
      "Hätte ich den Bericht vor der Sitzung gelesen, hätte ich den Fehler gefunden.",
    ],
    [
      "en",
      "اگر نامه را خوانده بودی، زودتر می‌آمدی.",
      "If you read the letter, you will come earlier.",
      "If you had read the letter, you would have come sooner.",
    ],
    [
      "de",
      "اگر نامه را خوانده بودی، زودتر می‌آمدی.",
      "Wenn du den Brief liest, wirst du früher kommen.",
      "Wenn du den Brief gelesen hättest, wärst du früher gekommen.",
    ],
  ] as const) {
    expect(result(language, bad, p).meaningIssues?.[0]?.kind, bad).toBe(
      "hypothesis",
    );
    expect(result(language, good, p).meaningIssues, good).toBeUndefined();
  }
  expect(
    result("en", "I attended the reading.", "من گزارش را نخواندم.")
      .meaningIssues,
  ).toBeUndefined();
  expect(
    result("de", "Ich habe den Brief gelesen.", "من آواز نخواندم.")
      .meaningIssues,
  ).toBeUndefined();
});
test("omit the comma after an initial trotz adjunct, keep the one before a relative clause", () => {
  for (const [s, good] of [
    [
      "Trotz des Zeitdrucks, arbeiteten wir sorgfältig.",
      "Trotz des Zeitdrucks arbeiteten wir sorgfältig.",
    ],
    [
      "Trotz der Hitze, arbeitete ich weiter.",
      "Trotz der Hitze arbeitete ich weiter.",
    ],
    [
      "Trotz des Zeitdrucks, der auf uns lastete, arbeiteten wir sorgfältig.",
      "",
    ],
    ["Trotz des Lärms arbeiteten wir konzentriert.", ""],
  ] as const)
    expect(result("de", s).correction, s).toBe(good || null);
});

test("different perspectives on a transaction are not automatically opposing actions", () => {
  for (const [lang, fa, bad, good] of [
    [
      "en",
      "ما بسته را فرستادیم.",
      "We received the parcel.",
      "We mailed the parcel.",
    ],
    [
      "de",
      "من گوشی‌ام را فروختم.",
      "Ich kaufte mein Handy.",
      "Ich verkaufte mein Handy.",
    ],
    [
      "en",
      "وقتی هوا سرد است، در حیاط غذا نمی‌خورم.",
      "When it is cold, I eat in the yard.",
      "When it is cold, I don't eat in the yard.",
    ],
    [
      "de",
      "اگر او نیاید، منتظر نمی‌مانم.",
      "Wenn sie nicht kommt, warte ich.",
      "Wenn sie nicht kommt, warte ich nicht.",
    ],
    [
      "en",
      "وقتی دخترم در سفر بود، خوب نمی‌خوابیدم.",
      "When my daughter was away, I slept well.",
      "When my daughter was away, I didn't sleep well.",
    ],
    [
      "de",
      "اگر گواهی را امضا کرده بودی، به اینجا نمی‌آمدی.",
      "Wenn du die Bescheinigung unterschreibst, wirst du nicht hierher kommen.",
      "Hättest du die Bescheinigung unterschrieben, wärst du nicht hierher gekommen.",
    ],
    [
      "de",
      "فقط اگر درخواست پذیرفته شود، می‌توانیم سفر کنیم.",
      "Wir können reisen, wenn der Antrag angenommen wird.",
      "Wir können nur reisen, wenn der Antrag angenommen wird.",
    ],
    [
      "en",
      "گرچه باران بارید، رفتیم.",
      "Because it rained, we left.",
      "Although it rained, we left.",
    ],
    [
      "de",
      "ما فقط نُه بطری داریم.",
      "Wir haben nur sieben Flaschen.",
      "Wir haben nur neun Flaschen.",
    ],
    [
      "en",
      "درآمد فقط ۲۲ درصد بیشتر شد.",
      "Income rose by only 12%.",
      "Income rose by only 22 percent.",
    ],
    [
      "de",
      "پریروز با او صحبت کردم.",
      "Ich sprach gestern mit ihr.",
      "Ich habe vorgestern mit ihr gesprochen.",
    ],
    [
      "en",
      "اگر بیمار هستی، نباید شرکت کنی.",
      "If you're ill, you don't have to attend.",
      "If you're ill, you aren't allowed to attend.",
    ],
    [
      "en",
      "لازم نیست برای ورود پول بدهی.",
      "You're not allowed to pay to get in.",
      "You don't have to pay to get in.",
    ],
  ] as const) {
    const r = result(lang, bad, fa);
    expect(r.meaningIssues?.length ?? 0, bad).toBeGreaterThan(0);
    expect(r.response).toBe(bad);
    expect(r.verdict).toBe("not_assessed");
    expect(result(lang, good, fa).meaningIssues, good).toBeUndefined();
  }
});
test("no spurious conflicts for passive voice, scope, other subjects or equivalent quantities", () => {
  for (const [lang, fa, answer] of [
    ["en", "من برای مینا کتاب فرستادم.", "Mina received a book from me."],
    ["en", "من ماشین را به او فروختم.", "He bought the car from me."],
    ["de", "من خانه را از او خریدم.", "Er verkaufte mir das Haus."],
    ["de", "من نامه را دریافت کردم.", "Der Brief wurde mir geschickt."],
    ["en", "نامه برای ما ارسال شد.", "We received the letter."],
    ["en", "من اینجا زندگی می‌کنم.", "I don't live far from here."],
    [
      "en",
      "نه تنها پنج کتاب خریدم بلکه دو کتاب هم هدیه گرفتم.",
      "Not only did I buy five books, but I also got two as gifts.",
    ],
    ["en", "من نه چای می‌نوشم نه قهوه.", "I drink neither tea nor coffee."],
    ["en", "او فقط ۵۰ درصد را پرداخت.", "She paid half."],
    [
      "en",
      "۲۰ درصد از ۵۰۰ نفر این گزینه را انتخاب کردند.",
      "100 of 500 people chose this option.",
    ],
    ["de", "دیروز صبح به او کمک کردم.", "Gestern Morgen half ich ihr."],
    [
      "de",
      "او فقط چای می‌نوشد اگر صبح زود بیدار شود.",
      "Sie trinkt nur Tee, wenn sie früh aufwacht.",
    ],
    ["en", "گزارش را امضا کردم.", "I signed the report without reading it."],
    ["en", "او قطعاً می‌آید.", "She will come, perhaps by train."],
    ["en", "کمتر از ۲٫۵ درصد بود.", "It was less than 2.5 percent."],
    [
      "de",
      "فقط اگر فرصت باشد، درخواست می‌دهیم.",
      "Nur wenn wir Zeit haben, stellen wir einen Antrag.",
    ],
  ] as const)
    expect(result(lang, answer, fa).meaningIssues, answer).toBeUndefined();
});

test("advisory edits for missing articles, prepositions and embedded word order preserve the draft", () => {
  for (const [lang, input, expected] of [
    [
      "en",
      "My aunt is architect in Munich.",
      "My aunt is an architect in Munich.",
    ],
    [
      "en",
      "Does she know where does he work now?",
      "Does she know where he works now?",
    ],
    [
      "en",
      "She asked why did they leave early.",
      "She asked why they left early.",
    ],
    [
      "en",
      "They waited us at the library.",
      "They waited for us at the library.",
    ],
    [
      "en",
      "I have worked here since six months.",
      "I have worked here for six months.",
    ],
    [
      "en",
      "Although she worked hard, but she missed the deadline.",
      "Although she worked hard, she missed the deadline.",
    ],
    [
      "de",
      "Er interessiert sich an moderne Kunst.",
      "Er interessiert sich für moderne Kunst.",
    ],
    [
      "de",
      "Wir möchten wissen, wann fährt der Bus.",
      "Wir möchten wissen, wann der Bus fährt.",
    ],
    [
      "de",
      "Sie fragt, ob darf ich bleiben.",
      "Sie fragt, ob ich bleiben darf.",
    ],
    [
      "de",
      "Ich fahre mit der Zug nach Berlin.",
      "Ich fahre mit dem Zug nach Berlin.",
    ],
    [
      "de",
      "Der Mann, den wir geholfen haben, wartet draußen.",
      "Der Mann, dem wir geholfen haben, wartet draußen.",
    ],
    [
      "de",
      "Die Lehrerin, die ich vertraue, ist hier.",
      "Die Lehrerin, der ich vertraue, ist hier.",
    ],
  ] as const) {
    const r = result(lang, input);
    expect(r.correction, input).toBe(expected);
    expect(r.response).toBe(input);
    expect(r.verdict).toBe("not_assessed");
    expect(result(lang, expected).correction).toBeFalsy();
  }
});
test("transfer patterns leave valid alternative constructions and lexical lookalikes alone", () => {
  for (const [lang, input] of [
    ["en", "He is married with two children."],
    ["en", "I have lived here since two years ago."],
    ["en", "They entered into a contract with our company."],
    ["en", "I listened to music on my way to work."],
    ["en", "We went to home games every weekend."],
    ["en", "Why did she leave so soon?"],
    ["en", "I know where he works now."],
    ["en", "The doctors waited me out."],
    ["en", "She made a choice, but he disagreed."],
    ["en", "Not only the report but also the minutes were revised."],
    ["en", "There is a three-year-old boy in the garden."],
    ["en", "She is a doctor of philosophy."],
    ["de", "Sie ist mit einer Ärztin verheiratet."],
    ["de", "Wir haben das Auto nach Köln gefahren."],
    ["de", "Ich bin in der Berliner Innenstadt."],
    ["de", "Ich habe keine Zeit, auf den Bus zu warten."],
    ["de", "Wann kommt der Zug in Berlin an?"],
    ["de", "Der Stuhl, auf dem wir sitzen, ist bequem."],
    ["de", "Die Frau, die mir hilft, kenne ich gut."],
    ["de", "Die Lehrerin, die der Frau geholfen hat, geht nach Hause."],
    ["de", "Die Frau, die ich gestern gesehen habe, wohnt nebenan."],
    ["de", "Die Chancen hängen von vielen Umständen ab."],
    ["de", "Er bestand die Prüfung an einer privaten Hochschule."],
  ] as const)
    expect(result(lang, input).correction, input).toBeFalsy();
});

test("quoted teaching contrasts and actual answers have different edit boundaries", () => {
  for (const [lang, text] of [
    ["de", "Nicht: Ich warte für den Bus. Sondern: auf den Bus."],
    ["en", "Wrong: She goes to home. Correct: She goes home."],
    ["en", "Incorrect: I am agree with you. Correct: I agree with you."],
    ["de", "Falsch: Wir warten für den Zug. Richtig: Wir warten auf den Zug."],
    ["de", "Ich fahre mit der Buslinie neun."],
    ["de", "Die Kinder, die ich gestern gesehen habe, spielen im Park."],
    ["en", "I have two years of experience."],
    ["en", "The success of the plan and the budget depend on the vote."],
    ["en", "I know where he is, but where was she?"],
    ["en", "Although she was mistaken, she did try to help."],
    ["en", "I know why he did leave."],
    ["en", "She is a guest in our home."],
  ] as const)
    expect(result(lang, text).correction, text).toBeFalsy();
});

test("read clause scope, dates and event direction without confusing nouns or pronouns", () => {
  for (const [lang, p, bad, good, kind] of [
    [
      "de",
      "او هر روز یک بسته می‌فرستد.",
      "Sie bekommt jeden Tag ein Paket.",
      "Sie schickt jeden Tag ein Paket.",
      "action",
    ],
    [
      "en",
      "ما نزدیک ایستگاه زندگی نمی‌کنیم.",
      "We live near the station.",
      "We don't live near the station.",
      "polarity",
    ],
    [
      "de",
      "من هنوز چیزی نخورده‌ام.",
      "Ich habe schon etwas gegessen.",
      "Ich habe noch nichts gegessen.",
      "polarity",
    ],
    [
      "de",
      "پیش از اینکه اعضا رأی را اعلام کنند، صورت‌جلسه را امضا کردم.",
      "Nachdem die Mitglieder das Votum bekannt gegeben hatten, unterschrieb ich das Protokoll.",
      "Bevor die Mitglieder das Votum bekannt gaben, unterschrieb ich das Protokoll.",
      "time",
    ],
    [
      "en",
      "بعد از اینکه قیمت‌ها را اعلام کردند، گزارش را منتشر کردیم.",
      "Before they announced the prices, we published the report.",
      "We published the report after they announced the prices.",
      "time",
    ],
    [
      "de",
      "با آنکه بیمار بود، شام خورد.",
      "Obwohl er krank war, aß er kein Abendessen.",
      "Obwohl er krank war, aß er Abendessen.",
      "polarity",
    ],
    [
      "en",
      "اگر توافق را خوانده بودم، آن را رد می‌کردم.",
      "If I read the agreement, I will reject it.",
      "If I had read the agreement, I would have rejected it.",
      "hypothesis",
    ],
  ] as const) {
    expect(
      result(lang, bad, p).meaningIssues?.map((x) => x.kind),
      bad,
    ).toContain(kind);
    expect(result(lang, good, p).meaningIssues, good).toBeUndefined();
  }
  for (const [lang, p, s] of [
    [
      "de",
      "من هزینهٔ غذا را نپرداختم.",
      "Ich habe nicht für das Essen bezahlt.",
    ],
    ["de", "او دو بلیت فرستاد.", "Sie haben zwei Karten bekommen."],
    ["de", "او دیروز اینجا بود.", "Sie war gestern Morgen hier."],
    [
      "en",
      "ما پریروز به سفر رفتیم.",
      "We went on a trip the day before yesterday.",
    ],
    ["en", "او یک بسته برای من ارسال کرد.", "I received a parcel from her."],
    ["en", "او نامه را برای من فرستاد.", "The letter was sent to me."],
    ["de", "ما منتظر آنها بودیم.", "Wir warteten auf sie."],
    [
      "en",
      "فردا نه کلاس داریم نه جلسه.",
      "Tomorrow we have neither a class nor a meeting.",
    ],
  ] as const)
    expect(result(lang, s, p).meaningIssues, s).toBeUndefined();
});
test("distinguish times of day and genders in article and relative clause suggestions", () => {
  for (const [s, expected] of [
    ["Es ist ein Uhr.", ""],
    ["Es ist ein Uhr morgens.", ""],
    [
      "Sie fragt sich, wann kann er kommen.",
      "Sie fragt sich, wann er kommen kann.",
    ],
    [
      "Die These, auf der sich der Autor stützt, ist falsch.",
      "Die These, auf die sich der Autor stützt, ist falsch.",
    ],
    ["Die Bank, auf der sie saß, ist noch da.", ""],
    ["Die Straße, auf der sich der Bus befindet, ist gesperrt.", ""],
    ["Ich trinke vor dem Essen Wasser.", ""],
  ] as const)
    expect(result("de", s).correction ?? "", s).toBe(expected);
});

test("initial es can anticipate a plural subject and abridged forms are not safe spelling edits", () => {
  for (const sentence of [
    "Es sind noch fünf Tage bis zur Prüfung.",
    "Es sind gestern viele neue Gäste angekommen.",
    "Es kommen jeden Tag mehr Menschen zu uns.",
    "Es arbeiten viele Frauen in der Werkstatt.",
    "Es sind heute zu viele.",
    "Es spielen zwei Kinder im Garten.",
    "Es sind Anfragen eingegangen.",
    "Bei euch siehts gut aus.",
    "Sie sind bessre Freunde als früher.",
    "An diesem Tag settzen wir das Gespräch fort.",
  ])
    expect(result("de", sentence).correction, sentence).toBeFalsy();
  for (const [bad, ok] of [
    [
      "Gestern settzen wir das Gespräch fort.",
      "Gestern setzten wir das Gespräch fort.",
    ],
    ["Er sind sehr müde.", "Er ist sehr müde."],
    ["Es sind kalt.", "Es ist kalt."],
    ["Es sind zehn Persnoen im Saal.", "Es sind zehn Personen im Saal."],
  ] as const)
    expect(result("de", bad).correction, bad).toBe(ok);
});

test("highlight complete words for contractions and keep German morning separate from tomorrow", () => {
  const option = result(
    "en",
    "You're not allowed to return the books today.",
    "لازم نیست امروز کتاب‌ها را پس بدهی.",
  );
  expect(option.meaningIssues?.[0]?.evidence).toBe("You're not allowed to");
  for (const [fa, s] of [
    [
      "امروز صبح با هم تلفنی صحبت کردیم.",
      "Heute Morgen haben wir miteinander telefoniert.",
    ],
    ["فردا صبح می‌آیم.", "Morgen früh komme ich."],
    [
      "پریروز با هم صحبت کردیم.",
      "Vorgestern haben wir miteinander gesprochen.",
    ],
    ["پس‌فردا نامه را می‌فرستم.", "Übermorgen schicke ich den Brief."],
    ["او دیروز دیر کار کرد.", "Er arbeitete bis zum frühen Morgen."],
  ] as const)
    expect(result("de", s, fa).meaningIssues, s).toBeUndefined();
  expect(
    result(
      "de",
      "Heute Morgen gehe ich nicht ins Büro.",
      "فردا صبح به دفتر نمی‌روم.",
    ).meaningIssues?.[0]?.kind,
  ).toBe("date");
  expect(
    result(
      "en",
      "If you agree, I'll sell the tickets.",
      "اگر موافقی، بلیت‌ها را می‌خرم.",
    ).meaningIssues?.[0]?.kind,
  ).toBe("action");
});

test("German nichts with a modal and an inquiry as the object of beginnen", () => {
  const conditions = [
    [
      "وقتی اینجا هستی، لازم نیست چیزی بخری.",
      "Du darfst hier nichts kaufen.",
      "Du musst hier nichts kaufen.",
      "obligation",
    ],
    [
      "نباید چیزی امضا کنی.",
      "Du musst nichts unterschreiben.",
      "Du darfst nichts unterschreiben.",
      "obligation",
    ],
    [
      "اگر گزارش را منتشر کنیم، گروه تحقیق را شروع می‌کند.",
      "Wenn die Gruppe die Untersuchung beginnt, veröffentlichen wir den Bericht.",
      "Wenn wir den Bericht veröffentlichen, beginnt die Gruppe die Untersuchung.",
      "relation",
    ],
  ] as const;
  for (const [fa, bad, good, kind] of conditions) {
    expect(result("de", bad, fa).meaningIssues?.[0]?.kind, bad).toBe(kind);
    expect(result("de", good, fa).meaningIssues, good).toBeUndefined();
  }
  expect(
    result(
      "de",
      "Du darfst nicht nur unterschreiben, sondern auch mitentscheiden.",
      "لازم نیست فقط امضا کنی.",
    ).meaningIssues,
  ).toBeUndefined();
});

test("specific intent mismatches stay advisory, even inside a conditional", () => {
  for (const [lang, text, plan, kind] of [
    [
      "en",
      "If you call me on Thursday, I will come.",
      "اگر روز سه‌شنبه به من زنگ بزنی، می‌آیم.",
      "date",
    ],
    [
      "de",
      "Wenn du mich am Donnerstag anrufst, komme ich.",
      "اگر روز سه‌شنبه به من زنگ بزنی، می‌آیم.",
      "date",
    ],
    ["en", "My appointment is on Monday.", "نوبت من چهارشنبه است.", "date"],
    [
      "de",
      "Wir treffen uns am Freitag.",
      "ما روز یک‌شنبه همدیگر را می‌بینیم.",
      "date",
    ],
    [
      "de",
      "Ich habe meiner Schwester Geld geliehen.",
      "خواهرم به من پول قرض داد.",
      "roles",
    ],
    [
      "en",
      "I lent my sister the money.",
      "خواهرم پول را به من قرض داد.",
      "roles",
    ],
    [
      "de",
      "Mein Bruder hat mir Geld geliehen.",
      "من به برادرم پول قرض دادم.",
      "roles",
    ],
    [
      "en",
      "I borrowed some money from my brother.",
      "به برادرم پول قرض دادم.",
      "roles",
    ],
    [
      "de",
      "Der Zug kam an, bevor wir gingen.",
      "قطار بعد از آنکه ما رفتیم رسید.",
      "time",
    ],
    [
      "en",
      "The train arrived before we left.",
      "قطار بعد از آنکه ما رفتیم رسید.",
      "time",
    ],
  ] as const) {
    const r = result(lang, text, plan);
    expect(
      r.meaningIssues?.some((row) => row.kind === kind),
      text,
    ).toBe(true);
    expect(r.verdict).toBe("not_assessed");
  }
});
test("no role, weekday or time warning for matching, reordered or ambiguous references", () => {
  for (const [lang, text, plan] of [
    [
      "de",
      "Ich habe mir Geld von meiner Schwester geliehen.",
      "خواهرم به من پول قرض داد.",
    ],
    ["en", "My brother lent me money.", "برادرم به من پول قرض داد."],
    [
      "de",
      "Ich habe meiner Schwester Geld geliehen.",
      "من به خواهرم پول قرض دادم.",
    ],
    ["en", "I borrowed money from my sister.", "خواهرم پول را به من قرض داد."],
    ["en", "I will come on Tuesday.", "سه شنبه می‌آیم."],
    ["de", "Heute ist Mittwoch.", "امروز چهارشنبه است."],
    ["de", "Wir kommen am Samstag oder Montag.", "ما دوشنبه یا شنبه می‌آییم."],
    [
      "en",
      "We left before the train arrived.",
      "قطار بعد از آنکه ما رفتیم رسید.",
    ],
    [
      "de",
      "Wir gingen, bevor der Zug ankam.",
      "قطار بعد از آنکه ما رفتیم رسید.",
    ],
  ] as const)
    expect(result(lang, text, plan).meaningIssues ?? [], text).toEqual([]);
});
test("time-marked past and infinitives after modals survive simultaneous misspellings", () => {
  for (const [lang, text, expected] of [
    ["en", "I have seen him yesterday.", "I saw him yesterday."],
    ["en", "She has eaten lunch yesterday.", "She ate lunch yesterday."],
    ["en", "I have seen her since yesterday.", ""],
    [
      "de",
      "Wir müssen uns an die neue Wohnung gewöhen.",
      "Wir müssen uns an die neue Wohnung gewöhnen.",
    ],
    [
      "de",
      "Sie konnte sich nur shcwer an den neuuen Tagesabaluf gewöhen.",
      "Sie konnte sich nur schwer an den neuen Tagesablauf gewöhnen.",
    ],
    ["de", "Ich gewöhne mich an die neue Wohnung.", ""],
    [
      "de",
      "Ich freue mich auf dich zu sehen.",
      "Ich freue mich darauf, dich zu sehen.",
    ],
  ] as const)
    expect(result(lang, text).correction ?? "", text).toBe(expected);
});

test("nearby repaired words disambiguate lexical contrasts without editing valid lookalikes", () => {
  for (const [language, input, want] of [
    ["en", "I wonder if you cold help me.", "I wonder if you could help me."],
    [
      "en",
      "Please read the sings carefully.",
      "Please read the signs carefully.",
    ],
    ["en", "She bought ice cram.", "She bought ice cream."],
    ["en", "I will finish in thee weeks.", "I will finish in three weeks."],
    [
      "en",
      "They have worked here sice April.",
      "They have worked here since April.",
    ],
    ["en", "The child sings every day.", ""],
    ["en", "It is cold outside.", ""],
    [
      "de",
      "Miene Kinder fahren heute nach Berlin.",
      "Meine Kinder fahren heute nach Berlin.",
    ],
    [
      "de",
      "Die Bibliothek bliebt geschlossen, bis die Arbeiten beendet sind.",
      "Die Bibliothek bleibt geschlossen, bis die Arbeiten beendet sind.",
    ],
    ["de", "Der Hund hat braune Auen.", "Der Hund hat braune Augen."],
    ["de", "Die grünen Auen liegen am Fluss.", ""],
    ["de", "Ihr bliebt zu Hause.", ""],
    ["de", "Mit ernster Miene gingen sie nach Hause.", ""],
    ["de", "Wir wollen der Gemeinschaft dienen.", ""],
  ] as const) {
    const r = result(language, input);
    expect(r.correction ?? "", input).toBe(want);
    if (want) expect(result(language, want).correction).toBeFalsy();
  }
});

test("consider repaired neighbours once and ask when an auxiliary is ambiguous", () => {
  expect(result("de", "Usnere Kaze hat grnüe Auen.").correction).toBe(
    "Unsere Katze hat grüne Augen.",
  );
  expect(
    result(
      "de",
      "Die Bilder, die sie damals gezeichnet htten, sind weg.",
    ).spellingChoice?.options.map((x) => x.word),
  ).toEqual(["hatten", "hätten"]);
});

test("repair bounded gaps in temporal clauses, collocations and German inflection", () => {
  for (const [lang, text, want] of [
    ["en", "We bought fresh brad.", "We bought fresh bread."],
    [
      "en",
      "Whiile they were eating, I waited.",
      "While they were eating, I waited.",
    ],
    ["en", "The winess told us everything.", "The witness told us everything."],
    ["en", "This higes on the cost.", "This hinges on the cost."],
    ["en", "There is compeling evidence.", "There is compelling evidence."],
    ["en", "I used a brad to fix the frame.", ""],
    ["de", "Mene Schwester ist müde.", "Meine Schwester ist müde."],
    ["de", "Wir treffen usere Freunde.", "Wir treffen unsere Freunde."],
    ["de", "Zwei Kollgen warten draußen.", "Zwei Kollegen warten draußen."],
    [
      "de",
      "Wenn du ein Buch list, lerne ich.",
      "Wenn du ein Buch liest, lerne ich.",
    ],
    ["de", "Das Problem blebt ungelöst.", "Das Problem bleibt ungelöst."],
    ["de", "Wir müssen darüber nachdenen.", "Wir müssen darüber nachdenken."],
    ["de", "Er hat die List durchschaut.", ""],
    ["de", "Er nennt die hohen Kosten.", ""],
    ["de", "Ich mag die braune Tasche.", ""],
  ] as const) {
    expect(result(lang, text).correction ?? "", text).toBe(want);
    if (want) expect(result(lang, want).correction).toBeFalsy();
  }
});
test("German location cues resolve play in context, while names and literal meanings remain intact", () => {
  for (const [text, expected] of [
    ["Die Kinder spieen vor dem Haus.", "Die Kinder spielen vor dem Haus."],
    ["Die Drachen speien Feuer.", ""],
    ["Wir besuchen usere Eltern.", "Wir besuchen unsere Eltern."],
    [
      "Am Montag treffen wir usere Nachbarn.",
      "Am Montag treffen wir unsere Nachbarn.",
    ],
    ["Mene Tochter liest gerne.", "Meine Tochter liest gerne."],
    ["Herr Mene trinkt Kaffee.", ""],
    [
      "Die Grenze ist von einer gewissen Unscährfe geprägt.",
      "Die Grenze ist von einer gewissen Unschärfe geprägt.",
    ],
  ] as const) {
    expect(result("de", text).correction ?? "", text).toBe(expected);
  }
});

test("preserve attributive comparative endings before a German noun", () => {
  for (const [text, expected] of [
    [
      "Günstigre Wohnungen sind schwer zu finden.",
      "Günstigere Wohnungen sind schwer zu finden.",
    ],
    ["Eine höhre Rechnung ist möglich.", "Eine höhere Rechnung ist möglich."],
    ["Eine günstigere Lösung wäre gut.", ""],
    ["Die Miete ist höher als zuvor.", ""],
    ["Er wohnt in einem höheren Stockwerk.", ""],
    ["Die billigere Wohnung ist kleiner.", ""],
  ] as const)
    expect(result("de", text).correction ?? "", text).toBe(expected);
});

test("short omitted letters need local evidence and never justify changing names", () => {
  for (const [lang, text, want] of [
    ["en", "How mch are these shoes?", "How much are these shoes?"],
    ["en", "I lve near a lake.", "I live near a lake."],
    ["en", "I pay tennis on Fridays.", "I play tennis on Fridays."],
    ["en", "I pay tennis coaches well.", ""],
    ["en", "We tke the bus.", "We take the bus."],
    ["en", "A meal wth rice.", "A meal with rice."],
    ["en", "My name is Saara.", ""],
    ["de", "Ich hbe eine Frage.", "Ich habe eine Frage."],
    ["de", "Ich heße Lara.", "Ich heiße Lara."],
    ["de", "Ich heiße Saara.", ""],
    ["de", "Wir fahren nch München.", "Wir fahren nach München."],
    [
      "de",
      "Nch der Schule gehe ich nach Hause.",
      "Nach der Schule gehe ich nach Hause.",
    ],
    ["de", "Er trinkt Wein.", ""],
    ["de", "Wir fahren um aht Uhr.", "Wir fahren um acht Uhr."],
  ] as const) {
    expect(result(lang, text).correction ?? "", text).toBe(want);
    if (want) expect(result(lang, want).correction).toBeFalsy();
  }
});

test("short word frames can see a repaired neighbour once without losing other suggestions", () => {
  for (const [lang, text, want] of [
    ["en", "I lve naer the paark.", "I live near the park."],
    ["en", "I pay teennis on Suundays.", "I play tennis on Sundays."],
    ["en", "I lkie rice wth vegteables.", "I like rice with vegetables."],
    [
      "en",
      "I mised the bus, so I tok a taaxi.",
      "I missed the bus, so I took a taxi.",
    ],
    ["en", "I pay teennis coaches well.", "I pay tennis coaches well."],
    [
      "de",
      "Gestren habe ich einen Film üebr Berlin geehen.",
      "Gestern habe ich einen Film über Berlin gesehen.",
    ],
  ] as const) {
    expect(result(lang, text).correction, text).toBe(want);
    expect(result(lang, want).correction).toBeFalsy();
  }
});

test("course compounds keep accusative articles after an internal swap", () => {
  for (const [text, want] of [
    [
      "Ich möchte eien Sprackhurs besuchen.",
      "Ich möchte einen Sprachkurs besuchen.",
    ],
    [
      "Ich will eien Deutschkurs belegen.",
      "Ich will einen Deutschkurs belegen.",
    ],
    [
      "Wir möchten eien Abendkurs buchen.",
      "Wir möchten einen Abendkurs buchen.",
    ],
    ["Ich möchte eine Sprachschule besuchen.", ""],
    ["Ich lerne in einem Sprachkurs.", ""],
    ["Ein Sprachkurs beginnt heute.", ""],
  ] as const)
    expect(result("de", text).correction ?? "", text).toBe(want);
});
test("home, cooking, finishing and passive contexts preserve valid lookalikes", () => {
  for (const [lang, text, want] of [
    ["en", "I am cookiing diner.", "I am cooking dinner."],
    ["en", "We had lunch at the diner.", ""],
    ["en", "She hopes to finnish on time.", "She hopes to finish on time."],
    ["en", "We switched to Finnish yesterday.", ""],
    ["de", "Er ist zu Hase geblieben.", "Er ist zu Hause geblieben."],
    ["de", "Der Hase ist im Garten.", ""],
    ["de", "Der Laden ligt neben der Bank.", "Der Laden liegt neben der Bank."],
    ["de", "Knnst du bitte kommen?", "Kannst du bitte kommen?"],
    ["de", "Die Rechnung wude bezahlt.", "Die Rechnung wurde bezahlt."],
    ["de", "Sein Vaer kommt später.", "Sein Vater kommt später."],
  ] as const) {
    expect(result(lang, text).correction ?? "", text).toBe(want);
    if (want) expect(result(lang, want).correction).toBeFalsy();
  }
});

test("high-risk noun and infinitive collisions must not turn a typo into an unrelated suggestion", () => {
  for (const [lang, text, want] of [
    ["en", "They hope to cut csts.", "They hope to cut costs."],
    [
      "en",
      "We want to reduce csts and improve quality.",
      "We want to reduce costs and improve quality.",
    ],
    ["en", "The cats are outside.", ""],
    [
      "de",
      "Seitem ich hier bin, lerne ich viel.",
      "Seitdem ich hier bin, lerne ich viel.",
    ],
    ["de", "Wir lesen zwei Seiten.", ""],
    ["de", "Ich hätte gerne eien Kafee.", "Ich hätte gerne einen Kaffee."],
    ["de", "Ich hätte gern eine Tasse Kaffee.", ""],
    [
      "de",
      "Ich freue mich auf deinen Bsuch.",
      "Ich freue mich auf deinen Besuch.",
    ],
    ["de", "Wir stehen hinter dem Busch.", ""],
    [
      "de",
      "Der Kurs könnte morgen beginen.",
      "Der Kurs könnte morgen beginnen.",
    ],
    ["de", "Die Methode ist rbust.", "Die Methode ist robust."],
    ["de", "Die Analyse konnte beginen.", "Die Analyse konnte beginnen."],
    ["de", "Die Brust ist ein Körperteil.", ""],
  ] as const) {
    expect(result(lang, text).correction ?? "", text).toBe(want);
    if (want) expect(result(lang, want).correction).toBeFalsy();
  }
});
