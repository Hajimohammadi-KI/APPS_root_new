import { useState, useEffect, useRef } from "react";
import { requestBackupDownload } from "./backup-download";
import {
  deviceKey,
  InvalidCheck,
  readCheck,
  storeCheck,
  clearCheck,
  pairIds,
  devices,
  type Result,
  type SavedCheck,
} from "./device-check-model";
import type { InstallPlatform } from "./device-platform";

// Record only explicit observations. A standalone window cannot prove a second launch,
// cross-device transfer, or that a learner successfully restored an offline backup.
const checks = [
  [
    "launch",
    "از آیکن باز کن، برنامه را کاملاً ببند و یک بار دیگر از آیکن باز کن.",
  ],
  [
    "start",
    "بدون راهنمایی یک تمرین را شروع کن. پیش از ارسال پاسخ از آن خارج شو و دوباره وارد شو.",
  ],
  [
    "focus",
    "با بزرگ‌نمایی متن، سپس با صفحه‌کلید یا صفحه‌خوان، سؤال و دکمهٔ ادامه را پیدا کن.",
  ],
  ["tomorrow", "فردا از آیکن برگرد و بررسی کن که آخرین جلسه در دسترس است."],
  [
    "send",
    "با یک حساب آزمایشی، یک پاسخ ساختگی را نیمه‌کاره بگذار. پس از تأیید همگام‌سازی آن را روی دستگاه دوم باز کن.",
  ],
  [
    "return",
    "روی دستگاه دوم یک کلمه عوض کن. بعد از تأیید همگام‌سازی، روی این دستگاه آخرین متن را ببین.",
  ],
  [
    "offline",
    "روی حساب آزمایشی یک پیش‌نویس آفلاین بنویس. بعد از اتصال، تأیید انتقال و متن را روی دستگاه دوم بررسی کن.",
  ],
  [
    "conflict",
    "روی دو دستگاه آزمایشی، آفلاین دو تغییر متفاوت ایجاد کن. پس از اتصال، بررسی کن تعارض قبل از جایگزینی دیده شود.",
  ],
  [
    "recovery",
    "فقط با دادهٔ آزمایشی و در یک نمایهٔ خالی، نسخهٔ پشتیبان را بازیابی و پاسخ‌ها را مقایسه کن.",
  ],
] as const;

