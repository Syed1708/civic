"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Box,
  Building2,
  ClipboardList,
  CreditCard,
  Flag,
  History,
  Inbox,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LanguageSwitcher } from "@/components/language-switcher";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { useLang } from "@/components/language-provider";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@civic/i18n";

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  exact?: boolean;
  soon?: boolean;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", labelKey: "admin.nav.dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/modules", labelKey: "admin.nav.modules", icon: Layers },
  { href: "/admin/submodules", labelKey: "admin.nav.submodules", icon: Box },
  { href: "/admin/questions", labelKey: "admin.nav.questions", icon: ListChecks },
  { href: "/admin/theory", labelKey: "admin.nav.theory", icon: BookOpen },
  { href: "/admin/changelog", labelKey: "admin.nav.changelog", icon: History },
  { href: "/admin/mock-tests", labelKey: "admin.nav.mockTests", icon: ClipboardList },
  { href: "/admin/reports", labelKey: "admin.nav.reports", icon: Flag },
  { href: "/admin/users", labelKey: "admin.nav.users", icon: Users, adminOnly: true },
  { href: "/admin/access-requests", labelKey: "admin.nav.accessRequests", icon: Inbox, adminOnly: true },
  { href: "/admin/leads", labelKey: "admin.nav.leads", icon: Building2, adminOnly: true },
  { href: "/admin/payments", labelKey: "admin.nav.payments", icon: CreditCard, adminOnly: true },
  { href: "/admin/settings", labelKey: "admin.nav.settings", icon: Settings, adminOnly: true },
];

export function AdminShell({
  user,
  initialDarkMode,
  children,
}: {
  user: { name?: string | null; email?: string | null; role?: string | null };
  initialDarkMode?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const visibleNav = NAV.filter((item) => !item.adminOnly || user.role === "ADMIN");
  const roleKey =
    user.role === "ADMIN" ? "role.admin" : user.role === "EDITOR" ? "role.editor" : "role.learner";

  const navigation = (
    <nav className="flex flex-col gap-1">
      {visibleNav.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const label = t(item.labelKey);
        const inner = (
          <>
            <Icon className="size-4 shrink-0" />
            <span className="flex-1 text-left">{label}</span>
            {item.soon ? (
              <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                {t("admin.soon")}
              </span>
            ) : null}
          </>
        );

        if (item.soon) {
          return (
            <span
              key={item.href}
              className="flex cursor-default items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-stone-400"
            >
              {inner}
            </span>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? "bg-brand-50 text-brand-800"
                : "text-ink-soft hover:bg-stone-100 hover:text-ink",
            )}
          >
            {inner}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-stone-50">
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-stone-950/30 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-white transition-transform md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link href="/admin" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("common.close")}
            className="grid size-8 place-items-center rounded-lg border border-line text-muted md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-line px-4 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-800">
            <ShieldCheck className="size-3" />
            {t("admin.title")}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{navigation}</div>

        <div className="border-t border-line p-3">
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="block truncate px-2 text-xs font-semibold text-ink-soft hover:text-brand-700"
          >
            {user.name || user.email}
          </Link>
          <p className="truncate px-2 text-[11px] uppercase tracking-wide text-muted">
            {user.role ? t(roleKey) : null}
          </p>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("common.menu")}
            className="grid size-9 place-items-center rounded-lg border border-line bg-white text-ink-soft md:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/profile"
              title={t("nav.profile")}
              aria-label={t("nav.profile")}
              className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <UserRound className="size-4" />
            </Link>
            <Link
              href="/settings"
              title={t("nav.settings")}
              aria-label={t("nav.settings")}
              className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <Settings className="size-4" />
            </Link>
            <DarkModeToggle initialDark={Boolean(initialDarkMode)} />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleSignOut}
              title={t("nav.signOut")}
              aria-label={t("nav.signOut")}
              className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-bad-500/40 hover:text-bad-700"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="w-full px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
