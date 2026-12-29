import type { Language } from "./contracts";

export interface PersianRouteGuide {
  readonly title: string;
  readonly steps: readonly [string, string, string];
  readonly next: { readonly href: string; readonly label: string };
}

const german: Record<string, PersianRouteGuide> = {
  "/": {
    title: "از اینجا شروع کن",
    steps: [
      "برای بار اول «شروع اولین تمرین» را بزن.",
      "برای برگشت، «ادامهٔ تمرین نیمه‌کاره» یا دکمهٔ گام بعدی را بزن. در راهنمای آلمانی «Plan fortsetzen» یعنی ادامهٔ برنامه.",
      "بعد از ثبت پاسخ، هر وقت آماده بودی یک جملهٔ تازه را از حافظه بگو.",
    ],
    next: { href: "/practice", label: "شروع تمرین" },
  },
  "/heute": {
    title: "برنامهٔ امروز را انجام بده",
    steps: [
      "فعالیت‌های امروز را از بالا به پایین ببین؛ اول پاسخ‌های نیازمند اصلاح را انجام بده.",
      "هر فعالیت را باز کن، پاسخ خودت را ثبت کن و بعد بازخورد را بخوان.",
      "پس از پایان، به همین صفحه برگرد و فعالیت بعدی را انتخاب کن.",
    ],
    next: { href: "/practice", label: "بازکردن تمرین" },
  },
  "/grammatik": {
    title: "یک مبحث گرامر را قدم‌به‌قدم یاد بگیر",
    steps: [
      "مبحث و سطح خودت را انتخاب کن و راهنمای فارسی آن را بخوان.",
      "اول مثال را ببین؛ سپس بدون نگاه به قاعده پاسخ خودت را بساز.",
      "پاسخ را با بازخورد مقایسه کن و برای تمرین مستقل به مسیر تمرین برو.",
    ],
    next: { href: "/practice", label: "تمرین این مبحث" },
  },
  "/studio": {
    title: "در استودیو گفت‌وگو کن",
    steps: [
      "موضوع را انتخاب کن و راهنمای فارسی کنار سؤال را بخوان.",
      "پاسخ خودت را ضبط کن و متنِ حدسی را با صدای اصلی مقایسه و اصلاح کن.",
      "پاسخ را ارزیابی کن، اصلاح را ببین و بعد به گفت‌وگوی بعدی برو.",
    ],
    next: { href: "/fortschritt", label: "دیدن فعالیت‌ها" },
  },
  "/fortschritt": {
    title: "پیشرفتت را درست بخوان",
    steps: [
      "پاسخ‌های ذخیره‌شده و کارهای انجام‌شده را ببین.",
      "موارد نیازمند اصلاح یا مرور را پیدا کن.",
      "برای یادگیری دوباره تمرین کن؛ شمار فعالیت به‌تنهایی نشان تسلط نیست.",
    ],
    next: { href: "/heute", label: "برنامهٔ امروز" },
  },
  "/fehler": {
    title: "یک خطا را اصلاح کن",
    steps: [
      "یک پاسخ یا خطای ذخیره‌شده را باز کن.",
      "ببین کدام بخش نیاز به تغییر دارد و جمله را خودت اصلاح کن.",
      "بعداً در یک سؤال تازه دوباره امتحان کن.",
    ],
    next: { href: "/practice?review=1", label: "تمرین اصلاح" },
  },
  "/wiederholungen": {
    title: "آموخته‌ها را مرور کن",
    steps: [
      "پاسخ‌هایی را که زمان مرورشان رسیده پیدا کن.",
      "پیش از بازکردن راهنما از حافظه پاسخ بده.",
      "بازخورد را بخوان و اگر لازم بود دوباره تمرین کن.",
    ],
    next: { href: "/practice?review=1", label: "شروع مرور" },
  },
  "/fertigkeiten": {
    title: "چند مهارت را با هم تمرین کن",
    steps: [
      "مهارت و موقعیت مناسب سطح خودت را انتخاب کن.",
      "متن یا صوت را بخوان یا بشنو و پاسخ خودت را بساز.",
      "بازخورد را بررسی کن و همان ساختار را در موقعیت دیگری به کار ببر.",
    ],
    next: { href: "/heute", label: "بازگشت به برنامه" },
  },
  "/audio": {
    title: "با صدا تمرین کن",
    steps: [
      "یک نمونهٔ کوتاه را انتخاب کن و یک بار کامل بشنو.",
      "دوباره پخش کن و این بار همراه آن بلند بگو.",
      "واژه‌های نامفهوم را بررسی کن و بعد جملهٔ خودت را بساز.",
    ],
    next: { href: "/studio", label: "گفت‌وگو" },
  },
  "/ressourcen": {
    title: "منبع مناسب را پیدا کن",
    steps: [
      "سطح و موضوع مورد نیازت را انتخاب کن.",
      "فقط یک متن یا فعالیت کوتاه را انجام بده.",
      "برای تمرین و ثبت پاسخ به برنامهٔ اصلی برگرد.",
    ],
    next: { href: "/heute", label: "برنامهٔ اصلی" },
  },
  "/automatik": {
    title: "تمرین خودکاری را گام‌به‌گام انجام بده",
    steps: [
      "موضوع و الگوی امروز را ببین؛ نمونه را یک بار بخوان یا بشنو.",
      "تمرین نوشتن یا گفتن را با جملهٔ خودت انجام بده و پاسخ را ثبت کن.",
      "بازخورد را بخوان، خطا را اصلاح کن و بعد سراغ گام بعدی برو.",
    ],
    next: { href: "/heute", label: "برنامهٔ امروز" },
  },
  "/einstellungen": {
    title: "تنظیمات یادگیری را مشخص کن",
    steps: [
      "سطح و زبان توضیح را بررسی کن؛ برای راهنمای فارسی، فارسی را انتخاب کن.",
      "زمان تمرین روزانه و گزینه‌های صدا و خواندن را مطابق نیازت تنظیم کن.",
      "به برنامهٔ امروز برگرد و ببین راهنماها با انتخابت هماهنگ شده‌اند.",
    ],
    next: { href: "/heute", label: "برنامهٔ امروز" },
  },
  "/lehrkraft": {
    title: "محتوا را با معلم بررسی کن",
    steps: [
      "نمونه یا تمرین مورد نظر را انتخاب کن و متن آن را با معلم بخوان.",
      "معلم می‌تواند پیشنهاد اصلاح یا محتوای تازه را ثبت کند.",
      "پس از بازبینی، به تمرین برگرد و پاسخ خودت را مستقل بنویس یا بگو.",
    ],
    next: { href: "/heute", label: "برنامهٔ امروز" },
  },
};

