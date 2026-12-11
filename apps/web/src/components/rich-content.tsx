import { cn } from "@/lib/utils";

export function RichContent({
  html,
  className,
}: {
  html: string;
  className?: string;
}) {
  return (
    <div
      className={cn("rich-content", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
