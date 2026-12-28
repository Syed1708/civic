"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => (
    <span className="relative block">
      <select
        ref={ref}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-field-border bg-surface px-3.5 pe-9 text-sm text-ink",
          "transition-[border-color,box-shadow] duration-150",
          "hover:border-accent/70",
          "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15",
          "disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-muted disabled:text-muted",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </span>
  ),
);
Select.displayName = "Select";
