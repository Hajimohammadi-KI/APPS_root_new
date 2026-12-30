"use client";
import { ProgressSync } from "@/components/progress-sync";
import { PersonalKey } from "@/features/settings/personal-key";
import { personalAI } from "@automaticity/learning-core/personal-ai";
import { LearningSupport } from "@/components/learning-support";

import * as React from "react";
import {
  captureCompleteBackup,
  validateCompleteBackup,
  restoreCompleteBackup,
} from "@automaticity/learning-core/automaticity";
import Link from "next/link";
import {
  Download,
  Eye,
  House,
  MonitorDown,
  PenLine,
  ShieldCheck,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import {
  buildPrivacySafeMeasurementExport,
  captureMeasurementBaseline,
  deleteLocalMeasurementData,
  enforceMeasurementRetention,
  grantMeasurementConsent,
  normalizeDailySessionMinutes,
  parseLearningDataExport,
  readLearningEvidenceLedger,
  readMeasurementBaseline,
  readMeasurementConsent,
  revokeMeasurementConsent,
  validatePrivacySafeMeasurementExport,
  type MeasurementBaseline,
  type MeasurementConsent,
} from "@automaticity/learning-core";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  STORAGE_RECOVERY_NAMESPACE,
  useAppStore,
  type Settings,
} from "@/features/store/app-store";
import {
  backupReminder,
  persistentStorageStatus,
  recordBackup,
  requestPersistentStorage,
  type PersistenceStatus,
} from "@/lib/storage-persistence";
import {
  BACKUP_FILE_NAME,
  chooseBackupDirectory,
  downloadBackup,
  getBackupDirectory,
  supportsBackupDirectoryPicker,
  writeBackupToDirectory,
} from "@/lib/backup-directory";
import { ContentReviewLinkCard } from "@/features/settings/content-review-link-card";
import { DeleteAllDataCard } from "@/features/settings/delete-all-data-card";
import { ImplementationIntentionsCard } from "@/features/settings/implementation-intentions-card";
import { MeasurementPrivacyControls } from "@/features/settings/measurement-privacy-controls";
import { LearnerOnly, StaffOnly } from "@/components/staff-access";
import {
  InstallAppControl,
  isStandalone,
} from "@/features/components/install-app-control";

const TEXT_SCALE_OPTIONS: Array<{
  value: Settings["textScale"];
  label: string;
  hint: string;
}> = [
  { value: 100, label: "100%", hint: "Default text size" },
  { value: 112, label: "112%", hint: "Larger, easier-to-track text" },
  { value: 125, label: "125%", hint: "Largest text for maximum ease" },
];

const MEASUREMENT_APP_VERSION = "27.3.13";
const MEASUREMENT_FILE_NAME = "automaticity-measurement-en.json";

