import { expect, test } from "bun:test";
import {
  buildCorrectionFeedback,
  renderCorrectionFeedback,
} from "./correction-feedback";

// Authored pairs have the same Persian intent and two grammatical drafts.
// A changed claim warrants a question or warning, never an edited answer.
const meanings = [
  [
    "B2",
    "obligation",
    "لازم نیست برای کارگاه ثبت‌نام کنی.",
    "You must not register for the workshop.",
    "You needn't register for the workshop.",
    "Du darfst dich nicht für den Workshop anmelden.",
    "Du musst dich nicht für den Workshop anmelden.",
  ],
  [
    "B2",
    "obligation",
    "نباید این فیلم را برای دیگران بفرستی.",
    "You are not required to send this video to others.",
    "You are not allowed to send this video to others.",
    "Du bist nicht verpflichtet, dieses Video an andere zu schicken.",
    "Du darfst dieses Video nicht an andere schicken.",
  ],
  [
    "B2",
    "obligation",
    "مجبور نیستیم در جلسه شرکت کنیم.",
    "We are forbidden to attend the meeting.",
    "We are under no obligation to attend the meeting.",
    "Es ist uns verboten, an der Sitzung teilzunehmen.",
    "Wir brauchen an der Sitzung nicht teilzunehmen.",
  ],
  [
    "B2",
    "obligation",
    "اگر دیر رسیدیم، لازم نیست دوباره بلیت بخریم.",
    "If we arrive late, we must not buy another ticket.",
    "We do not have to buy another ticket if we arrive late.",
    "Wenn wir zu spät kommen, dürfen wir keine neue Fahrkarte kaufen.",
    "Wir müssen keine neue Fahrkarte kaufen, wenn wir zu spät kommen.",
  ],
  [
    "B2",
    "time",
    "پیش از اینکه به سارا زنگ بزنم، گزارش را فرستادم.",
    "I sent the report after I called Sara.",
    "I called Sara after I sent the report.",
    "Ich schickte den Bericht, nachdem ich Sara angerufen hatte.",
    "Ich rief Sara an, nachdem ich den Bericht geschickt hatte.",
  ],
  [
    "B2",
    "polarity",
    "اگر فردا باران ببارد، سفر را لغو نمی‌کنیم.",
    "If it rains tomorrow, we will cancel the trip.",
    "We will not cancel the trip if it rains tomorrow.",
    "Wenn es morgen regnet, sagen wir die Reise ab.",
    "Wir sagen die Reise nicht ab, wenn es morgen regnet.",
  ],
  [
    "B2",
    "certainty",
    "با اینکه دیر شده، شاید سارا بیاید.",
    "Although it is late, Sara will definitely come.",
    "Although it is late, Sara might come.",
    "Obwohl es spät ist, kommt Sara bestimmt.",
    "Obwohl es spät ist, kommt Sara vielleicht.",
  ],
  [
    "B2",
    "date",
    "نامه را دیروز فرستادم. جواب را فردا می‌دهم.",
    "I sent the letter yesterday. I will answer today.",
    "I sent the letter yesterday. I will answer tomorrow.",
    "Ich habe den Brief gestern geschickt. Ich antworte heute.",
    "Ich habe den Brief gestern geschickt. Ich antworte morgen.",
  ],
  [
    "C1",
    "obligation",
    "با اینکه جلسه مهم است، لازم نیست مدیر در آن شرکت کند.",
    "Although the meeting is important, the director is prohibited from attending it.",
    "Although the meeting is important, the director is not obliged to attend it.",
    "Obwohl die Sitzung wichtig ist, darf der Leiter nicht daran teilnehmen.",
    "Obwohl die Sitzung wichtig ist, muss der Leiter nicht daran teilnehmen.",
  ],
  [
    "C1",
    "obligation",
    "اجازه ندارید بدون رضایت او اطلاعات را منتشر کنید.",
    "You are under no obligation to publish the information without her consent.",
    "You are forbidden to publish the information without her consent.",
    "Sie brauchen die Informationen ohne ihre Zustimmung nicht zu veröffentlichen.",
    "Sie dürfen die Informationen ohne ihre Zustimmung nicht veröffentlichen.",
  ],
  [
    "C1",
    "obligation",
    "ضرورتی ندارد که درخواست را دوباره بفرستیم.",
    "We are not permitted to resubmit the application.",
    "It is not necessary to resubmit the application.",
    "Es ist uns nicht gestattet, den Antrag erneut einzureichen.",
    "Es ist nicht nötig, den Antrag erneut einzureichen.",
  ],
  [
    "C1",
    "obligation",
    "ارائهٔ این مدرک ممنوع است.",
    "It is not necessary to submit this document.",
    "Submitting this document is prohibited.",
    "Es ist nicht erforderlich, diesen Nachweis vorzulegen.",
    "Es ist verboten, diesen Nachweis vorzulegen.",
  ],
  [
    "C1",
    "relation",
    "چون فایل را ذخیره نکردم، کارم را از دست دادم.",
    "Although I did not save the file, I lost my work.",
    "I lost my work because I did not save the file.",
    "Obwohl ich die Datei nicht gespeichert hatte, verlor ich meine Arbeit.",
    "Ich verlor meine Arbeit, weil ich die Datei nicht gespeichert hatte.",
  ],
  [
    "C1",
    "certainty",
    "این تفاوت لزوماً ثابت نمی‌کند که روش بهتر است.",
    "The difference conclusively proves that the method is better.",
    "The difference does not necessarily prove that the method is better.",
    "Der Unterschied beweist zweifelsfrei, dass die Methode besser ist.",
    "Der Unterschied beweist nicht unbedingt, dass die Methode besser ist.",
  ],
  [
    "C1",
    "condition",
    "فقط اگر باران ببارد، جلسه را لغو می‌کنیم.",
    "We will cancel the meeting if it rains.",
    "We will cancel the meeting only if it rains.",
    "Wir sagen die Sitzung ab, wenn es regnet.",
    "Wir sagen die Sitzung nur ab, wenn es regnet.",
  ],
  [
    "C1",
    "roles",
    "مدیر از مریم خواست که گزارش را تا جمعه بفرستد.",
    "Maryam asked the director to send the report by Friday.",
    "The director asked Maryam to send the report by Friday.",
    "Maryam bat den Leiter, den Bericht bis Freitag zu schicken.",
    "Der Leiter bat Maryam, den Bericht bis Freitag zu schicken.",
  ],
  [
    "C2",
    "obligation",
    "اگر متن از قبل ترجمه شده باشد، الزامی نیست که نسخهٔ تازه‌ای ارائه شود.",
    "If the text has already been translated, a new version must not be submitted.",
    "If the text has already been translated, a new version need not be submitted.",
    "Wenn der Text bereits übersetzt wurde, darf keine neue Fassung vorgelegt werden.",
    "Wenn der Text bereits übersetzt wurde, muss keine neue Fassung vorgelegt werden.",
  ],
  [
    "C2",
    "obligation",
    "الزامی به افشای جزئیات قرارداد نداریم.",
    "We are barred from disclosing the details of the contract.",
    "We are not required to disclose the details of the contract.",
    "Es ist uns untersagt, Einzelheiten des Vertrags offenzulegen.",
    "Wir sind nicht verpflichtet, Einzelheiten des Vertrags offenzulegen.",
  ],
  [
    "C2",
    "obligation",
    "افشای نام شاهد مجاز نیست.",
    "There is no obligation to disclose the name of the witness.",
    "The name of the witness must not be disclosed.",
    "Es besteht keine Pflicht, den Namen des Zeugen preiszugeben.",
    "Der Name des Zeugen darf nicht preisgegeben werden.",
  ],
  [
    "C2",
    "obligation",
    "با اینکه متن نهایی شده، نباید بدون اجازه نقل شود.",
    "Although the text has been finalized, it need not be quoted without permission.",
    "Although the text has been finalized, it must not be quoted without permission.",
    "Obwohl der Text fertiggestellt wurde, muss er nicht ohne Genehmigung zitiert werden.",
    "Obwohl der Text fertiggestellt wurde, darf er nicht ohne Genehmigung zitiert werden.",
  ],
  [
    "C2",
    "certainty",
    "این شواهد لزوماً به این معنا نیست که فرضیه نادرست است.",
    "This evidence necessarily means that the hypothesis is wrong.",
    "This evidence does not necessarily mean that the hypothesis is wrong.",
    "Diese Belege bedeuten zwingend, dass die Hypothese falsch ist.",
    "Diese Belege bedeuten nicht zwangsläufig, dass die Hypothese falsch ist.",
  ],
  [
    "C2",
    "hypothesis",
    "اگر فایل را به‌موقع ذخیره کرده بودم، کارم را از دست نمی‌دادم.",
    "If I save the file in time, I will not lose my work.",
    "Had I saved the file in time, I would not have lost my work.",
    "Wenn ich die Datei rechtzeitig speichere, werde ich meine Arbeit nicht verlieren.",
    "Hätte ich die Datei rechtzeitig gespeichert, hätte ich meine Arbeit nicht verloren.",
  ],
  [
    "C2",
    "polarity",
    "اگر گزارش را نفرستاده بودیم، سارا تماس نمی‌گرفت.",
    "Had we not sent the report, Sara would have called.",
    "Sara would not have called if we had not sent the report.",
    "Hätten wir den Bericht nicht geschickt, hätte Sara angerufen.",
    "Sara hätte nicht angerufen, wenn wir den Bericht nicht geschickt hätten.",
  ],
  [
    "C2",
    "certainty",
    "اگر بررسی تکمیل شود، احتمال دارد نتیجه تغییر کند.",
    "If the review is completed, the outcome will certainly change.",
    "If the review is completed, the outcome may change.",
    "Wenn die Prüfung abgeschlossen wird, wird sich das Ergebnis mit Sicherheit ändern.",
    "Wenn die Prüfung abgeschlossen wird, könnte sich das Ergebnis ändern.",
  ],
] as const;

