import Link from "next/link";

export function Brand({
  compact = false,
  onNavigate,
}: Readonly<{ compact?: boolean; onNavigate?: () => void }>) {
  return (
    <Link
      href="/"
      prefetch={false}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className="inline-flex items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      aria-label="DeutschFlow – zur Übersicht"
    >
      <span aria-hidden="true" className="brand-logo" />
      {!compact && (
        <span className="leading-none">
          <strong className="block text-base tracking-tight">
            DeutschFlow
          </strong>
        </span>
      )}
    </Link>
  );
}
