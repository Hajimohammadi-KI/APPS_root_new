// Teach each confirmed structural edit in the support language. The
// follow-up changes the topic so it cannot stand in for the answer.
export const contextLessons = {
  // Explain the sound/spelling confusion without changing the learner's modal.
  enModalHave: {
    note: {
      fa: "ممکن است شکل کوتاه have شبیه of شنیده شود. بعد از «{cue}» برای اشاره به گذشته have بنویس و شکل سوم فعل را نگه دار.",
      en: "The short form of have can sound like of. For the past, write have after “{cue}” and keep the past participle.",
      de: "Die Kurzform von have klingt oft wie of. Schreibe für die Vergangenheit nach „{cue}“ das Hilfsverb have und behalte die dritte Verbform bei.",
    },
    example: "I should have checked the address.",
    followup: {
      fa: "با could have بگو دیروز چه کاری را می‌توانستی انجام بدهی.",
      en: "Use could have to name something you had the chance to do yesterday.",
      de: "Schreibe mit could have, was du gestern hättest tun können.",
    },
  },
  // Separate an event happening from passing a place or straining food.
  deHappen: {
    note: {
      fa: "اینجا passieren یعنی اتفاق افتادن و در گذشته با sein می‌آید. برای حالت فرضی با das یا es از wäre استفاده کن. mir یا uns می‌گوید این اتفاق برای چه کسی افتاده است.",
      en: "Here passieren means to happen and takes sein in the perfect. Use wäre with das or es for the imagined past. A dative such as mir tells us who is affected.",
      de: "Passieren bedeutet hier geschehen und bildet das Perfekt mit sein. Im Konjunktiv II der Vergangenheit steht bei das oder es die Form wäre. Der Dativ zeigt, wem es passiert.",
    },
    example: "Ohne deine Warnung wäre mir das auch passiert.",
    followup: {
      fa: "با Das wäre uns شروع کن و با passiert بگو چه اتفاقی ممکن بود برای شما هم بیفتد.",
      en: "Start with Das wäre uns and use passiert to imagine what would have happened to your group.",
      de: "Beginne mit „Das wäre uns“ und ergänze mit passiert, unter welchen Umständen es euch ebenso ergangen wäre.",
    },
  },
  // Gewusst and gekannt require haben, even when the result uses sein.
  deKnowCondition: {
    note: {
      fa: "«{cue}» با فعل کمکی haben می‌آید. برای شرطِ مربوط به گذشته، شکل مناسب hätte را با فاعل هماهنگ کن و آخر بندِ wenn بگذار. فعل کمکیِ بخش نتیجه می‌تواند متفاوت باشد.",
      en: "“{cue}” takes haben. For this past condition, place the form of hätte that agrees with the subject at the end of the wenn-clause. The result can use a different auxiliary.",
      de: "„{cue}“ gehört zu einem Verb mit haben. Setze im wenn-Satz die zum Subjekt passende Form von hätte ans Ende. Der Hauptsatz kann ein anderes Hilfsverb haben.",
    },
    example: "Wenn wir den Weg gekannt hätten, wären wir früher da gewesen.",
    followup: {
      fa: "با Wenn du das gewusst شروع کن و بنویس اگر این را می‌دانستی، چه تصمیمی می‌گرفتی.",
      en: "Start with Wenn du das gewusst and describe the decision you would have made.",
      de: "Beginne mit „Wenn du das gewusst“ und beschreibe, wie du dich entschieden hättest.",
    },
  },
  // Keep the particle on a separable weak verb. Do not teach this as a
  // general rule for every German past participle.
  deWeakParticiple: {
    note: {
      fa: "این فعل باقاعده است. شکل سوم آن «{cue}» است و به t یا et ختم می‌شود. در فعل جداشدنی مثل abholen، بخش ge بعد از پیشوند می‌آید.",
      en: "This weak verb uses the participle “{cue}” with -t or -et. With a separable verb such as abholen, ge follows the prefix.",
      de: "Bei diesem schwachen Verb endet das Partizip „{cue}“ auf -t oder -et. Bei trennbaren Verben wie abholen steht ge nach dem Präfix.",
    },
    example: "Wir hätten die Gäste am Eingang abgeholt.",
    followup: {
      fa: "با Ich hätte و فعل einkaufen بنویس اگر وقت داشتی چه چیزی می‌خریدی.",
      en: "Use Ich hätte and einkaufen to say what you would have bought if you had had time.",
      de: "Schreibe mit „Ich hätte“ und einkaufen, was du mit mehr Zeit eingekauft hättest.",
    },
  },
  // Keep the reporter's mood and an example without a passenger or cargo.
  deReportSein: {
    note: {
      fa: "اینجا فعل با «{cue}» در زمان گذشته به sein نیاز دارد. چون حرف شخص دیگری را به صورت غیرمستقیم نقل می‌کنی، برای سوم‌شخص مفرد شکل sei را به کار ببر.",
      en: "Here the perfect with “{cue}” uses sein. Keep the indirect report in Konjunktiv I. The third-person singular form is sei.",
      de: "Hier bildet „{cue}“ das Perfekt mit sein. Bleibe in der indirekten Rede im Konjunktiv I. In der dritten Person Singular heißt es sei.",
    },
    example: "Der Gast berichtete, er sei am Morgen abgereist.",
    followup: {
      fa: "آنا می‌گوید «Ich bin früh angekommen». با Anna sagte, sie شروع کن و حرفش را به صورت غیرمستقیم نقل کن.",
      en: "Anna says “Ich bin früh angekommen.” Report this in Konjunktiv I, starting with Anna sagte, sie.",
      de: "Anna sagt: „Ich bin früh angekommen.“ Gib das im Konjunktiv I wieder. Beginne mit „Anna sagte, sie“.",
    },
  },
  // This is a plural modal, not a future auxiliary or a singular agreement edit.
  dePluralPassive: {
    note: {
      fa: "فاعل جمع است. در این جملهٔ وابستهٔ مجهول، اول شکل سوم فعل، بعد werden و در پایان فعل وجهی جمع «{cue}» را بیاور.",
      en: "The subject is plural. In this passive subordinate clause, put the participle first, then werden, then the plural modal “{cue}”.",
      de: "Das Subjekt steht im Plural. Im Passiv dieses Nebensatzes steht zuerst das Partizip, dann werden und am Ende das Modalverb „{cue}“ im Plural.",
    },
    example: "Sie fragt, ob die Rechnungen heute bezahlt werden müssen.",
    followup: {
      fa: "جملهٔ Die Briefe können heute verschickt werden را با Ich frage mich, ob شروع کن. فعل جمع را نگه دار.",
      en: "Rewrite Die Briefe können heute verschickt werden, starting with Ich frage mich, ob. Keep the modal plural.",
      de: "Forme „Die Briefe können heute verschickt werden“ um. Beginne mit „Ich frage mich, ob“ und behalte den Plural bei.",
    },
  },
  // The indirect question must preserve both future time and reported mood.
  deReportedFuture: {
    note: {
      fa: "«{cue}» پرسش غیرمستقیم را شروع می‌کند. در این نقل‌قول، مصدر را پیش از werde بیاور و خودِ werde را در پایان بند نگه دار.",
      en: "“{cue}” starts an indirect question. Keep the reported future. Place the infinitive before the finite verb werde at the end of the clause.",
      de: "„{cue}“ leitet eine indirekte Frage ein. Behalte das Futur im Konjunktiv I bei. Setze den Infinitiv vor das finite Verb werde am Ende des Nebensatzes.",
    },
    example: "Er sagte nicht, wann der Zug abfahren werde.",
    followup: {
      fa: "با Sie verriet nicht, wo شروع کن و بگو جلسه کجا برگزار خواهد شد. از stattfinden و werde استفاده کن.",
      en: "Start with Sie verriet nicht, wo and say where the meeting will take place. Use stattfinden and werde.",
      de: "Beginne mit „Sie verriet nicht, wo“ und ergänze den Ort des Treffens als indirekte Frage mit stattfinden und werde.",
    },
  },
  // A feminine genitive is identified by the governing verb and adjective.
  deNeedGenitive: {
    note: {
      fa: "فعل «{cue}» از خانوادهٔ bedürfen است و اینجا متمم آن در حالت Genitiv می‌آید. برای این اسم مؤنث مفرد، حرف تعریف einer و پایان صفت en درست است.",
      en: "“{cue}” is a form of bedürfen and takes the genitive here. For this feminine singular noun use einer and keep the adjective ending -en.",
      de: "„{cue}“ ist eine Form von bedürfen und verlangt hier den Genitiv. Zum femininen Nomen im Singular gehören einer und die Adjektivendung -en.",
    },
    example: "Der Plan bedarf einer schriftlichen Genehmigung.",
    followup: {
      fa: "در جملهٔ Der Antrag bedarf …، عبارت eine gründliche Prüfung را در حالت Genitiv به کار ببر.",
      en: "Complete Der Antrag bedarf … with the genitive of eine gründliche Prüfung.",
      de: "Ergänze „Der Antrag bedarf …“ mit dem Genitiv von „eine gründliche Prüfung“.",
    },
  },
  // Keep the passive in an unreal past condition, including an inverted one.
  enPastPassiveCondition: {
    note: {
      fa: "در این شرطِ مربوط به گذشته، کار روی فاعل انجام می‌شود. برای ساخت مجهول بعد از been شکل سوم فعل «{cue}» را بیاور. اگر جمله با Had شروع شود هم همین قاعده برقرار است.",
      en: "The subject receives the action in this past condition. Use the past participle of “{cue}” after been, even when the condition starts with Had.",
      de: "Im Bedingungssatz über die Vergangenheit steht das Subjekt hier im Passiv. Setze nach been die dritte Form von „{cue}“, auch wenn der Satz mit Had beginnt.",
    },
    example: "Had we been invited earlier, we could have joined the tour.",
    followup: {
      fa: "با Had I been شروع کن و بگو اگر از خطر آگاهت کرده بودند، چه می‌کردی. از فعل warn استفاده کن.",
      en: "Start with Had I been and use warn to say what you would have done if someone had alerted you to a danger.",
      de: "Beginne mit Had I been und verwende warn. Was hättest du getan, wenn dich jemand vor einer Gefahr gewarnt hätte?",
    },
  },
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
  // Only active make has the bare infinitive. Keep to in the passive.
  enCausative: {
    note: {
      fa: "در این ساخت معلوم، بعد از make و مفعول، فعل را بدون to بیاور. در ساخت مجهول to می‌ماند.",
      en: "In this active construction, make takes an object and a bare infinitive. The passive keeps to.",
      de: "Im Aktiv steht nach make und dem Objekt der Infinitiv ohne to. Im Passiv bleibt to erhalten.",
    },
    example: "They made me wait. I was made to wait.",
    followup: {
      fa: "با make بگو کسی تو را وادار کرد دوباره بنویسی. بعد همان جمله را مجهول کن.",
      en: "Use make to say someone forced you to write again. Then make the sentence passive.",
      de: "Sage mit make, dass dich jemand zwang, noch einmal zu schreiben. Formuliere den Satz dann im Passiv.",
    },
  },
  // The count, not the intervening determiner, controls the plural.
  enCounted: {
    note: {
      fa: "در عبارت «{cue} of» دربارهٔ چند نفر یا چند چیز حرف می‌زنی. در این جمله فعل را به شکل جمع بیاور. یک مورد را با دو مورد مقایسه کن.",
      en: "The phrase beginning with “{cue} of” refers to more than one person or thing. Use a plural verb here. Compare one item with two.",
      de: "Die Gruppe mit „{cue} of“ bezeichnet hier mehrere Personen oder Dinge. Das Verb steht im Plural. Vergleiche einen Gegenstand mit zweien.",
    },
    example: "One of the rooms is free. Both of the rooms are free.",
    followup: {
      fa: "با Both of the tickets بنویس هر دو بلیت گم شده‌اند. بعد با Many of the tickets دربارهٔ تعداد بیشتری بنویس.",
      en: "Say that two tickets are missing using Both of the tickets. Then write about a larger group using Many of the tickets.",
      de: "Schreibe mit Both of the tickets, dass beide Tickets fehlen. Beschreibe dann mit Many of the tickets eine größere Gruppe.",
    },
  },
  // A singular noun follows the determiner directly, not neither of.
  enDetermined: {
    note: {
      fa: "در این جمله «{cue}» مفرد است. عبارت بعد از of را موقتاً کنار بگذار و فعل را با همین اسم هماهنگ کن.",
      en: "Here “{cue}” is singular. Leave out the phrase starting with of for a moment and match the verb to that noun.",
      de: "„{cue}“ steht hier im Singular. Lass die Gruppe mit of kurz weg und richte das Verb nach diesem Nomen.",
    },
    example: "Neither copy of the instructions is complete.",
    followup: {
      fa: "با Neither page of the notes بنویس هیچ‌کدام از دو صفحه امضا ندارد.",
      en: "Use Neither page of the notes to say that neither page has a signature.",
      de: "Schreibe mit Neither page of the notes, dass keine der beiden Seiten eine Unterschrift trägt.",
    },
  },
  // Contrast the number of the head with that of the of-phrase.
  enModified: {
    note: {
      fa: "واژهٔ «{cue}» تعیین می‌کند فعل مفرد باشد یا جمع. عبارت بعد از of را موقتاً حذف کن و دوباره فاعل را با فعل بخوان.",
      en: "It is “{cue}” that determines whether the verb is singular or plural. Set the of-phrase aside and read the subject with the verb.",
      de: "„{cue}“ bestimmt, ob das Verb im Singular oder Plural steht. Lass die of-Gruppe vorübergehend weg und lies Subjekt und Verb zusammen.",
    },
    example:
      "The colour of the doors is unusual. The doors of the house are blue.",
    followup: {
      fa: "با The price of the tickets بنویس قیمت بالا رفته است. سپس جمله را با The prices of the tickets شروع کن و فعل را تغییر بده.",
      en: "Use The price of the tickets to describe a rise. Start again with The prices of the tickets and adjust the verb.",
      de: "Beschreibe mit The price of the tickets einen Anstieg. Beginne dann mit The prices of the tickets und passe das Verb an.",
    },
  },
  // A that-clause describes a claim but cannot supply the outer subject.
  enClaimHead: {
    note: {
      fa: "بندِ شروع‌شده با that محتوای «{cue}» را توضیح می‌دهد. فعل جملهٔ اصلی به این اسم مفرد برمی‌گردد. برای پیدا کردنش، بندِ that را موقتاً حذف کن.",
      en: "The that-clause gives the content of “{cue}”. Set it aside to see why the main verb agrees with that singular noun.",
      de: "Der that-Satz erklärt den Inhalt von „{cue}“. Blende ihn aus. Das Hauptverb richtet sich nach diesem Nomen im Singular.",
    },
    example: "The claim that the figures are accurate remains disputed.",
    followup: {
      fa: "با The idea that the rules can be simplified شروع کن و بنویس این فکر هنوز طرفدار دارد.",
      en: "Begin with The idea that the rules can be simplified and say the idea still has support.",
      de: "Beginne mit The idea that the rules can be simplified und sage, dass diese Idee weiterhin Unterstützung findet.",
    },
  },
  // Contrast an internal singular with an internal plural.
  enInnerRelative: {
    note: {
      fa: "در بند موصولی، «{cue}» فاعل است. فعل را با همین فاعل هماهنگ کن. اسمی که قبل از حرف اضافه آمده، فاعل این فعل نیست.",
      en: "Inside the relative clause, “{cue}” is the subject of this verb. Use its number, even when the noun before the preposition has a different number.",
      de: "Im Relativsatz ist „{cue}“ das Subjekt dieses Verbs. Richte das Verb danach, auch wenn das Bezugswort einen anderen Numerus hat.",
    },
    example:
      "The facts on which the theory rests are public. The study to which the writers refer is recent.",
    followup: {
      fa: "در the data on which the model depends به‌جای the model بنویس both models. فقط فعل همین بند را تغییر بده.",
      en: "In the data on which the model depends replace the model with both models. Adjust only the verb inside the relative clause.",
      de: "Ersetze in the data on which the model depends den Ausdruck the model durch both models. Passe nur das Verb im Relativsatz an.",
    },
  },
  // The relative is complete before the plural main verb.
  enOuterRelative: {
    note: {
      fa: "بند موصولی با which دربارهٔ «{cue}» توضیح می‌دهد. فعلِ بعد از این بند به فاعل جمعِ جملهٔ اصلی برمی‌گردد.",
      en: "The which-clause describes “{cue}”. After that clause, match the main verb to this plural subject.",
      de: "Der Relativsatz mit which beschreibt „{cue}“. Das Verb danach richtet sich im Hauptsatz nach diesem Subjekt im Plural.",
    },
    example: "The reasons for which she left are still unclear.",
    followup: {
      fa: "با The conditions under which the team works شروع کن و بنویس شرایط عوض شده است.",
      en: "Begin with The conditions under which the team works and say that the conditions have changed.",
      de: "Beginne mit The conditions under which the team works und schreibe, dass die Bedingungen sich geändert haben.",
    },
  },
  // A parenthetical question does not change number in the main clause.
  deTopicHead: {
    note: {
      fa: "دو ویرگول مرز بند وابسته را نشان می‌دهند. آن بخش را موقتاً حذف کن. فعلِ بعد از ویرگول دوم با «{cue}» که مفرد است هماهنگ می‌شود.",
      en: "Set aside the clause between the two commas. The verb after the second comma agrees with the singular subject “{cue}”.",
      de: "Blende den Nebensatz zwischen den Kommas aus. Das Verb nach dem zweiten Komma richtet sich nach dem Subjekt „{cue}“ im Singular.",
    },
    example: "Die Frage, ob alle teilnehmen können, bleibt offen.",
    followup: {
      fa: "دو جمله را با ob به هم وصل کن و از Die Frage شروع کن. Sind beide Termine frei? Die Frage ist noch offen.",
      en: "Begin with Die Frage and join these sentences with ob. Sind beide Termine frei? Die Frage ist noch offen.",
      de: "Beginne mit Die Frage und verbinde die Sätze mit ob. Sind beide Termine frei? Die Frage ist noch offen.",
    },
  },
  // The noun after a preposition does not supply the subject.
  deModifiedHead: {
    note: {
      fa: "هستهٔ فاعل «{cue}» مفرد است. اسم جمعی که بعد از حرف اضافه می‌آید، شمار فعل را تعیین نمی‌کند.",
      en: "The head of the subject, “{cue}”, is singular. The plural noun after the preposition does not determine the verb form.",
      de: "Der Subjektkern „{cue}“ steht im Singular. Das Nomen im Plural nach der Präposition bestimmt die Verbform nicht.",
    },
    example: "Der Umgang mit Zahlen fällt mir leicht.",
    followup: {
      fa: "با Der Kontakt mit neuen Kunden بنویس ارتباط با مشتری‌های تازه به زمان نیاز دارد.",
      en: "Use Der Kontakt mit neuen Kunden to say that contact with new customers takes time.",
      de: "Schreibe mit Der Kontakt mit neuen Kunden, dass dieser Kontakt Zeit braucht.",
    },
  },
  // Practise singular dative forms together before contrasting the plural.
  deSingleRelative: {
    note: {
      fa: "حرف اضافهٔ «{cue}» در این بند داتیو می‌خواهد. ببین ضمیر به کدام اسم مفرد برمی‌گردد. برای مذکر و خنثی dem و برای مؤنث der بیاور.",
      en: "Here “{cue}” takes the dative. Check which singular noun the relative pronoun refers to. Use dem for masculine or neuter and der for feminine.",
      de: "„{cue}“ verlangt hier den Dativ. Auf welches Nomen im Singular bezieht sich das Relativpronomen? Verwende dem im Maskulinum oder Neutrum und der im Femininum.",
    },
    example:
      "Das ist der Kollege, mit dem ich arbeite. Das ist die Kollegin, mit der ich arbeite.",
    followup: {
      fa: "با mit دو جمله را به هم وصل کن. Hier ist die Freundin. Ich lerne mit ihr. سپس به‌جای die Freundin بنویس der Freund و ضمیر را تغییر بده.",
      en: "Join Hier ist die Freundin and Ich lerne mit ihr using mit. Then replace die Freundin with der Freund and adjust the relative pronoun.",
      de: "Bilde aus „Hier ist die Freundin“ und „Ich lerne mit ihr“ einen Relativsatz mit der Präposition „mit“. Ersetze anschließend „die Freundin“ durch „der Freund“ und passe das Relativpronomen an.",
    },
  },
  // Distinguish succeeding at an action from managing a department.
  enManaged: {
    note: {
      fa: "وقتی manage یعنی «موفق شدن به انجام کار»، بعد از آن to و شکل پایهٔ فعل می‌آید. وقتی منظور اداره کردن است، بعدش می‌تواند اسم بیاید.",
      en: "For succeeding in doing something, use manage to and a base verb. For running something, manage can take a noun.",
      de: "Wenn dir etwas gelingt, steht nach manage das Wort to mit der Grundform. Wenn du etwas leitest, kann auf manage ein Nomen folgen.",
    },
    example: "We managed to finish before dark.",
    followup: {
      fa: "با managed to بنویس با وجود تأخیر چه کاری را انجام دادی.",
      en: "Use managed to for something you achieved despite a delay.",
      de: "Beschreibe mit managed to, was dir trotz einer Verzögerung gelang.",
    },
  },
  // Keep the earlier event explicit under deny.
  enDenyEarlier: {
    note: {
      fa: "بعد از deny از ساخت ing استفاده کن. با having و شکل سوم فعل نشان بده زمان عملی که درباره‌اش حرف می‌زنی قبل از انکار است.",
      en: "After deny use an -ing form. Having and a past participle make the earlier time of the disputed action explicit.",
      de: "Nach deny steht die -ing-Form. Mit having und dem Partizip drückst du aus, dass die bestrittene Handlung früher lag.",
    },
    example: "The witness denied having taken the keys.",
    followup: {
      fa: "با denied having بنویس شاهد گفت سند را قبلاً ندیده است. زمان دیدن را حفظ کن.",
      en: "Use denied having to report that a witness said they had not seen the document earlier.",
      de: "Berichte mit denied having, dass eine Zeugin das Dokument nach eigener Aussage zuvor nicht gesehen hatte.",
    },
  },
  // An explicit antecedent distinguishes a relative from a fused what clause.
  enAgainstWhich: {
    note: {
      fa: "اینجا بخش موصولی به اسم «{cue}» برمی‌گردد. بعد از against از which استفاده کن. در against what she said، خودِ what به معنی «آنچه» است.",
      en: "The relative refers back to “{cue}”. Use against which. In against what she said, what itself means the thing that.",
      de: "Der Relativsatz bezieht sich auf „{cue}“. Verwende against which. In against what she said bedeutet what selbst „das, was“.",
    },
    example: "These are the standards against which we assess the work.",
    followup: {
      fa: "با against which بنویس کیفیت یک ترجمه را با کدام معیارها می‌سنجی.",
      en: "Use against which to describe the criteria you use to assess a translation.",
      de: "Beschreibe mit against which die Maßstäbe, an denen du eine Übersetzung misst.",
    },
  },
  // The feminine noun remains as written. Only its possessive ending changes.
  dePersonDative: {
    note: {
      fa: "بعد از bei حالت داتیو می‌آید. برای اسم مؤنث مفرد «{cue}» پایان صفت ملکی در اینجا er است. اسم را عوض نکن.",
      en: "Bei takes the dative. Before the feminine singular noun “{cue}”, use the possessive ending -er. Keep the noun.",
      de: "Bei verlangt den Dativ. Vor dem femininen Nomen „{cue}“ im Singular endet der Possessivartikel hier auf -er. Das Nomen bleibt gleich.",
    },
    example: "Er hat sich bei seiner Lehrerin bedankt.",
    followup: {
      fa: "بنویس از همسایه‌ات تشکر کردی. از bei و meine Nachbarin در حالت داتیو استفاده کن.",
      en: "Say you thanked your neighbour. Use bei and the dative of meine Nachbarin.",
      de: "Schreibe, dass du dich bei deiner Nachbarin bedankt hast. Verwende bei und meine Nachbarin im Dativ.",
    },
  },
  // A plural relative keeps denen under both aus and mit.
  deRelativeWith: {
    note: {
      fa: "جنس و تعداد ضمیر موصولی را اسم قبلی تعیین می‌کند. در خودِ جملهٔ موصولی حرف اضافهٔ «{cue}» داتیو می‌خواهد. برای مذکر و خنثی dem، برای مؤنث der و برای جمع denen می‌آید.",
      en: "The antecedent determines gender and number. Here “{cue}” takes the dative in the relative clause. Use dem for masculine or neuter, der for feminine and denen for plural.",
      de: "Das Bezugswort bestimmt Genus und Zahl. Im Relativsatz verlangt „{cue}“ hier den Dativ. Verwende dem im Maskulinum oder Neutrum, der im Femininum und denen im Plural.",
    },
    example:
      "Das sind die Gründe, aus denen ich geblieben bin. Das sind die Gäste, mit denen ich gesprochen habe.",
    followup: {
      fa: "با aus دو جمله را به هم وصل کن. Das sind die Gründe. Aus diesen Gründen bin ich umgezogen.",
      en: "Join Das sind die Gründe and Aus diesen Gründen bin ich umgezogen using a relative clause with aus.",
      de: "Verbinde „Das sind die Gründe“ und „Aus diesen Gründen bin ich umgezogen“ durch einen Relativsatz mit der Präposition „aus“.",
    },
  },
  // Only a missing object can be supplied by relative das in these frames.
  deRelativeDas: {
    note: {
      fa: "اینجا به «{cue}» برمی‌گردی. ضمیر موصولی das با یک s جای مفعول را می‌گیرد. حرف ربط dass چنین نقشی ندارد.",
      en: "The relative pronoun das refers to “{cue}” and fills the object position. The conjunction dass cannot do that.",
      de: "Das Relativpronomen das bezieht sich auf „{cue}“ und ist hier das Objekt. Die Konjunktion dass übernimmt keine Satzgliedfunktion.",
    },
    example: "Das ist das Lied, das ich gestern gehört habe.",
    followup: {
      fa: "دو جمله را با ضمیر موصولی به هم وصل کن. Hier ist das Bild. Wir haben es gekauft.",
      en: "Join Hier ist das Bild and Wir haben es gekauft with a relative pronoun.",
      de: "Verbinde Hier ist das Bild und Wir haben es gekauft mit einem Relativpronomen.",
    },
  },
  // Make the governing preposition visible instead of attributing every ending to seit.
  deDativeTime: {
    note: {
      fa: "برای این عبارت زمانی با «{cue}» و عددی بزرگ‌تر از یک، اسم را در حالت داتیو جمع بیاور. به تفاوت ein Jahr و vor zwei Jahren توجه کن.",
      en: "In this time phrase “{cue}” and the number call for a dative plural. Compare ein Jahr and vor zwei Jahren.",
      de: "In dieser Zeitangabe steht nach „{cue}“ und der Zahl der Dativ Plural. Vergleiche ein Jahr und vor zwei Jahren.",
    },
    example: "Vor drei Monaten begann mein Kurs.",
    followup: {
      fa: "با vor بنویس دو هفته پیش چه اتفاقی افتاد. سپس با in از برنامه‌ات برای سه روز دیگر بگو.",
      en: "Use vor to tell what happened two weeks ago and in to describe a plan for three days from now.",
      de: "Erzähle mit vor, was vor zwei Wochen geschah. Beschreibe mit in einen Plan für die Zeit in drei Tagen.",
    },
  },
  // The plural noun may have the same nominative as the singular.
  dePluralDative: {
    note: {
      fa: "در این عبارت، mit حتی پیش از bis zu هم داتیو می‌خواهد. شکل جمع «{cue}» اینجا یک n دیگر می‌گیرد. جمع‌هایی که به n یا s ختم می‌شوند معمولاً آن را نمی‌گیرند.",
      en: "Mit still takes the dative before bis zu. Here the plural “{cue}” takes an extra -n. Plurals ending in -n or -s generally do not.",
      de: "Mit regiert auch vor bis zu den Dativ. Der Plural „{cue}“ bekommt hier ein zusätzliches -n. Plurale auf -n oder -s bleiben in der Regel unverändert.",
    },
    example: "Wir planen mit bis zu zwölf Kindern.",
    followup: {
      fa: "با mit bis zu یک گروه با پنج Lehrer و یک گروه با شش Teams توصیف کن.",
      en: "Use mit bis zu for a group of five teachers and another of six teams. Compare Lehrer and Teams.",
      de: "Verwende „mit bis zu“ einmal mit fünf Lehrern und einmal mit sechs Teams. Vergleiche die Endungen.",
    },
  },
  // Do not attach a single n to a noun that needs the full plural -en.
  deGerechtPlural: {
    note: {
      fa: "ترکیب gerecht werden داتیو می‌خواهد. den در اینجا جمع را نشان می‌دهد. جمع «{cue}» با پسوند en ساخته می‌شود.",
      en: "Gerecht werden takes a dative object. Here den marks the plural. Form the plural of “{cue}” with -en.",
      de: "Gerecht werden verlangt ein Dativobjekt. Hier zeigt den den Plural an. Bilde den Plural von „{cue}“ mit -en.",
    },
    example: "Die Regel wird den Anforderungen der Schule gerecht.",
    followup: {
      fa: "با gerecht werden بنویس آیا این تصمیم انتظارات والدین را برآورده می‌کند. از Erwartungen استفاده کن.",
      en: "Use gerecht werden and Erwartungen to say whether a decision meets the parents’ expectations.",
      de: "Schreibe mit gerecht werden und Erwartungen, ob eine Entscheidung die Erwartungen der Eltern erfüllt.",
    },
  },
  // Ordinary future clauses differ from replacement-infinitive clusters.
  deFutureEnd: {
    note: {
      fa: "در این بند وابسته، مصدر را پیش از «{cue}» بگذار. اینجا آینده با یک مصدر ساخته شده است و فعل صرف‌شده در پایان می‌آید.",
      en: "In this subordinate clause the future has a single infinitive. Put it before the finite form “{cue}” at the end.",
      de: "In diesem Nebensatz steht das Futur mit einem einfachen Infinitiv. Setze ihn vor die finite Form „{cue}“ am Ende.",
    },
    example: "Sie hofft, dass der Zug pünktlich ankommen wird.",
    followup: {
      fa: "با Ich glaube, dass شروع کن و بعد بنویس Die Gäste werden morgen abreisen.",
      en: "Start with Ich glaube, dass and embed Die Gäste werden morgen abreisen.",
      de: "Beginne mit Ich glaube, dass und bette Die Gäste werden morgen abreisen ein.",
    },
  },
  // Only change the finite auxiliary, leaving the completed passive intact.
  dePassiveAgreement: {
    note: {
      fa: "فاعل این بند «{cue}» جمع است. در مجهولِ کامل، شکل سوم فعل و worden را نگه دار و در پایان بند فعل کمکی را به شکل جمع بیاور.",
      en: "The subject “{cue}” is plural. Keep the participle and worden in this completed passive. Match the final auxiliary to the plural subject.",
      de: "Das Subjekt „{cue}“ steht im Plural. Behalte im Perfekt Passiv das Partizip und worden bei. Setze das finite Hilfsverb am Ende in den Plural.",
    },
    example: "Sie sagt, dass beide Fragen beantwortet worden sind.",
    followup: {
      fa: "جملهٔ Die Briefe sind verschickt worden را با Ich weiß, dass بازنویسی کن.",
      en: "Embed Die Briefe sind verschickt worden after Ich weiß, dass.",
      de: "Beginne Die Briefe sind verschickt worden mit Ich weiß, dass.",
    },
  },
  // The passive needs a participle, a bare werden and an unchanged modal.
  dePassiveInfinitives: {
    note: {
      fa: "برای این مجهول، شکل سوم فعل را پیش از مصدر werden بیاور و در پایان «{cue}» را به صورت مصدر نگه دار. زمان و وجه از قبل با فعل کمکی صرف‌شده نشان داده شده‌اند.",
      en: "Use a participle followed by the infinitive werden, then the modal infinitive “{cue}”. The finite auxiliary already expresses tense and mood.",
      de: "Setze das Partizip vor den Infinitiv werden und danach den Modalinfinitiv „{cue}“. Zeit und Modus stehen bereits am finiten Hilfsverb.",
    },
    example: "Ich denke, dass die Frist hätte verlängert werden können.",
    followup: {
      fa: "با Sie meint, dass بنویس باید نامه زودتر فرستاده می‌شد. از hätte و müssen استفاده کن.",
      en: "Use Sie meint, dass with hätte and müssen to say the letter should have been sent sooner.",
      de: "Beginne mit Sie meint, dass. Berichte mit hätte und müssen, dass der Brief zu spät verschickt wurde.",
    },
  },
} as const;
