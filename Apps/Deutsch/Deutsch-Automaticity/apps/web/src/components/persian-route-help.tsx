import type { PersianRouteGuide } from "@automaticity/learning-core/automaticity";

/** راهنما به انتخاب یادگیرنده باز می‌شود تا اقدام اصلی صفحه در دید اول بماند.
 * این جزء تنها متن و پیوند راهنما را نمایش می‌دهد و تنظیمی ذخیره نمی‌کند. */
export function PersianRouteHelp({
  guide,
}: Readonly<{ guide: PersianRouteGuide }>) {
  return (
    <details
      className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 text-right leading-7"
      lang="fa"
      dir="rtl"
      aria-label="راهنمای فارسی این صفحه"
      data-persian-route-guide=""
      name="learner-actions"
    >
      <summary className="min-h-11 cursor-pointer px-4 py-2 font-semibold">
        <span className="guide-topic">{guide.title} · </span>راهنمای فارسی
      </summary>
      <div className="px-4 pb-4">
        <strong className="guide-panel-title">{guide.title}</strong>
        <ol className="list-decimal space-y-1 ps-6">
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <a
          className="mt-3 inline-flex min-h-11 items-center font-semibold underline"
          href={guide.next.href}
        >
          {guide.next.label} ←
        </a>
      </div>
    </details>
  );
}
