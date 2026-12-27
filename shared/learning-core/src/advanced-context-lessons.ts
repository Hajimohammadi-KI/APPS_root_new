// Teach each confirmed structural edit in the support language. The
// follow-up changes the topic so it cannot stand in for the answer.
export const contextLessons = {
  // An action after by explains how something was done, so practising
  // a different preposition would hide the point of this particular edit.
  enByIng: {
    note: {
      fa: "اینجا by نشان می‌دهد کار چطور انجام شده است. فعل بعد از آن را به شکل ing بنویس.",
      en: "Here by explains how something was done. Use the -ing form of the verb after by.",
      de: "Hier beschreibt by, wie etwas geschieht. Verwende nach by die ing-Form des Verbs.",
    },
    example: "We saved time by booking online.",
    followup: {
      fa: "با by و شکل ing یک فعل بنویس چطور در مصرف انرژی صرفه‌جویی می‌کنی.",
      en: "Explain how you save energy using by and an -ing form.",
      de: "Erkläre mit by und einer ing-Form, wie du Energie sparst.",
    },
  },
  // Keep the noun phrase intact when removing the redundant preposition.
  enDespite: {
    note: {
      fa: "برای «با وجودِ» پیش از اسم از despite یا in spite of استفاده کن. بعد از despite دیگر of نمی‌آید.",
      en: "Use despite or in spite of before this noun phrase. Despite takes the noun phrase directly, without of.",
      de: "Vor dieser Nominalgruppe steht despite oder in spite of. Nach despite entfällt of.",
    },
    example: "Despite the noise, she finished her report.",
    followup: {
      fa: "همین مثال را با In spite of شروع کن و بعد دربارهٔ یک مانع دیگر بنویس.",
      en: "Start the example with In spite of. Then describe another obstacle using despite.",
      de: "Beginne das Beispiel mit In spite of. Beschreibe dann ein anderes Hindernis mit despite.",
    },
  },
  // Distinguish a following action from something with a price, such as driving lessons.
  enAfford: {
    note: {
      fa: "اینجا بعد از afford نامِ یک کار را می‌آوری. آن را با to و شکل پایهٔ فعل بنویس. خودِ اسم، مثل lessons، به to نیاز ندارد.",
      en: "For an action after afford, use to and the base verb. A noun such as lessons can follow afford directly.",
      de: "Für eine Handlung nach afford steht to mit der Grundform. Ein Nomen wie lessons kann direkt auf afford folgen.",
    },
    example: "We cannot afford to replace the roof this year.",
    followup: {
      fa: "با cannot afford to کاری را بنویس که فعلاً از عهدهٔ هزینه‌اش برنمی‌آیی.",
      en: "Use cannot afford to for something that would cost too much right now.",
      de: "Beschreibe mit cannot afford to eine Handlung, die momentan zu teuer ist.",
    },
  },
  // The relative clause adds information about one identifiable person.
  enRelativePerson: {
    note: {
      fa: "اینجا عبارت بین دو ویرگول دربارهٔ یک نفر است. برای فاعل این جملهٔ موصولی از who استفاده کن. اگر دربارهٔ کل رویداد توضیح می‌دادی، which می‌توانست درست باشد.",
      en: "This clause describes one person. Use who as its subject. Which can refer back to a whole event instead.",
      de: "Der Relativsatz beschreibt eine einzelne Person. Verwende dafür who als Subjekt. Which kann sich dagegen auf ein ganzes Ereignis beziehen.",
    },
    example: "My aunt, who lives in Leeds, teaches physics.",
    followup: {
      fa: "بین دو ویرگول با who نکته‌ای دربارهٔ یکی از دوستانت اضافه کن.",
      en: "Use who between commas to add a detail about a friend.",
      de: "Ergänze zwischen zwei Kommas mit who ein Detail über eine befreundete Person.",
    },
  },
  // Teach the paired comparatives as a relationship, without choosing its direction.
  enProportion: {
    note: {
      fa: "اینجا دو تغییر به هم مربوط‌اند. برای «هرچه …، …تر» هر دو بخش مقایسه را با the شروع کن. ترتیب و جهت تغییرها را نگه دار.",
      en: "The two changes are linked. Start both comparative phrases with the. Keep the direction of each change.",
      de: "Die beiden Veränderungen hängen zusammen. Beginne beide Vergleichsgruppen mit the und behalte die jeweilige Richtung bei.",
    },
    example: "The more books we read, the more ideas we can share.",
    followup: {
      fa: "با The more و the fewer بنویس با بیشتر شدن تمرین چه چیزی کمتر می‌شود.",
      en: "Use The more and the fewer to describe something that happens less often with practice.",
      de: "Zeige mit The more und the fewer, was durch mehr Übung seltener wird.",
    },
  },
  // Keep both relative time and the passive voice after a raising verb.
  enEarlierPassive: {
    note: {
      fa: "اینجا «{cue}» نشان می‌دهد برداشتت را بیان می‌کنی. برای کارِ قبلی که روی فاعل انجام شده، بعد از آن to have been و شکل سوم فعل را بیاور.",
      en: "Keep “{cue}” to show this is an impression. For an earlier action done to the subject, follow it with to have been and the past participle.",
      de: "Behalte „{cue}“ für die Vermutung bei. Für eine frühere Handlung am Subjekt folgt to have been mit dem Partizip.",
    },
    example: "The figures seem to have been revised.",
    followup: {
      fa: "با seem to have been بگو به نظر می‌رسد اسناد قبلاً بررسی شده‌اند.",
      en: "Use seem to have been to say that the documents apparently underwent a review.",
      de: "Drücke mit seem to have been aus, dass die Unterlagen offenbar schon geprüft wurden.",
    },
  },
  // The auxiliary depends on the verb, even when the meeting happens at a fixed location.
  deEncounter: {
    note: {
      fa: "برای ساختن پرفکتِ begegnen از sein استفاده کن. شخصی که اتفاقی دیدی در حالت داتیو می‌ماند.",
      en: "Form the Perfekt of begegnen with sein. Keep the person you met in the dative.",
      de: "Das Perfekt von begegnen wird mit sein gebildet. Die Person, der man begegnet, bleibt im Dativ.",
    },
    example: "Im Park sind wir unserem Nachbarn begegnet.",
    followup: {
      fa: "با begegnen در زمان پرفکت بنویس دیروز اتفاقی چه کسی را دیدی.",
      en: "Use begegnen in the Perfekt to say whom you met by chance yesterday.",
      de: "Berichte im Perfekt mit begegnen, wen du gestern zufällig getroffen hast.",
    },
  },
  // A separable infinitive already contains its infinitive marker.
  deOnceZu: {
    note: {
      fa: "در «{cue}» نشانهٔ مصدر، یعنی zu، از قبل بین پیشوند و فعل قرار دارد. پس از این مصدر به zu دیگری نیاز نیست.",
      en: "In “{cue}”, zu is already between the separable prefix and the verb. Do not add a second zu after the infinitive.",
      de: "In „{cue}“ steht zu schon zwischen dem abtrennbaren Präfix und dem Verb. Nach diesem Infinitiv ist kein zweites zu nötig.",
    },
    example: "Sie hat vor, ihre Freundin anzurufen.",
    followup: {
      fa: "با vorhaben و mitbringen بگو فردا می‌خواهی چه چیزی همراه بیاوری.",
      en: "Use vorhaben and mitbringen to say what you plan to bring tomorrow.",
      de: "Schreibe mit vorhaben und mitbringen, was du morgen mitnehmen möchtest.",
    },
  },
  // Contrast an unreal past with and without a dependent modal.
  deConditionalPassiveModal: {
    note: {
      fa: "در این شرطیِ گذشته، مجهول با یک فعل وجهی همراه است. شکل مناسبِ hätte را بیاور و زنجیرهٔ شکل سوم فعل، werden و مصدر فعل وجهی را نگه دار. بدون فعل وجهی ساختی مثل wäre vermieden worden ممکن است.",
      en: "This unreal past combines a passive with a modal. Use the appropriate form of hätte and keep the participle, werden and the modal infinitive. Without a modal, wäre vermieden worden is possible.",
      de: "Für den irrealen Rückblick mit Passiv und Modalverb brauchst du eine Form von hätte. Behalte Partizip, werden und Modalinfinitiv bei. Ohne Modalverb lautet eine mögliche Form „wäre vermieden worden“.",
    },
    example: "Der Schaden hätte verhindert werden können.",
    followup: {
      fa: "مثال را با Die Schäden به صورت جمع بنویس. کدام فعل عوض می‌شود؟",
      en: "Begin the example with the plural Die Schäden. Which verb changes?",
      de: "Beginne das Beispiel mit Die Schäden. Welches Verb ändert sich?",
    },
  },
  // Avoid teaching the order for an Ersatzinfinitiv when the modal itself is finite.
  deFinitePassiveModal: {
    note: {
      fa: "در این جملهٔ وابسته، «{cue}» خودش فعل صرف‌شده است. ابتدا شکل سوم فعل و werden را بیاور و فعل وجهی را آخر بگذار.",
      en: "In this subordinate clause “{cue}” is the finite verb. Put the participle and werden first, then the conjugated modal at the end.",
      de: "Hier ist „{cue}“ das finite Verb im Nebensatz. Stelle zuerst das Partizip und werden, dann das konjugierte Modalverb ans Ende.",
    },
    example: "Wir wissen, dass der Brief heute verschickt werden muss.",
    followup: {
      fa: "جملهٔ Der Antrag kann geprüft werden را با Ich weiß, dass شروع کن.",
      en: "Start Der Antrag kann geprüft werden with Ich weiß, dass.",
      de: "Beginne Der Antrag kann geprüft werden mit Ich weiß, dass.",
    },
  },
  // A dative of location is possible with a different governor. Do not generalize from auf alone.
  deBasisFeminine: {
    note: {
      fa: "اینجا «{cue}» با آکوزاتیو می‌آید. اسمی که به آن برمی‌گردی مؤنث و مفرد است، پس بنویس auf die. با beruhen auf حالت داتیو و auf der درست است.",
      en: "Here “{cue}” takes the accusative. Your antecedent is feminine singular, so use auf die. With beruhen auf, the dative auf der is correct.",
      de: "Hier verlangt „{cue}“ den Akkusativ. Das Bezugswort ist feminin und steht im Singular, daher auf die. Bei beruhen auf passt dagegen der Dativ auf der.",
    },
    example: "Die Quelle, auf die sich der Autor bezieht, ist öffentlich.",
    followup: {
      fa: "با Die Studie و sich stützen auf جمله‌ای موصولی دربارهٔ یک ادعا بنویس.",
      en: "Use Die Studie and sich stützen auf in a relative clause about a claim.",
      de: "Schreibe mit Die Studie und sich stützen auf einen Relativsatz zu einer Behauptung.",
    },
  },
  // The idiom governs a dative. Never add a second suffix to a regular dative plural.
  deGerecht: {
    note: {
      fa: "در ترکیبِ einer Sache gerecht werden، اسم داتیو می‌گیرد. این اسم جمع در داتیو یک n اضافه می‌خواهد. به جمع‌هایی مانند Regeln یا Teams این n را اضافه نکن.",
      en: "Gerecht werden takes a dative complement. Add n to this plural noun in the dative. Plurals like Regeln or Teams already have the required form.",
      de: "Gerecht werden verlangt ein Dativobjekt. Dieses Nomen erhält im Dativ Plural ein zusätzliches n. Bei Formen wie Regeln oder Teams entfällt es.",
    },
    example: "Die Lösung wird den Wünschen der Gäste gerecht.",
    followup: {
      fa: "در جمله‌ای با gerecht werden عبارت die Bedürfnisse der Gäste را به داتیو ببر.",
      en: "Use die Bedürfnisse der Gäste in the dative with gerecht werden.",
      de: "Verwende die Bedürfnisse der Gäste im Dativ mit gerecht werden.",
    },
  },
  // Explain both the determiner and the noun ending for a single genitive complement.
  deBedarf: {
    note: {
      fa: "در این کاربردِ رسمی، فعل bedürfen متممِ گنیتیو می‌گیرد. شکل حرف تعریف و پایان صفت و اسم را با هم بررسی کن.",
      en: "In this formal use, bedürfen takes a genitive complement. Check the article and the endings of both the adjective and the noun.",
      de: "Das Verb bedürfen verlangt hier den Genitiv. Achte auf den Artikel und auf die Endungen von Adjektiv und Nomen.",
    },
    example: "Dieser Vorschlag bedarf einer genauen Prüfung.",
    followup: {
      fa: "با Es bedarf شروع کن و عبارت ein genauer Plan را به حالت گنیتیو ببر.",
      en: "Start with Es bedarf and put ein genauer Plan in the genitive.",
      de: "Beginne mit Es bedarf und setze ein genauer Plan in den Genitiv.",
    },
  },
  // Use the whole introductory phrase, not just its first word, as position one.
  deFirstField: {
    note: {
      fa: "عبارتِ آغازین با «{cue}» جایگاه اول جمله را پر کرده است. در این جملهٔ اصلی فعل صرف‌شده را بلافاصله بعد از آن و پیش از فاعل بگذار.",
      en: "The opening phrase with “{cue}” fills the first position. In this main clause the finite verb comes straight after that phrase, before the subject.",
      de: "Die Wortgruppe mit „{cue}“ besetzt das Vorfeld. Im Hauptsatz folgt direkt darauf das finite Verb vor dem Subjekt.",
    },
    example: "Trotz der Schwierigkeiten bleibt eine Lösung möglich.",
    followup: {
      fa: "جملهٔ Eine Änderung ist nötig را با Angesichts der Kosten شروع کن.",
      en: "Start Eine Änderung ist nötig with Angesichts der Kosten.",
      de: "Beginne Eine Änderung ist nötig mit Angesichts der Kosten.",
    },
  },
} as const;
