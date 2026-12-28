import type { CSSProperties } from "react";
import {
  BookOpen,
  Home,
  Landmark,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Scale,
  Landmark,
  ShieldCheck,
  BookOpen,
  Home,
};

export function ModuleIcon({
  icon,
  color,
  size = "md",
}: {
  icon: string | null;
  color: string | null;
  size?: "sm" | "md";
}) {
  const Icon = (icon ? ICONS[icon] : undefined) ?? BookOpen;
  const dimension = size === "sm" ? "size-8" : "size-10";
  const iconSize = size === "sm" ? "size-4" : "size-5";

  return (
    <span
      className={`module-tile grid ${dimension} shrink-0 place-items-center rounded-xl`}
      style={color ? ({ "--module-color": color } as CSSProperties) : undefined}
    >
      <Icon className={iconSize} />
    </span>
  );
}
