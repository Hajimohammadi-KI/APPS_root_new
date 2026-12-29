import type { Language } from "./contracts";
import type { SupportLanguage } from "./support-language";

type Copy = {
  readonly title: string;
  readonly intro: string;
  readonly steps: readonly {
    readonly title: string;
    readonly description: string;
    readonly linkLabel: string;
  }[];
  readonly reminder: {
    readonly title: string;
    readonly description: string;
    readonly linkLabel: string;
  };
  readonly otherTitle: string;
  readonly otherLabels: {
    readonly grammar: string;
    readonly studio: string;
    readonly progress: string;
    readonly settings: string;
  };
  readonly limits: string;
  readonly backup: string;
};

const copy: Record<SupportLanguage, Copy> = {
  fa: {
    title: "چگونه از اپ استفاده کنی",
    intro: "از برنامهٔ امروز شروع کن. هر بار فقط یک سؤال را انجام بده.",
    steps: [
      {
        title: "۱. سؤال امروز را باز کن",
        description:
          "اول سؤال پیشنهادی را انجام بده. اگر پاسخ قبلی نیاز به اصلاح یا مرور دارد، از همان شروع کن. هفت فعالیت دیگر تمرین‌های اضافی‌اند.",
        linkLabel: "برنامهٔ امروز",
      },
      {
        title: "۲. اول خودت پاسخ بده",
        description:
          "پیش از دیدن راهنما یا نمونه، پاسخ را بنویس. اگر خطایی دیدی، پاسخ خودت را اصلاح کن.",
        linkLabel: "صفحهٔ تمرین",
      },
      {
        title: "۳. در موقعیت تازه به کار ببر",
        description:
          "به تمرین موقعیت تازه برو یا یک جمله دربارهٔ زندگی خودت بساز. پاسخ آزاد ممکن است بدون نمره ذخیره شود.",
        linkLabel: "گام‌های امروز",
      },
      {
        title: "۴. بعداً مرور کن",
        description:
          "وقتی مرور موعدرسید، به سؤال تازه بدون دیدن نمونه پاسخ بده. انجام تمرین امروز به معنی تسلط نیست.",
        linkLabel: "بازگشت به برنامهٔ امروز",
      },
    ],
    reminder: {
      title: "یادآوری ساعت تمرین",
      description:
        "در برنامهٔ امروز یک ساعت انتخاب کن و «ذخیرهٔ ساعت» را بزن. وقتی اپ باز باشد ممکن است پیام درون‌برنامه‌ای ببینی. برای یادآوری وقتی اپ بسته است، «افزودن به تقویم» را بزن و فایل را در تقویم دستگاه وارد کن. اگر بعداً ساعت را تغییر دادی، رویداد تقویم را هم جداگانه تغییر بده.",
      linkLabel: "تنظیم ساعت در برنامهٔ امروز",
    },
    otherTitle: "بخش‌های دیگر",
    otherLabels: {
      grammar: "گرامر و مثال‌ها",
      studio: "تمرین مکالمه",
      progress: "پیشرفت من",
      settings: "تنظیمات و پشتیبان‌گیری",
    },
    limits:
      "پاسخ آزاد یا گفتاری همیشه نمرهٔ معتبر ندارد. تعداد تمرین‌های انجام‌شده و سرعت تایپ، تسلط یا روانی گفتار را ثابت نمی‌کنند.",
    backup:
      "پیشرفت روی همین مرورگر و دستگاه ذخیره می‌شود. پیش از تغییر دستگاه یا پاک‌کردن داده‌های مرورگر، از بخش تنظیمات فایل پشتیبان بگیر.",
  },
  en: {
    title: "How to use the app",
    intro: "Start with today's plan. Work on one question at a time.",
    steps: [
      {
        title: "1. Open today's question",
        description:
          "Start with the recommended question. Repair an earlier error or do a due review first when one appears. The seven other activities are extra practice.",
        linkLabel: "Today's plan",
      },
      {
        title: "2. Answer before seeing a model",
        description:
          "Write your own response first. Use a hint only if needed, then repair an error in your own answer.",
        linkLabel: "Practice",
      },
      {
        title: "3. Use it in a new situation",
        description:
          "Open the new-context task or make a sentence about your own life. An open answer may be saved unscored.",
        linkLabel: "Today's steps",
      },
      {
        title: "4. Return later",
        description:
          "When a review is due, answer a fresh question without the model. Finishing today is practice, not mastery.",
        linkLabel: "Return to today's plan",
      },
    ],
    reminder: {
      title: "Choose a practice reminder",
      description:
        "On today's page, choose a time and select Save time. The open app may show a prompt. For a reminder when the app is closed, select Add to calendar and import the file on your device. If you change the time later, update the calendar event separately.",
      linkLabel: "Set a time on today's page",
    },
    otherTitle: "Other parts of the app",
    otherLabels: {
      grammar: "Grammar and examples",
      studio: "Conversation practice",
      progress: "My progress",
      settings: "Settings and backup",
    },
    limits:
      "Open or spoken answers may remain unscored. Completed activities and typing speed do not establish mastery or speaking fluency.",
    backup:
      "Progress is stored in this browser on this device. Export a backup in Settings before changing devices or clearing browser data.",
  },
  de: {
    title: "So benutzt du die App",
    intro:
      "Beginne mit dem heutigen Plan. Bearbeite eine Frage nach der anderen.",
    steps: [
      {
        title: "1. Öffne die heutige Frage",
        description:
          "Beginne mit der empfohlenen Frage. Korrigiere zuerst einen früheren Fehler oder mache eine fällige Wiederholung. Die sieben anderen Aktivitäten sind Zusatzübungen.",
        linkLabel: "Heutiger Plan",
      },
      {
        title: "2. Antworte vor dem Muster",
        description:
          "Schreibe zuerst deine eigene Antwort. Nutze bei Bedarf einen Hinweis und korrigiere danach deinen Fehler.",
        linkLabel: "Üben",
      },
      {
        title: "3. Verwende die Form in einer neuen Situation",
        description:
          "Öffne die Aufgabe mit neuem Kontext oder bilde einen Satz über dein Leben. Eine freie Antwort kann ohne Bewertung gespeichert werden.",
        linkLabel: "Heutige Schritte",
      },
      {
        title: "4. Komm später zurück",
        description:
          "Wenn eine Wiederholung fällig ist, beantworte eine neue Frage ohne Muster. Eine erledigte Übung ist noch keine Beherrschung.",
        linkLabel: "Zurück zum Tagesplan",
      },
    ],
    reminder: {
      title: "Erinnerung an die Übungszeit",
      description:
        "Wähle auf der heutigen Seite eine Uhrzeit und speichere sie. Die geöffnete App kann einen Hinweis zeigen. Für eine Erinnerung bei geschlossener App lade die Kalenderdatei herunter und importiere sie auf deinem Gerät. Wenn du die Uhrzeit änderst, passe den Kalendereintrag gesondert an.",
      linkLabel: "Uhrzeit im Tagesplan wählen",
    },
    otherTitle: "Weitere Bereiche",
    otherLabels: {
      grammar: "Grammatik und Beispiele",
      studio: "Gespräche üben",
      progress: "Mein Fortschritt",
      settings: "Einstellungen und Sicherung",
    },
    limits:
      "Freie oder gesprochene Antworten können ohne Bewertung bleiben. Erledigte Übungen und Tippgeschwindigkeit belegen keine Beherrschung oder Sprechflüssigkeit.",
    backup:
      "Dein Fortschritt bleibt in diesem Browser auf diesem Gerät. Exportiere vor einem Gerätewechsel oder dem Löschen der Browserdaten eine Sicherung in den Einstellungen.",
  },
};