// Evaluate the learner-visible report with and without the optional plan.
// A grammatical answer can still change the requested meaning.
function report(
  language: "en" | "de",
  response: string,
  intendedMeaningFa: string,
) {
  const result = buildCorrectionFeedback({
    language,
    response,
    openWriting: true,
    intendedMeaningFa,
    supportLanguage: "fa",
    verdict: "not_assessed",
  });
  expect(result.response).toBe(response);
  expect(result.verdict).toBe("not_assessed");
  expect(result.correction).toBeNull();
  return result;
}
for (const [
  level,
  kind,
  plan,
  changedEnglish,
  sameEnglish,
  changedGerman,
  sameGerman,
] of meanings) {
  for (const [language, changed, same] of [
    ["en", changedEnglish, sameEnglish],
    ["de", changedGerman, sameGerman],
  ] as const) {
    test([language, level, kind, plan].join(" "), () => {
      const r = report(language, changed, plan);
      const item = r.meaningIssues?.find((i) => i.kind === kind);
      expect(item).toBeDefined();
      expect(item?.note).toMatch(/\p{Script=Arabic}/u);
      expect(renderCorrectionFeedback(r)).toContain(
        'data-meaning-kind="' + kind + '"',
      );
      expect(report(language, same, plan).meaningIssues).toBeUndefined();
      expect(report(language, changed, "").meaningIssues).toBeUndefined();
    });
  }
}

