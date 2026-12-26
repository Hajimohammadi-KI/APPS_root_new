"use client";

import { DeviceCheck } from "./device-check";
import { useEffect, useRef, useState } from "react";
// The shortcut and guide share the native offer with the header and Settings.
import {
  ArrowRight,
  ChevronDown,
  Copy,
  Download,
  MonitorSmartphone,
  Share,
} from "lucide-react";
import { useDeviceInstall } from "./use-device-install";
import {
  devicePlatform,
  insideMessageBrowser,
  type InstallPlatform,
} from "./device-platform";
import "./device-guide.css";

// Keep menu text recognizable across device languages. The public path is
// the browser installation and never requires a downloaded Windows package.
const names = {
  ipad: "iPad",
  iphone: "iPhone",
  mac: "Mac",
  android: "Android",
  windows: "Windows",
} as const;
const instructions = {
  en: {
    // On iPhone the share action can be hidden. On iPad the full list of
    // actions may instead be behind View More. Do not mix the two paths.
    iphone: [
      "Tap Share in Safari or its page menu.",
      "Tap Add to Home Screen. If missing, add it under Edit Actions at the bottom.",
      "Turn on Open as Web App if shown. Tap Add.",
    ],
    ipad: [
      "In Safari, tap Share, then View More if needed.",
      "Choose Add to Home Screen. Turn on Open as Web App if shown, then tap Add.",
    ],
    mac: [
      "In Safari on macOS Sonoma 14 or later, choose File → Add to Dock, then Add.",
      "In Chrome, use ⋮ → Cast, save and share → Install page as app if offered.",
    ],
    android: [
      "Open the link in Chrome on your phone or tablet. Tap ⋮.",
      "Choose Install and create shortcut → Install. On older versions, choose Install app or Add to Home screen → Install.",
    ],
    windows: [
      "On your PC or tablet, use the install icon in the Edge or Chrome address bar if shown.",
      "In Edge, use … → More tools → Apps → Install this site as an app.",
      "In Chrome, use ⋮ → Cast, save and share → Install page as app. Confirm Install.",
    ],
    other: ["Choose your device above or continue in this browser."],
    // Opening the lesson never triggers an installation or a transfer.
    browserPractice: "Continue in browser",
    // A one-word picker label keeps the current iPhone or iPad visible at 320px.
    mobileDevice: "Device",
    mobileTitle: "Install this app",
    title: "Install or open on another device",
    device: "Choose a device",
    // An accepted prompt is distinct from a confirmed installation.
    installed: "Installed on this device. Open the app from its icon.",
    now: "Install on this device",
    waiting: "Check the installation window in your browser.",
    accepted: "Follow the browser prompts to finish installing.",
    dismissed:
      "Installation cancelled. You can practise here or use the menu later.",
    failed: "The prompt is no longer available. Use the menu below.",
    // An embedded browser may hide the system install menu.
    chat: "To install, copy the address and open it in Safari on iPhone or iPad, or Chrome on Android.",
    phones: "Android phone or tablet",
    computers: "Windows PC or tablet",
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
    // Use the German Safari action names shown on the phone and tablet.
    iphone: [
      "In Safari „Teilen“ wählen, ggf. im Seitenmenü.",
      "„Zu Home-Bildschirm hinzufügen“ antippen. Fehlt die Option? Unten „Aktionen bearbeiten“ öffnen.",
      "Wenn verfügbar, „Als Web-App öffnen“ aktivieren. „Hinzufügen“ antippen.",
    ],
    ipad: [
      "In Safari auf „Teilen“ und bei Bedarf auf „Mehr anzeigen“ tippen.",
      "„Zum Home-Bildschirm“ wählen. Falls angezeigt, „Als Web-App öffnen“ aktivieren. Auf „Hinzufügen“ tippen.",
    ],
    mac: [
      "Ab macOS Sonoma 14 in Safari „Ablage → Zum Dock hinzufügen“ wählen und mit „Hinzufügen“ bestätigen.",
      "In Chrome unter ⋮ → „Streamen, speichern und teilen“ die Option „Seite als App installieren“ wählen, falls verfügbar.",
    ],
    android: [
      "Den Link auf dem Smartphone oder Tablet in Chrome öffnen und auf ⋮ tippen.",
      "„Installieren und Verknüpfung erstellen“ → „Installieren“ wählen. In älteren Versionen „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen und die Installation bestätigen.",
    ],
    windows: [
      "Am PC oder Tablet das Installationssymbol in der Adressleiste von Edge oder Chrome nutzen, falls vorhanden.",
      "In Edge über … → „Weitere Tools“ → „Apps“ → „Diese Website als App installieren“ gehen.",
      "In Chrome unter ⋮ → „Streamen, speichern und teilen“ → „Seite als App installieren“ auswählen und bestätigen.",
    ],
    other: ["Oben ein Gerät wählen oder im Browser weiterlernen."],
    // Keep browser practice distinct from accepting a system install prompt.
    browserPractice: "Im Browser weiter",
    // Preserve the full menu commands and reduce the picker label instead.
    mobileDevice: "Gerät",
    mobileTitle: "App installieren",
    title: "Installieren oder auf einem anderen Gerät öffnen",
    device: "Gerät auswählen",
    // Keep cancellation neutral and leave the manual installation route open.
    installed:
      "Auf diesem Gerät installiert. Du kannst die App über das Symbol öffnen.",
    now: "Auf diesem Gerät installieren",
    waiting: "Prüfe das Installationsfenster im Browser.",
    accepted: "Schließe die Installation im Browser ab.",
    dismissed:
      "Installation abgebrochen. Du kannst hier üben oder die App später über das Menü installieren.",
    failed:
      "Das Installationsfenster ist nicht mehr verfügbar. Nutze das Menü unten.",
    // Provide the same browser handoff on German support pages.
    chat: "Kopiere zur Installation die Adresse. Öffne sie auf dem iPhone oder iPad in Safari und unter Android in Chrome.",
    phones: "Android-Smartphone oder -Tablet",
    computers: "Windows-PC oder -Tablet",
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
  // The shared installation link can also be the learner's first visit.
  browserPractice: "ادامه در مرورگر بدون نصب",
  // Use Persian for feedback and keep operating-system commands in isolation.
  installed: "برنامه روی این دستگاه نصب شده است. آن را از آیکونش باز کن.",
  now: "نصب روی این دستگاه",
  waiting: "پنجرهٔ نصب را در مرورگر ببین.",
  accepted: "مراحل نصب را در مرورگر کامل کن.",
  dismissed:
    "نصب را لغو کردی. می‌توانی همین‌جا تمرین کنی یا بعداً از منوی مرورگر نصب کنی.",
  failed: "پنجرهٔ نصب در دسترس نیست. از مراحل زیر استفاده کن.",
  online:
    "برای تمرین آفلاین، یک بار برنامه را از آیکونش با اینترنت باز کن و صبر کن تا درس‌ها بارگیری شوند.",
  // Explain the copy action before showing operating-system menu labels.
  chat: "برای نصب، نشانی را کپی کن. در آیفون و آیپد آن را در سافاری و در اندروید در کروم باز کن.",
  phones: "گوشی یا تبلت اندرویدی",
  computers: "کامپیوتر یا تبلت ویندوزی",
  qr: "برای باز کردن روی دستگاه دیگر، کد را با دوربین گوشی یا تبلت اسکن کن.",
  backup: "پشتیبان‌گیری و انتقال پیشرفت",
  sameDevice:
    "اگر داخل چت هستی، این نشانی را در مرورگر همین دستگاه باز کن. برای تمرین به نصب یا اسکن کد نیازی نداری.",
  copy: "کپی نشانی",
  copied: "نشانی عمومی کپی شد.",
  manual: "نشانی بالا را انتخاب کن و از منو گزینهٔ کپی را بزن.",
  fixes: "پیگیری رفع مشکل نصب",
  roadmap: "رودمپ اصلاحات",
};
// Keep the phone and tablet paths distinct. Isolate Safari's English
// commands so the Persian steps are readable even on a narrow phone.
const appleSteps = (device: "iphone" | "ipad") => [
  <>
    در{" "}
    <bdi lang="en" dir="ltr">
      Safari
    </bdi>{" "}
    {/* Keep independent LTR labels in natural reading order inside Persian. */}
    روی{" "}
    <bdi lang="en" dir="ltr">
      Share
    </bdi>{" "}
    (اشتراک‌گذاری) بزن.
    {device === "ipad" ? (
      <>
        {" "}
        در صورت نیاز{" "}
        <bdi lang="en" dir="ltr">
          View More
        </bdi>{" "}
        را بزن.
      </>
    ) : (
      " اگر نبود، منوی صفحه را باز کن."
    )}
  </>,
  <>
    «افزودن به صفحهٔ اصلی»{" "}
    <bdi lang="en" dir="ltr">
      (Add to Home Screen)
    </bdi>{" "}
    را بزن.
    {device === "iphone" ? (
      <>
        {" "}
        اگر نبود، پایین منو با{" "}
        <bdi lang="en" dir="ltr">
          Edit Actions
        </bdi>{" "}
        آن را اضافه کن.
      </>
    ) : null}
  </>,
  <>
    اگر{" "}
    <bdi lang="en" dir="ltr">
      Open as Web App
    </bdi>{" "}
    را دیدی، روشنش کن و «افزودن» را بزن.
  </>,
];
const helpFa = {
  ipad: appleSteps("ipad"),
  iphone: appleSteps("iphone"),
  mac: [
    <>
      در{" "}
      <bdi lang="en" dir="ltr">
        macOS Sonoma 14
      </bdi>{" "}
      یا جدیدتر، لینک را در{" "}
      <bdi lang="en" dir="ltr">
        Safari
      </bdi>{" "}
      باز کن. از{" "}
      <bdi lang="en" dir="ltr">
        File → Add to Dock
      </bdi>{" "}
      گزینهٔ افزودن را بزن.
    </>,
    <>
      در کروم، اگر گزینهٔ نصب را دیدی، از این مسیر استفاده کن.{" "}
      <bdi lang="en" dir="ltr">
        ⋮ → Cast, save and share → Install page as app
      </bdi>
    </>,
  ],
  windows: [
    <>
      در کامپیوتر یا تبلت، اگر آیکون نصب کنار نشانی هست، آن را بزن. در غیر این
      صورت از منوی مرورگرت نصب کن.
    </>,
    <>
      در اج{" "}
      <bdi lang="en" dir="ltr">
        Edge … → More tools → Apps → Install this site as an app
      </bdi>
    </>,
    <>
      در کروم{" "}
      <bdi lang="en" dir="ltr">
        Chrome ⋮ → Cast, save and share → Install page as app
      </bdi>{" "}
      را بزن و نصب را تأیید کن.
    </>,
  ],
  android: [
    <>
      روی گوشی یا تبلت، لینک را در{" "}
      <bdi lang="en" dir="ltr">
        Chrome
      </bdi>{" "}
      باز کن و منوی سه‌نقطه را بزن.
    </>,
    <>
      «نصب و ایجاد میان‌بر»{" "}
      <bdi lang="en" dir="ltr">
        (Install and create shortcut)
      </bdi>{" "}
      و سپس «نصب» را بزن.
    </>,
    <>
      در نسخه‌های قدیمی‌تر، «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را بزن و نصب
      را تأیید کن.
    </>,
  ],
  other: [
    <>
      برای دیدن مراحل نصب، نوع دستگاه را از فهرست انتخاب کن. تمرین در مرورگر هم
      امکان‌پذیر است.
    </>,
  ],
};

// Leave the guide and transfer links available even when the current device
// runs in app mode. Hide only the extra invitation to install on Home.
export function InstallShortcut({
  support,
}: Readonly<{ support: Language | "fa" }>) {
  const { installed } = useDeviceInstall();
  if (installed) return null;
  return (
    <a
      className="lh-install"
      href="#install"
      aria-controls="install"
      lang={support}
      dir={support === "fa" ? "rtl" : "ltr"}
      onClick={(event) => {
        // Tapping the same fragment again does not fire hashchange. Reopen
        // a closed guide but preserve normal modified clicks and history.
        if (
          window.location.hash === "#install" &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          window.dispatchEvent(new Event("automaticity:open-install"));
        }
      }}
    >
      <Download size={18} aria-hidden="true" />
      <span>
        {support === "fa"
          ? "نصب"
          : support === "de"
            ? "Installieren"
            : "Install"}
      </span>
    </a>
  );
}

// In mobile WebKit the saved guidance language and the lesson path can
// resize Home after the initial fragment jump. Keep the disclosure clear
// of the fixed toolbar only while the jump still owns keyboard focus.
function followHomeLayout(panel: HTMLDetailsElement) {
  const home = panel.closest(".learning-home");
  const summary = panel.querySelector("summary");
  if (!home || !summary || typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    if (!panel.open || document.activeElement !== summary) {
      stop();
      return;
    }
    // Let the existing scroll padding account for the safe area and zoom.
    panel.scrollIntoView({ block: "start", behavior: "instant" });
  });
  // A swipe, a keystroke or a pointer action always takes precedence. Do
  // not reopen a closed guide or pull a reader back to the first step.
  const inputs = ["touchstart", "wheel", "pointerdown", "keydown"];
  function stop() {
    observer.disconnect();
    for (const event of inputs) window.removeEventListener(event, stop, true);
    summary?.removeEventListener("blur", stop);
  }
  for (const event of inputs)
    window.addEventListener(event, stop, { passive: true, capture: true });
  summary.addEventListener("blur", stop);
  observer.observe(home);
  return stop;
}