const english: Record<string, PersianRouteGuide> = {
  "/": {
    ...german["/"]!,
    steps: [
      german["/"]!.steps[0],
      "برای برگشت، «ادامهٔ تمرین نیمه‌کاره» یا دکمهٔ گام بعدی را بزن. در راهنمای انگلیسی «Continue my plan» یعنی ادامهٔ برنامه.",
      german["/"]!.steps[2],
    ],
    next: { href: "/practice", label: "شروع تمرین" },
  },
  "/daily": {
    ...german["/heute"]!,
    next: { href: "/practice", label: "بازکردن تمرین" },
  },
  "/grammar": {
    ...german["/grammatik"]!,
    next: { href: "/practice", label: "تمرین این مبحث" },
  },
  "/studio": {
    ...german["/studio"]!,
    next: { href: "/progress", label: "دیدن فعالیت‌ها" },
  },
  "/progress": {
    ...german["/fortschritt"]!,
    next: { href: "/daily", label: "برنامهٔ امروز" },
  },
  "/errors": { ...german["/fehler"]! },
  "/notebook": { ...german["/fehler"]! },
  "/integrated-skills": {
    ...german["/fertigkeiten"]!,
    next: { href: "/daily", label: "بازگشت به برنامه" },
  },
  "/library": { ...german["/audio"]! },
  "/resources": {
    ...german["/ressourcen"]!,
    next: { href: "/daily", label: "برنامهٔ اصلی" },
  },
  "/flashcards": {
    title: "واژه‌ها را مرور کن",
    steps: [
      "یک کارت را بخوان و معنی آن را از حافظه بگو.",
      "پاسخ کارت را باز کن و با حدس خودت مقایسه کن.",
      "واژه را در جملهٔ خودت به کار ببر و بعد کارت بعدی را ببین.",
    ],
    next: { href: "/daily", label: "برنامهٔ امروز" },
  },
  "/settings": {
    ...german["/einstellungen"]!,
    next: { href: "/daily", label: "برنامهٔ امروز" },
  },
  "/teacher": {
    ...german["/lehrkraft"]!,
    next: { href: "/daily", label: "برنامهٔ امروز" },
  },
};

export function persianRouteGuide(
  pathname: string,
  language: Language,
): PersianRouteGuide | null {
  return (language === "de" ? german : english)[pathname] ?? null;
}

/** Grammar guides follow the current lesson, not the global next task. */
export function persianRouteGuideHref(
  pathname: string,
  guide: PersianRouteGuide,
  topic?: string | null,
  level?: string | null,
): string {
  if ((pathname !== "/grammatik" && pathname !== "/grammar") || !topic?.trim())
    return guide.next.href;
  const query = new URLSearchParams({ topic: topic.trim() });
  if (level && /^(?:A1|A2|B1|B2|C1|C2)$/u.test(level.trim()))
    query.set("level", level.trim());
  return `${guide.next.href}?${query}`;
}
