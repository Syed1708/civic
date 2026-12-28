"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-field-border bg-surface px-3.5 text-sm text-ink",
        "placeholder:text-muted",
        "transition-[border-color,box-shadow] duration-150",
        "hover:border-accent/70",
        "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15",
        "disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-muted disabled:text-muted",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Label = ({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn("mb-1.5 block text-[13px] font-semibold text-ink-soft", className)} {...props} />
);

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs font-medium text-bad-700">{children}</p>;
}
