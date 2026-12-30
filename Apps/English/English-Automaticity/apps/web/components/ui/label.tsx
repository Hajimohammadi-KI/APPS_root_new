import type * as React from "react";
import { cn } from "@/lib/utils";

export function Label({
  className,
  htmlFor,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { htmlFor: string }) {
  return (
    <label
      {...props}
      htmlFor={htmlFor}
      className={cn("text-sm font-bold leading-none", className)}
    >
      {children}
    </label>
  );
}
