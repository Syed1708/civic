import type { TranslationKey } from "@civic/i18n";
import {
  BookOpen,
  ClipboardCheck,
  Crown,
  FileText,
  LayoutDashboard,
  LineChart,
  Receipt,
  Repeat2,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";

export interface LearnerNavItem {
  route: string;
  href: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
}

export const LEARNER_NAV: LearnerNavItem[] = [
  { route: "dashboard", href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { route: "modules", href: "/modules", labelKey: "nav.modules", icon: BookOpen },
  { route: "theory", href: "/theory", labelKey: "nav.theory", icon: FileText },
  { route: "exam", href: "/exam", labelKey: "nav.exam", icon: ClipboardCheck },
  { route: "review", href: "/review", labelKey: "nav.review", icon: Repeat2 },
  { route: "progress", href: "/progress", labelKey: "nav.progress", icon: LineChart },
  { route: "premium", href: "/premium", labelKey: "nav.premium", icon: Crown },
  { route: "invoices", href: "/invoices", labelKey: "nav.invoices", icon: Receipt },
  { route: "profile", href: "/profile", labelKey: "nav.profile", icon: UserRound },
  { route: "settings", href: "/settings", labelKey: "nav.settings", icon: Settings },
];