export function DeviceCheck({
  language,
  device,
  installed,
}: {
  language: "de" | "en";
  device: InstallPlatform;
  installed: boolean;
}) {
  const [peer, setPeer] = useState("");
  const [answers, setAnswers] = useState<Record<string, Result>>({});
  const [failed, setFailed] = useState(false);
  const key = deviceKey(language, device);
  const [snapshot, setSnapshot] = useState<SavedCheck | null>(null);
  const summary = useRef<HTMLElement>(null);
  const [invalid, setInvalid] = useState<InvalidCheck | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      const previous = readCheck(window.localStorage, key);
      if (previous) {
        setPeer(previous.peer);
        setAnswers(previous.answers);
        setSnapshot(previous);
        setMessage(
          "مشاهده‌های ذخیره‌شده باز شدند. بازگشت روز بعد را فقط پس از آزمایش خودت ثبت کن.",
        );
      }
    } catch (e) {
      if (e instanceof InvalidCheck) setInvalid(e);
      setMessage(
        "خواندن گزارش ممکن نیست. همچنان می‌توانی گزارش تازه را دانلود کنی.",
      );
    }
  }, [key]);
  function save() {
    try {
      // Persistence is explicit so a shared tablet stays private by default.
      setSnapshot(
        storeCheck(window.localStorage, key, snapshot, { peer, answers }),
      );
      setMessage(
        "روی همین دستگاه ذخیره شد. برای ثبت تغییرات بعدی دوباره ذخیره کن.",
      );
    } catch {
      setMessage(
        "ذخیره انجام نشد. ممکن است گزارش در پنجرهٔ دیگری تغییر کرده باشد یا حافظه در دسترس نباشد. ابتدا گزارش را دانلود کن.",
      );
    }
  }
  function forget() {
    if (!snapshot && !invalid) return;
    try {
      if (invalid) {
        invalid.clear();
        setInvalid(null);
      } else if (snapshot) {
        clearCheck(window.localStorage, key, snapshot);
        setSnapshot(null);
        setAnswers({});
        setPeer("");
      }
      // The erase action disappears, so preserve keyboard navigation at the panel heading.
      summary.current?.focus();
      setMessage("گزارش این دستگاه پاک شد.");
    } catch {
      setMessage(
        "گزارش پاک نشد. صفحه را دوباره باز کن و نسخهٔ ذخیره‌شده را بررسی کن.",
      );
    }
  }
  const observations = checks.map(([id]) => ({
    id,
    result: answers[id] ?? "not-tested",
  }));
  const count = observations.filter((a) => a.result !== "not-tested").length;
  const linkChecks = new Set(pairIds);
  function download() {
    try {
      // Keep the report anonymous and separate from sync and learner backups.
      requestBackupDownload(
        JSON.stringify(
          {
            version: 1,
            language,
            exportedAt: new Date().toISOString(),
            device,
            standaloneNow: installed,
            peer: peer || null,
            source: "self-report",
            observations,
          },
          null,
          2,
        ),
        "device-check-" + language + ".json",
      );
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <details className="device-check" data-device-check="" lang="fa" dir="rtl">
      <summary ref={summary}>ثبت آزمایش دستگاه و همگام‌سازی · اختیاری</summary>
      <p>
        فقط مواردی را که خودت امتحان کرده‌ای ثبت کن. برای آزمون انتقال و بازیابی
        از دادهٔ واقعی استفاده نکن. هیچ اطلاعاتی ارسال نمی‌شود. نتیجه‌ها فقط با
        انتخاب خودت روی همین دستگاه ذخیره می‌شوند. نسخهٔ ذخیره‌شده در اولین
        بازدید پس از ۷ روز پاک می‌شود.
      </p>
      <p>حالت فعلی این پنجره · {installed ? "برنامهٔ مستقل" : "مرورگر"}</p>
      <label>
        دستگاه دوم برای انتقال
        <select
          data-peer=""
          value={peer}
          onChange={(e) => {
            // A report for a different pair must not inherit previous transfer results.
            setMessage("تغییرات ذخیره نشده‌اند.");
            setPeer(e.target.value);
            setAnswers((old) =>
              Object.fromEntries(
                Object.entries(old).filter(([id]) => !linkChecks.has(id)),
              ),
            );
          }}
        >
          <option value="">فعلاً یک دستگاه دارم</option>
          {devices.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      {checks.map(([id, text]) =>
        linkChecks.has(id) && !peer ? null : (
          <label key={id}>
            {text}
            <select
              value={answers[id] ?? "not-tested"}
              data-observation={id}
              onChange={(e) => {
                setMessage("تغییرات ذخیره نشده‌اند.");
                const value = e.target.value as Result;
                setAnswers((old) => ({ ...old, [id]: value }));
              }}
            >
              <option value="not-tested">امتحان نکردم</option>
              <option value="observed">انجام شد</option>
              <option value="problem">مشکل داشتم</option>
            </select>
          </label>
        ),
      )}
      <div className="device-check-actions">
        <button
          type="button"
          data-save-observations=""
          onClick={save}
          disabled={!count || Boolean(invalid)}
        >
          ذخیره روی این دستگاه
        </button>
        {snapshot || invalid ? (
          <button type="button" data-forget-observations="" onClick={forget}>
            {invalid ? "پاک کردن گزارش ناخوانا" : "پاک کردن گزارش این دستگاه"}
          </button>
        ) : null}
        <button
          type="button"
          data-device-report=""
          disabled={!count}
          onClick={download}
        >
          دریافت گزارش محلی ({count})
        </button>
      </div>
      {snapshot ? (
        <p>
          آخرین ذخیرهٔ محلی ·{" "}
          {new Date(snapshot.savedAt).toLocaleDateString("fa-IR")}
        </p>
      ) : null}
      <p role="status">{message}</p>
      {failed ? (
        <p role="alert">
          دریافت گزارش انجام نشد. اجازهٔ ذخیرهٔ فایل را بررسی کن.
        </p>
      ) : null}
    </details>
  );
}
