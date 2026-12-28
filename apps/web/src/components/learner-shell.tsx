"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Crown,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogOut,
  Megaphone,
  Menu,
  Receipt,
  Repeat2,
  Settings,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LanguageSwitcher } from "@/components/language-switcher";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { useLang } from "@/components/language-provider";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { ALL_PUBLIC_PAGES, type PublicPages } from "@/lib/public-pages";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@civic/i18n";

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, exact: true },
  { href: "/modules", labelKey: "nav.modules", icon: BookOpen },
  { href: "/theory", labelKey: "nav.theory", icon: FileText },
  { href: "/exam", labelKey: "nav.exam", icon: ClipboardCheck },
  { href: "/review", labelKey: "nav.review", icon: Repeat2 },
  { href: "/progress", labelKey: "nav.progress", icon: LineChart },
  { href: "/premium", labelKey: "nav.premium", icon: Crown },
  { href: "/invoices", labelKey: "nav.invoices", icon: Receipt },
  { href: "/profile", labelKey: "nav.profile", icon: UserRound },
  { href: "/settings", labelKey: "nav.settings", icon: Settings },
];

const iconButton =
  "grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink";

function initialsOf(value: string) {
  const parts = value.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0] ?? "").join("").toUpperCase();
  return letters || "C";
}

export function LearnerShell({
  user,
  premiumActive,
  announcement,
  emailVerificationEnabled,
  initialDarkMode,
  pages = ALL_PUBLIC_PAGES,
  children,
}: {
  user?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
    emailVerified?: boolean;
  } | null;
  premiumActive?: boolean;
  announcement?: string | null;
  emailVerificationEnabled?: boolean;
  initialDarkMode?: boolean;
  pages?: PublicPages;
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

  const roleKey =
    user?.role === "ADMIN" ? "role.admin" : user?.role === "EDITOR" ? "role.editor" : "role.learner";
  const displayName = user?.name || user?.email || "Civic";

  const navigation = (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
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
            <Icon
              className={cn("size-[18px] shrink-0", active ? "text-accent" : "text-muted")}
              strokeWidth={active ? 2 : 1.75}
            />
            <span className="flex-1 text-start">{t(item.labelKey)}</span>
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
          <Link href={user ? "/dashboard" : "/"} onClick={() => setOpen(false)}>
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
            <GraduationCap className="size-3.5 text-accent" />
            {t("learner.area")}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">{navigation}</div>

        <div className="border-t border-line/80 p-3">
          {user ? (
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
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted">
                  <span>{t(roleKey)}</span>
                  {premiumActive ? (
                    <span className="inline-flex items-center gap-1 text-accent">
                      <Crown className="size-3" />
                      {t("premium.badge")}
                    </span>
                  ) : null}
                </span>
              </span>
            </Link>
          ) : (
            <div className="grid gap-2">
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-center text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-primary px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                {t("nav.signUp")}
              </Link>
            </div>
          )}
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
            {premiumActive ? (
              <span className="hidden items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-accent sm:inline-flex">
                <Crown className="size-3" />
                {t("premium.badge")}
              </span>
            ) : null}
            <DarkModeToggle initialDark={Boolean(initialDarkMode)} />
            <LanguageSwitcher />
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={t("nav.signOut")}
                aria-label={t("nav.signOut")}
                className={cn(iconButton, "hover:border-bad-500/40 hover:bg-bad-50 hover:text-bad-700")}
              >
                <LogOut className="size-[18px]" />
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft hover:text-ink"
              >
                {t("nav.signIn")}
              </Link>
            )}
          </div>
        </header>

        {announcement ? (
          <div className="border-b border-brand-200/80 bg-brand-50/70">
            <div className="mx-auto flex w-full max-w-[1480px] items-start gap-2.5 px-4 py-2.5 text-sm font-medium text-ink sm:w-[92%] sm:px-0 lg:w-[86%]">
              <Megaphone className="mt-0.5 size-4 shrink-0 text-accent" />
              <p className="whitespace-pre-line">{announcement}</p>
            </div>
          </div>
        ) : null}

        {user && user.emailVerified === false && emailVerificationEnabled ? (
          <div className="border-b border-warn-200 bg-warn-50">
            <div className="mx-auto flex w-full max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-warn-900 sm:w-[92%] sm:px-0 lg:w-[86%]">
              <span>{t("profile.verifyBody")}</span>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                {t("profile.verifyBannerCta")}
              </Link>
            </div>
          </div>
        ) : null}

        <div className="flex min-h-[calc(100dvh-4rem)] flex-col">
          <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-8 sm:w-[92%] sm:px-0 lg:w-[86%]">
            {children}
          </main>
          <SiteFooter pages={pages} />
        </div>
      </div>
    </div>
  );
}
