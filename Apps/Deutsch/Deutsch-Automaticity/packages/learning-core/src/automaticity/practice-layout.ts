/** سؤال و گره‌های اصلی پاسخ را بدون بازسازی فرم به ابتدای کارت می‌آورد.
 * جابه‌جایی همان گره‌ها، پیش‌نویس، قفل بررسی و رویدادهای ورودی را حفظ می‌کند. */
export function prioritizePracticeResponse(
  panel: HTMLElement,
  primary: readonly HTMLElement[],
): void {
  panel.prepend(...primary);
}
