/** ورودی manifest فقط شناسهٔ انتشار وب را برای اعلان معتبر می‌کند؛ نسخهٔ بسته مستقل است. */
export interface UpdateRelease {
  readonly webRelease: string;
  readonly changes: readonly string[];
}

type SessionStore = Pick<Storage, "getItem" | "setItem">;

export function parseUpdateRelease(value: unknown): UpdateRelease | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<UpdateRelease>;
  if (
    typeof candidate.webRelease !== "string" ||
    !/^\d{4}\.\d{2}\.\d{2}\.\d+$/u.test(candidate.webRelease) ||
    !Array.isArray(candidate.changes) ||
    !candidate.changes.every((change) => typeof change === "string")
  )
    return null;
  return { webRelease: candidate.webRelease, changes: candidate.changes };
}

/** تعویق در sessionStorage می‌ماند تا جابه‌جایی صفحه و reload همان تب آن را برنگرداند.
 * اگر ذخیره‌سازی مسدود باشد، حافظهٔ ماژول تعویق را تا پایان همین سند حفظ می‌کند.
 * هیچ پاسخ، تنظیم یادگیرنده یا وضعیت service worker تغییر نمی‌کند. */
export function createUpdateSession(getStorage: () => SessionStore | null) {
  const deferred = new Set<string>();
  const key = (release: string) => `automaticity:update-deferred:${release}`;
  return {
    isDeferred(release: string): boolean {
      if (deferred.has(release)) return true;
      try {
        return getStorage()?.getItem(key(release)) === "1";
      } catch {
        return false;
      }
    },
    defer(release: string): void {
      deferred.add(release);
      try {
        getStorage()?.setItem(key(release), "1");
      } catch {
        // حافظهٔ همین سند کافی است؛ شکست نوشتن نباید تمرین را متوقف کند.
      }
    },
  };
}

/** نصب اول اعلان به‌روزرسانی نیست؛ اعلان فقط برای worker منتظر و نسخهٔ معلوم است. */
export function shouldOfferUpdate(
  release: UpdateRelease | null,
  hasController: boolean,
  hasWaitingWorker: boolean,
  session: ReturnType<typeof createUpdateSession>,
): boolean {
  return (
    !!release &&
    hasController &&
    hasWaitingWorker &&
    !session.isDeferred(release.webRelease)
  );
}