const paths = {
  en: {
    daily: "/daily",
    grammar: "/grammar",
    studio: "/studio",
    progress: "/progress",
    settings: "/settings",
  },
  de: {
    daily: "/heute",
    grammar: "/grammatik",
    studio: "/studio",
    progress: "/fortschritt",
    settings: "/einstellungen",
  },
} as const;

export const PERSIAN_PRACTICE_GUIDE = {
  steps: [
    "اول بدون دیدن نمونه پاسخ بده.",
    "اگر لازم شد، بعد از تلاش از راهنما استفاده کن. این پاسخ تمرین کمکی است.",
    "یک جملهٔ تازه دربارهٔ موقعیت دیگر بساز.",
    "روز دیگری بدون دیدن نمونه دوباره پاسخ بده.",
  ],
  criteria: [
    "برای نوشتن و گفتن جداگانه سنجیده می‌شود.",
    "دست‌کم ۱۸ پاسخ درست از ۲۰ پاسخ مستقل و بررسی‌شده لازم است.",
    "مرور موفق در دو روز جدا و پاسخ در دو موقعیت تازه لازم است.",
    "خطای حل‌نشده باید اصلاح شود.",
  ],
  limitation:
    "این‌ها معیار تمرین‌اند. به‌تنهایی روانی یا خودکارشدن گفتار را ثابت نمی‌کنند؛ سرعت تایپ هم معیار روانی گفتار نیست.",
} as const;

export function getAppUsageGuide(target: Language, support: SupportLanguage) {
  const content = copy[support];
  const links = paths[target];
  return {
    ...content,
    steps: content.steps.map((step, index) => ({
      ...step,
      href:
        index === 1
          ? "/practice"
          : index === 2
            ? `${links.daily}#daily-path-plan`
            : links.daily,
    })),
    reminder: {
      ...content.reminder,
      href: `${links.daily}#daily-reminder`,
    },
    links,
  };
}

type HelpActionKey =
  | "home"
  | "placement"
  | "daily"
  | "practice"
  | "grammar"
  | "studio"
  | "skills"
  | "vocabulary"
  | "audio"
  | "progress"
  | "reviews"
  | "settings"
  | "backup"
  | "offline"
  | "report"
  | "privacy"
  | "coach"
  | "errors"
  | "resources"
  | "notebook";
