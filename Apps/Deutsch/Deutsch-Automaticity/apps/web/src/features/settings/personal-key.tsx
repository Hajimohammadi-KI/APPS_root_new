"use client";
import { useEffect, useRef, useState } from "react";
import { personalAI } from "@automaticity/learning-core/personal-ai";
import styles from "./personal-key.module.css";

type View = ReturnType<typeof personalAI.info>;
export function PersonalKey({
  allowOnline,
  onConsent,
}: {
  allowOnline: boolean;
  onConsent: (enabled: boolean) => void;
}) {
  const [secure, setSecure] = useState(false);
  const [session, setSession] = useState<View>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (live) setSecure(window.isSecureContext);
    });
    const check = () => {
      void personalAI
        .refresh()
        .then((value) => {
          if (live) setSession(value);
        })
        .catch(() => {
          if (live)
            setMessage("اتصال را نتوانستم بررسی کنم. تمرین عادی در دسترس است.");
        });
    };
    check();
    window.addEventListener("pageshow", check);
    return () => {
      live = false;
      window.removeEventListener("pageshow", check);
    };
  }, [allowOnline]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => {
        setSession(null);
        setMessage("نوبت تمام شد. تمرین عادی ادامه دارد.");
      },
      Math.max(0, session.expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session]);
  async function connect() {
    if (!input.current || pending) return;
    const key = input.current.value.trim();
    input.current.value = "";
    if (!/^sk-[A-Za-z0-9_-]{20,300}$/u.test(key)) {
      setMessage(
        "ساختار کلید درست نیست. کلید شخصی OpenAI را که با sk- شروع می‌شود وارد کن.",
      );
      input.current.focus();
      return;
    }
    setPending(true);
    setMessage("در حال آماده‌سازی این نوبت…");
    try {
      const info = await personalAI.connect(key);
      onConsent(true);
      setSession(info);
      setMessage(
        "کلید برای این نوبت آماده شد. هنوز اعتبار یا دسترسی آن با OpenAI بررسی نشده و هزینه‌ای نداشته است.",
      );
      if (panel.current) panel.current.open = false;
    } catch {
      setSession(null);
      setMessage(
        "اتصال آماده نشد. اینترنت و اجازهٔ کوکی‌های همین برنامه را بررسی کن. هزینه‌ای نداشته است.",
      );
    } finally {
      setPending(false);
    }
  }
  async function offline() {
    if (input.current) input.current.value = "";
    if (panel.current) panel.current.open = false;
    setPending(true);
    setSession(null);
    onConsent(false);
    try {
      await personalAI.disconnect();
      setMessage(
        "حالت آفلاین انتخاب شد. برای اتصال دوباره باید کلید وارد کنی.",
      );
    } catch {
      setMessage("ذخیره‌سازی در دسترس نیست. این برگه را ببند.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section
      id="personal-ai"
      className={styles.card}
      dir="rtl"
      lang="fa"
      aria-labelledby="personal-title"
    >
      <div className={styles.head}>
        <h2 id="personal-title">روش بررسی تمرین</h2>
        <span lang="de" dir="ltr">
          Offline · Eigener API-Schlüssel
        </span>
      </div>
      <p className={styles.status}>
        {session && allowOnline
          ? "کلید شخصی • " +
            session.remaining.toLocaleString("fa-IR") +
            " بررسی باقی مانده"
          : "بررسی عادی • بدون هزینهٔ API"}
      </p>
      <p>
        مدل آفلاین و قواعد زبان برای املا و دستور جملهٔ آزاد پیشنهاد می‌دهند.
        کلید لازم نیست. اگر منظورت را به فارسی بنویسی، برنامه بعضی تفاوت‌ها مثل
        جابه‌جایی نقش‌ها یا تغییر شرط را هم روی دستگاه نشان می‌دهد. متن و
        نمره‌ات تغییر نمی‌کند. نبود هشدار به معنی تأیید جمله نیست.
      </p>
      <div className={styles.choices}>
        <button type="button" disabled={pending} onClick={offline}>
          {session ? "قطع اتصال و تمرین آفلاین" : "انتخاب حالت آفلاین"}
        </button>
        {secure ? (
          <details
            ref={panel}
            onToggle={(event) => {
              if (!event.currentTarget.open && input.current)
                input.current.value = "";
            }}
          >
            <summary>
              {session
                ? "تغییر کلید یا شروع نوبت تازه"
                : "استفاده از کلید شخصی OpenAI"}
            </summary>
            <p>
              این گزینه فقط برای جملهٔ آزاد در بخش دستور زبان است. با انتخاب آن،
              اجازهٔ بررسی آنلاین متن را برای درخواست‌هایی که خودت شروع می‌کنی
              فعال می‌کنی. هر بررسی OpenAI بعد از تأیید جداگانه هزینه دارد و از
              حساب API خودت کم می‌شود.
            </p>
            <p>
              کلید از طریق سرور همین برنامه استفاده می‌شود. در ویندوز، این سرور
              روی دستگاه خودت است. کلید به صورت رمز‌شده برای همین نوبت نگه داشته
              می‌شود. هر نوبت تا یک ساعت و حداکثر سه درخواست دارد. روی دستگاه
              مشترک، قبل از خروج اتصال را قطع کن.
            </p>
            <label htmlFor="personal-key">کلید شخصی OpenAI</label>
            <input
              dir="ltr"
              id="personal-key"
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              autoCapitalize="off"
              maxLength={305}
              placeholder="sk-…"
              ref={input}
              disabled={pending}
              aria-describedby="key-info"
            />
            <p id="key-info">
              مدل <bdi dir="ltr">GPT-6.2 Sol</bdi> • رمز ورود ChatGPT را اینجا
              ننویس.
            </p>
            <button
              type="button"
              disabled={pending}
              className={styles.primary}
              onClick={connect}
            >
              فعال‌سازی برای همین نوبت
            </button>
          </details>
        ) : (
          <p>
            برای وارد کردن کلید، برنامهٔ نصب‌شده یا نشانی امن HTTPS را باز کن.
            اینجا می‌توانی آفلاین تمرین کنی.
          </p>
        )}
      </div>
      <p role="status">{message}</p>
      {session && allowOnline ? (
        <a href="/grammatik">رفتن به تمرین دستور زبان</a>
      ) : null}
      <small>
        دادهٔ آموزش مدل آفلاین از مشارکت‌کنندگان{" "}
        <a
          href="https://tatoeba.org/en/downloads"
          target="_blank"
          rel="noreferrer"
          dir="ltr"
        >
          Tatoeba
        </a>{" "}
        با مجوز{" "}
        <a
          href="https://creativecommons.org/licenses/by/2.0/fr/"
          target="_blank"
          rel="noreferrer"
          dir="ltr"
        >
          CC BY 2.0 FR
        </a>
        است. برنامه از آمار واژه‌ها و وزن‌های آموزش‌دیده استفاده می‌کند.
      </small>
    </section>
  );
}
