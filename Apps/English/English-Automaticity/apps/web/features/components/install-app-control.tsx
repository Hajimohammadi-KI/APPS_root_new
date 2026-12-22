"use client";
import { DeviceGuide } from "@/components/device-guide";
import { launchedAsApp as isStandalone } from "@/components/device-platform";

import * as React from "react";
import {
  CheckCircle2,
  CircleHelp,
  Download,
  FolderCheck,
  FolderOpen,
  HardDrive,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  chooseBackupDirectory,
  getBackupDirectory,
  supportsBackupDirectoryPicker,
} from "@/lib/backup-directory";

export { isStandalone };
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export function InstallAppControl() {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);
  const titleId = React.useId();
  const folderId = React.useId();
  const [backupFolder, setBackupFolder] = React.useState<string | null>(null);
  const [folderPickerSupported, setFolderPickerSupported] =
    React.useState(false);
  const [choosingFolder, setChoosingFolder] = React.useState(false);
  const [status, setStatus] = React.useState(
    "Choose a backup folder if you want to keep exported copies.",
  );

  React.useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const updateInstalledState = () => setInstalled(isStandalone());
    const handlePrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setStatus("English Automaticity is installed and ready to launch.");
    };

    setFolderPickerSupported(supportsBackupDirectoryPicker());
    updateInstalledState();
    getBackupDirectory()
      .then((handle) => setBackupFolder(handle?.name ?? null))
      .catch(() => undefined);
    displayMode.addEventListener("change", updateInstalledState);
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      displayMode.removeEventListener("change", updateInstalledState);
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const openGuide = () => {
    if (installed) {
      setStatus("English Automaticity is already installed on this device.");
    } else if (installPrompt) {
      setStatus("Select Install on this device when you’re ready.");
    } else {
      setStatus("Follow the steps for your device.");
    }
    dialogRef.current?.showModal();
  };

  const selectBackupFolder = async () => {
    setChoosingFolder(true);
    try {
      const handle = await chooseBackupDirectory();
      setBackupFolder(handle.name);
      setStatus(`"${handle.name}" will be used for exported progress backups.`);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus(
          "No folder selected. Your progress remains safely stored in the app.",
        );
      } else {
        setStatus(
          error instanceof Error
            ? error.message
            : "Could not choose the backup folder.",
        );
      }
    } finally {
      setChoosingFolder(false);
    }
  };

  const install = async () => {
    if (!installPrompt) {
      openGuide();
      return;
    }
    setStatus("Opening the browser's secure install dialog...");
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setStatus(
        "Installation accepted. Follow the browser’s instructions to finish.",
      );
    } else {
      setStatus("Installation canceled. You can reopen the guide anytime.");
    }
    setInstallPrompt(null);
  };

  return (
    <>
      <div className="install-app-controls">
        <Button
          aria-label={
            installed
              ? "English Automaticity is installed"
              : "Install English Automaticity"
          }
          className="install-app-button"
          disabled={installed}
          onClick={openGuide}
          size="sm"
          variant={installed ? "outline" : "default"}
        >
          {installed ? (
            <CheckCircle2 aria-hidden className="size-4" />
          ) : (
            <Download aria-hidden className="size-4" />
          )}
          <span>{installed ? "Installed" : "Install app"}</span>
        </Button>
        <Button
          aria-label="Open installation guide"
          className="install-guide-button"
          onClick={openGuide}
          size="icon"
          title="Installation guide for Mac, iPad, iPhone, Android and Windows"
          variant="ghost"
        >
          <CircleHelp aria-hidden className="size-4" />
        </Button>
      </div>

      <dialog
        aria-labelledby={titleId}
        className="install-dialog"
        ref={dialogRef}
      >
        <div className="install-dialog-panel">
          <header className="install-dialog-header">
            <div>
              <Badge variant="success">Offline-capable PWA</Badge>
              <h2 id={titleId}>Install English Automaticity</h2>
              <p>Follow the steps for your browser.</p>
            </div>
            <form method="dialog">
              <Button
                aria-label="Close installation guide"
                size="icon"
                variant="ghost"
              >
                <X aria-hidden className="size-5" />
              </Button>
            </form>
          </header>

          <DeviceGuide
            language="en"
            onOpenBackup={() => dialogRef.current?.close()}
          />
          {folderPickerSupported ? (
            <section aria-labelledby={folderId} className="install-setup-card">
              <div className="install-setup-heading">
                <span className="install-platform-icon">
                  <HardDrive aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 id={folderId}>Choose a backup folder (optional)</h3>
                  <p>
                    Lessons and progress stay in private app storage. The chosen
                    folder contains your readable exports.
                  </p>
                </div>
              </div>
              <div className="install-folder-action">
                <div className="install-folder-status">
                  {backupFolder ? (
                    <FolderCheck aria-hidden className="size-5" />
                  ) : (
                    <FolderOpen aria-hidden className="size-5" />
                  )}
                  <span>
                    <strong>
                      {backupFolder
                        ? "Backup folder selected"
                        : "No folder selected yet"}
                    </strong>
                    <small>
                      {backupFolder ?? "You can change it later in Settings."}
                    </small>
                  </span>
                </div>
                <Button
                  disabled={choosingFolder}
                  onClick={selectBackupFolder}
                  variant="secondary"
                >
                  <FolderOpen aria-hidden className="size-4" />
                  {choosingFolder
                    ? "Opening folders..."
                    : backupFolder
                      ? "Change folder"
                      : "Choose folder"}
                </Button>
              </div>
              <p className="install-location-note">
                The operating system chooses the install location. A website
                cannot change this system path.
              </p>
            </section>
          ) : null}

          <div className="install-dialog-footer">
            <div aria-live="polite" role="status">
              {status}
            </div>
            {installPrompt && !installed ? (
              <Button onClick={install}>
                <Download aria-hidden className="size-4" />
                Install on this device
              </Button>
            ) : installed ? (
              <Badge variant="success">
                <CheckCircle2 aria-hidden className="size-4" />
                Installed
              </Badge>
            ) : (
              <span className="install-browser-hint">
                You can also use this app in your browser.
              </span>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
