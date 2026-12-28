"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Crown,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { LanguageSwitcher } from "@/components/language-switcher";
import { DarkModeToggle } from "@/components/dark-mode-toggle";
import { Logo } from "@/components/logo";
import { localePath } from "@/lib/seo-locales";
import {
  ALL_PUBLIC_PAGES,
  type PublicPageKey,
  type PublicPages,
} from "@/lib/public-pages";
import { cn } from "@/lib/utils";

export function SiteHeader({
  user,
  premiumActive,
  pages = ALL_PUBLIC_PAGES,
  initialDark = false,
}: {
  user?: { name?: string | null; email?: string | null; role?: string | null } | null;
  premiumActive?: boolean;
  pages?: PublicPages;
  initialDark?: boolean;
}) {
  const { t, lang } = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const appLinks = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard, auth: true },
    { href: "/modules", label: t("nav.modules"), icon: BookOpen, auth: true },
    { href: "/theory", label: t("nav.theory"), icon: FileText, auth: true },
    { href: "/exam", label: t("nav.exam"), icon: ClipboardCheck, auth: true },
    { href: "/progress", label: t("nav.progress"), icon: LineChart, auth: true },
    { href: "/premium", label: t("nav.premium"), icon: Crown, auth: true },
    { href: "/settings", label: t("nav.settings"), icon: Settings, auth: true },
  ].filter((link) => !link.auth || user);

  const publicLinkDefs: {
    href: string;
    label: string;
    icon: typeof BookOpen;
    page: PublicPageKey;
  }[] = [
    {
      href: localePath(lang, "/examen-civique"),
      label: t("nav.examGuide"),
      icon: BookOpen,
      page: "examGuide",
    },
    { href: localePath(lang, "/reponses"), label: t("nav.answers"), icon: FileText, page: "answers" },
    {
      href: localePath(lang, "/ressources"),
      label: t("nav.resources"),
      icon: BookMarked,
      page: "resources",
    },
    { href: localePath(lang, "/a-propos"), label: t("nav.about"), icon: HelpCircle, page: "about" },
  ];
  const publicLinks = publicLinkDefs.filter((link) => pages[link.page]);

  const links = user ? appLinks : publicLinks;

  const displayName = user?.name || user?.email || "";
  const initial = displayName.trim().slice(0, 1).toUpperCase() || "C";

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-surface/85 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href={user ? "/dashboard" : "/"} aria-label="Civic">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex h-10 items-center rounded-xl px-3 text-sm font-semibold transition-colors",
                  active
                    ? "bg-brand-50 text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <DarkModeToggle initialDark={initialDark} />
          <LanguageSwitcher />

          {user ? (
            <>
              {premiumActive ? (
                <span className="hidden items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-accent sm:inline-flex">
                  <Crown className="size-3" />
                  {t("premium.badge")}
                </span>
              ) : null}
              <span className="hidden items-center gap-2 sm:inline-flex">
                <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-[11px] font-bold text-accent">
                  {initial}
                </span>
                <span className="max-w-32 truncate text-sm font-semibold text-ink-soft">
                  {user.name || user.email}
                </span>
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                title={t("nav.signOut")}
                aria-label={t("nav.signOut")}
                className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-bad-500/40 hover:bg-bad-50 hover:text-bad-700"
              >
                <LogOut className="size-[18px]" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink sm:inline-flex"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="hidden h-10 items-center whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover sm:inline-flex"
              >
                {t("nav.signUp")}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={t("common.menu")}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-muted md:hidden"
          >
            {open ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-0.5">
            {links.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-brand-50 text-accent"
                      : "text-ink-soft hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  <link.icon className="size-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
          {!user ? (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-ink"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white"
              >
                {t("nav.signUp")}
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