type HelpChapterCopy = {
  id: string;
  title: string;
  body: readonly string[];
  actions: readonly HelpActionKey[];
};
type HelpCopy = {
  heading: string;
  description: string;
  contents: string;
  chapters: readonly HelpChapterCopy[];
  links: Record<HelpActionKey, string>;
};
const manualCopy: Record<SupportLanguage, HelpCopy> = {
  en: {
    heading: "Help: your learning guide",
    description:
      "Choose a chapter when you need it. You do not have to read the entire guide before starting.",
    contents: "Help topics",
    chapters: [
      {
        id: "help-start",
        title: "1. Start or continue learning",
        body: [
          "Open Home and use the main recommended practice button. It selects a question from your chosen level, an unfinished exercise, an error to repair or a due review. Choose a different level or topic from My practice when you want to.",
          "Use Daily activities for today's route. Begin with the main recommendation; the seven extra activities are optional. Five or ten minutes and one independent answer are enough to begin.",
          "Daily coach offers a longer guided session or a shorter plan. It is an alternative to the recommended single exercise; choose one that fits your time.",
          "You can leave a partly written exercise and return on the same browser. Finish only when you are ready; do not rush to fill every activity.",
        ],
        actions: ["home", "daily", "practice", "coach"],
      },
      {
        id: "help-placement",
        title: "2. Estimate your starting level",
        body: [
          "On Home, open Adaptive placement check. The test asks 24–36 questions, one at a time, from a bank of 48. It samples grammar, vocabulary and reading from A1 to C2.",
          "Choose the best answer, or Not sure instead of guessing. Select Pause to stop; return to the same browser and Resume check. At the end, view the evidence by skill and level.",
          "A provisional practice level is shown only when the evidence is consistent. If no level appears, the evidence is insufficient or mixed; you may try again or choose your own level. Starting a new check does not erase the old completed result until the new check is complete.",
          "This is not a certified CEFR test. The difficulty labels have not been independently calibrated, and listening, speaking and free writing are not scored. Do not treat the estimate as an exam certificate.",
        ],
        actions: ["placement", "practice"],
      },
      {
        id: "help-practice",
        title: "3. Grammar, answers and feedback",
        body: [
          "Open Grammar to choose a level and topic. Read the task and try it without a model first. Use a hint or the rule only if you need it, then repair your own answer and try a fresh example.",
          "In My practice, follow the task instruction. For an open writing task, also write the requested meaning in your own words when the app asks. A grammar suggestion can be incomplete or uncertain; keep your intended meaning and compare before changing the sentence.",
          "Use Error workshop to revisit errors and practise a fresh example rather than only rereading the correction.",
          "A saved draft, completed activity or unscored response is not proof of mastery. A checked response and later independent transfer/review are different kinds of evidence. Do not submit empty text or symbols to complete a task.",
        ],
        actions: ["grammar", "practice", "daily", "errors"],
      },
      {
        id: "help-skills",
        title: "4. Conversation, listening, reading and vocabulary",
        body: [
          "Use Conversation to choose a situation and answer independently. If a microphone is available, practise speaking; otherwise type your response. Allow microphone access only if you want to record.",
          "Use Integrated skills for comprehension and production tasks, Audio library for recordings, and Vocabulary for word study. Listen or read in small parts; answer the question before looking at a transcript or model when the task allows it.",
          "Learning resources contains extra material. Notebook & PDF reader may open the separate PDF Studio; its interface may be German or unavailable. Use its return link to get back. You do not need to upload a PDF to practise grammar.",
          "Speech recognition and automatic suggestions can be imperfect. They do not prove speaking fluency, and an open response may remain unscored.",
        ],
        actions: [
          "studio",
          "skills",
          "vocabulary",
          "audio",
          "resources",
          "notebook",
        ],
      },
      {
        id: "help-progress",
        title: "5. Progress, review and your data",
        body: [
          "My progress shows activity and available learning evidence. Review an earlier error or a due question without the model; an unfinished draft does not count as a completed answer.",
          "Your work is stored in this browser on this device. Before clearing browser data, reinstalling or changing devices, export a backup in Settings. Keep the file privately; import it only when you intend to restore your work.",
          "If you use the private sync code on Home to continue on another device, keep the code secret. Check the sync status and resolve conflicts deliberately; export a backup if unsure. Installing the app alone does not transfer your progress.",
        ],
        actions: ["progress", "reviews", "backup"],
      },
      {
        id: "help-settings",
        title: "6. Make learning comfortable",
        body: [
          "Open Settings or the learning support controls on Home. Choose a larger text size, reading and contrast aids, a more focused task view, larger targets or shorter practice time as needed.",
          "Adjust the explanation language separately from the language you are learning. This Help language choice changes only this guide, not your saved learning settings.",
          "You can stop, take a break and continue later. Use the calendar reminder on Daily activities if you want a reminder when the app is closed; the app itself cannot promise a background notification.",
        ],
        actions: ["settings", "daily"],
      },
      {
        id: "help-offline",
        title: "7. Install, update and practise offline",
        body: [
          "Use the device guide below for the instructions for your phone, tablet or computer. Installing adds an app icon where supported; it is not required for learning in the browser.",
          "After an update, open the app online and check offline readiness on Home. Wait until lesson files are stored, then test an exercise without internet access after saving your work. If files are missing, reconnect and choose the restore or retry option.",
          "Some online evaluation and sync services require an internet connection and may not be configured. Do not clear browser data to solve an update problem until you have exported your progress.",
        ],
        actions: ["offline", "backup"],
      },
      {
        id: "help-troubleshooting",
        title: "8. Common problems and how to report one",
        body: [
          "If the page is preparing a lesson, wait briefly or use Open practice directly. If it stays stuck, reconnect and reload. Your existing draft should remain on the device; export it before changing browsers or clearing data.",
          "If the microphone does not work, check browser and device permissions, choose the correct microphone, or type instead. If a correction seems wrong, keep your original answer and compare the intended meaning; do not accept every suggestion automatically.",
          "Use the problem report below and include the page, the steps that reproduce the problem and a non-private example. Do not include passwords, sync codes or sensitive learner information. If no contact is configured, the report is local; it is not sent automatically. If an email draft opens, you decide whether to send it.",
        ],
        actions: ["report", "privacy", "practice"],
      },
    ],
    links: {
      home: "Home",
      placement: "Open placement check",
      daily: "Daily activities",
      practice: "My practice",
      grammar: "Grammar",
      studio: "Conversation",
      skills: "Integrated skills",
      coach: "Daily coach",
      errors: "Error workshop",
      resources: "Learning resources",
      notebook: "Notebook & PDF reader",
      vocabulary: "Vocabulary & materials",
      audio: "Audio library",
      progress: "My progress",
      reviews: "Review practice",
      settings: "Settings",
      backup: "Export backup in Settings",
      offline: "Check offline readiness",
      report: "Report a problem",
      privacy: "Privacy notice",
    },
  },
  de: {
    heading: "Hilfe: Dein Lernleitfaden",
    description:
      "Wähle das Kapitel, das du gerade brauchst. Du musst nicht alles lesen, bevor du anfängst.",
    contents: "Hilfethemen",
    chapters: [
      {
        id: "help-start",
        title: "1. Lernen beginnen oder fortsetzen",
        body: [
          "Öffne Start und benutze die Hauptschaltfläche für die empfohlene Übung. Sie wählt eine Frage zum gewählten Niveau, eine offene Aufgabe, eine Fehlerkorrektur oder eine fällige Wiederholung. Über Meine Übungen kannst du bei Bedarf ein anderes Niveau oder Thema wählen.",
          "Unter Tagesaktivitäten findest du deinen Lernweg für heute. Beginne mit der Hauptempfehlung; die sieben zusätzlichen Aktivitäten sind freiwillig. Fünf oder zehn Minuten und eine eigenständige Antwort reichen für den Einstieg.",
          "Der Tagescoach bietet eine längere oder kürzere geführte Einheit. Wähle je nach Zeit entweder diese Einheit oder die empfohlene Einzelübung.",
          "Eine teilweise geschriebene Antwort kannst du im selben Browser später fortsetzen. Du musst nicht alle Aktivitäten auf einmal erledigen.",
        ],
        actions: ["home", "daily", "practice", "coach"],
      },
      {
        id: "help-placement",
        title: "2. Dein Einstiegsniveau einschätzen",
        body: [
          "Öffne auf der Startseite Adaptiver Einstufungscheck. Der Test stellt 24–36 Fragen nacheinander aus 48 Fragen zu Grammatik, Wortschatz und Lesen von A1 bis C2.",
          "Wähle die passende Antwort oder Nicht sicher, statt zu raten. Mit Pausieren kannst du aufhören und im gleichen Browser mit Test fortsetzen weitermachen. Anschließend siehst du die Hinweise nach Fertigkeit und Niveau.",
          "Ein vorläufiges Übungsniveau erscheint nur bei ausreichenden, konsistenten Hinweisen. Fehlt es, sind die Hinweise zu gering oder widersprüchlich. Du kannst erneut testen oder dein Niveau selbst wählen. Das letzte abgeschlossene Ergebnis bleibt erhalten, bis der neue Check abgeschlossen ist.",
          "Das ist kein zertifizierter CEFR-Test. Die Schwierigkeitsstufen wurden noch nicht unabhängig kalibriert; Hören, Sprechen und freies Schreiben werden nicht bewertet.",
        ],
        actions: ["placement", "practice"],
      },
      {
        id: "help-practice",
        title: "3. Grammatik, Antworten und Rückmeldung",
        body: [
          "Öffne Grammatik und wähle Niveau und Thema. Lies die Aufgabenstellung und versuche die Antwort zuerst ohne Vorlage. Nutze bei Bedarf einen Hinweis oder die Regel, verbessere dann deine Antwort und probiere ein neues Beispiel.",
          "Folge in Meine Übungen der Aufgabenstellung. Bei einer offenen Schreibaufgabe gib auch die verlangte Bedeutung in eigenen Worten an, wenn die App danach fragt. Ein Grammatikvorschlag kann unvollständig oder unsicher sein. Vergleiche ihn mit deiner beabsichtigten Bedeutung, bevor du den Satz änderst.",
          "In der Fehlerwerkstatt kannst du Fehler erneut bearbeiten und ein neues Beispiel versuchen, statt nur die Korrektur zu lesen.",
          "Entwurf, erledigte Aktivität und unbewertete Antwort sind kein Nachweis der Beherrschung. Geprüfte Antworten und spätere eigenständige Anwendung oder Wiederholung sind verschiedene Hinweise. Leere Texte und Symbole belegen keine bearbeitete Aufgabe.",
        ],
        actions: ["grammar", "practice", "daily", "errors"],
      },
      {
        id: "help-skills",
        title: "4. Gespräche, Hören, Lesen und Wortschatz",
        body: [
          "Wähle unter Gespräche eine Situation und antworte eigenständig. Mit einem Mikrofon kannst du laut üben; sonst tippe deine Antwort. Erlaube den Mikrofonzugriff nur, wenn du aufnehmen möchtest.",
          "Unter Integrierte Fertigkeiten findest du Aufgaben zum Verstehen und Anwenden, in der Audio-Bibliothek Aufnahmen und unter Wörter & Materialien Wortschatzübungen. Höre oder lies in kleinen Abschnitten und versuche die Antwort vor dem Öffnen einer Vorlage.",
          "Unter Lernmaterialien findest du weitere Inhalte. Das Notizbuch kann das separate PDF Studio öffnen; ist es nicht erreichbar, nutze weiter die Lernmaterialien. Über den Rückkehrlink kommst du zurück. Für Grammatikübungen musst du keine PDF-Datei hochladen.",
          "Spracherkennung und automatische Vorschläge können Fehler enthalten. Sie belegen keine Sprechflüssigkeit; eine freie Antwort kann ohne Bewertung bleiben.",
        ],
        actions: [
          "studio",
          "skills",
          "vocabulary",
          "audio",
          "resources",
          "notebook",
        ],
      },
      {
        id: "help-progress",
        title: "5. Fortschritt, Wiederholung und deine Lerndaten",
        body: [
          "Mein Fortschritt zeigt Aktivitäten und vorhandene Lernnachweise. Korrigiere einen früheren Fehler oder beantworte eine fällige Aufgabe ohne Vorlage. Ein Entwurf ist keine abgeschlossene Antwort.",
          "Deine Lerndaten bleiben in diesem Browser auf diesem Gerät. Exportiere vor dem Löschen von Browserdaten, einer Neuinstallation oder einem Gerätewechsel eine Sicherung in den Einstellungen. Bewahre die Datei privat auf und importiere sie nur zur gewünschten Wiederherstellung.",
          "Wenn du den privaten Synchronisationscode auf Start benutzt, gib ihn nicht weiter. Prüfe den Abgleichstatus und löse Konflikte bewusst; exportiere bei Unsicherheit zuerst eine Sicherung. Allein die Installation überträgt keinen Fortschritt.",
        ],
        actions: ["progress", "reviews", "backup"],
      },
      {
        id: "help-settings",
        title: "6. Angenehmer und barriereärmer lernen",
        body: [
          "Öffne Einstellungen oder die Lernhilfen auf Start. Wähle bei Bedarf größere Schrift, Lese- und Kontrasthilfen, eine fokussierte Aufgabenansicht, größere Bedienelemente oder kürzere Übungszeiten.",
          "Wähle die Erklärungssprache unabhängig von der Zielsprache. Die Sprachwahl in dieser Hilfe ändert nur den Leitfaden, nicht deine gespeicherten Lerneinstellungen.",
          "Du darfst pausieren und später fortsetzen. Für eine Erinnerung bei geschlossener App kannst du die Kalenderdatei im Tagesplan importieren; die App verspricht keine Hintergrundbenachrichtigung.",
        ],
        actions: ["settings", "daily"],
      },
      {
        id: "help-offline",
        title: "7. Installieren, aktualisieren und offline üben",
        body: [
          "Nutze die Geräteanleitung unten für Handy, Tablet oder Rechner. Die Installation fügt auf unterstützten Geräten ein App-Symbol hinzu; zum Lernen im Browser ist sie nicht notwendig.",
          "Öffne die App nach einem Update online und prüfe auf Start die Offline-Bereitschaft. Warte, bis die Übungsdateien gespeichert sind, und teste nach dem Sichern deiner Arbeit eine Aufgabe ohne Internet. Fehlen Dateien, verbinde dich erneut und nutze Laden oder Prüfen.",
          "Online-Auswertung und Abgleich brauchen teilweise eine Verbindung und gegebenenfalls einen eingerichteten Dienst. Lösche zur Fehlerbehebung keine Browserdaten, bevor du deine Lerndaten gesichert hast.",
        ],
        actions: ["offline", "backup"],
      },
      {
        id: "help-troubleshooting",
        title: "8. Häufige Probleme und Fehlermeldung",
        body: [
          "Wird eine Lektion vorbereitet, warte kurz oder wähle Übungen direkt öffnen. Bleibt die Seite hängen, verbinde dich erneut und lade sie neu. Dein Entwurf sollte auf dem Gerät erhalten bleiben; sichere ihn vor Browserwechsel oder Datenlöschung.",
          "Prüfe bei Mikrofonproblemen die Browser- und Geräteberechtigungen und das richtige Mikrofon, oder tippe stattdessen. Bei einem fragwürdigen Korrekturvorschlag behalte deine ursprüngliche Antwort und prüfe die Bedeutung.",
          "Nutze das Problemformular unten und nenne Seite, Schritte und ein nicht privates Beispiel. Keine Passwörter, Synchronisationscodes oder sensiblen Lerndaten eingeben. Ohne eingerichteten Kontakt bleibt der Bericht lokal und wird nicht automatisch gesendet. Öffnet sich ein E-Mail-Entwurf, entscheidest du selbst über den Versand.",
        ],
        actions: ["report", "privacy", "practice"],
      },
    ],
    links: {
      home: "Start",
      placement: "Einstufungscheck öffnen",
      daily: "Tagesaktivitäten",
      practice: "Meine Übungen",
      grammar: "Grammatik",
      studio: "Gespräche",
      skills: "Integrierte Fertigkeiten",
      coach: "Tagescoach",
      errors: "Fehlerwerkstatt",
      resources: "Lernmaterialien",
      notebook: "Notizbuch & PDF",
      vocabulary: "Wörter & Materialien",
      audio: "Audio-Bibliothek",
      progress: "Mein Fortschritt",
      reviews: "Wiederholungen",
      settings: "Einstellungen",
      backup: "Sicherung in Einstellungen exportieren",
      offline: "Offline-Bereitschaft prüfen",
      report: "Problem melden",
      privacy: "Datenschutzhinweis",
    },
  },
  fa: {
    heading: "راهنمای استفاده از برنامه",
    description:
      "هر زمان به راهنمایی نیاز داشتی، بخش مربوط را باز کن. لازم نیست قبل از اولین تمرین همهٔ راهنما را بخوانی.",
    contents: "موضوع‌های راهنما",
    chapters: [
      {
        id: "help-start",
        title: "۱. از کجا شروع کنم؟",
        body: [
          "صفحهٔ اصلی را باز کن و دکمهٔ بزرگ تمرین پیشنهادی را بزن. برنامه بر اساس سطح انتخابی، تمرین نیمه‌تمام، خطای قبلی یا مرور سررسیدشده یک سؤال پیشنهاد می‌دهد. اگر می‌خواهی موضوع یا سطح را خودت انتخاب کنی، وارد بخش تمرین‌های من شو.",
          "در فعالیت‌های روزانه، ابتدا همان تمرین اصلی را انجام بده. هفت فعالیت دیگر تکمیلی و اختیاری‌اند. برای شروع پنج تا ده دقیقه و یک پاسخ مستقل کافی است.",
          "مربی روزانه یک جلسهٔ هدایت‌شدهٔ طولانی‌تر یا کوتاه‌تر دارد. بسته به وقتت همان جلسه یا تمرین پیشنهادی تک‌سؤالی را انتخاب کن؛ لازم نیست هر دو را انجام بدهی.",
          "اگر خسته شدی یا وقت نداشتی، پاسخ نیمه‌تمام را در همان مرورگر ادامه بده. لازم نیست همهٔ کارها را در یک روز کامل کنی.",
        ],
        actions: ["home", "daily", "practice", "coach"],
      },
      {
        id: "help-placement",
        title: "۲. تعیین سطح موقت و انتخاب تمرین",
        body: [
          "در صفحهٔ اصلی، آزمون تطبیقی تعیین سطح را باز کن. آزمون ۲۴ تا ۳۶ سؤال از بانک ۴۸ سؤالی دارد و نمونه‌هایی از گرامر، واژگان و خواندن در سطح‌های A1 تا C2 را بررسی می‌کند.",
          "به هر سؤال جداگانه پاسخ بده. اگر مطمئن نیستی گزینهٔ «مطمئن نیستم» را انتخاب کن، نه حدس. با توقف می‌توانی بعداً در همان مرورگر ادامه بدهی. در پایان نتیجه و شواهد هر مهارت و سطح را جدا ببین.",
          "اگر شواهد کافی و سازگار باشد، سطح پیشنهادی تمرین نمایش داده می‌شود. در غیر این صورت سطح قطعی اعلام نمی‌شود؛ می‌توانی دوباره آزمون بدهی یا سطح را خودت انتخاب کنی. نتیجهٔ آزمون تکمیل‌شدهٔ قبلی تا پایان آزمون جدید محفوظ می‌ماند.",
          "این آزمون گواهی معتبر CEFR نیست؛ دشواری سؤال‌ها هنوز با زبان‌آموزان واقعی کالیبره نشده و شنیدن، مکالمه و نوشتن آزاد نمره ندارند.",
        ],
        actions: ["placement", "practice"],
      },
      {
        id: "help-practice",
        title: "۳. گرامر، جمله‌سازی و بازخورد",
        body: [
          "از بخش گرامر سطح و موضوع موردنظر را انتخاب کن. دستور سؤال را بخوان و ابتدا بدون الگو جواب بده. فقط در صورت نیاز راهنما یا قاعده را باز کن، خطای خودت را اصلاح کن و با مثال تازه دوباره تمرین کن.",
          "در تمرین‌های من، دقیقاً طبق دستور همان سؤال عمل کن. در تمرین نوشتن آزاد اگر برنامه معنی موردنظر را می‌خواهد، معنی جمله را هم با کلمات خودت بنویس. پیشنهاد اصلاح ممکن است ناقص یا مبهم باشد؛ قبل از تغییر جمله، معنی اصلی را با پیشنهاد مقایسه کن.",
          "در کارگاه خطاها به اشتباه‌های قبلی برگرد و با یک مثال تازه تمرین کن، نه اینکه فقط جواب اصلاح‌شده را بخوانی.",
          "ذخیرهٔ پیش‌نویس، تکمیل فعالیت یا پاسخ بدون نمره به معنی تسلط نیست. پاسخ بررسی‌شده و استفادهٔ مستقل در یک موقعیت تازه شواهد متفاوتی هستند. متن خالی یا علامت به‌تنهایی تمرین واقعی نیست.",
        ],
        actions: ["grammar", "practice", "daily", "errors"],
      },
      {
        id: "help-skills",
        title: "۴. مکالمه، شنیدن، خواندن و واژگان",
        body: [
          "در بخش مکالمه، یک موقعیت را انتخاب کن و خودت جواب بده. اگر میکروفون در دسترس است بلند صحبت کن؛ اگر نمی‌خواهی ضبط کنی می‌توانی پاسخ را تایپ کنی.",
          "از مهارت‌های تلفیقی برای تمرین درک و کاربرد، از کتابخانهٔ صوتی برای شنیدن و از بخش واژگان و منابع برای یادگیری کلمات استفاده کن. متن یا صوت را در بخش‌های کوچک تمرین کن و پیش از دیدن الگو تا جایی که می‌توانی پاسخ بده.",
          "منابع یادگیری مطالب تکمیلی دارد. دفترچه و PDF‌خوان ممکن است برنامهٔ جداگانهٔ PDF Studio را باز کند که رابط آن ممکن است آلمانی باشد یا در دسترس نباشد. از لینک بازگشت استفاده کن. برای تمرین گرامر لازم نیست فایل PDF بارگذاری کنی.",
          "تشخیص گفتار و پیشنهادهای خودکار ممکن است خطا داشته باشند؛ روانی گفتار را قطعی ثابت نمی‌کنند و بعضی پاسخ‌های آزاد بدون نمره می‌مانند.",
        ],
        actions: [
          "studio",
          "skills",
          "vocabulary",
          "audio",
          "resources",
          "notebook",
        ],
      },
      {
        id: "help-progress",
        title: "۵. پیشرفت، مرور و پشتیبان‌گیری",
        body: [
          "در بخش پیشرفت من، فعالیت و شواهد یادگیری را جدا بررسی کن. وقتی خطای قبلی یا مرور سررسیدشده می‌بینی، همان را بدون نگاه به الگو جواب بده. پیش‌نویس با پاسخ تکمیل‌شده فرق دارد.",
          "پیشرفت در مرورگر همین دستگاه ذخیره می‌شود. قبل از پاک کردن اطلاعات مرورگر، تغییر دستگاه یا نصب مجدد، در تنظیمات فایل پشتیبان بگیر و آن را خصوصی نگه دار. فقط زمانی فایل را وارد کن که قصد بازیابی اطلاعات را داری.",
          "اگر با کد خصوصی همگام‌سازی در صفحهٔ اصلی روی دستگاه دیگری ادامه می‌دهی، کد را با کسی به اشتراک نگذار. وضعیت همگام‌سازی و تعارض را بررسی کن و اگر مطمئن نیستی اول پشتیبان بگیر. نصب برنامه به‌تنهایی پیشرفت را منتقل نمی‌کند.",
        ],
        actions: ["progress", "reviews", "backup"],
      },
      {
        id: "help-settings",
        title: "۶. تنظیمات برای تمرکز و راحتی مطالعه",
        body: [
          "در تنظیمات یا گزینه‌های کمک یادگیری صفحهٔ اصلی، در صورت نیاز اندازهٔ متن، فاصلهٔ خواندن، کنتراست، حالت تمرکز روی یک سؤال، دکمه‌های بزرگ یا مدت کوتاه‌تر تمرین را انتخاب کن.",
          "می‌توانی زبان توضیحات را جدا از زبان تمرین انتخاب کنی. انتخاب زبان در همین راهنما فقط متن راهنما را عوض می‌کند و تنظیمات ذخیره‌شدهٔ یادگیری‌ات را تغییر نمی‌دهد.",
          "هر وقت نیاز داشتی استراحت کن و بعد ادامه بده. برای یادآوری هنگام بسته بودن برنامه، در فعالیت‌های روزانه فایل تقویم را وارد دستگاه کن؛ خود برنامه تضمین اعلان در پس‌زمینه نمی‌دهد.",
        ],
        actions: ["settings", "daily"],
      },
      {
        id: "help-offline",
        title: "۷. نصب، به‌روزرسانی و تمرین آفلاین",
        body: [
          "راهنمای دستگاه در پایین صفحه را برای گوشی، تبلت یا رایانه باز کن. نصب فقط در دستگاه‌های پشتیبانی‌شده آیکون برنامه می‌سازد؛ برای تمرین در مرورگر اجباری نیست.",
          "بعد از به‌روزرسانی، یک‌بار برنامه را آنلاین باز کن و در صفحهٔ اصلی آمادگی آفلاین را بررسی کن. صبر کن فایل‌های درس ذخیره شوند؛ پس از ذخیرهٔ تمرینت، یک تمرین را بدون اینترنت امتحان کن. اگر فایل‌ها ناقص‌اند، دوباره متصل شو و گزینهٔ دانلود فایل‌های ناقص یا بررسی دوباره را بزن.",
          "بعضی ارزیابی‌های آنلاین و همگام‌سازی به اتصال اینترنت و سرویس تنظیم‌شده نیاز دارند. برای رفع خطای به‌روزرسانی، پیش از گرفتن پشتیبان داده‌های مرورگر را پاک نکن.",
        ],
        actions: ["offline", "backup"],
      },
      {
        id: "help-troubleshooting",
        title: "۸. اگر مشکلی پیش آمد چه کار کنم؟",
        body: [
          "اگر درس در حال آماده‌شدن است، کمی صبر کن یا گزینهٔ ورود مستقیم به تمرین را بزن. اگر صفحه گیر کرد، اتصال را بررسی و صفحه را دوباره بارگذاری کن. قبل از تغییر مرورگر یا پاک کردن داده‌ها پشتیبان بگیر.",
          "اگر میکروفون کار نمی‌کند، مجوز مرورگر و دستگاه و میکروفون انتخابی را بررسی کن یا پاسخ را تایپ کن. اگر پیشنهاد اصلاح اشتباه به نظر می‌رسد، پاسخ اصلی و معنی آن را حفظ کن و پیشنهاد را با آن مقایسه کن.",
          "در فرم گزارش مشکل پایین صفحه، نام صفحه، مراحل ایجاد خطا و یک مثال غیرخصوصی را وارد کن. رمز، کد همگام‌سازی یا اطلاعات حساس زبان‌آموز را ننویس. اگر نشانی تماس تنظیم نشده باشد گزارش محلی می‌ماند و خودکار ارسال نمی‌شود. اگر پیش‌نویس ایمیل باز شد، خودت برای ارسال تصمیم می‌گیری.",
        ],
        actions: ["report", "privacy", "practice"],
      },
    ],
    links: {
      home: "صفحهٔ اصلی",
      placement: "باز کردن آزمون تعیین سطح",
      daily: "فعالیت‌های روزانه",
      practice: "تمرین‌های من",
      grammar: "گرامر",
      studio: "مکالمه",
      skills: "مهارت‌های تلفیقی",
      coach: "مربی روزانه",
      errors: "کارگاه خطاها",
      resources: "منابع یادگیری",
      notebook: "دفترچه و PDF‌خوان",
      vocabulary: "واژگان و منابع",
      audio: "کتابخانهٔ صوتی",
      progress: "پیشرفت من",
      reviews: "مرور تمرین‌ها",
      settings: "تنظیمات",
      backup: "گرفتن پشتیبان در تنظیمات",
      offline: "بررسی آمادگی آفلاین",
      report: "گزارش مشکل",
      privacy: "حریم خصوصی",
    },
  },
};
export function getAppHelpManual(target: Language, support: SupportLanguage) {
  const c = manualCopy[support],
    p = paths[target];
  const urls: Record<HelpActionKey, string> = {
    coach: "/coach",
    errors: target === "en" ? "/errors" : "/fehler",
    resources: target === "en" ? "/resources" : "/ressourcen",
    notebook: target === "en" ? "/notebook" : "/notizbuch",
    home: "/",
    placement: "/#placement-check",
    daily: p.daily,
    practice: "/practice",
    grammar: p.grammar,
    studio: p.studio,
    skills: target === "en" ? "/integrated-skills" : "/fertigkeiten",
    vocabulary: target === "en" ? "/flashcards" : "/ressourcen",
    audio: target === "en" ? "/library" : "/audio",
    progress: p.progress,
    reviews: target === "en" ? "/practice?review=1" : "/wiederholungen",
    settings: p.settings,
    backup: p.settings + "#backup",
    offline: "/#offline-ready",
    report: "#local-report",
    privacy: "/privacy",
  };
  return {
    ...c,
    chapters: c.chapters.map((chapter) => {
      const seen = new Set<string>();
      return {
        ...chapter,
        actions: chapter.actions
          .filter((key) => {
            const href = urls[key];
            if (seen.has(href)) return false;
            seen.add(href);
            return true;
          })
          .map((key) => ({ label: c.links[key], href: urls[key] })),
      };
    }),
  };
}
