import type { Metadata } from "next";
import Link from "next/link";

import { feedbackAddress } from "@automaticity/learning-core/feedback";

import { PageHeader } from "@/components/page-header";
import { SectionBox } from "@/components/ui/section-box";

export const metadata: Metadata = {
  description:
    "Wie DeutschFlow Lerndaten lokal speichert und optionale Online-Auswertung verarbeitet.",
  title: "Datenschutz",
};

const updated = "19. Dezember 2026";

export default function PrivacyPage() {
  const contact = feedbackAddress();
  return (
    // AppShell stellt bereits das main-Landmark mit Sprunglink bereit.
    <div className="mx-auto max-w-5xl px-6 py-10 sm:px-8">
      <div className="mb-8">
        <Link className="text-sm text-primary hover:underline" href="/">
          ← Zurück zur Lern-App
        </Link>
      </div>

      <PageHeader
        description="DeutschFlow ist so aufgebaut, dass der vollständige Lernkatalog und die meisten Lerndaten auf deinem Gerät bleiben."
        framed
        kicker="Klarer, lokaler Datenschutz"
        title="Datenschutz"
      >
        <p className="mt-2 text-sm text-muted-foreground">
          Zuletzt aktualisiert: {updated}
        </p>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <SectionBox title="Daten auf deinem Gerät">
          Fortschritt, Einstellungen, Antworten, Fehlerhistorie,
          Wiederholungsstatus und lokal aufgenommene Audiodateien werden im
          Browser-Speicher oder in IndexedDB gespeichert. Das Löschen von App-
          oder Website-Daten kann diese Inhalte entfernen.
        </SectionBox>

        <SectionBox title="Freiwillige Synchronisierung">
          Nach dem Verbinden verschlüsselt die App Lernfortschritt,
          Einstufungsantworten, Lernziele und Textentwürfe auf dem Gerät. Die
          verschlüsselte Kopie bleibt im privaten Vercel-Blob-Speicher, bis du
          sie in der Synchronisierung löschst. Aufnahmen, persönliche
          API-Schlüssel und der Verbindungscode bleiben auf dem Gerät. Wer den
          Code kennt, kann die Kopie lesen, ändern und löschen. Bewahre ihn
          sicher auf. Eine Wiederherstellung über ein Konto ist unmöglich.
          Trennen, Einspielen einer Sicherung oder Löschen lokaler Daten trennt
          nur dieses Gerät.
        </SectionBox>
        <SectionBox title="Schreiben, Übersetzung und optionale Online-Prüfung">
          <p>
            Normale Schreibvorschläge entstehen auf deinem Gerät. Wenn du eine
            verfügbare Online-Prüfung anforderst, gehen dein Text und die
            Spracheinstellungen über die App an LanguageTool. Für eine
            Online-Übersetzung werden der ausgewählte Text und das Sprachenpaar
            über den Übersetzungsdienst an DeepL übermittelt.
          </p>
          <p className="mt-3">
            Wenn du einen persönlichen OpenAI-API-Schlüssel verbindest, erhält
            der App-Server ihn für eine Sitzung von bis zu einer Stunde. Der
            Browser hält ein verschlüsseltes Cookie und einen getrennten
            Nachweis im Tab. Nach Bestätigung einer KI-Prüfung gehen die
            betreffende Antwort und der Aufgabenkontext mit deinem Schlüssel an
            OpenAI. Dabei können Kosten entstehen. Trenne die Verbindung danach
            in den Einstellungen.
          </p>
          <p className="mt-3" lang="fa" dir="rtl">
            پیشنهادهای عادی روی دستگاه ساخته می‌شوند. در بررسی آنلاین یا ترجمه،
            متن مربوط به LanguageTool یا DeepL می‌رسد. اتصال کلید شخصی، آن را
            برای نشست موقت به سرور برنامه می‌دهد. با تأیید بررسی، پاسخ و اطلاعات
            درس به OpenAI فرستاده می‌شود و ممکن است هزینه داشته باشد.
          </p>
        </SectionBox>

        <SectionBox title="Kommentare zu einer geprüften Antwort">
          Wenn der optionale Dienst verfügbar ist, kannst du unter einer
          geprüften schriftlichen Antwort einen Kommentar senden, etwa dass du
          deine Antwort für richtig hältst. Erst nachdem du die Vorschau jedes
          Mal bestätigst, sendet die App genau diese Vorschau: Aufgabe,
          gespeicherte Antworten, deine Antwort, die Prüfung der App, den
          gewählten Grund und deinen Kommentar. Name, Profil, andere Antworten,
          Aufnahmen und Verlauf werden nicht gesendet. Der Kommentar wird als
          Issue in einem privaten GitHub-Repository (GitHub, USA) gespeichert,
          das nur die Verantwortlichen der App lesen, und dient zur Prüfung von
          Antworten und zur Verbesserung der Aufgaben. Ein Kommentar ändert dein
          Ergebnis nie von selbst; wird deine Antwort als richtig angenommen
          oder eine falsche Form erklärt, kann diese Form ohne Bezug zu dir Teil
          der Aufgabe werden. Dein Browser speichert eine Quittung unter „Meine
          Kommentare“; dort kannst du den Status und die Antwort lesen oder den
          Kommentar zurückziehen. Dabei werden dein Text und die Antwort
          gelöscht; nur ein geschlossener Eintrag mit der Aufgabennummer und dem
          gewählten Grund bleibt.
        </SectionBox>

        <SectionBox title="Mikrofon und Sprache">
          Mikrofonzugriff wird nur angefragt, wenn du Aufnahme oder
          Spracherkennung aktiv startest. Gespeicherte Aufnahmen bleiben lokal.
          Bei der lokalen Transkription werden Modelle auf dein Gerät geladen.
          Wenn du die separate Browser-Spracherkennung einschaltest, kann dein
          Browser Ton an seinen Anbieter senden. Aufnahme und manuelles
          Schreiben funktionieren auch ohne diese Option. Ein Transkript ist
          keine Aussprachebewertung.
        </SectionBox>

        <SectionBox title="Tracking und Werbung">
          Diese Version enthält keine Lernkonten, kein Werbe-SDK, keinen Verkauf
          personenbezogener Daten und kein Cross-App-Tracking.
        </SectionBox>

        <SectionBox title="Deine Kontrolle">
          In den Einstellungen findest du Export, Import und Reset. Du kannst
          Mikrofonzugriff verweigern, offline lernen und lokale Daten direkt in
          der App oder in den Geräteeinstellungen entfernen.
        </SectionBox>

        <SectionBox
          footer={
            <Link
              className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
              href={contact ? "/support#contact" : "/support#local-report"}
            >
              {contact
                ? "Kontakt aufnehmen →"
                : "Installations- und Supporthilfe öffnen · Bericht speichern →"}
            </Link>
          }
          title="Fragen und Support"
        >
          <p>
            Bei aktiviertem privatem Support kannst du eine Nachricht oder einen
            Screenshot (oder beides), Kategorie, Version und eigenen Seitenpfad
            ausdrücklich senden. Der Bericht und die Antwort werden im privaten
            Vercel-Blob-Postfach der App gespeichert; nur das Besitzerkonto kann
            sie prüfen. Kein Lernprofil, andere Antworten oder Aufnahmen werden
            angehängt. Eine geheime Quittung, der Status und ein mit einem
            Browser-Zufallswert gesalzener Fingerabdruck bleiben im Browser, um
            doppelte Meldungen zu verhindern. Der Fingerabdruck enthält nicht
            den Originaltext oder das Bild; Seitenpfad und Version bleiben für
            eine Wiederholung erhalten. Unter Meine Berichte und Antworten
            kannst du den Status prüfen, den Bericht zurückziehen und
            zurückgezogene Quittungen ausdrücklich entfernen, ohne aktive
            Quittungen zu löschen. Beim Rückzug oder Löschen durch den Besitzer
            wird der aktive Bericht entfernt. Der optionale
            Benachrichtigungsdienst erhält nur Vorgangsnummer, Kategorie, Zeit
            und Status. Hosting- und Sicherheitsprotokolle können separat
            verarbeitet werden. Keine sensiblen Angaben senden.
          </p>
          Weil diese Version keine serverseitigen Lernkonten erstellt, werden
          lokale Lerndaten direkt auf deinem Gerät verwaltet.
          {contact
            ? ` Für Fragen oder Feedback schreibe an ${contact}. Feedback erreicht uns als gewöhnliche E-Mail mit deiner Adresse und Nachricht; es wird nur zum Antworten und zur Verbesserung der Apps genutzt und auf Wunsch gelöscht.`
            : " Unter Hilfe kannst du ausgewählten Text oder optionalen Screenshot, Kategorie, App und Version lokal speichern. Dabei wird nichts gesendet. Lösche die Datei bei Bedarf separat aus deinen Downloads."}
        </SectionBox>
      </div>
    </div>
  );
}
