"use client";

import { useEffect, useState } from "react";
import { ChevronDown, MonitorSmartphone } from "lucide-react";
import {
  devicePlatform,
  launchedAsApp,
  type InstallPlatform,
} from "./device-platform";
import "./device-guide.css";

const names = {
  ipad: "iPad",
  iphone: "iPhone",
  mac: "Mac",
  android: "Android",
  windows: "Windows",
} as const;
const instructions = {
  en: {
    iphone: [
      "In Safari, tap Share. If hidden, open the page menu first.",
      "Choose Add to Home Screen. Turn on Open as Web App if shown, then tap Add.",
    ],
    ipad: [
      "In Safari, tap Share, then View More if needed.",
      "Choose Add to Home Screen. Turn on Open as Web App if shown, then tap Add.",
    ],
    mac: [
      "Open this page in Safari on macOS Sonoma 14 or later.",
      "Choose File → Add to Dock, then Add. On earlier versions, use the browser.",
    ],
    android: [
      "Open this page in Chrome and tap the ⋮ menu.",
      "Choose Install app or Add to Home screen, then Install if available.",
    ],
    windows: [
      "Open this page in Edge or Chrome.",
      "Use the install icon in the address bar if available and confirm.",
    ],
    other: ["Choose your device above or continue in this browser."],
    title: "Install or open on another device",
    device: "Choose a device",
    installed: "Already open as an app on this device.",
    online:
      "Open the app from its icon while online before practising offline.",
    qr: "Scan with your phone or tablet. Only the public app address is in this code.",
    transfer:
      "Use the private sync code on the home page to keep your progress up to date across devices. Without sync, each device keeps its own progress. A new app can also have separate data from Safari. Export a backup from the original app, then import it in the new one. Save a copy of any existing progress there first.",
    backup: "Open backup and import",
  },
  de: {
    iphone: [
      "In Safari auf „Teilen“ tippen. Bei Bedarf zuerst das Seitenmenü öffnen.",
      "„Zum Home-Bildschirm“ wählen. Falls angezeigt, „Als Web-App öffnen“ aktivieren. Auf „Hinzufügen“ tippen.",
    ],
    ipad: [
      "In Safari auf „Teilen“ und bei Bedarf auf „Mehr“ tippen.",
      "„Zum Home-Bildschirm“ wählen. Falls angezeigt, „Als Web-App öffnen“ aktivieren. Auf „Hinzufügen“ tippen.",
    ],
    mac: [
      "Diese Seite in Safari ab macOS Sonoma 14 öffnen.",
      "„Ablage → Zum Dock hinzufügen“ und dann „Hinzufügen“ wählen. Auf älteren Systemen im Browser üben.",
    ],
    android: [
      "Diese Seite in Chrome öffnen und auf das Menü ⋮ tippen.",
      "„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen und die Installation bestätigen, falls angeboten.",
    ],
    windows: [
      "Diese Seite in Edge oder Chrome öffnen.",
      "Falls angeboten, auf das Installationssymbol in der Adressleiste klicken und bestätigen.",
    ],
    other: ["Oben ein Gerät wählen oder im Browser weiterlernen."],
    title: "Installieren oder auf einem anderen Gerät öffnen",
    device: "Gerät auswählen",
    installed: "Auf diesem Gerät bereits als App geöffnet.",
    online:
      "Vor dem Offline-Üben die App einmal über das Symbol mit Internetzugang öffnen.",
    qr: "Mit dem Handy oder Tablet scannen. Der Code enthält nur die öffentliche App-Adresse.",
    transfer:
      "Mit dem privaten Code auf der Startseite kannst du deinen Fortschritt automatisch abgleichen. Ohne Synchronisierung speichert jedes Gerät den Fortschritt separat. Auch Safari und die App können getrennte Daten haben. Zuerst eine Sicherung im bisherigen Programm exportieren und dann in der neuen App importieren. Vorher auch dort vorhandene Daten sichern.",
    backup: "Sicherung und Import öffnen",
  },
};
type Language = keyof typeof instructions;

export function DeviceGuide({
  language,
  surface = "inline",
  support,
  onOpenBackup,
}: Readonly<{
  language: Language;
  surface?: "inline" | "home";
  onOpenBackup?: () => void;
  support?: Language | "fa";
}>) {
  const [device, setDevice] = useState<InstallPlatform>("other");
  const [selected, setSelected] = useState<InstallPlatform>();
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const sync = () => {
      setDevice(devicePlatform(navigator));
      setInstalled(launchedAsApp());
    };
    sync();
    const mode = window.matchMedia("(display-mode: standalone)");
    mode.addEventListener("change", sync);
    return () => mode.removeEventListener("change", sync);
  }, []);
  const choice = selected ?? device;
  const t = instructions[support === "fa" ? language : (support ?? language)];
  const url =
    language === "en"
      ? "https://english-grammar-automaticity-pwa.vercel.app/"
      : "https://deutschflow-grammar.vercel.app/";
  const guide = (
    <div
      className="device-guide"
      data-platform={choice}
      lang={support === "fa" ? language : (support ?? language)}
      dir="ltr"
    >
      <div>
        <label>
          {t.device}
          <select
            value={choice}
            onChange={(e) =>
              setSelected(e.currentTarget.value as InstallPlatform)
            }
          >
            {device === "other" ? <option value="other">—</option> : null}
            {Object.entries(names).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div aria-live="polite">
          {device === choice && installed ? (
            <p>{t.installed}</p>
          ) : (
            <ol>
              {t[choice].map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
        </div>
        <p>{t.online}</p>
      </div>
      <figure>
        <a href={url} aria-label={url} className="device-code">
          <span aria-hidden="true" />
          <bdi>{new URL(url).hostname}</bdi>
        </a>
        <figcaption>{t.qr}</figcaption>
      </figure>
      <div className="device-transfer">
        <p>{t.transfer}</p>
        {support === "fa" ? (
          <p lang="fa" dir="rtl">
            بارکد فقط برنامه را باز می‌کند. برای همگام‌سازی خودکار از کد خصوصی
            صفحهٔ اصلی استفاده کن. برای انتقال پیشرفت، در دستگاه قبلی فایل
            پشتیبان بگیر و آن را در برنامهٔ جدید وارد کن. اگر قبلاً در دستگاه
            جدید تمرین کرده‌ای، اول از آن هم پشتیبان بگیر.
          </p>
        ) : null}
        <a
          onClick={onOpenBackup}
          href={
            language === "en" ? "/settings#backup" : "/einstellungen#backup"
          }
        >
          {t.backup}
        </a>
      </div>
    </div>
  );
  return surface === "home" ? (
    <details className="device-panel" id="install">
      <summary>
        <MonitorSmartphone aria-hidden="true" />
        <span>{t.title}</span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {guide}
    </details>
  ) : (
    guide
  );
}