// Sentence order, negative reporting verbs, and alternative obligations
// cannot be aligned just by taking the first modal on either side.
for (const [language, plan, response] of [
  [
    "en",
    "لازم نیست قرارداد را امضا کنی. نباید نسخهٔ اصلی را دور بیندازی.",
    "You must not throw away the original. You do not have to sign the contract.",
  ],
  [
    "de",
    "نباید نام را منتشر کنیم. لازم نیست شماره را بنویسیم.",
    "Wir müssen die Nummer nicht notieren. Wir dürfen den Namen nicht veröffentlichen.",
  ],
  [
    "en",
    "لازم نیست در جلسه شرکت کنی، ولی نباید پیوند را بفرستی.",
    "You must not share the link, but attendance is optional.",
  ],
  [
    "de",
    "لازم نیست صبر کنی، اما اجازه نداری در را باز کنی.",
    "Du darfst die Tür nicht öffnen, aber Warten ist freiwillig.",
  ],
  ["en", "لازم نیست فقط پول بدهی.", "You must not only pay but also register."],
  [
    "de",
    "لازم نیست فقط خواندن را تمرین کنی.",
    "Du darfst nicht nur das Lesen üben.",
  ],
  [
    "en",
    "لازم نیست در امتحان شرکت کنی.",
    "You are not forbidden to sit the exam.",
  ],
  ["de", "لازم نیست فردا بیایی.", "Es ist nicht verboten, morgen zu kommen."],
  ["en", "لازم نیست کسی برود.", "You must not have heard what she said."],
  [
    "de",
    "لازم نیست کاری بکنی.",
    "Du bist nicht daran gehindert, etwas zu tun.",
  ],
  [
    "en",
    "اجازه نداری متن را بفرستی.",
    "You are not required to refrain from sending the text.",
  ],
  [
    "de",
    "نباید این پیشنهاد را بپذیری.",
    "Du bist nicht verpflichtet, das Angebot abzulehnen.",
  ],
] as const) {
  test(["abstain when scope is unclear", language, response].join(" "), () => {
    expect(
      report(language, response, plan).meaningIssues?.some(
        (i) => i.kind === "obligation",
      ) ?? false,
    ).toBe(false);
  });
}