export function DeviceGuide({
  language,
  surface = "inline",
  support,
  browserHref,
  onOpenBackup,
}: Readonly<{
  language: Language;
  surface?: "inline" | "home";
  onOpenBackup?: () => void;
  support?: Language | "fa";
  // Only Home knows the current personalised lesson or daily plan.
  browserHref?: string;
}>) {
  const [device, setDevice] = useState<InstallPlatform>();
  const [selected, setSelected] = useState<InstallPlatform>();
  // Browser hints never leave this page and do not enter a backup or report.
  const [embedded, setEmbedded] = useState(false);
  // Use the browser's real state even if the learner previews another device.
  const { installed, status, canPrompt, promptInstall } = useDeviceInstall();
  const [copied, setCopied] = useState<"copied" | "manual" | null>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  // A fragment scroll alone leaves the home accordion closed. Support pages
  // expose the same anchor, so a link works even when opened outside the app.
  useEffect(() => {
    // Release the previous observer on a new fragment, rerender or unmount.
    let stopFollowing: (() => void) | undefined;
    const reveal = () => {
      stopFollowing?.();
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
      // Keyboard users should arrive at the visible disclosure after a jump.
      if (target instanceof HTMLDetailsElement)
        target
          .querySelector<HTMLElement>("summary")
          ?.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
      if (
        (device === "iphone" || device === "ipad") &&
        target instanceof HTMLDetailsElement
      )
        stopFollowing = followHomeLayout(target);
    };
    reveal();
    // A repeat Home shortcut has no hash change, so handle its explicit request too.
    window.addEventListener("automaticity:open-install", reveal);
    window.addEventListener("hashchange", reveal);
    window.addEventListener("automaticity:device-report", reveal);
    return () => {
      stopFollowing?.();
      window.removeEventListener("automaticity:open-install", reveal);
      window.removeEventListener("hashchange", reveal);
      window.removeEventListener("automaticity:device-report", reveal);
    };
  }, [surface, device]);
  useEffect(() => {
    // Detection supplies a default only. Never replace a manual selection.
    setDevice(devicePlatform(navigator));
    setEmbedded(insideMessageBrowser(navigator.userAgent));
  }, []);
  const choice = selected ?? device ?? "other";
  const t = instructions[support === "fa" ? language : (support ?? language)];
  const fa = support === "fa";
  const actions = fa ? persian : t;
  // Only this device can accept this browser's prompt. Manual paths stay
  // visible on cancellation, failure, and while awaiting browser confirmation.
  const here = device === choice;
  // A shared #install link lands below the Home action. Offer the same path
  // in an Apple browser, never in the installed app or a chat web view.
  const appleMobile = choice === "iphone" || choice === "ipad";
  const showBrowserLink =
    surface === "home" &&
    here &&
    !installed &&
    !embedded &&
    (appleMobile || choice === "mac");
  const steps = fa ? helpFa[choice] : t[choice];
  const message =
    here && status !== "manual" && status !== "ready" ? actions[status] : null;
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
  // Keep the address in the real reading order for both touch and keyboard.
  // An actual native offer takes precedence over a messenger hint.
  const handoffFirst =
    embedded &&
    status === "manual" &&
    here &&
    (device === "android" || device === "iphone" || device === "ipad");
  const address = (
    <div
      className="device-direct"
      lang={fa ? "fa" : undefined}
      dir={fa ? "rtl" : "ltr"}
    >
      <p>{handoffFirst ? actions.chat : actions.sameDevice}</p>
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
  );
  const guide = (
    <div
      ref={guideRef}
      // The shell's backup-aware dialog mounts first and must not steal the page fragment.
      id={surface === "inline" && !onOpenBackup ? "install" : undefined}
      className="device-guide"
      data-platform={choice}
      data-install-state={status}
      lang={support === "fa" ? language : (support ?? language)}
      dir="ltr"
    >
      {/* Only embedded browsers need to hand off to Safari or Chrome first. */}
      {handoffFirst && address}
      {/* Put the actionable steps before transfer links on a single phone. */}
      <div
        className="device-steps"
        lang={fa ? "fa" : undefined}
        dir={fa ? "rtl" : "ltr"}
      >
        <label>
          {/* A visible label is still needed when the device is preselected. */}
          <span>{fa ? "دستگاه" : appleMobile ? t.mobileDevice : t.device}</span>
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
                {id === "android"
                  ? actions.phones
                  : id === "windows"
                    ? actions.computers
                    : name}
              </option>
            ))}
          </select>
        </label>
        {/* No automatic prompts. Show the real action only after the browser
            supplies an offer, and only for the device it belongs to. */}
        {here && canPrompt ? (
          <button
            type="button"
            className="device-now"
            data-install-now=""
            onClick={() => void promptInstall()}
          >
            <Download aria-hidden="true" size={18} />
            {actions.now}
          </button>
        ) : null}
        <div className="device-status" role="status">
          {message}
        </div>
        {!(here && installed) ? (
          <ol dir={fa ? "rtl" : "ltr"}>
            {steps.map((step, index) => (
              <li key={choice + index}>
                {/* Safari's square and arrow are easier to find beside the action name. */}
                {appleMobile && index === 0 ? (
                  <Share
                    className="device-share"
                    aria-hidden="true"
                    size={18}
                  />
                ) : null}
                {step}
              </li>
            ))}
          </ol>
        ) : null}
        {/* Follow the same local link as Home. Keep installation optional. */}
        {showBrowserLink && browserHref ? (
          <a data-browser-practice="" href={browserHref}>
            {actions.browserPractice}
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        ) : null}
        <p className="device-online">{actions.online}</p>
        {/* Settings and Support may not have a selected help language yet. */}
        {!support && !(here && installed) ? (
          <p lang="fa" dir="rtl">
            {helpFa[choice].map((step, index) => (
              <span key={choice + index}>{step} </span>
            ))}
          </p>
        ) : null}
      </div>
      {/* In ordinary browsers transfer follows the current device steps. */}
      {!handoffFirst && address}
      <figure>
        <a href={url} aria-label={url} className="device-code">
          <span aria-hidden="true" />
          <bdi>{new URL(url).hostname}</bdi>
        </a>
        {/* Keep the QR explanation in the same language as the steps. */}
        <figcaption lang={fa ? "fa" : undefined} dir={fa ? "rtl" : "ltr"}>
          {actions.qr}
        </figcaption>
      </figure>
      <a
        className="device-fixes"
        href="/improvements.html#install"
        lang={fa ? "fa" : undefined}
        dir={fa ? "rtl" : "ltr"}
      >
        {actions.fixes}
      </a>
      <div className="device-transfer" dir={fa ? "rtl" : "ltr"}>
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
          lang={fa ? "fa" : undefined}
          dir={fa ? "rtl" : "ltr"}
          onClick={onOpenBackup}
          href={
            language === "en" ? "/settings#backup" : "/einstellungen#backup"
          }
        >
          {/* Let the learner choose to transfer progress separately. */}
          {actions.backup}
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
              {/* Avoid a second title line on small phones and acknowledge installed mode. */}
              {installed ? "نصب روی دستگاه دیگر" : "نصب روی این دستگاه"}
            </span>
          ) : (
            // Keep the last action visible in the smallest Safari window.
            <span>
              {appleMobile && here && !installed ? t.mobileTitle : t.title}
            </span>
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
