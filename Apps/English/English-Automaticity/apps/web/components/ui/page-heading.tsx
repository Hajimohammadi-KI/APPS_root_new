import type * as React from "react";
import { cn } from "@/lib/utils";

/** Screen title block; `.page-heading` carries the per-screen worksheet styling. */
export function PageHeading({
  actions,
  className,
  description,
  eyebrow,
  title,
  headingLevel = 1,
  ...props
}: Omit<React.HTMLAttributes<HTMLDivElement>, "title"> & {
  actions?: React.ReactNode;
  description: React.ReactNode;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  headingLevel?: 1 | 2;
}) {
  return (
    <div className={cn("page-heading", className)} {...props}>
      <div>
        {eyebrow}
        {/* Untergeordnete Abschnitte behalten die visuelle Gestaltung, aber nicht die H1-Rolle. */}
        {headingLevel === 2 ? <h2>{title}</h2> : <h1>{title}</h1>}
        <p>{description}</p>
      </div>
      {actions}
    </div>
  );
}
