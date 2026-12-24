"use client";

import { DeviceCheck } from "./device-check";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, MonitorSmartphone } from "lucide-react";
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
      "Use the install icon in the address bar if available and confirm. If it is missing, bookmark the page and keep practising in the browser.",
      "For the new standalone Windows installer, open the setup EXE. For older ZIP packages, extract all files and keep the matching .payload.zip alongside the EXE.",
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
    sameDevice:
      "Using this device? Copy the address into your browser. You can practise before installing.",
    copy: "Copy address",
    copied: "Public address copied.",
    manual: "Select the address above and use Copy in the menu.",
    fixes: "Installation fixes and progress",
    roadmap: "App improvements",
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
      "Falls angeboten, auf das Installationssymbol in der Adressleiste klicken und bestätigen. Sonst die Seite als Lesezeichen speichern und im Browser üben.",
      "Für das neue eigenständige Windows-Programm die Setup-EXE öffnen. Bei älteren Paketen zuerst das ganze ZIP entpacken. Die Setup-EXE und die passende .payload.zip müssen im selben Ordner bleiben.",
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
    sameDevice:
      "Auf diesem Gerät? Die Adresse in den Browser kopieren. Du kannst direkt ohne Installation üben.",
    copy: "Adresse kopieren",
    copied: "Öffentliche Adresse kopiert.",
    manual: "Die Adresse oben markieren und im Menü „Kopieren“ wählen.",
    fixes: "Installationsprobleme und Fortschritt",
    roadmap: "Verbesserungen im Überblick",
  },
};
type Language = keyof typeof instructions;

// Keep action labels in the selected support language, but menu names in the
// original guide stay recognizable when the OS itself uses German or English.
const persian = {
  sameDevice:
    "اگر داخل چت هستی، این نشانی را در مرورگر همین دستگاه باز کن. برای تمرین به نصب یا اسکن کد نیازی نداری.",
  copy: "کپی نشانی",
  copied: "نشانی عمومی کپی شد.",
  manual: "نشانی بالا را انتخاب کن و از منو گزینهٔ کپی را بزن.",
  fixes: "پیگیری رفع مشکل نصب",
  roadmap: "رودمپ اصلاحات",
};
const appleHint =
  "نشانی را در سافاری باز کن. از منوی اشتراک‌گذاری، «افزودن به صفحهٔ اصلی» را بزن. اگر لازم بود «بیشتر» را باز کن. در صورت نمایش، «باز کردن به‌عنوان برنامهٔ وب» را روشن و «افزودن» را انتخاب کن.";
