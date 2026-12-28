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

export function LearnerShell({
  user,
  premiumActive,
  announcement,
  emailVerificationEnabled,
  initialDarkMode,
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

  const navigation = (
    <nav className="flex flex-col gap-1">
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
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? "bg-brand-50 text-brand-800"
                : "text-ink-soft hover:bg-stone-100 hover:text-ink",
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="flex-1 text-start">{t(item.labelKey)}</span>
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
          "fixed inset-y-0 start-0 z-40 flex w-64 flex-col border-e border-line bg-white transition-transform md:translate-x-0",
          open ? "translate-x-0" : dir === "rtl" ? "translate-x-full" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link href={user ? "/dashboard" : "/"} onClick={() => setOpen(false)}>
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
            <GraduationCap className="size-3" />
            {t("learner.area")}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{navigation}</div>

        <div className="border-t border-line p-3">
          {user ? (
            <>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="block truncate px-2 text-xs font-semibold text-ink-soft hover:text-brand-700"
              >
                {user.name || user.email}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 px-2">
                <span className="text-[11px] uppercase tracking-wide text-muted">{t(roleKey)}</span>
                {premiumActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-800">
                    <Crown className="size-3" />
                    {t("premium.badge")}
                  </span>
                ) : null}
              </div>
            </>
          ) : (
            <div className="grid gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-center text-sm font-semibold text-ink-soft hover:bg-stone-100 hover:text-ink"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-700 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-brand-800"
              >
                {t("nav.signUp")}
              </Link>
            </div>
          )}
        </div>
      </aside>

      <div className="md:ps-64">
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
            {premiumActive ? (
              <span className="hidden items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-800 sm:inline-flex">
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
                className="grid size-9 place-items-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-bad-500/40 hover:text-bad-700"
              >
                <LogOut className="size-4" />
              </button>
            ) : (
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink"
              >
                {t("nav.signIn")}
              </Link>
            )}
          </div>
        </header>

        {announcement ? (
          <div className="border-b border-brand-200 bg-brand-50/60">
            <div className="flex w-full items-start gap-2.5 px-4 py-2.5 text-sm font-medium text-brand-900 sm:px-6">
              <Megaphone className="mt-0.5 size-4 shrink-0 text-brand-700" />
              <p className="whitespace-pre-line">{announcement}</p>
            </div>
          </div>
        ) : null}

        {user && user.emailVerified === false && emailVerificationEnabled ? (
          <div className="border-b border-amber-200 bg-amber-50/70">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-amber-900 sm:px-6">
              <span>{t("profile.verifyBody")}</span>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white hover:bg-amber-700"
              >
                {t("profile.verifyBannerCta")}
              </Link>
            </div>
          </div>
        ) : null}

        <main className="w-full px-4 py-8 sm:px-6">{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}
