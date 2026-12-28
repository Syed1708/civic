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

const iconButton =
  "grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink";

function initialsOf(value: string) {
  const parts = value.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0] ?? "").join("").toUpperCase();
  return letters || "C";
}

export function AdminShell({
  user,
  initialDarkMode,
  children,
}: {
  user: { name?: string | null; email?: string | null; role?: string | null };
  initialDarkMode?: boolean;
  children: React.ReactNode;
}) {
  const { t, dir } = useLang();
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
  const displayName = user.name || user.email || "Civic";

  const navigation = (
    <nav className="flex flex-col gap-0.5">
      {visibleNav.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        const label = t(item.labelKey);
        const inner = (
          <>
            <Icon
              className={cn("size-[18px] shrink-0", active ? "text-accent" : "text-muted")}
              strokeWidth={active ? 2 : 1.75}
            />
            <span className="flex-1 text-start">{label}</span>
            {item.soon ? (
              <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                {t("admin.soon")}
              </span>
            ) : null}
          </>
        );

        if (item.soon) {
          return (
            <span
              key={item.href}
              className="flex cursor-default items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted/60"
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
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-brand-50 font-semibold text-accent"
                : "font-medium text-ink-soft hover:bg-surface-muted hover:text-ink",
            )}
          >
            {active ? (
              <span aria-hidden className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-primary" />
            ) : null}
            {inner}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-stone-950/50 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-40 flex w-[17rem] flex-col border-e border-line bg-surface transition-transform duration-200 ease-out md:translate-x-0",
          open
            ? "translate-x-0 shadow-lift"
            : dir === "rtl"
              ? "translate-x-full"
              : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line/80 px-5">
          <Link href="/admin" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("common.close")}
            className="grid size-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-muted md:hidden"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-5 pt-5 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            <ShieldCheck className="size-3.5 text-accent" />
            {t("admin.title")}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">{navigation}</div>

        <div className="border-t border-line/80 p-3">
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-2xl border border-line bg-surface-muted/60 p-2.5 transition-colors hover:border-brand-300"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-accent">
              {initialsOf(displayName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-ink">
                {user.name || user.email}
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-medium text-muted">
                {user.role ? t(roleKey) : null}
              </span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="md:ps-[17rem]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface/85 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("common.menu")}
            className={cn(iconButton, "text-ink-soft md:hidden")}
          >
            <Menu className="size-[18px]" />
          </button>

          <div className="ms-auto flex items-center gap-2">
            <Link
              href="/profile"
              title={t("nav.profile")}
              aria-label={t("nav.profile")}
              className={iconButton}
            >
              <UserRound className="size-[18px]" />
            </Link>
            <Link
              href="/settings"
              title={t("nav.settings")}
              aria-label={t("nav.settings")}
              className={iconButton}
            >
              <Settings className="size-[18px]" />
            </Link>
            <DarkModeToggle initialDark={Boolean(initialDarkMode)} />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleSignOut}
              title={t("nav.signOut")}
              aria-label={t("nav.signOut")}
              className={cn(iconButton, "hover:border-bad-500/40 hover:bg-bad-50 hover:text-bad-700")}
            >
              <LogOut className="size-[18px]" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1480px] px-4 py-8 sm:w-[92%] sm:px-0 lg:w-[86%]">
          {children}
        </main>
      </div>
    </div>
  );
}
