import type { Metadata } from "next";
import Link from "next/link";
import { feedbackAddress } from "@automaticity/learning-core/feedback";

export const metadata: Metadata = {
  description:
    "How English Automaticity stores learning progress and processes optional online evaluation.",
  title: "Privacy | English Automaticity",
};

const updated = "December 19, 2026";

export default function PrivacyPage() {
  const contact = feedbackAddress();
  return (
    <main className="legal-page">
      <div className="legal-shell">
        <Link className="legal-back" href="/">
          ← Back to learning app
        </Link>

        <header className="legal-hero">
          <span className="legal-kicker">Clear, local-first data handling</span>
          <h1>Privacy</h1>
          <p>
            English Automaticity is designed so the full learning catalog and
            most learning data stay on your device.
          </p>
          <span>Last updated: {updated}</span>
        </header>

        <div className="legal-grid">
          <section className="legal-card">
            <h2>Data stored on your device</h2>
            <p>
              Progress, settings, responses, error history, review status, and
              locally recorded audio are stored in browser storage or IndexedDB.
              Removing the app or clearing website data may delete them.
            </p>
          </section>

          <section className="legal-card">
            <h2>Optional progress sync</h2>
            <p>
              After you connect devices, this app encrypts your progress,
              diagnostic answers, coach goals and text drafts locally and stores
              the encrypted copy in private Vercel Blob storage. Recordings,
              personal API keys and the pairing code stay on the device. Anyone
              with your code can read, replace or erase the copy. Keep it
              private. There is no account recovery. The copy stays until you
              delete it in Sync. Disconnecting, restoring a backup or clearing
              local data disconnects this device and leaves that copy intact.
            </p>
          </section>
          <section className="legal-card">
            <h2>Writing, translation and optional online checks</h2>
            <p>
              Ordinary writing suggestions run on this device. If you request an
              available online grammar check, your text and language settings go
              through the app to LanguageTool. An online translation sends the
              selected text and language pair through the translation service to
              DeepL.
            </p>
            <p>
              If you connect a personal OpenAI API key, the app server receives
              it for a temporary session of up to one hour. The browser holds an
              encrypted cookie and a separate tab credential. A confirmed AI
              review sends the relevant response and lesson context to OpenAI
              using that key and may incur charges. Disconnect in settings when
              finished.
            </p>
            <p lang="fa" dir="rtl">
              پیشنهادهای عادی روی دستگاه ساخته می‌شوند. در بررسی آنلاین یا
              ترجمه، متن مربوط به LanguageTool یا DeepL می‌رسد. اتصال کلید شخصی،
              آن را برای نشست موقت به سرور برنامه می‌دهد. با تأیید بررسی، پاسخ و
              اطلاعات درس به OpenAI فرستاده می‌شود و ممکن است هزینه داشته باشد.
            </p>
          </section>

          <section className="legal-card">
            <h2>Comments on a checked answer</h2>
            <p>
              When this optional service is available, under a checked written
              answer you can send a comment, for example that you think your
              answer is correct. Only after you confirm the preview each time,
              the app sends exactly that preview: the exercise, the stored
              answers, your answer, the app&apos;s check, your chosen reason and
              your comment. Your name, profile, other answers, recordings and
              history are not sent. The comment is stored as an issue in a
              private GitHub repository (GitHub, USA) that only the app owner
              can read, and is used to review answers and improve exercises. A
              comment never changes your result by itself; if the owner accepts
              your answer as correct or explains a wrong form, that form can
              become part of the exercise without any link to you. Your browser
              keeps a receipt under “My comments”, where you can check the
              status, read the owner&apos;s reply, or withdraw the comment.
              Withdrawing deletes your text and the owner&apos;s reply; only a
              closed entry with the exercise number and the reason you chose
              remains.
            </p>
          </section>

          <section className="legal-card">
            <h2>Microphone and speech features</h2>
            <p>
              Recording requires microphone permission. Saved recordings stay on
              your device. The speaking studio downloads models to draft a
              transcript and inspect sounds locally. Confirm or edit the words
              before using them for feedback. A transcript is not a
              pronunciation score.
            </p>
          </section>

          <section className="legal-card">
            <h2>Accounts, advertising, and tracking</h2>
            <p>
              This version includes no learning accounts, no ad SDK, no sale of
              personal data, and no cross-app tracking. The hosting platform may
              process standard technical request data required to provide and
              protect the service.
            </p>
          </section>

          <section className="legal-card">
            <h2>Your controls</h2>
            <p>
              Settings include export, import, and reset tools. You can deny
              microphone access, use offline learning content without recording,
              and remove local data in the app or your device's website/app
              settings.
            </p>
          </section>

          <section className="legal-card">
            <h2>Questions and deletion requests</h2>
            <p>When private support is enabled, you may explicitly send a message or screenshot (or both), category, version and same-site page path. Your report and any reply are stored in the app’s private Vercel Blob inbox; only the owner can review them. No learning profile, unrelated answers or recordings are attached. A secret tracking code, report status and a browser-salted fingerprint are stored in this browser to prevent duplicate submissions. The fingerprint is not the report text or image; the original page and release are retained for a retry. You can check replies or withdraw your report under My reports and replies, and explicitly remove withdrawn tracking codes without removing active ones. The active report is deleted on withdrawal or owner deletion. An optional notification service can read only report ID, category, time and status. Hosting request and security logs may be handled separately. Do not send sensitive information.</p>
            <p>
              Because this version does not create server-side learning
              accounts, local learning data is controlled from the device.
              {contact
                ? ` For questions or feedback, write to ${contact}. Feedback reaches us as an ordinary email with your address and message; it is used only to reply and to improve the apps, and is deleted on request.`
                : " You can download a local feedback report from Support: selected text and optional screenshot, category, app name and release. The local download sends nothing. Delete downloaded files separately."}
            </p>
            <Link href={contact ? "/support#contact" : "/support#local-report"}>
              {contact
                ? "Contact us →"
                : "Open installation and support guide · Download a report →"}
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}
