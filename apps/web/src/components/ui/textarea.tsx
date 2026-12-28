"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-xl border border-field-border bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink",
      "placeholder:text-muted",
      "transition-[border-color,box-shadow] duration-150",
      "hover:border-accent/70",
      "focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15",
      "disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-muted disabled:text-muted",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