const helpFa: Record<InstallPlatform, string> = {
  ipad: appleHint,
  iphone: appleHint,
  mac: "در مک با سونوما ۱۴ یا جدیدتر، نشانی را در سافاری باز کن و از منوی فایل «افزودن به داک» را بزن.",
  windows:
    "در اج یا کروم از آیکون نصب استفاده کن. اگر نبود، صفحه را نشانک بگذار. در نسخهٔ مستقل جدید فقط فایل نصب را باز کن. اگر بستهٔ فشردهٔ قبلی ویندوز را داری، همهٔ فایل‌ها را استخراج کن و فایل نصب را کنار بستهٔ همراهش نگه دار.",
  android:
    "در کروم از منوی سه‌نقطه «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را بزن.",
  other: "برای دیدن مراحل نصب، دستگاهت را انتخاب کن.",
};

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
  const [device, setDevice] = useState<InstallPlatform>();
  const [selected, setSelected] = useState<InstallPlatform>();
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState<"copied" | "manual" | null>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  // A fragment scroll alone leaves the home accordion closed. Support pages
  // expose the same anchor, so a link works even when opened outside the app.
  useEffect(() => {
    const reveal = () => {
      // The report lives only on Home, even when opened from device settings.
      const report =
        window.location.hash === "#device-report" && surface === "home";
      if (!report && window.location.hash !== "#install") return;
      if (report && !device) return;
      const target = guideRef.current?.closest("#install");
      if (!target || target.closest("dialog:not([open])")) return;
      const details = target.closest("details");
      if (details) details.open = true;
      if (report) {
        const observations = target.querySelector<HTMLDetailsElement>(
          "[data-device-check]",
        );
        if (observations) {
          observations.open = true;
          observations
            .querySelector<HTMLElement>("summary")
            ?.focus({ preventScroll: true });
          observations.scrollIntoView({ block: "start" });
          return;
        }
      }
      target.scrollIntoView({ block: "start" });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    window.addEventListener("automaticity:device-report", reveal);
    return () => {
      window.removeEventListener("hashchange", reveal);
      window.removeEventListener("automaticity:device-report", reveal);
    };
  }, [surface, device]);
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
  const choice = selected ?? device ?? "other";
  const t = instructions[support === "fa" ? language : (support ?? language)];
  const fa = support === "fa";
  const actions = fa ? persian : t;
  const url =
    language === "en"
      ? "https://english-grammar-automaticity-pwa.vercel.app/"
      : "https://deutschflow-grammar.vercel.app/";
  // Copy only the canonical site, never the current location, a private sync
  // code or any clipboard contents. Embedded browsers can deny clipboard access.
  async function copyAddress() {
    setCopied(null);
    try {
      await navigator.clipboard.writeText(url);
      setCopied("copied");
    } catch {
      setCopied("manual");
    }
  }
  const guide = (
    <div
      ref={guideRef}
      // The shell's backup-aware dialog mounts first and must not steal the page fragment.
      id={surface === "inline" && !onOpenBackup ? "install" : undefined}
      className="device-guide"
      data-platform={choice}
      lang={support === "fa" ? language : (support ?? language)}
      dir="ltr"
    >
      <div
        className="device-direct"
        lang={fa ? "fa" : undefined}
        dir={fa ? "rtl" : "ltr"}
      >
        <p>{actions.sameDevice}</p>
        <div className="device-address">
          <bdi dir="ltr" translate="no">
            {url}
          </bdi>
          <button type="button" data-copy-address="" onClick={copyAddress}>
            <Copy aria-hidden="true" size={17} />
            {actions.copy}
          </button>
        </div>
        <div role="status">{copied && actions[copied]}</div>
      </div>
      <div>
        <label>
          {fa ? (
            <span lang="fa" dir="rtl">
              انتخاب دستگاه
            </span>
          ) : (
            t.device
          )}
          <select
            value={choice}
            onChange={(e) =>
              setSelected(e.currentTarget.value as InstallPlatform)
            }
          >
            {!device || device === "other" ? (
              <option value="other">—</option>
            ) : null}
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
            <>
              {fa || !support ? (
                <p lang="fa" dir="rtl">
                  {helpFa[choice]}
                </p>
              ) : null}
              <ol>
                {t[choice].map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </>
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
      <a
        className="device-fixes"
        href="/improvements.html#install"
        lang={fa ? "fa" : undefined}
        dir={fa ? "rtl" : "ltr"}
      >
        {actions.fixes}
      </a>
      <div className="device-transfer">
        {fa ? (
          <p lang="fa" dir="rtl">
            نصب یا اسکن کد، پیشرفت را منتقل نمی‌کند. برای همگام‌سازی از کد خصوصی
            صفحهٔ اصلی استفاده کن. سافاری و برنامه ممکن است سابقهٔ جداگانه داشته
            باشند. برای انتقال دستی، اول از هر دو پشتیبان بگیر و سپس فایل دستگاه
            قبلی را در برنامهٔ جدید وارد کن.
          </p>
        ) : (
          <p>{t.transfer}</p>
        )}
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
    // Let learners follow all fixes without first guessing which accordion to open.
    <div className="device-links">
      <details className="device-panel" id="install">
        <summary>
          <MonitorSmartphone aria-hidden="true" />
          {fa ? (
            <span lang="fa" dir="rtl">
              نصب روی این دستگاه یا دستگاه دیگر
            </span>
          ) : (
            <span>{t.title}</span>
          )}
          <ChevronDown aria-hidden="true" />
        </summary>
        {guide}
        {/* A temporary “other” form would lose keyboard focus and unsaved choices during hydration. */}
        {device ? (
          <DeviceCheck
            key={language + ":" + device}
            language={language}
            device={device}
            installed={installed}
          />
        ) : null}
      </details>
      <a
        className="device-roadmap"
        href="/improvements.html"
        lang={support ?? language}
        dir={fa ? "rtl" : "ltr"}
      >
        {actions.roadmap}
      </a>
    </div>
  ) : (
    guide
  );
}