// An unresolved tense must not hide an independent warning about changing
// permission into prohibition. Keep the ungraded answer and both cues visible.
for (const [language, plan, raw, same] of [
  [
    "de",
    "اگر صورتحساب پرداخت شود، لازم نیست تماس بگیری.",
    "Falls die Rechnung bezahlt wird werden, darfst du nicht anrufen.",
    "Falls die Rechnung bezahlt wird werden, musst du nicht anrufen.",
  ],
  [
    "en",
    "لازم نیست برای کارگاه ثبت‌نام کنی. اگر زودتر رزرو کرده بودم، کمتر می‌پرداختم.",
    "You must not register for the workshop. If I had booked earlier, I would paid less.",
    "You need not register for the workshop. If I had booked earlier, I would paid less.",
  ],
] as const) {
  test(
    "show the meaning warning alongside a grammar question: " + language,
    () => {
      const r = report(language, raw, plan);
      expect(r.draftHint).toBeTruthy();
      expect(
        r.meaningIssues?.filter((x) => x.kind === "obligation"),
      ).toHaveLength(1);
      const html = renderCorrectionFeedback(r);
      expect(html).toContain("data-draft-hint");
      expect(html.match(/data-meaning-kind="obligation"/gu)).toHaveLength(1);
      expect(html).toContain(plan.split(" ")[0]!);
      expect(html).not.toContain('class="correction-sentence"');
      const kept = renderCorrectionFeedback(report(language, same, plan));
      expect(kept).toContain("data-draft-hint");
      expect(kept).not.toContain('data-meaning-kind="obligation"');
    },
  );
}

// Comparing negated modals in running RTL text can strand the negation.
// Start each short LTR contrast on its own line inside the Persian note.
for (const [language, draft, terms] of [
  ["en", "You must not sign the contract.", ["need not", "must not"]],
  [
    "de",
    "Du darfst den Vertrag nicht unterschreiben.",
    ["nicht müssen", "nicht dürfen"],
  ],
] as const) {
  test("keep both obligation readings together: " + language, () => {
    const r = report(language, draft, "لازم نیست قرارداد را امضا کنی.");
    const note = r.meaningIssues?.find((i) => i.kind === "obligation")?.note;
    expect(note?.split("\n")).toHaveLength(3);
    const html = renderCorrectionFeedback(r);
    for (const cue of terms)
      expect(html).toContain(
        '<br><bdi lang="' + language + '" dir="ltr">' + cue + "</bdi>",
      );
  });
}

// A Persian explanation still needs the target sentence in Latin script.
// Headings and their screen-reader language must match the chosen help.
for (const [language, raw] of [
  ["de", "Ich fahre mit den Kinder zum See."],
  ["en", "They succeeded to open the store."],
] as const) {
  test(
    "follow the support setting in the practice disclosure: " + language,
    () => {
      for (const [supportLanguage, dir, reminder, next] of [
        ["fa", "rtl", "یادت بماند", "تمرین بعدی"],
        ["en", "ltr", "Remember", "Next exercise"],
        ["de", "ltr", "Merke", "Nächste Übung"],
      ] as const) {
        const r = buildCorrectionFeedback({
          language,
          response: raw,
          supportLanguage,
          verdict: "not_assessed",
          openWriting: true,
        });
        const html = renderCorrectionFeedback(r);
        expect(html).toContain(
          'class="correction-sentence" lang="' + language + '" dir="ltr"',
        );
        for (const heading of [reminder, next])
          expect(html).toContain(
            '<h3 lang="' +
              supportLanguage +
              '" dir="' +
              dir +
              '">' +
              heading +
              "</h3>",
          );
      }
    },
  );
}