export function SettingsScreen() {
  const { state, mutate, setOnlineFeedback } = useAppStore();
  const { settings } = state;
  const [installed, setInstalled] = React.useState(false);
  const [awaitingFile, setAwaitingFile] = React.useState(false);
  const [exportStatus, setExportStatus] = React.useState("");
  const [importStatus, setImportStatus] = React.useState("");
  const [exporting, setExporting] = React.useState(false);
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const [folderPickerSupported, setFolderPickerSupported] =
    React.useState(false);
  const [measurementConsent, setMeasurementConsent] =
    React.useState<MeasurementConsent | null>(null);
  const [measurementBaseline, setMeasurementBaseline] =
    React.useState<MeasurementBaseline | null>(null);
  const [measurementStatus, setMeasurementStatus] = React.useState("");
  const [persistence, setPersistence] =
    React.useState<PersistenceStatus | null>(null);
  const [reminder, setReminder] = React.useState<ReturnType<
    typeof backupReminder
  > | null>(null);

  React.useEffect(() => {
    setInstalled(isStandalone());
    // This browser-only capability must be detected after hydration.
    setFolderPickerSupported(supportsBackupDirectoryPicker());
    enforceMeasurementRetention(window.localStorage, new Date().toISOString());
    setMeasurementConsent(readMeasurementConsent(window.localStorage));
    setMeasurementBaseline(readMeasurementBaseline(window.localStorage));
    setReminder(
      backupReminder(
        window.localStorage,
        STORAGE_RECOVERY_NAMESPACE,
        new Date(),
      ),
    );
    void persistentStorageStatus().then(setPersistence);
  }, []);

  // Hydration inserts local settings above the export controls on narrow screens.
  const backupReady = reminder !== null;
  React.useEffect(() => {
    if (!backupReady || window.location.hash !== "#backup") return;
    const frame = window.requestAnimationFrame(() => {
      const button = document.getElementById("backup");
      if (
        !button ||
        (document.activeElement !== document.body &&
          document.activeElement !== button)
      )
        return;
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [backupReady]);

  function noteBackup() {
    const now = new Date();
    recordBackup(
      window.localStorage,
      STORAGE_RECOVERY_NAMESPACE,
      now.toISOString(),
    );
    setReminder(
      backupReminder(window.localStorage, STORAGE_RECOVERY_NAMESPACE, now),
    );
  }

  async function keepStorage() {
    setPersistence(await requestPersistentStorage());
  }

  function updateMeasurementConsent(checked: boolean) {
    const now = new Date().toISOString();
    if (!checked) {
      const revoked = revokeMeasurementConsent(window.localStorage, now);
      setMeasurementConsent(revoked);
      setMeasurementStatus(
        "Participation stopped. Your learning progress is unchanged.",
      );
      return;
    }

    const participantId =
      measurementConsent?.participantId ?? `participant-${crypto.randomUUID()}`;
    const consent = grantMeasurementConsent(window.localStorage, {
      id: `consent-${crypto.randomUUID()}`,
      participantId,
      grantedAt: now,
    });
    const baselineResult = captureMeasurementBaseline(window.localStorage, {
      id: `baseline-${crypto.randomUUID()}`,
      capturedAt: now,
      language: "en",
      appVersion: MEASUREMENT_APP_VERSION,
      sessionMinutes: normalizeDailySessionMinutes(settings.dailyStudyMinutes),
      interventionFlags: {
        experimentalScheduling: false,
        aiIntervention: false,
      },
      ledger: readLearningEvidenceLedger(window.localStorage),
    });
    setMeasurementConsent(consent);
    if (baselineResult.status === "captured") {
      setMeasurementBaseline(baselineResult.baseline);
      setMeasurementStatus(
        baselineResult.reused
          ? "Consent granted. Your existing pre-intervention baseline remains active."
          : "Consent granted and a pre-intervention baseline was captured locally.",
      );
    } else {
      setMeasurementStatus(
        "Consent was saved, but the baseline could not be captured before an intervention.",
      );
    }
  }

  function exportMeasurementData() {
    const result = buildPrivacySafeMeasurementExport({
      language: "en",
      appVersion: MEASUREMENT_APP_VERSION,
      exportedAt: new Date().toISOString(),
      storage: window.localStorage,
      ledger: readLearningEvidenceLedger(window.localStorage),
    });
    if (result.status !== "ready") {
      setMeasurementStatus(
        result.reason === "consent-required"
          ? "Opt in before creating a measurement export."
          : "Capture a baseline before creating a measurement export.",
      );
      return;
    }
    const quality = validatePrivacySafeMeasurementExport(
      result.data,
      new Date().toISOString(),
    );
    if (quality.status === "failed") {
      setMeasurementStatus(
        "Export stopped because the privacy or data-quality checks failed.",
      );
      return;
    }
    downloadJson(MEASUREMENT_FILE_NAME, result.data);
    setMeasurementStatus(
      quality.status === "insufficient-data"
        ? "Privacy-safe export downloaded. Learning outcomes are N/A because the sample is still empty."
        : `Privacy-safe export downloaded with ${quality.sampleSize} learning outcome(s).`,
    );
  }

  function deleteMeasurementData() {
    if (
      !window.confirm(
        "Delete your optional research consent and data? Your learning progress and private backups will remain.",
      )
    ) {
      return;
    }
    deleteLocalMeasurementData(window.localStorage);
    setMeasurementConsent(null);
    setMeasurementBaseline(null);
    setMeasurementStatus(
      "Optional research data deleted. Your learning progress is unchanged.",
    );
  }

  async function exportData(
    forDeletion = false,
  ): Promise<"failed" | "requested" | "saved"> {
    setAwaitingFile(false);
    setExporting(true);
    setExportStatus("");
    let contents: string | null = null;
    try {
      const backup = await captureCompleteBackup(
        { storage: localStorage, indexedDB },
        "en",
        new Date().toISOString(),
        [["grammar-automaticity:v27", JSON.stringify(state)]],
      );
      contents = JSON.stringify(backup, null, 2);
      const directory = supportsBackupDirectoryPicker()
        ? await getBackupDirectory()
        : null;
      if (directory) {
        await writeBackupToDirectory(directory, contents);
        setExportStatus(`Complete backup saved to "${directory.name}".`);
      } else {
        downloadBackup(contents);
        setExportStatus(
          `Download requested. Check Downloads or Files for "${BACKUP_FILE_NAME}".`,
        );
        setAwaitingFile(!forDeletion);
        return "requested";
      }
      noteBackup();
      return "saved";
    } catch (error) {
      if (
        contents !== null &&
        error instanceof DOMException &&
        ["AbortError", "SecurityError"].includes(error.name)
      ) {
        downloadBackup(contents);
        setExportStatus(
          "Folder access was unavailable. Check Downloads or Files for your backup.",
        );
        setAwaitingFile(!forDeletion);
        return "requested";
      }
      setExportStatus(
        error instanceof Error ? error.message : "Backup export failed.",
      );
      return "failed";
    } finally {
      setExporting(false);
    }
  }

  function confirmBackup() {
    setAwaitingFile(false);
    noteBackup();
    setExportStatus("You confirmed that the backup was saved.");
  }

  async function selectFolderAndExport() {
    try {
      await chooseBackupDirectory();
    } catch (error) {
      setExportStatus(
        error instanceof DOMException && error.name === "AbortError"
          ? "Folder selection cancelled. No backup was written."
          : "Could not select the folder. No backup was written.",
      );
      return;
    }
    await exportData();
  }

  async function importData(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget,
      file = input.files?.[0];
    if (!file) return;
    setImportStatus("");
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const legacy = parseLearningDataExport<typeof state>(parsed, "en");
      const persistence = { storage: localStorage, indexedDB };
      const backup = legacy
        ? await captureCompleteBackup(persistence, "en", legacy.exportedAt, [
            ["grammar-automaticity:v27", JSON.stringify(legacy.learnerState)],
            [
              "automaticity:learning-evidence:v1",
              JSON.stringify(legacy.learningEvidence),
            ],
          ])
        : await validateCompleteBackup(parsed, "en");
      const message =
        "Close other app tabs before restoring. Replace local learning data with this backup? A recovery copy protects against interruption. The file stays on this device.";
      const legacyNote = legacy
        ? " This older backup contains no recordings. Existing recordings on this device will be kept."
        : "";
      if (!window.confirm(message + legacyNote)) {
        setImportStatus("Restore cancelled. Your current data was kept.");
        return;
      }
      await restoreCompleteBackup(persistence, backup, "en");
      window.location.reload();
    } catch (error) {
      setImportStatus(
        error instanceof Error
          ? error.message
          : "Restore failed. Reopen the app to recover an interrupted restore.",
      );
    } finally {
      input.value = "";
    }
  }

  return (
    <main className="page-stack settings-screen">
      <PageHeading
        actions={
          <Button asChild variant="outline">
            <Link href="/">
              <House aria-hidden className="size-4" />
              Back to Home
            </Link>
          </Button>
        }
        className="settings-heading"
        description="Reading, focus, grammar-accuracy, and local backup preferences. Changes apply immediately and stay on this device."
        title="Settings"
      />

      <a href="#backup" className="learner-backup-link">
        <Download aria-hidden="true" />
        <span>
          <strong>Back up your progress</strong>
          <small>Go to export and restore options</small>
        </span>
      </a>
      <PersonalKey
        allowOnline={settings.onlineFeedback}
        onConsent={setOnlineFeedback}
      />
      <LearningSupport language="en" />
      <Card>
        <CardHeader>
          <CardTitle>
            <Eye aria-hidden className="mr-2 inline size-5" />
            Reading &amp; focus
          </CardTitle>
          <CardDescription>
            ADHD- and dyslexia-friendly support that any learner can adjust.
          </CardDescription>
        </CardHeader>
        <CardContent className="settings-section">
          <fieldset className="settings-row">
            <legend>Reading style</legend>
            <div className="settings-choice-group">
              {(["standard", "dyslexia"] as const).map((profile) => (
                <label className="settings-choice" key={profile}>
                  <input
                    checked={settings.readingProfile === profile}
                    name="reading-profile"
                    onChange={() =>
                      mutate((draft) => {
                        draft.settings.readingProfile = profile;
                      })
                    }
                    type="radio"
                  />
                  <span>
                    <strong>
                      {profile === "standard"
                        ? "Standard reading"
                        : "Dyslexia-friendly reading"}
                    </strong>
                    <small>
                      {profile === "standard"
                        ? "The regular font and spacing."
                        : "Wider spacing and taller lines."}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings-row">
            <legend>Text size</legend>
            <div className="settings-choice-group">
              {TEXT_SCALE_OPTIONS.map((option) => (
                <label className="settings-choice" key={option.value}>
                  <input
                    checked={settings.textScale === option.value}
                    name="text-scale"
                    onChange={() =>
                      mutate((draft) => {
                        draft.settings.textScale = option.value;
                      })
                    }
                    type="radio"
                  />
                  <span>
                    <strong>{option.label}</strong>
                    <small>{option.hint}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="settings-row">
            <span>Motion &amp; visual intensity</span>
            <label className="settings-toggle">
              <input
                checked={settings.lowStimulation}
                onChange={(event) =>
                  mutate((draft) => {
                    draft.settings.lowStimulation = event.target.checked;
                  })
                }
                type="checkbox"
              />
              <span>
                <strong>Reduce motion and visual intensity</strong>
                <small>Reduces animation, decoration, and shadows.</small>
              </span>
            </label>
          </div>
        </CardContent>
      </Card>

      <ImplementationIntentionsCard />

      <StaffOnly>
        <Card>
          <CardHeader>
            <CardTitle>
              <ShieldCheck aria-hidden className="mr-2 inline size-5" />
              Optional effectiveness measurement
            </CardTitle>
            <CardDescription>
              If you want to help check whether this app improves your speaking
              and writing, you can download an anonymous summary of your
              practice. Nothing is sent automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="settings-section">
            <div className="settings-row">
              <span>Your consent</span>
              <label className="settings-toggle">
                <input
                  checked={measurementConsent?.status === "granted"}
                  onChange={(event) =>
                    updateMeasurementConsent(event.target.checked)
                  }
                  type="checkbox"
                />
                <span>
                  <strong>
                    I consent to optional effectiveness measurement
                  </strong>
                  <small>
                    The summary contains only numbers: a random ID for this
                    device, dates and times, app versions, scores, which checks
                    were passed, and whether a person reviewed an answer. It
                    never contains your written answers, transcripts,
                    recordings, email address or device identity.
                  </small>
                </span>
              </label>
            </div>
            <div className="settings-row">
              <span>What happens to it</span>
              <div className="settings-measurement-summary">
                <p>
                  The summary stays on this device for up to 365 days and leaves
                  it only when you download the file. If you withdraw consent,
                  no further file can be exported.
                </p>
                <p>
                  Starting point:{" "}
                  {measurementBaseline ? "recorded" : "not recorded yet"}. This
                  app collects no usage statistics in the background.
                </p>
              </div>
            </div>
            <div className="settings-export-actions">
              <Button
                disabled={
                  measurementConsent?.status !== "granted" ||
                  !measurementBaseline
                }
                onClick={exportMeasurementData}
              >
                <Download aria-hidden className="size-4" />
                Download privacy-safe measurement
              </Button>
              <Button
                disabled={!measurementConsent && !measurementBaseline}
                onClick={deleteMeasurementData}
                variant="outline"
              >
                <Trash2 aria-hidden className="size-4" />
                Delete measurement data
              </Button>
            </div>
            {measurementStatus ? (
              <p
                aria-live="polite"
                className="settings-export-status"
                role="status"
              >
                {measurementStatus}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </StaffOnly>
      <LearnerOnly>
        {measurementConsent || measurementBaseline || measurementStatus ? (
          <MeasurementPrivacyControls
            hasData={!!measurementConsent || !!measurementBaseline}
            consented={measurementConsent?.status === "granted"}
            status={measurementStatus}
            onWithdraw={() => updateMeasurementConsent(false)}
            onDelete={deleteMeasurementData}
          />
        ) : null}
      </LearnerOnly>

      <Card>
        <CardHeader>
          <CardTitle>
            <PenLine aria-hidden className="mr-2 inline size-5" />
            Grammar accuracy
          </CardTitle>
          <CardDescription>
            Choose whether spelling is included in your grammar progress.
          </CardDescription>
        </CardHeader>
        <CardContent className="settings-section">
          <div className="settings-row">
            <span>Spelling and mastery</span>
            <label className="settings-toggle">
              <input
                checked={settings.spellingAffectsMastery}
                onChange={(event) =>
                  mutate((draft) => {
                    draft.settings.spellingAffectsMastery =
                      event.target.checked;
                  })
                }
                type="checkbox"
              />
              <span>
                <strong>Require correct spelling for grammar mastery</strong>
                <small>
                  Off by default; enable it only for a spelling goal.
                </small>
              </span>
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <Wand2 aria-hidden className="mr-2 inline size-5" />
            Online grammar check
          </CardTitle>
          <CardDescription>
            Local checks work offline. OpenAI also requires your personal key
            and a separate confirmation per request.
          </CardDescription>
        </CardHeader>
        <CardContent className="settings-section">
          <div className="settings-row">
            <span>Online feedback</span>
            <label className="settings-toggle">
              <input
                checked={settings.onlineFeedback}
                onChange={(event) => {
                  if (!event.target.checked) void personalAI.disconnect();
                  setOnlineFeedback(event.target.checked);
                }}
                type="checkbox"
              />
              <span>
                <strong>Allow online feedback when I request a check</strong>
                <small>
                  Only when you start an online check, the text you submit is
                  sent to OpenAI with your own key or to LanguageTool
                  (languagetool.org). This setting does not send recordings or
                  start a check automatically. A saved choice to turn it off is
                  kept.
                </small>
              </span>
            </label>
          </div>
          <fieldset className="settings-row">
            <legend>English spelling</legend>
            <div className="settings-choice-group">
              {(["en-US", "en-GB"] as const).map((variant) => (
                <label className="settings-choice" key={variant}>
                  <input
                    checked={settings.englishVariant === variant}
                    name="english-variant"
                    onChange={() =>
                      mutate((draft) => {
                        draft.settings.englishVariant = variant;
                      })
                    }
                    type="radio"
                  />
                  <span>
                    <strong>
                      {variant === "en-US"
                        ? "American English"
                        : "British English"}
                    </strong>
                    <small>
                      {variant === "en-US"
                        ? "color, center, on the weekend"
                        : "colour, centre, at the weekend"}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="settings-row">
            <span>Recordings</span>
            <label className="settings-toggle">
              <input
                checked={settings.saveAudio}
                onChange={(event) =>
                  mutate((draft) => {
                    draft.settings.saveAudio = event.target.checked;
                  })
                }
                type="checkbox"
              />
              <span>
                <strong>Save my recordings</strong>
                <small>
                  Off by default. When on, your voice recordings stay only in
                  this browser; transcripts and feedback are saved either way.
                </small>
              </span>
            </label>
          </div>
        </CardContent>
      </Card>

      <ProgressSync language="en" />
      {!installed && (
        <Card>
          <CardHeader>
            <CardTitle>
              <MonitorDown aria-hidden className="mr-2 inline size-5" />
              Install on your device
            </CardTitle>
            <CardDescription>
              Open the guide for Mac, iPad, iPhone, Android or Windows to add
              the app to your desktop or home screen.
            </CardDescription>
          </CardHeader>
          <CardContent className="settings-installation">
            <InstallAppControl />
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>
            <Download aria-hidden className="mr-2 inline size-5" />
            Back up your progress
          </CardTitle>
          <CardDescription>
            Keep a private copy of your progress and move it back to this app
            when you need it.
          </CardDescription>
        </CardHeader>
        <CardContent className="settings-section">
          <div className="settings-backup-guide">
            <article>
              <strong>1. Export a copy</strong>
              <span>
                Downloads your saved progress, answers, and evidence as one JSON
                backup file.
              </span>
            </article>
            <article>
              <strong>2. Keep it local</strong>
              <span>
                The file stays in the folder you choose on your device. This app
                does not upload it to a cloud service.
              </span>
            </article>
            <article>
              <strong>3. Import to restore</strong>
              <span>
                Choose that file later. You can review a confirmation before it
                replaces progress on this device.
              </span>
            </article>
          </div>
          <div className="settings-export-actions">
            <Button
              id="backup"
              disabled={exporting}
              onClick={() => void exportData()}
            >
              <Download aria-hidden className="size-4" />
              {exporting ? "Exporting..." : "Export data"}
            </Button>
            {folderPickerSupported ? (
              <Button
                disabled={exporting}
                onClick={() => void selectFolderAndExport()}
                variant="outline"
              >
                Choose backup folder
              </Button>
            ) : null}
            <Button
              onClick={() => importInputRef.current?.click()}
              variant="outline"
            >
              <Upload aria-hidden className="size-4" />
              Import a backup
            </Button>
            <input
              accept="application/json,.json"
              aria-label="Choose an English Automaticity backup file"
              hidden
              onChange={(event) => void importData(event)}
              ref={importInputRef}
              type="file"
            />
          </div>
          <p className="settings-export-status" role="status">
            {reminder?.lastBackupAt
              ? `Last backup: ${new Date(reminder.lastBackupAt).toLocaleDateString()}.`
              : "No saved backup confirmed in this browser yet."}
            {reminder?.overdue
              ? " Export a fresh backup; progress lives only on this device."
              : ""}
          </p>
          <p className="settings-export-status" role="status">
            {persistence === null
              ? "Checking whether this browser keeps progress safe from automatic cleanup..."
              : !persistence.supported
                ? "This browser cannot promise to keep local progress; export backups regularly."
                : persistence.persisted
                  ? "Storage is marked persistent: the browser will not clear progress to free space."
                  : "Storage is not yet persistent, so the browser may clear progress when space runs low."}
            {persistence?.supported && !persistence.persisted ? (
              <Button
                className="ml-2"
                onClick={() => void keepStorage()}
                size="sm"
                variant="outline"
              >
                Keep progress on this device
              </Button>
            ) : null}
          </p>
          {awaitingFile ? (
            <Button
              type="button"
              variant="outline"
              data-confirm-backup=""
              onClick={confirmBackup}
            >
              I saved the JSON file
            </Button>
          ) : null}
          {exportStatus ? (
            <p
              aria-live="polite"
              className="settings-export-status"
              role="status"
            >
              {exportStatus}
            </p>
          ) : null}
          {importStatus ? (
            <p
              aria-live="polite"
              className="settings-export-status"
              role="status"
            >
              {importStatus}
            </p>
          ) : null}
        </CardContent>
      </Card>
      <StaffOnly>
        <ContentReviewLinkCard />
      </StaffOnly>
      <DeleteAllDataCard
        onExport={() => exportData(true)}
        onConfirm={confirmBackup}
      />
    </main>
  );
}

function downloadJson(fileName: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
