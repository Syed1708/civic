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
      "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink",
      "placeholder:text-stone-400",
      "transition-colors focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100",
      "disabled:bg-stone-50 disabled:text-stone-400",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
